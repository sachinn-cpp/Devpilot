export const migration002 = {
  name: '002_web_trackers_and_roadmap_progress',
  up(db) {
    db.exec(`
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
    `);
  }
};
