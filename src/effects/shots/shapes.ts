import { Vector3 } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import { groundAt, radiusOf, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import type { Mirage } from "../mirage.ts";
import type { Shells } from "../pulse.ts";
import type { Gear, Track } from "./track.ts";

const FADING = 9;
export const swelling = (t: Track): boolean => t.dying <= FADING;

export function aim(kit: Kit, t: Track, p: Vector3, { since, left }: Gear, fresh: boolean): void {
  const { trails, glows, sides } = kit;
  const k = left / (since + left);
  const tone = sides.tone(t.team, 1.3);
  if (fresh)
    glows.add(GLOW.ring, {
      at: xyz(p),
      size: 2.4 + 8.5 * k ** 1.3,
      color: tone,
      life: 1,
      alpha: Math.min(1, 0.35 + since * 0.13),
      hold: 0.95,
      spin: 0,
    });
  const far = 5 + 17 * (1 - k);
  trails.add(
    [2, far].map((d) => ({ x: p.x + t.dir.x * d, y: p.y + t.dir.y * d, z: p.z + t.dir.z * d })),
    () => 0.34,
    tone,
    (u) => (1 - u) * 0.9,
  );
}

export function leash(
  kit: Kit,
  w: World,
  actors: readonly Actor[],
  t: Track,
  p: Vector3,
  floor: number,
  k: number,
): void {
  const o = actors.find((a) => a.slot === t.owner);
  if (!o?.rig.model.muzzles["palm"]) return;
  const { sides, trails } = kit;
  const h = o.point("palm");
  const sag = Math.min(7, h.distanceTo(p) * 0.07);
  const line = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    const [x, z] = [h.x + (p.x - h.x) * u, h.z + (p.z - h.z) * u];
    return {
      x,
      y: Math.max(
        groundAt(w.stage, x, z, h.y) + 0.4,
        h.y + (p.y - h.y) * u - Math.sin(u * Math.PI) * sag,
      ),
      z,
    };
  });
  trails.add(
    line,
    () => Math.max(0.09, floor * 0.3),
    sides.tone(t.team, 1.5, 0.3),
    () => 0.7 * Math.max(0, k),
  );
}

export function web(kit: Kit, t: Track, p: Vector3, floor: number, alpha: number): void {
  const { trails, sides } = kit;
  const { dir, spec, id } = t;
  const age = t.age + alpha;
  const wide = spec.radius * Math.min(1, 0.22 + age / 9);
  const [side, turn] = [new Vector3(dir.z, 0, -dir.x).normalize(), age * 0.045 + id];
  const up = new Vector3().crossVectors(dir, side);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const knot = (u: number, v: number): { x: number; y: number; z: number } => {
    const [a, b] = [u * Math.sqrt(1 - (v * v) / 2) * wide, v * Math.sqrt(1 - (u * u) / 2) * wide];
    const ahead =
      ((a * a + b * b) / (wide * wide) - 0.55) * 1.9 + 0.35 * Math.sin(age * 0.5 + u * 3 + v * 2);
    const q = p
      .clone()
      .addScaledVector(side, a * c - b * s)
      .addScaledVector(up, a * s + b * c)
      .addScaledVector(dir, ahead);
    return { x: q.x, y: q.y, z: q.z };
  };
  const rope = (list: { x: number; y: number; z: number }[], thick: number): void =>
    trails.add(
      list,
      () => Math.max(thick, floor * thick * 1.7),
      sides.tone(t.team, 1.1),
      () => 0.95,
    );
  const steps = Array.from({ length: 9 }, (_, i) => i / 4 - 1);
  for (const q of [-0.6, -0.2, 0.2, 0.6]) {
    rope(
      steps.map((u) => knot(u, q)),
      0.24,
    );
    rope(
      steps.map((v) => knot(q, v)),
      0.24,
    );
  }
  rope(
    Array.from({ length: 33 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      const q = p
        .clone()
        .addScaledVector(side, Math.cos(a) * wide)
        .addScaledVector(up, Math.sin(a) * wide)
        .addScaledVector(dir, 0.9);
      return { x: q.x, y: q.y, z: q.z };
    }),
    0.46,
  );
}

export function rim(kit: Kit, w: World, t: Track, floor: number, k: number, alpha: number): void {
  kit.hoop(
    w.stage,
    xyz(t.now),
    t.spec.radius * k,
    Math.max(0.3, floor * 0.55),
    kit.sides.tone(t.team, 1.1),
    alpha * Math.min(1, k * 2),
  );
}

export function swell(
  kit: Kit,
  shells: Shells,
  w: World,
  t: Track,
  floor: number,
  alpha: number,
): void {
  const { spec, team, id } = t;
  const age = Math.min(t.age + (t.live ? alpha : t.dying + alpha), spec.life + FADING);
  const spent = Math.max(0, age - spec.life) / FADING;
  const r = radiusOf({ spec, age: Math.min(age, spec.life) }) + 1.4 * spent;
  const k = Math.min(1, 0.5 + age / 5) * (1 - spent ** 1.6);
  const tone = kit.sides.tone(team, 1.25);
  shells.put(xyz(t.now), r, tone, k, age, spent * 1.1 - 0.12, (id * 0.37) % 7);
  const drop = t.now.y - groundAt(w.stage, t.now.x, t.now.z, t.now.y);
  if (drop < r)
    kit.hoop(
      w.stage,
      xyz(t.now),
      Math.sqrt(r * r - drop * drop),
      Math.max(1.5, floor * 1.2),
      tone,
      k,
    );
}

export function stand(
  kit: Kit,
  m: Mirage,
  t: Track,
  p: Vector3,
  alpha: number,
  frame: number,
  fresh: boolean,
): void {
  const { glows, sides } = kit;
  const left = t.spec.life - t.age;
  if (m.id !== t.id) m.cast(t.id, t.team, t.hp);
  m.place(p, t.age + alpha, left - alpha, t.hp, frame + alpha);
  if (!fresh) return;
  const k = Math.min(1, t.age / 10, Math.max(0, left / 12));
  const beat = 1 + 0.12 * Math.sin((frame + alpha) * 0.21);
  glows.add(GLOW.orb, {
    at: xyz(p),
    size: 1.5 * k * beat,
    color: [2.4, 1.8, 1],
    life: 1,
    alpha: 0.9,
    hold: 0.8,
    spin: 0,
  });
  glows.add(GLOW.star, {
    at: xyz(p),
    size: 3.4 * k * beat,
    color: sides.tone(t.team, 2.2, 0.55),
    life: 1,
    alpha: 0.7,
    hold: 0.5,
    spin: 0,
  });
  glows.add(GLOW.ring, {
    at: xyz(p),
    size: 2.1 * k,
    color: sides.tone(t.team, 1.3, 0.3),
    life: 1,
    alpha: 0.9,
    hold: 0.95,
    spin: 0,
  });
}
