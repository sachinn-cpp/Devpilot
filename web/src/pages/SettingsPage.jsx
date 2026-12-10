import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, ShieldCheck } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import { ErrorAlert, LoadingState, PageHeader } from '../components/ui/StateViews.jsx';

export function SettingsPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    education: '',
    skillLevel: 'Beginner',
    targetCareer: '',
    preferredTechnologies: '',
    learningHoursPerDay: 2
  });
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [profRes, healthRes] = await Promise.all([api.getProfile(), api.getHealth()]);
        setHealth(healthRes);
        if (profRes.profile) {
          setForm({
            name: profRes.profile.name || '',
            email: profRes.profile.email || '',
            education: profRes.profile.education || '',
            skillLevel: profRes.profile.skillLevel || 'Beginner',
            targetCareer: profRes.profile.targetCareer || '',
            preferredTechnologies: (profRes.profile.preferredTechnologies || []).join(', '),
            learningHoursPerDay: profRes.profile.learningHoursPerDay || 2
          });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      await api.saveProfile({
        ...form,
        learningHoursPerDay: Number(form.learningHoursPerDay)
      });
      setSavedMsg('Developer profile saved to local SQLite database.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading profile and system settings..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Manage your local developer profile and inspect environment/AI provider status."
      />

      <ErrorAlert message={error} />

      {savedMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Local Developer Profile" subtitle="Shared across both the Web Dashboard and DevPilot CLI" />
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Rivera"
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Email (optional)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="alex@example.com"
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Education</label>
                  <input
                    type="text"
                    value={form.education}
                    onChange={(e) => setForm({ ...form, education: e.target.value })}
                    placeholder="B.Tech Computer Science"
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Skill Level</label>
                  <select
                    value={form.skillLevel}
                    onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Target Career</label>
                  <input
                    type="text"
                    value={form.targetCareer}
                    onChange={(e) => setForm({ ...form, targetCareer: e.target.value })}
                    placeholder="Full Stack Developer"
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1">Study Hours / Day</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="14"
                    value={form.learningHoursPerDay}
                    onChange={(e) => setForm({ ...form, learningHoursPerDay: e.target.value })}
                    className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                  Preferred Technologies (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.preferredTechnologies}
                  onChange={(e) => setForm({ ...form, preferredTechnologies: e.target.value })}
                  placeholder="JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker"
                  className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Environment & AI Status" subtitle="API keys remain in .env on the backend" />
          <CardContent className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-[#0B1020] border border-white/[0.06] space-y-1.5">
              <div className="flex items-center gap-2 text-[#F8FAFC] font-medium">
                <ShieldCheck className="h-4 w-4 text-[#22D3EE]" />
                <span>Backend API: {health?.status === 'ok' ? 'Connected' : 'Unknown'}</span>
              </div>
              <div className="text-[#94A3B8]">Version: {health?.version || '1.0.0'}</div>
              <div className="text-[#94A3B8]">
                Optional AI:{' '}
                {health?.ai?.configured
                  ? `Configured (${health.ai.availableProviders.join(', ')})`
                  : 'Not configured (offline rule-based active)'}
              </div>
            </div>

            <div className="space-y-1.5 text-[#94A3B8]">
              <div className="font-medium text-[#F8FAFC]">How to configure optional AI</div>
              <p>1. Copy <code className="text-[#22D3EE]">.env.example</code> to <code className="text-[#22D3EE]">.env</code> in the project root.</p>
              <p>2. Set <code className="text-[#22D3EE]">GEMINI_API_KEY</code> or <code className="text-[#22D3EE]">OPENAI_API_KEY</code>.</p>
              <p>3. Restart the backend API server (<code className="text-[#22D3EE]">npm run server</code>).</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
