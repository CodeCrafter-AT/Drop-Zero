import type { FastifyInstance } from 'fastify';
import { AppError } from '../app.js';
import { getDropsData } from '../data/seed.js';

export async function dropsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/drops', async (_request, reply) => {
    const drops = getDropsData();
    return reply.status(200).send({
      active: drops.active.map(({ items: _items, ...drop }) => drop),
      upcoming: drops.upcoming.map(({ items: _items, ...drop }) => drop),
      ended: drops.ended.map(({ items: _items, ...drop }) => drop),
    });
  });

  app.get('/v1/drops/:id', async (request, reply) => {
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

    return reply.status(200).send(drop);
  });
}
