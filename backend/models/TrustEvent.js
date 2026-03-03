import mongoose from 'mongoose';

const requestContextSchema = new mongoose.Schema({
  ip: String,
  deviceId: String,
  userAgent: String,
  screenResolution: String,
  timezone: String,
  language: String,
}, { _id: false });

const trustEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true }, // 'balance' | 'profile' | 'transfer' | 'login'
  trustScore: { type: Number, required: true },
  allowed: { type: Boolean, required: true },
  requestContext: { type: requestContextSchema, default: null },
  reason: { type: String, default: null },
}, { timestamps: true });

trustEventSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('TrustEvent', trustEventSchema);
