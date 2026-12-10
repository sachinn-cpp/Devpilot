import { palette } from './colors.js';

/**
 * Centralized semantic theme for DevPilot CLI.
 */
export const theme = {
  heading: (s) => palette.cyan.bold(s),
  subheading: (s) => palette.white.bold(s),
  label: (s) => palette.gray(s),
  value: (s) => palette.white(s),
  separator: (s) => palette.gray(s),

  success: (s) => palette.green(s),
  error: (s) => palette.red(s),
  warning: (s) => palette.yellow(s),
  info: (s) => palette.gray(s),
  highlight: (s) => palette.cyan(s),
  muted: (s) => palette.gray(s),

  scoreColor(score) {
    const val = Number(score) || 0;
    if (val >= 75) return palette.green;
    if (val >= 50) return palette.yellow;
    return palette.red;
  }
};
