import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { VERDICT } from "#/camera/index.ts";
import { CARDS, MACHINES, machineIndex } from "#/tuning/index.ts";
import { CAMPAIGNS, ROLES, TOGETHER } from "./campaigns.ts";
import { Footage } from "./footage.ts";
import { veil } from "./portrait.ts";
import { survey } from "./scout.ts";
import { SHOWCASES } from "./showcase.ts";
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

describe("機体の紹介", () => {
  const debuts = cuts.filter((c) => c.signs.some((s) => s.kind === "machine"));

  it("前半は機体を近くから映し、後半は売りの技が当たる実戦の画面を見せる", () => {
    for (const { role, near, frames, from } of debuts) {
      const hit = takes[role]!.at - from;
      expect(near, role).toBeGreaterThan(80);
      expect(hit, role).toBeGreaterThan(near + 10);
      expect(hit, role).toBeLessThan(frames - 40);
    }
  });

  it("続けて映る2つの場面は、違うステージで撮る", () => {
    const shown = [...SHOWCASES.map((s) => s.stage), ...Object.values(TOGETHER)];
    shown.slice(1).forEach((stage, i) => expect(stage, `${i}`).not.toBe(shown[i]));
  });

  it("売りの技は、どれも今の機体が持っている", () => {
    for (const { id, setup, payoff, more } of SHOWCASES)
      for (const move of [setup[1], more?.[1], ...payoff].filter((m) => m !== undefined))
        expect(CARDS.has(`${id}.${move}`), `${id}.${move}`).toBe(true);
  });

  it("コストの高い機体から順に出る", () => {
    const costs = SHOWCASES.map(({ id }) => MACHINES[machineIndex(id)]!.cost);
    expect(costs).toEqual(costs.toSorted((a, b) => b - a));
  });

  it("大写しの手前を横切る機体だけを、画面を覆う広さで数える", () => {
    const view = { eye: [0, 9, 60], look: [0, 9, 0], fov: 40 } as const;
    const hero = { x: 0, y: 0, z: 0 };
    const covered = (x: number, z: number): number => veil(view, hero, [{ x, y: 0, z }]);
    expect(covered(0, 40)).toBeGreaterThan(covered(0, 20));
    expect(covered(0, 40)).toBeGreaterThan(0.5);
    expect(covered(0, -20)).toBe(0);
    expect(covered(90, 20)).toBe(0);
    expect(veil(view, hero, [])).toBe(0);
  });
});

describe("冒頭", () => {
  it("1カット目は表示を出さず、近くから格闘の止めを映す", () => {
    const { role, near, frames, stick, signs } = cuts[0]!;
    expect({ role, near, stick, signs }).toEqual({
      role: "strike",
      near: frames,
      stick: false,
      signs: [],
    });
  });

  it("曲は、最初の2カットが終わって題字に入るところで始まる", () => {
    expect(cuts.find((c) => c.act === "opening")!.at).toBe(musicFrom(TEMPO));
  });
});

describe("録る場面", () => {
  it("全機体を、一度ずつ紹介する", () => {
    const shown = cuts.flatMap(({ signs }) =>
      signs.flatMap((s) => (s.kind === "machine" ? [s.id] : [])),
    );
    expect(shown.sort()).toEqual(MACHINES.map((m) => m.id).sort());
  });

  it("機体の紹介に選んだ試合は、その機体の視点で映す", () => {
    for (const { id } of SHOWCASES) {
      const pin = pins[id];
      if (pin) expect(pin.slots[pin.seat]![0]).toBe(id);
    }
  });

  it("CPU の試合から選んだ場面は、同じ試合を流し直すと、決めたコマで同じ機体が当てている", () => {
    const campaign = CAMPAIGNS.find((c) => !c.hero)!;
    const finds = survey({ campaign, roles: campaign.crew, from: 1, matches: 6 });
    expect(finds.length).toBeGreaterThan(0);
    for (const { role, ...take } of finds.slice(0, 2)) {
      const film = new Footage(setupOf(take));
      expect(film.hash).toBe(take.hash);
      expect(take.slots[take.seat]![0]).toBe(role);
      expect(film.hits(take.seat, take.at, take.at).length).toBeGreaterThan(0);
    }
  });
});
