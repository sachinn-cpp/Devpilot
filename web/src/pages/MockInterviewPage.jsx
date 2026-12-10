import React, { useEffect, useState } from 'react';
import { MessageSquareCode, Play, RotateCcw, Sparkles } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  ScoreBadge
} from '../components/ui/StateViews.jsx';

export function MockInterviewPage() {
  const [domains, setDomains] = useState([]);
  const [domain, setDomain] = useState('Backend Development');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [count, setCount] = useState(3);
  const [allowAI, setAllowAI] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [currentEval, setCurrentEval] = useState(null);
  const [qaResults, setQaResults] = useState([]);
  const [finalSession, setFinalSession] = useState(null);
  const [latestStored, setLatestStored] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [meta, health] = await Promise.all([api.getInterviewMeta(), api.getHealth()]);
        setDomains(meta.domains || []);
        if (meta.latestSession) setLatestStored(meta.latestSession);
        setAiConfigured(Boolean(health?.ai?.configured));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleStart = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFinalSession(null);
    setCurrentEval(null);
    setQaResults([]);
    setAnswer('');
    try {
      const res = await api.startInterview({ domain, difficulty, count: Number(count) });
      setQuestions(res.questions || []);
      setCurrentIdx(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluate = async () => {
    const q = questions[currentIdx];
    setBusy(true);
    setError('');
    try {
      const res = await api.evaluateInterviewAnswer({
        question: q,
        answer,
        domain,
        difficulty,
        allowAI
      });
      setCurrentEval(res.evaluation);
      setQaResults((prev) => [
        ...prev,
        { topic: q.topic, question: q.question, userAnswer: answer, evaluation: res.evaluation }
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleNextOrFinish = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setAnswer('');
      setCurrentEval(null);
      return;
    }

    setBusy(true);
    setError('');
    try {
      const mode = qaResults[0]?.evaluation?.evaluationMode || 'rule-based';
      const res = await api.completeInterview({
        domain,
        difficulty,
        qaResults,
        evaluationMode: mode
      });
      setFinalSession(res.session);
      setLatestStored(res.session);
      setQuestions([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading interview configuration..." />;

  const activeQuestion = questions[currentIdx];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mock Technical Interview"
        description="Practice one question at a time with transparent 4-part rubric scoring."
      />

      {/* Setup Card when no session active */}
      {questions.length === 0 && (
        <Card>
          <CardContent className="pt-5">
            <form onSubmit={handleStart} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Domain</label>
                  <select
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  >
                    {domains.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Questions</label>
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  >
                    <option value={2}>2 Questions</option>
                    <option value={3}>3 Questions</option>
                    <option value={5}>5 Questions</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <input
                    type="checkbox"
                    checked={allowAI}
                    disabled={!aiConfigured}
                    onChange={(e) => setAllowAI(e.target.checked)}
                    className="accent-[#8B5CF6]"
                  />
                  <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  <span>
                    {aiConfigured
                      ? 'Use AI evaluation (otherwise transparent rule-based rubric)'
                      : 'Rule-based rubric evaluation active (no external AI key configured)'}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] text-white"
                >
                  <Play className="h-4 w-4" />
                  Start Interview
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <ErrorAlert message={error} />

      {/* Active Question Flow */}
      {activeQuestion && (
        <Card>
          <CardHeader
            title={`Question ${currentIdx + 1} of ${questions.length}`}
            subtitle={`Topic: ${activeQuestion.topic} • ${domain} (${difficulty})`}
          />
          <CardContent className="space-y-4">
            <p className="text-base font-medium text-[#F8FAFC] leading-relaxed">
              {activeQuestion.question}
            </p>

            <textarea
              rows={5}
              value={answer}
              disabled={Boolean(currentEval)}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Explain your answer clearly, including reasoning and trade-offs..."
              className="w-full rounded-lg bg-[#0B1020] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
            />

            {!currentEval ? (
              <div className="flex justify-end">
                <button
                  onClick={handleEvaluate}
                  disabled={busy}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white"
                >
                  {busy ? 'Evaluating...' : 'Submit Answer'}
                </button>
              </div>
            ) : (
              <div className="space-y-4 pt-2 border-t border-white/[0.08]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#94A3B8]">
                    Evaluation mode: <span className="text-[#22D3EE]">{currentEval.evaluationMode}</span>
                  </div>
                  <ScoreBadge score={currentEval.score} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-white/[0.06]">
                    <div className="text-[#94A3B8]">Correctness</div>
                    <div className="font-semibold text-[#F8FAFC] mt-0.5">
                      {currentEval.rubric.technicalCorrectness.score}/{currentEval.rubric.technicalCorrectness.max}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-white/[0.06]">
                    <div className="text-[#94A3B8]">Clarity</div>
                    <div className="font-semibold text-[#F8FAFC] mt-0.5">
                      {currentEval.rubric.explanationQuality.score}/{currentEval.rubric.explanationQuality.max}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-white/[0.06]">
                    <div className="text-[#94A3B8]">Concepts</div>
                    <div className="font-semibold text-[#F8FAFC] mt-0.5">
                      {currentEval.rubric.conceptUnderstanding.score}/{currentEval.rubric.conceptUnderstanding.max}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#0B1020] border border-white/[0.06]">
                    <div className="text-[#94A3B8]">Approach</div>
                    <div className="font-semibold text-[#F8FAFC] mt-0.5">
                      {currentEval.rubric.problemSolvingApproach.score}/{currentEval.rubric.problemSolvingApproach.max}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <p className="text-[#22D3EE]"><strong>Feedback:</strong> {currentEval.feedback}</p>
                  <p className="text-emerald-300"><strong>Ideal Explanation:</strong> {currentEval.correctExplanation}</p>
                  <p className="text-amber-300"><strong>Improvement Tip:</strong> {currentEval.suggestedImprovement}</p>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleNextOrFinish}
                    disabled={busy}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-[#22D3EE] text-[#0B1020] font-semibold hover:opacity-90"
                  >
                    {currentIdx + 1 < questions.length ? 'Next Question →' : 'Finish & Save Session'}
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Session Summary / Latest Stored Session */}
      {questions.length === 0 && (finalSession || latestStored) && (
        <Card>
          <CardHeader
            title={finalSession ? 'Completed Interview Summary' : 'Latest Saved Interview Session'}
            subtitle={`${(finalSession || latestStored).domain} (${(finalSession || latestStored).difficulty}) • ${(finalSession || latestStored).evaluationMode}`}
            action={<ScoreBadge score={(finalSession || latestStored).overallScore} />}
          />
          <CardContent className="space-y-3 text-xs">
            <div className="font-medium text-[#94A3B8]">Areas to Revise</div>
            <ul className="space-y-1 text-[#F8FAFC]">
              {((finalSession || latestStored).areasToRevise || []).map((a, i) => (
                <li key={i}>• {a}</li>
              ))}
            </ul>
            {finalSession && (
              <button
                onClick={() => setFinalSession(null)}
                className="inline-flex items-center gap-1.5 text-[#8B5CF6] hover:underline pt-2"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Start another session
              </button>
            )}
          </CardContent>
        </Card>
      )}

      {questions.length === 0 && !finalSession && !latestStored && (
        <EmptyState
          icon={MessageSquareCode}
          title="No interview sessions recorded yet"
          description="Select a domain and difficulty above to begin a mock technical interview."
        />
      )}
    </div>
  );
}
