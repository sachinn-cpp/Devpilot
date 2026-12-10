# DevPilot CLI UI Changelog

## Clean Developer-Tool Redesign (GitHub CLI / Linux Utility Style)

Replaced decorative terminal styling with a restrained, scannable developer-tool interface:

### 1. Color System (`src/ui/colors.js`, `src/ui/theme.js`)
- Removed neon hex codes, purple/pink accents, and multi-color rainbow badges.
- Standardized on standard ANSI colors (`cyan`, `green`, `red`, `yellow`, `white`, `gray`) with clean `NO_COLOR` / level-0 fallback.
- Restricted color usage to meaningful signals: Cyan for headings/highlights, Green for successes/strengths, Red for errors/problems, Yellow for warnings/recommendations, White for main content, Grey for secondary metadata.

### 2. Startup Screen (`src/ui/banner.js`, `src/ui/loading.js`)
- Restored the large `figlet` Standard `DEVPILOT` ASCII logo prominently at startup in Neon Cyan (`#00FFFF`) with a subtle purple accent (`#B026FF`), centered cleanly without decorative box borders (`╔═══╗`) or startup animations.
- Displays `Your Personal Developer Career Assistant`, dynamic `package.json` version, `Developed by: Sachin Bhakat`, and a simple `-` separator below the logo.

### 3. Clean Output Formatting (`src/ui/formatters.js`, `src/ui/score-bar.js`, `src/cli/menu.js`, `src/cli/handlers.js`)
- Replaced boxed headers and symbol clutter (`✔`, `✖`, `★`, `▸`, `[GREEN]`, `[RED]`) with clean titles, `---` separators, aligned `Label: Value` rows, `+` / `-` lists, and compact score bars.
- Updated GitHub Portfolio Auditor output with aligned `Score Breakdown` percentages, `Strengths`, `Areas to Improve`, `Recommendations`, and per-repository `Repository Details`.
- Streamlined the interactive menu (`src/cli/menu.js`) to a clean numbered list (`1.`–`10.` and `0. Exit`) without redundant preview grids.
