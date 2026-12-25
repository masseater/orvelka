import { beforeAll, describe, expect, it } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { ST, bySlot, createWorld, stepWorld, type MatchSetup } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Director } from "./director.ts";

interface Shot {
  slot: number;
  long: number;
  mourned: boolean;
}

interface Film {
  shots: Shot[];
  dealt: number;
  shown: number;
  kills: number;
  killsShown: number;
  frames: number;
  empty: number;
  ends: { shown: number; winner: number; killer: number | undefined };
}

function film(setup: MatchSetup): Film {
  const w = createWorld(setup);
  const minds = w.fighters.map((f) => new Cpu(f.slot, 4, setup.seed));
  const tape: number[][] = [];
  const director = new Director(
    0,
    w,
    (far) =>
      (tape[far.frame] = [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(far) ?? 5)),
  );
  const r: Film = {
    shots: [{ slot: 0, long: 0, mourned: false }],
    dealt: 0,
    shown: 0,
    kills: 0,
    killsShown: 0,
    frames: 0,
    empty: 0,
    ends: { shown: 0, winner: 2, killer: undefined },
  };
  while (!w.over) {
    stepWorld(w, tape[w.frame]!);
    director.scout(w);
    const slot = director.follow(w);
    const last = r.shots.at(-1)!;
    if (slot !== last.slot && !w.over) r.shots.push({ slot, long: 0, mourned: false });
    const dead = bySlot(w, slot)!.state === ST.dead;
    r.shots.at(-1)!.long++;
    r.shots.at(-1)!.mourned ||= dead;
    r.frames++;
    if (dead) r.empty++;
    for (const e of w.events) {
      if (e.t === "hit") {
        r.dealt += e.v;
        if (e.b === slot) r.shown += e.v;
      }
      if (e.t !== "kill") continue;
      r.kills++;
      if (e.b === slot) r.killsShown++;
      r.ends.killer = e.b;
    }
  }
  r.ends = { ...r.ends, shown: bySlot(w, director.follow(w))!.team, winner: w.winner };
  return r;
}

const films: Film[] = [];
beforeAll(() => {
  for (let n = 0; n < 6; n++)
    films.push(
      film({
        stage: n % 3,
        seed: 40 + n,
        slots: [0, 1, 2, 3].map((i) => ({
          machine: (n * 3 + i * 5) % MACHINES.length,
          burst: (i % 4) as 0,
        })),
      }),
    );
}, 120000);
const sum = (of: (f: Film) => number): number => films.reduce((n, f) => n + of(f), 0);

describe("おまかせの視点", () => {
  it("攻めが当たるところと撃墜を、たいてい撃った側から映す", () => {
    expect(sum((f) => f.shown) / sum((f) => f.dealt)).toBeGreaterThan(0.48);
    expect(sum((f) => f.killsShown) / sum((f) => f.kills)).toBeGreaterThan(0.75);
  });

  it("映している機体が落ちたときと決着のとき以外は、3秒たつまで替えない", () => {
    for (const { shots } of films)
      for (const s of shots.slice(0, -1))
        expect(s.mourned || s.long >= 175, `${s.long}コマで替わった`).toBe(true);
    expect(sum((f) => f.shots.length) / (sum((f) => f.frames) / 3600)).toBeLessThan(12);
  });

  it("落ちた機体を映し続けない", () => {
    expect(sum((f) => f.empty) / sum((f) => f.frames)).toBeLessThan(0.02);
  });

  it("決着のあとは、勝った組の機体を映す", () => {
    for (const { ends } of films) if (ends.winner !== 2) expect(ends.shown).toBe(ends.winner);
  });
});
