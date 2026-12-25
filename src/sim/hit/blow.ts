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
  s ? [s, ...chain(s.child), ...chain(s.last), ...chain(s.leave)] : [];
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

const { floor, bigThreshold, bigRate } = SYSTEM.damage;
type Wound = Pick<ShotSpec, "dmg" | "corr" | "hit">;

function meant(v: Fighter | undefined, dealt: number, corr: number): readonly [number, number] {
  const { correction = 0, comboDamage = 0 } = v ?? {};
  const room = Math.max(0, bigThreshold - comboDamage + dealt);
  const whole = (n: number): number => Math.min(n, room) + Math.max(0, n - room) / bigRate;
  const least = 1 - Math.max(0, correction - corr);
  return [whole(dealt - 1) / least, whole(dealt) / (correction < 1 - floor ? least : floor)];
}

function landed(w: World, e: SimEvent, def: ActionDef | MeleeDef | undefined): Blow {
  const v = bySlot(w, e.a);
  const likest = <T extends Wound>(list: readonly T[]): T | undefined => {
    const off = ({ dmg, corr }: T): number => {
      const [least, most] = meant(v, e.v, corr);
      return Math.max(0, least - dmg, dmg - most);
    };
    return list.toSorted((a, b) => off(a) - off(b) || b.dmg - a.dmg)[0];
  };
  const shot = def && likest(shotsOf(def));
  const from: Wound | undefined =
    shot ?? (def && !isMelee(def) ? def.assist?.find((h) => h.blow)?.blow : undefined);
  const might = Math.max(e.v, from ? Math.min(from.dmg, meant(v, e.v, from.corr)[1]) : 0);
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
