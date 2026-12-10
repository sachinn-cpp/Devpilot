import fs from 'node:fs';
import path from 'node:path';
import inquirer from 'inquirer';
import { getPaths } from '../../config/settings.js';
import { closeDatabase, getDatabase } from '../../database/connection.js';
import {
  backupDatabase,
  exportAllData,
  listHistory,
  restoreDatabase
} from '../../services/database/repository.js';
import { generateAndSaveReports } from '../../modules/reports/reportGenerator.js';
import {
  handleHistoryView,
  handleReportGenerator,
  handleUserProfile
} from '../handlers.js';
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
import { ValidationError } from '../../utils/errors.js';

export async function runExportCommand({ format = 'json', output = null } = {}) {
  const fmt = String(format || 'json').toLowerCase();
  if (!['json', 'md', 'html'].includes(fmt)) {
    throw new ValidationError('Export format must be json, md, or html.');
  }

  printHeader('Export DevPilot Data', `Format: ${fmt.toUpperCase()}`);
  const db = await getDatabase();
  const { reportsDir } = getPaths();

  if (fmt === 'json') {
    const payload = await exportAllData(db);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outPath = output
      ? path.resolve(output)
      : path.join(reportsDir, `devpilot-export-${stamp}.json`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
    printKeyValue('Exported File', outPath, 17, palette.cyan);
    printKeyValue('History Records', String(payload.history.length), 17, palette.white);
    printSuccess('JSON data export complete.');
    return { path: outPath, format: 'json', payload };
  }

  const targetDir = output ? path.dirname(path.resolve(output)) : reportsDir;
  const baseName = output ? path.basename(output, path.extname(output)) : 'devpilot-export';
  const out = await generateAndSaveReports({
    formats: [fmt],
    baseName,
    reportsDir: targetDir,
    db
  });
  const exportedPath = fmt === 'html' ? out.htmlPath : out.mdPath;
  printKeyValue('Exported File', exportedPath, 17, palette.cyan);
  printSuccess(`${fmt.toUpperCase()} export complete.`);
  return { path: exportedPath, format: fmt };
}

export async function runBackupCommand({ output = null } = {}) {
  printHeader('Backup SQLite Database', 'Create a verified local SQLite backup');
  const db = await getDatabase();
  const res = await backupDatabase(output, db);
  printKeyValue('Backup File', res.backupPath, 17, palette.cyan);
  printKeyValue('Size', `${(res.sizeBytes / 1024).toFixed(1)} KB`, 17, palette.white);
  printKeyValue('Tables Verified', String(res.tableCount), 17, palette.green);
  printSuccess('Database backup created and verified.');
  return res;
}

export async function runRestoreCommand(backupFile, { yes = false } = {}) {
  printHeader('Restore SQLite Database', 'Restore DevPilot data from a backup file');

  if (!yes && process.stdin.isTTY) {
    const { confirmRestore } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmRestore',
        message: 'Restoring will overwrite the current local database (a safety backup will be created first). Continue?',
        default: false
      }
    ]);
    if (!confirmRestore) {
      printWarning('Restore cancelled.');
      return null;
    }
  } else if (!yes && !process.stdin.isTTY) {
    throw new ValidationError('Pass --yes to confirm database restore in non-interactive mode.');
  }

  const res = await restoreDatabase(backupFile);
  printKeyValue('Restored From', res.restoredFrom, 18, palette.cyan);
  printKeyValue('Database Path', res.restoredTo, 18, palette.white);
  if (res.preRestoreBackup) {
    printKeyValue('Safety Snapshot', res.preRestoreBackup, 18, palette.gray);
  }
  printSuccess('Database restored successfully.');
  return res;
}

export function registerDataCommands(program) {
  program
    .command('history')
    .description('View local analysis history and compare historical scores')
    .option('--list', 'Print history non-interactively and exit', false)
    .option('-t, --type <type>', 'Filter by analysis type (resume, job_match, github, readiness, roadmap, interview, project)')
    .action(async (opts) => {
      try {
        if (opts.type) {
          printHeader('Filtered Analysis History', `Type: ${opts.type}`);
          const entries = await listHistory({ type: opts.type, limit: 30 });
          if (entries.length === 0) {
            printInfo(`No history entries found for type "${opts.type}".`);
          } else {
            printSection(`Matching Entries (${entries.length})`, theme.heading);
            for (const row of entries) {
              const score = row.score !== null && row.score !== undefined ? `${row.score}/100` : 'N/A';
              console.log(`${palette.cyan(`#${String(row.id).padEnd(4)}`)} ${palette.white(row.title)} — ${score} ${palette.gray(`(${row.created_at})`)}`);
            }
          }
          return;
        }
        await handleHistoryView({ nonInteractive: Boolean(opts.list) });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('export')
    .description('Export all local DevPilot data and assessments (json, md, or html)')
    .option('-f, --format <format>', 'Export format: json, md, or html', 'json')
    .option('-o, --output <path>', 'Custom output file path')
    .action(async (opts) => {
      try {
        await runExportCommand({ format: opts.format, output: opts.output });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('backup')
    .description('Create an atomic backup of the local SQLite database')
    .option('-o, --output <path>', 'Custom backup .db file path')
    .action(async (opts) => {
      try {
        await runBackupCommand({ output: opts.output });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('restore <file>')
    .description('Restore the local SQLite database from a verified backup file')
    .option('-y, --yes', 'Confirm overwrite without interactive prompt', false)
    .action(async (file, opts) => {
      try {
        await runRestoreCommand(file, { yes: Boolean(opts.yes) });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  // Preserve report & profile commands
  program
    .command('report')
    .description('Generate career reports in HTML and/or Markdown')
    .option('-f, --format <format>', 'Output format: html, md, or both', 'both')
    .action(async (opts) => {
      try {
        const fmt = String(opts.format || '').toLowerCase();
        if (!['html', 'md', 'both'].includes(fmt)) {
          throw new ValidationError('Report format must be html, md, or both.');
        }
        const res = await handleReportGenerator({ format: fmt });
        if (!res) process.exitCode = 1;
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  program
    .command('profile')
    .description('Create or update your local developer profile')
    .option('--view', 'Display current profile without editing', false)
    .action(async (opts) => {
      try {
        await handleUserProfile({ viewOnly: Boolean(opts.view) });
      } finally {
        closeDatabase();
      }
    });
}
