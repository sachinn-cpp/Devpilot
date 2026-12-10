import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Circle,
  FileText,
  FolderGit2,
  Gauge,
  GitBranch,
  GraduationCap,
  History
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { api } from '../api/client.js';
import { Card, CardContent, CardHeader } from '../components/ui/Card.jsx';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  ProgressBar,
  ScoreBadge
} from '../components/ui/StateViews.jsx';

export function OverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleToggleTask = async (task) => {
    try {
      await api.toggleRoadmapTask(task.id, !task.completed);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading developer career workspace..." />;

  const readiness = data?.readiness;
  const resume = data?.resume;
  const github = data?.github;
  const projectsAnalyzed = data?.projectsAnalyzed;
  const jobTracker = data?.jobTracker;
  const roadmap = data?.roadmap;
  const roadmapProgress = data?.roadmapProgress;
  const recentActivities = data?.recentActivities || [];

  const readinessChartData = readiness
    ? Object.values(readiness.categoryScores)
        .filter((c) => c.weight > 0)
        .map((c) => ({ name: c.label.replace(' ', '\n'), score: c.score, label: c.label }))
    : [];

  const githubLanguageData = github?.languages
    ? Object.entries(github.languages).map(([lang, count]) => ({ lang, count }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Career Overview"
        description={
          data?.profile?.name
            ? `Welcome back, ${data.profile.name}${data.profile.targetCareer ? ` — Target: ${data.profile.targetCareer}` : ''}`
            : 'Real-time summary of your local assessments, portfolio, and career progress.'
        }
        actions={
          <Link
            to="/reports"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] text-white transition-colors"
          >
            Export Report
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <ErrorAlert message={error} onRetry={loadDashboard} />

      {/* Top KPI Row (Strictly real data or explicit empty indicators) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Career Readiness */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">Career Readiness</span>
              <Gauge className="h-4 w-4 text-[#8B5CF6]" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#F8FAFC]">
                {readiness ? `${readiness.overallScore}/100` : '—'}
              </span>
              <Link to="/readiness" className="text-xs text-[#22D3EE] hover:underline">
                View breakdown
              </Link>
            </div>
            <div className="mt-3">
              <ProgressBar value={readiness?.overallScore || 0} />
            </div>
          </CardContent>
        </Card>

        {/* Resume ATS Summary */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">Resume ATS Score</span>
              <FileText className="h-4 w-4 text-[#22D3EE]" />
            </div>
            {resume ? (
              <>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#F8FAFC]">{resume.overallScore}/100</span>
                  <span className="text-xs text-[#94A3B8] truncate max-w-[120px]">{resume.fileName}</span>
                </div>
                <p className="text-xs text-[#94A3B8] mt-2">
                  {resume.extractedData?.skills?.length || 0} skills detected
                </p>
              </>
            ) : (
              <div className="mt-2">
                <p className="text-sm font-medium text-[#94A3B8]">Not analyzed yet</p>
                <Link to="/resume" className="inline-block text-xs text-[#8B5CF6] hover:underline mt-1">
                  Upload PDF resume →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Projects Analysed */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">Projects Analysed</span>
              <FolderGit2 className="h-4 w-4 text-[#8B5CF6]" />
            </div>
            {projectsAnalyzed ? (
              <>
                <div className="mt-2 text-2xl font-bold text-[#F8FAFC]">
                  {projectsAnalyzed.total}
                </div>
                <p className="text-xs text-[#94A3B8] mt-2">
                  {projectsAnalyzed.fromResume} in resume • {projectsAnalyzed.fromGitHub} public GitHub repos
                </p>
              </>
            ) : (
              <div className="mt-2">
                <p className="text-sm font-medium text-[#94A3B8]">No projects inspected</p>
                <Link to="/github" className="inline-block text-xs text-[#22D3EE] hover:underline mt-1">
                  Audit GitHub portfolio →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Job Applications */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">Job Applications</span>
              <Briefcase className="h-4 w-4 text-[#22D3EE]" />
            </div>
            {jobTracker && jobTracker.total > 0 ? (
              <>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#F8FAFC]">{jobTracker.total}</span>
                  <Link to="/jobs" className="text-xs text-[#22D3EE] hover:underline">
                    Manage pipeline
                  </Link>
                </div>
                <p className="text-xs text-[#94A3B8] mt-2">
                  {jobTracker.byStatus.Applied} Applied • {jobTracker.byStatus.Interviewing} Interviewing • {jobTracker.byStatus.Offer} Offer
                </p>
              </>
            ) : (
              <div className="mt-2">
                <p className="text-sm font-medium text-[#94A3B8]">No applications tracked</p>
                <Link to="/jobs" className="inline-block text-xs text-[#8B5CF6] hover:underline mt-1">
                  Add first application →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row: Readiness Breakdown + GitHub Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Career Readiness Breakdown"
            subtitle="Verified scores across local assessments (missing areas score 0)"
            action={
              <Link to="/readiness" className="text-xs text-[#8B5CF6] hover:underline">
                Details
              </Link>
            }
          />
          <CardContent>
            {readinessChartData.some((d) => d.score > 0) ? (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={readinessChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                    />
                    <Bar dataKey="score" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={Gauge}
                title="No assessments recorded yet"
                description="Analyze your resume or audit your GitHub profile to populate real category scores."
                action={
                  <Link
                    to="/resume"
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
                  >
                    Start Resume Analysis
                  </Link>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="GitHub Portfolio Overview"
            subtitle={github ? `@${github.username} — ${github.publicReposCount} public repos` : 'Public repositories & language footprint'}
            action={
              github ? <ScoreBadge score={github.portfolioScore} /> : null
            }
          />
          <CardContent>
            {github ? (
              githubLanguageData.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={githubLanguageData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis dataKey="lang" type="category" tick={{ fill: '#F8FAFC', fontSize: 11 }} width={85} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '8px', color: '#F8FAFC', fontSize: '12px' }}
                        />
                        <Bar dataKey="count" fill="#22D3EE" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#94A3B8] border-t border-white/[0.06] pt-3">
                    <span>{github.originalReposCount} original repos • {github.forkedReposCount} forks</span>
                    <Link to="/github" className="text-[#22D3EE] hover:underline">
                      View full audit →
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8]">
                  Profile @{github.username} audited ({github.portfolioScore}/100), no primary languages detected across public repositories.
                </p>
              )
            ) : (
              <EmptyState
                icon={GitBranch}
                title="No GitHub audit yet"
                description="Inspect your public GitHub repositories, READMEs, and recent activity."
                action={
                  <Link
                    to="/github"
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111827] border border-white/10 text-[#F8FAFC] hover:border-[#22D3EE]/50"
                  >
                    Audit GitHub Profile
                  </Link>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Learning Progress & Upcoming Tasks + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Learning Progress & Upcoming Tasks */}
        <Card>
          <CardHeader
            title="Learning Progress & Upcoming Tasks"
            subtitle={
              roadmap
                ? `${roadmap.domain} (${roadmap.skillLevel}) — ${roadmapProgress.completed}/${roadmapProgress.total} completed`
                : 'Generate a personalized 3-phase roadmap to track learning tasks'
            }
            action={
              roadmapProgress?.percent !== null ? (
                <span className="text-xs font-semibold text-[#22D3EE]">
                  {roadmapProgress.percent}%
                </span>
              ) : null
            }
          />
          <CardContent>
            {roadmap ? (
              <div className="space-y-4">
                <ProgressBar value={roadmapProgress.percent || 0} color="secondary" />
                {roadmapProgress.upcomingTasks.length > 0 ? (
                  <div className="space-y-2">
                    {roadmapProgress.upcomingTasks.map((task) => (
                      <button
                        key={task.id}
                        onClick={() => handleToggleTask(task)}
                        className="w-full flex items-start gap-2.5 p-2.5 rounded-lg bg-[#0B1020]/60 border border-white/[0.06] hover:border-[#8B5CF6]/40 text-left transition-colors"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4 w-4 text-[#94A3B8] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs text-[#F8FAFC]">{task.itemText}</div>
                          <div className="text-[11px] text-[#94A3B8] mt-0.5">
                            Phase {task.phaseIndex + 1} • {task.itemType}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-300">
                    All tracked roadmap items for {roadmap.domain} are completed!
                  </p>
                )}
                <Link to="/roadmap" className="inline-block text-xs text-[#8B5CF6] hover:underline">
                  Open full roadmap →
                </Link>
              </div>
            ) : (
              <EmptyState
                icon={GraduationCap}
                title="No active learning roadmap"
                description="Choose from 18 developer domains to generate a 3-phase roadmap with trackable tasks."
                action={
                  <Link
                    to="/roadmap"
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
                  >
                    Create Learning Roadmap
                  </Link>
                }
              />
            )}
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader
            title="Recent Activities"
            subtitle="Chronological analyses stored in your local SQLite database"
            action={
              <Link to="/reports" className="text-xs text-[#94A3B8] hover:text-white">
                View all
              </Link>
            }
          />
          <CardContent>
            {recentActivities.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
                {recentActivities.slice(0, 6).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#F8FAFC] truncate">{item.title}</div>
                      <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">{item.summary}</div>
                      <div className="text-[10px] text-[#94A3B8]/70 mt-0.5">{item.created_at}</div>
                    </div>
                    {item.score !== null && item.score !== undefined && (
                      <ScoreBadge score={item.score} />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={History}
                title="No recorded activity yet"
                description="Run any analyzer, roadmap generator, or mock interview to build your career timeline."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
