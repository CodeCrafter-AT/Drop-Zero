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
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeDefined();
  });

  it('GET /v1/health returns 200 ok', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
  });

  it('GET / serves web frontend or OpenAPI HTML docs', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.body.toUpperCase()).toContain('DROPZERO');
  });

  it('GET /docs serves interactive OpenAPI HTML docs', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/docs',
    });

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
    const response = await app.inject({
      method: 'GET',
      url: '/openapi.yaml',
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('openapi: 3.0.3');
  });

  it('GET /v1/catalog returns seeded products and categories', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/catalog',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.categories.length).toBeGreaterThan(0);
    expect(body.hasMore).toBe(false);
  });

  it('GET /v1/drops returns active, upcoming, and ended drops', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/drops',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.active.length).toBeGreaterThan(0);
    expect(body.upcoming.length).toBeGreaterThan(0);
    expect(body.ended.length).toBeGreaterThan(0);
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

  it('POST /v1/bag/items -> GET /v1/bag -> POST /v1/orders completes checkout flow', async () => {
    const variantId = '33333333-3333-4333-8333-333333333301';
    const sessionHeaders = { 'x-session-id': 'test-session-1' };

    const addRes = await app.inject({
      method: 'POST',
      url: '/v1/bag/items',
      headers: sessionHeaders,
      payload: { variantId, quantity: 1 },
    });
    expect(addRes.statusCode).toBe(200);
    const addBody = JSON.parse(addRes.body);
    expect(addBody.totalPaise).toBeGreaterThan(0);

    const bagRes = await app.inject({
      method: 'GET',
      url: '/v1/bag',
      headers: sessionHeaders,
    });
    expect(bagRes.statusCode).toBe(200);
    const bagBody = JSON.parse(bagRes.body);
    expect(bagBody.items).toHaveLength(1);
    expect(bagBody.items[0].variantId).toBe(variantId);

    const orderRes = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      headers: {
        'idempotency-key': '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      },
      payload: {
        items: [{ variantId, quantity: 1 }],
        addressId: '55555555-5555-4555-8555-555555555501',
        deliveryOption: 'EXPRESS',
        paymentMethod: 'UPI',
      },
    });
    expect(orderRes.statusCode).toBe(201);
    const orderBody = JSON.parse(orderRes.body);
    expect(orderBody.status).toBe('PENDING_PAYMENT');
    expect(orderBody.totalPaise).toBeGreaterThan(0);
  });

  it('GET /non-existent returns 404 formatted error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/non-existent',
    });

    expect(response.statusCode).toBe(404);
    const body = JSON.parse(response.body);
    expect(body).toMatchObject({
      code: 'NOT_FOUND',
      requestId: expect.any(String),
    });
  });
});
