export function getInternalApiBaseUrl(): string {
  const port = process.env.N8N_INTERNAL_API_PORT?.trim() || '8081';
  const origin = process.env.N8N_INTERNAL_API_URL?.trim() || `http://127.0.0.1:${port}`;
  return `${origin.replace(/\/+$/, '')}/rest/custom/v1/_internal`;
}
