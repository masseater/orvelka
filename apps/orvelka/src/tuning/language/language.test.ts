import { readFileSync, readdirSync } from "node:fs";
import { checkDraft, defineLanguage, formatDiagnostic } from "@r_masseater/schema-dsl";
import { Effect, Option, Schema } from "effect";
import { describe, expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { KIND, type Kind } from "#/tuning/kinds.ts";
import type { ActionDef, MeleeDef, MeleeStage, Spawn } from "#/tuning/moves.ts";
import { machine } from "./build.ts";
import { problemsOf, type Sheet } from "./check.ts";
import { nodes } from "./schema.ts";
import * as vocabulary from "./vocabulary.ts";

const FILES = ["rules", "strings", "words"] as const;
const SRC = `${import.meta.dirname}/../..`;
const MACHINES = `${SRC}/tuning/machines`;
const LANGUAGE = defineLanguage({
  name: "machine",
  from: "#/tuning/language/index.ts",
  nodes,
  roots: FILES,
  schema: Schema.Union(FILES.map((k) => nodes[k])),
  rules: [],
  outputs: {},
});
const fileOf = (id: string, k: keyof Sheet): string => `${MACHINES}/${id}/${k}.ts`;

async function draftsOf(id: string, edited: Partial<Record<keyof Sheet, string>> = {}) {
  const read = async (k: keyof Sheet) => ({
    file: fileOf(id, k),
    ...(await Effect.runPromise(
      checkDraft(LANGUAGE, edited[k] ?? readFileSync(fileOf(id, k), "utf8"), fileOf(id, k)),
    )),
  });
  return { rules: await read("rules"), strings: await read("strings"), words: await read("words") };
}
const sheetOf = (drafts: Awaited<ReturnType<typeof draftsOf>>): Sheet =>
  Object.fromEntries(FILES.map((k) => [k, Option.getOrThrow(drafts[k].value)])) as unknown as Sheet;
const HALYARD = sheetOf(await draftsOf("halyard"));

async function problemsIn(
  id: string,
  edited: Partial<Record<keyof Sheet, string>> = {},
): Promise<string[]> {
  const drafts = await draftsOf(id, edited);
  const wrong = Object.values(drafts).flatMap((d) =>
    d.diagnostics.map((q) => formatDiagnostic(d.file, q)),
  );
  if (wrong.length) return wrong;
  return problemsOf(sheetOf(drafts)).map(({ rule, file, path, message }) =>
    formatDiagnostic(drafts[file].file, {
      ...drafts[file].positionOf(path),
      code: `machine/${rule}`,
      message,
    }),
  );
}

describe("機体の定義の書き方", () => {
  test.each(
    readdirSync(MACHINES, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name),
  )("%s は、決めた語と項目だけで書いてあり、決まりを守っている", async (id) => {
    expect(await problemsIn(id)).toEqual([]);
  });
  test.each<[string, keyof Sheet, string, string, number?]>([
    ["知らない項目", "rules", "speed: ", "spede: "],
    ["知らない語", "rules", "beam({", "baem({"],
    ["負のコマ", "rules", "start: ", "start: -"],
    ["1を超える補正", "rules", "corr: 0.", "corr: 1."],
    ["計算した値", "rules", "hp: ", "hp: 1 + ", 4],
    ["名前だけの技", "words", "main: ", "mein: "],
  ])("%sは、行と桁と一緒に見つかる", async (_, k, from, to, at = 0) => {
    const text = readFileSync(fileOf("halyard", k), "utf8").replace(from, to);
    const above = text.slice(0, text.indexOf(to) + at).split("\n");
    expect((await problemsIn("halyard", { [k]: text })).join("\n")).toContain(
      `${fileOf("halyard", k)}:${above.length}:${above.at(-1)!.length + 1} `,
    );
  });

  const broken = (edit: (s: any) => void): Sheet => {
    const s = structuredClone(HALYARD);
    edit(s);
    return s;
  };
  test.each<[string, (s: any) => void, string]>([
    ["名前のない技", (s) => delete s.words.moves.rush, "words moves"],
    ["名前だけの技", (s) => (s.words.moves.rash = ["総帆斬り"]), "words moves.rash"],
    ["ない技へのつなぎ", (s) => (s.rules.routes[0][2][1] = "spShott"), "rules routes.0.2.1"],
    ["ない技への補正", (s) => (s.rules.rates = [["sub", "spShott", 1]]), "rules rates.0.1"],
    [
      "ない技からの派生",
      (s) => (s.strings.branches.rush.from = ["n", "x"]),
      "strings branches.rush.from.1",
    ],
    ["ない弾倉", (s) => (s.rules.branches.shot.to.feed = "mane"), "rules branches.shot.to.feed"],
    [
      "ない技で戻る弾",
      (s) => (s.rules.main.base.ammo.regain = { spShott: 1 }),
      "rules main.base.ammo.regain.spShott",
    ],
    ["ない形態", (s) => (s.rules.spMelee.base.mode.set = "sale"), "rules spMelee.base.mode.set"],
    [
      "形態と順の違う主射",
      (s) => (s.rules.main = { sail: s.rules.main.sail, base: s.rules.main.base }),
      "rules main.sail",
    ],
    [
      "格闘の段数を超えた派生",
      (s) => (s.strings.branches.rush.stages = [4]),
      "strings branches.rush.stages.0",
    ],
    ["終わったあとの出始め", (s) => (s.rules.main.base.start = 99), "rules main.base.start"],
    ["逆さの間合い", (s) => (s.rules.main.base.use.at = [172, 24]), "rules main.base.use.at"],
    [
      "動きの種類がない道",
      (s) => (s.strings.n.stages[0].exit = [0, 20, 0]),
      "strings n.stages.0.exit",
    ],
    [
      "段の始まりより前の反動",
      (s) => (s.strings.n.stages[0].backfire = s.strings.n.stages[0].start),
      "strings n.stages.0.backfire",
    ],
    ["使いどころのない技", (s) => delete s.rules.spMelee.sail.use, "rules spMelee.sail"],
    ["効かない弾に書いた項目", (s) => (s.rules.main.base.hops = 3), "rules main.base.hops"],
    ["覚醒技に書いたダウン値", (s) => (s.rules.super.down = 5), "rules super.down"],
    [
      "つかむ段に書いた、当たったときの種類",
      (s) =>
        Object.assign(s.strings.n.stages[0], { grip: { how: "grab", at: [0, 1, 7] }, hit: "stun" }),
      "strings n.stages.0.hit",
    ],
    [
      "長さを書いていない飛び方の段",
      (s) => (s.rules.main.base.phases = [{ home: 0 }, { home: 2 }]),
      "rules main.base.phases.0.for",
    ],
  ])("%sは、場所と一緒に見つかる", (_, edit, at) => {
    expect(problemsOf(broken(edit)).map((p) => `${p.file} ${p.path.join(".")}`)).toContain(at);
  });

  test("機体のファイルは、決めた語をどれでも使える", () => {
    expect(Object.keys(vocabulary).sort()).toEqual(Object.keys(nodes).sort());
  });
  test("ゲームは、語の定義を型としてだけ読む", () => {
    const list = readdirSync(SRC, { encoding: "utf8", recursive: true }).filter(
      (n) =>
        /(?<!\.test)\.ts$/.test(n) &&
        readFileSync(`${SRC}/${n}`, "utf8")
          .split("\n")
          .some((l) =>
            /^(import|export) (?!type).* from ("effect"|".*\/(schema|fields)\.ts")/.test(l),
          ),
    );
    expect(list.sort()).toEqual(["tuning/language/fields.ts", "tuning/language/schema.ts"]);
  });
});

describe("つなぎの書き方", () => {
  const linked = (routes: Sheet["rules"]["routes"], kind: Kind = "allround"): string[] =>
    machine(
      "halyard",
      { ...HALYARD.rules, routes, kind },
      HALYARD.strings,
      HALYARD.words,
    ).routes.flatMap(([from, when, to]) => to.map((k) => `${from} ${when} ${k}`));
  const common = linked([]);

  test("何も書かなければ、射撃からのつなぎは付かず、格闘の締めからのつなぎだけが付く", () => {
    for (const kind of Object.keys(KIND) as Kind[])
      expect(
        linked([], kind).filter((k) => / fire | start /.test(k)),
        kind,
      ).toEqual([]);
    expect(common).toContain("melee last main");
  });
  test("格闘へのつなぎと、格闘からのつなぎは、種別で決まる", () => {
    const blades = (kind: Kind): string[] =>
      linked([], kind).filter(
        (k) => k.includes("melee") && !k.includes(" last ") && !/^melee\.\w+ hit/.test(k),
      );
    const close = ["melee hit melee", "melee hit spMelee"];
    expect(blades("melee")).toEqual(close);
    expect(blades("duelist")).toEqual(close);
    expect(blades("allround")).toEqual(["melee hit melee.b", "melee hit spMelee"]);
    expect(blades("gunner")).toEqual([]);
    expect(blades("artillery")).toEqual([
      "melee hit main",
      "melee hit sub",
      "melee hit spShot",
      "melee hit spMelee",
    ]);
  });
  test("どの種別も、格闘の締めが当たれば、どの武装へも格闘へも続く。never で外れ、形態を決めた行では外れない", () => {
    const ends = (kind: Kind, routes: Parameters<typeof linked>[0] = []): string[] =>
      linked(routes, kind).filter((k) => k.startsWith("melee last"));
    const all = ["main", "sub", "spShot", "spMelee", "melee"].map((k) => `melee last ${k}`);
    const kinds = Object.keys(KIND) as Kind[];
    expect(kinds.map((kind) => ends(kind))).toEqual(kinds.map(() => all));
    expect(ends("melee", [["melee", "never", ["sub"]]])).toEqual(
      all.filter((k) => !k.endsWith("sub")),
    );
    expect(ends("allround", [["melee", "hit", ["melee"], "sail"]])).toEqual(all);
    expect(linked([["melee", "never", ["b"]]], "allround")).toContain("melee never melee.b");
  });
  test("後格闘へのつなぎは、never で外れ、格闘の全部へつなげば重ねて書かない", () => {
    expect(linked([["melee", "never", ["b"]]])).not.toContain("melee hit melee.b");
    expect(linked([["melee", "hit", ["melee"]]])).not.toContain("melee hit melee.b");
    expect(linked([["melee", "hit", ["melee"], "sail"]])).toContain("melee hit melee.b");
  });
  test("書いた組だけが替わり、never で外れ、共通にない never はそのまま残る", () => {
    expect(
      linked([
        ["main", 9, ["sub"]],
        ["melee", "never", ["spShot"]],
        ["n", "never", ["spMelee"]],
      ]).sort(),
    ).toEqual(
      [
        ...common.filter((k) => k !== "melee last spShot"),
        "main 9 sub",
        "melee.n never spMelee",
      ].sort(),
    );
  });
});

describe("弾の並べ方", () => {
  const fired = (o: object): Spawn[] =>
    machine(
      "halyard",
      {
        ...HALYARD.rules,
        main: { base: vocabulary.beam({ start: 10, total: 40, dmg: 10, from: [3, 9, 4], ...o }) },
      },
      HALYARD.strings,
      HALYARD.words,
    ).actions.main[0]!.spawns!;
  const turns = (list: Spawn[]): number[] => list.map((s) => Math.round(s.yaw! / DEG) + 0);
  const across = (list: Spawn[]): number[] => list.map((s) => s.from[0]);
  const times = (list: Spawn[]): number[] => list.map((s) => s.at);

  test("n 発を gap コマおきに撃つ。gap がなければ同時", () => {
    expect(times(fired({ n: 3, gap: 4 }))).toEqual([10, 14, 18]);
    expect(times(fired({ n: 3 }))).toEqual([10, 10, 10]);
  });
  test("fan は角度を、row は横の位置を、真ん中から等しく開く", () => {
    expect(turns(fired({ n: 3, fan: 10 }))).toEqual([-10, 0, 10]);
    expect(across(fired({ n: 3, row: 2 }))).toEqual([1, 3, 5]);
  });
  test("ways は、1回に扇の全部を撃つ", () => {
    const list = fired({ n: 2, gap: 6, ways: 3, fan: 10, each: { yaw: [5, -5] } });
    expect(times(list)).toEqual([10, 10, 10, 16, 16, 16]);
    expect(turns(list)).toEqual([-5, 5, 15, -15, -5, 5]);
  });
  test("twin は左右で1組、swap は左右を交互に撃つ。どちらも左から", () => {
    const pair = fired({ n: 2, gap: 5, twin: true, yaw: 20 });
    expect([times(pair), across(pair), turns(pair)]).toEqual([
      [10, 10, 15, 15],
      [-3, 3, -3, 3],
      [-20, 20, -20, 20],
    ]);
    const turn = fired({ n: 3, gap: 5, swap: true, yaw: 20 });
    expect([times(turn), across(turn), turns(turn)]).toEqual([
      [10, 15, 20],
      [-3, 3, -3],
      [-20, 20, -20],
    ]);
  });
  test("step は1発ごとに足し、each は順に使って頭へ戻り、last は最後の1発だけを変える", () => {
    expect(turns(fired({ n: 3, gap: 1, yaw: 5, step: { yaw: 10 } }))).toEqual([5, 15, 25]);
    expect(fired({ n: 5, gap: 1, each: { dmg: [7, 8] } }).map((s) => s.shot.dmg)).toEqual([
      7, 8, 7, 8, 7,
    ]);
    expect(fired({ n: 3, gap: 1, last: { dmg: 90 } }).map((s) => s.shot.dmg)).toEqual([10, 10, 90]);
  });
  test("fire は、別の弾を足す", () => {
    expect(
      fired({ fire: [{ shot: "missile", dmg: 5, n: 2, gap: 3, at: 20 }] }).map((s) => [
        s.shot.look,
        s.at,
      ]),
    ).toEqual([
      ["beam", 10],
      ["missile", 20],
      ["missile", 23],
    ]);
  });
});

describe("格闘の書き方", () => {
  const swung = (
    ...stages: Parameters<typeof vocabulary.thrust>[0]["stages"][number][]
  ): MeleeStage[] =>
    machine(
      "halyard",
      HALYARD.rules,
      { ...HALYARD.strings, f: vocabulary.thrust({ stages: stages as never }) },
      HALYARD.words,
    ).melee.f.stages;

  test("way のある段は、spot で当たり、leave のコマに exit へ抜ける", () => {
    const [a, b, c] = swung(
      { way: "back", start: 7, spot: [0, 8, 0], leave: 8, exit: [70, 25, 5], dmg: 30 },
      {
        way: "drop",
        start: 9,
        spot: [85, -6, 6],
        via: [
          [6, 85, -12, -14],
          [-4, 80, 2, 9],
        ],
        leave: 13,
        exit: [85, -34, -14],
        dmg: 40,
      },
      { start: 12, dmg: 90 },
    );
    expect(a!.path).toEqual({
      way: "back",
      keys: [
        [0, 0, 8, 0],
        [8, 70, 25, 5],
      ],
    });
    expect(b!.path!.keys).toEqual([
      [-4, 80, 2, 9],
      [0, 85, -6, 6],
      [6, 85, -12, -14],
      [13, 85, -34, -14],
    ]);
    expect(c!.path).toBeUndefined();
  });
  test("speed は、敵を斬り抜ける速さ", () => {
    expect(swung({ way: "through", start: 15, speed: 4, dmg: 80 })[0]!.path!.keys).toEqual([
      [0, 0, 8, 0],
      [9, 0, -28, 0],
      [24, 0, -48, 0],
    ]);
  });
  test("times は、同じ段をくり返す", () => {
    expect(
      swung({ times: 4, start: 7, dmg: 20 }, { start: 12, dmg: 90 }).map((s) => s.dmg),
    ).toEqual([20, 20, 20, 20, 90]);
  });
  test("pounce は、高さとコマ数から、速さと CPU の使う距離が決まる", () => {
    const made = machine(
      "halyard",
      HALYARD.rules,
      {
        ...HALYARD.strings,
        b: vocabulary.pounce({
          rise: 2,
          up: 14,
          hold: 2,
          fall: 13,
          along: [0, 2, 3],
          gap: 10,
          blow: { dmg: 84 },
        }),
      },
      HALYARD.words,
    ).melee.b as ActionDef;
    expect([made.start, made.glide, made.dive, made.use!.at]).toEqual([
      17,
      { from: 1, to: 14, speed: 0, toward: "enemy", lift: 5 },
      { from: 17, over: 2, speed: 3, sink: 5, gather: 13, gap: 10 },
      [0, 61],
    ]);
  });
  test("名前のない機体の技は、いまの定義と同じ名札になる", () => {
    const { branches, melee } = machine("halyard", HALYARD.rules, HALYARD.strings, HALYARD.words);
    expect(branches.map((b) => b.to.id)).toEqual([
      "halyard.rush",
      "halyard.lift",
      "halyard.shot",
      "halyard.shot",
    ]);
    expect((melee.n as MeleeDef).id).toBe("halyard.n");
  });
});
