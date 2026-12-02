// ---------------------------------------------------------------------------
// Centralized environment configuration
//
// Every process.env reference in the external-hooks src codebase should live
// here (or be derived from values here). This provides a single lookup for all
// environment variables, their defaults, and processed / derived values.
// ---------------------------------------------------------------------------

// Core / Infrastructure
export const NODE_ENV = process.env.NODE_ENV ?? '';
export const LOG_LEVEL = (process.env.LOG_LEVEL ?? 'info').toLowerCase();
export const CUSTOM_DATABASE_URL = process.env.CUSTOM_DATABASE_URL ?? '';
export const N8N_PROTOCOL = process.env.N8N_PROTOCOL ?? '';
export const N8N_ENCRYPTION_KEY = process.env.N8N_ENCRYPTION_KEY ?? '';
export const INTERNAL_AUTH_TOKEN = process.env.INTERNAL_AUTH_TOKEN ?? '';
export const N8N_BASE_URL = (process.env.N8N_BASE_URL || '').trim();
export const N8N_INTERNAL_API_PORT = Number(process.env.N8N_INTERNAL_API_PORT?.trim() || '8081');
export const N8N_PAYLOAD_SIZE_MAX = Number(process.env.N8N_PAYLOAD_SIZE_MAX ?? 16);

// Environment helpers
export const IS_PRODUCTION = NODE_ENV === 'production';
export const IS_DEVELOPMENT = NODE_ENV === 'development';

// Cluster / disaster recovery
// Set by Helm from the Makefile's CLUSTER value.
export const CLUSTER = (process.env.CLUSTER ?? '').trim().toLowerCase();
export const READONLY_MODE = CLUSTER === 'golddr';

// Feature flags
export const ENABLE_SWAGGER_UI = process.env.ENABLE_SWAGGER_UI;
export const FEATURES_ENABLED = process.env.FEATURES_ENABLED ?? '';

// External UI / Assets
export const EXTERNAL_UI_PATH = process.env.EXTERNAL_UI_PATH ?? '';
export const EXTERNAL_UI_ENABLED = process.env.EXTERNAL_UI_ENABLED === 'true';
export const EXTERNAL_HOOK_ASSETS_PATH = process.env.EXTERNAL_HOOK_ASSETS_PATH || 'api/assets';
export const UI_APP_BASE_URL = (process.env.UI_APP_BASE_URL || `${N8N_BASE_URL}/ui`).trim();
export const UI_API_BASE_URL = `${N8N_BASE_URL}/ui-api`;

// UI OIDC – Redis store
export const UI_OIDC_REDIS_URL = process.env.UI_OIDC_REDIS_URL || 'redis://localhost:6379';
export const UI_OIDC_REDIS_PASSWORD = process.env.UI_OIDC_REDIS_PASSWORD || '';
export const UI_OIDC_REDIS_PREFIX = process.env.UI_OIDC_REDIS_PREFIX || 'chwf:ui-oidc:';

// UI OIDC – JWT session
export const UI_AUTH_JWT_SECRET = process.env.UI_AUTH_JWT_SECRET || process.env.N8N_USER_MANAGEMENT_JWT_SECRET || '';
export const UI_AUTH_JWT_ISSUER = process.env.UI_AUTH_JWT_ISSUER || 'chwf-ui-api';
export const UI_AUTH_JWT_AUDIENCE = process.env.UI_AUTH_JWT_AUDIENCE || 'chwf-ui';
export const UI_AUTH_USE_SEPARATE_TOKEN = process.env.UI_AUTH_USE_SEPARATE_TOKEN === 'true';
export const N8N_USER_MANAGEMENT_JWT_SECRET = process.env.N8N_USER_MANAGEMENT_JWT_SECRET ?? '';

// n8n OIDC – base provider config (single source; no separate UI redirect)
// Provider configuration is consolidated via N8nOidcConfig / OidcProviderConfig.
// The sole browser callback is `${N8N_BASE_URL}/rest/auth/oidc/callback`.
// Deployment owners confirmed no active provider registration targets the legacy
// `/ui-api/auth/callback` URI (checked docs/external-hooks/oidc.md and
// docs/external-ui/tenant-roles-in-session.md on 2026-08-31); legacy URI
// removal is intentional and provider docs now list only the single callback.
export const OIDC_ISSUER = process.env.OIDC_ISSUER || '';
export const OIDC_AUTHORIZATION_ENDPOINT = process.env.OIDC_AUTHORIZATION_ENDPOINT || '';
export const OIDC_TOKEN_ENDPOINT = process.env.OIDC_TOKEN_ENDPOINT || '';
export const OIDC_USERINFO_ENDPOINT = process.env.OIDC_USERINFO_ENDPOINT || '';
export const OIDC_JWKS_URI = process.env.OIDC_JWKS_URI || '';
export const OIDC_END_SESSION_ENDPOINT = process.env.OIDC_END_SESSION_ENDPOINT || '';
export const OIDC_USE_MANUAL_ENDPOINTS = process.env.OIDC_USE_MANUAL_ENDPOINTS === 'true';
export const OIDC_CLIENT_ID = process.env.OIDC_CLIENT_ID || '';
export const OIDC_CLIENT_SECRET = process.env.OIDC_CLIENT_SECRET || '';
export const OIDC_REDIRECT_URI = `${N8N_BASE_URL}/rest/auth/oidc/callback`;
export const OIDC_SCOPES = process.env.OIDC_SCOPES || 'openid email profile';
export const OIDC_ROLES_CLAIM = process.env.OIDC_ROLES_CLAIM || 'roles';
export const SSO_RESTRICT_NO_ROLE = process.env.SSO_RESTRICT_NO_ROLE === 'true';

// Bounded provider request timeout (ms). All OIDC discovery, token,
// refresh, and userinfo fetches abort after this deadline and surface a
// stable timeout error (`OIDC provider request timed out`) instead of
// hanging indefinitely. Default 10s, override via OIDC_PROVIDER_TIMEOUT_MS.
export const OIDC_PROVIDER_TIMEOUT_MS = Number.parseInt(process.env.OIDC_PROVIDER_TIMEOUT_MS ?? '10000', 10);

// CSTAR – Tenant & user management
export const CSTAR_BASE_URL = process.env.CSTAR_BASE_URL || '';
export const CSTAR_API_BASE_URL = CSTAR_BASE_URL ? `${CSTAR_BASE_URL}/api/v1` : '';

// CHEFS – Common Hosted Form Service
export const CHEFS_BASE_URL = process.env.CHEFS_BASE_URL || '';
export const CHEFS_GATEWAY_URL = CHEFS_BASE_URL ? `${CHEFS_BASE_URL}/app/gateway/v1` : '';
/**
 * Additional CHEFS origins a credential or trigger's Base URL may resolve to,
 * beyond the configured `CHEFS_BASE_URL` origin. The external UI loads a
 * `<script>` from this origin and embeds it via `innerHTML`, so any origin not
 * in this allowlist (or the `CHEFS_BASE_URL` origin) is rejected in favour of
 * the configured env value — an unvalidated origin here is a stored-XSS hole.
 */
export const CHEFS_ALLOWED_ORIGINS = (process.env.CHEFS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// CSS SSO / AuthZ – all required; missing any disables CSS SSO
export const AUTHZ_SERVICE_URL = process.env.AUTHZ_SERVICE_URL || '';
export const AUTHZ_INTEGRATION_ID = process.env.AUTHZ_INTEGRATION_ID || '';
export const AUTHZ_ENVIRONMENT = process.env.AUTHZ_ENVIRONMENT || '';
export const AUTHZ_TOKEN_ENDPOINT = process.env.AUTHZ_TOKEN_ENDPOINT || '';
export const AUTHZ_CLIENT_ID = process.env.AUTHZ_CLIENT_ID || '';
export const AUTHZ_CLIENT_SECRET = process.env.AUTHZ_CLIENT_SECRET || '';

// Derived: cookie signing key for OIDC state cookies
export const OIDC_COOKIE_SECRET_BASE = N8N_ENCRYPTION_KEY || OIDC_CLIENT_SECRET || 'n8n-oidc-hook-secret';

// Shared secret the Infinity datasource sends as X-Grafana-Secret on every request to the
// projects/workflows endpoints. Proves the caller is the configured Grafana instance.
// The endpoint is disabled (503) when this is empty.
export const GRAFANA_PROJECTS_SECRET = process.env.GRAFANA_PROJECTS_SECRET ?? '';

// --- Per-project execution rate limiting ---------------------------------------------------
// Timezone in which weekly (ISO-8601) and yearly execution period boundaries are computed.
export const RATE_LIMIT_TIMEZONE = process.env.RATE_LIMIT_TIMEZONE || 'America/Vancouver';
// Master switch for workflow.preExecute rate-limit enforcement; 'false' disables all enforcement.
export const RATE_LIMIT_ENFORCEMENT_ENABLED = process.env.RATE_LIMIT_ENFORCEMENT_ENABLED !== 'false';
// n8n execution mode; in queue mode only worker processes count and enforce usage.
export const EXECUTIONS_MODE = process.env.EXECUTIONS_MODE ?? 'regular';

// --- WIL Trigger node (n8n-node trigger targets) ---------------------------------------------
/** Kill switch for starting workflows through the WIL Trigger node. Enabled unless set to "false". */
export const WIL_N8N_NODE_TRIGGERS_ENABLED = (process.env.WIL_N8N_NODE_TRIGGERS_ENABLED ?? 'true') !== 'false';
/**
 * Node type strings that identify the WIL Trigger node in saved workflow JSON. n8n prefixes a node with its
 * package name: `CUSTOM` for nodes loaded from a custom extensions folder (this deployment) and
 * `community-nodes` for the installed package, so both are accepted. Override with a comma-separated list.
 */
export const WIL_TRIGGER_NODE_TYPES: readonly string[] = (
  process.env.WIL_TRIGGER_NODE_TYPES || 'CUSTOM.wilTrigger,community-nodes.wilTrigger'
)
  .split(',')
  .map((type) => type.trim())
  .filter(Boolean);
