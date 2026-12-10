import { Command } from 'commander';
import { APP_INFO } from '../config/settings.js';
import { runInteractiveMenu } from './menu.js';
import { registerCoreCommands } from './commands/coreCommands.js';
import { registerResumeCommands } from './commands/resumeCommands.js';
import { registerJobCommands } from './commands/jobCommands.js';
import { registerGitHubCommands } from './commands/githubCommands.js';
import { registerCareerCommands } from './commands/careerCommands.js';
import { registerInterviewCommands } from './commands/interviewCommands.js';
import { registerProjectCommands } from './commands/projectCommands.js';
import { registerDataCommands } from './commands/dataCommands.js';

export function buildCliProgram() {
  const program = new Command();

  program
    .name('devpilot')
    .description(`${APP_INFO.name} — ${APP_INFO.tagline}`)
    .version(APP_INFO.version, '-v, --version', 'Display DevPilot version')
    .enablePositionalOptions();

  registerCoreCommands(program);
  registerResumeCommands(program);
  registerJobCommands(program);
  registerGitHubCommands(program);
  registerCareerCommands(program);
  registerInterviewCommands(program);
  registerProjectCommands(program);
  registerDataCommands(program);

  // Default interactive menu when invoked with no subcommand
  program.action(async () => {
    await runInteractiveMenu();
  });

  return program;
}
