import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInterviewQuestions,
  evaluateAnswerRuleBased,
  evaluateInterviewAnswer,
  summarizeInterviewSession
} from '../src/modules/interview/interviewEngine.js';

describe('Mock Technical Interview Engine', () => {
  it('selects requested number of questions for domain and difficulty', () => {
    const questions = createInterviewQuestions('Backend Development', 'Intermediate', 3);
    assert.equal(questions.length, 3);
    assert.ok(questions[0].question);
    assert.ok(questions[0].idealExplanation);
  });

  it('scores empty answers as 0 and strong answers highly using rule-based rubric', () => {
    const [q] = createInterviewQuestions('Backend Development', 'Beginner', 1);

    const emptyEval = evaluateAnswerRuleBased(q, '');
    assert.equal(emptyEval.score, 0);
    assert.equal(emptyEval.evaluationMode, 'rule-based');

    const strongEval = evaluateAnswerRuleBased(
      q,
      'PUT replaces the entire resource and is idempotent because repeating the same request produces the same result on retry, whereas PATCH applies a partial update to specific fields.'
    );
    assert.ok(strongEval.score >= 70, `Expected strong answer >= 70, got ${strongEval.score}`);
    assert.equal(strongEval.rubric.technicalCorrectness.max, 35);
    assert.equal(strongEval.rubric.explanationQuality.max, 25);
    assert.equal(strongEval.rubric.conceptUnderstanding.max, 25);
    assert.equal(strongEval.rubric.problemSolvingApproach.max, 15);
  });

  it('falls back cleanly to rule-based evaluation if AI is disabled or fails', async () => {
    const [q] = createInterviewQuestions('Frontend Development', 'Beginner', 1);
    const ev = await evaluateInterviewAnswer(
      q,
      'Event delegation attaches a single listener to a parent element and relies on event bubbling and event.target to save memory for dynamic lists.',
      { domain: 'Frontend Development', difficulty: 'Beginner', allowAI: false }
    );
    assert.equal(ev.evaluationMode, 'rule-based');
    assert.ok(ev.score >= 60);

    const summary = summarizeInterviewSession({
      domain: 'Frontend Development',
      difficulty: 'Beginner',
      qaResults: [{ topic: q.topic, question: q.question, userAnswer: '...', evaluation: ev }],
      evaluationMode: ev.evaluationMode
    });
    assert.equal(summary.overallScore, ev.score);
    assert.equal(summary.questionCount, 1);
  });
});
