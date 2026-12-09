/** UUID v1–v8 tenant id pattern (matches PostgreSQL uuid validation style used for `X-TENANT-ID`). */
export const tenantUuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** UUID segment after `|` in list pagination `since` / `nextCursor` (`iso|id`). */
export const listPaginationCursorUuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Generic 8-4-4-4-12 hex UUID shape (any version/variant) — what a PostgreSQL `uuid` column accepts.
 * Used to reject malformed path/body IDs before they reach a `uuid` comparison, which would otherwise
 * fail the cast and surface as a 500.
 */
export const uuidFormatRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
