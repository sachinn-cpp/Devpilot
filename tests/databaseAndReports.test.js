import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../src/database/connection.js';
import {
  compareHistoricalScores,
  getUserProfile,
  listHistory,
  saveGitHubAudit,
  saveInterviewSession,
  saveJobMatch,
  saveLearningRoadmap,
  saveReadinessAssessment,
  saveResumeAnalysis,
  saveUserProfile
} from '../src/services/database/repository.js';
import { generateAndSaveReports } from '../src/modules/reports/reportGenerator.js';

describe('SQLite Persistence & HTML/Markdown Report Generator', () => {
  it('persists profile, analyses, history, score comparisons, and generates reports', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-db-'));
    const dbFile = path.join(tmpDir, 'test.db');
    const reportsDir = path.join(tmpDir, 'reports');

    const db = await openDatabase(dbFile);
    try {
      // Profile CRUD
      await saveUserProfile(
        {
          name: 'Alex <Test>',
          email: 'alex@example.com',
          education: 'B.Tech CS',
          skillLevel: 'Intermediate',
          targetCareer: 'Backend Engineer',
          preferredTechnologies: ['Node.js', 'PostgreSQL'],
          learningHoursPerDay: 3
        },
        db
      );
      const profile = await getUserProfile(db);
      assert.equal(profile.name, 'Alex <Test>');
      assert.deepEqual(profile.preferredTechnologies, ['Node.js', 'PostgreSQL']);

      // Save two resume analyses to test historical score comparison
      const r1 = await saveResumeAnalysis(
        {
          fileName: 'v1.pdf',
          filePath: 'v1.pdf',
          overallScore: 68,
          extractedData: { skills: ['JavaScript', 'Node.js'] },
          sectionScores: {},
          strengths: ['Has email'],
          weaknesses: ['Missing metrics'],
          missingKeywords: ['Docker'],
          recommendations: ['Add metrics']
        },
        db
      );
      const r2 = await saveResumeAnalysis(
        {
          fileName: 'v2.pdf',
          filePath: 'v2.pdf',
          overallScore: 84,
          extractedData: { skills: ['JavaScript', 'Node.js', 'Docker'] },
          sectionScores: {},
          strengths: ['Strong metrics'],
          weaknesses: [],
          missingKeywords: [],
          recommendations: []
        },
        db
      );

      await saveJobMatch(
        {
          resumeAnalysisId: r2.id,
          resumeFile: 'v2.pdf',
          jobTitle: 'Backend Developer',
          jobSource: 'text',
          matchScore: 79,
          matchingSkills: ['Node.js'],
          missingSkills: ['Kubernetes'],
          importantKeywords: [],
          experienceComparison: {},
          relevantProjects: [],
          recommendations: ['Learn Kubernetes basics'],
          prepTopics: ['Kubernetes']
        },
        db
      );

      await saveGitHubAudit(
        {
          username: 'alexdev',
          profileUrl: 'https://github.com/alexdev',
          portfolioScore: 82,
          publicReposCount: 6,
          languages: { JavaScript: 4, Python: 2 },
          strengths: ['Clear READMEs'],
          weaknesses: [],
          repoObservations: [],
          suggestions: ['Add license']
        },
        db
      );

      await saveReadinessAssessment(
        {
          overallScore: 81,
          categoryScores: {},
          weightsUsed: {},
          strongestAreas: ['Resume Quality (84/100)'],
          weakestAreas: ['Job Alignment (79/100)'],
          nextActions: ['Keep practicing'],
          methodology: 'Weighted composite score'
        },
        db
      );

      await saveLearningRoadmap(
        {
          domain: 'Backend Development',
          skillLevel: 'Intermediate',
          hoursPerDay: 3,
          careerGoal: 'Backend Engineer',
          estimatedTotalWeeks: 7,
          phases: [{ title: 'Phase 1: Fundamentals', estimateLabel: 'Estimated ~2 weeks' }],
          nextSteps: ['Start Phase 1']
        },
        db
      );

      await saveInterviewSession(
        {
          domain: 'Backend Development',
          difficulty: 'Intermediate',
          questionCount: 2,
          evaluationMode: 'rule-based',
          overallScore: 78,
          qaResults: [],
          areasToRevise: ['Caching']
        },
        db
      );

      const history = await listHistory({ limit: 20 }, db);
      assert.equal(history.length, 7);

      const comparison = await compareHistoricalScores('resume', db);
      assert.equal(comparison.count, 2);
      assert.equal(comparison.delta, 16);
      assert.equal(comparison.best.score, 84);

      // Generate HTML + Markdown reports and link to r1.historyId
      const reportOut = await generateAndSaveReports({
        formats: ['html', 'md'],
        reportsDir,
        historyId: r1.historyId,
        db
      });

      assert.ok(fs.existsSync(reportOut.htmlPath));
      assert.ok(fs.existsSync(reportOut.mdPath));

      const htmlContent = fs.readFileSync(reportOut.htmlPath, 'utf8');
      const mdContent = fs.readFileSync(reportOut.mdPath, 'utf8');

      // Verify XSS escaping in HTML report
      assert.ok(htmlContent.includes('Alex &lt;Test&gt;'));
      assert.ok(!htmlContent.includes('Alex <Test>'));
      assert.ok(mdContent.includes('Backend Development'));
      assert.ok(mdContent.includes('81 / 100'));
    } finally {
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
