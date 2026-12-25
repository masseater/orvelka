import {
  BTN,
  ST,
  createWorld,
  dashSpeed,
  legsOf,
  packPad,
  stepWorld,
  type Fighter,
} from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";

export type Spot = readonly [x: number, y: number];
export interface Footwork {
  turn: readonly Spot[];
  leap: readonly Spot[];
}

export const REACH = 250;
const BEAT = 6;
const SECOND = 60;
const AWAY = 1e6;
const RUN = 14;
const LIFT = 40;
const LONGEST = 240;
const held = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
const [AHEAD, ASIDE, KICK] = [held(0, 1), held(1, 0), held(0, 1, BTN.jump)];
const DASH = [KICK, AHEAD, KICK];

function trace(
  machine: number,
  mode: number,
  press: (frame: number) => number,
  spot: (f: Fighter) => Spot,
  over: (f: Fighter, frame: number) => boolean,
): Spot[] {
  const slot = { machine, burst: 0 } as const;
  const w = createWorld({ stage: 0, seed: 1, training: true, slots: [slot, null, slot, null] });
  w.stage = { ...w.stage, solids: [], half: AWAY * 2 };
  const [me, far] = w.fighters as [Fighter, Fighter];
  Object.assign(me, { x: 0, y: 0, z: 0, yaw: 0, mode });
  Object.assign(far, { x: 0, y: 0, z: AWAY });
  const out: Spot[] = [];
  for (let n = 0; n < LONGEST; n++) {
    stepWorld(w, [out.length ? press(out.length) : (DASH[n] ?? AHEAD)]);
    if (!out.length && me.state !== ST.dash) continue;
    if (!out.length) out.push([0, 0]);
    const now = spot(me);
    if (now[0] > REACH) break;
    out.push(now);
    if (over(me, out.length)) break;
  }
  return out;
}

const known = new Map<number, readonly Footwork[]>();
export function footworkOf(machine: number): readonly Footwork[] {
  const old = known.get(machine);
  if (old) return old;
  const m = MACHINES[machine]!;
  const gait = (k: number): string => JSON.stringify([legsOf(m, k), m.modes[k]!.speed]);
  const forms = m.modes
    .map((_, k) => k)
    .filter((k) => m.modes.findIndex((_, i) => gait(i) === gait(k)) === k);
  const made = forms.map((mode) => ({
    turn: trace(
      machine,
      mode,
      () => ASIDE,
      (f) => [-f.x, -f.z],
      (_, n) => n > SECOND,
    ),
    leap: trace(
      machine,
      mode,
      (n) => (n > RUN && n <= LIFT ? KICK : AHEAD),
      (f) => [f.z, -f.y],
      (f, n) => n > LIFT && f.grounded === 1,
    ),
  }));
  known.set(machine, made);
  return made;
}

export function aheadOf(machine: number, mode: number): number {
  const m = MACHINES[machine]!;
  const g = legsOf(m, mode);
  return (
    m.modes[mode]!.speed *
    Array.from({ length: SECOND }, (_, n) => dashSpeed(g, n + 1)).reduce((sum, v) => sum + v, 0)
  );
}

const at = (v: number): string => String(Math.round(v * 10) / 10);
const wayOf = (spots: readonly Spot[]): string =>
  spots
    .filter((_, k) => k % 3 === 0 || k === spots.length - 1)
    .map(([x, y], k) => `${k ? "L" : "M"}${at(x)} ${at(y)}`)
    .join("");
const beatsOf = (spots: readonly Spot[]): string =>
  spots
    .filter((_, k) => k % BEAT === 0)
    .map(([x, y], n) => `<path d="M${at(x)} ${at(y)}h0" style="--n:${n}"/>`)
    .join("");

export const TURN = { w: 126, h: 118, rim: 4 };
export const LEAP = { h: 58, rim: 4 };
const box = {
  turn: `${-TURN.rim} ${-TURN.h} ${TURN.w + TURN.rim} ${TURN.h + TURN.rim}`,
  leap: `0 ${-LEAP.h} ${REACH} ${LEAP.h + LEAP.rim}`,
};

let crowd: Record<"turn" | "leap", string> | undefined;
function others(way: "turn" | "leap"): string {
  crowd ??= { turn: "", leap: "" };
  crowd[way] ||= MACHINES.flatMap((m, i) => (m.draft ? [] : [wayOf(footworkOf(i)[0]![way])])).join(
    "",
  );
  return crowd[way];
}

export function footworkSvg(machine: number, way: "turn" | "leap"): string {
  const [first, ...rest] = footworkOf(machine).map((f) => f[way]) as [
    readonly Spot[],
    ...(readonly Spot[])[],
  ];
  return `<svg class="${way}" viewBox="${box[way]}" aria-hidden="true"><path class="others" d="${others(way)}"/>${rest.map((s) => `<path class="form" d="${wayOf(s)}"/>`).join("")}<path class="way" d="${wayOf(first)}"/><g>${beatsOf(first)}</g></svg>`;
}
