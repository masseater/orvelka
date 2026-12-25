import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { massive } from "#/effects/index.ts";
import { shotsOf, worstOf } from "#/sim/index.ts";
import { CARDS, STAGES, SYSTEM } from "#/tuning/index.ts";
import { BLIPS } from "./blips.ts";
import { GUNS, giant, isSound, sprung } from "./guns.ts";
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
const arms = new Set(
  [...CARDS.values()].flatMap(({ id, def }) =>
    [...shotsOf(def), ...("barrier" in def && def.barrier?.split ? [def.barrier.split] : [])].map(
      (s) => armOf(id, s.look),
    ),
  ),
);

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
    expect(Object.keys(GUNS).filter((arm) => !arms.has(arm))).toEqual([]);
  });
  it("当たった音は、光線、連射、刃、打撃で分かれる", () => {
    const kinds = new Set([...CARDS.values()].map(({ id, def }) => impactOf(id, 0, worstOf(def))));
    expect([...kinds].toSorted()).toEqual(["bash", "chip", "cut", "hit", "scorch", "snare"]);
  });
  it("太い照射と、機体ほどの岩には、大きさの違いが分かる別の音がある", () => {
    const big = new Map(
      [...CARDS.values()].flatMap(({ id, def }) =>
        shotsOf(def).flatMap((s) =>
          giant(s) ? [[`${id}|${s.look}|${s.radius}`, giant(s)] as const] : [],
        ),
      ),
    );
    expect(new Set(big.values())).toEqual(new Set(["unleash", "boulder"]));
    const beams = [...CARDS.values()].flatMap(({ def }) =>
      shotsOf(def).filter((s) => s.look === "laser"),
    );
    expect(new Set(beams.map((s) => giant(s) === "unleash"))).toEqual(new Set([true, false]));
    expect(beams.map((s) => giant(s) === "unleash")).toEqual(beams.map(massive));
  });
  it("壊れる障害物には、どれも材質の音がある(無ければ src/audio/rubble.ts の STUFF に行を足す)", () => {
    expect(
      new Set(STAGES.flatMap((s) => s.solids.filter((q) => "hp" in q && q.hp).map((q) => q.tag))),
    ).toEqual(new Set(Object.keys(STUFF)));
  });
  it("待たせておいた物が飛び出す弾と、置いた砲が撃つ弾を分ける", () => {
    const placed = [...CARDS.values()].flatMap(({ def }) => shotsOf(def).filter((s) => s.child));
    const leaping = placed.filter((s) => sprung(s.child!));
    expect(leaping).toEqual(placed.filter((s) => s.relay || s.wary));
    expect([leaping.length > 0, leaping.length < placed.length]).toEqual([true, true]);
  });
});
