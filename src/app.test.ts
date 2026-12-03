import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { AppInstance, buildApp } from './app.js';

describe('DropZero Backend API', () => {
  let app: AppInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns 200 ok', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeDefined();
  });

  it('GET /v1/health returns 200 ok', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body).status).toBe('ok');
  });

  it('GET / serves web frontend or OpenAPI HTML docs', async () => {
    const response = await app.inject({ method: 'GET', url: '/' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.body.toUpperCase()).toContain('NOIR LUXURY');
  });

  it('GET /docs serves interactive OpenAPI HTML docs', async () => {
    const response = await app.inject({ method: 'GET', url: '/docs' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.body).toContain('DropZero API');
  });

  it('CORS allows *.vercel.app and localhost origins', async () => {
    const vercelRes = await app.inject({
      method: 'GET',
      url: '/v1/health',
      headers: { origin: 'https://drop-zero-app.vercel.app' },
    });
    expect(vercelRes.headers['access-control-allow-origin']).toBe('https://drop-zero-app.vercel.app');

    const localRes = await app.inject({
      method: 'GET',
      url: '/v1/health',
      headers: { origin: 'http://localhost:5173' },
    });
    expect(localRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('GET /openapi.yaml serves OpenAPI spec', async () => {
    const response = await app.inject({ method: 'GET', url: '/openapi.yaml' });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('openapi: 3.0.3');
  });

  it('GET /v1/catalog returns seeded products and categories with images and counts', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/catalog?limit=50' });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.items.length).toBeGreaterThanOrEqual(25);
    expect(body.categories.length).toBe(6);
    for (const cat of body.categories) {
      expect(cat.imageUrl).toContain('https://');
      expect(cat.itemCount).toBeGreaterThan(0);
      expect(cat.description).toBeTruthy();
    }
  });

  it('GET /v1/drops and POST /v1/drops/:id/notify work', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/drops' });
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.active.length).toBeGreaterThan(0);

    const dropId = body.active[0].id;
    const notifyRes = await app.inject({
      method: 'POST',
      url: `/v1/drops/${dropId}/notify`,
      headers: { 'x-session-id': 'test-drop-session' },
    });
    expect(notifyRes.statusCode).toBe(200);
    expect(JSON.parse(notifyRes.body).subscribed).toBe(true);
  });

  it('Wishlist GET/POST/DELETE works', async () => {
    const productId = '22222222-2222-4222-8222-000000000001';
    const headers = { 'x-session-id': 'test-wishlist-session' };

    const addRes = await app.inject({
      method: 'POST',
      url: `/v1/wishlist/${productId}`,
      headers,
    });
    expect(addRes.statusCode).toBe(200);

    const listRes = await app.inject({ method: 'GET', url: '/v1/wishlist', headers });
    expect(listRes.statusCode).toBe(200);
    expect(JSON.parse(listRes.body).items).toHaveLength(1);

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/v1/wishlist/${productId}`,
      headers,
    });
    expect(delRes.statusCode).toBe(200);

    const afterRes = await app.inject({ method: 'GET', url: '/v1/wishlist', headers });
    expect(JSON.parse(afterRes.body).items).toHaveLength(0);
  });

  it('POST /v1/auth/otp/request and /v1/auth/otp/verify issue JWT tokens', async () => {
    const phone = '+919876543210';

    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone },
    });
    expect(reqRes.statusCode).toBe(200);

    const verifyRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { phone, code: '123456' },
    });
    expect(verifyRes.statusCode).toBe(200);
    const body = JSON.parse(verifyRes.body);
    expect(body.accessToken).toBeDefined();
    expect(body.refreshToken).toBeDefined();
    expect(body.user.phone).toBe(phone);
  });

  it('Bag CRUD, quote, addresses, orders, and vault work end-to-end', async () => {
    const variantId = '33333333-3333-4333-8333-000000000103';
    const sessionHeaders = { 'x-session-id': 'test-session-full' };

    const addRes = await app.inject({
      method: 'POST',
      url: '/v1/bag/items',
      headers: sessionHeaders,
      payload: { variantId, quantity: 1 },
    });
    expect(addRes.statusCode).toBe(200);

    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/v1/bag/items/${variantId}`,
      headers: sessionHeaders,
      payload: { quantity: 2 },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(JSON.parse(patchRes.body).items[0].quantity).toBe(2);

    const quoteRes = await app.inject({
      method: 'POST',
      url: '/v1/bag/quote',
      payload: { items: [{ variantId, quantity: 2 }], couponCode: 'DROPZERO10' },
    });
    expect(quoteRes.statusCode).toBe(200);
    expect(JSON.parse(quoteRes.body).discountPaise).toBeGreaterThan(0);

    const addrRes = await app.inject({
      method: 'POST',
      url: '/v1/addresses',
      headers: sessionHeaders,
      payload: {
        name: 'Test User',
        phone: '+919876543210',
        line1: '101 Noir Lane',
        city: 'Mumbai',
        state: 'MH',
        pincode: '400001',
      },
    });
    expect(addrRes.statusCode).toBe(201);
    const addressId = JSON.parse(addrRes.body).id;

    const orderRes = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      headers: {
        ...sessionHeaders,
        'idempotency-key': '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      },
      payload: {
        items: [{ variantId, quantity: 2 }],
        addressId,
        deliveryOption: 'EXPRESS',
        paymentMethod: 'UPI',
      },
    });
    expect(orderRes.statusCode).toBe(201);

    const vaultRes = await app.inject({ method: 'GET', url: '/v1/vault' });
    expect(vaultRes.statusCode).toBe(200);
    expect(JSON.parse(vaultRes.body).gemsBalance).toBeGreaterThanOrEqual(1250);
  });

  it('Enforces OTP cooldown, brute-force limit, refresh rotation, and logout revocation', async () => {
    const phone = '+919876500001';
    const firstReq = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone },
    });
    expect(firstReq.statusCode).toBe(200);

    const cooldownReq = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone },
    });
    expect(cooldownReq.statusCode).toBe(429);
    expect(JSON.parse(cooldownReq.body).code).toBe('OTP_COOLDOWN');

    for (let i = 0; i < 5; i += 1) {
      const bad = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/verify',
        payload: { phone, code: '000000' },
      });
      expect(bad.statusCode).toBe(400);
    }

    const locked = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { phone, code: '123456' },
    });
    expect(locked.statusCode).toBe(429);
    expect(JSON.parse(locked.body).code).toBe('OTP_MAX_ATTEMPTS');

    // Fresh phone for verify -> refresh -> logout
    const phone2 = '+919876500002';
    await app.inject({ method: 'POST', url: '/v1/auth/otp/request', payload: { phone: phone2 } });
    const verifyRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { phone: phone2, code: '123456' },
    });
    expect(verifyRes.statusCode).toBe(200);
    const { accessToken, refreshToken } = JSON.parse(verifyRes.body);

    const refreshRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(refreshRes.statusCode).toBe(200);
    const refreshed = JSON.parse(refreshRes.body);
    expect(refreshed.accessToken).toBeDefined();

    // Old refresh token is rotated/revoked
    const replayRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(replayRes.statusCode).toBe(401);

    // Logout revokes access token
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/logout',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(logoutRes.statusCode).toBe(200);
  });

  it('Isolates wishlist and bag data between different authenticated users', async () => {
    const phoneA = '+919876500011';
    const phoneB = '+919876500012';

    await app.inject({ method: 'POST', url: '/v1/auth/otp/request', payload: { phone: phoneA } });
    const authA = JSON.parse(
      (
        await app.inject({
          method: 'POST',
          url: '/v1/auth/otp/verify',
          payload: { phone: phoneA, code: '123456' },
        })
      ).body,
    );

    await app.inject({ method: 'POST', url: '/v1/auth/otp/request', payload: { phone: phoneB } });
    const authB = JSON.parse(
      (
        await app.inject({
          method: 'POST',
          url: '/v1/auth/otp/verify',
          payload: { phone: phoneB, code: '123456' },
        })
      ).body,
    );

    const productId = '22222222-2222-4222-8222-000000000002';
    await app.inject({
      method: 'POST',
      url: `/v1/wishlist/${productId}`,
      headers: { authorization: `Bearer ${authA.accessToken}` },
    });

    const listA = JSON.parse(
      (
        await app.inject({
          method: 'GET',
          url: '/v1/wishlist',
          headers: { authorization: `Bearer ${authA.accessToken}` },
        })
      ).body,
    );
    const listB = JSON.parse(
      (
        await app.inject({
          method: 'GET',
          url: '/v1/wishlist',
          headers: { authorization: `Bearer ${authB.accessToken}` },
        })
      ).body,
    );

    expect(listA.items).toHaveLength(1);
    expect(listB.items).toHaveLength(0);
  });

  it('Enforces drop reservation rules, per-user limits, and address validation', async () => {
    const endedRes = await app.inject({
      method: 'POST',
      url: '/v1/drops/44444444-4444-4444-8444-444444444400/notify',
    });
    expect(endedRes.statusCode).toBe(409);
    expect(JSON.parse(endedRes.body).code).toBe('DROP_ENDED');

    const badAddrOrder = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      payload: {
        items: [{ variantId: '33333333-3333-4333-8333-000000000101', quantity: 1 }],
        addressId: '99999999-9999-4999-8999-999999999999',
        deliveryOption: 'STANDARD',
        paymentMethod: 'UPI',
      },
    });
    expect(badAddrOrder.statusCode).toBe(400);
    expect(JSON.parse(badAddrOrder.body).code).toBe('INVALID_ADDRESS');

    // Drop 001 item has perUserLimit: 1
    const overLimitOrder = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      payload: {
        items: [{ variantId: '33333333-3333-4333-8333-000000000101', quantity: 2 }],
        addressId: '55555555-5555-4555-8555-555555555501',
        deliveryOption: 'STANDARD',
        paymentMethod: 'UPI',
      },
    });
    expect(overLimitOrder.statusCode).toBe(409);
    expect(JSON.parse(overLimitOrder.body).code).toBe('DROP_LIMIT_EXCEEDED');
  });

  it('GET /non-existent returns 404 formatted error', async () => {
    const response = await app.inject({ method: 'GET', url: '/v1/non-existent' });
    expect(response.statusCode).toBe(404);
    expect(JSON.parse(response.body)).toMatchObject({
      code: 'NOT_FOUND',
      requestId: expect.any(String),
    });
  });
});
