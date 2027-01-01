import { describe, expect, it } from 'vitest';
import { authorizeWorkerRequest, isWorkerSecretValid } from './worker-auth';

describe('worker secret verification', () => {
  it('accepts only the exact trimmed secret', () => {
    expect(isWorkerSecretValid(' worker-secret ', 'worker-secret')).toBe(true);
    expect(isWorkerSecretValid('wrong-secret', 'worker-secret')).toBe(false);
    expect(isWorkerSecretValid('', 'worker-secret')).toBe(false);
    expect(isWorkerSecretValid('worker-secret', '')).toBe(false);
    expect(isWorkerSecretValid(null, 'worker-secret')).toBe(false);
  });
});

describe('authorizeWorkerRequest', () => {
  it('requires a secret in production', async () => {
    await expect(
      authorizeWorkerRequest({
        headerValue: 'anything',
        secret: '   ',
        nodeEnv: 'production',
        getUser: async () => true,
      }),
    ).resolves.toEqual({ status: 'secret_required' });
  });

  it('does not fall back to a user session in production', async () => {
    await expect(
      authorizeWorkerRequest({
        headerValue: 'wrong',
        secret: 'worker-secret',
        nodeEnv: 'production',
        getUser: async () => true,
      }),
    ).resolves.toEqual({ status: 'unauthorized' });

    await expect(
      authorizeWorkerRequest({
        headerValue: 'worker-secret',
        secret: 'worker-secret',
        nodeEnv: 'production',
      }),
    ).resolves.toEqual({ status: 'authorized' });
  });

  it('never falls back to a user session when a secret is configured, even outside production', async () => {
    await expect(
      authorizeWorkerRequest({
        headerValue: 'wrong',
        secret: 'worker-secret',
        nodeEnv: 'development',
        allowUserFallback: true,
        getUser: async () => true,
      }),
    ).resolves.toEqual({ status: 'unauthorized' });
  });

  it('keeps the session fallback only for loopback development', async () => {
    await expect(
      authorizeWorkerRequest({
        headerValue: null,
        secret: '',
        nodeEnv: 'development',
        allowUserFallback: true,
        getUser: async () => true,
      }),
    ).resolves.toEqual({ status: 'authorized' });

    await expect(
      authorizeWorkerRequest({
        headerValue: null,
        secret: '',
        nodeEnv: 'development',
        allowUserFallback: false,
        getUser: async () => true,
      }),
    ).resolves.toEqual({ status: 'unauthorized' });

    await expect(
      authorizeWorkerRequest({
        headerValue: null,
        secret: '',
        nodeEnv: 'development',
        allowUserFallback: true,
        getUser: async () => false,
      }),
    ).resolves.toEqual({ status: 'unauthorized' });
  });
});
