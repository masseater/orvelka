import { describe, expect, it } from "vite-plus/test";
import { playMatch } from "#/ai/index.ts";
import { Load } from "#/frames/index.ts";
import { ANY } from "#/net/index.ts";
import {
  UNFINISHED,
  blank,
  bound,
  boutSetup,
  record,
  scoresHtml,
  type Series,
} from "#/records/index.ts";
import { formOf } from "#/sortie/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Endless, fixture } from "./endless.ts";

const form = formOf({});

function run() {
  const written: Series[] = [];
  const endless = new Endless(form, 7, {
    add: async (s) => void written.push(s),
    draw: () => Promise.resolve(),
  });
  const show = (frames: number, winner?: number): void => {
    const ended = winner === undefined ? null : { frames, winner };
    endless.write({ cfg: endless.next, world: { frame: frames }, ended, frames: null });
  };
  return { endless, written, show };
}

describe("無限CPU戦", () => {
  it("組み合わせは種だけで決まり、ランダムの4機は重ならず、決めた機体とステージと強さはそのまま使う", () => {
    const crews = Array.from({ length: 200 }, (_, seed) => fixture(form, seed));
    expect(crews).toEqual(crews.map((_, seed) => fixture(form, seed)));
    for (const { setup, humans } of crews)
      expect([new Set(setup.slots.map((s) => s!.machine)).size, humans.length]).toEqual([4, 0]);
    expect(new Set(crews.flatMap(({ setup }) => setup.slots.map((s) => s!.machine))).size).toBe(
      MACHINES.filter((m) => !m.draft).length,
    );
    expect(new Set(crews.map(({ setup }) => setup.stage)).size).toBe(3);
    const fixed = fixture(
      formOf({ oneA: 3, twoB: 5, site: 1, oneALevel: 5, oneBLevel: 5, twoALevel: 0, twoBLevel: 0 }),
      9,
    );
    expect([
      fixed.setup.slots[0]!.machine,
      fixed.setup.slots[3]!.machine,
      fixed.setup.stage,
      fixed.levels,
    ]).toEqual([3, 5, 1, [5, 5, 0, 0]]);
  });

  it("映した試合を1件ずつ残し、途中の分は勝率に入れず、終わったときに同じ番号で書き直す", () => {
    const { endless, written, show } = run();
    show(600);
    show(3600, 1);
    show(60);
    expect(written.map(({ from, bouts: [b] }) => [from, b![1], b![4], b![5]])).toEqual([
      [0, 7, 600, UNFINISHED],
      [0, 7, 3600, 1],
      [1, 8, 60, UNFINISHED],
    ]);
    expect([endless.score.bouts, endless.score.squads]).toEqual([1, [0, 1]]);
  });

  it("残した1行から同じ試合を計算し直すと、同じ長さと勝ち負けになる", () => {
    const { endless, written, show } = run();
    const { setup, levels } = endless.next;
    const { frames, winner } = playMatch(setup, levels);
    show(frames, winner);
    const [
      {
        bouts: [bout],
        levels: minds,
      },
    ] = JSON.parse(JSON.stringify(written)) as [Series];
    expect(playMatch(boutSetup(bout!), minds)).toMatchObject({
      frames: bout![4],
      winner: bout![5],
    });
  });

  it("別々に流した分は、書き出すときに混ざらない", () => {
    const part = (at: number, from: number, frames: number): Series => ({
      at,
      from,
      mode: "endless",
      rev: 1,
      levels: [4, 4, 4, 4],
      bouts: [[0, 1, [0, 1, 2, 3], [0, 0, 0, 0], frames, 0]],
    });
    expect(
      bound([part(1, 0, 60), part(1, 1, 61), part(2, 0, 62)]).map((s) => [
        s.at,
        s.bouts.map((b) => b[4]),
      ]),
    ).toEqual([
      [1, [60, 61]],
      [2, [62]],
    ]);
  });

  it("勝率は、引き分けを半分の勝ちと数え、戦った機体だけを出す", () => {
    const score = blank();
    for (const winner of [0, 0, 1, 2])
      record(score, [0, 1, [0, 1, 2, 3], [0, 0, 0, 0], 60, winner]);
    expect([score.squads, score.flown.get(0), score.flown.get(3)]).toEqual([
      [2, 1],
      { bouts: 4, wins: 2.5 },
      { bouts: 4, wins: 1.5 },
    ]);
    const html = scoresHtml(score, new Load());
    for (const text of ["4試合", "引き分け 1", MACHINES[3]!.kana, "62.5%", "37.5%"])
      expect(html).toContain(text);
    for (const text of [MACHINES[4]!.kana, "GPU", "カクツキ"]) expect(html).not.toContain(text);
  });

  it("描いた重さは、中央値と、重いほうの1%と、25ms を超えた回数で出し、GPU の時間が取れないブラウザでは CPU だけを出す", () => {
    const load = new Load();
    const said = (): string =>
      scoresHtml(blank(), load)
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
    for (let i = 0; i < 100; i++) {
      load.pass(i % 50 ? 167 : 400);
      load.spend("cpu", i < 98 ? 61 : 94);
    }
    expect([
      load.within("cpu", 0.5),
      load.within("cpu", 0.99),
      load.recent.cpu,
      load.recent.gpu,
    ]).toEqual([6.1, 9.4, 6.1, Number.NaN]);
    expect(load.hitches).toBeCloseTo((2 * 60000) / (98 * 16.7 + 2 * 40), 6);
    for (const text of ["CPU 6.1 ms", "下位1% 9.4ms", "カクツキ 69.9 回"])
      expect(said()).toContain(text);
    expect(said()).not.toContain("GPU");
    load.spend("gpu", 53);
    expect(said()).toContain("GPU 5.3 ms");
  });
});

describe("ランダムの組", () => {
  it("どの機体も同じくらい出る", () => {
    const flown = new Map<number, number>();
    for (let seed = 0; seed < 3000; seed++)
      for (const s of fixture(form, seed).setup.slots)
        flown.set(s!.machine, (flown.get(s!.machine) ?? 0) + 1);
    const even = (3000 * 4) / flown.size;
    for (const n of flown.values()) expect(Math.abs(n - even)).toBeLessThan(even * 0.15);
    expect(form.oneA).toBe(ANY);
  });
});
