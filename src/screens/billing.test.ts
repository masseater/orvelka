import { describe, expect, it } from "vite-plus/test";
import type { MatchConfig } from "#/sortie/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { BOT } from "#/words.ts";
import { billing } from "./billing.ts";
import { versus } from "./versus.ts";

const bout = (more: Partial<MatchConfig>): MatchConfig => ({
  setup: {
    stage: 1,
    seed: 1,
    slots: ([0, 1, 2, 3] as const).map((n) => ({ machine: n, burst: n })),
  },
  humans: [{ slot: 0, devices: [] }],
  levels: [3, 3, 3, 3],
  mode: "battle",
  ...more,
});
const chips = (cfg: MatchConfig): string[][] => billing(cfg).map((side) => side.map((o) => o.chip));
const users = (cfg: MatchConfig): string[][] => billing(cfg).map((side) => side.map((o) => o.user));

describe("試合を読み込む間に並ぶ顔ぶれ", () => {
  it("自分の側が先に来て、その先頭が自分", () => {
    const [ours, theirs] = billing(bout({ humans: [{ slot: 3, devices: [] }] }));
    expect(ours.map((o) => o.slot)).toEqual([3, 2]);
    expect(theirs.map((o) => o.slot)).toEqual([0, 1]);
  });

  it("操作する人に 1P と 2P、残りに CPU の札が付く", () => {
    const pair = [0, 1].map((slot) => ({ slot, devices: [] }));
    expect(chips(bout({ humans: pair }))).toEqual([
      ["1P", "2P"],
      [BOT, BOT],
    ]);
  });

  it("観戦では、全員が CPU", () => {
    expect(chips(bout({ humans: [] })).flat()).toEqual([BOT, BOT, BOT, BOT]);
  });

  it("通信では、ほかの人は名前だけ、空いた席は CPU", () => {
    const cfg = bout({ names: { 0: "うみ", 1: "そら", 2: "なぎ", 3: BOT } });
    expect(chips(cfg)).toEqual([
      ["1P", ""],
      ["", BOT],
    ]);
    expect(users(cfg)).toEqual([
      ["うみ", "そら"],
      ["なぎ", ""],
    ]);
  });

  it("1対1では、1人ずつ", () => {
    const { setup } = bout({});
    const slots = setup.slots.map((s, i) => (i % 2 ? null : s));
    expect(chips(bout({ setup: { ...setup, slots } }))).toEqual([["1P"], [BOT]]);
  });

  it("機体の名前と、試合に出る全員の絵が出る。敵は左を向いた絵を使う", () => {
    const html = versus(bout({ names: { 2: "<b>" } }));
    MACHINES.slice(0, 4).forEach(({ kana, id }, slot) => {
      expect(html).toContain(kana);
      expect(html).toContain(`${id}${slot > 1 ? ".turned" : ""}.webp`);
    });
    expect(html).toContain("&lt;b&gt;");
  });
});
