export const HANDS = {
  fall: "撃ちながら落ちる",
  fell: "1発で倒す",
  press: "敵を動かす",
  enter: "踏み込む",
  brave: "撃たれても進む",
  catch: "捕まえる",
  stop: "近づく敵を止める",
  reach: "赤ロックの端まで届く大技",
  flow: "撃ち続けられる主射",
  aid: "見られていなくても効く",
} as const;
export type Hand = keyof typeof HANDS;

export const JETS = {
  cone: "先細りの2本の炎",
  thread: "細く長い糸",
  stub: "短く太い噴き",
  bow: "左右に割れる波",
  rays: "細い筋の束",
  barbs: "かえしの付いた線",
  rope: "撚った縄",
  screw: "らせん",
  rings: "広がる輪の連なり",
  dashes: "長短の符号",
  puffs: "間をおいた丸い煙",
  bubbles: "泡",
  lamp: "広がる灯",
  soot: "黒い煙",
  drips: "したたる火の粉",
  spray: "跳ねるしぶき",
  foam: "白い航跡",
} as const;
export type JetForm = keyof typeof JETS;

export const FEET = {
  sole: "つま先とかかとの足",
  claw: "逆関節の3本爪",
  pillar: "太い柱",
  hem: "裾の広い装甲",
} as const;
export type Foot = keyof typeof FEET;

export const KIND = {
  melee: {
    name: "格闘機",
    lock: 130,
    speed: { n: 2.6, f: 2.9, s: 2.6, b: 2.4, d: 3.2, fly: 3.8 },
    stretch: { n: 120, f: 142, s: 112, b: 74, d: 166, fly: 180 },
    track: { n: 82, f: 95, s: 76, b: 60, d: 110, fly: 130 },
    extra: 0,
    hands: ["enter", "catch", "fall"],
  },
  duelist: {
    name: "格闘寄り万能機",
    lock: 150,
    speed: { n: 2.4, f: 2.7, s: 2.4, b: 2.2, d: 3, fly: 3.8 },
    stretch: { n: 92, f: 105, s: 82, b: 64, d: 118, fly: 160 },
    track: { n: 70, f: 80, s: 64, b: 52, d: 94, fly: 120 },
    extra: 1,
    hands: ["brave", "press", "fall"],
  },
  allround: {
    name: "万能機",
    lock: 200,
    speed: { n: 2.1, f: 2.4, s: 2.1, b: 2, d: 2.8, fly: 3.6 },
    stretch: { n: 90, f: 106, s: 86, b: 62, d: 132, fly: 150 },
    track: { n: 60, f: 70, s: 56, b: 46, d: 80, fly: 110 },
    extra: 0,
    hands: ["press", "fall"],
  },
  gunner: {
    name: "射撃寄り万能機",
    lock: 225,
    speed: { n: 1.9, f: 2.1, s: 1.9, b: 1.9, d: 2.5, fly: 3.2 },
    stretch: { n: 76, f: 90, s: 70, b: 60, d: 114, fly: 110 },
    track: { n: 52, f: 58, s: 50, b: 42, d: 68, fly: 90 },
    extra: 0,
    hands: ["reach", "press", "stop", "fell", "fall"],
  },
  artillery: {
    name: "射撃機",
    lock: 235,
    speed: { n: 1.8, f: 2, s: 1.8, b: 1.8, d: 2.3, fly: 3.2 },
    stretch: { n: 64, f: 86, s: 58, b: 54, d: 94, fly: 100 },
    track: { n: 48, f: 54, s: 46, b: 38, d: 62, fly: 80 },
    extra: 0,
    hands: ["flow", "reach", "press", "stop", "fell"],
  },
} as const;
export type Kind = keyof typeof KIND;

export const COST = {
  3000: { dashes: 8, hp: [690, 790], falls: 2, hands: [] },
  2500: { dashes: 7, hp: [600, 710], falls: 2, hands: [] },
  2000: { dashes: 6, hp: [630, 720], falls: 1, hands: ["stop"] },
  1500: { dashes: 6, hp: [470, 570], falls: 1, hands: ["aid"] },
} as const;
