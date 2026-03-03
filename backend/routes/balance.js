import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateTrust, requireTrust, logTrustSuccess } from '../middleware/validateTrust.js';
import { TRUST_MIN_BALANCE } from '../config/trustConfig.js';

const router = express.Router();

router.get(
  '/',
  authenticate,
  validateTrust,
  requireTrust(TRUST_MIN_BALANCE, 'balance'),
  (req, res, next) => {
    try {
      logTrustSuccess(req, 'balance');
      res.json({
        balance: req.user.balance,
        currency: 'USD',
        trustScore: req.trustScore,
        trustDetails: req.trustDetails || {},
        requestContext: req.currentContext || {},
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
