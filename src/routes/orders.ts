import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import {
  bagStore,
  calculateBagQuote,
  dropRemainingStore,
  findVariantById,
  getDropsData,
  idempotencyStore,
  ordersStore,
  type StoredOrder,
} from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';
import { getAddressesForSession } from './addresses.js';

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

    const sessionKey = getSessionKey(request);
    const { items, addressId, deliveryOption, paymentMethod, couponCode } = parsed.data;

    const validAddresses = getAddressesForSession(sessionKey);
    if (!validAddresses.some((addr) => addr.id === addressId)) {
      throw new AppError({
        code: 'INVALID_ADDRESS',
        message: 'Selected shipping address does not belong to this session',
        statusCode: 400,
      });
    }

    const drops = getDropsData();
    const activeDropItems = new Map<string, { remaining: number; perUserLimit: number }>();
    for (const drop of drops.active) {
      for (const di of drop.items) {
        const currentRemaining = dropRemainingStore.get(di.variant.id) ?? di.remaining;
        activeDropItems.set(di.variant.id, {
          remaining: currentRemaining,
          perUserLimit: di.perUserLimit,
        });
      }
    }

    const orderItems: StoredOrder['items'] = [];
    const pendingDecrements: Array<{ variantId: string; nextRemaining: number }> = [];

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

      const dropAlloc = activeDropItems.get(item.variantId);
      if (dropAlloc) {
        if (item.quantity > dropAlloc.perUserLimit) {
          throw new AppError({
            code: 'DROP_LIMIT_EXCEEDED',
            message: `Drop limit of ${dropAlloc.perUserLimit} per customer exceeded for ${found.variant.sku}`,
            statusCode: 409,
          });
        }
        if (dropAlloc.remaining < item.quantity) {
          throw new AppError({
            code: 'OUT_OF_STOCK',
            message: `Insufficient drop allocation remaining for ${found.variant.sku}`,
            statusCode: 409,
          });
        }
        pendingDecrements.push({
          variantId: item.variantId,
          nextRemaining: dropAlloc.remaining - item.quantity,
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

    for (const dec of pendingDecrements) {
      dropRemainingStore.set(dec.variantId, dec.nextRemaining);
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
              ? 'Sandbox demo order placed'
              : 'Sandbox demo order awaiting simulated confirmation',
        },
      ],
    };

    ordersStore.set(order.id, order);
    if (idempotencyKey) {
      idempotencyStore.set(idempotencyKey, order);
    }
    bagStore.delete(sessionKey);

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
