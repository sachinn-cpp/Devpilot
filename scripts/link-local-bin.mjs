import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BIN_DIR = path.join(ROOT, 'node_modules', '.bin');
const ENTRY = path.join(ROOT, 'src', 'index.js');

if (!fs.existsSync(ENTRY) || !fs.existsSync(path.join(ROOT, 'node_modules'))) {
  process.exit(0);
}

fs.mkdirSync(BIN_DIR, { recursive: true });

// POSIX sh shim (Git Bash / WSL / macOS / Linux)
const shShim = `#!/bin/sh
basedir=$(dirname "$(echo "$0" | sed -e 's,\\\\,/,g')")
exec node "$basedir/../../src/index.js" "$@"
`;
const shPath = path.join(BIN_DIR, 'devpilot');
fs.writeFileSync(shPath, shShim, 'utf8');
try {
  fs.chmodSync(shPath, 0o755);
} catch {
  // Ignore chmod on Windows
}

// Windows cmd shim (used by npx and cmd.exe)
const cmdShim = `@ECHO off\r\nGOTO :start\r\n:find_dp0\r\nSET dp0=%~dp0\r\nEXIT /b\r\n:start\r\nSETLOCAL\r\nCALL :find_dp0\r\nnode "%dp0%..\\..\\src\\index.js" %*\r\n`;
fs.writeFileSync(path.join(BIN_DIR, 'devpilot.cmd'), cmdShim, 'utf8');

// PowerShell shim (used when invoking from PowerShell via .\node_modules\.bin\devpilot or npx)
const ps1Shim = `#!/usr/bin/env pwsh
$basedir = Split-Path $MyInvocation.MyCommand.Definition -Parent
& node "$basedir/../../src/index.js" @args
exit $LASTEXITCODE
`;
fs.writeFileSync(path.join(BIN_DIR, 'devpilot.ps1'), ps1Shim, 'utf8');
