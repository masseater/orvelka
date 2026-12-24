import { DEG } from "../sim/math.ts";
import { SYSTEM } from "./rules.ts";
import { type ActionDef, type MeleeDef, type MeleeStage, type MoveKey, type Route, type ShotSpec, type Spawn, shot, spread, stage, swing } from "./moves.ts";

type Blow = Partial<MeleeStage> & Pick<MeleeStage, "dmg">;

export const STRINGS: readonly MoveKey[] = ["melee.n", "melee.s"];
export const FREELY: readonly Route[] = [
  ["main", "fire", ["sub", "spShot", "spMelee"]],
  ["sub", "fire", ["main", "spShot", "spMelee"]],
  ["spShot", "fire", ["main", "sub", "spMelee"]],
  ["spMelee", "start", ["melee", "step"]],
  ["spMelee", "fire", ["main", "sub", "spShot"]],
];

export const flurry = (id: string, label: string, help: string, blows: number, blow: Blow, last: Blow, o: Partial<MeleeDef> = {}): MeleeDef => swing(id, label, [
  ...spread(blows, () => stage({ start: 7, active: 3, total: 30, corr: 0.035, down: 0.05, lunge: 0.8, launch: [0.1, 0], ...blow })),
  stage({ start: 15, active: 5, total: 52, corr: 0.1, down: 5, hit: "hard", launch: [2.8, 0.7], ...last }),
], { help, rush: 0, auto: true, ...o });

export const launcher = (id: string, label: string, help: string, blow: Blow, o: Partial<MeleeDef> = {}): MeleeDef =>
  swing(id, label, [stage({ start: 10, total: 38, corr: 0.15, down: 0.3, hit: "hard", launch: [0.3, 1.9], ...blow })], { help, rush: 0, ...o });

const NEAR = 8;
export const through = (id: string, label: string, speed: number, blow: Blow, o: Partial<MeleeDef> = {}): MeleeDef =>
  swing(id, label, [stage({ start: 14, active: 5, total: 40, arc: 85 * DEG, corr: 0.18, down: 1.7, hit: "knock", launch: [0.6, 1.25], path: { way: "through", keys: [[0, 0, NEAR, 0], [9, 0, NEAR - 9 * speed, 0], [24, 0, NEAR - 14 * speed, 0]] }, ...blow })], { approach: 46, ...o });

interface Leap {
  up: number;
  lift: number;
  along: number;
  hold: number;
  speed: number;
  sink: number;
  bounce?: number;
  gap?: number;
  toward?: "enemy" | "lever";
}

export const pounce = (id: string, label: string, help: string, { up, lift, along, hold, toward = "enemy", ...dive }: Leap, blow: Blow, o: Partial<ActionDef> = {}): ActionDef => {
  const start = up + hold + 1;
  return {
    id, label, help, weapon: "melee", cost: 900, start, total: start + 2 + SYSTEM.landing.overheat, move: "stop", face: "follow", slip: 0.62,
    use: { for: "enter", at: [0, Math.round(along * up + (dive.speed * lift * up) / 2 / dive.sink + 10)], weight: 1 },
    glide: { from: 1, to: up, speed: along, toward, lift }, dive: { from: start, ...dive },
    blow: stage({ start, active: 4, total: 40, reach: 15.5, arc: 85 * DEG, corr: 0.2, down: 1.7, hit: "bounce", launch: [0.9, -1.2], ...blow }),
    ...o,
  };
};

export const pointBlank = (id: string, label: string, help: string, at: number, spawns: Spawn[], o: Partial<ActionDef> = {}): ActionDef => ({
  id, label, help, weapon: "shot", start: at, total: at + 33, move: "stop", slip: 0.9, face: "follow", spawns, ...o,
});

export const muzzleShot = (o: Partial<ShotSpec> & Pick<ShotSpec, "look" | "dmg">): ShotSpec => shot({ corr: 0.3, down: 5, hit: "hard", home: 0, radius: 2.2, life: 9, ...o });
