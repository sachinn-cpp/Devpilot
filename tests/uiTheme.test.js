import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_INFO } from '../src/config/settings.js';
import { displayBanner, renderBannerText } from '../src/ui/banner.js';
import { getScoreBand, renderScoreBar } from '../src/ui/score-bar.js';
import { stripAnsi } from '../src/ui/formatters.js';
import { theme } from '../src/ui/theme.js';
import { renderMenuSummary } from '../src/cli/menu.js';

describe('Clean Developer-Tool CLI UI & Theme', () => {
  it('retrieves version dynamically from package.json and credits Sachin Bhakat', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.equal(APP_INFO.version, pkg.version);
    assert.equal(APP_INFO.developer, 'Sachin Bhakat');
    assert.equal(APP_INFO.tagline, 'Your Personal Developer Career Assistant');
  });

  it('renders prominent DEVPILOT ASCII logo on startup screen without decorative boxes', () => {
    const plain = renderBannerText();
    assert.ok(plain.includes('____'));
    assert.ok(plain.includes('Your Personal Developer Career Assistant'));
    assert.ok(plain.includes(`Version: ${APP_INFO.version}`));
    assert.ok(plain.includes('Developed by: Sachin Bhakat'));

    const captured = [];
    const origLog = console.log;
    console.log = (...args) => captured.push(args.join(' '));
    try {
      displayBanner();
    } finally {
      console.log = origLog;
    }

    const output = stripAnsi(captured.join('\n'));
    assert.ok(output.includes('____'));
    assert.ok(output.includes('Your Personal Developer Career Assistant'));
    assert.ok(output.includes(`Version: ${APP_INFO.version}`));
    assert.ok(output.includes('Developed by: Sachin Bhakat'));
    assert.ok(!output.includes('╔'));
    assert.ok(!output.includes('╝'));
  });

  it('renders restrained score bars and bands across low, fair, and strong ranges', () => {
    assert.equal(getScoreBand(85).label, 'Strong');
    assert.equal(getScoreBand(60).label, 'Fair');
    assert.equal(getScoreBand(30).label, 'Low');

    const bar82 = stripAnsi(renderScoreBar(82, 20, { showPercent: true }));
    assert.ok(bar82.includes('['));
    assert.ok(bar82.includes(']'));
    assert.ok(bar82.includes('82%'));

    const bar30 = stripAnsi(renderScoreBar(30, 10));
    assert.ok(bar30.includes('30/100'));
    assert.ok(!bar30.includes('[LOW]'));
  });

  it('renders clean numbered menu options 1-10 and 0 without rainbow badges', () => {
    const captured = [];
    const origLog = console.log;
    console.log = (...args) => captured.push(args.join(' '));
    try {
      renderMenuSummary();
    } finally {
      console.log = origLog;
    }

    const out = stripAnsi(captured.join('\n'));
    assert.ok(out.includes('1. Resume ATS Analyzer'));
    assert.ok(out.includes('10. User Profile'));
    assert.ok(out.includes('0. Exit'));
    assert.equal(typeof theme.heading('Test'), 'string');
  });
});
