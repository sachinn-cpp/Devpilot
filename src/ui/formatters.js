import { palette } from './colors.js';
import { theme } from './theme.js';
import { formatUserError } from '../utils/errors.js';

const ESC = String.fromCharCode(27);
const ANSI_REGEX = new RegExp(`${ESC}\\[[0-9;]*m`, 'g');

export function stripAnsi(str) {
  return String(str ?? '').replace(ANSI_REGEX, '');
}

export function visibleLength(str) {
  return stripAnsi(str).length;
}

export function getTerminalWidth() {
  const cols = process.stdout && process.stdout.columns ? process.stdout.columns : 80;
  return Math.max(46, Math.min(cols, 76));
}

export function divider(char = '-', length = 44) {
  const safeLen = Math.min(length, getTerminalWidth());
  return theme.separator(char.repeat(safeLen));
}

export function padCenterVisible(text, targetWidth) {
  const len = visibleLength(text);
  if (len >= targetWidth) return text;
  const left = Math.floor((targetWidth - len) / 2);
  return `${' '.repeat(left)}${text}`;
}

export function printHeader(title, subtitle = '') {
  console.log('');
  console.log(theme.heading(title));
  if (subtitle) {
    console.log(theme.muted(subtitle));
  }
  console.log(divider('-', 44));
}

export function printSection(title, colorFn = theme.subheading) {
  console.log('');
  console.log(colorFn(title));
}

export function printKeyValue(label, value, labelWidth = 17, valueColorFn = null) {
  const cleanLabel = String(label).replace(/:$/, '');
  const padded = cleanLabel.padEnd(labelWidth);
  const renderedVal = valueColorFn ? valueColorFn(value) : palette.white(value);
  console.log(`${theme.label(`${padded}:`)} ${renderedVal}`);
}

export function printMetricRow(label, valueText, labelWidth = 26, valueColorFn = null) {
  const padded = String(label).padEnd(labelWidth);
  const rendered = valueColorFn ? valueColorFn(valueText) : palette.white(valueText);
  console.log(`${palette.white(padded)} ${rendered}`);
}

export function printList(items, bullet = '-', colorFn = palette.white) {
  if (!items || items.length === 0) {
    console.log(palette.gray('  None'));
    return;
  }
  for (const item of items) {
    console.log(`${colorFn(bullet)} ${palette.white(item)}`);
  }
}

export function printSuccess(message) {
  console.log(theme.success(message));
}

export function printWarning(message) {
  console.log(theme.warning(`Warning: ${message}`));
}

export function printInfo(message) {
  console.log(theme.info(message));
}

export function printError(error) {
  console.error(theme.error(`Error: ${formatUserError(error)}`));
}
