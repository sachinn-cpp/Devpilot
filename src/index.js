#!/usr/bin/env node
import { buildCliProgram } from './cli/commands.js';
import { closeDatabase } from './database/connection.js';
import { printError } from './utils/logger.js';

async function main() {
  // Ensure clean UTF-8 output on Windows consoles where supported
  if (process.stdout.isTTY && typeof process.stdout.setDefaultEncoding === 'function') {
    process.stdout.setDefaultEncoding('utf8');
  }

  const program = buildCliProgram();
  await program.parseAsync(process.argv);
}

main().catch((err) => {
  if (err?.name === 'ExitPromptError') {
    console.log('\nSession cancelled.');
    closeDatabase();
    return;
  }
  printError(err);
  closeDatabase();
  process.exitCode = 1;
});
