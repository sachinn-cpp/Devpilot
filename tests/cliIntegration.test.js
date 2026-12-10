import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';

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

describe('CLI End-to-End Integration (Isolated DEVPILOT_HOME)', () => {
  it('runs --version, --help, resume analyze, job match, roadmap, readiness, report, and history across restarts', () => {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-cli-'));
    const env = { DEVPILOT_HOME: tmpHome };

    try {
      const versionOut = runCli(['--version'], env);
      assert.equal(versionOut.trim(), '1.0.0');

      const helpOut = runCli(['--help'], env);
      assert.ok(helpOut.includes('DEVPILOT'));

      // Create simulated PDF and JD file inside temp dir
      const pdfPath = path.join(tmpHome, 'sample-resume.pdf');
      const jdPath = path.join(tmpHome, 'sample-jd.txt');
      fs.writeFileSync(pdfPath, createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES));
      fs.writeFileSync(
        jdPath,
        'Role: Full Stack Engineer\nRequired: JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, AWS.'
      );

      // Run resume analyze
      const resumeOut = runCli(['resume', 'analyze', pdfPath], env);
      assert.ok(resumeOut.includes('Overall ATS Compatibility'));
      assert.ok(resumeOut.includes('Saved to local history'));

      // Run job match
      const jobOut = runCli(['job', 'match', pdfPath, jdPath], env);
      assert.ok(jobOut.includes('Match Summary'));
      assert.ok(jobOut.includes('Full Stack Engineer'));

      // Run roadmap
      const roadmapOut = runCli(
        ['roadmap', '--domain', 'Backend Development', '--level', 'Intermediate', '--hours', '2', '--goal', 'Backend Engineer'],
        env
      );
      assert.ok(roadmapOut.includes('Roadmap: Backend Development'));
      assert.ok(roadmapOut.includes('Phase 1: Fundamentals'));

      // Run readiness
      const readinessOut = runCli(['readiness'], env);
      assert.ok(readinessOut.includes('Overall Career Readiness'));

      // Verify persistence across separate CLI invocations via history --list
      const historyOut = runCli(['history', '--list'], env);
      assert.ok(historyOut.includes('Resume ATS: sample-resume.pdf'));
      assert.ok(historyOut.includes('Job Match: Full Stack Engineer'));
      assert.ok(historyOut.includes('Roadmap: Backend Development'));
      assert.ok(historyOut.includes('Career Readiness Assessment'));

      // Generate reports
      const reportOut = runCli(['report', '--format', 'both'], env);
      assert.match(reportOut, /HTML Report\s*:/);
      assert.match(reportOut, /Markdown Report\s*:/);

      const reportsDir = path.join(tmpHome, 'reports');
      const reportFiles = fs.readdirSync(reportsDir);
      assert.ok(reportFiles.some((f) => f.endsWith('.html')));
      assert.ok(reportFiles.some((f) => f.endsWith('.md')));
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  });
});
