import { posix } from 'node:path';
import type { RequestHandler, Response, Router } from 'express';

// Require whitespace before nonce so data-nonce is not mistaken for the real attribute.
const SCRIPT_TAG_WITHOUT_NONCE = /<script\b(?![^>]*\snonce\s*=)/gi;
const ATTRIBUTE_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;',
};

export function addCspNonceToScriptTags(html: string, nonce: string): string {
  if (!nonce) return html;

  const escapedNonce = nonce.replace(/[&"<>]/g, (char) => ATTRIBUTE_ESCAPES[char]);
  return html.replace(SCRIPT_TAG_WITHOUT_NONCE, (tag) => `${tag} nonce="${escapedNonce}"`);
}

/** Send trusted HTML with the nonce from n8n's CSP middleware. */
export function sendHtmlWithCspNonce(res: Response, html: string): void {
  const nonce = res.locals.cspNonce;
  res.status(200).type('text/html; charset=utf-8').set('Cache-Control', 'no-store');
  // Avoid Express's ETag and 304 handling: the nonce is different on each response.
  res.end(typeof nonce === 'string' ? addCspNonceToScriptTags(html, nonce) : html);
}

/** Register before static middleware so aliases of index.html also use the HTML handler. */
export function mountIndexRoute(router: Router, serveIndex: RequestHandler): void {
  router.get(/^\/(.*)$/, (req, res, next) => {
    // Express decodes the capture; serve-static also normalizes the path before looking it up.
    if (posix.normalize(`/${req.params[0]}`) === '/index.html') return serveIndex(req, res, next);
    next();
  });
}
