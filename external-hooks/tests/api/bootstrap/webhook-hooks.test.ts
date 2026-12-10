import { describe, expect, it } from 'vitest';
import { createWebhookHookConfig } from '../../../src/api/bootstrap/webhook-hooks';

describe('createWebhookHookConfig', () => {
  it('registers only the rate-limit preExecute hook', () => {
    const hooks = createWebhookHookConfig();

    // Webhook pods must not load the main hooks file: its n8n.ready handler
    // would mount the custom APIs, OIDC routes, external UI and the internal
    // API listener on every webhook pod.
    expect(Object.keys(hooks)).toEqual(['workflow']);
    expect(Object.keys(hooks.workflow)).toEqual(['preExecute']);
    expect(hooks.workflow.preExecute).toHaveLength(1);
    expect(hooks.workflow.preExecute[0]).toBeTypeOf('function');
  });
});
