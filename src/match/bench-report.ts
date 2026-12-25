import type { WebGPURenderer } from "three/webgpu";
import type { Stopwatch } from "#/frames/index.ts";
import type { Match } from "./match.ts";

export interface BenchReport {
  rows: [string, string][];
  steady: boolean;
  meanFps: number;
  lowFps: number;
  gpuMs: number | null;
  frames: number;
  adapter: string;
}

export class Bench {
  private renderer: WebGPURenderer;
  private stopwatch: Stopwatch;
  private frames: number;
  private gaps: number[] = [];
  private cpu: number[] = [];
  private gpu: number[] = [];
  private last = 0;
  private seen = 0;

  constructor(renderer: WebGPURenderer, stopwatch: Stopwatch, frames: number) {
    this.renderer = renderer;
    this.stopwatch = stopwatch;
    this.frames = frames;
  }

  get progress(): number {
    return Math.min(1, this.seen / (this.frames + Math.min(120, this.frames)));
  }

  skip(): void {
    this.last = 0;
  }

  tick(m: Match, now: number): boolean {
    this.seen++;
    const warm = Math.min(120, this.frames);
    if (this.last && this.seen > warm) this.gaps.push(now - this.last);
    this.last = now;
    const t = performance.now();
    m.step(true);
    if (this.seen > warm)
      this.stopwatch.time(
        () => m.draw(1),
        ({ delta }) => this.gpu.push(delta),
      );
    else m.draw(1);
    this.cpu.push(performance.now() - t);
    return this.seen >= this.frames + warm || m.ended !== null;
  }

  report(): BenchReport {
    const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
    const worst = this.gaps
      .slice()
      .sort((a, b) => b - a)
      .slice(0, Math.max(1, Math.round(this.gaps.length / 100)));
    const meanFps = 1000 / mean(this.gaps);
    const lowFps = 1000 / mean(worst);
    const gpuMs = this.gpu.length ? mean(this.gpu) : null;
    const info = (
      this.renderer.backend as unknown as {
        device?: { adapterInfo?: { vendor?: string; architecture?: string; description?: string } };
      }
    ).device?.adapterInfo;
    const adapter = info
      ? [info.vendor, info.architecture, info.description].filter(Boolean).join(" ")
      : "不明";
    return {
      meanFps,
      lowFps,
      gpuMs,
      frames: this.gaps.length,
      adapter,
      steady: meanFps >= 58 && lowFps >= 50,
      rows: [
        ["平均", `${meanFps.toFixed(1)} FPS`],
        ["下位1%", `${lowFps.toFixed(1)} FPS`],
        ["GPU", gpuMs === null ? "測れない" : `${gpuMs.toFixed(1)} MS`],
        ["CPU", `${mean(this.cpu).toFixed(1)} MS`],
        ["コマ数", String(this.gaps.length)],
      ],
    };
  }
}
