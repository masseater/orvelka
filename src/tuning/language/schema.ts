import { Schema, Struct } from "effect";
import { FEET, JETS, KIND, type Foot, type JetForm, type Kind } from "#/tuning/kinds.ts";
import {
  BULLETS,
  Button,
  Form,
  Frame,
  Key,
  Lever,
  Move,
  Rate,
  V3,
  When,
  act,
  flag,
  int,
  nameMoves,
  num,
  opt,
  says,
  swing,
} from "./fields.ts";

const DEEDS = ["call", "slide", "shift", "guard", "ram", "plunge"] as const;
const SWINGS = [
  "chain",
  "thrust",
  "circle",
  "smash",
  "through",
  "flurry",
  "launch",
  "pass",
  "combo",
  "dive",
] as const;
const tagged = <const N extends readonly string[], F extends Schema.Struct.Fields>(
  names: N,
  fields: F,
): { [K in N[number]]: Schema.TaggedStruct<K, F> } =>
  Object.fromEntries(
    names.map((n) => [n, Schema.TaggedStruct(n, fields).annotate({ identifier: n })]),
  ) as unknown as { [K in N[number]]: Schema.TaggedStruct<K, F> };
const swings = tagged(SWINGS, swing);
const moves = {
  ...tagged(BULLETS, act.shoot),
  ...tagged(DEEDS, act.deed),
  ...tagged(["pounce"], act.leap),
  ...swings,
};
nameMoves(Schema.Union(Object.values(moves)).annotate({ expected: "技の語（beam、slide など）" }));
const Swing = Schema.Union(Object.values(swings)).annotate({
  identifier: "Swing",
  expected: "格闘の語（chain、flurry など）",
});

const byMode = Schema.Record(Schema.String, Move).annotate({
  description: "形態ごとの技。基本の形態は base",
});
const shaped = Schema.Union([Move, byMode]);
const Branch = Schema.Struct({
  from: opt(Schema.Array(Key), "元の技。省くと N 格と横格"),
  press: says(Button, "押すボタン"),
  lever: opt(Lever, "入れるレバー。省くと、どの向きでもよい"),
  when: opt(When, "出せるようになる時機。省くと hit"),
  until: opt(Frame, "このコマまで出せる"),
  stages: opt(Schema.Array(int), "元の格闘の何段目から出せるか。省くと、最後の段の手前まで"),
  mode: opt(Form, "この形態のときだけ"),
  burst: flag("覚醒中だけ"),
  to: says(Move, "出る技"),
  also: opt(
    Schema.Array(
      Schema.Struct({ from: Schema.Array(Key), stages: opt(Schema.Array(int)), when: opt(When) }),
    ),
    "同じボタンで同じ技が出る、ほかの元の技",
  ),
}).annotate({ identifier: "Branch", description: "技の途中でボタンを押すと出る、派生技" });
const branches = Schema.Record(Schema.String, Branch);
const Legs = Schema.Struct({
  dash: says(num, "ダッシュの、出始めの速さ(m/コマ)"),
  cruise: says(num, "ダッシュを続けたときの速さ(m/コマ)"),
  fade: says(Frame, "dash から cruise へ落ち着くまでのコマ数"),
  veer: says(num, "ダッシュ中に曲がる角度(度/コマ)"),
  halt: says(Rate, "ダッシュをやめたときに失う勢いの割合"),
  stride: says(num, "ステップの長さの倍率"),
  snap: says(num, "ステップの終わりの速さの倍率"),
  light: says(Rate, "上がる速さ"),
  float: says(Rate, "落ちる遅さ"),
  ride: says(num, "慣性の残りやすさ"),
  steer: says(num, "空中でレバーが効く強さ"),
  low: says(num, "ダッシュのすぐあとに跳ぶ、低いジャンプの高さの倍率"),
  walk: says(num, "歩く速さ(m/コマ)"),
  turn: says(num, "歩きながら向きを変える角度(度/コマ)"),
});
const Shape = Schema.Struct({
  speed: says(num, "移動の速さの倍率"),
  dashes: says(int, "満タンのブーストで出せるダッシュの回数"),
  reach: opt(num, "格闘が届く長さの倍率"),
  legs: opt(Legs.mapFields(Struct.map(Schema.optionalKey)), "この形態のあいだだけ変わる足"),
});
const Craft = Schema.Struct({
  speed: says(num, "飛ぶ速さ(m/コマ)"),
  burst: says(num, "変形した瞬間の速さ(m/コマ)"),
  turn: says(num, "曲がる角度(度/コマ)"),
  climb: says(num, "上へ飛ぶ速さ(m/コマ)"),
  dive: says(num, "下へ飛ぶ速さ(m/コマ)"),
  cost: says(num, "変形に使うブースト"),
  drain: says(num, "飛ぶ間に、1コマごとに減るブースト"),
  slide: says(num, "変形を解いたあと、勢いのまま滑るコマ数"),
  main: opt(Move),
  sub: opt(Move),
  spShot: opt(Move),
  spMelee: opt(Move),
});

const glossed = (table: Record<string, string>): string =>
  Object.entries(table)
    .map(([k, name]) => `${k} は${name}`)
    .join("、");
const Jet = Schema.Struct({
  form: says(Schema.Literals(Object.keys(JETS) as JetForm[]), `噴き方。${glossed(JETS)}`),
  tone: says(int, "炎の色。敵の赤と自軍の水色からは離す"),
}).annotate({ identifier: "Jet", description: "推進の炎。17機で噴き方を重ねない" });

export const Rules = Schema.TaggedStruct("rules", {
  draft: flag("作りかけの機体。まだ選べない"),
  cost: says(
    Schema.Literals([3000, 2500, 2000, 1500]),
    "撃破されたときに減る、味方の戦力ゲージの量",
  ),
  kind: says(
    Schema.Literals(Object.keys(KIND) as Kind[]),
    "種別。ロック距離、格闘の伸び、技のつなぎの既定が決まる",
  ),
  hp: says(num, "耐久"),
  lock: opt(num, "赤ロックの距離(m)。省くと種別の値"),
  gun: says(V3, "いつもの砲口。自分から見て、右、上、前(m)"),
  jet: Jet,
  foot: says(
    Schema.Literals(Object.keys(FEET) as Foot[]),
    `脚の型。足音と足跡が変わる。${glossed(FEET)}`,
  ),
  charge: Schema.Struct({
    shot: says(Frame, "射撃を押し続けて、たまるまでのコマ数"),
    melee: says(Frame, "格闘を押し続けて、たまるまでのコマ数"),
  }),
  legs: Schema.Struct({
    ...Legs.fields,
    crawler: flag("地を走る。ダッシュしても浮かない"),
    treads: flag("地を走り終えても固まらない"),
  }).annotate({ identifier: "Legs" }),
  modes: Schema.Record(Schema.String, Shape).annotate({
    description: "形態。base が基本で、書いた順に2番目、3番目になる",
  }),
  cpu: Schema.Struct({
    range: says(Schema.Tuple([num, num]), "取りたい間合い(m)。近い側と遠い側"),
    melee: says(num, "格闘を狙う強さ"),
    high: says(num, "高い所にいたがる強さ"),
    hop: says(num, "跳ねて動く強さ"),
    fly: opt(num, "変形したがる強さ"),
  }).annotate({ identifier: "Cpu", description: "CPU の好み" }),
  skip: opt(
    Schema.Struct({
      times: says(int, "空中で跳ねられる回数"),
      lift: says(num, "跳ね上がる速さ(m/コマ)"),
      keep: says(num, "跳ねたあとに残る勢いの割合"),
      push: says(num, "跳ねたあとの、前への速さの下限(m/コマ)"),
    }),
    "空中で水切りのように跳ねる",
  ),
  rally: opt(num, "最後の1機で一度だけ、落ちる代わりに持ち直す耐久"),
  main: byMode,
  sub: byMode,
  spShot: shaped,
  spMelee: shaped,
  chargeShot: Move,
  chargeMelee: opt(Move),
  super: says(Move, "覚醒技"),
  counterBack: opt(Move, "構えで格闘を受けたときに返す技"),
  counterShot: opt(Move, "構えで射撃を受けたときに返す技"),
  morph: opt(Craft, "変形して飛ぶ"),
  routes: opt(
    Schema.Array(Schema.Tuple([Key, When, Schema.Array(Key), opt(Form)])),
    "共通のつなぎと違うところ。元の技、時機、次の技、形態",
  ),
  rates: opt(
    Schema.Array(Schema.Tuple([Key, Key, Rate])),
    "キャンセル補正を変えるつなぎ。元の技、次の技、次の技の威力に掛ける倍率。補正を掛けないなら 1",
  ),
  branches: opt(branches),
});
export const Strings = Schema.TaggedStruct("strings", {
  heft: opt(num, "打ち込みの重さ。当てたときに止まる長さの倍率。省くと 1"),
  n: says(Swing, "レバーを入れない格闘"),
  f: says(Swing, "前へ入れた格闘"),
  s: says(Swing, "横へ入れた格闘"),
  b: says(Move, "後ろへ入れた格闘"),
  d: says(Swing, "ダッシュ中の格闘"),
  fly: opt(Move, "変形中の格闘"),
  branches: opt(branches),
});
const text = Schema.NonEmptyString;
const lines = Schema.Array(text);
export const Words = Schema.TaggedStruct("words", {
  name: text,
  kana: text,
  role: says(text, "役割を一言で"),
  modes: says(Schema.Record(Schema.String, text), "形態の名前"),
  morph: opt(text, "変形した形の名前"),
  rally: opt(Schema.Tuple([text, text]), "落ちる代わりに持ち直すことの名前と、画面に出る説明"),
  character: Schema.Struct({
    plan: says(text, "戦い方"),
    gait: says(text, "動きの性格を1文で"),
    strong: says(lines, "強み"),
    weak: says(lines, "弱み"),
    beats: says(lines, "有利な相手の id"),
    fears: says(lines, "不利な相手の id"),
    partner: says(text, "相方に頼むこと"),
    unique: says(text, "この機体だけにあるもの"),
    assist: says(text, "呼ぶ支援機"),
    exception: opt(text, "種別の決まりから外れる所と、その理由"),
  }),
  moves: says(
    Schema.Record(Schema.String, Schema.Tuple([text, opt(text)])),
    "技の名前と、画面に出る説明",
  ),
});
export const nodes = { rules: Rules, strings: Strings, words: Words, ...moves };
export type Rules = typeof Rules.Type;
export type Strings = typeof Strings.Type;
export type Words = typeof Words.Type;
export type WordName = Exclude<keyof typeof nodes, "rules" | "strings" | "words">;
export type Written<K extends keyof typeof nodes> = Omit<(typeof nodes)[K]["Type"], "_tag">;
