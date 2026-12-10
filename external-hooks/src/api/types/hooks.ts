export type WorkflowNode = {
  credentials?: Record<string, { id?: string | null } | null>;
};

export interface IWorkflowBase {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
  isArchived: boolean;
  createdAt: Date;
  startedAt?: Date;
  updatedAt: Date;
  nodes: any[];
  connections: any;
  settings?: any;
  staticData?: any;
  pinData?: any;
  versionId?: string;
  activeVersionId: string | null;
  activeVersion?: any | null;
  versionCounter?: number;
  meta?: any;
  /** Optional here because IWorkflowBase is used in contexts where node groups
   * are irrelevant (executions, telemetry, tests). The DB column is NOT NULL
   * with default `[]` and `WorkflowEntity` has this as required. */
  nodeGroups?: any[];
}

/**
 * The workflow execution context n8n passes as the third `workflow.preExecute` argument.
 */
export interface IWorkflowExecuteContext {
  getWorkflowTags(workflowId: string): Promise<string[]>;
  resolveIsTriggerNodeType(type: string, typeVersion?: number): boolean;
}

/**
 * n8n runs `workflow.preExecute` before creating a new execution. In queue mode,
 * top-level runs fire it in the enqueueing process and sub-workflows fire it in
 * the executing process. A throwing hook aborts the run.
 *
 * `workflow` is the executing workflow; hooks here only rely on its id.
 * `mode` holds n8n's WorkflowExecuteMode values ('trigger', 'webhook',
 * 'manual', 'internal', 'evaluation', 'eval_manual', ...) — kept a plain
 * string so the hook keeps compiling as n8n adds modes.
 */
export type WorkflowPreExecuteHook = (
  workflow: Pick<IWorkflowBase, 'id'>,
  mode: string,
  workflowContext?: IWorkflowExecuteContext,
  source?: string,
) => Promise<void>;
