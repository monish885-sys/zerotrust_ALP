import mongoose from 'mongoose';

const baselineContextSchema = new mongoose.Schema({
  deviceId: { type: String, default: null },
  ip: { type: String, default: null },
  userAgent: { type: String, default: null },
  screenResolution: { type: String, default: null },
  timezone: { type: String, default: null },
  language: { type: String, default: null },
  capturedAt: { type: Date, default: Date.now },
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  fullName: { type: String, required: true, trim: true },
  balance: { type: Number, default: 10000 },
  baselineContext: { type: baselineContextSchema, default: null },
  baselineHistory: [{ type: baselineContextSchema }],
  refreshTokenHash: { type: String, default: null },
  riskLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
  lastLowTrustAt: { type: Date, default: null },
  suspiciousAttempts: { type: Number, default: 0 },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
}, { timestamps: true });

userSchema.index({ email: 1 });

export default mongoose.model('User', userSchema);
