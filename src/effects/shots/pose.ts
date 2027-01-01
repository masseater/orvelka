import { Quaternion, Vector3 } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { bySlot, groundAt, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { chain, slack } from "../chains.ts";
import { ablaze } from "../fire.ts";
import { GLOW } from "../glows.ts";
import { JET, type Kit } from "../kit.ts";
import { offLens } from "./flight.ts";
import { aim, leash } from "./shapes.ts";
import { grown, sized, type Track } from "./track.ts";

const turn = new Quaternion();
const s = new Vector3();
const Z = new Vector3(0, 0, 1);
const ROUND: Record<string, readonly [bulk: number, least: number]> = {
  shell: [1.55, 2.9],
  whelk: [1.9, 3],
  fluke: [1.7, 2.7],
  bolt: [1.45, 2.2],
  cane: [2, 3],
  salvo: [0.9, 1.7],
  fin: [0.86, 1.9],
  missile: [1.5, 2.2],
  rocket: [1.5, 2.2],
  torpedo: [1.5, 2.2],
};

export interface Stance {
  readonly w: World;
  readonly actors: readonly Actor[];
  readonly t: Track;
  readonly alpha: number;
  readonly p: Vector3;
  readonly floor: number;
  readonly fresh: boolean;
  readonly from: () => Vector3 | undefined;
}

export const upright = (q: Quaternion, yaw: number): Quaternion =>
  q.setFromAxisAngle(s.set(0, 1, 0), yaw);

export function pose(
  kit: Kit,
  q: Quaternion,
  { w, actors, t, alpha, p, floor, fresh, from }: Stance,
): number {
  const { beams, glows, sides, trails } = kit;
  const r = t.spec.radius;
  const { look, spec, dir, age } = t;
  const now = w.frame + alpha;
  const left = spec.life - age;
  const blink = (at: V, size: number): void => {
    if (fresh) glows.add(GLOW.orb, { at, size, color: sides.tone(t.team, 4, 0.4), life: 2 });
  };
  switch (look) {
    case "wall": {
      upright(q, t.length);
      p.y -= (1 - Math.min(1, age / 12, left / 14) ** 0.6) * 21;
      return 1;
    }
    case "lens": {
      const mark = bySlot(w, t.target);
      upright(q, mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : t.length);
      p.y += Math.sin(now * 0.05 + t.id) * 0.5;
      const shot =
        fresh &&
        w.shots.some(
          (o) =>
            o.age < 6 &&
            o.id !== t.id &&
            Math.abs(o.x - o.vx * o.age - t.now.x) + Math.abs(o.z - o.vz * o.age - t.now.z) < 1,
        );
      if (shot)
        glows.add(GLOW.star, { at: xyz(p), size: 6, color: sides.tone(t.team, 4, 0.3), life: 3 });
      beams.jet(new Vector3(p.x, p.y - 2.9, p.z), new Vector3(0, -1, 0), 0.3, 1.8, JET, t.id);
      return 0.8 * Math.min(1, age / 14, Math.max(0.01, left / 14));
    }
    case "dart": {
      const mark = bySlot(w, t.target);
      const to = mark
        ? new Vector3(mark.x - p.x, mark.y + 9 - p.y, mark.z - p.z).normalize()
        : dir.clone();
      q.setFromUnitVectors(Z, to);
      beams.jet(
        p.clone().addScaledVector(to, -1.9),
        to.clone().negate(),
        0.3,
        1.6 + t.v.length() * 1.4,
        JET,
        t.id,
      );
      return 1.5 * Math.min(1, 0.3 + age / 8, Math.max(0.01, left / 10));
    }
    case "barnacle": {
      const fixed = spec.kind === "drone";
      const step = Math.hypot(t.v.x, t.v.z);
      upright(
        q,
        fixed
          ? t.length + 0.3 * t.keen * Math.sin(now * 0.8)
          : step > 0.05
            ? Math.atan2(t.v.x, t.v.z)
            : t.id,
      );
      if (fixed)
        p.y =
          groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) +
          1.1 * t.keen * Math.abs(Math.sin(now * 0.4 + t.id));
      else if (spec.kind === "mine") p.y += Math.abs(Math.sin(now * 0.4 + t.id)) * step * 0.7 - 1;
      const scale =
        (fixed ? r * 0.73 : 1.05) * Math.min(1, 0.2 + age / 12, Math.max(0.01, left / 10));
      if ((w.frame + t.id * 7) % (step > 0.3 ? 10 : 40) < 4)
        blink([p.x, p.y + 2.4 * scale, p.z], 1.3);
      return scale;
    }
    case "drone": {
      upright(q, t.length || bySlot(w, t.owner)!.yaw);
      p.y += Math.sin(now * 0.07 + t.id) * 0.5;
      beams.jet(new Vector3(p.x, p.y - 0.6, p.z), new Vector3(0, -1, 0), 0.4, 2.4, JET, t.id);
      return Math.min(1, age / 10, left / 8 + 0.01);
    }
    case "mine": {
      upright(q, now * 0.012 + t.id);
      p.y += Math.sin(now * 0.05 + t.id) * 0.35;
      const last = spec.rope && from();
      if (last)
        trails.add(
          Array.from({ length: 9 }, (_, i) => ({
            x: last.x + (p.x - last.x) * (i / 8),
            y: last.y + (p.y - last.y) * (i / 8) - Math.sin((i / 8) * Math.PI) * 0.9,
            z: last.z + (p.z - last.z) * (i / 8),
          })),
          () => Math.max(0.24, floor * 0.7),
          sides.tone(t.team, 1.1),
          () => 0.9,
        );
      if ((w.frame + t.id * 7) % (age > 24 ? 18 : 60) < 5) blink([p.x, p.y + 2.7, p.z], 1.5);
      return Math.min(1, 0.3 + age / 14);
    }
    case "lob": {
      if (t.body !== "weight") break;
      if (spec.kind !== "drone") {
        q.setFromUnitVectors(Z, dir);
        if (r < 3.5) q.multiply(turn.setFromAxisAngle(s.set(1, 0, 0), t.roll * 1.7 + alpha * 0.27));
        return Math.max(r < 3.5 ? Math.min(3.6, Math.max(1.4, r * 0.9)) : r * 1.35, floor * 1.6);
      }
      const drop = Math.min(1, age / 7);
      upright(q, t.id * 2.4);
      q.multiply(
        turn.setFromAxisAngle(s.set(1, 0, 0), Math.PI / 2 + 0.24 * Math.cos(t.id * 1.7)),
      ).multiply(turn.setFromAxisAngle(s.set(0, 1, 0), 0.2 * Math.sin(t.id * 2.9)));
      p.y =
        groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) +
        1.15 +
        (1 - drop) * 0.8 +
        t.keen * (2.4 * t.keen + 0.3 * Math.sin(now * 2.1 + t.id));
      if ((w.frame + t.id * 7) % (left < 90 ? 12 : 26) < 5) blink([p.x, p.y + 2.1, p.z], 1.4);
      return 1.8 * Math.min(1, Math.max(0.01, left / 8));
    }
    case "buoy":
      if (spec.kind === "drone") {
        const mark = bySlot(w, t.target);
        const yaw = mark ? Math.atan2(mark.x - p.x, mark.z - p.z) : t.length;
        upright(q, yaw);
        q.multiply(
          turn.setFromAxisAngle(s.set(1, 0, 0), Math.PI / 2 + 0.07 * Math.sin(now * 0.06 + t.id)),
        ).multiply(turn.setFromAxisAngle(s.set(0, 1, 0), t.keen * now * 0.9));
        p.set(
          p.x - 2.4 * t.keen * Math.sin(yaw),
          p.y + Math.sin(now * 0.05 + t.id) * 0.5,
          p.z - 2.4 * t.keen * Math.cos(yaw),
        );
        return (r / 1.9) * Math.min(1, 0.3 + age / 12, Math.max(0.01, left / 10));
      }
      upright(q, t.roll * 2 + alpha * 0.24 + t.id);
      q.premultiply(turn.setFromAxisAngle(s.set(dir.z, 0, -dir.x).normalize(), 0.22));
      return Math.max(r / 1.9, floor);
    case "lamp": {
      const k = Math.min(1, 0.4 + age / 10, Math.max(0.01, left / 10));
      p.y += Math.sin(now * 0.09 + t.id) * 0.45;
      upright(q, now * 0.03 + t.id);
      q.premultiply(
        turn.setFromAxisAngle(
          s.set(dir.z, 0, -dir.x).normalize(),
          -0.3 + Math.sin(now * 0.13 + t.id) * 0.14,
        ),
      );
      if (fresh) {
        glows.add(GLOW.orb, {
          at: xyz(p),
          size: 7.4 * k,
          color: [2.3, 1.45, 0.6],
          life: 1,
          alpha: 0.6,
          hold: 0.25,
          spin: 0,
        });
        glows.add(GLOW.ring, {
          at: xyz(p),
          size: 3.5 * k * (1 + 0.05 * Math.sin(now * 0.3)),
          color: sides.tone(t.team, 1.3),
          life: 1,
          alpha: 0.95,
          hold: 0.95,
          spin: 0,
        });
      }
      return Math.max((r / 1.6) * k * 1.1, floor);
    }
    case "hook": {
      if (spec.kind !== "drone") break;
      const sway = t.keen * Math.sin(now * 1.7);
      q.setFromUnitVectors(
        Z,
        s
          .set(
            Math.sin(t.length) * 0.55 + 0.16 * sway,
            -1 + 0.7 * t.keen ** 2,
            Math.cos(t.length) * 0.55 - 0.16 * sway,
          )
          .normalize(),
      );
      p.y = groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) + 2.2 + 3 * t.keen ** 2;
      if ((w.frame + t.id * 7) % (left < 90 ? 14 : 34) < 5) blink([p.x, p.y + 4.2, p.z], 1.6);
      return 1.7 * Math.min(1, Math.max(0.01, left / 10));
    }
    case "needle":
    case "spear": {
      if (spec.kind !== "drone") break;
      const size = look === "needle" ? 1.5 : 0.62 + r * 0.24;
      const shiver = 0.16 * Math.max(0, 1 - age / 26) * Math.sin(age * 1.9);
      q.setFromUnitVectors(
        Z,
        s.set(Math.sin(t.length) * 0.5 + shiver, -1, Math.cos(t.length) * 0.5).normalize(),
      );
      p.y = groundAt(w.stage, t.now.x, t.now.z, t.now.y + 4) + size * 3.4;
      if ((w.frame + t.id * 7) % (left < 90 ? 14 : 34) < 5)
        blink(
          [
            p.x - Math.sin(t.length) * size * 2.2,
            p.y + size * 4.4,
            p.z - Math.cos(t.length) * size * 2.2,
          ],
          1.6,
        );
      if (look === "needle") leash(kit, w, actors, t, p, floor, Math.min(1, age / 10, left / 20));
      return size * Math.min(1, Math.max(0.01, left / 10));
    }
    case "boat": {
      const size = sized(t);
      upright(q, Math.atan2(dir.x, dir.z));
      p.y += Math.sin(now * 0.11 + t.id) * 0.5 - 3 * size;
      q.premultiply(
        turn.setFromAxisAngle(
          s.set(dir.x, 0, dir.z).normalize(),
          0.09 * Math.sin(now * 0.07 + t.id),
        ),
      );
      ablaze(kit, p, dir, size, now, t.id % 7);
      return size;
    }
    case "stone":
      upright(q, t.roll + alpha * 0.42);
      q.premultiply(turn.setFromAxisAngle(s.set(dir.z, 0, -dir.x).normalize(), -0.2));
      return Math.max(r / 1.7, floor);
    default:
  }
  q.setFromUnitVectors(Z, dir);
  if (look === "blade") {
    q.multiply(turn.setFromAxisAngle(s.set(1, 0, 0), t.roll + alpha * 0.52)).premultiply(
      turn.setFromAxisAngle(dir, 1.35),
    );
    return 1;
  }
  q.multiply(turn.setFromAxisAngle(spec.kind === "lob" ? s.set(1, 0, 0) : Z, t.roll));
  if (look === "missile" || look === "fin" || look === "torpedo") {
    const { name, since } = t.gear ?? { name: "", since: 0 };
    const thrust =
      name === "swim"
        ? 0.55
        : name === "wait"
          ? 0.55 * Math.max(0, 1 - since / 5)
          : name === "rush"
            ? Math.min(2.4, 1 + since * 0.35)
            : 1;
    beams.jet(
      p.clone().addScaledVector(dir, -1.8),
      dir.clone().negate(),
      0.34 * thrust ** 0.6,
      3.6 * thrust,
      JET,
      t.id,
    );
    if (name === "wait") aim(kit, t, p, t.gear!, fresh);
  }
  if (look === "hook" && spec.kind === "lob") {
    trails.add(
      t.pts.slice(-9),
      (u) => 0.3 + 0.5 * u,
      [0.1, 0.07, 0.09],
      (u) => u,
    );
    trails.add(
      t.pts.slice(-9),
      (u) => (Math.floor(u * 16) % 2 ? 0.62 : 0.3),
      [1.1, 0.95, 0.7],
      (u) => u,
    );
    return 1.6 * (r / 2.6);
  }
  if (look === "hook") {
    const o = actors.find((a) => a.slot === t.owner);
    if (o) {
      chain(kit, slack(o.point(o.rig.model.muzzles["palm"] ? "palm" : "@grapple"), p));
    }
    return 1.6;
  }
  const clear = offLens(floor);
  if (look === "spear") return Math.max(0.93 + r * 0.36, floor * 2.3) * clear;
  if (look === "needle") return Math.max(2.2, floor * 2.4) * clear;
  const [bulk, least] = ROUND[t.body!] ?? [1 / r, 1.9];
  const size = look === "shell" || look === "bolt" ? bulk * r * grown(t) : bulk * r;
  return Math.max(size, floor * least) * clear;
}
