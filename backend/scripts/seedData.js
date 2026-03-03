/**
 * Seed script: creates test users with baseline context and balances.
 * Run: node backend/scripts/seedData.js (from repo root or backend)
 * Uses MONGODB_URI from env; defaults to mongodb://localhost:27017/zerotrust-banking
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/zerotrust-banking';

const SEED_USERS = [
  {
    email: 'alice@bank.demo',
    password: 'alice123',
    fullName: 'Alice Demo',
    balance: 15000,
    baselineContext: {
      deviceId: 'seed-device-alice-001',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Seed) Alice-Browser',
      screenResolution: '1920x1080',
      capturedAt: new Date(),
    },
  },
  {
    email: 'bob@bank.demo',
    password: 'bob123',
    fullName: 'Bob Demo',
    balance: 8500,
    baselineContext: {
      deviceId: 'seed-device-bob-002',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Seed) Bob-Browser',
      screenResolution: '1366x768',
      capturedAt: new Date(),
    },
  },
  {
    email: 'carol@bank.demo',
    password: 'carol123',
    fullName: 'Carol Demo',
    balance: 22000,
    baselineContext: {
      deviceId: 'seed-device-carol-003',
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Seed) Carol-Browser',
      screenResolution: '2560x1440',
      capturedAt: new Date(),
    },
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (e) {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  }

  for (const u of SEED_USERS) {
    const hashed = await bcrypt.hash(u.password, 10);
    const { baselineContext, ...rest } = u;
    await User.findOneAndUpdate(
      { email: u.email },
      {
        email: u.email,
        password: hashed,
        fullName: u.fullName,
        balance: u.balance,
        baselineContext,
      },
      { upsert: true, new: true }
    );
    console.log('Upserted user:', u.email);
  }

  console.log('Seed complete. Users:', SEED_USERS.map((u) => u.email).join(', '));
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
