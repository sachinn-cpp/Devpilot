async function request(path, options = {}) {
  const res = await fetch(path, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboard: () => request('/api/dashboard'),
  search: (q) => request(`/api/search?q=${encodeURIComponent(q)}`),

  getProfile: () => request('/api/profile'),
  saveProfile: (payload) =>
    request('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),

  getLatestResume: () => request('/api/resume/latest'),
  analyzeResume: (file, allowAI = false) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('allowAI', String(allowAI));
    return request('/api/resume/analyze', { method: 'POST', body: formData });
  },

  getLatestJobMatch: () => request('/api/job-match/latest'),
  matchJob: ({ file = null, resumeText = '', useLatestResume = false, jobDescription }) => {
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (resumeText) formData.append('resumeText', resumeText);
    if (useLatestResume) formData.append('useLatestResume', 'true');
    formData.append('jobDescription', jobDescription);
    return request('/api/job-match', { method: 'POST', body: formData });
  },

  getLatestGitHub: () => request('/api/github/latest'),
  auditGitHub: (username) =>
    request('/api/github/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    }),

  getReadiness: () => request('/api/readiness'),
  calculateReadiness: () =>
    request('/api/readiness/calculate', { method: 'POST' }),

  getRoadmapDomains: () => request('/api/roadmap/domains'),
  getLatestRoadmap: () => request('/api/roadmap/latest'),
  generateRoadmap: (payload) =>
    request('/api/roadmap/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  toggleRoadmapTask: (id, completed) =>
    request(`/api/roadmap/progress/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed })
    }),

  getInterviewMeta: () => request('/api/interview/domains'),
  startInterview: (payload) =>
    request('/api/interview/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  evaluateInterviewAnswer: (payload) =>
    request('/api/interview/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  completeInterview: (payload) =>
    request('/api/interview/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),

  getCoachTopics: () => request('/api/coach/topics'),
  askCoach: (payload) =>
    request('/api/coach/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),

  listJobs: () => request('/api/jobs'),
  createJob: (payload) =>
    request('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  updateJob: (id, payload) =>
    request(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  deleteJob: (id) => request(`/api/jobs/${id}`, { method: 'DELETE' }),

  listDsa: () => request('/api/dsa'),
  createDsa: (payload) =>
    request('/api/dsa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  updateDsa: (id, payload) =>
    request(`/api/dsa/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }),
  deleteDsa: (id) => request(`/api/dsa/${id}`, { method: 'DELETE' }),

  listReports: () => request('/api/reports'),
  generateReports: (format = 'both') =>
    request('/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format })
    }),
  getHistory: (type = '') =>
    request(`/api/history${type ? `?type=${encodeURIComponent(type)}` : ''}`)
};
