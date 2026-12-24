import * as THREE from "three";
import { ball, box, cyl, mesh } from "./geom.ts";
import { open } from "./pack.ts";
import { hex, light, material } from "./shade.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);

async function main(): Promise<void> {
  const { head, geometry } = await open("/mech/bollard.fine.bin");
  const inks = Object.fromEntries(Object.entries(head.palette).map(([k, p]) => [k, { base: p.color, gloss: 1 }]));
  const m = material({ inks });
  m.uniforms.uShadowOn = light.uShadowOn;
  const bones = head.bones.map((b) => {
    const o = new THREE.Bone();
    o.name = b.name;
    o.position.set(...b.at);
    return o;
  });
  head.bones.forEach((b, i) => {
    if (b.parent) bones[head.bones.findIndex((p) => p.name === b.parent)]!.add(bones[i]!);
  });
  const s = new THREE.SkinnedMesh(geometry, m);
  s.add(bones[0]!);
  s.updateMatrixWorld(true);
  s.bind(new THREE.Skeleton(bones));
  s.frustumCulled = false;
  s.layers.enable(1);
  s.scale.setScalar(0.25);
  stage.cel.add(s);
  const ground = material({ kind: "paint", inks: { 0: { base: 0xb9b2a4, shade: 0x8d86a0 }, 1: { base: 0xd8d2c2 }, 2: { base: 0x7aa7d8, shade: 0x5a80c0 } } });
  stage.bg.add(mesh(box(60, 1, 60), ground, false));
  stage.bg.children[0]!.position.y = -0.5;
  for (let i = 0; i < 9; i++) {
    const b = mesh(box(3, 2 + (i % 3) * 2, 3), ground, true);
    b.position.set(-16 + i * 4, 1 + (i % 3), -10 - (i % 2) * 3);
    stage.bg.add(b);
  }
  light.uSun.value.set(0.55, 0.7, 0.5).normalize();
  light.uKey.value.copy(hex(0xfff6e2));
  light.uAmb.value.copy(hex(0xffffff));
  light.uSky.value.copy(hex(0xc8d8ff));
  light.uGround.value.copy(hex(0xa09890));
  light.uFog.value.set(0.72, 0.84, 0.98, 1);
  light.uFogRange.value.set(12, 60);
  stage.shadow.center.set(0, 2, 0);
  stage.shadow.radius = 7;
  stage.camera.fov = 32;
  stage.camera.position.set(4.5, 2.2, 8);
  stage.camera.lookAt(0, 2.1, 0);
  stage.camera.updateProjectionMatrix();
  stage.look = { ...LOOK };
}
const ready = main();
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    stage.seed = i;
    stage.render();
  },
};
void [ball, cyl];
