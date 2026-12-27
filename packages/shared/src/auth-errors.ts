import type { Messages } from './i18n';

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'RATE_LIMIT'
  | 'INVALID_LINK'
  | 'INVALID_EMAIL'
  | 'MISSING_CODE'
  | 'NETWORK'
  | 'UNKNOWN';

interface AuthErrorLike {
  code?: string | null;
  status?: number | null;
  message?: string | null;
}

function readAuthErrorLike(error: unknown): AuthErrorLike {
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    return {
      code: typeof record.code === 'string' ? record.code : null,
      status: typeof record.status === 'number' ? record.status : null,
      message: typeof record.message === 'string' ? record.message : null,
    };
  }

  if (typeof error === 'string') {
    return { message: error };
  }

  return {};
}

const RATE_LIMIT_CODES = new Set([
  'over_email_send_rate_limit',
  'over_request_rate_limit',
  'over_sms_send_rate_limit',
]);

const INVALID_LINK_CODES = new Set([
  'otp_expired',
  'flow_state_expired',
  'flow_state_not_found',
  'invalid_grant',
  'bad_code_verifier',
  'bad_oauth_state',
  'pkce_code_verifier_not_found',
]);

const INVALID_EMAIL_CODES = new Set(['email_address_invalid', 'validation_failed']);

export function classifyAuthError(error: unknown): AuthErrorCode {
  const { code, status, message } = readAuthErrorLike(error);
  const normalizedCode = code?.trim().toLowerCase() ?? '';
  const normalizedMessage = message?.trim().toLowerCase() ?? '';

  if (normalizedCode === 'missing_auth_code') {
    return 'MISSING_CODE';
  }

  if (
    normalizedCode === 'invalid_credentials' ||
    normalizedCode === 'invalid_login_credentials' ||
    /invalid login credentials|invalid credentials/i.test(normalizedMessage)
  ) {
    return 'INVALID_CREDENTIALS';
  }

  if (
    normalizedCode === 'email_not_confirmed' ||
    /email.*not confirmed|confirm.*email/i.test(normalizedMessage)
  ) {
    return 'EMAIL_NOT_CONFIRMED';
  }

  if (
    status === 429 ||
    RATE_LIMIT_CODES.has(normalizedCode) ||
    /rate limit|too many requests|only request this after|security purposes/i.test(
      normalizedMessage,
    )
  ) {
    return 'RATE_LIMIT';
  }

  if (
    INVALID_LINK_CODES.has(normalizedCode) ||
    /(expired|invalid).*(link|code|token)|(link|code|token).*(expired|invalid)/i.test(
      normalizedMessage,
    )
  ) {
    return 'INVALID_LINK';
  }

  if (
    INVALID_EMAIL_CODES.has(normalizedCode) ||
    /invalid email|unable to validate email|email address.*invalid/i.test(normalizedMessage)
  ) {
    return 'INVALID_EMAIL';
  }

  if (
    normalizedCode === 'request_timeout' ||
    normalizedCode === 'network_error' ||
    status === 0 ||
    /network|failed to fetch|fetch failed|timeout|abort|offline|dns/i.test(normalizedMessage)
  ) {
    return 'NETWORK';
  }

  return 'UNKNOWN';
}

export function authErrorMessage(
  error: unknown,
  messages: Messages,
  fallback?: string,
): string {
  switch (classifyAuthError(error)) {
    case 'INVALID_CREDENTIALS':
      return messages.authErrorInvalidCredentials;
    case 'EMAIL_NOT_CONFIRMED':
      return messages.authErrorEmailNotConfirmed;
    case 'RATE_LIMIT':
      return messages.authErrorRateLimit;
    case 'INVALID_LINK':
      return messages.authErrorInvalidLink;
    case 'INVALID_EMAIL':
      return messages.authErrorInvalidEmail;
    case 'MISSING_CODE':
      return messages.authErrorMissingCode;
    case 'NETWORK':
      return messages.authErrorNetwork;
    case 'UNKNOWN':
    default:
      return fallback ?? messages.authErrorGeneric;
  }
}
