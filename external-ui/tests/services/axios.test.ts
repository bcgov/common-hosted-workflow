import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearStoredAppToken, instance, onSessionExpired, setStoredAppToken } from '@/services/backend/axios';
import { getRateLimitTimezone, setRateLimitTimezone } from '@/lib/rate-limit';

describe('API period timezone synchronization', () => {
  afterEach(() => setRateLimitTimezone('America/Vancouver'));

  it('sets the enforcement timezone before resolving response data', async () => {
    await instance.get('/ui-api/projects', {
      adapter: async (config) => ({
        config,
        status: 200,
        statusText: 'OK',
        data: { data: [] },
        headers: { 'x-rate-limit-timezone': 'Pacific/Kiritimati' },
      }),
    });
    expect(getRateLimitTimezone()).toBe('Pacific/Kiritimati');
  });
});

describe('session expiry (401)', () => {
  const unauthorized = (config: never) =>
    Promise.reject(
      Object.assign(new Error('Unauthorized'), {
        isAxiosError: true,
        config,
        response: { status: 401, data: {}, headers: {}, config, statusText: 'Unauthorized' },
      }),
    );

  let expired = vi.fn();
  let unregister: () => void = () => undefined;

  beforeEach(() => {
    expired = vi.fn();
    unregister = onSessionExpired(expired);
  });

  afterEach(() => {
    unregister();
    clearStoredAppToken();
  });

  it('clears the token and flags the session as expired on a 401 with a token', async () => {
    setStoredAppToken('t');
    await expect(instance.get('/ui-api/wil/actions', { adapter: unauthorized })).rejects.toThrow();
    expect(globalThis.localStorage.getItem('external-ui.auth-token')).toBeNull();
    expect(expired).toHaveBeenCalledOnce();
  });

  it('ignores a 401 on the session endpoint and when no token was held', async () => {
    setStoredAppToken('t');
    await expect(instance.get('/ui-api/session', { adapter: unauthorized })).rejects.toThrow();
    await expect(instance.get('/ui-api/auth/exchange', { adapter: unauthorized })).rejects.toThrow();
    clearStoredAppToken();
    await expect(instance.get('/ui-api/wil/actions', { adapter: unauthorized })).rejects.toThrow();
    expect(expired).not.toHaveBeenCalled();
  });

  it('matches exempt endpoints exactly, not by substring', async () => {
    setStoredAppToken('t');
    await expect(instance.get('/ui-api/sessions-report', { adapter: unauthorized })).rejects.toThrow();
    expect(expired).toHaveBeenCalledOnce();
  });
});
