import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, GitBranch, XCircle } from 'lucide-react';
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

export function GitHubAuditorPage() {
  const [username, setUsername] = useState('');
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getLatestGitHub();
        if (res.audit) {
          setAudit(res.audit);
          setUsername(res.audit.username);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleAudit = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Enter a GitHub username or profile URL.');
      return;
    }
    setAuditing(true);
    setError('');
    try {
      const res = await api.auditGitHub(username.trim());
      setAudit(res.audit);
    } catch (err) {
      setError(err.message);
    } finally {
      setAuditing(false);
    }
  };

  const languageData = audit?.languages
    ? Object.entries(audit.languages).map(([name, count]) => ({ name, count }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="GitHub Portfolio Auditor"
        description="Inspect public repositories, README quality, language diversity, and portfolio organization via GitHub REST API."
      />

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleAudit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="GitHub username or URL (e.g., octocat or https://github.com/octocat)"
              className="flex-1 rounded-lg bg-[#0B1020] border border-white/10 px-3.5 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
            />
            <button
              type="submit"
              disabled={auditing}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white transition-colors shrink-0"
            >
              {auditing ? 'Auditing Public Profile...' : 'Audit GitHub'}
            </button>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingState message="Checking stored GitHub audits..." />
      ) : !audit ? (
        <EmptyState
          icon={GitBranch}
          title="No GitHub audit yet"
          description="Enter a public GitHub username above. Private repositories are never accessed or inferred."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <a
                    href={audit.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-lg font-semibold text-[#F8FAFC] hover:text-[#22D3EE] inline-flex items-center gap-1.5"
                  >
                    @{audit.username}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <ScoreBadge score={audit.portfolioScore} />
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {audit.publicReposCount} public repositories • {audit.rawSummary?.followers ?? 0} followers • {audit.rawSummary?.active90Days ?? 0} active in last 90 days
                </p>
              </div>
              <p className="text-[11px] text-[#94A3B8] max-w-md border-l border-white/10 pl-3">
                Only publicly accessible GitHub profile and repository data was analyzed. Private repositories are never inspected.
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Language Distribution" subtitle="Across inspected public repositories" />
              <CardContent>
                {languageData.length > 0 ? (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={languageData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }} />
                        <Bar dataKey="count" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-[#94A3B8]">No programming languages reported by GitHub API.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Strengths & Improvements" />
              <CardContent className="space-y-4">
                <div className="space-y-1.5 text-xs">
                  {(audit.strengths || []).map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-[#F8FAFC]">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                  {(audit.weaknesses || []).map((w, i) => (
                    <div key={i} className="flex items-start gap-2 text-[#F8FAFC]">
                      <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
                {audit.suggestions?.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.06] space-y-1 text-xs text-[#94A3B8]">
                    <div className="font-medium text-[#F8FAFC]">Actionable Suggestions</div>
                    {audit.suggestions.map((sg, i) => (
                      <p key={i}>• {sg}</p>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader title="Repository-Level Observations" subtitle="Top original public repositories" />
            <CardContent>
              {(audit.repoObservations || []).length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                        <th className="pb-2.5 font-medium">Repository</th>
                        <th className="pb-2.5 font-medium">Language</th>
                        <th className="pb-2.5 font-medium">Stars</th>
                        <th className="pb-2.5 font-medium">README</th>
                        <th className="pb-2.5 font-medium">Observations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {audit.repoObservations.map((repo) => (
                        <tr key={repo.name}>
                          <td className="py-2.5 font-medium text-[#F8FAFC]">
                            <a href={repo.url} target="_blank" rel="noreferrer" className="hover:text-[#22D3EE]">
                              {repo.name}
                            </a>
                          </td>
                          <td className="py-2.5 text-[#94A3B8]">{repo.language}</td>
                          <td className="py-2.5 text-[#94A3B8]">{repo.stars}</td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 rounded bg-[#0B1020] border border-white/10 text-[#F8FAFC]">
                              {repo.readmeStatus}
                            </span>
                          </td>
                          <td className="py-2.5 text-[#94A3B8]">{(repo.observations || []).join('; ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8]">No original public repositories available to inspect.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
