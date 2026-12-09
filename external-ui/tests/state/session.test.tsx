import { afterEach, describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import {
  sessionState,
  useTenantGroups,
  useTenantGroupsById,
  useTenantRoles,
  useTenantRolesById,
} from '../../src/state/session';

describe('tenant role/group hooks', () => {
  afterEach(() => {
    sessionState.session = null;
  });

  // Regression: a new [] per render re-fired effects depending on it (chefs-token request loop).
  it.each([
    ['useTenantRoles', () => useTenantRoles()],
    ['useTenantGroups', () => useTenantGroups()],
    ['useTenantRolesById', () => useTenantRolesById('personal-tenant')],
    ['useTenantGroupsById', () => useTenantGroupsById('personal-tenant')],
  ])('%s returns the same empty array across renders when there is nothing to return', (_name, hook) => {
    const { result, rerender } = renderHook(hook);
    const first = result.current;
    rerender();
    expect(first).toEqual([]);
    expect(result.current).toBe(first);
  });
});
