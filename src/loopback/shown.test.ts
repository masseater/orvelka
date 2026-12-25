import { describe, expect, test } from "vite-plus/test";
import {
  Bout,
  CPU_PLAYS,
  FRAME_MS,
  Playback,
  SEATS,
  ShownWorld,
  framesDue,
  type BoutPlan,
  type Room,
  type Timeline,
} from "#/net/index.ts";
import { ST, createWorld, hashWorld, stepWorld, type SimEvent, type World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { abroad, fibre, finish, onlineMatch, phone, wifi } from "./match.ts";
import { Player, distance, type ShownFrame } from "./player.ts";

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
    stepWorld(
      w,
      timeline.settledWords.map((words) => words.at(w.frame)),
    );
    for (const e of w.events) happenings.push({ key: keyOf(e), frame: w.frame });
  }
  return { happenings, hash: hashWorld(w) };
}

function missedAndExtra(
  p: Player,
  kinds: SimEvent["t"][],
): { all: number; missed: number; extra: number } {
  const happened = whatReallyHappened(p).happenings.filter((h) =>
    kinds.some((k) => h.key.startsWith(`${k} `)),
  );
  const endFrame =
    p.shown.find((s) => s.events.some((e) => e.t === "over"))?.frame ?? Number.POSITIVE_INFINITY;
  const unmatched = p.shown
    .filter((s) => s.frame <= endFrame)
    .flatMap((s) =>
      s.events.filter((e) => kinds.includes(e.t)).map((e) => ({ key: keyOf(e), frame: s.frame })),
    );
  let missed = 0;
  for (const h of happened) {
    const [nearest] = unmatched
      .map((u, i) => ({ i, distance: u.key === h.key ? Math.abs(u.frame - h.frame) : 1e9 }))
      .sort((a, b) => a.distance - b.distance);
    if (nearest && nearest.distance < 60) unmatched.splice(nearest.i, 1);
    else missed++;
  }
  return { all: happened.length, missed, extra: unmatched.length };
}

function movesBeyondMatch(shown: ShownFrame[]): number[] {
  const beyond: number[] = [];
  for (const [i, now] of shown.entries()) {
    const before = shown[i - 1];
    if (!before || now.frame !== before.frame + 1) continue;
    for (const [k, f] of now.fighters.entries()) {
      const was = before.fighters[k]!;
      if (f.deaths !== was.deaths || f.state === ST.dead || was.state === ST.dead) continue;
      if (!Number.isNaN(f.movedInMatch)) beyond.push(distance(f, was) - f.movedInMatch);
    }
  }
  return beyond;
}

const duel = {
  stage: 0,
  seed: 5,
  slots: [{ machine: 0, burst: 0 as const }, { machine: 1, burst: 0 as const }, null, null],
};
const worldAt = (frame: number): World => Object.assign(createWorld(duel), { frame });
const timelineOf = ({
  now,
  settledWorld,
  eventsAt = () => [],
  redoneFrom = now.frame - 1,
}: {
  now: World;
  settledWorld: World;
  eventsAt?: (frame: number) => SimEvent[];
  redoneFrom?: number;
}): Timeline =>
  ({
    worldAt: (frame: number) => (frame === now.frame ? now : undefined),
    settledWorld,
    settledFrame: settledWorld.frame,
    takeRedoneFrom: () => redoneFrom,
    eventsAt,
  }) as unknown as Timeline;

describe("画面へ渡す試合", () => {
  test.each([
    ["光回線", fibre, 2],
    ["スマホ回線", phone, 3],
    ["海外", abroad, 4],
  ] as const)(
    "%s で、撃墜と再出撃と決着はちょうど1回ずつ伝わり、ほかの出来事も二重に出ない",
    (_, quality, inputDelay) => {
      const match = onlineMatch(201, quality, 4, { playsBack: true, inputDelay });
      finish(match);
      for (const p of match.players) {
        expect(whatReallyHappened(p).hash).toBe(p.endings[0]!.hash);
        expect(missedAndExtra(p, ["kill", "spawn", "over"])).toEqual({
          all: whatReallyHappened(p).happenings.filter((h) => /^(kill|spawn|over) /.test(h.key))
            .length,
          missed: 0,
          extra: 0,
        });
        const rest = missedAndExtra(p, ["shoot", "hit", "burst", "land", "dash", "step"]);
        expect(rest.all).toBeGreaterThan(300);
        expect(rest.missed / rest.all).toBeLessThan(0.01);
        expect(rest.extra / rest.all).toBeLessThan(0.05);
      }
    },
  );

  test("巻き戻しで敵の位置が変わっても、画面の機体は、1コマのずれを、試合の中で動いた分から2mまでに抑える", () => {
    const match = onlineMatch(203, abroad, 4, { playsBack: true, inputDelay: 3 });
    finish(match);
    for (const p of match.players)
      expect(Math.max(...movesBeyondMatch(p.shown))).toBeLessThan(2.01);
  });

  describe("建物のそばで、巻き戻しで敵の位置が変わる", () => {
    const ROOF = 15;
    const building = {
      t: "box",
      tag: "roof",
      x: 0,
      z: -20,
      hx: 20,
      hz: 20,
      yaw: 0,
      y0: 0,
      y1: ROOF,
    } as const;
    const ramp = {
      t: "ramp",
      tag: "ramp",
      x: 0,
      z: -20,
      hx: 20,
      hz: 20,
      yaw: 0,
      h0: 0,
      h1: ROOF,
    } as const;
    type Height = { y: number; z: number };
    const shownAfterRewind = (
      solid: World["stage"]["solids"][number],
      shownAt: Height,
      [redone, next]: readonly [Height, Height],
    ): Height => {
      const at = (frame: number, place: Height): World => {
        const w = worldAt(frame);
        w.stage = { ...w.stage, solids: [solid] };
        Object.assign(w.fighters[0]!, { ...place, x: 0 });
        return w;
      };
      const shown = new ShownWorld(duel);
      const advance = (...worlds: World[]): void => {
        const now = worlds.at(-1)!;
        shown.advanceTo(
          Object.assign(timelineOf({ now, settledWorld: now }), {
            worldAt: (frame: number) => worlds.find((w) => w.frame === frame),
          }),
          now.frame,
          () => 0,
        );
      };
      advance(at(1, shownAt));
      advance(at(1, redone), at(2, next));
      const { y, z } = shown.world.fighters[0]!;
      return { y, z };
    };

    test.each([
      ["建物", building],
      ["坂", ramp],
    ] as const)(
      "%sの横を走る敵が、上へずれて写っても、壁の中から上まで跳び上がらない",
      (_, solid) => {
        expect(
          shownAfterRewind(solid, { y: 11, z: 1 }, [
            { y: 11, z: 6 },
            { y: 11, z: 4 },
          ]).y,
        ).toBe(11);
      },
    );

    test("屋根を走る敵が、屋根の外へずれて写っても、地面まで落ちない", () => {
      expect(
        shownAfterRewind(building, { y: ROOF, z: 0.9 }, [
          { y: ROOF, z: -3 },
          { y: ROOF, z: -1 },
        ]).y,
      ).toBe(ROOF);
    });

    test("屋根へ上がる敵が、縁より手前から屋根の上へずれて写っても、1コマのずれは、持ち上げる分も入れて2mまでに抑える", () => {
      const was = { y: 11, z: 1 };
      const [redone, next] = [
        { y: 15, z: 6 },
        { y: 16, z: 5 },
      ];
      const now = shownAfterRewind(building, was, [redone, next]);
      expect(now.y).toBeGreaterThan(13);
      expect(
        Math.hypot(now.y - was.y - (next.y - redone.y), now.z - was.z - (next.z - redone.z)),
      ).toBeLessThanOrEqual(2);
    });
  });

  test("撃墜が決まるまで、敵は消えず、戦力ゲージも減らない", () => {
    const match = onlineMatch(205, abroad, 4, { playsBack: true, inputDelay: 2 });
    finish(match);
    for (const p of match.players) {
      for (const [i, now] of p.shown.entries()) {
        const killed = now.events.filter((e) => e.t === "kill").map((e) => e.a);
        const before = p.shown[i - 1];
        if (!before) continue;
        for (const [k, f] of now.fighters.entries())
          if (f.deaths > before.fighters[k]!.deaths) expect(killed).toContain(f.slot);
        if (now.gauge[0]! < before.gauge[0]! || now.gauge[1]! < before.gauge[1]!)
          expect(killed.length).toBeGreaterThan(0);
        expect(now.gauge[0]! <= before.gauge[0]! && now.gauge[1]! <= before.gauge[1]!).toBe(true);
      }
    }
  });

  test("再出撃は、場所が決まってから見せる", () => {
    const shown = new ShownWorld(duel);
    const at = (frame: number, st: World["fighters"][number]["state"], x: number): World => {
      const w = worldAt(frame);
      Object.assign(w.fighters[0]!, { state: st, x, deaths: 1 });
      return w;
    };
    const advance = (now: World, settledWorld: World): void =>
      shown.advanceTo(timelineOf({ now, settledWorld }), now.frame, () => 0);
    advance(at(1, ST.dead, 0), at(1, ST.dead, 0));
    advance(at(2, ST.enter, 100), at(1, ST.dead, 0));
    expect(shown.world.fighters[0]).toMatchObject({ state: ST.dead, x: 0 });
    advance(at(3, ST.enter, -90), at(2, ST.enter, -90));
    expect(shown.world.fighters[0]).toMatchObject({ state: ST.enter, x: -90 });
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
  const plan: BoutPlan = {
    id: 7,
    nthBout: 1,
    setup: {
      stage: 0,
      seed: 5,
      frames: 300,
      slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
    },
    seats: [1, null, 2, null],
    hands: [0, 0, 0, 0],
    cpuLevels: [2, 2, 2, 2],
  };
  const host = new Bout(plan, 1, true, 0, () => 2);
  for (let f = 1; !host.over; f++)
    host.advance(f * FRAME_MS, f, () => CPU_PLAYS + 2, {
      witnesses: new Set([1]),
      hostIsAlone: true,
    });
  const { frame, hash } = host.timeline.end!;
  const bout = new Bout(plan, 3, false, 0, () => 2);
  let now = (frame + 500) * FRAME_MS;
  const spectator = new Playback(
    {
      no: 3,
      boutIsRunning: true,
      bout,
      advanceBout: (to: number, read: (slot: number) => number) =>
        bout.advance(now, to, read, null),
    } as unknown as Room,
    plan,
    () => 5,
  );
  spectator.world.frame = frame + 400;
  for (const slot of SEATS)
    for (let f = 0; f < host.decidedUntil; f++)
      bout.decided[slot]!.put(f, host.decided[slot]!.at(f));
  bout.decidedUntil = host.decidedUntil;
  for (let i = 0; i < 30; i++, now += FRAME_MS)
    spectator.advance(spectator.due(now, FRAME_MS).steps, () => undefined);
  expect([spectator.over, bout.timeline.end?.hash]).toEqual([true, hash]);
});

describe("覚醒の発動で止まる試合", () => {
  interface Fact {
    event: Pick<SimEvent, "t" | "a"> & Partial<SimEvent>;
    happensAt: number;
    arrivesAt: number;
  }
  interface Shown {
    frame: number;
    events: SimEvent[];
    isDead: boolean;
    gauge: number;
  }
  const { halt } = SYSTEM.ex;
  const LAST_FRAME = 90;

  function show(...facts: Fact[]): Shown[] {
    const shown = new ShownWorld(duel);
    const full = shown.world.gauge[1];
    return Array.from({ length: LAST_FRAME }, (_, i) => {
      const frame = i + 1;
      const known = facts.filter((f) => f.arrivesAt <= frame);
      const [first] = known
        .filter((f) => f.event.t === "burst")
        .sort((a, b) => a.happensAt - b.happensAt);
      const left = first ? first.happensAt + 1 + halt - frame : 0;
      const now = worldAt(frame);
      if (left > 0 && left <= halt) Object.assign(now, { halt: left, haltBy: first!.event.a });
      if (known.some((f) => f.event.t === "kill")) {
        Object.assign(now.fighters[1]!, { state: ST.dead, hp: 0, deaths: 1 });
        now.gauge[1] = full - 1000;
      }
      const eventsAt = (at: number): SimEvent[] =>
        known
          .filter((f) => f.happensAt === at)
          .map((f) => ({ b: -1, x: 0, y: 0, z: 0, v: 0, s: "", ...f.event }));
      const redoneFrom = Math.min(
        frame - 1,
        ...known.filter((f) => f.arrivesAt === frame).map((f) => f.happensAt),
      );
      shown.advanceTo(
        timelineOf({ now, settledWorld: now, eventsAt, redoneFrom }),
        frame,
        () => Number.POSITIVE_INFINITY,
      );
      const { world } = shown;
      return {
        frame,
        events: world.events,
        isDead: world.fighters[1]!.state === ST.dead,
        gauge: world.gauge[1],
      };
    });
  }
  const framesOf = (shown: Shown[], t: SimEvent["t"]): number[] =>
    shown.filter((s) => s.events.some((e) => e.t === t)).map((s) => s.frame);

  const swing: Fact = { event: { t: "swing", a: 1, v: 20 }, happensAt: 17, arrivesAt: 26 };
  const burst: Fact = { event: { t: "burst", a: 0 }, happensAt: 20, arrivesAt: 21 };
  const movesAgainAt = burst.happensAt + halt + 2;

  test("止まる前の撃墜が止まっているあいだに決まったら、機体も戦力ゲージも爆発も、動き出したコマで変わる", () => {
    const shown = show(burst, { event: { t: "kill", a: 1 }, happensAt: 17, arrivesAt: 26 });
    expect(framesOf(shown, "kill")).toEqual([movesAgainAt]);
    expect(shown.find((s) => s.isDead)!.frame).toBe(movesAgainAt);
    expect(shown.find((s) => s.gauge < shown[0]!.gauge)!.frame).toBe(movesAgainAt);
  });

  test("止まる前の命中が止まっているあいだに届いたら、動き出したコマで見せる", () => {
    expect(
      framesOf(show(burst, { event: { t: "hit", a: 1 }, happensAt: 19, arrivesAt: 60 }), "hit"),
    ).toEqual([movesAgainAt]);
  });

  test("格闘の風切りが遅れて届いたら、当たり始めるまでに残っている、試合が動くコマ数を渡す", () => {
    const heard = (shown: Shown[]): { frame: number; landsIn: number }[] =>
      shown.flatMap(({ frame, events }) =>
        events.filter((e) => e.t === "swing").map((e) => ({ frame, landsIn: e.v })),
      );
    const landsAt = swing.happensAt + 1 + swing.event.v!;
    expect(heard(show(swing))).toEqual([
      { frame: swing.arrivesAt, landsIn: landsAt - swing.arrivesAt },
    ]);
    expect(heard(show(burst, swing))).toEqual([
      { frame: movesAgainAt, landsIn: landsAt + halt - movesAgainAt },
    ]);
  });

  test("止まっているあいだのロックの切り替えは、その場で伝わる", () => {
    expect(
      framesOf(
        show(burst, { event: { t: "search", a: 0 }, happensAt: 30, arrivesAt: 31 }),
        "search",
      ),
    ).toEqual([31]);
  });

  test("ほかの人の覚醒が先だったと後から分かったら、その合図を届いたコマで見せる", () => {
    expect(
      framesOf(
        show(
          { ...burst, happensAt: 23, arrivesAt: 24 },
          { ...burst, event: { t: "burst", a: 1 }, arrivesAt: 27 },
        ),
        "burst",
      ),
    ).toEqual([24, 27]);
  });
});

describe("画面の更新と試合の時計", () => {
  const draw = (
    hz: number,
    jitterMs: number,
    seconds: number,
  ): { steps: number[]; offBy: number[] } => {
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
