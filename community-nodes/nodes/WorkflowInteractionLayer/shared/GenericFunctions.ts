import type { IExecuteFunctions, IHttpRequestMethods, IHttpRequestOptions, IDataObject } from 'n8n-workflow';
import { getInternalApiBaseUrl } from '../../shared/internal-api';
import type {
  MessageCreatePayload,
  MessageResponse,
  ActionCreatePayload,
  ActionResponse,
  PaginatedResponse,
} from './types';

export type { MessageCreatePayload, MessageResponse, ActionCreatePayload, ActionResponse, PaginatedResponse };

/**
 * Make an authenticated HTTP request to the WIL API.
 */
export async function wilApiRequest<T = unknown>(
  ctx: IExecuteFunctions,
  method: IHttpRequestMethods,
  path: string,
  body?: IDataObject,
  query?: IDataObject,
): Promise<T> {
  const credentials = await ctx.getCredentials('workflowInteractionLayerApi');
  const isList = method === 'GET' && (path === '/messages' || path === '/actions');
  const baseUrl = isList
    ? `${(credentials.baseUrl as string).replace(/\/+$/, '')}/rest/custom/v1`
    : getInternalApiBaseUrl();
  const headers: Record<string, string> = {
    'X-N8N-API-KEY': credentials.apiKey as string,
    'X-TENANT-ID': credentials.tenantId as string,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (method === 'POST') {
    const internalToken = process.env.INTERNAL_AUTH_TOKEN;
    if (!internalToken) throw new Error('INTERNAL_AUTH_TOKEN is not configured');
    headers.Authorization = `Bearer ${internalToken}`;
  }

  const options: IHttpRequestOptions = {
    method,
    url: `${baseUrl}${path}`,
    headers,
    json: true,
  };

  if (body && Object.keys(body).length > 0) {
    options.body = body;
  }

  if (query && Object.keys(query).length > 0) {
    options.qs = query;
  }

  return ctx.helpers.httpRequest(options) as Promise<T>;
}

/**
 * Safely parse a JSON string or return the value if already an object.
 */
export function safeParse(val: unknown): IDataObject | undefined {
  if (val === null || val === undefined || val === '' || val === '{}') return undefined;
  if (typeof val === 'object') return val as IDataObject;
  try {
    const parsed = JSON.parse(val as string);
    if (typeof parsed === 'object' && parsed !== null) return parsed as IDataObject;
  } catch {
    // ignore parse errors
  }
  return undefined;
}

/**
 * Fetch all pages from a cursor-paginated WIL list endpoint.
 * The API returns { items: T[], nextCursor: string | null }.
 * Each subsequent request passes nextCursor as the `since` query param.
 */
export async function wilApiRequestAllItems<T>(
  ctx: IExecuteFunctions,
  path: string,
  query: IDataObject = {},
): Promise<T[]> {
  const allItems: T[] = [];
  let nextCursor: string | null = null;

  do {
    if (nextCursor) {
      query.since = nextCursor;
    }
    // Always request max page size to minimise round-trips
    query.limit = 200;

    const page = await wilApiRequest<PaginatedResponse<T>>(ctx, 'GET', path, undefined, query);
    allItems.push(...page.items);
    nextCursor = page.nextCursor;
  } while (nextCursor);

  return allItems;
}
