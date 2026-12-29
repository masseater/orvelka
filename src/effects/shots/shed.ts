import type { V } from "#/render/index.ts";
import { groundAt, radiusOf, type Shot, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { shroud } from "../cling.ts";
import { smoke, smoulder } from "../fire.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { dusted } from "../orrery.ts";
import { spray } from "../wave.ts";
import { scorch } from "./scorch.ts";
import { STILL, burning, shone, sized, type Track } from "./track.ts";

const SMOKE: V = [0.62, 0.58, 0.53];
const CUE = 14;

export function kindle(kit: Kit, t: Track): void {
  const { dir, now, team } = t;
  const tail = now.clone().addScaledVector(dir, -2.4);
  const back = xyz(dir.clone().negate());
  kit.glows.add(GLOW.star, {
    at: xyz(tail),
    size: 8,
    color: [9, 6.6, 3.4],
    life: 6,
    hold: 0.6,
    front: 3,
  });
  kit.glows.add(GLOW.disc, {
    at: xyz(tail),
    normal: xyz(dir),
    size: 2,
    grow: 1.25,
    color: kit.sides.tone(team, 1.2),
    alpha: 1,
    life: 13,
    hold: 0.95,
    spin: 0,
  });
  kit.sparks(xyz(tail), 6, 1.8, { way: back, spread: 0.4, life: 13, size: 0.13 });
  for (let i = 0; i < 3; i++)
    kit.clouds.add({
      at: xyz(tail),
      vel: [
        back[0] * kit.r(0.9, 0.3) + kit.r(0.12),
        back[1] * kit.r(0.9, 0.3) + kit.r(0.12),
        back[2] * kit.r(0.9, 0.3) + kit.r(0.12),
      ],
      size: 1.3,
      grow: 0.12,
      life: 30,
      tint: SMOKE,
      alpha: 0.6,
      from: 3,
      drag: 0.88,
    });
}

export function thump(kit: Kit, w: World, s: Shot): void {
  const at: V = [s.x, groundAt(w.stage, s.x, s.z, s.y + 4), s.z];
  kit.skirt(at, 6.5, { stage: w.stage, tall: 1.5, alpha: 0.72, life: 30 });
  kit.puffs(at, 5, {
    stage: w.stage,
    size: 1.3,
    speed: 0.34,
    alpha: 0.6,
    life: 38,
    up: 0.12,
    ring: 1,
  });
  kit.debris(at, 5, 0.42, at[1], { clod: 1, size: 0.34 });
  if (!kit.wet(at))
    kit.marks.scar({ at, size: 3, color: [0.05, 0.04, 0.035], alpha: 0.55, life: 420 });
  kit.quake(...at, 0.5);
}

export function shed(kit: Kit, w: World, s: Shot, t: Track): void {
  const { glows, clouds, sides } = kit;
  const at = xyz(s);
  switch (t.look) {
    case "flare": {
      const hot = kit.r(1.25, 0.75);
      const tip: V = [s.x + t.dir.x * 1.5, s.y + t.dir.y * 1.5, s.z + t.dir.z * 1.5];
      if (s.age % 2 === 0) {
        glows.add(GLOW.orb, {
          at: tip,
          size: 2.5 * hot,
          color: sides.tone(s.team, 2.6, 0.35),
          life: 3,
          alpha: 0.9,
          hold: 0.8,
        });
        glows.add(GLOW.star, {
          at: tip,
          size: 3.6 * hot,
          color: sides.tone(s.team, 4, 0.7),
          life: 2,
          hold: 0.6,
        });
      }
      if (s.age % 3 === 0)
        kit.sparks(tip, 1, 0.5, { life: 22, size: 0.1, color: sides.tone(s.team, 4, 0.4) });
      if (s.age % 6 === 0)
        clouds.add({
          at: [tip[0], tip[1] + 0.6, tip[2]],
          size: 0.8,
          grow: 0.05,
          life: 52,
          tint: [0.72, 0.6, 0.57],
          alpha: 0.42,
          vel: [kit.r(0.03), 0.13, kit.r(0.03)],
          lift: 0.002,
          from: 5,
        });
      return;
    }
    case "float": {
      const { delay = 0, every = 40, shots = 1 } = s.spec;
      const due = s.age < delay ? delay - s.age : every - ((s.age - delay) % every);
      if (s.hits >= shots || due > CUE) return;
      const k = 1 - due / CUE;
      glows.add(GLOW.orb, {
        at,
        size: 1.2 + 2.6 * k,
        color: sides.tone(s.team, 2 + 4 * k, 0.4),
        life: 2,
        alpha: 0.9,
      });
      if (due === CUE)
        glows.add(GLOW.ring, {
          at,
          size: 7,
          grow: -0.36,
          color: sides.tone(s.team, 2.4),
          life: CUE,
          spin: 0,
        });
      return;
    }
    case "claw": {
      const tail: V = [s.x - t.dir.x * 3, s.y - t.dir.y * 3, s.z - t.dir.z * 3];
      glows.add(GLOW.orb, {
        at: tail,
        size: 2.4,
        color: sides.tone(s.team, 2.8, 0.4),
        life: 3,
        alpha: 0.9,
        hold: 0.8,
      });
      glows.add(GLOW.streak, {
        at: tail,
        vel: [-t.dir.x * 0.8, -t.dir.y * 0.8, -t.dir.z * 0.8],
        size: 0.3,
        color: sides.tone(s.team, 2.2, 0.3),
        alpha: 0.8,
        life: 8,
        drag: 0.94,
        stretch: 9,
      });
      if (s.age % 3 === 0)
        clouds.add({
          at: tail,
          size: 0.9,
          grow: 0.06,
          life: 26,
          tint: SMOKE,
          alpha: 0.4,
          from: 4,
          drag: 0.9,
        });
      return;
    }
    case "missile":
    case "torpedo": {
      if (s.age % 2 === 0)
        clouds.add({
          at: [s.x - t.dir.x * 2, s.y - t.dir.y * 2, s.z - t.dir.z * 2],
          size: 0.95,
          grow: 0.05,
          life: 34,
          tint: SMOKE,
          alpha: 0.55,
          from: 4,
          drag: 0.9,
        });
      const g = t.look === "torpedo" && s.age % 4 === 0 ? groundAt(w.stage, s.x, s.z, s.y) : -999;
      if (s.y - g < 8)
        kit.puffs([s.x - t.dir.x * 3, g, s.z - t.dir.z * 3], 2, {
          stage: w.stage,
          size: 1.2,
          speed: 0.4,
          alpha: 0.5,
          life: 26,
          up: 0.03,
          ring: 0.7,
        });
      return;
    }
    case "surf":
      spray(kit, w.stage, s, t.dir);
      return;
    case "stone":
      if (s.spec.radius > 4 && s.age % 2 === 0)
        kit.puffs([s.x - t.dir.x * 4, groundAt(w.stage, s.x, s.z, s.y), s.z - t.dir.z * 4], 3, {
          stage: w.stage,
          size: 2,
          speed: 0.55,
          alpha: 0.55,
          life: 32,
          up: 0.05,
          ring: 1.2,
        });
      return;
    case "blaze":
      smoulder(kit, w.stage, s, burning(s));
      return;
    case "boat":
      smoke(kit, s, t.dir, sized(t));
      if (s.age % 2 === 0)
        kit.puffs([s.x - t.dir.x * 5, groundAt(w.stage, s.x, s.z, s.y), s.z - t.dir.z * 5], 2, {
          stage: w.stage,
          size: 1.4,
          speed: 0.4,
          alpha: 0.4,
          life: 26,
          up: 0.03,
          ring: 1.4,
        });
      return;
    case "star":
      dusted(kit, s, t.dir, shone(s));
      return;
    case "lamp": {
      const k = Math.min(1, s.age / 8, (s.spec.life - s.age) / 10);
      kit.lamps.flash([s.x, s.y + 1, s.z], [1, 0.72, 0.4], 120 * k, 2);
      if (s.age % 3 === 0)
        kit.sparks([s.x - t.dir.x * 2, s.y - 1, s.z - t.dir.z * 2], 1, 0.3, {
          life: 36,
          size: 0.12,
          color: [6, 3.4, 1.2],
          fall: 0.012,
        });
      return;
    }
    case "lob":
      if (s.spec.kind !== "drone" || s.age % 40 !== 24) return;
      kit.marks.ring({
        at: [s.x, groundAt(w.stage, s.x, s.z, s.y + 2), s.z],
        size: 3,
        grow: 0.34,
        color: sides.tone(s.team, 1.1),
        alpha: 0.9,
        life: 26,
        hold: 0.95,
      });
      return;
    case "barnacle":
      if (s.spec.wary && s.age % 48 === 0)
        kit.marks.ring({
          at: [s.x, groundAt(w.stage, s.x, s.z, s.y + 2), s.z],
          size: 3,
          grow: 0.6,
          color: sides.tone(s.team, 1.1),
          alpha: 0.9,
          life: 30,
          hold: 0.95,
        });
      return;
    case "mine":
      if (s.age > 24 && s.age % 40 === 0)
        glows.add(GLOW.ring, {
          at,
          size: 2,
          grow: 0.42,
          color: sides.tone(s.team, 1.05),
          alpha: 0.9,
          life: 22,
          spin: 0,
          hold: 0.95,
        });
      return;
    case "pulse":
      if (s.age % 2 === 0) kit.lamps.flash(at, sides.rgb(s.team), 900, 5);
      return;
    case "wave": {
      const r = radiusOf(s);
      const n: V = s.spec.speed < STILL ? [0, 1, 0] : xyz(t.dir);
      const k = Math.min(1, (s.spec.life - s.age) / 12 + 0.15);
      if (s.age % 2 === 0)
        glows.add(GLOW.disc, {
          at,
          size: r * 1.15,
          grow: 0.05,
          color: sides.tone(s.team, 1.15, 0.05),
          alpha: k,
          life: 9,
          normal: n,
          spin: 0,
          hold: 1,
        });
      if (s.age % 3 === 0)
        glows.add(GLOW.disc, {
          at,
          size: r * 0.62,
          grow: 0.09,
          color: [2.6, 2.2, 1.6],
          alpha: 0.6 * k,
          life: 7,
          normal: n,
          spin: 0,
          hold: 0.7,
        });
      const g = groundAt(w.stage, s.x, s.z, s.y);
      if (s.y - g < r + 10 && s.age % 2 === 0)
        kit.puffs([s.x, g, s.z], 3, {
          stage: w.stage,
          size: 1.6 + r * 0.3,
          speed: 0.6,
          alpha: 0.5,
          life: 30,
          up: 0.05,
        });
      return;
    }
    case "fog": {
      if (s.bearer >= 0) {
        if (s.age % 2 === 0) shroud(kit, w, s, t.step);
        return;
      }
      if (s.age % 3) return;
      const out = Math.min(1, s.age / 30) * Math.min(1, (s.spec.life - s.age) / 60);
      for (let i = 0; i < 3; i++) {
        const a = kit.r(Math.PI);
        const d = s.spec.radius * Math.sqrt(kit.r(1, 0)) * out;
        const x = s.x + Math.cos(a) * d;
        const z = s.z + Math.sin(a) * d;
        clouds.add({
          at: [x, groundAt(w.stage, x, z, s.y + 8) + kit.r(16, 3), z],
          vel: [kit.r(0.05), 0.02, kit.r(0.05)],
          size: kit.r(12, 8),
          grow: 0.02,
          tint: [0.78, 0.83, 0.86],
          alpha: 0.34 * out,
          life: 84,
          drag: 0.99,
          from: 18,
          tilt: 3,
        });
      }
      return;
    }
    case "laser":
      scorch(kit, w, s, t);
      return;
    default:
  }
}
