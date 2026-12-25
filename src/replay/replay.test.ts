import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, test } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import {
  ST,
  alive,
  cloneWorld,
  createWorld,
  groundAt,
  hashWorld,
  meleeOf,
  stepWorld,
  type MatchSetup,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { Masher, close, ready, setupOf } from "#/trials/index.ts";
import { CARDS, CMD, MACHINES, machineIndex, type Stage } from "#/tuning/index.ts";
import { packWords, unpackWords } from "./words.ts";

const SEATS = [0, 1, 2, 3];
const CORNERED = 1500;

function record(setup: MatchSetup): { tracks: number[][]; hashes: number[]; end: World } {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, 4, setup.seed));
  const tracks: number[][] = [[], [], [], []];
  const hashes: number[] = [];
  while (!w.over) {
    const words = minds.map((m) => m.think(w));
    words.forEach((v, i) => tracks[i]!.push(v));
    stepWorld(w, words);
    hashes.push(hashWorld(w));
  }
  return { tracks, hashes, end: w };
}

const RING = [-40, -30, -20, -10, 0, 10, 20, 30, 40];
function clearing(stage: Stage): { x: number; z: number } {
  for (let r = 0; r < 300; r += 10) {
    for (const [x, z] of [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
      [r, r],
      [-r, r],
      [r, -r],
      [-r, -r],
    ] as const) {
      const heights = RING.flatMap((a) => RING.map((b) => groundAt(stage, x + a, z + b, 99)));
      if (Math.max(...heights) - Math.min(...heights) < 5) return { x, z };
    }
  }
  throw new Error("開けた場所がない");
}

const FIXED = new Set(["spec", "action", "grip", "stage", "setup", "events"]);
function* parts(v: object): Generator<object> {
  yield v;
  for (const [k, x] of Object.entries(v))
    if (x && typeof x === "object" && !FIXED.has(k)) yield* parts(x as object);
}

describe("再生", () => {
  test.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "試合%iは、保存した入力の再生で毎フレーム最後まで一致する",
    (seed) => {
      const a = record(setupOf(seed));
      const words = unpackWords(packWords(a.tracks));
      const w = createWorld(setupOf(seed));
      const wrong = a.hashes.flatMap((h, i) => {
        stepWorld(
          w,
          words.map((t) => t[i]!),
        );
        return hashWorld(w) === h ? [] : [i];
      });
      expect(wrong).toEqual([]);
      expect(w.over).toBeGreaterThan(0);
      expect(w.winner).toBe(a.end.winner);
    },
  );
});

describe("巻き戻し", () => {
  test.each([31, 32, 33])(
    "試合%iは、違う入力で20コマ進めては戻しても、CPU ごと元の結果に戻る",
    (seed) => {
      const a = record(setupOf(seed));
      const guess = new Masher(seed);
      let w = createWorld(setupOf(seed));
      let minds = w.fighters.map((f) => new Cpu(f.slot, 4, seed));
      const wrong: number[] = [];
      a.hashes.forEach((h, i) => {
        if (i % 12 === 0) {
          const kept = { w: cloneWorld(w), minds: minds.map((m) => m.clone()) };
          for (let n = 0; n < 20; n++)
            stepWorld(
              w,
              minds.map((m, s) => (s === 0 ? guess.next() : m.think(w))),
            );
          w = kept.w;
          minds = kept.minds;
        }
        stepWorld(
          w,
          minds.map((m) => m.think(w)),
        );
        if (hashWorld(w) !== h) wrong.push(i);
      });
      expect(wrong).toEqual([]);
    },
  );

  const moves = new Set<string>();
  const events = new Set<SimEvent["t"]>();
  const units = new Set<string>();
  const kinds = new Set<string>();
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s を入れた4機がでたらめに操作しても、どのコマの写しも元と同じ結果になる",
    (_, machine) => {
      const w = createWorld({
        stage: machine % 3,
        seed: machine,
        slots: SEATS.map((s) => ({
          machine: s === 2 ? machine : (machine + s * 5) % MACHINES.length,
          burst: ((machine + s) % 4) as 0 | 1 | 2 | 3,
        })),
        frames: 1e6,
      });
      w.fighters.forEach((f, i) => Object.assign(f, { x: i * 14 - 20, z: f.team ? -24 : 24 }));
      const spot = clearing(w.stage);
      const hands = SEATS.map((s) => new Masher(machine * 4 + s + 1));
      const own = [...CARDS.values()].filter(
        (c) => c.machine === machine && c.weapon !== "counter",
      );
      const wrong: number[] = [];
      let shared = 0;
      for (let i = 0; i < 90 * 3 * (own.length + 5); i++) {
        if (i % 700 === 0) for (const f of w.fighters) f.ex = 100;
        const beat = (i / 90) % (own.length + 5);
        if (i % 90 === 0 && beat < own.length + 4) {
          w.fighters
            .filter((f) => f.slot === 0 || alive(f))
            .forEach((f) =>
              Object.assign(f, {
                x: spot.x + (f.slot % 2 ? 90 : 0),
                z: spot.z + (f.team ? -11 : 11),
                y: 0,
                state: ST.ground,
                action: null,
                meleeKey: "",
                invincibleLeft: 0,
                yellowLock: 0,
                hitstop: 0,
                hp: f.slot === 3 ? 40 : f.hpMax,
                grounded: 1,
              }),
            );
          if (beat < own.length) {
            hands[0]!.put(`5 ${ready(w.fighters[0]!, own[beat]!)} 5*30`);
            if (close(own[beat]!) || own[beat]!.fly) {
              w.shots = [];
              for (const h of hands.slice(1)) h.put("5*60");
              for (const f of w.fighters) f.input.cmd = CMD.none;
            }
          } else if (beat === own.length + 3) {
            hands[0]!.put("5 5A 5*80");
            w.fighters[0]!.ammo.fill(0);
          } else {
            hands[0]!.put(beat === own.length + 2 ? "5*9 5B 5*30" : "5*3 5Z 5*60");
            hands[2]!.put(beat === own.length ? "5 5A 5*30" : "5*9 5B 5*30");
            w.fighters[0]!.ammo.fill(1);
          }
        }
        const frail = w.fighters.find((f) => f.slot === 3)!;
        const holds = MACHINES[frail.machine]!.rally !== undefined && !frail.rallied;
        w.gauge = holds ? [6000, CORNERED] : [CORNERED, 6000];
        const words = hands.map((h) => h.next());
        const copy = cloneWorld(w);
        if (i % 20 === 0) {
          const held = new Set(parts(w));
          for (const p of parts(copy)) if (held.has(p)) shared++;
        }
        stepWorld(w, words);
        stepWorld(copy, words);
        if (
          hashWorld(copy) !== hashWorld(w) ||
          JSON.stringify(copy.events) !== JSON.stringify(w.events)
        )
          wrong.push(i);
        for (const e of w.events) events.add(e.t);
        for (const q of w.assists) units.add(`${q.source}|${q.spec.unit}`);
        for (const s of w.shots) kinds.add(s.spec.kind);
        for (const f of w.fighters)
          if (f.action || f.meleeKey) moves.add((f.action ?? meleeOf(f)!).id);
      }
      expect(wrong).toEqual([]);
      expect(shared).toBe(0);
    },
  );
  test("でたらめな操作で、全機体の全武装、全アシスト、全部の出来事を通った", () => {
    expect([...CARDS.keys()].filter((id) => !moves.has(id))).toEqual([]);
    const calls = [...CARDS.values()].flatMap((c) =>
      "assist" in c.def && c.def.assist ? c.def.assist.map((q) => `${c.id}|${q.unit}`) : [],
    );
    expect(calls.filter((k) => !units.has(k))).toEqual([]);
    const code = readdirSync("src/sim", { encoding: "utf8", recursive: true }).filter(
      (n) => n.endsWith(".ts") && !n.endsWith(".test.ts"),
    );
    const emitted = code.flatMap((f) =>
      [...readFileSync(`src/sim/${f}`, "utf8").matchAll(/emit\(w, "(\w+)"/g)].map((m) => m[1]!),
    );
    expect(
      [...new Set(emitted)].filter((t) => !events.has(t as SimEvent["t"]) && t !== "over"),
    ).toEqual([]);
  });
  test("状態のどの数が変わっても、照合の値が変わる", () => {
    const crew = ["kedge", "halyard", "semaphore", "cutwater"].map((id) => ({
      machine: machineIndex(id),
      burst: 0 as const,
    }));
    const w = createWorld({ stage: 1, seed: 40, slots: crew });
    w.fighters.forEach((f, i) => Object.assign(f, { x: i * 14 - 20, z: f.team ? -24 : 24 }));
    const hands = SEATS.map((s) => new Masher(s + 90));
    while (!w.assists.length || w.shots.length < 4)
      stepWorld(
        w,
        hands.map((h) => h.next()),
      );
    const base = hashWorld(w);
    const silent: string[] = [];
    for (const p of parts(w)) {
      const o = p as Record<string, unknown>;
      for (const [k, v] of Object.entries(o)) {
        if (typeof v !== "number") continue;
        o[k] = v + 1;
        if (hashWorld(w) === base) silent.push(k);
        o[k] = v;
      }
    }
    expect(silent).toEqual([]);
  });
});
