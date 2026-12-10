import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import { openDatabase } from '../src/database/connection.js';
import { createApp } from '../src/server/app.js';
import { createTestPdfBuffer, SIMULATED_STRONG_RESUME_LINES } from './fixtures/pdfFixture.js';

/**
 * In-process Express HTTP request helper (handles JSON and multipart FormData
 * without requiring OS TCP loopback sockets in restricted sandboxes).
 */
async function invokeApp(app, urlPath, init = {}) {
  const webReq = new Request(`http://localhost${urlPath}`, init);
  const bodyBuf = Buffer.from(await webReq.arrayBuffer());

  const req = Readable.from(bodyBuf.length > 0 ? [bodyBuf] : []);
  req.url = urlPath;
  req.originalUrl = urlPath;
  req.method = webReq.method;
  req.headers = {
    ...Object.fromEntries(webReq.headers.entries()),
    'content-length': String(bodyBuf.length)
  };
  req.socket = { remoteAddress: '127.0.0.1' };
  req.connection = req.socket;
  req.httpVersion = '1.1';
  req.httpVersionMajor = 1;
  req.httpVersionMinor = 1;

  const res = new http.ServerResponse(req);
  const chunks = [];
  let rawOutput = Buffer.alloc(0);

  // Capture HTTP response written by ServerResponse via a minimal writable socket
  const fakeSocket = new PassThrough();
  fakeSocket.writable = true;
  fakeSocket.cork = () => {};
  fakeSocket.uncork = () => {};
  fakeSocket.destroy = () => {};
  fakeSocket.on('data', (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });
  res.assignSocket(fakeSocket);

  await new Promise((resolve, reject) => {
    res.on('finish', () => {
      rawOutput = Buffer.concat(chunks);
      resolve();
    });
    res.on('error', reject);
    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });

  // Strip HTTP headers from ServerResponse raw output
  const sepIdx = rawOutput.indexOf('\r\n\r\n');
  const bodyText = sepIdx !== -1 ? rawOutput.subarray(sepIdx + 4).toString('utf8') : rawOutput.toString('utf8');

  return {
    status: res.statusCode,
    async json() {
      return JSON.parse(bodyText);
    },
    async text() {
      return bodyText;
    }
  };
}

describe('Express Web API Integration', () => {
  let tmpDir;
  let db;
  let app;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpilot-api-'));
    const dbPath = path.join(tmpDir, 'api-test.db');
    const reportsDir = path.join(tmpDir, 'reports');
    db = await openDatabase(dbPath);

    const mockGitHubAudit = async (username) => ({
      username: username.replace(/^@/, ''),
      profileUrl: `https://github.com/${username.replace(/^@/, '')}`,
      portfolioScore: 84,
      publicReposCount: 5,
      originalReposCount: 4,
      forkedReposCount: 1,
      languages: { JavaScript: 3, TypeScript: 1 },
      strengths: ['Clear READMEs'],
      weaknesses: [],
      repoObservations: [
        { name: 'dev-tool', url: 'https://github.com/octocat/dev-tool', language: 'JavaScript', stars: 10, readmeStatus: 'strong', observations: ['Well-organized'] }
      ],
      suggestions: ['Add more unit tests'],
      rawSummary: { followers: 20, active90Days: 2, inspectedScope: 'public_only', privateReposInspected: false }
    });

    app = createApp({ db, reportsDir, githubAuditorFn: mockGitHubAudit });
  });

  after(() => {
    if (db) db.close();
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns health status and empty-state dashboard initially', async () => {
    const healthRes = await invokeApp(app, '/api/health');
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.name, 'DEVPILOT');

    const dashRes = await invokeApp(app, '/api/dashboard');
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.equal(dash.readiness.overallScore, 0);
    assert.equal(dash.resume, null);
    assert.equal(dash.jobTracker.total, 0);
  });

  it('saves profile, analyzes PDF resume, matches job, audits GitHub, and updates readiness', async () => {
    const putProf = await invokeApp(app, '/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jordan Lee',
        email: 'jordan@example.com',
        education: 'B.Tech CS',
        skillLevel: 'Intermediate',
        targetCareer: 'Full Stack Engineer',
        preferredTechnologies: ['React', 'Node.js', 'SQL'],
        learningHoursPerDay: 2.5
      })
    });
    assert.equal(putProf.status, 200);
    const profJson = await putProf.json();
    assert.equal(profJson.profile.name, 'Jordan Lee');

    // Reject invalid non-PDF upload
    const badForm = new FormData();
    badForm.append('file', new Blob(['not a pdf'], { type: 'text/plain' }), 'notes.txt');
    const badRes = await invokeApp(app, '/api/resume/analyze', { method: 'POST', body: badForm });
    assert.equal(badRes.status, 400);

    // Upload genuine PDF fixture
    const pdfBuf = createTestPdfBuffer(SIMULATED_STRONG_RESUME_LINES);
    const pdfForm = new FormData();
    pdfForm.append('file', new Blob([pdfBuf], { type: 'application/pdf' }), 'resume.pdf');
    const resUpload = await invokeApp(app, '/api/resume/analyze', { method: 'POST', body: pdfForm });
    assert.equal(resUpload.status, 200);
    const resJson = await resUpload.json();
    assert.ok(resJson.analysis.overallScore >= 75);

    // Match against Job Description using stored latest resume
    const matchForm = new FormData();
    matchForm.append('useLatestResume', 'true');
    matchForm.append(
      'jobDescription',
      'Senior Full Stack Engineer requiring JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, Kubernetes.'
    );
    const matchRes = await invokeApp(app, '/api/job-match', { method: 'POST', body: matchForm });
    assert.equal(matchRes.status, 200);
    const matchJson = await matchRes.json();
    assert.ok(matchJson.match.matchScore > 40);
    assert.ok(matchJson.match.missingSkills.includes('Kubernetes'));

    // Audit GitHub
    const ghRes = await invokeApp(app, '/api/github/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'octocat' })
    });
    assert.equal(ghRes.status, 200);
    const ghJson = await ghRes.json();
    assert.equal(ghJson.audit.portfolioScore, 84);

    // Calculate & Save Readiness
    const rdRes = await invokeApp(app, '/api/readiness/calculate', { method: 'POST' });
    assert.equal(rdRes.status, 200);
    const rdJson = await rdRes.json();
    assert.ok(rdJson.readiness.overallScore > 60);
  });

  it('generates roadmap, toggles task progress, runs interview & coach, CRUDs trackers, and exports reports', async () => {
    const rmRes = await invokeApp(app, '/api/roadmap/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        domain: 'Backend Development',
        skillLevel: 'Intermediate',
        hoursPerDay: 2,
        careerGoal: 'Backend Engineer'
      })
    });
    assert.equal(rmRes.status, 200);
    const rmJson = await rmRes.json();
    assert.ok(rmJson.progress.length > 0);

    const firstTask = rmJson.progress[0];
    const togRes = await invokeApp(app, `/api/roadmap/progress/${firstTask.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true })
    });
    assert.equal(togRes.status, 200);
    const togJson = await togRes.json();
    assert.equal(togJson.item.completed, true);

    const startRes = await invokeApp(app, '/api/interview/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: 'Backend Development', difficulty: 'Beginner', count: 2 })
    });
    assert.equal(startRes.status, 200);
    const startJson = await startRes.json();
    assert.equal(startJson.questions.length, 2);

    const evalRes = await invokeApp(app, '/api/interview/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: startJson.questions[0],
        answer: 'PUT replaces an entire resource and is idempotent because repeated requests yield the same state, whereas PATCH is a partial update.',
        domain: 'Backend Development',
        difficulty: 'Beginner',
        allowAI: false
      })
    });
    assert.equal(evalRes.status, 200);
    const evalJson = await evalRes.json();
    assert.ok(evalJson.evaluation.score >= 60);

    const completeRes = await invokeApp(app, '/api/interview/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        domain: 'Backend Development',
        difficulty: 'Beginner',
        qaResults: [
          {
            topic: startJson.questions[0].topic,
            question: startJson.questions[0].question,
            userAnswer: 'PUT vs PATCH',
            evaluation: evalJson.evaluation
          }
        ],
        evaluationMode: 'rule-based'
      })
    });
    assert.equal(completeRes.status, 200);

    const coachRes = await invokeApp(app, '/api/coach/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'linkedin_headline', allowAI: false })
    });
    assert.equal(coachRes.status, 200);
    const coachJson = await coachRes.json();
    assert.equal(coachJson.result.mode, 'rule-based');

    const jobCreate = await invokeApp(app, '/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: 'Vercel', role: 'Frontend Engineer', status: 'Applied' })
    });
    assert.equal(jobCreate.status, 201);
    const jobCreated = (await jobCreate.json()).job;

    const jobPatch = await invokeApp(app, `/api/jobs/${jobCreated.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Interviewing' })
    });
    assert.equal(jobPatch.status, 200);
    assert.equal((await jobPatch.json()).job.status, 'Interviewing');

    const dsaCreate = await invokeApp(app, '/api/dsa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Two Sum', topic: 'Arrays', difficulty: 'Easy', status: 'Solved' })
    });
    assert.equal(dsaCreate.status, 201);

    const searchRes = await invokeApp(app, '/api/search?q=Vercel');
    assert.equal(searchRes.status, 200);
    const searchJson = await searchRes.json();
    assert.equal(searchJson.jobs.length, 1);

    const repGen = await invokeApp(app, '/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: 'both' })
    });
    assert.equal(repGen.status, 200);
    const repGenJson = await repGen.json();
    assert.ok(repGenJson.htmlFile.endsWith('.html'));
    assert.ok(repGenJson.mdFile.endsWith('.md'));

    const dlRes = await invokeApp(app, `/api/reports/download/${encodeURIComponent(repGenJson.htmlFile)}?preview=1`);
    assert.equal(dlRes.status, 200);
    const htmlBody = await dlRes.text();
    assert.ok(htmlBody.includes('Jordan Lee'));

    const delJob = await invokeApp(app, `/api/jobs/${jobCreated.id}`, { method: 'DELETE' });
    assert.equal(delJob.status, 200);
  });
});
