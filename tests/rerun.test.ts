import { describe, expect, test } from "vitest";
import { DRILLS, Drill } from "../src/app/drill.ts";
import type { TrainingOptions } from "../src/app/dummy.ts";
import type { LogEntry, Turn } from "../src/app/logbook.ts";
import { rerun, restart } from "../src/app/rerun.ts";
import { Training } from "../src/app/training.ts";
import { packWords } from "../src/app/words.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { type MatchSetup, type World, createWorld } from "../src/sim/state.ts";
import { hashWorld, stepWorld } from "../src/sim/world.ts";
import { setupOf } from "./drive.ts";
import { Masher } from "./masher.ts";

type Log = Parameters<typeof rerun>[0];
const logOf = (setup: MatchSetup, tracks: number[][], w: World, more: Partial<LogEntry>): Log => ({
  name: "", at: 0, setup, words: packWords(tracks), frames: tracks[0]!.length, hash: hashWorld(w), winner: w.winner, seat: 0, rev: 0, kept: false, ...more,
});
function ending(log: Log): { hash: number; steps: number } {
  let [hash, steps] = [0, 0];
  for (const w of rerun(log)) {
    hash = hashWorld(w);
    steps++;
  }
  return { hash, steps };
}

function trained(frames: number, resets: readonly number[], changes: Record<number, Partial<TrainingOptions>>): Log {
  const setup: MatchSetup = { stage: 1, seed: 4, training: true, slots: [{ machine: 5, burst: 0 }, null, { machine: 2, burst: 1 }, null] };
  const w = createWorld(setup);
  const training = new Training(0, 2);
  const human = new Masher(9);
  const tracks: number[][] = [[], [], [], []];
  const turns: Turn[] = [{ at: 0, options: { ...training.options } }];
  for (let i = 0; i < frames; i++) {
    if (resets.includes(i)) {
      restart(w);
      training.rewind();
      turns.push({ at: i, reset: true });
    }
    if (changes[i]) {
      Object.assign(training.options, changes[i]);
      turns.push({ at: i, options: { ...training.options } });
    }
    const [a, b] = training.pads(w, human.next());
    const words = [a, NEUTRAL, b, NEUTRAL];
    words.forEach((v, n) => tracks[n]!.push(v));
    stepWorld(w, words);
    training.after(w);
  }
  return logOf(setup, tracks, w, { mode: "training", turns });
}

describe("対戦ログの再計算", () => {
  test("試合は、記録した入力だけで同じ結果になる", () => {
    const setup = setupOf(3);
    const w = createWorld(setup);
    const hands = [1, 2, 3, 4].map((s) => new Masher(s));
    const tracks: number[][] = [[], [], [], []];
    for (let i = 0; i < 1500; i++) {
      const words = hands.map((h) => h.next());
      words.forEach((v, n) => tracks[n]!.push(v));
      stepWorld(w, words);
    }
    const log = logOf(setup, tracks, w, { mode: "tag" });
    expect(ending(log)).toEqual({ hash: log.hash, steps: 1500 });
  });
  test("トレーニングは、位置を戻しても、相手と耐久の設定を変えても、同じ結果になる", () => {
    const log = trained(2400, [700, 701, 1500], { 300: { dummy: "shoot" }, 900: { heal: false, dummy: "cpu" }, 1800: { ex: true, dummy: "melee" } });
    expect(ending(log)).toEqual({ hash: log.hash, steps: 2400 });
    expect(ending({ ...log, turns: [] }).hash).not.toBe(log.hash);
  });
  test("ケイコは、立ち位置の戻りも含めて同じ結果になる", () => {
    for (const spec of DRILLS) {
      const setup: MatchSetup = { stage: 0, seed: 11, training: true, slots: spec.slots.map((m) => (m === null ? null : { machine: m, burst: 0 })) };
      const w = createWorld(setup);
      const lesson = new Drill(spec, () => "");
      const human = new Masher(21);
      const tracks: number[][] = [[], [], [], []];
      const turns: Turn[] = [];
      lesson.place(w);
      for (let i = 0; i < 900; i++) {
        if (i === 400) {
          restart(w);
          lesson.place(w);
          turns.push({ at: i, reset: true });
        }
        const words = [human.next(), NEUTRAL, NEUTRAL, NEUTRAL];
        lesson.words(w, words);
        words.forEach((v, n) => tracks[n]!.push(v));
        lesson.before(w);
        stepWorld(w, words);
        lesson.after(w);
      }
      const log = logOf(setup, tracks, w, { mode: "drill", drill: spec.id, turns });
      expect(ending(log), spec.id).toEqual({ hash: log.hash, steps: 900 });
    }
  });
});
