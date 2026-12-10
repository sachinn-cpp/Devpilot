import React, { useEffect, useState } from 'react';
import { Code2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState, ErrorAlert, LoadingState, PageHeader } from '../components/ui/StateViews.jsx';

const DIFF_COLOR = {
  Easy: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  Medium: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  Hard: 'text-rose-300 bg-rose-500/10 border-rose-500/25'
};

export function DsaTrackerPage() {
  const [problems, setProblems] = useState([]);
  const [difficulties, setDifficulties] = useState(['Easy', 'Medium', 'Hard']);
  const [statuses, setStatuses] = useState(['Todo', 'Attempted', 'Solved', 'Needs Review']);
  const [statusFilter, setStatusFilter] = useState('All');
  const [form, setForm] = useState({
    title: '',
    topic: '',
    difficulty: 'Medium',
    platform: 'LeetCode',
    status: 'Todo',
    problemUrl: '',
    notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProblems = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listDsa();
      setProblems(res.problems || []);
      if (res.difficulties) setDifficulties(res.difficulties);
      if (res.statuses) setStatuses(res.statuses);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProblems();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.topic.trim()) {
      setError('Problem title and topic are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await api.createDsa(form);
      setProblems((prev) => [res.problem, ...prev]);
      setForm({ title: '', topic: '', difficulty: 'Medium', platform: 'LeetCode', status: 'Todo', problemUrl: '', notes: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.updateDsa(id, { status });
      setProblems((prev) => prev.map((p) => (p.id === id ? res.problem : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteDsa(id);
      setProblems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const solvedCount = problems.filter((p) => p.status === 'Solved').length;
  const reviewCount = problems.filter((p) => p.status === 'Needs Review').length;
  const filtered = statusFilter === 'All' ? problems : problems.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA Problem Tracker"
        description="Log algorithms and data structure problems, track spaced-repetition review status, and store approach notes."
      />

      {/* Real Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><div className="text-xs text-[#94A3B8]">Total Logged</div><div className="text-xl font-bold text-[#F8FAFC] mt-1">{problems.length}</div></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="text-xs text-[#94A3B8]">Solved</div><div className="text-xl font-bold text-emerald-400 mt-1">{solvedCount}</div></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="text-xs text-[#94A3B8]">Needs Review</div><div className="text-xl font-bold text-amber-300 mt-1">{reviewCount}</div></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="text-xs text-[#94A3B8]">Hard Solved</div><div className="text-xl font-bold text-[#8B5CF6] mt-1">{problems.filter((p) => p.status === 'Solved' && p.difficulty === 'Hard').length}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader title="Log DSA Problem" />
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Problem Title * (e.g., Two Sum)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <input
              type="text"
              placeholder="Topic * (e.g., Arrays, Graphs, DP)"
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <select
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {difficulties.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="text"
              placeholder="Platform (e.g., LeetCode)"
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <input
              type="url"
              placeholder="Problem URL (optional)"
              value={form.problemUrl}
              onChange={(e) => setForm({ ...form, problemUrl: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <input
              type="text"
              placeholder="Pattern / Complexity Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] text-white"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Adding...' : 'Add Problem'}
            </button>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} onRetry={loadProblems} />

      <div className="flex flex-wrap gap-2">
        {['All', ...statuses].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === s
                ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-[#F8FAFC]'
                : 'bg-[#172033] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading DSA problems..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No DSA problems logged yet"
          description="Log your first data structures or algorithms problem above to track progress."
        />
      ) : (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="pb-2.5 font-medium">Problem</th>
                  <th className="pb-2.5 font-medium">Topic</th>
                  <th className="pb-2.5 font-medium">Difficulty</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Notes</th>
                  <th className="pb-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-medium text-[#F8FAFC]">
                      <div className="flex items-center gap-1.5">
                        <span>{p.title}</span>
                        {p.problemUrl && (
                          <a href={p.problemUrl} target="_blank" rel="noreferrer" className="text-[#22D3EE]">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <span className="text-[10px] text-[#94A3B8]">{p.platform}</span>
                    </td>
                    <td className="py-3 text-[#94A3B8]">{p.topic}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${DIFF_COLOR[p.difficulty] || ''}`}>
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="py-3">
                      <select
                        value={p.status}
                        onChange={(e) => handleStatusChange(p.id, e.target.value)}
                        className="rounded-md px-2 py-1 text-xs border border-white/10 bg-[#0B1020] text-[#F8FAFC]"
                      >
                        {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="py-3 text-[#94A3B8] max-w-[220px] truncate">{p.notes || '—'}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-1.5 rounded text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete problem"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
