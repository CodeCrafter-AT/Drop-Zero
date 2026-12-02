import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import { bagStore, calculateBagQuote, findVariantById } from '../data/seed.js';

const addBagItemSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10).default(1),
});

const bagQuoteSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1),
  couponCode: z.string().optional(),
  addressId: z.string().uuid().optional(),
});

function getBagSessionKey(request: FastifyRequest): string {
  const sessionHeader = request.headers['x-session-id'];
  if (typeof sessionHeader === 'string' && sessionHeader.trim().length > 0) {
    return sessionHeader.trim();
  }
  const authHeader = request.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7, 39);
  }
  return 'default-bag';
}

export async function bagRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/bag', async (request, reply) => {
    const key = getBagSessionKey(request);
    const lines = bagStore.get(key) ?? [];
    const quote = calculateBagQuote(lines);

    return reply.status(200).send({
      ...quote,
      items: quote.items.map((item) => {
        const found = findVariantById(item.variantId);
        return {
          ...item,
          productTitle: found?.product.title ?? null,
          brand: found?.product.brand ?? null,
          size: found?.variant.size ?? null,
          sku: found?.variant.sku ?? null,
        };
      }),
    });
  });

  app.post('/v1/bag/items', async (request, reply) => {
    const parsed = addBagItemSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const { variantId, quantity } = parsed.data;
    const found = findVariantById(variantId);
    if (!found) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Product variant not found',
        statusCode: 404,
      });
    }

    if (!found.variant.inStock) {
      throw new AppError({
        code: 'OUT_OF_STOCK',
        message: 'The requested item variant is out of stock',
        statusCode: 409,
      });
    }

    const key = getBagSessionKey(request);
    const current = [...(bagStore.get(key) ?? [])];
    const existingIndex = current.findIndex((line) => line.variantId === variantId);

    if (existingIndex >= 0) {
      current[existingIndex] = {
        variantId,
        quantity: current[existingIndex].quantity + quantity,
      };
    } else {
      current.push({ variantId, quantity });
    }

    bagStore.set(key, current);
    const quote = calculateBagQuote(current);

    return reply.status(200).send(quote);
  });

  app.post('/v1/bag/quote', async (request, reply) => {
    const parsed = bagQuoteSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const quote = calculateBagQuote(parsed.data.items, 'STANDARD', parsed.data.couponCode);
    return reply.status(200).send(quote);
  });
}
