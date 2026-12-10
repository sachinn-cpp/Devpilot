import { closeDatabase, getDatabase } from '../../database/connection.js';
import { analyzeResumeFile } from '../../modules/resume/resumeAnalyzer.js';
import { generateAndSaveReports } from '../../modules/reports/reportGenerator.js';
import { getLatestResumeAnalysis, getUserProfile } from '../../services/database/repository.js';
import { handleResumeAnalyzer } from '../handlers.js';
import { palette } from '../../ui/colors.js';
import { theme } from '../../ui/theme.js';
import {
  printError,
  printHeader,
  printKeyValue,
  printList,
  printMetricRow,
  printSection,
  printSuccess,
  printWarning
} from '../../ui/formatters.js';
import { renderScoreBar } from '../../ui/score-bar.js';
import { ValidationError } from '../../utils/errors.js';

export async function runResumeCompare(file1, file2) {
  printHeader('Resume Comparison', 'Compare two PDF resumes side-by-side');

  const [{ analysis: a1 }, { analysis: a2 }] = await Promise.all([
    analyzeResumeFile(file1),
    analyzeResumeFile(file2)
  ]);

  const delta = Math.round(a2.overallScore - a1.overallScore);
  const deltaLabel = delta >= 0 ? `+${delta}` : String(delta);

  printSection('Overall Comparison', theme.heading);
  printKeyValue('Resume A', `${a1.fileName} — ${a1.overallScore}/100`, 17, palette.white);
  printKeyValue('Resume B', `${a2.fileName} — ${a2.overallScore}/100`, 17, palette.white);
  printKeyValue(
    'Score Delta (B-A)',
    `${deltaLabel} points`,
    17,
    delta > 0 ? palette.green : delta < 0 ? palette.red : palette.gray
  );
  printKeyValue('Resume A Meter', renderScoreBar(a1.overallScore, 20), 17);
  printKeyValue('Resume B Meter', renderScoreBar(a2.overallScore, 20), 17);

  printSection('Section Score Differences');
  for (const [key, item1] of Object.entries(a1.sectionScores)) {
    const item2 = a2.sectionScores[key];
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
    const diff = item2.pct - item1.pct;
    const diffText = diff >= 0 ? `+${diff}%` : `${diff}%`;
    printMetricRow(
      label,
      `${String(item1.pct).padStart(3, ' ')}% -> ${String(item2.pct).padStart(3, ' ')}%  (${diffText})`,
      26,
      diff > 0 ? palette.green : diff < 0 ? palette.red : palette.gray
    );
  }

  const skills1 = new Set(a1.extractedData.skills);
  const skills2 = new Set(a2.extractedData.skills);
  const addedSkills = Array.from(skills2).filter((s) => !skills1.has(s));
  const removedSkills = Array.from(skills1).filter((s) => !skills2.has(s));

  printSection(`Skills Added in ${a2.fileName} (${addedSkills.length})`);
  printList(addedSkills, '+', palette.green);

  printSection(`Skills Missing vs ${a1.fileName} (${removedSkills.length})`);
  printList(removedSkills, '-', palette.yellow);
}

export async function runResumeReport(format = 'both') {
  printHeader('Resume ATS Report', 'Export your latest resume analysis to HTML / Markdown');
  const db = await getDatabase();
  const [resume, profile] = await Promise.all([
    getLatestResumeAnalysis(db),
    getUserProfile(db)
  ]);

  if (!resume) {
    printWarning('No resume analysis found in history. Run "devpilot resume analyze <file>" first.');
    process.exitCode = 1;
    return null;
  }

  const formats = format === 'html' ? ['html'] : format === 'md' ? ['md'] : ['html', 'md'];
  const reportData = {
    title: `DevPilot Resume ATS Report — ${resume.fileName}`,
    generatedAt: new Date().toISOString(),
    profile,
    scores: [{ label: `Resume ATS (${resume.fileName})`, score: resume.overallScore }],
    details: { resume },
    strengths: resume.strengths || [],
    weaknesses: resume.weaknesses || [],
    recommendations: resume.recommendations || [],
    nextSteps:
      resume.missingKeywords?.length > 0
        ? [`Consider covering missing developer keywords where truthful: ${resume.missingKeywords.join(', ')}`]
        : ['Run Job Description Matcher against a target role.']
  };

  const out = await generateAndSaveReports({
    formats,
    baseName: `resume-report-${resume.fileName.replace(/\.pdf$/i, '')}`,
    reportData,
    db
  });

  if (out.htmlPath) printKeyValue('HTML Report', out.htmlPath, 17, palette.cyan);
  if (out.mdPath) printKeyValue('Markdown Report', out.mdPath, 17, palette.white);
  printSuccess('Resume report generated.');
  return out;
}

export function registerResumeCommands(program) {
  const resumeCmd = program.command('resume').description('Resume ATS analysis and comparison tools');

  resumeCmd
    .command('analyze <file>')
    .description('Analyze a PDF resume for ATS compatibility and keyword coverage')
    .option('--ai', 'Enable optional AI-assisted resume feedback', false)
    .action(async (file, opts) => {
      try {
        const res = await handleResumeAnalyzer({ filePath: file, allowAI: Boolean(opts.ai) });
        if (!res) process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  resumeCmd
    .command('compare <file1> <file2>')
    .description('Compare two PDF resume versions side-by-side')
    .action(async (file1, file2) => {
      try {
        await runResumeCompare(file1, file2);
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });

  resumeCmd
    .command('report')
    .description('Export a focused report for the latest analyzed resume')
    .option('-f, --format <format>', 'Output format: html, md, or both', 'both')
    .action(async (opts) => {
      try {
        const fmt = String(opts.format || '').toLowerCase();
        if (!['html', 'md', 'both'].includes(fmt)) {
          throw new ValidationError('Report format must be html, md, or both.');
        }
        await runResumeReport(fmt);
      } catch (err) {
        printError(err);
        process.exitCode = 1;
      } finally {
        closeDatabase();
      }
    });
}
