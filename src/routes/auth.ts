import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import type { Config } from '../config.js';
import { otpStore } from '../data/seed.js';
import { extractBearerToken, revokedTokens, signJwt, verifyJwt } from '../utils/session.js';

const phoneSchema = z.string().regex(/^\+91[0-9]{10}$/, 'Phone must match +91XXXXXXXXXX');

const requestOtpSchema = z.object({
  phone: phoneSchema,
});

const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^[0-9]{6}$/, 'OTP code must be 6 digits'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

function formatUserId(phone: string): string {
  const userId = crypto.createHash('sha256').update(phone).digest('hex').slice(0, 32);
  return `${userId.slice(0, 8)}-${userId.slice(8, 12)}-4${userId.slice(13, 16)}-8${userId.slice(17, 20)}-${userId.slice(20, 32)}`;
}

export async function authRoutes(app: FastifyInstance, cfg: Config): Promise<void> {
  app.post('/v1/auth/otp/request', async (request, reply) => {
    const parsed = requestOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const { phone } = parsed.data;
    const now = Date.now();
    const existing = otpStore.get(phone);
    if (existing && existing.resendAvailableAt > now) {
      const waitSec = Math.ceil((existing.resendAvailableAt - now) / 1000);
      throw new AppError({
        code: 'OTP_COOLDOWN',
        message: `Please wait ${waitSec}s before requesting another OTP`,
        statusCode: 429,
        details: { retryAfterSeconds: waitSec },
      });
    }

    const expiresAt = new Date(now + OTP_TTL_MS).toISOString();
    // Deterministic sandbox OTP when SMS gateway is not configured
    const code = '123456';
    otpStore.set(phone, {
      code,
      expiresAt,
      resendAvailableAt: now + RESEND_COOLDOWN_MS,
      attempts: 0,
    });

    return reply.status(200).send({
      message: 'OTP sent successfully (sandbox demo)',
      expiresAt,
      resendCooldownSeconds: 30,
      sandboxMode: true,
    });
  });

  app.post('/v1/auth/otp/verify', async (request, reply) => {
    const parsed = verifyOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const { phone, code } = parsed.data;
    const record = otpStore.get(phone);
    if (!record) {
      throw new AppError({
        code: 'INVALID_OTP',
        message: 'No active OTP request found for this phone number',
        statusCode: 400,
      });
    }

    if (Date.parse(record.expiresAt) < Date.now()) {
      otpStore.delete(phone);
      throw new AppError({
        code: 'OTP_EXPIRED',
        message: 'OTP code has expired',
        statusCode: 400,
      });
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(phone);
      throw new AppError({
        code: 'OTP_MAX_ATTEMPTS',
        message: 'Too many failed OTP attempts. Please request a new OTP.',
        statusCode: 429,
      });
    }

    if (record.code !== code) {
      record.attempts += 1;
      throw new AppError({
        code: 'INVALID_OTP',
        message: 'Invalid OTP code',
        statusCode: 400,
      });
    }

    otpStore.delete(phone);

    const formattedUuid = formatUserId(phone);
    const nowSeconds = Math.floor(Date.now() / 1000);
    const expiresInSeconds = 900;

    const accessToken = signJwt(
      { sub: formattedUuid, phone, iat: nowSeconds, exp: nowSeconds + expiresInSeconds },
      cfg.JWT_SECRET,
    );
    const refreshToken = signJwt(
      { sub: formattedUuid, phone, type: 'refresh', iat: nowSeconds, exp: nowSeconds + 30 * 86400 },
      cfg.JWT_SECRET,
    );

    return reply.status(200).send({
      accessToken,
      refreshToken,
      expiresInSeconds,
      user: {
        id: formattedUuid,
        phone,
        phoneVerified: true,
        name: 'NOIR Member',
        email: null,
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/v1/auth/refresh', async (request, reply) => {
    const parsed = refreshSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        statusCode: 400,
        details: parsed.error.flatten(),
      });
    }

    const verified = verifyJwt(parsed.data.refreshToken, cfg.JWT_SECRET);
    if (!verified || verified.type !== 'refresh') {
      throw new AppError({
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired refresh token',
        statusCode: 401,
      });
    }

    revokedTokens.add(parsed.data.refreshToken);
    const nowSeconds = Math.floor(Date.now() / 1000);
    const expiresInSeconds = 900;

    const accessToken = signJwt(
      { sub: verified.sub, phone: verified.phone, iat: nowSeconds, exp: nowSeconds + expiresInSeconds },
      cfg.JWT_SECRET,
    );
    const refreshToken = signJwt(
      {
        sub: verified.sub,
        phone: verified.phone,
        type: 'refresh',
        iat: nowSeconds,
        exp: nowSeconds + 30 * 86400,
      },
      cfg.JWT_SECRET,
    );

    return reply.status(200).send({
      accessToken,
      refreshToken,
      expiresInSeconds,
      user: {
        id: verified.sub,
        phone: verified.phone ?? '+910000000000',
        phoneVerified: true,
        name: 'NOIR Member',
        email: null,
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/v1/auth/logout', async (request, reply) => {
    const token = extractBearerToken(request);
    if (token) {
      revokedTokens.add(token);
    }
    return reply.status(200).send({ success: true });
  });
}
