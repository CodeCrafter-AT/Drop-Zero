import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';

const FALLBACK_DOCS_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>DropZero API Documentation</title>
    <style>
      body { margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    </style>
  </head>
  <body>
    <redoc spec-url="/openapi.yaml"></redoc>
    <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
  </body>
</html>`;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

let cachedDocsHtml: string | null = null;
let cachedOpenApiYaml: string | null = null;
let cachedWebIndexHtml: string | null = null;

function getCandidateRoots(): string[] {
  return [
    process.cwd(),
    path.resolve(import.meta.dirname, '..', '..'),
  ];
}

async function readAsset(relativePath: string): Promise<string | null> {
  for (const root of getCandidateRoots()) {
    try {
      return await fs.readFile(path.resolve(root, relativePath), 'utf8');
    } catch {
      // try next root
    }
  }
  return null;
}

async function readBinaryAsset(relativePath: string): Promise<Buffer | null> {
  for (const root of getCandidateRoots()) {
    const resolvedRoot = path.resolve(root, 'web', 'dist');
    const resolvedFile = path.resolve(resolvedRoot, relativePath);
    if (!resolvedFile.startsWith(`${resolvedRoot}${path.sep}`)) {
      continue;
    }
    try {
      return await fs.readFile(resolvedFile);
    } catch {
      // try next root
    }
  }
  return null;
}

export async function getWebIndexHtml(): Promise<string | null> {
  if (!cachedWebIndexHtml) {
    cachedWebIndexHtml = await readAsset('web/dist/index.html');
  }
  return cachedWebIndexHtml;
}

export async function sendDocsHtml(reply: FastifyReply): Promise<FastifyReply> {
  if (!cachedDocsHtml) {
    cachedDocsHtml = (await readAsset('public/docs.html')) ?? FALLBACK_DOCS_HTML;
  }

  return reply
    .status(200)
    .header('content-type', 'text/html; charset=utf-8')
    .send(cachedDocsHtml);
}

export async function docsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (_request, reply) => {
    const indexHtml = await getWebIndexHtml();
    if (indexHtml) {
      return reply
        .status(200)
        .header('content-type', 'text/html; charset=utf-8')
        .send(indexHtml);
    }
    return sendDocsHtml(reply);
  });

  app.get('/docs', async (_request, reply) => sendDocsHtml(reply));
  app.get('/docs/', async (_request, reply) => sendDocsHtml(reply));
  app.get('/docs.html', async (_request, reply) => sendDocsHtml(reply));

  app.get('/assets/*', async (request, reply) => {
    const wildcard = (request.params as { '*': string })['*'];
    const relPath = path.posix.join('assets', wildcard);
    const data = await readBinaryAsset(relPath);
    if (!data) {
      return reply.status(404).send({
        code: 'NOT_FOUND',
        message: `Asset ${relPath} not found`,
        requestId: request.id,
      });
    }

    const ext = path.extname(relPath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    return reply
      .status(200)
      .header('content-type', contentType)
      .header('cache-control', 'public, max-age=31536000, immutable')
      .send(data);
  });

  app.get('/openapi.yaml', async (request, reply) => {
    if (!cachedOpenApiYaml) {
      cachedOpenApiYaml = await readAsset('api/openapi.yaml');
    }

    if (!cachedOpenApiYaml) {
      return reply.status(404).send({
        code: 'NOT_FOUND',
        message: 'OpenAPI specification not found',
        requestId: request.id,
      });
    }

    return reply
      .status(200)
      .header('content-type', 'text/yaml; charset=utf-8')
      .send(cachedOpenApiYaml);
  });
}
