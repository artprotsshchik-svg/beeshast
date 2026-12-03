export function clampNowMs(nowMs: number | undefined, fallbackMs = 0): number {
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return fallbackMs;
  }
  return Math.floor(nowMs);
}

export function getElapsedSeconds(
  lastTimestampMs: number | undefined,
  nowMs: number,
): number {
  const safeLast = clampNowMs(lastTimestampMs, 0);
  const safeNow = clampNowMs(nowMs, 0);
  if (safeLast <= 0 || safeNow <= safeLast) return 0;
  return (safeNow - safeLast) / 1000;
}

export function getRemainingSeconds(
  lastTimestampMs: number | undefined,
  cooldownSec: number,
  nowMs: number,
): number {
  const safeLast = clampNowMs(lastTimestampMs, 0);
  if (safeLast <= 0 || cooldownSec <= 0) return 0;
  const elapsed = getElapsedSeconds(safeLast, nowMs);
  return Math.max(0, Math.ceil(cooldownSec - elapsed));
}

export function isCooldownReady(
  lastTimestampMs: number | undefined,
  cooldownSec: number,
  nowMs: number,
): boolean {
  return getRemainingSeconds(lastTimestampMs, cooldownSec, nowMs) <= 0;
}

export function computeOfflineElapsedSeconds(
  lastSavedAtMs: number | undefined,
  nowMs: number,
  maxOfflineSec = 12 * 3600,
): number {
  const elapsed = getElapsedSeconds(lastSavedAtMs, nowMs);
  if (elapsed <= 0) return 0;
  return Math.min(Math.max(0, maxOfflineSec), elapsed);
}
