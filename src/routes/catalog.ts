import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import { CATEGORIES, PRODUCTS, type Product } from '../data/seed.js';

const catalogQuerySchema = z.object({
  query: z.string().trim().optional(),
  categoryId: z.string().uuid().optional(),
  minPricePaise: z.coerce.number().int().nonnegative().optional(),
  maxPricePaise: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(['PRICE_ASC', 'PRICE_DESC', 'NEWEST', 'POPULARITY']).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

function filterAndPaginateProducts(rawQuery: unknown) {
  const parsed = catalogQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new AppError({
      code: 'BAD_REQUEST',
      message: 'Invalid catalog query parameters',
      statusCode: 400,
      details: parsed.error.flatten(),
    });
  }

  const { query, categoryId, minPricePaise, maxPricePaise, sort, cursor, limit } = parsed.data;

  let filtered = PRODUCTS.filter((p) => {
    if (query) {
      const q = query.toLowerCase();
      const matches =
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      if (!matches) return false;
    }
    if (categoryId && p.category.id !== categoryId) return false;
    if (minPricePaise !== undefined && p.startingPricePaise < minPricePaise) return false;
    if (maxPricePaise !== undefined && p.startingPricePaise > maxPricePaise) return false;
    return true;
  });

  if (sort === 'PRICE_ASC') {
    filtered = [...filtered].sort((a, b) => a.startingPricePaise - b.startingPricePaise);
  } else if (sort === 'PRICE_DESC') {
    filtered = [...filtered].sort((a, b) => b.startingPricePaise - a.startingPricePaise);
  }

  const offset = cursor ? Math.max(0, Number.parseInt(cursor, 10) || 0) : 0;
  const page = filtered.slice(offset, offset + limit);
  const hasMore = offset + limit < filtered.length;
  const nextCursor = hasMore ? String(offset + limit) : null;

  const items: Product[] = page.map(({ id, brand, title, slug, startingPricePaise, images }) => ({
    id,
    brand,
    title,
    slug,
    startingPricePaise,
    images,
  }));

  return { items, nextCursor, hasMore };
}

export async function catalogRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/catalog', async (request, reply) => {
    const result = filterAndPaginateProducts(request.query);
    return reply.status(200).send({
      ...result,
      categories: CATEGORIES,
    });
  });

  app.get('/v1/products', async (request, reply) => {
    const result = filterAndPaginateProducts(request.query);
    return reply.status(200).send(result);
  });

  app.get('/v1/products/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const product = PRODUCTS.find((p) => p.id === id || p.slug === id);
    if (!product) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Product not found',
        statusCode: 404,
      });
    }
    return reply.status(200).send(product);
  });
}
