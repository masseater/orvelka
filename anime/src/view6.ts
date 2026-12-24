import * as cards from "./cards.ts";
import { EYES, Hero } from "./cast/hero.ts";
import { type Person, inagaki } from "./cast/person.ts";
import { fonts } from "./fonts.ts";
import { hex, light } from "./shade.ts";
import { Cabin } from "./sets/cabin.ts";
import { Garage } from "./sets/garage.ts";
import { Room, Site, Street } from "./sets/places.ts";
import { sheet } from "./sets/prop.ts";
import { HEAVENS, Sky } from "./sets/sky.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
let hero: Hero, sky: Sky, ina: Person;
const S: Record<string, { group: import("three").Group }> = {};
async function main(): Promise<void> {
  await fonts();
  const fly = sheet(900, 1260, cards.flyer);
  hero = await Hero.load();
  ina = inagaki();
  sky = new Sky();
  S.garage = new Garage(fly);
  S.cabin = new Cabin();
  S.street = new Street(fly);
  S.site = new Site();
  S.room = new Room();
  stage.bg.add(sky.mesh, ...Object.values(S).map((s) => s.group));
  stage.cel.add(hero.group, ina.group);
}
const ready = main();
const sun = (x: number, y: number, z: number, key: number, amb: number, sk: number, gr: number, fog: number, a: number, n: number, f: number): void => {
  light.uSun.value.set(x, y, z).normalize();
  light.uKey.value.copy(hex(key));
  light.uAmb.value.copy(hex(amb));
  light.uSky.value.copy(hex(sk));
  light.uGround.value.copy(hex(gr));
  light.uFog.value.set(...(hex(fog).toArray() as [number, number, number]), a);
  light.uFogRange.value.set(n, f);
};
const cam = (fov: number, p: [number, number, number], l: [number, number, number]): void => {
  stage.camera.fov = fov;
  stage.camera.aspect = w / h;
  stage.camera.position.set(...p);
  stage.camera.lookAt(...l);
  stage.camera.updateProjectionMatrix();
  sky.follow(stage.camera);
};
const V: [string, () => void][] = [
  ["garage", () => {
    sky.set(HEAVENS.dawn!);
    sun(-0.3, 0.45, 0.85, 0xfff0d0, 0x9aa0d0, 0x8088b8, 0x8a7890, 0xffe8c8, 0.2, 10, 40);
    (S.garage as Garage).open(0.5);
    (S.garage as Garage).lit(0.1, 0.8);
    hero.group.visible = true;
    hero.pose({ at: [-2.2, 0, -2.6], yaw: 16, hips: [0, -2.9, -1.4], hipsTurn: [12, 0, 0], head: [8, 10, 0], footL: { at: [0.7, 0, 1.2], yaw: 14 }, footR: { at: [-0.7, 0, 1.2], yaw: -14 }, L: { a: [-26, 0, 16], b: [-62, 0, 0], grip: 0.5 }, R: { a: [-26, 0, 16], b: [-62, 0, 0], grip: 0.5 }, knees: 22 });
    hero.face({ ...EYES.bored!, wipeL: 4 });
    hero.cabin(0);
    cam(42, [3.4, 1.7, 5.6], [-1.6, 2.2, -4]);
    stage.shadow.center.set(0, 2, 0);
    stage.shadow.radius = 11;
  }],
  ["garage", () => {
    ina.group.visible = true;
    ina.pose({ at: [0.4, 0, 6.0], yaw: 180, handL: { at: [0.12, 0.66, 0.14] }, handR: { at: [-0.12, 0.66, 0.14] } }, {});
    cam(40, [-2.4, 1.6, -4.4], [0.6, 2.0, 7]);
    stage.shadow.center.set(0, 2, 2);
  }],
  ["cabin", () => {
    sun(0.2, 0.5, 0.85, 0xffe2b0, 0xc09aa8, 0xb0889a, 0x8a6470, 0xffe8c8, 0, 10, 40);
    light.uLamps.value[0]!.set(0, 1.5, 0.2, 1.7);
    light.uLampColors.value[0]!.set(1, 0.8, 0.5, 0.35);
    ina.group.visible = true;
    ina.pose({ at: [0, -0.16, -0.06], hips: [0, 0.05, 0], hipsTurn: [-8, 0, 0], spine: [4, 0, 0], neck: [8, 0, 8], head: [12, 8, 10], footL: { at: [0.02, 0.3, 0.36] }, footR: { at: [-0.02, 0.3, 0.36] }, handL: { at: [0.05, 0.82, 0.24] }, handR: { at: [-0.05, 0.82, 0.24] } }, { eyes: "sleep", mouth: "sleep" });
    (S.cabin as Cabin).front.visible = false;
    cam(46, [0.12, 1.06, 1.45], [0, 0.98, 0]);
    stage.shadow.center.set(0, 0.9, 0);
    stage.shadow.radius = 1.4;
  }],
  ["street", () => {
    light.uLamps.value[0]!.w = 0;
    sky.set(HEAVENS.noon!);
    sun(0.55, 0.7, 0.5, 0xfffae8, 0xa8b4e4, 0xa8c4f0, 0xa89a90, 0xcfe4f2, 0.6, 14, 90);
    hero.group.visible = true;
    hero.pose({ at: [2.3, 0, 1.2], yaw: -38, hips: [0, -3.6, -1.2], hipsTurn: [16, 0, 0], chest: [8, 0, 0], head: [6, -14, 0], footL: { at: [0.8, 0, 0.8], yaw: 20 }, footR: { at: [-0.8, 0, 0.8], yaw: -20 }, L: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.6 }, R: { a: [-64, 0, 14], b: [-30, 0, 0], grip: 0.0 }, knees: 30 });
    hero.face({ ...EYES.plain!, wipeL: 6 });
    (S.street as Street).flyers.visible = false;
    cam(38, [-0.6, 1.5, 7.2], [1.2, 2.0, 0]);
    stage.shadow.center.set(1, 2, 0);
    stage.shadow.radius = 8;
  }],
  ["site", () => {
    sun(0.55, 0.7, 0.4, 0xfffae8, 0xa8b4e4, 0xa8c4f0, 0xb09880, 0xd8e8f0, 0.7, 24, 130);
    hero.group.visible = true;
    hero.pose({ at: [-4.5, 0, 2], yaw: 158, L: { a: [10, 0, 26], b: [-30, 0, 0], grip: 0.9 }, R: { a: [4, 0, 26], b: [-40, 0, 0], grip: 0.9 }, footL: { at: [0.5, 0, 0], yaw: 14 }, footR: { at: [-0.5, 0, 0], yaw: -14 }, head: [-14, 0, 0] });
    (S.site as Site).fall(1.15);
    cam(40, [-1.5, 1.2, 13], [0, 7, -12]);
    stage.shadow.center.set(0, 5, -8);
    stage.shadow.radius = 24;
  }],
  ["room", () => {
    sun(-0.2, 0.7, 0.5, 0x8090d8, 0x7078c0, 0x5a66b0, 0x4a4a80, 0x202848, 0, 10, 40);
    light.uLamps.value[0]!.set(0.1, 1.6, -1.6, 4.2);
    light.uLampColors.value[0]!.set(0.62, 0.78, 1, 0.75);
    ina.group.visible = true;
    ina.pose({ at: [0.2, 0.28, -0.75], lean: [-88, 0, 0], handL: { at: [0.1, 0.82, 0.16] }, handR: { at: [-0.1, 0.82, 0.16] } }, { eyes: "open", look: [0.3, 0.4] });
    ina.parts.cap!.visible = false;
    cam(40, [-1.6, 2.1, 3.6], [0.7, 0.9, -1.6]);
    stage.shadow.center.set(0, 0.6, 0);
    stage.shadow.radius = 4;
  }],
];
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const [name, f] = V[i]!;
    for (const [k, s] of Object.entries(S)) s.group.visible = k === name;
    hero.group.visible = ina.group.visible = false;
    ina.parts.cap!.visible = true;
    stage.look = { ...LOOK, bgLine: 0.55, kuwa: 3.2, near: name === "room" || name === "cabin" ? 3 : 8 };
    f();
    stage.render();
  },
};
