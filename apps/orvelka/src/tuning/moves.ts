import type { Foot, JetForm, Kind } from "./kinds.ts";
import type { HitKind } from "./reactions.ts";
import type { SlideKind } from "./slides.ts";

export const CMD = {
  none: 0,
  main: 1,
  sub: 2,
  spShot: 3,
  spMelee: 4,
  melee: 5,
  chargeShot: 6,
  chargeMelee: 7,
  dash: 8,
  step: 9,
  jump: 10,
  guard: 11,
  burst: 12,
  morph: 13,
} as const;
export type Cmd = (typeof CMD)[keyof typeof CMD];

export type Weapon = "main" | "sub" | "spShot" | "spMelee" | "chargeShot" | "chargeMelee" | "super";
export type Lever = "fore" | "side" | "back";
export const LEVERS: readonly Lever[] = ["fore", "side", "back"];
export type Button = "main" | "sub" | "spShot" | "spMelee" | "melee";
export type MeleeKey = "n" | "f" | "s" | "b" | "d";
export type MoveKey = Weapon | `${Weapon}.${string}` | "melee" | `melee.${string}`;
export const trunk = (key: string): string => key.split(".")[0]!;
export const namesOf = (key: string): readonly string[] =>
  key.includes(".") ? [key, trunk(key)] : [key, `${key}.n`];
export type Escape = "step" | "jump" | "morph";

export type When = "start" | "fire" | "last" | "hit" | "never" | number;
export type Route = readonly [
  from: MoveKey,
  when: When,
  to: readonly (MoveKey | Escape)[],
  mode?: number,
];
export type CutKey = MoveKey | "shot" | "special" | "assist" | "popUp" | "guard" | "ukemi" | "land";
export type Cuts = Partial<Record<CutKey, When>>;

export type Facing = "snap" | "follow" | "keep" | "lever" | "arc";
export type Green = "turn" | "keep";

export type Fells = "always" | "late" | "never" | "must";
export type PathKind =
  | "stay"
  | "through"
  | "around"
  | "over"
  | "rise"
  | "drop"
  | "carry"
  | "back"
  | "cling";
export type Key = readonly [at: number, turn: number, out: number, up: number];
export interface Path {
  way: PathKind;
  keys: readonly Key[];
  spin?: number;
}
export interface Grip {
  how: "lift" | "skewer" | "drag" | "grab" | "swing";
  at: readonly [right: number, up: number, front: number];
}
export type Look =
  | "beam"
  | "bolt"
  | "lance"
  | "shell"
  | "tracer"
  | "missile"
  | "lob"
  | "mine"
  | "hook"
  | "blade"
  | "fin"
  | "wall"
  | "drone"
  | "laser"
  | "lens"
  | "float"
  | "dart"
  | "needle"
  | "spear"
  | "buoy"
  | "wave"
  | "fog"
  | "barnacle"
  | "stone"
  | "flare"
  | "torpedo"
  | "pool"
  | "surf"
  | "lamp"
  | "pulse"
  | "blaze"
  | "boat"
  | "star"
  | "net"
  | "claw"
  | "ray";

export interface Phase {
  from: number;
  home: number;
  speed: number;
  seek?: true;
}

export type Cling = "owner" | "ally" | "foe";
export interface ShotSpec {
  look: Look;
  kind:
    | "shot"
    | "laser"
    | "mine"
    | "wall"
    | "drone"
    | "boomerang"
    | "lob"
    | "fin"
    | "fog"
    | "skim"
    | "pool";
  dmg: number;
  corr: number;
  down: number;
  hit: HitKind;
  fells?: Fells;
  speed: number;
  home: number;
  radius: number;
  life: number;
  blast?: number;
  flinch?: number;
  every?: number;
  pierce?: boolean;
  delay?: number;
  child?: ShotSpec;
  last?: ShotSpec;
  shots?: number;
  hp?: number;
  relay?: string[];
  seek?: number;
  dial?: number;
  around?: "target" | "owner";
  park?: number;
  crawl?: number;
  grow?: number;
  bend?: number;
  tilt?: number;
  mirror?: boolean;
  hops?: number;
  hop?: number;
  soar?: number;
  renew?: true;
  hunts?: number;
  leads?: number;
  slow?: number;
  freeze?: number;
  lure?: true;
  unblockable?: true;
  run?: number;
  tall?: number;
  cling?: Cling;
  until?: "stun" | "down";
  rope?: number;
  wary?: number;
  phases?: readonly Phase[];
  leave?: ShotSpec;
}

export type Place = "ally" | "toward";
export interface Spawn {
  over?: number;
  at: number;
  from: [number, number, number];
  yaw?: number;
  pitch?: number;
  nose?: number;
  place?: Place;
  shot: ShotSpec;
}

export interface Magazine {
  max: number;
  reload: number;
  mode: "each" | "all" | "land" | "hand";
  start?: number;
  regain?: Readonly<Partial<Record<MoveKey | "block", number>>>;
}

export type Aim =
  | "poke"
  | "punish"
  | "ward"
  | "enter"
  | "setup"
  | "flee"
  | "cover"
  | "aid"
  | "power";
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
  launch: readonly [forward: number, up: number];
  stop: number;
  freeze?: number;
  grip?: Grip;
  hits?: number;
  every?: number;
  fells?: Fells;
  end?: Partial<
    Pick<MeleeStage, "dmg" | "down" | "hit" | "launch" | "stop" | "freeze" | "grip" | "fells">
  >;
  leave?: number;
  backfire?: number;
  path?: Path;
  far?: true;
  spawns?: Spawn[];
}

export interface AssistSpec {
  unit: string;
  style: "shoot" | "rush" | "guard" | "follow";
  act: string;
  draw?: string;
  opens?: number;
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
  green: Green;
  arc?: number;
  aimUp?: number;
  aimDown?: number;
  slip?: SlideKind;
  aimTurn?: number;
  sight?: number;
  glide?: {
    from: number;
    to: number;
    speed: number;
    toward: "enemy" | "lever" | "ally" | "away";
    lift: number;
    bend?: number;
  };
  ground?: boolean;
  spawns?: Spawn[];
  blow?: MeleeStage;
  assist?: AssistSpec[];
  join?: boolean;
  barrier?: { from: number; to: number; around?: boolean; dome?: number; split?: ShotSpec };
  armor?: { from: number; to: number };
  counter?: { from: number; to: number };
  mode?: {
    set?: number;
    toggle?: boolean;
    wind?: number;
    release?: number;
    frames?: number;
    recall?: boolean;
  };
  docks?: "call" | "wait";
  aid?: { boost: number; ammo: number };
  loop?: { from: number; to: number; least?: number; max?: number; swap?: boolean };
  dive?: {
    from: number;
    over: number;
    speed: number;
    sink: number;
    gather: number;
    bounce?: number;
    gap?: number;
  };
  evade?: { from: number; to: number };
  kick?: number;
  pace?: number;
  tow?: boolean;
  noDash?: boolean;
  rehome?: boolean;
  inRow?: number;
  opens?: number;
  rest?: number;
  cuts?: Cuts;
  lever?: Partial<Record<Lever, ActionDef>>;
}

export interface MeleeDef {
  id: string;
  label: string;
  help?: string;
  stretch: number;
  track: number;
  early: number;
  ramp: number;
  speed: number;
  pace: number;
  bend: number;
  around: readonly [angle: number, over: number];
  strike: number;
  coast: number;
  hold: number;
  brace?: number;
  green: Green;
  stages: MeleeStage[];
  auto?: boolean;
  noDash?: boolean;
  armor?: true;
  barrier?: true;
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

export interface Legs {
  dash: number;
  cruise: number;
  fade: number;
  veer: number;
  halt: number;
  stride: number;
  snap: number;
  light: number;
  float: number;
  ride: number;
  steer: number;
  low: number;
  walk: number;
  turn: number;
}

export interface Mode {
  name: string;
  speed: number;
  dashes: number;
  reach?: number;
  legs?: Partial<Legs>;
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
  gait: string;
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

export const SHAPED = ["main", "sub", "spShot", "spMelee"] as const;
type Shaped = (typeof SHAPED)[number];
export const shapesOf = <T extends object>(
  told: T | Readonly<Record<string, T>>,
): Readonly<Record<string, T>> =>
  "_tag" in told ? { base: told as T } : (told as Readonly<Record<string, T>>);
export interface MachineSpec {
  id: string;
  draft?: true;
  name: string;
  kana: string;
  cost: 3000 | 2500 | 2000 | 1500;
  kind: Kind;
  role: string;
  character: Character;
  hp: number;
  dashes: number;
  lock: number;
  crawler: boolean;
  treads: boolean;
  jet: { form: JetForm; tone: number };
  foot: Foot;
  legs: Legs;
  morph?: Morph;
  skip?: Skip;
  rally?: { hp: number; label: string; text: string };
  modes: Mode[];
  charge: { shot: number; melee: number };
  routes: readonly Route[];
  rates?: readonly (readonly [from: MoveKey, to: MoveKey, rate: number])[];
  branches: readonly Branch[];
  actions: Record<Shaped, ActionDef[]> & {
    chargeShot: ActionDef;
    chargeMelee?: ActionDef;
    super: ActionDef | MeleeDef;
  };
  melee: Record<Exclude<MeleeKey, "b">, MeleeDef> & { b: MeleeDef | ActionDef };
  counterBack?: ActionDef;
  counterShot?: ActionDef;
}

export const leaveOf = (s: MeleeStage): number => s.leave ?? s.active;
export const windup = (d: MeleeDef, speed = d.speed): number => d.strike + speed * d.coast;
export const charges = (d: MeleeDef): boolean => d.stretch > windup(d);
export const gainOf = (d: MeleeDef): number => (d.speed - d.early) / d.ramp;
export const swerve = ({ around: [angle, over], hold }: MeleeDef, far: number): number =>
  angle * Math.min(1, Math.max(0, (far - hold) / over));
function runFor(d: MeleeDef, far: number, rate: number, from: number): number {
  let n = 0;
  for (let left = far, v = from; left > windup(d, v); n++) {
    const aside = swerve(d, left);
    left -= v * rate * (1 - (aside * aside) / 2);
    v = Math.min(d.speed, v + gainOf(d));
  }
  return n;
}

export const arrival = (d: MeleeDef, far: number, rate = 1, from = d.early): number =>
  (d.brace ?? 0) + runFor(d, far, rate, from) + d.stages[0]!.start;

const SWARM: ReadonlySet<Look> = new Set(["missile", "flare", "torpedo"]);
export const swarms = (s: ShotSpec): boolean => SWARM.has(s.look);
export const spentAt = ({ start, spawns = [] }: Pick<ActionDef, "start" | "spawns">): number =>
  Math.max(start, ...spawns.map(({ at, shot }) => at + (shot.kind === "laser" ? shot.life : 0)));
export const beamOf = ({ spawns }: ActionDef): Spawn | undefined =>
  spawns?.[0]?.shot.kind === "laser" ? spawns[0] : undefined;
