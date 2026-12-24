import { DEG } from "../sim/math.ts";

export const CMD = {
  none: 0, main: 1, sub: 2, spShot: 3, spMelee: 4, melee: 5, chargeShot: 6, chargeMelee: 7, dash: 8, step: 9, jump: 10, guard: 11, burst: 12, morph: 13,
} as const;
export type Cmd = (typeof CMD)[keyof typeof CMD];

export type Weapon = "main" | "sub" | "spShot" | "spMelee" | "chargeShot" | "chargeMelee" | "super";
export type Lever = "fore" | "side" | "back";
export type Button = "main" | "sub" | "spShot" | "spMelee" | "melee";
export type MeleeKey = "n" | "f" | "s" | "b" | "d";
export type MoveKey = Weapon | `${Weapon}.${string}` | "melee" | `melee.${string}`;
export type Escape = "step" | "jump" | "morph";

export type When = "start" | "fire" | "last" | "hit" | "never" | number;
export type Route = readonly [from: MoveKey, when: When, to: readonly (MoveKey | Escape)[], mode?: number];
export type CutKey = MoveKey | "shot" | "special" | "assist" | "popUp" | "guard" | "ukemi" | "land";
export type Cuts = Partial<Record<CutKey, When>>;

export type Facing = "snap" | "follow" | "keep" | "lever" | "arc";

export type HitKind = "stagger" | "knock" | "hard" | "bounce" | "stun" | "pull";
export type PathKind = "stay" | "through" | "around" | "over" | "rise" | "drop" | "carry" | "back" | "cling";
export type Key = readonly [at: number, turn: number, out: number, up: number];
export interface Path {
  way: PathKind;
  keys: readonly Key[];
}
export interface Grip {
  how: "lift" | "skewer" | "drag" | "grab";
  at: readonly [right: number, up: number, front: number];
}
export type Look =
  | "beam" | "bolt" | "lance" | "shell" | "tracer" | "missile" | "lob" | "mine" | "hook" | "blade" | "fin" | "wall" | "drone" | "laser"
  | "lens" | "dart" | "needle" | "spear" | "buoy" | "wave" | "fog" | "barnacle" | "stone" | "flare" | "torpedo" | "pool" | "surf" | "lamp";

export interface ShotSpec {
  look: Look;
  kind: "shot" | "laser" | "mine" | "wall" | "drone" | "boomerang" | "lob" | "fin" | "fog" | "skim" | "pool";
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  pin?: number;
  speed: number;
  home: number;
  radius: number;
  life: number;
  blast?: number;
  flinch?: number;
  every?: number;
  hits?: number;
  pierce?: boolean;
  delay?: number;
  child?: ShotSpec;
  shots?: number;
  hp?: number;
  relay?: string[];
  seek?: number;
  around?: "target" | "owner";
  park?: number;
  crawl?: number;
  grow?: number;
  bend?: number;
  mirror?: boolean;
  hops?: number;
  slow?: number;
  lure?: true;
  leave?: ShotSpec;
}

export type Place = "ally" | "toward";
export interface Spawn {
  over?: number;
  at: number;
  from: [number, number, number];
  away?: [number, number, number];
  yaw?: number;
  pitch?: number;
  nose?: number;
  place?: Place;
  shot: ShotSpec;
}

export interface Magazine {
  max: number;
  reload: number;
  mode: "each" | "all" | "land";
  start?: number;
}

export type Aim = "poke" | "punish" | "ward" | "enter" | "setup" | "flee" | "cover" | "aid" | "power";
export interface Use {
  for: Aim;
  at: [number, number];
  weight: number;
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
  pin?: number;
  stop?: number;
  grip?: Grip;
  hits?: number;
  every?: number;
  end?: Partial<Pick<MeleeStage, "dmg" | "down" | "hit" | "launch" | "pin" | "stop" | "grip">>;
  leave?: number;
  path?: Path;
  far?: true;
  spawns?: Spawn[];
}

export interface AssistSpec {
  unit: string;
  style: "shoot" | "rush" | "guard" | "follow";
  act: string;
  from: [number, number, number];
  hp: number;
  stay: number;
  spawns?: Spawn[];
  shot?: ShotSpec;
  with?: string[];
  shots?: number;
  speed?: number;
  bend?: number;
  approach?: number;
  shield?: boolean;
  blow?: MeleeStage;
}

export interface ActionDef {
  id: string;
  label: string;
  help: string;
  weapon: "shot" | "special" | "melee";
  use?: Use;
  ammo?: Magazine;
  feed?: string;
  cost?: number;
  start: number;
  total: number;
  move: "free" | "stop";
  face: Facing;
  arc?: number;
  slip?: number;
  glide?: { from: number; to: number; speed: number; toward: "enemy" | "lever" | "ally"; lift: number; bend?: number };
  ground?: boolean;
  spawns?: Spawn[];
  blow?: MeleeStage;
  assist?: AssistSpec[];
  join?: boolean;
  barrier?: { from: number; to: number; around?: boolean; dome?: number; split?: ShotSpec };
  armor?: { from: number; to: number };
  counter?: { from: number; to: number };
  mode?: { set?: number; toggle?: boolean; wind?: number; release?: number; frames?: number };
  aid?: { boost: number; ammo: number };
  loop?: { from: number; to: number; least?: number; max?: number; swap?: boolean };
  dive?: { from: number; speed: number; sink: number; bend?: number; bounce?: number; gap?: number };
  evade?: { from: number; to: number };
  kick?: number;
  pace?: number;
  tow?: boolean;
  noDash?: boolean;
  rehome?: boolean;
  cuts?: Cuts;
  lever?: Partial<Record<Lever, ActionDef>>;
}

export interface MeleeDef {
  id: string;
  label: string;
  help?: string;
  rush: number;
  speed: number;
  bend: number;
  approach: number;
  hold: number;
  stages: MeleeStage[];
  auto?: boolean;
  noDash?: boolean;
}

export interface Branch {
  from: readonly MoveKey[];
  press: Button;
  lever?: Lever;
  when?: When;
  until?: number;
  stages?: readonly number[];
  mode?: number;
  burst?: boolean;
  to: ActionDef | MeleeDef;
}

export interface Inertia {
  ride: number;
  steer: number;
  low: number;
}

export interface Lift {
  light: number;
  float: number;
}

export interface Mode {
  name: string;
  speed: number;
  dashes: number;
  reach?: number;
  lift?: Lift;
}

export interface Morph {
  name: string;
  speed: number;
  burst: number;
  turn: number;
  climb: number;
  dive: number;
  cost: number;
  drain: number;
  slide: number;
  arms: Partial<Record<Exclude<Button, "melee">, ActionDef>> & { melee?: MeleeDef | ActionDef };
}

export interface Skip {
  times: number;
  lift: number;
  keep: number;
  push: number;
}

export interface Character {
  plan: string;
  strong: string[];
  weak: string[];
  range: [number, number];
  beats: string[];
  fears: string[];
  partner: string;
  unique: string;
  assist: string;
  exception?: string;
  style: { melee: number; high: number; hop: number; fly?: number };
}

export interface MachineSpec {
  id: string;
  draft?: true;
  name: string;
  kana: string;
  cost: 3000 | 2500 | 2000 | 1500;
  role: string;
  creed: string;
  character: Character;
  hp: number;
  dashes: number;
  lock: number;
  walk: number;
  lift: Lift;
  dash: number;
  cruise: number;
  turn: number;
  inertia: Inertia;
  crawler: boolean;
  morph?: Morph;
  skip?: Skip;
  modes: Mode[];
  charge: { shot: number; melee: number };
  routes: readonly Route[];
  branches: readonly Branch[];
  actions: { main: ActionDef[]; sub: ActionDef[]; spShot: ActionDef; spMelee: ActionDef; chargeShot: ActionDef; chargeMelee?: ActionDef; super: ActionDef };
  melee: Record<Exclude<MeleeKey, "b">, MeleeDef> & { b: MeleeDef | ActionDef };
  counterBack?: ActionDef;
  counterShot?: ActionDef;
}

export const shot = (o: Partial<ShotSpec> & Pick<ShotSpec, "look" | "dmg">): ShotSpec => ({
  kind: "shot", corr: 0.3, down: 2, hit: "stagger", speed: 6.2, home: 0.42 * DEG, radius: 0.9, life: 110, ...o,
});

export const stage = (o: Partial<MeleeStage> & Pick<MeleeStage, "dmg">): MeleeStage => ({
  start: 9, active: 4, total: 34, reach: 14.5, arc: 70 * DEG, lunge: 1.3, corr: 0.15, down: 0.3, hit: "stagger", launch: [0.5, 0.1], ...o,
});

export const swing = (id: string, label: string, stages: MeleeStage[], o: Partial<MeleeDef> = {}): MeleeDef => ({
  id, label, rush: 26, speed: 2.9, bend: 3.2 * DEG, approach: 16, hold: 13.5, stages, ...o,
});

export const leaveOf = (s: MeleeStage): number => s.leave ?? s.active;

const SWARM: ReadonlySet<Look> = new Set(["missile", "flare", "torpedo"]);
export const swarms = (s: ShotSpec): boolean => SWARM.has(s.look);

export const spread = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
export const sides = <T>(make: (side: -1 | 1) => T): [T, T] => [make(-1), make(1)];
