import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@config', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/config')>();
  return { ...original, READONLY_MODE: true };
});

type HookFn = (...args: unknown[]) => unknown;
type HookConfig = Record<string, Record<string, HookFn[]>>;

let hooks: HookConfig;

describe('n8n hook registration in read-only mode', () => {
  // The first import pulls in the whole route tree, which is slow on a cold start.
  beforeAll(async () => {
    const imported = (await import('../../src/api/hooks')) as unknown as { default?: HookConfig } & HookConfig;
    hooks = (imported.default ?? imported) as HookConfig;
  }, 30_000);

  it.each([
    ['workflow', 'create'],
    ['workflow', 'update'],
    ['workflow', 'delete'],
    ['credentials', 'create'],
    ['credentials', 'update'],
    ['credentials', 'delete'],
  ])('blocks %s.%s', (area, event) => {
    expect(hooks[area][event]).toHaveLength(1);
    expect(() => hooks[area][event][0]()).toThrow(expect.objectContaining({ statusCode: 503 }));
  });

  it('leaves activating and deactivating a workflow alone so safe workflows keep starting', async () => {
    expect(hooks.workflow.activate).toBeUndefined();
    expect(hooks.workflow.deactivate).toBeUndefined();
  });

  it('keeps the existing hooks', async () => {
    expect(hooks.workflow.afterUpdate).toHaveLength(1);
    expect(hooks.n8n.ready).toHaveLength(1);
    expect(hooks.n8n.stop).toHaveLength(1);
    expect(hooks.frontend.settings).toHaveLength(1);
  });
});
