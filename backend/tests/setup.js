import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const TEST_URI = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI || 'mongodb://localhost:27017/zerotrust-banking-test';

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
];

export const ALICE_CONTEXT = {
  'x-device-id': 'seed-device-alice-001',
  'x-screen-resolution': '1920x1080',
  'user-agent': 'Mozilla/5.0 (Seed) Alice-Browser',
  'x-forwarded-for': '127.0.0.1',
};

export const BOB_CONTEXT = {
  'x-device-id': 'seed-device-bob-002',
  'x-screen-resolution': '1366x768',
  'user-agent': 'Mozilla/5.0 (Seed) Bob-Browser',
  'x-forwarded-for': '127.0.0.1',
};

export const FAKE_CONTEXT = {
  'x-device-id': 'fake-fingerprint-attack',
  'x-screen-resolution': '1920x1080',
  'user-agent': 'Mozilla/5.0 (Seed) Alice-Browser',
  'x-forwarded-for': '127.0.0.1',
};

export async function connectTestDb() {
  await mongoose.connect(TEST_URI);
}

export async function disconnectTestDb() {
  await mongoose.disconnect();
}

export async function seedTestUsers() {
  for (const u of SEED_USERS) {
    const hashed = await bcrypt.hash(u.password, 10);
    const { baselineContext, ...rest } = u;
    await User.findOneAndUpdate(
      { email: u.email },
      { ...rest, password: hashed, baselineContext },
      { upsert: true, new: true }
    );
  }
}
