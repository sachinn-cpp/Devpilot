import path from 'node:path';
import { extractTextFromPdf, extractTextFromPdfBuffer } from '../../services/pdf/pdfService.js';
import { generateAIText, extractJsonFromAIResponse } from '../../services/ai/aiService.js';
import { ACTION_VERBS, extractSkillsFromText } from './skillsCatalog.js';
import { LIMITS } from '../../config/settings.js';
import { FileError, ValidationError } from '../../utils/errors.js';

const SECTION_PATTERNS = {
  summary: /^(?:professional\s+summary|summary|profile|objective|about\s+me)\b/im,
  skills: /^(?:technical\s+skills|skills|core\s+competencies|technologies|tech\s+stack)\b/im,
  experience: /^(?:work\s+experience|experience|employment|internships?|professional\s+experience)\b/im,
  projects: /^(?:projects|personal\s+projects|academic\s+projects|key\s+projects)\b/im,
  education: /^(?:education|academic\s+background|qualifications)\b/im,
  certifications: /^(?:certifications?|licenses?|achievements?|awards?)\b/im
};

const RECOMMENDED_DEVELOPER_KEYWORDS = [
  'Git',
  'REST APIs',
  'SQL',
  'Unit Testing',
  'Docker',
  'CI/CD',
  'Data Structures & Algorithms',
  'System Design'
];

export function detectContactInfo(text) {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9-]+/i);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const websiteMatch = text.match(/https?:\/\/(?!(?:www\.)?(?:github|linkedin)\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s)]*/i);

  return {
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0].trim() : null,
    github: githubMatch ? githubMatch[0] : null,
    linkedin: linkedinMatch ? linkedinMatch[0] : null,
    website: websiteMatch ? websiteMatch[0] : null
  };
}

export function detectSections(text) {
  const lines = text.split('\n').map((l) => l.trim());
  const detected = {};
  const missing = [];

  for (const [key, regex] of Object.entries(SECTION_PATTERNS)) {
    const found = lines.some((line) => regex.test(line));
    detected[key] = found;
    if (!found && ['skills', 'experience', 'projects', 'education'].includes(key)) {
      missing.push(key);
    }
  }

  return { detected, missing };
}

function extractEducationDetails(text) {
  const degreeMatches = text.match(
    /\b(?:B\.?Tech|B\.?E\.?|B\.?Sc|B\.?S\.?|M\.?Tech|M\.?Sc|M\.?S\.?|BCA|MCA|Bachelor(?:'s)?|Master(?:'s)?|Ph\.?D|Diploma)\b[^.\n]{0,80}/gi
  ) || [];
  const yearMatches = text.match(/\b(?:19|20)\d{2}\b/g) || [];
  return {
    degrees: Array.from(new Set(degreeMatches.map((d) => d.trim()))).slice(0, 5),
    yearsMentioned: Array.from(new Set(yearMatches)).slice(0, 8)
  };
}

function extractExperienceAndProjects(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const rolePatterns = /\b(?:Software\s+Engineer|Developer|Intern|Frontend|Backend|Full[\s-]?Stack|DevOps|Data\s+Scientist|Analyst|Architect|QA\s+Engineer)\b/i;
  const roleLines = lines.filter((l) => rolePatterns.test(l) && l.length < 100).slice(0, 6);

  // Locate projects block lines if present
  const projectHeadersIdx = lines.findIndex((l) => SECTION_PATTERNS.projects.test(l));
  const projectSnippets = [];
  if (projectHeadersIdx !== -1) {
    for (let i = projectHeadersIdx + 1; i < Math.min(lines.length, projectHeadersIdx + 18); i++) {
      const line = lines[i];
      if (
        SECTION_PATTERNS.education.test(line) ||
        SECTION_PATTERNS.experience.test(line) ||
        SECTION_PATTERNS.skills.test(line) ||
        SECTION_PATTERNS.certifications.test(line)
      ) {
        break;
      }
      if (line.length > 4) {
        projectSnippets.push(line);
      }
    }
  }

  return {
    roleMentions: roleLines,
    projectLines: projectSnippets.slice(0, 10)
  };
}

function analyzeKeywordsAndFormatting(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const bulletLines = lines.filter((l) => /^[•\-*▪◦]/.test(l)).length;
  const lower = text.toLowerCase();

  const foundActionVerbs = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, 'i').test(lower)
  );

  // Quantifiable impact metrics (percentages, currency, latency, counts with units)
  const metricMatches =
    text.match(/\b\d+(?:\.\d+)?%|\$\d+[kKmMbB]?|\b\d+\+?\s*(?:users|requests|req\/s|ms|seconds|hours|clients|apis|projects|repositories|tests)\b/gi) ||
    [];

  const longLines = lines.filter((l) => l.length > 140).length;

  return {
    wordCount,
    lineCount: lines.length,
    bulletLines,
    actionVerbs: foundActionVerbs,
    metricsFound: Array.from(new Set(metricMatches)).slice(0, 12),
    hasExcessiveLongLines: longLines > 5
  };
}

/**
 * Perform deterministic ATS resume analysis on extracted text.
 */
export function analyzeResumeText(
  text,
  { fileName = 'resume.pdf', filePath = '', pageCount = 1 } = {}
) {
  if (!text || typeof text !== 'string' || text.trim().length < LIMITS.minResumeTextLength) {
    throw new ValidationError(
      `Resume text is too short (minimum ${LIMITS.minResumeTextLength} characters required).`
    );
  }

  const contact = detectContactInfo(text);
  const { detected: sections, missing: missingSections } = detectSections(text);
  const { skills, byCategory: skillsByCategory } = extractSkillsFromText(text);
  const education = extractEducationDetails(text);
  const expAndProjects = extractExperienceAndProjects(text);
  const formatting = analyzeKeywordsAndFormatting(text);

  // 1. Contact Info Score (max 12)
  let contactScore = 0;
  if (contact.email) contactScore += 4;
  if (contact.phone) contactScore += 3;
  if (contact.github) contactScore += 3;
  if (contact.linkedin || contact.website) contactScore += 2;

  // 2. Section Completeness (max 20)
  let sectionScore = 0;
  if (sections.skills) sectionScore += 5;
  if (sections.experience) sectionScore += 5;
  if (sections.projects) sectionScore += 5;
  if (sections.education) sectionScore += 4;
  if (sections.summary) sectionScore += 1;

  // 3. Technical Skills Coverage (max 22)
  const skillCount = skills.length;
  const categoryCount = Object.keys(skillsByCategory).length;
  const skillsScore = Math.min(22, Math.round(Math.min(skillCount, 12) * 1.4 + Math.min(categoryCount, 4) * 1.3));

  // 4. Projects & Practical Evidence (max 18)
  let projectsScore = 0;
  if (sections.projects) projectsScore += 7;
  if (expAndProjects.projectLines.length >= 3) projectsScore += 5;
  else if (expAndProjects.projectLines.length >= 1) projectsScore += 3;
  if (contact.github) projectsScore += 3;
  if (formatting.metricsFound.length >= 2) projectsScore += 3;
  projectsScore = Math.min(18, projectsScore);

  // 5. Experience & Education Clarity (max 15)
  let experienceScore = 0;
  if (sections.education && education.degrees.length > 0) experienceScore += 6;
  else if (sections.education || education.degrees.length > 0) experienceScore += 3;
  if (sections.experience && expAndProjects.roleMentions.length > 0) experienceScore += 7;
  else if (sections.experience || expAndProjects.roleMentions.length > 0) experienceScore += 4;
  if (education.yearsMentioned.length > 0) experienceScore += 2;
  experienceScore = Math.min(15, experienceScore);

  // 6. Impact, Action Verbs & Formatting (max 13)
  let formattingScore = 0;
  if (formatting.wordCount >= 180 && formatting.wordCount <= 900) formattingScore += 4;
  else if (formatting.wordCount >= 100 && formatting.wordCount <= 1200) formattingScore += 2;
  if (formatting.bulletLines >= 4) formattingScore += 3;
  else if (formatting.bulletLines >= 1) formattingScore += 1;
  if (formatting.actionVerbs.length >= 5) formattingScore += 3;
  else if (formatting.actionVerbs.length >= 2) formattingScore += 1;
  if (formatting.metricsFound.length >= 2) formattingScore += 3;
  else if (formatting.metricsFound.length === 1) formattingScore += 1;
  if (pageCount > 2) formattingScore = Math.max(0, formattingScore - 2);
  formattingScore = Math.min(13, formattingScore);

  const overallScore = Math.min(
    100,
    Math.round(contactScore + sectionScore + skillsScore + projectsScore + experienceScore + formattingScore)
  );

  // Normalize section scores to percentages for clear display
  const sectionScores = {
    contactInfo: { score: contactScore, max: 12, pct: Math.round((contactScore / 12) * 100) },
    structureAndSections: { score: sectionScore, max: 20, pct: Math.round((sectionScore / 20) * 100) },
    technicalSkills: { score: skillsScore, max: 22, pct: Math.round((skillsScore / 22) * 100) },
    projectsPortfolio: { score: projectsScore, max: 18, pct: Math.round((projectsScore / 18) * 100) },
    experienceAndEducation: { score: experienceScore, max: 15, pct: Math.round((experienceScore / 15) * 100) },
    impactAndFormatting: { score: formattingScore, max: 13, pct: Math.round((formattingScore / 13) * 100) }
  };

  // Strengths, weaknesses, missing keywords, recommendations
  const strengths = [];
  const weaknesses = [];
  const recommendations = [];

  if (contact.email && contact.github) {
    strengths.push('Includes essential developer contact links (Email and GitHub).');
  } else {
    if (!contact.email) weaknesses.push('Missing a clear email address.');
    if (!contact.github) {
      weaknesses.push('No GitHub profile link detected.');
      recommendations.push('Add your GitHub profile URL in the contact header so recruiters can verify your code.');
    }
  }
  if (!contact.linkedin) {
    recommendations.push('Include a LinkedIn profile URL in your header.');
  }

  if (missingSections.length === 0) {
    strengths.push('Contains all core ATS resume sections (Skills, Experience, Projects, Education).');
  } else {
    weaknesses.push(`Missing standard section headings: ${missingSections.join(', ')}.`);
    recommendations.push(`Add clear, standard headings for: ${missingSections.map((s) => s.toUpperCase()).join(', ')}.`);
  }

  if (skills.length >= 8) {
    strengths.push(`Strong technical skill density (${skills.length} recognized skills across ${categoryCount} categories).`);
  } else {
    weaknesses.push(`Low recognized technical keyword count (${skills.length} skills detected).`);
    recommendations.push('List relevant programming languages, frameworks, databases, and tools explicitly in a Technical Skills section.');
  }

  if (formatting.metricsFound.length >= 2) {
    strengths.push('Uses measurable outcomes/metrics to demonstrate impact.');
  } else {
    weaknesses.push('Few or no quantifiable metrics detected (e.g., %, latency reduction, user count).');
    recommendations.push('Quantify achievements in bullet points (e.g., "Reduced API response time by 35% using Redis caching").');
  }

  if (formatting.actionVerbs.length >= 5) {
    strengths.push('Effective use of strong engineering action verbs.');
  } else {
    recommendations.push('Start bullet points with strong action verbs such as Built, Architected, Implemented, Optimized, or Automated.');
  }

  if (formatting.bulletLines < 3) {
    weaknesses.push('Limited use of bullet points; dense paragraphs are harder for recruiters and ATS to scan.');
    recommendations.push('Format experience and project descriptions as concise bullet points.');
  }

  if (pageCount > 2) {
    weaknesses.push(`Resume spans ${pageCount} pages; 1-2 pages is preferred for most software roles.`);
    recommendations.push('Condense older or less relevant details to keep the resume to 1-2 pages.');
  }

  if (formatting.wordCount < 180) {
    weaknesses.push(`Low word count (${formatting.wordCount} words); resume may lack sufficient technical detail.`);
    recommendations.push('Expand project and experience bullets with concrete technologies, architecture choices, and outcomes.');
  }

  const missingKeywords = RECOMMENDED_DEVELOPER_KEYWORDS.filter(
    (kw) => !skills.includes(kw)
  );

  return {
    fileName,
    filePath,
    pageCount,
    overallScore,
    disclaimer:
      'ATS compatibility scores estimate how clearly a resume parses and matches common engineering criteria. A high score does not guarantee ATS passage or job selection.',
    extractedData: {
      contact,
      sectionsDetected: sections,
      missingSections,
      skills,
      skillsByCategory,
      education,
      roleMentions: expAndProjects.roleMentions,
      projectLines: expAndProjects.projectLines,
      wordCount: formatting.wordCount,
      actionVerbsCount: formatting.actionVerbs.length,
      metricsFound: formatting.metricsFound
    },
    sectionScores,
    strengths,
    weaknesses,
    missingKeywords,
    recommendations,
    aiEnhanced: false,
    aiFeedback: null
  };
}

async function enrichWithOptionalAI(analysis, rawText, { allowAI = false, httpClient = null } = {}) {
  if (!allowAI) return analysis;

  try {
    const aiRes = await generateAIText(
      {
        systemPrompt:
          'You are a senior software engineering hiring manager. Respond in valid JSON with keys: "summaryFeedback" (string) and "extraRecommendations" (array of 3 concise strings). Do not invent facts not in the resume.',
        userPrompt: `Review this developer resume summary and provide actionable improvement suggestions.\nScore: ${analysis.overallScore}/100\nDetected Skills: ${analysis.extractedData.skills.join(', ')}\nMissing Sections: ${analysis.extractedData.missingSections.join(', ') || 'None'}\nResume Text (excerpt):\n${rawText.slice(0, 3500)}`
      },
      { httpClient }
    );
    if (aiRes) {
      const parsed = extractJsonFromAIResponse(aiRes.text);
      analysis.aiEnhanced = true;
      analysis.aiProvider = aiRes.provider;
      analysis.aiFeedback = parsed?.summaryFeedback || aiRes.text;
      if (Array.isArray(parsed?.extraRecommendations)) {
        for (const rec of parsed.extraRecommendations) {
          if (typeof rec === 'string' && rec.trim()) {
            analysis.recommendations.push(`[AI] ${rec.trim()}`);
          }
        }
      }
    }
  } catch (err) {
    // Fall back gracefully without breaking deterministic analysis
    analysis.aiNote = `AI enhancement unavailable: ${err.message}`;
  }
  return analysis;
}

/**
 * Analyze an in-memory PDF buffer (e.g., from web upload) using the shared ATS engine.
 */
export async function analyzeResumeBuffer(
  buffer,
  { fileName = 'resume.pdf', allowAI = false, httpClient = null } = {}
) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new FileError('Uploaded PDF file is empty.');
  }
  if (buffer.length > LIMITS.maxPdfBytes) {
    const maxMb = Math.round(LIMITS.maxPdfBytes / (1024 * 1024));
    throw new FileError(`PDF file exceeds the maximum allowed size of ${maxMb} MB.`);
  }
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new FileError('Invalid PDF file: missing %PDF- header signature.');
  }

  const extracted = await extractTextFromPdfBuffer(buffer);
  const analysis = analyzeResumeText(extracted.text, {
    fileName,
    filePath: fileName,
    pageCount: extracted.pageCount
  });
  await enrichWithOptionalAI(analysis, extracted.text, { allowAI, httpClient });
  return { analysis, rawText: extracted.text };
}

/**
 * Analyze a PDF resume file and optionally enrich feedback with AI (only if allowAI=true).
 */
export async function analyzeResumeFile(filePath, { allowAI = false, httpClient = null } = {}) {
  const extracted = await extractTextFromPdf(filePath);
  const fileName = path.basename(extracted.filePath);

  const analysis = analyzeResumeText(extracted.text, {
    fileName,
    filePath: extracted.filePath,
    pageCount: extracted.pageCount
  });

  await enrichWithOptionalAI(analysis, extracted.text, { allowAI, httpClient });
  return { analysis, rawText: extracted.text };
}
