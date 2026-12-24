const AGAIN = 5000;
const DESERTED = 1800000;

export class Vigil {
  private lock: WakeLockSentinel | null = null;
  private askedAt = Number.NEGATIVE_INFINITY;
  private touchedAt = 0;

  touch(now: number): void {
    this.touchedAt = now;
  }

  deserted(now: number): boolean {
    return now - this.touchedAt > DESERTED;
  }

  keep(due: boolean, now: number): void {
    if (!due || this.deserted(now)) {
      void this.lock?.release();
      this.lock = null;
    } else if (this.lock?.released !== false && now - this.askedAt > AGAIN) {
      this.askedAt = now;
      void navigator.wakeLock?.request("screen").then((lock) => (this.lock = lock), () => undefined);
    }
  }
}
