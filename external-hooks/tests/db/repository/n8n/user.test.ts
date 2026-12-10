import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserRepository } from '../../../../src/db/repository/n8n/user';
import { getColumnName } from '../../../../src/db/repository/n8n/sql';

const userMetadata = {
  tableName: 'user',
  columns: [
    { propertyName: 'id', databaseName: 'id' },
    { propertyName: 'email', databaseName: 'email' },
    { propertyName: 'disabled', databaseName: 'disabled' },
  ],
  relations: [],
};

function makeRawUser(overrides: Record<string, unknown> = {}) {
  return {
    metadata: userMetadata,
    manager: { query: vi.fn().mockResolvedValue([]) },
    findOne: vi.fn(),
    count: vi.fn().mockResolvedValue(7),
    ...overrides,
  } as any;
}

function makePerson(overrides: Record<string, unknown> = {}) {
  return {
    findByEmail: vi.fn().mockResolvedValue({ id: 'person-by-email' }),
    findByEmailWithRole: vi.fn().mockResolvedValue({ id: 'person-with-role', role: { slug: 'global:member' } }),
    createPersonWithProject: vi
      .fn()
      .mockResolvedValue({ user: { id: 'created-person' }, project: { id: 'created-project' } }),
    ...overrides,
  } as any;
}

function makeApiKey(overrides: Record<string, unknown> = {}) {
  return {
    findOne: vi.fn().mockResolvedValue({ user: { id: 'key-owner', role: { slug: 'global:admin' } } }),
    ...overrides,
  } as any;
}

const newUserData = {
  email: 'new@example.com',
  firstName: 'New',
  lastName: 'User',
  password: 'secret', // pragma: allowlist secret
  disabled: false,
  role: { slug: 'global:member' },
};

describe('UserRepository.createUserWithProject (n8n 3 PersonRepository delegation)', () => {
  it('delegates to PersonRepository.createPersonWithProject and returns only the user', async () => {
    const person = makePerson();
    const repo = new UserRepository(makeRawUser(), person, makeApiKey());

    const result = await repo.createUserWithProject(newUserData);

    expect(person.createPersonWithProject).toHaveBeenCalledWith(newUserData);
    expect(result).toEqual({ user: { id: 'created-person' } });
  });
});

describe('UserRepository.getUserForApiKey', () => {
  it('resolves the key through ApiKeyRepository filtered by the public-api audience', async () => {
    const apiKey = makeApiKey();
    const repo = new UserRepository(makeRawUser(), makePerson(), apiKey);

    const caller = await repo.getUserForApiKey('key-123');

    expect(apiKey.findOne).toHaveBeenCalledWith({
      where: { apiKey: 'key-123', audience: 'public-api' }, // pragma: allowlist secret
      relations: { user: { role: true } },
    });
    expect(caller).toEqual({ id: 'key-owner', role: { slug: 'global:admin' } });
  });

  it('returns null when the API key record does not exist', async () => {
    const apiKey = makeApiKey({ findOne: vi.fn().mockResolvedValue(null) });
    const repo = new UserRepository(makeRawUser(), makePerson(), apiKey);

    await expect(repo.getUserForApiKey('missing')).resolves.toBeNull();
  });
});

describe('UserRepository.count and findByIdWithRole', () => {
  it('count delegates to the repository count', async () => {
    const rawUser = makeRawUser();
    const repo = new UserRepository(rawUser, makePerson(), makeApiKey());

    await expect(repo.count()).resolves.toBe(7);
    expect(rawUser.count).toHaveBeenCalledTimes(1);
  });

  it('findByIdWithRole loads the user with the role relation', async () => {
    const rawUser = makeRawUser({ findOne: vi.fn().mockResolvedValue({ id: 'u1', role: { slug: 'global:owner' } }) });
    const repo = new UserRepository(rawUser, makePerson(), makeApiKey());

    const user = await repo.findByIdWithRole('u1');

    expect(rawUser.findOne).toHaveBeenCalledWith({ where: { id: 'u1' }, relations: ['role'] });
    expect(user).toEqual({ id: 'u1', role: { slug: 'global:owner' } });
  });
});

describe('UserRepository.findByEmail', () => {
  let person: ReturnType<typeof makePerson>;
  let rawUser: ReturnType<typeof makeRawUser>;
  let repo: UserRepository;

  beforeEach(() => {
    person = makePerson();
    rawUser = makeRawUser({ findOne: vi.fn().mockResolvedValue({ id: 'legacy' }) });
    repo = new UserRepository(rawUser, person, makeApiKey());
  });

  it('uses findByEmailWithRole when only the role relation is requested', async () => {
    const user = await repo.findByEmail('a@example.com', ['role']);

    expect(person.findByEmailWithRole).toHaveBeenCalledWith('a@example.com');
    expect(user).toEqual({ id: 'person-with-role', role: { slug: 'global:member' } });
  });

  it('uses findByEmail when no relations are requested', async () => {
    const user = await repo.findByEmail('a@example.com');

    expect(person.findByEmail).toHaveBeenCalledWith('a@example.com');
    expect(user).toEqual({ id: 'person-by-email' });
  });

  it('uses the repository findOne for relation sets the person repository does not cover', async () => {
    const user = await repo.findByEmail('a@example.com', ['role', 'authIdentities']);

    expect(rawUser.findOne).toHaveBeenCalledWith({
      where: { email: 'a@example.com' },
      relations: ['role', 'authIdentities'],
    });
    expect(user).toEqual({ id: 'legacy' });
  });
});

describe('getColumnName', () => {
  it('resolves a plain column', () => {
    expect(getColumnName(userMetadata as any, 'email')).toBe('email');
  });

  it('throws for an unknown column', () => {
    expect(() => getColumnName(userMetadata as any, 'nope')).toThrow(/Missing column nope/);
  });
});
