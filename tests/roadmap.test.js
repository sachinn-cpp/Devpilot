import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateLearningRoadmap, listSupportedDomains } from '../src/modules/roadmap/roadmapGenerator.js';
import { ValidationError } from '../src/utils/errors.js';

describe('Personalized Learning Roadmap Generator', () => {
  it('supports at least 18 required technology and career domains', () => {
    const domains = listSupportedDomains();
    assert.ok(domains.length >= 18, `Expected >= 18 domains, got ${domains.length}`);

    for (const d of domains) {
      const roadmap = generateLearningRoadmap({
        domain: d.name,
        skillLevel: 'Beginner',
        hoursPerDay: 2,
        careerGoal: `Get hired in ${d.name}`
      });
      assert.equal(roadmap.phases.length, 3);
      assert.ok(roadmap.phases[0].title.includes('Phase 1'));
      assert.ok(roadmap.phases[1].title.includes('Phase 2'));
      assert.ok(roadmap.phases[2].title.includes('Phase 3'));
      assert.ok(roadmap.estimatedTotalWeeks > 0);
      assert.match(roadmap.estimateDisclaimer, /estimates/i);
    }
  });

  it('scales estimated time based on skill level and daily study hours', () => {
    const beginner = generateLearningRoadmap({
      domain: 'Full Stack Development',
      skillLevel: 'Beginner',
      hoursPerDay: 2,
      careerGoal: 'Full Stack Engineer'
    });
    const advanced = generateLearningRoadmap({
      domain: 'Full Stack Development',
      skillLevel: 'Advanced',
      hoursPerDay: 4,
      careerGoal: 'Senior Full Stack Engineer'
    });
    assert.ok(advanced.estimatedTotalWeeks < beginner.estimatedTotalWeeks);
    assert.ok(advanced.estimatedTotalHours < beginner.estimatedTotalHours);
  });

  it('rejects unsupported domains and invalid study hours', () => {
    assert.throws(
      () => generateLearningRoadmap({ domain: 'Unknown Domain XYZ', skillLevel: 'Beginner', hoursPerDay: 2 }),
      ValidationError
    );
    assert.throws(
      () => generateLearningRoadmap({ domain: 'Backend Development', skillLevel: 'Beginner', hoursPerDay: 25 }),
      ValidationError
    );
  });
});
