import type { Values } from "./knobs.ts";
import type { Slip } from "./measure.ts";

interface Shown {
  tap: Slip;
  hold: Slip;
  now: Values;
  end: number;
}
interface Grip {
  id: string;
  name: string;
  x: number;
  y: number;
  way: "x" | "y";
  at: readonly [x: number, y: number, anchor: "start" | "middle" | "end"];
}

const SPAN = 46;
const TOP = 230;
const PAD = { l: 34, r: 12, t: 14, b: 24 };
const WAS = {
  tap: [2.5, 2.48, 2.42, 2.33, 2.21, 2.05, 1.88, 1.71, 1.24, 0.95, 0.63, 0.49, 0.38, 0.3, 0.23, 0.18, 0.14, 0.11, 0.09, 0.07, 0.05, 0.04, 0.03, 0.02, 0.02],
  hold: [2.5, 2.48, 2.42, 2.33, 2.21, 2.05, 1.88, 1.88, 1.88, 1.88, 1.88, 1.88, 1.74, 1.5, 1.24, 0.95, 0.63, 0.59, 0.56, 0.54, 0.52, 0.51, 0.5, 0.49, 0.48, 0.48],
};

export class Curve {
  private shown: Shown | null = null;
  private w = 0;
  private h = 0;
  private grips: Grip[] = [];
  private held: string | null = null;

  constructor(private readonly svg: SVGSVGElement, private readonly move: (id: string, v: number) => void) {
    svg.addEventListener("pointerdown", (e) => {
      const p = this.at(e);
      const g = this.grips.toSorted((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (!g || Math.hypot(g.x - p.x, g.y - p.y) > 34) return;
      e.preventDefault();
      this.held = g.id;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => this.held && this.pull(this.at(e)));
    for (const t of ["pointerup", "pointercancel"] as const) svg.addEventListener(t, () => (this.held = null));
    new ResizeObserver(() => this.shown && this.draw(this.shown)).observe(svg);
  }

  private at(e: PointerEvent): { x: number; y: number } {
    const r = this.svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private x(frame: number): number {
    return PAD.l + (frame / SPAN) * (this.w - PAD.l - PAD.r);
  }

  private y(speed: number): number {
    return this.h - PAD.b - (Math.min(TOP, speed) / TOP) * (this.h - PAD.t - PAD.b);
  }

  private pull(p: { x: number; y: number }): void {
    const { now, end } = this.shown!;
    const speed = Math.max(0, ((this.h - PAD.b - p.y) / (this.h - PAD.t - PAD.b)) * TOP);
    const frame = Math.max(1, ((p.x - PAD.l) / (this.w - PAD.l - PAD.r)) * SPAN);
    const { hold, speed: first } = now as { hold: number; speed: number };
    const mean = (first * 0.62 + hold * 0.38) / 60;
    if (this.held === "speed" || this.held === "hold") this.move(this.held, speed);
    if (this.held === "reach") this.move("reach", frame * mean);
    if (this.held === "far") this.move("far", now["reach"]! + Math.max(0, frame - now["reach"]! / mean) * (hold / 60));
    if (this.held === "rest") this.move("rest", Math.min(98, (speed / Math.max(1, hold)) * 100));
    void end;
  }

  draw(s: Shown): void {
    this.shown = s;
    this.w = this.svg.clientWidth;
    this.h = this.svg.clientHeight;
    if (!this.w) return;
    const { tap, hold, now, end } = s;
    const line = (v: readonly number[], from = 0, to = v.length): string => v.slice(from, Math.min(to, SPAN + 1)).map((q, i) => `${i ? "L" : "M"}${this.x(i + from).toFixed(1)} ${this.y(q * 60).toFixed(1)}`).join("");
    const area = (from: number, to: number): string => {
      const last = Math.min(to, tap.speeds.length, SPAN + 1);
      return last - from < 2 ? "" : `${line(tap.speeds, from, to)}L${this.x(last - 1).toFixed(1)} ${this.y(0)}L${this.x(from).toFixed(1)} ${this.y(0)}Z`;
    };
    const n = tap.frames;
    const far = hold.frames;
    const rest = Math.min(tap.speeds.length - 1, n + end - 1);
    this.grips = [
      { id: "speed", name: "出始め", x: this.x(0), y: this.y(now["speed"]!), way: "y", at: [12, -8, "start"] },
      { id: "hold", name: "続けている時", x: this.x((n + far) / 2), y: this.y(now["hold"]!), way: "y", at: [0, -20, "middle"] },
      { id: "reach", name: "離す", x: this.x(n - 1), y: this.y((tap.speeds[n - 1] ?? 0) * 60), way: "x", at: [0, 26, "middle"] },
      { id: "far", name: "入れっぱなし", x: this.x(far - 1), y: this.y((hold.speeds[far - 1] ?? 0) * 60), way: "x", at: [14, 5, "start"] },
      { id: "rest", name: "慣性", x: this.x(rest), y: this.y((tap.speeds[rest] ?? 0) * 60), way: "y", at: [0, 26, "middle"] },
    ];
    const ticks = [0, 10, 20, 30, 40].map((f) => `<path class="grid" d="M${this.x(f)} ${PAD.t}V${this.y(0)}"/><text x="${this.x(f)}" y="${this.h - 7}" text-anchor="middle">${f}コマ</text>`).join("");
    const rungs = [60, 120, 180].map((v) => `<path class="grid" d="M${PAD.l} ${this.y(v)}H${this.w - PAD.r}"/><text x="${PAD.l - 6}" y="${this.y(v) + 4}" text-anchor="end">${v}</text>`).join("");
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
    this.svg.innerHTML = `${ticks}${rungs}<path class="was" d="${line(WAS.tap)}"/><path class="was dash" d="${line(WAS.hold)}"/><path class="fill" d="${area(0, n)}"/><path class="fill drift" d="${area(Math.max(0, n - 1), 999)}"/><path class="hold" d="${line(hold.speeds, 0, far)}"/><path class="tap" d="${line(tap.speeds, 0, n)}"/><path class="drift" d="${line(tap.speeds, Math.max(0, n - 1))}"/>${this.grips.map((g) => `<g class="grip ${g.way}${this.held === g.id ? " held" : ""}"><circle cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="7"/><text x="${(g.x + g.at[0]).toFixed(1)}" y="${(g.y + g.at[1]).toFixed(1)}" text-anchor="${g.at[2]}">${g.name}</text></g>`).join("")}`;
  }
}
