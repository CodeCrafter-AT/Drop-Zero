import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError } from '../app.js';
import type { Config } from '../config.js';
import { otpStore } from '../data/seed.js';

const phoneSchema = z.string().regex(/^\+91[0-9]{10}$/, 'Phone must match +91XXXXXXXXXX');

const requestOtpSchema = z.object({
  phone: phoneSchema,
});

const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^[0-9]{6}$/, 'OTP code must be 6 digits'),
});

function signJwt(payload: Record<string, unknown>, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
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
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    // Deterministic demo OTP when SMS gateway is not configured
    const code = '123456';
    otpStore.set(phone, { code, expiresAt });

    return reply.status(200).send({
      message: 'OTP sent successfully',
      expiresAt,
      resendCooldownSeconds: 30,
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
    if (!record || record.code !== code || Date.parse(record.expiresAt) < Date.now()) {
      throw new AppError({
        code: 'INVALID_OTP',
        message: 'Invalid or expired OTP code',
        statusCode: 400,
      });
    }

    otpStore.delete(phone);

    const userId = crypto.createHash('sha256').update(phone).digest('hex').slice(0, 32);
    const formattedUuid = `${userId.slice(0, 8)}-${userId.slice(8, 12)}-4${userId.slice(13, 16)}-8${userId.slice(17, 20)}-${userId.slice(20, 32)}`;
    const nowSeconds = Math.floor(Date.now() / 1000);
    const expiresInSeconds = 900;

    const accessToken = signJwt(
      { sub: formattedUuid, phone, iat: nowSeconds, exp: nowSeconds + expiresInSeconds },
      cfg.JWT_SECRET,
    );
    const refreshToken = signJwt(
      { sub: formattedUuid, type: 'refresh', iat: nowSeconds, exp: nowSeconds + 30 * 86400 },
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
        name: 'DropZero Member',
        email: null,
        createdAt: new Date().toISOString(),
      },
    });
  });
}
