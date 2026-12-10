import { generateAIText, extractJsonFromAIResponse } from '../../services/ai/aiService.js';
import { selectInterviewQuestions } from './questionBank.js';

/**
 * Deterministic rule-based answer evaluator using a transparent 100-point rubric:
 * - Technical Correctness (35)
 * - Explanation Quality (25)
 * - Concept Understanding (25)
 * - Problem-Solving Approach (15)
 */
export function evaluateAnswerRuleBased(questionObj, userAnswer) {
  const answer = (userAnswer || '').trim();
  const lower = answer.toLowerCase();
  const wordCount = answer ? answer.split(/\s+/).filter(Boolean).length : 0;

  if (!answer || wordCount < 4) {
    return {
      evaluationMode: 'rule-based',
      score: 0,
      rubric: {
        technicalCorrectness: { score: 0, max: 35 },
        explanationQuality: { score: 0, max: 25 },
        conceptUnderstanding: { score: 0, max: 25 },
        problemSolvingApproach: { score: 0, max: 15 }
      },
      matchedConcepts: [],
      missingConcepts: questionObj.expectedConcepts,
      feedback: 'No substantive answer was provided.',
      correctExplanation: questionObj.idealExplanation,
      suggestedImprovement: `Review "${questionObj.topic}" and practice explaining core concepts (${questionObj.expectedConcepts.slice(0, 4).join(', ')}) in complete sentences.`
    };
  }

  const matchedConcepts = questionObj.expectedConcepts.filter((c) => lower.includes(c.toLowerCase()));
  const missingConcepts = questionObj.expectedConcepts.filter((c) => !lower.includes(c.toLowerCase()));
  const conceptRatio =
    questionObj.expectedConcepts.length > 0
      ? matchedConcepts.length / questionObj.expectedConcepts.length
      : 0;

  const approachHits = (questionObj.approachKeywords || []).filter((k) =>
    lower.includes(k.toLowerCase())
  );
  const approachRatio =
    questionObj.approachKeywords?.length > 0
      ? approachHits.length / questionObj.approachKeywords.length
      : 0;

  // 1. Technical Correctness (max 35)
  const technicalCorrectness = Math.min(35, Math.round(conceptRatio * 35));

  // 2. Concept Understanding (max 25)
  const hasReasoningWords = /\b(?:because|therefore|since|whereas|instead|for example|such as|trade-off|depends|helps|prevents|reduces)\b/i.test(
    answer
  );
  let conceptUnderstanding = Math.round(conceptRatio * 18) + (hasReasoningWords ? 7 : 2);
  conceptUnderstanding = Math.min(25, conceptUnderstanding);

  // 3. Explanation Quality (max 25)
  let explanationQuality = 5;
  if (wordCount >= 35) explanationQuality += 12;
  else if (wordCount >= 18) explanationQuality += 8;
  else if (wordCount >= 10) explanationQuality += 4;
  if (/[.;\n]/.test(answer) && wordCount >= 15) explanationQuality += 4;
  if (hasReasoningWords) explanationQuality += 4;
  explanationQuality = Math.min(25, explanationQuality);

  // 4. Problem-Solving Approach (max 15)
  const problemSolvingApproach = Math.min(
    15,
    Math.round(approachRatio * 11 + (wordCount >= 20 ? 4 : 1))
  );

  const totalScore = Math.min(
    100,
    technicalCorrectness + explanationQuality + conceptUnderstanding + problemSolvingApproach
  );

  let feedback;
  if (totalScore >= 80) {
    feedback = `Strong answer covering key concepts (${matchedConcepts.join(', ')}).`;
  } else if (totalScore >= 55) {
    feedback = `Solid foundation, though several core details were missed (${missingConcepts.slice(0, 3).join(', ')}).`;
  } else {
    feedback = `Partial answer. Key concepts needed for completeness: ${missingConcepts.slice(0, 4).join(', ')}.`;
  }

  const suggestedImprovement =
    missingConcepts.length > 0
      ? `Explicitly address ${missingConcepts.slice(0, 4).join(', ')} and include a concrete example or trade-off.`
      : 'Tighten your explanation with an even clearer real-world trade-off or complexity note.';

  return {
    evaluationMode: 'rule-based',
    score: totalScore,
    rubric: {
      technicalCorrectness: { score: technicalCorrectness, max: 35 },
      explanationQuality: { score: explanationQuality, max: 25 },
      conceptUnderstanding: { score: conceptUnderstanding, max: 25 },
      problemSolvingApproach: { score: problemSolvingApproach, max: 15 }
    },
    matchedConcepts,
    missingConcepts,
    feedback,
    correctExplanation: questionObj.idealExplanation,
    suggestedImprovement
  };
}

/**
 * Evaluate a single interview answer, optionally using AI when enabled & configured.
 */
export async function evaluateInterviewAnswer(
  questionObj,
  userAnswer,
  { domain, difficulty, allowAI = false, httpClient = null } = {}
) {
  if (!allowAI) {
    return evaluateAnswerRuleBased(questionObj, userAnswer);
  }

  try {
    const aiRes = await generateAIText(
      {
        systemPrompt:
          'You are a fair technical interviewer. Evaluate the candidate answer strictly using this rubric: technicalCorrectness (0-35), explanationQuality (0-25), conceptUnderstanding (0-25), problemSolvingApproach (0-15). Respond ONLY in JSON with keys: technicalCorrectness, explanationQuality, conceptUnderstanding, problemSolvingApproach, feedback, correctExplanation, suggestedImprovement.',
        userPrompt: `Domain: ${domain}\nDifficulty: ${difficulty}\nQuestion: ${questionObj.question}\nReference Key Points: ${questionObj.idealExplanation}\nCandidate Answer: ${userAnswer || '(No answer)'}`
      },
      { httpClient }
    );

    if (aiRes) {
      const parsed = extractJsonFromAIResponse(aiRes.text);
      if (parsed && typeof parsed.technicalCorrectness === 'number') {
        const tc = Math.max(0, Math.min(35, Math.round(parsed.technicalCorrectness)));
        const eq = Math.max(0, Math.min(25, Math.round(parsed.explanationQuality || 0)));
        const cu = Math.max(0, Math.min(25, Math.round(parsed.conceptUnderstanding || 0)));
        const ps = Math.max(0, Math.min(15, Math.round(parsed.problemSolvingApproach || 0)));
        return {
          evaluationMode: `ai (${aiRes.provider})`,
          score: tc + eq + cu + ps,
          rubric: {
            technicalCorrectness: { score: tc, max: 35 },
            explanationQuality: { score: eq, max: 25 },
            conceptUnderstanding: { score: cu, max: 25 },
            problemSolvingApproach: { score: ps, max: 15 }
          },
          matchedConcepts: [],
          missingConcepts: [],
          feedback: String(parsed.feedback || 'Evaluated by AI interviewer.'),
          correctExplanation: String(parsed.correctExplanation || questionObj.idealExplanation),
          suggestedImprovement: String(parsed.suggestedImprovement || 'Review edge cases and trade-offs.')
        };
      }
    }
  } catch {
    // Graceful fallback to rule-based evaluation
  }

  return evaluateAnswerRuleBased(questionObj, userAnswer);
}

export function createInterviewQuestions(domain, difficulty, questionCount) {
  return selectInterviewQuestions(domain, difficulty, questionCount);
}

export function summarizeInterviewSession({ domain, difficulty, qaResults, evaluationMode }) {
  const count = qaResults.length;
  const overallScore =
    count > 0
      ? Math.round(qaResults.reduce((sum, item) => sum + (item.evaluation?.score || 0), 0) / count)
      : 0;

  const areasToRevise = Array.from(
    new Set(
      qaResults
        .filter((item) => (item.evaluation?.score || 0) < 70)
        .map((item) => `${item.topic} (scored ${item.evaluation?.score || 0}/100)`)
    )
  );

  return {
    domain,
    difficulty,
    questionCount: count,
    evaluationMode,
    overallScore,
    qaResults,
    areasToRevise:
      areasToRevise.length > 0
        ? areasToRevise
        : ['Solid overall performance — focus on deeper edge cases and timed delivery.']
  };
}
