import { LASER_TICK, pile } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  finishes,
  forkAt,
  forksOf,
  isMelee,
  leaveOf,
  meleeBy,
  trunk,
  turnsOf,
  type ActionDef,
  type Fells,
  type Fork,
  type MeleeDef,
  type MeleeKey,
  type MeleeStage,
  type Spawn,
} from "#/tuning/index.ts";

export interface Blow {
  at: number;
  dmg: number;
  corr: number;
  down: number;
  fells?: Fells | undefined;
}
export interface Stroke {
  blows: readonly Blow[];
  doneAt: number;
  cannotCancel: boolean;
}
export interface Wound {
  corr: number;
  down: number;
  taken: number;
  hp: number;
  at: number;
  gain: number;
}
export interface NextMove {
  key: string;
  stage: number;
  stroke: Stroke;
  boost: number;
  fork?: Fork;
  turn?: MeleeKey;
  step?: boolean;
}

const KILL_BONUS = 150;
const DOWN_BONUS = 25;
const INTERRUPTED_COST = 90;
const LOW_BOOST_COST = 40;
const MOVES_AHEAD = 3;

function swingHits(s: MeleeStage, from = 0): Blow[] {
  const n = s.reach > 0 ? (s.hits ?? 1) : 0;
  return Array.from({ length: n }, (_, i) => {
    const q = i === n - 1 ? { ...s, ...s.end } : s;
    return {
      at: from + s.start + i * ((s.every ?? 0) + s.stop),
      dmg: q.dmg,
      corr: q.corr,
      down: q.down,
      fells: q.fells,
    };
  });
}

export function countedHits(d: ActionDef | MeleeDef, stage: number): readonly Blow[] {
  const s = isMelee(d) ? d.stages[stage]! : d.blow;
  return s?.reach ? swingHits(s) : strokeOf(d, stage).blows;
}

function swingAndShotHits(s: MeleeStage, from: number): Blow[] {
  return [
    ...swingHits(s, from),
    ...(s.spawns ?? [])
      .filter((q) => q.shot.dmg > 0)
      .map((q) => ({
        at: from + s.start + q.at + 2,
        dmg: q.shot.dmg,
        corr: q.shot.corr,
        down: q.shot.down,
        fells: q.shot.fells,
      })),
  ].toSorted((a, b) => a.at - b.at);
}

function meleeStroke(d: MeleeDef, from: number, count: number): Stroke {
  const blows: Blow[] = [];
  let t = 0;
  let rest = 0;
  for (const s of d.stages.slice(from, from + count)) {
    blows.push(...swingAndShotHits(s, t));
    t += s.start + leaveOf(s) + s.stop * ((s.hits ?? 1) - 1) + (s.end?.stop ?? s.stop);
    rest = d.noDash ? s.total - s.start - leaveOf(s) : 0;
  }
  return { blows, doneAt: t + rest, cannotCancel: d.noDash === true };
}

function shotHits({ at, shot }: Spawn, nth: number, volley: readonly Spawn[]): Blow[] {
  const { kind, life, child, shots = 1, delay = 0, every = LASER_TICK } = shot;
  const n = kind === "laser" ? Math.floor(life / every) : child ? shots : 1;
  const together = child?.last && nth < volley.length - 1 ? 1 : 0;
  return Array.from({ length: n - together }, (_, i) => {
    const { dmg, corr, down, fells } = (i === n - 1 && child?.last) || child || shot;
    return { at: at + 2 + (child ? delay : 0) + i * every, dmg, corr, down, fells };
  }).filter((b) => b.dmg > 0);
}

const felledByLast = (blows: readonly Blow[]): Blow[] =>
  blows.map((b, i) => (b.fells === "must" && i < blows.length - 1 ? { ...b, fells: "never" } : b));

function actionStroke(a: ActionDef): Stroke {
  const spawns = a.spawns ?? [];
  const blows = a.blow
    ? swingAndShotHits(a.blow, 0)
    : felledByLast(spawns.flatMap(shotHits).toSorted((p, q) => p.at - q.at));
  const lastShotAt = spawns.reduce(
    (n, { at, shot }) =>
      Math.max(n, shot.dmg > 0 ? at + 2 + (shot.kind === "laser" ? shot.life : 0) : 0),
    a.start,
  );
  return {
    blows,
    doneAt: a.noDash
      ? a.total
      : (a.blow ? blows.reduce((n, b) => Math.max(n, b.at), a.start) : lastShotAt) + 2,
    cannotCancel: a.noDash === true,
  };
}

const STROKES = new Map<string, Stroke>();
export function strokeOf(d: ActionDef | MeleeDef, stage = 0): Stroke {
  const id = `${d.id}|${stage}`;
  const had = STROKES.get(id);
  if (had) return had;
  const s = isMelee(d) ? meleeStroke(d, stage, d.auto ? d.stages.length : 1) : actionStroke(d);
  STROKES.set(id, s);
  return s;
}

export const lastStage = (d: ActionDef | MeleeDef): number =>
  isMelee(d) ? (d.auto ? d.stages.length - 1 : 0) : 0;

export function afterHits(s: Stroke, v: Wound, time: number): Wound {
  let { corr, down, taken, hp, gain } = v;
  let at = v.at + s.doneAt;
  for (const b of s.blows) {
    if (down >= SYSTEM.damage.downLimit || hp <= 0) break;
    const chance = time / (time + v.at + b.at);
    let dmg = b.dmg * Math.max(SYSTEM.damage.floor, 1 - corr);
    const room = Math.max(0, SYSTEM.damage.bigThreshold - taken);
    if (dmg > room) dmg = room + (dmg - room) * SYSTEM.damage.bigRate;
    gain += Math.min(dmg, hp) * chance;
    hp -= dmg;
    taken += dmg;
    corr = Math.min(1 - SYSTEM.damage.floor, corr + b.corr);
    down = pile(down, b.down, b.fells);
    if (hp > 0 && down < SYSTEM.damage.downLimit) continue;
    gain += (hp > 0 ? DOWN_BONUS : KILL_BONUS) * chance;
    at = v.at + (s.cannotCancel ? s.doneAt : b.at + 2);
  }
  return { corr, down, taken, hp, gain, at };
}

export const valueNow = (v: Wound, time: number, boost: number): number =>
  v.gain -
  INTERRUPTED_COST * (1 - time / (time + v.at)) -
  (boost < SYSTEM.boostMax * 0.12 ? LOW_BOOST_COST : 0);

const STEP_AND_SWING_BOOST = SYSTEM.boost.step + SYSTEM.boost.meleeSwing;
const EXTRA_FRAMES = { step: SYSTEM.input.chord + 10, turn: 2 };
export const delayed = (s: Stroke, by: number): Stroke => ({
  ...s,
  blows: s.blows.map((b) => ({ ...b, at: b.at + by })),
  doneAt: s.doneAt + by,
});
const FINISHERS = new Set([...CARDS.values()].filter(finishes).map((c) => `${c.machine}|${c.key}`));

export function meleeTurnsFrom(
  machine: number,
  mode: number,
  key: string,
  stage: number,
): readonly MeleeKey[] {
  if (key.startsWith("melee.") && meleeBy(machine, key.slice(6)))
    return turnsOf(machine, mode, key, stage);
  const root = FINISHERS.has(`${machine}|${key}`) ? key : trunk(key);
  const to = MACHINES[machine]!.routes.flatMap(([from, when, list, form]): readonly string[] =>
    when === "hit" && (from === key || from === root) && (form === undefined || form === mode)
      ? list
      : [],
  );
  return (["n", "f", "s", "b"] as const).filter(
    (k) => key !== `melee.${k}` && (to.includes("melee") || to.includes(`melee.${k}`)),
  );
}

export function nextMovesFrom(
  machine: number,
  mode: number,
  burst: boolean,
  key: string,
  stage: number,
  boost: number,
): NextMove[] {
  const out: NextMove[] = [];
  const name = key.startsWith("melee.") ? key.slice(6) : "";
  const d = name ? meleeBy(machine, name) : undefined;
  const more = d !== undefined && stage + 1 < d.stages.length;
  if (d && more && !d.auto)
    out.push({
      key,
      stage: stage + 1,
      stroke: strokeOf(d, stage + 1),
      boost: boost - SYSTEM.boost.meleeSwing,
    });
  for (const fork of forksOf(machine, key)) {
    if (
      (fork.mode !== undefined && fork.mode !== mode) ||
      (fork.burst && !burst) ||
      (d && !forkAt(d, fork, stage))
    )
      continue;
    out.push({
      key: fork.key,
      stage: lastStage(fork.to),
      stroke: strokeOf(fork.to),
      boost: boost - (isMelee(fork.to) ? SYSTEM.boost.meleeSwing : 0),
      fork,
    });
  }
  for (const turn of meleeTurnsFrom(machine, mode, key, stage)) {
    const to = MACHINES[machine]!.melee[turn];
    if (isMelee(to))
      out.push({
        key: `melee.${turn}`,
        stage: 0,
        stroke: delayed(strokeOf(to), EXTRA_FRAMES.turn),
        boost: boost - SYSTEM.boost.meleeSwing,
        turn,
      });
  }
  if (d && boost > STEP_AND_SWING_BOOST)
    for (const turn of ["n", "f"] as const)
      out.push({
        key: `melee.${turn}`,
        stage: 0,
        stroke: delayed(strokeOf(meleeBy(machine, turn)), EXTRA_FRAMES.step),
        boost: boost - STEP_AND_SWING_BOOST,
        turn,
        step: true,
      });
  return out;
}

export function bestValue(
  machine: number,
  mode: number,
  burst: boolean,
  key: string,
  stage: number,
  v: Wound,
  time: number,
  boost: number,
  movesAhead = MOVES_AHEAD,
): number {
  let best = valueNow(v, time, boost);
  if (!movesAhead || v.down >= SYSTEM.damage.downLimit || v.hp <= 0) return best;
  for (const next of nextMovesFrom(machine, mode, burst, key, stage, boost))
    best = Math.max(
      best,
      bestValue(
        machine,
        mode,
        burst,
        next.key,
        next.stage,
        afterHits(next.stroke, v, time),
        time,
        next.boost,
        movesAhead - 1,
      ),
    );
  return best;
}
