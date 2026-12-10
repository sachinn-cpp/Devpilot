import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateReadinessScore } from '../src/modules/readiness/readinessCalculator.js';

describe('Career Readiness Score Calculator', () => {
  it('scores 0 and marks unassessed categories when no evaluations exist (never invents data)', () => {
    const result = calculateReadinessScore({});
    assert.equal(result.overallScore, 0);
    assert.equal(result.categoryScores.resume.status, 'not_assessed');
    assert.equal(result.categoryScores.github.status, 'not_assessed');
    assert.ok(result.nextActions.length >= 3);
    assert.match(result.methodology, /without Job Match/i);
  });

  it('caps self-reported profile skills at 25/100 when unverified by resume or GitHub', () => {
    const result = calculateReadinessScore({
      profile: {
        name: 'Test User',
        preferredTechnologies: ['JavaScript', 'React', 'Node.js', 'Docker', 'PostgreSQL', 'AWS']
      }
    });
    assert.equal(result.categoryScores.skills.score, 25);
    assert.equal(result.categoryScores.skills.status, 'partial');
  });

  it('uses job-match weights when jobMatch is present and computes transparent composite score', () => {
    const result = calculateReadinessScore({
      resumeAnalysis: {
        id: 1,
        overallScore: 84,
        extractedData: { skills: ['JavaScript', 'Node.js', 'React', 'SQL', 'Docker', 'Git', 'REST APIs', 'Jest'] },
        sectionScores: { projectsPortfolio: { pct: 85 } }
      },
      githubAudit: {
        id: 2,
        portfolioScore: 80,
        originalReposCount: 5,
        languages: { JavaScript: 3, TypeScript: 2, Python: 1 },
        rawSummary: { active90Days: 2 }
      },
      jobMatch: {
        id: 3,
        matchScore: 76,
        missingSkills: ['Kubernetes']
      }
    });

    assert.match(result.methodology, /with Job Match/i);
    assert.equal(result.categoryScores.resume.status, 'assessed');
    assert.equal(result.categoryScores.github.status, 'assessed');
    assert.equal(result.categoryScores.jobMatch.status, 'assessed');
    assert.ok(result.overallScore >= 75 && result.overallScore <= 90);
    assert.ok(result.strongestAreas.length > 0);
  });
});
