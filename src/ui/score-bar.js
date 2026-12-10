import { palette } from './colors.js';
import { theme } from './theme.js';

export function getScoreBand(score) {
  const val = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  if (val >= 75) return { label: 'Strong', colorFn: palette.green };
  if (val >= 50) return { label: 'Fair', colorFn: palette.yellow };
  return { label: 'Low', colorFn: palette.red };
}

/**
 * Render a clean terminal score bar: [████████████████░░░░] 82/100
 */
export function renderScoreBar(score, width = 20, { showPercent = false } = {}) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const safeWidth = Math.max(10, Math.min(30, Number(width) || 20));
  const filled = Math.round((clamped / 100) * safeWidth);
  const empty = safeWidth - filled;

  const colorFn = theme.scoreColor(clamped);
  const bar =
    palette.gray('[') +
    colorFn('█'.repeat(filled)) +
    palette.gray('░'.repeat(empty)) +
    palette.gray(']');

  const label = showPercent ? `${clamped}%` : `${clamped}/100`;
  return `${bar} ${colorFn(label)}`;
}
