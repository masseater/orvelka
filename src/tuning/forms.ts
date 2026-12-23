import { DEG } from "../sim/math.ts";
import * as cam from "./cameras.ts";
import { type ActionDef, type MeleeDef, type MeleeStage, type MoveKey, type ShotSpec, type Spawn, shot, spread, stage, swing } from "./moves.ts";

type Blow = Partial<MeleeStage> & Pick<MeleeStage, "dmg">;

export const STRINGS: readonly MoveKey[] = ["melee.n", "melee.s"];

export const flurry = (id: string, label: string, help: string, blows: number, blow: Blow, last: Blow, o: Partial<MeleeDef> = {}): MeleeDef => swing(id, label, [
  ...spread(blows, (i) => stage({ start: 7, active: 3, total: 30, corr: 0.035, down: 0.05, lunge: 0.8, launch: [0.1, 0], camera: cam.rally(i), ...blow })),
  stage({ start: 15, active: 5, total: 52, corr: 0.1, down: 5, hit: "hard", launch: [2.8, 0.7], camera: cam.finish(46, { ease: 8, orbit: 54, dolly: 0.96, rise: -13, fov: 5 }), ...last }),
], { help, rush: 0, auto: true, ...o });

export const launcher = (id: string, label: string, help: string, blow: Blow, o: Partial<MeleeDef> = {}): MeleeDef =>
  swing(id, label, [stage({ start: 10, total: 38, corr: 0.15, down: 0.3, hit: "hard", launch: [0.3, 1.9], camera: cam.loft(34), ...blow })], { help, rush: 0, ...o });

export const through = (id: string, label: string, speed: number, blow: Blow, o: Partial<MeleeDef> = {}): MeleeDef =>
  swing(id, label, [stage({ start: 14, active: 5, total: 40, arc: 85 * DEG, corr: 0.18, down: 1.7, hit: "knock", launch: [0.6, 1.25], camera: cam.pass(36), pass: speed, ...blow })], { approach: 46, ...o });

export const pointBlank = (id: string, label: string, help: string, at: number, spawns: Spawn[], o: Partial<ActionDef> = {}): ActionDef => ({
  id, label, help, weapon: "shot", start: at, total: at + 33, move: "stop", slip: 0.9, face: "follow", camera: cam.press(at), spawns, ...o,
});

export const muzzleShot = (o: Partial<ShotSpec> & Pick<ShotSpec, "look" | "dmg">): ShotSpec => shot({ corr: 0.3, down: 5, hit: "hard", home: 0, radius: 2.2, life: 9, ...o });
