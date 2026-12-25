import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { load, mechOf } from "#/mech/index.ts";
import { Motion, createRig } from "#/motion/index.ts";
import { createPipeline, finishDraws, type Quality } from "#/render/index.ts";
import { groundAt, stepWorld } from "#/sim/index.ts";
import { LOOKS, createArena, quarry, sign, type Mount } from "#/stage/index.ts";
import { parse, rig } from "#/trials/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { screen } from "./album.ts";
import { lists, numbers } from "./query.ts";

export async function stage(q: URLSearchParams): Promise<void> {
  const [num, listed] = [numbers(q), lists(q)];
  const renderer = await screen(q);
  document.body.append(renderer.domElement);
  const s = STAGES[num("s", 0)]!;
  await quarry(s);
  const t0 = performance.now();
  const arena = createArena(renderer, s);
  await finishDraws(renderer);
  const t1 = performance.now();
  const cam = new PerspectiveCamera(num("fov", 52), innerWidth / innerHeight, 0.5, 6000);
  const from = listed("from", "0,22,120");
  const to = listed("to", "0,8,0");
  cam.position.set(from[0]!, from[1]!, from[2]!);
  cam.lookAt(new Vector3(to[0], to[1], to[2]));
  const { w } = rig([0, 1, 1, 0], { dist: 70 });
  const words = parse("8*30");
  await Promise.all(w.fighters.map((f) => load(MACHINES[f.machine]!.id)));
  const list = w.fighters.map((f) => ({
    f,
    m: new Motion(createRig(mechOf(MACHINES[f.machine]!.id))),
  }));
  for (let i = 0; i < 30; i++) {
    stepWorld(w, [words[i]!, words[i]!, words[i]!, words[i]!]);
    for (const e of list) e.m.tick(w, e.f);
  }
  const stands = q.getAll("on").map((spot) => spot.split(",").map(Number));
  for (const [i, { f, m }] of list.entries()) {
    m.apply(1);
    const [x = f.x, z = f.z, yaw = f.yaw] = stands[i] ?? [];
    m.rig.mesh.position.set(x, groundAt(s, x, z, 200), z);
    m.rig.mesh.rotation.y = yaw;
    arena.scene.add(m.rig.mesh);
  }
  if (q.has("sign")) {
    const [word, tall, deep, x, y, z, yaw, mount, face, side, back] = q.get("sign")!.split(",");
    const t = performance.now();
    const g = sign(
      word!,
      LOOKS[s.id]!.palette,
      {
        tall: Number(tall),
        deep: Number(deep),
        face: Number(face),
        side: Number(side),
        back: back ? Number(back) : undefined,
      },
      mount as Mount,
      () => (mount === "hang" ? Number(tall) * 1.2 : 0),
    );
    console.log(`${word} ${Math.round(performance.now() - t)}ms ${g.index!.count / 3}`);
    const m = arena.stand(g);
    m.position.set(Number(x), Number(y), Number(z));
    m.rotation.y = (Number(yaw) * Math.PI) / 180;
  }
  for (const hit of q.getAll("hit")) {
    const [i, share, ticks, turn = 0, high = 0.4, power = 120] = hit.split(",").map(Number) as [
      number,
      number,
      number,
      number?,
      number?,
      number?,
    ];
    const {
      x,
      z,
      y0 = 0,
      y1 = 0,
    } = s.solids[i] as { x: number; z: number; y0?: number; y1?: number };
    const at = { x: x + Math.sin(turn) * 8, y: y0 + (y1 - y0) * high, z: z + Math.cos(turn) * 8 };
    const walls = s.solids.map((_, k) => (k === i ? share : 1));
    arena.ruins.tick({ walls: s.solids.map(() => 1), stage: s, events: [] });
    const broken = share ? s : { ...s, solids: s.solids.filter((_, k) => k !== i) };
    for (let t = 0; t < ticks; t++)
      arena.ruins.tick({
        walls,
        stage: broken,
        events: t ? [] : [{ t: share ? "chip" : "crumble", a: i, b: 0, ...at, v: power, s: "" }],
      });
    arena.ruins.frame(1);
  }
  if (q.has("none")) for (const e of list) e.m.rig.mesh.visible = false;
  const p = createPipeline(renderer, arena.scene, cam, (q.get("quality") ?? "mid") as Quality);
  p.render();
  p.render();
  window.benchInfo = {
    build: Math.round(t1 - t0),
    tris: renderer.info.render.triangles,
    calls: renderer.info.render.drawCalls,
  };
}
