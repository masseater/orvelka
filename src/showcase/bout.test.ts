import { describe, expect, test } from "vite-plus/test";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { phasesOf } from "./bout.ts";
import { clipsForMachine } from "./clips.ts";

const at = { machine: 0, foe: 1, stage: 0, field: STAGES[0]! };
const traced = (id: string, machine = 0) => {
  const clip = clipsForMachine(machine).find((c) => c.id === id)!;
  return { clip, rows: phasesOf({ ...at, machine }, clip, false) };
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

  test.each(["check.pass.back", "check.pass.again"])("%s では、全機のBD格が相手に当たる", (id) => {
    const missed = MACHINES.filter(
      (_, machine) => !traced(id, machine).rows[1].some((c) => c.phase === "hurt"),
    );
    expect(missed.map((m) => m.id)).toEqual([]);
  });

  test("演出には帯が無い", () => {
    expect(traced("show.enter").rows).toEqual([[], []]);
  });
});
