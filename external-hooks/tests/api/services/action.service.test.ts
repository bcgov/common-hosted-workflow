import { describe, expect, it, vi } from 'vitest';
import { ActionService } from '../../../src/api/services/action.service';
import { AppError } from '../../../src/api/utils/errors';

const VALID_ID = '4aace536-36b0-4b21-9400-dc0f31eaaab2';

function makeService(getById = vi.fn().mockResolvedValue(null)) {
  const customRepositories = { actionRequest: { getById } } as never;
  return { service: new ActionService({} as never, customRepositories), getById };
}

describe('ActionService malformed action IDs', () => {
  it.each([
    '4aace536-36b0-4b21-9400-dc0s31eaaab21', // non-hex character and wrong length
    'not-a-uuid',
    'counts',
    '',
    "4aace536-36b0-4b21-9400-dc0f31eaaab2'; drop table",
  ])('getById answers 404 without querying the database for %j', async (actionId) => {
    const { service, getById } = makeService();
    await expect(service.getById({ allowedProjectIds: ['p1'], actionId })).rejects.toMatchObject({ statusCode: 404 });
    expect(getById).not.toHaveBeenCalled();
  });

  it('updateStatus answers 404 without querying the database for a malformed ID', async () => {
    const { service, getById } = makeService();
    await expect(
      service.updateStatus({ allowedProjectIds: ['p1'], actionId: 'nope', status: 'claimed' } as never),
    ).rejects.toBeInstanceOf(AppError);
    expect(getById).not.toHaveBeenCalled();
  });

  it('still queries and returns 404 for a well-formed ID that does not exist', async () => {
    const { service, getById } = makeService();
    await expect(service.getById({ allowedProjectIds: ['p1'], actionId: VALID_ID })).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(getById).toHaveBeenCalledOnce();
  });

  it('returns the row for a well-formed ID in scope', async () => {
    const row = { id: VALID_ID };
    const { service } = makeService(vi.fn().mockResolvedValue(row));
    await expect(service.getById({ allowedProjectIds: ['p1'], actionId: VALID_ID })).resolves.toBe(row);
  });
});
