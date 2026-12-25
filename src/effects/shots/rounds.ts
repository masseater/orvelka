import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { HEAD, LINE, type Knot } from "../strokes.ts";
import { frameOf } from "../torrent.ts";
import { apart, beads, thinned, type Flight, type Sign } from "./flight.ts";

const SOOTY: V = [0.24, 0.21, 0.19];
const PALE: V = [0.78, 0.75, 0.7];
const FILM: V = [0.92, 0.9, 0.85];
const FOAM: V = [1.35, 1.35, 1.3];
const BUBBLE = 8.5;
const COMET = { wide: 1.4, long: 3.2, lag: 0.55 };

const old = ({ run, t }: Flight, k: Knot): number =>
  (run - k.run) / Math.max(1, t.spec.speed) + t.dying;
const lasting = (f: Flight, k: Knot): number => clamp(1 - old(f, k) / f.keep, 0, 1);

function comet({ kit, t, p, floor, fade }: Flight, size: number): void {
  const wide = Math.max(size, floor * 1.35) * COMET.wide;
  kit.strokes.head(
    HEAD.shell,
    p,
    t.dir,
    wide,
    (wide / COMET.wide) * COMET.long,
    kit.sides.tone(t.team, 1.5),
    fade,
    1,
    { lag: COMET.lag },
  );
}

export const wake: Sign = {
  keep: 15,
  draw(f) {
    const { kit, t, p, floor, fade, path, run, eye } = f;
    const big = t.spec.radius / 1.3;
    kit.strokes.line(
      LINE.pair,
      (t.id * 0.37) % 1,
      path,
      PALE,
      (_, k) =>
        Math.max(
          Math.min(0.9 * big + 0.09 * (run - k.run), apart(k, eye) * 0.036),
          apart(k, eye) * (0.008 + 0.0003 * Math.min(40, run - k.run)),
        ),
      (_, k) => lasting(f, k),
    );
    const size = Math.max(1.5 * big, floor * 1.35);
    kit.strokes.head(HEAD.bow, p, t.dir, size * 2.7, size * 2.9, FOAM, fade, 0, {
      lag: 0.28,
      phase: t.id * 0.37,
    });
    comet(f, 1.5 * big);
  },
};

export const twin: Sign = {
  keep: 16,
  draw(f) {
    const { kit, t, p, floor, fade, path, eye } = f;
    const big = t.spec.radius / 1.1;
    kit.strokes.line(
      LINE.pair,
      (t.id * 0.37) % 1,
      path,
      PALE,
      (_, k) => Math.max(1.9 * big, apart(k, eye) * 0.0165),
      (_, k) => lasting(f, k),
    );
    const size = Math.max(1.25 * big, floor * 1.35);
    const tone = kit.sides.tone(t.team, 1.4);
    kit.strokes.head(HEAD.floats, p, t.dir, size * 2.5, size * 3, tone, fade, 1, { lag: 0.2 });
    comet(f, 1.25 * big);
  },
};

export const bubbles: Sign = {
  keep: 24,
  draw(f) {
    const { kit, t, p, floor, fade, path, eye } = f;
    const big = t.spec.radius / 1.1;
    const [across] = frameOf([t.dir.x, t.dir.y, t.dir.z]);
    for (const k of beads(path, BUBBLE).slice(1, -1)) {
      const rest = lasting(f, k);
      const sway = Math.round(k.run / BUBBLE) % 2 ? 0.8 : -0.8;
      const at = {
        x: k.x + across[0] * sway,
        y: k.y + (1 - rest) * 2.4,
        z: k.z + across[2] * sway,
      };
      const size = Math.max(0.7 * big, apart(at, eye) * 0.006) * (0.8 + 1.2 * (1 - rest));
      kit.strokes.head(HEAD.bubble, at, t.dir, size, size, FILM, Math.min(1, rest * 1.6), 0.4);
    }
    const size = Math.max(2 * big, floor * 2.3);
    kit.strokes.head(HEAD.bubble, p, t.dir, size, size, kit.sides.tone(t.team, 1.5), fade, 1);
  },
};

export const plume: Sign = {
  keep: 46,
  draw(f) {
    const { kit, t, floor } = f;
    const big = t.spec.radius / 1.1;
    kit.strokes.line(
      LINE.smoke,
      (t.id * 0.37) % 1,
      thinned(f.path, 4, 16),
      SOOTY,
      (_, k) => Math.max(floor * 0.9, (0.9 + 1.9 * Math.min(1, old(f, k) / 24) ** 0.6) * big),
      (_, k) => lasting(f, k) * Math.min(1, f.path.length / 4),
      (_, k) => Math.max(0, 1 - old(f, k) / 5),
    );
    comet(f, 1.55 * big);
  },
};
