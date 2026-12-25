import { InspectorBase, Vector2, type WebGPURenderer } from "three/webgpu";
import type { Quality } from "#/render/index.ts";
import { COLUMNS, PARTS, PER_MS, type Column, type Frames, type Part } from "./frames.ts";
import type { Load } from "./load.ts";
import type { Painted, PaintedPass, Stopwatch } from "./stopwatch.ts";

export interface Shown {
  now: number;
  frame: number;
  seat: number;
  scale: number;
  quality: Quality;
}

interface LongAnimationFrame extends PerformanceEntry {
  scripts: { invoker: string; sourceURL: string; sourceCharPosition: number; duration: number }[];
}

const LONG = "long-animation-frame";
const SAMPLED = 240;
const MOST = 65535;
const THOUSAND = 1000;

const tenths = (ms: number): number => Math.min(MOST, Math.max(0, Math.round((ms || 0) * PER_MS)));
const zero = (): Record<Part, number> =>
  Object.fromEntries(PARTS.map((p) => [p, 0])) as Record<Part, number>;

class Brush extends InspectorBase {
  private readonly stroke: (begins: boolean) => void;
  private depth = 0;

  constructor(stroke: (begins: boolean) => void) {
    super();
    this.stroke = stroke;
  }

  rest(): void {
    this.depth = 0;
  }

  override beginRender(): void {
    if (!this.depth++) this.stroke(true);
  }

  override finishRender(): void {
    if (!--this.depth) this.stroke(false);
  }
}

export class FrameLog {
  private readonly renderer: WebGPURenderer;
  private readonly load: Load;
  private rows = 0;
  private readonly began = Date.now();
  private readonly table = Object.fromEntries(COLUMNS.map((c) => [c, []])) as unknown as Record<
    Column,
    number[]
  >;
  private readonly turns: number[] = [];
  private readonly looks: Frames["looks"] = [];
  private readonly seats: Frames["seats"] = [];
  private readonly made: Frames["made"] = [];
  private readonly sweeps: number[] = [];
  private readonly long: Frames["long"] = [];
  private readonly passes: Frames["passes"] = [];
  private readonly size = new Vector2();
  private readonly brush: Brush;
  private readonly sweeper = new FinalizationRegistry<null>(() => this.swept());
  private readonly watcher: PerformanceObserver | null;
  private shown: Shown | null = null;
  private drawnAt = Number.NaN;
  private reached = 0;
  private spent = zero();
  private part: Part | null = null;
  private since = 0;
  private startedAt = Number.NaN;
  private held = 0;
  private closed = false;

  constructor(renderer: WebGPURenderer, load: Load) {
    this.renderer = renderer;
    this.load = load;
    let from: Part | null = null;
    this.brush = new Brush((begins) => {
      if (begins) from = this.part;
      this.turnTo(begins ? "render" : from);
    });
    renderer.inspector = this.brush;
    this.watcher = PerformanceObserver.supportedEntryTypes.includes(LONG)
      ? new PerformanceObserver((list) => this.linger(list.getEntries() as LongAnimationFrame[]))
      : null;
    this.watcher?.observe({ type: LONG });
    this.plant();
  }

  spend<T>(part: Part, run: () => T): T {
    const from = this.part;
    this.turnTo(part);
    try {
      return run();
    } finally {
      this.turnTo(from);
    }
  }

  private turnTo(part: Part | null): void {
    const now = performance.now();
    if (this.part) this.spent[this.part] += now - this.since;
    this.part = part;
    this.since = now;
  }

  show(shown: Shown): void {
    this.shown = shown;
  }

  skip(): void {
    this.drawnAt = Number.NaN;
  }

  time(turn: () => void, stopwatch: Stopwatch): void {
    const { rows } = this;
    let drawn = false;
    const run = (): void => void (drawn = this.keep(turn));
    const whole =
      rows % SAMPLED
        ? run
        : (): void => stopwatch.split(run, (list) => drawn && this.sample(rows, list));
    stopwatch.time(whole, (p) => drawn && this.paint(rows, p));
  }

  private keep(turn: () => void): boolean {
    const from = performance.now();
    if (!this.rows) this.held = this.renderer.info.resources.size;
    this.shown = null;
    this.spent = zero();
    this.part = null;
    this.brush.rest();
    turn();
    if (this.shown) this.write(this.shown, from, tenths(performance.now() - from));
    return !!this.shown;
  }

  private write({ now, frame, seat, scale, quality }: Shown, from: number, js: number): void {
    const { rows, renderer, size, spent, table, load } = this;
    const { drawCalls, triangles } = renderer.info.render;
    const gap = tenths(now - this.drawnAt);
    const row: Record<Column, number> = {
      gap,
      steps: frame - this.reached,
      js,
      ...(Object.fromEntries(PARTS.map((p) => [p, tenths(spent[p])])) as Record<Part, number>),
      gpuGap: 0,
      gpu: 0,
      calls: drawCalls,
      triangles: Math.round(triangles / THOUSAND),
    };
    for (const c of COLUMNS) table[c].push(row[c]);
    load.pass(gap);
    load.spend("cpu", js);
    this.turns.push(from);
    this.drawnAt = now;
    this.reached = frame;
    const { x: width, y: height } = renderer.getDrawingBufferSize(size);
    const look = this.looks.at(-1);
    if (
      look?.width !== width ||
      look.height !== height ||
      look.scale !== scale ||
      look.quality !== quality
    )
      this.looks.push({ row: rows, width, height, scale, quality });
    if (this.seats.at(-1)?.slot !== seat) this.seats.push({ row: rows, slot: seat });
    const { resources } = renderer.info;
    if (resources.size > this.held)
      for (const { type, name } of [...resources].slice(this.held - resources.size))
        this.made.push({ row: rows, type, name });
    this.held = resources.size;
    this.rows++;
  }

  private paint(row: number, { start, delta }: Painted): void {
    const { table, load } = this;
    const ms = Math.max(1, tenths(delta));
    table.gpu[row] = ms;
    load.spend("gpu", ms);
    if (start === null) return;
    if (table.gap[row]) table.gpuGap[row] = tenths(start - this.startedAt);
    this.startedAt = start;
  }

  private sample(row: number, list: readonly PaintedPass[]): void {
    const first = Math.min(...list.map((p) => p.start!));
    this.passes.push({
      row,
      list: list.map(({ name, width, height, start, delta }) => ({
        name,
        width,
        height,
        from: tenths(start! - first),
        ms: tenths(delta),
      })),
    });
  }

  private linger(list: readonly LongAnimationFrame[]): void {
    for (const { startTime, duration, scripts } of list) {
      const row = this.turns.findLastIndex((at) => at <= startTime + duration);
      if (row >= 0 && this.turns[row]! >= startTime)
        this.long.push({
          row,
          ms: Math.round(duration),
          scripts: scripts.map((s) => ({
            invoker: s.invoker,
            file: s.sourceURL.split("/").at(-1)!,
            char: s.sourceCharPosition,
            ms: Math.round(s.duration),
          })),
        });
    }
  }

  private plant(): void {
    this.sweeper.register({}, null);
  }

  private swept(): void {
    if (this.closed) return;
    if (this.rows) this.sweeps.push(this.rows - 1);
    this.plant();
  }

  sheet(): Frames {
    const { began, rows, table, looks, seats, made, sweeps, long, passes, renderer } = this;
    const { vendor, architecture, description } =
      (renderer.backend as { device?: { adapterInfo?: Partial<GPUAdapterInfo> } }).device
        ?.adapterInfo ?? {};
    return {
      began,
      rows,
      looks,
      seats,
      made,
      sweeps,
      long,
      passes,
      gpu: [vendor, architecture, description].filter(Boolean).join(" "),
      browser: navigator.userAgent,
      table: Object.fromEntries(
        COLUMNS.map((c) => [c, Uint16Array.from(table[c])]),
      ) as Frames["table"],
    };
  }

  dispose(): void {
    this.closed = true;
    this.watcher?.disconnect();
    if (this.renderer.inspector === this.brush) this.renderer.inspector = new InspectorBase();
  }
}
