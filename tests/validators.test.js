import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  sanitizeFilename,
  validateGitHubUsername,
  validateNumberRange,
  validateOptionalEmail,
  validatePdfFile
} from '../src/utils/validators.js';
import { redactSecrets } from '../src/utils/errors.js';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';

describe('Input Validation & Security Utilities', () => {
  it('accepts valid GitHub usernames and profile URLs', () => {
    assert.equal(validateGitHubUsername('octocat'), 'octocat');
    assert.equal(validateGitHubUsername('@octocat'), 'octocat');
    assert.equal(validateGitHubUsername('https://github.com/octocat'), 'octocat');
    assert.equal(validateGitHubUsername('https://github.com/my-dev-99/'), 'my-dev-99');
  });

  it('rejects invalid GitHub usernames and malformed URLs', () => {
    assert.throws(() => validateGitHubUsername(''), /required/i);
    assert.throws(() => validateGitHubUsername('-invalid'), /Invalid GitHub username/i);
    assert.throws(() => validateGitHubUsername('bad--name'), /Invalid GitHub username/i);
    assert.throws(() => validateGitHubUsername('github.com/'), /Invalid GitHub/i);
  });

  it('validates optional email and number ranges', () => {
    assert.equal(validateOptionalEmail(''), '');
    assert.equal(validateOptionalEmail('dev@example.com'), 'dev@example.com');
    assert.throws(() => validateOptionalEmail('not-an-email'), /Invalid email/i);

    assert.equal(validateNumberRange('2.5', 0.5, 14, 'Hours'), 2.5);
    assert.throws(() => validateNumberRange(20, 0.5, 14, 'Hours'), /between/i);
  });

  it('sanitizes unsafe filename characters', () => {
    assert.equal(sanitizeFilename('My:Report/Name*?.html'), 'My-Report-Name-.html');
    assert.equal(sanitizeFilename(''), 'report');
  });

  it('redacts API keys and bearer tokens from error strings', () => {
    const leaky = 'Failed with AIzaSyDummySecretKey1234567890 and Bearer mysecrettoken123 and sk-proj-abc123456789012345';
    const clean = redactSecrets(leaky);
    assert.ok(!clean.includes('AIzaSyDummySecretKey1234567890'));
    assert.ok(!clean.includes('mysecrettoken123'));
    assert.ok(!clean.includes('sk-proj-abc123456789012345'));
  });

  it('validates PDF files strictly (rejects missing, non-pdf, and fake pdf headers)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-val-'));
    try {
      assert.throws(() => validatePdfFile(path.join(tmpDir, 'missing.pdf')), /not found/i);

      const txtPath = path.join(tmpDir, 'notes.txt');
      fs.writeFileSync(txtPath, 'hello');
      assert.throws(() => validatePdfFile(txtPath), /Only \.pdf/i);

      const fakePdf = path.join(tmpDir, 'fake.pdf');
      fs.writeFileSync(fakePdf, 'NOT A REAL PDF');
      assert.throws(() => validatePdfFile(fakePdf), /%PDF-/);

      const validPdf = path.join(tmpDir, 'valid.pdf');
      fs.writeFileSync(validPdf, createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES));
      const info = validatePdfFile(validPdf);
      assert.equal(info.path, validPdf);
      assert.ok(info.sizeBytes > 0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
