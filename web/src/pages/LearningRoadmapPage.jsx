import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Map as MapIcon } from 'lucide-react';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  ProgressBar
} from '../components/ui/StateViews.jsx';

export function LearningRoadmapPage() {
  const [domains, setDomains] = useState([]);
  const [domain, setDomain] = useState('Full Stack Development');
  const [skillLevel, setSkillLevel] = useState('Beginner');
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [careerGoal, setCareerGoal] = useState('');
  const [roadmap, setRoadmap] = useState(null);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [domRes, latestRes, profRes] = await Promise.all([
          api.getRoadmapDomains(),
          api.getLatestRoadmap(),
          api.getProfile()
        ]);
        setDomains(domRes.domains || []);
        if (latestRes.roadmap) {
          setRoadmap(latestRes.roadmap);
          setProgress(latestRes.progress || []);
        }
        if (profRes.profile) {
          setSkillLevel(profRes.profile.skillLevel || 'Beginner');
          setHoursPerDay(profRes.profile.learningHoursPerDay || 2);
          if (profRes.profile.targetCareer) setCareerGoal(profRes.profile.targetCareer);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const res = await api.generateRoadmap({
        domain,
        skillLevel,
        hoursPerDay: Number(hoursPerDay),
        careerGoal
      });
      setRoadmap(res.roadmap);
      setProgress(res.progress || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (item) => {
    try {
      const res = await api.toggleRoadmapTask(item.id, !item.completed);
      setProgress((prev) => prev.map((p) => (p.id === item.id ? res.item : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const completedCount = progress.filter((p) => p.completed).length;
  const pct = progress.length > 0 ? Math.round((completedCount / progress.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized Learning Roadmap"
        description="Generate a 3-phase curriculum across 18 technology domains with trackable milestones."
      />

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Domain (18 supported)</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.name}>{d.index}. {d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Skill Level</label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Hours / Day</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="14"
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(e.target.value)}
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white transition-colors"
            >
              {generating ? 'Generating...' : 'Generate Roadmap'}
            </button>

            <div className="md:col-span-2 lg:col-span-5">
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Career Goal (optional)</label>
              <input
                type="text"
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
                placeholder="e.g., Land a Backend Engineer internship or junior role"
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingState message="Loading active roadmap..." />
      ) : !roadmap ? (
        <EmptyState
          icon={MapIcon}
          title="No learning roadmap generated yet"
          description="Select a domain, skill level, and study pace above to generate your 3-phase roadmap."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#F8FAFC]">{roadmap.domain}</h2>
                  <p className="text-xs text-[#94A3B8]">
                    {roadmap.skillLevel} • {roadmap.hoursPerDay} hrs/day • Goal: {roadmap.careerGoal} • Estimated ~{roadmap.estimatedTotalWeeks} weeks
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#22D3EE]">
                  {completedCount}/{progress.length} tasks ({pct}%)
                </span>
              </div>
              <ProgressBar value={pct} color="secondary" />
              <p className="text-[11px] text-[#94A3B8]">
                Note: Durations are realistic estimates based on typical study pace and daily hours.
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(roadmap.phases || []).map((phase, phaseIdx) => {
              const phaseTasks = progress.filter((p) => p.phaseIndex === phaseIdx);
              return (
                <Card key={phaseIdx} className="flex flex-col">
                  <CardHeader title={phase.title} subtitle={phase.estimateLabel} />
                  <CardContent className="space-y-4 flex-1 text-xs">
                    {phaseTasks.length > 0 ? (
                      <div>
                        <div className="font-semibold text-[#94A3B8] uppercase tracking-wider text-[10px] mb-2">
                          Interactive Checklist (Topics & Projects)
                        </div>
                        <div className="space-y-1.5">
                          {phaseTasks.map((task) => (
                            <button
                              key={task.id}
                              onClick={() => handleToggle(task)}
                              className="w-full flex items-start gap-2 p-2 rounded-lg bg-[#0B1020]/60 border border-white/[0.06] hover:border-[#8B5CF6]/40 text-left"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="h-4 w-4 text-[#94A3B8] shrink-0 mt-0.5" />
                              )}
                              <span className={task.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'}>
                                {task.itemText}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-semibold text-[#94A3B8] mb-1">Topics</div>
                        <ul className="space-y-1 text-[#F8FAFC]">
                          {(phase.topics || []).map((t, i) => <li key={i}>• {t}</li>)}
                        </ul>
                      </div>
                    )}

                    <div>
                      <div className="font-semibold text-[#94A3B8] uppercase tracking-wider text-[10px] mb-1.5">
                        Practical Exercises
                      </div>
                      <ul className="space-y-1 text-[#94A3B8]">
                        {(phase.exercises || []).map((ex, i) => <li key={i}>▸ {ex}</li>)}
                      </ul>
                    </div>

                    <div>
                      <div className="font-semibold text-[#94A3B8] uppercase tracking-wider text-[10px] mb-1.5">
                        Milestones
                      </div>
                      <ul className="space-y-1 text-[#22D3EE]">
                        {(phase.milestones || []).map((m, i) => <li key={i}>✔ {m}</li>)}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
