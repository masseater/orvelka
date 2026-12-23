import { writeFileSync } from "node:fs";
import { rig } from "../tests/drive.ts";
import { CARDS, MACHINES, fallsOf, machineIndex } from "../src/tuning.ts";

const KEY = { main: "A", sub: "A+B", spShot: "A+C", spMelee: "B+C", chargeShot: "A長押し", chargeMelee: "B長押し", super: "覚醒中にA+B+C" };
const ARROW = { fore: "↑", side: "←→", back: "↓" };
const STYLE = { n: "B", f: "↑B", s: "←→B", b: "↓B", d: "ダッシュ中B" };
const AIM = { poke: "牽制", punish: "着地を撃つ", ward: "近づく敵を止める", enter: "近づく", setup: "置く", flee: "離れる", cover: "相方をかばう", aid: "相方を助ける", power: "強化、切り替え" };
const WHEN = { start: "すぐ", fire: "撃ってから", last: "撃ち切ってから", hit: "当ててから" };
const GROUP = { main: "主射", sub: "サブ", spShot: "特殊射撃", spMelee: "特殊格闘", chargeShot: "チャージショット", melee: "格闘", step: "ステップ", jump: "ジャンプ" };

const cards = [...CARDS.values()];
const own = (i) => cards.filter((c) => c.machine === i);
const name = (id) => MACHINES[machineIndex(id)].name;
const command = (c) => {
  const [head, lean] = c.key.split(".");
  return c.weapon === "melee" ? STYLE[lean] : `${lean ? ARROW[lean] : ""}${KEY[head]}`;
};
const target = (i, key) => own(i).filter((c) => c.key === key && !key.startsWith("melee")).map((c) => c.def.label).join("/") || (key.startsWith("melee.") ? STYLE[key.at(-1)] : GROUP[key]);
const next = (i, c) => {
  const by = new Map();
  for (const [from, when, to, mode] of MACHINES[i].routes) {
    if ((from !== c.key && from !== c.weapon) || when === "never" || (mode !== undefined && c.mode >= 0 && c.mode !== mode)) continue;
    const word = `${typeof when === "number" ? `${when}Fから` : WHEN[when]}${mode !== undefined && c.mode < 0 ? `(${MACHINES[i].modes[mode].name})` : ""}`;
    by.set(word, [...(by.get(word) ?? []), ...to.map((k) => target(i, k))]);
  }
  return [...by].map(([word, to]) => `${word} ${[...new Set(to)].join("、")}`).join("。");
};
const ammo = (c) => {
  const a = c.def.ammo;
  if (a) return `${a.max}発、${Math.round(a.reload / 6) / 10}秒で${a.mode === "all" ? "全部" : "1発"}`;
  return c.base !== c.id && CARDS.get(c.base).def.ammo ? `${CARDS.get(c.base).def.label}と共用` : "";
};
const travel = (m) => {
  const r = rig([m, null, 0, null], { dist: 900 });
  const f = r.w.fighters[0];
  let end = 0;
  r.play(["6C 6 6C 6*11 5*2 C 6C*7 6*200"], 120, () => {
    if (!end && r.log.some((e) => e.t === "land" && e.a === 0)) end = f.x;
  });
  return Math.round(end);
};
const falls = (i) => [...new Set(MACHINES[i].modes.flatMap((_, k) => fallsOf(i, k).map(([from]) => from.def.label)))].join("、") || "なし";
const helpers = (i) => [...new Set(own(i).flatMap((c) => c.def.assist?.map((s) => (s.unit === "barge" ? "艀" : name(s.unit))) ?? []))].join("、") || "なし";

const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${" --- |".repeat(head.length)}`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const page = `# 機体の特性

機体ごとの狙いと、それを支える数値の比較。\`node tools/roster.mjs\` が \`src/tuning/machines/\` から書き出すので、直すのは定義のほう。

- 値の意味と書き方は [definitions.md](definitions.md)
- 総当たりで測った勝率は [results.md](results.md)

## 12機の比較

${table(["機体", "コスト", "役割", "得意な距離(m)", "耐久", "ダッシュ", "赤ロック(m)", "慣性ジャンプ(m)", "着地をごまかせる技", "呼ぶ支援機"], MACHINES.map((m, i) =>
    [m.name, m.cost, m.role, m.character.range.join("〜"), m.hp, m.dashes, m.lock, travel(i), falls(i), helpers(i)]))}

着地をごまかせる技は、足の止まらない射撃へつないで、撃ちながら落ちられるもの。

## 相性の狙い

${table(["機体", "有利", "不利"], MACHINES.map((m) => [m.name, m.character.beats.map(name).join("、"), m.character.fears.map(name).join("、")]))}

${MACHINES.map((m, i) => `## ${m.name}

${m.character.plan}。

- 強み: ${m.character.strong.join("。")}
- 弱み: ${m.character.weak.join("。")}
- ほかにない仕組み: ${m.character.unique}
- 相方に求めること: ${m.character.partner}
- アシスト: ${m.character.assist}

${table(["技", "入力", "使いどころ", "距離(m)", "弾", "つながる先"], own(i).filter((c) => c.weapon !== "melee" && c.weapon !== "counter").map((c) =>
    [`${c.def.label}${c.mode >= 0 ? `(${m.modes[c.mode].name})` : ""}`, command(c), c.def.use ? AIM[c.def.use.for] : "決め手", c.def.use && c.def.use.at[1] < 400 ? c.def.use.at.join("〜") : "", ammo(c), next(i, c)]))}
`).join("\n")}`;

if (process.argv.includes("--print")) process.stdout.write(page);
else writeFileSync(new URL("../docs/machines.md", import.meta.url), page);
