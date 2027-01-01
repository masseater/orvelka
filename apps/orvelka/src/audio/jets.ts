import { clamp } from "#/math.ts";
import { spec, type Fighter, type SimEvent } from "#/sim/index.ts";
import { SYSTEM, type Foot } from "#/tuning/index.ts";
import type { Cry } from "./ails.ts";
import type { Voice } from "./bank.ts";
import type { Desk, Stream } from "./desk.ts";
import { weight } from "./fighters.ts";
import type { Hearing } from "./hearing.ts";

export interface Body {
  slot: number;
  heat: number;
  plant: boolean;
  shove: number;
  dock: "arm" | "barrel" | null;
  x: number;
  y: number;
  z: number;
}

const JET = {
  own: { gain: 0.32, ease: 0.9, haste: 0.8 },
  other: { gain: 0.21, ease: 1.3, haste: 0 },
};
const HASTE = { rest: 1.9, span: 2.1, least: -0.2, pitch: 0.24, tone: 3400 };
const SHIP = { own: 0.29, other: 0.24, yield: 0.5 };
const DOCK = {
  gap: 0.12,
  watched: 1.3,
  arm: { rate: 1, gain: 1 },
  barrel: { rate: 1.25, gain: 0.7 },
} as const;
const FOOTFALL: Record<Foot, readonly Cry[]> = {
  sole: [{ name: "walk", cue: {} }],
  claw: [
    { name: "walk", cue: { rate: 1.45, gain: 0.8 } },
    { name: "chip", cue: { rate: 1.5, gain: 0.16, at: 0.05 } },
  ],
  pillar: [
    { name: "walk", cue: { rate: 0.72, gain: 1.3 } },
    { name: "land", cue: { rate: 0.66, gain: 0.38 } },
  ],
  hem: [
    { name: "walk", cue: { rate: 0.9, gain: 0.95 } },
    { name: "skid", cue: { rate: 1.5, gain: 0.12, at: 0.03 } },
  ],
};

function tread(h: Hearing, body: Body, f: Fighter): void {
  const { slot, x, y, z, plant, dock, shove } = body;
  if (!plant && !shove && !dock) return;
  const at: SimEvent = { t: "land", a: slot, b: -1, x, y, z, v: 0, s: "" };
  const own = h.mine(slot);
  const rank = own ? "own" : "far";
  const heft = weight(f);
  if (plant)
    for (const { name, cue } of FOOTFALL[spec(f).foot])
      h.say(name, at, rank, { ...cue, rate: heft * (cue.rate ?? 1) });
  if (dock && h.desk.once(`dock${slot}`, DOCK.gap)) {
    const { rate, gain } = DOCK[dock];
    h.say("dock", at, own ? "own" : "near", {
      rate: heft * rate,
      gain: gain * (own ? 1 : DOCK.watched),
    });
  }
  if (shove) h.say("surge", at, rank, { rate: 0.88, gain: clamp(0.55 + shove / 6, 0.55, 0.95) });
}

export class Jets {
  private readonly desk: Desk;
  private readonly lit = new Map<number, Stream & { ship: Voice | null }>();

  constructor(desk: Desk) {
    this.desk = desk;
  }

  get on(): boolean {
    return this.lit.size > 0;
  }

  tick(h: Hearing, body: Body, f: Fighter): void {
    const { desk } = this;
    let j = this.lit.get(body.slot);
    if (!j) {
      const stream = desk.flow("boost", desk.hum);
      if (!stream) return;
      j = { ...stream, ship: null };
      this.lit.set(body.slot, j);
    }
    this.burn(h, j, body, f);
    tread(h, body, f);
  }

  private burn(h: Hearing, j: Stream & { ship: Voice | null }, body: Body, f: Fighter): void {
    const { desk } = this;
    const t = desk.now;
    const own = h.mine(body.slot);
    const p = h.place(body.x, body.y, body.z);
    const sail = f.fold / SYSTEM.morph.foldFrames;
    const heat = Math.max(clamp(body.heat, 0, 1.25), sail * 0.6);
    const heft = weight(f);
    const jet = own ? JET.own : JET.other;
    const haste = clamp(
      (Math.hypot(f.vx, Math.max(0, f.vy), f.vz) - HASTE.rest) / HASTE.span,
      HASTE.least,
      1,
    );
    if (sail > 0)
      j.ship ??= desk.play("cruise", { head: j.tone, nodes: [] }, { gain: 0, loop: true });
    if (j.ship) {
      j.ship.gain.gain.setTargetAtTime(sail * (own ? SHIP.own : SHIP.other * p.vol), t, 0.05);
      j.ship.node.playbackRate.setTargetAtTime(
        clamp(0.8 + Math.hypot(f.vx, f.vz) * 0.1 - f.vy * 0.08, 0.72, 1.4) * heft,
        t,
        0.09,
      );
      if (!sail) {
        desk.end(j.ship, 0.06);
        j.ship = null;
      }
    }
    j.voice.gain.gain.setTargetAtTime(
      heat ** jet.ease *
        jet.gain *
        (1 + haste * jet.haste) *
        (1 - sail * SHIP.yield) *
        (own ? 1 : p.vol),
      t,
      0.045,
    );
    j.voice.node.playbackRate.setTargetAtTime(
      (0.82 + heat * (0.42 + haste * HASTE.pitch)) * heft,
      t,
      0.07,
    );
    j.tone.frequency.setTargetAtTime(
      (420 + heat * (7600 + haste * HASTE.tone)) * (1 - p.far * 0.7),
      t,
      0.05,
    );
    j.pan.pan.setTargetAtTime(own ? 0 : p.pan, t, 0.05);
  }

  clear(): void {
    for (const j of this.lit.values())
      for (const v of [j.voice, j.ship]) if (v) this.desk.end(v, 0.05);
    this.lit.clear();
  }
}
