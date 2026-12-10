import type {
  BaseN8nApiKeyRepository,
  BaseN8nPersonRepository,
  BaseN8nUserRepository,
  CreatePersonWithProjectData,
  QueryBuilderLike,
} from '../../../api/types/n8n-adapters';
import type { N8nUser } from '../../../api/types/user';
import type { N8nUserEntity } from '../../../api/services/n8n-credentials.service';

const API_KEY_AUDIENCE = 'public-api'; // pragma: allowlist secret
const ADMIN_ROLE_SLUGS = ['global:owner', 'global:admin'] as const;

export class UserRepository {
  /**
   * `personRepository` / `apiKeyRepository` are the n8n 3 successors for the
   * person-only operations that n8n 2 exposed on `UserRepository` (the 3.x
   * `User` entity is now a single-table-inheritance root). The bootstrap
   * resolves all three repositories unconditionally, so they are required
   * here; the internals manifest fails the image build if the n8n 3 tokens
   * ever disappear.
   */
  constructor(
    private readonly userRepository: BaseN8nUserRepository,
    private readonly personRepository: BaseN8nPersonRepository,
    private readonly apiKeyRepository: BaseN8nApiKeyRepository,
  ) {}

  get metadata() {
    return this.userRepository.metadata;
  }

  async findByEmail(email: string, relations?: string[]) {
    if (relations === undefined) {
      return await this.personRepository.findByEmail(email);
    }
    if (relations.length === 1 && relations[0] === 'role') {
      return await this.personRepository.findByEmailWithRole(email);
    }
    // PersonRepository has no generic find for other relation sets.
    return await this.userRepository.findOne({ where: { email }, relations });
  }

  /** Loads an n8n user with its global role, as n8n's credential/project services require. */
  async findByIdWithRole(id: string): Promise<N8nUserEntity | null> {
    return (await this.userRepository.findOne({ where: { id }, relations: ['role'] })) as N8nUserEntity | null;
  }

  async getUserForApiKey(apiKey: string) {
    // n8n 3's own API-key auth strategy resolves the key record (filtered by
    // audience) and loads its user + role. `UserRepository.findByApiKey`
    // also exists upstream but does not filter by audience, so it must not
    // be used on its own here.
    const record = await this.apiKeyRepository.findOne({
      where: { apiKey, audience: API_KEY_AUDIENCE },
      relations: { user: { role: true } },
    });
    return record?.user ?? null;
  }

  async count(): Promise<number> {
    return await this.userRepository.count();
  }

  createQueryBuilder(alias: string): QueryBuilderLike {
    return this.userRepository.createQueryBuilder(alias);
  }

  async setUserDisabled(userId: string, disabled: boolean): Promise<void> {
    await this.userRepository.manager.query('UPDATE "user" SET "disabled" = $1 WHERE "id" = $2', [disabled, userId]);
  }

  async createUserWithProject(userData: CreatePersonWithProjectData): Promise<{ user: N8nUser }> {
    // `UserRepository.createUserWithProject` was removed in n8n 3;
    // `PersonRepository.createPersonWithProject` is its direct successor
    // (creates the person, their personal project, and the owner/viewer
    // project relation).
    const { user } = await this.personRepository.createPersonWithProject(userData);
    return { user };
  }

  /**
   * Returns the user ID of the first user with the given role slug, or null if none exists.
   * Used to resolve the global owner for tenant project sync.
   */
  async findUserIdByRoleSlug(roleSlug: string): Promise<string | null> {
    const rows = await this.userRepository.manager.query(`SELECT "id" FROM "user" WHERE "roleSlug" = $1 LIMIT 1`, [
      roleSlug,
    ]);
    return rows.length > 0 ? (rows[0].id as string) : null;
  }

  async findAdminEmails(): Promise<string[]> {
    const tableName = this.userRepository.metadata.tableName;
    const emailColumn = this.getColumnName('email');
    const roleSlugColumn = this.getColumnName('roleSlug');
    const disabledColumn = this.getColumnName('disabled');

    const rows = await this.userRepository.manager.query(
      `SELECT DISTINCT "${emailColumn}" FROM "${tableName}" WHERE "${roleSlugColumn}" IN ($1, $2) AND "${disabledColumn}" = $3 AND "${emailColumn}" IS NOT NULL`,
      [ADMIN_ROLE_SLUGS[0], ADMIN_ROLE_SLUGS[1], false],
    );

    return rows
      .map((row) => row[emailColumn])
      .filter((email): email is string => typeof email === 'string' && email.length > 0);
  }

  /**
   * Resolves display names for a batch of emails in a single query. The map is
   * keyed by lowercased email so callers can look up case-insensitively;
   * emails without a matching n8n user are simply absent.
   */
  async findUserNamesByEmails(emails: string[]): Promise<Map<string, { firstName: string; lastName: string }>> {
    const names = new Map<string, { firstName: string; lastName: string }>();
    const uniqueEmails = [...new Set(emails.map((email) => email.trim()).filter((email) => email.length > 0))];
    if (!uniqueEmails.length) {
      return names;
    }

    const tableName = this.userRepository.metadata.tableName;
    const emailColumn = this.getColumnName('email');
    const firstNameColumn = this.getColumnName('firstName');
    const lastNameColumn = this.getColumnName('lastName');

    const rows = await this.userRepository.manager.query(
      `SELECT "${emailColumn}", "${firstNameColumn}", "${lastNameColumn}" FROM "${tableName}" WHERE LOWER("${emailColumn}") = ANY($1)`,
      [uniqueEmails.map((email) => email.toLowerCase())],
    );

    for (const row of rows) {
      const email = row[emailColumn];
      if (typeof email === 'string') {
        names.set(email.toLowerCase(), {
          firstName: String(row[firstNameColumn] ?? ''),
          lastName: String(row[lastNameColumn] ?? ''),
        });
      }
    }
    return names;
  }

  private getColumnName(propertyName: string): string {
    const column = this.userRepository.metadata.columns.find((entry) => entry.propertyName === propertyName);
    if (column) {
      return column.databaseName;
    }

    for (const relation of this.userRepository.metadata.relations ?? []) {
      const joinColumn = relation.joinColumns?.find(
        (jc) => jc.propertyName === propertyName || jc.databaseName === propertyName,
      );
      if (joinColumn) {
        return joinColumn.databaseName;
      }
    }

    throw new Error(`Column metadata not found for user.${propertyName}`);
  }
}
