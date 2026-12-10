# DevPilot Architecture

## 1. System Overview

DevPilot is a modular, local-first Node.js career platform built with ES Modules (`"type": "module"`). Both the **CLI** (`src/cli/`) and the **Express REST API + React Web Dashboard** (`src/server/` + `web/`) share the exact same domain modules, service adapters, and SQLite persistence layer.

```text
+-----------------------------------+  +-----------------------------------+
|         CLI Layer (src/cli/)      |  |    React Web Dashboard (web/)     |
|  banner, commands, menu, handlers |  |  Vite, React Router, Tailwind     |
+-----------------+-----------------+  +-----------------+-----------------+
                  |                                      | HTTP /api/*
                  |                                      v
                  |                    +-----------------------------------+
                  |                    |    Express API (src/server/)      |
                  |                    |  app.js, index.js, Multer uploads |
                  |                    +-----------------+-----------------+
                  |                                      |
                  +------------------+-------------------+
                                     |
                                     v
+----------------------------------------------------------------------+
|                      Domain Modules (src/modules/)                   |
|  resume/  |  job-matcher/  |  github-auditor/  |  readiness/         |
|  roadmap/ |  interview/    |  career-coach/    |  reports/           |
+----------------------------------+-----------------------------------+
                                   |
                                   v
+----------------------------------------------------------------------+
|                     Service Layer (src/services/)                    |
|  pdf/pdfService.js  |  github/githubService.js  |  ai/aiService.js   |
|  database/repository.js                                              |
+----------------------------------+-----------------------------------+
                                   |
                                   v
+----------------------------------------------------------------------+
|                  Persistence & Config (src/database/, src/config/)   |
|  connection.js (node:sqlite)  |  migrations/  |  settings.js         |
+----------------------------------------------------------------------+
```

---

## 2. Module Responsibilities

| Directory / File | Responsibility |
| --- | --- |
| `src/index.js` | CLI entry point, Windows UTF-8 setup, top-level error boundary. |
| `src/cli/banner.js` | Responsive ASCII banner using `figlet` (with embedded Standard font). |
| `src/cli/menu.js` | Interactive menu loop (options `1`–`10` and `0` to exit). |
| `src/cli/commands.js` | Commander.js subcommand definitions (`resume`, `job`, `github`, `readiness`, `roadmap`, `interview`, `coach`, `report`, `history`, `profile`). |
| `src/cli/handlers.js` | Orchestrates user prompts, spinners, consent checks, formatted terminal output, and repository writes. |
| `src/modules/resume/` | `skillsCatalog.js` (skill taxonomy & extraction) + `resumeAnalyzer.js` (contact, sections, metrics, ATS scoring). |
| `src/modules/job-matcher/` | `jobMatcher.js` (resume vs JD skill overlap, keywords, experience comparison, relevant projects). |
| `src/modules/github-auditor/` | `githubAuditor.js` (public repo quality, README depth, languages, recent activity, organization). |
| `src/modules/readiness/` | `readinessCalculator.js` (transparent weighted readiness composite score). |
| `src/modules/roadmap/` | `domains.js` (18 domain curricula) + `roadmapGenerator.js` (3-phase roadmap with time estimates). |
| `src/modules/interview/` | `questionBank.js` + `interviewEngine.js` (100-pt 4-part rubric evaluator + optional AI grading). |
| `src/modules/career-coach/` | `careerCoach.js` (rule-based career/LinkedIn/gap guidance + optional AI coaching). |
| `src/modules/reports/` | `reportGenerator.js` (escaped HTML + Markdown report rendering and file export to `reports/`). |
| `src/services/pdf/` | Validates and extracts normalized text from PDF files (`pdf-parse` with isolated `Uint8Array`). |
| `src/services/github/` | Public GitHub REST API client with timeout, rate-limit, and 404 handling. |
| `src/services/ai/` | Optional Gemini (primary) and OpenAI (fallback) HTTP client with secret redaction. |
| `src/services/database/` | Parameterized SQLite repository functions across all tables. |
| `src/utils/` | Input validation (`validators.js`), terminal formatting (`logger.js`), custom error types & secret redaction (`errors.js`). |
| `src/config/settings.js` | Environment loading, path resolution (`DEVPILOT_HOME` / `BASE_DIR`), limits, and readiness weights. |
| `src/server/` | Express.js API (`app.js`, `index.js`) exposing REST endpoints and serving `web/dist` in production. |
| `web/src/` | React 19 + Vite + Tailwind CSS + Recharts dark SaaS dashboard across 12 routes. |

---

## 3. Data Flow

1. **Input & Validation:** File paths and text inputs pass through `src/utils/validators.js` (checking `.pdf` extension, `%PDF-` header signature, size limits <= 10 MB, GitHub handle/URL syntax).
2. **Analysis:** Domain modules run deterministic rule-based evaluation. If optional AI enrichment is requested and explicitly approved by the user, `aiService.js` sends a bounded prompt to Gemini or OpenAI.
3. **Persistence:** `repository.js` writes structured JSON/scalar columns into SQLite (`data/devpilot.db`) via parameterized statements and creates an entry in `analysis_history`.
4. **Reporting:** `reportGenerator.js` queries latest/selected records, escapes all HTML entities, writes `.html` and `.md` files into `reports/`, and links file paths back to `analysis_history`.

---

## 4. Database Design (`SQLite`)

Schema defined in [schema.sql](file:///c:/Users/Sachi/OneDrive/Desktop/Devpilot/src/database/schema.sql) and applied via [001_initial.js](file:///c:/Users/Sachi/OneDrive/Desktop/Devpilot/src/database/migrations/001_initial.js) and [002_web_trackers.js](file:///c:/Users/Sachi/OneDrive/Desktop/Devpilot/src/database/migrations/002_web_trackers.js):

- `schema_migrations`: Tracks applied migration versions.
- `user_profile`: Single local profile (`id = 1`) storing name, optional email, education, skill level, target career, preferred technologies, and daily study hours.
- `resume_analyses`: Stores ATS scores, extracted skills/contacts, section breakdown, strengths, weaknesses, missing keywords, and recommendations.
- `job_matches`: Stores resume-to-JD match scores, skill matches/gaps, keyword comparisons, experience alignment, and prep topics.
- `github_audits`: Stores public GitHub portfolio scores, language distributions, repo observations, and suggestions.
- `readiness_assessments`: Stores composite readiness scores, weights used, category statuses, and next actions.
- `learning_roadmaps`: Stores generated 3-phase roadmaps and estimated durations.
- `roadmap_progress`: Tracks individual topic/project completion checkboxes per roadmap.
- `interview_sessions`: Stores Q&A pairs, rubric evaluations, evaluation mode, and areas to revise.
- `job_applications`: Job Application Tracker records (`Saved`, `Applied`, `Interviewing`, `Offer`, `Rejected`).
- `dsa_problems`: DSA Problem Tracker records (`Todo`, `Attempted`, `Solved`, `Needs Review`).
- `analysis_history`: Chronological index linking all analyses and generated HTML/Markdown report paths.

---

## 5. Backend REST API Endpoints (`src/server/app.js`)

| Endpoint | Method(s) | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | API health, version, and AI configuration status |
| `/api/dashboard` | `GET` | Real aggregated dashboard state, notifications, and score trends |
| `/api/search?q=...` | `GET` | Global search across history, job applications, and DSA problems |
| `/api/profile` | `GET`, `PUT` | Read and update local developer profile |
| `/api/resume/latest`, `/api/resume/analyze` | `GET`, `POST` | Latest resume or PDF upload (`multipart/form-data`) ATS analysis |
| `/api/job-match/latest`, `/api/job-match` | `GET`, `POST` | Compare uploaded PDF / latest resume / text against a JD |
| `/api/github/latest`, `/api/github/audit` | `GET`, `POST` | Audit public GitHub profile via REST API |
| `/api/readiness`, `/api/readiness/calculate` | `GET`, `POST` | Compute live readiness or save snapshot to history |
| `/api/roadmap/domains`, `/api/roadmap/latest`, `/api/roadmap/generate`, `/api/roadmap/progress/:id` | `GET`, `POST`, `PATCH` | List 18 domains, generate 3-phase roadmap, toggle checklist items |
| `/api/interview/domains`, `/api/interview/start`, `/api/interview/evaluate`, `/api/interview/complete` | `GET`, `POST` | Interactive 1-question-at-a-time mock technical interview |
| `/api/coach/topics`, `/api/coach/ask` | `GET`, `POST` | Rule-based or optional AI career coach |
| `/api/jobs`, `/api/jobs/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Job Application Tracker CRUD |
| `/api/dsa`, `/api/dsa/:id` | `GET`, `POST`, `PATCH`, `DELETE` | DSA Problem Tracker CRUD |
| `/api/reports`, `/api/reports/generate`, `/api/reports/download/:filename` | `GET`, `POST` | List, generate, preview, and download HTML/MD reports |
| `/api/history`, `/api/history/compare/:type` | `GET` | View chronological analysis history and score trends |

---

## 5. AI Integration & Privacy

- **Primary Provider:** Google Gemini (`GEMINI_API_KEY`, default model `gemini-2.5-flash`).
- **Alternative Provider:** OpenAI (`OPENAI_API_KEY`, default model `gpt-4o-mini`).
- **Explicit Consent:** Resume excerpts, interview answers, and local context are never sent to external AI providers without user confirmation (interactive prompt or explicit `--ai` flag).
- **Graceful Fallback:** Missing keys, network timeouts, or HTTP 429 rate limits automatically fall back to deterministic rule-based functionality without crashing.
- **Secret Safety:** API keys and tokens are read strictly from environment variables and redacted in error messages via `redactSecrets()`.
