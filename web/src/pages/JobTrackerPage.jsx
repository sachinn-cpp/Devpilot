import React, { useEffect, useState } from 'react';
import { Briefcase, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState, ErrorAlert, LoadingState, PageHeader } from '../components/ui/StateViews.jsx';

const STATUS_BADGE = {
  Saved: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  Applied: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30',
  Interviewing: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/30',
  Offer: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export function JobTrackerPage() {
  const [jobs, setJobs] = useState([]);
  const [statuses, setStatuses] = useState(['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected']);
  const [filter, setFilter] = useState('All');
  const [form, setForm] = useState({
    company: '',
    role: '',
    status: 'Saved',
    location: '',
    jobUrl: '',
    appliedDate: '',
    notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listJobs();
      setJobs(res.jobs || []);
      if (res.statuses) setStatuses(res.statuses);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await api.createJob(form);
      setJobs((prev) => [res.job, ...prev]);
      setForm({ company: '', role: '', status: 'Saved', location: '', jobUrl: '', appliedDate: '', notes: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.updateJob(id, { status });
      setJobs((prev) => prev.map((j) => (j.id === id ? res.job : j)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = filter === 'All' ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Application Tracker"
        description="Track target roles, application statuses, links, and interview notes locally in SQLite."
      />

      <Card>
        <CardHeader title="Add Job Application" />
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Company *"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <input
              type="text"
              placeholder="Role *"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="text"
              placeholder="Location (optional)"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <input
              type="url"
              placeholder="Job URL (optional)"
              value={form.jobUrl}
              onChange={(e) => setForm({ ...form, jobUrl: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <input
              type="date"
              value={form.appliedDate}
              onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
            />
            <input
              type="text"
              placeholder="Notes (optional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8]"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] text-white"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Adding...' : 'Add Application'}
            </button>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} onRetry={loadJobs} />

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['All', ...statuses].map((s) => {
          const count = s === 'All' ? jobs.length : jobs.filter((j) => j.status === s).length;
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filter === s
                  ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-[#F8FAFC]'
                  : 'bg-[#172033] border-white/10 text-[#94A3B8] hover:text-white'
              }`}
            >
              {s} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingState message="Loading job applications..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job applications in this view"
          description="Add a job application above to start tracking your pipeline."
        />
      ) : (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="pb-2.5 font-medium">Company</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium">Location</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Applied</th>
                  <th className="pb-2.5 font-medium">Notes</th>
                  <th className="pb-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.map((job) => (
                  <tr key={job.id}>
                    <td className="py-3 font-medium text-[#F8FAFC]">{job.company}</td>
                    <td className="py-3 text-[#F8FAFC]">
                      <div className="flex items-center gap-1.5">
                        <span>{job.role}</span>
                        {job.jobUrl && (
                          <a href={job.jobUrl} target="_blank" rel="noreferrer" className="text-[#22D3EE]">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-[#94A3B8]">{job.location || '—'}</td>
                    <td className="py-3">
                      <select
                        value={job.status}
                        onChange={(e) => handleStatusChange(job.id, e.target.value)}
                        className={`rounded-md px-2 py-1 text-xs border bg-[#0B1020] ${STATUS_BADGE[job.status] || ''}`}
                      >
                        {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="py-3 text-[#94A3B8]">{job.appliedDate || '—'}</td>
                    <td className="py-3 text-[#94A3B8] max-w-[200px] truncate">{job.notes || '—'}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDelete(job.id)}
                        className="p-1.5 rounded text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete application"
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
