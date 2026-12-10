# DevPilot

Your Personal Developer Career Assistant (`v1.0.0`).

DevPilot is a local-first CLI tool (with an optional web dashboard) for checking PDF resumes, comparing resumes against job descriptions, auditing public GitHub profiles, tracking career readiness, generating learning roadmaps, and practicing technical interviews. I built it to keep career prep, project hygiene checks, and study tracking in one practical workspace that runs locally in SQLite without requiring paid AI API keys.

## Features

Implemented and working:

- **Resume ATS Analyzer**: Extracts text from text-based `.pdf` resumes and checks contact links, standard sections, technical keywords, action verbs, and quantifiable metrics. Outputs a 0–100 score, section breakdown, and improvement suggestions. (Also supports side-by-side comparison of two PDFs via `resume compare`.)
- **Job Description Matcher**: Compares a PDF resume against job description text or a `.txt`/`.md` file to list matched skills, missing skills, keyword coverage, qualification notes, and prep topics.
- **GitHub Portfolio Auditor**: Queries the public GitHub REST API for profile info, repositories, README quality, languages, and recent push activity. Supports full audits as well as focused `repos`, `languages`, and `activity` views.
- **Career Readiness Score**: Calculates a weighted score out of 100 from stored local assessments (Resume, Skills, Projects, GitHub, and optional Job Match). Unassessed categories score `0` rather than being estimated.
- **Personalized Learning Roadmap**: Generates a 3-phase roadmap (Fundamentals, Intermediate Skills & Projects, Advanced Skills & Job Prep) across 18 developer domains with study-hour estimates and trackable task checklists.
- **Mock Technical Interview**: Runs one-question-at-a-time technical interviews (`Beginner`, `Intermediate`, `Advanced`) and evaluates answers against a 100-point rubric (Correctness, Clarity, Concepts, Problem-Solving).
- **Career Coach**: Provides career direction, skill gap notes, project suggestions, resume feedback, and LinkedIn headline/About drafts using local context. Works offline with rule-based templates or optionally via Gemini/OpenAI.
- **Local Project Analyzer & Reviewer**: Scans a local project directory (read-only) for languages, file/line counts, test files, `README.md`, `.gitignore`, `.env` safety, linter/CI configs, and large source files.
- **Reports, History & Data Management**: Exports HTML and Markdown reports to `reports/`, stores analysis history in SQLite, and supports JSON export, atomic SQLite backups (`VACUUM INTO`), and database restore.
- **User Profile**: Saves name, optional email, education, skill level, target role, tech stack, and daily study hours locally in SQLite.
- **Optional Web Dashboard**: A React + Vite dark dashboard backed by an Express.js API sharing the same SQLite database, plus Job Application and DSA Problem trackers.

Incomplete / environment-dependent:

- **Windows Standalone Executable (`devpilot.exe`)**: `scripts/build-exe.mjs` bundles the CLI into `dist/devpilot.exe` via Node.js SEA, `esbuild`, and `postject`, but running the unsigned `.exe` is blocked on Windows 11 systems with Application Control enabled unless signed with a trusted certificate.

## Tech Stack

- **Runtime**: Node.js (`>= 22.0.0`, tested on `v24.13.0`), JavaScript ES Modules
- **CLI**: Commander.js, Inquirer.js, Chalk, Figlet, Ora
- **Database**: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`)
- **PDF & HTTP**: `pdf-parse`, Axios, `dotenv`
- **External APIs**: GitHub REST API (public endpoints), Google Gemini API (optional), OpenAI API (optional)
- **Web Dashboard**: Express.js, CORS, Multer, React 19, Vite, React Router, Tailwind CSS, Lucide React, Recharts
- **Testing & Linting**: `node:test`, ESLint

## Getting Started

Prerequisites:
- Node.js `22.0.0` or newer
- npm
- Git (optional)

Setup on Windows PowerShell:

```powershell
git clone <repository-url>
cd Devpilot
npm install
```

`npm install` runs `scripts/link-local-bin.mjs` via `postinstall` to create local `node_modules/.bin/devpilot*` shims.

To also make `devpilot` available globally in PowerShell:

```powershell
npm link
```

If you want to run the optional web dashboard, install frontend dependencies inside `web/`:

```powershell
npm --prefix web install
```

## Usage

### Interactive Mode

Launch the startup screen and interactive menu (`1`–`10`, `0` to exit):

```powershell
npm start
# or, if globally linked:
devpilot
```

### Direct CLI Commands

Run commands directly with `devpilot` (if linked) or `npx devpilot`:

```powershell
# Core
devpilot --help
devpilot --version
devpilot doctor
devpilot status
devpilot config

# Resume & Job Matching
devpilot resume analyze .\resume.pdf
devpilot resume compare .\resume-v1.pdf .\resume-v2.pdf
devpilot resume report --format both
devpilot job match .\resume.pdf .\job-description.txt

# GitHub (public profiles only)
devpilot github audit <username>
devpilot github repos <username> --limit 15
devpilot github languages <username>
devpilot github activity <username>

# Career, Roadmaps & Interviews
devpilot career readiness
devpilot roadmap
devpilot roadmap --domain "Backend Development" --level Intermediate --hours 2 --goal "Backend Engineer"
devpilot roadmap show
devpilot roadmap progress
devpilot skills
devpilot goals --set "Full Stack Developer" --hours 2.5
devpilot coach
devpilot interview start
devpilot interview practice
devpilot interview history

# Local Project Analysis
devpilot project analyze .
devpilot project review .

# History, Reports & Backups
devpilot history --list
devpilot report --format both
devpilot profile
devpilot export --format json
devpilot backup
devpilot restore .\data\backups\<backup-file>.db --yes
```

### Web Dashboard

Start both the Express API (`http://localhost:3001`) and the Vite frontend (`http://localhost:5173`):

```powershell
npm run dev
```

Or build the frontend and serve everything from Express:

```powershell
npm run web:build
npm run server
```

## Configuration

DevPilot runs offline by default without any API keys. All scoring, PDF extraction, roadmaps, mock interview rule-based grading, and basic career coach templates work locally.

To configure optional AI providers or raise the GitHub API rate limit, copy `.env.example` to `.env`:

```powershell
copy .env.example .env
```

Available environment variables:

- `GEMINI_API_KEY` / `GEMINI_MODEL` (default `gemini-2.5-flash`) — primary optional AI provider
- `OPENAI_API_KEY` / `OPENAI_MODEL` (default `gpt-4o-mini`) — fallback optional AI provider
- `DEVPILOT_AI_PROVIDER` — `gemini` or `openai`
- `GITHUB_TOKEN` — optional token to raise GitHub public API limit from 60 to 5,000 requests/hour
- `DEVPILOT_HTTP_TIMEOUT` — request timeout in milliseconds (default `15000`)
- `DEVPILOT_HOME` — override base directory for `.env`, `data/`, and `reports/`
- `DEVPILOT_DB_PATH` / `DEVPILOT_REPORTS_DIR` — override SQLite database path or reports folder

Note: Resume text and interview answers are only sent to external AI providers if a key is set and you explicitly confirm (or pass `--ai`).

## Project Structure

```text
Devpilot/
├── src/
│   ├── index.js                # CLI entry point
│   ├── cli/                    # Interactive menu, handlers, and modular command groups
│   ├── modules/                # Core logic (resume, job-matcher, github, readiness, roadmap, interview, project, coach, reports)
│   ├── services/               # Adapters for SQLite, pdf-parse, GitHub REST API, Gemini/OpenAI
│   ├── database/               # SQLite connection, schema.sql, and migrations
│   ├── server/                 # Express.js REST API for the web dashboard
│   ├── ui/                     # Terminal color palette, banner, score bars, and formatters
│   ├── utils/                  # Validators, custom errors, secret redaction
│   └── config/settings.js      # Environment loading and app configuration
├── web/                        # React + Vite + Tailwind web frontend
├── tests/                      # node:test suites and PDF test fixtures
├── scripts/                    # Local bin linker and Windows SEA build script
├── data/                       # Local SQLite database (devpilot.db) and backups
├── reports/                    # Generated HTML and Markdown reports
└── .env.example                # Environment variable template
```

## Testing

Run the automated test suite and ESLint:

```powershell
npm test
npm run lint
```

On the latest run (`node --test`), **37 / 37 tests passed across 13 suites**, and `eslint src tests scripts` passed with **0 errors**. Tests use simulated PDF buffers (`tests/fixtures/pdfFixture.js`), temporary `DEVPILOT_HOME` directories, and mocked HTTP clients for GitHub/Gemini/OpenAI so they run deterministically without touching local user data or needing API keys.

## Current Limitations

- **Scanned PDFs**: PDFs without selectable text (image-only scans) cannot be parsed and will return an extraction error.
- **Public GitHub Data Only**: GitHub commands only read public repositories and profile fields; private repositories and private contribution activity are never inspected.
- **Heuristic Scoring**: Resume ATS scores and readiness scores are deterministic rule-based checks. They help catch structural and keyword gaps, not guarantee ATS passage or interviews.
- **AI Integration Verification**: Gemini and OpenAI request/fallback paths are verified with mocked HTTP responses in automated tests; live API calls require providing your own key in `.env`.
- **Unsigned `devpilot.exe`**: The packaged Windows binary in `dist/devpilot.exe` is unsigned and blocked by Windows Application Control on machines enforcing strict binary signing.

## Future Improvements

- Sign `dist/devpilot.exe` with an Authenticode certificate for standalone Windows distribution.
- Add optional OCR fallback for scanned PDF resumes.
- Add terminal and web UI screenshots under `docs/`.
- Add a GitHub Actions workflow to run `npm test`, `npm run lint`, and `npm run web:build` on pull requests.

## Author

**Sachin Bhakat**

## License

`package.json` specifies `"license": "MIT"`, though no `LICENSE` file has been added to the repository root yet.
