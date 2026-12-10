import fs from 'node:fs';
import { execFile } from 'node:child_process';
import inquirer from 'inquirer';

import { analyzeResumeFile } from '../modules/resume/resumeAnalyzer.js';
import { matchResumeFileWithJob } from '../modules/job-matcher/jobMatcher.js';
import { auditGitHubPortfolio } from '../modules/github-auditor/githubAuditor.js';
import { computeCurrentReadinessFromDb } from '../modules/readiness/readinessCalculator.js';
import { generateLearningRoadmap, listSupportedDomains } from '../modules/roadmap/roadmapGenerator.js';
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
  getHistoryEntryById,
  getRecordForHistoryEntry,
  getUserProfile,
  listHistory,
  saveGitHubAudit,
  saveInterviewSession,
  saveJobMatch,
  saveLearningRoadmap,
  saveReadinessAssessment,
  saveResumeAnalysis,
  saveUserProfile
} from '../services/database/repository.js';
import { palette } from '../ui/colors.js';
import { theme } from '../ui/theme.js';
import { createSpinner } from '../ui/loading.js';
import { renderScoreBar } from '../ui/score-bar.js';
import {
  printError,
  printHeader,
  printInfo,
  printKeyValue,
  printList,
  printMetricRow,
  printSection,
  printSuccess,
  printWarning
} from '../ui/formatters.js';
import { validateNumberRange, validateOptionalEmail } from '../utils/validators.js';

function openFileInDefaultApp(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    printWarning(`Report file not found on disk: ${filePath}`);
    return;
  }
  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', filePath], { windowsHide: true }, (err) => {
      if (err) printWarning(`Could not launch viewer automatically: ${err.message}`);
    });
  } else if (process.platform === 'darwin') {
    execFile('open', [filePath], (err) => {
      if (err) printWarning(`Could not launch viewer automatically: ${err.message}`);
    });
  } else {
    execFile('xdg-open', [filePath], (err) => {
      if (err) printWarning(`Could not launch viewer automatically: ${err.message}`);
    });
  }
}

async function promptAIConsent(purposeDescription) {
  const aiStatus = getAIStatus();
  if (!aiStatus.configured) {
    return false;
  }
  const { useAi } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'useAi',
      message: `AI provider (${aiStatus.primaryProvider.toUpperCase()}) is configured. Send data externally for ${purposeDescription}?`,
      default: false
    }
  ]);
  return useAi;
}

// ============================================================================
// 1. Resume ATS Analyzer
// ============================================================================

export async function handleResumeAnalyzer({ filePath = null, allowAI = null } = {}) {
  printHeader('Resume ATS Analyzer', 'Evaluate PDF structure, skills, keywords, and formatting');

  let targetPath = filePath;
  if (!targetPath) {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'pdfPath',
        message: 'Enter path to your PDF resume (e.g., C:\\resumes\\cv.pdf):',
        validate: (v) => (v && v.trim() ? true : 'Please provide a PDF file path.')
      }
    ]);
    targetPath = ans.pdfPath;
  }

  const aiConsent =
    allowAI !== null ? Boolean(allowAI) : await promptAIConsent('optional resume feedback');

  const spinner = createSpinner('Analyzing PDF resume...').start();
  try {
    const { analysis } = await analyzeResumeFile(targetPath, { allowAI: aiConsent });
    spinner.stop();

    const saved = await saveResumeAnalysis(analysis);

    printSection('Overall ATS Compatibility', theme.heading);
    printKeyValue('Resume File', `${analysis.fileName} (${analysis.pageCount} page(s))`, 17, palette.white);
    printKeyValue('ATS Score', renderScoreBar(analysis.overallScore, 20), 17);
    printKeyValue('Word Count', String(analysis.extractedData.wordCount), 17, palette.white);
    printKeyValue('Email', analysis.extractedData.contact.email || 'Missing', 17, analysis.extractedData.contact.email ? palette.white : palette.red);
    printKeyValue('GitHub', analysis.extractedData.contact.github || 'Missing', 17, analysis.extractedData.contact.github ? palette.cyan : palette.yellow);
    printKeyValue('LinkedIn', analysis.extractedData.contact.linkedin || 'Missing', 17, analysis.extractedData.contact.linkedin ? palette.white : palette.yellow);

    printSection('Section Breakdown');
    for (const [key, item] of Object.entries(analysis.sectionScores)) {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
      printMetricRow(label, `${String(item.pct).padStart(3, ' ')}%  (${item.score}/${item.max})`, 26, theme.scoreColor(item.pct));
    }

    printSection(`Detected Skills (${analysis.extractedData.skills.length})`);
    console.log(analysis.extractedData.skills.length > 0 ? palette.white(analysis.extractedData.skills.join(', ')) : palette.gray('None detected'));

    printSection('Strengths');
    printList(analysis.strengths, '+', palette.green);

    printSection('Weaknesses');
    printList(analysis.weaknesses, '-', palette.red);

    printSection('Missing Common Keywords');
    printList(analysis.missingKeywords, '-', palette.yellow);

    printSection('Recommendations');
    printList(analysis.recommendations, '-', palette.cyan);

    if (analysis.aiFeedback) {
      printSection(`AI Reviewer Summary (${analysis.aiProvider})`);
      console.log(palette.white(analysis.aiFeedback));
    } else if (analysis.aiNote) {
      printWarning(analysis.aiNote);
    }

    console.log('');
    printInfo(analysis.disclaimer);
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { analysis, historyId: saved.historyId };
  } catch (err) {
    spinner.stop();
    printError(err);
    return null;
  }
}

// ============================================================================
// 2. Job Description Matcher
// ============================================================================

export async function handleJobMatcher({ resumePath = null, jobInput = null } = {}) {
  printHeader('Job Description Matcher', 'Compare your PDF resume against a target job description');

  let targetResume = resumePath;
  let targetJd = jobInput;

  if (!targetResume) {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'resumePath',
        message: 'Enter path to your PDF resume:',
        validate: (v) => (v && v.trim() ? true : 'Resume PDF path is required.')
      }
    ]);
    targetResume = ans.resumePath;
  }

  if (!targetJd) {
    const { inputMode } = await inquirer.prompt([
      {
        type: 'list',
        name: 'inputMode',
        message: 'How would you like to provide the Job Description?',
        choices: [
          { name: 'Provide path to a .txt / .md file', value: 'file' },
          { name: 'Paste / type job description text', value: 'editor' }
        ]
      }
    ]);

    if (inputMode === 'file') {
      const ans = await inquirer.prompt([
        {
          type: 'input',
          name: 'jdFile',
          message: 'Enter path to job description file (.txt or .md):',
          validate: (v) => (v && v.trim() ? true : 'File path is required.')
        }
      ]);
      targetJd = ans.jdFile;
    } else {
      const ans = await inquirer.prompt([
        {
          type: 'input',
          name: 'jdText',
          message: 'Paste job description text (single line or summary, min 30 chars):',
          validate: (v) => (v && v.trim().length >= 30 ? true : 'Please enter at least 30 characters.')
        }
      ]);
      targetJd = ans.jdText;
    }
  }

  const spinner = createSpinner('Comparing resume and job description...').start();
  try {
    const match = await matchResumeFileWithJob(targetResume, targetJd);
    spinner.stop();

    const saved = await saveJobMatch(match);

    printSection('Match Summary', theme.heading);
    printKeyValue('Target Role', match.jobTitle, 18, palette.white);
    printKeyValue('Match Score', renderScoreBar(match.matchScore, 20), 18);
    printKeyValue('Skill Coverage', `${match.coverageBreakdown.skillCoveragePct}%`, 18, palette.cyan);
    printKeyValue('Keyword Coverage', `${match.coverageBreakdown.keywordCoveragePct}%`, 18, palette.cyan);
    printKeyValue('Qualification Fit', `${match.coverageBreakdown.experienceAlignmentPct}%`, 18, palette.cyan);

    printSection(`Matching Skills (${match.matchingSkills.length})`);
    printList(match.matchingSkills, '+', palette.green);

    printSection(`Missing Skills (${match.missingSkills.length})`);
    printList(match.missingSkills, '-', palette.red);

    printSection('Important Job Keywords');
    const kwSummary = match.importantKeywords
      .slice(0, 12)
      .map((k) => `${k.keyword} (${k.frequency}x) — ${k.presentInResume ? 'matched' : 'missing'}`);
    printList(kwSummary, '-', palette.yellow);

    printSection('Experience & Qualification Comparison');
    printList(match.experienceComparison.notes, '-', palette.white);

    printSection('Relevant Projects in Resume');
    if (match.relevantProjects.length > 0) {
      printList(
        match.relevantProjects.map((p) => `${p.line} (${p.matchedTerms.join(', ')})`),
        '+',
        palette.green
      );
    } else {
      printInfo('No project lines directly matched JD keywords.');
    }

    printSection('Recommendations');
    printList(match.recommendations, '-', palette.yellow);

    printSection('Preparation Topics');
    printList(match.prepTopics, '-', palette.white);

    console.log('');
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { match, historyId: saved.historyId };
  } catch (err) {
    spinner.stop();
    printError(err);
    return null;
  }
}

// ============================================================================
// 3. GitHub Portfolio Auditor
// ============================================================================

export async function handleGitHubAuditor({ username = null } = {}) {
  printHeader('GitHub Portfolio Auditor', 'Analyze public GitHub repositories, READMEs, and activity');

  let targetUser = username;
  if (!targetUser) {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'username',
        message: 'Enter GitHub username or profile URL:',
        validate: (v) => (v && v.trim() ? true : 'GitHub username or URL is required.')
      }
    ]);
    targetUser = ans.username;
  }

  const spinner = createSpinner(`Auditing public GitHub profile @${targetUser}...`).start();
  try {
    const audit = await auditGitHubPortfolio(targetUser);
    spinner.stop();

    const saved = await saveGitHubAudit(audit);

    console.log('');
    printKeyValue('Username', `@${audit.username}`, 15, palette.cyan);
    printKeyValue('Repositories', `${audit.publicReposCount} (${audit.originalReposCount} original, ${audit.forkedReposCount} forks)`, 15, palette.white);
    const langList = Object.keys(audit.languages).join(', ') || 'None detected';
    printKeyValue('Languages', langList, 15, palette.white);
    printKeyValue('Portfolio Score', renderScoreBar(audit.portfolioScore, 20), 15);

    printSection('Score Breakdown');
    for (const [key, item] of Object.entries(audit.breakdown)) {
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
      const pct = Math.round((item.score / item.max) * 100);
      printMetricRow(label, `${String(pct).padStart(3, ' ')}%`, 26, theme.scoreColor(pct));
    }

    printSection('Strengths');
    printList(audit.strengths, '+', palette.green);

    printSection('Areas to Improve');
    printList(audit.weaknesses, '-', palette.red);

    if (audit.suggestions.length > 0) {
      printSection('Recommendations');
      printList(audit.suggestions, '-', palette.yellow);
    }

    printSection('Repository Details');
    if (audit.repoObservations.length > 0) {
      for (const repo of audit.repoObservations) {
        console.log('');
        console.log(palette.cyan(repo.name));
        console.log(palette.gray(`Language: ${repo.language === 'Unspecified' ? 'Not specified' : repo.language}`));
        console.log(palette.gray(`Stars: ${repo.stars}`));
        const issueText = repo.observations.join(', ');
        const hasIssue = issueText !== 'Well-organized repository';
        console.log(
          hasIssue
            ? palette.red(`Issues: ${issueText}.`)
            : palette.green('Status: Well-organized repository.')
        );
      }
    } else {
      printInfo('No original public repositories available to inspect.');
    }

    console.log('');
    printInfo(audit.disclaimer);
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { audit, historyId: saved.historyId };
  } catch (err) {
    spinner.stop();
    printError(err);
    return null;
  }
}

// ============================================================================
// 4. Career Readiness Score
// ============================================================================

export async function handleReadinessScore() {
  printHeader('Career Readiness Score', 'Composite assessment based on your verified local evaluations');

  const spinner = createSpinner('Calculating readiness score...').start();
  try {
    const readiness = await computeCurrentReadinessFromDb();
    spinner.stop();

    const saved = await saveReadinessAssessment(readiness);

    printSection('Overall Career Readiness', theme.heading);
    printKeyValue('Readiness Score', renderScoreBar(readiness.overallScore, 20), 17);

    printSection('Category Breakdown');
    for (const item of Object.values(readiness.categoryScores)) {
      if (item.weight === 0) continue;
      const weightPct = `${Math.round(item.weight * 100)}%`;
      const statusText =
        item.status === 'assessed'
          ? palette.green('verified')
          : item.status === 'partial'
            ? palette.yellow('partial')
            : palette.red('not assessed');
      const scoreText = `${String(item.score).padStart(3, ' ')}/100`;
      printMetricRow(
        `${item.label} (${weightPct})`,
        `${theme.scoreColor(item.score)(scoreText)}  ${palette.gray('(')}${statusText}${palette.gray(')')}`,
        26
      );
    }

    printSection('Strongest Areas');
    printList(readiness.strongestAreas, '+', palette.green);

    printSection('Weakest / Unassessed Areas');
    printList(readiness.weakestAreas, '-', palette.yellow);

    printSection('Recommended Next Actions');
    printList(readiness.nextActions, '-', palette.cyan);

    printSection('Scoring Methodology');
    console.log(palette.gray(readiness.methodology));

    console.log('');
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { readiness, historyId: saved.historyId };
  } catch (err) {
    spinner.stop();
    printError(err);
    return null;
  }
}

// ============================================================================
// 5. Personalized Learning Roadmap
// ============================================================================

export async function handleRoadmapGenerator(options = {}) {
  printHeader('Personalized Learning Roadmap', 'Generate a 3-phase career roadmap across 18 developer domains');

  const profile = await getUserProfile();
  const domains = listSupportedDomains();

  let domain = options.domain;
  let skillLevel = options.level;
  let hoursPerDay = options.hours;
  let careerGoal = options.goal;

  if (!domain) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'domain',
        message: 'Select your target technology / career domain:',
        pageSize: 18,
        choices: domains.map((d) => ({ name: `${d.index}. ${d.name}`, value: d.name }))
      }
    ]);
    domain = ans.domain;
  }

  if (!skillLevel) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'skillLevel',
        message: 'Select your current skill level:',
        default: profile?.skillLevel || 'Beginner',
        choices: ['Beginner', 'Intermediate', 'Advanced']
      }
    ]);
    skillLevel = ans.skillLevel;
  }

  if (hoursPerDay === undefined || hoursPerDay === null) {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'hoursPerDay',
        message: 'Available study hours per day (0.5 - 14):',
        default: String(profile?.learningHoursPerDay || 2),
        validate: (v) => {
          try {
            validateNumberRange(v, 0.5, 14, 'Study hours');
            return true;
          } catch (e) {
            return e.message;
          }
        }
      }
    ]);
    hoursPerDay = Number(ans.hoursPerDay);
  }

  if (!careerGoal) {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'careerGoal',
        message: 'What is your career goal?',
        default: profile?.targetCareer || `Land a job in ${domain}`
      }
    ]);
    careerGoal = ans.careerGoal;
  }

  try {
    const roadmap = generateLearningRoadmap({ domain, skillLevel, hoursPerDay, careerGoal });
    const saved = await saveLearningRoadmap(roadmap);

    printSection(`Roadmap: ${roadmap.domain}`, theme.heading);
    printKeyValue('Skill Level', roadmap.skillLevel, 18, palette.white);
    printKeyValue('Study Pace', `${roadmap.hoursPerDay} hrs/day`, 18, palette.white);
    printKeyValue('Career Goal', roadmap.careerGoal, 18, palette.white);
    printKeyValue('Estimated Time', `~${roadmap.estimatedTotalWeeks} weeks (~${roadmap.estimatedTotalHours} hrs)`, 18, palette.cyan);

    for (const phase of roadmap.phases) {
      printSection(`${phase.title} (${phase.estimateLabel})`, theme.heading);
      console.log(palette.white.bold('Topics'));
      printList(phase.topics, '-', palette.white);
      console.log(palette.gray.bold('Practical Exercises'));
      printList(phase.exercises, '-', palette.white);
      console.log(palette.gray.bold('Projects'));
      printList(phase.projects, '-', palette.cyan);
      console.log(palette.gray.bold('Milestones'));
      printList(phase.milestones, '+', palette.green);
    }

    printSection('Recommended Next Steps');
    printList(roadmap.nextSteps, '-', palette.yellow);

    console.log('');
    printInfo(roadmap.estimateDisclaimer);
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { roadmap, historyId: saved.historyId };
  } catch (err) {
    printError(err);
    return null;
  }
}

// ============================================================================
// 6. Mock Technical Interview
// ============================================================================

export async function handleMockInterview(options = {}) {
  printHeader('Mock Technical Interview', 'One question at a time with rubric-based evaluation');

  const profile = await getUserProfile();
  let domain = options.domain;
  let difficulty = options.difficulty;
  let count = options.count !== undefined ? options.count : null;

  if (difficulty !== undefined && difficulty !== null) {
    const normalizedDiff = ['Beginner', 'Intermediate', 'Advanced'].find(
      (d) => d.toLowerCase() === String(difficulty).trim().toLowerCase()
    );
    if (!normalizedDiff) {
      printError(new Error('Difficulty must be Beginner, Intermediate, or Advanced.'));
      process.exitCode = 1;
      return null;
    }
    difficulty = normalizedDiff;
  }

  if (count !== null) {
    try {
      const validCount = validateNumberRange(count, 1, 5, 'Question count');
      if (!Number.isInteger(validCount)) {
        throw new Error('Question count must be a whole number between 1 and 5.');
      }
      count = validCount;
    } catch (err) {
      printError(err);
      process.exitCode = 1;
      return null;
    }
  }

  if (!domain) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'domain',
        message: 'Select interview technology domain:',
        pageSize: 12,
        choices: INTERVIEW_DOMAINS,
        default: profile?.targetCareer || undefined
      }
    ]);
    domain = ans.domain;
  }

  if (!difficulty) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'difficulty',
        message: 'Select difficulty level:',
        choices: ['Beginner', 'Intermediate', 'Advanced'],
        default: profile?.skillLevel || 'Intermediate'
      }
    ]);
    difficulty = ans.difficulty;
  }

  if (!count) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'count',
        message: 'Number of questions:',
        choices: [
          { name: '2 Questions (Quick practice)', value: 2 },
          { name: '3 Questions (Standard)', value: 3 },
          { name: '5 Questions (Deep session)', value: 5 }
        ],
        default: 3
      }
    ]);
    count = ans.count;
  }

  const aiConsent = await promptAIConsent('AI-graded interview evaluation (otherwise rule-based)');
  if (!aiConsent) {
    printInfo('Using built-in rule-based question bank and transparent keyword/rubric evaluator.');
  }

  const questions = createInterviewQuestions(domain, difficulty, count);
  const qaResults = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    printSection(`Question ${i + 1} of ${questions.length} (${q.topic})`, theme.heading);
    console.log(palette.white(`${q.question}\n`));

    const { answer } = await inquirer.prompt([
      {
        type: 'input',
        name: 'answer',
        message: 'Your Answer:'
      }
    ]);

    const spinner = createSpinner('Evaluating answer...').start();
    const evaluation = await evaluateInterviewAnswer(q, answer, {
      domain,
      difficulty,
      allowAI: aiConsent
    });
    spinner.stop();

    const verdictColor = theme.scoreColor(evaluation.score);
    const verdictLabel =
      evaluation.score >= 75 ? 'Strong' : evaluation.score >= 50 ? 'Partial' : 'Needs Review';

    printKeyValue('Assessment', verdictLabel, 17, verdictColor);
    printKeyValue('Score', renderScoreBar(evaluation.score, 20), 17);
    printKeyValue(
      'Rubric',
      `Correctness ${evaluation.rubric.technicalCorrectness.score}/35 | Clarity ${evaluation.rubric.explanationQuality.score}/25 | Concepts ${evaluation.rubric.conceptUnderstanding.score}/25 | Approach ${evaluation.rubric.problemSolvingApproach.score}/15`,
      17,
      palette.gray
    );
    console.log(`${palette.cyan('Feedback:')} ${palette.white(evaluation.feedback)}`);
    console.log(`${palette.green('Reference Explanation:')} ${palette.white(evaluation.correctExplanation)}`);
    console.log(`${palette.yellow('Improvement Tip:')} ${palette.white(evaluation.suggestedImprovement)}`);

    qaResults.push({
      topic: q.topic,
      question: q.question,
      userAnswer: answer,
      evaluation
    });
  }

  const usedMode = qaResults[0]?.evaluation?.evaluationMode || 'rule-based';
  const session = summarizeInterviewSession({
    domain,
    difficulty,
    qaResults,
    evaluationMode: usedMode
  });

  const saved = await saveInterviewSession(session);

  printSection('Interview Summary', theme.heading);
  printKeyValue('Domain', `${session.domain} (${session.difficulty})`, 17, palette.white);
  printKeyValue('Evaluation', session.evaluationMode, 17, palette.gray);
  printKeyValue('Final Score', renderScoreBar(session.overallScore, 20), 17);
  printSection('Areas to Revise');
  printList(session.areasToRevise, '-', palette.yellow);

  console.log('');
  printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
  return { session, historyId: saved.historyId };
}

// ============================================================================
// 7. AI Career Coach
// ============================================================================

export async function handleCareerCoach() {
  printHeader('AI Career Coach', 'Personalized career advice, LinkedIn branding, and gap analysis');

  const aiStatus = getAIStatus();
  if (aiStatus.configured) {
    printInfo(
      `AI configured: Primary provider is ${aiStatus.primaryProvider.toUpperCase()}. You will be asked before sending local context externally.`
    );
  } else {
    printWarning(
      'No GEMINI_API_KEY or OPENAI_API_KEY detected in .env. Running in offline rule-based mode.'
    );
  }

  const { topic } = await inquirer.prompt([
    {
      type: 'list',
      name: 'topic',
      message: 'Choose a coaching capability:',
      pageSize: 10,
      choices: COACH_TOPICS.map((t) => ({ name: t.label, value: t.id }))
    }
  ]);

  let customQuestion = '';
  if (topic === 'custom_question') {
    const ans = await inquirer.prompt([
      {
        type: 'input',
        name: 'q',
        message: 'Enter your career question:',
        validate: (v) => (v && v.trim() ? true : 'Please enter a question.')
      }
    ]);
    customQuestion = ans.q;
  }

  const allowAI = await promptAIConsent('AI Career Coach response');
  const spinner = createSpinner('Preparing guidance...').start();
  const result = await runCareerCoach({ topic, customQuestion, allowAI });
  spinner.stop();

  printSection(`${result.title} (${result.mode})`, theme.heading);
  console.log('');
  for (const line of result.content.split('\n')) {
    console.log(palette.white(line));
  }
  console.log('');
  printInfo(result.note);
  return result;
}

// ============================================================================
// 8. Generate Career Reports
// ============================================================================

export async function handleReportGenerator({ format = null } = {}) {
  printHeader('Generate Career Reports', 'Export your profile and assessments to HTML and Markdown');

  let chosenFormat = format;
  if (!chosenFormat) {
    const ans = await inquirer.prompt([
      {
        type: 'list',
        name: 'format',
        message: 'Select report format:',
        choices: [
          { name: 'Both HTML and Markdown (Recommended)', value: 'both' },
          { name: 'HTML only (.html)', value: 'html' },
          { name: 'Markdown only (.md)', value: 'md' }
        ]
      }
    ]);
    chosenFormat = ans.format;
  }

  const formats =
    chosenFormat === 'both' ? ['html', 'md'] : chosenFormat === 'html' ? ['html'] : ['md'];

  const latestHistory = await listHistory({ limit: 1 });
  const latestHistoryId = latestHistory[0]?.id || null;

  const spinner = createSpinner('Generating career report(s)...').start();
  try {
    const result = await generateAndSaveReports({
      formats,
      historyId: latestHistoryId
    });
    spinner.stop();

    printSection('Generated Reports', theme.heading);
    if (result.htmlPath) printKeyValue('HTML Report', result.htmlPath, 17, palette.cyan);
    if (result.mdPath) printKeyValue('Markdown Report', result.mdPath, 17, palette.white);
    printSuccess('Report generation complete.');

    if (!format && result.htmlPath) {
      const { openNow } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'openNow',
          message: 'Open the generated HTML report in your default browser?',
          default: false
        }
      ]);
      if (openNow) {
        openFileInDefaultApp(result.htmlPath);
      }
    }
    return result;
  } catch (err) {
    spinner.stop();
    printError(err);
    return null;
  }
}

// ============================================================================
// 9. View Analysis History
// ============================================================================

export async function handleHistoryView({ nonInteractive = false } = {}) {
  printHeader('Analysis History', 'Review past evaluations, compare scores, and open saved reports');

  const entries = await listHistory({ limit: 25 });
  if (entries.length === 0) {
    printInfo('No analysis history found yet. Run any analyzer or roadmap generator first.');
    return [];
  }

  printSection(`Recent History (${entries.length} entries)`, theme.heading);
  for (const row of entries) {
    const scorePart =
      row.score !== null && row.score !== undefined
        ? theme.scoreColor(row.score)(`${row.score}/100`)
        : palette.gray('N/A');
    console.log(
      `${palette.cyan(`#${String(row.id).padEnd(4)}`)} ${palette.gray(`[${row.analysis_type.padEnd(9)}]`)} ${palette.white(row.title)} — ${scorePart} ${palette.gray(`(${row.created_at})`)}`
    );
  }

  if (nonInteractive) {
    return entries;
  }

  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'History actions:',
      choices: [
        { name: 'Inspect an analysis entry', value: 'inspect' },
        { name: 'Compare historical scores by category', value: 'compare' },
        { name: 'Open a saved report from history', value: 'open_report' },
        { name: 'Back to main menu', value: 'back' }
      ]
    }
  ]);

  if (action === 'back') return entries;

  if (action === 'compare') {
    const { category } = await inquirer.prompt([
      {
        type: 'list',
        name: 'category',
        message: 'Select assessment category to compare over time:',
        choices: [
          { name: 'Resume ATS Analyses', value: 'resume' },
          { name: 'Job Description Matches', value: 'job_match' },
          { name: 'GitHub Portfolio Audits', value: 'github' },
          { name: 'Career Readiness Assessments', value: 'readiness' },
          { name: 'Mock Technical Interviews', value: 'interview' }
        ]
      }
    ]);
    const comp = await compareHistoricalScores(category);
    printSection(`Score Trend: ${category}`);
    if (comp.count === 0) {
      printInfo('No scored entries recorded in this category yet.');
    } else {
      for (const item of comp.entries) {
        console.log(`  #${item.id} (${item.created_at}): ${renderScoreBar(item.score, 20)} — ${item.title}`);
      }
      printKeyValue('Best Score:', `${comp.best.score}/100 (#${comp.best.id})`);
      if (comp.delta !== null) {
        const sign = comp.delta >= 0 ? `+${comp.delta}` : String(comp.delta);
        printKeyValue('Latest vs Previous:', `${sign} points`);
      }
    }
    return entries;
  }

  const { entryId } = await inquirer.prompt([
    {
      type: 'list',
      name: 'entryId',
      message: 'Select a history entry:',
      pageSize: 12,
      choices: entries.map((e) => ({
        name: `#${e.id} [${e.analysis_type}] ${e.title} (${e.created_at})`,
        value: e.id
      }))
    }
  ]);

  const entry = await getHistoryEntryById(entryId);
  if (!entry) return entries;

  if (action === 'open_report') {
    const reportPath = entry.report_html_path || entry.report_md_path;
    if (!reportPath) {
      printWarning('No report file is linked to this entry yet. Generating a fresh report now...');
      const generated = await generateAndSaveReports({ formats: ['html', 'md'], historyId: entry.id });
      printSuccess(`Generated: ${generated.htmlPath}`);
      openFileInDefaultApp(generated.htmlPath);
    } else {
      printInfo(`Opening ${reportPath}`);
      openFileInDefaultApp(reportPath);
    }
    return entries;
  }

  // Inspect entry details
  const record = await getRecordForHistoryEntry(entry);
  printSection(`Details for #${entry.id}: ${entry.title}`);
  printKeyValue('Date:', entry.created_at);
  printKeyValue('Summary:', entry.summary);
  if (entry.report_html_path) printKeyValue('HTML Report:', entry.report_html_path);
  if (entry.report_md_path) printKeyValue('MD Report:', entry.report_md_path);
  if (record) {
    if (record.strengths?.length) {
      printSection('Strengths');
      printList(record.strengths, '+', palette.green);
    }
    if (record.weaknesses?.length) {
      printSection('Weaknesses');
      printList(record.weaknesses, '-', palette.red);
    }
    if (record.recommendations?.length) {
      printSection('Recommendations');
      printList(record.recommendations, '-', palette.yellow);
    }
  }
  return entries;
}

// ============================================================================
// 10. Manage User Profile
// ============================================================================

export async function handleUserProfile({ viewOnly = false } = {}) {
  printHeader('Manage User Profile', 'Store your career goals and preferences locally in SQLite');

  const existing = await getUserProfile();
  if (existing) {
    printSection('Current Profile', theme.heading);
    printKeyValue('Name', existing.name, 17, palette.cyan);
    printKeyValue('Email', existing.email || '(not set)', 17, existing.email ? palette.white : palette.gray);
    printKeyValue('Education', existing.education || '(not set)', 17, existing.education ? palette.white : palette.gray);
    printKeyValue('Skill Level', existing.skillLevel, 17, palette.white);
    printKeyValue('Target Career', existing.targetCareer || '(not set)', 17, existing.targetCareer ? palette.white : palette.gray);
    const techs = (existing.preferredTechnologies || []).join(', ');
    printKeyValue('Technologies', techs || '(none)', 17, techs ? palette.white : palette.gray);
    printKeyValue('Study Hours/Day', String(existing.learningHoursPerDay), 17, palette.white);
    printKeyValue('Last Updated', existing.updatedAt, 17, palette.gray);
  } else {
    printInfo('No profile configured yet.');
  }

  if (viewOnly) return existing;

  if (existing) {
    const { updateNow } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'updateNow',
        message: 'Would you like to update your profile?',
        default: true
      }
    ]);
    if (!updateNow) return existing;
  }

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Your Name:',
      default: existing?.name || '',
      validate: (v) => (v && v.trim() ? true : 'Name is required.')
    },
    {
      type: 'input',
      name: 'email',
      message: 'Email (optional):',
      default: existing?.email || '',
      validate: (v) => {
        try {
          validateOptionalEmail(v);
          return true;
        } catch (e) {
          return e.message;
        }
      }
    },
    {
      type: 'input',
      name: 'education',
      message: 'Education (e.g., B.Tech Computer Science):',
      default: existing?.education || ''
    },
    {
      type: 'list',
      name: 'skillLevel',
      message: 'Current Skill Level:',
      default: existing?.skillLevel || 'Beginner',
      choices: ['Beginner', 'Intermediate', 'Advanced']
    },
    {
      type: 'input',
      name: 'targetCareer',
      message: 'Target Career Role (e.g., Full Stack Developer):',
      default: existing?.targetCareer || ''
    },
    {
      type: 'input',
      name: 'preferredTechnologies',
      message: 'Preferred Technologies (comma-separated, e.g., JavaScript, React, Node.js, SQL):',
      default: (existing?.preferredTechnologies || []).join(', ')
    },
    {
      type: 'input',
      name: 'learningHoursPerDay',
      message: 'Learning Hours per Day (0.5 - 14):',
      default: String(existing?.learningHoursPerDay || 2),
      validate: (v) => {
        try {
          validateNumberRange(v, 0.5, 14, 'Learning hours per day');
          return true;
        } catch (e) {
          return e.message;
        }
      }
    }
  ]);

  const saved = await saveUserProfile({
    name: answers.name.trim(),
    email: answers.email.trim(),
    education: answers.education.trim(),
    skillLevel: answers.skillLevel,
    targetCareer: answers.targetCareer.trim(),
    preferredTechnologies: answers.preferredTechnologies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    learningHoursPerDay: Number(answers.learningHoursPerDay)
  });

  printSuccess('User profile saved locally.');
  return saved;
}
