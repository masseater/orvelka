import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { massive } from "#/effects/index.ts";
import { shotsOf, worstOf } from "#/sim/index.ts";
import { inRow, parse, rig, struck } from "#/trials/index.ts";
import {
  CARDS,
  HIT_KINDS,
  STAGES,
  SYSTEM,
  isMelee,
  machineIndex,
  type HitKind,
} from "#/tuning/index.ts";
import { Ails, slammed } from "./ails.ts";
import { BLIPS } from "./blips.ts";
import { GUNS, barrel, giant, isFlash, isSound, pitchInRow, sprung } from "./guns.ts";
import { armOf, impactOf } from "./impact.ts";
import { SIDES, TUNES } from "./music.ts";
import { SOUNDS } from "./names.ts";
import { STUFF } from "./rubble.ts";

interface Sheet {
  sounds: Record<string, [number, number, number?][]>;
  halls: number[][];
}
const sheet = (name: string): Sheet =>
  JSON.parse(
    readFileSync(new URL(`../../public/audio/${name}.json`, import.meta.url), "utf8"),
  ) as Sheet;
const cues = sheet("cues").sounds;
const fight = sheet("sfx").sounds;
const more = sheet("more").sounds;
const fired = [...CARDS.values()].flatMap(({ id, def }) =>
  [...shotsOf(def), ...(isMelee(def) || !def.barrier?.split ? [] : [def.barrier.split])].map(
    ({ look }) => [id, look] as const,
  ),
);
const arms = new Set(fired.map(([id, look]) => armOf(id, look)));

function suffered(hit: HitKind, times = 1, gap = 0, y = 0): { cries: string[]; falls: boolean[] } {
  const r = rig([0, null, 0, null]);
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters.find((f) => f.team !== r.w.fighters[0]!.team)!];
  const ails = new Ails();
  const [cries, falls] = [[] as string[], [] as boolean[]];
  for (let i = 0; i < 240; i++) {
    if (i % Math.max(1, gap) === 0 && i < times * Math.max(1, gap))
      struck(r.w, me, foe, hit, 0, 1, true, i ? 0 : y);
    cries.push(...ails.hear(r.w, me).map((c) => c.name));
    r.step(r.w.fighters.map(() => parse("5")[0]!));
    for (const e of r.w.events) if (e.t === "down" && e.a === me.slot) falls.push(slammed(me));
  }
  return { cries, falls };
}

describe("音", () => {
  it("どのステージにも戦闘の曲が2つあり、繰り返しとサビと試合の始まりの位置を持つ", () => {
    const score = JSON.parse(
      readFileSync(new URL("../../public/audio/music.json", import.meta.url), "utf8"),
    ) as Record<string, { loop: number[] | null; hot: number[] | null; enter: number | null }>;
    expect(Object.keys(SIDES)).toEqual(["battle0", "battle1", "battle2"]);
    expect(Object.values(SIDES).flat().toSorted()).toEqual(Object.keys(TUNES).toSorted());
    for (const name of Object.values(SIDES).flat()) {
      expect(score[name], name).toMatchObject({
        loop: [expect.any(Number), expect.any(Number)],
        hot: [expect.any(Number), expect.any(Number)],
        enter: expect.any(Number),
      });
      expect(existsSync(new URL(`../../public/audio/${name}.mp3`, import.meta.url)), name).toBe(
        true,
      );
    }
  });
  it("画面の音は、先に届く小さい束に全部ある", () => {
    expect(Object.values(BLIPS).filter((name) => !cues[name])).toEqual([]);
    expect(cues.count!.length).toBeGreaterThan(1);
  });
  it("名前の表と、3つの束の中身が合っている", () => {
    expect(new Set([...Object.keys(cues), ...Object.keys(fight), ...Object.keys(more)])).toEqual(
      new Set(SOUNDS),
    );
    expect(Object.keys(more).filter((name) => fight[name])).toEqual([]);
    expect(sheet("sfx").halls.length).toBeGreaterThan(0);
  });
  it("風切りの音には、刃が当たる瞬間に合わせる山の時刻が入っていて、山までの立ち上がりが、知らせの出る早さに収まる", () => {
    for (const name of ["swing", "heave"])
      for (const [, dur, crest] of fight[name]!) {
        expect(crest, name).toBeGreaterThan(0.1);
        expect(crest, name).toBeLessThan(Math.min(dur, SYSTEM.melee.swing.warn / 60 + 0.02));
      }
  });
  it("どの武装の弾にも、撃つ音がある(無ければ src/audio/guns.ts の GUNS に近い音の行を足し、音の担当へ伝える)", () => {
    expect(
      [...arms].filter(
        (arm) => !arm.endsWith("|laser") && !GUNS[arm] && !isSound(arm.split("|")[1]!),
      ),
    ).toEqual([]);
  });
  it("撃つ音の表に、もう無い武装が残っていない", () => {
    const moves = new Set(fired.map((arm) => arm.join("|")));
    expect(Object.keys(GUNS).filter((arm) => !arms.has(arm) && !moves.has(arm))).toEqual([]);
  });
  it("当たった音は、光線、連射、刃、打撃で分かれる", () => {
    const kinds = new Set([...CARDS.values()].map(({ id, def }) => impactOf(id, 0, worstOf(def))));
    expect([...kinds].toSorted()).toEqual(["bash", "chip", "cut", "hit", "scorch"]);
  });
  it("太い照射には、大きさの違いが分かる別の音がある", () => {
    const big = new Map(
      [...CARDS.values()].flatMap(({ id, def }) =>
        shotsOf(def).flatMap((s) =>
          giant(s) ? [[`${id}|${s.look}|${s.radius}`, giant(s)] as const] : [],
        ),
      ),
    );
    expect(new Set(big.values())).toEqual(new Set(["unleash"]));
    const beams = [...CARDS.values()].flatMap(({ def }) =>
      shotsOf(def).filter((s) => s.look === "laser"),
    );
    expect(new Set(beams.map((s) => giant(s) === "unleash"))).toEqual(new Set([true, false]));
    expect(beams.map((s) => giant(s) === "unleash")).toEqual(beams.map(massive));
  });
  it("1回の音だけで済ませる照射は、光が消えるころに音も終わる(照射を長くしたら、音の担当へ伝える)", () => {
    const flashes = [...CARDS.values()].flatMap(({ id, def }) =>
      shotsOf(def)
        .filter((s) => isFlash(id, s))
        .map((s) => ({ id, life: s.life / 60, name: barrel(id, s.look, s) })),
    );
    expect(flashes.map((f) => f.id)).toEqual(["fresnel.main"]);
    for (const { life, name } of flashes)
      for (const [, seconds] of (more[name] ?? fight[name])!) {
        expect(seconds).toBeGreaterThan(life);
        expect(seconds).toBeLessThan(life + 0.25);
      }
  });

  it("続けて撃てる主射は、2発目、3発目と音が高くなり、撃ち直すと元の高さに戻る", () => {
    const undo = inRow("halyard.main", 3);
    const r = rig([machineIndex("halyard"), null, 0, null]);
    const me = r.w.fighters[0]!;
    const words = parse("5*20 5A 5*14 5A 5*14 5A 5*90 5A 5*40");
    const pitches = words.flatMap((word) => {
      r.step(r.w.fighters.map((f) => (f === me ? word : parse("5")[0]!)));
      return r.w.events
        .filter((e) => e.t === "shoot" && e.a === me.slot)
        .map((e) => +pitchInRow(me, e.s.split("|")[0]!).toFixed(2));
    });
    undo();
    expect(pitches).toEqual([1, 1.08, 1.17, 1]);
  });

  it("壊れる障害物には、どれも材質の音がある(無ければ src/audio/rubble.ts の STUFF に行を足す)", () => {
    expect(
      new Set(STAGES.flatMap((s) => s.solids.filter((q) => "hp" in q && q.hp).map((q) => q.tag))),
    ).toEqual(new Set(Object.keys(STUFF)));
  });
  it("しびれ、炎上、引き寄せは、なったときに1回だけ鳴り、当て直しが続いても重ならない", () => {
    expect(
      Object.fromEntries(
        (
          ["stagger", "midStagger", "heavyStagger", "kneel", "stun", "hardStun", "burn"] as const
        ).map((k) => [k, suffered(k).cries.filter((name) => name !== "heave")]),
      ),
    ).toEqual({
      stagger: [],
      midStagger: [],
      heavyStagger: [],
      kneel: ["kneel"],
      stun: ["shock"],
      hardStun: ["shock"],
      burn: ["kindle", "blaze"],
    });
    expect(suffered("stun", 20, 6).cries).toEqual(["shock", "shock", "shock"]);
    expect(suffered("burn", 20, 6).cries).toEqual(["kindle", "blaze"]);
  });
  it("回りながら飛ばされている間だけ、半回転ごとに風を切る", () => {
    const turns = Object.fromEntries(
      HIT_KINDS.map((k) => [
        k,
        suffered(k, 1, 0, 40).cries.filter((name) => name === "heave").length,
      ]),
    );
    expect(Object.keys(turns).filter((k) => turns[k])).toEqual([
      "hardStun",
      "flip",
      "dust",
      "spin",
      "bounce",
    ]);
    expect(turns.flip).toBe(1);
  });
  it("地面へ激突する音は、叩きつけと、はね返る1回目だけに鳴る", () => {
    const falls = Object.fromEntries(HIT_KINDS.map((k) => [k, suffered(k, 1, 0, 40).falls]));
    expect(falls.slam).toEqual([true]);
    expect(falls.bounce).toEqual([true, false]);
    expect(
      Object.entries(falls).filter(([k, v]) => k !== "slam" && k !== "bounce" && v.includes(true)),
    ).toEqual([]);
  });
  it("待たせておいた物が飛び出す弾と、置いた砲が撃つ弾を分ける", () => {
    const placed = [...CARDS.values()].flatMap(({ def }) => shotsOf(def).filter((s) => s.child));
    const leaping = placed.filter((s) => sprung(s.child!));
    expect(leaping).toEqual(placed.filter((s) => s.relay || s.wary));
    expect([leaping.length > 0, leaping.length < placed.length]).toEqual([true, true]);
  });
});
