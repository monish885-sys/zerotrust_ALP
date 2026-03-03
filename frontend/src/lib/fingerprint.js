import FingerprintJS from '@fingerprintjs/fingerprintjs';

let fpPromise = null;

export async function getDeviceId() {
  if (!fpPromise) fpPromise = FingerprintJS.load();
  const fp = await fpPromise;
  const result = await fp.get();
  return result.visitorId;
}

export function getScreenResolution() {
  const w = window.screen?.width ?? 0;
  const h = window.screen?.height ?? 0;
  return `${w}x${h}`;
}

export function getUserAgent() {
  return navigator.userAgent || '';
}
