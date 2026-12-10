import fs from 'node:fs';
import path from 'node:path';
import { LIMITS } from '../config/settings.js';
import { FileError, ValidationError } from './errors.js';

/**
 * Strip surrounding quotes (common when dragging files into Windows terminal)
 * and resolve to an absolute path.
 */
export function normalizeFilePath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') {
    throw new ValidationError('File path is required.');
  }
  const cleaned = rawPath.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) {
    throw new ValidationError('File path cannot be empty.');
  }
  return path.resolve(cleaned);
}

/**
 * Validate a PDF resume path: existence, regular file, extension, size, and PDF magic header.
 */
export function validatePdfFile(rawPath) {
  const resolved = normalizeFilePath(rawPath);

  if (!fs.existsSync(resolved)) {
    throw new FileError(`PDF file not found: ${resolved}`);
  }

  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch (err) {
    throw new FileError(`Unable to access file "${resolved}": ${err.message}`, err);
  }

  if (!stat.isFile()) {
    throw new FileError(`Path is not a file: ${resolved}`);
  }

  if (path.extname(resolved).toLowerCase() !== '.pdf') {
    throw new ValidationError('Only .pdf files are supported for resume analysis.');
  }

  if (stat.size === 0) {
    throw new FileError('The PDF file is empty (0 bytes).');
  }

  if (stat.size > LIMITS.maxPdfBytes) {
    const maxMb = Math.round(LIMITS.maxPdfBytes / (1024 * 1024));
    throw new FileError(`PDF file exceeds the maximum allowed size of ${maxMb} MB.`);
  }

  // Verify %PDF- magic bytes without executing or parsing full content
  const fd = fs.openSync(resolved, 'r');
  try {
    const headerBuf = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, headerBuf, 0, 5, 0);
    if (bytesRead < 5 || headerBuf.toString('ascii') !== '%PDF-') {
      throw new FileError('Invalid PDF file: missing %PDF- header signature.');
    }
  } finally {
    fs.closeSync(fd);
  }

  return { path: resolved, sizeBytes: stat.size };
}

/**
 * Resolve job description input: either a readable text/markdown file path or raw text.
 */
export function resolveTextOrFileInput(input, minLength = LIMITS.minJobDescLength) {
  if (!input || typeof input !== 'string') {
    throw new ValidationError('Input text or file path is required.');
  }

  const cleaned = input.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) {
    throw new ValidationError('Input cannot be empty.');
  }

  // Check if input refers to an existing file on disk
  const possiblePath = path.resolve(cleaned);
  if (fs.existsSync(possiblePath)) {
    const stat = fs.statSync(possiblePath);
    if (!stat.isFile()) {
      throw new FileError(`Expected a file, got a directory: ${possiblePath}`);
    }
    const ext = path.extname(possiblePath).toLowerCase();
    const allowedExt = new Set(['.txt', '.md', '.text', '']);
    if (!allowedExt.has(ext)) {
      throw new ValidationError(
        `Unsupported text file type "${ext}". Supported extensions: .txt, .md`
      );
    }
    if (stat.size > LIMITS.maxTextFileBytes) {
      throw new FileError('Text file exceeds the 1 MB size limit.');
    }
    const content = fs.readFileSync(possiblePath, 'utf8').trim();
    if (content.length < minLength) {
      throw new ValidationError(
        `Text file content is too short (minimum ${minLength} characters).`
      );
    }
    return { source: 'file', path: possiblePath, text: content };
  }

  if (cleaned.length < minLength) {
    throw new ValidationError(
      `Input text is too short (minimum ${minLength} characters). If you meant a file path, verify the path exists.`
    );
  }

  return { source: 'text', path: null, text: cleaned };
}

/**
 * Extract and validate a GitHub username from a handle or profile URL.
 */
export function validateGitHubUsername(input) {
  if (!input || typeof input !== 'string') {
    throw new ValidationError('GitHub username or profile URL is required.');
  }
  let candidate = input.trim();

  // Strip URL prefix if provided
  const urlMatch = candidate.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)\/?/i);
  if (urlMatch) {
    candidate = urlMatch[1];
  } else if (candidate.includes('github.com')) {
    throw new ValidationError('Invalid GitHub profile URL format.');
  }

  // Strip leading @ if user typed @username
  candidate = candidate.replace(/^@/, '');

  const githubUsernameRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
  if (!githubUsernameRegex.test(candidate)) {
    throw new ValidationError(
      `Invalid GitHub username "${candidate}". Usernames may contain alphanumeric characters or single hyphens (max 39 chars).`
    );
  }

  return candidate;
}

export function validateOptionalEmail(email) {
  if (!email || !email.trim()) return '';
  const trimmed = email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    throw new ValidationError('Invalid email address format.');
  }
  return trimmed;
}

export function validateNumberRange(value, min, max, label = 'Value') {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new ValidationError(`${label} must be a number between ${min} and ${max}.`);
  }
  return num;
}

export function sanitizeFilename(name) {
  if (!name || typeof name !== 'string') return 'report';
  const withoutControl = Array.from(name)
    .map((ch) => (ch.charCodeAt(0) < 32 ? '-' : ch))
    .join('');
  const safe = withoutControl
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return safe.slice(0, 80) || 'report';
}
