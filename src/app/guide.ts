import { MACHINES, SYSTEM, actionsOf, variantsOf } from "../tuning.ts";
import { esc } from "../ui/panels.ts";
import type { Action } from "./devices.ts";

export interface Page {
  name: string;
  html: string;
}

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const seconds = (frames: number): string => String(Math.round((frames / SYSTEM.hz) * 10) / 10);
const list = (...lines: string[]): string => `<ul>${lines.map((t) => `<li>${t}</li>`).join("")}</ul>`;
const ranked = [...MACHINES].sort((x, y) => y.cost - x.cost);
const calls = ranked.flatMap((m) => [...new Set(actionsOf(m).flatMap((a) => (a ? [a, ...variantsOf(a).map(([, v]) => v)] : [])))].filter((a) => a.assist).map((a) => `<tr><th>${m.kana}</th><td>${a.label}</td><td>${a.help}</td></tr>`));

export function guidePages(label: (a: Action) => string, kind: "keys" | "pad"): Page[] {
  const k = (a: Action): string => `<kbd>${esc(label(a))}</kbd>`;
  const lever = kind === "pad" ? "十字ボタンか左スティック" : `${k("up")}${k("left")}${k("down")}${k("right")}`;
  const { line, landing, damage, splice } = SYSTEM;
  return [
    { name: "基本の操作", html: list(
      `移動は ${lever}。レバーは、いつも狙っている敵を前とする`,
      `射撃 A ${k("shot")}、格闘 B ${k("melee")}、ジャンプ C ${k("jump")}、狙う敵を変える ${k("search")}`,
      `A+B か ${k("sub")} でサブ射撃、A+C か ${k("spShot")} で特殊射撃、B+C か ${k("spMelee")} で特殊格闘`,
      "格闘はレバーの前、横、後ろで技が変わる。サブ射撃、特殊射撃、特殊格闘も、レバーで別の技になる機体がいる",
      "A か B を溜めて離すと、チャージ攻撃。途中で離しても溜めは少しずつ減るだけで、押し直せば続きから溜まる",
      `A+B+C か ${k("burst")} で覚醒。覚醒中にもう一度押すと、一度だけの大技`) },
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
    { name: "綱", html: list(
      `二人は綱で結ばれている。ボタンは ${k("line")} の1つ。自分の着地は自分では救えない。救えるのは相方だけ`,
      `<b>引く</b>(短く押す): 相方が着地で動けないとき、ブーストが尽きて落ちているときに、手元へ引き上げる。自分のブーストを ${pct(line.haulCost / SYSTEM.boostMax)} 払い、相方は ${pct(line.haulGive / SYSTEM.boostMax)} もらう`,
      "引く間も誘導は切れない。被弾した後では間に合わない。敵の弾が綱を横切るか、引き手が撃たれると綱は切れ、相方は落ちる",
      "<b>張る</b>(押し続ける): 二人の間に見える綱が張り、歩きやダッシュで横切った敵をよろけさせる。ステップなら通れる。盾でも防げる",
      `使うと${seconds(line.cool)}秒は巻き直し。画面の右に、相方のブーストと綱の残りが出る。<b>ヒケ!</b> と出たら、相方が今撃たれようとしている`,
      "敵の綱も見える。引き上げを読んで綱を撃てば、二人の計画が崩れる") },
    { name: "継ぎ縄", html: list(`相方が当てた敵へ続けて攻撃を重ねると、下がった威力が半分戻り、二人の覚醒が溜まり、綱の巻き直しが${seconds(splice.wind)}秒縮む`) },
    { name: "相方への指示", html: list(`${k("order")} とレバー上で前へ、下で下がる、横で自由、レバーなしで狙いを合わせる`) },
    { name: "画面と音の警告", html: list(
      "画面の端の矢印が、来る攻撃の方向。印は射撃、照射、ミサイル、格闘、機雷で違う",
      "高い二つの音は狙われた合図、続く音は攻撃が来ている合図、重い金属音は当たった音。後ろからの警告は低く鳴る") },
    { name: "トレーニング", html: list("ポーズで相手の行動と表示を選ぶ。<b>R</b> で相手の行動を記録し、もう一度押すとくり返し再生する。<b>T</b> で位置を戻す") },
  ];
}
