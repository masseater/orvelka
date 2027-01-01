import { NEUTRAL, spec, stageOf, stepWorld, type Fighter, type World } from "#/sim/index.ts";
import { enter, parse, rig, struck } from "#/trials/index.ts";
import {
  CARDS,
  FALLS,
  REACTIONS,
  SYSTEM,
  actionsOf,
  derived,
  isMelee,
  type Fall,
  type HitKind,
  type MoveCard,
} from "#/tuning/index.ts";

export const MASH = Array.from({ length: 16 }, () => "5B 5*9").join(" ");

export function cardOf(f: Fighter, move: string): MoveCard {
  const c = [...CARDS.values()].find(
    (q) => q.machine === f.machine && (q.id === `${spec(f).id}.${move}` || q.key === move),
  );
  if (!c) throw new Error(`${spec(f).id} に ${move} はない`);
  return c;
}

export const during = (f: Fighter, c: MoveCard): boolean =>
  f.action?.id === c.id ||
  (f.meleeKey !== "" && `${spec(f).id}.${f.meleeKey}` === c.id && f.meleePhase === 1);

export const open = (f: Fighter, c: MoveCard): string =>
  `${enter(f, c)} ${isMelee(c.def) && !c.def.auto ? `5*7 ${MASH}` : ""}`;

export function scriptOf(f: Fighter, move: string, air: boolean): string {
  const up = air ? "5C*30 5*6" : "5*12";
  const c = cardOf(f, move);
  if (c.weapon === "chargeShot") return `${up} 5A*${spec(f).charge.shot} 5*140`;
  return `${up} ${open(f, c)} 5*${isMelee(c.def) ? 200 : 160}`;
}

export function pick(
  machine: number,
  script: (f: Fighter) => string,
  o: { dist: number; move?: string },
): number[] {
  const { w } = rig([machine, null, machine === 1 ? 0 : 1], { dist: o.dist });
  const f = w.fighters[0]!;
  const words = parse(script(f));
  const c = o.move ? cardOf(f, o.move) : undefined;
  const out: number[] = [];
  let was = 0;
  for (let t = 0; t < words.length; t++) {
    if (f.hitstop > 0 || (c && derived(c) && !during(f, c))) {
      stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
      continue;
    }
    if (f.meleeKey && f.meleePhase === 0 && f.moveFrame === 5) out.push(t);
    const s = stageOf(f);
    if (s) {
      const list = [
        Math.round(s.start * 0.6),
        s.start - 3,
        s.start - 1,
        s.start,
        s.start + 3,
        ...(s.active > 8 ? [s.start + 9, s.start + 15] : []),
        s.start + 12,
        s.total - 6,
      ];
      if (list.includes(f.moveFrame)) out.push(t);
    } else if (f.action?.dive) {
      const { from } = f.action.dive;
      if (f.moveFrame > from + 1) {
        if (was <= from + 1) out.push(t, t + 3, t + 9);
      } else if (f.moveFrame >= from || f.moveFrame === 4 || f.moveFrame === from - 4) out.push(t);
      was = f.moveFrame;
    } else if (f.action) {
      const a = f.action;
      const last = Math.max(a.start, ...(a.spawns ?? []).map((q) => q.at));
      const list = [
        Math.round(a.start * 0.5),
        a.start - 1,
        a.start + 1,
        a.start + 4,
        a.start + 9,
        Math.round((last + a.total) / 2),
        a.total - 4,
        ...(last > a.start + 12 ? [Math.round((a.start + last) / 2), last] : []),
      ];
      if (list.includes(f.moveFrame)) out.push(t);
    }
    stepWorld(w, [words[t]!, NEUTRAL, NEUTRAL, NEUTRAL]);
  }
  return [...new Set(out)];
}

export const drain = (f: Fighter): void =>
  actionsOf(spec(f)).forEach((a, i) => {
    if (a?.ammo?.mode === "hand") f.ammo[i] = 0;
  });

export function strike(w: World, me: Fighter, how: string | null, by = 2, fall?: Fall): void {
  if (!how) return;
  const [
    hit,
    y = 0,
    dx = 0,
    dz = 1,
    push = REACTIONS[hit].launch[0],
    lift = REACTIONS[hit].launch[1],
    down = 0,
  ] = how.split(",").map((v, i) => (i ? Number(v) : v)) as [HitKind, ...number[]];
  struck(
    w,
    me,
    w.fighters.find((o) => o.slot === by)!,
    hit,
    dx,
    dz,
    false,
    y,
    {
      push,
      lift,
      down,
      dmg: 70,
      ...(fall && {
        fall,
        push: FALLS[fall].launch[0],
        lift: FALLS[fall].launch[1],
        down: SYSTEM.damage.downLimit,
      }),
    },
  );
}
