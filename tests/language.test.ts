import { readFileSync, readdirSync } from "node:fs";
import { checkDraft, defineLanguage, formatDiagnostic } from "@r_masseater/quorvane";
import { Effect, Option, Schema } from "effect";
import { describe, expect, test } from "vitest";
import { DEG } from "../src/sim/math.ts";
import { machine } from "../src/tuning/language/build.ts";
import { type Sheet, problemsOf } from "../src/tuning/language/check.ts";
import { COST, HANDS, KIND, type Kind } from "../src/tuning/language/kinds.ts";
import { nodes } from "../src/tuning/language/schema.ts";
import halyardRules from "../src/tuning/machines/halyard/rules.ts";
import halyardStrings from "../src/tuning/machines/halyard/strings.ts";
import halyardWords from "../src/tuning/machines/halyard/words.ts";
import * as vocabulary from "../src/tuning/machines/vocabulary.ts";
import { type ActionDef, CPU, MACHINES, type MeleeDef, type MeleeStage, type Spawn } from "../src/tuning.ts";

const FILES = ["rules", "strings", "words"] as const;
const HALYARD: Sheet = { rules: halyardRules, strings: halyardStrings, words: halyardWords };
const LANGUAGE = defineLanguage({ name: "machine", from: "../vocabulary.ts", nodes, roots: FILES, schema: Schema.Union(FILES.map((k) => nodes[k])), rules: [], outputs: {} });
const fileOf = (id: string, k: keyof Sheet): string => `src/tuning/machines/${id}/${k}.ts`;

async function problemsIn(id: string, edited: Partial<Record<keyof Sheet, string>> = {}): Promise<string[]> {
  const read = async (k: keyof Sheet) => ({ file: fileOf(id, k), ...(await Effect.runPromise(checkDraft(LANGUAGE, edited[k] ?? readFileSync(fileOf(id, k), "utf8"), fileOf(id, k)))) });
  const drafts = { rules: await read("rules"), strings: await read("strings"), words: await read("words") };
  const wrong = Object.values(drafts).flatMap((d) => d.diagnostics.map((q) => formatDiagnostic(d.file, q)));
  if (wrong.length) return wrong;
  const sheet = Object.fromEntries(FILES.map((k) => [k, Option.getOrThrow(drafts[k].value)])) as unknown as Sheet;
  return problemsOf(sheet).map(({ rule, file, path, message }) => formatDiagnostic(drafts[file].file, { ...drafts[file].positionOf(path), code: `machine/${rule}`, message }));
}

describe("機体の定義の書き方", () => {
  test.each(MACHINES.map((m) => m.id))("%s は、決めた語と項目だけで書いてあり、決まりを守っている", async (id) => {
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
    expect((await problemsIn("halyard", { [k]: text })).join("\n")).toContain(`${fileOf("halyard", k)}:${above.length}:${above.at(-1)!.length + 1} `);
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
    ["ない技からの派生", (s) => (s.strings.branches.rush.from = ["n", "x"]), "strings branches.rush.from.1"],
    ["ない弾倉", (s) => (s.rules.branches.shot.to.feed = "mane"), "rules branches.shot.to.feed"],
    ["ない技で戻る弾", (s) => (s.rules.main.base.ammo.regain = { spShott: 1 }), "rules main.base.ammo.regain.spShott"],
    ["ない形態", (s) => (s.rules.chargeMelee.mode.set = "sale"), "rules chargeMelee.mode.set"],
    ["形態と順の違う主射", (s) => (s.rules.main = { sail: s.rules.main.sail, base: s.rules.main.base }), "rules main.sail"],
    ["格闘の段数を超えた派生", (s) => (s.strings.branches.rush.stages = [4]), "strings branches.rush.stages.0"],
    ["終わったあとの出始め", (s) => (s.rules.main.base.start = 99), "rules main.base.start"],
    ["逆さの間合い", (s) => (s.rules.main.base.use.at = [172, 24]), "rules main.base.use.at"],
    ["動きの種類がない道", (s) => (s.strings.n.stages[0].exit = [0, 20, 0]), "strings n.stages.0.exit"],
    ["使いどころのない技", (s) => delete s.rules.spMelee.sail.use, "rules spMelee.sail"],
    ["効かない弾に書いた項目", (s) => (s.rules.main.base.hops = 3), "rules main.base.hops"],
    ["長さを書いていない飛び方の段", (s) => (s.rules.main.base.phases = [{ home: 0 }, { home: 2 }]), "rules main.base.phases.0.for"],
  ])("%sは、場所と一緒に見つかる", (_, edit, at) => {
    expect(problemsOf(broken(edit)).map((p) => `${p.file} ${p.path.join(".")}`)).toContain(at);
  });

  test("機体のファイルは、決めた語をどれでも使える", () => {
    expect(Object.keys(vocabulary).sort()).toEqual(Object.keys(nodes).sort());
  });
  test("ゲームは、語の定義を型としてだけ読む", () => {
    const list = readdirSync("src", { encoding: "utf8", recursive: true }).filter((n) => n.endsWith(".ts") && readFileSync(`src/${n}`, "utf8").split("\n").some((l) => /^import (?!type).*("effect"|\/schema\.ts"|\/fields\.ts")/.test(l)));
    expect(list.sort()).toEqual(["tuning/language/fields.ts", "tuning/language/schema.ts"]);
  });
});

describe("書き方の説明", () => {
  const prose = readFileSync("docs/definitions.md", "utf8").split("```").filter((_, i) => i % 2 === 0).join("");
  const named = (text: string): string[] => text.split("`").filter((_, i) => i % 2 === 1).flatMap((s) => s.match(/[A-Za-z]\w*/g) ?? []);
  const itemsOf = (v: unknown): string[] => (typeof v === "object" && v !== null ? Object.entries(v).flatMap(([k, q]) => [...(k === "properties" ? Object.keys(q as object) : []), ...itemsOf(q)]) : []);
  const words = [...new Set([...Object.keys(nodes), ...Object.values(nodes).flatMap((n) => itemsOf(Schema.toJsonSchemaDocument(n as Schema.Top)))])].filter((k) => k !== "_tag");

  test("語と項目は、どれも docs/definitions.md に書いてある", () => {
    const told = new Set(named(prose));
    expect(words.filter((k) => !told.has(k))).toEqual([]);
  });
  test("docs/definitions.md の種別とコストの表は、いまの基準と同じ", () => {
    const told = (hands: readonly (keyof typeof HANDS)[]): string => hands.map((h) => HANDS[h]).join("、");
    const rows = [
      ...Object.entries(KIND).map(([key, { name, lock, stretch: q, hands }]) => `| \`${key}\` | ${name} | ${lock} | ${[q.n, q.f, q.s, q.b, q.d].join(" / ")} | ${told(hands)} |`),
      ...Object.entries(COST).map(([cost, { dashes, hp, falls, hands }]) => `| ${cost} | ${dashes} | ${hp.join("〜")} | ${falls}つ以上 |${told(hands) && ` ${told(hands)}`} |`),
    ];
    expect(rows.filter((r) => !prose.includes(r))).toEqual([]);
  });
  test("docs/definitions.md の表にある項目は、どれも書ける", () => {
    const { levels, wits } = CPU;
    const known = new Set([...words, "true", ...levels.flatMap((l) => Object.keys(l)), ...Object.values(wits).flatMap((o) => Object.keys(o))]);
    const rows = prose.split("\n\n").filter((b) => b.startsWith("|")).flatMap((b) => {
      const [head, , ...list] = b.trim().split("\n").map((r) => r.split("|").map((c) => c.trim()));
      const at = head!.indexOf("項目");
      return at < 0 ? [] : list.map((r) => r[at]!);
    });
    expect(rows.length).toBeGreaterThan(100);
    expect(rows.flatMap(named).filter((k) => !known.has(k))).toEqual([]);
  });
});

describe("つなぎの書き方", () => {
  const linked = (routes: Sheet["rules"]["routes"], kind: Kind = "allround"): string[] => machine("halyard", { ...halyardRules, routes, kind }, halyardStrings, halyardWords).routes.flatMap(([from, when, to]) => to.map((k) => `${from} ${when} ${k}`));
  const common = linked([]);

  test("何も書かなければ、共通のつなぎが付く", () => {
    expect(common).toContain("main fire sub");
    expect(common).toContain("spMelee fire main");
  });
  test("格闘へのつなぎと、格闘からのつなぎは、種別で決まる", () => {
    const blades = (kind: Kind): string[] => linked([], kind).filter((k) => k.includes("melee") && !/^melee\.\w+ hit/.test(k));
    expect(blades("melee")).toEqual(["main fire melee", "sub fire melee", "spShot fire melee", "chargeShot fire melee", "melee hit melee", "melee hit spMelee"]);
    expect(blades("duelist")).toEqual(["main fire melee", "sub fire melee", "melee hit melee", "melee hit spMelee"]);
    expect(blades("allround")).toEqual(["main fire melee.b", "melee hit melee.b", "melee hit spMelee"]);
    expect(blades("gunner")).toEqual(["main fire melee.b"]);
    expect(blades("artillery")).toEqual(["melee hit main", "melee hit sub", "melee hit spShot", "melee hit spMelee"]);
  });
  test("後格闘へのつなぎは、never で外れ、格闘の全部へつなげば重ねて書かない", () => {
    expect(linked([["main", "never", ["b"]]])).not.toContain("main fire melee.b");
    expect(linked([["main", "fire", ["melee"]]])).not.toContain("main fire melee.b");
    expect(linked([["main", "fire", ["melee"], "sail"]])).toContain("main fire melee.b");
  });
  test("書いた組だけが替わり、never で外れ、共通にない never はそのまま残る", () => {
    expect(linked([["main", 9, ["sub"]], ["spMelee", "never", ["main"]], ["n", "never", ["spMelee"]]]).sort()).toEqual([...common.filter((k) => k !== "main fire sub" && k !== "spMelee fire main"), "main 9 sub", "melee.n never spMelee"].sort());
  });
});

describe("弾の並べ方", () => {
  const fired = (o: object): Spawn[] => machine("halyard", { ...halyardRules, main: { base: vocabulary.beam({ start: 10, total: 40, dmg: 10, from: [3, 9, 4], ...o }) } }, halyardStrings, halyardWords).actions.main[0]!.spawns!;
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
    expect([times(pair), across(pair), turns(pair)]).toEqual([[10, 10, 15, 15], [-3, 3, -3, 3], [-20, 20, -20, 20]]);
    const turn = fired({ n: 3, gap: 5, swap: true, yaw: 20 });
    expect([times(turn), across(turn), turns(turn)]).toEqual([[10, 15, 20], [-3, 3, -3], [-20, 20, -20]]);
  });
  test("step は1発ごとに足し、each は順に使って頭へ戻り、last は最後の1発だけを変える", () => {
    expect(turns(fired({ n: 3, gap: 1, yaw: 5, step: { yaw: 10 } }))).toEqual([5, 15, 25]);
    expect(fired({ n: 5, gap: 1, each: { dmg: [7, 8] } }).map((s) => s.shot.dmg)).toEqual([7, 8, 7, 8, 7]);
    expect(fired({ n: 3, gap: 1, last: { dmg: 90 } }).map((s) => s.shot.dmg)).toEqual([10, 10, 90]);
  });
  test("fire は、別の弾を足す", () => {
    expect(fired({ fire: [{ shot: "missile", dmg: 5, n: 2, gap: 3, at: 20 }] }).map((s) => [s.shot.look, s.at])).toEqual([["beam", 10], ["missile", 20], ["missile", 23]]);
  });
});

describe("格闘の書き方", () => {
  const swung = (...stages: Parameters<typeof vocabulary.thrust>[0]["stages"][number][]): MeleeStage[] => machine("halyard", halyardRules, { ...halyardStrings, f: vocabulary.thrust({ stages: stages as never }) }, halyardWords).melee.f.stages;

  test("way のある段は、spot で当たり、leave のコマに exit へ抜ける", () => {
    const [a, b, c] = swung(
      { way: "back", start: 7, spot: [0, 8, 0], leave: 8, exit: [70, 25, 5], dmg: 30 },
      { way: "drop", start: 9, spot: [85, -6, 6], via: [[6, 85, -12, -14], [-4, 80, 2, 9]], leave: 13, exit: [85, -34, -14], dmg: 40 },
      { start: 12, dmg: 90 },
    );
    expect(a!.path).toEqual({ way: "back", keys: [[0, 0, 8, 0], [8, 70, 25, 5]] });
    expect(b!.path!.keys).toEqual([[-4, 80, 2, 9], [0, 85, -6, 6], [6, 85, -12, -14], [13, 85, -34, -14]]);
    expect(c!.path).toBeUndefined();
  });
  test("speed は、敵を斬り抜ける速さ", () => {
    expect(swung({ way: "through", start: 15, speed: 4, dmg: 80 })[0]!.path!.keys).toEqual([[0, 0, 8, 0], [9, 0, -28, 0], [24, 0, -48, 0]]);
  });
  test("times は、同じ段をくり返す", () => {
    expect(swung({ times: 4, start: 7, dmg: 20 }, { start: 12, dmg: 90 }).map((s) => s.dmg)).toEqual([20, 20, 20, 20, 90]);
  });
  test("pounce は、上がるコマ数から、落ち始めと CPU の使う距離が決まる", () => {
    const made = machine("halyard", halyardRules, { ...halyardStrings, b: vocabulary.pounce({ up: 16, lift: 6, along: 1, hold: 2, speed: 3, sink: 4, blow: { dmg: 84 } }) }, halyardWords).melee.b as ActionDef;
    expect([made.start, made.glide!.to, made.dive!.from, made.use!.at]).toEqual([19, 16, 19, [0, 62]]);
  });
  test("名前のない機体の技は、いまの定義と同じ名札になる", () => {
    expect(MACHINES[0]!.branches.map((b) => b.to.id)).toEqual(["halyard.rush", "halyard.lift", "halyard.shot", "halyard.shot"]);
    expect((MACHINES[0]!.melee.n as MeleeDef).id).toBe("halyard.n");
  });
});
