import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';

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

let cachedDocsHtml: string | null = null;
let cachedOpenApiYaml: string | null = null;

async function readAsset(relativePath: string): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), relativePath),
    path.resolve(import.meta.dirname, '..', '..', relativePath),
  ];

  for (const candidate of candidates) {
    try {
      return await fs.readFile(candidate, 'utf8');
    } catch {
      // try next path
    }
  }
  return null;
}

export async function docsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (_request, reply) => {
    if (!cachedDocsHtml) {
      cachedDocsHtml = (await readAsset('public/docs.html')) ?? FALLBACK_DOCS_HTML;
    }

    return reply
      .status(200)
      .header('content-type', 'text/html; charset=utf-8')
      .send(cachedDocsHtml);
  });

  app.get('/openapi.yaml', async (_request, reply) => {
    if (!cachedOpenApiYaml) {
      cachedOpenApiYaml = await readAsset('api/openapi.yaml');
    }

    if (!cachedOpenApiYaml) {
      return reply.status(404).send({
        code: 'NOT_FOUND',
        message: 'OpenAPI specification not found',
      });
    }

    return reply
      .status(200)
      .header('content-type', 'text/yaml; charset=utf-8')
      .send(cachedOpenApiYaml);
  });
}
