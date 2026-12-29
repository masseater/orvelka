import { open } from "#/bench/index.catalog.ts";
import { flee, hover } from "#/gunnery/index.routes.ts";
import {
  NEUTRAL,
  bySlot,
  createWorld,
  groundAt,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { phaseOf, type Phase } from "#/training/index.meter.ts";
import type { Stage } from "#/tuning/index.ts";
import { REST, applyClipStrike, buildClipWords, type ClipItem } from "./clips.ts";

export interface Setting {
  machine: number;
  foe: number;
  stage: number;
  field: Stage;
}

const SEED = 7;

export function openWorld({ machine, foe, stage, field }: Setting): World {
  const w = createWorld({
    stage,
    seed: SEED,
    training: true,
    slots: [{ machine, burst: 0 }, null, { machine: foe, burst: 0 }, null],
  });
  w.stage = field;
  return w;
}

export function takePlaces(w: World, clip: ClipItem, air: boolean): number[] {
  const [me, foe] = w.fighters as [Fighter, Fighter];
  Object.assign(me, { x: 0, z: 0, y: groundAt(w.stage, 0, 0, 0), yaw: 0, target: foe.slot });
  Object.assign(foe, {
    x: 0,
    z: clip.dist,
    y: groundAt(w.stage, 0, clip.dist, 0),
    yaw: Math.PI,
    target: me.slot,
    hp: 9999,
    hpMax: 9999,
  });
  return buildClipWords(clip, me, air, open);
}

export function stepClip(
  w: World,
  clip: ClipItem,
  words: readonly number[],
  frame: number,
  air: boolean,
): void {
  const [me, foe] = w.fighters as [Fighter, Fighter];
  const step = (): void => stepWorld(w, [words[frame] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
  if (clip.flees) {
    const n = Math.max(0, frame - words.length + REST);
    if (!n) hover(me, clip.flees);
    flee(foe, clip.flees, n, step);
  } else step();
  applyClipStrike(clip, w, me, frame, air);
  me.hp = me.hpMax;
  foe.hp = foe.hpMax;
  if (clip.kind === "move" && clip.card?.weapon !== "super")
    me.ammo = me.ammo.map((n) => Math.max(1, n));
}

export function phasesOf(at: Setting, clip: ClipItem, air: boolean): [Phase[], Phase[]] {
  const rows: [Phase[], Phase[]] = [[], []];
  if (clip.kind === "show") return rows;
  const w = openWorld(at);
  const slots = w.fighters.map((f) => f.slot);
  const words = takePlaces(w, clip, air);
  for (let t = 0; t < clip.total; t++) {
    stepClip(w, clip, words, t, air);
    rows.forEach((row, i) => row.push(phaseOf(bySlot(w, slots[i]!)!)));
  }
  return rows;
}
