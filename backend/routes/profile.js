import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateTrust, requireTrust, logTrustSuccess } from '../middleware/validateTrust.js';
import { TRUST_MIN_PROFILE } from '../config/trustConfig.js';

const router = express.Router();

router.get(
  '/',
  authenticate,
  validateTrust,
  requireTrust(TRUST_MIN_PROFILE, 'profile'),
  (req, res, next) => {
    try {
      const { fullName, email, baselineContext } = req.user;
      logTrustSuccess(req, 'profile');
      res.json({
        fullName,
        email,
        baselineContext: baselineContext ? {
          ip: baselineContext.ip,
          userAgent: baselineContext.userAgent,
          screenResolution: baselineContext.screenResolution,
          timezone: baselineContext.timezone,
          language: baselineContext.language,
          capturedAt: baselineContext.capturedAt,
        } : null,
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
