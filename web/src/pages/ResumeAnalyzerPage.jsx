import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Sparkles, Upload, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  ScoreBadge
} from '../components/ui/StateViews.jsx';

export function ResumeAnalyzerPage() {
  const [file, setFile] = useState(null);
  const [allowAI, setAllowAI] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [loadingLatest, setLoadingLatest] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [latestRes, healthRes] = await Promise.all([
          api.getLatestResume(),
          api.getHealth()
        ]);
        if (latestRes.analysis) setAnalysis(latestRes.analysis);
        setAiConfigured(Boolean(healthRes?.ai?.configured));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingLatest(false);
      }
    })();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF resume file first.');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only .pdf files are supported.');
      return;
    }

    setAnalyzing(true);
    setError('');
    try {
      const res = await api.analyzeResume(file, allowAI);
      setAnalysis(res.analysis);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const sectionData = analysis?.sectionScores
    ? Object.entries(analysis.sectionScores).map(([key, val]) => ({
        section: key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
        pct: val.pct,
        detail: `${val.score}/${val.max}`
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume ATS Analyzer"
        description="Upload a text-based PDF resume for structural, keyword, and ATS compatibility scoring."
      />

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex flex-col items-center justify-center border border-dashed border-white/15 hover:border-[#8B5CF6]/60 rounded-xl p-6 bg-[#0B1020]/50 cursor-pointer transition-colors">
              <Upload className="h-6 w-6 text-[#8B5CF6] mb-2" />
              <span className="text-sm font-medium text-[#F8FAFC]">
                {file ? file.name : 'Choose a PDF resume (max 10 MB)'}
              </span>
              <span className="text-xs text-[#94A3B8] mt-1">
                PDF is parsed in memory; files are never executed.
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  setError('');
                  setFile(e.target.files?.[0] || null);
                }}
              />
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <input
                  type="checkbox"
                  checked={allowAI}
                  disabled={!aiConfigured}
                  onChange={(e) => setAllowAI(e.target.checked)}
                  className="rounded border-white/20 bg-[#0B1020] accent-[#8B5CF6]"
                />
                <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>
                  {aiConfigured
                    ? 'Allow optional AI resume review (sends text excerpt to configured provider)'
                    : 'Optional AI review disabled (no GEMINI_API_KEY or OPENAI_API_KEY configured)'}
                </span>
              </label>

              <button
                type="submit"
                disabled={analyzing || !file}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
              >
                {analyzing ? 'Analyzing PDF...' : 'Analyze Resume'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} />

      {loadingLatest ? (
        <LoadingState message="Checking stored resume analyses..." />
      ) : !analysis ? (
        <EmptyState
          icon={FileText}
          title="No resume analysis yet"
          description="Upload a PDF resume above to inspect ATS score, missing sections, detected skills, and recommendations."
        />
      ) : (
        <div className="space-y-6">
          {/* Overview Banner */}
          <Card>
            <CardContent className="pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-[#F8FAFC]">{analysis.fileName}</h2>
                  <ScoreBadge score={analysis.overallScore} />
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {analysis.extractedData?.wordCount || 0} words • {analysis.extractedData?.skills?.length || 0} recognized skills • Email:{' '}
                  {analysis.extractedData?.contact?.email || 'Missing'} • GitHub:{' '}
                  {analysis.extractedData?.contact?.github || 'Missing'}
                </p>
              </div>
              <p className="text-[11px] text-[#94A3B8] max-w-md border-l border-white/10 pl-3">
                {analysis.disclaimer || 'ATS compatibility scores estimate structural and keyword alignment and do not guarantee hiring outcomes.'}
              </p>
            </CardContent>
          </Card>

          {/* Section Breakdown Chart + Detected Skills */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Section-Wise Score (%)" subtitle="Score across 6 ATS evaluation dimensions" />
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sectionData} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="section" type="category" width={145} tick={{ fill: '#F8FAFC', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                      />
                      <Bar dataKey="pct" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title={`Detected Skills (${analysis.extractedData?.skills?.length || 0})`}
                subtitle="Matched against the DevPilot technical skills taxonomy"
              />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {(analysis.extractedData?.skills || []).length > 0 ? (
                    analysis.extractedData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-md text-xs bg-[#22D3EE]/10 text-[#22D3EE] border border-[#22D3EE]/25"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#94A3B8]">No recognized skills detected.</span>
                  )}
                </div>

                {analysis.missingKeywords?.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.06]">
                    <div className="text-xs font-medium text-[#94A3B8] mb-2">
                      Missing Common Developer Keywords
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.missingKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-0.5 rounded-md text-xs bg-amber-500/10 text-amber-300 border border-amber-500/20"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Strengths, Weaknesses, Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader title="Strengths" />
              <CardContent>
                <ul className="space-y-2 text-xs text-[#F8FAFC]">
                  {(analysis.strengths || []).map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Weaknesses" />
              <CardContent>
                <ul className="space-y-2 text-xs text-[#F8FAFC]">
                  {(analysis.weaknesses || []).length > 0 ? (
                    analysis.weaknesses.map((w, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-[#94A3B8]">No major structural weaknesses flagged.</li>
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Recommendations" />
              <CardContent>
                <ul className="space-y-2 text-xs text-[#94A3B8]">
                  {(analysis.recommendations || []).map((r, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {r}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {analysis.aiFeedback && (
            <Card>
              <CardHeader title="Optional AI Reviewer Feedback" />
              <CardContent>
                <p className="text-sm text-[#F8FAFC] whitespace-pre-wrap">{analysis.aiFeedback}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
