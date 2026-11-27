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

test('undefined endpoints return JSON 404 without exposing the framework', async () => {
  const response = await request(createApp()).get('/api/products');
  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: { message: 'Route not found' } });
  assert.equal(response.headers['x-powered-by'], undefined);
  assert.ok(response.headers['x-content-type-options']);
});

test('malformed JSON stays a client error', async () => {
  const response = await request(createApp())
    .post('/api/products')
    .set('Content-Type', 'application/json')
    .send('{invalid');
  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: { message: 'Invalid request' } });
});

test('unexpected errors do not expose internal details', async () => {
  const app = express();
  app.use(() => {
    throw new Error('Private database details');
  });
  app.use(errorHandler);
  const response = await request(app).get('/');
  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { error: { message: 'Internal server error' } });
});

test('application uses the CLI test configuration without opening a connection', () => {
  assert.equal(database.getDialect(), 'mysql');
  assert.equal(database.config.database, configurations.test.database);
  assert.equal(database.config.host, configurations.test.host);
  assert.notEqual(configurations.test.database, configurations.development.database);
  assert.equal(configurations.test.seederStorage, 'sequelize');
});
