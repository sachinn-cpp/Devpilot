import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = import.meta?.url
  ? fileURLToPath(import.meta.url)
  : process.execPath;
const __dirname = path.dirname(__filename);

/**
 * Determine application base directory for data, reports, and .env lookup.
 * When packaged as a standalone executable (Node SEA), base dir is the directory
 * containing the executable unless DEVPILOT_HOME is explicitly set.
 */
function resolveBaseDir() {
  if (process.env.DEVPILOT_HOME) {
    return path.resolve(process.env.DEVPILOT_HOME);
  }
  const candidateRepoRoot = path.resolve(__dirname, '..', '..');
  if (fs.existsSync(path.join(candidateRepoRoot, 'package.json'))) {
    return candidateRepoRoot;
  }
  // Fallback for single-executable mode where __dirname may be virtual or bundled
  const execDir = path.dirname(process.execPath);
  return execDir || process.cwd();
}

export const BASE_DIR = resolveBaseDir();

// Load .env from BASE_DIR or current working directory if present (never throws if absent)
const envCandidates = [
  path.join(process.cwd(), '.env'),
  path.join(BASE_DIR, '.env')
];
for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
    break;
  }
}

function readPackageVersion() {
  const candidates = [
    path.join(BASE_DIR, 'package.json'),
    path.join(process.cwd(), 'package.json')
  ];
  for (const pkgPath of candidates) {
    try {
      if (fs.existsSync(pkgPath)) {
        const raw = fs.readFileSync(pkgPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.version === 'string' && parsed.version.trim()) {
          return parsed.version.trim();
        }
      }
    } catch {
      // Ignore parse/read error and try next candidate
    }
  }
  return '1.0.0';
}

export const APP_INFO = {
  name: 'DEVPILOT',
  tagline: 'Your Personal Developer Career Assistant',
  developer: 'Sachin Bhakat',
  version: readPackageVersion()
};

export const LIMITS = {
  maxPdfBytes: 10 * 1024 * 1024, // 10 MB
  maxTextFileBytes: 1 * 1024 * 1024, // 1 MB
  minResumeTextLength: 50,
  minJobDescLength: 30,
  httpTimeoutMs: Number(process.env.DEVPILOT_HTTP_TIMEOUT) || 15000
};

export const READINESS_WEIGHTS = {
  withJobMatch: {
    resume: 0.25,
    skills: 0.20,
    projects: 0.20,
    github: 0.20,
    jobMatch: 0.15
  },
  withoutJobMatch: {
    resume: 0.30,
    skills: 0.25,
    projects: 0.25,
    github: 0.20,
    jobMatch: 0
  }
};

export function getPaths() {
  const dataDir = process.env.DEVPILOT_DATA_DIR
    ? path.resolve(process.env.DEVPILOT_DATA_DIR)
    : path.join(BASE_DIR, 'data');

  const dbPath = process.env.DEVPILOT_DB_PATH
    ? path.resolve(process.env.DEVPILOT_DB_PATH)
    : path.join(dataDir, 'devpilot.db');

  const reportsDir = process.env.DEVPILOT_REPORTS_DIR
    ? path.resolve(process.env.DEVPILOT_REPORTS_DIR)
    : path.join(BASE_DIR, 'reports');

  return {
    baseDir: BASE_DIR,
    dataDir,
    dbPath,
    reportsDir
  };
}

export function getAIConfig() {
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const preferred = (process.env.DEVPILOT_AI_PROVIDER || 'gemini').trim().toLowerCase();

  return {
    geminiKey,
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
    openaiKey,
    openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    preferredProvider: preferred === 'openai' ? 'openai' : 'gemini',
    hasAnyProvider: Boolean(geminiKey || openaiKey)
  };
}

export function getGitHubConfig() {
  return {
    token: (process.env.GITHUB_TOKEN || '').trim(),
    apiBaseUrl: 'https://api.github.com'
  };
}
