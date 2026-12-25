import { describe, expect, test } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { NEUTRAL, bySlot, type Fighter } from "#/sim/index.ts";
import { CPU, MACHINES, SYSTEM } from "#/tuning/index.ts";
import { parse, rig } from "./drive.ts";

const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));
const STARTS = ["5B*3", "6B*3", "8B*3"].map(parse);
const SLASHES = parse("5B*3 5*9 5B*3 5*9 5B*3 5*9 5B*3 5*40");
const [ME, MATE, FOE, OTHER] = [0, 1, 2, 3] as const;
const QUICK = 35;

type Cast = Record<"me" | "mate" | "foe" | "other", Fighter>;
type Staging = (cast: Cast, f: number) => number;

const aimsAt =
  (slot: number): Staging =>
  ({ me, mate, other }) => {
    Object.assign(other, { x: me.x + 100, z: me.z + 66, y: 0, target: slot });
    Object.assign(mate, { x: me.x - 180, z: me.z + 60 });
    return NEUTRAL;
  };
const aimsAtMeOutOfBoost: Staging = (cast, f) => {
  cast.me.boost = 0;
  if (!f) Object.assign(cast.foe, { downValue: 3.2, correction: 0.5, sinceHurt: 0 });
  return aimsAt(ME)(cast, f);
};
const slashesMate: Staging = ({ mate, other }, f) => {
  if (!f) {
    Object.assign(mate, { x: 70, z: 40 });
    Object.assign(other, { x: 88, z: 46, target: MATE, yaw: Math.atan2(-18, -6) });
  }
  return SLASHES[f % SLASHES.length]!;
};

function framesToFell(cast: number[], start: number[], seed: number, staging: Staging): number {
  const { w, step } = rig(cast, { dist: 22, training: true });
  const [me, mate, foe, other] = [ME, MATE, FOE, OTHER].map((slot) => bySlot(w, slot)!);
  const mind = new Cpu(ME, CPU.levels.length - 1, seed);
  let struckAt: number | undefined;
  for (let f = 0; f < 260; f++) {
    const others = staging({ me: me!, mate: mate!, foe: foe!, other: other! }, f);
    const word = mind.think(w);
    step([struckAt === undefined ? (start[f] ?? NEUTRAL) : word, NEUTRAL, NEUTRAL, others]);
    if (w.events.some((e) => e.t === "hit" && e.a === FOE && e.b === ME)) struckAt ??= f;
    if (struckAt !== undefined && foe!.downValue >= SYSTEM.damage.downLimit) return f - struckAt;
  }
  return Infinity;
}

const shareFelledQuickly = (staging: Staging): number => {
  const frames = CREW.flatMap((machine, i) =>
    STARTS.flatMap((start) =>
      [1, 2].map((seed) => {
        const [mate, foe] = [i + 3, i + 5].map((k) => CREW[k % CREW.length]!);
        return framesToFell([machine, mate!, foe!, CREW[0]!], start, seed, staging);
      }),
    ),
  );
  return frames.filter((n) => n <= QUICK).length / frames.length;
};

describe("もう1機を見ながら格闘をつなぐCPU", () => {
  test.each([
    ["自分が狙われている", aimsAt(ME)],
    ["近くの相方が斬られている", slashesMate],
  ])("%sあいだは、手早く強制ダウンを取って締める", (_, staging) => {
    expect(shareFelledQuickly(staging)).toBeGreaterThan(0.35);
  });

  test("ブーストが切れていても、あと一撃で倒れる相手は倒しきる", () => {
    expect(shareFelledQuickly(aimsAtMeOutOfBoost)).toBeGreaterThan(0.75);
  });

  test("自分も相方も襲われていなければ、長くつなぐ", () => {
    expect(shareFelledQuickly(aimsAt(MATE))).toBeLessThan(0.15);
  });
});
