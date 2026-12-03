import type { FastifyInstance } from 'fastify';
import { ordersStore, type VaultStatus } from '../data/seed.js';

export async function vaultRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/vault', async (_request, reply) => {
    const orderCount = ordersStore.size;
    const totalSpentPaise = Array.from(ordersStore.values()).reduce(
      (sum, o) => sum + o.totalPaise,
      0,
    );

    const gemsBalance = 1250 + orderCount * 250;
    const membershipTier: VaultStatus['membershipTier'] =
      orderCount >= 3 ? 'GOLD' : orderCount >= 1 ? 'SILVER' : 'SILVER';

    const status: VaultStatus = {
      streakDays: 5 + orderCount,
      gemsBalance,
      membershipTier,
      estimatedSavingsPaise: 150000 + Math.round(totalSpentPaise * 0.15),
      perks: [
        {
          id: 'early-access',
          title: '15-Min Early Drop Access',
          description: 'Enter live capsule queues 15 minutes before public release.',
          unlocked: true,
        },
        {
          id: 'zero-shipping',
          title: 'Complimentary Express Dispatch',
          description: 'Waived standard shipping on orders above ₹2,999.',
          unlocked: true,
        },
        {
          id: 'gold-concierge',
          title: 'NOIR Gold Archive Concierge',
          description: 'Unlock private restock allocations after 3 verified orders.',
          unlocked: orderCount >= 3,
        },
      ],
    };

    return reply.status(200).send(status);
  });
}
