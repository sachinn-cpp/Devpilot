# DevPilot User Guide

## 1. Installation

### Option A: Run from Source (Node.js)
1. Install **Node.js v22 LTS or newer** (v24 recommended).
2. Open PowerShell or Terminal in the `Devpilot` directory and install backend + frontend dependencies:
   ```powershell
   npm install
   npm --prefix web install
   ```
3. **Launch the Web Dashboard (Backend API + React UI):**
   ```powershell
   npm run dev
   ```
   Then open `http://localhost:5173` in your browser (Express API runs on `http://localhost:3001`).

4. **Or Launch the CLI:**
   ```powershell
   npm start
   ```
   Optionally link `devpilot` globally so you can run `devpilot` from any folder:
   ```powershell
   npm link
   ```

### Option B: Windows Standalone Executable (`devpilot.exe`)
If you built `dist/devpilot.exe`, copy `dist/devpilot.exe` (and optionally a `.env` file alongside it) to any folder and run:
```powershell
.\devpilot.exe
```

---

## 2. First-Time Setup

1. **Create Your Profile (Optional but Recommended):**
   Run `devpilot` and select `10. Manage User Profile` (or run `devpilot profile`). Enter your name, education, skill level, target career, preferred technologies, and daily study hours.
2. **Configure Optional API Keys (Optional):**
   DevPilot works completely offline without any keys. To enable optional AI coaching/evaluation or higher GitHub API rate limits:
   ```powershell
   copy .env.example .env
   ```
   Edit `.env` and fill in:
   - `GEMINI_API_KEY` (primary AI provider)
   - `OPENAI_API_KEY` (alternative AI provider)
   - `GITHUB_TOKEN` (increases GitHub public API limit from 60 to 5,000 requests/hour)

---

## 3. CLI Commands Reference

### Core
| Command | Description |
| --- | --- |
| `devpilot` | Launch interactive startup banner and main menu (`1`–`10`, `0`) |
| `devpilot --help` | Show CLI command help |
| `devpilot --version` | Display current DevPilot version |
| `devpilot doctor` | Run diagnostics on Node.js, SQLite, directories, and optional API keys |
| `devpilot status` | Display readiness, latest scores, roadmap progress, and tracker summary |
| `devpilot config` | Show configuration (`--set KEY=VALUE` for safe non-secret `.env` keys) |

### Resume & Job Matching
| Command | Description |
| --- | --- |
| `devpilot resume analyze <file>` | Analyze a PDF resume (`--ai` enables optional AI feedback) |
| `devpilot resume compare <file1> <file2>` | Compare two PDF resume versions side-by-side |
| `devpilot resume report` | Export a focused HTML/Markdown report for the latest analyzed resume |
| `devpilot job match <resume> <jd>` | Match a PDF resume against a JD text string or `.txt`/`.md` file |

### GitHub Public Portfolio
| Command | Description |
| --- | --- |
| `devpilot github audit <username>` | Audit a public GitHub profile or profile URL |
| `devpilot github repos <username>` | List public repositories (`--limit <n>`) |
| `devpilot github languages <username>` | Analyze programming language distribution across public repos |
| `devpilot github activity <username>` | Inspect recent public commit/push activity (30/90/180 days) |

### Career, Roadmap & Interviews
| Command | Description |
| --- | --- |
| `devpilot career readiness` / `devpilot readiness` | Calculate composite Career Readiness Score from stored assessments |
| `devpilot roadmap` | Generate a 3-phase roadmap (`--domain`, `--level`, `--hours`, `--goal`) |
| `devpilot roadmap show` | Display the most recently saved learning roadmap |
| `devpilot roadmap progress` | View or toggle roadmap topic/project tasks (`--toggle <id>`) |
| `devpilot skills` | Show verified resume/GitHub skills, profile stack, and identified gaps |
| `devpilot goals` | View or update career goals and study hours (`--set`, `--hours`, `--level`) |
| `devpilot coach` | Launch Career Coach (rule-based offline or AI-powered) |
| `devpilot interview` / `interview start` | Start a mock technical interview (`--domain`, `--difficulty`, `--count`) |
| `devpilot interview practice` | Quick 2-question interview practice session |
| `devpilot interview history` | View past mock interview sessions and scores |

### Project Analysis & Data Management
| Command | Description |
| --- | --- |
| `devpilot project analyze <path>` | Analyze a local project directory (stack, tests, hygiene checks) |
| `devpilot project review <path>` | Review a local project for modularity, docs, and large files (`--ai`) |
| `devpilot history` | View analysis history (`--list`, `--type <type>`) |
| `devpilot report` | Export HTML/Markdown career reports (`--format html\|md\|both`) |
| `devpilot profile` | Create or update your local user profile (`--view` to print only) |
| `devpilot export` | Export local DevPilot data (`--format json\|md\|html`, `--output <path>`) |
| `devpilot backup` | Create an atomic SQLite database backup (`--output <path>`) |
| `devpilot restore <file>` | Restore SQLite database from a verified backup (`--yes` to confirm) |

---

## 4. Feature Instructions

- **Resume ATS Analyzer:** Provide a text-based `.pdf` resume (up to 10 MB). Scanned/image-only PDFs cannot be parsed without OCR. Remember that ATS scores are structural/keyword heuristics and do not guarantee hiring outcomes.
- **Job Description Matcher:** Provide your PDF resume and either a `.txt`/`.md` job description file or pasted text (minimum 30 characters).
- **GitHub Portfolio Auditor:** Enter a username (e.g., `octocat`) or URL (`https://github.com/octocat`). DevPilot inspects only **public** repositories and READMEs.
- **Career Readiness Score:** Run Resume Analyzer, GitHub Auditor, and optionally Job Matcher first so your readiness score reflects verified evaluations rather than unassessed categories.
- **Mock Technical Interview:** Answers are evaluated one at a time across 4 rubric categories (Technical Correctness, Explanation Quality, Concept Understanding, Problem-Solving Approach).
- **Career Reports:** Reports are saved in `reports/` with timestamped `.html` and `.md` filenames.

---

## 5. Common Errors & Troubleshooting

- **"Only .pdf files are supported" / "missing %PDF- header signature":** Ensure the resume is a genuine PDF file and not a renamed `.docx` or `.txt`.
- **"No readable text could be extracted from this PDF":** The PDF is likely a scanned image without selectable text. Export your resume as a text-based PDF from Word, Google Docs, or LaTeX.
- **"GitHub API rate limit exceeded":** Unauthenticated GitHub requests are limited to 60/hour. Wait until the displayed reset time or add a `GITHUB_TOKEN` in `.env`.
- **"GitHub profile was not found":** Check spelling or ensure the account is public.
- **AI provider errors (401/403/429):** Verify `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env`. DevPilot will automatically fall back to rule-based alternatives.
