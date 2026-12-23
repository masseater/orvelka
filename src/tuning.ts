import { DEG } from "./sim/math.ts";

export const SYSTEM = {
  rev: 2,
  hz: 60,
  matchFrames: 210 * 60,
  teamGauge: 6000,
  boostMax: 8400,
  boost: {
    riseFrames: 150,
    cruisePerFrame: 30,
    cruiseStart: 14,
    step: 900,
    backDashSpeed: 0.9,
    stopActionDrain: 18,
    meleeRushDrain: 24,
    meleeSwing: 260,
    guardDrain: 47,
    guardHoldMax: 4200,
    guardReward: 1500,
    ukemi: 1700,
    staggerFloor: 1100,
  },
  input: {
    doubleTap: 13,
    guardWindow: 11,
    chord: 3,
    buffer: 10,
  },
  landing: {
    base: 20,
    knee: 0.5,
    red: 30,
    overheat: 41,
  },
  move: {
    gravity: 0.062,
    terminal: -1.72,
    airDrag: 0.978,
    airDrift: 0.014,
    dashMin: 12,
    dashBurst: 15,
    dashLift: 0.16,
    dashEnd: 12,
    dashTurn: 2.6 * DEG,
    hopCarry: 1,
    hopCarrySteered: 0.72,
    riseAccel: 0.17,
    riseDrag: 0.984,
    riseSteer: 0.03,
    stopSlip: 0.93,
    stepFrames: 24,
    stepRechain: 9,
    stepEnd: 14,
    stepSpeed: 2.3,
    rainbowRate: 1.28,
    stepCut: 5,
    slideFrames: 22,
    overheatPenalty: 25 * 60,
  },
  react: {
    stagger: 46,
    stun: 90,
    hardStagger: 60,
    knockLock: 24,
    ukemi: 24,
    downMin: 40,
    downMax: 170,
    getUp: 41,
    popUp: 31,
    wakeInvincible: 47,
    wakeInvincibleAttack: 14,
    respawnFrames: 150,
    hitstop: 5,
    heavyHitstop: 9,
    guardLock: 26,
    guardRecoil: 13,
    guardCooldown: 60,
    guardFrames: 26,
    guardEnd: 12,
  },
  damage: {
    downLimit: 5,
    floor: 0.1,
    resetFrames: 120,
    cancelRate: 0.7,
    downedRate: 0.25,
    bigThreshold: 350,
    bigRate: 0.25,
    guardBuff: 0.1,
    guardBuffFrames: 120,
  },
  ex: {
    hurtPerPercent: { 3000: 0.64, 2500: 0.61, 2000: 0.59, 1500: 0.65 } as Record<number, number>,
    dealtPer100: 2.3,
    ownDeath: { 3000: 18, 2500: 20, 2000: 18, 1500: 10 } as Record<number, number>,
    allyDeath: { 3000: 9, 2500: 10, 2000: 9, 1500: 5 } as Record<number, number>,
    guard: 2.5,
    escapeTimeRate: 0.7,
    downRate: 0.9,
    tempo: 0.85,
    escapeInvincible: 73,
    escapeLock: 28,
    fullHeal: 0,
  },
  splice: {
    window: 80,
    corrRate: 0.5,
    ex: 1.5,
    wind: 90,
  },
  line: {
    reach: 190,
    shortest: 24,
    lowBoost: 0.2,
    haulCost: 3000,
    haulGive: 2400,
    haulPull: 58,
    haulFrames: 26,
    haulFree: 12,
    haulLift: 1.05,
    haulEx: 2,
    hold: 11,
    warn: 8,
    tautMax: 130,
    tautDrain: 36,
    ends: 9,
    cutRadius: 3,
    tripRadius: 5.6,
    tripHeight: 11,
    tripDamage: 30,
    cool: 600,
    coolCut: 780,
    coolDrop: 180,
  },
  lock: { maxElevation: 58 * DEG, sideArc: 100 * DEG },
  body: { radius: 3.6, height: 17.5, center: 9.5, stepUp: 2.6, vault: 14, vaultRise: 1.9 },
};

export type BurstId = 0 | 1 | 2 | 3;
export interface BurstType {
  id: BurstId;
  key: string;
  name: string;
  reading: string;
  note: string;
  half: number;
  full: number;
  boostHalf: number;
  boostFull: number;
  shot: number;
  melee: number;
  guard: number;
  speed: number;
  boostCost: number;
  escapeAt: number;
  meleeDown: number;
  reload: number;
  shotChain: boolean;
  shotStep: boolean;
  shotToMelee: boolean;
  lockBonus: number;
  chase: number;
}

export const BURSTS: readonly BurstType[] = [
  { id: 0, key: "F", name: "襲", reading: "RUSH", note: "格闘の伸びと威力。ブースト回復が最も多い", half: 420, full: 1050, boostHalf: 0.4, boostFull: 0.7, shot: 1, melee: 1.12, guard: 0.85, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.7, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: true, lockBonus: 0, chase: 1.3 },
  { id: 1, key: "S", name: "連", reading: "VOLLEY", note: "射撃を射撃でつなぐ。足を止める射撃もステップで消せる", half: 420, full: 1050, boostHalf: 0.2, boostFull: 0.5, shot: 1.1, melee: 1, guard: 0.92, speed: 1.05, boostCost: 0.85, escapeAt: 100, meleeDown: 0.9, reload: 2.5, shotChain: true, shotStep: true, shotToMelee: false, lockBonus: 25, chase: 1 },
  { id: 2, key: "M", name: "走", reading: "CURRENT", note: "速度と燃費。着地を見失わせる", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1.04, melee: 1.04, guard: 1, speed: 1.17, boostCost: 0.75, escapeAt: 100, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: true, shotToMelee: false, lockBonus: 10, chase: 1.1 },
  { id: 3, key: "E", name: "凌", reading: "HOLDFAST", note: "半分のゲージでも被弾中に抜けられる", half: 390, full: 990, boostHalf: 0.3, boostFull: 0.6, shot: 1, melee: 1, guard: 0.7, speed: 1.05, boostCost: 0.85, escapeAt: 50, meleeDown: 0.9, reload: 1.3, shotChain: false, shotStep: false, shotToMelee: false, lockBonus: 0, chase: 1 },
];

export type HitKind = "stagger" | "knock" | "hard" | "stun" | "pull";
export type Look =
  | "beam" | "bolt" | "lance" | "shell" | "tracer" | "missile" | "lob" | "mine" | "hook" | "blade" | "fin" | "wall" | "drone" | "laser"
  | "lens" | "dart" | "needle" | "spear" | "buoy" | "wave" | "fog" | "barnacle";

export interface ShotSpec {
  look: Look;
  kind: "shot" | "laser" | "mine" | "wall" | "drone" | "boomerang" | "lob" | "fin" | "fog";
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  speed: number;
  home: number;
  radius: number;
  life: number;
  blast?: number;
  flinch?: number;
  every?: number;
  tempo?: number;
  hits?: number;
  pierce?: boolean;
  delay?: number;
  child?: ShotSpec;
  shots?: number;
  hp?: number;
  relay?: string[];
  seek?: number;
  crawl?: number;
  grow?: number;
}

export interface Spawn {
  over?: number;
  at: number;
  from: [number, number, number];
  yaw?: number;
  pitch?: number;
  shot: ShotSpec;
}

export const CMD = {
  none: 0, main: 1, sub: 2, spShot: 3, spMelee: 4, melee: 5, chargeShot: 6, chargeMelee: 7, dash: 8, step: 9, jump: 10, guard: 11, burst: 12,
} as const;
export type Cmd = (typeof CMD)[keyof typeof CMD];

export interface ActionDef {
  id: string;
  label: string;
  help: string;
  weapon: "shot" | "special" | "melee";
  ammo?: { max: number; reload: number; mode: "each" | "all"; use?: number; start?: number };
  start: number;
  total: number;
  move: "free" | "stop";
  slip?: number;
  cancels: Cmd[];
  spawns?: Spawn[];
  turn?: boolean;
  glide?: { from: number; to: number; speed: number; toward: "enemy" | "lever" | "ally"; lift: number; bend?: number };
  barrier?: { from: number; to: number; around?: boolean };
  aid?: { boost: number; ammo: number };
  armor?: { from: number; to: number };
  counter?: { from: number; to: number };
  mode?: { set?: number; toggle?: boolean; frames?: number };
  tow?: boolean;
  cost?: number;
  stepOk?: boolean;
  noDash?: boolean;
  ground?: boolean;
}

export interface MeleeStage {
  start: number;
  active: number;
  total: number;
  reach: number;
  arc: number;
  lunge: number;
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  launch: [number, number];
  hits?: number;
  every?: number;
}
export interface MeleeDef {
  id: string;
  label: string;
  rush: number;
  speed: number;
  bend: number;
  approach: number;
  hold: number;
  stages: MeleeStage[];
  into?: Cmd[];
  finisher?: MeleeStage;
}

export interface MachineSpec {
  id: string;
  name: string;
  kana: string;
  cost: 3000 | 2500 | 2000 | 1500;
  role: string;
  creed: string;
  hp: number;
  dashes: number;
  lock: number;
  walk: number;
  rise: number;
  dash: number;
  cruise: number;
  turn: number;
  crawler: boolean;
  modes: { name: string; speed: number; dashes: number }[];
  actions: { main: ActionDef[]; sub: ActionDef[]; spShot: ActionDef; spMelee: ActionDef; chargeShot: ActionDef; chargeMelee?: ActionDef; super: ActionDef };
  charge: { shot: number; melee: number };
  melee: { n: MeleeDef; f: MeleeDef; s: MeleeDef; b: MeleeDef; d: MeleeDef };
  counterBack?: ActionDef;
}

const shot = (o: Partial<ShotSpec> & Pick<ShotSpec, "look" | "dmg">): ShotSpec => ({
  kind: "shot", corr: 0.3, down: 2, hit: "stagger", speed: 6.2, home: 0.42 * DEG, radius: 0.9, life: 110, ...o,
});

const stage = (o: Partial<MeleeStage> & Pick<MeleeStage, "dmg">): MeleeStage => ({
  start: 9, active: 4, total: 34, reach: 14.5, arc: 70 * DEG, lunge: 1.3, corr: 0.15, down: 0.3, hit: "stagger", launch: [0.5, 0.1], ...o,
});

const swing = (id: string, label: string, stages: MeleeStage[], o: Partial<MeleeDef> = {}): MeleeDef => ({
  id, label, rush: 26, speed: 2.9, bend: 3.2 * DEG, approach: 16, hold: 13.5, stages, ...o,
});

const FROM_BEAM = [CMD.sub, CMD.spShot, CMD.spMelee] as Cmd[];

const halyard: MachineSpec = {
  id: "halyard", name: "HALYARD", kana: "ハリヤード", cost: 3000, role: "万能・前衛",
  creed: "帆を張るあいだだけ、誰よりも遠くへ走る",
  hp: 850, dashes: 8, lock: 172, walk: 0.46, rise: 1.12, dash: 3.62, cruise: 2.0, turn: 5 * DEG, crawler: false,
  modes: [{ name: "巻帆", speed: 1, dashes: 8 }, { name: "展帆", speed: 1.1, dashes: 9 }],
  charge: { shot: 90, melee: 110 },
  actions: {
    main: [{
      id: "halyard.main", label: "灯火ライフル", help: "足を止めない基本の射撃", weapon: "shot", ammo: { max: 8, reload: 140, mode: "each" },
      start: 16, total: 34, move: "free", cancels: FROM_BEAM,
      spawns: [{ at: 16, from: [2.6, 13, 8], shot: shot({ look: "beam", dmg: 75, speed: 7.2, home: 0.56 * DEG, radius: 1.2 }) }],
    }],
    sub: [{
      id: "halyard.sub", label: "双帆フィン", help: "左右から挟む2枚。射撃とつなぐと足が落ちる", weapon: "shot", ammo: { max: 2, reload: 300, mode: "all" },
      start: 12, total: 40, move: "stop", slip: 0.965, cancels: [CMD.main, CMD.spShot, CMD.spMelee], turn: true,
      spawns: [
        { at: 12, from: [-6, 15, 1], yaw: 62 * DEG, shot: shot({ look: "fin", kind: "fin", dmg: 64, corr: 0.18, down: 1.1, speed: 5, home: 4 * DEG, radius: 2.2, life: 90 }) },
        { at: 14, from: [6, 15, 1], yaw: -62 * DEG, shot: shot({ look: "fin", kind: "fin", dmg: 64, corr: 0.18, down: 1.1, speed: 5, home: 4 * DEG, radius: 2.2, life: 90 }) },
      ],
    }],
    spShot: {
      id: "halyard.spshot", label: "潮汐照射", help: "細く長い照射。着地に合わせる", weapon: "shot", ammo: { max: 1, reload: 960, mode: "all" },
      start: 26, total: 84, move: "stop", slip: 0.86, cancels: [], turn: true,
      spawns: [{ at: 26, from: [2.6, 13, 9], shot: shot({ look: "laser", kind: "laser", dmg: 24, corr: 0.05, down: 0.42, speed: 17, home: 0.06 * DEG, radius: 1.7, life: 44, every: 3, hit: "stagger", pierce: true }) }],
    },
    spMelee: {
      id: "halyard.spmelee", label: "帆走跳び", help: "弧を描いて跳び、斬りおろして接地する", weapon: "melee", cost: 1100,
      start: 24, total: 60, move: "stop", slip: 0.98, cancels: [], turn: true, stepOk: true,
      glide: { from: 2, to: 28, speed: 2.5, toward: "enemy", lift: 1.5, bend: 2 * DEG }, ground: true,
    },
    chargeShot: {
      id: "halyard.cs", label: "帆柱狙撃", help: "太く速い一撃。強制ダウン", weapon: "shot",
      start: 14, total: 52, move: "stop", slip: 0.93, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 14, from: [2.6, 13, 10], shot: shot({ look: "lance", dmg: 128, corr: 0.4, down: 5, hit: "hard", speed: 9.2, home: 0.2 * DEG, radius: 1.5 }) }],
    },
    chargeMelee: {
      id: "halyard.cm", label: "展帆", help: "10秒間、速度とダッシュ回数が増える", weapon: "special", ammo: { max: 1, reload: 1500, mode: "all", start: 0 },
      start: 14, total: 26, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub], mode: { set: 1, frames: 600 },
    },
    super: {
      id: "halyard.super", label: "満帆照射", help: "覚醒中の一度きり。前方を焼き払う", weapon: "shot",
      start: 38, total: 120, move: "stop", slip: 0.85, cancels: [], turn: true, armor: { from: 1, to: 38 }, noDash: true,
      spawns: [{ at: 38, from: [0, 14, 9], shot: shot({ look: "laser", kind: "laser", dmg: 29, corr: 0.04, down: 0.3, speed: 20, home: 0.1 * DEG, radius: 4.2, life: 58, every: 3, hit: "stagger", pierce: true }) }],
    },
  },
  melee: {
    n: swing("halyard.n", "灯刃 三段", [
      stage({ dmg: 75, corr: 0.2, down: 1.7, start: 10 }),
      stage({ dmg: 64, corr: 0.15, down: 0.3, start: 9 }),
      stage({ dmg: 90, corr: 0.13, down: 1, start: 12, total: 46, hit: "knock", launch: [2.1, 0.75] }),
    ]),
    f: swing("halyard.f", "突き", [stage({ dmg: 38, corr: 0.1, down: 1.2, start: 12, reach: 16.5, arc: 34 * DEG, lunge: 2.2 }), stage({ dmg: 75, corr: 0.18, down: 1.2, start: 7, total: 48, hit: "knock", launch: [2.6, 0.4], reach: 17.5, lunge: 2 })], { rush: 28, speed: 3.1 }),
    s: swing("halyard.s", "回り込み", [stage({ dmg: 69, corr: 0.18, down: 1.7, start: 12, arc: 95 * DEG }), stage({ dmg: 75, corr: 0.17, down: 1, start: 10, total: 44, hit: "knock", launch: [1.1, 1.15] })], { bend: 5 * DEG, rush: 26 }),
    b: swing("halyard.b", "斬り上げ", [stage({ dmg: 75, corr: 0.2, down: 1.7, start: 13, total: 40, hit: "knock", launch: [0.35, 1.75] })], { rush: 18 }),
    d: swing("halyard.d", "抜き胴", [stage({ dmg: 85, corr: 0.2, down: 1.7, start: 11, total: 38, arc: 80 * DEG, lunge: 3, hit: "knock", launch: [0.6, 1.25] })], { rush: 34, speed: 3.5 }),
  },
};

const cutwater: MachineSpec = {
  id: "cutwater", name: "CUTWATER", kana: "カットウォーター", cost: 2500, role: "格闘・切り込み",
  creed: "舳先は波を割るためにある",
  hp: 670, dashes: 7, lock: 134, walk: 0.48, rise: 1.08, dash: 3.58, cruise: 1.95, turn: 5.4 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 80, melee: 100 },
  actions: {
    main: [{
      id: "cutwater.main", label: "掌砲", help: "短い射程の実弾。格闘へつながる", weapon: "shot", ammo: { max: 5, reload: 170, mode: "each" },
      start: 15, total: 34, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [{ at: 15, from: [-3, 12, 6], shot: shot({ look: "shell", dmg: 69, corr: 0.3, down: 1.6, speed: 5.6, home: 0.45 * DEG, radius: 1.3, life: 70 }) }],
    }],
    sub: [{
      id: "cutwater.sub", label: "引き錨", help: "当たると目の前へ引き寄せる", weapon: "special", ammo: { max: 1, reload: 260, mode: "all" },
      start: 13, total: 46, move: "stop", slip: 0.95, cancels: [CMD.spMelee, CMD.melee], turn: true,
      spawns: [{ at: 13, from: [-3, 12, 6], shot: shot({ look: "hook", dmg: 29, corr: 0.1, down: 0.4, hit: "pull", speed: 5.6, home: 1.1 * DEG, radius: 2.6, life: 22 }) }],
    }],
    spShot: {
      id: "cutwater.spshot", label: "竜骨投げ", help: "大剣を投げる。行きと戻りの両方に当たる", weapon: "shot", ammo: { max: 1, reload: 540, mode: "all" },
      start: 17, total: 48, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 17, from: [3, 13, 5], shot: shot({ look: "blade", kind: "boomerang", dmg: 59, corr: 0.2, down: 1.4, speed: 3.7, home: 0.9 * DEG, radius: 3.4, life: 88, pierce: true }) }],
    },
    spMelee: {
      id: "cutwater.spmelee", label: "波切り", help: "正面の射撃を弾きながら突進する", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 1000,
      start: 6, total: 44, move: "stop", cancels: [CMD.melee, CMD.main, CMD.sub], turn: true, stepOk: true,
      glide: { from: 4, to: 34, speed: 3.5, toward: "enemy", lift: 0, bend: 2.4 * DEG }, barrier: { from: 6, to: 34 },
    },
    chargeShot: {
      id: "cutwater.cs", label: "両掌砲", help: "散る5発。近いほど重い", weapon: "shot",
      start: 13, total: 46, move: "stop", slip: 0.94, cancels: [CMD.spMelee, CMD.melee], turn: true,
      spawns: [-9, -4.5, 0, 4.5, 9].map((a) => ({ at: 13, from: [a * 0.15, 12, 6] as [number, number, number], yaw: a * DEG, shot: shot({ look: "shell" as Look, dmg: 41, corr: 0.12, down: 1.2, speed: 5.6, home: 0.12 * DEG, radius: 1, life: 26, hit: "knock" as HitKind }) })),
    },
    chargeMelee: {
      id: "cutwater.cm", label: "大断ち", help: "攻撃を受けても止まらない重い一撃", weapon: "melee",
      start: 30, total: 66, move: "stop", slip: 0.9, cancels: [], turn: true, stepOk: true, armor: { from: 2, to: 34 },
      glide: { from: 8, to: 32, speed: 2.7, toward: "enemy", lift: 0, bend: 2 * DEG },
    },
    super: {
      id: "cutwater.super", label: "全断", help: "覚醒中の一度きり。突進から連続で斬る", weapon: "melee",
      start: 26, total: 110, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 60 }, noDash: true,
      glide: { from: 6, to: 60, speed: 3.9, toward: "enemy", lift: 0, bend: 4 * DEG },
    },
  },
  melee: {
    n: swing("cutwater.n", "竜骨 四段", [
      stage({ dmg: 69, corr: 0.18, down: 1.7, start: 8, reach: 15.5 }),
      stage({ dmg: 57, corr: 0.12, down: 0.3, start: 8, reach: 15.5 }),
      stage({ dmg: 61, corr: 0.12, down: 0.3, start: 9, reach: 15.5 }),
      stage({ dmg: 93, corr: 0.12, down: 1, start: 13, total: 48, hit: "hard", launch: [1.2, -1.2], reach: 16.5 }),
    ], { rush: 32, speed: 3.3, bend: 4 * DEG }),
    f: swing("cutwater.f", "舳先突き", [stage({ dmg: 29, corr: 0.08, down: 0.9, start: 11, reach: 17.5, arc: 36 * DEG, lunge: 2.4 }), stage({ dmg: 22, corr: 0.03, down: 0.2, start: 6, hits: 4, every: 4, active: 18, total: 38, lunge: 1.8, reach: 17.5 }), stage({ dmg: 79, corr: 0.13, down: 1.2, start: 10, total: 46, hit: "knock", launch: [2.8, 0.5], reach: 17.5 })], { rush: 36, speed: 3.6 }),
    s: swing("cutwater.s", "払い", [stage({ dmg: 67, corr: 0.18, down: 1.7, start: 10, arc: 115 * DEG, reach: 15.5 }), stage({ dmg: 55, corr: 0.12, down: 0.3, start: 8, arc: 115 * DEG, reach: 15.5 }), stage({ dmg: 79, corr: 0.13, down: 1, start: 11, total: 44, hit: "knock", launch: [1, 1.2], arc: 115 * DEG, reach: 15.5 })], { rush: 30, speed: 3.35, bend: 6 * DEG }),
    b: swing("cutwater.b", "錨上げ", [stage({ dmg: 79, corr: 0.18, down: 1.7, start: 11, total: 38, hit: "knock", launch: [0.3, 1.9], reach: 15.5 })], { rush: 22 }),
    d: swing("cutwater.d", "通り波", [stage({ dmg: 84, corr: 0.18, down: 1.7, start: 9, total: 36, lunge: 3.4, arc: 85 * DEG, hit: "knock", launch: [0.7, 1.2], reach: 15.5 })], { rush: 40, speed: 3.9 }),
  },
};

const bollard: MachineSpec = {
  id: "bollard", name: "BOLLARD", kana: "ボラード", cost: 2000, role: "射撃・地走",
  creed: "動かないことが、いちばん遠くまで届く",
  hp: 580, dashes: 6, lock: 205, walk: 0.4, rise: 0.96, dash: 3.2, cruise: 1.92, turn: 4.4 * DEG, crawler: true,
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 110, melee: 110 },
  actions: {
    main: [{
      id: "bollard.main", label: "連装砲", help: "重い実弾を2発。片方だけでもよろける", weapon: "shot", ammo: { max: 6, reload: 225, mode: "each" },
      start: 17, total: 38, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee],
      spawns: [
        { at: 17, from: [-5, 15, 6], shot: shot({ look: "bolt", dmg: 43, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
        { at: 21, from: [5, 15, 6], shot: shot({ look: "bolt", dmg: 43, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
      ],
    }],
    sub: [{
      id: "bollard.sub", label: "回遊ミサイル", help: "遅いが曲がり続ける6発", weapon: "shot", ammo: { max: 1, reload: 420, mode: "all" },
      start: 14, total: 50, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.spShot, CMD.spMelee], turn: true,
      spawns: [0, 1, 2, 3, 4, 5].map((i) => ({ at: 14 + i * 3, from: [i % 2 ? 5 : -5, 17, -1] as [number, number, number], yaw: (i % 2 ? -1 : 1) * (18 + i * 7) * DEG, pitch: (26 + i * 5) * DEG, shot: shot({ look: "missile" as Look, dmg: 35, corr: 0.12, down: 0.9, speed: 2.7, home: 1.55 * DEG, radius: 1, blast: 3, life: 150, hit: "stagger" as HitKind }) })),
    }],
    spShot: {
      id: "bollard.spshot", label: "潮待ち臼砲", help: "山なりの3発。相手の着地点をふさぐ", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
      start: 20, total: 56, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [-1, 0, 1].map((i) => ({ at: 20 + (i + 1) * 5, from: [i * 3, 18, 0] as [number, number, number], yaw: i * 7 * DEG, shot: shot({ look: "lob" as Look, kind: "lob" as const, dmg: 75, corr: 0.25, down: 2, speed: 3.1, home: 0, radius: 1.6, blast: 9, life: 200, hit: "knock" as HitKind }) })),
    },
    spMelee: {
      id: "bollard.spmelee", label: "防材", help: "味方の射撃だけを通す鋼板を立てる", weapon: "special", ammo: { max: 1, reload: 900, mode: "all" },
      start: 16, total: 38, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spShot], turn: true,
      spawns: [{ at: 16, from: [0, 0, 12], shot: shot({ look: "wall", kind: "wall", dmg: 0, corr: 0, down: 0, speed: 0, home: 0, radius: 9, life: 420, hp: 260 }) }],
    },
    chargeShot: {
      id: "bollard.cs", label: "係留照射", help: "太い照射。銃口がよく動く", weapon: "shot",
      start: 32, total: 104, move: "stop", slip: 0.84, cancels: [], turn: true,
      spawns: [{ at: 32, from: [0, 15, 9], shot: shot({ look: "laser", kind: "laser", dmg: 14, corr: 0.05, down: 0.38, speed: 15, home: 0.1 * DEG, radius: 2.9, life: 54, every: 3, pierce: true }) }],
    },
    super: {
      id: "bollard.super", label: "全砲開放", help: "覚醒中の一度きり。全門の一斉射", weapon: "shot",
      start: 34, total: 130, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 34 }, noDash: true,
      spawns: [
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ at: 34 + i * 4, from: [i % 2 ? 5 : -5, 15 + (i % 3), 5] as [number, number, number], yaw: ((i % 5) - 2) * 3 * DEG, shot: shot({ look: "bolt" as Look, dmg: 54, corr: 0.08, down: 0.6, radius: 1.8, speed: 6.6, home: 0.5 * DEG }) })),
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: 40 + i * 3, from: [i % 2 ? 5 : -5, 17, -1] as [number, number, number], yaw: (i % 2 ? -1 : 1) * (14 + i * 6) * DEG, pitch: 34 * DEG, shot: shot({ look: "missile" as Look, dmg: 37, corr: 0.06, down: 0.5, speed: 3, home: 1.7 * DEG, radius: 1.2, blast: 3, life: 150 }) })),
      ],
    },
  },
  melee: {
    n: swing("bollard.n", "砲身打ち", [stage({ dmg: 65, corr: 0.2, down: 1.7, start: 15 }), stage({ dmg: 86, corr: 0.2, down: 1.3, start: 14, total: 48, hit: "knock", launch: [2.2, 0.6] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    f: swing("bollard.f", "体当たり", [stage({ dmg: 91, corr: 0.25, down: 2, start: 14, total: 48, hit: "knock", launch: [2.6, 0.5], lunge: 2.4 })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
    s: swing("bollard.s", "振り回し", [stage({ dmg: 81, corr: 0.22, down: 1.8, start: 16, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    b: swing("bollard.b", "踏みつけ", [stage({ dmg: 86, corr: 0.22, down: 2, start: 17, total: 48, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    d: swing("bollard.d", "轢き", [stage({ dmg: 84, corr: 0.22, down: 1.8, start: 13, total: 44, hit: "knock", launch: [1, 1.1], lunge: 2.6 })], { approach: 14, hold: 11.5, rush: 26, speed: 3 }),
  },
};

const kedge: MachineSpec = {
  id: "kedge", name: "KEDGE", kana: "ケッジ", cost: 1500, role: "支援・換装",
  creed: "小さな錨が、大きな船を動かす",
  hp: 490, dashes: 6, lock: 160, walk: 0.47, rise: 1.02, dash: 3.12, cruise: 1.84, turn: 5.6 * DEG, crawler: false,
  modes: [{ name: "曳航", speed: 1.03, dashes: 6 }, { name: "投錨", speed: 0.92, dashes: 6 }],
  charge: { shot: 100, melee: 110 },
  actions: {
    main: [{
      id: "kedge.main.a", label: "連射銃", help: "3発でよろける連射。押し続けて撃つ", weapon: "shot", ammo: { max: 50, reload: 330, mode: "all" },
      start: 10, total: 26, move: "free", cancels: FROM_BEAM,
      spawns: [0, 1, 2, 3].map((i) => ({ at: 10 + i * 4, from: [2.4, 11, 6] as [number, number, number], shot: shot({ look: "tracer" as Look, dmg: 15, corr: 0.06, down: 0.4, flinch: 0.34, speed: 6, home: 0.5 * DEG, radius: 0.8, life: 60 }) })),
    }, {
      id: "kedge.main.b", label: "長砲", help: "射程いっぱいまで届く速い一発", weapon: "shot", ammo: { max: 4, reload: 310, mode: "each" },
      start: 18, total: 44, move: "stop", slip: 0.92, cancels: FROM_BEAM, turn: true,
      spawns: [{ at: 18, from: [2.4, 11, 10], shot: shot({ look: "lance", dmg: 70, corr: 0.35, down: 2.5, speed: 10.5, home: 0.16 * DEG, radius: 0.9, life: 60, hit: "knock" }) }],
    }],
    sub: [{
      id: "kedge.sub.a", label: "浮標機雷", help: "その場に漂わせる。踏ませて足を止める", weapon: "shot", ammo: { max: 2, reload: 420, mode: "all" },
      start: 10, total: 34, move: "stop", slip: 0.97, cancels: [CMD.main, CMD.spShot, CMD.spMelee],
      spawns: [-1, 0, 1].map((i) => ({ at: 10 + (i + 1) * 3, from: [i * 6, 11, 5] as [number, number, number], yaw: -i * 30 * DEG, pitch: 8 * DEG, shot: shot({ look: "mine" as Look, kind: "mine" as const, dmg: 40, corr: 0.2, down: 1, speed: 2.2, home: 0, radius: 7, blast: 8, life: 330, hit: "stun" as HitKind }) })),
    }, {
      id: "kedge.sub.b", label: "散弾錨", help: "近づく敵を吹き飛ばす", weapon: "shot", ammo: { max: 2, reload: 320, mode: "each" },
      start: 12, total: 42, move: "stop", slip: 0.95, cancels: FROM_BEAM, turn: true,
      spawns: [-10, -5, 0, 5, 10].map((a) => ({ at: 12, from: [0, 11, 6] as [number, number, number], yaw: a * DEG, shot: shot({ look: "shell" as Look, dmg: 34, corr: 0.1, down: 1.3, speed: 6, home: 0.1 * DEG, radius: 1, life: 20, hit: "knock" as HitKind }) })),
    }],
    spShot: {
      id: "kedge.spshot", label: "曳索", help: "被弾中の相方を引き抜く。無事なら相方へ飛ぶ", weapon: "special", ammo: { max: 1, reload: 1020, mode: "all" }, cost: 600,
      start: 10, total: 46, move: "stop", cancels: [CMD.main, CMD.sub], tow: true, stepOk: true,
      glide: { from: 10, to: 40, speed: 3.6, toward: "ally", lift: 0.12 },
    },
    spMelee: {
      id: "kedge.spmelee", label: "換装", help: "曳航(連射と機雷)と投錨(長砲と散弾)を切り替える", weapon: "special",
      start: 6, total: 20, move: "stop", slip: 0.97, cancels: [CMD.main, CMD.sub, CMD.spShot], mode: { toggle: true },
    },
    chargeShot: {
      id: "kedge.cs", label: "艀呼び", help: "2艘が遅れて援護射撃する", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
      start: 8, total: 30, move: "stop", slip: 0.97, cancels: [CMD.main, CMD.sub, CMD.spMelee],
      spawns: [-1, 1].map((s) => ({ at: 8, from: [s * 11, 17, -2] as [number, number, number], shot: shot({ look: "drone" as Look, kind: "drone" as const, dmg: 0, speed: 0, home: 0, radius: 2.4, life: 150, every: 38, delay: 34, shots: 3, hp: 1, child: shot({ look: "beam", dmg: 40, corr: 0.22, down: 1.3, speed: 6, home: 0.42 * DEG }) }) })),
    },
    super: {
      id: "kedge.super", label: "船団", help: "覚醒中の一度きり。六艘で撃ち続ける", weapon: "shot",
      start: 26, total: 60, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 26 }, noDash: true,
      spawns: [-3, -2, -1, 1, 2, 3].map((s) => ({ at: 26, from: [s * 9, 20 - Math.abs(s) * 2, -3] as [number, number, number], shot: shot({ look: "drone" as Look, kind: "drone" as const, dmg: 0, speed: 0, home: 0, radius: 2.4, life: 260, every: 30, delay: 14 + (s + 3) * 5, shots: 7, hp: 1, child: shot({ look: "beam", dmg: 30, corr: 0.12, down: 0.9, speed: 6.4, home: 0.5 * DEG }) }) })),
    },
  },
  melee: {
    n: swing("kedge.n", "銃床 二段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 13 }), stage({ dmg: 75, corr: 0.18, down: 1.3, start: 11, total: 44, hit: "knock", launch: [2, 0.8] })], { approach: 14, hold: 11.5, rush: 22, speed: 2.7 }),
    f: swing("kedge.f", "錨突き", [stage({ dmg: 78, corr: 0.22, down: 1.9, start: 14, total: 44, hit: "knock", launch: [2.4, 0.5], reach: 16.5, lunge: 2.1 })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
    s: swing("kedge.s", "鎖回し", [stage({ dmg: 28, corr: 0.07, down: 0.6, start: 15, hits: 3, every: 6, active: 20, total: 50, arc: 180 * DEG, reach: 18.5, hit: "stun" })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    b: swing("kedge.b", "跳ね上げ", [stage({ dmg: 70, corr: 0.2, down: 1.7, start: 15, total: 42, hit: "knock", launch: [0.3, 1.7] })], { approach: 14, hold: 11.5, rush: 16 }),
    d: swing("kedge.d", "蹴り抜け", [stage({ dmg: 72, corr: 0.2, down: 1.7, start: 12, total: 40, hit: "knock", launch: [0.9, 1], lunge: 2.7 })], { approach: 14, hold: 11.5, rush: 28, speed: 3.1 }),
  },
};

const pack = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

const fresnel: MachineSpec = {
  id: "fresnel", name: "FRESNEL", kana: "フレネル", cost: 3000, role: "射撃・交差射撃",
  creed: "光は、曲げた数だけ逃げ道を消す",
  hp: 740, dashes: 8, lock: 190, walk: 0.45, rise: 1.1, dash: 3.52, cruise: 1.96, turn: 4.8 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 8 }],
  charge: { shot: 95, melee: 110 },
  actions: {
    main: [{
      id: "fresnel.main", label: "灯条ライフル", help: "置きレンズがあれば、同時に別の角度からも撃つ", weapon: "shot", ammo: { max: 7, reload: 150, mode: "each" },
      start: 16, total: 34, move: "free", cancels: FROM_BEAM,
      spawns: [{ at: 16, from: [2.6, 13, 8], shot: shot({ look: "beam", dmg: 69, speed: 7.4, home: 0.52 * DEG, radius: 1.1 }) }],
    }],
    sub: [{
      id: "fresnel.sub", label: "置きレンズ", help: "左右に2枚置く。ライフルと集光に合わせて撃つ", weapon: "special", ammo: { max: 1, reload: 540, mode: "all" },
      start: 12, total: 30, move: "stop", slip: 0.97, cancels: [CMD.main, CMD.spShot, CMD.spMelee],
      spawns: [-1, 1].map((s) => ({ at: 12, from: [s * 20, 15, 4] as [number, number, number], shot: shot({ look: "lens", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 2.6, life: 620, delay: 9999, shots: 4, hp: 1, relay: ["fresnel.main", "fresnel.cs"], child: shot({ look: "beam", dmg: 41, corr: 0.2, down: 1.2, speed: 6.4, home: 0.3 * DEG }) }) })),
    }],
    spShot: {
      id: "fresnel.spshot", label: "灯台照射", help: "太い照射。銃口がゆっくり追いかける", weapon: "shot", ammo: { max: 1, reload: 1020, mode: "all" },
      start: 30, total: 96, move: "stop", slip: 0.86, cancels: [], turn: true,
      spawns: [{ at: 30, from: [2.6, 13, 9], shot: shot({ look: "laser", kind: "laser", dmg: 20, corr: 0.05, down: 0.36, speed: 16, home: 0.13 * DEG, radius: 2.5, life: 52, every: 3, pierce: true }) }],
    },
    spMelee: {
      id: "fresnel.spmelee", label: "閃光環", help: "目の前に広がる光の輪。触れた相手の足を止める", weapon: "special", ammo: { max: 1, reload: 660, mode: "all" },
      start: 13, total: 40, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spShot], turn: true,
      spawns: [{ at: 13, from: [0, 13, 5], shot: shot({ look: "wave", dmg: 29, corr: 0.15, down: 0.6, hit: "stun", speed: 3.2, home: 0, radius: 2.4, grow: 0.22, life: 17, pierce: true }) }],
    },
    chargeShot: {
      id: "fresnel.cs", label: "集光", help: "太く速い一撃。置きレンズも同時に撃つ", weapon: "shot",
      start: 15, total: 52, move: "stop", slip: 0.93, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 15, from: [2.6, 13, 10], shot: shot({ look: "lance", dmg: 111, corr: 0.4, down: 4, hit: "knock", speed: 9, home: 0.18 * DEG, radius: 1.4 }) }],
    },
    super: {
      id: "fresnel.super", label: "全灯", help: "覚醒中の一度きり。光輪で束ねた光で焼き払う", weapon: "shot",
      start: 40, total: 126, move: "stop", slip: 0.85, cancels: [], turn: true, armor: { from: 1, to: 40 }, noDash: true,
      spawns: [{ at: 40, from: [0, 15, 9], shot: shot({ look: "laser", kind: "laser", dmg: 25, corr: 0.04, down: 0.29, speed: 20, home: 0.16 * DEG, radius: 4.8, life: 60, every: 3, pierce: true }) }],
    },
  },
  melee: {
    n: swing("fresnel.n", "銃床 二段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 13 }), stage({ dmg: 77, corr: 0.18, down: 1.3, start: 12, total: 46, hit: "knock", launch: [2.1, 0.7] })], { approach: 14, hold: 11.5, rush: 22, speed: 2.7 }),
    f: swing("fresnel.f", "押し蹴り", [stage({ dmg: 75, corr: 0.2, down: 1.8, start: 13, total: 44, hit: "knock", launch: [2.6, 0.5], lunge: 2 })], { approach: 14, hold: 11.5, rush: 24, speed: 2.9 }),
    s: swing("fresnel.s", "回し打ち", [stage({ dmg: 69, corr: 0.2, down: 1.7, start: 14, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1.1] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.6, bend: 4 * DEG }),
    b: swing("fresnel.b", "蹴り上げ", [stage({ dmg: 68, corr: 0.2, down: 1.7, start: 14, total: 42, hit: "knock", launch: [0.3, 1.75] })], { approach: 14, hold: 11.5, rush: 16 }),
    d: swing("fresnel.d", "蹴り抜け", [stage({ dmg: 71, corr: 0.2, down: 1.7, start: 12, total: 40, hit: "knock", launch: [0.9, 1.1], lunge: 2.7 })], { approach: 14, hold: 11.5, rush: 28, speed: 3.2 }),
  },
};

const fid: MachineSpec = {
  id: "fid", name: "FID", kana: "フィッド", cost: 3000, role: "格闘・高機動",
  creed: "ほどけない結び目は、まだ見つかっていない",
  hp: 850, dashes: 8, lock: 128, walk: 0.5, rise: 1.14, dash: 3.68, cruise: 2.02, turn: 5.8 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 8 }],
  charge: { shot: 85, melee: 100 },
  actions: {
    main: [{
      id: "fid.main", label: "投げ針", help: "細く速い針。どこからでも格闘へつながる", weapon: "shot", ammo: { max: 5, reload: 160, mode: "each" },
      start: 13, total: 32, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [{ at: 13, from: [-3, 13, 6], shot: shot({ look: "needle", dmg: 65, corr: 0.25, down: 1.6, speed: 7, home: 0.4 * DEG, radius: 0.8, life: 70 }) }],
    }],
    sub: [{
      id: "fid.sub", label: "縫い止め", help: "当たると縫い付けて動きを止める", weapon: "shot", ammo: { max: 1, reload: 400, mode: "all" },
      start: 14, total: 40, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.spMelee, CMD.melee], turn: true,
      spawns: [{ at: 14, from: [-3, 13, 6], shot: shot({ look: "needle", dmg: 33, corr: 0.15, down: 0.5, hit: "stun", speed: 6.6, home: 0.7 * DEG, radius: 1.3, life: 48 }) }],
    }],
    spShot: {
      id: "fid.spshot", label: "散らし針", help: "5本が開いてから相手へ集まる", weapon: "shot", ammo: { max: 1, reload: 560, mode: "all" },
      start: 14, total: 42, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.sub, CMD.spMelee, CMD.melee], turn: true,
      spawns: [-2, -1, 0, 1, 2].map((i) => ({ at: 14, from: [i * 1.4, 15, 2] as [number, number, number], yaw: i * 26 * DEG, pitch: (26 - Math.abs(i) * 6) * DEG, shot: shot({ look: "needle", kind: "fin", dmg: 38, corr: 0.1, down: 0.8, speed: 4.6, home: 3.2 * DEG, radius: 1.2, life: 80 }) })),
    },
    spMelee: {
      id: "fid.spmelee", label: "抜け綱", help: "レバーの方向へ鋭く滑る。格闘の途中からも出せる", weapon: "special", ammo: { max: 2, reload: 330, mode: "each" }, cost: 760,
      start: 2, total: 22, move: "stop", slip: 0.9, cancels: [CMD.main, CMD.sub, CMD.spShot, CMD.melee], stepOk: true,
      glide: { from: 2, to: 15, speed: 4.1, toward: "lever", lift: 0 },
    },
    chargeShot: {
      id: "fid.cs", label: "通し針", help: "壁際まで貫く一本", weapon: "shot",
      start: 13, total: 46, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.spMelee, CMD.melee], turn: true,
      spawns: [{ at: 13, from: [2.6, 13, 9], shot: shot({ look: "spear", dmg: 109, corr: 0.35, down: 3, hit: "knock", speed: 8.4, home: 0.2 * DEG, radius: 1.3, life: 60, pierce: true }) }],
    },
    super: {
      id: "fid.super", label: "総解き", help: "覚醒中の一度きり。すれ違いながら斬り続ける", weapon: "melee",
      start: 24, total: 106, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 58 }, noDash: true,
      glide: { from: 6, to: 58, speed: 4.1, toward: "enemy", lift: 0, bend: 4.4 * DEG },
    },
  },
  melee: {
    n: swing("fid.n", "解き 四段", [
      stage({ dmg: 69, corr: 0.18, down: 1.7, start: 8, reach: 15.5 }), stage({ dmg: 56, corr: 0.12, down: 0.3, start: 7, reach: 15.5 }),
      stage({ dmg: 29, corr: 0.04, down: 0.15, start: 7, hits: 3, every: 4, active: 13, total: 34, reach: 16.5, lunge: 1.6 }), stage({ dmg: 95, corr: 0.12, down: 1, start: 12, total: 44, hit: "knock", launch: [2.2, 0.8], reach: 16.5 }),
    ], { rush: 30, speed: 3.4, bend: 4 * DEG, into: [CMD.spMelee] }),
    f: swing("fid.f", "貫き", [stage({ dmg: 38, corr: 0.08, down: 1, start: 10, reach: 18, arc: 32 * DEG, lunge: 2.6 }), stage({ dmg: 85, corr: 0.16, down: 1.2, start: 8, total: 44, hit: "knock", launch: [2.7, 0.4], reach: 18, lunge: 2 })], { rush: 34, speed: 3.6, into: [CMD.spMelee] }),
    s: swing("fid.s", "巻き込み", [stage({ dmg: 69, corr: 0.18, down: 1.7, start: 10, arc: 105 * DEG, reach: 15.5 }), stage({ dmg: 82, corr: 0.16, down: 1, start: 10, total: 42, hit: "knock", launch: [1, 1.2], arc: 105 * DEG, reach: 15.5 })], { rush: 28, speed: 3.3, bend: 6.4 * DEG, into: [CMD.spMelee] }),
    b: swing("fid.b", "すくい上げ", [stage({ dmg: 75, corr: 0.18, down: 1.7, start: 11, total: 38, hit: "knock", launch: [0.3, 1.9], reach: 15.5 })], { rush: 20, into: [CMD.spMelee] }),
    d: swing("fid.d", "すれ違い", [stage({ dmg: 85, corr: 0.18, down: 1.7, start: 9, total: 34, lunge: 3.6, arc: 85 * DEG, hit: "knock", launch: [0.6, 1.3], reach: 15.5 })], { rush: 38, speed: 3.9, into: [CMD.spMelee] }),
  },
};

const dart = (dmg: number, shots: number, delay: number, seek: number): ShotSpec => shot({ look: "dart", kind: "drone", dmg: 0, speed: 3.4, home: 1, seek, radius: 1.6, life: delay + shots * 30 + 24, delay, every: 30, shots, hp: 1, child: shot({ look: "beam", dmg, corr: 0.12, down: 0.9, speed: 6.4, home: 0.26 * DEG }) });

const sextant: MachineSpec = {
  id: "sextant", name: "SEXTANT", kana: "セクスタント", cost: 2500, role: "射撃・遠隔兵装",
  creed: "三つの角度がわかれば、逃げ場所もわかる",
  hp: 620, dashes: 7, lock: 176, walk: 0.46, rise: 1.08, dash: 3.44, cruise: 1.92, turn: 5 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 95, melee: 110 },
  actions: {
    main: [{
      id: "sextant.main", label: "測距銃", help: "足を止めない基本の射撃", weapon: "shot", ammo: { max: 7, reload: 150, mode: "each" },
      start: 16, total: 34, move: "free", cancels: FROM_BEAM,
      spawns: [{ at: 16, from: [2.6, 13, 7], shot: shot({ look: "beam", dmg: 66, speed: 7, home: 0.5 * DEG, radius: 1.1 }) }],
    }],
    sub: [{
      id: "sextant.sub", label: "星針", help: "2基が相手の横へ回り込んで撃つ。足は止まらない", weapon: "shot", ammo: { max: 2, reload: 400, mode: "all" },
      start: 8, total: 26, move: "free", cancels: [CMD.main, CMD.spShot, CMD.spMelee],
      spawns: [-1, 1].map((s) => ({ at: 8, from: [s * 4, 18, -2] as [number, number, number], shot: dart(34, 2, 44, 34) })),
    }],
    spShot: {
      id: "sextant.spshot", label: "子午線", help: "扇に開く3本。横へ逃げる相手を捕まえる", weapon: "shot", ammo: { max: 1, reload: 620, mode: "all" },
      start: 18, total: 50, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [-9, 0, 9].map((a) => ({ at: 18, from: [2.6, 13, 7] as [number, number, number], yaw: a * DEG, shot: shot({ look: "lance", dmg: 62, corr: 0.25, down: 2, speed: 6.8, home: 0.3 * DEG, radius: 1.3, hit: "stagger" }) })),
    },
    spMelee: {
      id: "sextant.spmelee", label: "緯度跳び", help: "レバーの方向へ高く跳ぶ", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 900,
      start: 2, total: 30, move: "stop", slip: 0.97, cancels: [CMD.main, CMD.sub, CMD.spShot, CMD.melee], stepOk: true,
      glide: { from: 2, to: 22, speed: 2.9, toward: "lever", lift: 1.35 },
    },
    chargeShot: {
      id: "sextant.cs", label: "天測射撃", help: "細く速い一撃", weapon: "shot",
      start: 14, total: 48, move: "stop", slip: 0.93, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 14, from: [2.6, 13, 8], shot: shot({ look: "lance", dmg: 99, corr: 0.4, down: 3.5, hit: "knock", speed: 9.2, home: 0.18 * DEG, radius: 1.2 }) }],
    },
    super: {
      id: "sextant.super", label: "全天儀", help: "覚醒中の一度きり。8基で囲んで撃ち続ける", weapon: "shot",
      start: 26, total: 62, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 26 }, noDash: true,
      spawns: pack(8, (i) => ({ at: 26 + (i >> 1) * 4, from: [(i % 2 ? 1 : -1) * (4 + (i >> 1) * 2), 17, -2] as [number, number, number], shot: dart(26, 4, 46 + i * 3, 30 + (i % 3) * 6) })),
    },
  },
  melee: {
    n: swing("sextant.n", "弧刃 三段", [stage({ dmg: 60, corr: 0.2, down: 1.7, start: 11 }), stage({ dmg: 51, corr: 0.14, down: 0.3, start: 9 }), stage({ dmg: 74, corr: 0.14, down: 1, start: 12, total: 46, hit: "knock", launch: [2.1, 0.7] })], { rush: 24 }),
    f: swing("sextant.f", "突き", [stage({ dmg: 76, corr: 0.2, down: 1.8, start: 12, total: 46, hit: "knock", launch: [2.5, 0.4], reach: 16.5, arc: 34 * DEG, lunge: 2.2 })], { rush: 26, speed: 3 }),
    s: swing("sextant.s", "弧払い", [stage({ dmg: 59, corr: 0.18, down: 1.7, start: 12, arc: 95 * DEG }), stage({ dmg: 68, corr: 0.17, down: 1, start: 11, total: 44, hit: "knock", launch: [1.1, 1.15] })], { bend: 4.8 * DEG, rush: 24 }),
    b: swing("sextant.b", "見上げ", [stage({ dmg: 68, corr: 0.2, down: 1.7, start: 13, total: 40, hit: "knock", launch: [0.35, 1.75] })], { rush: 18 }),
    d: swing("sextant.d", "渡り", [stage({ dmg: 72, corr: 0.2, down: 1.7, start: 11, total: 38, arc: 80 * DEG, lunge: 3, hit: "knock", launch: [0.6, 1.2] })], { rush: 32, speed: 3.4 }),
  },
};

const harpoon: MachineSpec = {
  id: "harpoon", name: "HARPOON", kana: "ハープーン", cost: 2500, role: "槍・中距離",
  creed: "投げた槍は、手ぶらの理由になる",
  hp: 680, dashes: 7, lock: 140, walk: 0.47, rise: 1.06, dash: 3.5, cruise: 1.93, turn: 5.2 * DEG, crawler: false,
  modes: [{ name: "槍", speed: 1, dashes: 7 }, { name: "素手", speed: 1.05, dashes: 8 }],
  charge: { shot: 85, melee: 105 },
  actions: {
    main: [{
      id: "harpoon.main.a", label: "腕銛", help: "太い銛を1本撃つ。槍はそのまま", weapon: "shot", ammo: { max: 5, reload: 175, mode: "each" },
      start: 15, total: 34, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [{ at: 15, from: [-3, 13, 6], shot: shot({ look: "spear", dmg: 71, corr: 0.3, down: 1.8, speed: 6, home: 0.44 * DEG, radius: 1.1, life: 80 }) }],
    }, {
      id: "harpoon.main.b", label: "背負い銛", help: "背中の銛を2本続けて投げる", weapon: "shot", ammo: { max: 4, reload: 190, mode: "each" },
      start: 13, total: 34, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [0, 1].map((i) => ({ at: 13 + i * 6, from: [i ? -2.6 : 2.6, 14, 6] as [number, number, number], shot: shot({ look: "spear", dmg: 46, corr: 0.18, down: 1.1, speed: 6.4, home: 0.5 * DEG, radius: 1.1, life: 80 }) })),
    }],
    sub: [{
      id: "harpoon.sub.a", label: "石突き払い", help: "扇の風圧で近い射撃戦を断つ", weapon: "shot", ammo: { max: 1, reload: 330, mode: "all" },
      start: 14, total: 42, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.spMelee, CMD.melee], turn: true,
      spawns: [{ at: 14, from: [0, 12, 6], shot: shot({ look: "wave", dmg: 67, corr: 0.25, down: 2, hit: "knock", speed: 4.4, home: 0.2 * DEG, radius: 2.2, grow: 0.1, life: 24, pierce: true }) }],
    }, {
      id: "harpoon.sub.b", label: "綱伝い", help: "刺した槍の綱をたぐって相手へ飛び込む", weapon: "special", ammo: { max: 1, reload: 300, mode: "all" }, cost: 700,
      start: 4, total: 34, move: "stop", cancels: [CMD.melee, CMD.main], stepOk: true,
      glide: { from: 3, to: 27, speed: 4.2, toward: "enemy", lift: 0, bend: 3 * DEG },
    }],
    spShot: {
      id: "harpoon.spshot", label: "大銛投げ", help: "握った槍を投げる。拾うまで素手になる", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
      start: 18, total: 46, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true, mode: { set: 1, frames: 540 },
      spawns: [{ at: 18, from: [3, 14, 6], shot: shot({ look: "spear", dmg: 111, corr: 0.3, down: 2.5, hit: "stun", speed: 7.4, home: 0.4 * DEG, radius: 2, life: 60, pierce: true }) }],
    },
    spMelee: {
      id: "harpoon.spmelee", label: "手繰り", help: "レバーの方向へ滑りながら、投げた槍を引き戻す", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 700,
      start: 8, total: 26, move: "stop", slip: 0.92, cancels: [CMD.main, CMD.sub, CMD.spShot, CMD.melee], stepOk: true, mode: { set: 0 },
      glide: { from: 2, to: 16, speed: 3.5, toward: "lever", lift: 0 },
    },
    chargeShot: {
      id: "harpoon.cs", label: "三連銛", help: "扇に開く3本。強く吹き飛ばす", weapon: "shot",
      start: 14, total: 48, move: "stop", slip: 0.94, cancels: [CMD.spMelee, CMD.melee, CMD.main], turn: true,
      spawns: [-6, 0, 6].map((a) => ({ at: 14, from: [a * 0.3, 14, 6] as [number, number, number], yaw: a * DEG, shot: shot({ look: "spear", dmg: 63, corr: 0.2, down: 1.8, speed: 6.6, home: 0.2 * DEG, radius: 1.2, life: 60, hit: "knock" }) })),
    },
    super: {
      id: "harpoon.super", label: "鯨落とし", help: "覚醒中の一度きり。高く跳び、槍ごと落ちる", weapon: "melee",
      start: 44, total: 92, move: "stop", slip: 0.97, cancels: [], turn: true, armor: { from: 1, to: 50 }, noDash: true, ground: true, mode: { set: 0 },
      glide: { from: 4, to: 46, speed: 3.4, toward: "enemy", lift: 1.5, bend: 4 * DEG },
    },
  },
  melee: {
    n: swing("harpoon.n", "槍 三段", [stage({ dmg: 65, corr: 0.18, down: 1.7, start: 10, reach: 17, arc: 40 * DEG, lunge: 1.8 }), stage({ dmg: 55, corr: 0.13, down: 0.3, start: 9, reach: 17, arc: 95 * DEG }), stage({ dmg: 83, corr: 0.13, down: 1, start: 13, total: 48, hit: "knock", launch: [2.3, 0.7], reach: 17.5 })], { rush: 26, speed: 3.1, approach: 17, hold: 15 }),
    f: swing("harpoon.f", "長突き", [stage({ dmg: 87, corr: 0.2, down: 2, start: 12, total: 46, hit: "knock", launch: [2.8, 0.5], reach: 20, arc: 28 * DEG, lunge: 2.6 })], { rush: 34, speed: 3.4, approach: 18, hold: 15 }),
    s: swing("harpoon.s", "大払い", [stage({ dmg: 69, corr: 0.18, down: 1.7, start: 13, arc: 130 * DEG, reach: 18 }), stage({ dmg: 73, corr: 0.16, down: 1, start: 12, total: 46, hit: "knock", launch: [1.2, 1.1], arc: 130 * DEG, reach: 18 })], { rush: 22, bend: 4 * DEG, approach: 17, hold: 15 }),
    b: swing("harpoon.b", "跳ね上げ", [stage({ dmg: 75, corr: 0.18, down: 1.7, start: 12, total: 40, hit: "knock", launch: [0.3, 1.9], reach: 17 })], { rush: 18, approach: 17, hold: 15 }),
    d: swing("harpoon.d", "突き抜け", [stage({ dmg: 79, corr: 0.18, down: 1.8, start: 11, total: 40, lunge: 3.2, arc: 60 * DEG, hit: "knock", launch: [1, 1], reach: 18 })], { rush: 34, speed: 3.5, approach: 17, hold: 15 }),
  },
};

const fender: MachineSpec = {
  id: "fender", name: "FENDER", kana: "フェンダー", cost: 2000, role: "防御・返し技",
  creed: "ぶつかるために、やわらかくできている",
  hp: 630, dashes: 6, lock: 136, walk: 0.44, rise: 1.02, dash: 3.3, cruise: 1.9, turn: 5 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 90, melee: 100 },
  actions: {
    main: [{
      id: "fender.main", label: "浮輪", help: "大きくて遅い。避けにくく、置いておける", weapon: "shot", ammo: { max: 4, reload: 190, mode: "each" },
      start: 15, total: 36, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [{ at: 15, from: [-3.5, 10, 6], shot: shot({ look: "buoy", dmg: 74, corr: 0.3, down: 1.8, speed: 4, home: 0.8 * DEG, radius: 2.6, life: 120 }) }],
    }],
    sub: [{
      id: "fender.sub", label: "挟み浮輪", help: "左右から弧を描いて挟む", weapon: "shot", ammo: { max: 1, reload: 340, mode: "all" },
      start: 13, total: 42, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.spShot, CMD.spMelee, CMD.melee], turn: true,
      spawns: [-1, 1].map((s) => ({ at: 13, from: [s * 4, 10, 3] as [number, number, number], yaw: -s * 48 * DEG, shot: shot({ look: "buoy", kind: "fin", dmg: 52, corr: 0.2, down: 1.3, speed: 4.1, home: 2.6 * DEG, radius: 2.4, life: 100 }) })),
    }],
    spShot: {
      id: "fender.spshot", label: "大浮輪", help: "行きと戻りの両方で押し流す", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
      start: 19, total: 48, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 19, from: [0, 10, 7], shot: shot({ look: "buoy", kind: "boomerang", dmg: 62, corr: 0.2, down: 1.5, speed: 3, home: 0.8 * DEG, radius: 4.6, life: 92, pierce: true, hit: "stagger" }) }],
    },
    spMelee: {
      id: "fender.spmelee", label: "受け身構え", help: "構えている間に格闘を受けると、受け止めて殴り返す", weapon: "special", cost: 500, ammo: { max: 2, reload: 300, mode: "each" },
      start: 3, total: 44, move: "stop", slip: 0.92, cancels: [], turn: true, stepOk: true, counter: { from: 3, to: 34 }, barrier: { from: 3, to: 34 },
    },
    chargeShot: {
      id: "fender.cs", label: "防舷突進", help: "射撃を受けても止まらずにぶつかる", weapon: "melee",
      start: 12, total: 58, move: "stop", slip: 0.92, cancels: [], turn: true, stepOk: true, armor: { from: 4, to: 40 },
      glide: { from: 8, to: 40, speed: 3.3, toward: "enemy", lift: 0, bend: 2.2 * DEG },
    },
    super: {
      id: "fender.super", label: "総出し", help: "覚醒中の一度きり。浮輪で埋め尽くす", weapon: "shot",
      start: 30, total: 104, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 60 }, noDash: true,
      spawns: pack(12, (i) => ({ at: 30 + i * 5, from: [(i % 2 ? 4 : -4), 11, 4] as [number, number, number], yaw: (((i * 5) % 7) - 3) * 8 * DEG, shot: shot({ look: "buoy", dmg: 48, corr: 0.08, down: 0.6, speed: 4.4, home: 1.2 * DEG, radius: 2.8, life: 120 }) })),
    },
  },
  counterBack: {
    id: "fender.back", label: "返し", help: "受け止めた相手を殴り飛ばす", weapon: "melee",
    start: 14, total: 44, move: "stop", slip: 0.9, cancels: [], turn: true, armor: { from: 0, to: 20 }, stepOk: true,
    glide: { from: 2, to: 14, speed: 1.6, toward: "enemy", lift: 0, bend: 12 * DEG },
  },
  melee: {
    n: swing("fender.n", "殴り 三段", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 11 }), stage({ dmg: 56, corr: 0.14, down: 0.3, start: 10 }), stage({ dmg: 84, corr: 0.15, down: 1.1, start: 13, total: 46, hit: "knock", launch: [2.6, 0.6] })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    f: swing("fender.f", "押し出し", [stage({ dmg: 86, corr: 0.22, down: 2, start: 13, total: 46, hit: "knock", launch: [3, 0.4], lunge: 2.4 })], { approach: 14, hold: 11.5, rush: 28, speed: 3 }),
    s: swing("fender.s", "ぶん回し", [stage({ dmg: 26, corr: 0.06, down: 0.6, start: 13, hits: 3, every: 6, active: 20, total: 50, arc: 180 * DEG, reach: 15 })], { approach: 14, hold: 11.5, rush: 20, speed: 2.7 }),
    b: swing("fender.b", "踏みつけ", [stage({ dmg: 82, corr: 0.2, down: 2, start: 15, total: 46, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 16 }),
    d: swing("fender.d", "体当たり", [stage({ dmg: 78, corr: 0.2, down: 1.7, start: 12, total: 42, hit: "knock", launch: [1.2, 1.1], lunge: 2.8 })], { approach: 14, hold: 11.5, rush: 30, speed: 3.2 }),
  },
};

const foghorn: MachineSpec = {
  id: "foghorn", name: "FOGHORN", kana: "フォグホーン", cost: 2000, role: "範囲・妨害",
  creed: "見えないときほど、よく聞こえる",
  hp: 620, dashes: 6, lock: 182, walk: 0.42, rise: 1.0, dash: 3.18, cruise: 1.86, turn: 4.6 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 100, melee: 110 },
  actions: {
    main: [{
      id: "foghorn.main", label: "拡声銃", help: "進むほど広がる音の輪。遠いと消える", weapon: "shot", ammo: { max: 5, reload: 185, mode: "each" },
      start: 17, total: 38, move: "free", cancels: FROM_BEAM,
      spawns: [{ at: 17, from: [2.6, 12, 7], shot: shot({ look: "wave", dmg: 74, corr: 0.3, down: 1.8, speed: 5.2, home: 0.36 * DEG, radius: 1.2, grow: 0.05, life: 44 }) }],
    }],
    sub: [{
      id: "foghorn.sub", label: "煙霧", help: "霧の中にいる味方は、遠い敵から狙いを定められない", weapon: "special", ammo: { max: 1, reload: 960, mode: "all" },
      start: 12, total: 34, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.spShot, CMD.spMelee],
      spawns: [{ at: 12, from: [0, 6, 4], shot: shot({ look: "fog", kind: "fog", dmg: 0, corr: 0, down: 0, speed: 0, home: 0, radius: 30, life: 480 }) }],
    }],
    spShot: {
      id: "foghorn.spshot", label: "大霧笛", help: "目の前をまとめて痺れさせる太い音", weapon: "shot", ammo: { max: 1, reload: 640, mode: "all" },
      start: 24, total: 60, move: "stop", slip: 0.92, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 24, from: [2, 16, 6], shot: shot({ look: "wave", dmg: 62, corr: 0.2, down: 1, hit: "stun", speed: 4.6, home: 0.24 * DEG, radius: 3, grow: 0.16, life: 30, pierce: true }) }],
    },
    spMelee: {
      id: "foghorn.spmelee", label: "共鳴", help: "まわりの敵をまとめて弾き飛ばす", weapon: "special", ammo: { max: 1, reload: 540, mode: "all" },
      start: 12, total: 44, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spShot],
      spawns: [{ at: 12, from: [0, 9, 0], shot: shot({ look: "wave", dmg: 58, corr: 0.2, down: 2, hit: "knock", speed: 0.02, home: 0, radius: 4, grow: 1.1, life: 13, pierce: true }) }],
    },
    chargeShot: {
      id: "foghorn.cs", label: "三声", help: "同じ所へ続けて3つ鳴らす", weapon: "shot",
      start: 15, total: 62, move: "stop", slip: 0.93, cancels: [CMD.sub, CMD.spMelee], turn: true,
      spawns: [0, 1, 2].map((i) => ({ at: 15 + i * 11, from: [2, 16, 6] as [number, number, number], shot: shot({ look: "wave", dmg: 59, corr: 0.18, down: 1.7, speed: 6.6, home: 0.34 * DEG, radius: 1.8, grow: 0.05, life: 42 }) })),
    },
    super: {
      id: "foghorn.super", label: "総員起こし", help: "覚醒中の一度きり。鳴り止まない大音響", weapon: "shot",
      start: 34, total: 124, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 60 }, noDash: true,
      spawns: pack(10, (i) => ({ at: 34 + i * 7, from: [2, 16, 6] as [number, number, number], shot: shot({ look: "wave", dmg: 49, corr: 0.07, down: 0.55, speed: 6, home: 0.4 * DEG, radius: 3.4, grow: 0.12, life: 46, pierce: true }) })),
    },
  },
  melee: {
    n: swing("foghorn.n", "殴り 二段", [stage({ dmg: 66, corr: 0.2, down: 1.7, start: 14 }), stage({ dmg: 87, corr: 0.2, down: 1.3, start: 13, total: 48, hit: "knock", launch: [2.2, 0.6] })], { approach: 14, hold: 11.5, rush: 20, speed: 2.6 }),
    f: swing("foghorn.f", "押し蹴り", [stage({ dmg: 87, corr: 0.22, down: 2, start: 14, total: 46, hit: "knock", launch: [2.7, 0.5], lunge: 2 })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    s: swing("foghorn.s", "振り回し", [stage({ dmg: 81, corr: 0.22, down: 1.8, start: 16, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    b: swing("foghorn.b", "踏みつけ", [stage({ dmg: 85, corr: 0.22, down: 2, start: 17, total: 48, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    d: swing("foghorn.d", "体当たり", [stage({ dmg: 83, corr: 0.22, down: 1.8, start: 13, total: 44, hit: "knock", launch: [1, 1.1], lunge: 2.6 })], { approach: 14, hold: 11.5, rush: 26, speed: 3 }),
  },
};

const crawler = (dmg: number): ShotSpec => shot({ look: "barnacle", kind: "mine", dmg, corr: 0.2, down: 1.3, hit: "knock", speed: 1.9, home: 0, crawl: 0.72, radius: 5, blast: 7, life: 520 });

const limpet: MachineSpec = {
  id: "limpet", name: "LIMPET", kana: "リンペット", cost: 1500, role: "設置・籠城",
  creed: "ここと決めたら、波のほうが退く",
  hp: 430, dashes: 6, lock: 156, walk: 0.42, rise: 0.94, dash: 3.06, cruise: 1.82, turn: 4.8 * DEG, crawler: true,
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 105, melee: 110 },
  actions: {
    main: [{
      id: "limpet.main", label: "双管銃", help: "左右の腕から1発ずつ", weapon: "shot", ammo: { max: 7, reload: 175, mode: "each" },
      start: 14, total: 34, move: "free", cancels: FROM_BEAM,
      spawns: [-1, 1].map((s) => ({ at: s < 0 ? 14 : 18, from: [s * 3.4, 8, 5] as [number, number, number], shot: shot({ look: "shell", dmg: 32, corr: 0.16, down: 0.95, speed: 5.7, home: 0.42 * DEG, radius: 1.1, life: 84 }) })),
    }],
    sub: [{
      id: "limpet.sub", label: "這い貝", help: "近い敵へ這い寄って爆ぜる3つ", weapon: "shot", ammo: { max: 1, reload: 480, mode: "all" },
      start: 12, total: 36, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.spShot, CMD.spMelee],
      spawns: [-1, 0, 1].map((i) => ({ at: 12 + (i + 1) * 3, from: [i * 4, 9, 4] as [number, number, number], yaw: -i * 38 * DEG, pitch: 12 * DEG, shot: crawler(47) })),
    }],
    spShot: {
      id: "limpet.spshot", label: "殻砲", help: "殻のてっぺんから山なりに4発", weapon: "shot", ammo: { max: 1, reload: 580, mode: "all" },
      start: 18, total: 52, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [0, 1, 2, 3].map((i) => ({ at: 18 + i * 5, from: [0, 15, -4] as [number, number, number], yaw: (i - 1.5) * 6 * DEG, shot: shot({ look: "lob", kind: "lob", dmg: 51, corr: 0.2, down: 1.6, speed: 3.1, home: 0, radius: 1.5, blast: 8, life: 200, hit: "knock" }) })),
    },
    spMelee: {
      id: "limpet.spmelee", label: "殻ごもり", help: "殻をかぶって全方向の射撃を弾く", weapon: "special", ammo: { max: 1, reload: 600, mode: "all" }, cost: 600,
      start: 6, total: 80, move: "stop", slip: 0.93, cancels: [CMD.main, CMD.sub, CMD.spShot], barrier: { from: 6, to: 70, around: true },
    },
    chargeShot: {
      id: "limpet.cs", label: "貝砲台", help: "その場に据えて撃たせる", weapon: "shot", ammo: { max: 1, reload: 660, mode: "all" },
      start: 12, total: 36, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spMelee],
      spawns: [{ at: 12, from: [0, 3, 7], shot: shot({ look: "barnacle", kind: "drone", dmg: 0, speed: 0, home: 0, radius: 2.4, life: 420, every: 62, delay: 40, shots: 6, hp: 1, child: shot({ look: "shell", dmg: 39, corr: 0.2, down: 1.3, speed: 5.4, home: 0.4 * DEG }) }) }],
    },
    super: {
      id: "limpet.super", label: "大繁殖", help: "覚醒中の一度きり。殻砲と這い貝をばらまく", weapon: "shot",
      start: 26, total: 84, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 60 }, noDash: true,
      spawns: [
        ...pack(10, (i) => ({ at: 26 + i * 4, from: [0, 15, -4] as [number, number, number], yaw: (((i * 3) % 7) - 3) * 5 * DEG, shot: shot({ look: "lob", kind: "lob", dmg: 46, corr: 0.1, down: 0.9, speed: 3.1, home: 0, radius: 1.6, blast: 9, life: 200, hit: "knock" }) })),
        ...pack(6, (i) => ({ at: 28 + i * 3, from: [(i - 2.5) * 2.4, 9, 4] as [number, number, number], yaw: (2.5 - i) * 24 * DEG, pitch: 14 * DEG, shot: crawler(39) })),
      ],
    },
  },
  melee: {
    n: swing("limpet.n", "管打ち", [stage({ dmg: 49, corr: 0.2, down: 1.7, start: 13 }), stage({ dmg: 62, corr: 0.18, down: 1.3, start: 12, total: 46, hit: "knock", launch: [2, 0.7] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    f: swing("limpet.f", "頭突き", [stage({ dmg: 67, corr: 0.22, down: 2, start: 14, total: 46, hit: "knock", launch: [2.5, 0.5], lunge: 2.4 })], { approach: 14, hold: 11.5, rush: 24, speed: 2.8 }),
    s: swing("limpet.s", "振り回し", [stage({ dmg: 61, corr: 0.2, down: 1.7, start: 15, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.1, 1.1] })], { approach: 14, hold: 11.5, rush: 16, speed: 2.5 }),
    b: swing("limpet.b", "踏みつけ", [stage({ dmg: 64, corr: 0.2, down: 2, start: 16, total: 46, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 14 }),
    d: swing("limpet.d", "体当たり", [stage({ dmg: 62, corr: 0.2, down: 1.7, start: 13, total: 42, hit: "knock", launch: [1, 1.1], lunge: 2.6 })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
  },
};

const overhead = (i: number, at: number, x: number, z: number, dmg: number): Spawn => ({ at: at + i * 7, over: 105 + i * 3, from: [x, 0, z], shot: shot({ look: "bolt", dmg, corr: 0.18, down: 1.4, speed: 3.6, home: 0, radius: 1.6, blast: 7, life: 60, hit: "stagger" }) });

const semaphore: MachineSpec = {
  id: "semaphore", name: "SEMAPHORE", kana: "セマフォア", cost: 1500, role: "指揮・高機動",
  creed: "合図ひとつで、空が落ちてくる",
  hp: 490, dashes: 7, lock: 166, walk: 0.5, rise: 1.1, dash: 3.36, cruise: 1.92, turn: 5.8 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 100, melee: 110 },
  actions: {
    main: [{
      id: "semaphore.main", label: "旗先銃", help: "旗竿の先から撃つ", weapon: "shot", ammo: { max: 6, reload: 170, mode: "each" },
      start: 15, total: 34, move: "free", cancels: FROM_BEAM,
      spawns: [{ at: 15, from: [2.4, 12, 10], shot: shot({ look: "beam", dmg: 67, corr: 0.3, down: 1.8, speed: 6.8, home: 0.5 * DEG, radius: 1 }) }],
    }],
    sub: [{
      id: "semaphore.sub", label: "砲撃要請", help: "相手の真上へ3発落とさせる", weapon: "shot", ammo: { max: 1, reload: 460, mode: "all" },
      start: 14, total: 44, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.spShot, CMD.spMelee], turn: true,
      spawns: [overhead(0, 14, 0, 0, 52), overhead(1, 14, 5, 7, 52), overhead(2, 14, -5, -7, 52)],
    }],
    spShot: {
      id: "semaphore.spshot", label: "補給の合図", help: "相方のブーストと弾を回復する", weapon: "special", ammo: { max: 1, reload: 900, mode: "all" },
      start: 16, total: 40, move: "stop", slip: 0.96, cancels: [CMD.main, CMD.sub, CMD.spMelee], aid: { boost: 0.4, ammo: 2 },
    },
    spMelee: {
      id: "semaphore.spmelee", label: "旗返し", help: "旗で射撃を払いながら、レバーの方向へ流れる", weapon: "special", ammo: { max: 2, reload: 400, mode: "each" }, cost: 800,
      start: 2, total: 26, move: "stop", slip: 0.92, cancels: [CMD.main, CMD.sub, CMD.spShot, CMD.melee], stepOk: true, barrier: { from: 2, to: 17 },
      glide: { from: 2, to: 17, speed: 3.6, toward: "lever", lift: 0 },
    },
    chargeShot: {
      id: "semaphore.cs", label: "一斉砲撃", help: "相手を中心に5発が横一列に落ちる", weapon: "shot",
      start: 16, total: 48, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [-2, -1, 0, 1, 2].map((i) => ({ at: 16, over: 100 + Math.abs(i) * 5, from: [i * 11, 0, 0] as [number, number, number], shot: shot({ look: "bolt", dmg: 65, corr: 0.25, down: 2, speed: 4.2, home: 0, radius: 1.6, blast: 7, life: 60, hit: "knock" }) })),
    },
    super: {
      id: "semaphore.super", label: "全艦に告ぐ", help: "覚醒中の一度きり。空から降り注ぐ艦砲射撃", weapon: "shot",
      start: 26, total: 112, move: "stop", cancels: [], turn: true, armor: { from: 1, to: 40 }, noDash: true,
      spawns: pack(16, (i) => ({ at: 26 + i * 5, over: 100, from: [(((i * 5) % 7) - 3) * 3.4, 0, (((i * 3) % 7) - 3) * 3.4] as [number, number, number], shot: shot({ look: "bolt", dmg: 58, corr: 0.08, down: 0.7, speed: 5, home: 0, radius: 2, blast: 9, life: 60 }) })),
    },
  },
  melee: {
    n: swing("semaphore.n", "旗打ち 三段", [stage({ dmg: 54, corr: 0.18, down: 1.7, start: 10, reach: 15.5 }), stage({ dmg: 48, corr: 0.13, down: 0.3, start: 8, reach: 15.5 }), stage({ dmg: 73, corr: 0.14, down: 1, start: 12, total: 44, hit: "knock", launch: [2, 0.8], reach: 15.5 })], { rush: 26, speed: 3, approach: 16, hold: 14 }),
    f: swing("semaphore.f", "竿突き", [stage({ dmg: 75, corr: 0.2, down: 1.8, start: 12, total: 44, hit: "knock", launch: [2.5, 0.4], reach: 17.5, arc: 32 * DEG, lunge: 2.2 })], { rush: 28, speed: 3.1, approach: 16, hold: 14 }),
    s: swing("semaphore.s", "翻し", [stage({ dmg: 69, corr: 0.2, down: 1.7, start: 12, total: 42, arc: 115 * DEG, hit: "knock", launch: [1, 1.2], reach: 15.5 })], { rush: 24, bend: 5 * DEG, approach: 16, hold: 14 }),
    b: swing("semaphore.b", "掲揚", [stage({ dmg: 69, corr: 0.2, down: 1.7, start: 12, total: 40, hit: "knock", launch: [0.3, 1.8], reach: 15.5 })], { rush: 18, approach: 16, hold: 14 }),
    d: swing("semaphore.d", "流し旗", [stage({ dmg: 71, corr: 0.2, down: 1.7, start: 10, total: 38, lunge: 3, arc: 85 * DEG, hit: "knock", launch: [0.6, 1.2], reach: 15.5 })], { rush: 32, speed: 3.4, approach: 16, hold: 14 }),
  },
};

export const MACHINES: readonly MachineSpec[] = [halyard, cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore];

export const HEAVY: Record<string, MeleeStage> = {
  "halyard.spmelee": stage({ dmg: 85, corr: 0.2, down: 1.8, start: 24, active: 8, hit: "knock", launch: [0.5, 1], reach: 15.5, arc: 80 * DEG }),
  "cutwater.cm": stage({ dmg: 150, corr: 0.4, down: 5, start: 30, active: 6, hit: "hard", launch: [2.6, 0.7], reach: 17.5, arc: 95 * DEG }),
  "cutwater.super": stage({ dmg: 30, corr: 0.05, down: 0.35, start: 26, active: 60, hits: 12, every: 5, hit: "stagger", launch: [0.6, 0.15], reach: 17.5, arc: 120 * DEG }),
  "fid.super": stage({ dmg: 27, corr: 0.045, down: 0.33, start: 24, active: 60, hits: 12, every: 5, hit: "stagger", launch: [0.6, 0.15], reach: 17.5, arc: 120 * DEG }),
  "harpoon.super": stage({ dmg: 235, corr: 0.5, down: 5, start: 44, active: 8, hit: "hard", launch: [1.4, -1], reach: 20, arc: 180 * DEG }),
  "fender.cs": stage({ dmg: 105, corr: 0.3, down: 3, start: 12, active: 28, hit: "knock", launch: [2.8, 0.6], reach: 13, arc: 60 * DEG }),
  "fender.back": stage({ dmg: 120, corr: 0.3, down: 3, start: 14, active: 6, hit: "hard", launch: [3, 0.8], reach: 18, arc: 90 * DEG }),
};

export const CPU = {
  levels: [
    { name: "凪", delay: 30, noise: 0.5, aggression: 0.35, step: 0.25, punish: 0.35, guard: 0.05, focus: 0.2, thrift: 0.35 },
    { name: "微風", delay: 25, noise: 0.35, aggression: 0.5, step: 0.45, punish: 0.55, guard: 0.12, focus: 0.4, thrift: 0.55 },
    { name: "強風", delay: 20, noise: 0.2, aggression: 0.7, step: 0.65, punish: 0.75, guard: 0.2, focus: 0.6, thrift: 0.75 },
    { name: "時化", delay: 16, noise: 0.1, aggression: 0.85, step: 0.8, punish: 0.9, guard: 0.3, focus: 0.8, thrift: 0.9 },
    { name: "大時化", delay: 13, noise: 0.05, aggression: 1, step: 0.92, punish: 1, guard: 0.38, focus: 0.95, thrift: 1 },
  ],
};
