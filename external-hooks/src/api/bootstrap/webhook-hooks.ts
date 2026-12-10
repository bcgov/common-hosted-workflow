import { createRateLimitPreExecuteHandler } from './rate-limit-hook';

/**
 * Hook set for dedicated webhook processes.
 *
 * n8n 3 runs `workflow.preExecute` on the process that enqueues a run, so in
 * queue mode that is the webhook process for webhook-triggered executions.
 * Webhook pods must therefore load external hooks, but only this subset:
 * loading the main `api/hooks.cjs` would also run its `n8n.ready` handler
 * (webhook servers extend AbstractServer), which mounts the custom APIs,
 * OIDC routes, external UI and the internal API listener on every webhook
 * pod. Keep this file limited to hooks that are safe and required outside
 * the main process.
 */
export function createWebhookHookConfig() {
  return {
    workflow: {
      preExecute: [createRateLimitPreExecuteHandler()],
    },
  };
}
