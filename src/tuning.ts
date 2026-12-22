import { DEG } from "./sim/math.ts";

export const SYSTEM = {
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
  | "beam" | "bolt" | "lance" | "shell" | "tracer" | "missile" | "lob" | "mine" | "hook" | "blade" | "fin" | "wall" | "drone" | "laser";

export interface ShotSpec {
  look: Look;
  kind: "shot" | "laser" | "mine" | "wall" | "drone" | "boomerang" | "lob" | "fin";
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
}

export interface Spawn {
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
  barrier?: { from: number; to: number };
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
  hp: 795, dashes: 8, lock: 172, walk: 0.46, rise: 1.12, dash: 3.62, cruise: 2.0, turn: 5 * DEG, crawler: false,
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
        { at: 12, from: [-6, 15, 1], yaw: 62 * DEG, shot: shot({ look: "fin", kind: "fin", dmg: 60, corr: 0.18, down: 1.1, speed: 5, home: 4 * DEG, radius: 2.2, life: 90 }) },
        { at: 14, from: [6, 15, 1], yaw: -62 * DEG, shot: shot({ look: "fin", kind: "fin", dmg: 60, corr: 0.18, down: 1.1, speed: 5, home: 4 * DEG, radius: 2.2, life: 90 }) },
      ],
    }],
    spShot: {
      id: "halyard.spshot", label: "潮汐照射", help: "細く長い照射。着地に合わせる", weapon: "shot", ammo: { max: 1, reload: 960, mode: "all" },
      start: 26, total: 84, move: "stop", slip: 0.86, cancels: [], turn: true,
      spawns: [{ at: 26, from: [2.6, 13, 9], shot: shot({ look: "laser", kind: "laser", dmg: 23, corr: 0.05, down: 0.42, speed: 17, home: 0.06 * DEG, radius: 1.7, life: 44, every: 3, hit: "stagger", pierce: true }) }],
    },
    spMelee: {
      id: "halyard.spmelee", label: "帆走跳び", help: "弧を描いて跳び、斬りおろして接地する", weapon: "melee", cost: 1100,
      start: 24, total: 60, move: "stop", slip: 0.98, cancels: [], turn: true, stepOk: true,
      glide: { from: 2, to: 28, speed: 2.5, toward: "enemy", lift: 1.5, bend: 2 * DEG }, ground: true,
    },
    chargeShot: {
      id: "halyard.cs", label: "帆柱狙撃", help: "太く速い一撃。強制ダウン", weapon: "shot",
      start: 14, total: 52, move: "stop", slip: 0.93, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 14, from: [2.6, 13, 10], shot: shot({ look: "lance", dmg: 120, corr: 0.4, down: 5, hit: "hard", speed: 9.2, home: 0.2 * DEG, radius: 1.5 }) }],
    },
    chargeMelee: {
      id: "halyard.cm", label: "展帆", help: "10秒間、速度とダッシュ回数が増える", weapon: "special", ammo: { max: 1, reload: 1500, mode: "all", start: 0 },
      start: 14, total: 26, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub], mode: { set: 1, frames: 600 },
    },
    super: {
      id: "halyard.super", label: "満帆照射", help: "覚醒中の一度きり。前方を焼き払う", weapon: "shot",
      start: 38, total: 120, move: "stop", slip: 0.85, cancels: [], turn: true, armor: { from: 1, to: 38 }, noDash: true,
      spawns: [{ at: 38, from: [0, 14, 9], shot: shot({ look: "laser", kind: "laser", dmg: 27, corr: 0.04, down: 0.3, speed: 20, home: 0.1 * DEG, radius: 4.2, life: 58, every: 3, hit: "stagger", pierce: true }) }],
    },
  },
  melee: {
    n: swing("halyard.n", "灯刃 三段", [
      stage({ dmg: 70, corr: 0.2, down: 1.7, start: 10 }),
      stage({ dmg: 60, corr: 0.15, down: 0.3, start: 9 }),
      stage({ dmg: 85, corr: 0.13, down: 1, start: 12, total: 46, hit: "knock", launch: [2.1, 0.75] }),
    ]),
    f: swing("halyard.f", "突き", [stage({ dmg: 36, corr: 0.1, down: 1.2, start: 12, reach: 16.5, arc: 34 * DEG, lunge: 2.2 }), stage({ dmg: 75, corr: 0.18, down: 1.2, start: 7, total: 48, hit: "knock", launch: [2.6, 0.4], reach: 17.5, lunge: 2 })], { rush: 28, speed: 3.1 }),
    s: swing("halyard.s", "回り込み", [stage({ dmg: 65, corr: 0.18, down: 1.7, start: 12, arc: 95 * DEG }), stage({ dmg: 75, corr: 0.17, down: 1, start: 10, total: 44, hit: "knock", launch: [1.1, 1.15] })], { bend: 5 * DEG, rush: 26 }),
    b: swing("halyard.b", "斬り上げ", [stage({ dmg: 75, corr: 0.2, down: 1.7, start: 13, total: 40, hit: "knock", launch: [0.35, 1.75] })], { rush: 18 }),
    d: swing("halyard.d", "抜き胴", [stage({ dmg: 80, corr: 0.2, down: 1.7, start: 11, total: 38, arc: 80 * DEG, lunge: 3, hit: "knock", launch: [0.6, 1.25] })], { rush: 34, speed: 3.5 }),
  },
};

const cutwater: MachineSpec = {
  id: "cutwater", name: "CUTWATER", kana: "カットウォーター", cost: 2500, role: "格闘・切り込み",
  creed: "舳先は波を割るためにある",
  hp: 680, dashes: 7, lock: 134, walk: 0.48, rise: 1.08, dash: 3.58, cruise: 1.95, turn: 5.4 * DEG, crawler: false,
  modes: [{ name: "通常", speed: 1, dashes: 7 }],
  charge: { shot: 80, melee: 100 },
  actions: {
    main: [{
      id: "cutwater.main", label: "掌砲", help: "短い射程の実弾。格闘へつながる", weapon: "shot", ammo: { max: 5, reload: 170, mode: "each" },
      start: 15, total: 34, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee],
      spawns: [{ at: 15, from: [-3, 12, 6], shot: shot({ look: "shell", dmg: 70, corr: 0.3, down: 1.6, speed: 5.6, home: 0.45 * DEG, radius: 1.3, life: 70 }) }],
    }],
    sub: [{
      id: "cutwater.sub", label: "引き錨", help: "当たると目の前へ引き寄せる", weapon: "special", ammo: { max: 1, reload: 260, mode: "all" },
      start: 13, total: 46, move: "stop", slip: 0.95, cancels: [CMD.spMelee, CMD.melee], turn: true,
      spawns: [{ at: 13, from: [-3, 12, 6], shot: shot({ look: "hook", dmg: 30, corr: 0.1, down: 0.4, hit: "pull", speed: 5.6, home: 1.1 * DEG, radius: 2.6, life: 22 }) }],
    }],
    spShot: {
      id: "cutwater.spshot", label: "竜骨投げ", help: "大剣を投げる。行きと戻りの両方に当たる", weapon: "shot", ammo: { max: 1, reload: 540, mode: "all" },
      start: 17, total: 48, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [{ at: 17, from: [3, 13, 5], shot: shot({ look: "blade", kind: "boomerang", dmg: 60, corr: 0.2, down: 1.4, speed: 3.7, home: 0.9 * DEG, radius: 3.4, life: 88, pierce: true }) }],
    },
    spMelee: {
      id: "cutwater.spmelee", label: "波切り", help: "正面の射撃を弾きながら突進する", weapon: "special", ammo: { max: 2, reload: 420, mode: "each" }, cost: 1000,
      start: 6, total: 44, move: "stop", cancels: [CMD.melee, CMD.main, CMD.sub], turn: true, stepOk: true,
      glide: { from: 4, to: 34, speed: 3.5, toward: "enemy", lift: 0, bend: 2.4 * DEG }, barrier: { from: 6, to: 34 },
    },
    chargeShot: {
      id: "cutwater.cs", label: "両掌砲", help: "散る5発。近いほど重い", weapon: "shot",
      start: 13, total: 46, move: "stop", slip: 0.94, cancels: [CMD.spMelee, CMD.melee], turn: true,
      spawns: [-9, -4.5, 0, 4.5, 9].map((a) => ({ at: 13, from: [a * 0.15, 12, 6] as [number, number, number], yaw: a * DEG, shot: shot({ look: "shell" as Look, dmg: 42, corr: 0.12, down: 1.2, speed: 5.6, home: 0.12 * DEG, radius: 1, life: 26, hit: "knock" as HitKind }) })),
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
      stage({ dmg: 70, corr: 0.18, down: 1.7, start: 8, reach: 15.5 }),
      stage({ dmg: 58, corr: 0.12, down: 0.3, start: 8, reach: 15.5 }),
      stage({ dmg: 62, corr: 0.12, down: 0.3, start: 9, reach: 15.5 }),
      stage({ dmg: 95, corr: 0.12, down: 1, start: 13, total: 48, hit: "hard", launch: [1.2, -1.2], reach: 16.5 }),
    ], { rush: 32, speed: 3.3, bend: 4 * DEG }),
    f: swing("cutwater.f", "舳先突き", [stage({ dmg: 30, corr: 0.08, down: 0.9, start: 11, reach: 17.5, arc: 36 * DEG, lunge: 2.4 }), stage({ dmg: 22, corr: 0.03, down: 0.2, start: 6, hits: 4, every: 4, active: 18, total: 38, lunge: 1.8, reach: 17.5 }), stage({ dmg: 80, corr: 0.13, down: 1.2, start: 10, total: 46, hit: "knock", launch: [2.8, 0.5], reach: 17.5 })], { rush: 36, speed: 3.6 }),
    s: swing("cutwater.s", "払い", [stage({ dmg: 68, corr: 0.18, down: 1.7, start: 10, arc: 115 * DEG, reach: 15.5 }), stage({ dmg: 56, corr: 0.12, down: 0.3, start: 8, arc: 115 * DEG, reach: 15.5 }), stage({ dmg: 80, corr: 0.13, down: 1, start: 11, total: 44, hit: "knock", launch: [1, 1.2], arc: 115 * DEG, reach: 15.5 })], { rush: 30, speed: 3.35, bend: 6 * DEG }),
    b: swing("cutwater.b", "錨上げ", [stage({ dmg: 80, corr: 0.18, down: 1.7, start: 11, total: 38, hit: "knock", launch: [0.3, 1.9], reach: 15.5 })], { rush: 22 }),
    d: swing("cutwater.d", "通り波", [stage({ dmg: 85, corr: 0.18, down: 1.7, start: 9, total: 36, lunge: 3.4, arc: 85 * DEG, hit: "knock", launch: [0.7, 1.2], reach: 15.5 })], { rush: 40, speed: 3.9 }),
  },
  counterBack: undefined,
};

const bollard: MachineSpec = {
  id: "bollard", name: "BOLLARD", kana: "ボラード", cost: 2000, role: "射撃・地走",
  creed: "動かないことが、いちばん遠くまで届く",
  hp: 575, dashes: 6, lock: 205, walk: 0.4, rise: 0.96, dash: 3.2, cruise: 1.92, turn: 4.4 * DEG, crawler: true,
  modes: [{ name: "通常", speed: 1, dashes: 6 }],
  charge: { shot: 110, melee: 110 },
  actions: {
    main: [{
      id: "bollard.main", label: "連装砲", help: "重い実弾を2発。片方だけでもよろける", weapon: "shot", ammo: { max: 6, reload: 225, mode: "each" },
      start: 17, total: 38, move: "free", cancels: [CMD.sub, CMD.spShot, CMD.spMelee],
      spawns: [
        { at: 17, from: [-5, 15, 6], shot: shot({ look: "bolt", dmg: 42, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
        { at: 21, from: [5, 15, 6], shot: shot({ look: "bolt", dmg: 42, corr: 0.18, down: 1.1, radius: 1.1, speed: 5.5, home: 0.34 * DEG }) },
      ],
    }],
    sub: [{
      id: "bollard.sub", label: "回遊ミサイル", help: "遅いが曲がり続ける6発", weapon: "shot", ammo: { max: 1, reload: 420, mode: "all" },
      start: 14, total: 50, move: "stop", slip: 0.95, cancels: [CMD.main, CMD.spShot, CMD.spMelee], turn: true,
      spawns: [0, 1, 2, 3, 4, 5].map((i) => ({ at: 14 + i * 3, from: [i % 2 ? 5 : -5, 17, -1] as [number, number, number], yaw: (i % 2 ? -1 : 1) * (18 + i * 7) * DEG, pitch: (26 + i * 5) * DEG, shot: shot({ look: "missile" as Look, dmg: 34, corr: 0.12, down: 0.9, speed: 2.7, home: 1.55 * DEG, radius: 1, blast: 3, life: 150, hit: "stagger" as HitKind }) })),
    }],
    spShot: {
      id: "bollard.spshot", label: "潮待ち臼砲", help: "山なりの3発。相手の着地点をふさぐ", weapon: "shot", ammo: { max: 1, reload: 600, mode: "all" },
      start: 20, total: 56, move: "stop", slip: 0.94, cancels: [CMD.main, CMD.sub, CMD.spMelee], turn: true,
      spawns: [-1, 0, 1].map((i) => ({ at: 20 + (i + 1) * 5, from: [i * 3, 18, 0] as [number, number, number], yaw: i * 7 * DEG, shot: shot({ look: "lob" as Look, kind: "lob" as const, dmg: 74, corr: 0.25, down: 2, speed: 3.1, home: 0, radius: 1.6, blast: 9, life: 200, hit: "knock" as HitKind }) })),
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
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({ at: 34 + i * 4, from: [i % 2 ? 5 : -5, 15 + (i % 3), 5] as [number, number, number], yaw: ((i % 5) - 2) * 3 * DEG, shot: shot({ look: "bolt" as Look, dmg: 53, corr: 0.08, down: 0.6, radius: 1.8, speed: 6.6, home: 0.5 * DEG }) })),
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ at: 40 + i * 3, from: [i % 2 ? 5 : -5, 17, -1] as [number, number, number], yaw: (i % 2 ? -1 : 1) * (14 + i * 6) * DEG, pitch: 34 * DEG, shot: shot({ look: "missile" as Look, dmg: 36, corr: 0.06, down: 0.5, speed: 3, home: 1.7 * DEG, radius: 1.2, blast: 3, life: 150 }) })),
      ],
    },
  },
  melee: {
    n: swing("bollard.n", "砲身打ち", [stage({ dmg: 64, corr: 0.2, down: 1.7, start: 15 }), stage({ dmg: 85, corr: 0.2, down: 1.3, start: 14, total: 48, hit: "knock", launch: [2.2, 0.6] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    f: swing("bollard.f", "体当たり", [stage({ dmg: 90, corr: 0.25, down: 2, start: 14, total: 48, hit: "knock", launch: [2.6, 0.5], lunge: 2.4 })], { approach: 14, hold: 11.5, rush: 26, speed: 2.9 }),
    s: swing("bollard.s", "振り回し", [stage({ dmg: 80, corr: 0.22, down: 1.8, start: 16, total: 46, arc: 120 * DEG, hit: "knock", launch: [1.2, 1] })], { approach: 14, hold: 11.5, rush: 18, speed: 2.5 }),
    b: swing("bollard.b", "踏みつけ", [stage({ dmg: 85, corr: 0.22, down: 2, start: 17, total: 48, hit: "hard", launch: [0.4, -1] })], { approach: 14, hold: 11.5, rush: 14, speed: 2.4 }),
    d: swing("bollard.d", "轢き", [stage({ dmg: 83, corr: 0.22, down: 1.8, start: 13, total: 44, hit: "knock", launch: [1, 1.1], lunge: 2.6 })], { approach: 14, hold: 11.5, rush: 26, speed: 3 }),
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

export const MACHINES: readonly MachineSpec[] = [halyard, cutwater, bollard, kedge];

export const HEAVY: Record<string, MeleeStage> = {
  "halyard.spmelee": stage({ dmg: 85, corr: 0.2, down: 1.8, start: 24, active: 8, hit: "knock", launch: [0.5, 1], reach: 15.5, arc: 80 * DEG }),
  "cutwater.cm": stage({ dmg: 150, corr: 0.4, down: 5, start: 30, active: 6, hit: "hard", launch: [2.6, 0.7], reach: 17.5, arc: 95 * DEG }),
  "cutwater.super": stage({ dmg: 30, corr: 0.05, down: 0.35, start: 26, active: 60, hits: 12, every: 5, hit: "stagger", launch: [0.6, 0.15], reach: 17.5, arc: 120 * DEG }),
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
