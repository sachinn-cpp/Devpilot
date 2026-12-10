import path from 'node:path';
import { extractTextFromPdf } from '../../services/pdf/pdfService.js';
import { resolveTextOrFileInput } from '../../utils/validators.js';
import { extractSkillsFromText } from '../resume/skillsCatalog.js';
import { analyzeResumeText } from '../resume/resumeAnalyzer.js';

const STOP_WORDS = new Set([
  'with', 'and', 'for', 'the', 'that', 'this', 'from', 'your', 'will', 'have',
  'are', 'our', 'you', 'work', 'team', 'years', 'experience', 'using', 'ability',
  'strong', 'good', 'knowledge', 'skills', 'role', 'position', 'looking', 'build',
  'develop', 'software', 'engineer', 'developer', 'required', 'preferred', 'plus',
  'must', 'should', 'including', 'across', 'working', 'into', 'about', 'their',
  'what', 'when', 'where', 'which', 'such', 'other', 'more', 'than', 'also'
]);

function extractImportantKeywords(jdText, limit = 15) {
  const words = jdText
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  const counts = new Map();
  for (const w of words) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([keyword, frequency]) => ({ keyword, frequency }));
}

function extractYearsRequirement(text) {
  const matches = Array.from(
    text.matchAll(/(\d+)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)?/gi)
  ).map((m) => Number(m[1]));
  if (matches.length === 0) return null;
  return Math.max(...matches);
}

function inferJobTitle(jdText) {
  const firstLines = jdText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  for (const line of firstLines) {
    const explicit = line.match(/^(?:role|title|position|job title)\s*[:-]\s*(.+)$/i);
    if (explicit) return explicit[1].trim().slice(0, 80);
    if (
      line.length <= 75 &&
      /\b(?:engineer|developer|architect|analyst|scientist|intern|designer|qa|devops)\b/i.test(line)
    ) {
      return line;
    }
  }
  return 'Target Developer Role';
}

function findRelevantProjects(resumeAnalysis, jdSkills, jdKeywords) {
  const projectLines = resumeAnalysis.extractedData?.projectLines || [];
  if (projectLines.length === 0) return [];

  const targetTerms = [
    ...jdSkills.map((s) => s.toLowerCase()),
    ...jdKeywords.map((k) => k.keyword.toLowerCase())
  ];

  const scored = projectLines
    .map((line) => {
      const lower = line.toLowerCase();
      const matchedTerms = targetTerms.filter((term) => lower.includes(term));
      return {
        line,
        matchedTerms: Array.from(new Set(matchedTerms))
      };
    })
    .filter((item) => item.matchedTerms.length > 0)
    .sort((a, b) => b.matchedTerms.length - a.matchedTerms.length);

  return scored.slice(0, 5);
}

/**
 * Compare resume text and job description text deterministically.
 */
export function matchResumeAndJobText(
  resumeText,
  jobDescText,
  { resumeFile = 'resume.pdf', jobSource = 'text' } = {}
) {
  const resumeAnalysis = analyzeResumeText(resumeText, { fileName: resumeFile });
  const resumeSkills = new Set(resumeAnalysis.extractedData.skills);
  const { skills: jdSkills } = extractSkillsFromText(jobDescText);

  const matchingSkills = jdSkills.filter((s) => resumeSkills.has(s));
  const missingSkills = jdSkills.filter((s) => !resumeSkills.has(s));

  const skillCoveragePct =
    jdSkills.length > 0
      ? Math.round((matchingSkills.length / jdSkills.length) * 100)
      : Math.min(100, resumeSkills.size * 10);

  // Keyword comparison
  const topKeywords = extractImportantKeywords(jobDescText, 15);
  const resumeLower = resumeText.toLowerCase();
  const importantKeywords = topKeywords.map((item) => ({
    ...item,
    presentInResume: resumeLower.includes(item.keyword)
  }));
  const matchedKeywordCount = importantKeywords.filter((k) => k.presentInResume).length;
  const keywordCoveragePct =
    importantKeywords.length > 0
      ? Math.round((matchedKeywordCount / importantKeywords.length) * 100)
      : 50;

  // Experience & qualification comparison
  const jdRequiredYears = extractYearsRequirement(jobDescText);
  const resumeYears = extractYearsRequirement(resumeText);
  const jdMentionsDegree = /\b(?:bachelor|b\.?tech|b\.?s|computer science|degree|master)\b/i.test(
    jobDescText
  );
  const resumeHasDegree =
    (resumeAnalysis.extractedData.education?.degrees || []).length > 0 ||
    /\b(?:bachelor|b\.?tech|b\.?s|computer science|degree|master)\b/i.test(resumeText);

  let expScorePct = 70;
  const experienceNotes = [];
  if (jdRequiredYears !== null) {
    if (resumeYears !== null) {
      if (resumeYears >= jdRequiredYears) {
        expScorePct = 100;
        experienceNotes.push(
          `Resume indicates ~${resumeYears}+ years, meeting the JD requirement (${jdRequiredYears}+ years).`
        );
      } else {
        expScorePct = Math.max(35, Math.round((resumeYears / jdRequiredYears) * 90));
        experienceNotes.push(
          `JD asks for ${jdRequiredYears}+ years; resume indicates ~${resumeYears} years.`
        );
      }
    } else {
      expScorePct = 50;
      experienceNotes.push(
        `JD asks for ${jdRequiredYears}+ years of experience; explicit years of experience were not clearly stated in the resume.`
      );
    }
  } else {
    experienceNotes.push('JD does not specify a strict minimum years-of-experience threshold.');
  }

  if (jdMentionsDegree) {
    if (resumeHasDegree) {
      expScorePct = Math.min(100, expScorePct + 10);
      experienceNotes.push('Degree/academic qualification appears aligned with the JD.');
    } else {
      expScorePct = Math.max(30, expScorePct - 15);
      experienceNotes.push('JD references a degree/academic qualification not clearly detected in the resume.');
    }
  }

  const relevantProjects = findRelevantProjects(resumeAnalysis, jdSkills, topKeywords);

  // Weighted match score: 55% skills, 25% keywords, 20% experience/qualifications
  const matchScore = Math.min(
    100,
    Math.round(skillCoveragePct * 0.55 + keywordCoveragePct * 0.25 + expScorePct * 0.20)
  );

  // Recommendations & prep topics
  const recommendations = [];
  if (missingSkills.length > 0) {
    recommendations.push(
      `Address missing JD skills (${missingSkills.slice(0, 6).join(', ')}) — add them only if you have genuine hands-on experience.`
    );
  }
  const missingKeywordsList = importantKeywords
    .filter((k) => !k.presentInResume)
    .slice(0, 6)
    .map((k) => k.keyword);
  if (missingKeywordsList.length > 0) {
    recommendations.push(
      `Mirror relevant role terminology where truthful: ${missingKeywordsList.join(', ')}.`
    );
  }
  if (relevantProjects.length === 0) {
    recommendations.push(
      'Highlight or build a project directly demonstrating the core stack requested in the job description.'
    );
  } else {
    recommendations.push(
      'Move your most JD-relevant projects higher in the Projects section and quantify their results.'
    );
  }

  const prepTopics =
    missingSkills.length > 0
      ? missingSkills.slice(0, 6).map((s) => `${s} fundamentals and practical implementation`)
      : ['System design and scalability', 'Code quality, testing, and debugging'];

  return {
    resumeFile,
    jobTitle: inferJobTitle(jobDescText),
    jobSource,
    matchScore,
    coverageBreakdown: {
      skillCoveragePct,
      keywordCoveragePct,
      experienceAlignmentPct: expScorePct
    },
    matchingSkills,
    missingSkills,
    importantKeywords,
    experienceComparison: {
      jdRequiredYears,
      resumeYears,
      jdMentionsDegree,
      resumeHasDegree,
      notes: experienceNotes
    },
    relevantProjects,
    recommendations,
    prepTopics,
    resumeAnalysis
  };
}

/**
 * Match a PDF resume file against a job description (raw text or file path).
 */
export async function matchResumeFileWithJob(resumeFilePath, jobDescriptionInput) {
  const extractedPdf = await extractTextFromPdf(resumeFilePath);
  const resolvedJd = resolveTextOrFileInput(jobDescriptionInput);

  return matchResumeAndJobText(extractedPdf.text, resolvedJd.text, {
    resumeFile: path.basename(extractedPdf.filePath),
    jobSource: resolvedJd.source === 'file' ? resolvedJd.path : 'text'
  });
}
