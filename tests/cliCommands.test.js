import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';
import { analyzeLocalProject } from '../src/modules/project/projectAnalyzer.js';
import {
  runGitHubActivity,
  runGitHubLanguages,
  runGitHubRepos
} from '../src/cli/commands/githubCommands.js';

const CLI_ENTRY = path.resolve('src/index.js');

function runCli(args, envOverrides = {}) {
  return execFileSync(process.execPath, [CLI_ENTRY, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ...envOverrides
    }
  });
}

describe('Modular CLI Command Groups (Core, Resume, Job, GitHub, Career, Interview, Project, Data)', () => {
  it('executes core, resume, career, project, and data commands end-to-end in an isolated DEVPILOT_HOME', () => {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-cmds-'));
    const env = { DEVPILOT_HOME: tmpHome };

    try {
      // 1. CORE: --help, doctor, status, config
      const helpOut = runCli(['--help'], env);
      for (const cmdName of ['doctor', 'status', 'config', 'resume', 'job', 'github', 'career', 'roadmap', 'skills', 'goals', 'interview', 'project', 'history', 'export', 'backup', 'restore']) {
        assert.ok(helpOut.includes(cmdName), `Expected --help to include ${cmdName}`);
      }

      const doctorOut = runCli(['doctor'], env);
      assert.ok(doctorOut.includes('DevPilot Environment Diagnostics'));
      assert.ok(doctorOut.includes('All core system checks passed'));

      const configOut = runCli(['config'], env);
      assert.ok(configOut.includes('DevPilot Configuration'));
      assert.ok(configOut.includes('Preferred AI'));

      // 2. RESUME: analyze, compare, report
      const pdfA = path.join(tmpHome, 'resume-v1.pdf');
      const pdfB = path.join(tmpHome, 'resume-v2.pdf');
      fs.writeFileSync(
        pdfA,
        createTestPdfBuffer([
          'Alex Rivera',
          'alex@example.com',
          'SKILLS',
          'JavaScript, HTML5, CSS3',
          'PROJECTS',
          'Portfolio Website'
        ])
      );
      fs.writeFileSync(pdfB, createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES));

      runCli(['resume', 'analyze', pdfB], env);
      const compareOut = runCli(['resume', 'compare', pdfA, pdfB], env);
      assert.ok(compareOut.includes('Resume Comparison'));
      assert.ok(compareOut.includes('Score Delta'));

      const resumeReportOut = runCli(['resume', 'report', '--format', 'md'], env);
      assert.ok(resumeReportOut.includes('Resume report generated'));

      // 3. CAREER: career readiness, roadmap, show, progress, skills, goals
      const careerReadyOut = runCli(['career', 'readiness'], env);
      assert.ok(careerReadyOut.includes('Overall Career Readiness'));

      runCli(
        ['roadmap', '--domain', 'Backend Development', '--level', 'Beginner', '--hours', '2', '--goal', 'Backend Engineer'],
        env
      );
      const roadmapShowOut = runCli(['roadmap', 'show'], env);
      assert.ok(roadmapShowOut.includes('Active Learning Roadmap'));
      assert.ok(roadmapShowOut.includes('Backend Development'));

      const progressOut = runCli(['roadmap', 'progress'], env);
      assert.ok(progressOut.includes('Roadmap Learning Progress'));
      const toggleOut = runCli(['roadmap', 'progress', '--toggle', '1'], env);
      assert.ok(toggleOut.includes('Task #1 marked as completed'));

      const goalsOut = runCli(['goals', '--set', 'Staff Backend Engineer', '--hours', '3', '--level', 'Intermediate'], env);
      assert.ok(goalsOut.includes('Staff Backend Engineer'));

      const skillsOut = runCli(['skills'], env);
      assert.ok(skillsOut.includes('Developer Skills Inventory'));
      assert.ok(skillsOut.includes('JavaScript'));

      // 4. INTERVIEW: history
      const intHistOut = runCli(['interview', 'history'], env);
      assert.ok(intHistOut.includes('Mock Interview History'));

      // 5. PROJECT: analyze & review on a simulated local project folder
      const projDir = path.join(tmpHome, 'sample-project');
      fs.mkdirSync(path.join(projDir, 'src'), { recursive: true });
      fs.mkdirSync(path.join(projDir, 'tests'), { recursive: true });
      fs.writeFileSync(path.join(projDir, 'README.md'), '# Sample App\n\n## Install\nRun npm install and npm test.\n'.repeat(8));
      fs.writeFileSync(path.join(projDir, '.gitignore'), 'node_modules/\n.env\n');
      fs.writeFileSync(path.join(projDir, 'package.json'), JSON.stringify({ name: 'sample-app', version: '1.0.0', scripts: { test: 'node --test' } }));
      fs.writeFileSync(path.join(projDir, 'src', 'app.js'), 'export const add = (a, b) => a + b;\n');
      fs.writeFileSync(path.join(projDir, 'tests', 'app.test.js'), 'import assert from "node:assert"; assert.equal(1, 1);\n');

      const projAnalyzeOut = runCli(['project', 'analyze', projDir], env);
      assert.ok(projAnalyzeOut.includes('Local Project Analysis'));
      assert.ok(projAnalyzeOut.includes('sample-project'));

      const projReviewOut = runCli(['project', 'review', projDir], env);
      assert.ok(projReviewOut.includes('Local Project Review'));

      // 6. STATUS & DATA: status, history --type, export, backup, restore
      const statusOut = runCli(['status'], env);
      assert.ok(statusOut.includes('DevPilot Workspace Status'));
      assert.ok(statusOut.includes('Staff Backend Engineer'));

      const filteredHistOut = runCli(['history', '--type', 'project'], env);
      assert.ok(filteredHistOut.includes('Project Analyze: sample-project'));

      const exportPath = path.join(tmpHome, 'full-export.json');
      const exportOut = runCli(['export', '--format', 'json', '--output', exportPath], env);
      assert.ok(exportOut.includes('JSON data export complete'));
      const exportedJson = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
      assert.equal(exportedJson.profile.targetCareer, 'Staff Backend Engineer');

      const backupPath = path.join(tmpHome, 'manual-backup.db');
      const backupOut = runCli(['backup', '--output', backupPath], env);
      assert.ok(backupOut.includes('Database backup created and verified'));

      // Mutate goals, then restore from backup and verify original goal comes back
      runCli(['goals', '--set', 'Temporary Overwrite Goal'], env);
      const restoreOut = runCli(['restore', backupPath, '--yes'], env);
      assert.ok(restoreOut.includes('Database restored successfully'));

      const statusAfterRestore = runCli(['status'], env);
      assert.ok(statusAfterRestore.includes('Staff Backend Engineer'));
      assert.ok(!statusAfterRestore.includes('Temporary Overwrite Goal'));
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  });

  it('executes GitHub repos, languages, and activity subcommands with mocked public portfolio data', async () => {
    const recentIso = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const mockFetch = async () => ({
      username: 'octodev',
      profileUrl: 'https://github.com/octodev',
      profile: {
        name: 'Octo Dev',
        bio: 'Building CLI tools',
        followers: 10,
        publicReposCount: 2
      },
      repositories: [
        {
          name: 'cli-core',
          htmlUrl: 'https://github.com/octodev/cli-core',
          description: 'Core CLI tool',
          language: 'JavaScript',
          stars: 14,
          forks: 2,
          topics: ['cli'],
          license: 'MIT',
          isFork: false,
          archived: false,
          pushedAt: recentIso,
          readme: { hasReadme: true, size: 600, excerpt: '# cli-core\n## Usage\n' }
        },
        {
          name: 'py-utils',
          htmlUrl: 'https://github.com/octodev/py-utils',
          description: 'Python utilities',
          language: 'Python',
          stars: 3,
          forks: 0,
          topics: [],
          license: null,
          isFork: false,
          archived: false,
          pushedAt: recentIso,
          readme: { hasReadme: false, size: 0, excerpt: '' }
        }
      ],
      metadata: { inspectedScope: 'public_only', privateReposInspected: false }
    });

    const reposData = await runGitHubRepos('octodev', { limit: 10, fetchFn: mockFetch });
    assert.equal(reposData.repositories.length, 2);

    const langAudit = await runGitHubLanguages('octodev', { fetchFn: mockFetch });
    assert.equal(langAudit.languages.JavaScript, 1);
    assert.equal(langAudit.languages.Python, 1);

    const activity = await runGitHubActivity('octodev', { fetchFn: mockFetch });
    assert.equal(activity.active30, 2);
  });

  it('rejects missing project directory cleanly in analyzeLocalProject', async () => {
    await assert.rejects(
      () => analyzeLocalProject(path.join(os.tmpdir(), 'definitely-missing-dir-999')),
      /not found/i
    );
  });
});
