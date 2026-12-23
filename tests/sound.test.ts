import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLIPS } from "../src/audio/blips.ts";
import { GUNS, isSound } from "../src/audio/guns.ts";
import { armOf, impactOf, shotsOf } from "../src/audio/impact.ts";
import { SOUNDS } from "../src/audio/names.ts";
import { CARDS } from "../src/tuning.ts";

interface Sheet { sounds: Record<string, [number, number][]>; halls: number[][] }
const sheet = (name: string): Sheet => JSON.parse(readFileSync(new URL(`../public/audio/${name}.json`, import.meta.url), "utf8")) as Sheet;
const cues = sheet("cues").sounds;
const fight = sheet("sfx").sounds;
const arms = new Set([...CARDS.values()].flatMap(({ id, def }) => [...shotsOf(def), ...("barrier" in def && def.barrier?.split ? [def.barrier.split] : [])].map((s) => armOf(id, s.look))));

describe("音", () => {
  it("画面の音は、先に届く小さい束に全部ある", () => {
    expect(Object.values(BLIPS).filter((name) => !cues[name])).toEqual([]);
    expect(cues.count!.length).toBeGreaterThan(1);
  });
  it("名前の表と、2つの束の中身が合っている", () => {
    expect(new Set([...Object.keys(cues), ...Object.keys(fight)])).toEqual(new Set(SOUNDS));
  });
  it("どの武装の弾にも、撃つ音がある(無ければ src/audio/guns.ts の GUNS に近い音の行を足し、音の担当へ伝える)", () => {
    expect([...arms].filter((arm) => !arm.endsWith("|laser") && !GUNS[arm] && !isSound(arm.split("|")[1]!))).toEqual([]);
  });
  it("撃つ音の表に、もう無い武装が残っていない", () => {
    expect(Object.keys(GUNS).filter((arm) => !arms.has(arm))).toEqual([]);
  });
  it("当たった音は、光線、連射、刃、打撃で分かれる", () => {
    const kinds = new Set([...CARDS.keys()].map((id) => impactOf(id, 0)));
    expect([...kinds].toSorted()).toEqual(["bash", "chip", "cut", "hit", "scorch"]);
  });
});
