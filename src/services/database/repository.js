import fs from 'node:fs';
import path from 'node:path';
import { closeDatabase, getDatabase, loadDatabaseSync, openDatabase } from '../../database/connection.js';
import { getPaths } from '../../config/settings.js';
import { DatabaseError, FileError, ValidationError } from '../../utils/errors.js';

function parseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function resolveDb(db) {
  return db || (await getDatabase());
}

function recordHistory(db, { analysisType, referenceId, title, score, summary }) {
  const stmt = db.prepare(`
    INSERT INTO analysis_history (analysis_type, reference_id, title, score, summary)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(analysisType, referenceId ?? null, title, score ?? null, summary);
  return Number(result.lastInsertRowid);
}

// ============================================================================
// User Profile
// ============================================================================

export async function getUserProfile(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM user_profile WHERE id = 1').get();
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email || '',
    education: row.education || '',
    skillLevel: row.skill_level,
    targetCareer: row.target_career || '',
    preferredTechnologies: parseJson(row.preferred_technologies, []),
    learningHoursPerDay: Number(row.learning_hours_per_day),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function saveUserProfile(profile, db = null) {
  const conn = await resolveDb(db);
  try {
    const techsJson = JSON.stringify(profile.preferredTechnologies || []);
    const stmt = conn.prepare(`
      INSERT INTO user_profile (
        id, name, email, education, skill_level, target_career,
        preferred_technologies, learning_hours_per_day, updated_at
      )
      VALUES (1, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        email = excluded.email,
        education = excluded.education,
        skill_level = excluded.skill_level,
        target_career = excluded.target_career,
        preferred_technologies = excluded.preferred_technologies,
        learning_hours_per_day = excluded.learning_hours_per_day,
        updated_at = datetime('now')
    `);
    stmt.run(
      profile.name,
      profile.email || '',
      profile.education || '',
      profile.skillLevel || 'Beginner',
      profile.targetCareer || '',
      techsJson,
      Number(profile.learningHoursPerDay) || 2
    );
    return await getUserProfile(conn);
  } catch (err) {
    throw new DatabaseError(`Failed to save user profile: ${err.message}`, err);
  }
}

// ============================================================================
// Resume Analyses
// ============================================================================

export async function saveResumeAnalysis(analysis, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO resume_analyses (
        file_name, file_path, overall_score, extracted_data,
        section_scores, strengths, weaknesses, missing_keywords,
        recommendations, ai_enhanced
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      analysis.fileName,
      analysis.filePath,
      analysis.overallScore,
      JSON.stringify(analysis.extractedData || {}),
      JSON.stringify(analysis.sectionScores || {}),
      JSON.stringify(analysis.strengths || []),
      JSON.stringify(analysis.weaknesses || []),
      JSON.stringify(analysis.missingKeywords || []),
      JSON.stringify(analysis.recommendations || []),
      analysis.aiEnhanced ? 1 : 0
    );
    const id = Number(res.lastInsertRowid);
    const historyId = recordHistory(conn, {
      analysisType: 'resume',
      referenceId: id,
      title: `Resume ATS: ${analysis.fileName}`,
      score: analysis.overallScore,
      summary: `ATS compatibility score ${analysis.overallScore}/100 across ${Object.keys(analysis.sectionScores || {}).length} evaluated dimensions.`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save resume analysis: ${err.message}`, err);
  }
}

function hydrateResumeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    fileName: row.file_name,
    filePath: row.file_path,
    overallScore: Number(row.overall_score),
    extractedData: parseJson(row.extracted_data, {}),
    sectionScores: parseJson(row.section_scores, {}),
    strengths: parseJson(row.strengths, []),
    weaknesses: parseJson(row.weaknesses, []),
    missingKeywords: parseJson(row.missing_keywords, []),
    recommendations: parseJson(row.recommendations, []),
    aiEnhanced: Boolean(row.ai_enhanced),
    createdAt: row.created_at
  };
}

export async function getResumeAnalysisById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM resume_analyses WHERE id = ?').get(id);
  return hydrateResumeRow(row);
}

export async function getLatestResumeAnalysis(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM resume_analyses ORDER BY id DESC LIMIT 1').get();
  return hydrateResumeRow(row);
}

// ============================================================================
// Job Matches
// ============================================================================

export async function saveJobMatch(match, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO job_matches (
        resume_analysis_id, resume_file, job_title, job_source,
        match_score, matching_skills, missing_skills, important_keywords,
        experience_comparison, relevant_projects, recommendations, prep_topics
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      match.resumeAnalysisId ?? null,
      match.resumeFile,
      match.jobTitle || 'Target Role',
      match.jobSource || 'text',
      match.matchScore,
      JSON.stringify(match.matchingSkills || []),
      JSON.stringify(match.missingSkills || []),
      JSON.stringify(match.importantKeywords || []),
      JSON.stringify(match.experienceComparison || {}),
      JSON.stringify(match.relevantProjects || []),
      JSON.stringify(match.recommendations || []),
      JSON.stringify(match.prepTopics || [])
    );
    const id = Number(res.lastInsertRowid);
    const historyId = recordHistory(conn, {
      analysisType: 'job_match',
      referenceId: id,
      title: `Job Match: ${match.jobTitle || 'Target Role'}`,
      score: match.matchScore,
      summary: `Match score ${match.matchScore}/100 (${(match.matchingSkills || []).length} matched, ${(match.missingSkills || []).length} missing skills).`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save job match: ${err.message}`, err);
  }
}

function hydrateJobMatchRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    resumeAnalysisId: row.resume_analysis_id,
    resumeFile: row.resume_file,
    jobTitle: row.job_title,
    jobSource: row.job_source,
    matchScore: Number(row.match_score),
    matchingSkills: parseJson(row.matching_skills, []),
    missingSkills: parseJson(row.missing_skills, []),
    importantKeywords: parseJson(row.important_keywords, []),
    experienceComparison: parseJson(row.experience_comparison, {}),
    relevantProjects: parseJson(row.relevant_projects, []),
    recommendations: parseJson(row.recommendations, []),
    prepTopics: parseJson(row.prep_topics, []),
    createdAt: row.created_at
  };
}

export async function getJobMatchById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM job_matches WHERE id = ?').get(id);
  return hydrateJobMatchRow(row);
}

export async function getLatestJobMatch(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM job_matches ORDER BY id DESC LIMIT 1').get();
  return hydrateJobMatchRow(row);
}

// ============================================================================
// GitHub Audits
// ============================================================================

export async function saveGitHubAudit(audit, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO github_audits (
        username, profile_url, portfolio_score, public_repos_count,
        languages, strengths, weaknesses, repo_observations,
        suggestions, raw_summary
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      audit.username,
      audit.profileUrl,
      audit.portfolioScore,
      audit.publicReposCount || 0,
      JSON.stringify(audit.languages || {}),
      JSON.stringify(audit.strengths || []),
      JSON.stringify(audit.weaknesses || []),
      JSON.stringify(audit.repoObservations || []),
      JSON.stringify(audit.suggestions || []),
      JSON.stringify(audit.rawSummary || {})
    );
    const id = Number(res.lastInsertRowid);
    const historyId = recordHistory(conn, {
      analysisType: 'github',
      referenceId: id,
      title: `GitHub Audit: @${audit.username}`,
      score: audit.portfolioScore,
      summary: `Portfolio score ${audit.portfolioScore}/100 across ${audit.publicReposCount || 0} public repositories.`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save GitHub audit: ${err.message}`, err);
  }
}

function hydrateGitHubRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    profileUrl: row.profile_url,
    portfolioScore: Number(row.portfolio_score),
    publicReposCount: Number(row.public_repos_count),
    languages: parseJson(row.languages, {}),
    strengths: parseJson(row.strengths, []),
    weaknesses: parseJson(row.weaknesses, []),
    repoObservations: parseJson(row.repo_observations, []),
    suggestions: parseJson(row.suggestions, []),
    rawSummary: parseJson(row.raw_summary, {}),
    createdAt: row.created_at
  };
}

export async function getGitHubAuditById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM github_audits WHERE id = ?').get(id);
  return hydrateGitHubRow(row);
}

export async function getLatestGitHubAudit(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM github_audits ORDER BY id DESC LIMIT 1').get();
  return hydrateGitHubRow(row);
}

// ============================================================================
// Readiness Assessments
// ============================================================================

export async function saveReadinessAssessment(assessment, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO readiness_assessments (
        overall_score, category_scores, weights_used,
        strongest_areas, weakest_areas, next_actions, methodology
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      assessment.overallScore,
      JSON.stringify(assessment.categoryScores || {}),
      JSON.stringify(assessment.weightsUsed || {}),
      JSON.stringify(assessment.strongestAreas || []),
      JSON.stringify(assessment.weakestAreas || []),
      JSON.stringify(assessment.nextActions || []),
      assessment.methodology || ''
    );
    const id = Number(res.lastInsertRowid);
    const historyId = recordHistory(conn, {
      analysisType: 'readiness',
      referenceId: id,
      title: 'Career Readiness Assessment',
      score: assessment.overallScore,
      summary: `Overall readiness score ${assessment.overallScore}/100.`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save readiness assessment: ${err.message}`, err);
  }
}

function hydrateReadinessRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    overallScore: Number(row.overall_score),
    categoryScores: parseJson(row.category_scores, {}),
    weightsUsed: parseJson(row.weights_used, {}),
    strongestAreas: parseJson(row.strongest_areas, []),
    weakestAreas: parseJson(row.weakest_areas, []),
    nextActions: parseJson(row.next_actions, []),
    methodology: row.methodology,
    createdAt: row.created_at
  };
}

export async function getReadinessAssessmentById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM readiness_assessments WHERE id = ?').get(id);
  return hydrateReadinessRow(row);
}

export async function getLatestReadinessAssessment(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM readiness_assessments ORDER BY id DESC LIMIT 1').get();
  return hydrateReadinessRow(row);
}

// ============================================================================
// Learning Roadmaps
// ============================================================================

export async function saveLearningRoadmap(roadmap, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO learning_roadmaps (
        domain, skill_level, hours_per_day, career_goal,
        estimated_total_weeks, phases, next_steps
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      roadmap.domain,
      roadmap.skillLevel,
      roadmap.hoursPerDay,
      roadmap.careerGoal,
      roadmap.estimatedTotalWeeks,
      JSON.stringify(roadmap.phases || []),
      JSON.stringify(roadmap.nextSteps || [])
    );
    const id = Number(res.lastInsertRowid);
    // Seed trackable roadmap checklist items for topics & projects
    const insertProgress = conn.prepare(`
      INSERT INTO roadmap_progress (roadmap_id, phase_index, item_type, item_text, completed)
      VALUES (?, ?, ?, ?, 0)
    `);
    (roadmap.phases || []).forEach((phase, phaseIdx) => {
      for (const topic of phase.topics || []) {
        insertProgress.run(id, phaseIdx, 'topic', topic);
      }
      for (const project of phase.projects || []) {
        insertProgress.run(id, phaseIdx, 'project', project);
      }
    });

    const historyId = recordHistory(conn, {
      analysisType: 'roadmap',
      referenceId: id,
      title: `Roadmap: ${roadmap.domain}`,
      score: null,
      summary: `${roadmap.skillLevel} track (${roadmap.hoursPerDay} hrs/day) — estimated ~${roadmap.estimatedTotalWeeks} weeks.`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save learning roadmap: ${err.message}`, err);
  }
}

function hydrateRoadmapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    domain: row.domain,
    skillLevel: row.skill_level,
    hoursPerDay: Number(row.hours_per_day),
    careerGoal: row.career_goal,
    estimatedTotalWeeks: Number(row.estimated_total_weeks),
    phases: parseJson(row.phases, []),
    nextSteps: parseJson(row.next_steps, []),
    createdAt: row.created_at
  };
}

export async function getRoadmapById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM learning_roadmaps WHERE id = ?').get(id);
  return hydrateRoadmapRow(row);
}

export async function getLatestLearningRoadmap(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM learning_roadmaps ORDER BY id DESC LIMIT 1').get();
  return hydrateRoadmapRow(row);
}

// ============================================================================
// Interview Sessions
// ============================================================================

export async function saveInterviewSession(session, db = null) {
  const conn = await resolveDb(db);
  try {
    const stmt = conn.prepare(`
      INSERT INTO interview_sessions (
        domain, difficulty, question_count, evaluation_mode,
        overall_score, qa_results, areas_to_revise
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      session.domain,
      session.difficulty,
      session.questionCount,
      session.evaluationMode,
      session.overallScore,
      JSON.stringify(session.qaResults || []),
      JSON.stringify(session.areasToRevise || [])
    );
    const id = Number(res.lastInsertRowid);
    const historyId = recordHistory(conn, {
      analysisType: 'interview',
      referenceId: id,
      title: `Mock Interview: ${session.domain} (${session.difficulty})`,
      score: session.overallScore,
      summary: `${session.questionCount} questions (${session.evaluationMode} evaluation) — Score ${session.overallScore}/100.`
    });
    return { id, historyId };
  } catch (err) {
    throw new DatabaseError(`Failed to save interview session: ${err.message}`, err);
  }
}

function hydrateInterviewRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    domain: row.domain,
    difficulty: row.difficulty,
    questionCount: Number(row.question_count),
    evaluationMode: row.evaluation_mode,
    overallScore: Number(row.overall_score),
    qaResults: parseJson(row.qa_results, []),
    areasToRevise: parseJson(row.areas_to_revise, []),
    createdAt: row.created_at
  };
}

export async function getInterviewSessionById(id, db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM interview_sessions WHERE id = ?').get(id);
  return hydrateInterviewRow(row);
}

export async function getLatestInterviewSession(db = null) {
  const conn = await resolveDb(db);
  const row = conn.prepare('SELECT * FROM interview_sessions ORDER BY id DESC LIMIT 1').get();
  return hydrateInterviewRow(row);
}

// ============================================================================
// History & Reporting Links
// ============================================================================

export async function listHistory({ type = null, limit = 30 } = {}, db = null) {
  const conn = await resolveDb(db);
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 30));

  if (type) {
    return conn
      .prepare(
        'SELECT * FROM analysis_history WHERE analysis_type = ? ORDER BY id DESC LIMIT ?'
      )
      .all(type, safeLimit);
  }
  return conn
    .prepare('SELECT * FROM analysis_history ORDER BY id DESC LIMIT ?')
    .all(safeLimit);
}

export async function getHistoryEntryById(id, db = null) {
  const conn = await resolveDb(db);
  return conn.prepare('SELECT * FROM analysis_history WHERE id = ?').get(id) || null;
}

export async function attachReportPaths(historyId, { htmlPath = '', mdPath = '' }, db = null) {
  const conn = await resolveDb(db);
  const current = await getHistoryEntryById(historyId, conn);
  if (!current) return;
  conn
    .prepare(
      'UPDATE analysis_history SET report_html_path = ?, report_md_path = ? WHERE id = ?'
    )
    .run(
      htmlPath || current.report_html_path || '',
      mdPath || current.report_md_path || '',
      historyId
    );
}

export async function compareHistoricalScores(analysisType, db = null) {
  const conn = await resolveDb(db);
  const rows = conn
    .prepare(
      `SELECT id, title, score, created_at
       FROM analysis_history
       WHERE analysis_type = ? AND score IS NOT NULL
       ORDER BY id ASC`
    )
    .all(analysisType);

  if (rows.length === 0) {
    return { count: 0, entries: [], latest: null, previous: null, delta: null, best: null };
  }

  const latest = rows[rows.length - 1];
  const previous = rows.length >= 2 ? rows[rows.length - 2] : null;
  const delta = previous ? Number((latest.score - previous.score).toFixed(1)) : null;
  const best = rows.reduce((max, item) => (item.score > max.score ? item : max), rows[0]);

  return {
    count: rows.length,
    entries: rows,
    latest,
    previous,
    delta,
    best
  };
}

export async function getRecordForHistoryEntry(entry, db = null) {
  if (!entry || !entry.reference_id) return null;
  switch (entry.analysis_type) {
    case 'resume':
      return await getResumeAnalysisById(entry.reference_id, db);
    case 'job_match':
      return await getJobMatchById(entry.reference_id, db);
    case 'github':
      return await getGitHubAuditById(entry.reference_id, db);
    case 'readiness':
      return await getReadinessAssessmentById(entry.reference_id, db);
    case 'roadmap':
      return await getRoadmapById(entry.reference_id, db);
    case 'interview':
      return await getInterviewSessionById(entry.reference_id, db);
    default:
      return null;
  }
}


// ============================================================================
// Roadmap Task Progress
// ============================================================================

export async function getRoadmapProgress(roadmapId, db = null) {
  const conn = await resolveDb(db);
  return conn
    .prepare(
      'SELECT id, roadmap_id, phase_index, item_type, item_text, completed, updated_at FROM roadmap_progress WHERE roadmap_id = ? ORDER BY phase_index ASC, id ASC'
    )
    .all(roadmapId)
    .map((r) => ({
      id: r.id,
      roadmapId: r.roadmap_id,
      phaseIndex: r.phase_index,
      itemType: r.item_type,
      itemText: r.item_text,
      completed: Boolean(r.completed),
      updatedAt: r.updated_at
    }));
}

export async function toggleRoadmapProgressItem(itemId, completed, db = null) {
  const conn = await resolveDb(db);
  conn
    .prepare(
      "UPDATE roadmap_progress SET completed = ?, updated_at = datetime('now') WHERE id = ?"
    )
    .run(completed ? 1 : 0, itemId);
  const row = conn
    .prepare('SELECT * FROM roadmap_progress WHERE id = ?')
    .get(itemId);
  if (!row) return null;
  return {
    id: row.id,
    roadmapId: row.roadmap_id,
    phaseIndex: row.phase_index,
    itemType: row.item_type,
    itemText: row.item_text,
    completed: Boolean(row.completed),
    updatedAt: row.updated_at
  };
}

// ============================================================================
// Job Applications Tracker
// ============================================================================

function hydrateJobApplication(row) {
  if (!row) return null;
  return {
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status,
    location: row.location || '',
    jobUrl: row.job_url || '',
    salaryRange: row.salary_range || '',
    appliedDate: row.applied_date || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function listJobApplications(db = null) {
  const conn = await resolveDb(db);
  return conn
    .prepare('SELECT * FROM job_applications ORDER BY updated_at DESC, id DESC')
    .all()
    .map(hydrateJobApplication);
}

export async function createJobApplication(data, db = null) {
  const conn = await resolveDb(db);
  const res = conn
    .prepare(`
      INSERT INTO job_applications (company, role, status, location, job_url, salary_range, applied_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      data.company,
      data.role,
      data.status || 'Saved',
      data.location || '',
      data.jobUrl || '',
      data.salaryRange || '',
      data.appliedDate || '',
      data.notes || ''
    );
  const row = conn
    .prepare('SELECT * FROM job_applications WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return hydrateJobApplication(row);
}

export async function updateJobApplication(id, patch, db = null) {
  const conn = await resolveDb(db);
  const existing = conn.prepare('SELECT * FROM job_applications WHERE id = ?').get(id);
  if (!existing) return null;

  conn
    .prepare(`
      UPDATE job_applications
      SET company = ?, role = ?, status = ?, location = ?, job_url = ?,
          salary_range = ?, applied_date = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `)
    .run(
      patch.company ?? existing.company,
      patch.role ?? existing.role,
      patch.status ?? existing.status,
      patch.location ?? existing.location,
      patch.jobUrl ?? existing.job_url,
      patch.salaryRange ?? existing.salary_range,
      patch.appliedDate ?? existing.applied_date,
      patch.notes ?? existing.notes,
      id
    );
  return hydrateJobApplication(conn.prepare('SELECT * FROM job_applications WHERE id = ?').get(id));
}

export async function deleteJobApplication(id, db = null) {
  const conn = await resolveDb(db);
  const res = conn.prepare('DELETE FROM job_applications WHERE id = ?').run(id);
  return res.changes > 0;
}

// ============================================================================
// DSA Tracker
// ============================================================================

function hydrateDsaProblem(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    topic: row.topic,
    difficulty: row.difficulty,
    platform: row.platform || 'LeetCode',
    status: row.status,
    problemUrl: row.problem_url || '',
    notes: row.notes || '',
    solvedAt: row.solved_at || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function listDsaProblems(db = null) {
  const conn = await resolveDb(db);
  return conn
    .prepare('SELECT * FROM dsa_problems ORDER BY updated_at DESC, id DESC')
    .all()
    .map(hydrateDsaProblem);
}

export async function createDsaProblem(data, db = null) {
  const conn = await resolveDb(db);
  const status = data.status || 'Todo';
  const solvedAt = status === 'Solved' ? data.solvedAt || new Date().toISOString().slice(0, 10) : '';
  const res = conn
    .prepare(`
      INSERT INTO dsa_problems (title, topic, difficulty, platform, status, problem_url, notes, solved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      data.title,
      data.topic,
      data.difficulty || 'Medium',
      data.platform || 'LeetCode',
      status,
      data.problemUrl || '',
      data.notes || '',
      solvedAt
    );
  const row = conn
    .prepare('SELECT * FROM dsa_problems WHERE id = ?')
    .get(Number(res.lastInsertRowid));
  return hydrateDsaProblem(row);
}

export async function updateDsaProblem(id, patch, db = null) {
  const conn = await resolveDb(db);
  const existing = conn.prepare('SELECT * FROM dsa_problems WHERE id = ?').get(id);
  if (!existing) return null;

  const nextStatus = patch.status ?? existing.status;
  const nextSolvedAt =
    nextStatus === 'Solved'
      ? existing.solved_at || new Date().toISOString().slice(0, 10)
      : patch.solvedAt ?? '';

  conn
    .prepare(`
      UPDATE dsa_problems
      SET title = ?, topic = ?, difficulty = ?, platform = ?, status = ?,
          problem_url = ?, notes = ?, solved_at = ?, updated_at = datetime('now')
      WHERE id = ?
    `)
    .run(
      patch.title ?? existing.title,
      patch.topic ?? existing.topic,
      patch.difficulty ?? existing.difficulty,
      patch.platform ?? existing.platform,
      nextStatus,
      patch.problemUrl ?? existing.problem_url,
      patch.notes ?? existing.notes,
      nextSolvedAt,
      id
    );
  return hydrateDsaProblem(conn.prepare('SELECT * FROM dsa_problems WHERE id = ?').get(id));
}

export async function deleteDsaProblem(id, db = null) {
  const conn = await resolveDb(db);
  const res = conn.prepare('DELETE FROM dsa_problems WHERE id = ?').run(id);
  return res.changes > 0;
}

// ============================================================================
// Global Search
// ============================================================================

export async function searchAllRecords(query, db = null) {
  const conn = await resolveDb(db);
  const q = `%${String(query || '').trim()}%`;
  if (q === '%%') {
    return { history: [], jobs: [], dsa: [] };
  }

  const history = conn
    .prepare(
      'SELECT id, analysis_type, title, score, summary, created_at FROM analysis_history WHERE title LIKE ? OR summary LIKE ? ORDER BY id DESC LIMIT 8'
    )
    .all(q, q);

  const jobs = conn
    .prepare(
      'SELECT id, company, role, status, updated_at FROM job_applications WHERE company LIKE ? OR role LIKE ? OR notes LIKE ? ORDER BY id DESC LIMIT 8'
    )
    .all(q, q, q);

  const dsa = conn
    .prepare(
      'SELECT id, title, topic, difficulty, status FROM dsa_problems WHERE title LIKE ? OR topic LIKE ? OR notes LIKE ? ORDER BY id DESC LIMIT 8'
    )
    .all(q, q, q);

  return { history, jobs, dsa };
}


// ============================================================================
// Interview Sessions History, Project Analyses, Export, Backup & Restore
// ============================================================================

export async function listInterviewSessions(limit = 20, db = null) {
  const conn = await resolveDb(db);
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20));
  return conn
    .prepare('SELECT * FROM interview_sessions ORDER BY id DESC LIMIT ?')
    .all(safeLimit)
    .map(hydrateInterviewRow);
}

export async function saveProjectAnalysis(projectResult, db = null) {
  const conn = await resolveDb(db);
  const historyId = recordHistory(conn, {
    analysisType: 'project',
    referenceId: null,
    title: `${projectResult.mode === 'review' ? 'Project Review' : 'Project Analyze'}: ${projectResult.projectName}`,
    score: projectResult.score,
    summary: `${projectResult.totalFiles} files, ${projectResult.totalLines} lines across ${Object.keys(projectResult.languages || {}).join(', ') || 'unknown stack'}.`
  });
  return { historyId };
}

export async function exportAllData(db = null) {
  const conn = await resolveDb(db);
  const [profile, resume, jobMatch, github, readiness, roadmap, interviews, jobs, dsa, history] =
    await Promise.all([
      getUserProfile(conn),
      getLatestResumeAnalysis(conn),
      getLatestJobMatch(conn),
      getLatestGitHubAudit(conn),
      getLatestReadinessAssessment(conn),
      getLatestLearningRoadmap(conn),
      listInterviewSessions(50, conn),
      listJobApplications(conn),
      listDsaProblems(conn),
      listHistory({ limit: 200 }, conn)
    ]);

  const roadmapProgress = roadmap ? await getRoadmapProgress(roadmap.id, conn) : [];

  return {
    exportedAt: new Date().toISOString(),
    profile,
    latestAssessments: {
      resume,
      jobMatch,
      github,
      readiness,
      roadmap,
      roadmapProgress
    },
    interviewSessions: interviews,
    jobApplications: jobs,
    dsaProblems: dsa,
    history
  };
}

export async function backupDatabase(customTargetPath = null, db = null) {
  const conn = await resolveDb(db);
  const { dataDir } = getPaths();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const targetPath = customTargetPath
    ? path.resolve(customTargetPath)
    : path.join(dataDir, 'backups', `devpilot-backup-${stamp}.db`);

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }

  try {
    conn.prepare('VACUUM INTO ?').run(targetPath);
  } catch (err) {
    throw new DatabaseError(`Database backup failed: ${err.message}`, err);
  }

  // Verify the backup opens cleanly
  const verifyDb = await openDatabase(targetPath);
  let tableCount = 0;
  try {
    tableCount = Number(
      verifyDb
        .prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table'")
        .get()?.count || 0
    );
  } finally {
    verifyDb.close();
  }

  const stat = fs.statSync(targetPath);
  return {
    backupPath: targetPath,
    sizeBytes: stat.size,
    tableCount
  };
}

export async function restoreDatabase(backupFilePath, targetDbPath = null) {
  if (!backupFilePath || typeof backupFilePath !== 'string') {
    throw new ValidationError('Backup file path is required.');
  }
  const resolvedBackup = path.resolve(backupFilePath.trim().replace(/^["']|["']$/g, ''));
  if (!fs.existsSync(resolvedBackup) || !fs.statSync(resolvedBackup).isFile()) {
    throw new FileError(`Backup file not found: ${resolvedBackup}`);
  }

  // Check SQLite magic header "SQLite format 3\0"
  const fd = fs.openSync(resolvedBackup, 'r');
  try {
    const header = Buffer.alloc(16);
    const bytes = fs.readSync(fd, header, 0, 16, 0);
    if (bytes < 16 || header.toString('ascii', 0, 15) !== 'SQLite format 3') {
      throw new FileError('Invalid backup file: not a valid SQLite 3 database.');
    }
  } finally {
    fs.closeSync(fd);
  }

  // Verify required tables exist in backup read-only before running migrations or touching active DB
  const DatabaseSync = await loadDatabaseSync();
  let checkDb = null;
  try {
    checkDb = new DatabaseSync(resolvedBackup, { readOnly: true });
    const tables = checkDb
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((r) => r.name);
    if (!tables.includes('analysis_history') || !tables.includes('schema_migrations')) {
      throw new ValidationError('Backup file does not appear to be a valid DevPilot database.');
    }
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new DatabaseError(`Failed to inspect backup database "${resolvedBackup}": ${err.message}`, err);
  } finally {
    if (checkDb) {
      try {
        checkDb.close();
      } catch {
        // Ignore close cleanup failure
      }
    }
  }

  const destPath = targetDbPath ? path.resolve(targetDbPath) : getPaths().dbPath;
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  // Create a safety pre-restore snapshot if an active DB exists
  let preRestoreBackup = null;
  if (fs.existsSync(destPath)) {
    const safetyDir = path.join(path.dirname(destPath), 'backups');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    preRestoreBackup = path.join(safetyDir, `pre-restore-${stamp}.db`);
    if (targetDbPath) {
      const existingDb = await openDatabase(destPath);
      try {
        await backupDatabase(preRestoreBackup, existingDb);
      } finally {
        existingDb.close();
      }
    } else {
      await backupDatabase(preRestoreBackup);
    }
  }

  closeDatabase();

  // Remove stale WAL/SHM files so restored DB starts cleanly
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(`${destPath}${suffix}`)) {
      fs.unlinkSync(`${destPath}${suffix}`);
    }
  }

  fs.copyFileSync(resolvedBackup, destPath);

  // Re-open and verify migrations
  const reopened = await openDatabase(destPath);
  if (!targetDbPath) {
    reopened.close();
    await getDatabase();
  } else {
    reopened.close();
  }

  return {
    restoredFrom: resolvedBackup,
    restoredTo: destPath,
    preRestoreBackup
  };
}
