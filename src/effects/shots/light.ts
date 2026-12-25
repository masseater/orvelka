import { TAU } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { FADES, HEAD, HOP, LINE, type Knot } from "../strokes.ts";
import { frameOf } from "../torrent.ts";
import { behind, left, type Sign } from "./flight.ts";
import type { Track } from "./track.ts";

function hoop(kit: Kit, t: Track, normal: V, size: number, grow: number, life: number): void {
  const { x, y, z } = t.pts.at(-1)!;
  kit.glows.add(GLOW.disc, {
    at: [x, y, z],
    normal,
    size,
    grow,
    life,
    color: kit.sides.tone(t.team, 1.35, 0.2),
    alpha: 0.9,
    spin: 0,
    hold: 0.85,
  });
}

const COIL = 12;
const TURNS = 18;

export const sail: Sign = {
  keep: 13,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const big = t.spec.radius / 1.2;
    const wide = Math.max(0.42 * big, floor * 0.62);
    kit.strokes.line(
      LINE.ray,
      0.2,
      path,
      f.side,
      (u) => wide * (0.4 + 0.6 * u),
      (u) => left(f, u) ** 0.8,
      (u) => u ** 1.6,
    );
    const [span, long] = [Math.max(2 * big, floor * 1.9), Math.max(3.2 * big, floor * 3)];
    const tone = kit.sides.tone(t.team, 1.2);
    if (t.source.includes("sail") || t.look === "lance")
      kit.strokes.head(
        HEAD.sail,
        behind(p, t.dir, long * 2.6),
        t.dir,
        span * 0.8,
        long * 0.8,
        tone,
        0.8 * fade,
        0.5,
      );
    kit.strokes.head(HEAD.sail, p, t.dir, span, long, tone, fade, 1);
  },
};

export const code: Sign = {
  keep: 18,
  draw(f) {
    const { kit, t, p, floor, path, run, fade } = f;
    const big = t.spec.radius;
    const since = t.dying * t.spec.speed;
    const wide = Math.max(0.55 * big, floor * 0.66);
    kit.strokes.line(
      LINE.code,
      0.2,
      path,
      f.side,
      () => wide,
      (_, k) => Math.max(0, 1 - (run - k.run + since) / FADES),
      () => 0.9,
    );
    const size = Math.max(1.8 * big, floor * 1.9);
    kit.strokes.head(HEAD.flag, p, t.dir, size, size, kit.sides.tone(t.team, 1.3), fade, 1);
  },
};

export const skip: Sign = {
  keep: 15,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const big = t.spec.radius;
    const wide = Math.max(3.4 * big, floor * 3.2);
    kit.strokes.line(
      LINE.skip,
      0.2,
      path,
      f.side,
      (u) => wide * (0.1 + 0.9 * Math.min(1, ((1 - u) * path.length) / 2.5)),
      (u) => left(f, u),
      (u) => 0.35 + 0.65 * u,
    );
    const tone = kit.sides.tone(t.team, 1.3);
    kit.strokes.head(
      HEAD.stone,
      p,
      t.dir,
      Math.max(2 * big, floor * 2),
      Math.max(0.9 * big, floor * 0.95),
      tone,
      fade,
      1,
    );
  },
  leave(kit, t) {
    const [past, now] = t.pts.slice(-2);
    if (past && now && Math.floor(past.run / HOP) !== Math.floor(now.run / HOP))
      hoop(kit, t, [0, 1, 0], 1.6 * t.spec.radius, 0.42 * t.spec.radius, 20);
  },
};

export const rule: Sign = {
  keep: 14,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const big = t.spec.radius;
    const wide = Math.max(1.7 * big, floor * 1.7);
    kit.strokes.line(
      LINE.rule,
      0.2,
      path,
      f.side,
      () => wide,
      (u) => left(f, u),
      (u) => u,
    );
    const size = Math.max(1.9 * big, floor * 2.4);
    kit.strokes.head(
      HEAD.star,
      p,
      t.dir,
      size * 0.8,
      size * 1.3,
      kit.sides.tone(t.team, 1.4),
      fade,
      1,
    );
  },
};

export const lens: Sign = {
  keep: 12,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const big = t.spec.radius;
    const wide = Math.max(0.4 * big, floor * 0.55);
    kit.strokes.line(
      LINE.ray,
      0.6,
      path,
      f.side,
      () => wide,
      (u) => left(f, u) ** 1.2,
      (u) => u,
    );
    const size = Math.max(2 * big, floor * 2);
    const tone = kit.sides.tone(t.team, 1.3);
    kit.strokes.head(HEAD.lens, p, t.dir, size, size, tone, fade, 1);
  },
  leave(kit, t) {
    if (t.age % 3 === 1) hoop(kit, t, [t.dir.x, t.dir.y, t.dir.z], 1.9 * t.spec.radius, 0.08, 15);
  },
};

export const talon: Sign = {
  keep: 7,
  draw(f) {
    const { kit, t, floor, path } = f;
    const wide = Math.max(1.5 * t.spec.radius, floor * 1.8);
    kit.strokes.line(
      LINE.talon,
      0.2,
      path,
      f.side,
      (u) => wide * (0.55 + 0.45 * u),
      (u) => left(f, u) ** 0.6,
      (u) => 0.2 + u,
    );
  },
};

export const anchor: Sign = {
  keep: 12,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const big = t.spec.radius;
    const wide = Math.max(0.5 * big, floor * 0.62);
    kit.strokes.line(
      LINE.bead,
      0.2,
      path,
      f.side,
      () => wide,
      (u) => left(f, u),
      (u) => u,
    );
    const size = Math.max(2.1 * big, floor * 2.2);
    kit.strokes.head(
      HEAD.anchor,
      p,
      t.dir,
      size,
      size * 1.15,
      kit.sides.tone(t.team, 1.4),
      fade,
      0.8,
    );
  },
};

function spotAt(path: readonly Knot[], run: number, from: number): { at: V; i: number } {
  let i = from;
  while (i > 0 && path[i]!.run > run) i--;
  const [a, b] = [path[i]!, path[Math.min(path.length - 1, i + 1)]!];
  const k = b.run > a.run ? Math.min(1, Math.max(0, (run - a.run) / (b.run - a.run))) : 0;
  return { at: [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k], i };
}

export const coil: Sign = {
  keep: 15,
  draw(f) {
    const { kit, t, p, floor, path, run, fade } = f;
    const big = t.spec.radius / 1.3;
    const wound = 2.4 + (big - 1) * 3.4;
    const reach = Math.min(run - path[0]!.run, wound * COIL);
    const wide = Math.max(0.3 * big, floor * 0.46);
    kit.strokes.line(
      LINE.ray,
      0.4,
      path.slice(-6),
      f.side,
      (u) => wide * (0.5 + 1.1 * u),
      (u) => left(f, u) * u,
      (u) => u,
    );
    const steps = Math.ceil((reach / COIL) * TURNS);
    if (steps > 2) {
      const [side, up] = frameOf([t.dir.x, t.dir.y, t.dir.z]);
      let i = path.length - 1;
      const list: Knot[] = [];
      for (let n = 0; n <= steps; n++) {
        const back = (n / steps) * reach;
        const s = run - back;
        const spot = spotAt(path, s, i);
        ({ i } = spot);
        const a = (s / COIL) * TAU;
        const r = Math.max(2 * big, floor * 1.7) * (0.3 + 0.7 * Math.min(1, back / COIL));
        const [c, q] = [Math.cos(a) * r, Math.sin(a) * r];
        list.push({
          x: spot.at[0] + side[0] * c + up[0] * q,
          y: spot.at[1] + side[1] * c + up[1] * q,
          z: spot.at[2] + side[2] * c + up[2] * q,
          run: s,
        });
      }
      list.reverse();
      kit.strokes.line(
        LINE.ray,
        0.7,
        list,
        f.side,
        () => wide,
        (u) => Math.min(1, u * 1.8) * Math.max(0, 1 - t.dying / 9),
        (u) => 0.75 * u * u,
      );
    }
    const size = Math.max(1.8 * big, floor * 2);
    const tone = kit.sides.tone(t.team, 1.4);
    kit.strokes.head(HEAD.whirl, p, t.dir, size, size, tone, fade, 1, { phase: run / (COIL * 4) });
  },
  leave(kit, t) {
    const big = t.spec.radius / 1.3;
    if (t.age % 4 === 1)
      hoop(kit, t, [t.dir.x, t.dir.y, t.dir.z], 1.8 * big, 0.14 * big, 14 + 8 * big);
  },
};
