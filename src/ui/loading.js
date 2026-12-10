import ora from 'ora';
import { palette } from './colors.js';

export function createSpinner(text) {
  return ora({
    text: palette.gray(text),
    color: 'cyan'
  });
}

export async function runStartupSequence() {
  // Minimal startup screen requires no artificial boot animation.
}
