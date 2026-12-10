import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import multer from 'multer';

import { APP_INFO, getPaths, LIMITS } from '../config/settings.js';
import { getDatabase } from '../database/connection.js';
import {
  AIServiceError,
  FileError,
  NetworkError,
  RateLimitError,
  ValidationError,
  formatUserError
} from '../utils/errors.js';
import {
  sanitizeFilename,
  validateNumberRange,
  validateOptionalEmail
} from '../utils/validators.js';
import { extractTextFromPdf, extractTextFromPdfBuffer } from '../services/pdf/pdfService.js';
import { analyzeResumeBuffer } from '../modules/resume/resumeAnalyzer.js';
import { matchResumeAndJobText } from '../modules/job-matcher/jobMatcher.js';
import { auditGitHubPortfolio } from '../modules/github-auditor/githubAuditor.js';
import { computeCurrentReadinessFromDb } from '../modules/readiness/readinessCalculator.js';
import {
  generateLearningRoadmap,
  listSupportedDomains
} from '../modules/roadmap/roadmapGenerator.js';
import { INTERVIEW_DOMAINS } from '../modules/interview/questionBank.js';
import {
  createInterviewQuestions,
  evaluateInterviewAnswer,
  summarizeInterviewSession
} from '../modules/interview/interviewEngine.js';
import { COACH_TOPICS, runCareerCoach } from '../modules/career-coach/careerCoach.js';
import { generateAndSaveReports } from '../modules/reports/reportGenerator.js';
import { getAIStatus } from '../services/ai/aiService.js';
import {
  compareHistoricalScores,
  createDsaProblem,
  createJobApplication,
  deleteDsaProblem,
  deleteJobApplication,
  getLatestGitHubAudit,
  getLatestInterviewSession,
  getLatestJobMatch,
  getLatestLearningRoadmap,
  getLatestReadinessAssessment,
  getLatestResumeAnalysis,
  getRoadmapProgress,
  getUserProfile,
  listDsaProblems,
  listHistory,
  listJobApplications,
  saveGitHubAudit,
  saveInterviewSession,
  saveJobMatch,
  saveLearningRoadmap,
  saveReadinessAssessment,
  saveResumeAnalysis,
  saveUserProfile,
  searchAllRecords,
  toggleRoadmapProgressItem,
  updateDsaProblem,
  updateJobApplication
} from '../services/database/repository.js';

const VALID_JOB_STATUSES = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
const VALID_DSA_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const VALID_DSA_STATUSES = ['Todo', 'Attempted', 'Solved', 'Needs Review'];

function validatePdfUpload(file) {
  if (!file) {
    throw new ValidationError('Please upload a PDF file.');
  }
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext !== '.pdf') {
    throw new ValidationError('Only .pdf files are supported.');
  }
  if (!file.buffer || file.buffer.length === 0) {
    throw new FileError('Uploaded PDF file is empty.');
  }
  if (file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new FileError('Invalid PDF file: missing %PDF- header signature.');
  }
}

export function createApp({
  db = null,
  reportsDir = null,
  githubAuditorFn = auditGitHubPortfolio
} = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMITS.maxPdfBytes }
  });

  const resolveDb = async () => db || (await getDatabase());
  const resolveReportsDir = () => (reportsDir ? path.resolve(reportsDir) : getPaths().reportsDir);

  // --------------------------------------------------------------------------
  // Health & Settings Status
  // --------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    const aiStatus = getAIStatus();
    res.json({
      status: 'ok',
      name: APP_INFO.name,
      version: APP_INFO.version,
      ai: aiStatus
    });
  });

  // --------------------------------------------------------------------------
  // Aggregated Real Dashboard Endpoint
  // --------------------------------------------------------------------------
  app.get('/api/dashboard', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const [
        profile,
        resume,
        github,
        jobMatch,
        storedReadiness,
        roadmap,
        interview,
        jobApplications,
        dsaProblems,
        history,
        resumeTrend,
        githubTrend,
        readinessTrend,
        interviewTrend
      ] = await Promise.all([
        getUserProfile(conn),
        getLatestResumeAnalysis(conn),
        getLatestGitHubAudit(conn),
        getLatestJobMatch(conn),
        getLatestReadinessAssessment(conn),
        getLatestLearningRoadmap(conn),
        getLatestInterviewSession(conn),
        listJobApplications(conn),
        listDsaProblems(conn),
        listHistory({ limit: 12 }, conn),
        compareHistoricalScores('resume', conn),
        compareHistoricalScores('github', conn),
        compareHistoricalScores('readiness', conn),
        compareHistoricalScores('interview', conn)
      ]);

      // Live readiness computed from real DB state (reflects latest assessments accurately)
      const liveReadiness = await computeCurrentReadinessFromDb(conn);

      let roadmapProgress = [];
      if (roadmap?.id) {
        roadmapProgress = await getRoadmapProgress(roadmap.id, conn);
      }

      const completedTasks = roadmapProgress.filter((t) => t.completed).length;
      const totalTasks = roadmapProgress.length;
      const learningProgressPct =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;
      const upcomingTasks = roadmapProgress.filter((t) => !t.completed).slice(0, 6);

      // Projects analysed = real detected project lines in latest resume + public original GitHub repos
      const resumeProjectsCount = resume?.extractedData?.projectLines?.length || 0;
      const githubProjectsCount = github?.originalReposCount ?? (github?.repoObservations?.length || 0);
      const projectsAnalyzed =
        resume || github
          ? {
              total: resumeProjectsCount + githubProjectsCount,
              fromResume: resumeProjectsCount,
              fromGitHub: githubProjectsCount
            }
          : null;

      // Job application stats
      const jobCounts = VALID_JOB_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
      for (const job of jobApplications) {
        if (jobCounts[job.status] !== undefined) jobCounts[job.status] += 1;
      }

      // DSA stats
      const dsaSolved = dsaProblems.filter((p) => p.status === 'Solved').length;
      const dsaNeedsReview = dsaProblems.filter((p) => p.status === 'Needs Review').length;

      // Real notifications derived from actual workspace/DB state
      const notifications = [];
      if (!resume) {
        notifications.push({
          id: 'missing-resume',
          level: 'info',
          title: 'Upload a PDF resume',
          detail: 'Run Resume ATS Analyzer to unlock real ATS scoring and Readiness updates.',
          route: '/resume'
        });
      }
      if (!github) {
        notifications.push({
          id: 'missing-github',
          level: 'info',
          title: 'Audit your GitHub profile',
          detail: 'Inspect public repositories and README quality via GitHub Auditor.',
          route: '/github'
        });
      }
      if (dsaNeedsReview > 0) {
        notifications.push({
          id: 'dsa-review',
          level: 'warning',
          title: `${dsaNeedsReview} DSA problem(s) marked for review`,
          detail: 'Revisit flagged problems in your DSA Tracker.',
          route: '/dsa'
        });
      }
      if (!profile) {
        notifications.push({
          id: 'missing-profile',
          level: 'info',
          title: 'Complete your developer profile',
          detail: 'Set your target career and study hours in Settings.',
          route: '/settings'
        });
      }

      res.json({
        profile,
        readiness: liveReadiness,
        storedReadiness,
        resume,
        github,
        jobMatch,
        roadmap,
        roadmapProgress: {
          items: roadmapProgress,
          completed: completedTasks,
          total: totalTasks,
          percent: learningProgressPct,
          upcomingTasks
        },
        interview,
        projectsAnalyzed,
        jobTracker: {
          total: jobApplications.length,
          byStatus: jobCounts,
          recent: jobApplications.slice(0, 5)
        },
        dsaTracker: {
          total: dsaProblems.length,
          solved: dsaSolved,
          needsReview: dsaNeedsReview
        },
        recentActivities: history,
        scoreTrends: {
          resume: resumeTrend,
          github: githubTrend,
          readiness: readinessTrend,
          interview: interviewTrend
        },
        notifications,
        aiStatus: getAIStatus()
      });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Global Search
  // --------------------------------------------------------------------------
  app.get('/api/search', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const q = String(req.query.q || '').trim();
      const results = await searchAllRecords(q, conn);
      const matchingDomains = q
        ? listSupportedDomains().filter((d) =>
            d.name.toLowerCase().includes(q.toLowerCase())
          )
        : [];
      res.json({ query: q, ...results, domains: matchingDomains.slice(0, 5) });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Profile
  // --------------------------------------------------------------------------
  app.get('/api/profile', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const profile = await getUserProfile(conn);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/profile', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const body = req.body || {};
      const name = String(body.name || '').trim();
      if (!name) {
        throw new ValidationError('Name is required.');
      }
      const email = validateOptionalEmail(body.email || '');
      const hours = validateNumberRange(
        body.learningHoursPerDay ?? 2,
        0.5,
        14,
        'Learning hours per day'
      );
      const skillLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(body.skillLevel)
        ? body.skillLevel
        : 'Beginner';

      const techs = Array.isArray(body.preferredTechnologies)
        ? body.preferredTechnologies.map((t) => String(t).trim()).filter(Boolean)
        : String(body.preferredTechnologies || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);

      const saved = await saveUserProfile(
        {
          name,
          email,
          education: String(body.education || '').trim(),
          skillLevel,
          targetCareer: String(body.targetCareer || '').trim(),
          preferredTechnologies: techs,
          learningHoursPerDay: hours
        },
        conn
      );
      res.json({ profile: saved });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Resume Analyzer
  // --------------------------------------------------------------------------
  app.get('/api/resume/latest', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const analysis = await getLatestResumeAnalysis(conn);
      res.json({ analysis });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/resume/analyze', upload.single('file'), async (req, res, next) => {
    try {
      validatePdfUpload(req.file);
      const allowAI = req.body?.allowAI === 'true' || req.body?.allowAI === true;
      const conn = await resolveDb();

      const { analysis } = await analyzeResumeBuffer(req.file.buffer, {
        fileName: sanitizeFilename(req.file.originalname || 'resume.pdf'),
        allowAI
      });
      const saved = await saveResumeAnalysis(analysis, conn);
      res.json({ analysis, id: saved.id, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Job Description Matcher
  // --------------------------------------------------------------------------
  app.get('/api/job-match/latest', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const match = await getLatestJobMatch(conn);
      res.json({ match });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/job-match', upload.single('file'), async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const jobDescription = String(req.body?.jobDescription || '').trim();
      if (jobDescription.length < LIMITS.minJobDescLength) {
        throw new ValidationError(
          `Job description must be at least ${LIMITS.minJobDescLength} characters.`
        );
      }

      let resumeText = '';
      let resumeFile = 'resume.pdf';
      let resumeAnalysisId = null;

      if (req.file) {
        validatePdfUpload(req.file);
        const extracted = await extractTextFromPdfBuffer(req.file.buffer);
        resumeText = extracted.text;
        resumeFile = sanitizeFilename(req.file.originalname || 'resume.pdf');
      } else if (req.body?.resumeText && String(req.body.resumeText).trim().length >= LIMITS.minResumeTextLength) {
        resumeText = String(req.body.resumeText).trim();
        resumeFile = 'pasted-resume.txt';
      } else if (req.body?.useLatestResume === 'true' || req.body?.useLatestResume === true) {
        const latest = await getLatestResumeAnalysis(conn);
        if (!latest) {
          throw new ValidationError('No previously analyzed resume found. Please upload a PDF resume.');
        }
        resumeAnalysisId = latest.id;
        resumeFile = latest.fileName;
        if (latest.filePath && fs.existsSync(latest.filePath)) {
          const extracted = await extractTextFromPdf(latest.filePath);
          resumeText = extracted.text;
        } else {
          // Reconstruct text representation from verified stored extraction when uploaded via memory buffer
          const parts = [
            `Skills: ${(latest.extractedData?.skills || []).join(', ')}`,
            ...(latest.extractedData?.roleMentions || []),
            ...(latest.extractedData?.projectLines || []),
            ...(latest.extractedData?.education?.degrees || [])
          ].filter(Boolean);
          resumeText = parts.join('\n');
          if (resumeText.length < LIMITS.minResumeTextLength) {
            throw new ValidationError(
              'Stored resume text summary is insufficient; please re-upload the PDF file for a full job match.'
            );
          }
        }
      } else {
        throw new ValidationError('Provide a PDF resume upload or resume text.');
      }

      const match = matchResumeAndJobText(resumeText, jobDescription, {
        resumeFile,
        jobSource: 'web-input'
      });
      match.resumeAnalysisId = resumeAnalysisId;

      const saved = await saveJobMatch(match, conn);
      res.json({ match, id: saved.id, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // GitHub Portfolio Auditor
  // --------------------------------------------------------------------------
  app.get('/api/github/latest', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const audit = await getLatestGitHubAudit(conn);
      res.json({ audit });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/github/audit', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const username = String(req.body?.username || '').trim();
      const audit = await githubAuditorFn(username);
      const saved = await saveGitHubAudit(audit, conn);
      res.json({ audit, id: saved.id, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Career Readiness
  // --------------------------------------------------------------------------
  app.get('/api/readiness', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const [readiness, latestStored] = await Promise.all([
        computeCurrentReadinessFromDb(conn),
        getLatestReadinessAssessment(conn)
      ]);
      res.json({ readiness, latestStored });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/readiness/calculate', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const readiness = await computeCurrentReadinessFromDb(conn);
      const saved = await saveReadinessAssessment(readiness, conn);
      res.json({ readiness, id: saved.id, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Learning Roadmap
  // --------------------------------------------------------------------------
  app.get('/api/roadmap/domains', (_req, res) => {
    res.json({ domains: listSupportedDomains() });
  });

  app.get('/api/roadmap/latest', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const roadmap = await getLatestLearningRoadmap(conn);
      const progress = roadmap ? await getRoadmapProgress(roadmap.id, conn) : [];
      res.json({ roadmap, progress });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/roadmap/generate', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const { domain, skillLevel, hoursPerDay, careerGoal } = req.body || {};
      const roadmap = generateLearningRoadmap({
        domain,
        skillLevel: skillLevel || 'Beginner',
        hoursPerDay: Number(hoursPerDay ?? 2),
        careerGoal: careerGoal || ''
      });
      const saved = await saveLearningRoadmap(roadmap, conn);
      const progress = await getRoadmapProgress(saved.id, conn);
      res.json({ roadmap: { ...roadmap, id: saved.id }, progress, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/roadmap/progress/:id', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const itemId = Number(req.params.id);
      if (!Number.isInteger(itemId) || itemId <= 0) {
        throw new ValidationError('Invalid roadmap progress item ID.');
      }
      const updated = await toggleRoadmapProgressItem(itemId, Boolean(req.body?.completed), conn);
      if (!updated) {
        return res.status(404).json({ error: 'Roadmap task not found.' });
      }
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Mock Technical Interview
  // --------------------------------------------------------------------------
  app.get('/api/interview/domains', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const latest = await getLatestInterviewSession(conn);
      res.json({ domains: INTERVIEW_DOMAINS, latestSession: latest });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/interview/start', (req, res, next) => {
    try {
      const { domain = 'Backend Development', difficulty = 'Intermediate', count = 3 } = req.body || {};
      const validCount = validateNumberRange(count, 1, 5, 'Question count');
      const questions = createInterviewQuestions(domain, difficulty, Math.round(validCount));
      res.json({ domain, difficulty, questions });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/interview/evaluate', async (req, res, next) => {
    try {
      const { question, answer, domain, difficulty, allowAI = false } = req.body || {};
      if (!question || !question.question) {
        throw new ValidationError('Question payload is required.');
      }
      const evaluation = await evaluateInterviewAnswer(question, String(answer || ''), {
        domain,
        difficulty,
        allowAI: Boolean(allowAI)
      });
      res.json({ evaluation });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/interview/complete', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const { domain, difficulty, qaResults, evaluationMode } = req.body || {};
      if (!Array.isArray(qaResults) || qaResults.length === 0) {
        throw new ValidationError('Interview results are required.');
      }
      const session = summarizeInterviewSession({
        domain: domain || 'Backend Development',
        difficulty: difficulty || 'Intermediate',
        qaResults,
        evaluationMode: evaluationMode || 'rule-based'
      });
      const saved = await saveInterviewSession(session, conn);
      res.json({ session, id: saved.id, historyId: saved.historyId });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // AI Career Coach
  // --------------------------------------------------------------------------
  app.get('/api/coach/topics', (_req, res) => {
    res.json({ topics: COACH_TOPICS, aiStatus: getAIStatus() });
  });

  app.post('/api/coach/ask', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const { topic = 'career_direction', customQuestion = '', allowAI = false } = req.body || {};
      const result = await runCareerCoach({
        topic,
        customQuestion,
        allowAI: Boolean(allowAI),
        db: conn
      });
      res.json({ result });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Job Applications Tracker
  // --------------------------------------------------------------------------
  app.get('/api/jobs', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const jobs = await listJobApplications(conn);
      res.json({ jobs, statuses: VALID_JOB_STATUSES });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/jobs', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const body = req.body || {};
      const company = String(body.company || '').trim();
      const role = String(body.role || '').trim();
      if (!company || !role) {
        throw new ValidationError('Company and role are required.');
      }
      const status = VALID_JOB_STATUSES.includes(body.status) ? body.status : 'Saved';
      const job = await createJobApplication(
        {
          company,
          role,
          status,
          location: String(body.location || '').trim(),
          jobUrl: String(body.jobUrl || '').trim(),
          salaryRange: String(body.salaryRange || '').trim(),
          appliedDate: String(body.appliedDate || '').trim(),
          notes: String(body.notes || '').trim()
        },
        conn
      );
      res.status(201).json({ job });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/jobs/:id', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid job ID.');
      const body = req.body || {};
      if (body.status && !VALID_JOB_STATUSES.includes(body.status)) {
        throw new ValidationError(`Status must be one of: ${VALID_JOB_STATUSES.join(', ')}`);
      }
      const updated = await updateJobApplication(id, body, conn);
      if (!updated) return res.status(404).json({ error: 'Job application not found.' });
      res.json({ job: updated });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/jobs/:id', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid job ID.');
      const deleted = await deleteJobApplication(id, conn);
      if (!deleted) return res.status(404).json({ error: 'Job application not found.' });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // DSA Tracker
  // --------------------------------------------------------------------------
  app.get('/api/dsa', async (_req, res, next) => {
    try {
      const conn = await resolveDb();
      const problems = await listDsaProblems(conn);
      res.json({
        problems,
        difficulties: VALID_DSA_DIFFICULTIES,
        statuses: VALID_DSA_STATUSES
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/dsa', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const body = req.body || {};
      const title = String(body.title || '').trim();
      const topic = String(body.topic || '').trim();
      if (!title || !topic) {
        throw new ValidationError('Problem title and topic are required.');
      }
      const difficulty = VALID_DSA_DIFFICULTIES.includes(body.difficulty)
        ? body.difficulty
        : 'Medium';
      const status = VALID_DSA_STATUSES.includes(body.status) ? body.status : 'Todo';
      const problem = await createDsaProblem(
        {
          title,
          topic,
          difficulty,
          platform: String(body.platform || 'LeetCode').trim(),
          status,
          problemUrl: String(body.problemUrl || '').trim(),
          notes: String(body.notes || '').trim()
        },
        conn
      );
      res.status(201).json({ problem });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/dsa/:id', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid DSA problem ID.');
      const body = req.body || {};
      if (body.difficulty && !VALID_DSA_DIFFICULTIES.includes(body.difficulty)) {
        throw new ValidationError(`Difficulty must be one of: ${VALID_DSA_DIFFICULTIES.join(', ')}`);
      }
      if (body.status && !VALID_DSA_STATUSES.includes(body.status)) {
        throw new ValidationError(`Status must be one of: ${VALID_DSA_STATUSES.join(', ')}`);
      }
      const updated = await updateDsaProblem(id, body, conn);
      if (!updated) return res.status(404).json({ error: 'DSA problem not found.' });
      res.json({ problem: updated });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/dsa/:id', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid DSA problem ID.');
      const deleted = await deleteDsaProblem(id, conn);
      if (!deleted) return res.status(404).json({ error: 'DSA problem not found.' });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  // --------------------------------------------------------------------------
  // Reports & History
  // --------------------------------------------------------------------------
  app.get('/api/reports', (_req, res, next) => {
    try {
      const dir = resolveReportsDir();
      if (!fs.existsSync(dir)) {
        return res.json({ reports: [] });
      }
      const files = fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.html') || f.endsWith('.md'))
        .map((name) => {
          const stat = fs.statSync(path.join(dir, name));
          return {
            name,
            format: name.endsWith('.html') ? 'html' : 'md',
            sizeBytes: stat.size,
            createdAt: stat.mtime.toISOString()
          };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      res.json({ reports: files });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/reports/generate', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const format = String(req.body?.format || 'both').toLowerCase();
      const formats = format === 'html' ? ['html'] : format === 'md' ? ['md'] : ['html', 'md'];
      const history = await listHistory({ limit: 1 }, conn);
      const out = await generateAndSaveReports({
        formats,
        reportsDir: resolveReportsDir(),
        historyId: history[0]?.id || null,
        db: conn
      });
      res.json({
        htmlFile: out.htmlPath ? path.basename(out.htmlPath) : null,
        mdFile: out.mdPath ? path.basename(out.mdPath) : null,
        reportData: out.reportData
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/reports/download/:filename', (req, res, next) => {
    try {
      const dir = resolveReportsDir();
      const base = path.basename(req.params.filename || '');
      if (!base || (!base.endsWith('.html') && !base.endsWith('.md'))) {
        throw new ValidationError('Invalid report filename.');
      }
      const target = path.resolve(dir, base);
      if (!target.startsWith(dir + path.sep) && target !== path.join(dir, base)) {
        throw new ValidationError('Invalid report path.');
      }
      if (!fs.existsSync(target)) {
        return res.status(404).json({ error: 'Report file not found.' });
      }
      if (req.query.preview === '1' && base.endsWith('.html')) {
        res.type('text/html').send(fs.readFileSync(target, 'utf8'));
      } else {
        res.download(target, base);
      }
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/history', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const type = req.query.type ? String(req.query.type) : null;
      const limit = Number(req.query.limit || 40);
      const entries = await listHistory({ type, limit }, conn);
      res.json({ entries });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/history/compare/:type', async (req, res, next) => {
    try {
      const conn = await resolveDb();
      const comparison = await compareHistoricalScores(String(req.params.type), conn);
      res.json(comparison);
    } catch (err) {
      next(err);
    }
  });

  // Serve built React frontend in production if web/dist exists
  const webDistDir = path.join(getPaths().baseDir, 'web', 'dist');
  if (fs.existsSync(webDistDir)) {
    app.use(express.static(webDistDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(webDistDir, 'index.html'));
    });
  }

  // Error handling middleware (never leak raw stack traces or API keys)
  app.use((err, _req, res, _next) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'PDF file exceeds the maximum allowed size of 10 MB.' });
    }
    let status = 500;
    if (err instanceof ValidationError || err instanceof FileError) status = 400;
    else if (err instanceof RateLimitError) status = 429;
    else if (err instanceof NetworkError || err instanceof AIServiceError) status = 502;

    res.status(status).json({ error: formatUserError(err) });
  });

  return app;
}
