# Zero-Trust Banking PoC

A MERN-stack proof-of-concept where access to sensitive features is gated by a **Continuous Trust Score**. The system snapshots the user's device/context at login and re-verifies it on every API call.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, FingerprintJS, Lucide React
- **Backend:** Node.js, Express
- **Database:** MongoDB
- **Auth:** JWT + contextual metadata (deviceId, IP, User-Agent, screen resolution)

## Features

- **Snapshot login:** Captures device fingerprint (FingerprintJS), IP, User-Agent, and screen resolution; stores as baseline in MongoDB and issues JWT.
- **Trust engine:** Middleware compares each request’s context to the baseline and computes a score (0–100) with penalties: IP −30, Device −50, User-Agent −20.
- **Adaptive access:**
  - `/api/balance` — allowed if score > 20
  - `/api/profile` — allowed if score > 60
  - `/api/transfer-funds` — **blocked** if score < 80 (403 + “Security Context Mismatch”)
- **UI:** Dashboard with balance, transfer form, Security Gauge (trust score + verified/failed signals), real-time request log, and “Simulate Attack” (request with modified fingerprint).

## Setup

### Backend

```bash
cd backend
cp env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

Runs on `http://localhost:5000`. Ensure MongoDB is running (e.g. `mongodb://localhost:27017`).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:3000` with proxy to the backend `/api`.

### Seed users (optional)

To pre-create test users and balances:

```bash
cd backend && npm run seed
```

Seeded logins: `alice@bank.demo` / `alice123`, `bob@bank.demo` / `bob123`, `carol@bank.demo` / `carol123`. Each has a baseline context; you can log in in the UI or use these in API tests.

### Tests

```bash
cd backend
JWT_SECRET=test-secret MONGODB_URI_TEST=mongodb://localhost:27017/zerotrust-banking-test npm test
```

Runs 21 tests (health, auth, balance, profile, transfer, trust middleware). See [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) for full results and descriptions.

### First run

1. Open `http://localhost:3000`. Register a new account or use a seeded user (e.g. `alice@bank.demo` / `alice123`).
2. Use the dashboard: view balance, try a transfer (works when score ≥ 80).
3. Click **Simulate Attack** to send a request with a fake device ID; transfer is blocked and the log shows the 403 and reason.

## Project layout

```
Zerotrust/
├── backend/
│   ├── middleware/
│   │   ├── auth.js          # JWT auth
│   │   └── validateTrust.js # Trust score + requireTrust(minScore)
│   ├── models/
│   │   └── User.js          # User + baselineContext
│   ├── routes/
│   │   ├── auth.js          # POST /login, /register
│   │   ├── balance.js       # GET /balance (score > 20)
│   │   ├── profile.js      # GET /profile (score > 60)
│   │   └── transfer.js      # POST /transfer-funds (score ≥ 80)
│   ├── scripts/
│   │   └── seedData.js   # npm run seed
│   ├── tests/            # node --test (integration + unit)
│   └── server.js
├── docs/
│   └── TEST_RESULTS.md   # Test run summary and seed user table
├── frontend/
│   ├── src/
│   │   ├── components/      # Login, Register, Dashboard, SecurityGauge, RequestLogFeed
│   │   ├── context/        # AuthContext, LogContext
│   │   └── lib/            # api, fingerprint (FingerprintJS + resolution/UA)
│   └── ...
└── README.md
```

## Trust score rules

| Condition              | Penalty |
|------------------------|--------|
| IP changed             | −30    |
| Device ID / fingerprint changed | −50 |
| User-Agent changed     | −20    |

Score starts at 100 and is clamped to 0–100. Transfer is only allowed when score ≥ 80.
