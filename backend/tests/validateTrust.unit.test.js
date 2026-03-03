import { describe, it } from 'node:test';
import assert from 'node:assert';
import { validateTrust, requireTrust } from '../middleware/validateTrust.js';

function mockReq(overrides = {}) {
  return {
    user: null,
    headers: {},
    socket: {},
    ip: '',
    ...overrides,
  };
}

function runValidateTrust(baseline, currentHeaders) {
  const req = mockReq({
    user: baseline ? { baselineContext: baseline } : null,
    headers: {
      'x-device-id': '',
      'user-agent': '',
      'x-screen-resolution': '',
      'x-forwarded-for': '',
      ...currentHeaders,
    },
    ip: '127.0.0.1',
  });
  const res = { status: () => res, json: () => {} };
  let nextCalled = false;
  const next = () => { nextCalled = true; };
  validateTrust(req, res, next);
  assert.strictEqual(nextCalled, true);
  return req;
}

describe('validateTrust middleware', () => {
  it('sets trustScore 100 when no baseline', () => {
    const req = runValidateTrust(null, {});
    assert.strictEqual(req.trustScore, 100);
    assert.strictEqual(req.trustDetails.ip.verified, true);
  });

  it('sets trustScore 100 when context matches baseline', () => {
    const baseline = {
      deviceId: 'dev1',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/Test',
    };
    const req = runValidateTrust(baseline, {
      'x-device-id': 'dev1',
      'x-forwarded-for': '127.0.0.1',
      'user-agent': 'Mozilla/Test',
    });
    assert.strictEqual(req.trustScore, 100);
  });

  it('applies -50 when deviceId differs', () => {
    const baseline = { deviceId: 'dev1', ip: '127.0.0.1', userAgent: 'Mozilla/Test' };
    const req = runValidateTrust(baseline, {
      'x-device-id': 'fake-device',
      'x-forwarded-for': '127.0.0.1',
      'user-agent': 'Mozilla/Test',
    });
    assert.strictEqual(req.trustScore, 50);
    assert.strictEqual(req.trustDetails.device.verified, false);
  });

  it('applies -30 when IP differs', () => {
    const baseline = { deviceId: 'dev1', ip: '127.0.0.1', userAgent: 'Mozilla/Test' };
    const req = runValidateTrust(baseline, {
      'x-device-id': 'dev1',
      'x-forwarded-for': '192.168.1.1',
      'user-agent': 'Mozilla/Test',
    });
    assert.strictEqual(req.trustScore, 70);
    assert.strictEqual(req.trustDetails.ip.verified, false);
  });

  it('applies -20 when User-Agent differs', () => {
    const baseline = { deviceId: 'dev1', ip: '127.0.0.1', userAgent: 'Mozilla/Test' };
    const req = runValidateTrust(baseline, {
      'x-device-id': 'dev1',
      'x-forwarded-for': '127.0.0.1',
      'user-agent': 'Other-Browser',
    });
    assert.strictEqual(req.trustScore, 80);
    assert.strictEqual(req.trustDetails.browser.verified, false);
  });

  it('applies all penalties when all differ', () => {
    const baseline = { deviceId: 'dev1', ip: '127.0.0.1', userAgent: 'Mozilla/Test' };
    const req = runValidateTrust(baseline, {
      'x-device-id': 'other',
      'x-forwarded-for': '10.0.0.1',
      'user-agent': 'Other',
    });
    assert.strictEqual(req.trustScore, 0);
  });
});

describe('requireTrust', () => {
  it('calls next when score >= minScore', () => {
    const req = mockReq({ trustScore: 90 });
    const res = { status: () => ({ json: () => {} }) };
    let nextCalled = false;
    requireTrust(90)(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, true);
  });

  it('returns 403 when score < minScore', () => {
    const req = mockReq({ trustScore: 50, trustDetails: {}, trustReason: 'Test' });
    let statusCode;
    let body;
    const res = {
      status: (code) => { statusCode = code; return res; },
      json: (b) => { body = b; },
    };
    let nextCalled = false;
    requireTrust(90)(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(statusCode, 403);
    assert.strictEqual(body.error, 'Security Context Mismatch');
    assert.strictEqual(body.trustScore, 50);
  });
});
