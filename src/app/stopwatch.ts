import * as THREE from "three/webgpu";
import type { WebGPURenderer } from "three/webgpu";

interface Timer {
  begin(): void;
  end(): Promise<{ delta: number } | null>;
}
const GPUTimer = (THREE as unknown as { GPUTimer: new (r: WebGPURenderer) => Timer }).GPUTimer;

export class Stopwatch {
  able: boolean;
  private busy = false;
  private readonly timer: Timer;

  constructor(renderer: WebGPURenderer) {
    this.able = (renderer.backend as unknown as { hasTimestamp: boolean }).hasTimestamp;
    this.timer = new GPUTimer(renderer);
  }

  time(run: () => void, tell: (ms: number) => void): void {
    if (this.busy || !this.able) return run();
    this.busy = true;
    this.timer.begin();
    try {
      run();
    } finally {
      this.timer.end().then((v) => {
        this.busy = false;
        if (v && v.delta > 0) tell(v.delta);
      }, () => (this.able = false));
    }
  }
}
