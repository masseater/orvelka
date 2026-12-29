import { describe, expect, test } from "vite-plus/test";
import { STAGES } from "#/tuning/index.ts";
import { phasesOf } from "./bout.ts";
import { clipsForMachine } from "./clips.ts";

const at = { machine: 0, foe: 1, stage: 0, field: STAGES[0]! };
const traced = (id: string) => {
  const clip = clipsForMachine(0).find((c) => c.id === id)!;
  return { clip, rows: phasesOf(at, clip, false) };
};

describe("硬直の帯", () => {
  test("動きの全コマを自分と相手の2段で返す", () => {
    const { clip, rows } = traced("check.staggerJump");
    expect(rows.map((r) => r.length)).toEqual([clip.total, clip.total]);
  });

  test("被弾の検査では、当たったコマからのけぞりになる", () => {
    const { clip, rows } = traced("check.staggerJump");
    expect(rows[0].findIndex((c) => c.phase === "hurt")).toBe(clip.strikeAt);
    expect(rows[1].some((c) => c.phase === "hurt")).toBe(false);
  });

  test("演出には帯が無い", () => {
    expect(traced("show.enter").rows).toEqual([[], []]);
  });
});
