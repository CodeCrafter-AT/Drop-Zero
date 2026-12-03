import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import { addressStore, DEFAULT_ADDRESS, type AddressRecord } from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

const createAddressSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(10),
  line1: z.string().trim().min(3),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pincode: z.string().regex(/^[0-9]{6}$/, 'Pincode must be 6 digits'),
  isDefault: z.boolean().default(false),
});

export function getAddressesForSession(sessionKey: string): AddressRecord[] {
  let list = addressStore.get(sessionKey);
  if (!list) {
    list = [{ ...DEFAULT_ADDRESS }];
    addressStore.set(sessionKey, list);
  }
  return list;
}

export async function addressRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/addresses', async (request, reply) => {
    const key = getSessionKey(request);
    return reply.status(200).send(getAddressesForSession(key));
  });

  app.post('/v1/addresses', async (request, reply) => {
    const parsed = createAddressSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const key = getSessionKey(request);
    const list = getAddressesForSession(key);
    if (parsed.data.isDefault) {
      for (const addr of list) {
        addr.isDefault = false;
      }
    }

    const created: AddressRecord = {
      id: crypto.randomUUID(),
      name: parsed.data.name,
      phone: parsed.data.phone,
      line1: parsed.data.line1,
      line2: parsed.data.line2 ?? null,
      city: parsed.data.city,
      state: parsed.data.state,
      pincode: parsed.data.pincode,
      isDefault: parsed.data.isDefault || list.length === 0,
    };

    list.unshift(created);
    return reply.status(201).send(created);
  });
}
