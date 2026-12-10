import fs from 'node:fs';
import path from 'node:path';
import { FileError, ValidationError } from '../../utils/errors.js';
import { generateAIText } from '../../services/ai/aiService.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.venv',
  'venv',
  '__pycache__',
  'coverage',
  '.cache',
  'target'
]);

const EXTENSION_LANGUAGES = {
  '.js': 'JavaScript',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',
  '.jsx': 'React JSX',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript JSX',
  '.py': 'Python',
  '.java': 'Java',
  '.go': 'Go',
  '.rs': 'Rust',
  '.rb': 'Ruby',
  '.php': 'PHP',
  '.cs': 'C#',
  '.cpp': 'C++',
  '.c': 'C',
  '.kt': 'Kotlin',
  '.swift': 'Swift',
  '.sql': 'SQL',
  '.html': 'HTML',
  '.css': 'CSS',
  '.scss': 'SCSS'
};

const MAX_FILES_TO_SCAN = 4000;

function isTestFile(relPath) {
  const lower = relPath.toLowerCase();
  return (
    lower.includes('/test/') ||
    lower.includes('/tests/') ||
    lower.includes('__tests__') ||
    /\.(?:test|spec)\.[^.]+$/.test(lower) ||
    /(?:^|\/)test_[^/]+\.py$/.test(lower)
  );
}

function walkProjectFiles(rootDir) {
  const files = [];
  const stack = [rootDir];
  let truncated = false;

  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (files.length >= MAX_FILES_TO_SCAN) {
        truncated = true;
        break;
      }
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          stack.push(fullPath);
        }
      } else if (entry.isFile()) {
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        files.push({ fullPath, relPath, name: entry.name });
      }
    }
    if (truncated) break;
  }

  return { files, truncated };
}

function readPackageJsonInfo(rootDir) {
  const pkgPath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return null;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return {
      name: pkg.name || path.basename(rootDir),
      version: pkg.version || null,
      type: pkg.type || 'commonjs',
      scripts: Object.keys(pkg.scripts || {}),
      dependenciesCount: Object.keys(pkg.dependencies || {}).length,
      devDependenciesCount: Object.keys(pkg.devDependencies || {}).length
    };
  } catch {
    return null;
  }
}

function inspectReadme(rootDir) {
  const candidates = ['README.md', 'readme.md', 'README.MD'];
  for (const name of candidates) {
    const full = path.join(rootDir, name);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      const content = fs.readFileSync(full, 'utf8');
      const words = content.trim().split(/\s+/).filter(Boolean).length;
      const hasHeadings = /^#{1,3}\s+/m.test(content);
      const hasInstallOrUsage = /\b(?:install|setup|usage|getting started|run|commands)\b/i.test(
        content
      );
      return { exists: true, words, hasHeadings, hasInstallOrUsage };
    }
  }
  return { exists: false, words: 0, hasHeadings: false, hasInstallOrUsage: false };
}

/**
 * Inspect a local project directory cleanly (read-only; never executes project files).
 */
export async function analyzeLocalProject(
  rawPath,
  { mode = 'analyze', allowAI = false, httpClient = null } = {}
) {
  if (!rawPath || typeof rawPath !== 'string') {
    throw new ValidationError('Project directory path is required.');
  }
  const resolved = path.resolve(rawPath.trim().replace(/^["']|["']$/g, ''));
  if (!fs.existsSync(resolved)) {
    throw new FileError(`Project directory not found: ${resolved}`);
  }
  if (!fs.statSync(resolved).isDirectory()) {
    throw new ValidationError(`Expected a directory path, got a file: ${resolved}`);
  }

  const projectName = path.basename(resolved);
  const { files, truncated } = walkProjectFiles(resolved);

  const languages = {};
  const testFiles = [];
  const largeFiles = [];
  let sourceFilesCount = 0;
  let totalLines = 0;

  for (const file of files) {
    const ext = path.extname(file.name).toLowerCase();
    const lang = EXTENSION_LANGUAGES[ext];
    if (lang) {
      languages[lang] = (languages[lang] || 0) + 1;
      sourceFilesCount += 1;

      if (isTestFile(file.relPath)) {
        testFiles.push(file.relPath);
      }

      // Count lines for files <= 512 KB safely
      try {
        const stat = fs.statSync(file.fullPath);
        if (stat.size <= 512 * 1024) {
          const text = fs.readFileSync(file.fullPath, 'utf8');
          const lineCount = text.split('\n').length;
          totalLines += lineCount;
          if (lineCount > 500) {
            largeFiles.push({ path: file.relPath, lines: lineCount });
          }
        }
      } catch {
        // Skip unreadable file cleanly
      }
    }
  }

  const relSet = new Set(files.map((f) => f.relPath.toLowerCase()));
  const readme = inspectReadme(resolved);
  const pkgInfo = readPackageJsonInfo(resolved);

  const hasGitignore = relSet.has('.gitignore');
  const hasEnvExample = relSet.has('.env.example');
  const hasEnvFile = relSet.has('.env');
  const hasLicense = Array.from(relSet).some((p) => p === 'license' || p.startsWith('license.'));
  const hasLintConfig = Array.from(relSet).some(
    (p) =>
      p.includes('eslint') ||
      p.includes('prettier') ||
      p === 'ruff.toml' ||
      p === '.flake8'
  );
  const hasCiConfig = Array.from(relSet).some((p) => p.startsWith('.github/workflows/'));

  let envIgnored = true;
  if (hasEnvFile) {
    if (!hasGitignore) {
      envIgnored = false;
    } else {
      const gi = fs.readFileSync(path.join(resolved, '.gitignore'), 'utf8');
      envIgnored = /^\s*\.env\b/m.test(gi);
    }
  }

  // Transparent 100-point Project Score
  let score = 0;
  if (sourceFilesCount >= 3) score += 20;
  else if (sourceFilesCount >= 1) score += 10;

  if (readme.exists) {
    score += readme.words >= 80 && readme.hasHeadings && readme.hasInstallOrUsage ? 20 : 12;
  }
  if (testFiles.length >= 2) score += 20;
  else if (testFiles.length === 1) score += 12;

  if (hasGitignore) score += 10;
  if (hasEnvExample || !hasEnvFile) score += 5;
  if (envIgnored) score += 5;
  if (hasLicense) score += 8;
  if (hasLintConfig) score += 6;
  if (hasCiConfig) score += 6;
  score = Math.min(100, score);

  const strengths = [];
  const issues = [];
  const recommendations = [];

  if (readme.exists && readme.words >= 80) {
    strengths.push(`Documentation present (README.md, ${readme.words} words).`);
  } else if (readme.exists) {
    issues.push(`README.md is brief (${readme.words} words) and may lack setup or usage details.`);
    recommendations.push('Expand README.md with overview, installation steps, usage examples, and architecture notes.');
  } else {
    issues.push('Missing README.md file.');
    recommendations.push('Add a README.md explaining project purpose, tech stack, setup, and commands.');
  }

  if (testFiles.length > 0) {
    strengths.push(`Automated test files detected (${testFiles.length} test file(s)).`);
  } else {
    issues.push('No automated test files detected.');
    recommendations.push('Add unit/integration tests for core modules to improve reliability.');
  }

  if (hasGitignore) {
    strengths.push('.gitignore file is configured.');
  } else {
    issues.push('Missing .gitignore file.');
    recommendations.push('Add a .gitignore file to keep node_modules, build outputs, and secrets out of version control.');
  }

  if (!envIgnored) {
    issues.push('.env file detected without an explicit .env entry in .gitignore.');
    recommendations.push('Add .env to .gitignore immediately to prevent accidental credential commits.');
  }

  if (hasEnvExample) {
    strengths.push('Includes .env.example template for safe environment setup.');
  }
  if (hasLintConfig) {
    strengths.push('Code quality / linter configuration detected.');
  } else {
    recommendations.push('Configure ESLint or a language-appropriate linter for consistent code style.');
  }
  if (!hasLicense) {
    recommendations.push('Add a LICENSE file (e.g., MIT) if publishing as an open-source portfolio project.');
  }
  if (!hasCiConfig) {
    recommendations.push('Add a CI workflow (e.g., .github/workflows/ci.yml) to run tests and linting automatically.');
  }

  if (largeFiles.length > 0) {
    issues.push(`${largeFiles.length} source file(s) exceed 500 lines and may benefit from modularization.`);
    recommendations.push(
      `Consider splitting large modules: ${largeFiles.slice(0, 3).map((f) => `${f.path} (${f.lines} lines)`).join(', ')}.`
    );
  }

  let aiReview = null;
  if (mode === 'review' && allowAI) {
    try {
      const aiRes = await generateAIText(
        {
          systemPrompt:
            'You are a senior software architect performing a portfolio code-structure review. Give 3-5 concrete, practical improvements strictly based on the metrics provided. Do not invent code you did not read.',
          userPrompt: `Project: ${projectName}\nScore: ${score}/100\nLanguages: ${JSON.stringify(languages)}\nSource Files: ${sourceFilesCount}, Test Files: ${testFiles.length}, Total Lines: ${totalLines}\nLarge Files: ${JSON.stringify(largeFiles)}\nIssues: ${issues.join('; ')}`
        },
        { httpClient }
      );
      if (aiRes) {
        aiReview = { provider: aiRes.provider, text: aiRes.text };
      }
    } catch {
      aiReview = null;
    }
  }

  return {
    mode,
    projectName,
    projectPath: resolved,
    score,
    totalFiles: files.length,
    sourceFilesCount,
    testFilesCount: testFiles.length,
    totalLines,
    truncated,
    languages,
    packageInfo: pkgInfo,
    checks: {
      readme,
      hasGitignore,
      hasEnvExample,
      envIgnored,
      hasLicense,
      hasLintConfig,
      hasCiConfig
    },
    largeFiles,
    strengths,
    issues,
    recommendations,
    aiReview
  };
}
