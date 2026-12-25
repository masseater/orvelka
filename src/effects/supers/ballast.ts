import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { munition } from "#/mech/index.ts";
import { ease, mix } from "#/motion/index.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND } from "#/effects/kit.ts";
import { LINE } from "#/effects/strokes.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props, poised } from "./props.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const MOST = 6;
const SIZE = { each: 16.2, last: 19 };
const BODY = { tip: 1.5, top: 1.72, wide: 0.8, waist: 1.9 };
const LANES = [0, 1, -1, 0];
const APART = 26;
const GIRTH = 1.2;
const CLEAR = 2.7;
const PRESS = 0.16;
const RUSH = { each: 7, last: 14 };
const SHOWN = { side: 0.5, last: 0.12 };
const LEAN = { far: 0.17, soft: 5, sway: 0.7 };
const LEAVE = { at: 112, speed: 1.3 };
const ROPE = { long: 95, knots: 26, thick: 0.75, gone: 9 };
const ZONE = { r: 17, far: 26 };
const HEMP: V = [0.3, 0.25, 0.19];
const UP = new Vector3(0, 1, 0);
const PLUMB = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);

interface Weight {
  round: Round;
  at: Vector3;
  size: number;
  lane: number;
  floor: number;
  over: number;
  deep: number;
  tip: number;
  was: number;
  held: number;
  met: number;
  landed: number;
  struck: boolean;
}

export class Ballast extends Showpiece {
  private readonly props: Props<"weight">;
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private readonly way = new Vector3(0, 0, 1);
  private readonly across = new Vector3(1, 0, 0);
  private weights: Weight[] = [];
  private beat = 0;
  private opened = 0;

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.props = new Props(backstage, { weight: [munition("weight"), MOST] });
  }

  override open({ f, foe }: Scene): void {
    this.weights = [];
    this.opened = this.beat;
    const [x, z] = foe ? [foe.x - f.x, foe.z - f.z] : [0, 0];
    const far = Math.hypot(x, z);
    if (far > 1) this.way.set(x / far, 0, z / far);
    else this.way.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
    this.across.crossVectors(UP, this.way);
  }

  override fired({ w, f, foe }: Scene, round: Round): void {
    if (w.over) return;
    const { stage } = w;
    const { n, last, from } = round;
    const [x = 0, , z = 0] = f.action?.spawns?.[n]?.from ?? [];
    const lane = LANES[n] ?? 0;
    const at = new Vector3(from.x - x, 0, from.z - z);
    const under = groundAt(stage, at.x, at.z, (foe?.y ?? from.y) + 4);
    at.addScaledVector(this.across, lane * APART);
    const floor = lane ? groundAt(stage, at.x, at.z, under + 6) : under;
    const size = last ? SIZE.last : SIZE.each;
    const tall = (BODY.tip + BODY.top) * size;
    const shown = last ? SHOWN.last : lane ? SHOWN.side : -0.1;
    const over = floor - under - CLEAR;
    const tip = from.y + over;
    const deep = tall * (1 - shown);
    const still = { held: 0, met: -1, landed: -1, struck: false };
    this.weights.push({ round, at, size, lane, floor, over, deep, tip, was: tip, ...still });
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    const q = this.weights.find((o) => o.round === r);
    if (!q) return;
    q.struck = true;
    if (!q.round.last) return;
    q.held = s.foe?.hitstop ?? 0;
    q.met = this.beat;
    q.tip = Math.min(q.tip, e.y + q.over);
    const { kit } = this;
    const { x, z } = q.at;
    const ground: V = [x, q.floor, z];
    this.cracks.add(s.w.stage, ground, 30, 1.6, 90);
    for (const [size, grow, life] of [
      [9, 6, 12],
      [6, 3.4, 17],
    ] as const)
      kit.glows.add(GLOW.disc, {
        at: [x, q.tip, z],
        normal: [0, 1, 0],
        size,
        grow,
        color: kit.sides.tone(s.f.team, 1.9, 0.35),
        life,
        spin: 0,
        hold: 0.4,
      });
    kit.skirt(ground, 26, { stage: s.w.stage, tall: 2.6, alpha: 0.7, life: 26 });
    kit.quake(...ground, 3.2, s.f.slot);
  }

  override grounded(): boolean {
    return true;
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    if (s.w.over) this.weights = this.weights.filter((q) => q.landed >= 0 || q.struck);
    const sunk = Math.max(0, this.beat - this.opened - LEAVE.at) * LEAVE.speed;
    for (const q of this.weights) {
      q.was = q.tip;
      const { live, now } = q.round.flight;
      if (live) q.tip = now.y + q.over;
      else if (q.held > 0) this.press(s, q);
      else q.tip -= q.round.last ? RUSH.last : RUSH.each;
      if (q.landed < 0 && q.tip <= q.floor) this.land(s, q);
      q.tip = Math.max(q.tip, q.floor - q.deep - sunk);
      if (sunk && this.beat % 5 === 0 && this.peak(q) > q.floor) this.settle(s, q);
    }
    this.weights = this.weights.filter((q) => this.peak(q) > q.floor - 1);
  }

  override solid(x: number, y: number, z: number): boolean {
    return this.weights.some(
      (q) => y < this.peak(q) && Math.hypot(x - q.at.x, z - q.at.z) < q.size * BODY.wide * GIRTH,
    );
  }

  private peak({ tip, size }: Weight): number {
    return tip + (BODY.tip + BODY.top) * size;
  }

  private press(s: Scene, q: Weight): void {
    const { kit } = this;
    q.held--;
    q.tip -= PRESS;
    const { x, z } = q.at;
    if (q.held % 2) return;
    kit.sparks([x, q.tip, z], 7, 3.6, {
      way: [0, -0.15, 0],
      size: 0.22,
      life: 18,
      stretch: 3,
      floor: q.floor,
    });
    kit.quake(x, q.floor, z, 0.9, s.f.slot);
  }

  private land(s: Scene, q: Weight): void {
    const { kit } = this;
    const { stage } = s.w;
    const { x, z } = q.at;
    const k = q.round.last ? 1.35 : 1;
    const at: V = [x, q.floor, z];
    const out = this.across.clone().multiplyScalar(q.lane);
    q.landed = this.beat;
    this.cracks.add(stage, at, 40 * k, 2.2 * k, 120);
    this.dust.crown(stage, at, (i, c, e) => {
      const foe = q.lane ? Math.max(0, -c * out.x - e * out.z) : 0;
      const r = q.size * BODY.wide * (i % 2 ? 1 : 1.25);
      return {
        off: [c * r, e * r],
        r: kit.r(3.6, 2.4) * k,
        tall: kit.r(30, 18) * k * (i % 2 ? 1 : 0.7) * (1 - 0.8 * foe),
        life: kit.r(52, 38),
        lean: [c * 0.55, e * 0.55],
        thick: 2,
      };
    });
    kit.skirt(at, 38 * k, { stage, tall: 5, alpha: 0.8, life: 54 });
    kit.debris([x, q.floor + 2, z], Math.round(22 * k), 2.3, q.floor, { clod: 0.8, size: 1.2 });
    kit.marks.ring({
      at,
      size: 13,
      grow: 7 * k,
      color: kit.sides.tone(s.f.team, 1.8, 0.4),
      alpha: 0.8,
      life: 14,
      hold: 0.3,
    });
    kit.quake(...at, 2.4 * k, s.f.slot);
    if (q.round.last) this.erupt(s, at);
  }

  private erupt(s: Scene, [x, y, z]: V): void {
    const { kit } = this;
    kit.glows.add(GLOW.star, {
      at: [x, y + 10, z],
      size: 74,
      color: [5.2, 4.4, 3.2],
      life: 7,
      hold: 0.5,
      front: -BEHIND * 3,
    });
    kit.skirt([x, y, z], 66, { stage: s.w.stage, from: 16, tall: 7, alpha: 0.85, life: 60 });
    kit.sparks([x, y + 2, z], 54, 5.4, {
      way: [0, 0.75, 0],
      spread: 0.8,
      color: gain(kit.soil([x, y, z]), 2.4),
      size: 0.42,
      life: 40,
      floor: y,
    });
    kit.lamps.flash([x, y + 30, z], [1, 0.86, 0.66], 5200, 14);
  }

  private settle(s: Scene, q: Weight): void {
    this.kit.puffs([q.at.x, q.floor, q.at.z], 9, {
      stage: s.w.stage,
      size: 3.4,
      ring: q.size * BODY.wide,
      speed: 0.4,
      alpha: 0.5,
      life: 34,
    });
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.props.begin();
    for (const q of this.weights) this.weight(s, q, alpha);
    this.props.end();
  }

  private weight(s: Scene, q: Weight, alpha: number): void {
    const { kit } = this;
    const { size, lane, met, landed, round } = q;
    const since = (beat: number): number => (beat < 0 ? 0 : this.beat - beat + alpha);
    const t = since(landed);
    const lean = LEAN.far * lane * (1 - Math.exp(-t / LEAN.soft) * Math.cos(t * LEAN.sway));
    const up = UP.clone().addScaledVector(this.across, Math.tan(lean)).normalize();
    const tip = new Vector3(q.at.x, mix(q.was, q.tip, alpha), q.at.z);
    if (q.held) tip.x += Math.sin(this.beat * 2.4) * 0.03 * q.held;
    const at = tip.clone().addScaledVector(up, BODY.tip * size);
    const q4 = poised(up, this.way).multiply(PLUMB);
    this.props.put("weight", at, q4, size);
    const crown = tip.clone().addScaledVector(up, (BODY.tip + BODY.top) * size);
    this.rope(q, crown, up, clamp(1 - Math.max(t, since(met)) / ROPE.gone, 0, 1));
    const { live, now } = round.flight;
    if (!live) return;
    this.rush(s, q, tip, up);
    const high = clamp((now.y - q.floor) / 100, 0, 1);
    kit.hoop(
      s.w.stage,
      [now.x, q.floor, now.z],
      ZONE.r + ZONE.far * high,
      1,
      kit.sides.tone(s.f.team, 2.2, 0.35),
      0.9 * (1 - 0.6 * high),
    );
  }

  private rope(q: Weight, from: Vector3, up: Vector3, k: number): void {
    if (k <= 0) return;
    const loose = 1 - k;
    this.kit.strokes.line(
      LINE.rope,
      0.2,
      Array.from({ length: ROPE.knots }, (_, i) => {
        const u = i / (ROPE.knots - 1);
        const swing = Math.sin(u * 9 - this.beat * 0.5 + q.lane) * (0.8 + 9 * loose) * u;
        const p = from.clone().addScaledVector(up, u * ROPE.long * (1 - 0.7 * ease(loose)));
        p.addScaledVector(this.across, swing).addScaledVector(this.way, swing * 0.6);
        return { x: p.x, y: p.y, z: p.z, run: u * ROPE.long };
      }),
      HEMP,
      () => ROPE.thick * (q.size / SIZE.each),
      (u) => Math.min(1, k * 2) * (1 - u ** 4),
    );
  }

  private rush(s: Scene, { size }: Weight, tip: Vector3, up: Vector3): void {
    const { kit } = this;
    const color = kit.sides.tone(s.f.team, 1.8, 0.3);
    for (const [x, z] of [
      [BODY.wide, 0],
      [-BODY.wide, 0],
      [0.4, 0.42],
      [-0.4, 0.42],
      [0, -0.5],
    ] as const) {
      const root = tip
        .clone()
        .addScaledVector(up, size * BODY.waist)
        .addScaledVector(this.across, x * size)
        .addScaledVector(this.way, z * size);
      kit.trails.add(
        [0, 0.3, 1].map((u) => root.clone().addScaledVector(up, u * size * 5)),
        (u) => size * 0.09 * (1 - u) + 0.1,
        color,
        (u) => 0.7 * (1 - u) ** 1.3,
      );
    }
    kit.loop(
      xyz(tip.clone().addScaledVector(up, size * 0.4)),
      xyz(this.across),
      xyz(this.way),
      size * 0.86,
      size * 0.1,
      [1.7, 1.66, 1.55],
      0.26,
    );
  }

  override clear(): void {
    this.weights = [];
    this.cracks.clear();
    this.dust.clear();
  }
}
