import { type Button, CARDS, type Lever, MACHINES, type MachineSpec, type MoveCard, SYSTEM, forksOf, isMelee, machineIndex } from "../tuning.ts";
import { type Mark, markSvg } from "../ui/marks.ts";
import { esc } from "../ui/panels.ts";
import type { Action } from "./devices.ts";

interface Page {
  name: string;
  html: string;
}

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const seconds = (frames: number): string => String(Math.round((frames / SYSTEM.hz) * 10) / 10);
const list = (...lines: string[]): string => `<ul>${lines.map((t) => `<li>${t}</li>`).join("")}</ul>`;
const table = (...rows: string[][]): string => `<table>${rows.map((r) => `<tr>${r.map((t, i) => (i ? `<td>${t}</td>` : `<th>${t}</th>`)).join("")}</tr>`).join("")}</table>`;
const signs = (...rows: [Mark | "lock", string, string][]): string => `<table class="signs">${rows.map(([m, name, when]) => `<tr><td>${markSvg(m)}</td><th>${name}</th><td>${when}</td></tr>`).join("")}</table>`;
const ranked = MACHINES.filter((m) => !m.draft).sort((x, y) => y.cost - x.cost);
const cardsOf = (m: MachineSpec): MoveCard[] => [...CARDS.values()].filter((c) => MACHINES[c.machine] === m);
const calls = ranked.flatMap((m) => cardsOf(m).flatMap(({ def: d }) => (!isMelee(d) && d.assist ? [`<tr><th>${m.kana}</th><td>${d.label}</td><td>${d.help}</td></tr>`] : [])));

const named = (of: (m: MachineSpec) => unknown): string => ranked.filter(of).map((m) => m.kana).join("、");
const leapers = named((m) => !isMelee(m.melee.b));
const holders = named((m) => m.actions.main[0]!.loop);
const fliers = ranked.flatMap(({ morph, ...m }) => (morph ? [{ ...m, morph }] : []));

const PUSH: Record<Button, Action> = { main: "shot", melee: "melee", sub: "sub", spShot: "spShot", spMelee: "spMelee" };
const LEAN: Record<Lever, string> = { fore: "前", side: "横", back: "後ろ" };
const KINDS: readonly [Button, Lever | undefined, string, string][] = [
  ["melee", "fore", "乱舞", "威力が高い。終わるまで動けないので、もう一人の敵が遠いときに出す"],
  ["melee", "back", "打ち上げ", "すぐ終わる。浮いた敵へ、続けて当てられる"],
  ["melee", "side", "斬り抜け", "敵の後ろへ抜けて、もう一人の敵から離れる"],
  ["main", undefined, "接射", "すぐ終わる強制ダウン。狙われているときは、これで切り上げる"],
  ["spMelee", undefined, "大技", "その機体でいちばん重い。終わるまで何もできない"],
];
const owners = (press: Button, lever?: Lever): string => {
  const has = ranked.filter((m) => forksOf(machineIndex(m.id), "melee.n").some((b) => b.press === press && b.lever === lever));
  const rest = ranked.filter((m) => !has.includes(m));
  return rest.length > 2 ? has.map((m) => m.kana).join("、") : `${rest.map((m) => m.kana).join("、")} のほか全機`;
};
const others = ranked.flatMap((m) => m.branches.filter((b) => !b.from.includes("melee.n")).map((b) => ({
  who: m.kana, from: cardsOf(m).filter((c) => b.from.includes(c.key as never) && (b.mode === undefined || c.mode < 0 || c.mode === b.mode)).map((c) => c.def.label).join("、"), press: b.press, hit: (b.when ?? "hit") === "hit", to: b.to,
})));

export function guidePages(label: (a: Action) => string, kind: "keys" | "pad"): Page[] {
  const k = (a: Action): string => `<kbd>${esc(label(a))}</kbd>`;
  const lever = kind === "pad" ? "十字ボタンか左スティック" : `${k("up")}${k("left")}${k("down")}${k("right")}`;
  const { landing, damage } = SYSTEM;
  return [
    { name: "基本の操作", html: table(
      ["移動", lever, "いつも、狙っている敵のいる方がレバーの前になる"],
      ["射撃 A", k("shot"), `溜めて離すと、別の一撃が出る。離すのが早くても、溜めは少しずつしか減らない${holders && "。押しているあいだ撃ち続ける機体は、撃ちながら溜まる"}`],
      ["格闘 B", k("melee"), "レバーの前、横、後ろで技が変わる。溜めて離す技を持つ機体もいる"],
      ["ジャンプ C", k("jump"), "続けて2回で、ブーストダッシュ"],
      ["サーチ D", k("search"), "狙う敵を変える"],
      ["サブ射撃 A+B", k("sub"), "サブ射撃、特殊射撃、特殊格闘は、レバーで別の技になる機体がいる"],
      ["特殊射撃 A+C", k("spShot"), ""], ["特殊格闘 B+C", k("spMelee"), ""],
      ["覚醒 A+B+C", k("burst"), "ゲージが半分から使える。覚醒中にもう一度押すと、一度だけの大技"],
      ["指示", k("order"), "相方の動き方を変える。人の相方には合図になる"], ["ポーズ", k("pause"), ""],
      ["印", `<kbd>${kind === "pad" ? "R3" : "M"}</kbd>`, "気になった瞬間を、対戦ログに残す。ほかの操作に割り当てているあいだは付かない"]) },
    { name: "動きの操作", html: list(
      "ジャンプを2回でブーストダッシュ。レバーかジャンプを入れ続けるとのびる",
      "レバーを同じ方向へ2回でステップ。出した瞬間に、向かってくる弾と格闘の誘導が切れる。2回目を入れたままにすると、少しだけ長く続く",
      "同じ方向へは、続けてステップを出せない。別の方向へなら、途中からでも出せる",
      "慣性ジャンプ: ダッシュ中にレバーを離してジャンプすると、勢いのまま遠くへ跳ぶ。跳んだ後は、進む向きへ入れると伸び、横で曲がり、逆で止まる。レバーを入れたまま跳ぶと低くなる",
      "下、上とレバーを入れると盾。正面を守り、受けるとブーストが少し戻る",
      "ダッシュ中の格闘は、敵の横を斬り抜けるか、体ごとぶつかる",
      ...(leapers ? [`${leapers}は、レバーを後ろに入れた格闘で、跳び上がって斬り下ろす。地面に着いた瞬間に、ステップで抜けられる`] : [])) },
    { name: "受け身と起き上がり", html: list(
      `吹き飛んでいる間に ${k("jump")} を押すと、倒れる前に立て直す。早めに押しておけば、立て直せるようになった瞬間に出る。押したままでもよい`,
      "レバーを入れていると、その方向へ跳ぶ。地面が近いと、その方向へ滑る。入れなければ、その場で立て直す",
      "向かってくる弾と格闘の誘導が切れ、ブーストは半分まで戻る。無敵はなく、着地の隙で終わる",
      "叩きつけられたとき、跳ね返っているとき、強制ダウンのときは出ない",
      `倒れたら、${k("jump")} かレバーで跳ね起きる。レバーの方向へ跳ぶ`,
      "倒れている間と起き上がった直後は無敵。攻撃すると早く切れる。敵が近いときは、受け身を取らずに倒れてから起きる方が安全なこともある") },
    { name: "読み合いの中心", html: list(
      `着地すると動けない時間がある。ブーストを使うほど長く、${landing.base}F から ${landing.overheat}F まで伸びる(60F で1秒)`,
      "使い切ると、ダッシュ、ステップ、ジャンプと、ブーストを使う技が出なくなる。残るのは、射撃と格闘と盾",
      "相手の着地に合わせて撃つ。自分の着地は、陰か、相手が別の方を見ているときに取る",
      "狙っている敵を囲む印が赤い間は、弾が誘導する。緑は誘導しない。黄色は無敵、点線は物に隠れている",
      "誘導するかどうかは、ボタンを押した瞬間の色で決まる。そのあと狙う敵を変えても、技は最後まで元の敵を狙う") },
    { name: "技のつなぎ", html: list(
      "足の止まる武装を足の止まらない武装へつなぐと、撃ちながら落ちられる。着地をずらす基本の手",
      "印が赤いときに出した技からつなぐと、途中で緑に変わっても、つないだ弾は誘導する",
      "チャージショットは、射撃、格闘、アシスト、飛び起きの途中を打ち切って出せる。盾、受け身、着地の間は出せない",
      "格闘中のステップは、多くブーストを使う代わりに攻撃の戻りを消す",
      `つないで出した射撃は威力が ${pct(1 - damage.cancelRate)} 下がる。足を止めない主射とチャージショットは下がらない`) },
    { name: "格闘からの派生", html: `${list("当てた格闘の途中でボタンを押すと、別の技へ変わる。早めに押しておけば、当たった瞬間に出る。外したときと、最後の段からは出ない")}<table>${KINDS.map(([press, lever, name, what]) => `<tr><td>${lever ? `${LEAN[lever]}＋` : ""}${k(PUSH[press])}</td><th>${name}</th><td>${what}<small>${owners(press, lever)}</small></td></tr>`).join("")}</table>` },
    { name: "ほかの技からの派生", html: `${list("格闘のほかにも、途中でボタンを押すと別の技へ続く技がある。「続けて」とある技は、当たらなくても出る")}<table>${others.map((o) => `<tr><th>${o.who}</th><td>${o.from}${o.hit ? "を当てて" : "に続けて"} ${k(PUSH[o.press])}</td><td>${o.to.label}<small>${o.to.help}</small></td></tr>`).join("")}</table>` },
    { name: "アシスト", html: `${list("支援機を呼ぶ武装。一人につき同時に一組で、次を呼ぶと前の機体は帰る", "支援機は撃たれると壊れる。弾は、支援機が帰ってから回復する")}<table>${calls.join("")}</table>` },
    ...(fliers.length ? [{ name: "変形", html: `${list(
      `${k("jump")} を押したまま、レバーを同じ方向へ2回で変形して飛ぶ。ブーストが続くあいだ、ダッシュより長く飛べる`,
      "飛んでいるあいだは、ダッシュ、ステップ、盾が出ない。誘導を切れないので、狙われたら解いてからステップを踏む",
      "技は変形中のものに替わる。変形中の技がないボタンを押すか、足の止まる技を出すと解ける")}${table(
      ["曲がる", lever, "前へ2回で、狙っている敵の方へ急に向き直る"], ["昇る、降りる", k("jump"), "押しているあいだ昇る。2回押して押さえると降りる"], ["解く", "", "レバーとジャンプを両方放す。勢いのまま長く滑る"])}<table>${fliers.map((m) => `<tr><td>${m.cost}</td><th>${m.kana}</th><td>${m.morph.name}</td><td>${seconds((SYSTEM.boostMax - m.morph.cost) / m.morph.drain)}秒飛べる</td><td>${Object.values(m.morph.arms).map((d) => d.label).join("、")}</td></tr>`).join("")}</table>` }] : []),
    { name: "戦力とコスト", html: list(
      `両軍とも戦力は${SYSTEM.teamGauge}。撃墜されると、その機体のコストだけ減る`,
      "残りがコストに足りないと、減った耐久で出撃する。落ちる順番も作戦になる",
      `${seconds(SYSTEM.matchFrames)}秒で決着がつかないと引き分け`) },
    { name: "機体", html: `<table>${ranked.map((m) => `<tr><td>${m.cost}</td><th>${m.kana}</th><td>${m.role}</td><td>${m.character.unique}</td></tr>`).join("")}</table>` },
    { name: "相方への指示", html: `${list(`CPU の相方は、レバーを入れながら ${k("order")} を押すと動き方が変わる。次の指示を出すまで続く`, "人の相方には、同じ言葉が合図として届く。相方からの合図は、左上の相方の耐久の下と、相方の機体の上に出る")}${table(
      ["マエへ", k("up"), "近い間合いへ詰めて、格闘を増やす"], ["サガレ", k("down"), "離れて戦い、格闘を控える"], ["ジユウ", `${k("left")}${k("right")}`, "機体の得意な間合いで戦う"], ["ネライ", "入れない", "自分が狙っている敵を、一緒に狙う"])}` },
    { name: "戦闘中の画面", html: table(
      ["上", "両軍の残りの戦力と、残り時間。帯の縞は、自分か狙っている敵が落ちると減る分"],
      ["左上", "相方の耐久。その下に、ブーストと覚醒ゲージ、出した指示と相方からの合図"],
      ["右上", "敵の耐久。三角が付いた方を狙っている。「ラスト」と出た機体が落ちると、そこで決着がつく"],
      ["機体の縁", "敵は赤、相方は水色。狙っている敵は縁が太く、物に隠れても桃色に透けて見える"],
      ["狙いの印の上", "狙っている敵の状態。ムテキは攻撃が当たらない。オトリは、誘導する弾が敵の残した像へ曲がる。シャヘイは物に隠れている。ドンソクは足が鈍っている"],
      ["機体の左", "ブーストの残り。数字は、あと何回ダッシュできるか"],
      ["機体の右", "溜めの進み具合。溜めている間だけ出て、点滅したら、離すと撃てる"],
      ["左の丸", "上から見た位置。上が画面の奥で、内側の輪は、弾が誘導する距離。狙ってくる敵とは赤い線でつながる"],
      ["左下", "自分の耐久と覚醒ゲージ"],
      ["右下", "武装と残りの弾。溜A と 溜B は、溜めて離す技。▲▼◀▶ は、その向きへレバーを入れると別の技になる印"]) },
    { name: "画面と音の警告", html: `${list("赤は攻撃が来ている合図、黄は狙われている合図。前から来る攻撃は残り時間の下に、見えていない攻撃は来る方向の画面の端に出る", "印は攻撃の種類。近いほど大きく、速く脈打つ")}${signs(
      ["lock", "狙われている", "敵の弾が誘導する距離に入った"], ["shot", "射撃", "自分へ向かう弾が飛んでいる"], ["laser", "照射", "太い光を撃っている。撃つ前の長い構えでは黄で出る"], ["missile", "ミサイル", "曲がって追ってくる弾が飛んでいる"], ["melee", "格闘", "敵が斬り込んでいる"], ["mine", "機雷", "すぐ近くに機雷が浮いている"])}${list(
      "見えている敵が攻撃を始めると、その敵の印のそばにも種類が出る", "高い二つの音は狙われた合図、続く音は攻撃が来ている合図、重い金属音は当たった音。後ろからの警告は低く鳴る")}` },
    { name: "トレーニング", html: list(
      `${k("pause")} で、相手の行動と画面の表示を選ぶ`,
      kind === "keys" ? "<kbd>R</kbd> を押すと、自分の操作が相手の機体に入る。もう一度押すと、その動きを相手がくり返す" : "ポーズの「相手の行動を記録する」を選ぶと、自分の操作が相手の機体に入る。終えると、その動きを相手がくり返す",
      `${k("order")} で、二人の位置と耐久を始めの状態に戻す`) },
  ];
}
