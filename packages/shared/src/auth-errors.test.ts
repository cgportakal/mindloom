import { describe, expect, it } from 'vitest';
import { authErrorMessage, classifyAuthError } from './auth-errors';
import { getMessages } from './i18n';

describe('classifyAuthError', () => {
  it('maps credential and email confirmation failures', () => {
    expect(classifyAuthError({ code: 'invalid_credentials' })).toBe('INVALID_CREDENTIALS');
    expect(classifyAuthError({ message: 'Invalid login credentials' })).toBe(
      'INVALID_CREDENTIALS',
    );
    expect(classifyAuthError({ code: 'email_not_confirmed' })).toBe('EMAIL_NOT_CONFIRMED');
    expect(classifyAuthError(new Error('Email not confirmed'))).toBe('EMAIL_NOT_CONFIRMED');
  });

  it('maps rate limits from codes, status and messages', () => {
    expect(classifyAuthError({ status: 429 })).toBe('RATE_LIMIT');
    expect(classifyAuthError({ code: 'over_email_send_rate_limit' })).toBe('RATE_LIMIT');
    expect(classifyAuthError(new Error('Too many requests'))).toBe('RATE_LIMIT');
  });

  it('maps invalid or expired links and codes', () => {
    expect(classifyAuthError({ code: 'otp_expired' })).toBe('INVALID_LINK');
    expect(classifyAuthError({ code: 'flow_state_expired' })).toBe('INVALID_LINK');
    expect(classifyAuthError(new Error('Email link is invalid or has expired'))).toBe(
      'INVALID_LINK',
    );
  });

  it('maps invalid email, missing code and network errors', () => {
    expect(classifyAuthError({ code: 'email_address_invalid' })).toBe('INVALID_EMAIL');
    expect(classifyAuthError(new Error('Unable to validate email address'))).toBe(
      'INVALID_EMAIL',
    );
    expect(classifyAuthError({ code: 'MISSING_AUTH_CODE' })).toBe('MISSING_CODE');
    expect(classifyAuthError(new TypeError('Network request failed'))).toBe('NETWORK');
    expect(classifyAuthError({ message: 'Failed to fetch' })).toBe('NETWORK');
    expect(classifyAuthError({ status: 0 })).toBe('NETWORK');
  });

  it('falls back to UNKNOWN for unrecognized failures', () => {
    expect(classifyAuthError(new Error('something else'))).toBe('UNKNOWN');
    expect(classifyAuthError(null)).toBe('UNKNOWN');
  });
});

describe('authErrorMessage', () => {
  it('returns localized messages for both locales', () => {
    const tr = getMessages('tr');
    const en = getMessages('en');

    expect(authErrorMessage({ code: 'invalid_credentials' }, tr)).toBe(
      tr.authErrorInvalidCredentials,
    );
    expect(authErrorMessage({ code: 'invalid_credentials' }, en)).toBe(
      en.authErrorInvalidCredentials,
    );
    expect(authErrorMessage(new Error('Network request failed'), en)).toBe(
      en.authErrorNetwork,
    );
    expect(authErrorMessage({ code: 'otp_expired' }, tr)).toBe(tr.authErrorInvalidLink);
  });

  it('uses the explicit fallback only for unknown errors', () => {
    const messages = getMessages('tr');
    const fallback = messages.mobileAutoLoginFailed;

    expect(authErrorMessage(new Error('odd failure'), messages, fallback)).toBe(fallback);
    expect(authErrorMessage(new Error('Network request failed'), messages, fallback)).toBe(
      messages.authErrorNetwork,
    );
  });
});
