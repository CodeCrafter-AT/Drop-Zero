import type { FastifyInstance } from 'fastify';
import { AppError } from '../app.js';
import { dropNotifyStore, getDropsData } from '../data/seed.js';
import { getSessionKey } from '../utils/session.js';

export async function dropsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/drops', async (request, reply) => {
    const sessionKey = getSessionKey(request);
    const drops = getDropsData();
    const withNotified = (drop: (typeof drops.active)[number]) => {
      const subscribers = dropNotifyStore.get(drop.id);
      return {
        id: drop.id,
        title: drop.title,
        bannerUrl: drop.bannerUrl,
        startsAt: drop.startsAt,
        endsAt: drop.endsAt,
        status: drop.status,
        notified: subscribers ? subscribers.has(sessionKey) : false,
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

    const subscribers = dropNotifyStore.get(drop.id);
    return reply.status(200).send({
      ...drop,
      notified: subscribers ? subscribers.has(sessionKey) : false,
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

    const sessionKey = getSessionKey(request);
    let subscribers = dropNotifyStore.get(drop.id);
    if (!subscribers) {
      subscribers = new Set<string>();
      dropNotifyStore.set(drop.id, subscribers);
    }
    subscribers.add(sessionKey);

    return reply.status(200).send({
      dropId: drop.id,
      subscribed: true,
      message:
        drop.status === 'LIVE'
          ? 'Priority drop access reserved'
          : 'Drop launch reminder activated',
    });
  });
}
