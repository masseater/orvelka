import * as THREE from "three";
import { type Mien, type Person, clerk, inagaki, shouter, student } from "./cast/person.ts";
import { type DollPose } from "./doll.ts";
import { Rabbit } from "./cast/rabbit.ts";
import { fonts } from "./fonts.ts";
import { box, mesh } from "./geom.ts";
import { hex, light, material } from "./shade.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
const cast: Record<string, Person | Rabbit> = {};
const stand: DollPose = { handL: { at: [0.13, 0.62, 0.13] }, handR: { at: [-0.13, 0.62, 0.13] } };
const sit: DollPose = { hips: [0, -0.28, 0], hipsTurn: [-6, 0, 0], spine: [6, 0, 0], footL: { at: [0.02, 0, 0.3] }, footR: { at: [-0.02, 0, 0.3] }, handL: { at: [0.07, 0.52, 0.2] }, handR: { at: [-0.07, 0.52, 0.2] } };
const V: { who: string; p: DollPose; m: Mien; yaw: number; d: number; ty: number }[] = [
  { who: "inagaki", p: stand, m: {}, yaw: 20, d: 3.2, ty: 0.76 },
  { who: "inagaki", p: { ...stand, head: [-14, 10, 0] }, m: { mouth: "smile", look: [0.4, 0.5] }, yaw: 0, d: 1.0, ty: 1.27 },
  { who: "inagaki", p: { ...sit, head: [16, 12, 14], neck: [6, 0, 6] }, m: { eyes: "sleep", mouth: "sleep" }, yaw: -20, d: 1.4, ty: 0.92 },
  { who: "inagaki", p: { ...stand, yaw: 180 }, m: {}, yaw: 25, d: 3.2, ty: 0.76 },
  { who: "inagaki", p: stand, m: { eyes: "smile", mouth: "a" }, yaw: 60, d: 1.0, ty: 1.27 },
  { who: "shouter", p: { ...stand, handL: { at: [0.2, 1.35, 0.2] }, handR: { at: [-0.2, 1.35, 0.2] } }, m: { eyes: "tight", mouth: "shout", brow: -1, sweat: 1 }, yaw: 0, d: 1.5, ty: 1.3 },
  { who: "clerk", p: stand, m: { eyes: "dizzy", mouth: "wave", pale: 1, sweat: 1, brow: 1 }, yaw: 10, d: 1.5, ty: 1.3 },
  { who: "rabbit", p: { handL: { at: [1.15, 1.0, 0.3] }, handR: { at: [-1.15, 1.0, 0.3] } }, m: {}, yaw: 25, d: 11.5, ty: 2.3 },
  { who: "rabbit", p: { handL: { at: [0.7, 1.0, 0.7] }, handR: { at: [-1.2, 1.9, 0.6] }, head: [0, -20, 8], hammer: [0, 0, 0] } as DollPose, m: {}, yaw: -25, d: 6, ty: 2.5 },
  { who: "inagaki", p: { ...stand, handR: { at: [-0.25, 1.62, 0.12], hint: [-1, 0, 0] }, head: [-6, 0, 0] }, m: { eyes: "half", mouth: "a" }, yaw: 0, d: 2.2, ty: 1.25 },
  { who: "student", p: { ...stand, handR: { at: [-0.12, 1.1, 0.4], hint: [-1, -0.4, 0] } }, m: { eyes: "open", mouth: "grin", look: [-0.5, -0.2] }, yaw: -10, d: 1.5, ty: 1.3 },
];
async function main(): Promise<void> {
  await fonts();
  const t = performance.now();
  cast.inagaki = inagaki();
  cast.shouter = shouter();
  cast.clerk = clerk();
  cast.student = student();
  cast.rabbit = new Rabbit();
  console.warn("people", Math.round(performance.now() - t));
  for (const p of Object.values(cast)) stage.cel.add(p.group);
  const g = mesh(box(200, 1, 200), material({ kind: "paint", inks: { 0: { base: 0xc9b8a4, shade: 0x8a7a90 } } }), false);
  g.position.y = -0.5;
  stage.bg.add(g);
  light.uSky.value.copy(hex(0xc8d8ff));
  light.uGround.value.copy(hex(0xa09890));
  light.uFog.value.set(0.62, 0.74, 0.86, 1);
  light.uFogRange.value.set(6, 14);
  stage.shadow.radius = 1.6;
  stage.look = { ...LOOK, kuwa: 0, near: 4 };
}
const ready = main();
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const o = V[i]!;
    for (const [k, p] of Object.entries(cast)) p.group.visible = k === o.who;
    (cast[o.who] as Person).pose(o.p, o.m);
    const a = (o.yaw * Math.PI) / 180;
    stage.shadow.radius = o.who === "rabbit" ? 4.5 : 1.6;
    stage.shadow.center.set(0, 0.8, 0);
    stage.camera.fov = 26;
    stage.camera.aspect = w / h;
    stage.camera.position.set(Math.sin(a) * o.d, o.ty, Math.cos(a) * o.d);
    stage.camera.lookAt(0, o.ty, 0);
    stage.camera.updateProjectionMatrix();
    light.uSun.value.set(Math.sin(a + 0.7) * 0.7, 0.75, Math.cos(a + 0.7) * 0.7).normalize();
    stage.render();
  },
};
