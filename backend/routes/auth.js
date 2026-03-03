import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import { loginValidation, registerValidation, handleValidation } from '../middleware/validation.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();
const ACCESS_TOKEN_EXP = process.env.ACCESS_TOKEN_EXP || '15m';
const REFRESH_TOKEN_EXP = process.env.REFRESH_TOKEN_EXP || '7d';
const LOCKOUT_MINUTES = Number(process.env.LOCKOUT_MINUTES) || 15;
const MAX_FAILED_ATTEMPTS = 5;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many attempts; try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(authLimiter);

function getContextFromRequest(req) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || req.ip || '';
  const userAgent = req.headers['user-agent'] || '';
  const deviceId = req.headers['x-device-id'] || '';
  const screenResolution = req.headers['x-screen-resolution'] || '';
  const timezone = req.headers['x-timezone'] || '';
  const language = req.headers['x-language'] || req.headers['accept-language']?.split(',')[0]?.trim() || '';
  return { deviceId, ip, userAgent, screenResolution, timezone, language };
}

function contextHash(deviceId) {
  return deviceId ? crypto.createHash('sha256').update(deviceId).digest('hex').slice(0, 16) : '';
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

async function updateBaseline(userId, context) {
  const baseline = { ...context, capturedAt: new Date() };
  await User.findByIdAndUpdate(userId, {
    baselineContext: baseline,
    $push: {
      baselineHistory: { $each: [baseline], $slice: -10 },
    },
    failedLoginAttempts: 0,
    lockUntil: null,
  });
}

// Register
router.post('/register', registerValidation, handleValidation, async (req, res, next) => {
  try {
    const { email, password, fullName } = req.body;
    const emailNorm = normalizeEmail(email);
    const existing = await User.findOne({ email: emailNorm });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: emailNorm,
      password: hashed,
      fullName,
    });
    const context = getContextFromRequest(req);
    await updateBaseline(user._id, context);

    const accessToken = jwt.sign(
      { userId: user._id.toString(), ch: contextHash(context.deviceId) },
      process.env.JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXP }
    );
    const refreshJwt = jwt.sign(
      { userId: user._id.toString(), rt: true },
      process.env.JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXP }
    );

    const u = await User.findById(user._id).select('-password -refreshTokenHash').lean();
    u.baselineContext = { ...context, capturedAt: new Date() };
    res.status(201).json({
      token: accessToken,
      refreshToken: refreshJwt,
      expiresIn: ACCESS_TOKEN_EXP,
      user: u,
      message: 'Registered and baseline context stored',
    });
  } catch (err) {
    next(err);
  }
});

// Login
router.post('/login', loginValidation, handleValidation, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const emailNorm = normalizeEmail(email);
    const user = await User.findOne({ email: emailNorm });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        error: 'Account temporarily locked',
        message: `Too many failed attempts. Try again after ${LOCKOUT_MINUTES} minutes.`,
      });
    }
    if (!(await bcrypt.compare(password, user.password))) {
      await User.findByIdAndUpdate(user._id, {
        $inc: { failedLoginAttempts: 1 },
        ...(user.failedLoginAttempts + 1 >= MAX_FAILED_ATTEMPTS
          ? { lockUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000) }
          : {}),
      });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const context = getContextFromRequest(req);
    await updateBaseline(user._id, context);

    const accessToken = jwt.sign(
      { userId: user._id.toString(), ch: contextHash(context.deviceId) },
      process.env.JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXP }
    );
    const refreshJwt = jwt.sign(
      { userId: user._id.toString(), rt: true },
      process.env.JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXP }
    );

    const u = await User.findById(user._id).select('-password -refreshTokenHash').lean();
    u.baselineContext = { ...context, capturedAt: new Date() };
    res.json({
      token: accessToken,
      refreshToken: refreshJwt,
      expiresIn: ACCESS_TOKEN_EXP,
      user: u,
      message: 'Logged in; baseline context updated',
    });
  } catch (err) {
    next(err);
  }
});

// Refresh token
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    if (!decoded.rt || !decoded.userId) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    const user = await User.findById(decoded.userId).select('_id');
    if (!user) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    const context = getContextFromRequest(req);
    const accessToken = jwt.sign(
      { userId: user._id.toString(), ch: contextHash(context.deviceId) },
      process.env.JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXP }
    );
    res.json({
      token: accessToken,
      expiresIn: ACCESS_TOKEN_EXP,
    });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    next(err);
  }
});

export default router;
