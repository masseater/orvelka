import { bySlot, meleeOf, type Fighter, type SimEvent, type World } from "#/sim/state.ts";
import { stageTiming } from "#/sim/timing.ts";
import {
  CARDS,
  SYSTEM,
  isMelee,
  untechable,
  type ActionDef,
  type MeleeDef,
  type ShotSpec,
  type Spawn,
} from "#/tuning/index.ts";

export interface Blow {
  might: number;
  climb: number;
  heft: "light" | "plain" | "heavy";
  shot?: ShotSpec;
}

const MIGHTY = 90;
const FIRM = 60;
const SLIGHT = 30;

const chain = (s: ShotSpec | undefined): ShotSpec[] =>
  s ? [s, ...chain(s.child), ...chain(s.leave)] : [];
const fired = (from: { spawns?: Spawn[] | undefined }): ShotSpec[] =>
  (from.spawns ?? []).flatMap((q) => chain(q.shot));

export const shotsOf = (def: ActionDef | MeleeDef): ShotSpec[] => {
  if (isMelee(def)) return def.stages.flatMap(fired);
  const own = fired(def);
  return own.length ? own : (def.assist ?? []).flatMap((h) => [...fired(h), ...chain(h.shot)]);
};

export const worstOf = (def: ActionDef | MeleeDef): ShotSpec | undefined =>
  shotsOf(def).reduce<ShotSpec | undefined>((a, b) => (a && a.dmg >= b.dmg ? a : b), undefined);

function struck(def: ActionDef | MeleeDef, by: Fighter | undefined): Blow | null {
  const stages = isMelee(def) ? def.stages : def.blow ? [def.blow] : [];
  const f = by && (by.action ?? meleeOf(by))?.id === def.id ? by : undefined;
  const stage = f?.meleeStage ?? 0;
  const s = stages[stage];
  if (!s?.reach || (f ? !f.hitsLanded : worstOf(def))) return null;
  const last =
    !f ||
    !s.hits ||
    f.hitsLanded >= s.hits ||
    f.moveFrame + s.every! >= (f.meleeKey ? stageTiming(f).at : s.start) + s.active;
  const { dmg, hit } = last ? { ...s, ...s.end } : s;
  const heavy =
    last && (!isMelee(def) || untechable(hit) || (stage > 0 && stage === stages.length - 1));
  return {
    might: dmg,
    climb: stage + (s.hits && f ? (f.hitsLanded - 1) / s.hits : 0),
    heft: heavy ? "heavy" : stage > 0 || dmg < SLIGHT ? "light" : "plain",
  };
}

function landed(w: World, e: SimEvent, def: ActionDef | MeleeDef | undefined): Blow {
  const shot = def && worstOf(def);
  const from = shot ?? (def && !isMelee(def) ? def.assist?.find((h) => h.blow)?.blow : undefined);
  const before = Math.max(0, (bySlot(w, e.a)?.correction ?? 0) - (from?.corr ?? 0));
  const might = Math.max(
    e.v,
    Math.min(from?.dmg ?? 0, e.v / Math.max(SYSTEM.damage.floor, 1 - before)),
  );
  return {
    might,
    climb: 0,
    heft:
      might >= (from && untechable(from.hit) ? FIRM : MIGHTY)
        ? "heavy"
        : might < SLIGHT
          ? "light"
          : "plain",
    ...(shot ? { shot } : {}),
  };
}

export function weigh(w: World, e: SimEvent): Blow {
  const def = CARDS.get(e.s)?.def;
  return (def && struck(def, bySlot(w, e.b))) ?? landed(w, e, def);
}
