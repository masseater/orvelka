import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vite-plus/test";
import { VERDICT } from "#/camera/index.ts";
import { CARDS, MACHINES, machineIndex } from "#/tuning/index.ts";
import { CAMPAIGNS, ROLES, TOGETHER } from "./campaigns.ts";
import { Footage } from "./footage.ts";
import { survey } from "./scout.ts";
import { SHOWCASES, campOf, costOf, opensCost } from "./showcase.ts";
import { arrange, beatOf, musicFrom, storyboard, verdictAt, type Score } from "./story.ts";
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
const tune = (
  JSON.parse(
    readFileSync(`${import.meta.dirname}/../../public/audio/music.json`, "utf8"),
  ) as Record<string, Score>
)["saltpan"]!;
const LAST_CHORUS = { from: 52, until: 68 } as const;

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
    const verdict = verdictAt(cuts, TEMPO);
    const bars = (verdict - musicFrom(TEMPO)) / (beat * 4);
    expect(Math.abs(bars - Math.round(bars))).toBeLessThan(0.01);
    const blow = takes["comeback"]!.frames - finale.from;
    expect(Math.abs(finale.at + blow + VERDICT - verdict)).toBeLessThan(1);
  });

  it("大差からの逆転は、曲の最後のサビで始まり、サビの終わりで勝ちが決まる", () => {
    const finale = cuts.find((c) => c.act === "finale")!;
    const [begin, verdict] = [musicFrom(TEMPO), verdictAt(cuts, TEMPO)];
    const passages = arrange(tune, begin / 60, verdict / 60);
    const barAt = (frame: number): number => {
      const { from, at } = passages.findLast((p) => p.at <= frame / 60)!;
      return (from + frame / 60 - at - tune.start) / tune.bar;
    };
    expect(barAt(finale.at)).toBeCloseTo(LAST_CHORUS.from, 1);
    expect(barAt(verdict)).toBeCloseTo(LAST_CHORUS.until, 1);
    passages.slice(1).forEach(({ at, from }, i) => {
      expect(at).toBe(passages[i]!.until);
      const bars = (from - tune.start) / tune.bar;
      expect(bars).toBeCloseTo(Math.round(bars), 3);
    });
  });

  it("終わりの札は、勝ちの和音が鳴っている間に出て、4秒より長く残る", () => {
    const { at, frames } = cuts.at(-1)!;
    const since = at - verdictAt(cuts, TEMPO);
    expect(since).toBeGreaterThan(60);
    expect(since).toBeLessThan(TEMPO.chord * 60);
    expect(frames).toBeGreaterThan(240);
  });

  it("勝ち方の字幕は、試合が始まってから、残り戦力とともに2秒より長く出る", () => {
    const { signs, go, frames } = cuts.find((c) => c.act === "opening")!;
    const aim = signs.find((s) => s.kind === "aim")!;
    expect(aim.from).toBeGreaterThan(go);
    expect(aim.until).toBe(frames);
    expect(aim.until - aim.from).toBeGreaterThan(120);
  });

  it("決め手が当たるコマは、場面の途中にある", () => {
    for (const c of cuts.filter((q) => q.act === "clip")) {
      const hit = takes[c.role]!.at - c.from;
      expect(hit, c.role).toBeGreaterThan(10);
      expect(hit, c.role).toBeLessThan(c.frames - 10);
    }
  });
});

describe("字幕", () => {
  it("英語でも、自機に重ならない26字までに収まる", async () => {
    vi.resetModules();
    vi.stubGlobal("document", {});
    vi.stubGlobal("location", { search: "?lang=en" });
    const english = (await import("./story.ts")).storyboard(takes, TEMPO);
    vi.unstubAllGlobals();
    const told = english.flatMap((c) => c.signs.flatMap((s) => ("text" in s ? [s.text] : [])));
    expect(told).toContain("Fires from three sides");
    expect(told.filter((text) => text.length > 26)).toEqual([]);
  });
});

describe("機体の紹介", () => {
  const entrances = cuts.filter((c) => c.act === "debut");

  it("名前とともに1機で降り立ち、続く実戦の画面で、売りの技が小節の頭に当たる", () => {
    expect(entrances.map((c) => c.role)).toEqual(SHOWCASES.map((s) => s.id));
    for (const entrance of entrances) {
      const { role, at, frames, from, act, signs } = cuts[cuts.indexOf(entrance) + 1]!;
      expect(entrance.signs[0], role).toMatchObject({ kind: "machine", id: role });
      expect({ role, act, sign: signs[0]!.kind }).toEqual({
        role: entrance.role,
        act: "clip",
        sign: "trait",
      });
      const hit = takes[role]!.at - from;
      const bars = (at + hit - musicFrom(TEMPO)) / (beat * 4);
      expect(Math.abs(bars - Math.round(bars)), role).toBeLessThan(0.02);
      expect(hit, role).toBeLessThan(frames - 80);
    }
  });

  it("コストが変わる最初の機体だけが、コストの数字を立てる", () => {
    const openers = SHOWCASES.filter(({ id }) => opensCost(id)).map(({ id }) => id);
    expect(openers.map(costOf)).toEqual([3000, 2500, 2000, 1500]);
  });

  it("同じステージに続けて降り立つ機体は、コストの数字を立てる機体を除いて、左右の別の側から映す", () => {
    for (const { stage } of SHOWCASES) {
      const crew = SHOWCASES.filter((s) => s.stage === stage).map((s) => s.id);
      crew
        .slice(1)
        .forEach((id, i) => opensCost(id) || expect(campOf(id), id).not.toBe(campOf(crew[i]!)));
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
    const shown = cuts.flatMap((c) => (c.act === "debut" ? [c.role] : []));
    expect(shown.sort()).toEqual(MACHINES.map((m) => m.id).sort());
  });

  it("全部で140秒に収まる", () => {
    const { at, frames } = cuts.at(-1)!;
    expect((at + frames) / 60).toBeLessThan(140);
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
