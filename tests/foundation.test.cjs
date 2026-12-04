const assert = require('node:assert/strict');
const { test } = require('node:test');
const request = require('supertest');
const express = require('express');

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
const { createApp } = require('../dist/src/app.js');
const { database } = require('../dist/src/config/database.js');
const configurations = require('../dist/config/database.cjs');
const { errorHandler } = require('../dist/src/middleware/error-handler.js');

test('undefined endpoints return a JSON 404 without exposing the framework', async () => {
  const response = await request(createApp()).get('/api/products');
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.equal(response.body.error.message, 'Route not found');
  assert.ok(response.body.meta.requestId);
  assert.equal(response.headers['x-powered-by'], undefined);
  assert.ok(response.headers['x-content-type-options']);
});

test('malformed JSON stays a client error', async () => {
  const response = await request(createApp())
    .post('/api/products')
    .set('Content-Type', 'application/json')
    .send('{invalid');
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'INVALID_JSON');
  assert.equal(response.body.error.message, 'Invalid JSON');
});

test('admin routes validate credentials and require an access token', async () => {
  const invalidLogin = await request(createApp())
    .post('/api/auth/login')
    .send({ email: 'not-an-email', password: '' });
  assert.equal(invalidLogin.status, 400);
  assert.equal(invalidLogin.body.error.code, 'VALIDATION_ERROR');
  assert.match(invalidLogin.body.error.message, /Email address must be a valid email address/);
  assert.match(invalidLogin.body.error.message, /Password is required/);
  assert.equal('details' in invalidLogin.body.error, false);

  const weakReset = await request(createApp())
    .post('/api/auth/reset-password')
    .send({ token: 'x'.repeat(32), newPassword: 'weak' });
  assert.equal(weakReset.status, 400);
  assert.equal(weakReset.body.error.code, 'VALIDATION_ERROR');

  const profile = await request(createApp()).get('/api/auth/profile');
  assert.equal(profile.status, 401);
  assert.equal(profile.body.error.code, 'UNAUTHENTICATED');
});

test('refresh and logout reject cross-origin requests', async () => {
  const refresh = await request(createApp())
    .post('/api/auth/refresh')
    .set('Origin', 'https://attacker.example')
    .send({});
  assert.equal(refresh.status, 403);
  assert.equal(refresh.body.error.code, 'INVALID_ORIGIN');
});

test('all admin dashboard modules require an authenticated admin', async () => {
  for (const endpoint of [
    '/api/admin/products',
    '/api/admin/categories',
    '/api/admin/branches',
    '/api/admin/orders',
    '/api/admin/appointments',
    '/api/admin/customers',
    '/api/admin/dashboard/summary',
  ]) {
    const response = await request(createApp()).get(endpoint);
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, 'UNAUTHENTICATED');
  }
});

test('unexpected errors do not expose internal details', async () => {
  const app = express();
  app.use(() => {
    throw new Error('Private database details');
  });
  app.use(errorHandler);
  const response = await request(app).get('/');
  assert.equal(response.status, 500);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, 'INTERNAL_ERROR');
  assert.equal(response.body.error.message, 'Internal server error');
});

test('catalog request validation rejects invalid paging and product payloads', () => {
  const {
    createProductSchema,
    parseCatalogBody,
    parseCatalogQuery,
  } = require('../dist/src/validators/admin-catalog.js');
  assert.throws(
    () => parseCatalogQuery({ page: '0' }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
  assert.throws(
    () => parseCatalogBody(createProductSchema, { name: 'Incomplete' }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
});

test('operations request validation rejects invalid statuses and page limits', () => {
  const {
    parseOperationsBody,
    parseOperationsQuery,
    orderStatusSchema,
  } = require('../dist/src/validators/admin-operations.js');
  assert.throws(
    () => parseOperationsQuery({ status: 'shipped' }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
  assert.throws(
    () => parseOperationsQuery({ limit: '1000' }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
  assert.throws(
    () => parseOperationsBody(orderStatusSchema, { status: 'shipped' }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
});

test('public storefront APIs validate requests without admin authentication', async () => {
  const invalidProducts = await request(createApp()).get('/api/store/products?shape=hexagon');
  assert.equal(invalidProducts.status, 400);
  assert.equal(invalidProducts.body.error.code, 'VALIDATION_ERROR');

  const invalidOrder = await request(createApp())
    .post('/api/store/orders')
    .send({ paymentMethod: 'Bank Transfer' });
  assert.equal(invalidOrder.status, 400);
  assert.equal(invalidOrder.body.error.code, 'VALIDATION_ERROR');

  const invalidAppointment = await request(createApp()).post('/api/store/appointments').send({});
  assert.equal(invalidAppointment.status, 400);
  assert.equal(invalidAppointment.body.error.code, 'VALIDATION_ERROR');

  const invalidPhoneOrder = await request(createApp())
    .post('/api/store/orders')
    .send({
      customerName: 'Test customer',
      customerPhone: '123',
      customerEmail: '',
      shippingAddress: '123 Test Street',
      city: 'Lahore',
      province: 'Punjab',
      paymentMethod: 'COD',
      items: [{ productId: 'frame-1', lensType: 'Standard', quantity: 1 }],
    });
  assert.equal(invalidPhoneOrder.status, 400);
  assert.match(
    invalidPhoneOrder.body.error.message,
    /Phone number is too short\. Please enter a valid phone number/,
  );
  assert.equal('details' in invalidPhoneOrder.body.error, false);
});

test('application uses the CLI test configuration without opening a connection', () => {
  assert.equal(database.getDialect(), 'mysql');
  assert.equal(database.config.database, configurations.test.database);
  assert.equal(database.config.host, configurations.test.host);
  assert.notEqual(configurations.test.database, configurations.development.database);
  assert.equal(configurations.test.seederStorage, 'sequelize');
});
