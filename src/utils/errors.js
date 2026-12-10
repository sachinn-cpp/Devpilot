export class DevPilotError extends Error {
  constructor(message, code = 'DEVPILOT_ERROR', cause = null) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    if (cause) {
      this.cause = cause;
    }
  }
}

export class ValidationError extends DevPilotError {
  constructor(message, cause = null) {
    super(message, 'VALIDATION_ERROR', cause);
  }
}

export class FileError extends DevPilotError {
  constructor(message, cause = null) {
    super(message, 'FILE_ERROR', cause);
  }
}

export class NetworkError extends DevPilotError {
  constructor(message, cause = null) {
    super(message, 'NETWORK_ERROR', cause);
  }
}

export class RateLimitError extends DevPilotError {
  constructor(message, resetAt = null, cause = null) {
    super(message, 'RATE_LIMIT_ERROR', cause);
    this.resetAt = resetAt;
  }
}

export class DatabaseError extends DevPilotError {
  constructor(message, cause = null) {
    super(message, 'DATABASE_ERROR', cause);
  }
}

export class AIServiceError extends DevPilotError {
  constructor(message, provider = null, cause = null) {
    super(message, 'AI_SERVICE_ERROR', cause);
    this.provider = provider;
  }
}

/**
 * Redact common API keys or bearer tokens from strings so secrets are never logged.
 */
export function redactSecrets(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, '[REDACTED_OPENAI_KEY]')
    .replace(/gh[pousr]_[0-9A-Za-z]{20,}/g, '[REDACTED_GITHUB_TOKEN]')
    .replace(/(Bearer\s+)[0-9A-Za-z._-]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

export function formatUserError(error) {
  if (!error) return 'An unknown error occurred.';
  const raw = error instanceof Error ? error.message : String(error);
  return redactSecrets(raw);
}
