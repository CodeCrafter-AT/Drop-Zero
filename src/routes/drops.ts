import type { FastifyInstance } from 'fastify';
import { AppError } from '../app.js';
import { dropNotifyStore, dropRemainingStore, getDropsData } from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

const RESERVATION_TTL_MS = 15 * 60 * 1000;

function hasActiveReservation(dropId: string, sessionKey: string): string | null {
  const subscribers = dropNotifyStore.get(dropId);
  if (!subscribers) return null;
  const expiresAt = subscribers.get(sessionKey);
  if (!expiresAt) return null;
  if (Date.parse(expiresAt) <= Date.now()) {
    subscribers.delete(sessionKey);
    return null;
  }
  return expiresAt;
}

export async function dropsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/drops', async (request, reply) => {
    const sessionKey = getSessionKey(request);
    const drops = getDropsData();
    const withNotified = (drop: (typeof drops.active)[number]) => {
      const reservedUntil = hasActiveReservation(drop.id, sessionKey);
      return {
        id: drop.id,
        title: drop.title,
        bannerUrl: drop.bannerUrl,
        startsAt: drop.startsAt,
        endsAt: drop.endsAt,
        status: drop.status,
        notified: reservedUntil !== null,
        reservedUntil,
      };
    };

    return reply.status(200).send({
      active: drops.active.map(withNotified),
      upcoming: drops.upcoming.map(withNotified),
      ended: drops.ended.map(withNotified),
    });
  });

  app.get('/v1/drops/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const sessionKey = getSessionKey(request);
    const drops = getDropsData();
    const allDrops = [...drops.active, ...drops.upcoming, ...drops.ended];
    const drop = allDrops.find((d) => d.id === id);

    if (!drop) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Drop not found',
        statusCode: 404,
      });
    }

    const reservedUntil = hasActiveReservation(drop.id, sessionKey);
    const items = drop.items.map((item) => {
      const override = dropRemainingStore.get(item.variant.id);
      return {
        ...item,
        remaining: override !== undefined ? override : item.remaining,
      };
    });

    return reply.status(200).send({
      ...drop,
      items,
      notified: reservedUntil !== null,
      reservedUntil,
    });
  });

  app.post('/v1/drops/:id/notify', async (request, reply) => {
    const { id } = request.params as { id: string };
    const drops = getDropsData();
    const allDrops = [...drops.active, ...drops.upcoming, ...drops.ended];
    const drop = allDrops.find((d) => d.id === id);

    if (!drop) {
      throw new AppError({
        code: 'NOT_FOUND',
        message: 'Drop not found',
        statusCode: 404,
      });
    }

    if (drop.status === 'ENDED') {
      throw new AppError({
        code: 'DROP_ENDED',
        message: 'This drop has already ended',
        statusCode: 409,
      });
    }

    const sessionKey = getSessionKey(request);
    const existingExpiry = hasActiveReservation(drop.id, sessionKey);
    if (existingExpiry) {
      return reply.status(200).send({
        dropId: drop.id,
        subscribed: true,
        alreadyReserved: true,
        reservedUntil: existingExpiry,
        message:
          drop.status === 'LIVE'
            ? 'Priority drop access already reserved'
            : 'Drop launch reminder already active',
      });
    }

    let subscribers = dropNotifyStore.get(drop.id);
    if (!subscribers) {
      subscribers = new Map<string, string>();
      dropNotifyStore.set(drop.id, subscribers);
    }

    const reservedUntil = new Date(Date.now() + RESERVATION_TTL_MS).toISOString();
    subscribers.set(sessionKey, reservedUntil);

    return reply.status(200).send({
      dropId: drop.id,
      subscribed: true,
      alreadyReserved: false,
      reservedUntil,
      message:
        drop.status === 'LIVE'
          ? 'Priority drop access reserved'
          : 'Drop launch reminder activated',
    });
  });
}
