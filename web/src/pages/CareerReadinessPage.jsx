import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gauge, RefreshCw } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  ErrorAlert,
  LoadingState,
  PageHeader,
  ProgressBar,
  ScoreBadge
} from '../components/ui/StateViews.jsx';

export function CareerReadinessPage() {
  const [readiness, setReadiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const loadReadiness = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getReadiness();
      setReadiness(res.readiness);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReadiness();
  }, []);

  const handleSaveSnapshot = async () => {
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const res = await api.calculateReadiness();
      setReadiness(res.readiness);
      setSavedMsg(`Snapshot saved to history (#${res.historyId}).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Calculating transparent readiness score..." />;

  const categories = readiness
    ? Object.values(readiness.categoryScores).filter((c) => c.weight > 0)
    : [];

  const radarData = categories.map((c) => ({
    subject: c.label,
    score: c.score,
    fullMark: 100
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Readiness Score"
        description="Transparent weighted composite score derived strictly from verified local evaluations."
        actions={
          <button
            onClick={handleSaveSnapshot}
            disabled={saving}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
            {saving ? 'Saving...' : 'Save Readiness Snapshot'}
          </button>
        }
      />

      <ErrorAlert message={error} onRetry={loadReadiness} />

      {savedMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      {readiness && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader title="Overall Readiness" subtitle="Weighted composite score" />
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6]">
                      <Gauge className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-[#F8FAFC]">
                        {readiness.overallScore}
                        <span className="text-sm font-normal text-[#94A3B8]">/100</span>
                      </div>
                    </div>
                  </div>
                  <ScoreBadge score={readiness.overallScore} />
                </div>
                <ProgressBar value={readiness.overallScore} />
                <p className="text-xs text-[#94A3B8] leading-relaxed">{readiness.methodology}</p>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader title="Category Radar & Weights" subtitle="Unassessed categories score 0 and are never invented" />
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#263147" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <Radar dataKey="score" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.35} />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {categories.map((c) => (
                    <div key={c.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#F8FAFC] font-medium">
                          {c.label} <span className="text-[#94A3B8]">({Math.round(c.weight * 100)}%)</span>
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            c.status === 'assessed'
                              ? 'text-emerald-400'
                              : c.status === 'partial'
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          {c.score}/100 • {c.status.replace('_', ' ')}
                        </span>
                      </div>
                      <ProgressBar value={c.score} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader title="Strongest Areas" />
              <CardContent className="space-y-2 text-xs text-emerald-300">
                {(readiness.strongestAreas || []).map((a, i) => (
                  <div key={i}>✔ {a}</div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader title="Weakest / Unassessed Areas" />
              <CardContent className="space-y-2 text-xs text-amber-300">
                {(readiness.weakestAreas || []).map((a, i) => (
                  <div key={i}>! {a}</div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader title="Recommended Next Actions" />
              <CardContent className="space-y-2 text-xs text-[#94A3B8]">
                {(readiness.nextActions || []).map((a, i) => (
                  <div key={i}>→ {a}</div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
