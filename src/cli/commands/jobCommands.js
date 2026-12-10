import { closeDatabase } from '../../database/connection.js';
import { handleJobMatcher } from '../handlers.js';

export function registerJobCommands(program) {
  const jobCmd = program.command('job').description('Job description matching tools');

  jobCmd
    .command('match <resume> <jobDescription>')
    .description('Compare a PDF resume against a job description text or .txt/.md file')
    .action(async (resume, jobDescription) => {
      try {
        const res = await handleJobMatcher({ resumePath: resume, jobInput: jobDescription });
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });
}
