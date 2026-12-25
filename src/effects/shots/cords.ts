import type { V } from "#/render/index.ts";
import { HEAD, LINE, type Knot } from "../strokes.ts";
import { frameOf } from "../torrent.ts";
import { apart, beads, left, type Flight, type Sign } from "./flight.ts";

const THREAD: V = [1.5, 1.42, 1.3];
const NTH = 3;

function swayed(
  { t, path }: Flight,
  waves: (k: Knot, u: number) => readonly [across: number, up: number],
  pts: readonly Knot[] = path,
): Knot[] {
  const [side, up] = frameOf([t.dir.x, t.dir.y, t.dir.z]);
  return pts.map((k, i) => {
    const [a, b] = waves(k, i / Math.max(1, pts.length - 1));
    return {
      x: k.x + side[0] * a + up[0] * b,
      y: k.y + side[1] * a + up[1] * b,
      z: k.z + side[2] * a + up[2] * b,
      run: k.run,
    };
  });
}

export const thread: Sign = {
  keep: 34,
  draw(f) {
    const { kit, t, p, floor, eye, path } = f;
    const big = t.spec.radius / 0.8;
    const most = path.at(-1)!.run;
    const old = (k: Knot): number => (most - k.run) / t.spec.speed + t.dying;
    const loose = swayed(
      f,
      (k) => {
        const slack = Math.min(1, old(k) / 22);
        return [
          Math.sin(k.run * 0.21 + t.id) * 2.6 * slack,
          Math.sin(k.run * 0.13 + t.id * 2) * 1.1 * slack - 2.6 * slack * slack,
        ];
      },
      beads(path, 4.5),
    );
    kit.strokes.line(
      LINE.ray,
      0.8,
      loose,
      THREAD,
      (_, k) => Math.max(0.16, apart(k, eye) * 0.0021),
      (_, k) => Math.max(0, 1 - old(k) / f.keep) ** 0.7,
    );
    kit.strokes.head(
      HEAD.dart,
      p,
      t.dir,
      Math.max(0.5 * big, floor * 0.75),
      Math.max(2.9 * big, floor * 3.6),
      kit.sides.tone(t.team, 1.4),
      f.fade,
      0.9,
      { lag: 0.35 },
    );
  },
};

export const rope: Sign = {
  keep: 9,
  draw(f) {
    const { kit, t, floor, run } = f;
    const big = t.spec.radius / 1.1;
    const beat = (t.age + t.dying) * 0.9 + t.id;
    const cord = swayed(f, (k, u) => {
      const free = (1 - u) ** 1.2;
      return [
        Math.sin((run - k.run) * 0.24 - beat) * 1.5 * free,
        Math.cos((run - k.run) * 0.19 - beat * 0.7) * 0.8 * free,
      ];
    });
    kit.strokes.line(
      LINE.rope,
      0.2,
      cord,
      kit.sides.tone(t.team, 1.3),
      (u) => Math.max(0.42 * big, floor * 0.62) * (0.6 + 0.4 * u),
      (u) => Math.min(1, u * 5) * Math.max(0, 1 - t.dying / 8),
    );
  },
};

const shine = ({ t }: Flight): number => (t.nth % NTH ? 0 : 1);

export const tow: Sign = {
  keep: 6,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const bright = shine(f);
    const big = t.spec.radius / 0.8;
    kit.strokes.line(
      LINE.bead,
      0.2,
      path,
      f.side,
      () => Math.max(0.5 * big, floor * 0.72) * (1 + 0.35 * bright),
      (u) => left(f, u) ** 0.5 * (0.72 + 0.28 * bright),
      (u) => -(0.3 + 0.7 * bright) * u,
    );
    const size = Math.max(0.62 * big, floor * 0.95) * (1 + 0.4 * bright);
    kit.strokes.head(
      HEAD.stone,
      p,
      t.dir,
      size,
      size,
      kit.sides.tone(t.team, 1.3),
      fade,
      -(0.5 + 0.7 * bright),
    );
  },
};

export const lead: Sign = {
  keep: 7,
  draw(f) {
    const { kit, t, p, floor, path, fade } = f;
    const bright = shine(f);
    const big = t.spec.radius / 0.8;
    const wide = Math.max(0.4 * big, floor * 0.6) * (1 + 0.55 * bright);
    kit.strokes.line(
      LINE.ray,
      0.2,
      path,
      f.side,
      (u) => wide * (0.35 + 0.65 * u),
      (u) => left(f, u) ** 0.6 * (0.6 + 0.4 * bright),
      (u) => -(0.25 + 0.75 * bright) * u,
    );
    const size = Math.max(0.55 * big, floor * 0.8) * (1 + 0.45 * bright);
    kit.strokes.head(
      HEAD.shell,
      p,
      t.dir,
      size * 0.9,
      size * 1.9,
      kit.sides.tone(t.team, 1.3),
      fade,
      0.45 + 0.75 * bright,
    );
  },
};
