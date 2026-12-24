import { Foe } from "./cast/foe.ts";
import { EYES, Hero } from "./cast/hero.ts";
import { Rabbit } from "./cast/rabbit.ts";
import { fonts } from "./fonts.ts";
import { box, mesh } from "./geom.ts";
import { hex, light, material } from "./shade.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
let hero: Hero, a: Foe, b: Foe, r: Rabbit;
async function main(): Promise<void> {
  await fonts();
  hero = await Hero.load();
  a = await Foe.load("fire");
  b = await Foe.load("guard");
  r = new Rabbit();
  stage.cel.add(hero.group, a.group, b.group, r.group);
  const g = mesh(box(200, 1, 200), material({ kind: "paint", inks: { 0: { base: 0xc9b8a4, shade: 0x8a7a90 } } }), false);
  g.position.y = -0.5;
  stage.bg.add(g);
  light.uSky.value.copy(hex(0xc8d8ff));
  light.uGround.value.copy(hex(0xa09890));
  light.uFog.value.set(0.62, 0.74, 0.86, 1);
  light.uFogRange.value.set(20, 60);
  stage.shadow.radius = 9;
  stage.look = { ...LOOK, kuwa: 0 };
}
const ready = main();
const D = Math.PI / 180;
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const aim = { a: [-78, 0, 6] as [number, number, number], b: [-10, 0, 0] as [number, number, number], grip: 0.9 };
    hero.pose({ at: [1.6, 0, 0], L: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.35 }, R: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.9 }, face: { wipeL: 8 } });
    hero.face({ ...EYES.plain!, wipeL: 8 });
    hero.cabin(1);
    r.pose({ at: [5.2, 0, 0], handL: { at: [1.15, 1.0, 0.3] }, handR: { at: [-1.2, 1.2, 0.5] }, hammer: [10, 0, 0] });
    a.pose({ at: [-5.4, 0, 0], R: aim, L: { a: [-50, 30, 10], b: [-60, 0, 0], grip: 0.8 }, footL: { at: [0.4, 0, 1], yaw: 10 }, footR: { at: [-0.4, 0, -1], yaw: -30 }, hips: [0, -0.7, 0], gun: [90, 0, 0] });
    b.pose({ at: [-1.8, 0, 0], R: { a: [-20, 0, 10], b: [-30, 0, 0], grip: 0.9 }, L: { a: [-40, 0, 40], b: [-60, 0, 0], grip: 0.9 }, gun: [90, 0, 0] });
    const y = [12, 60, 180, 12, 12][i]! * D, d = [15, 15, 15, 6, 6][i]!, x = [0, 0, 0, -4.6, 2.2][i]!, ty = [2.4, 2.4, 2.4, 3.2, 1.6][i]!;
    stage.shadow.center.set(0, 1.5, 0);
    stage.camera.fov = 26;
    stage.camera.aspect = w / h;
    stage.camera.position.set(x + Math.sin(y) * d, ty, Math.cos(y) * d);
    stage.camera.lookAt(x, ty, 0);
    stage.camera.updateProjectionMatrix();
    light.uSun.value.set(Math.sin(y + 0.7) * 0.7, 0.75, Math.cos(y + 0.7) * 0.7).normalize();
    stage.render();
  },
};
