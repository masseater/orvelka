import { MACHINES } from "../tuning.ts";
import { type Action, type Devices, labelOf } from "./devices.ts";

export interface Page {
  name: string;
  html: string;
}

export function guidePages(d: Devices): Page[] {
  const k = (a: Action): string => `<b>${labelOf(d.bindings.keysA[a])}</b>`;
  const p = (a: Action): string => `<b>${labelOf(d.bindings.pad0[a])}</b>`;
  const both = (a: Action): string => `${k(a)}(パッド ${p(a)})`;
  return [
    { name: "基本の操作", html: `<ul>
<li>移動 ${k("up")}${k("left")}${k("down")}${k("right")}。レバーは、いつも狙っている敵を前とする</li>
<li>射撃 A ${both("shot")}、格闘 B ${both("melee")}、ジャンプ C ${both("jump")}、狙う敵を変える ${both("search")}</li>
<li>A+B でサブ射撃、A+C で特殊射撃、B+C で特殊格闘。1つのボタンでも出る: ${both("sub")}、${both("spShot")}、${both("spMelee")}</li>
<li>A+B+C か ${both("burst")} で覚醒。覚醒中にもう一度押すと、一度だけの大技</li>
<li>A か B を押し続けて離すと、チャージ攻撃</li>
<li>格闘はレバーの前、横、後ろで技が変わる。ダッシュ中は通り抜ける格闘になる</li></ul>` },
    { name: "動きの操作", html: `<ul>
<li>ジャンプを2回でブーストダッシュ。レバーかジャンプを入れ続けるとのびる</li>
<li>レバーを同じ方向へ2回でステップ。向かってくる弾と格闘の誘導が切れる</li>
<li>格闘中のステップは、多くブーストを使う代わりに攻撃の戻りを消す</li>
<li>下、上とレバーを入れると盾。正面を守り、受けるとブーストが少し戻る</li>
<li>ジャンプの直前の速さは引き継がれる。ダッシュ、ステップから跳ぶと遠くへ飛べる</li></ul>` },
    { name: "読み合いの中心", html: `<ul>
<li>着地すると動けない時間がある。ブーストを使うほど長く、使い切ると最も長い</li>
<li>相手の着地に合わせて撃つ。自分の着地は、陰か、相手が別の方を見ているときに取る</li>
<li>足の止まる武装を足の止まらない武装へつなぐと、落ちながら撃てる</li>
<li>画面の赤い輪は、弾が誘導する距離。緑のときは誘導しない</li></ul>` },
    { name: "戦力とコスト", html: `<ul>
<li>両軍とも戦力は6000。撃墜されると、その機体のコストだけ減る</li>
<li>残りがコストに足りないと、減った耐久で出撃する。落ちる順番も作戦になる</li>
<li>210秒で決着がつかないと引き分け</li></ul>` },
    { name: "機体", html: `<table>${[...MACHINES].sort((x, y) => y.cost - x.cost).map((m) => `<tr><td>${m.cost}</td><th>${m.kana}</th><td>${m.role}</td></tr>`).join("")}</table><p>武装は出撃の画面で機体を選ぶと出る</p>` },
    { name: "継ぎ縄", html: `<ul>
<li>相方が当てた敵へ2秒以内に攻撃を重ねると、下がった威力が半分戻り、二人の覚醒が溜まる</li>
<li>着地の硬直は変わらない。二人で同じ敵を見る理由になる</li></ul>` },
    { name: "相方への指示", html: `<ul>
<li>${both("order")} とレバー上で前へ、下で下がる、横で自由、レバーなしで狙いを合わせる</li></ul>` },
    { name: "画面と音の警告", html: `<ul>
<li>画面の端の矢印が、来る攻撃の方向。印は射撃、照射、ミサイル、格闘、機雷で違う</li>
<li>高い二つの音は狙われた合図、続く音は攻撃が来ている合図、重い金属音は当たった音。後ろからの警告は低く鳴る</li></ul>` },
    { name: "トレーニング", html: `<ul>
<li>ポーズで相手の行動と表示を選ぶ。<b>R</b> で相手の行動を記録し、もう一度押すとくり返し再生する。<b>T</b> で位置を戻す</li></ul>` },
  ];
}
