import { ACESFilmicToneMapping, Color, CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from "three/webgpu";
import { mechOf } from "../mech/index.ts";
import { createWorld } from "../sim/state.ts";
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
  scene.environment = environment(renderer, STUDIO);
  scene.environmentIntensity = 0.75;
  const sun = sunLight(STUDIO, 34, 2048);
  sun.position.set(...STUDIO.sunDir).multiplyScalar(80);
  sun.position.y += 8;
  sun.target.position.set(0, 8, 0);
  scene.add(sun, sun.target);
  const floor = new Mesh(new CylinderGeometry(60, 60, 0.4, 96), new MeshStandardNodeMaterial({ color: 0xa89a7c, roughness: 0.95 }));
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  scene.add(floor);
  const m = mechOf(q.get("m") ?? "halyard");
  const angles = (q.get("a") ?? "0,90,180,-35").split(",").map(Number);
  const gap = Number(q.get("gap") ?? 22);
  const dist = Number(q.get("d") ?? 60);
  const at = (q.get("at") ?? "0,9,0").split(",").map(Number);
  const el = (Number(q.get("el") ?? 6) * Math.PI) / 180;
  angles.forEach((a, i) => {
    const r = createRig(m);
    const g = new Group();
    g.add(r.mesh);
    g.rotation.y = (-a * Math.PI) / 180;
    g.position.x = (i - (angles.length - 1) / 2) * gap;
    if (q.has("live")) {
      const w = createWorld({ stage: 0, seed: 1, slots: [{ machine: ["halyard", "cutwater", "bollard", "kedge"].indexOf(m.id), burst: 0 }, null, { machine: 0, burst: 0 }], training: true });
      const f = w.fighters[0]!;
      Object.assign(f, { x: 0, z: 130, y: 0, yaw: Math.PI, grounded: 1, st: 0 });
      Object.assign(w.fighters[1]!, { x: 0, z: -100, y: 0 });
      const act = new Motion(r, 0);
      for (let k = 0; k < 90; k++) act.tick(w, f);
      act.apply(1, f, null);
    }
    const pose = JSON.parse(q.get("pose") ?? "{}") as Record<string, [number, number, number]>;
    for (const [k, v] of Object.entries(pose)) r.bones[k]?.rotation.set(...v);
    for (const k of (q.get("hide") ?? "").split(",")) r.bones[k]?.scale.setScalar(0.0001);
    scene.add(g);
  });
  const cam = new PerspectiveCamera(Number(q.get("fov") ?? 26), W / H, 0.5, 600);
  const c = new Vector3(at[0], at[1], at[2]);
  cam.position.set(c.x, c.y + Math.sin(el) * dist, c.z + Math.cos(el) * dist);
  cam.lookAt(c);
  renderer.render(scene, cam);
  renderer.render(scene, cam);
  (window as unknown as { benchInfo: unknown }).benchInfo = { tris: m.geometry.index!.count / 3, verts: m.geometry.getAttribute("position").count };
}
