# DevPilot Development Guide

## 1. Development Setup

1. Ensure **Node.js v22 LTS or newer** (tested with Node.js v24.13.0) and **npm** are installed.
2. Install backend + CLI and frontend dependencies:
   ```powershell
   npm install
   npm --prefix web install
   ```
3. Copy `.env.example` to `.env` if testing optional Gemini/OpenAI or GitHub token integrations.
4. Useful development commands:
   - `npm run dev` — Start Express API (`:3001`) + Vite React dev server (`:5173`) concurrently
   - `npm run server` — Start Express API backend only
   - `npm run web:dev` — Start Vite React frontend only (proxies `/api` to `:3001`)
   - `npm run web:build` — Build production static assets into `web/dist/`
   - `npm start` — Launch DevPilot CLI interactive mode

---

## 2. Coding Conventions

- **ES Modules:** All files under `src/` and `tests/` use ESM (`import` / `export`).
- **Modular Boundaries:** Keep CLI prompt/rendering code in `src/cli/`, business logic in `src/modules/`, external/IO adapters in `src/services/`, and SQLite schema/connections in `src/database/`.
- **Security & Validation:**
  - Always validate file paths, extensions, sizes, and magic headers via `src/utils/validators.js`.
  - Always use parameterized SQLite queries (`db.prepare(...).run/get/all`).
  - Never log API keys or tokens; pass user-visible error strings through `redactSecrets()`.
  - Never send resume or profile data to external AI providers without explicit user consent.
- **Linting:**
  ```powershell
  npm run lint
  ```
  All code must pass ESLint (`eslint.config.js`) with zero errors.

---

## 3. Testing

DevPilot uses Node's built-in `node:test` runner and `node:assert/strict`:

```powershell
npm test
```

Test suites cover:
- Input validation, PDF header checks, and secret redaction (`tests/validators.test.js`)
- Real PDF buffer/file extraction and ATS scoring (`tests/resume.test.js`)
- Job description matching (`tests/jobMatcher.test.js`)
- GitHub portfolio auditing and API error handling (`tests/githubAuditor.test.js`)
- Career readiness composite calculation (`tests/readiness.test.js`)
- 18-domain learning roadmap generation (`tests/roadmap.test.js`)
- Mock interview rubric evaluation (`tests/interview.test.js`)
- SQLite CRUD, migrations, history comparisons, and HTML/Markdown reports (`tests/databaseAndReports.test.js`)
- Gemini/OpenAI mocked integration and offline Career Coach (`tests/aiAndCoach.test.js`)
- End-to-end CLI commands across process restarts (`tests/cliIntegration.test.js`)
- Express REST API endpoints, PDF multipart uploads, tracker CRUD, and report downloads (`tests/serverApi.test.js`)

All simulated resumes and API payloads in `tests/` are strictly isolated from user data (`data/devpilot.db` and `reports/`).

---

## 4. Packaging & Windows Executable (`devpilot.exe`)

DevPilot targets Windows 10/11 compatibility using `node:path` cross-platform path resolution and built-in `node:sqlite` (requiring zero native C++ addon compilation).

See `scripts/build-exe.mjs` (if configured) and [DEVELOPMENT_STATUS.md](file:///c:/Users/Sachi/OneDrive/Desktop/Devpilot/DEVELOPMENT_STATUS.md) for current Windows SEA packaging details and verification results.
