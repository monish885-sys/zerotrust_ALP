import express from 'express';
import User from '../models/User.js';
import TransferIdempotency from '../models/TransferIdempotency.js';
import { authenticate } from '../middleware/auth.js';
import { validateTrust, requireTrust, logTrustSuccess } from '../middleware/validateTrust.js';
import { transferValidation, handleValidation } from '../middleware/validation.js';
import { TRUST_MIN_TRANSFER } from '../config/trustConfig.js';

const router = express.Router();

router.post(
  '/',
  authenticate,
  validateTrust,
  requireTrust(TRUST_MIN_TRANSFER, 'transfer'),
  transferValidation,
  handleValidation,
  async (req, res, next) => {
    try {
      const idempotencyKey = req.headers['x-idempotency-key'];
      if (idempotencyKey) {
        const existing = await TransferIdempotency.findOne({ key: idempotencyKey, userId: req.user._id });
        if (existing) {
          return res.status(existing.statusCode).json(existing.body);
        }
      }

      const { amount, toEmail } = req.body;
      const numAmount = Number(amount);
      const toEmailNorm = String(toEmail).trim().toLowerCase();

      const fromId = req.user._id;
      const from = await User.findById(fromId);
      if (from.balance < numAmount) {
        const response = { error: 'Insufficient balance' };
        if (idempotencyKey) await TransferIdempotency.create({ key: idempotencyKey, userId: fromId, statusCode: 400, body: response });
        return res.status(400).json(response);
      }

      const to = await User.findOne({ email: toEmailNorm });
      if (!to) {
        const response = { error: 'Recipient not found' };
        if (idempotencyKey) await TransferIdempotency.create({ key: idempotencyKey, userId: fromId, statusCode: 404, body: response });
        return res.status(404).json(response);
      }
      if (to._id.toString() === fromId.toString()) {
        const response = { error: 'Cannot transfer to yourself' };
        if (idempotencyKey) await TransferIdempotency.create({ key: idempotencyKey, userId: fromId, statusCode: 400, body: response });
        return res.status(400).json(response);
      }

      from.balance -= numAmount;
      to.balance += numAmount;
      await from.save();
      await to.save();

      const successBody = {
        success: true,
        newBalance: from.balance,
        amount: numAmount,
        to: toEmailNorm,
        trustScore: req.trustScore,
      };
      logTrustSuccess(req, 'transfer');
      if (idempotencyKey) {
        await TransferIdempotency.create({ key: idempotencyKey, userId: fromId, statusCode: 200, body: successBody });
      }
      res.json(successBody);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
