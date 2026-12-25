import { Cpu } from "#/ai/index.ts";
import { ST, bySlot, createWorld, isReacting, stepWorld, type World } from "#/sim/index.ts";
import { ready, rig, runway } from "#/trials/index.ts";
import { CARDS, MACHINES, type BurstId, type MoveCard } from "#/tuning/index.ts";
import { Lookout, boundFor } from "./threats.ts";

export const SOON = 15;
const LOOK = 90;
const GAP = 12;

const begins = (w: World, slot: number): boolean =>
  w.events.some((e) => e.a === slot && (e.t === "charge" || e.t === "super"));
const lands = (w: World, slot: number): boolean =>
  w.events.some((e) => e.t === "hit" && e.a === slot);

export interface Notice {
  span: number;
  lead: number;
}

export function noticeOf(c: MoveCard, dist: number): Notice | undefined {
  const r = rig([c.machine, null, 0, null], { dist: dist + runway(c), training: true });
  const [f, foe] = r.w.fighters;
  const look = new Lookout();
  let [n, begun, hit, first, last] = [0, -1, -1, -1, -1];
  r.play([ready(f!, c)], 200, (w) => {
    n++;
    if (hit >= 0) return;
    if (begins(w, 0)) begun = n;
    if (lands(w, foe!.slot)) hit = n;
    else if (look.list(w, foe!).some((t) => t.kind !== "lock")) {
      if (n - last > GAP) first = n;
      last = n;
    }
  });
  if (hit < 0) return;
  return { span: hit - begun, lead: hit - last > GAP ? 0 : hit - first };
}

export interface Hearing {
  frames: number;
  shown: number;
  stuck: number;
  hits: number;
  fair: number;
  told: number;
  calls: number;
  late: Record<string, number>;
}

const FLYING = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));

function match(seed: number, level: number, all: Hearing): void {
  let r = seed * 7919 + 13;
  const roll = (n: number): number => (r = (r * 48271) % 2147483647) % n;
  const w = createWorld({
    stage: roll(3),
    seed,
    slots: [0, 1, 2, 3].map(() => ({
      machine: FLYING[roll(FLYING.length)]!,
      burst: roll(4) as BurstId,
    })),
  });
  const minds = w.fighters.map((f) => new Cpu(f.slot, level, seed * 10 + f.slot));
  const me = bySlot(w, 0)!;
  const look = new Lookout();
  const begun = new Map<string, number>();
  const heard = new Map<string, number>();
  const free: number[] = [];
  const told: Set<number>[] = [];
  let struck = -LOOK;
  for (let n = 0; n < 75 * 60 && !w.over; n++) {
    stepWorld(
      w,
      minds.map((m) => m.think(w)),
    );
    for (const e of w.events) if (e.t === "charge" || e.t === "super") begun.set(`${e.a}${e.s}`, n);
    const list = look.list(w, me).filter((t) => t.kind !== "lock");
    free[n] = n + boundFor(me);
    told[n] = new Set(list.map((t) => t.by));
    all.frames++;
    if (list.length) all.shown++;
    if (list.length && (isReacting(me) || me.state === ST.land)) all.stuck++;
    for (const t of list) {
      if (n - (heard.get(t.key) ?? -LOOK) > GAP) all.calls++;
      heard.set(t.key, n);
    }
    for (const e of w.events) {
      if (e.t !== "hit" || e.a !== 0) continue;
      const fresh = n - struck > 70;
      struck = n;
      if (!fresh) continue;
      all.hits++;
      const since = Math.max(0, n - LOOK, begun.get(`${e.b}${e.s}`) ?? n - 40);
      if (free.slice(since, n).filter((q) => q <= n - 3).length < SOON) continue;
      all.fair++;
      if (
        told
          .slice(Math.max(0, n - LOOK), n - SOON + 1)
          .some((who, i, a) => i > a.length - GAP - 1 && (who.has(e.b) || who.has(-1)))
      )
        all.told++;
      else all.late[e.s] = (all.late[e.s] ?? 0) + 1;
    }
  }
}

export function listen(seeds: readonly number[], level: number): Hearing {
  const all: Hearing = {
    frames: 0,
    shown: 0,
    stuck: 0,
    hits: 0,
    fair: 0,
    told: 0,
    calls: 0,
    late: {},
  };
  for (const seed of seeds) match(seed, level, all);
  return all;
}

export const FIRED = [...CARDS.values()].filter(
  (c) => !MACHINES[c.machine]!.draft && c.weapon !== "counter",
);
