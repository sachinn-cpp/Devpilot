import { findDomainByNameOrId, LEARNING_DOMAINS } from './domains.js';
import { ValidationError } from '../../utils/errors.js';
import { validateNumberRange } from '../../utils/validators.js';

const SKILL_LEVEL_MULTIPLIERS = {
  Beginner: [1.0, 1.0, 1.0],
  Intermediate: [0.45, 0.9, 1.0],
  Advanced: [0.2, 0.55, 0.95]
};

export function listSupportedDomains() {
  return LEARNING_DOMAINS.map((d, idx) => ({
    index: idx + 1,
    id: d.id,
    name: d.name
  }));
}

/**
 * Generate a structured three-phase learning roadmap with realistic time estimates.
 */
export function generateLearningRoadmap({
  domain,
  skillLevel = 'Beginner',
  hoursPerDay = 2,
  careerGoal = 'Land a developer role'
}) {
  const domainDef = findDomainByNameOrId(domain);
  if (!domainDef) {
    throw new ValidationError(
      `Unsupported domain "${domain}". Supported domains include: ${LEARNING_DOMAINS.map((d) => d.name).join(', ')}`
    );
  }

  const normalizedLevel = ['Beginner', 'Intermediate', 'Advanced'].find(
    (lvl) => lvl.toLowerCase() === String(skillLevel).trim().toLowerCase()
  );
  if (!normalizedLevel) {
    throw new ValidationError('Skill level must be Beginner, Intermediate, or Advanced.');
  }

  const validHours = validateNumberRange(hoursPerDay, 0.5, 14, 'Available study hours per day');
  const multipliers = SKILL_LEVEL_MULTIPLIERS[normalizedLevel];
  const weeklyHours = validHours * 7;

  const phaseTemplates = [
    { key: 'phase1', title: 'Phase 1: Fundamentals', data: domainDef.phase1, baseHours: domainDef.baseHours[0], mult: multipliers[0] },
    { key: 'phase2', title: 'Phase 2: Intermediate Skills and Projects', data: domainDef.phase2, baseHours: domainDef.baseHours[1], mult: multipliers[1] },
    { key: 'phase3', title: 'Phase 3: Advanced Skills and Job Preparation', data: domainDef.phase3, baseHours: domainDef.baseHours[2], mult: multipliers[2] }
  ];

  const phases = phaseTemplates.map((tpl) => {
    const estHours = Math.max(8, Math.round(tpl.baseHours * tpl.mult));
    const estWeeks = Math.max(1, Math.ceil(estHours / weeklyHours));
    return {
      title: tpl.title,
      estimatedHours: estHours,
      estimatedWeeks: estWeeks,
      estimateLabel: `Estimated ~${estWeeks} week(s) (~${estHours} hrs at ${validHours} hrs/day)`,
      topics: tpl.data.topics,
      exercises: tpl.data.exercises,
      projects: tpl.data.projects,
      milestones: tpl.data.milestones
    };
  });

  const estimatedTotalWeeks = phases.reduce((sum, p) => sum + p.estimatedWeeks, 0);
  const estimatedTotalHours = phases.reduce((sum, p) => sum + p.estimatedHours, 0);

  const cleanGoal = (careerGoal || '').trim() || `Become job-ready in ${domainDef.name}`;
  const nextSteps = [
    `Block ${validHours} hour(s) daily on your calendar for focused ${domainDef.name} practice.`,
    `Start Phase 1 immediately with "${phases[0].topics[0]}" and build a public GitHub repo to track exercises.`,
    `Align your portfolio projects with your goal: "${cleanGoal}".`,
    'After completing Phase 2 projects, run DevPilot Resume Analyzer & GitHub Portfolio Auditor to validate progress.'
  ];

  return {
    domain: domainDef.name,
    domainId: domainDef.id,
    skillLevel: normalizedLevel,
    hoursPerDay: validHours,
    careerGoal: cleanGoal,
    estimatedTotalWeeks,
    estimatedTotalHours,
    estimateDisclaimer:
      'All durations are realistic estimates based on typical study pace and your selected daily hours; actual progress varies with prior experience and project depth.',
    phases,
    nextSteps
  };
}
