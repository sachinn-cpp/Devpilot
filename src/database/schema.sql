-- DevPilot SQLite Database Schema

CREATE TABLE IF NOT EXISTS schema_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  email TEXT DEFAULT '',
  education TEXT DEFAULT '',
  skill_level TEXT NOT NULL DEFAULT 'Beginner',
  target_career TEXT DEFAULT '',
  preferred_technologies TEXT NOT NULL DEFAULT '[]',
  learning_hours_per_day REAL NOT NULL DEFAULT 2,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS resume_analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  overall_score REAL NOT NULL,
  extracted_data TEXT NOT NULL,
  section_scores TEXT NOT NULL,
  strengths TEXT NOT NULL,
  weaknesses TEXT NOT NULL,
  missing_keywords TEXT NOT NULL,
  recommendations TEXT NOT NULL,
  ai_enhanced INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS job_matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resume_analysis_id INTEGER,
  resume_file TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_source TEXT NOT NULL,
  match_score REAL NOT NULL,
  matching_skills TEXT NOT NULL,
  missing_skills TEXT NOT NULL,
  important_keywords TEXT NOT NULL,
  experience_comparison TEXT NOT NULL,
  relevant_projects TEXT NOT NULL,
  recommendations TEXT NOT NULL,
  prep_topics TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (resume_analysis_id) REFERENCES resume_analyses(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS github_audits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  portfolio_score REAL NOT NULL,
  public_repos_count INTEGER NOT NULL DEFAULT 0,
  languages TEXT NOT NULL,
  strengths TEXT NOT NULL,
  weaknesses TEXT NOT NULL,
  repo_observations TEXT NOT NULL,
  suggestions TEXT NOT NULL,
  raw_summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS readiness_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  overall_score REAL NOT NULL,
  category_scores TEXT NOT NULL,
  weights_used TEXT NOT NULL,
  strongest_areas TEXT NOT NULL,
  weakest_areas TEXT NOT NULL,
  next_actions TEXT NOT NULL,
  methodology TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learning_roadmaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT NOT NULL,
  skill_level TEXT NOT NULL,
  hours_per_day REAL NOT NULL,
  career_goal TEXT NOT NULL,
  estimated_total_weeks INTEGER NOT NULL,
  phases TEXT NOT NULL,
  next_steps TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  question_count INTEGER NOT NULL,
  evaluation_mode TEXT NOT NULL,
  overall_score REAL NOT NULL,
  qa_results TEXT NOT NULL,
  areas_to_revise TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analysis_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_type TEXT NOT NULL,
  reference_id INTEGER,
  title TEXT NOT NULL,
  score REAL,
  summary TEXT NOT NULL,
  report_html_path TEXT DEFAULT '',
  report_md_path TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_history_type_created ON analysis_history (analysis_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_history_created ON analysis_history (created_at DESC);


-- Web Dashboard Trackers & Checklist Progress (Migration 002)

CREATE TABLE IF NOT EXISTS job_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Saved',
  location TEXT DEFAULT '',
  job_url TEXT DEFAULT '',
  salary_range TEXT DEFAULT '',
  applied_date TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dsa_problems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Medium',
  platform TEXT DEFAULT 'LeetCode',
  status TEXT NOT NULL DEFAULT 'Todo',
  problem_url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  solved_at TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS roadmap_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  roadmap_id INTEGER NOT NULL,
  phase_index INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  item_text TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (roadmap_id) REFERENCES learning_roadmaps(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON job_applications (status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_dsa_status ON dsa_problems (status, difficulty);
CREATE INDEX IF NOT EXISTS idx_roadmap_progress ON roadmap_progress (roadmap_id, phase_index);
