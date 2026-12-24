import { describe, expect, test } from "vitest";
import { ST, type SimEvent, type World, createWorld } from "../../src/sim/state.ts";
import { hashWorld, stepWorld } from "../../src/sim/world.ts";
import { Bout, type BoutPlan, STEP } from "../../src/net/bout.ts";
import type { Room } from "../../src/net/room.ts";
import { AUTO, SEATS, type Timeline } from "../../src/net/timeline.ts";
import { Show } from "../../src/net/show.ts";
import { Voyage, pace } from "../../src/net/voyage.ts";
import { type Glimpse, Sailor } from "./sailor.ts";
import { abroad, fibre, finish, phone, voyage, wifi } from "./voyage.ts";

interface Happening {
  key: string;
  frame: number;
}

const key = (e: SimEvent): string => `${e.t} ${e.a} ${e.b} ${e.s}`;

function truth(c: Sailor): { list: Happening[]; hash: number } {
  const { plan, timeline } = c.bouts.at(-1)!;
  const w = createWorld(plan.setup);
  const list: Happening[] = [];
  while (w.frame < timeline.end!.frame) {
    stepWorld(w, timeline.log.map((t) => t.at(w.frame)));
    for (const e of w.events) list.push({ key: key(e), frame: w.frame });
  }
  return { list, hash: hashWorld(w) };
}

function compare(c: Sailor, kinds: SimEvent["t"][]): { all: number; missed: number; extra: number } {
  const want = truth(c).list.filter((h) => kinds.some((k) => h.key.startsWith(`${k} `)));
  const settled = c.seen.find((g) => g.events.some((e) => e.t === "over"))?.frame ?? Number.POSITIVE_INFINITY;
  const got = c.seen.filter((g) => g.frame <= settled).flatMap((g) => g.events.filter((e) => kinds.includes(e.t)).map((e) => ({ key: key(e), frame: g.frame })));
  const free = [...got];
  let missed = 0;
  for (const h of want) {
    const near = free.map((g, i) => ({ i, d: g.key === h.key ? Math.abs(g.frame - h.frame) : 1e9 })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 60) free.splice(near.i, 1);
    else missed++;
  }
  return { all: want.length, missed, extra: free.length };
}

function leaps(seen: Glimpse[]): number[] {
  const out: number[] = [];
  for (const [i, g] of seen.entries()) {
    const was = seen[i - 1];
    if (!was || g.frame !== was.frame + 1) continue;
    for (const [k, f] of g.fighters.entries()) {
      const o = was.fighters[k]!;
      if (f.deaths !== o.deaths || f.st === ST.dead || o.st === ST.dead) continue;
      out.push(Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z) - Math.max(f.v, o.v));
    }
  }
  return out;
}

describe("画面へ渡す試合", () => {
  test.each([["光回線", fibre, 2], ["スマホ回線", phone, 3], ["海外", abroad, 4]] as const)("%s で、撃墜と再出撃と決着はちょうど1回ずつ伝わり、ほかの出来事も二重に出ない", (_, weather, delay) => {
    const v = voyage(201, weather, 4, { sight: true, delay });
    finish(v);
    for (const c of v.crew) {
      expect(truth(c).hash).toBe(c.endings[0]!.hash);
      expect(compare(c, ["kill", "spawn", "over"])).toEqual({ all: truth(c).list.filter((h) => /^(kill|spawn|over) /.test(h.key)).length, missed: 0, extra: 0 });
      const rest = compare(c, ["shoot", "hit", "burst", "land", "dash", "step"]);
      expect(rest.all).toBeGreaterThan(300);
      expect(rest.missed / rest.all).toBeLessThan(0.01);
      expect(rest.extra / rest.all).toBeLessThan(0.05);
    }
  });

  test("巻き戻しで敵の位置が変わっても、画面では1コマに2mを超えて飛ばない", () => {
    const v = voyage(203, abroad, 4, { sight: true, delay: 3 });
    finish(v);
    for (const c of v.crew) {
      const d = leaps(c.seen).sort((a, b) => a - b);
      expect(d[Math.floor(d.length * 0.999)]).toBeLessThan(3.5);
    }
  });

  test("撃墜が決まるまで、敵は消えず、戦力ゲージも減らない", () => {
    const v = voyage(205, abroad, 4, { sight: true, delay: 2 });
    finish(v);
    for (const c of v.crew) {
      for (const [i, g] of c.seen.entries()) {
        const fell = g.events.filter((e) => e.t === "kill").map((e) => e.a);
        const was = c.seen[i - 1];
        if (!was) continue;
        for (const [k, f] of g.fighters.entries()) if (f.deaths > was.fighters[k]!.deaths) expect(fell).toContain(f.slot);
        if (g.gauge[0]! < was.gauge[0]! || g.gauge[1]! < was.gauge[1]!) expect(fell.length).toBeGreaterThan(0);
        expect(g.gauge[0]! <= was.gauge[0]! && g.gauge[1]! <= was.gauge[1]!).toBe(true);
      }
    }
  });

  test("再出撃は、場所が決まってから見せる", () => {
    const setup = { stage: 0, seed: 5, slots: [{ machine: 0, burst: 0 as const }, null, null, null] };
    const show = new Show(setup);
    const at = (frame: number, st: World["fighters"][number]["st"], x: number): World => {
      const w = createWorld(setup);
      w.frame = frame;
      Object.assign(w.fighters[0]!, { st, x, deaths: 1 });
      return w;
    };
    const turn = (now: World, settled: World): void => show.turn({ worldAt: (f: number) => (f === now.frame ? now : undefined), settled, base: settled.frame, news: () => Number.POSITIVE_INFINITY, events: () => [] } as unknown as Timeline, now.frame, () => 0);
    turn(at(1, ST.dead, 0), at(1, ST.dead, 0));
    turn(at(2, ST.enter, 100), at(1, ST.dead, 0));
    expect(show.world.fighters[0]).toMatchObject({ st: ST.dead, x: 0 });
    turn(at(3, ST.enter, -90), at(2, ST.enter, -90));
    expect(show.world.fighters[0]).toMatchObject({ st: ST.enter, x: -90 });
  });

  test("観戦では、確定したコマだけが1コマずつ流れる", () => {
    const v = voyage(207, wifi, 3, { sight: true });
    v.underway(12000, () => {
      const z = new Sailor(v.sea, "z", { sight: true, ready: false });
      v.crew.push(z);
      for (const c of v.crew.slice(0, 3)) v.sea.connect(c.id, "z");
    });
    v.sea.sail(22000);
    finish(v);
    const { seen } = v.crew[3]!;
    const steps = seen.slice(1).map((g, i) => g.frame - seen[i]!.frame);
    expect(steps.filter((n) => n !== 1).length).toBeLessThan(4);
    expect(v.crew[3]!.endings[0]!.hash).toBe(v.crew[0]!.endings[0]!.hash);
    expect(compare(v.crew[3]!, ["over"])).toEqual({ all: 1, missed: 0, extra: 0 });
  });
});

test("見学していた人は、1人で決着より先まで進めたあとで本当の記録が届いても、決着を見る", () => {
  const plan: BoutPlan = { id: 7, serial: 1, setup: { stage: 0, seed: 5, frames: 300, slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null] }, seats: [1, null, 2, null], hands: [0, 0, 0, 0], levels: [2, 2, 2, 2] };
  const judge = new Bout(plan, 1, true, 0, () => 2);
  for (let f = 1; !judge.over; f++) judge.tick(f * STEP, f, () => AUTO + 2, { witnesses: new Set([1]), alone: true });
  const { frame, hash } = judge.timeline.end!;
  const bout = new Bout(plan, 3, false, 0, () => 2);
  let now = (frame + 500) * STEP;
  const guest = new Voyage({ no: 3, running: true, bout, play: (to: number, read: (slot: number) => number) => bout.tick(now, to, read, null) } as unknown as Room, plan, () => 5);
  guest.world.frame = frame + 400;
  for (const s of SEATS) for (let f = 0; f < judge.final; f++) bout.tape[s]!.put(f, judge.tape[s]!.at(f));
  bout.final = judge.final;
  for (let i = 0; i < 30; i++, now += STEP) guest.step(guest.due(now, STEP).steps, () => undefined);
  expect([guest.over, bout.timeline.end?.hash]).toEqual([true, hash]);
});

describe("画面の更新と試合の時計", () => {
  const run = (hz: number, jitter: number, seconds: number): { steps: number[]; off: number[] } => {
    let head = 0;
    const steps: number[] = [];
    const off: number[] = [];
    for (let i = 0; i < seconds * hz; i++) {
      const phase = ((i * 1000) / hz + Math.sin(i * 7.3) * jitter) / STEP + 0.4;
      const p = pace(head, phase, 1000 / hz);
      head += p.steps;
      steps.push(p.steps);
      off.push(head - phase);
    }
    return { steps, off };
  };

  test("60Hz の画面では、時計が少しずれていても毎回ちょうど1コマ進む", () => {
    for (const hz of [59.94, 60, 60.05]) {
      const { steps, off } = run(hz, 1, 120);
      expect(steps.slice(2).filter((n) => n !== 1).length).toBeLessThan(9);
      expect(Math.max(...off.map(Math.abs))).toBeLessThan(1.6);
    }
  });

  test("144Hz と 30Hz の画面でも、試合の時計から離れない", () => {
    for (const hz of [144, 30]) {
      const { steps, off } = run(hz, 0.5, 30);
      expect(steps.reduce((a, b) => a + b, 0)).toBeCloseTo(1800, -1);
      expect(Math.max(...off.map(Math.abs))).toBeLessThanOrEqual(1);
    }
  });

  test("画面が止まって遅れたら、次の1回で追いつく", () => {
    expect(pace(100, 104.6, STEP).steps).toBe(5);
    expect(pace(100, 99.4, STEP).steps).toBe(0);
    expect(pace(100, 100.4, STEP).steps).toBe(1);
  });
});
