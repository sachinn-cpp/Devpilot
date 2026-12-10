import React, { useEffect, useState } from 'react';
import { Check, FileSearch, Upload, X } from 'lucide-react';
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

export function JobMatcherPage() {
  const [resumeMode, setResumeMode] = useState('upload');
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [latestResume, setLatestResume] = useState(null);
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [jobRes, resRes] = await Promise.all([
          api.getLatestJobMatch(),
          api.getLatestResume()
        ]);
        if (jobRes.match) setMatch(jobRes.match);
        if (resRes.analysis) setLatestResume(resRes.analysis);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (jobDescription.trim().length < 30) {
      setError('Please enter a job description (at least 30 characters).');
      return;
    }
    if (resumeMode === 'upload' && !file) {
      setError('Please select a PDF resume file.');
      return;
    }
    if (resumeMode === 'paste' && resumeText.trim().length < 50) {
      setError('Please paste at least 50 characters of resume text.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.matchJob({
        file: resumeMode === 'upload' ? file : null,
        resumeText: resumeMode === 'paste' ? resumeText : '',
        useLatestResume: resumeMode === 'latest',
        jobDescription
      });
      setMatch(res.match);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Description Matcher"
        description="Compare your resume against a target job description to uncover skill gaps and prep topics."
      />

      <Card>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'upload', label: 'Upload PDF Resume' },
                { id: 'latest', label: latestResume ? `Use Latest (${latestResume.fileName})` : 'Use Latest Resume', disabled: !latestResume },
                { id: 'paste', label: 'Paste Resume Text' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => setResumeMode(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    resumeMode === opt.id
                      ? 'bg-[#8B5CF6]/15 border-[#8B5CF6] text-[#F8FAFC]'
                      : 'bg-[#0B1020] border-white/10 text-[#94A3B8] hover:text-white disabled:opacity-40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {resumeMode === 'upload' && (
              <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-white/15 bg-[#0B1020]/60 cursor-pointer hover:border-[#8B5CF6]/60">
                <Upload className="h-4 w-4 text-[#8B5CF6]" />
                <span className="text-xs text-[#F8FAFC]">
                  {file ? file.name : 'Select PDF resume file...'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            )}

            {resumeMode === 'paste' && (
              <textarea
                rows={4}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here (minimum 50 characters)..."
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
              />
            )}

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Target Job Description
              </label>
              <textarea
                rows={6}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job title, required skills, and responsibilities..."
                className="w-full rounded-lg bg-[#0B1020] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white transition-colors"
              >
                {submitting ? 'Matching...' : 'Compare Resume & Job Description'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingState message="Loading latest job match..." />
      ) : !match ? (
        <EmptyState
          icon={FileSearch}
          title="No job description comparison yet"
          description="Provide your resume and a target job description above to measure fit and missing skills."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#F8FAFC]">{match.jobTitle}</h2>
                  <p className="text-xs text-[#94A3B8]">Compared against {match.resumeFile}</p>
                </div>
                <ScoreBadge score={match.matchScore} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#94A3B8]">Skill Coverage</span>
                    <span className="text-[#F8FAFC]">{match.coverageBreakdown?.skillCoveragePct ?? 0}%</span>
                  </div>
                  <ProgressBar value={match.coverageBreakdown?.skillCoveragePct ?? 0} />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#94A3B8]">Keyword Coverage</span>
                    <span className="text-[#F8FAFC]">{match.coverageBreakdown?.keywordCoveragePct ?? 0}%</span>
                  </div>
                  <ProgressBar value={match.coverageBreakdown?.keywordCoveragePct ?? 0} color="secondary" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#94A3B8]">Qualification Alignment</span>
                    <span className="text-[#F8FAFC]">{match.coverageBreakdown?.experienceAlignmentPct ?? 0}%</span>
                  </div>
                  <ProgressBar value={match.coverageBreakdown?.experienceAlignmentPct ?? 0} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title={`Matching Skills (${match.matchingSkills?.length || 0})`} />
              <CardContent className="flex flex-wrap gap-1.5">
                {(match.matchingSkills || []).length > 0 ? (
                  match.matchingSkills.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                      <Check className="h-3 w-3" /> {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#94A3B8]">No overlapping skills detected.</span>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader title={`Missing Skills (${match.missingSkills?.length || 0})`} />
              <CardContent className="flex flex-wrap gap-1.5">
                {(match.missingSkills || []).length > 0 ? (
                  match.missingSkills.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-rose-500/10 text-rose-300 border border-rose-500/25">
                      <X className="h-3 w-3" /> {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-emerald-300">All detected JD skills are present in your resume!</span>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Recommendations & Experience Notes" />
              <CardContent className="space-y-3 text-xs text-[#94A3B8]">
                {(match.experienceComparison?.notes || []).map((n, i) => (
                  <p key={`exp-${i}`} className="text-[#F8FAFC]">• {n}</p>
                ))}
                {(match.recommendations || []).map((r, i) => (
                  <p key={`rec-${i}`}>→ {r}</p>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Recommended Preparation Topics" />
              <CardContent className="space-y-2 text-xs text-[#F8FAFC]">
                {(match.prepTopics || []).map((t, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-[#0B1020]/60 border border-white/[0.06]">
                    {t}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
