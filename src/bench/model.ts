import { ACESFilmicToneMapping, Color, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from "three/webgpu";
import { fold } from "../mech/craft.ts";
import { load, mechOf, refine } from "../mech/index.ts";
import { munition, stock } from "../mech/munition.ts";
import { MACHINES } from "../tuning.ts";
import { createWorld } from "../sim/state.ts";
import { mechMaterial } from "../view/material.ts";
import { Motion } from "../view/motion.ts";
import { createRig } from "../view/rig.ts";
import { STUDIO, environment, sunLight } from "../view/sky.ts";

export async function model(q: URLSearchParams): Promise<void> {
  const W = innerWidth;
  const H = innerHeight;
  const renderer = new WebGPURenderer({ antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(W, H);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = Number(q.get("exp") ?? 0.8);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  document.body.append(renderer.domElement);
  await renderer.init();
  const scene = new Scene();
  scene.background = new Color(0xbfb59c);
  scene.environment = environment(renderer, STUDIO).texture;
  scene.environmentIntensity = 0.75;
  const sun = sunLight(STUDIO, 34, 2048);
  sun.position.set(...STUDIO.sunDir).multiplyScalar(80);
  sun.position.y += 8;
  sun.target.position.set(0, 8, 0);
  scene.add(sun, sun.target);
  const floor = new Mesh(new CylinderGeometry(60, 60, 0.4, 96), new MeshStandardNodeMaterial({ color: 0xa89a7c, roughness: 0.95 }));
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  floor.visible = !q.has("cols");
  scene.add(floor);
  const ids = (q.get("m") ?? "halyard").split(",");
  if (q.has("pack")) await Promise.all(ids.map((id) => load(id, true)));
  if (q.get("lod") !== "2") await Promise.all(ids.map(refine));
  const level = Number(q.get("lod") ?? 0);
  const m = mechOf(ids[0]!);
  const turns = (q.get("a") ?? "0,90,180,-35").split(",").map(Number);
  const angles = ids.length > 1 ? ids.flatMap(() => turns) : turns;
  const cols = Number(q.get("cols") ?? angles.length);
  const drop = Number(q.get("row") ?? 24);
  const black = q.has("flat") ? new MeshBasicNodeMaterial({ color: 0x000000 }) : null;
  const gap = Number(q.get("gap") ?? 22);
  const dist = Number(q.get("d") ?? 60);
  const at = (q.get("at") ?? "0,9,0").split(",").map(Number);
  const el = (Number(q.get("el") ?? 6) * Math.PI) / 180;
  const folds = (q.get("fold") ?? "0").split(",").map(Number);
  const stands: Group[] = [];
  const item = q.get("item");
  if (item) {
    await stock();
    const { material, uniforms } = mechMaterial();
    uniforms.dust.value = 0;
    uniforms.heat.value = 1;
    const names = item.split(",");
    names.forEach((name, i) => {
      const mesh = new Mesh(munition(name), material);
      mesh.castShadow = mesh.receiveShadow = true;
      const g = new Group();
      g.add(mesh);
      g.position.set(((i % cols) - (Math.min(cols, names.length) - 1) / 2) * gap, Number(q.get("up") ?? 4) - Math.floor(i / cols) * drop, 0);
      scene.add(g);
      stands.push(g);
    });
  } else angles.forEach((a, i) => {
    const model = mechOf(ids[Math.floor(i / turns.length)] ?? m.id);
    const r = createRig(model);
    r.sight.pin(2 - level);
    if (black) r.mesh.material = black;
    const g = new Group();
    g.add(r.mesh);
    g.rotation.y = (-a * Math.PI) / 180;
    g.position.set(((i % cols) - (Math.min(cols, angles.length) - 1) / 2) * gap, -Math.floor(i / cols) * drop, 0);
    if (q.has("live")) {
      const w = createWorld({ stage: 0, seed: 1, slots: [{ machine: MACHINES.findIndex((o) => o.id === model.id), burst: 0 }, null, { machine: 0, burst: 0 }], training: true });
      const f = w.fighters[0]!;
      Object.assign(f, { x: 0, z: 130, y: 0, yaw: Math.PI, grounded: 1, st: 0 });
      Object.assign(w.fighters[1]!, { x: 0, z: -100, y: 0 });
      const act = new Motion(r, 0);
      for (let k = 0; k < 90; k++) act.tick(w, f);
      act.apply(1);
    }
    fold(model, folds[i % folds.length]!, r.bones);
    const pose = JSON.parse(q.get("pose") ?? "{}") as Record<string, [number, number, number]>;
    for (const [k, v] of Object.entries(pose)) r.bones[k]?.rotation.set(...v);
    for (const k of (q.get("hide") ?? "").split(",")) r.bones[k]?.scale.setScalar(0.0001);
    scene.add(g);
    stands.push(g);
  });
  const cam = new PerspectiveCamera(Number(q.get("fov") ?? 26), W / H, 0.5, 600);
  const look = (x: number, y: number, z: number, far: number, tilt: number): void => {
    const c = new Vector3(x, y, z);
    cam.position.set(c.x, c.y + Math.sin(tilt) * far, c.z + Math.cos(tilt) * far);
    cam.lookAt(c);
    renderer.render(scene, cam);
    renderer.render(scene, cam);
  };
  look(at[0]!, at[1]!, at[2]!, dist, el);
  const views = (q.get("views") ?? "").split(";").filter(Boolean).map((v) => v.split(",").map(Number));
  Object.assign(window, {
    benchViews: views.length,
    benchView: (i: number) => {
      const [a = 0, far = 60, y = 9, tilt = 6, x = 0, z = 0] = views[i]!;
      const turned = new Vector3(x, 0, z).applyAxisAngle(new Vector3(0, 1, 0), (-a * Math.PI) / 180);
      for (const g of stands) g.rotation.y = (-a * Math.PI) / 180;
      look(turned.x, y, turned.z, far, (tilt * Math.PI) / 180);
    },
  });
  (window as unknown as { benchInfo: unknown }).benchInfo = { tris: m.levels.map((g) => g.index!.count / 3).join("/"), verts: m.levels.map((g) => g.getAttribute("position").count).join("/") };
}
