import { describe, expect, test } from "vitest";
import { Bout, type BoutPlan, FRAME_MS } from "../../src/net/bout.ts";
import { Playback, framesDue } from "../../src/net/playback.ts";
import type { Room } from "../../src/net/room.ts";
import { ShownWorld } from "../../src/net/shown.ts";
import { CPU_PLAYS, SEATS, type Timeline } from "../../src/net/timeline.ts";
import { ST, type SimEvent, type World, createWorld } from "../../src/sim/state.ts";
import { hashWorld, stepWorld } from "../../src/sim/world.ts";
import { abroad, fibre, finish, onlineMatch, phone, wifi } from "./match.ts";
import { Player, type ShownFrame } from "./player.ts";

interface Happening {
  key: string;
  frame: number;
}

const keyOf = (e: SimEvent): string => `${e.t} ${e.a} ${e.b} ${e.s}`;

function whatReallyHappened(p: Player): { happenings: Happening[]; hash: number } {
  const { plan, timeline } = p.bouts.at(-1)!;
  const w = createWorld(plan.setup);
  const happenings: Happening[] = [];
  while (w.frame < timeline.end!.frame) {
    stepWorld(w, timeline.settledWords.map((words) => words.at(w.frame)));
    for (const e of w.events) happenings.push({ key: keyOf(e), frame: w.frame });
  }
  return { happenings, hash: hashWorld(w) };
}

function missedAndExtra(p: Player, kinds: SimEvent["t"][]): { all: number; missed: number; extra: number } {
  const happened = whatReallyHappened(p).happenings.filter((h) => kinds.some((k) => h.key.startsWith(`${k} `)));
  const endFrame = p.shown.find((s) => s.events.some((e) => e.t === "over"))?.frame ?? Number.POSITIVE_INFINITY;
  const unmatched = p.shown.filter((s) => s.frame <= endFrame).flatMap((s) => s.events.filter((e) => kinds.includes(e.t)).map((e) => ({ key: keyOf(e), frame: s.frame })));
  let missed = 0;
  for (const h of happened) {
    const [nearest] = unmatched.map((u, i) => ({ i, distance: u.key === h.key ? Math.abs(u.frame - h.frame) : 1e9 })).sort((a, b) => a.distance - b.distance);
    if (nearest && nearest.distance < 60) unmatched.splice(nearest.i, 1);
    else missed++;
  }
  return { all: happened.length, missed, extra: unmatched.length };
}

function movesBeyondSpeed(shown: ShownFrame[]): number[] {
  const beyond: number[] = [];
  for (const [i, now] of shown.entries()) {
    const before = shown[i - 1];
    if (!before || now.frame !== before.frame + 1) continue;
    for (const [k, f] of now.fighters.entries()) {
      const was = before.fighters[k]!;
      if (f.deaths !== was.deaths || f.st === ST.dead || was.st === ST.dead) continue;
      beyond.push(Math.hypot(f.x - was.x, f.y - was.y, f.z - was.z) - Math.max(f.v, was.v));
    }
  }
  return beyond;
}

describe("画面へ渡す試合", () => {
  test.each([["光回線", fibre, 2], ["スマホ回線", phone, 3], ["海外", abroad, 4]] as const)("%s で、撃墜と再出撃と決着はちょうど1回ずつ伝わり、ほかの出来事も二重に出ない", (_, quality, inputDelay) => {
    const match = onlineMatch(201, quality, 4, { playsBack: true, inputDelay });
    finish(match);
    for (const p of match.players) {
      expect(whatReallyHappened(p).hash).toBe(p.endings[0]!.hash);
      expect(missedAndExtra(p, ["kill", "spawn", "over"])).toEqual({ all: whatReallyHappened(p).happenings.filter((h) => /^(kill|spawn|over) /.test(h.key)).length, missed: 0, extra: 0 });
      const rest = missedAndExtra(p, ["shoot", "hit", "burst", "land", "dash", "step"]);
      expect(rest.all).toBeGreaterThan(300);
      expect(rest.missed / rest.all).toBeLessThan(0.01);
      expect(rest.extra / rest.all).toBeLessThan(0.05);
    }
  });

  test("巻き戻しで敵の位置が変わっても、画面では1コマに2mを超えて飛ばない", () => {
    const match = onlineMatch(203, abroad, 4, { playsBack: true, inputDelay: 3 });
    finish(match);
    for (const p of match.players) {
      const moves = movesBeyondSpeed(p.shown).sort((a, b) => a - b);
      expect(moves[Math.floor(moves.length * 0.999)]).toBeLessThan(3.5);
    }
  });

  test("撃墜が決まるまで、敵は消えず、戦力ゲージも減らない", () => {
    const match = onlineMatch(205, abroad, 4, { playsBack: true, inputDelay: 2 });
    finish(match);
    for (const p of match.players) {
      for (const [i, now] of p.shown.entries()) {
        const killed = now.events.filter((e) => e.t === "kill").map((e) => e.a);
        const before = p.shown[i - 1];
        if (!before) continue;
        for (const [k, f] of now.fighters.entries()) if (f.deaths > before.fighters[k]!.deaths) expect(killed).toContain(f.slot);
        if (now.gauge[0]! < before.gauge[0]! || now.gauge[1]! < before.gauge[1]!) expect(killed.length).toBeGreaterThan(0);
        expect(now.gauge[0]! <= before.gauge[0]! && now.gauge[1]! <= before.gauge[1]!).toBe(true);
      }
    }
  });

  test("再出撃は、場所が決まってから見せる", () => {
    const setup = { stage: 0, seed: 5, slots: [{ machine: 0, burst: 0 as const }, null, null, null] };
    const shown = new ShownWorld(setup);
    const at = (frame: number, st: World["fighters"][number]["st"], x: number): World => {
      const w = createWorld(setup);
      w.frame = frame;
      Object.assign(w.fighters[0]!, { st, x, deaths: 1 });
      return w;
    };
    const advance = (now: World, settledWorld: World): void => shown.advanceTo({ worldAt: (frame: number) => (frame === now.frame ? now : undefined), settledWorld, settledFrame: settledWorld.frame, takeRedoneFrom: () => Number.POSITIVE_INFINITY, eventsAt: () => [] } as unknown as Timeline, now.frame, () => 0);
    advance(at(1, ST.dead, 0), at(1, ST.dead, 0));
    advance(at(2, ST.enter, 100), at(1, ST.dead, 0));
    expect(shown.world.fighters[0]).toMatchObject({ st: ST.dead, x: 0 });
    advance(at(3, ST.enter, -90), at(2, ST.enter, -90));
    expect(shown.world.fighters[0]).toMatchObject({ st: ST.enter, x: -90 });
  });

  test("観戦では、確定したコマだけが1コマずつ流れる", () => {
    const match = onlineMatch(207, wifi, 3, { playsBack: true });
    match.afterStart(12000, () => {
      const late = new Player(match.network, "z", { playsBack: true, getsReady: false });
      match.players.push(late);
      for (const p of match.players.slice(0, 3)) match.network.connect(p.id, "z");
    });
    match.network.run(22000);
    finish(match);
    const { shown } = match.players[3]!;
    const steps = shown.slice(1).map((g, i) => g.frame - shown[i]!.frame);
    expect(steps.filter((n) => n !== 1).length).toBeLessThan(4);
    expect(match.players[3]!.endings[0]!.hash).toBe(match.players[0]!.endings[0]!.hash);
    expect(missedAndExtra(match.players[3]!, ["over"])).toEqual({ all: 1, missed: 0, extra: 0 });
  });
});

test("見学していた人は、1人で決着より先まで進めたあとで本当の記録が届いても、決着を見る", () => {
  const plan: BoutPlan = { id: 7, nthBout: 1, setup: { stage: 0, seed: 5, frames: 300, slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null] }, seats: [1, null, 2, null], hands: [0, 0, 0, 0], cpuLevels: [2, 2, 2, 2] };
  const host = new Bout(plan, 1, true, 0, () => 2);
  for (let f = 1; !host.over; f++) host.advance(f * FRAME_MS, f, () => CPU_PLAYS + 2, { witnesses: new Set([1]), hostIsAlone: true });
  const { frame, hash } = host.timeline.end!;
  const bout = new Bout(plan, 3, false, 0, () => 2);
  let now = (frame + 500) * FRAME_MS;
  const spectator = new Playback({ no: 3, boutIsRunning: true, bout, advanceBout: (to: number, read: (slot: number) => number) => bout.advance(now, to, read, null) } as unknown as Room, plan, () => 5);
  spectator.world.frame = frame + 400;
  for (const slot of SEATS) for (let f = 0; f < host.decidedUntil; f++) bout.decided[slot]!.put(f, host.decided[slot]!.at(f));
  bout.decidedUntil = host.decidedUntil;
  for (let i = 0; i < 30; i++, now += FRAME_MS) spectator.advance(spectator.due(now, FRAME_MS).steps, () => undefined);
  expect([spectator.over, bout.timeline.end?.hash]).toEqual([true, hash]);
});

describe("画面の更新と試合の時計", () => {
  const draw = (hz: number, jitterMs: number, seconds: number): { steps: number[]; offBy: number[] } => {
    let shown = 0;
    const steps: number[] = [];
    const offBy: number[] = [];
    for (let i = 0; i < seconds * hz; i++) {
      const present = ((i * 1000) / hz + Math.sin(i * 7.3) * jitterMs) / FRAME_MS + 0.4;
      const due = framesDue(shown, present, 1000 / hz);
      shown += due.steps;
      steps.push(due.steps);
      offBy.push(shown - present);
    }
    return { steps, offBy };
  };

  test("60Hz の画面では、時計が少しずれていても毎回ちょうど1コマ進む", () => {
    for (const hz of [59.94, 60, 60.05]) {
      const { steps, offBy } = draw(hz, 1, 120);
      expect(steps.slice(2).filter((n) => n !== 1).length).toBeLessThan(9);
      expect(Math.max(...offBy.map(Math.abs))).toBeLessThan(1.6);
    }
  });

  test("144Hz と 30Hz の画面でも、試合の時計から離れない", () => {
    for (const hz of [144, 30]) {
      const { steps, offBy } = draw(hz, 0.5, 30);
      expect(steps.reduce((a, b) => a + b, 0)).toBeCloseTo(1800, -1);
      expect(Math.max(...offBy.map(Math.abs))).toBeLessThanOrEqual(1);
    }
  });

  test("画面が止まって遅れたら、次の1回で追いつく", () => {
    expect(framesDue(100, 104.6, FRAME_MS).steps).toBe(5);
    expect(framesDue(100, 99.4, FRAME_MS).steps).toBe(0);
    expect(framesDue(100, 100.4, FRAME_MS).steps).toBe(1);
  });
});
