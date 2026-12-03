import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import {
  bagStore,
  calculateBagQuote,
  findVariantById,
  idempotencyStore,
  ordersStore,
  type StoredOrder,
} from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1),
  addressId: z.string().uuid(),
  deliveryOption: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
  paymentMethod: z.enum(['UPI', 'CARD', 'COD']).default('UPI'),
  couponCode: z.string().optional(),
});

export async function ordersRoutes(app: FastifyInstance): Promise<void> {
  app.post('/v1/orders', async (request, reply) => {
    const idempotencyKeyHeader = request.headers['idempotency-key'];
    const idempotencyKey =
      typeof idempotencyKeyHeader === 'string' && idempotencyKeyHeader.trim().length > 0
        ? idempotencyKeyHeader.trim()
        : null;

    if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
      const existing = idempotencyStore.get(idempotencyKey)!;
      return reply.status(201).send(existing);
    }

    const parsed = createOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const { items, addressId, deliveryOption, paymentMethod, couponCode } = parsed.data;

    const orderItems: StoredOrder['items'] = [];
    for (const item of items) {
      const found = findVariantById(item.variantId);
      if (!found) {
        throw new AppError({
          code: 'NOT_FOUND',
          message: `Variant ${item.variantId} not found`,
          statusCode: 404,
        });
      }
      if (!found.variant.inStock) {
        throw new AppError({
          code: 'OUT_OF_STOCK',
          message: `Variant ${found.variant.sku} is currently out of stock`,
          statusCode: 409,
        });
      }
      orderItems.push({
        variantId: found.variant.id,
        productName: found.product.title,
        size: found.variant.size,
        pricePaise: found.variant.pricePaise,
        quantity: item.quantity,
      });
    }

    const quote = calculateBagQuote(items, deliveryOption, couponCode);
    const now = new Date();
    const initialStatus = paymentMethod === 'COD' ? 'PLACED' : 'PENDING_PAYMENT';
    const order: StoredOrder = {
      id: crypto.randomUUID(),
      status: initialStatus,
      totalPaise: quote.totalPaise,
      paymentMethod,
      deliveryOption,
      addressId,
      createdAt: now.toISOString(),
      reservationExpiresAt:
        initialStatus === 'PENDING_PAYMENT'
          ? new Date(now.getTime() + 15 * 60 * 1000).toISOString()
          : null,
      items: orderItems,
      timeline: [
        {
          status: initialStatus,
          at: now.toISOString(),
          note:
            initialStatus === 'PLACED'
              ? 'Order Dispatched from Delhi Hub'
              : 'Awaiting UPI/Card payment confirmation',
        },
      ],
    };

    ordersStore.set(order.id, order);
    if (idempotencyKey) {
      idempotencyStore.set(idempotencyKey, order);
    }
    bagStore.delete(getSessionKey(request));

    return reply.status(201).send(order);
  });

  app.get('/v1/orders', async (_request, reply) => {
    const items = Array.from(ordersStore.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return reply.status(200).send({
      items,
      nextCursor: null,
      hasMore: false,
    });
  });

  app.get('/v1/orders/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = ordersStore.get(id);
    if (!order) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Order not found',
        statusCode: 404,
      });
    }
    return reply.status(200).send(order);
  });
}
