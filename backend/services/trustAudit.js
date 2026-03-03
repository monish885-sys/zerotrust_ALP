import TrustEvent from '../models/TrustEvent.js';
import User from '../models/User.js';

export async function logTrustEvent({ userId, action, trustScore, allowed, requestContext, reason }) {
  try {
    await TrustEvent.create({
      userId,
      action,
      trustScore,
      allowed,
      requestContext: requestContext || undefined,
      reason,
    });
  } catch (e) {
    console.error('TrustEvent log failed:', e.message);
  }
}

export async function updateUserRisk(userId, trustScore, minRequired) {
  if (trustScore >= minRequired) return;
  try {
    await User.findByIdAndUpdate(userId, {
      $inc: { suspiciousAttempts: 1 },
      lastLowTrustAt: new Date(),
      ...(trustScore < 50 ? { riskLevel: 'high' } : { riskLevel: 'medium' }),
    });
  } catch (e) {
    console.error('updateUserRisk failed:', e.message);
  }
}
