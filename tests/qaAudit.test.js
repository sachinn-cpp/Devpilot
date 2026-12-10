import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../src/database/connection.js';
import {
  createDsaProblem,
  createJobApplication,
  deleteDsaProblem,
  deleteJobApplication,
  listDsaProblems,
  listJobApplications,
  restoreDatabase,
  updateDsaProblem,
  updateJobApplication
} from '../src/services/database/repository.js';
import { extractTextFromPdfBuffer } from '../src/services/pdf/pdfService.js';
import { analyzeResumeFile } from '../src/modules/resume/resumeAnalyzer.js';
import { matchResumeFileWithJob } from '../src/modules/job-matcher/jobMatcher.js';
import { generateAIText } from '../src/services/ai/aiService.js';
import { AIServiceError, DatabaseError, FileError, ValidationError } from '../src/utils/errors.js';
import { createTestPdfBuffer } from './fixtures/pdfFixture.js';

const CLI_ENTRY = path.resolve('src/index.js');

function runCliStatus(args, envOverrides = {}) {
  return spawnSync(process.execPath, [CLI_ENTRY, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ...envOverrides
    }
  });
}

describe('QA Audit: Negative Paths, Validation, DB Integrity & Error Handling', () => {
  it('rejects invalid CLI options cleanly with non-zero exit codes (no silent fallbacks)', () => {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-qa-cli-'));
    const env = { DEVPILOT_HOME: tmpHome };

    try {
      const badHoursZero = runCliStatus(['roadmap', '--domain', 'Backend Development', '--level', 'Beginner', '--hours', '0', '--goal', 'Test'], env);
      assert.notEqual(badHoursZero.status, 0);
      assert.match(badHoursZero.stderr + badHoursZero.stdout, /between 0\.5 and 14/i);

      const badHoursNaN = runCliStatus(['roadmap', '--domain', 'Backend Development', '--level', 'Beginner', '--hours', 'abc', '--goal', 'Test'], env);
      assert.notEqual(badHoursNaN.status, 0);

      const badCount = runCliStatus(['interview', 'start', '--domain', 'Backend Development', '--difficulty', 'Beginner', '--count', '99'], env);
      assert.notEqual(badCount.status, 0);
      assert.match(badCount.stderr + badCount.stdout, /between 1 and 5/i);

      const badDiff = runCliStatus(['interview', 'start', '--domain', 'Backend Development', '--difficulty', 'Impossible', '--count', '2'], env);
      assert.notEqual(badDiff.status, 0);
      assert.match(badDiff.stderr + badDiff.stdout, /Beginner, Intermediate, or Advanced/i);

      const badReportFmt = runCliStatus(['report', '--format', 'xml'], env);
      assert.notEqual(badReportFmt.status, 0);
      assert.match(badReportFmt.stderr + badReportFmt.stdout, /html, md, or both/i);

      const badResumeReportFmt = runCliStatus(['resume', 'report', '--format', 'pdf'], env);
      assert.notEqual(badResumeReportFmt.status, 0);

      const secretConfigAttempt = runCliStatus(['config', '--set', 'GEMINI_API_KEY=AIzaFakeSecret'], env);
      assert.notEqual(secretConfigAttempt.status, 0);
      assert.match(secretConfigAttempt.stderr + secretConfigAttempt.stdout, /Unsupported or secret key/i);
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  });

  it('handles empty, scanned/short, and corrupted PDF files and short job descriptions gracefully', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-qa-pdf-'));
    try {
      await assert.rejects(() => extractTextFromPdfBuffer(Buffer.alloc(0)), FileError);

      // Scanned / near-empty PDF (< 20 readable chars)
      const scannedPdf = path.join(tmpDir, 'scanned.pdf');
      fs.writeFileSync(scannedPdf, createTestPdfBuffer(['Hi']));
      await assert.rejects(() => analyzeResumeFile(scannedPdf), /scanned|readable text/i);

      // Valid PDF header but too short for meaningful resume (< 50 chars)
      const shortPdf = path.join(tmpDir, 'short.pdf');
      fs.writeFileSync(shortPdf, createTestPdfBuffer(['John Doe Developer Resume']));
      await assert.rejects(() => analyzeResumeFile(shortPdf), ValidationError);

      // Short job description rejected
      const validPdf = path.join(tmpDir, 'valid.pdf');
      fs.writeFileSync(
        validPdf,
        createTestPdfBuffer([
          'Jane Doe | jane@example.com',
          'SKILLS: JavaScript, Node.js, SQL, Git',
          'PROJECTS: Built a REST API with Express and PostgreSQL.'
        ])
      );
      await assert.rejects(() => matchResumeFileWithJob(validPdf, 'too short'), ValidationError);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('handles corrupted SQLite databases and invalid restore backups safely without crashing', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-qa-db-'));
    try {
      const corruptDb = path.join(tmpDir, 'corrupt.db');
      fs.writeFileSync(corruptDb, 'this is definitely not a sqlite database file');

      await assert.rejects(() => openDatabase(corruptDb), DatabaseError);

      // CLI status should report error gracefully with non-zero exit code when DB is corrupted
      const statusRes = runCliStatus(['status'], { DEVPILOT_DB_PATH: corruptDb });
      assert.notEqual(statusRes.status, 0);
      assert.match(statusRes.stderr, /Error:/);

      // Restore validation rejects fake SQLite backups and missing DevPilot tables
      const targetDb = path.join(tmpDir, 'active.db');
      const db = await openDatabase(targetDb);
      db.close();

      await assert.rejects(() => restoreDatabase(corruptDb, targetDb), FileError);

      const foreignDbPath = path.join(tmpDir, 'foreign.db');
      const { DatabaseSync } = await import('node:sqlite');
      const foreignDb = new DatabaseSync(foreignDbPath);
      foreignDb.exec('CREATE TABLE other (id INTEGER PRIMARY KEY);');
      foreignDb.close();

      await assert.rejects(() => restoreDatabase(foreignDbPath, targetDb), ValidationError);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('verifies full CRUD and persistence across SQLite restarts for job and DSA trackers', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-qa-crud-'));
    const dbPath = path.join(tmpDir, 'crud.db');

    try {
      const db1 = await openDatabase(dbPath);
      const job = await createJobApplication({ company: 'Acme', role: 'Backend Dev', status: 'Saved' }, db1);
      await updateJobApplication(job.id, { status: 'Applied', notes: 'Submitted resume' }, db1);

      const dsa = await createDsaProblem({ title: 'Binary Search', topic: 'Searching', difficulty: 'Easy', status: 'Todo' }, db1);
      await updateDsaProblem(dsa.id, { status: 'Solved' }, db1);
      db1.close();

      // Reopen DB (simulating restart) and verify persistence + deletes
      const db2 = await openDatabase(dbPath);
      const jobs = await listJobApplications(db2);
      assert.equal(jobs.length, 1);
      assert.equal(jobs[0].status, 'Applied');
      assert.equal(await deleteJobApplication(job.id, db2), true);
      assert.equal((await listJobApplications(db2)).length, 0);

      const problems = await listDsaProblems(db2);
      assert.equal(problems.length, 1);
      assert.equal(problems[0].status, 'Solved');
      assert.ok(problems[0].solvedAt);
      assert.equal(await deleteDsaProblem(dsa.id, db2), true);
      assert.equal((await listDsaProblems(db2)).length, 0);
      db2.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('redacts API keys in AI error paths and handles unknown CLI commands cleanly', async () => {
    const mockUnauthorizedHttp = {
      async post() {
        const err = new Error('Request failed for key=AIzaSecretLeakAttempt1234567890');
        err.response = { status: 401 };
        throw err;
      }
    };

    await assert.rejects(
      () =>
        generateAIText(
          { systemPrompt: 'sys', userPrompt: 'usr' },
          {
            httpClient: mockUnauthorizedHttp,
            configOverride: {
              geminiKey: 'AIzaSecretLeakAttempt1234567890',
              geminiModel: 'gemini-2.5-flash',
              openaiKey: '',
              openaiModel: 'gpt-4o-mini',
              preferredProvider: 'gemini'
            }
          }
        ),
      (err) => err instanceof AIServiceError && !err.message.includes('AIzaSecretLeakAttempt1234567890')
    );

    const unknownCmd = runCliStatus(['nonexistent-command']);
    assert.notEqual(unknownCmd.status, 0);
  });

  it('verifies CLI --version matches package.json dynamically', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const ver = execFileSync(process.execPath, [CLI_ENTRY, '--version'], { encoding: 'utf8' }).trim();
    assert.equal(ver, pkg.version);
  });
});
