/**
 * Configurable trust penalties and thresholds from env.
 * Defaults match original: IP -30, Device -50, User-Agent -20; transfer requires 80.
 */
const toNum = (v, def) => {
  const n = Number(process.env[v]);
  return Number.isFinite(n) ? n : def;
};

export const TRUST_PENALTY_IP = toNum('TRUST_PENALTY_IP', 30);
export const TRUST_PENALTY_DEVICE = toNum('TRUST_PENALTY_DEVICE', 50);
export const TRUST_PENALTY_USER_AGENT = toNum('TRUST_PENALTY_USER_AGENT', 20);
export const TRUST_PENALTY_TIMEZONE = toNum('TRUST_PENALTY_TIMEZONE', 10);
export const TRUST_PENALTY_LANGUAGE = toNum('TRUST_PENALTY_LANGUAGE', 10);

export const TRUST_MIN_BALANCE = toNum('TRUST_MIN_BALANCE', 20);
export const TRUST_MIN_PROFILE = toNum('TRUST_MIN_PROFILE', 60);
export const TRUST_MIN_TRANSFER = toNum('TRUST_MIN_TRANSFER', 80);

export const MAX_SCORE = 100;
