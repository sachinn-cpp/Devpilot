import { generateAIText, getAIStatus } from '../../services/ai/aiService.js';
import {
  getLatestGitHubAudit,
  getLatestJobMatch,
  getLatestResumeAnalysis,
  getUserProfile
} from '../../services/database/repository.js';

/**
 * Assemble safe, concise local career context from SQLite without exposing secrets.
 */
export async function buildCoachContext(db = null) {
  const [profile, resume, github, jobMatch] = await Promise.all([
    getUserProfile(db),
    getLatestResumeAnalysis(db),
    getLatestGitHubAudit(db),
    getLatestJobMatch(db)
  ]);

  return {
    profile,
    resumeSummary: resume
      ? {
          score: resume.overallScore,
          skills: resume.extractedData?.skills || [],
          weaknesses: resume.weaknesses || [],
          missingKeywords: resume.missingKeywords || []
        }
      : null,
    githubSummary: github
      ? {
          username: github.username,
          score: github.portfolioScore,
          languages: Object.keys(github.languages || {}),
          weaknesses: github.weaknesses || []
        }
      : null,
    jobMatchSummary: jobMatch
      ? {
          jobTitle: jobMatch.jobTitle,
          score: jobMatch.matchScore,
          missingSkills: jobMatch.missingSkills || []
        }
      : null
  };
}

/**
 * Deterministic rule-based career coaching fallback when no AI API key is configured
 * or when the user chooses offline/local mode.
 */
export function generateRuleBasedCoachAdvice(topic, context) {
  const name = context.profile?.name || 'Developer';
  const target = context.profile?.targetCareer || 'Software Engineer';
  const level = context.profile?.skillLevel || 'Aspiring';
  const profileTechs = context.profile?.preferredTechnologies || [];
  const resumeSkills = context.resumeSummary?.skills || [];
  const ghLangs = context.githubSummary?.languages || [];
  const combinedSkills = Array.from(new Set([...resumeSkills, ...ghLangs, ...profileTechs]));
  const topSkills = combinedSkills.slice(0, 6);
  const skillText = topSkills.length > 0 ? topSkills.join(', ') : 'core programming & web fundamentals';

  const aiUnavailableNote =
    'Running in offline rule-based mode. Configure GEMINI_API_KEY or OPENAI_API_KEY in .env for personalized conversational AI coaching.';

  switch (topic) {
    case 'linkedin_headline': {
      const headline1 = `${target} | ${topSkills.slice(0, 4).join(' • ') || 'Software Engineering'} | Building Practical Projects`;
      const headline2 = `${level} ${target} | ${topSkills.slice(0, 3).join(', ') || 'Problem Solving & Clean Code'} | Open to Opportunities`;
      return {
        mode: 'rule-based',
        title: 'LinkedIn Headline Suggestions',
        content: [
          `Option 1: ${headline1}`,
          `Option 2: ${headline2}`,
          '',
          'Tip: Keep headlines under 120 characters, lead with your target role, and highlight 3-4 verifiable technologies.'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'linkedin_about': {
      const edu = context.profile?.education ? `Currently studying/trained in ${context.profile.education}. ` : '';
      const ghNote = context.githubSummary
        ? `My public GitHub (@${context.githubSummary.username}) showcases hands-on projects across ${ghLangs.slice(0, 4).join(', ') || 'software development'}. `
        : '';
      return {
        mode: 'rule-based',
        title: 'LinkedIn About Section Draft',
        content: [
          `I am a ${level.toLowerCase()} developer focused on ${target}. ${edu}My core toolkit includes ${skillText}.`,
          '',
          `${ghNote}I enjoy turning requirements into reliable, tested software with clear documentation and measurable performance.`,
          '',
          `Currently sharpening my skills in ${context.jobMatchSummary?.missingSkills?.slice(0, 3).join(', ') || 'system design, testing, and cloud deployment'} while seeking opportunities to contribute to engineering teams.`
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'professional_summary': {
      return {
        mode: 'rule-based',
        title: 'Resume Professional Summary Draft',
        content: `${level} ${target} with practical experience in ${skillText}. Experienced in building, testing, and documenting software projects with clean architecture. Focused on delivering reliable code and continuous technical growth.`,
        note: aiUnavailableNote
      };
    }

    case 'skill_gap': {
      const missingFromJob = context.jobMatchSummary?.missingSkills || [];
      const missingResumeKw = context.resumeSummary?.missingKeywords || [];
      const gaps = Array.from(new Set([...missingFromJob, ...missingResumeKw]));
      return {
        mode: 'rule-based',
        title: 'Rule-Based Skill Gap Analysis',
        content: [
          `Verified/Declared Skills (${combinedSkills.length}): ${combinedSkills.join(', ') || 'None recorded yet — run Resume Analyzer or update Profile.'}`,
          `Identified Gaps: ${gaps.length > 0 ? gaps.join(', ') : 'Run Job Description Matcher and Resume ATS Analyzer to uncover role-specific skill gaps.'}`,
          '',
          'Recommended Actions:',
          '1. Prioritize gaps that appear in target job descriptions.',
          '2. Build one small focused project or feature using each missing technology.',
          '3. Document architecture decisions and tests in your GitHub README.'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'project_recommendations': {
      return {
        mode: 'rule-based',
        title: `Project Recommendations for ${target}`,
        content: [
          `Based on your target (${target}) and current stack (${skillText}):`,
          '1. API-Driven Full-Stack Tracker: Build an authenticated CRUD app with PostgreSQL/SQLite, automated tests, and Docker Compose.',
          '2. Developer CLI or Automation Tool: Solve a real workflow pain point with clean error handling, logging, and unit tests.',
          '3. Performance & Observability Upgrade: Add caching, query indexing, and CI/CD (GitHub Actions) to an existing project and measure latency improvements.'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'resume_improvement': {
      const weaknesses = context.resumeSummary?.weaknesses || [
        'Run Resume ATS Analyzer first for tailored findings.'
      ];
      return {
        mode: 'rule-based',
        title: 'Resume Improvement Guidance',
        content: [
          `Latest Resume ATS Score: ${context.resumeSummary ? `${context.resumeSummary.score}/100` : 'Not analyzed yet'}`,
          'Key Focus Areas:',
          ...weaknesses.map((w, i) => `${i + 1}. ${w}`),
          '',
          'Formula for strong bullets: [Action Verb] + [What You Built & Tech Used] + [Measurable Outcome].'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'interview_prep': {
      return {
        mode: 'rule-based',
        title: `Interview Preparation Plan (${target})`,
        content: [
          '1. Core Fundamentals: Review language internals, HTTP/REST, SQL, and complexity analysis.',
          '2. Project Deep-Dives: Prepare 2-minute explanations of architecture, trade-offs, and debugging stories from your GitHub projects.',
          '3. Behavioral (STAR): Prepare 4 stories covering conflict, ownership, failure recovery, and tight deadlines.',
          '4. Practice: Run DevPilot Mock Technical Interview across Beginner, Intermediate, and Advanced levels.'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }

    case 'career_direction':
    default: {
      return {
        mode: 'rule-based',
        title: `Career Direction Guidance for ${name}`,
        content: [
          `Current Target: ${target} (${level})`,
          `Known Toolkit: ${skillText}`,
          '',
          'Suggested 3-Step Trajectory:',
          '1. Validate your baseline by running Resume ATS Analyzer and GitHub Portfolio Auditor.',
          '2. Follow a 3-phase Personalized Learning Roadmap aligned with your daily study hours.',
          '3. Benchmark against 2-3 real job descriptions using Job Description Matcher to focus your final prep.'
        ].join('\n'),
        note: aiUnavailableNote
      };
    }
  }
}

export const COACH_TOPICS = [
  { id: 'career_direction', label: 'Career Direction Suggestions' },
  { id: 'skill_gap', label: 'Skill Gap Analysis' },
  { id: 'project_recommendations', label: 'Project Recommendations' },
  { id: 'resume_improvement', label: 'Resume Improvement Suggestions' },
  { id: 'linkedin_headline', label: 'LinkedIn Headline Generation' },
  { id: 'linkedin_about', label: 'LinkedIn About Section Generation' },
  { id: 'professional_summary', label: 'Professional Summary Generation' },
  { id: 'interview_prep', label: 'Interview Preparation Guidance' },
  { id: 'custom_question', label: 'Ask a Custom Career Question (AI when configured)' }
];

/**
 * Run AI Career Coach for a selected topic or custom question, falling back cleanly
 * to rule-based guidance if AI is disabled or unconfigured.
 */
export async function runCareerCoach(
  { topic = 'career_direction', customQuestion = '', allowAI = false, db = null, httpClient = null } = {}
) {
  const context = await buildCoachContext(db);
  const aiStatus = getAIStatus();

  if (!allowAI || !aiStatus.configured) {
    if (topic === 'custom_question') {
      const base = generateRuleBasedCoachAdvice('career_direction', context);
      return {
        ...base,
        title: 'Offline Career Guidance (AI Not Active)',
        content: `${base.content}\n\nNote: Free-form custom Q&A requires GEMINI_API_KEY or OPENAI_API_KEY in .env (and AI consent enabled).`
      };
    }
    return generateRuleBasedCoachAdvice(topic, context);
  }

  const topicLabel = COACH_TOPICS.find((t) => t.id === topic)?.label || topic;
  const userRequest =
    topic === 'custom_question' && customQuestion.trim()
      ? customQuestion.trim()
      : `Provide actionable, realistic "${topicLabel}" tailored to this developer context.`;

  try {
    const aiRes = await generateAIText(
      {
        systemPrompt:
          'You are DevPilot, a candid, practical senior software engineering career coach. Base advice strictly on the provided user context; do not invent fake experience or metrics. Format clearly in plain text/markdown for terminal reading.',
        userPrompt: `Request: ${userRequest}\n\nDeveloper Context:\n${JSON.stringify(context, null, 2)}`
      },
      { httpClient }
    );

    if (aiRes) {
      return {
        mode: `ai (${aiRes.provider})`,
        provider: aiRes.provider,
        model: aiRes.model,
        title: topicLabel,
        content: aiRes.text,
        note: `Generated via ${aiRes.provider.toUpperCase()} (${aiRes.model}).`
      };
    }
  } catch (err) {
    const fallback = generateRuleBasedCoachAdvice(
      topic === 'custom_question' ? 'career_direction' : topic,
      context
    );
    return {
      ...fallback,
      note: `AI provider error (${err.message}). Showing offline rule-based guidance instead.`
    };
  }

  return generateRuleBasedCoachAdvice(topic, context);
}
