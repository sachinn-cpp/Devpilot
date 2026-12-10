import { READINESS_WEIGHTS } from '../../config/settings.js';
import {
  getLatestGitHubAudit,
  getLatestJobMatch,
  getLatestResumeAnalysis,
  getUserProfile
} from '../../services/database/repository.js';

/**
 * Compute transparent Career Readiness Score from verified local assessments.
 * Missing assessments score 0 and are explicitly marked "not_assessed" — never fabricated.
 */
export function calculateReadinessScore(
  { profile = null, resumeAnalysis = null, githubAudit = null, jobMatch = null },
  customWeights = null
) {
  const hasJobMatch = Boolean(jobMatch);
  const weights =
    customWeights ||
    (hasJobMatch ? READINESS_WEIGHTS.withJobMatch : READINESS_WEIGHTS.withoutJobMatch);

  // 1. Resume Quality (0-100)
  const resumeScore = resumeAnalysis ? Math.round(resumeAnalysis.overallScore) : 0;
  const resumeStatus = resumeAnalysis ? 'assessed' : 'not_assessed';

  // 2. Technical Skills (0-100)
  // Verified from resume skills + GitHub languages (profile preferred technologies give small baseline awareness only, capped low so unverified claims don't inflate score)
  const resumeSkillsCount = resumeAnalysis?.extractedData?.skills?.length || 0;
  const githubLangCount = githubAudit ? Object.keys(githubAudit.languages || {}).length : 0;
  const profileTechCount = profile?.preferredTechnologies?.length || 0;

  let skillsScore = 0;
  let skillsStatus = 'not_assessed';
  if (resumeAnalysis || githubAudit) {
    const resumeSkillPts = Math.min(70, resumeSkillsCount * 6);
    const ghLangPts = Math.min(30, githubLangCount * 8);
    skillsScore = Math.min(100, Math.round(resumeSkillPts + ghLangPts));
    skillsStatus = resumeAnalysis && githubAudit ? 'assessed' : 'partial';
  } else if (profileTechCount > 0) {
    // Only self-declared profile technologies exist — capped at 25% until verified via resume or GitHub
    skillsScore = Math.min(25, profileTechCount * 5);
    skillsStatus = 'partial';
  }

  // 3. Project Portfolio (0-100)
  let projectsScore = 0;
  let projectsStatus = 'not_assessed';
  if (resumeAnalysis && githubAudit) {
    const resumeProjPct = resumeAnalysis.sectionScores?.projectsPortfolio?.pct || 0;
    const ghOriginal = githubAudit.rawSummary?.active90Days !== undefined
      ? Math.min(100, (githubAudit.originalReposCount ?? (githubAudit.repoObservations?.length || 0)) * 18)
      : Math.round(githubAudit.portfolioScore);
    projectsScore = Math.round(resumeProjPct * 0.45 + Math.min(100, (ghOriginal * 0.5 + githubAudit.portfolioScore * 0.5)) * 0.55);
    projectsStatus = 'assessed';
  } else if (resumeAnalysis) {
    projectsScore = Math.round((resumeAnalysis.sectionScores?.projectsPortfolio?.pct || 0) * 0.75);
    projectsStatus = 'partial';
  } else if (githubAudit) {
    projectsScore = Math.round(githubAudit.portfolioScore * 0.85);
    projectsStatus = 'partial';
  }

  // 4. GitHub Profile (0-100)
  const githubScore = githubAudit ? Math.round(githubAudit.portfolioScore) : 0;
  const githubStatus = githubAudit ? 'assessed' : 'not_assessed';

  // 5. Job Description Alignment (0-100, only when jobMatch exists)
  const jobMatchScore = jobMatch ? Math.round(jobMatch.matchScore) : 0;
  const jobMatchStatus = jobMatch ? 'assessed' : 'not_assessed';

  const categoryScores = {
    resume: { label: 'Resume Quality', score: resumeScore, weight: weights.resume, status: resumeStatus },
    skills: { label: 'Technical Skills', score: skillsScore, weight: weights.skills, status: skillsStatus },
    projects: { label: 'Project Portfolio', score: projectsScore, weight: weights.projects, status: projectsStatus },
    github: { label: 'GitHub Profile', score: githubScore, weight: weights.github, status: githubStatus },
    jobMatch: { label: 'Job Alignment', score: jobMatchScore, weight: weights.jobMatch, status: jobMatchStatus }
  };

  const overallScore = Math.min(
    100,
    Math.round(
      resumeScore * weights.resume +
        skillsScore * weights.skills +
        projectsScore * weights.projects +
        githubScore * weights.github +
        jobMatchScore * (weights.jobMatch || 0)
    )
  );

  // Identify strongest and weakest evaluated/applicable areas
  const activeCategories = Object.values(categoryScores).filter((c) => c.weight > 0);
  const sortedDesc = [...activeCategories].sort((a, b) => b.score - a.score);
  const strongestAreas = sortedDesc
    .filter((c) => c.score >= 60)
    .slice(0, 3)
    .map((c) => `${c.label} (${c.score}/100)`);

  const weakestAreas = [...activeCategories]
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((c) =>
      c.status === 'not_assessed'
        ? `${c.label} (Not assessed yet — 0/100)`
        : `${c.label} (${c.score}/100)`
    );

  // Actionable next steps based strictly on observed gaps
  const nextActions = [];
  if (!resumeAnalysis) {
    nextActions.push('Run Resume ATS Analyzer on your PDF resume to verify resume structure and keywords.');
  } else if (resumeScore < 75) {
    nextActions.push('Improve your resume ATS score by addressing missing sections and quantifying project impact.');
  }
  if (!githubAudit) {
    nextActions.push('Run GitHub Portfolio Auditor on your public username to verify code and documentation quality.');
  } else if (githubScore < 75) {
    nextActions.push('Strengthen your GitHub portfolio with detailed READMEs, descriptions, and recent public commits.');
  }
  if (!jobMatch) {
    nextActions.push('Run Job Description Matcher against a target role to measure role-specific alignment.');
  } else if (jobMatchScore < 70) {
    nextActions.push(`Close missing job-match skills (${(jobMatch.missingSkills || []).slice(0, 4).join(', ')}).`);
  }
  if (!profile) {
    nextActions.push('Set up your User Profile so roadmaps and career coaching reflect your target career.');
  }

  const methodology = [
    `Weighted composite score out of 100 (${hasJobMatch ? 'with Job Match weights' : 'without Job Match weights'}).`,
    `Weights: Resume ${Math.round(weights.resume * 100)}%, Technical Skills ${Math.round(weights.skills * 100)}%, Projects ${Math.round(weights.projects * 100)}%, GitHub ${Math.round(weights.github * 100)}%${hasJobMatch ? `, Job Alignment ${Math.round(weights.jobMatch * 100)}%` : ''}.`,
    'Unassessed categories score 0 and are never fabricated; self-reported profile skills without resume/GitHub verification are capped at 25/100.'
  ].join(' ');

  return {
    overallScore,
    categoryScores,
    weightsUsed: weights,
    strongestAreas: strongestAreas.length > 0 ? strongestAreas : ['No category has reached >= 60/100 yet.'],
    weakestAreas,
    nextActions,
    methodology,
    sourcesUsed: {
      hasProfile: Boolean(profile),
      resumeAnalysisId: resumeAnalysis?.id || null,
      githubAuditId: githubAudit?.id || null,
      jobMatchId: jobMatch?.id || null
    }
  };
}

export async function computeCurrentReadinessFromDb(db = null, customWeights = null) {
  const [profile, resumeAnalysis, githubAudit, jobMatch] = await Promise.all([
    getUserProfile(db),
    getLatestResumeAnalysis(db),
    getLatestGitHubAudit(db),
    getLatestJobMatch(db)
  ]);

  return calculateReadinessScore({ profile, resumeAnalysis, githubAudit, jobMatch }, customWeights);
}
