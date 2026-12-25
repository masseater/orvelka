import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { VERDICT } from "#/camera/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { CAMPAIGNS, HERO, ROLES, ROSTER } from "./campaigns.ts";
import { Footage } from "./footage.ts";
import { survey } from "./scout.ts";
import { beatOf, musicFrom, storyboard } from "./story.ts";
import { setupOf, type Take } from "./take.ts";

const TEMPO = { bar: 1.538462, chord: 3.636364 };
const pins = JSON.parse(readFileSync(`${import.meta.dirname}/takes.json`, "utf8")) as Record<
  string,
  Take
>;
const takes = Object.fromEntries(
  ROLES.map((role): [string, Take] => [
    role,
    { slots: [], stage: "", seed: 0, hash: 0, frames: 5000, seat: 0, at: 2000 },
  ]),
);
const cuts = storyboard(takes, TEMPO);
const beat = beatOf(TEMPO);

describe("曲と場面の合わせ方", () => {
  it("場面の変わり目は、曲の拍か、拍の真ん中にそろう", () => {
    for (const { act, at } of cuts.filter((c) => c.act !== "card")) {
      const beats = at / beat;
      expect(Math.abs(beats * 2 - Math.round(beats * 2)), `${act} ${at}`).toBeLessThan(0.05);
    }
  });

  it("前の場面が終わったコマの次から、次の場面が始まる", () => {
    cuts.slice(1).forEach((c, i) => expect(c.at).toBe(cuts[i]!.at + cuts[i]!.frames));
  });

  it("勝ちの文字が出るコマが、曲の小節の頭に来る", () => {
    const finale = cuts.find((c) => c.act === "finale")!;
    const verdict = finale.at + finale.frames - TEMPO.chord * 60;
    const bars = (verdict - musicFrom(TEMPO)) / (beat * 4);
    expect(Math.abs(bars - Math.round(bars))).toBeLessThan(0.01);
    const blow = takes["comeback"]!.frames - finale.from;
    expect(Math.abs(finale.at + blow + VERDICT - verdict)).toBeLessThan(1);
  });

  it("決め手が当たるコマは、場面の途中にある", () => {
    for (const c of cuts.filter((q) => q.act === "clip")) {
      const hit = takes[c.role]!.at - c.from;
      expect(hit, c.role).toBeGreaterThan(10);
      expect(hit, c.role).toBeLessThan(c.frames - 10);
    }
  });
});

describe("録る場面", () => {
  it("主役のほかの全機体を、一度ずつ紹介する", () => {
    const shown = cuts.flatMap(({ signs }) =>
      signs.flatMap((s) => (s.kind === "machine" ? [s.id] : [])),
    );
    expect([...shown, HERO].sort()).toEqual(MACHINES.map((m) => m.id).sort());
  });

  it("機体の紹介に選んだ試合は、その機体の視点で映す", () => {
    for (const { id } of ROSTER) {
      const pin = pins[id];
      if (pin) expect(pin.slots[pin.seat]![0]).toBe(id);
    }
  });

  it("CPU の試合から選んだ場面は、同じ試合を流し直すと、決めたコマで同じ機体が当てている", () => {
    const campaign = CAMPAIGNS.find((c) => !c.hero)!;
    const finds = survey({ campaign, roles: campaign.crew, from: 1, matches: 2 });
    expect(finds.length).toBeGreaterThan(0);
    for (const { role, ...take } of finds.slice(0, 2)) {
      const film = new Footage(setupOf(take));
      expect(film.hash).toBe(take.hash);
      expect(take.slots[take.seat]![0]).toBe(role);
      expect(film.hits(take.seat, take.at, take.at).length).toBeGreaterThan(0);
    }
  });
});
