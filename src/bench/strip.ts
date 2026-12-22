import { ACESFilmicToneMapping, Color, Group, Mesh, MeshStandardNodeMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from "three/webgpu";
import { parse, rig } from "../../tests/drive.ts";
import { mechOf } from "../mech/index.ts";
import { NEUTRAL } from "../sim/input.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { Motion } from "../view/motion.ts";
import { createRig } from "../view/rig.ts";
import { STUDIO, environment, sunLight } from "../view/sky.ts";

export async function strip(q: URLSearchParams): Promise<void> {
  const W = innerWidth;
  const H = innerHeight;
  const renderer = new WebGPURenderer({ antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(W, H);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  document.body.append(renderer.domElement);
  await renderer.init();
  const scene = new Scene();
  scene.background = new Color(0xcfc6ae);
  scene.environment = environment(renderer, STUDIO);
  scene.environmentIntensity = 0.75;
  const id = q.get("m") ?? "halyard";
  const index = MACHINES.findIndex((m) => m.id === id);
  const times = (q.get("t") ?? "10,20,30,40,50,60").split(",").map(Number);
  const cols = Number(q.get("cols") ?? times.length);
  const rows = Math.ceil(times.length / cols);
  const gap = Number(q.get("gap") ?? 20);
  const drop = Number(q.get("row") ?? 24);
  const { w } = rig([index, null, index], { dist: Number(q.get("dist") ?? 60) });
  const inputs = parse(q.get("in") ?? "5*200");
  const foe = parse(q.get("foe") ?? "5*1");
  const view = (Number(q.get("a") ?? 60) * Math.PI) / 180;
  const mech = mechOf(id);
  const source = createRig(mech);
  const motion = new Motion(source);
  const f = w.fighters[0]!;
  let n = 0;
  const last = Math.max(...times);
  for (let t = 0; t <= last; t++) {
    if (times.includes(t)) {
      const r = createRig(mech);
      const m = new Motion(r);
      m.cur = { ...motion.cur };
      m.prev = { ...motion.cur };
      (m as unknown as { spinAngle: number }).spinAngle = (motion as unknown as { spinAngle: number }).spinAngle;
      m.apply(1, f, w);
      const g = new Group();
      g.add(r.mesh);
      g.rotation.y = f.yaw - Math.PI + view;
      const col = n % cols;
      const row = Math.floor(n / cols);
      const lift = Math.min(6, f.y);
      g.position.set((col - (cols - 1) / 2) * gap, (rows - 1 - row) * drop + lift, 0);
      scene.add(g);
      {
        const floor = new Mesh(new PlaneGeometry(gap * 0.96, 16), new MeshStandardNodeMaterial({ color: 0xa89a7c, roughness: 0.95 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(g.position.x, (rows - 1 - row) * drop, 0);
        floor.receiveShadow = true;
        scene.add(floor);
      }
      const label = document.createElement("div");
      label.textContent = `${t}F`;
      label.style.cssText = `position:absolute;left:${((col + 0.06) / cols) * 100}%;top:${((row + 0.03) / rows) * 100}%;font:14px monospace;color:#322`;
      document.body.append(label);
      n++;
    }
    stepWorld(w, [inputs[t] ?? NEUTRAL, NEUTRAL, foe[t] ?? NEUTRAL, NEUTRAL]);
    motion.tick(w, f);
    w.events.length = 0;
  }
  const sun = sunLight(STUDIO, Math.max(gap * cols, drop * rows) * 0.6, 4096);
  sun.position.set(...STUDIO.sunDir).multiplyScalar(160);
  sun.target.position.set(0, (rows * drop) / 2, 0);
  sun.position.y += (rows * drop) / 2;
  scene.add(sun, sun.target);
  const fov = 12;
  const height = rows * drop;
  const dist = Math.max(height / 2 / Math.tan((fov * Math.PI) / 360), (gap * cols) / 2 / Math.tan((fov * Math.PI) / 360) / (W / H));
  const cam = new PerspectiveCamera(fov, W / H, 1, dist * 3);
  const cy = height / 2 - 1.5;
  cam.position.set(0, cy + dist * 0.1, dist);
  cam.lookAt(0, cy, 0);
  renderer.render(scene, cam);
  renderer.render(scene, cam);
}
