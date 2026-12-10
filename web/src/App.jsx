import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage.jsx';
import { JobMatcherPage } from './pages/JobMatcherPage.jsx';
import { GitHubAuditorPage } from './pages/GitHubAuditorPage.jsx';
import { CareerReadinessPage } from './pages/CareerReadinessPage.jsx';
import { LearningRoadmapPage } from './pages/LearningRoadmapPage.jsx';
import { MockInterviewPage } from './pages/MockInterviewPage.jsx';
import { CareerCoachPage } from './pages/CareerCoachPage.jsx';
import { JobTrackerPage } from './pages/JobTrackerPage.jsx';
import { DsaTrackerPage } from './pages/DsaTrackerPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/resume" element={<ResumeAnalyzerPage />} />
          <Route path="/job-matcher" element={<JobMatcherPage />} />
          <Route path="/github" element={<GitHubAuditorPage />} />
          <Route path="/readiness" element={<CareerReadinessPage />} />
          <Route path="/roadmap" element={<LearningRoadmapPage />} />
          <Route path="/interview" element={<MockInterviewPage />} />
          <Route path="/coach" element={<CareerCoachPage />} />
          <Route path="/jobs" element={<JobTrackerPage />} />
          <Route path="/dsa" element={<DsaTrackerPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
