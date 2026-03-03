# Zero-Trust Banking – Test Results

**Run date:** 2025  
**Environment:** Node.js, MongoDB (local), backend test DB `zerotrust-banking-test`  
**Total tests:** 21  
**Passed:** 21  
**Failed:** 0  

---

## 1. Seed users and data

Seed script: `backend/scripts/seedData.js`  
Command: `npm run seed` (from `backend/`)

### Seeded users

| Email            | Password | Full Name   | Balance | Baseline device ID           |
|------------------|----------|-------------|---------|------------------------------|
| alice@bank.demo  | alice123 | Alice Demo  | 15,000  | seed-device-alice-001        |
| bob@bank.demo    | bob123   | Bob Demo    | 8,500   | seed-device-bob-002         |
| carol@bank.demo  | carol123 | Carol Demo  | 22,000  | seed-device-carol-003        |

Each user has a stored baseline context (IP, User-Agent, screen resolution) used by the trust engine. You can log in with these credentials in the UI or use them in API tests.

---

## 2. Test suite summary

Tests use Node.js built-in test runner (`node --test`) and Supertest.  
Run:  
`JWT_SECRET=your-secret MONGODB_URI_TEST=mongodb://localhost:27017/zerotrust-banking-test npm test`  
(from `backend/`)

### 2.1 Health

| Test | Result | Description |
|------|--------|-------------|
| GET /health returns 200 | Pass | Health check returns `{ ok: true }`. |

### 2.2 Auth

| Test | Result | Description |
|------|--------|-------------|
| POST /api/auth/login with valid credentials returns token and user | Pass | Login returns JWT and user with baseline context. |
| POST /api/auth/login with invalid password returns 401 | Pass | Wrong password returns 401 and error. |
| POST /api/auth/register creates user and returns token | Pass | New user is created, baseline stored, token returned. |

### 2.3 Balance (trust > 20)

| Test | Result | Description |
|------|--------|-------------|
| GET /api/balance with valid token and matching context returns 200 and balance | Pass | Same device as baseline: trust 100, balance returned. |
| GET /api/balance with valid token but fake device returns 200 with trust score 50 | Pass | Fake device: score 50; balance still allowed (50 > 20). |
| GET /api/balance without token returns 401 | Pass | No JWT returns 401. |

### 2.4 Profile (trust > 60)

| Test | Result | Description |
|------|--------|-------------|
| GET /api/profile with matching context returns 200 | Pass | Same device: trust 100, profile returned. |
| GET /api/profile with fake device returns 403 | Pass | Fake device: score 50 &lt; 60, 403 Security Context Mismatch. |

### 2.5 Transfer (trust >= 80 only)

| Test | Result | Description |
|------|--------|-------------|
| POST /api/transfer-funds with matching context returns 200 | Pass | Same device: trust 100, transfer succeeds. |
| POST /api/transfer-funds with fake device returns 403 | Pass | Fake device: score 50 &lt; 80, 403 with message and trustScore. |
| POST /api/transfer-funds with invalid amount returns 400 | Pass | Negative amount returns 400. |
| POST /api/transfer-funds to non-existent recipient returns 404 | Pass | Unknown recipient returns 404. |

### 2.6 Trust engine (unit)

| Test | Result | Description |
|------|--------|-------------|
| validateTrust: no baseline → score 100 | Pass | First login / no baseline gives full trust. |
| validateTrust: matching context → score 100 | Pass | Device/IP/UA match baseline. |
| validateTrust: deviceId differs → score 50 (−50) | Pass | Device penalty applied. |
| validateTrust: IP differs → score 70 (−30) | Pass | IP penalty applied. |
| validateTrust: User-Agent differs → score 80 (−20) | Pass | UA penalty applied. |
| validateTrust: all differ → score 0 | Pass | All penalties applied, score clamped to 0. |
| requireTrust: score ≥ minScore → next() | Pass | Access allowed when score meets threshold. |
| requireTrust: score &lt; minScore → 403 | Pass | 403 and Security Context Mismatch when below threshold. |

---

## 3. Trust score behaviour (verified by tests)

- **Balance:** Requires trust > 20. Score 50 (e.g. wrong device) still gets balance; score ≤ 20 would get 403.
- **Profile:** Requires trust > 60. Score 50 (wrong device) gets 403.
- **Transfer:** Requires trust ≥ 80. Only full or near-full context (e.g. score 100) can transfer; wrong device (50) gets 403.

Penalties: IP −30, Device −50, User-Agent −20. All tests confirm these values and the resulting access control.

---

## 4. How to run

```bash
# Seed main DB (zerotrust-banking)
cd backend && npm run seed

# Run tests (uses zerotrust-banking-test by default if MONGODB_URI_TEST not set)
JWT_SECRET=test-secret MONGODB_URI_TEST=mongodb://localhost:27017/zerotrust-banking-test npm test
```

MongoDB must be running. Tests use a separate DB so they do not modify seeded dev data.
