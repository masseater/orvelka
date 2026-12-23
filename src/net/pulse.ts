const BEAT = "setInterval(() => postMessage(0), 1000 / 60)";

export class Pulse {
  private worker: Worker | null = null;
  private readonly run: () => void;

  constructor(run: () => void) {
    this.run = run;
  }

  get on(): boolean {
    return !!this.worker;
  }

  set on(on: boolean) {
    if (on === !!this.worker) return;
    this.worker?.terminate();
    this.worker = null;
    if (!on) return;
    this.worker = new Worker(`data:text/javascript,${encodeURIComponent(BEAT)}`);
    this.worker.onmessage = this.run;
  }
}
