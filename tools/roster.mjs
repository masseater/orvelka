import { writeFileSync } from "node:fs";
import { close, ready, rig, runway } from "../tests/drive.ts";
import { meleeOf } from "../src/sim/state.ts";
import { COST, HANDS, KIND } from "../src/tuning/language/kinds.ts";
import { holdersOf } from "./line.ts";
import { gaitOf } from "./tuner/gait.ts";
import { CARDS, MACHINES, SYSTEM, actionsOf, derived, fallsOf, isMelee, machineIndex, stretchOf, trunk } from "../src/tuning.ts";

const KEY = { main: "A", melee: "B", sub: "A+B", spShot: "A+C", spMelee: "B+C", chargeShot: "A長押し", chargeMelee: "B長押し", super: "覚醒中にA+B+C" };
const ARROW = { fore: "↑", side: "←→", back: "↓" };
const STYLE = { n: "B", f: "↑B", s: "←→B", b: "↓B", d: "ダッシュ中B" };
const AIM = { poke: "牽制", punish: "着地を撃つ", ward: "近づく敵を止める", enter: "近づく", setup: "置く", flee: "離れる", cover: "相方をかばう", aid: "相方を助ける", power: "強化、切り替え" };
const WHEN = { start: "すぐ", fire: "撃ってから", last: "撃ち切ってから", hit: "当ててから" };
const OPENS = { start: "途中でいつでも", fire: "撃ったあと", last: "撃ち切ったあと", hit: "当たったあと" };
const GROUP = { main: "主射", sub: "サブ", spShot: "特殊射撃", spMelee: "特殊格闘", chargeShot: "チャージショット", melee: "格闘", step: "ステップ", jump: "ジャンプ", morph: "変形" };

const cards = [...CARDS.values()];
const own = (i) => cards.filter((c) => c.machine === i);
const name = (id) => MACHINES[machineIndex(id)].name;
const command = (c) => (c.fly ? `変形中${KEY[trunk(c.key)]}` : c.weapon === "melee" ? STYLE[c.key.split(".")[1]] : `${c.lever ? ARROW[c.lever] : ""}${KEY[trunk(c.key)]}`);
const stringOf = { "melee.n": "N格", "melee.s": "横格" };
const origin = (i, b) => b.from.map((k) => stringOf[k] ?? own(i).filter((c) => c.key === k && (b.mode === undefined || c.mode < 0 || c.mode === b.mode)).map((c) => c.def.label).join("/")).join("、");
const press = (b) => `${b.lever ? ARROW[b.lever] : ""}${KEY[b.press]}`;
const moment = (b) => OPENS[b.when ?? "hit"] ?? `${b.when}Fから`;
const forkRows = (i, c) => {
  const by = Map.groupBy(c.forks, (b) => [press(b), moment(b), b.mode ?? ""].join());
  return [...by.values()].map(([b, ...more]) => [c.def.label, `${[b, ...more].map((q) => origin(i, q)).join("、")}${b.mode === undefined ? "" : `(${MACHINES[i].modes[b.mode].name})`}`, press(b), moment(b), damage(c), c.def.help]);
};
const damage = (c) => {
  const r = rig([c.machine, null, c.machine ? 0 : 1, null], { dist: (close(c) || c.weapon === "melee" ? 16 : 60) + runway(c) });
  Object.assign(r.w.fighters[1], { hp: 9999, hpMax: 9999 });
  const f = r.w.fighters[0];
  r.play([ready(f, c)]);
  for (let i = 0; i < 260; i++) r.play([isMelee(c.def) && meleeOf(f) === c.def && f.mHits && !f.next && f.mStage + 1 < c.def.stages.length && i % 2 ? "B" : "5"]);
  return r.log.filter((e) => e.t === "hit" && e.b === 0).reduce((n, e) => n + e.v, 0);
};
const target = (i, key) => own(i).filter((c) => c.key === key && !key.startsWith("melee")).map((c) => c.def.label).join("/") || (key.startsWith("melee.") ? STYLE[key.at(-1)] : GROUP[key]);
const next = (i, c) => {
  const by = new Map();
  for (const [from, when, to, mode] of MACHINES[i].routes) {
    if ((from !== c.key && from !== trunk(c.key)) || when === "never" || (mode !== undefined && c.mode >= 0 && c.mode !== mode)) continue;
    const word = `${typeof when === "number" ? `${when}Fから` : WHEN[when]}${mode !== undefined && c.mode < 0 ? `(${MACHINES[i].modes[mode].name})` : ""}`;
    const open = to.filter((k) => !c.fly || !k.startsWith("melee."));
    if (open.length) by.set(word, [...(by.get(word) ?? []), ...open.map((k) => target(i, k))]);
  }
  return [...by].map(([word, to]) => `${word} ${[...new Set(to)].join("、")}`).join("。");
};
const CAUSE = { melee: "格闘を当てる", block: "攻撃を防ぐ" };
const ammo = (c) => {
  const a = c.def.ammo;
  const time = a && Math.round(a.reload / 6) / 10;
  if (a) return [`${a.max}発`, a.mode === "land" ? "着地で全部" : `${a.mode === "hand" ? "撃ち切って押すと" : ""}${time}秒で${a.mode === "each" ? "1発" : "全部"}`, ...Object.entries(a.regain ?? {}).map(([k, n]) => `${CAUSE[k] ?? `${target(c.machine, k)}を出す`}と${n < a.max ? `${n}発` : "全部"}`)].join("、");
  const lender = actionsOf(MACHINES[c.machine])[c.slot];
  return lender?.ammo && lender.id !== c.id ? `${lender.label}と共用` : "";
};
const flight = (m) => {
  const q = m.morph;
  return `- 変形: ジャンプを押したまま、同じ向きへ2回入れると${q.name}になる。${Math.round((SYSTEM.boostMax - q.cost) / q.drain / 6) / 10}秒飛べる。レバーを戻すと解ける\n`;
};
const strides = MACHINES.flatMap((m, i) => m.modes.flatMap((q, k) => {
  if (k && !q.legs) return [];
  const g = gaitOf(i, k);
  return [[k ? `${m.name}(${q.name})` : m.name, Math.round(g.start), g.pace.toFixed(1), Math.round(g.round), Math.round(g.stop), `${Math.round(g.step)} / ${g.span}`, Math.round(g.climb), Math.round(g.fall), Math.round(g.leap), Math.round(g.bend)]];
}));
const falls = (i) => [...new Set(MACHINES[i].modes.flatMap((_, k) => fallsOf(i, k).map(([from]) => from.def.label)))].join("、") || "なし";
const helpers = (i) => [...new Set(own(i).flatMap((c) => c.def.assist?.map((s) => (s.unit === "barge" ? "艀" : name(s.unit))) ?? []))].join("、") || "なし";

const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${" --- |".repeat(head.length)}`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const held = (i, hand) => [...new Set(holdersOf(i, hand).map((c) => c.def.label))].join("、") || "―";
const bases = [
  ...Object.entries(KIND).map(([kind, { name: title, hands }]) => [title, hands, (m) => m.kind === kind]),
  ...Object.entries(COST).filter(([, { hands }]) => hands.length).map(([cost, { hands }]) => [`コスト${cost}`, hands, (m) => m.cost === Number(cost)]),
].map(([title, hands, fits]) => `### ${title}\n\n${table(["機体", ...hands.map((h) => HANDS[h])], MACHINES.flatMap((m, i) => (fits(m) ? [[m.name, ...hands.map((h) => held(i, h))]] : [])))}`).join("\n\n");

const page = `# 機体の特性

機体ごとの狙いと、それを支える数値の比較。\`node tools/roster.mjs\` が \`src/tuning/machines/\` から書き出すので、直すのは定義のほう。

- 値の意味と書き方は [definitions.md](definitions.md)
- 総当たりで測った勝率は [results.md](results.md)

## ${MACHINES.length}機の比較

${table(["機体", "コスト", "種別", "役割", "得意な距離(m)", "耐久", "ダッシュ", "赤ロック(m)", "格闘が届く距離(m) N / 前 / 横", "着地をごまかせる技", "呼ぶ支援機"], MACHINES.map((m, i) =>
    [m.name, m.cost, KIND[m.kind].name, m.role, m.character.range.join("〜"), m.hp, m.dashes, m.lock, ["n", "f", "s"].map((k) => Math.round(stretchOf(m.melee[k]))).join(" / "), falls(i), helpers(i)]))}

着地をごまかせる技は、足の止まらない射撃へつないで、撃ちながら落ちられるもの。

## 基準の手

[種別](definitions.md#種別ごとの基準)と[コスト](definitions.md#コストごとの基準)が決める「必ず持つ手」を、どの技が受け持つか。

${bases}

## 動きの比較

${table(["機体", "0.2秒で進む(m)", "300m を走る(秒)", "曲がる半径(m)", "離してから止まるまで(m)", "ステップ(m / F)", "1秒で上がる(m)", "1秒で落ちる(m)", "慣性ジャンプ(m)", "空中で1秒に曲がる(度)"], strides)}

- どの2機を比べても、このうち4つ以上が15%を超えて違う。\`tests/gait.test.ts\` が確かめる
- 上がり続けられる時間、ダッシュを続けられる時間、着地の硬直は全機同じ
- 形態の行は、足の値が変わる形態だけ

## 表の読み方

- 威力は、立っている相手に最後まで当てたときの実測。派生技は、元の技の1段目からつないだ合計
- N格と横格の派生技は、最終段のほかなら、どの段からでも出る。早く押しておけば、当たった瞬間に出る
- どの機体でも、格闘中の前＋格闘は乱舞、後ろ＋格闘は打ち上げ、横＋格闘は斬り抜け、射撃はすぐ終わる強制ダウン、特殊格闘はその機体でいちばん重い技。外した機体は理由を書いてある

## 相性の狙い

${table(["機体", "有利", "不利"], MACHINES.map((m) => [m.name, m.character.beats.map(name).join("、"), m.character.fears.map(name).join("、")]))}

${MACHINES.map((m, i) => `## ${m.name}

${m.character.plan}。

- 動き: ${m.character.gait}
- 強み: ${m.character.strong.join("。")}
- 弱み: ${m.character.weak.join("。")}
- ほかにない仕組み: ${m.character.unique}
${m.morph ? flight(m) : ""}- 相方に求めること: ${m.character.partner}
- アシスト: ${m.character.assist}${m.character.exception ? `\n- 型から外した派生: ${m.character.exception}` : ""}

${table(["技", "入力", "使いどころ", "距離(m)", "弾", "つながる先"], own(i).filter((c) => !["melee", "counter", "branch"].includes(c.weapon)).map((c) =>
    [`${c.def.label}${c.mode >= 0 ? `(${m.modes[c.mode].name})` : ""}`, command(c), c.def.use ? AIM[c.def.use.for] : "決め手", c.def.use && c.def.use.at[1] < 400 ? c.def.use.at.join("〜") : "", ammo(c), next(i, c)]))}

${table(["格闘", "入力", "段", "出だし(F)", "威力"], own(i).filter((c) => c.weapon === "melee" && !derived(c)).map((c) => [c.def.label, command(c), isMelee(c.def) ? c.def.stages.length : 1, isMelee(c.def) ? c.def.stages[0].start : c.def.start, damage(c)]))}

${table(["派生技", "元の技", "押すボタン", "押せる間", "威力", "動き"], own(i).filter(derived).flatMap((c) => forkRows(i, c)))}
`).join("\n")}`;

if (process.argv.includes("--print")) process.stdout.write(page);
else writeFileSync(new URL("../docs/machines.md", import.meta.url), page);
