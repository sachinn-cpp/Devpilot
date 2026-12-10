import inquirer from 'inquirer';
import { closeDatabase, getDatabase } from '../../database/connection.js';
import {
  getLatestGitHubAudit,
  getLatestJobMatch,
  getLatestLearningRoadmap,
  getLatestResumeAnalysis,
  getRoadmapProgress,
  getUserProfile,
  saveUserProfile,
  toggleRoadmapProgressItem
} from '../../services/database/repository.js';
import {
  handleCareerCoach,
  handleReadinessScore,
  handleRoadmapGenerator
} from '../handlers.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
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
} from '../../ui/formatters.js';
import { renderScoreBar } from '../../ui/score-bar.js';
import { validateNumberRange } from '../../utils/validators.js';
import { ValidationError } from '../../utils/errors.js';

export async function runRoadmapShow() {
  printHeader('Active Learning Roadmap', 'Most recently saved roadmap in local SQLite');
  const db = await getDatabase();
  const roadmap = await getLatestLearningRoadmap(db);

  if (!roadmap) {
    printWarning('No saved roadmap found yet. Run "devpilot roadmap" to generate one.');
    return null;
  }

  const progress = await getRoadmapProgress(roadmap.id, db);
  const doneCount = progress.filter((p) => p.completed).length;

  printKeyValue('Domain', roadmap.domain, 17, palette.cyan);
  printKeyValue('Skill Level', roadmap.skillLevel, 17, palette.white);
  printKeyValue('Study Pace', `${roadmap.hoursPerDay} hrs/day`, 17, palette.white);
  printKeyValue('Career Goal', roadmap.careerGoal, 17, palette.white);
  printKeyValue('Estimated Time', `~${roadmap.estimatedTotalWeeks} weeks`, 17, palette.gray);
  if (progress.length > 0) {
    printKeyValue('Task Progress', `${doneCount}/${progress.length} completed`, 17, palette.green);
  }

  for (const phase of roadmap.phases || []) {
    printSection(`${phase.title} (${phase.estimateLabel})`, theme.heading);
    console.log(palette.white.bold('Topics'));
    printList(phase.topics, '-', palette.white);
    console.log(palette.gray.bold('Projects'));
    printList(phase.projects, '-', palette.cyan);
    console.log(palette.gray.bold('Milestones'));
    printList(phase.milestones, '+', palette.green);
  }
  return roadmap;
}

export async function runRoadmapProgress({ toggleId = null } = {}) {
  printHeader('Roadmap Learning Progress', 'Track completed topics and projects');
  const db = await getDatabase();
  const roadmap = await getLatestLearningRoadmap(db);

  if (!roadmap) {
    printWarning('No active roadmap found. Run "devpilot roadmap" first.');
    return null;
  }

  if (toggleId !== null && toggleId !== undefined) {
    const idNum = Number(toggleId);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      throw new ValidationError('Invalid roadmap task ID.');
    }
    const itemsBefore = await getRoadmapProgress(roadmap.id, db);
    const target = itemsBefore.find((i) => i.id === idNum);
    if (!target) {
      throw new ValidationError(`Task #${idNum} was not found on the active roadmap.`);
    }
    const updated = await toggleRoadmapProgressItem(idNum, !target.completed, db);
    printSuccess(
      `Task #${updated.id} marked as ${updated.completed ? 'completed' : 'incomplete'}: ${updated.itemText}`
    );
  }

  const items = await getRoadmapProgress(roadmap.id, db);
  const doneCount = items.filter((i) => i.completed).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  printKeyValue('Roadmap', `${roadmap.domain} (${roadmap.skillLevel})`, 17, palette.cyan);
  printKeyValue('Completion', renderScoreBar(pct, 20, { showPercent: true }), 17);
  printKeyValue('Tasks Done', `${doneCount} / ${items.length}`, 17, palette.white);

  for (let pIdx = 0; pIdx < (roadmap.phases || []).length; pIdx++) {
    const phaseItems = items.filter((i) => i.phaseIndex === pIdx);
    printSection(`Phase ${pIdx + 1}: ${roadmap.phases[pIdx].title}`);
    if (phaseItems.length === 0) {
      printInfo('No trackable tasks recorded for this phase.');
      continue;
    }
    for (const item of phaseItems) {
      const marker = item.completed ? palette.green('[x]') : palette.gray('[ ]');
      const text = item.completed ? palette.gray(item.itemText) : palette.white(item.itemText);
      console.log(`${marker} ${palette.cyan(`#${String(item.id).padEnd(3)}`)} ${text} ${palette.gray(`(${item.itemType})`)}`);
    }
  }

  console.log('');
  printInfo('Toggle a task with: devpilot roadmap progress --toggle <id>');
  return { roadmap, items, percent: pct };
}

export async function runSkillsCommand() {
  printHeader('Developer Skills Inventory', 'Aggregated from your resume, GitHub audit, job match, and profile');
  const db = await getDatabase();
  const [profile, resume, github, jobMatch] = await Promise.all([
    getUserProfile(db),
    getLatestResumeAnalysis(db),
    getLatestGitHubAudit(db),
    getLatestJobMatch(db)
  ]);

  const resumeSkills = resume?.extractedData?.skills || [];
  const githubLanguages = github ? Object.keys(github.languages || {}) : [];
  const declaredTechs = profile?.preferredTechnologies || [];
  const missingFromJob = jobMatch?.missingSkills || [];
  const missingFromResume = resume?.missingKeywords || [];

  printSection('Verified from Resume & Public GitHub');
  if (resumeSkills.length > 0) {
    printKeyValue('Resume Skills', resumeSkills.join(', '), 18, palette.green);
  } else {
    printKeyValue('Resume Skills', 'No resume analyzed yet', 18, palette.gray);
  }
  if (githubLanguages.length > 0) {
    printKeyValue('GitHub Languages', githubLanguages.join(', '), 18, palette.cyan);
  } else {
    printKeyValue('GitHub Languages', 'No GitHub audit yet', 18, palette.gray);
  }

  printSection('Self-Declared Profile Technologies');
  printKeyValue('Profile Stack', declaredTechs.join(', ') || 'None configured', 18, palette.white);

  printSection('Identified Skill Gaps');
  if (missingFromJob.length > 0) {
    printKeyValue('Missing vs JD', missingFromJob.join(', '), 18, palette.red);
  }
  if (missingFromResume.length > 0) {
    printKeyValue('Suggested Keywords', missingFromResume.join(', '), 18, palette.yellow);
  }
  if (missingFromJob.length === 0 && missingFromResume.length === 0) {
    printInfo('Run Job Description Matcher or Resume Analyzer to identify role-specific gaps.');
  }
}

export async function runGoalsCommand(options = {}) {
  printHeader('Career Goals & Study Commitment', 'Manage your target role, skill level, and daily study hours');
  const db = await getDatabase();
  const existing = await getUserProfile(db);
  const latestRoadmap = await getLatestLearningRoadmap(db);

  if (options.set || options.hours || options.level) {
    const nextLevel = options.level
      ? ['Beginner', 'Intermediate', 'Advanced'].find(
          (l) => l.toLowerCase() === String(options.level).trim().toLowerCase()
        )
      : existing?.skillLevel || 'Beginner';
    if (!nextLevel) {
      throw new ValidationError('Skill level must be Beginner, Intermediate, or Advanced.');
    }

    const nextHours = options.hours
      ? validateNumberRange(options.hours, 0.5, 14, 'Study hours per day')
      : existing?.learningHoursPerDay || 2;

    const saved = await saveUserProfile(
      {
        name: existing?.name || 'Local Developer',
        email: existing?.email || '',
        education: existing?.education || '',
        skillLevel: nextLevel,
        targetCareer: options.set ? String(options.set).trim() : existing?.targetCareer || '',
        preferredTechnologies: existing?.preferredTechnologies || [],
        learningHoursPerDay: nextHours
      },
      db
    );
    printSuccess('Career goals updated.');
    printKeyValue('Target Career', saved.targetCareer || '(not set)', 18, palette.cyan);
    printKeyValue('Skill Level', saved.skillLevel, 18, palette.white);
    printKeyValue('Study Hours/Day', String(saved.learningHoursPerDay), 18, palette.white);
    return saved;
  }

  if (existing) {
    printMetricRow('Target Career', existing.targetCareer || '(not set)', 22, palette.cyan);
    printMetricRow('Current Skill Level', existing.skillLevel, 22, palette.white);
    printMetricRow('Study Hours / Day', `${existing.learningHoursPerDay} hrs/day`, 22, palette.white);
  } else {
    printInfo('No user profile saved yet.');
  }

  if (latestRoadmap) {
    printMetricRow('Roadmap Goal', `${latestRoadmap.careerGoal} (${latestRoadmap.domain})`, 22, palette.gray);
  }

  if (!process.stdin.isTTY) {
    console.log('');
    printInfo('Update goals directly with: devpilot goals --set "Backend Engineer" --hours 2.5 --level Intermediate');
    return existing;
  }

  const { editNow } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'editNow',
      message: 'Update your target career goal or study hours?',
      default: false
    }
  ]);

  if (!editNow) return existing;

  const ans = await inquirer.prompt([
    {
      type: 'input',
      name: 'targetCareer',
      message: 'Target Career Role:',
      default: existing?.targetCareer || 'Full Stack Developer'
    },
    {
      type: 'list',
      name: 'skillLevel',
      message: 'Skill Level:',
      default: existing?.skillLevel || 'Beginner',
      choices: ['Beginner', 'Intermediate', 'Advanced']
    },
    {
      type: 'input',
      name: 'learningHoursPerDay',
      message: 'Study Hours per Day (0.5 - 14):',
      default: String(existing?.learningHoursPerDay || 2),
      validate: (v) => {
        try {
          validateNumberRange(v, 0.5, 14, 'Study hours per day');
          return true;
        } catch (e) {
          return e.message;
        }
      }
    }
  ]);

  const saved = await saveUserProfile(
    {
      name: existing?.name || 'Local Developer',
      email: existing?.email || '',
      education: existing?.education || '',
      skillLevel: ans.skillLevel,
      targetCareer: ans.targetCareer.trim(),
      preferredTechnologies: existing?.preferredTechnologies || [],
      learningHoursPerDay: Number(ans.learningHoursPerDay)
    },
    db
  );
  printSuccess('Career goals saved.');
  return saved;
}

export function registerCareerCommands(program) {
  // Career command group
  const careerCmd = program.command('career').description('Career readiness and planning tools');
  careerCmd
    .command('readiness')
    .description('Calculate your Career Readiness Score from stored assessments')
    .action(async () => {
      try {
        const res = await handleReadinessScore();
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  // Preserve top-level `devpilot readiness`
  program
    .command('readiness')
    .description('Calculate your Career Readiness Score from stored assessments')
    .action(async () => {
      try {
        const res = await handleReadinessScore();
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  // Roadmap command + subcommands
  const roadmapCmd = program
    .command('roadmap')
    .description('Generate, view, or track personalized 3-phase learning roadmaps')
    .option('-d, --domain <domain>', 'Target technology domain (18 supported)')
    .option('-l, --level <level>', 'Current skill level (Beginner, Intermediate, Advanced)')
    .option('--hours <hours>', 'Study hours per day (0.5 - 14)')
    .option('-g, --goal <goal>', 'Career goal')
    .action(async (opts) => {
      try {
        const res = await handleRoadmapGenerator({
          domain: opts.domain,
          level: opts.level,
          hours: opts.hours !== undefined ? opts.hours : undefined,
          goal: opts.goal
        });
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  roadmapCmd
    .command('show')
    .description('Display the most recently generated learning roadmap')
    .action(async () => {
      try {
        await runRoadmapShow();
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  roadmapCmd
    .command('progress')
    .description('View and update roadmap topic/project completion')
    .option('-t, --toggle <id>', 'Toggle completion status of a roadmap task ID')
    .action(async (opts) => {
      try {
        await runRoadmapProgress({ toggleId: opts.toggle });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  // Skills & Goals
  program
    .command('skills')
    .description('Inspect verified skills, GitHub languages, and identified skill gaps')
    .action(async () => {
      try {
        await runSkillsCommand();
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('goals')
    .description('View or update your career goals and daily study commitment')
    .option('--set <goal>', 'Set target career role')
    .option('--hours <hours>', 'Set daily study hours (0.5 - 14)')
    .option('--level <level>', 'Set skill level (Beginner, Intermediate, Advanced)')
    .action(async (opts) => {
      try {
        await runGoalsCommand(opts);
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  // Preserve top-level coach command
  program
    .command('coach')
    .description('Launch the AI / rule-based Career Coach')
    .action(async () => {
      try {
        await handleCareerCoach();
      } finally {
        closeDatabase();
      }
    });
}
