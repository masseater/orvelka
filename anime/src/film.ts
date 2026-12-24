import { caption } from "./letter.ts";
import { line } from "./lines.ts";
import { Match } from "./match.ts";
import { hex } from "./shade.ts";
import type { World } from "./world.ts";

export type Cue = [name: string, at: number, gain?: number, pan?: number, more?: Record<string, number>];
export interface Cut {
  id: string;
  len: number;
  say?: [id: string, at: number][];
  cue?: Cue[];
  draw: (t: number, k: number, f: number) => void;
}
export type Reel = (w: World) => Cut[];
export const FPS = 24;

export class Film {
  readonly w: World;
  readonly cuts: { cut: Cut; from: number; frames: number }[] = [];
  readonly total: number;
  private readonly seated: number;
  private readonly match: Match;
  private readonly subs: { a: number; b: number; text: string }[] = [];

  constructor(w: World, reels: Reel[]) {
    this.w = w;
    let from = 0;
    for (const r of reels) for (const cut of r(w)) {
      const frames = Math.max(1, Math.round(cut.len * FPS));
      this.cuts.push({ cut, from, frames });
      from += frames;
    }
    this.total = from;
    this.seated = this.cuts.find((c) => c.cut.id === "S12b")!.from;
    this.match = new Match(this.cuts, FPS);
    for (const c of this.cuts) for (const [id, at] of c.cut.say ?? []) {
      const l = line(id), t0 = c.from / FPS + at;
      l.subs.forEach((s, i) => {
        const next = l.subs[i + 1];
        const end = (c.from + c.frames) / FPS, stop = next ? t0 + next.at : t0 + l.len + 0.35;
        this.subs.push({ a: t0 + s.at, b: !next && t0 + l.len <= end && stop > end - 0.05 ? end : stop, text: s.text });
      });
    }
    this.subs.sort((a, b) => a.a - b.a);
    this.subs.forEach((s, i) => {
      const n = this.subs[i + 1];
      if (n) s.b = Math.min(s.b, n.a);
    });
  }

  find(i: number): { cut: Cut; from: number; frames: number } {
    return this.cuts.findLast((c) => c.from <= i) ?? this.cuts[0]!;
  }

  draw(i: number): void {
    const { w } = this;
    const c = this.find(i);
    const t = (i - c.from) / FPS;
    w.padded = i >= this.seated;
    w.begin(i / FPS, i, this.match.score(i / FPS));
    c.cut.draw(t, w.on2(t), i - c.from);
    const g = i / FPS + 1e-4;
    const s = this.subs.find((q) => g >= q.a && g < q.b);
    if (s) caption(w.over(), w.stage.w, w.stage.h, s.text);
    w.end();
  }

  score(): unknown {
    return {
      fps: FPS, total: this.total,
      cuts: this.cuts.map((c) => ({ id: c.cut.id, from: c.from / FPS, len: c.frames / FPS })),
      say: this.cuts.flatMap((c) => (c.cut.say ?? []).map(([id, at]) => ({ id, who: line(id).who, out: line(id).out, at: c.from / FPS + at, len: line(id).len }))),
      cue: this.cuts.flatMap((c) => (c.cut.cue ?? []).map(([name, at, gain, pan, more]) => ({ cut: c.cut.id, name, at: c.from / FPS + at, gain: gain ?? 1, pan: pan ?? 0, ...more }))),
    };
  }
}
export { hex };
