import mongoose from 'mongoose';

const idempotencySchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  statusCode: { type: Number, required: true },
  body: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });

idempotencySchema.index({ key: 1 });

export default mongoose.model('TransferIdempotency', idempotencySchema);
