import { describe, expect, it } from "vite-plus/test";
import { playMatch } from "../src/ai/league.ts";
import { Endless, fixture } from "../src/app/endless.ts";
import { ANY, SQUADS, formOf } from "../src/app/form.ts";
import { type Series, blank, bound, record, boutSetup } from "../src/app/series.ts";
import { MACHINES } from "../src/tuning.ts";
import { scorePanel } from "../src/ui/scores.ts";
import { referee } from "./referee.ts";

const form = formOf({});
const settled = (): Promise<void> => new Promise((done) => setTimeout(done));

function run(rule: Parameters<typeof referee>[0], accepts = (): boolean => true) {
  const written: Series[] = [];
  const said: string[] = [];
  const { hire, judge, collapse, orders } = referee(rule);
  const endless = new Endless(form, 7, { add: (s) => Promise.resolve(accepts() && !!written.push(s)) }, { written: () => undefined, broke: (e) => said.push(e.message) }, hire);
  return { endless, written, said, collapse, orders, judge: async (bouts: number) => {
    judge(bouts);
    await settled();
  } };
}

describe("無限CPU戦", () => {
  it("組み合わせは種だけで決まり、ランダムの4機は重ならず、決めた機体とステージと強さはそのまま使う", () => {
    const crews = Array.from({ length: 200 }, (_, seed) => fixture(form, seed));
    expect(crews).toEqual(crews.map((_, seed) => fixture(form, seed)));
    for (const { setup, humans } of crews) expect([new Set(setup.slots.map((s) => s!.machine)).size, humans.length]).toEqual([4, 0]);
    expect(new Set(crews.flatMap(({ setup }) => setup.slots.map((s) => s!.machine))).size).toBe(MACHINES.filter((m) => !m.draft).length);
    expect(new Set(crews.map(({ setup }) => setup.stage)).size).toBe(3);
    const fixed = fixture(formOf({ oneA: 3, twoB: 5, site: 1, mindA: 5, mindB: 0 }), 9);
    expect([fixed.setup.slots[0]!.machine, fixed.setup.slots[3]!.machine, fixed.setup.stage, fixed.levels]).toEqual([3, 5, 1, [5, 5, 0, 0]]);
  });

  it("残した1行から同じ試合を計算し直すと、同じ長さと勝ち負けになる", async () => {
    const { endless, judge, written } = run(({ setup, levels }) => {
      const { frames, winner } = playMatch(setup, levels);
      return [frames, winner];
    });
    await judge(2);
    await endless.close();
    const [{ bouts, levels }] = JSON.parse(JSON.stringify(written)) as [Series];
    expect(bouts).toHaveLength(2);
    for (const b of bouts) expect(playMatch(boutSetup(b), levels)).toMatchObject({ frames: b[4], winner: b[5] });
  });

  it("画面には、次に計算が終わる試合が出る", async () => {
    const { endless, judge, orders } = run(() => [60, 0]);
    expect(endless.now.setup).toEqual(orders[0]!.setup);
    await judge(3);
    expect([endless.now.setup, endless.score.bouts]).toEqual([orders[0]!.setup, 3]);
  });

  it("10試合ごとに書き、閉じるときに残りを書く。書けなかった分は、次に書くときまで取っておく", async () => {
    let full = false;
    const { endless, judge, written } = run(({ setup }) => [setup.seed, 0], () => !full);
    const seeds = (): number[] => written.flatMap((s) => s.bouts.map((b) => b[4]));
    await judge(9);
    expect(written).toEqual([]);
    await judge(1);
    expect(written.map((s) => [s.from, s.bouts.length])).toEqual([[0, 10]]);
    full = true;
    await judge(10);
    expect(written).toHaveLength(1);
    full = false;
    await judge(10);
    await judge(3);
    await endless.close();
    expect(written.map((s) => [s.from, s.bouts.length])).toEqual([[0, 10], [10, 20], [30, 3]]);
    expect(seeds()).toEqual(Array.from({ length: 33 }, (_, i) => 7 + i));
    expect(bound(written)).toEqual([{ ...written[0], bouts: written.flatMap((s) => s.bouts) }]);
  });

  it("計算が途中で壊れたら、そこまでを書いて止まり、壊れたことを知らせる", async () => {
    const { judge, collapse, written, said, orders } = run(() => [60, 0]);
    await judge(4);
    collapse("だめ");
    await settled();
    expect([written.map((s) => s.bouts.length), said, orders]).toEqual([[4], ["だめ"], []]);
  });

  it("別々に流した分は、書き出すときに混ざらない", () => {
    const part = (at: number, from: number, frames: number): Series => ({ at, from, mode: "endless", rev: 1, levels: [4, 4, 4, 4], bouts: [[0, 1, [0, 1, 2, 3], [0, 0, 0, 0], frames, 0]] });
    expect(bound([part(1, 0, 60), part(1, 1, 61), part(2, 0, 62)]).map((s) => [s.at, s.bouts.map((b) => b[4])])).toEqual([[1, [60, 61]], [2, [62]]]);
  });

  it("勝率は、引き分けを半分の勝ちと数え、戦った機体だけを出す", () => {
    const score = blank();
    for (const winner of [0, 0, 1, 2]) record(score, [0, 1, [0, 1, 2, 3], [0, 0, 0, 0], 60, winner]);
    expect([score.squads, score.flown.get(0), score.flown.get(3)]).toEqual([[2, 1], { bouts: 4, wins: 2.5 }, { bouts: 4, wins: 1.5 }]);
    const { html } = scorePanel(score, SQUADS);
    for (const text of ["4試合", "引き分け 1", MACHINES[3]!.kana, "62.5%", "37.5%"]) expect(html).toContain(text);
    expect(html).not.toContain(MACHINES[4]!.kana);
  });
});

describe("ランダムの組", () => {
  it("どの機体も同じくらい出る", () => {
    const flown = new Map<number, number>();
    for (let seed = 0; seed < 3000; seed++) for (const s of fixture(form, seed).setup.slots) flown.set(s!.machine, (flown.get(s!.machine) ?? 0) + 1);
    const even = (3000 * 4) / flown.size;
    for (const n of flown.values()) expect(Math.abs(n - even)).toBeLessThan(even * 0.15);
    expect(form.oneA).toBe(ANY);
  });
});
