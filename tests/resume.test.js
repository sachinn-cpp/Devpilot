import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extractTextFromPdf, extractTextFromPdfBuffer } from '../src/services/pdf/pdfService.js';
import { analyzeResumeFile, analyzeResumeText } from '../src/modules/resume/resumeAnalyzer.js';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';

describe('Resume PDF Extraction & ATS Analyzer (Simulated Fixtures)', () => {
  it('extracts text from a valid generated PDF buffer and file', async () => {
    const buf = createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES);
    const parsed = await extractTextFromPdfBuffer(buf);
    assert.ok(parsed.text.includes('alex.rivera@example.com'));
    assert.ok(parsed.text.includes('JavaScript'));

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-pdf-'));
    try {
      const pdfPath = path.join(tmpDir, 'simulated-resume.pdf');
      fs.writeFileSync(pdfPath, buf);
      const fromFile = await extractTextFromPdf(pdfPath);
      assert.equal(fromFile.filePath, pdfPath);
      assert.ok(fromFile.text.includes('TaskFlow SaaS Platform'));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('scores a strong developer resume higher than a minimal weak resume', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-res-'));
    try {
      const strongPath = path.join(tmpDir, 'strong-resume.pdf');
      fs.writeFileSync(strongPath, createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES));

      const { analysis: strong } = await analyzeResumeFile(strongPath);
      assert.ok(strong.overallScore >= 75, `Expected strong score >= 75, got ${strong.overallScore}`);
      assert.equal(strong.extractedData.contact.email, 'alex.rivera@example.com');
      assert.ok(strong.extractedData.contact.github.includes('github.com/alexrivera'));
      assert.ok(strong.extractedData.skills.includes('JavaScript'));
      assert.ok(strong.extractedData.skills.includes('Node.js'));
      assert.equal(strong.extractedData.missingSections.length, 0);
      assert.match(strong.disclaimer, /does not guarantee/i);

      const weakText =
        'John Doe\nI like coding and computers. Looking for any software job. Worked on a small website once.';
      const weak = analyzeResumeText(weakText, { fileName: 'weak.pdf' });
      assert.ok(weak.overallScore < 45, `Expected weak score < 45, got ${weak.overallScore}`);
      assert.ok(weak.extractedData.missingSections.includes('skills'));
      assert.ok(weak.weaknesses.length > 0);
      assert.ok(weak.recommendations.length > 0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
