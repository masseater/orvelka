import * as THREE from "three";
import { EYES, Hero } from "./cast/hero.ts";
import { fonts } from "./fonts.ts";
import { box, mesh } from "./geom.ts";
import { type Pose } from "./rig.ts";
import { hex, light, material } from "./shade.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
let hero: Hero;

const POSES: { p: Pose; e: string; yaw: number; d: number; ty: number; cabin: number }[] = [
  { p: { L: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.35 }, R: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.35 }, face: { wipeL: 8 } }, e: "plain", yaw: 25, d: 9.4, ty: 2, cabin: 1 },
  { p: { hips: [0, -1.6, -0.5], hipsTurn: [14, 0, 0], chest: [10, 0, 0], head: [-18, 0, 0], footL: { at: [0.6, 0, 0.6], yaw: 20 }, footR: { at: [-0.6, 0, -0.4], yaw: -20 }, L: { a: [-20, 0, 38], b: [-50, 0, 0], grip: 0.8 }, R: { a: [-20, 0, 38], b: [-50, 0, 0], grip: 0.8 }, knees: 26, face: { wipeL: -20 } }, e: "sharp", yaw: 35, d: 9.4, ty: 1.7, cabin: 1 },
  { p: { hips: [0, -2.6, -0.4], hipsTurn: [4, 0, 0], head: [14, -10, 0], footL: { at: [0.8, 0, 0.2], yaw: 24 }, footR: { at: [-0.8, 0, 0.2], yaw: -24 }, L: { a: [-40, 0, 20], b: [-60, 0, 0], grip: 0.3 }, R: { a: [-70, 0, 20], b: [-50, 0, 0], grip: 0.1 }, knees: 34, face: { wipeL: 24 } }, e: "soft", yaw: -30, d: 9.4, ty: 1.4, cabin: 1 },
  { p: { hips: [0, 0, 0], head: [10, 20, 0], L: { a: [0, 0, 8], b: [-10, 0, 0] }, R: { a: [0, 0, 8], b: [-10, 0, 0] }, face: { wipeL: 0 } }, e: "bored", yaw: 10, d: 3.6, ty: 3.4, cabin: 0 },
  { p: { hips: [0, 0, 0], head: [0, 0, 0], L: { a: [0, 0, 8], b: [-10, 0, 0] }, R: { a: [0, 0, 8], b: [-10, 0, 0] }, face: { wipeL: 26 } }, e: "smile", yaw: -20, d: 3.6, ty: 3.4, cabin: 1 },
  { p: { hips: [0, 0, 0], head: [0, 0, 0], L: { a: [0, 0, 8], b: [-10, 0, 0] }, R: { a: [0, 0, 8], b: [-10, 0, 0] }, face: { wipeL: -22 } }, e: "wide", yaw: -10, d: 3.0, ty: 2.5, cabin: 1 },
];

async function main(): Promise<void> {
  await fonts();
  hero = await Hero.load();
  stage.cel.add(hero.group);
  const ground = material({ kind: "paint", inks: { 0: { base: 0xc9cdd2, shade: 0x9a9ab0 } } });
  const g = mesh(box(200, 1, 200), ground, false);
  g.position.y = -0.5;
  stage.bg.add(g);
  light.uSky.value.copy(hex(0xc8d8ff));
  light.uGround.value.copy(hex(0xa09890));
  light.uFog.value.set(0.8, 0.86, 0.94, 1);
  light.uFogRange.value.set(12, 40);
  stage.shadow.radius = 5;
  stage.look = { ...LOOK, kuwa: 0 };
}
const ready = main();
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const o = POSES[i]!;
    hero.pose(o.p);
    hero.face({ ...EYES[o.e]!, ...o.p.face, mouth: i === 4 ? 0.7 : 0 });
    hero.cabin(o.cabin);
    const a = (o.yaw * Math.PI) / 180;
    stage.shadow.center.set(0, o.ty, 0);
    stage.camera.fov = 30;
    stage.camera.aspect = w / h;
    stage.camera.position.set(Math.sin(a) * o.d, o.ty, Math.cos(a) * o.d);
    stage.camera.lookAt(0, o.ty, 0);
    stage.camera.updateProjectionMatrix();
    light.uSun.value.set(Math.sin(a + 0.7) * 0.7, 0.75, Math.cos(a + 0.7) * 0.7).normalize();
    stage.render();
  },
};
