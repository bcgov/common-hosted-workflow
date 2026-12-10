import type { N8nUser } from './user';

export type N8nEntityRecord = Record<string, unknown> & { id: string };
export type N8nUserRecord = Record<string, unknown> & { id: string; email: string };
export type N8nProjectRecord = N8nEntityRecord & {
  name: string;
  type: string;
  createdAt: string;
  updatedAt: string;
  icon: string | null;
  description: string | null;
  creatorId: string | null;
};

export type EntityMetadataLike = {
  tableName: string;
  columns: ReadonlyArray<{
    propertyName: string;
    databaseName: string;
  }>;
  relations?: ReadonlyArray<{
    joinColumns?: ReadonlyArray<{
      propertyName: string;
      databaseName: string;
    }>;
  }>;
};

export type BaseN8nRepositoryManager = {
  query: (sql: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>;
} & Record<string, unknown>;

export type BaseN8nRepository = {
  metadata: EntityMetadataLike;
  manager: BaseN8nRepositoryManager;
};

export type BaseN8nUserRepository = BaseN8nRepository & {
  findOne: (options: { where: { email: string } | { id: string }; relations?: string[] }) => Promise<N8nUser | null>;
  findOneBy: (where: { email: string }) => Promise<N8nUserRecord | null>;
  count: () => Promise<number>;
  createQueryBuilder: (alias: string) => QueryBuilderLike;
};

export type CreatePersonWithProjectData = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  disabled?: boolean;
  role?: { slug: string };
};

/**
 * n8n 3's `PersonRepository`. In n8n 3 the single `User` entity became a
 * single-table-inheritance root (`kind` discriminator) with `Person` and
 * `ServiceAccount` children; person-only operations moved to this repository,
 * which is compositional (no generic TypeORM surface, no `metadata`).
 */
export type BaseN8nPersonRepository = {
  findByEmail: (email: string) => Promise<N8nUser | null>;
  findByEmailWithRole: (email: string) => Promise<N8nUser | null>;
  createPersonWithProject: (person: CreatePersonWithProjectData) => Promise<{ user: N8nUser; project: unknown }>;
};

export type BaseN8nApiKeyRepository = BaseN8nRepository & {
  findOne: (options: {
    where: { apiKey: string; audience: string };
    relations: { user: { role: boolean } };
  }) => Promise<{ user: (N8nUserRecord & { disabled?: boolean; role?: { slug: string } }) | null } | null>;
};

export type QueryBuilderLike = {
  innerJoin: (join: string, alias: string) => QueryBuilderLike;
  where: (query: string, params: Record<string, unknown>) => QueryBuilderLike;
  andWhere: (query: string, params: Record<string, unknown>) => QueryBuilderLike;
  getCount: () => Promise<number>;
};

export type BaseN8nProjectRepository = BaseN8nRepository & {
  findOneBy: (where: { id: string }) => Promise<N8nProjectRecord | null>;
  getPersonalProjectForUser: (userId: string) => Promise<N8nProjectRecord | null>;
  getPersonalProjectForUserOrFail: (userId: string) => Promise<N8nProjectRecord>;
  create: (data: { name: string; type: string; creatorId: string }) => N8nProjectRecord;
  save: (entity: N8nProjectRecord) => Promise<N8nProjectRecord>;
};

export type BaseN8nProjectRelationRepository = BaseN8nRepository & {
  findProjectRole: (args: { userId: string; projectId: string }) => Promise<unknown>;
  findAllByUser: (userId: string) => Promise<Array<{ projectId: string }>>;
  save: (
    relation:
      | { projectId: string; userId: string; role: { slug: string } }
      | Array<{ projectId: string; userId: string; role: { slug: string } }>,
  ) => Promise<unknown>;
  delete: (criteria: { projectId: string; userId: string }) => Promise<unknown>;
};

export type BaseN8nWorkflowRepository = BaseN8nRepository & {
  findOneBy: (where: { id: string }) => Promise<N8nEntityRecord | null>;
  findOne: (options: { where: { id: string }; relations?: Record<string, boolean> }) => Promise<N8nEntityRecord | null>;
};

export type N8nCredentialRecord = N8nEntityRecord & {
  name: string;
  type: string;
  /** Encrypted credential blob (JSON, encrypted with n8n's instance key). */
  data: string;
};

export type BaseN8nCredentialRepository = BaseN8nRepository & {
  findOneBy: (where: { id: string }) => Promise<N8nCredentialRecord | null>;
};

export type BaseN8nRepositoryEntityManager = {
  delete: (entityName: string, criteria: unknown) => Promise<unknown>;
  create: (entityName: string, payload: Record<string, unknown>) => Record<string, unknown>;
  save: (value: unknown) => Promise<unknown>;
};

export type N8nWithTransaction = (
  manager: Record<string, unknown>,
  context: unknown,
  handler: (entityManager: BaseN8nRepositoryEntityManager) => Promise<void>,
) => Promise<void>;

export type BaseN8nSharedWorkflowRepository = BaseN8nRepository & {
  findProjectIds: (workflowId: string) => Promise<string[]>;
  create: (value: Record<string, unknown>) => Record<string, unknown>;
  save: (value: Record<string, unknown>) => Promise<unknown>;
  delete: (criteria: Record<string, unknown>) => Promise<unknown>;
};

export type BaseN8nExecutionRepository = BaseN8nRepository & {
  findSingleExecution: (
    id: string,
    options?: { includeData?: boolean; unflattenData?: boolean },
  ) => Promise<{ workflowId: string; status?: string; finished?: boolean; data?: unknown } | null | undefined>;
};

export type BaseN8nSharedCredentialRepository = BaseN8nRepository & {
  create: (value: Record<string, unknown>) => Record<string, unknown>;
  save: (value: Record<string, unknown>) => Promise<unknown>;
};

export type BaseN8nRepositories = {
  user: BaseN8nUserRepository;
  person: BaseN8nPersonRepository;
  apiKey: BaseN8nApiKeyRepository;
  project: BaseN8nProjectRepository;
  projectRelation: BaseN8nProjectRelationRepository;
  workflow: BaseN8nWorkflowRepository;
  credential: BaseN8nCredentialRepository;
  sharedWorkflow: BaseN8nSharedWorkflowRepository;
  sharedCredential: BaseN8nSharedCredentialRepository;
  execution: BaseN8nExecutionRepository;
  withTransaction: N8nWithTransaction;
};
