import type { WebGPURenderer } from "three/webgpu";

const FRAME = 1000 / 60;
const LATE = 24;

export class Theatre {
  readonly renderer: WebGPURenderer;
  readonly holder: HTMLElement;
  pace = 1;
  still = false;
  private owed = 0;
  private ratio = 0;
  private slow = 0;
  private last = 0;
  private bank = 0;

  constructor(renderer: WebGPURenderer, holder: HTMLElement) {
    this.renderer = renderer;
    this.holder = holder;
    holder.prepend(renderer.getCanvasTarget().domElement as HTMLCanvasElement);
    new ResizeObserver(() => {
      this.ratio = 0;
      this.fit();
    }).observe(holder);
  }

  get aspect(): number {
    return this.holder.clientWidth / Math.max(1, this.holder.clientHeight);
  }

  fit(): void {
    const { clientWidth: w, clientHeight: h } = this.holder;
    if (!w || !h) return;
    this.ratio ||= Math.min(devicePixelRatio, 1.5, Math.max(1, 1080 / h));
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
  }

  nudge(): void {
    this.still = true;
    this.owed++;
  }

  run(on: { poll(now: number): void; tick(): void; show(alpha: number): void }): void {
    const beat = (now: number): void => {
      requestAnimationFrame(beat);
      const gap = Math.min(80, now - this.last || FRAME);
      this.last = now;
      on.poll(now);
      const even = this.still || (this.pace === 1 && Math.abs(gap - FRAME) < 2.5);
      if (even) {
        if (!this.still || this.owed) on.tick();
        this.owed = Math.max(0, this.owed - 1);
        this.bank = 0;
      } else {
        this.bank += gap * this.pace;
        for (; this.bank >= FRAME; this.bank -= FRAME) on.tick();
      }
      this.ease(gap);
      on.show(even ? 1 : this.bank / FRAME);
    };
    requestAnimationFrame(beat);
  }

  private ease(gap: number): void {
    this.slow = gap > LATE ? this.slow + 1 : Math.max(0, this.slow - 0.25);
    if (this.slow <= 40 || this.ratio <= 0.6) return;
    this.ratio *= 0.8;
    this.slow = 0;
    this.fit();
  }
}
