import figlet from 'figlet';
import standardFont from 'figlet/importable-fonts/Standard.js';
import { APP_INFO } from '../config/settings.js';
import { palette } from './colors.js';
import { getTerminalWidth, padCenterVisible } from './formatters.js';

let fontLoaded = false;

function ensureFontLoaded() {
  if (!fontLoaded) {
    figlet.parseFont('Standard', standardFont);
    fontLoaded = true;
  }
}

function getLogoLines() {
  ensureFontLoaded();
  const ascii = figlet.textSync(APP_INFO.name, {
    font: 'Standard',
    horizontalLayout: 'default'
  });
  return ascii.split('\n').filter((line) => line.trim().length > 0);
}

/**
 * Plain-text banner renderer (used for snapshots/tests or non-color fallback).
 */
export function renderBannerText() {
  try {
    const logo = getLogoLines().join('\n');
    return [
      logo,
      '',
      APP_INFO.tagline,
      '',
      `Version: ${APP_INFO.version}`,
      `Developed by: ${APP_INFO.developer}`
    ].join('\n');
  } catch {
    return [
      APP_INFO.name,
      APP_INFO.tagline,
      '',
      `Version: ${APP_INFO.version}`,
      `Developed by: ${APP_INFO.developer}`
    ].join('\n');
  }
}

/**
 * Display the prominent DEVPILOT ASCII logo in Neon Cyan with a subtle purple accent,
 * centered cleanly above minimal tagline, dynamic version, and developer credit.
 */
export function displayBanner() {
  const termWidth = getTerminalWidth();
  const blockWidth = Math.max(54, Math.min(termWidth, 72));

  console.log('');

  let logoLines = [];
  try {
    logoLines = getLogoLines();
  } catch {
    logoLines = [APP_INFO.name];
  }

  const widest = Math.max(...logoLines.map((l) => l.length));
  const alignWidth = Math.max(blockWidth, widest);
  const splitIdx = Math.ceil(logoLines.length * 0.65);

  logoLines.forEach((line, idx) => {
    const styled =
      idx < splitIdx
        ? palette.logoCyan.bold(line)
        : palette.logoPurple.bold(line);
    console.log(padCenterVisible(styled, alignWidth));
  });

  console.log('');
  console.log(padCenterVisible(palette.white(APP_INFO.tagline), alignWidth));
  console.log('');
  console.log(padCenterVisible(palette.gray(`Version: ${APP_INFO.version}`), alignWidth));
  console.log(padCenterVisible(palette.gray(`Developed by: ${APP_INFO.developer}`), alignWidth));
  console.log('');
  console.log(padCenterVisible(palette.gray('-'.repeat(Math.min(52, alignWidth))), alignWidth));
}
