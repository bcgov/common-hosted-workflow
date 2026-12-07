# WIL tenant source and limitations

This document explains where WIL gets tenant information and how tenant access is verified on WIL routes.

## Short version

WIL uses one tenant source for both listing and access checks:

- `GET /ui-api/wil/tenants` returns `TenantService.listTenantsForUser()`: the user's CSTAR tenants plus their personal-project pseudo-tenant.
- Every WIL data route calls `resolveWilTenantProjectIds()`, which rejects the request with `403` unless the `X-TENANT-ID` tenant is in that same list, and only then resolves project IDs from `tenant_project_relation`.

## Tenant list source

`TenantService.listTenantsForUser()`:

- reads CSTAR tenants with the user's upstream OIDC access token (`CstarService.getUserTenantsStrict`)
- caches the CSTAR tenant list in Redis per user email for 5 minutes (`cstartenants:<email>`); successful results are cached, failures are not
- adds the user's personal project as a pseudo-tenant when it has a tenant mapping
- returns only the personal-project tenant when CSTAR is unavailable or not configured

The cache key is cleared on logout together with the other per-user session keys.

## Tenant scoping for WIL routes

`resolveWilTenantProjectIds(req, tenantProjectRelationRepository, tenantService)`:

1. reads `X-TENANT-ID` and validates it is a UUID (`400` otherwise)
2. requires an authenticated session (`401` otherwise)
3. loads the user's tenants via `TenantService.listTenantsForUser()` and checks membership, comparing IDs case-insensitively (`403 You do not have access to this tenant` otherwise)
4. loads project IDs from `tenant_project_relation` (`403` if no project is linked)

The membership check runs before the project lookup, so a `tenant_project_relation` mapping alone never grants access.

All WIL routes in `routes/wil.ts` and `routes/triggers.ts` (actions, messages, callbacks, CHEFS token, triggers, trigger targets, CHEFS credentials) use this helper. Actor matching and project scoping still apply afterwards.

## CSTAR unavailable

Behaviour is deny-by-default:

- CSTAR-backed tenants are rejected with `403` while CSTAR cannot be reached and no cached list exists.
- The personal-project pseudo-tenant keeps working, because it is resolved from n8n and the local mapping table, not from CSTAR.
- A cached list from a successful call within the last 5 minutes is still used.

## Personal-project nuance

The tenant list can include the user's personal project as a pseudo-tenant. Not every tenant ID in WIL is a real CSTAR tenant; some are CHWF-local tenant mappings for personal projects. See `docs/platform/personal-project-tenant-mapping.md`.

## Known limitations

| Limitation                                      | Impact                                                                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| CSTAR tenant list is cached for up to 5 minutes | a user removed from a CSTAR tenant can keep WIL access to it for up to 5 minutes (until logout or expiry) |
| membership is checked on every WIL request      | each request does a Redis read plus the personal-project DB lookups; CSTAR is called only on cache miss   |
| CSTAR outage without a cached list              | CSTAR tenants are denied until CSTAR recovers; personal project still works                               |

## Related docs

- `docs/external-ui/WIL/backend-api.md`
- `docs/external-ui/WIL/architecture.md`
- `docs/platform/personal-project-tenant-mapping.md`
- `docs/platform/authentication-and-authorization.md`
