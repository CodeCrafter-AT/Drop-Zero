import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../app.js';
import { PRODUCTS, toProductSummary, wishlistStore } from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

export async function wishlistRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/wishlist', async (request, reply) => {
    const key = getSessionKey(request);
    const savedIds = wishlistStore.get(key) ?? new Set<string>();
    const items = PRODUCTS.filter((p) => savedIds.has(p.id)).map(toProductSummary);
    return reply.status(200).send({ items });
  });

  const addHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    const { productId } = request.params as { productId: string };
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Product not found',
        statusCode: 404,
      });
    }

    const key = getSessionKey(request);
    let saved = wishlistStore.get(key);
    if (!saved) {
      saved = new Set<string>();
      wishlistStore.set(key, saved);
    }
    saved.add(productId);
    return reply.status(200).send({ success: true, productId });
  };

  app.post('/v1/wishlist/:productId', addHandler);
  app.put('/v1/wishlist/:productId', addHandler);

  app.delete('/v1/wishlist/:productId', async (request, reply) => {
    const { productId } = request.params as { productId: string };
    const key = getSessionKey(request);
    const saved = wishlistStore.get(key);
    if (saved) {
      saved.delete(productId);
    }
    return reply.status(200).send({ success: true, productId });
  });
}
