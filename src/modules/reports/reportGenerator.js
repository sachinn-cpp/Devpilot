import fs from 'node:fs';
import path from 'node:path';
import { getPaths } from '../../config/settings.js';
import { sanitizeFilename } from '../../utils/validators.js';
import {
  attachReportPaths,
  getLatestGitHubAudit,
  getLatestInterviewSession,
  getLatestJobMatch,
  getLatestLearningRoadmap,
  getLatestReadinessAssessment,
  getLatestResumeAnalysis,
  getUserProfile
} from '../../services/database/repository.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatListMd(items) {
  if (!items || items.length === 0) return '- _None noted_\n';
  return items.map((item) => `- ${item}`).join('\n') + '\n';
}

function formatListHtml(items) {
  if (!items || items.length === 0) return '<p class="muted">None noted.</p>';
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}

/**
 * Assemble a unified report payload from available database records or explicit data.
 */
export async function gatherComprehensiveReportData(db = null) {
  const [profile, resume, jobMatch, github, readiness, roadmap, interview] = await Promise.all([
    getUserProfile(db),
    getLatestResumeAnalysis(db),
    getLatestJobMatch(db),
    getLatestGitHubAudit(db),
    getLatestReadinessAssessment(db),
    getLatestLearningRoadmap(db),
    getLatestInterviewSession(db)
  ]);

  const scores = [];
  if (readiness) scores.push({ label: 'Career Readiness', score: readiness.overallScore });
  if (resume) scores.push({ label: 'Resume ATS Compatibility', score: resume.overallScore });
  if (jobMatch) scores.push({ label: `Job Match (${jobMatch.jobTitle})`, score: jobMatch.matchScore });
  if (github) scores.push({ label: `GitHub Portfolio (@${github.username})`, score: github.portfolioScore });
  if (interview) scores.push({ label: `Mock Interview (${interview.domain})`, score: interview.overallScore });

  const strengths = [
    ...(resume?.strengths || []),
    ...(github?.strengths || []),
    ...(readiness?.strongestAreas?.map((a) => `Readiness strength: ${a}`) || [])
  ];

  const weaknesses = [
    ...(resume?.weaknesses || []),
    ...(github?.weaknesses || []),
    ...(readiness?.weakestAreas?.map((a) => `Readiness focus: ${a}`) || [])
  ];

  const recommendations = [
    ...(resume?.recommendations || []),
    ...(jobMatch?.recommendations || []),
    ...(github?.suggestions || [])
  ];

  const nextSteps = [
    ...(readiness?.nextActions || []),
    ...(roadmap?.nextSteps || [])
  ];

  return {
    title: 'DevPilot Developer Career Intelligence Report',
    generatedAt: new Date().toISOString(),
    profile,
    scores,
    details: { resume, jobMatch, github, readiness, roadmap, interview },
    strengths: Array.from(new Set(strengths)),
    weaknesses: Array.from(new Set(weaknesses)),
    recommendations: Array.from(new Set(recommendations)),
    nextSteps: Array.from(new Set(nextSteps))
  };
}

export function renderMarkdownReport(reportData) {
  const { title, generatedAt, profile, scores, details, strengths, weaknesses, recommendations, nextSteps } = reportData;
  const lines = [];

  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`**Analysis Date:** ${generatedAt}`);
  lines.push('');

  lines.push('## User Profile');
  if (profile) {
    lines.push(`- **Name:** ${profile.name}`);
    if (profile.email) lines.push(`- **Email:** ${profile.email}`);
    if (profile.education) lines.push(`- **Education:** ${profile.education}`);
    lines.push(`- **Skill Level:** ${profile.skillLevel}`);
    if (profile.targetCareer) lines.push(`- **Target Career:** ${profile.targetCareer}`);
    if (profile.preferredTechnologies?.length) {
      lines.push(`- **Preferred Technologies:** ${profile.preferredTechnologies.join(', ')}`);
    }
    lines.push(`- **Learning Commitment:** ${profile.learningHoursPerDay} hrs/day`);
  } else {
    lines.push('_No local user profile configured yet._');
  }
  lines.push('');

  lines.push('## Overall Scores');
  if (scores.length > 0) {
    lines.push('| Assessment | Score |');
    lines.push('| --- | ---: |');
    for (const s of scores) {
      lines.push(`| ${s.label} | ${s.score} / 100 |`);
    }
  } else {
    lines.push('_No scored assessments recorded yet._');
  }
  lines.push('');

  lines.push('## Detailed Results');
  if (details.resume) {
    lines.push(`### Resume ATS Analysis (${details.resume.fileName})`);
    lines.push(`- **Overall Score:** ${details.resume.overallScore}/100`);
    lines.push(`- **Detected Skills:** ${(details.resume.extractedData?.skills || []).join(', ') || 'None'}`);
    lines.push(`- **Missing Keywords:** ${(details.resume.missingKeywords || []).join(', ') || 'None'}`);
    lines.push('');
  }
  if (details.jobMatch) {
    lines.push(`### Job Description Match (${details.jobMatch.jobTitle})`);
    lines.push(`- **Match Score:** ${details.jobMatch.matchScore}/100`);
    lines.push(`- **Matching Skills:** ${(details.jobMatch.matchingSkills || []).join(', ') || 'None'}`);
    lines.push(`- **Missing Skills:** ${(details.jobMatch.missingSkills || []).join(', ') || 'None'}`);
    lines.push('');
  }
  if (details.github) {
    lines.push(`### GitHub Portfolio Audit (@${details.github.username})`);
    lines.push(`- **Portfolio Score:** ${details.github.portfolioScore}/100`);
    lines.push(`- **Public Repositories:** ${details.github.publicReposCount}`);
    lines.push(`- **Languages:** ${Object.keys(details.github.languages || {}).join(', ') || 'None'}`);
    lines.push('');
  }
  if (details.readiness) {
    lines.push('### Career Readiness Breakdown');
    lines.push(`- **Overall Readiness:** ${details.readiness.overallScore}/100`);
    lines.push(`- **Methodology:** ${details.readiness.methodology}`);
    lines.push('');
  }
  if (details.roadmap) {
    lines.push(`### Personalized Learning Roadmap (${details.roadmap.domain})`);
    lines.push(`- **Skill Level:** ${details.roadmap.skillLevel} | **Study Pace:** ${details.roadmap.hoursPerDay} hrs/day | **Estimated Duration:** ~${details.roadmap.estimatedTotalWeeks} weeks`);
    for (const phase of details.roadmap.phases || []) {
      lines.push(`- **${phase.title}:** ${phase.estimateLabel}`);
    }
    lines.push('');
  }
  if (details.interview) {
    lines.push(`### Mock Technical Interview (${details.interview.domain} - ${details.interview.difficulty})`);
    lines.push(`- **Score:** ${details.interview.overallScore}/100 (${details.interview.evaluationMode})`);
    lines.push(`- **Areas to Revise:** ${(details.interview.areasToRevise || []).join('; ')}`);
    lines.push('');
  }

  lines.push('## Strengths');
  lines.push(formatListMd(strengths));

  lines.push('## Weaknesses');
  lines.push(formatListMd(weaknesses));

  lines.push('## Recommendations');
  lines.push(formatListMd(recommendations));

  lines.push('## Next Steps');
  lines.push(formatListMd(nextSteps));

  lines.push('---');
  lines.push('_Generated locally by DevPilot. Scores and estimates are guidance heuristics and do not guarantee hiring outcomes._');
  return lines.join('\n');
}

export function renderHtmlReport(reportData) {
  const { title, generatedAt, profile, scores, details, strengths, weaknesses, recommendations, nextSteps } = reportData;

  const scoreCardsHtml =
    scores.length > 0
      ? scores
          .map((s) => {
            const pct = Math.max(0, Math.min(100, Math.round(s.score)));
            const color = pct >= 75 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626';
            return `
              <div class="score-card">
                <div class="score-label">${escapeHtml(s.label)}</div>
                <div class="score-value" style="color:${color}">${pct}<span>/100</span></div>
                <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
              </div>
            `;
          })
          .join('')
      : '<p class="muted">No scored assessments recorded yet.</p>';

  const profileHtml = profile
    ? `
      <div class="kv-grid">
        <div><strong>Name:</strong> ${escapeHtml(profile.name)}</div>
        <div><strong>Skill Level:</strong> ${escapeHtml(profile.skillLevel)}</div>
        <div><strong>Target Career:</strong> ${escapeHtml(profile.targetCareer || 'Not set')}</div>
        <div><strong>Education:</strong> ${escapeHtml(profile.education || 'Not set')}</div>
        <div><strong>Preferred Tech:</strong> ${escapeHtml((profile.preferredTechnologies || []).join(', ') || 'None')}</div>
        <div><strong>Study Pace:</strong> ${escapeHtml(profile.learningHoursPerDay)} hrs/day</div>
      </div>
    `
    : '<p class="muted">No local user profile configured yet.</p>';

  const detailBlocks = [];
  if (details.resume) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>Resume ATS Analysis — ${escapeHtml(details.resume.fileName)}</h3>
        <p><strong>Score:</strong> ${escapeHtml(details.resume.overallScore)}/100</p>
        <p><strong>Skills Detected:</strong> ${escapeHtml((details.resume.extractedData?.skills || []).join(', ') || 'None')}</p>
        <p><strong>Missing Keywords:</strong> ${escapeHtml((details.resume.missingKeywords || []).join(', ') || 'None')}</p>
      </div>
    `);
  }
  if (details.jobMatch) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>Job Description Match — ${escapeHtml(details.jobMatch.jobTitle)}</h3>
        <p><strong>Match Score:</strong> ${escapeHtml(details.jobMatch.matchScore)}/100</p>
        <p><strong>Matching Skills:</strong> ${escapeHtml((details.jobMatch.matchingSkills || []).join(', ') || 'None')}</p>
        <p><strong>Missing Skills:</strong> ${escapeHtml((details.jobMatch.missingSkills || []).join(', ') || 'None')}</p>
      </div>
    `);
  }
  if (details.github) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>GitHub Portfolio Audit — @${escapeHtml(details.github.username)}</h3>
        <p><strong>Portfolio Score:</strong> ${escapeHtml(details.github.portfolioScore)}/100 | <strong>Public Repos:</strong> ${escapeHtml(details.github.publicReposCount)}</p>
        <p><strong>Languages:</strong> ${escapeHtml(Object.keys(details.github.languages || {}).join(', ') || 'None')}</p>
      </div>
    `);
  }
  if (details.readiness) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>Career Readiness Methodology</h3>
        <p><strong>Overall Readiness:</strong> ${escapeHtml(details.readiness.overallScore)}/100</p>
        <p class="muted">${escapeHtml(details.readiness.methodology)}</p>
      </div>
    `);
  }
  if (details.roadmap) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>Learning Roadmap — ${escapeHtml(details.roadmap.domain)}</h3>
        <p><strong>Track:</strong> ${escapeHtml(details.roadmap.skillLevel)} | <strong>Estimated Total:</strong> ~${escapeHtml(details.roadmap.estimatedTotalWeeks)} weeks</p>
        <ul>${(details.roadmap.phases || []).map((p) => `<li><strong>${escapeHtml(p.title)}:</strong> ${escapeHtml(p.estimateLabel)}</li>`).join('')}</ul>
      </div>
    `);
  }
  if (details.interview) {
    detailBlocks.push(`
      <div class="detail-box">
        <h3>Mock Technical Interview — ${escapeHtml(details.interview.domain)}</h3>
        <p><strong>Difficulty:</strong> ${escapeHtml(details.interview.difficulty)} | <strong>Score:</strong> ${escapeHtml(details.interview.overallScore)}/100 (${escapeHtml(details.interview.evaluationMode)})</p>
        <p><strong>Areas to Revise:</strong> ${escapeHtml((details.interview.areasToRevise || []).join('; '))}</p>
      </div>
    `);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root { --bg: #f8fafc; --card: #ffffff; --text: #0f172a; --muted: #64748b; --border: #e2e8f0; --accent: #0284c7; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 2rem 1rem; line-height: 1.6; }
    .container { max-width: 960px; margin: 0 auto; }
    header { background: #0f172a; color: #f8fafc; padding: 2rem; border-radius: 12px; margin-bottom: 1.5rem; }
    header h1 { margin: 0 0 0.25rem; font-size: 1.75rem; }
    header .meta { color: #94a3b8; font-size: 0.9rem; }
    section { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 1.5rem; margin-bottom: 1.25rem; }
    h2 { margin-top: 0; font-size: 1.2rem; border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; color: var(--accent); }
    .score-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; }
    .score-card { border: 1px solid var(--border); border-radius: 8px; padding: 1rem; background: #fcfcfd; }
    .score-label { font-size: 0.85rem; color: var(--muted); font-weight: 600; }
    .score-value { font-size: 1.6rem; font-weight: 700; margin: 0.3rem 0; }
    .score-value span { font-size: 0.9rem; color: var(--muted); font-weight: 400; }
    .bar-bg { height: 8px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 99px; }
    .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.5rem 1rem; }
    .detail-box { border-left: 3px solid var(--accent); padding-left: 1rem; margin-bottom: 1rem; }
    .detail-box h3 { margin: 0 0 0.35rem; font-size: 1rem; }
    .muted { color: var(--muted); }
    ul { margin: 0.5rem 0 0; padding-left: 1.25rem; }
    footer { text-align: center; color: var(--muted); font-size: 0.8rem; margin-top: 1.5rem; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>${escapeHtml(title)}</h1>
      <div class="meta">Analysis Date: ${escapeHtml(generatedAt)}</div>
    </header>
    <section>
      <h2>User Profile</h2>
      ${profileHtml}
    </section>
    <section>
      <h2>Overall Scores</h2>
      <div class="score-grid">${scoreCardsHtml}</div>
    </section>
    <section>
      <h2>Detailed Results</h2>
      ${detailBlocks.length > 0 ? detailBlocks.join('') : '<p class="muted">No detailed assessment records found yet.</p>'}
    </section>
    <section>
      <h2>Strengths</h2>
      ${formatListHtml(strengths)}
    </section>
    <section>
      <h2>Weaknesses</h2>
      ${formatListHtml(weaknesses)}
    </section>
    <section>
      <h2>Recommendations</h2>
      ${formatListHtml(recommendations)}
    </section>
    <section>
      <h2>Next Steps</h2>
      ${formatListHtml(nextSteps)}
    </section>
    <footer>Generated locally by DevPilot. Scores and time estimates are guidance heuristics and do not guarantee hiring outcomes.</footer>
  </div>
</body>
</html>`;
}

/**
 * Generate and save HTML and/or Markdown career reports inside the reports directory.
 */
export async function generateAndSaveReports({
  formats = ['html', 'md'],
  baseName = 'devpilot-career-report',
  reportsDir = null,
  historyId = null,
  reportData = null,
  db = null
} = {}) {
  const targetDir = reportsDir ? path.resolve(reportsDir) : getPaths().reportsDir;
  fs.mkdirSync(targetDir, { recursive: true });

  const data = reportData || (await gatherComprehensiveReportData(db));
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const safeBase = sanitizeFilename(baseName);
  const stem = `${safeBase}-${stamp}`;

  const output = { htmlPath: '', mdPath: '', reportData: data };

  if (formats.includes('md') || formats.includes('markdown')) {
    const mdPath = path.join(targetDir, `${stem}.md`);
    fs.writeFileSync(mdPath, renderMarkdownReport(data), 'utf8');
    output.mdPath = mdPath;
  }

  if (formats.includes('html')) {
    const htmlPath = path.join(targetDir, `${stem}.html`);
    fs.writeFileSync(htmlPath, renderHtmlReport(data), 'utf8');
    output.htmlPath = htmlPath;
  }

  if (historyId) {
    await attachReportPaths(
      historyId,
      { htmlPath: output.htmlPath, mdPath: output.mdPath },
      db
    );
  }

  return output;
}
