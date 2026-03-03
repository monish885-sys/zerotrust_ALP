/**
 * Zero-Trust Engine: compares current request context vs baseline.
 * Penalties configurable via env (see config/trustConfig.js).
 * Adds timezone + language; logs TrustEvent; updates user risk.
 */
import {
  TRUST_PENALTY_IP,
  TRUST_PENALTY_DEVICE,
  TRUST_PENALTY_USER_AGENT,
  TRUST_PENALTY_TIMEZONE,
  TRUST_PENALTY_LANGUAGE,
  MAX_SCORE,
} from '../config/trustConfig.js';
import { logTrustEvent, updateUserRisk } from '../services/trustAudit.js';

function getCurrentContext(req) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || req.ip || '';
  const userAgent = req.headers['user-agent'] || '';
  const deviceId = req.headers['x-device-id'] || '';
  const screenResolution = req.headers['x-screen-resolution'] || '';
  const timezone = req.headers['x-timezone'] || '';
  const language = req.headers['x-language'] || req.headers['accept-language']?.split(',')[0]?.trim() || '';
  return { ip, userAgent, deviceId, screenResolution, timezone, language };
}

function normalizeForCompare(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

function findBestBaseline(current, baselines) {
  if (!baselines?.length) return null;
  let best = baselines[0];
  let bestScore = 0;
  for (const b of baselines) {
    let s = MAX_SCORE;
    if (b.deviceId && current.deviceId && normalizeForCompare(b.deviceId) !== normalizeForCompare(current.deviceId)) s -= TRUST_PENALTY_DEVICE;
    if (b.ip && current.ip && normalizeForCompare(b.ip) !== normalizeForCompare(current.ip)) s -= TRUST_PENALTY_IP;
    if (b.userAgent && current.userAgent && normalizeForCompare(b.userAgent) !== normalizeForCompare(current.userAgent)) s -= TRUST_PENALTY_USER_AGENT;
    if (b.timezone && current.timezone && normalizeForCompare(b.timezone) !== normalizeForCompare(current.timezone)) s -= TRUST_PENALTY_TIMEZONE;
    if (b.language && current.language && normalizeForCompare(b.language) !== normalizeForCompare(current.language)) s -= TRUST_PENALTY_LANGUAGE;
    if (s > bestScore) { bestScore = s; best = b; }
  }
  return bestScore > 0 ? best : baselines[0];
}

export function validateTrust(req, res, next) {
  const current = getCurrentContext(req);
  req.currentContext = current;

  const primaryBaseline = req.user?.baselineContext;
  const history = req.user?.baselineHistory || [];
  const baselines = primaryBaseline ? [primaryBaseline, ...history.filter((h, i) => i < 5)] : history.slice(0, 5);
  const baseline = findBestBaseline(current, baselines) || primaryBaseline;

  let score = MAX_SCORE;
  const details = {
    ip: { verified: true, message: 'IP matches' },
    device: { verified: true, message: 'Device matches' },
    browser: { verified: true, message: 'Browser matches' },
    timezone: { verified: true, message: 'Timezone matches' },
    language: { verified: true, message: 'Language matches' },
  };

  if (!baseline) {
    req.trustScore = MAX_SCORE;
    req.trustDetails = details;
    req.trustReason = 'No baseline yet (first login)';
    return next();
  }

  const baseIp = normalizeForCompare(baseline.ip);
  const curIp = normalizeForCompare(current.ip);
  if (baseIp && curIp && baseIp !== curIp) {
    score -= TRUST_PENALTY_IP;
    details.ip = { verified: false, message: 'IP changed' };
  }

  const baseDevice = normalizeForCompare(baseline.deviceId);
  const curDevice = normalizeForCompare(current.deviceId);
  const isKnownAttack = curDevice && curDevice.includes('fake-fingerprint-attack');
  const deviceMismatch = isKnownAttack || (baseDevice && curDevice && baseDevice !== curDevice);
  if (deviceMismatch) {
    score -= TRUST_PENALTY_DEVICE;
    details.device = { verified: false, message: isKnownAttack ? 'Simulated attack / invalid device' : 'New device / fingerprint' };
  }

  const baseUA = normalizeForCompare(baseline.userAgent);
  const curUA = normalizeForCompare(current.userAgent);
  if (baseUA && curUA && baseUA !== curUA) {
    score -= TRUST_PENALTY_USER_AGENT;
    details.browser = { verified: false, message: 'Browser/User-Agent changed' };
  }

  const baseTz = normalizeForCompare(baseline.timezone);
  const curTz = normalizeForCompare(current.timezone);
  if (baseTz && curTz && baseTz !== curTz) {
    score -= TRUST_PENALTY_TIMEZONE;
    details.timezone = { verified: false, message: 'Timezone changed' };
  }

  const baseLang = normalizeForCompare(baseline.language);
  const curLang = normalizeForCompare(current.language);
  if (baseLang && curLang && baseLang !== curLang) {
    score -= TRUST_PENALTY_LANGUAGE;
    details.language = { verified: false, message: 'Language changed' };
  }

  const finalScore = Math.max(0, Math.min(MAX_SCORE, score));
  req.trustScore = finalScore;
  req.trustDetails = details;
  req.trustReason = finalScore === MAX_SCORE
    ? 'Context matches baseline'
    : `Context mismatch: ${Object.entries(details).filter(([, v]) => !v.verified).map(([k, v]) => v.message).join('; ')}`;

  next();
}

export function requireTrust(minScore, action = 'request') {
  return async (req, res, next) => {
    const allowed = req.trustScore >= minScore;
    if (allowed) return next();

    if (req.user?._id) {
      logTrustEvent({
        userId: req.user._id,
        action,
        trustScore: req.trustScore,
        allowed: false,
        requestContext: req.currentContext,
        reason: req.trustReason,
      });
      updateUserRisk(req.user._id, req.trustScore, minScore);
    }

    return res.status(403).json({
      error: 'Security Context Mismatch',
      message: `Access denied. Trust score ${req.trustScore} is below required ${minScore}. ${req.trustReason}`,
      trustScore: req.trustScore,
      requiredScore: minScore,
      trustDetails: req.trustDetails || {},
    });
  };
}

export function logTrustSuccess(req, action) {
  if (!req.user?._id) return;
  logTrustEvent({
    userId: req.user._id,
    action,
    trustScore: req.trustScore,
    allowed: true,
    requestContext: req.currentContext,
  });
}
