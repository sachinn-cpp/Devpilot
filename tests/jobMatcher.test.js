import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { matchResumeAndJobText, matchResumeFileWithJob } from '../src/modules/job-matcher/jobMatcher.js';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';

describe('Job Description Matcher (Simulated Fixtures)', () => {
  const simulatedResumeText = SIMULATED_STRONG_RESUME_LINES.join('\n');
  const simulatedJobDescription = `
Role: Senior Backend Engineer
We are looking for a Backend Engineer with 2+ years of experience and a Bachelor's degree in Computer Science.
Required skills: JavaScript, TypeScript, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL.
You will build scalable REST APIs, optimize database queries, and maintain CI/CD pipelines.
  `.trim();

  it('identifies matching skills, missing skills, keywords, experience, and relevant projects', () => {
    const result = matchResumeAndJobText(simulatedResumeText, simulatedJobDescription);
    assert.equal(result.jobTitle, 'Senior Backend Engineer');
    assert.ok(result.matchScore >= 55 && result.matchScore <= 95);
    assert.ok(result.matchingSkills.includes('Node.js'));
    assert.ok(result.matchingSkills.includes('PostgreSQL'));
    assert.ok(result.missingSkills.includes('Kubernetes'));
    assert.ok(result.missingSkills.includes('AWS'));
    assert.ok(result.importantKeywords.length > 0);
    assert.equal(result.experienceComparison.jdRequiredYears, 2);
    assert.equal(result.experienceComparison.resumeYears, 3);
    assert.ok(result.relevantProjects.length > 0);
    assert.ok(result.prepTopics.some((t) => t.includes('Kubernetes')));
  });

  it('supports matching PDF resume file against a job description .txt file', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-job-'));
    try {
      const pdfPath = path.join(tmpDir, 'resume.pdf');
      const jdPath = path.join(tmpDir, 'job.txt');
      fs.writeFileSync(pdfPath, createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES));
      fs.writeFileSync(jdPath, simulatedJobDescription, 'utf8');

      const result = await matchResumeFileWithJob(pdfPath, jdPath);
      assert.equal(result.resumeFile, 'resume.pdf');
      assert.equal(result.jobSource, jdPath);
      assert.ok(result.matchScore > 50);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
