import fs from 'node:fs';
import path from 'node:path';
import { getPaths } from '../config/settings.js';
import { DatabaseError } from '../utils/errors.js';
import { migration001 } from './migrations/001_initial.js';
import { migration002 } from './migrations/002_web_trackers.js';

const MIGRATIONS = [migration001, migration002];

let DatabaseSyncClass = null;
let singletonDb = null;
let singletonPath = null;

/**
 * Load node:sqlite while suppressing only the noisy ExperimentalWarning for SQLite.
 */
export async function loadDatabaseSync() {
  if (DatabaseSyncClass) return DatabaseSyncClass;

  const originalEmitWarning = process.emitWarning;
  process.emitWarning = (warning, ...args) => {
    const msg = typeof warning === 'string' ? warning : warning?.message || '';
    if (msg.includes('SQLite is an experimental feature')) {
      return;
    }
    return originalEmitWarning.call(process, warning, ...args);
  };

  try {
    const sqlite = await import('node:sqlite');
    DatabaseSyncClass = sqlite.DatabaseSync;
    return DatabaseSyncClass;
  } finally {
    process.emitWarning = originalEmitWarning;
  }
}

function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const appliedStmt = db.prepare('SELECT name FROM schema_migrations');
  const appliedRows = appliedStmt.all();
  const appliedSet = new Set(appliedRows.map((r) => r.name));

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (name) VALUES (?)'
  );

  for (const migration of MIGRATIONS) {
    if (!appliedSet.has(migration.name)) {
      db.exec('BEGIN TRANSACTION');
      try {
        migration.up(db);
        insertMigration.run(migration.name);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw new DatabaseError(
          `Database migration "${migration.name}" failed: ${err.message}`,
          err
        );
      }
    }
  }
}

/**
 * Open and initialize a SQLite database connection (supports ':memory:' or file paths).
 */
export async function openDatabase(customDbPath = null) {
  const DatabaseSync = await loadDatabaseSync();
  const dbPath = customDbPath || getPaths().dbPath;
  let db = null;

  try {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }

    db = new DatabaseSync(dbPath);
    db.exec('PRAGMA foreign_keys = ON;');
    if (dbPath !== ':memory:') {
      db.exec('PRAGMA journal_mode = WAL;');
    }
    runMigrations(db);
    return db;
  } catch (err) {
    if (db) {
      try {
        db.close();
      } catch {
        // Ignore cleanup failure when openDatabase fails
      }
    }
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError(`Failed to initialize SQLite database at "${dbPath}": ${err.message}`, err);
  }
}

/**
 * Get shared database instance for CLI operations.
 */
export async function getDatabase() {
  const targetPath = getPaths().dbPath;
  if (singletonDb && singletonPath === targetPath) {
    return singletonDb;
  }
  if (singletonDb) {
    try {
      singletonDb.close();
    } catch {
      // Ignore close error on re-init
    }
  }
  singletonDb = await openDatabase(targetPath);
  singletonPath = targetPath;
  return singletonDb;
}

export function closeDatabase() {
  if (singletonDb) {
    try {
      singletonDb.close();
    } finally {
      singletonDb = null;
      singletonPath = null;
    }
  }
}
