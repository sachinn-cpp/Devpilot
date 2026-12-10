import { closeDatabase } from '../../database/connection.js';
import { fetchPublicGitHubPortfolio } from '../../services/github/githubService.js';
import { evaluateGitHubPortfolio } from '../../modules/github-auditor/githubAuditor.js';
import { handleGitHubAuditor } from '../handlers.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
import { createSpinner } from '../../ui/loading.js';
import {
  printError,
  printHeader,
  printInfo,
  printKeyValue,
  printMetricRow,
  printSection
} from '../../ui/formatters.js';
import { validateNumberRange } from '../../utils/validators.js';

export async function runGitHubRepos(username, { limit = 15, fetchFn = fetchPublicGitHubPortfolio } = {}) {
  const maxRows = Math.round(validateNumberRange(limit, 1, 30, 'Repository limit'));
  printHeader('GitHub Public Repositories', `Inspecting public repositories for ${username}`);

  const spinner = createSpinner(`Fetching repositories for ${username}...`).start();
  const data = await fetchFn(username);
  spinner.stop();

  const repos = data.repositories.slice(0, maxRows);
  printKeyValue('Username', `@${data.username}`, 17, palette.cyan);
  printKeyValue('Public Repos', `${data.profile.publicReposCount} total (showing ${repos.length})`, 17, palette.white);

  printSection('Repositories');
  if (repos.length === 0) {
    printInfo('No public repositories found.');
    return data;
  }

  for (const r of repos) {
    console.log('');
    const forkTag = r.isFork ? palette.gray(' [fork]') : '';
    console.log(`${palette.cyan(r.name)}${forkTag}`);
    console.log(palette.gray(`Language: ${r.language || 'Not specified'} | Stars: ${r.stars} | Forks: ${r.forks} | License: ${r.license || 'None'}`));
    if (r.description) {
      console.log(palette.white(r.description));
    } else {
      console.log(palette.yellow('Description: Missing'));
    }
  }

  console.log('');
  printInfo('Only public repositories are listed.');
  return data;
}

export async function runGitHubLanguages(username, { fetchFn = fetchPublicGitHubPortfolio } = {}) {
  printHeader('GitHub Language Footprint', `Primary languages across public repositories for ${username}`);

  const spinner = createSpinner(`Analyzing languages for ${username}...`).start();
  const data = await fetchFn(username);
  spinner.stop();

  const audit = evaluateGitHubPortfolio(data);
  const entries = Object.entries(audit.languages).sort((a, b) => b[1] - a[1]);
  const totalTagged = entries.reduce((sum, [, count]) => sum + count, 0);

  printKeyValue('Username', `@${data.username}`, 17, palette.cyan);
  printKeyValue('Original Repos', String(audit.originalReposCount), 17, palette.white);

  printSection('Language Distribution');
  if (entries.length === 0) {
    printInfo('No primary repository languages detected across public repos.');
    return audit;
  }

  for (const [lang, count] of entries) {
    const pct = totalTagged > 0 ? Math.round((count / totalTagged) * 100) : 0;
    printMetricRow(lang, `${String(pct).padStart(3, ' ')}%  (${count} repo${count === 1 ? '' : 's'})`, 22, palette.cyan);
  }
  return audit;
}

export async function runGitHubActivity(username, { fetchFn = fetchPublicGitHubPortfolio } = {}) {
  printHeader('GitHub Public Activity', `Recent public repository updates for ${username}`);

  const spinner = createSpinner(`Checking public activity for ${username}...`).start();
  const data = await fetchFn(username);
  spinner.stop();

  const now = Date.now();
  const msPerDay = 24 * 60 * 60 * 1000;
  const original = data.repositories.filter((r) => !r.isFork);

  let active30 = 0;
  let active90 = 0;
  let active180 = 0;

  for (const r of original) {
    if (!r.pushedAt) continue;
    const days = (now - new Date(r.pushedAt).getTime()) / msPerDay;
    if (days <= 30) active30 += 1;
    if (days <= 90) active90 += 1;
    if (days <= 180) active180 += 1;
  }

  printKeyValue('Username', `@${data.username}`, 18, palette.cyan);
  printKeyValue('Active (30 days)', `${active30} original repo(s)`, 18, active30 > 0 ? palette.green : palette.yellow);
  printKeyValue('Active (90 days)', `${active90} original repo(s)`, 18, active90 > 0 ? palette.green : palette.yellow);
  printKeyValue('Active (180 days)', `${active180} original repo(s)`, 18, palette.white);

  printSection('Most Recently Updated Public Repositories', theme.subheading);
  const sorted = [...data.repositories]
    .filter((r) => r.pushedAt)
    .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt))
    .slice(0, 8);

  if (sorted.length === 0) {
    printInfo('No public repository push timestamps available.');
  } else {
    for (const r of sorted) {
      const dateStr = new Date(r.pushedAt).toISOString().slice(0, 10);
      printMetricRow(r.name, `${dateStr}  (${r.language || 'Not specified'})`, 28, palette.gray);
    }
  }

  console.log('');
  printInfo('Only public repository timestamps are analyzed; private contributions are not inspected.');
  return { active30, active90, active180, recentRepos: sorted };
}

export function registerGitHubCommands(program) {
  const githubCmd = program.command('github').description('GitHub public portfolio analysis tools');

  githubCmd
    .command('audit <username>')
    .description('Audit a public GitHub profile or profile URL')
    .action(async (username) => {
      try {
        const res = await handleGitHubAuditor({ username });
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  githubCmd
    .command('repos <username>')
    .description('List public repositories and metadata for a GitHub user')
    .option('-l, --limit <count>', 'Maximum repositories to display (1-30)', '15')
    .action(async (username, opts) => {
      try {
        await runGitHubRepos(username, { limit: Number(opts.limit) });
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  githubCmd
    .command('languages <username>')
    .description('Analyze programming language distribution across public repositories')
    .action(async (username) => {
      try {
        await runGitHubLanguages(username);
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  githubCmd
    .command('activity <username>')
    .description('Analyze recent public repository commit/push activity')
    .action(async (username) => {
      try {
        await runGitHubActivity(username);
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });
}
