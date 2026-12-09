import { describe, expect, it } from 'vitest';
import { buildActionDetailPath, buildWilTabPath, isWilTab, WIL_ACTIONS_PATH } from '../../src/lib/wil-links';

describe('buildActionDetailPath', () => {
  it('builds the deep-link route without the app base path', () => {
    expect(buildActionDetailPath('tenant-1', 'action-1')).toBe(
      '/workflow-interaction/tenants/tenant-1/actions/action-1',
    );
  });

  it('encodes IDs so they cannot alter the path', () => {
    expect(buildActionDetailPath('a/b', 'c?d')).toBe('/workflow-interaction/tenants/a%2Fb/actions/c%3Fd');
  });

  it('exposes the action list path used by "Back to actions"', () => {
    expect(WIL_ACTIONS_PATH).toBe('/workflow-interaction');
  });
});

describe('buildWilTabPath', () => {
  it('builds /workflow-interaction/<tenant>/<tab>, defaulting to actions', () => {
    expect(buildWilTabPath('t-1')).toBe('/workflow-interaction/t-1/actions');
    expect(buildWilTabPath('t-1', 'triggers')).toBe('/workflow-interaction/t-1/triggers');
  });

  it('encodes the tenant ID', () => {
    expect(buildWilTabPath('a/b', 'messages')).toBe('/workflow-interaction/a%2Fb/messages');
  });

  it('isWilTab accepts only known tabs', () => {
    expect(isWilTab('messages')).toBe(true);
    expect(isWilTab('nope')).toBe(false);
    expect(isWilTab(undefined)).toBe(false);
  });
});
