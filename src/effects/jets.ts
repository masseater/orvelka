import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { share, type MechModel } from "#/mech/index.ts";
import { BURST_TINT, mix, type Actor } from "#/motion/index.ts";
import { TEAM, lin, type V } from "#/render/index.ts";
import { ST, spec, type Fighter } from "#/sim/index.ts";
import { MACHINES, SYSTEM, type JetForm } from "#/tuning/index.ts";
import { gain } from "#/vec.ts";
import { charging, pace, sliding } from "./fighters.ts";
import type { Kit } from "./kit.ts";
import { asideOf, sidesNow } from "./tones.ts";

export const flareOf = (f: Fighter): number => {
  const { stateFrame } = f;
  if (f.state === ST.act && f.action?.dive) return f.vy > 0.6 ? 2.3 : f.vy < -2 ? 1.6 : 1;
  const popped =
    f.state === ST.ukemi
      ? stateFrame
      : f.state === ST.getUp && f.rainbow === 1
        ? stateFrame - SYSTEM.react.popUp.from
        : -1;
  if (popped >= 0) return mix(2.4, 1, clamp((popped - 8) / 9, 0, 1));
  if (charging(f))
    return mix(2.3, clamp(0.5 + 0.45 * pace(f), 1, 2), clamp((f.moveFrame - 4) / 10, 0, 1));
  if (sliding(f)) return clamp(0.6 + 0.5 * pace(f), 1, 1.9);
  if (f.state === ST.dash) return stateFrame < 4 ? 0.6 : clamp(0.35 + 0.5 * pace(f), 0.9, 2.6);
  if (f.state === ST.morph) return stateFrame < 6 ? 0.6 : stateFrame < 22 ? 2.4 : 1.6;
  if (f.state !== ST.rise) return 1;
  return f.hop > 0 ? (stateFrame < 14 ? 2 : 1.3) : clamp(0.55 + 0.75 * f.vy, 0.75, 1.75);
};

export const brawn = (f: Fighter): number =>
  f.state === ST.rise ? clamp(1.5 - 0.5 * f.vy, 0.9, 1.3) : 1;

const kept = new Map<number, readonly V[]>();
export const tones = (): readonly V[] => {
  const { shot } = TEAM[0];
  const made = kept.get(shot) ?? MACHINES.map((m) => asideOf(lin(m.jet.tone), sidesNow()));
  kept.set(shot, made);
  return made;
};
export const tintOf = (f: Fighter): V =>
  f.burstLeft > 0 ? BURST_TINT[f.burstType]! : tones()[f.machine]!;
export const heated = (tint: V, k: number, white: number): V => [
  (tint[0] + (1 - tint[0]) * white) * k,
  (tint[1] + (1 - tint[1]) * white) * k,
  (tint[2] + (1 - tint[2]) * white) * k,
];

interface Burn {
  at: Vector3;
  way: Vector3;
  side: Vector3;
  r: number;
  long: number;
  tint: V;
  seed: number;
  slot: number;
}
type Flame = (kit: Kit, burn: Burn) => void;

const cone =
  (thick: number, far: number): Flame =>
  (kit, { at, way, r, long, tint, seed, slot }) =>
    kit.beams.jet(at, way, r * thick, long * far, tint, seed, slot);
const fan =
  (spread: readonly (readonly [number, number])[], thick: number, far: number): Flame =>
  (kit, { at, way, side, r, long, tint, seed, slot }) => {
    const up = new Vector3().crossVectors(way, side);
    spread.forEach(([across, rise], i) =>
      kit.beams.jet(
        at,
        way.clone().addScaledVector(side, across).addScaledVector(up, rise).normalize(),
        r * thick,
        long * far * (1 - 0.7 * Math.hypot(across, rise)),
        tint,
        seed + i * 3,
        slot,
      ),
    );
  };
const chug: Flame = (kit, burn) => {
  const beat = (kit.beams.clock.value * 7 + burn.slot * 0.4) % 1;
  cone(1.5 - 0.5 * beat, 0.35 + 0.75 * beat)(kit, burn);
};
const beacon: Flame = (kit, burn) => {
  const { at, way, r, long, tint, slot } = burn;
  cone(0.8, 0.45)(kit, burn);
  kit.trails.add(
    Array.from({ length: 6 }, (_, i) => at.clone().addScaledVector(way, (i / 5) * long * 1.2)),
    (t) => r * (0.7 + 5 * t),
    gain(tint, 1.6),
    (t) => 0.7 * (1 - t) ** 1.2 * kit.peek.shown(slot),
  );
};

const PLAIN = cone(0.85, 0.72);
const FLAMES: Record<JetForm, Flame> = {
  cone: cone(1, 1),
  thread: cone(0.5, 2.1),
  stub: cone(2.2, 0.55),
  bow: fan(
    [
      [0.3, 0.3],
      [-0.3, -0.3],
    ],
    0.8,
    1.2,
  ),
  rays: fan(
    [
      [0, 0],
      [0.22, 0.1],
      [-0.22, 0.1],
      [0.12, -0.22],
      [-0.12, -0.22],
    ],
    0.36,
    1.35,
  ),
  barbs: cone(0.7, 1.1),
  rope: cone(1, 0.7),
  screw: cone(0.9, 0.8),
  rings: cone(1.1, 0.6),
  dashes: cone(0.8, 0.8),
  puffs: chug,
  bubbles: cone(1.1, 0.5),
  lamp: beacon,
  soot: cone(1.6, 0.85),
  drips: cone(1.5, 0.55),
  spray: cone(0.7, 0.6),
  foam: cone(1, 0.65),
};

export const mains = (nozzles: MechModel["nozzles"], boat: boolean): MechModel["nozzles"] =>
  nozzles
    .filter((n) => n.group === "back" && !!n.craft === boat)
    .sort((p, q) => q.r - p.r)
    .slice(0, 2);

export function jets(kit: Kit, f: Fighter, a: Actor, tint: V): void {
  const heat = Math.max(0, a.motion.cur.heat);
  const { nozzles, craft } = a.rig.model;
  const boat = craft ? f.fold / SYSTEM.morph.foldFrames : 0;
  const chief = mains(nozzles, boat > 0.5);
  const flame = FLAMES[spec(f).jet.form];
  const flare =
    f.state === ST.knock ? mix(2.3, 1, clamp((a.motion.awake - 3) / 9, 0, 1)) : flareOf(f);
  const wide = brawn(f);
  nozzles.forEach((z, i) => {
    const on = z.craft ? share(boat, [0.5, 1]) : 1 - share(boat, [0, 0.6]);
    const { floats, davits } = a.motion,
      side = z.bone.endsWith("L") ? "L" : "R",
      crane = z.bone.startsWith("crane");
    const loose = crane
      ? davits!.thrust(side)
      : z.craft && z.bone.startsWith("float")
        ? (floats?.thrust(side) ?? 0)
        : 0;
    if (crane && !loose) return;
    if (f.state === ST.ground && !loose && z.group === "leg") return;
    const k =
      Math.max(loose, on) *
      (loose
        ? 1
        : z.group === "sail"
          ? Math.max(0, heat - 0.25) * Math.min(1, Math.max(0, a.motion.cur.sail) * 1.6)
          : z.group === "leg"
            ? Math.max(0, heat - 0.45) * 1.5
            : heat);
    if (k < 0.12) return;
    const { matrixWorld } = a.rig.bones[z.bone]!;
    const bore = Math.min(z.r, 0.3 + z.r * 0.4);
    (chief.includes(z) ? flame : PLAIN)(kit, {
      at: new Vector3(...z.at).applyMatrix4(matrixWorld),
      way: new Vector3(...z.dir).normalize().transformDirection(matrixWorld),
      side: new Vector3().setFromMatrixColumn(matrixWorld, 0).normalize(),
      r: bore * (0.95 + 0.3 * k) * (0.8 + 0.2 * flare) * wide,
      long: Math.min(bore, 0.5) * (5 + 17 * k) * flare,
      tint,
      seed: i + a.slot * 7,
      slot: a.slot,
    });
  });
}
