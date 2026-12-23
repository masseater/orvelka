import { MACHINES, SYSTEM, actionsOf, variantsOf } from "../tuning.ts";
import { type Mark, markSvg } from "../ui/marks.ts";
import { esc } from "../ui/panels.ts";
import type { Action } from "./devices.ts";

export interface Page {
  name: string;
  html: string;
}

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const seconds = (frames: number): string => String(Math.round((frames / SYSTEM.hz) * 10) / 10);
const list = (...lines: string[]): string => `<ul>${lines.map((t) => `<li>${t}</li>`).join("")}</ul>`;
const table = (...rows: string[][]): string => `<table>${rows.map((r) => `<tr>${r.map((t, i) => (i ? `<td>${t}</td>` : `<th>${t}</th>`)).join("")}</tr>`).join("")}</table>`;
const signs = (...rows: [Mark | "lock", string, string][]): string => `<table class="signs">${rows.map(([m, name, when]) => `<tr><td>${markSvg(m)}</td><th>${name}</th><td>${when}</td></tr>`).join("")}</table>`;
const ranked = [...MACHINES].sort((x, y) => y.cost - x.cost);
const calls = ranked.flatMap((m) => [...new Set(actionsOf(m).flatMap((a) => (a ? [a, ...variantsOf(a).map(([, v]) => v)] : [])))].filter((a) => a.assist).map((a) => `<tr><th>${m.kana}</th><td>${a.label}</td><td>${a.help}</td></tr>`));

export function guidePages(label: (a: Action) => string, kind: "keys" | "pad"): Page[] {
  const k = (a: Action): string => `<kbd>${esc(label(a))}</kbd>`;
  const lever = kind === "pad" ? "十字ボタンか左スティック" : `${k("up")}${k("left")}${k("down")}${k("right")}`;
  const { landing, damage } = SYSTEM;
  return [
    { name: "基本の操作", html: table(
      ["移動", lever, "いつも、狙っている敵のいる方がレバーの前になる"],
      ["射撃 A", k("shot"), "溜めて離すと、別の一撃が出る。離すのが早くても、溜めは少しずつしか減らない"],
      ["格闘 B", k("melee"), "レバーの前、横、後ろで技が変わる。溜めて離す技を持つ機体もいる"],
      ["ジャンプ C", k("jump"), "続けて2回で、ブーストダッシュ"],
      ["サーチ D", k("search"), "狙う敵を変える"],
      ["サブ射撃 A+B", k("sub"), "サブ射撃、特殊射撃、特殊格闘は、レバーで別の技になる機体がいる"],
      ["特殊射撃 A+C", k("spShot"), ""], ["特殊格闘 B+C", k("spMelee"), ""],
      ["覚醒 A+B+C", k("burst"), "ゲージが半分から使える。覚醒中にもう一度押すと、一度だけの大技"],
      ["指示", k("order"), "相方の動き方を変える"], ["ポーズ", k("pause"), ""]) },
    { name: "動きの操作", html: list(
      "ジャンプを2回でブーストダッシュ。レバーかジャンプを入れ続けるとのびる",
      "レバーを同じ方向へ2回でステップ。向かってくる弾と格闘の誘導が切れる",
      "慣性ジャンプ: ダッシュの終わりにレバーを一度離してジャンプし、すぐ行きたい向きへ入れると、勢いを保って遠くへ跳べる。レバーを入れたまま跳ぶと、低く短くなる",
      "下、上とレバーを入れると盾。正面を守り、受けるとブーストが少し戻る",
      "格闘中のダッシュは通り抜ける格闘になる") },
    { name: "読み合いの中心", html: list(
      `着地すると動けない時間がある。ブーストを使うほど長く、${landing.base}F から ${landing.overheat}F まで伸びる(60F で1秒)`,
      "相手の着地に合わせて撃つ。自分の着地は、陰か、相手が別の方を見ているときに取る",
      "画面の赤い輪は、弾が誘導する距離。緑のときは誘導しない") },
    { name: "技のつなぎ", html: list(
      "足の止まる武装を足の止まらない武装へつなぐと、撃ちながら落ちられる。着地をずらす基本の手",
      "チャージショットは、射撃、格闘、アシスト、飛び起きの途中を打ち切って出せる。盾、受け身、着地の間は出せない",
      "格闘中のステップは、多くブーストを使う代わりに攻撃の戻りを消す",
      `つないで出した射撃は威力が ${pct(1 - damage.cancelRate)} 下がる。足を止めない主射とチャージショットは下がらない`) },
    { name: "アシスト", html: `${list("支援機を呼ぶ武装。一人につき同時に一組で、次を呼ぶと前の機体は帰る", "支援機は撃たれると壊れる。弾は、支援機が帰ってから回復する")}<table>${calls.join("")}</table>` },
    { name: "戦力とコスト", html: list(
      `両軍とも戦力は${SYSTEM.teamGauge}。撃墜されると、その機体のコストだけ減る`,
      "残りがコストに足りないと、減った耐久で出撃する。落ちる順番も作戦になる",
      `${seconds(SYSTEM.matchFrames)}秒で決着がつかないと引き分け`) },
    { name: "機体", html: `<table>${ranked.map((m) => `<tr><td>${m.cost}</td><th>${m.kana}</th><td>${m.role}</td><td>${m.character.unique}</td></tr>`).join("")}</table>` },
    { name: "相方への指示", html: `${list(`CPU の相方は、レバーを入れながら ${k("order")} を押すと動き方が変わる。次の指示を出すまで続く`)}${table(
      ["マエへ", k("up"), "近い間合いへ詰めて、格闘を増やす"], ["サガレ", k("down"), "離れて戦い、格闘を控える"], ["ジユウ", `${k("left")}${k("right")}`, "機体の得意な間合いで戦う"], ["ネライ", "入れない", "自分が狙っている敵を、一緒に狙う"])}` },
    { name: "画面と音の警告", html: `${list("見えていない攻撃は、来る方向の画面の端に矢印と印が出る。近いほど大きく、赤くなる")}${signs(
      ["lock", "狙われている", "敵の弾が誘導する距離に入った"], ["shot", "射撃", "自分へ向かう弾が飛んでいる"], ["laser", "照射", "太い光を撃っている。撃つ前の長い構えでも出る"], ["missile", "ミサイル", "曲がって追ってくる弾が飛んでいる"], ["melee", "格闘", "敵が斬り込んでいる。見えている敵の上にも出る"], ["mine", "機雷", "すぐ近くに機雷が浮いている"])}${list(
      "高い二つの音は狙われた合図、続く音は攻撃が来ている合図、重い金属音は当たった音。後ろからの警告は低く鳴る")}` },
    { name: "トレーニング", html: list(
      `${k("pause")} で、相手の行動と画面の表示を選ぶ`,
      kind === "keys" ? "<kbd>R</kbd> を押すと、自分の操作が相手の機体に入る。もう一度押すと、その動きを相手がくり返す" : "ポーズの「相手の行動を記録する」を選ぶと、自分の操作が相手の機体に入る。終えると、その動きを相手がくり返す",
      `${k("order")} で、二人の位置と耐久を始めの状態に戻す`) },
  ];
}
