import { describe, expect, test } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { playMatch } from "../src/ai/league.ts";
import { BTN, NEUTRAL } from "../src/sim/input.ts";
import { type SimEvent, type World, aimedAt, bySlot, createWorld, isReacting } from "../src/sim/state.ts";
import { cloneWorld, stepWorld } from "../src/sim/world.ts";
import { type BurstId, CPU, machineIndex } from "../src/tuning.ts";
import { setupOf } from "./drive.ts";
import { Masher } from "./masher.ts";

const FACES = BTN.shot | BTN.melee | BTN.jump | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;

describe("CPU", () => {
  test("入力を読まない。押したものが相手の動きに出てから、反応の速さの分だけ遅れて気づく", { timeout: 60000 }, () => {
    const changed = { press: 0, escape: 0 };
    const body = (w: World, slot: number): string => {
      const { x, y, z, yaw, st, sf, boost, hp, mHits, stop } = bySlot(w, slot)!;
      return JSON.stringify([x, y, z, yaw, st, sf, boost, hp, mHits, stop]);
    };
    const step = (w: World, crew: Cpu[], word: number): number[] => {
      const said = crew.map((m) => m.think(w));
      stepWorld(w, [word, ...said]);
      return said;
    };
    const differ = (w: World, minds: Cpu[], words: readonly number[], quick: number, note: string): number => {
      const [a, b] = [cloneWorld(w), cloneWorld(w)];
      const [as, bs] = [minds.map((m) => m.clone()), minds.map((m) => m.clone())];
      const touched = new Set<number>();
      let n = 0;
      for (let k = 0; k < quick + 20 && touched.size < minds.length; k++) {
        for (const { slot } of minds) if (body(a, slot) !== body(b, slot)) touched.add(slot);
        const [p, q] = [step(a, as, words[k] ?? NEUTRAL), step(b, bs, NEUTRAL)];
        minds.forEach(({ slot }, i) => {
          if (touched.has(slot) || p[i] === q[i]) return;
          expect(k, `${note} ${slot}`).toBeGreaterThanOrEqual(quick);
          n++;
        });
      }
      return n;
    };
    CPU.levels.forEach((skill, level) => {
      const quick = Math.min(skill.react[0], skill.track);
      for (const seed of [3, 4, 5, 6]) {
        const w = createWorld(setupOf(seed));
        const hand = new Masher(seed * 31 + level);
        const words = Array.from({ length: 1500 }, () => hand.next());
        const minds = [1, 2, 3].map((slot) => new Cpu(slot, level, seed));
        for (let i = 0; i < 1400 && !w.over; i++) {
          const note = `${skill.name} ${seed} ${i}`;
          if (words[i]! & ~words[Math.max(0, i - 1)]! & (FACES << 4)) changed.press += differ(w, minds, words.slice(i), quick, note);
          const v = bySlot(w, 0)!;
          if (i % 4 === 0 && isReacting(v) && w.fighters.some((f) => f.mHits > 0 && aimedAt(f) === 0)) {
            const caught = cloneWorld(w);
            bySlot(caught, 0)!.ex = 100;
            changed.escape += differ(caught, minds, [BTN.burst << 4], quick, `${note} 覚醒抜け`);
          }
          step(w, minds, words[i]!);
        }
      }
    });
    expect(changed.press).toBeGreaterThan(100);
    expect(changed.escape).toBeGreaterThan(20);
  });
  test("変形して飛び、押し続けて撃ち、巻き切ってから撃ち、水面を跳ねる", { timeout: 60000 }, () => {
    const crew = ["ballast", "skipjack", "outrigger", "capstan"];
    const log: SimEvent[] = [];
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 41 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        log.push(...w.events);
      });
    }
    const count = (t: SimEvent["t"], slot: number, s = "", v = -1): number => log.filter((e) => e.t === t && e.a === slot && e.s.startsWith(s) && (v < 0 || e.v === v)).length;
    crew.forEach((id, slot) => expect(count("morph", slot, "", 1), id).toBeGreaterThan(6));
    expect(count("shoot", 0, "ballast.main") / count("charge", 0, "ballast.main")).toBeGreaterThan(3);
    expect(count("skip", 1)).toBeGreaterThan(2);
    expect(count("charge", 3, "capstan.main.three")).toBeGreaterThan(2);
  });
  test("ブーストが減ると、離れていても、ぴょん格で早く地面へ降りる", { timeout: 60000 }, () => {
    const crew = ["halyard", "cutwater", "harpoon", "ballast"];
    const used = [0, 0, 0, 0];
    let away = 0;
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 61 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        for (const e of w.events) {
          if (e.t !== "charge" || e.s !== `${crew[e.a]}.b`) continue;
          used[e.a]!++;
          const [f, t] = [bySlot(w, e.a)!, bySlot(w, aimedAt(bySlot(w, e.a)!))!];
          if (Math.hypot(f.x - t.x, f.z - t.z) > 60) away++;
        }
      });
    }
    crew.forEach((id, slot) => expect(used[slot], id).toBeGreaterThan(0));
    expect(away).toBeGreaterThan(2);
  });
  test("強いほど勝つ", { timeout: 60000 }, () => {
    let won = 0;
    for (let s = 0; s < 24; s++) {
      const side = s % 2;
      const t = playMatch(setupOf(300 + s), [0, 1, 2, 3].map((i) => (i >> 1 === side ? 4 : 1)));
      if (t.winner === side) won++;
    }
    expect(won).toBeGreaterThan(17);
  });
});
