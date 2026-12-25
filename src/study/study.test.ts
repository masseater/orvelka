import { readFileSync } from "node:fs";
import { parseSync } from "vite-plus";
import { describe, expect, test } from "vite-plus/test";
import { COLUMNS, type Column, type Drawing } from "#/frames/index.ts";
import { UNFINISHED, played, type Bout } from "#/records/index.ts";
import { NEUTRAL, ST, type MatchSetup } from "#/sim/index.ts";
import { Masher, parse, rig, setupOf } from "#/trials/index.ts";
import { CARDS, MACHINES, SYSTEM } from "#/tuning/index.ts";
import type { Edit } from "./bend.ts";
import { drawings, type Shown } from "./drawn.ts";
import { report } from "./report.ts";
import { study, type Seat } from "./sheet.ts";
import { dated } from "./shelf.ts";
import { standings } from "./standings.ts";

const DUEL: MatchSetup = {
  stage: 0,
  seed: 1,
  slots: [{ machine: 0, burst: 0 }, null, { machine: 2, burst: 0 }, null],
};
const HOP = "5*60 8C 8 8C 8*20 5 5C*9";
const airborne = (): number => {
  const r = rig([0, null, 2, null]);
  r.play([HOP]);
  let n = 0;
  while (r.w.fighters[0]!.state !== ST.land) r.play(["5"], 0, () => n++);
  return n;
};
const SCRIPT = parse(`${HOP} 5*${airborne() + 2} 6 5 6 5*90 5A 5*4 5A 5*60`);
const trail: { st: number; x: number; y: number; z: number }[] = [];
const flight = played(
  DUEL,
  SCRIPT.length,
  (i) => [SCRIPT[i]!, NEUTRAL, NEUTRAL, NEUTRAL],
  { mode: "solo", own: [0] },
  (w) => {
    const { state, x, y, z } = w.fighters[0]!;
    trail.push({ st: state, x, y, z });
  },
);

type Row = Partial<Record<Column, number>>;
const USUAL: Row = { gap: 167, steps: 1, js: 60, look: 40, gpu: 50 };
const drawn = (
  rows: number,
  own: Record<number, Row>,
  more: Partial<Drawing> = {},
  uses: Shown["uses"] = [],
): Shown => ({
  uses,
  bout: [0, 1, [0, 1, 2, 3], [0, 0, 0, 0], rows, 0],
  drawing: {
    at: 1,
    from: 0,
    began: 0,
    gpu: "nvidia",
    browser: "Chrome/159.0",
    rows,
    looks: [{ row: 0, width: 1920, height: 1080, scale: 1, quality: "mid" }],
    seats: [],
    made: [],
    sweeps: [],
    long: [],
    passes: [],
    table: Object.fromEntries(
      COLUMNS.map((c) => [
        c,
        Uint16Array.from({ length: rows }, (_, i) => own[i]?.[c] ?? USUAL[c] ?? 0),
      ]),
    ) as Drawing["table"],
    ...more,
  },
});
const cellsOf = (said: string, title: string): string[][] =>
  said
    .split(`## ${title}\n\n`)[1]!
    .split("\n\n")[0]!
    .trim()
    .split("\n")
    .slice(2)
    .map((l) => l.slice(2, -2).split(" | "));

const TURNS = parse("5*60 8C 8 8C 8*20 5 8 5 8*3 5*40 8C 8 8C 8*20 5 6 5 6*3 5*60");

describe("対戦ログの解析", () => {
  test("移動の1区間は、その間に実際に続いた長さと、進んだ距離になる", () => {
    const dash = study(flight).seats[0]!.legs.find((l) => l.way === "dash")!;
    const during = trail.slice(dash.at - 1, dash.at - 1 + dash.n);
    const [from, to] = [trail[dash.at - 2]!, during.at(-1)!];
    expect(new Set(during.map((q) => q.st))).toEqual(new Set([ST.dash]));
    expect([from.st, trail[dash.at - 1 + dash.n]!.st]).not.toContain(ST.dash);
    expect(dash.far).toBeCloseTo(Math.hypot(to.x - from.x, to.z - from.z), 9);
  });
  test("撃っている間に押して消えた射撃を、出なかった操作に数える", () => {
    const { asks, lands } = study(flight).seats[0]!;
    expect(lands).toHaveLength(1);
    expect(asks["halyard.main>main"]).toMatchObject({ n: 1, lost: 1 });
    expect(asks["land>step"]).toMatchObject({ n: 1, lost: 0 });
    expect(asks["rise>dash"]).toMatchObject({ n: 1, lost: 0 });
    expect(asks["ground>main"]).toMatchObject({ n: 1, lost: 0 });
  });
  test("硬直の間に続けて押した操作は、それぞれが出たものとして数え、ステップと一緒に出るジャンプは別に数えない", () => {
    const asked = (presses: string): Seat["asks"] => {
      const script = parse(`${HOP} 5*${airborne() + 1} ${presses} 5*80`);
      return study(
        played(DUEL, script.length, (i) => [script[i]!, NEUTRAL, NEUTRAL, NEUTRAL], { own: [0] }),
      ).seats[0]!.asks;
    };
    const before = asked("5");
    const outs = (presses: string) =>
      Object.entries(asked(presses))
        .filter(([key]) => !before[key])
        .map(([key, { n, lost }]) => [key, n, lost]);
    expect(outs("6 5 6 5A")).toEqual([
      ["land>step", 1, 0],
      ["land>main", 1, 0],
    ]);
    expect(outs("6 5 6 5A 5*2 5A")).toEqual([
      ["land>step", 1, 0],
      ["land>main", 1, 0],
    ]);
    expect(outs("6 5 6C")).toEqual([["land>step", 1, 0]]);
  });
  test("硬直の間に押した着地と、解けてから次の行動までの長さが分かる", () => {
    const {
      lands: [land],
      legs,
    } = study(flight).seats[0]!;
    const { at } = legs.find((l) => l.way === "step")!;
    expect(land).toMatchObject({ held: true, idle: at - land!.at - land!.lag });
  });
  test("ステップは、直前と同じ向きかどうかと、1コマで変わった速さを測る", () => {
    const { legs } = study(
      played(DUEL, TURNS.length, (i) => [TURNS[i]!, NEUTRAL, NEUTRAL, NEUTRAL], { own: [0] }),
    ).seats[0]!;
    const steps = legs.filter((l) => l.way === "step");
    expect(steps.map((l) => l.same)).toEqual([true, false]);
    for (const { kick, v } of steps) expect(v + kick).toBeGreaterThan(SYSTEM.step.holdSpeed * 0.9);
  });
  test("無限CPU戦の記録からは、機体ごとに、ステージ、覚醒、相方で分けた勝率と、偶然でもぶれる幅が分かる", () => {
    const bouts = Array.from({ length: 100 }, (_, i): Bout => [
      i % 2,
      i,
      [0, i < 60 ? 1 : 2, 3, 4],
      [i % 4, 0, 0, 0],
      3600,
      i % 4 ? 0 : 1,
    ]);
    const left: Bout = [0, 100, [0, 1, 2, 3], [0, 0, 0, 0], 60, UNFINISHED];
    const said = standings(
      [{ at: 1, from: 0, mode: "endless", rev: 9, levels: [4, 4, 5, 5], bouts: [...bouts, left] }],
      new Map([[9, "abc1234"]]),
    );
    const cells = said
      .split("\n")
      .find((l) => l.startsWith(`| ${MACHINES[0]!.kana}`))!
      .split(" | ");
    expect(said).toContain("abc1234 大時化 対 海神");
    expect(said).toContain("100試合。1試合の平均は60秒。1組の勝ち 75%");
    expect(cells.slice(1, 7)).toEqual([
      `${MACHINES[0]!.cost}`,
      "100",
      "75.0% ±9.8",
      "50.0% ±13.9",
      "100.0% ±13.9",
      "—",
    ]);
    expect(cells.at(-1)).toContain(MACHINES[1]!.kana);
    expect(cells.at(-2)).toContain("75.0%");
  });
  test("遅れたコマを、直前のコマにあったことで、どこが遅らせたかに分ける", () => {
    const late: Row = { gap: 334 };
    const look = { width: 1920, height: 1080, quality: "mid" } as const;
    const said = drawings([
      drawn(
        200,
        {
          19: { js: 240, look: 200 },
          20: late,
          39: { gpu: 300 },
          40: late,
          60: late,
          80: late,
          100: late,
          120: late,
          140: late,
        },
        {
          made: [{ row: 60, type: "programs", name: "火花" }],
          sweeps: [30, 79],
          long: [
            {
              row: 99,
              ms: 30,
              scripts: [{ invoker: "setTimeout", file: "a.js", char: 1, ms: 20 }],
            },
          ],
          looks: [
            { row: 0, scale: 1, ...look },
            { row: 120, scale: 0.5, ...look },
          ],
        },
      ),
    ]);
    expect(cellsOf(said, "遅れたコマ").map(([cause, n]) => `${cause} ${n}`)).toEqual([
      "動きと見た目 1",
      "GPU 1",
      "途中で作った(シェーダー 1) 1",
      "記憶の片づけ 1",
      "ほかの処理(setTimeout) 1",
      "窓の大きさか細かさの切り替え 1",
      "このページの外 1",
    ]);
  });
  test("技を出した後に重くなった分を、出す直前との差で示し、変わらない技は出さない", () => {
    const [heavy, light] = [0, 1].map((m) => [...CARDS].find(([, c]) => c.machine === m)![0]) as [
      string,
      string,
    ];
    const starts = [100, 400, 700];
    const own = Object.fromEntries(
      starts.flatMap((at) => Array.from({ length: 90 }, (_, k) => [at - 1 + k, { gpu: 80 }])),
    );
    const said = drawings([
      drawn(1000, own, {}, [
        ...starts.map((at) => ({ id: heavy, at })),
        ...[250, 550, 850].map((at) => ({ id: light, at })),
      ]),
    ]);
    const rows = cellsOf(said, "技");
    expect(rows.map((r) => r.slice(1, 4))).toEqual([["3", "+3.00 ±0.00", "0.00 ±0.00"]]);
    expect(rows[0]![0]).toContain(MACHINES[0]!.kana);
  });
  test("過去の版の計算の上でも動くよう、最初の記録の版からある部品だけを読む", () => {
    const code = readFileSync(new URL("./sheet.ts", import.meta.url), "utf8");
    const parts = parseSync("sheet.ts", code).module.staticImports.flatMap(
      ({ moduleRequest, entries }) => {
        const names = entries.filter((e) => !e.isType).map((e) => e.importName.name);
        const from = moduleRequest.value.replace("#/", "").replace("/index.ts", "");
        return /^(sim|tuning)/.test(from) ? names.map((name) => `${from} ${name}`) : [];
      },
    );
    expect(parts.sort()).toEqual([
      "sim BTN",
      "sim NEUTRAL",
      "sim ST",
      "sim alive",
      "sim bySlot",
      "sim cloneWorld",
      "sim createInput",
      "sim hashWorld",
      "sim isReacting",
      "sim lever",
      "sim lockOn",
      "sim lockState",
      "sim meleeOf",
      "sim packPad",
      "sim readInput",
      "sim spec",
      "sim stepWorld",
      "tuning CMD",
      "tuning MACHINES",
      "tuning SYSTEM",
      "tuning actionsOf",
    ]);
  });
  test("過去の版を取り出して、記録に付いている版の番号と照らし合わせられる", async () => {
    expect(await dated("HEAD")).toBeGreaterThan(0);
  });
  test("値を変えた試算は、同じ操作で進む距離の差になり、元の値は残る", () => {
    const { glide } = SYSTEM.inertia;
    const swift = (o: { to?: number; times?: number }): Edit[] => [{ path: "inertia.glide", ...o }];
    const sheet = study(flight, [
      swift({ to: glide }),
      swift({ times: 0.8 }),
      swift({ times: 0.5 }),
      [{ path: "inertia.none", to: 1 }],
    ]);
    const { legs } = sheet.seats[0]!;
    const { far, tried } = legs.find((l) => l.way === "hop")!;
    const [same, less, least, none] = tried.map((q) => q.far) as [number, number, number, number];
    expect(sheet.ok).toBe(true);
    expect(legs.map((l) => l.tried[0])).toEqual(legs.map((l) => ({ far: l.far, up: l.up })));
    expect(same).toBe(far);
    expect(less).toBeLessThan(far - 1);
    expect(least).toBeLessThan(less - 1);
    expect(none).toBeNaN();
    expect(SYSTEM.inertia.glide).toBe(glide);
  });
  test("上がった高さと上昇の長さを区間ごとに測り、乗っている機体の値だけを変えて試せる", () => {
    const {
      id,
      legs: { light },
    } = MACHINES[0]!;
    const slow = (whose: string): Edit[] => [{ path: `${whose}.legs.light`, times: 0.5 }];
    const { at, n, rise, up, down, far, tried } = study(flight, [
      slow("own"),
      slow(id),
      slow(MACHINES[2]!.id),
    ]).seats[0]!.legs.find((l) => l.way === "hop")!;
    const during = trail.slice(at - 1, at - 1 + n);
    const from = trail[at - 2]!.y;
    const peak = Math.max(...during.map((q) => q.y));
    expect(rise).toBe(during.filter((q) => q.st === ST.rise).length);
    expect([up, down]).toEqual(
      [peak - from, peak - during.at(-1)!.y].map((v) => expect.closeTo(v, 9)),
    );
    expect(tried[0]!.up).toBeLessThan(up - 1);
    expect(tried[1]).toEqual(tried[0]);
    expect(tried[2]).toEqual({ far, up });
    expect(MACHINES[0]!.legs.light).toBe(light);
  });
  test("与えたダメージは、連続技へは全て、武装へもほぼ全て分かれる", () => {
    const hands = [1, 2, 3, 4].map((s) => new Masher(s));
    const log = played(setupOf(3), 3600, () => hands.map((h) => h.next()), {
      mode: "tag",
      own: [0],
    });
    const sheet = study(log);
    const total = (list: readonly number[]): number => list.reduce((n, v) => n + v, 0);
    const dealt = total(sheet.seats.map((s) => s.dealt));
    expect(sheet.ok).toBe(true);
    expect(study({ ...log, hash: log.hash + 1 }).ok).toBe(false);
    expect(dealt).toBeGreaterThan(500);
    expect(total(sheet.chains.map((c) => c.dmg))).toBeCloseTo(dealt, 6);
    expect(total(sheet.seats.flatMap((s) => s.uses.map((u) => u.dmg)))).toBeGreaterThan(
      dealt * 0.95,
    );
    const text = report([sheet, study(flight)], [], new Map([[0, "この版"]]));
    for (const { frames, full, bare, clicks, asks, ex } of sheet.seats) {
      for (const id of new Set([...Object.keys(full), ...Object.keys(bare)]))
        expect((full[id] ?? 0) + (bare[id] ?? 0)).toBeLessThanOrEqual(frames);
      expect(clicks).toBeGreaterThanOrEqual(
        total(Object.values(asks).map((a) => Math.min(1, a.empty))),
      );
      expect(ex.missed).toBeLessThanOrEqual(ex.tried);
    }
    for (const name of ["慣性で進む区間", "着地", "射撃と特殊(自分)", "覚醒", "被弾(自分)"])
      expect(text).toContain(`## ${name}\n`);
    expect(text).not.toMatch(/NaN|undefined|Infinity/);
  });
});
