const RETRY_AFTER_MS = 5000;
const NOBODY_THERE_AFTER_MS = 1800000;

export class ScreenWakeLock {
  lock: WakeLockSentinel | null = null;
  private requestedAt = Number.NEGATIVE_INFINITY;
  private touchedAt = 0;

  touch(now: number): void {
    this.touchedAt = now;
  }

  nobodyIsThere(now: number): boolean {
    return now - this.touchedAt > NOBODY_THERE_AFTER_MS;
  }

  hold(wanted: boolean, now: number, evenIfNobodyIsThere = false): void {
    if (!wanted || (this.nobodyIsThere(now) && !evenIfNobodyIsThere)) {
      void this.lock?.release();
      this.lock = null;
    } else if (this.lock?.released !== false && now - this.requestedAt > RETRY_AFTER_MS) {
      this.requestedAt = now;
      void navigator.wakeLock?.request("screen").then(
        (lock) => (this.lock = lock),
        () => undefined,
      );
    }
  }
}
