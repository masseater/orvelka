import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { rig, parse } from "../../tests/drive.ts";
import { load, mechOf } from "../mech/index.ts";
import { STAGES, groundAt } from "../sim/stage.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { createArena, createRenderer } from "../view/arena.ts";
import { Motion } from "../view/motion.ts";
import { createPipeline, type Quality } from "../view/pipeline.ts";
import { createRig } from "../view/rig.ts";
import { type Mount, sign } from "../view/letters.ts";
import { LOOKS } from "../view/stagebuild.ts";

export async function stage(q: URLSearchParams): Promise<void> {
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  const s = STAGES[Number(q.get("s") ?? 0)]!;
  const t0 = performance.now();
  const arena = createArena(renderer, s);
  const t1 = performance.now();
  const cam = new PerspectiveCamera(Number(q.get("fov") ?? 52), innerWidth / innerHeight, 0.5, 6000);
  const from = (q.get("from") ?? "0,22,120").split(",").map(Number);
  const to = (q.get("to") ?? "0,8,0").split(",").map(Number);
  cam.position.set(from[0]!, from[1]!, from[2]!);
  cam.lookAt(new Vector3(to[0], to[1], to[2]));
  const { w } = rig([0, 1, 1, 0], { dist: 70 });
  const words = parse("8*30");
  await Promise.all(w.fighters.map((f) => load(MACHINES[f.machine]!.id)));
  const list = w.fighters.map((f) => ({ f, m: new Motion(createRig(mechOf(MACHINES[f.machine]!.id))) }));
  for (let i = 0; i < 30; i++) {
    stepWorld(w, [words[i]!, words[i]!, words[i]!, words[i]!]);
    for (const e of list) e.m.tick(w, e.f);
  }
  for (const e of list) {
    e.m.apply(1);
    e.m.rig.mesh.position.set(e.f.x, groundAt(s, e.f.x, e.f.z, 60), e.f.z);
    e.m.rig.mesh.rotation.y = e.f.yaw;
    arena.scene.add(e.m.rig.mesh);
  }
  if (q.has("sign")) {
    const [word, tall, deep, x, y, z, yaw, mount, face, side, back] = q.get("sign")!.split(",");
    const t = performance.now();
    const g = sign(word!, LOOKS[s.id]!.palette, { tall: Number(tall), deep: Number(deep), face: Number(face), side: Number(side), back: back ? Number(back) : undefined }, mount as Mount, () => (mount === "hang" ? Number(tall) * 1.2 : 0));
    console.log(`${word} ${Math.round(performance.now() - t)}ms ${g.index!.count / 3}`);
    const m = arena.stand(g);
    m.position.set(Number(x), Number(y), Number(z));
    m.rotation.y = (Number(yaw) * Math.PI) / 180;
  }
  if (q.has("none")) for (const e of list) e.m.rig.mesh.visible = false;
  const p = createPipeline(renderer, arena.scene, cam, (q.get("quality") ?? "mid") as Quality);
  p.render();
  p.render();
  (window as unknown as { benchInfo: unknown }).benchInfo = { build: Math.round(t1 - t0), tris: renderer.info.render.triangles, calls: renderer.info.render.drawCalls };
}
