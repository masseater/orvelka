import { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import { groundAt, type Shot, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { SHAFT } from "../beams.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { massive } from "../omen.ts";
import { BOOK } from "../plume.ts";
import { loops, pour } from "../torrent.ts";
import type { Track } from "./track.ts";

const ASHEN: V = [0.12, 0.1, 0.09];

export function scorch(kit: Kit, w: World, s: Shot, t: Track): void {
  const r = s.spec.radius;
  const from = t.now.clone().add(t.off);
  const face = kit.sides.rgb(s.team);
  const power = Math.min(1, s.age / 4) * Math.min(1, (s.spec.life - s.age) / 8 + 0.15);
  if (massive(s.spec)) pour(kit, w.stage, s, xyz(from), xyz(t.dir));
  else if (s.age % 2 === 0) {
    const mouth: V = [
      from.x + t.dir.x * r * 0.6,
      from.y + t.dir.y * r * 0.6,
      from.z + t.dir.z * r * 0.6,
    ];
    kit.glows.add(GLOW.orb, {
      at: mouth,
      size: (3 + r * 2.6) * power,
      color: kit.sides.tone(s.team, 3.4, 0.35),
      life: 5,
      alpha: 0.9,
      hold: 0.5,
    });
    kit.glows.add(GLOW.star, {
      at: mouth,
      size: (2.4 + r * 1.7) * power,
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
    size: 5 + r * 2.6,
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
  if (s.age % 5 === 0 && e[1] - g < 4)
    kit.marks.add(GLOW.scar, {
      at: [e[0], g + 0.24, e[2]],
      size: 2.4 + r * 1.3,
      color: [0.03, 0.024, 0.022],
      alpha: 0.7,
      life: 420,
      spin: 0,
    });
}

export function shaft(kit: Kit, t: Track, p: Vector3, alpha: number, eye: Vector3): void {
  const { spec } = t;
  const k = Math.min(1, t.age / 4) * Math.min(1, (spec.life - t.age) / 8 + 0.12);
  const e = new Vector3().copy(t.now).addScaledVector(t.v, t.length);
  const beam = (a: V, b: V): void =>
    kit.beams.put(
      a,
      b,
      (spec.radius * 1.12 + 0.25) * (0.3 + 0.7 * k),
      kit.sides.tone(t.team, 1.2),
      SHAFT.pillar,
      0.4 + 0.75 * k,
      t.id * 0.137,
    );
  beam(xyz(p), xyz(e));
  if (massive(spec)) loops(kit, t, xyz(p), xyz(t.dir), alpha, eye);
  if (t.after > 0)
    beam(xyz(t.turn), [
      t.turn.x + t.v.x * t.after,
      t.turn.y - t.v.y * t.after,
      t.turn.z + t.v.z * t.after,
    ]);
}
