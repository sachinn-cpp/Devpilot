import fs from 'node:fs';
import path from 'node:path';
import {
  APP_INFO,
  BASE_DIR,
  LIMITS,
  getAIConfig,
  getGitHubConfig,
  getPaths
} from '../../config/settings.js';
import { closeDatabase, getDatabase } from '../../database/connection.js';
import {
  getLatestGitHubAudit,
  getLatestInterviewSession,
  getLatestJobMatch,
  getLatestLearningRoadmap,
  getLatestResumeAnalysis,
  getRoadmapProgress,
  getUserProfile,
  listDsaProblems,
  listHistory,
  listJobApplications
} from '../../services/database/repository.js';
import { computeCurrentReadinessFromDb } from '../../modules/readiness/readinessCalculator.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
import {
  printError,
  printHeader,
  printInfo,
  printKeyValue,
  printSection,
  printSuccess,
  printWarning
} from '../../ui/formatters.js';
import { renderScoreBar } from '../../ui/score-bar.js';
import { ValidationError } from '../../utils/errors.js';

const ALLOWED_SAFE_ENV_KEYS = new Set([
  'DEVPILOT_AI_PROVIDER',
  'GEMINI_MODEL',
  'OPENAI_MODEL',
  'DEVPILOT_HTTP_TIMEOUT'
]);

function checkDirWritable(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    fs.accessSync(dirPath, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function updateSafeEnvSetting(key, value) {
  if (!ALLOWED_SAFE_ENV_KEYS.has(key)) {
    throw new ValidationError(
      `Unsupported or secret key "${key}". Allowed keys: ${Array.from(ALLOWED_SAFE_ENV_KEYS).join(', ')}. Set API keys directly in .env.`
    );
  }
  const cleanVal = String(value ?? '').trim();
  if (!cleanVal || /[\r\n]/.test(cleanVal)) {
    throw new ValidationError('Configuration value cannot be empty or multiline.');
  }
  if (key === 'DEVPILOT_AI_PROVIDER' && !['gemini', 'openai'].includes(cleanVal.toLowerCase())) {
    throw new ValidationError('DEVPILOT_AI_PROVIDER must be "gemini" or "openai".');
  }
  if (key === 'DEVPILOT_HTTP_TIMEOUT') {
    const num = Number(cleanVal);
    if (!Number.isFinite(num) || num < 1000 || num > 120000) {
      throw new ValidationError('DEVPILOT_HTTP_TIMEOUT must be between 1000 and 120000 ms.');
    }
  }

  const envPath = path.join(BASE_DIR, '.env');
  const existingLines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    : [];

  let updated = false;
  const nextLines = existingLines.map((line) => {
    if (line.trim().startsWith(`${key}=`)) {
      updated = true;
      return `${key}=${cleanVal}`;
    }
    return line;
  });
  if (!updated) {
    nextLines.push(`${key}=${cleanVal}`);
  }
  fs.writeFileSync(envPath, nextLines.join('\n').replace(/\n+$/, '\n'), 'utf8');
  return envPath;
}

export async function runDoctorCommand() {
  printHeader('DevPilot Environment Diagnostics', 'Verify runtime, SQLite, directories, and optional providers');
  let hasFailure = false;

  // 1. Node.js version
  const major = Number(process.versions.node.split('.')[0]);
  const nodeOk = major >= 22;
  if (!nodeOk) hasFailure = true;
  printKeyValue(
    'Node.js Runtime',
    `${process.version} (${process.platform}/${process.arch})`,
    22,
    nodeOk ? palette.green : palette.red
  );

  // 2. Paths & Writability
  const paths = getPaths();
  const dataWritable = checkDirWritable(paths.dataDir);
  const reportsWritable = checkDirWritable(paths.reportsDir);
  if (!dataWritable || !reportsWritable) hasFailure = true;

  printKeyValue(
    'Data Directory',
    `${paths.dataDir} (${dataWritable ? 'writable' : 'not writable'})`,
    22,
    dataWritable ? palette.green : palette.red
  );
  printKeyValue(
    'Reports Directory',
    `${paths.reportsDir} (${reportsWritable ? 'writable' : 'not writable'})`,
    22,
    reportsWritable ? palette.green : palette.red
  );

  // 3. SQLite Database & Migrations
  try {
    const db = await getDatabase();
    const migrations = db.prepare('SELECT name FROM schema_migrations ORDER BY id ASC').all();
    printKeyValue(
      'SQLite Database',
      `Connected (${migrations.length} migration(s) applied)`,
      22,
      palette.green
    );
  } catch (err) {
    hasFailure = true;
    printKeyValue('SQLite Database', `Error: ${err.message}`, 22, palette.red);
  }

  // 4. Optional Integrations
  const ai = getAIConfig();
  const gh = getGitHubConfig();
  const envExists = fs.existsSync(path.join(BASE_DIR, '.env')) || fs.existsSync(path.join(process.cwd(), '.env'));

  printSection('Optional Integrations');
  printKeyValue('.env File', envExists ? 'Present' : 'Not found (offline defaults active)', 22, envExists ? palette.green : palette.gray);
  printKeyValue('Gemini API Key', ai.geminiKey ? `Configured (${ai.geminiModel})` : 'Not set', 22, ai.geminiKey ? palette.green : palette.gray);
  printKeyValue('OpenAI API Key', ai.openaiKey ? `Configured (${ai.openaiModel})` : 'Not set', 22, ai.openaiKey ? palette.green : palette.gray);
  printKeyValue('GitHub Token', gh.token ? 'Configured (5,000 req/hr)' : 'Not set (60 req/hr public limit)', 22, gh.token ? palette.green : palette.gray);

  console.log('');
  if (hasFailure) {
    printWarning('One or more critical diagnostic checks failed.');
    process.exitCode = 1;
  } else {
    printSuccess('All core system checks passed.');
  }
}

export async function runStatusCommand() {
  printHeader('DevPilot Workspace Status', `v${APP_INFO.version}`);
  const db = await getDatabase();
  const [profile, resume, jobMatch, github, roadmap, interview, jobs, dsa, history] =
    await Promise.all([
      getUserProfile(db),
      getLatestResumeAnalysis(db),
      getLatestJobMatch(db),
      getLatestGitHubAudit(db),
      getLatestLearningRoadmap(db),
      getLatestInterviewSession(db),
      listJobApplications(db),
      listDsaProblems(db),
      listHistory({ limit: 5 }, db)
    ]);

  const readiness = await computeCurrentReadinessFromDb(db);
  const roadmapItems = roadmap ? await getRoadmapProgress(roadmap.id, db) : [];
  const roadmapDone = roadmapItems.filter((i) => i.completed).length;

  printSection('Profile & Readiness', theme.heading);
  printKeyValue(
    'Profile',
    profile ? `${profile.name} (${profile.targetCareer || profile.skillLevel})` : 'Not configured',
    22,
    profile ? palette.white : palette.gray
  );
  printKeyValue('Career Readiness', renderScoreBar(readiness.overallScore, 20), 22);

  printSection('Latest Assessments');
  printKeyValue('Resume ATS', resume ? `${resume.overallScore}/100 (${resume.fileName})` : 'Not assessed', 22, resume ? theme.scoreColor(resume.overallScore) : palette.gray);
  printKeyValue('Job Match', jobMatch ? `${jobMatch.matchScore}/100 (${jobMatch.jobTitle})` : 'Not assessed', 22, jobMatch ? theme.scoreColor(jobMatch.matchScore) : palette.gray);
  printKeyValue('GitHub Audit', github ? `${github.portfolioScore}/100 (@${github.username})` : 'Not assessed', 22, github ? theme.scoreColor(github.portfolioScore) : palette.gray);
  printKeyValue('Mock Interview', interview ? `${interview.overallScore}/100 (${interview.domain})` : 'Not assessed', 22, interview ? theme.scoreColor(interview.overallScore) : palette.gray);

  printSection('Trackers & Learning');
  printKeyValue('Active Roadmap', roadmap ? `${roadmap.domain} (${roadmapDone}/${roadmapItems.length} tasks)` : 'None', 22, roadmap ? palette.cyan : palette.gray);
  printKeyValue('Job Applications', `${jobs.length} tracked`, 22, palette.white);
  const solvedDsa = dsa.filter((d) => d.status === 'Solved').length;
  printKeyValue('DSA Problems', `${solvedDsa}/${dsa.length} solved`, 22, palette.white);
  printKeyValue('Recent History', `${history.length} recent record(s)`, 22, palette.gray);
}

export function runConfigCommand(options = {}) {
  printHeader('DevPilot Configuration', 'Environment & local paths (API secrets are never printed)');

  if (options.set) {
    const eqIdx = String(options.set).indexOf('=');
    if (eqIdx <= 0) {
      throw new ValidationError('Use format --set KEY=VALUE (e.g., --set DEVPILOT_AI_PROVIDER=gemini).');
    }
    const key = options.set.slice(0, eqIdx).trim();
    const val = options.set.slice(eqIdx + 1).trim();
    const envPath = updateSafeEnvSetting(key, val);
    printSuccess(`Updated ${key} in ${envPath}`);
    return;
  }

  const paths = getPaths();
  const ai = getAIConfig();
  const gh = getGitHubConfig();

  printSection('Paths & Limits', theme.heading);
  printKeyValue('Base Directory', paths.baseDir, 22, palette.white);
  printKeyValue('SQLite Database', paths.dbPath, 22, palette.white);
  printKeyValue('Reports Directory', paths.reportsDir, 22, palette.white);
  printKeyValue('HTTP Timeout', `${LIMITS.httpTimeoutMs} ms`, 22, palette.gray);

  printSection('AI & API Settings');
  printKeyValue('Preferred AI', ai.preferredProvider, 22, palette.cyan);
  printKeyValue('Gemini Model', ai.geminiModel, 22, palette.white);
  printKeyValue('Gemini API Key', ai.geminiKey ? 'Configured (hidden)' : 'Not configured', 22, ai.geminiKey ? palette.green : palette.gray);
  printKeyValue('OpenAI Model', ai.openaiModel, 22, palette.white);
  printKeyValue('OpenAI API Key', ai.openaiKey ? 'Configured (hidden)' : 'Not configured', 22, ai.openaiKey ? palette.green : palette.gray);
  printKeyValue('GitHub Token', gh.token ? 'Configured (hidden)' : 'Not configured', 22, gh.token ? palette.green : palette.gray);

  console.log('');
  printInfo('To update non-secret options: devpilot config --set DEVPILOT_AI_PROVIDER=openai');
}

export function registerCoreCommands(program) {
  program
    .command('doctor')
    .description('Run diagnostics on Node.js, SQLite, directories, and API keys')
    .action(async () => {
      try {
        await runDoctorCommand();
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('status')
    .description('Display local career readiness, latest scores, and tracker summary')
    .action(async () => {
      try {
        await runStatusCommand();
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('config')
    .description('Inspect or update safe DevPilot configuration settings')
    .option('--show', 'Display current configuration (default)', true)
    .option('--set <keyValue>', 'Update a safe non-secret .env setting (KEY=VALUE)')
    .action((opts) => {
      try {
        runConfigCommand({ set: opts.set });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      }
    });
}
