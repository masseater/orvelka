import type { ComputeNode, WebGPURenderer } from "three/webgpu";

export interface Painted {
  start: number | null;
  end: number | null;
  delta: number;
}

export interface PaintedPass extends Painted {
  name: string;
  width: number;
  height: number;
}

type RenderPass = { width: number; height: number; textures: { name: string }[] | null };
type AnyPass = RenderPass | ComputeNode | ComputeNode[];
type Timing = object | null;

interface TimedBackend {
  readonly hasTimestamp: boolean;
  beginTimer(): Timing;
  endTimer(timing: Timing): Promise<Painted | null>;
  initTimestampQuery?: (pass: AnyPass, descriptor: object) => void;
}

function labelOf(pass: AnyPass): Omit<PaintedPass, keyof Painted> {
  if (!("textures" in pass)) return { name: "compute", width: 0, height: 0 };
  const { textures, width, height } = pass;
  const name = !textures
    ? "canvas"
    : textures.length
      ? textures
          .map((t) => t.name)
          .filter(Boolean)
          .join("+") || "sheet"
      : "depth";
  return { name, width, height };
}

export class Stopwatch {
  able: boolean;
  private readonly backend: TimedBackend;

  constructor(renderer: WebGPURenderer) {
    this.backend = renderer.backend as unknown as TimedBackend;
    this.able = this.backend.hasTimestamp;
  }

  time(run: () => void, tell: (p: Painted) => void): void {
    if (!this.able) return run();
    const { backend } = this;
    const timing = backend.beginTimer();
    try {
      run();
    } finally {
      backend.endTimer(timing).then(
        (p) => {
          if (p && p.delta > 0) tell(p);
        },
        () => (this.able = false),
      );
    }
  }

  split(run: () => void, tell: (list: PaintedPass[]) => void): void {
    const { backend } = this;
    const own = backend.initTimestampQuery;
    if (!this.able || !own) return run();
    const passes: Promise<PaintedPass | null>[] = [];
    backend.initTimestampQuery = (pass, descriptor) => {
      const timing = backend.beginTimer();
      own.call(backend, pass, descriptor);
      passes.push(backend.endTimer(timing).then((p) => p && { ...labelOf(pass), ...p }));
    };
    try {
      run();
    } finally {
      delete backend.initTimestampQuery;
      void Promise.all(passes).then(
        (list) => tell(list.filter((p) => p !== null)),
        () => (this.able = false),
      );
    }
  }
}
