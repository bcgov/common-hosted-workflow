import type { WilTriggerTarget } from '@/services/backend/trigger-types';

/** A published workflow with a WIL Trigger node, as listed by GET /ui-api/wil/trigger-targets. */
export function makeTriggerTarget(overrides: Partial<WilTriggerTarget> = {}): WilTriggerTarget {
  return {
    workflowId: 'wf1',
    workflowName: 'Approvals',
    projectId: 'p1',
    nodeId: 'n1',
    nodeName: 'WIL Trigger',
    label: 'Approve request',
    description: '',
    acceptedSources: ['button'],
    inputSource: 'workflowInputs',
    inputSchema: [],
    respondMode: 'immediately',
    responseTimeoutSec: 30,
    ...overrides,
  };
}
