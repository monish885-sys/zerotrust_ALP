import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import {
  connectTestDb,
  disconnectTestDb,
  seedTestUsers,
  ALICE_CONTEXT,
  BOB_CONTEXT,
  FAKE_CONTEXT,
} from './setup.js';

const api = request(app);

describe('Zero-Trust Banking API', () => {
  let aliceToken;
  let bobToken;

  before(async () => {
    await connectTestDb();
    await seedTestUsers();
    const loginAlice = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set(ALICE_CONTEXT)
      .send({ email: 'alice@bank.demo', password: 'alice123' });
    assert.strictEqual(loginAlice.status, 200, 'Alice login should succeed');
    aliceToken = loginAlice.body.token;

    const loginBob = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set(BOB_CONTEXT)
      .send({ email: 'bob@bank.demo', password: 'bob123' });
    assert.strictEqual(loginBob.status, 200, 'Bob login should succeed');
    bobToken = loginBob.body.token;
  });

  after(async () => {
    await disconnectTestDb();
  });

  describe('Health', () => {
    it('GET /health returns 200', async () => {
      const res = await api.get('/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.ok, true);
    });
  });

  describe('Auth', () => {
    it('POST /api/auth/login with valid credentials returns token and user', async () => {
      const res = await api
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .set(ALICE_CONTEXT)
        .send({ email: 'alice@bank.demo', password: 'alice123' });
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.token);
      assert.strictEqual(res.body.user.email, 'alice@bank.demo');
      assert.ok(res.body.user.baselineContext);
    });

    it('POST /api/auth/login with invalid password returns 401', async () => {
      const res = await api
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .set(ALICE_CONTEXT)
        .send({ email: 'alice@bank.demo', password: 'wrong' });
      assert.strictEqual(res.status, 401);
      assert.ok(res.body.error);
    });

    it('POST /api/auth/register creates user and returns token', async () => {
      const email = `test-${Date.now()}@bank.demo`;
      const res = await api
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .set({ 'x-device-id': 'new-device', 'user-agent': 'Test', 'x-forwarded-for': '127.0.0.1' })
        .send({ email, password: 'test123', fullName: 'Test User' });
      assert.strictEqual(res.status, 201);
      assert.ok(res.body.token);
      assert.strictEqual(res.body.user.email, email);
    });
  });

  describe('Balance (trust > 20)', () => {
    it('GET /api/balance with valid token and matching context returns 200 and balance', async () => {
      const res = await api
        .get('/api/balance')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set(ALICE_CONTEXT);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.currency, 'USD');
      assert.strictEqual(res.body.trustScore, 100);
      assert.ok(typeof res.body.balance === 'number');
    });

    it('GET /api/balance with valid token but fake device returns 200 with trust score 50 (balance allows > 20)', async () => {
      const res = await api
        .get('/api/balance')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set(FAKE_CONTEXT);
      assert.strictEqual(res.status, 200, 'Balance is allowed when score 50 > 20');
      assert.strictEqual(res.body.trustScore, 50);
    });

    it('GET /api/balance without token returns 401', async () => {
      const res = await api.get('/api/balance').set(ALICE_CONTEXT);
      assert.strictEqual(res.status, 401);
    });
  });

  describe('Profile (trust > 60)', () => {
    it('GET /api/profile with matching context returns 200', async () => {
      const res = await api
        .get('/api/profile')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set(ALICE_CONTEXT);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.email, 'alice@bank.demo');
      assert.strictEqual(res.body.trustScore, 100);
    });

    it('GET /api/profile with fake device returns 403', async () => {
      const res = await api
        .get('/api/profile')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set(FAKE_CONTEXT);
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.trustScore, 50);
    });
  });

  describe('Transfer (trust >= 80 only)', () => {
    it('POST /api/transfer-funds with matching context returns 200', async () => {
      const res = await api
        .post('/api/transfer-funds')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set('Content-Type', 'application/json')
        .set(ALICE_CONTEXT)
        .send({ amount: 1, toEmail: 'bob@bank.demo' });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(typeof res.body.newBalance === 'number');
    });

    it('POST /api/transfer-funds with fake device returns 403 Security Context Mismatch', async () => {
      const res = await api
        .post('/api/transfer-funds')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set('Content-Type', 'application/json')
        .set(FAKE_CONTEXT)
        .send({ amount: 1, toEmail: 'bob@bank.demo' });
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.error, 'Security Context Mismatch');
      assert.ok(res.body.trustScore < 80);
      assert.ok(res.body.message.includes('Trust score'));
    });

    it('POST /api/transfer-funds with invalid amount returns 400', async () => {
      const res = await api
        .post('/api/transfer-funds')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set('Content-Type', 'application/json')
        .set(ALICE_CONTEXT)
        .send({ amount: -1, toEmail: 'bob@bank.demo' });
      assert.strictEqual(res.status, 400);
    });

    it('POST /api/transfer-funds to non-existent recipient returns 404', async () => {
      const res = await api
        .post('/api/transfer-funds')
        .set('Authorization', `Bearer ${aliceToken}`)
        .set('Content-Type', 'application/json')
        .set(ALICE_CONTEXT)
        .send({ amount: 1, toEmail: 'nobody@bank.demo' });
      assert.strictEqual(res.status, 404);
    });
  });
});
