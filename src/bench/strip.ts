import { ACESFilmicToneMapping, Color, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from "three/webgpu";
import { parse, rig } from "../../tests/drive.ts";
import { mechOf, refine } from "../mech/index.ts";
import { NEUTRAL } from "../sim/input.ts";
import { type Fighter, ST } from "../sim/state.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { Motion } from "../view/motion.ts";
import type { ShowName } from "../view/shows.ts";
import { pick, scriptOf } from "./pick.ts";
import { createRig } from "../view/rig.ts";
import { STUDIO, environment, sunLight } from "../view/sky.ts";

export async function strip(q: URLSearchParams): Promise<void> {
  const id = q.get("m") ?? "halyard";
  const index = MACHINES.findIndex((m) => m.id === id);
  const range = Number(q.get("dist") ?? (q.has("move") ? 44 : 60));
  const script = (f: Fighter): string => (q.has("move") ? scriptOf(f, q.get("move")!, q.has("air")) : (q.get("in") ?? "5*200"));
  const times = q.has("t") || !q.has("move") ? (q.get("t") ?? "10,20,30,40,50,60").split(",").map(Number) : pick(index, script, { dist: range, move: q.get("move")! });
  const cols = Number(q.get("cols") ?? times.length);
  const rows = Math.ceil(times.length / cols);
  const gap = Number(q.get("gap") ?? 20);
  const drop = Number(q.get("row") ?? 24);
  const W = innerWidth;
  const H = Math.round((W * rows * drop) / (gap * cols));
  const quick = q.has("quick");
  const renderer = new WebGPURenderer({ antialias: !quick });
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
  scene.environment = environment(renderer, STUDIO).texture;
  scene.environmentIntensity = 0.75;
  const { w } = rig([index, null, index === 1 ? 0 : 1], { dist: range });
  const inputs = parse(script(w.fighters[0]!));
  const foe = parse(q.get("foe") ?? "5*1");
  const view = (Number(q.get("a") ?? 60) * Math.PI) / 180;
  await refine(id);
  const mech = mechOf(id);
  const source = createRig(mech);
  const motion = new Motion(source);
  const f = w.fighters[0]!;
  const prey = w.fighters.find((o) => o.slot === 2)!;
  const rival = MACHINES[prey.machine]!.id;
  const pal = q.has("both") ? (await refine(rival), new Motion(createRig(mechOf(rival)))) : null;
  const theta = view - Math.PI;
  const show = q.get("show") as ShowName | null;
  const kneel = Number(q.get("kneel") ?? 12);
  const act = (t: number): void => {
    const down = show === "enter" && t < kneel;
    Object.assign(f, { target: -1, st: down ? ST.land : ST.ground, sf: down ? t : t - kneel, sd: down ? 38 : 0, vy: down && !t ? -1.6 : 0 });
    motion.show = down ? null : { name: show!, t: show === "enter" ? t - kneel : t };
  };
  let n = 0;
  const last = Math.max(...times);
  for (let t = 0; t <= last; t++) {
    if (times.includes(t)) {
      const r = createRig(mech);
      const m = new Motion(r);
      m.mirror(motion);
      m.apply(1);
      if (id === "halyard" && m.cur.blade > 0.5) {
        const glow = new Mesh(new CylinderGeometry(0.22, 0.3, 11, 8).rotateX(Math.PI / 2).translate(0, 0, 5.5), new MeshBasicNodeMaterial({ color: 0xff7a1a }));
        const at = mech.muzzles["blade"]!;
        glow.position.set(...at.at);
        r.bones[at.bone]!.add(glow);
      }
      const g = new Group();
      g.add(r.mesh);
      g.rotation.y = m.base(1).yaw - Math.PI + view;
      const col = n % cols;
      const row = Math.floor(n / cols);
      const lift = Math.min(Math.max(6, drop - 22), f.y);
      g.position.set((col - (cols - 1) / 2) * gap, (rows - 1 - row) * drop + lift, 0);
      scene.add(g);
      if (pal) {
        const r2 = createRig(mechOf(rival));
        const m2 = new Motion(r2);
        m2.mirror(pal);
        m2.apply(1);
        const at = pal.base(1);
        const [dx, dy, dz] = [at.x - motion.base(1).x, at.y - f.y, at.z - motion.base(1).z];
        const g2 = new Group();
        g2.add(r2.mesh);
        g2.rotation.y = at.yaw + theta;
        g2.position.set(g.position.x + dx * Math.cos(theta) + dz * Math.sin(theta), g.position.y + dy, g.position.z - dx * Math.sin(theta) + dz * Math.cos(theta));
        if (Math.hypot(dx, dz) < gap) scene.add(g2);
      }
      {
        const floor = new Mesh(new PlaneGeometry(gap * 0.96, 16), new MeshStandardNodeMaterial({ color: 0xa89a7c, roughness: 0.95 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(g.position.x, (rows - 1 - row) * drop, 0);
        floor.receiveShadow = true;
        scene.add(floor);
      }
      const label = document.createElement("div");
      label.textContent = `${t}F`;
      label.style.cssText = `position:absolute;left:${((col + 0.06) / cols) * W}px;top:${((row + 0.03) / rows) * H}px;font:14px monospace;color:#322`;
      document.body.append(label);
      n++;
    }
    if (show) act(t);
    else stepWorld(w, [inputs[t] ?? NEUTRAL, NEUTRAL, foe[t] ?? NEUTRAL, NEUTRAL]);
    const other = pal ? (slot: number): Motion | undefined => (slot === prey.slot ? pal : slot === f.slot ? motion : undefined) : undefined;
    motion.tick(w, f, other);
    pal?.tick(w, prey, other);
    w.events.length = 0;
  }
  const sun = sunLight(STUDIO, Math.max(gap * cols, drop * rows) * 0.6, quick ? 1024 : 4096);
  sun.position.set(...STUDIO.sunDir).multiplyScalar(160);
  sun.target.position.set(0, (rows * drop) / 2, 0);
  sun.position.y += (rows * drop) / 2;
  scene.add(sun, sun.target);
  const fov = 12;
  const height = rows * drop;
  const dist = Math.max(height / 2 / Math.tan((fov * Math.PI) / 360), (gap * cols) / 2 / Math.tan((fov * Math.PI) / 360) / (W / H));
  const cam = new PerspectiveCamera(fov, W / H, 1, dist * 3);
  const cy = height / 2 - 1.5;
  const el = (Number(q.get("el") ?? 5.7) * Math.PI) / 180;
  cam.position.set(0, cy + dist * Math.sin(el), dist * Math.cos(el));
  cam.lookAt(0, cy, 0);
  renderer.render(scene, cam);
  if (!quick) renderer.render(scene, cam);
}
