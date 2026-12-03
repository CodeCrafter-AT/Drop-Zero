import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import { bagStore, calculateBagQuote, findVariantById, type BagLineItem } from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

const addBagItemSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10).default(1),
});

const patchBagItemSchema = z.object({
  quantity: z.number().int().min(0).max(10),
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
  deliveryOption: z.enum(['STANDARD', 'EXPRESS']).optional(),
  addressId: z.string().uuid().optional(),
});

function formatBagResponse(
  lines: BagLineItem[],
  deliveryOption: 'STANDARD' | 'EXPRESS' = 'STANDARD',
  couponCode?: string,
) {
  const quote = calculateBagQuote(lines, deliveryOption, couponCode);
  return {
    ...quote,
    items: quote.items.map((item) => {
      const found = findVariantById(item.variantId);
      return {
        ...item,
        productTitle: found?.product.title ?? null,
        brand: found?.product.brand ?? null,
        size: found?.variant.size ?? null,
        sku: found?.variant.sku ?? null,
        imageUrl: found?.product.images[0] ?? null,
      };
    }),
  };
}

export async function bagRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/bag', async (request, reply) => {
    const key = getSessionKey(request);
    const lines = bagStore.get(key) ?? [];
    return reply.status(200).send(formatBagResponse(lines));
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

    const key = getSessionKey(request);
    const current = [...(bagStore.get(key) ?? [])];
    const existingIndex = current.findIndex((line) => line.variantId === variantId);

    if (existingIndex >= 0) {
      current[existingIndex] = {
        variantId,
        quantity: Math.min(10, current[existingIndex].quantity + quantity),
      };
    } else {
      current.push({ variantId, quantity });
    }

    bagStore.set(key, current);
    return reply.status(200).send(formatBagResponse(current));
  });

  app.patch('/v1/bag/items/:itemId', async (request, reply) => {
    const { itemId } = request.params as { itemId: string };
    const parsed = patchBagItemSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const key = getSessionKey(request);
    const current = [...(bagStore.get(key) ?? [])];
    const index = current.findIndex((line) => line.variantId === itemId);

    if (index < 0) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Bag item not found',
        statusCode: 404,
      });
    }

    if (parsed.data.quantity === 0) {
      current.splice(index, 1);
    } else {
      current[index] = { variantId: itemId, quantity: parsed.data.quantity };
    }

    bagStore.set(key, current);
    return reply.status(200).send(formatBagResponse(current));
  });

  app.delete('/v1/bag/items/:itemId', async (request, reply) => {
    const { itemId } = request.params as { itemId: string };
    const key = getSessionKey(request);
    const current = (bagStore.get(key) ?? []).filter((line) => line.variantId !== itemId);
    bagStore.set(key, current);
    return reply.status(200).send(formatBagResponse(current));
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

    const quote = calculateBagQuote(
      parsed.data.items,
      parsed.data.deliveryOption ?? 'STANDARD',
      parsed.data.couponCode,
    );
    return reply.status(200).send(quote);
  });
}
