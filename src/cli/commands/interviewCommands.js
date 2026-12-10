import { closeDatabase, getDatabase } from '../../database/connection.js';
import { listInterviewSessions } from '../../services/database/repository.js';
import { handleMockInterview } from '../handlers.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
import { printError, printHeader, printInfo } from '../../ui/formatters.js';

export async function runInterviewHistory() {
  printHeader('Mock Interview History', 'Past interview sessions stored in SQLite');
  const db = await getDatabase();
  const sessions = await listInterviewSessions(25, db);

  if (sessions.length === 0) {
    printInfo('No interview sessions recorded yet. Run "devpilot interview start" to begin.');
    return [];
  }

  for (const s of sessions) {
    const scoreColor = theme.scoreColor(s.overallScore);
    console.log(
      `${palette.cyan(`#${String(s.id).padEnd(3)}`)} ${palette.white(`${s.domain} (${s.difficulty})`)} — ${scoreColor(`${s.overallScore}/100`)} ${palette.gray(`[${s.evaluationMode}, ${s.questionCount}Q] (${s.createdAt})`)}`
    );
    if (s.areasToRevise?.length) {
      console.log(palette.gray(`     Revise: ${s.areasToRevise.join('; ')}`));
    }
  }
  return sessions;
}

export function registerInterviewCommands(program) {
  const interviewCmd = program
    .command('interview')
    .description('Mock technical interview tools')
    .option('-d, --domain <domain>', 'Technology domain')
    .option('-l, --difficulty <difficulty>', 'Difficulty (Beginner, Intermediate, Advanced)')
    .option('-c, --count <count>', 'Number of questions (1-5)')
    .action(async (opts) => {
      try {
        await handleMockInterview({
          domain: opts.domain,
          difficulty: opts.difficulty,
          count: opts.count !== undefined ? opts.count : undefined
        });
      } finally {
        closeDatabase();
      }
    });

  interviewCmd
    .command('start')
    .description('Start a full mock technical interview session')
    .option('-d, --domain <domain>', 'Technology domain')
    .option('-l, --difficulty <difficulty>', 'Difficulty (Beginner, Intermediate, Advanced)')
    .option('-c, --count <count>', 'Number of questions (1-5)')
    .action(async (opts) => {
      try {
        await handleMockInterview({
          domain: opts.domain,
          difficulty: opts.difficulty,
          count: opts.count !== undefined ? opts.count : undefined
        });
      } finally {
        closeDatabase();
      }
    });

  interviewCmd
    .command('practice')
    .description('Quick 2-question offline rule-based interview practice')
    .option('-d, --domain <domain>', 'Technology domain', 'Backend Development')
    .option('-l, --difficulty <difficulty>', 'Difficulty (Beginner, Intermediate, Advanced)', 'Intermediate')
    .option('-c, --count <count>', 'Number of questions (1-5)', '2')
    .action(async (opts) => {
      try {
        await handleMockInterview({
          domain: opts.domain,
          difficulty: opts.difficulty,
          count: opts.count
        });
      } finally {
        closeDatabase();
      }
    });

  interviewCmd
    .command('history')
    .description('View past mock interview sessions and scores')
    .action(async () => {
      try {
        await runInterviewHistory();
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });
}
