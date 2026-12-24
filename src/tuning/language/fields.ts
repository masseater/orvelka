import { Schema } from "effect";
import type { AimKey, BulletKey, VolleyKey } from "./build.ts";

export const opt = Schema.optionalKey;
export const num = Schema.Finite;
export const on = opt(Schema.Literal(true));
export const Frame = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9999 })).annotate({ identifier: "Frame", description: "コマ数（60分の1秒）" });
export const Rate = num.check(Schema.isBetween({ minimum: 0, maximum: 1 })).annotate({ identifier: "Rate", description: "0から1" });
export const V3 = Schema.Tuple([num, num, num]).annotate({ identifier: "V3", description: "右、上、前(m)" });
const Spot = Schema.Tuple([num, num, num]).annotate({ identifier: "Spot", description: "角度、敵からの距離(m)、敵の足元からの高さ(m)" });
const Span = Schema.Struct({ from: Frame, to: Frame }).annotate({ identifier: "Span", description: "始まりと終わりのコマ" });
const Launch = Schema.Tuple([num, num]).annotate({ identifier: "Launch", description: "押す速さ。前、上" });
const oneOf = <const L extends readonly string[]>(...names: L): Schema.Literals<L> => Schema.Literals(names).annotate({ expected: `${names.join("、")} のどれか` });
const Hit = oneOf("stagger", "knock", "hard", "bounce", "stun", "pull").annotate({ identifier: "Hit" });
const Look = oneOf("beam", "bolt", "lance", "shell", "tracer", "missile", "lob", "mine", "hook", "blade", "fin", "wall", "drone", "laser", "lens", "dart", "needle", "spear", "buoy", "wave", "fog", "barnacle", "stone", "flare", "torpedo", "pool", "surf", "lamp", "pulse", "blaze", "boat", "star", "net", "claw").annotate({ identifier: "Look" });
const Grip = Schema.Struct({ how: oneOf("lift", "skewer", "drag", "grab"), at: V3 }).annotate({ identifier: "Grip", description: "つかんで運ぶ。at は自分から見た相手の位置" });
export const Button = oneOf("main", "sub", "spShot", "spMelee", "melee");
export const Lever = oneOf("fore", "side", "back");
export const Key = Schema.String.annotate({ identifier: "Key", description: "技の名前。main、spShot.side、n、rush など。sub や melee と書けば、そのボタンの技すべて" });
export const Form = Schema.String.annotate({ identifier: "Form", description: "形態の名前。modes に書いたもの" });
export const When = Schema.Union([Schema.Literals(["start", "fire", "last", "hit", "never"]), Frame]).annotate({ expected: "start、fire、last、hit、never のどれかか、コマ数" });
const Green = oneOf("turn", "keep").annotate({ identifier: "Green", description: "緑ロックで出したときの向き。turn は相手のいた所へ向き直る。keep は機体が向いている方へ、そのまま出る。省くと、格闘と、相手へ突っ込む技は keep。撃つ技、その場で払う技、覚醒技は turn" });
const without = opt(Schema.Array(Schema.String).annotate({ description: "外す既定の名前" }));
const list = <S extends Schema.Top>(s: S): Schema.optionalKey<Schema.$Array<S>> => opt(Schema.Array(s));

export const BULLETS = ["beam", "bolt", "lance", "shell", "tracer", "needle", "spear", "missile", "torpedo", "flare", "lob", "mine", "hook", "boomerang", "fin", "wall", "laser", "wave", "pulse", "surf", "buoy", "lamp", "skim", "pool", "fog", "drone", "barnacle", "blaze", "boat", "star", "net"] as const;

const bullet = {
  look: opt(Look), kind: opt(oneOf("shot", "laser", "mine", "wall", "drone", "boomerang", "lob", "fin", "fog", "skim", "pool")),
  dmg: opt(num), corr: opt(Rate), down: opt(num), hit: opt(Hit), pin: opt(Frame), speed: opt(num), home: opt(num), radius: opt(num), life: opt(Frame),
  blast: opt(num), flinch: opt(num), every: opt(Frame), pierce: on, delay: opt(Frame), shots: opt(Schema.Int), hp: opt(num),
  relay: list(Key), seek: opt(num), around: opt(oneOf("target", "owner")), park: opt(num), crawl: opt(num), grow: opt(num), bend: opt(num), mirror: on, hops: opt(Schema.Int), hop: opt(num), renew: on, slow: opt(num), lure: on, unblockable: on, run: opt(num), tall: opt(num), cling: opt(oneOf("owner", "ally", "foe")), until: opt(oneOf("stun", "down").annotate({ description: "持ち主か、着けている機体がこの状態になると消える。stun は痺れとダウン、down はダウンだけ。どちらも撃破を含む。飛び出したあとの弾には効かない" })), rope: opt(num), wary: opt(num),
  phases: list(Schema.Struct({ for: opt(Frame), home: opt(num), speed: opt(num), seek: on }).annotate({ identifier: "Phase", description: "飛び方の段。for はその段のコマ数、seek はその段の始まりに狙い直す" })),
} satisfies Record<BulletKey, Schema.Top>;
const aim = { at: opt(Frame), from: opt(V3), away: opt(V3), yaw: opt(num), pitch: opt(num), nose: opt(num), over: opt(num), place: opt(oneOf("ally", "toward")) } satisfies Record<AimKey, Schema.Top>;
const volley = {
  ...aim, n: opt(Schema.Int), gap: opt(Frame), ways: opt(Schema.Int), fan: opt(num), row: opt(num), twin: on, swap: on,
  step: opt(Schema.Struct({ from: opt(V3), yaw: opt(num), pitch: opt(num), over: opt(num), delay: opt(num), life: opt(num), seek: opt(num), dmg: opt(num) }).annotate({ identifier: "Step", description: "1発ごとに足す値" })),
  each: opt(Schema.Struct({ at: list(Frame), from: list(V3), yaw: list(num), pitch: list(num), over: list(num), delay: list(Frame), life: list(Frame), seek: list(num), dmg: list(num), down: list(num), hit: list(Hit) }).annotate({ identifier: "Each", description: "1発ずつ違う値を、撃つ順に並べる。足りなければ頭から繰り返す。左右の入れ替えはしない" })),
  last: opt(Schema.Struct({ ...bullet, ...aim }).annotate({ identifier: "Last", description: "最後の1発だけ違う値" })),
} satisfies Record<AimKey | VolleyKey, Schema.Top>;
const flat = { shot: Schema.Literals(BULLETS), ...bullet, ...volley, without };
type Flat = Schema.Struct.Type<typeof flat>;
export interface Round extends Flat {
  readonly child?: Round;
  readonly leave?: Round;
}
const round = { ...flat, child: opt(Schema.suspend((): Schema.Codec<Round> => Round)), leave: opt(Schema.suspend((): Schema.Codec<Round> => Round)) };
const Round: Schema.Codec<Round> = Schema.Struct(round).annotate({ identifier: "Round" });
const Salvo = Schema.Struct({ ...round, at: opt(Schema.Int) }).annotate({ identifier: "Salvo", description: "段で撃つ弾。at は当たりから数えたコマで、負は当たる前" });

const Way = oneOf("stay", "through", "around", "over", "rise", "drop", "carry", "back", "cling").annotate({ identifier: "Way", description: "動きの種類。書くと、spot から exit へ動く" });
const blow = {
  start: opt(Frame), active: opt(Frame), total: opt(Frame), reach: opt(num), arc: opt(num), lunge: opt(num),
  dmg: opt(num), corr: opt(Rate), down: opt(num), hit: opt(Hit), launch: opt(Launch), pin: opt(Frame), stop: opt(Frame), grip: opt(Grip), hits: opt(Schema.Int), every: opt(Frame),
  end: opt(Schema.Struct({ dmg: opt(num), down: opt(num), hit: opt(Hit), launch: opt(Launch), pin: opt(Frame), stop: opt(Frame), grip: opt(Grip) }).annotate({ identifier: "End", description: "最後の1回だけ違う値" })),
  without,
};
const Blow = Schema.Struct(blow).annotate({ identifier: "Blow" });
const Stage = Schema.Struct({
  way: opt(Way), spot: opt(Spot), leave: opt(Frame), exit: opt(Spot), by: opt(Frame), speed: opt(num), far: on,
  via: opt(Schema.Array(Schema.Tuple([Schema.Int, num, num, num])).annotate({ description: "途中の点。当たりから数えたコマ、角度、距離、高さ" })),
  times: opt(Schema.Int), fire: list(Salvo), ...blow,
}).annotate({ identifier: "Stage" });

const Assist = Schema.Struct({
  unit: Schema.String, style: oneOf("shoot", "rush", "guard", "follow"), act: Schema.String, draw: opt(Schema.String), from: V3, hp: num, stay: Frame, with: list(Key), shots: opt(Schema.Int), speed: opt(num), bend: opt(num), approach: opt(num), shield: on, twin: on,
  fire: list(Round), shot: opt(Round), blow: opt(Blow),
}).annotate({ identifier: "Assist", description: "呼び出す支援機。twin で左右に1機ずつ" });

export interface Word {
  readonly _tag: string;
}
const table: { move?: Schema.Codec<Word> } = {};
export const nameMoves = (move: Schema.Codec<Word>): void => {
  table.move = move;
};
export const Move: Schema.Codec<Word> = Schema.suspend(() => table.move!).annotate({ identifier: "Move" });

const more = {
  ammo: opt(Schema.Struct({ max: Schema.Int, reload: Frame, mode: opt(oneOf("each", "all", "land", "hand")), start: opt(Schema.Int), regain: opt(Schema.Record(Schema.String, Schema.Int).annotate({ description: "出すと弾が戻る技と、戻る数。melee は格闘を当てたとき、block は攻撃を防いだとき" })) }).annotate({ identifier: "Ammo" })),
  use: opt(Schema.Struct({ for: oneOf("poke", "punish", "ward", "enter", "setup", "flee", "cover", "aid", "power"), at: Schema.Tuple([num, num]), weight: num }).annotate({ identifier: "Use", description: "CPU の使いどころ" })),
  weapon: opt(oneOf("shot", "special", "melee")), feed: opt(Key), cost: opt(num), slip: opt(Rate), face: opt(oneOf("snap", "follow", "keep", "lever", "arc")), green: opt(Green), move: opt(oneOf("free", "stop")), arc: opt(num),
  evade: opt(Span), armor: opt(Span), counter: opt(Span),
  barrier: opt(Schema.Struct({ from: Frame, to: Frame, around: on, dome: opt(num), split: opt(Round) }).annotate({ identifier: "Barrier" })),
  mode: opt(Schema.Struct({ set: opt(Form), toggle: on, wind: opt(Form), release: opt(Form), frames: opt(Frame) }).annotate({ identifier: "Mode", description: "形態を変える。set はその形態にする、toggle は切り替える、wind はその形態まで1段ずつ上げる、release は放つ間だけその形態になる" })),
  aid: opt(Schema.Struct({ boost: num, ammo: num }).annotate({ identifier: "Aid" })), loop: opt(Schema.Struct({ from: Frame, to: Frame, least: opt(Schema.Int), max: opt(Schema.Int), swap: on }).annotate({ identifier: "Loop" })),
  kick: opt(num), pace: opt(num), ground: on, tow: on, noDash: on, rehome: on, join: on,
  cuts: opt(Schema.Record(Schema.String, When)), blow: opt(Blow), assist: opt(Assist), fire: list(Round), without,
};
const time = { start: Frame, total: Frame };
const deed = {
  ...time, ...more, fore: opt(Move), side: opt(Move), back: opt(Move),
  glide: opt(Schema.Struct({ from: Frame, to: Frame, speed: num, toward: oneOf("enemy", "lever", "ally", "away"), lift: num, bend: opt(num) }).annotate({ identifier: "Glide" })),
  dive: opt(Schema.Struct({ from: Frame, over: opt(num), speed: num, sink: num, gather: opt(Frame), bounce: opt(num), gap: opt(num) }).annotate({ identifier: "Dive", description: "空から落ちて斬る。from のコマに相手のいた所へ、sink の速さで落ちる。gather はその速さに届くまでのコマ数" })),
};
const leap = {
  ...more,
  rise: num.annotate({ description: "跳び上がる高さ。自分の背の何倍か" }),
  up: Frame.annotate({ description: "跳んでから頂点までのコマ数" }),
  hold: opt(Frame.annotate({ description: "頂点に留まるコマ数" })),
  fall: Frame.annotate({ description: "頂点から、跳んだ高さへ戻るまでのコマ数" }),
  gather: opt(Frame.annotate({ description: "落ち始めてから、いちばん速くなるまでのコマ数。省くと fall と同じで、地面まで速くなり続ける" })),
  along: Schema.Tuple([num, num, num]).annotate({ description: "前へ進む速さ(m/コマ)。跳んだとき、頂点、落ちきったとき。負は後ろ。相手が近ければ、そこへ降りるように縮む" }),
  toward: opt(Schema.Literal("lever").annotate({ description: "レバーの方向へ跳ぶ。省くと、跳んだ瞬間に相手のいた所へ跳ぶ。跳んだあとは追わない。追うのは、のけぞっている相手だけ" })),
  gap: opt(num.annotate({ description: "相手のどれだけ手前に降りるか(m)" })),
  bounce: opt(num.annotate({ description: "地面で弾んで、もう一度跳ね上がる速さ" })),
};
export const act = { shoot: { ...deed, ...bullet, ...volley, child: opt(Round), leave: opt(Round) }, deed, leap };
export const swing = { stages: Schema.NonEmptyArray(Stage), stretch: opt(num), track: opt(num), early: opt(num), ramp: opt(Frame), speed: opt(num), bend: opt(num), approach: opt(num), hold: opt(num), green: opt(Green), auto: on, noDash: on, armor: on, without };
