import type { Group, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import { lin, type V } from "#/render/index.ts";
import { ST, UKEMI, meleeOf, spec, type Fighter, type World } from "#/sim/index.ts";
import type { Foot } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { wash } from "./boat.ts";
import type { Echoes } from "./echoes.ts";
import { aft, charging, lunging, pace, plunging, soaring, under } from "./fighters.ts";
import { GLOW } from "./glows.ts";
import { heated, tintOf } from "./jets.ts";
import { ASH, SEA, type Kit } from "./kit.ts";
import { Prints } from "./prints.ts";
import { skim } from "./skim.ts";

const MIRE: V = lin(0xf2a900);

const SLIP: V = lin(0x18b39a);

const AFTERGLOW = 0.5;
const IMPACT: Partial<Record<Fighter["reaction"], number>> = {
  slam: 1.6,
  bounce: 1.35,
  dust: 1.2,
  spin: 1,
  forced: 1,
};

interface Scuff {
  n: number;
  ring: number;
  size: number;
  speed: number;
  up: number;
  alpha: number;
  life: number;
  chips: number;
}
const SCUFF: Record<Foot, Scuff> = {
  sole: { n: 2, ring: 1, size: 1, speed: 1, up: 0.03, alpha: 1, life: 1, chips: 0 },
  claw: { n: 3, ring: 1.7, size: 0.5, speed: 1.5, up: 0.1, alpha: 1, life: 0.7, chips: 2 },
  pillar: { n: 7, ring: 2, size: 1.05, speed: 2.4, up: 0.02, alpha: 1.15, life: 1.15, chips: 1 },
  hem: { n: 5, ring: 2.8, size: 1.3, speed: 0.7, up: 0.01, alpha: 0.75, life: 1.6, chips: 0 },
};

export class Footwork {
  private readonly kit: Kit;
  private readonly echoes: Echoes;
  private readonly prints: Prints;
  private readonly dodges = new Set<number>();
  private readonly lunges = new Set<number>();

  constructor(group: Group, kit: Kit, echoes: Echoes) {
    this.kit = kit;
    this.echoes = echoes;
    this.prints = new Prints(kit.air);
    group.add(this.prints.mesh);
  }

  kickoff(w: World, f: Fighter, force: number): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const k = clamp(force, 0.6, 1.3);
    const tint = tintOf(f);
    const back: V = [f.x - f.dirX * 3.4, f.y + 9.5, f.z - f.dirZ * 3.4];
    if (f.y - g < 9) {
      kit.skirt([f.x, g, f.z], 11.5 * k, { stage, tall: 2.5 * k, alpha: 0.6, life: 34 });
      const lit = kit.lit(stage, f.x, g, f.z);
      for (let i = 0; i < 5; i++)
        kit.clouds.add({
          at: [f.x - f.dirX * 3 + kit.r(2), g + 1.6, f.z - f.dirZ * 3 + kit.r(2)],
          vel: [-f.dirX * kit.r(1.7, 0.7) * k, kit.r(0.22, 0.04), -f.dirZ * kit.r(1.7, 0.7) * k],
          size: kit.r(3.2, 2.1) * k,
          grow: 0.07,
          life: 40,
          tint: kit.dust,
          alpha: 0.65,
          drag: 0.89,
          lit,
          from: 3,
        });
    }
    kit.glows.add(GLOW.disc, {
      at: back,
      size: 2.6 * k,
      grow: 1.15 * k,
      color: heated(tint, 2.6, 0.4),
      life: 9,
      alpha: 0.45,
      normal: [f.dirX, 0.05, f.dirZ],
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.orb, {
      at: back,
      size: 6 * k,
      color: heated(tint, 3.4, 0.2),
      life: 6,
      alpha: 0.6,
      hold: 0.1,
    });
    kit.sparks(back, Math.round(9 * k), 1.7 * k, {
      color: heated(tint, 7, 0.15),
      way: [-f.dirX, 0.05, -f.dirZ],
      spread: 0.4,
      life: 13,
      size: 0.11,
    });
  }

  sidestep(w: World, f: Fighter, rainbow: boolean, dx = f.dirX, dz = f.dirZ): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const c = rainbow ? kit.sides.tone(f.team, 2.2, 0.2) : gain(SEA, 2);
    this.echoes.cast(w, f, rainbow ? null : SLIP);
    kit.marks.add(GLOW.disc, {
      at: [f.x, Math.max(g + 0.3, f.y + 0.4), f.z],
      size: 3,
      grow: 0.8,
      color: c,
      alpha: 0.7,
      life: 11,
      spin: 0,
    });
    if (rainbow)
      kit.marks.add(GLOW.disc, {
        at: [f.x, f.y + 1, f.z],
        size: 4,
        grow: 0.7,
        color: [4, 3.4, 2.2],
        alpha: 0.9,
        life: 14,
        spin: 0,
      });
    for (let i = 0; i < 9; i++)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3), f.y + kit.r(16, 2), f.z + kit.r(3)],
        vel: [-dx * 0.9, 0, -dz * 0.9],
        size: 0.13,
        color: rainbow ? [5, 3.8, 1.8] : gain(SEA, 4),
        life: 12,
        drag: 0.9,
        stretch: 6,
      });
    if (f.y - g < 3) kit.skirt([f.x, g, f.z], 9.5, { stage, tall: 2, alpha: 0.55, life: 30 });
  }

  private spring(w: World, f: Fighter, k: number, way = aft(f, 0.45 * k)): void {
    const { kit } = this;
    const from: V = [f.x + way[0] * 3.6, f.y + 9 + way[1] * 3, f.z + way[2] * 3.6];
    const jet = gain(way, 1.5 * k);
    const tint = tintOf(f);
    kit.glows.add(GLOW.disc, {
      at: from,
      size: 3.4 * k,
      grow: 1.7 * k,
      color: heated(tint, 3, 0.4),
      life: 10,
      alpha: 0.6,
      normal: gain(way, -1),
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.disc, {
      at: [from[0] + way[0] * 5, from[1] + way[1] * 5, from[2] + way[2] * 5],
      vel: gain(way, 0.5),
      size: 2,
      grow: 1.1 * k,
      color: heated(tint, 2.2, 0.45),
      life: 12,
      alpha: 0.4,
      normal: gain(way, -1),
      spin: 0,
      hold: 0.1,
    });
    kit.glows.add(GLOW.orb, {
      at: from,
      size: 7.5 * k,
      color: heated(tint, 3.6, 0.2),
      life: 7,
      alpha: 0.7,
      hold: 0.1,
    });
    kit.sparks(from, Math.round(16 * k), 2.4, {
      color: heated(tint, 7, 0.15),
      way,
      spread: 0.3,
      life: 16,
      size: 0.13,
    });
    for (let i = 0; i < 6; i++)
      kit.clouds.add({
        at: [from[0] + kit.r(1.6), from[1] + kit.r(1.6), from[2] + kit.r(1.6)],
        vel: [jet[0] * kit.r(1.2, 0.5), jet[1] * kit.r(1.2, 0.5), jet[2] * kit.r(1.2, 0.5)],
        size: kit.r(2, 1.2) * k,
        grow: 0.09,
        life: 26,
        tint: ASH,
        alpha: 0.4 * k,
        drag: 0.86,
        from: 2,
      });
    kit.lamps.flash(from, heated(tint, 1, 0.5), 620 * k, 9);
    const g = under(w, f);
    if (f.y - g < 14)
      kit.skirt([f.x + way[0] * 4, g, f.z + way[2] * 4], 12, {
        stage: w.stage,
        tall: 2.5,
        alpha: 0.55,
        life: 36,
      });
  }

  vault(w: World, f: Fighter): void {
    const { kit } = this;
    const { stage } = w;
    const g = under(w, f);
    const near = clamp(1.4 - (f.y - g) / 12, 0, 1);
    this.spring(w, f, 1.15, [0, -1, 0]);
    if (!near) return;
    kit.marks.add(GLOW.disc, {
      at: [f.x, g + 0.5, f.z],
      size: 5,
      grow: 3.4 * near,
      color: [2.3, 2.2, 2],
      alpha: 0.9 * near,
      life: 14,
      spin: 0,
      hold: 0.85,
    });
    kit.skirt([f.x, g, f.z], 21 * near, { stage, from: 3, tall: 4.4 * near, alpha: 0.8, life: 48 });
    kit.debris([f.x, g + 0.4, f.z], 9, 0.85, g, { paint: gain(kit.dust, 0.72), size: 0.42 });
  }

  recover(w: World, f: Fighter): void {
    const { kit } = this;
    const heart: V = [f.x, f.y + 8, f.z];
    const tint = tintOf(f);
    this.echoes.cast(w, f, SLIP);
    if (f.ukemi === UKEMI.leap) return this.spring(w, f, 0.9);
    if (f.ukemi >= UKEMI.slide) {
      if (f.grounded) this.scuff(w, f);
      return;
    }
    kit.glows.add(GLOW.disc, {
      at: heart,
      size: 3,
      grow: 1.5,
      color: heated(tint, 3, 0.4),
      life: 11,
      alpha: 0.6,
      normal: [0, 1, 0],
      spin: 0,
      hold: 0.1,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      kit.glows.add(GLOW.streak, {
        at: [heart[0] + dx * 4, heart[1] - 1, heart[2] + dz * 4],
        vel: [dx * 1.5, -0.35, dz * 1.5],
        size: 0.2,
        color: heated(tint, 4, 0.35),
        life: 10,
        drag: 0.86,
        stretch: 5,
      });
    }
    kit.lamps.flash([f.x, f.y - 3, f.z], heated(tint, 1, 0.5), 240, 8);
  }

  private scuff(w: World, f: Fighter): void {
    const { kit } = this;
    const [k, floor] = [f.ukemi === UKEMI.slide ? 1.15 : 0.9, under(w, f)];
    kit.skirt([f.x, floor, f.z], 13 * k, {
      stage: w.stage,
      from: 3,
      tall: 3 * k,
      alpha: 0.76,
      life: 38,
    });
    kit.debris([f.x, floor + 0.4, f.z], 6, 0.6, floor, {
      paint: gain(kit.dust, 0.75),
      size: 0.34,
      way: [f.dirX, 0.3, f.dirZ],
    });
  }

  launch(w: World, f: Fighter, kick: Vector3): void {
    const k = clamp(kick.length() / 4.2, 0.55, 1.15);
    this.echoes.cast(w, f, this.kit.sides.rgb(f.team), AFTERGLOW);
    this.spring(w, f, k, xyz(kick.clone().normalize().negate()));
  }

  private evasion(w: World, f: Fighter): void {
    const { kit } = this;
    const e = f.action?.evade;
    if (!e || f.moveFrame < e.from || f.moveFrame > e.to) return void this.dodges.delete(f.slot);
    const v = Math.hypot(f.vx, f.vz) || 1;
    const [dx, dz] = [f.vx / v, f.vz / v];
    if (!this.dodges.has(f.slot)) {
      this.dodges.add(f.slot);
      this.sidestep(w, f, false, dx, dz);
    }
    for (let i = 0; i < 3; i++)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3) - dx * 2, f.y + kit.r(16, 2), f.z + kit.r(3) - dz * 2],
        vel: [-dx * 0.7, 0, -dz * 0.7],
        size: 0.13,
        color: gain(SEA, 4),
        life: 11,
        drag: 0.9,
        stretch: 7,
        hold: 0.6,
      });
  }

  private crash(w: World, { x, y, z, slot }: Fighter, k: number): void {
    const { kit } = this;
    const { stage } = w;
    kit.skirt([x, y, z], 23 * k, { stage, from: 4 * k, tall: 5 * k, alpha: 0.8, life: 52 });
    kit.puffs([x, y, z], 6, {
      stage,
      size: 2.6 * k,
      speed: 0.5,
      alpha: 0.6,
      life: 58,
      ring: 2,
      up: 0.16,
    });
    kit.debris([x, y + 0.5, z], Math.round(13 * k), 0.95 * k ** 0.5, y, {
      paint: gain(kit.dust, 0.7),
      size: 0.5,
    });
    kit.sparks([x, y + 0.6, z], Math.round(12 * k), 2, { life: 20, size: 0.13, floor: y });
    kit.marks.add(GLOW.disc, {
      at: [x, y + 0.35, z],
      size: 4 * k,
      grow: 2.3 * k,
      color: [1.7, 1.55, 1.25],
      alpha: 0.6,
      life: 14,
      spin: 0,
      hold: 0.5,
    });
    kit.marks.add(GLOW.scar, {
      at: [x, y + 0.24, z],
      size: 5.4 * k,
      color: [0.06, 0.05, 0.045],
      alpha: 0.6,
      life: 300,
      spin: 0,
    });
    kit.lamps.flash([x, y + 3, z], [1, 0.8, 0.55], 420 * k, 8);
    kit.quake(x, y, z, 1.5 * k, slot);
  }

  private mired(w: World, f: Fighter, g: number): void {
    const { kit } = this;
    if (f.y - g > 14) return;
    const beat = w.frame % 10;
    if (beat === 0)
      kit.marks.add(GLOW.disc, {
        at: [f.x, g + 0.4, f.z],
        size: 6.4,
        grow: -0.24,
        color: MIRE,
        alpha: 0.95,
        life: 20,
        spin: 0,
        hold: 0.98,
      });
    if (beat % 5 === 0)
      kit.glows.add(GLOW.streak, {
        at: [f.x + kit.r(3.2), f.y + kit.r(8, 3), f.z + kit.r(3.2)],
        vel: [0, -0.16, 0],
        size: 0.16,
        color: gain(MIRE, 1.3),
        life: 18,
        fall: 0.02,
        stretch: 5,
        hold: 0.95,
        floor: g,
      });
  }

  private rush(w: World, f: Fighter): void {
    const { kit } = this;
    const v = pace(f);
    const [dx, dy, dz] = [f.vx / v, f.vy / v, f.vz / v];
    const flat = Math.hypot(dx, dz);
    const [sx, sz] = flat > 0.05 ? [dz / flat, -dx / flat] : [Math.cos(f.yaw), -Math.sin(f.yaw)];
    if (w.frame % 2 === 0)
      for (let i = 0; i < Math.round(clamp((v - 1.1) * 1.4, 1, 4)); i++) {
        const [o, h] = [kit.r(8), kit.r(9)];
        kit.glows.add(GLOW.streak, {
          at: [
            f.x + dx * 6 + sx * o + dy * sz * h,
            f.y + 9 + dy * 6 + (dz * sx - dx * sz) * h,
            f.z + dz * 6 + sz * o - dy * sx * h,
          ],
          vel: [-f.vx * 0.12, -f.vy * 0.12, -f.vz * 0.12],
          size: 0.08,
          color: [1.9, 1.75, 1.5],
          alpha: 0.6,
          life: 13,
          drag: 0.98,
          stretch: 26,
        });
      }
  }

  jump(w: World, f: Fighter, kind: number): void {
    const g = under(w, f);
    if (f.y - g < 5)
      this.kit.skirt([f.x, g, f.z], 11, { stage: w.stage, tall: 2.7, alpha: 0.62, life: 36 });
    if (kind) this.spring(w, f, kind === 1 ? 1 : 0.7);
  }

  skip(w: World, f: Fighter): void {
    if (spec(f).skip) skim(this.kit, w, [f.x, f.y, f.z], 2.1);
    else this.crash(w, f, 0.72);
  }

  land(w: World, f: Fighter, heavy: boolean): void {
    if (f.action?.dive) return this.crash(w, f, 1);
    if (f.state === ST.ukemi) return this.scuff(w, f);
    const { kit } = this;
    const { stage } = w;
    const hard = heavy ? 1.5 : 1.1;
    kit.skirt([f.x, f.y, f.z], 14 * hard, {
      stage,
      from: 3,
      tall: 3.2 * hard,
      alpha: 0.78,
      life: 40 * hard,
    });
    kit.debris([f.x, f.y + 0.4, f.z], Math.round(5 * hard), 0.55, f.y, {
      paint: gain(kit.dust, 0.75),
      size: 0.34,
    });
    kit.marks.add(GLOW.disc, {
      at: [f.x, f.y + 0.3, f.z],
      size: 3,
      grow: 1.1 * hard,
      color: [1.5, 1.35, 1.1],
      alpha: 0.42,
      life: 14,
      spin: 0,
    });
  }

  fall(w: World, f: Fighter): void {
    const { kit } = this;
    const { stage } = w;
    const at: V = [f.x, f.y, f.z];
    const kind = f.state === ST.knock ? "bounce" : f.reaction;
    const k = IMPACT[kind];
    if (k) this.crash(w, f, k);
    else {
      kit.skirt(at, 16, { stage, from: 4.5, tall: 4, alpha: 0.75, life: 54 });
      kit.debris([f.x, f.y + 1, f.z], 7, 0.6, f.y, { paint: gain(kit.dust, 0.75), size: 0.4 });
      kit.quake(f.x, f.y, f.z, 0.9, f.slot);
    }
    if (kind === "slam" || kind === "bounce") {
      kit.debris([f.x, f.y + 1, f.z], 16, 1.25, f.y, { paint: gain(kit.dust, 0.62), size: 0.95 });
      kit.skirt(at, 34, { stage, from: 9, tall: 2.4, alpha: 0.5, life: 34, drag: 0.92 });
    }
    if (kind === "dust")
      kit.puffs(at, 9, {
        stage,
        size: 3.6,
        speed: 0.3,
        up: 0.46,
        alpha: 0.6,
        life: 88,
        ring: 2.6,
        drag: 0.95,
      });
  }

  tick(w: World, f: Fighter, a: Actor): void {
    this.steps(w, f, a);
    if (!charging(f)) this.lunges.delete(f.slot);
    else if (!this.lunges.has(f.slot)) {
      this.lunges.add(f.slot);
      this.kickoff(w, f, meleeOf(f)!.speed / 2.4);
    }
    if (f.state === ST.morph) wash(this.kit, w, f, a);
    else if ((f.state === ST.dash && f.stateFrame > 2) || soaring(f) || plunging(f) || lunging(f))
      this.rush(w, f);
    this.evasion(w, f);
  }

  hover(w: World, f: Fighter, g: number): void {
    const { kit } = this;
    const { stage } = w;
    if (f.slowLeft > 0) this.mired(w, f, g);
    if (f.state === ST.rise && f.y - g < 14 && w.frame % 3 === 0) {
      const k = 1 - (f.y - g) / 14;
      kit.puffs([f.x + kit.r(1.4), g, f.z + kit.r(1.4)], 3, {
        stage,
        size: 2.4 * k + 0.5,
        speed: 0.7,
        alpha: 0.5 * k,
        life: 32,
        ring: 1.6,
      });
    }
  }

  fade(): void {
    this.prints.tick();
  }

  draw(alpha: number): void {
    this.prints.draw(alpha);
  }

  clear(): void {
    this.dodges.clear();
    this.lunges.clear();
    this.prints.clear();
  }

  private steps(w: World, f: Fighter, a: Actor): void {
    const { kit } = this;
    const { stage } = w;
    const busy = f.meleeKey ? 0.55 : 1;
    const { foot } = spec(f);
    const { n, ring, size, speed, up, alpha, life, chips } = SCUFF[foot];
    for (const m of a.motion.marks) {
      kit.puffs([m.x, f.y, m.z], m.hard > 0.5 && !f.meleeKey ? Math.max(5, n) : n, {
        stage,
        size: (1.2 + m.hard * 1.5) * busy * size,
        speed: (0.12 + m.hard * 0.5) * speed,
        alpha: (0.34 + m.hard * 0.4) * busy * alpha,
        life: (26 + m.hard * 16) * busy * life,
        up,
        ring,
      });
      if (chips)
        kit.debris([m.x, m.y + 0.3, m.z], chips, 0.3 + m.hard * 0.3, m.y, {
          paint: gain(kit.dust, 0.75),
          size: 0.2,
          way: [-Math.sin(f.yaw), 0.6, -Math.cos(f.yaw)],
        });
      this.prints.press(stage, foot, m, f.yaw, m.hard);
    }
  }
}
