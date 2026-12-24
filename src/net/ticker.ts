const TICK_AT_60_HZ = "setInterval(() => postMessage(0), 1000 / 60)";

export class BackgroundTicker {
  private worker: Worker | null = null;
  private readonly tick: () => void;

  constructor(tick: () => void) {
    this.tick = tick;
  }

  get running(): boolean {
    return !!this.worker;
  }

  set running(run: boolean) {
    if (run === this.running) return;
    this.worker?.terminate();
    this.worker = null;
    if (!run) return;
    this.worker = new Worker(`data:text/javascript,${encodeURIComponent(TICK_AT_60_HZ)}`);
    this.worker.onmessage = this.tick;
  }
}
