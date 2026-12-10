import { closeDatabase, getDatabase } from '../../database/connection.js';
import { analyzeLocalProject } from '../../modules/project/projectAnalyzer.js';
import { saveProjectAnalysis } from '../../services/database/repository.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
import { createSpinner } from '../../ui/loading.js';
import {
  printError,
  printHeader,
  printInfo,
  printKeyValue,
  printList,
  printMetricRow,
  printSection,
  printSuccess
} from '../../ui/formatters.js';
import { renderScoreBar } from '../../ui/score-bar.js';

export async function runProjectCommand(targetPath, { mode = 'analyze', allowAI = false } = {}) {
  const title = mode === 'review' ? 'Local Project Review' : 'Local Project Analysis';
  printHeader(title, 'Inspect structure, languages, testing, and engineering hygiene');

  const spinner = createSpinner(`Scanning ${targetPath}...`).start();
  try {
    const result = await analyzeLocalProject(targetPath, { mode, allowAI });
    spinner.stop();

    const db = await getDatabase();
    const saved = await saveProjectAnalysis(result, db);

    printKeyValue('Project', result.projectName, 17, palette.cyan);
    printKeyValue('Path', result.projectPath, 17, palette.gray);
    printKeyValue('Project Score', renderScoreBar(result.score, 20), 17);
    printKeyValue('Files Scanned', `${result.totalFiles} total (${result.sourceFilesCount} source, ${result.testFilesCount} test)`, 17, palette.white);
    printKeyValue('Lines of Code', String(result.totalLines), 17, palette.white);
    if (result.packageInfo) {
      printKeyValue(
        'Package Manifest',
        `${result.packageInfo.name} (${result.packageInfo.dependenciesCount} deps, ${result.packageInfo.scripts.length} scripts)`,
        17,
        palette.gray
      );
    }

    const langEntries = Object.entries(result.languages).sort((a, b) => b[1] - a[1]);
    if (langEntries.length > 0) {
      printSection('Languages Detected');
      for (const [lang, count] of langEntries) {
        printMetricRow(lang, `${count} file(s)`, 24, palette.cyan);
      }
    }

    printSection('Hygiene Checks');
    printMetricRow('README.md', result.checks.readme.exists ? `Present (${result.checks.readme.words} words)` : 'Missing', 24, result.checks.readme.exists ? palette.green : palette.red);
    printMetricRow('Automated Tests', result.testFilesCount > 0 ? `${result.testFilesCount} file(s)` : 'None detected', 24, result.testFilesCount > 0 ? palette.green : palette.red);
    printMetricRow('.gitignore', result.checks.hasGitignore ? 'Present' : 'Missing', 24, result.checks.hasGitignore ? palette.green : palette.red);
    printMetricRow('Linter Config', result.checks.hasLintConfig ? 'Present' : 'Not detected', 24, result.checks.hasLintConfig ? palette.green : palette.yellow);
    printMetricRow('CI Workflows', result.checks.hasCiConfig ? 'Present' : 'Not detected', 24, result.checks.hasCiConfig ? palette.green : palette.gray);
    printMetricRow('LICENSE', result.checks.hasLicense ? 'Present' : 'Missing', 24, result.checks.hasLicense ? palette.green : palette.gray);

    printSection('Strengths');
    printList(result.strengths, '+', palette.green);

    printSection('Issues');
    printList(result.issues, '-', palette.red);

    if (mode === 'review' && result.largeFiles.length > 0) {
      printSection('Large Source Files (> 500 lines)');
      printList(
        result.largeFiles.map((f) => `${f.path} (${f.lines} lines)`),
        '-',
        palette.yellow
      );
    }

    printSection('Recommendations');
    printList(result.recommendations, '-', palette.yellow);

    if (result.aiReview) {
      printSection(`AI Review Notes (${result.aiReview.provider})`, theme.heading);
      console.log(palette.white(result.aiReview.text));
    }

    if (result.truncated) {
      printInfo('Scan reached maximum file limit (4,000 files).');
    }

    console.log('');
    printSuccess(`Saved to local history (Entry #${saved.historyId}).`);
    return { result, historyId: saved.historyId };
  } catch (err) {
    spinner.stop();
    printError(err);
    process.exitCode = 1;
    return null;
  }
}

export function registerProjectCommands(program) {
  const projectCmd = program.command('project').description('Local software project analysis and review tools');

  projectCmd
    .command('analyze <path>')
    .description('Analyze a local project directory for tech stack, tests, and hygiene')
    .action(async (targetPath) => {
      try {
        await runProjectCommand(targetPath, { mode: 'analyze' });
      } finally {
        closeDatabase();
      }
    });

  projectCmd
    .command('review <path>')
    .description('Review a local project for modularity, documentation, and portfolio readiness')
    .option('--ai', 'Include optional AI review summary if configured', false)
    .action(async (targetPath, opts) => {
      try {
        await runProjectCommand(targetPath, { mode: 'review', allowAI: Boolean(opts.ai) });
      } finally {
        closeDatabase();
      }
    });
}
