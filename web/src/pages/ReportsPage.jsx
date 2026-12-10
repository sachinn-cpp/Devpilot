import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileBarChart2, FilePlus2 } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  ScoreBadge
} from '../components/ui/StateViews.jsx';

export function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [history, setHistory] = useState([]);
  const [format, setFormat] = useState('both');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, histRes] = await Promise.all([api.listReports(), api.getHistory()]);
      setReports(repRes.reports || []);
      setHistory(histRes.entries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setSuccessMsg('');
    setError('');
    try {
      const res = await api.generateReports(format);
      const created = [res.htmlFile, res.mdFile].filter(Boolean).join(', ');
      setSuccessMsg(`Generated report(s): ${created}`);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Reports & Analysis History"
        description="Export polished HTML and Markdown reports from your stored SQLite assessments."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="rounded-lg bg-[#111827] border border-white/10 px-3 py-2 text-xs text-[#F8FAFC]"
            >
              <option value="both">HTML + Markdown</option>
              <option value="html">HTML Only</option>
              <option value="md">Markdown Only</option>
            </select>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        }
      />

      <ErrorAlert message={error} onRetry={loadData} />

      {successMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {successMsg}
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading saved reports and history..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title={`Generated Reports (${reports.length})`} subtitle="Stored inside reports/" />
            <CardContent>
              {reports.length === 0 ? (
                <EmptyState
                  icon={FileBarChart2}
                  title="No exported reports yet"
                  description="Click Generate Report above to export your profile and assessments."
                />
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {reports.map((rep) => (
                    <div key={rep.name} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F8FAFC] truncate">{rep.name}</div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {rep.format.toUpperCase()} • {(rep.sizeBytes / 1024).toFixed(1)} KB • {rep.createdAt.slice(0, 19).replace('T', ' ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {rep.format === 'html' && (
                          <a
                            href={`/api/reports/download/${encodeURIComponent(rep.name)}?preview=1`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-[#0B1020] border border-white/10 text-[#22D3EE] hover:border-[#22D3EE]/50"
                          >
                            <ExternalLink className="h-3 w-3" /> Preview
                          </a>
                        )}
                        <a
                          href={`/api/reports/download/${encodeURIComponent(rep.name)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-[#0B1020] border border-white/10 text-[#F8FAFC] hover:border-[#8B5CF6]/50"
                        >
                          <Download className="h-3 w-3" /> Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title={`Analysis History (${history.length})`} subtitle="All evaluations saved in SQLite" />
            <CardContent>
              {history.length === 0 ? (
                <EmptyState
                  icon={FileBarChart2}
                  title="No analysis history yet"
                  description="Run Resume Analyzer, Job Matcher, GitHub Auditor, or Mock Interview to build history."
                />
              ) : (
                <div className="divide-y divide-white/[0.06] max-h-[460px] overflow-y-auto pr-1">
                  {history.map((h) => (
                    <div key={h.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F8FAFC]">
                          <span className="text-[#8B5CF6] uppercase mr-1.5">[{h.analysis_type}]</span>
                          {h.title}
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5">{h.summary}</div>
                        <div className="text-[10px] text-[#94A3B8]/70 mt-0.5">{h.created_at}</div>
                      </div>
                      {h.score !== null && h.score !== undefined && <ScoreBadge score={h.score} />}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
