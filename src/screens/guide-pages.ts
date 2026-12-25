import type { Action } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import { ALERT, GOLD, NEAR, SALT, icon, markSvg, type Mark } from "#/lettering/index.ts";
import { MACHINES, REACTIONS, SYSTEM, forksOf, type Button, type Lever } from "#/tuning/index.ts";

interface Page {
  name: string;
  html: string;
}

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const table = (...rows: readonly (readonly string[])[]): string =>
  `<table>${rows.map((r) => `<tr>${r.map((t, i) => (i ? `<td>${t}</td>` : `<th>${t}</th>`)).join("")}</tr>`).join("")}</table>`;
const pictured = (...rows: readonly (readonly [string, string, string])[]): string =>
  `<table class="signs">${rows.map(([svg, name, when]) => `<tr><td>${svg}</td><th>${name}</th><td>${when}</td></tr>`).join("")}</table>`;
const ring = (color: string, dash = ""): string =>
  `<svg class="ring" viewBox="-19 -19 38 38" aria-hidden="true"><circle r="13" fill="none" stroke="${color}" stroke-width="5" ${dash && `stroke-dasharray="${dash}"`} /></svg>`;
const LEVERS = `<svg class="ring" viewBox="-19 -19 38 38" aria-label="上下左右の三角">${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M0 -17L6.5 -7H-6.5Z" />`).join("")}</svg>`;
const fact = (text: string): string => `<p class="fact">${icon("warn")}${text}</p>`;

const LEAN: Record<Lever, string> = { fore: "前＋", side: "横＋", back: "後ろ＋" };
const PUSH: Record<Button, Action> = {
  main: "shot",
  melee: "melee",
  sub: "sub",
  spShot: "spShot",
  spMelee: "spMelee",
};
const FORKS: readonly [name: string, press: Button, lever: Lever | undefined, what: string][] = [
  ["乱舞", "melee", "fore", "格闘が得意な機体の大技。終わるまで動けない"],
  ["打ち上げ", "melee", "back", "すぐ終わり、続けて当てられる"],
  ["斬り抜け", "melee", "side", "敵の後ろへ抜ける"],
  ["接射", "main", undefined, "すぐ終わる強制ダウン"],
  ["大技", "spMelee", undefined, "いちばん重い。終わるまで動けない"],
];
const common = FORKS.filter(([, press, lever]) =>
  MACHINES.some(
    (m, i) => !m.draft && forksOf(i, "melee.n").some((b) => b.press === press && b.lever === lever),
  ),
);

const HURT = Object.values(REACTIONS);
const held = HURT.flatMap((r) =>
  r.state === "knock"
    ? []
    : [
        [
          r.name,
          `${r.frames}F`,
          r.draws
            ? "撃った敵の方へ引かれる"
            : r.collapses
              ? "そのあと倒れる"
              : r === REACTIONS.hold
                ? "つかんだ敵に運ばれる"
                : "",
        ],
      ],
);
const thrown = HURT.flatMap((r) =>
  r.state === "knock" && r.ukemi ? [[r.name, `${r.ukemi}F`, "そのあと受け身を取れる"]] : [],
);
const felled = HURT.flatMap((r) => (r.state === "knock" && !r.ukemi ? [r.name] : []));

export function guidePages(label: (a: Action) => string, kind: "keys" | "pad"): Page[] {
  const k = (a: Action): string => `<kbd>${esc(label(a))}</kbd>`;
  const { landing, damage, stand } = SYSTEM;
  const warning = (
    m: Mark | "lock",
    name: string,
    when: string,
  ): readonly [string, string, string] => [markSvg(m), name, when];
  return [
    {
      name: "操作",
      html: table(
        [
          "移動",
          kind === "pad"
            ? "十字ボタンか左スティック"
            : `${k("up")}${k("left")}${k("down")}${k("right")}`,
          "前は、狙っている敵の方",
        ],
        ["射撃 A", k("shot"), "溜めて離すと、別の一撃"],
        ["格闘 B", k("melee"), "レバーの向きで技が変わる"],
        ["ジャンプ C", k("jump"), ""],
        ["サーチ D", k("search"), "狙う敵を変える"],
        ["サブ射撃 A+B", k("sub"), ""],
        ["特殊射撃 A+C", k("spShot"), ""],
        ["特殊格闘 B+C", k("spMelee"), ""],
        ["覚醒 A+B+C", k("burst"), "ゲージが半分から。覚醒中にもう一度で大技"],
        ["指示", k("order"), "相方の動き方を変える"],
        ["ポーズ", k("pause"), ""],
        ["印", `<kbd>${kind === "pad" ? "R3" : "M"}</kbd>`, "対戦ログに、その瞬間を残す"],
      ),
    },
    {
      name: "動き",
      html:
        table(
          ["ブーストダッシュ", `${k("jump")}${k("jump")}`, "レバーを入れると伸びる"],
          ["ステップ", "同じ方向へ2回", "弾と格闘の誘導を切る"],
          ["慣性ジャンプ", `ダッシュ中に ${k("jump")}`, "レバーを離すと遠くへ跳ぶ"],
          ["盾", "下、上", "正面を守り、ブーストが戻る"],
          ["受け身", `吹き飛び、落ち始めたら ${k("jump")}`, "レバーの方向へ跳ぶか滑る"],
          ["起き上がり", `倒れて ${k("jump")}`, "攻撃するまで無敵"],
          ["着地の硬直", `${landing.base}F 〜 ${landing.overheat}F`, "ブーストを使うほど長い"],
        ) + fact("ブーストが切れると、射撃と格闘と盾しか出ない"),
    },
    {
      name: "当たったとき",
      html: `<h3>その場で動けない</h3>${table(...held)}<h3>飛ばされる</h3>${table(...thrown)}${fact(`${felled.join("、")}では、受け身を取れない`)}`,
    },
    {
      name: "技",
      html: `<h3>つなぎ</h3>${table(
        ["落ちながら撃つ", "足の止まる技から、止まらない技へ", "着地をずらす"],
        ["隙を消す", `${k("shot")} を溜めておき、技の途中で離す`, "戻りを打ち切る"],
        ["格闘を続ける", "当てた格闘をステップで切る", "別の格闘か射撃へつながる"],
        ["格闘を切り替える", `当てている途中に、レバー＋${k("melee")}`, "行き先は機体ごとに違う"],
      )}${fact(`つないだ射撃は、威力が ${pct(1 - damage.cancelRate)} 下がる`)}<h3>格闘を当てている途中</h3>${table(...common.map(([name, press, lever, what]) => [name, `${lever ? LEAN[lever] : ""}${k(PUSH[press])}`, what]))}`,
    },
    ...(MACHINES.some((m) => m.morph && !m.draft)
      ? [
          {
            name: "変形",
            html:
              table(
                ["変形", `${k("jump")} を押したまま、同じ方向へ2回`, "ダッシュより長く飛ぶ"],
                ["向き直る", "前へ2回", "狙っている敵へ急に曲がる"],
                ["昇る", `${k("jump")} を押し続ける`, ""],
                ["降りる", `${k("jump")} を2回、押し続ける`, ""],
                ["解く", `レバーと ${k("jump")} を放す`, "勢いのまま滑る"],
              ) + fact("変形中は、ダッシュもステップも盾も出ない"),
          },
        ]
      : []),
    {
      name: "照準と警告",
      html: `<h3>照準の色</h3>${pictured(
        [ring(ALERT), "赤", "弾が誘導する"],
        [ring(NEAR), "緑", "弾が誘導しない"],
        [ring(GOLD), "黄", "攻撃が当たらない"],
        [ring(SALT, "8 5.6"), "点線", "物に隠れている"],
      )}${fact("誘導は、撃った瞬間の色で決まる")}<h3>自分へ向かう攻撃</h3>${pictured(
        warning("lock", "狙われている", "敵の弾が誘導する距離"),
        warning("shot", "射撃", "弾が向かってくる"),
        warning("laser", "照射", "太い光"),
        warning("missile", "ミサイル", "曲がって追ってくる"),
        warning("melee", "格闘", "斬り込んでくる"),
        warning("mine", "機雷", "すぐ近くに浮いている"),
      )}<h3>印の色と警告音</h3>${pictured(
        [ring(ALERT), "赤", "いまの動きのままだと当たる"],
        [ring(GOLD), "黄", "狙われている。止まると当たる"],
        [icon("loud"), "高い音が2回", "避けるならいま"],
        [icon("loud"), "ベル", "敵の2機に同時に狙われた"],
      )}`,
    },
    {
      name: "画面の言葉",
      html: `<h3>試合</h3>${table(
        ["ムテキ", "攻撃が当たらない"],
        ["オトリ", "誘導する弾が、残した像へ曲がる"],
        ["シャヘイ", "物に隠れている"],
        ["ドンソク", "足が鈍っている"],
        ["ラスト", "落とすと決着"],
        ["ハイスイ", "追い込まれて強くなっている"],
        [LEVERS, "その向きへ入れると、別の技"],
      )}<h3>機体選択の図</h3>${table(
        ["点の並び", "0.1秒ごとの位置。間が広いほど速い"],
        ["点線", "動きが変わる、ほかの形態"],
        ["薄い線", "ほかの機体"],
        ["黄の帯", "得意な距離"],
        ["赤い印", "赤ロックが届く距離"],
      )}`,
    },
    {
      name: "戦力と相方",
      html: `<h3>戦力</h3>${table(
        ["始まり", `両軍とも ${SYSTEM.teamGauge}`],
        ["撃墜されたとき", "機体のコストだけ減る"],
        ["残りがコストより少ないとき", "減った耐久で再出撃する"],
        ["0になったとき", "負け"],
        ["時間切れ", "多く残した方の勝ち"],
      )}<h3>ハイスイ</h3>${table(
        ["起きるとき", "落ちると負ける機体が、当てるか当てられたとき。1試合に1回"],
        [
          `${stand.frames / 60}秒のあいだ`,
          `攻撃が ${pct(stand.attack - 1)}、足が ${pct(stand.speed - 1)} 上がり、当てたダメージの ${pct(stand.mends)} だけ耐久が戻る`,
        ],
        ["波の膜", `受けたダメージを、${stand.shell} まで肩代わりする`],
      )}<h3>相方への指示</h3>${table(
        ["マエへ", `${k("up")}＋${k("order")}`, "近くで戦う"],
        ["サガレ", `${k("down")}＋${k("order")}`, "離れて戦う"],
        ["ジユウ", `${k("left")}＋${k("order")}`, "得意な間合いで戦う"],
        ["ネライ", k("order"), "同じ敵を狙う"],
      )}`,
    },
  ];
}
