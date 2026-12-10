import chalk from 'chalk';

const identityStyler = (str) => String(str);
identityStyler.bold = identityStyler;
identityStyler.dim = identityStyler;

function wrapStyler(chalkFn) {
  if (chalk.level === 0) {
    return identityStyler;
  }
  return chalkFn;
}

function makeLogoColor(hex, basicFallback) {
  if (chalk.level >= 2) return chalk.hex(hex);
  if (chalk.level === 1) return basicFallback;
  return identityStyler;
}

/**
 * Restrained terminal color palette inspired by GitHub CLI and modern Unix utilities.
 * Uses standard ANSI colors so output stays crisp across PowerShell, Windows Terminal,
 * VS Code integrated terminal, and NO_COLOR environments.
 */
export const palette = {
  cyan: wrapStyler(chalk.cyan),
  green: wrapStyler(chalk.green),
  red: wrapStyler(chalk.red),
  yellow: wrapStyler(chalk.yellow),
  white: wrapStyler(chalk.white),
  gray: wrapStyler(chalk.gray),
  bold: wrapStyler(chalk.bold),
  dim: wrapStyler(chalk.dim),
  logoCyan: makeLogoColor('#00FFFF', chalk.cyanBright),
  logoPurple: makeLogoColor('#B026FF', chalk.magenta)
};
