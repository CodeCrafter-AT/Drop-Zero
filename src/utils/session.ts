import crypto from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { config } from '../config.js';

export const revokedTokens = new Set<string>();

export interface VerifiedJwtPayload {
  sub: string;
  phone?: string;
  type?: string;
  iat: number;
  exp: number;
}

export function signJwt(payload: Record<string, unknown>, secret = config.JWT_SECRET): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyJwt(token: string, secret = config.JWT_SECRET): VerifiedJwtPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as VerifiedJwtPayload;
    if (!parsed.sub || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }
  return null;
}

export function getSessionKey(request: FastifyRequest): string {
  const token = extractBearerToken(request);
  if (token) {
    const verified = verifyJwt(token);
    if (verified && verified.type !== 'refresh') {
      return `user:${verified.sub}`;
    }
  }

  const sessionHeader = request.headers['x-session-id'];
  if (typeof sessionHeader === 'string' && sessionHeader.trim().length > 0) {
    return `guest:${sessionHeader.trim().slice(0, 64)}`;
  }

  return 'guest:default-session';
}
