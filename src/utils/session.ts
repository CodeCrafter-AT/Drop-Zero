import type { FastifyRequest } from 'fastify';

export function getSessionKey(request: FastifyRequest): string {
  const sessionHeader = request.headers['x-session-id'];
  if (typeof sessionHeader === 'string' && sessionHeader.trim().length > 0) {
    return sessionHeader.trim();
  }
  const authHeader = request.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7, 39);
  }
  return 'default-session';
}
