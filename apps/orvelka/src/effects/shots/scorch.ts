import type { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Shot, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { massive } from "../omen.ts";
import { BOOK } from "../plume.ts";
import { sideOf } from "./flight.ts";
import { pour } from "./pour.ts";
import { furrow, ploughs, rigOf, smoulders } from "./rigs.ts";
import type { Track } from "./track.ts";

const ASHEN: V = [0.12, 0.1, 0.09];

export function scorch(kit: Kit, w: World, s: Shot, t: Track): void {
  const r = s.spec.radius;
  const from = t.now.clone().add(t.off);
  const face = kit.sides.rgb(s.team);
  const power = Math.min(1, s.age / 4) * Math.min(1, (s.spec.life - s.age) / 8 + 0.15);
  if (massive(s.spec)) pour(kit, w.stage, s, t, xyz(from), xyz(t.dir), power);
  else if (s.age % 2 === 0) {
    const mouth: V = [
      from.x + t.dir.x * r * 0.6,
      from.y + t.dir.y * r * 0.6,
      from.z + t.dir.z * r * 0.6,
    ];
    kit.glows.add(GLOW.orb, {
      at: mouth,
      size: (1.5 + r * 1.2) * power,
      color: kit.sides.tone(s.team, 3.2, 0.3),
      life: 5,
      alpha: 0.8,
      hold: 0.5,
    });
    kit.glows.add(GLOW.star, {
      at: mouth,
      size: (2 + r * 1.1) * power,
      color: kit.sides.tone(s.team, 4.6, 0.5),
      life: 3,
      alpha: 0.8,
      hold: 0.35,
    });
  }
  kit.lamps.flash(xyz(from), face, 560 * power, 2);
  if (s.length >= 425) return;
  const e: V = [s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length];
  if (s.length > s.spec.speed * s.age - 1) {
    kit.glows.add(GLOW.star, {
      at: e,
      size: 3 + r * 1.4,
      color: kit.sides.tone(s.team, 3.4, 0.6),
      life: 2,
      hold: 0.45,
      front: r,
    });
    return;
  }
  const back: V = [-t.dir.x, -t.dir.y + 0.35, -t.dir.z];
  kit.lamps.flash(
    [e[0] + back[0] * 5, e[1] + back[1] * 5, e[2] + back[2] * 5],
    [1, 0.6, 0.3],
    1300 * power,
    2,
  );
  kit.glows.add(GLOW.star, {
    at: e,
    size: 4.6 + r * 0.9,
    color: [6, 4.6, 2.8],
    life: 3,
    hold: 0.4,
  });
  kit.sparks(e, 4, 1.7, { way: back, spread: 0.85, life: 20, size: 0.16 });
  if (s.age % 3 === 0)
    kit.clouds.add({
      at: e,
      book: BOOK.blast,
      size: 2.6 + r,
      life: 26,
      tint: ASHEN,
      alpha: 0.7,
      fire: 0.9,
      vel: [back[0] * 0.3 + kit.r(0.12), back[1] * 0.3 + 0.1, back[2] * 0.3 + kit.r(0.12)],
      rush: 1.6,
      tilt: 3,
    });
  if (s.age % 4 === 0)
    kit.debris(e, 1, 0.8, groundAt(w.stage, e[0], e[2], e[1] + 3), {
      size: 0.4,
      hot: 1,
      way: back,
    });
  const g = groundAt(w.stage, e[0], e[2], e[1] + 3);
  if (s.age % 5 || e[1] - g >= 4) return;
  const sod: V = [e[0], g, e[2]];
  if (kit.wet(sod))
    kit.spume(sod, 4, {
      stage: w.stage,
      way: [back[0] * 0.3, 1, back[2] * 0.3],
      speed: 1.1,
      size: 1.6 + r * 0.6,
      life: 36,
    });
  else
    kit.marks.scar({
      at: sod,
      size: 2.4 + r * 1.3,
      color: [0.03, 0.024, 0.022],
      alpha: 0.7,
      life: 420,
    });
}

export function shaft(
  kit: Kit,
  stage: Stage,
  t: Track,
  p: Vector3,
  alpha: number,
  eye: Vector3,
): void {
  const { spec, dir } = t;
  if (ploughs(t) && (t.live || smoulders(t)))
    furrow(kit, stage, t, xyz(p), xyz(dir), t.length, alpha);
  if (!t.live) return;
  const age = t.age + alpha;
  const k = Math.min(1, age / 4) * clamp((spec.life - age) / 8 + 0.12, 0, 1);
  const rig = rigOf();
  const tone = sideOf(kit, { team: t.team, homing: 1, source: t.source });
  const cast = (from: V, way: V, long: number): void => {
    kit.columns.put(
      from,
      [from[0] + way[0] * long, from[1] + way[1] * long, from[2] + way[2] * long],
      (spec.radius * 1.12 + 0.25) * (0.3 + 0.7 * k),
      tone,
      0.2 + 0.8 * k,
      rig.weave,
      t.id * 0.137,
    );
    rig.draw({ kit, stage, t, from, dir: way, long, age, power: k, eye });
  };
  cast(xyz(p), xyz(dir), t.length);
  if (t.after > 0) cast(xyz(t.turn), [dir.x, -dir.y, dir.z], t.after);
}
