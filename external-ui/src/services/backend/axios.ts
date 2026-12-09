import axios from 'axios';
import { setRateLimitTimezone } from '@/lib/rate-limit';

export const APP_AUTH_TOKEN_STORAGE_KEY = 'external-ui.auth-token';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/';

function getApiOrigin() {
  return globalThis.location.origin;
}

function getApiBaseUrl() {
  return new URL(API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`, getApiOrigin());
}

export function getStoredAppToken() {
  return globalThis.localStorage.getItem(APP_AUTH_TOKEN_STORAGE_KEY);
}

export function setStoredAppToken(token: string) {
  globalThis.localStorage.setItem(APP_AUTH_TOKEN_STORAGE_KEY, token);
}

export function clearStoredAppToken() {
  globalThis.localStorage.removeItem(APP_AUTH_TOKEN_STORAGE_KEY);
}

export function buildApiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  return new URL(normalizedPath, getApiBaseUrl()).toString();
}

export const instance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 0,
  withCredentials: false,
  headers: {
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    Expires: '0',
  },
});

instance.interceptors.request.use((config) => {
  const token = getStoredAppToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** Auth bootstrap/logout calls handle their own 401s; everything else means the session ended. */
const SESSION_EXPIRY_EXEMPT_PATHS = ['/ui-api/session', '/ui-api/whoami', '/ui-api/auth/'];

let sessionExpiredHandler: (() => void) | null = null;

/**
 * Registers what to do when an API call reveals the session has ended (401 while a token is held).
 * Kept as a callback so the HTTP layer does not depend on app state; `SessionBootstrap` registers it.
 * Returns an unregister function.
 */
export function onSessionExpired(handler: () => void): () => void {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null;
  };
}

function matchesExemptPath(url: string): boolean {
  const { pathname } = new URL(url, 'http://placeholder');
  return SESSION_EXPIRY_EXEMPT_PATHS.some((path) =>
    path.endsWith('/') ? pathname.startsWith(path) : pathname === path,
  );
}

function isSessionExpiredResponse(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) return false;
  const url = error.config?.url ?? '';
  return Boolean(getStoredAppToken()) && !matchesExemptPath(url);
}

instance.interceptors.response.use(
  (response) => {
    const timezone = response.headers['x-rate-limit-timezone'];
    if (typeof timezone === 'string') {
      setRateLimitTimezone(timezone);
    }
    const refreshedToken =
      (response.headers as Record<string, unknown>)['x-ui-auth-token'] ??
      (response.headers as Record<string, unknown>)['X-UI-Auth-Token'];
    if (typeof refreshedToken === 'string' && refreshedToken) {
      setStoredAppToken(refreshedToken);
    }
    return response;
  },
  (error: unknown) => {
    // A 401 with a token in hand means the session is no longer valid: drop the token and let
    // the app react (protected routes then show "signed out" in place, URL kept).
    if (isSessionExpiredResponse(error)) {
      clearStoredAppToken();
      sessionExpiredHandler?.();
    }
    return Promise.reject(error);
  },
);
