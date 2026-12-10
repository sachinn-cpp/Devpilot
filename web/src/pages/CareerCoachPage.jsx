import React, { useEffect, useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import { ErrorAlert, LoadingState, PageHeader } from '../components/ui/StateViews.jsx';

export function CareerCoachPage() {
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('career_direction');
  const [customQuestion, setCustomQuestion] = useState('');
  const [aiStatus, setAiStatus] = useState({ configured: false });
  const [allowAI, setAllowAI] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getCoachTopics();
        setTopics(res.topics || []);
        setAiStatus(res.aiStatus || { configured: false });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (selectedTopic === 'custom_question' && !customQuestion.trim()) {
      setError('Please enter a career question.');
      return;
    }
    setAsking(true);
    setError('');
    setCopied(false);
    try {
      const res = await api.askCoach({
        topic: selectedTopic,
        customQuestion,
        allowAI
      });
      setResult(res.result);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.content) return;
    await navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) return <LoadingState message="Loading Career Coach capabilities..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Career Coach"
        description="Get career direction, LinkedIn branding, skill gap analysis, and interview prep using local context."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader
            title="Coaching Capabilities"
            subtitle={
              aiStatus.configured
                ? `AI configured (${aiStatus.primaryProvider?.toUpperCase()})`
                : 'Rule-based offline mode active'
            }
          />
          <CardContent className="space-y-2">
            {topics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTopic(t.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  selectedTopic === t.id
                    ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-[#F8FAFC]'
                    : 'bg-[#0B1020]/60 border-white/[0.06] text-[#94A3B8] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-5">
              <form onSubmit={handleAsk} className="space-y-4">
                {selectedTopic === 'custom_question' && (
                  <div>
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                      Your Career Question
                    </label>
                    <textarea
                      rows={3}
                      value={customQuestion}
                      onChange={(e) => setCustomQuestion(e.target.value)}
                      placeholder="Ask about role transitions, project prioritization, or portfolio strategy..."
                      className="w-full rounded-lg bg-[#0B1020] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <input
                      type="checkbox"
                      checked={allowAI}
                      disabled={!aiStatus.configured}
                      onChange={(e) => setAllowAI(e.target.checked)}
                      className="accent-[#8B5CF6]"
                    />
                    <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    <span>
                      {aiStatus.configured
                        ? `Use ${aiStatus.primaryProvider?.toUpperCase()} AI with local career summary`
                        : 'Configure GEMINI_API_KEY or OPENAI_API_KEY in .env to enable AI responses'}
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={asking}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white"
                  >
                    {asking ? 'Generating...' : 'Generate Guidance'}
                  </button>
                </div>
              </form>
            </CardContent>
          </Card>

          <ErrorAlert message={error} />

          {result && (
            <Card>
              <CardHeader
                title={result.title}
                subtitle={`Mode: ${result.mode}`}
                action={
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-[#0B1020] border border-white/10 text-[#94A3B8] hover:text-white"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                }
              />
              <CardContent className="space-y-3">
                <pre className="whitespace-pre-wrap font-sans text-sm text-[#F8FAFC] leading-relaxed bg-[#0B1020]/60 rounded-lg p-4 border border-white/[0.06]">
                  {result.content}
                </pre>
                <p className="text-xs text-[#94A3B8]">{result.note}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
