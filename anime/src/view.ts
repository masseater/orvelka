import * as THREE from "three";
import { box, mesh } from "./geom.ts";
import { open } from "./pack.ts";
import { hex, light, material } from "./shade.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
const m = q.get("m") ?? "suit";

async function main(): Promise<void> {
  const { head, geometry } = await open(`/mech/${m}.fine.bin`);
  const inks = Object.fromEntries(Object.entries(head.palette).map(([k, p]) => [k, { base: p.color, gloss: 0.6, kind: k === "14" ? 1 : 0, extra: [0.62, 0, 1, 0.3] as [number, number, number, number] }]));
  const bones = head.bones.map((b) => {
    const o = new THREE.Bone();
    o.name = b.name;
    o.position.set(...b.at);
    return o;
  });
  head.bones.forEach((b, i) => {
    if (b.parent) bones[head.bones.findIndex((p) => p.name === b.parent)]!.add(bones[i]!);
  });
  const s = new THREE.SkinnedMesh(geometry, material({ inks }));
  s.add(bones[0]!);
  s.updateMatrixWorld(true);
  s.bind(new THREE.Skeleton(bones));
  s.frustumCulled = false;
  s.layers.enable(1);
  s.scale.setScalar(4 / head.height);
  stage.cel.add(s);
  const ground = material({ kind: "paint", inks: { 0: { base: 0xc9cdd2, shade: 0x9a9ab0 } } });
  const g = mesh(box(200, 1, 200), ground, false);
  g.position.y = -0.5;
  stage.bg.add(g);
  light.uSun.value.set(0.55, 0.75, 0.6).normalize();
  light.uSky.value.copy(hex(0xc8d8ff));
  light.uGround.value.copy(hex(0xa09890));
  light.uFog.value.set(0.8, 0.86, 0.94, 1);
  light.uFogRange.value.set(12, 40);
  stage.shadow.center.set(0, 2, 0);
  stage.shadow.radius = 5;
  stage.look = { ...LOOK, kuwa: 0 };
}
const ready = main();
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const a = (i * Math.PI) / 180;
    const d = Number(q.get("d") ?? 9.4), y = Number(q.get("y") ?? 2), ty = Number(q.get("ty") ?? 2);
    stage.camera.fov = 30;
    stage.camera.aspect = w / h;
    stage.camera.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
    stage.camera.lookAt(0, ty, 0);
    stage.camera.updateProjectionMatrix();
    light.uSun.value.set(Math.sin(a + 0.7) * 0.7, 0.75, Math.cos(a + 0.7) * 0.7).normalize();
    stage.render();
  },
};
