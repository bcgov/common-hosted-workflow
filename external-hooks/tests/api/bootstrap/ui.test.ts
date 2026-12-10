import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mountUi } from '../../../src/api/bootstrap/ui';
import { addCspNonceToScriptTags } from '../../../src/api/helpers/csp-html';
import { createMockRouteContext } from '../../helpers/mocks';

const NONCE = 'nonce_abc-123';
const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Workflow User Portal</title>
    <script type="module" crossorigin src="/ui/assets/app.js"></script>
    <link rel="stylesheet" crossorigin href="/ui/assets/app.css" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;
const ASSET_JS = `console.log('external ui');`;

let uiPath: string;
const servers: Server[] = [];

/**
 * Mirrors what n8n's CSP middleware does: expose the per-response nonce on
 * `res.locals` and send a strict-dynamic policy. `mountUi` reads the nonce while
 * serving the external UI's index.html, which n8n's own server does not handle.
 */
async function startUi(options: { nonce?: string; uiPath?: string } = {}) {
  const app = express();
  const nonce = options.nonce;
  if (nonce) {
    app.use((_req, res, next) => {
      Object.defineProperty(res.locals, 'cspNonce', {
        get: () => nonce,
        enumerable: true,
        configurable: true,
      });
      res.setHeader(
        'Content-Security-Policy',
        `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'; object-src 'none'; base-uri 'none'`,
      );
      next();
    });
  }

  mountUi(app, createMockRouteContext(), options.uiPath ?? uiPath, true);

  const server = app.listen(0);
  await once(server, 'listening');
  servers.push(server);
  return server;
}

function request(server: Server, pathname: string, init?: RequestInit) {
  const { port } = server.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${pathname}`, init);
}

beforeAll(async () => {
  uiPath = await mkdtemp(path.join(tmpdir(), 'chwf-external-ui-'));
  await mkdir(path.join(uiPath, 'assets'));
  await writeFile(path.join(uiPath, 'index.html'), INDEX_HTML);
  await writeFile(path.join(uiPath, 'assets', 'app.js'), ASSET_JS);
  await writeFile(path.join(uiPath, 'assets', 'app.css'), 'body{}');
});

afterAll(async () => {
  await Promise.all(servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
  if (uiPath) await rm(uiPath, { recursive: true, force: true });
});

describe('mountUi CSP nonce', () => {
  it.each(['', '?session=example&continue=%2Fprojects%2F1', '?signedOut=1', '?error=access_denied'])(
    'redirects /ui%s to /ui/ while preserving the query',
    async (query) => {
      const server = await startUi({ nonce: NONCE });

      const response = await request(server, `/ui${query}`, { redirect: 'manual' });

      expect(response.status).toBe(301);
      expect(response.headers.get('location')).toBe(`/ui/${query}`);
    },
  );

  it.each(['/ui/', '/ui/index.html', '/ui/%69ndex.html', '/ui/assets%2F..%2Findex.html', '/ui/projects/1'])(
    'adds the response CSP nonce to the index served at %s',
    async (pathname) => {
      const server = await startUi({ nonce: NONCE });

      const response = await request(server, pathname, { headers: { 'If-None-Match': '*' } });
      const html = await response.text();

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/html');
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('etag')).toBeNull();
      expect(html).toContain(`<script nonce="${NONCE}" type="module" crossorigin src="/ui/assets/app.js"></script>`);
      expect(html).not.toContain('<script type="module"');
    },
  );

  it('leaves the static assets untouched', async () => {
    const server = await startUi({ nonce: NONCE });

    const response = await request(server, '/ui/assets/app.js');

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(ASSET_JS);
  });

  it('serves the index unchanged when no CSP nonce is present', async () => {
    const server = await startUi();

    const response = await request(server, '/ui/');

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(INDEX_HTML);
  });

  it('returns a 404 when the index is missing', async () => {
    const emptyUiPath = await mkdtemp(path.join(tmpdir(), 'chwf-external-ui-empty-'));
    const server = await startUi({ nonce: NONCE, uiPath: emptyUiPath });

    try {
      const response = await request(server, '/ui/');
      expect(response.status).toBe(404);
      expect(await response.text()).toBe('UI asset not found');
    } finally {
      await rm(emptyUiPath, { recursive: true, force: true });
    }
  });
});

describe('addCspNonceToScriptTags', () => {
  it('adds the nonce to every script tag without one', () => {
    const html = '<script src="a.js"></script><script type="module" src="b.js"></script>';

    expect(addCspNonceToScriptTags(html, NONCE)).toBe(
      `<script nonce="${NONCE}" src="a.js"></script><script nonce="${NONCE}" type="module" src="b.js"></script>`,
    );
  });

  it('does not add a second nonce to a script that already has one', () => {
    const html = '<script nonce="existing" src="a.js"></script><script nonce="other"></script>';

    expect(addCspNonceToScriptTags(html, NONCE)).toBe(html);
  });

  it('does not mistake a data-nonce attribute for the real nonce attribute', () => {
    expect(addCspNonceToScriptTags('<script data-nonce="x" src="a.js"></script>', NONCE)).toBe(
      `<script nonce="${NONCE}" data-nonce="x" src="a.js"></script>`,
    );
  });

  it('is case-insensitive and preserves the original tag case', () => {
    expect(addCspNonceToScriptTags('<SCRIPT src="a.js"></SCRIPT>', NONCE)).toBe(
      `<SCRIPT nonce="${NONCE}" src="a.js"></SCRIPT>`,
    );
  });

  it('escapes characters that would break out of the attribute', () => {
    expect(addCspNonceToScriptTags('<script src="a.js"></script>', 'a&b"c<d>')).toBe(
      '<script nonce="a&amp;b&quot;c&lt;d&gt;" src="a.js"></script>',
    );
  });

  it('returns the HTML unchanged when the nonce is empty', () => {
    expect(addCspNonceToScriptTags('<script src="a.js"></script>', '')).toBe('<script src="a.js"></script>');
  });
});
