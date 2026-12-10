import inquirer from 'inquirer';
import { displayBanner } from '../ui/banner.js';
import { palette } from '../ui/colors.js';
import { theme } from '../ui/theme.js';
import { printError, printInfo } from '../ui/formatters.js';
import {
  handleCareerCoach,
  handleGitHubAuditor,
  handleHistoryView,
  handleJobMatcher,
  handleMockInterview,
  handleReadinessScore,
  handleReportGenerator,
  handleResumeAnalyzer,
  handleRoadmapGenerator,
  handleUserProfile
} from './handlers.js';
import { getAIStatus } from '../services/ai/aiService.js';
import { closeDatabase } from '../database/connection.js';

const FEATURES = [
  { num: 1, label: 'Resume ATS Analyzer' },
  { num: 2, label: 'Job Description Matcher' },
  { num: 3, label: 'GitHub Portfolio Auditor' },
  { num: 4, label: 'Career Readiness Score' },
  { num: 5, label: 'Personalized Learning Roadmap' },
  { num: 6, label: 'Mock Technical Interview' },
  { num: 7, label: 'AI Career Coach' },
  { num: 8, label: 'Generate Career Reports' },
  { num: 9, label: 'Analysis History' },
  { num: 10, label: 'User Profile' }
];

const MENU_CHOICES = [
  ...FEATURES.map((item) => ({
    name: `${palette.cyan(String(item.num).padStart(2, ' ') + '.')} ${palette.white(item.label)}`,
    value: String(item.num)
  })),
  new inquirer.Separator(palette.gray('--------------------------------')),
  {
    name: `${palette.gray(' 0.')} ${palette.gray('Exit')}`,
    value: '0'
  }
];

export function renderMenuSummary() {
  for (const item of FEATURES) {
    console.log(`${palette.cyan(String(item.num).padStart(2, ' ') + '.')} ${palette.white(item.label)}`);
  }
  console.log(`${palette.gray(' 0.')} ${palette.gray('Exit')}`);
}

export async function runInteractiveMenu() {
  displayBanner();

  printInfo('CLI commands: npx devpilot --help | devpilot doctor | devpilot status');

  const aiStatus = getAIStatus();
  if (aiStatus.configured) {
    printInfo(`Optional AI available: ${aiStatus.primaryProvider.toUpperCase()}`);
  }

  let running = true;
  while (running) {
    console.log('');
    try {
      const { choice } = await inquirer.prompt([
        {
          type: 'list',
          name: 'choice',
          message: theme.heading('Select a command:'),
          pageSize: 12,
          choices: MENU_CHOICES
        }
      ]);

      switch (choice) {
        case '1':
          await handleResumeAnalyzer();
          break;
        case '2':
          await handleJobMatcher();
          break;
        case '3':
          await handleGitHubAuditor();
          break;
        case '4':
          await handleReadinessScore();
          break;
        case '5':
          await handleRoadmapGenerator();
          break;
        case '6':
          await handleMockInterview();
          break;
        case '7':
          await handleCareerCoach();
          break;
        case '8':
          await handleReportGenerator();
          break;
        case '9':
          await handleHistoryView();
          break;
        case '10':
          await handleUserProfile();
          break;
        case '0':
          running = false;
          console.log(palette.gray('\nExited DevPilot.\n'));
          break;
        default:
          break;
      }
    } catch (err) {
      if (err?.name === 'ExitPromptError') {
        running = false;
        console.log(palette.gray('\nSession ended.\n'));
      } else {
        printError(err);
      }
    }
  }

  closeDatabase();
}
