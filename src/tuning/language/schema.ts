import { Schema, Struct } from "effect";
import { KIND, type Kind } from "./kinds.ts";
import { BULLETS, Button, Form, Frame, Key, Lever, Move, Rate, V3, When, act, nameMoves, num, on, opt, swing } from "./fields.ts";

const DEEDS = ["call", "slide", "shift", "guard", "ram", "plunge"] as const;
const SWINGS = ["chain", "thrust", "circle", "smash", "through", "flurry", "launch", "pass", "combo", "dive"] as const;
const tagged = <const N extends readonly string[], F extends Schema.Struct.Fields>(names: N, fields: F): { [K in N[number]]: Schema.TaggedStruct<K, F> } =>
  Object.fromEntries(names.map((n) => [n, Schema.TaggedStruct(n, fields).annotate({ identifier: n })])) as unknown as { [K in N[number]]: Schema.TaggedStruct<K, F> };
const swings = tagged(SWINGS, swing);
const moves = { ...tagged(BULLETS, act.shoot), ...tagged(DEEDS, act.deed), ...tagged(["pounce"], act.leap), ...swings };
nameMoves(Schema.Union(Object.values(moves)).annotate({ expected: "技の語（beam、slide など）" }));
const Swing = Schema.Union(Object.values(swings)).annotate({ identifier: "Swing", expected: "格闘の語（chain、flurry など）" });

const byMode = Schema.Record(Schema.String, Move).annotate({ description: "形態ごとの技。基本の形態は base" });
const shaped = Schema.Union([Move, byMode]);
const branches = Schema.Record(Schema.String, Schema.Struct({
  from: opt(Schema.Array(Key).annotate({ description: "省くと N 格と横格" })), press: Button, lever: opt(Lever), when: opt(When), until: opt(Frame), stages: opt(Schema.Array(Schema.Int)), mode: opt(Form), burst: on, to: Move,
  also: opt(Schema.Array(Schema.Struct({ from: Schema.Array(Key), stages: opt(Schema.Array(Schema.Int)), when: opt(When) })).annotate({ description: "同じボタンで同じ技が出る、ほかの元の技" })),
}).annotate({ identifier: "Branch" }));
const Legs = Schema.Struct({ dash: num, cruise: num, fade: Frame, veer: num, halt: Rate, stride: num, snap: num, light: Rate, float: Rate, ride: num, steer: num, low: num, walk: num, turn: num });

const Rules = Schema.TaggedStruct("rules", {
  draft: on, cost: Schema.Literals([3000, 2500, 2000, 1500]), kind: Schema.Literals(Object.keys(KIND) as Kind[]), hp: num, lock: opt(num), gun: V3, charge: Schema.Struct({ shot: Frame, melee: Frame }), legs: Schema.Struct({ ...Legs.fields, crawler: on }).annotate({ identifier: "Legs" }),
  modes: Schema.Record(Schema.String, Schema.Struct({ speed: num, dashes: Schema.Int, reach: opt(num), legs: opt(Legs.mapFields(Struct.map(opt)).annotate({ description: "この形態のあいだだけ変わる足" })) })),
  cpu: Schema.Struct({ range: Schema.Tuple([num, num]), melee: num, high: num, hop: num, fly: opt(num) }).annotate({ identifier: "Cpu", description: "CPU が取る間合い(m)と、格闘、高度、跳ねる移動、変形の好み" }),
  skip: opt(Schema.Struct({ times: Schema.Int, lift: num, keep: num, push: num })),
  main: byMode, sub: byMode, spShot: shaped, spMelee: shaped, chargeShot: Move, chargeMelee: opt(Move), super: Move, counterBack: opt(Move), counterShot: opt(Move),
  morph: opt(Schema.Struct({ speed: num, burst: num, turn: num, climb: num, dive: num, cost: num, drain: num, slide: num, main: opt(Move), sub: opt(Move), spShot: opt(Move), spMelee: opt(Move) })),
  routes: opt(Schema.Array(Schema.Tuple([Key, When, Schema.Array(Key), opt(Form)])).annotate({ description: "共通のつなぎと違うところ。元の技、時機、次の技、形態" })),
  branches: opt(branches),
});
const Strings = Schema.TaggedStruct("strings", { n: Swing, f: Swing, s: Swing, b: Move, d: Swing, fly: opt(Move), branches: opt(branches) });
const text = Schema.NonEmptyString;
const lines = Schema.Array(text);
const Words = Schema.TaggedStruct("words", {
  name: text, kana: text, role: text, creed: text, modes: Schema.Record(Schema.String, text), morph: opt(text),
  character: Schema.Struct({
    plan: text, gait: text.annotate({ description: "動きの性格を1文で" }), strong: lines, weak: lines, beats: lines, fears: lines, partner: text, unique: text, assist: text, exception: opt(text),
  }),
  moves: Schema.Record(Schema.String, Schema.Tuple([text, opt(text)])),
});
export const nodes = { rules: Rules, strings: Strings, words: Words, ...moves };
export type Rules = typeof Rules.Type;
export type Strings = typeof Strings.Type;
export type Words = typeof Words.Type;
export type WordName = Exclude<keyof typeof nodes, "rules" | "strings" | "words">;
export type Written<K extends keyof typeof nodes> = Omit<(typeof nodes)[K]["Type"], "_tag">;
