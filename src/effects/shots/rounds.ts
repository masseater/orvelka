import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { HEAD, LINE, type Knot } from "../strokes.ts";
import { thinned, type Flight, type Sign } from "./flight.ts";
import { grown } from "./track.ts";

const SOOTY: V = [0.24, 0.21, 0.19];
const COMET = { wide: 1.4, long: 3.2, lag: 0.55 };

const old = ({ run, t }: Flight, k: Knot): number =>
  (run - k.run) / Math.max(1, t.spec.speed) + t.dying;
const lasting = (f: Flight, k: Knot): number => clamp(1 - old(f, k) / f.keep, 0, 1);
const neck = ({ t }: Flight, k: Knot): number => grown({ age: k.run / Math.max(1, t.spec.speed) });

function comet({ kit, t, p, floor, fade, side }: Flight, size: number): void {
  const wide = Math.max(size, floor * 1.35) * COMET.wide;
  kit.strokes.head(HEAD.shell, p, t.dir, wide, (wide / COMET.wide) * COMET.long, side, fade, 1, {
    lag: COMET.lag,
  });
}

interface SmokeStyle {
  keep: number;
  stride: number;
  max: number;
  minFloor: number;
  baseW: number;
  growW: number;
  growT: number;
  alphaScale: number;
  hotT: number;
  headScale: number;
}

const smokeSign = (style: SmokeStyle): Sign => ({
  keep: style.keep,
  draw(f) {
    const { kit, t, floor } = f;
    const big = t.spec.radius / 1.1;
    kit.strokes.line(
      LINE.smoke,
      (t.id * 0.37) % 1,
      thinned(f.path, style.stride, style.max),
      SOOTY,
      (_, k) =>
        Math.max(
          floor * style.minFloor,
          (style.baseW + style.growW * Math.min(1, old(f, k) / style.growT) ** 0.6) *
            big *
            neck(f, k),
        ),
      (_, k) => lasting(f, k) * style.alphaScale * Math.min(1, f.path.length / 4),
      (_, k) => Math.max(0, 1 - old(f, k) / style.hotT),
    );
    comet(f, style.headScale * big * grown(t));
  },
});

export const bolt: Sign = smokeSign({
  keep: 18,
  stride: 3,
  max: 14,
  minFloor: 0.55,
  baseW: 0.45,
  growW: 0.9,
  growT: 14,
  alphaScale: 0.65,
  hotT: 4,
  headScale: 1.3,
});

export const shell: Sign = smokeSign({
  keep: 46,
  stride: 4,
  max: 16,
  minFloor: 0.9,
  baseW: 0.9,
  growW: 1.9,
  growT: 24,
  alphaScale: 1,
  hotT: 5,
  headScale: 1.55,
});
