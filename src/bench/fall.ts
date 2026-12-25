import { Vector3 } from "three/webgpu";
import { rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { NEUTRAL } from "../sim/input.ts";
import { STAGES, type Solid, without } from "../sim/stage.ts";
import { stepWorld } from "../sim/world.ts";
import { MACHINES } from "../tuning.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { Album, screen } from "./album.ts";

const WARM = 30;

export async function fall(q: URLSearchParams): Promise<void> {
  const num = (k: string, v: number): number => Number(q.get(k) ?? v);
  const list = (k: string, v: string): number[] => (q.get(k) ?? v).split(",").map(Number);
  const blows = new Map((q.get("blows") ?? "0:0").split(",").map((b) => b.split(":").map(Number) as [number, number]));
  const [ages, [turn, high], [near, far]] = [list("rel", "4,14,30,60"), list("at", "0,0.4") as [number, number], list("gap", "48,60") as [number, number]];
  const [cw, ch, cols] = [num("cw", 640), num("ch", 360), num("cols", 4)];
  const stage = STAGES[num("s", 0)]!;
  const i = num("i", 9);
  const solid = stage.solids[i] as Extract<Solid, { hp?: number; y0: number }>;
  const { x, z, y0, y1 } = solid;
  const wide = solid.t === "cyl" ? solid.r : Math.min(solid.hx, solid.hz);
  const machines = [num("m", 0), null, num("foe", 4), null];
  const renderer = await screen(q, cw, ch, 1);
  await Promise.all([stock(), plumes(renderer), ...crew(machines.filter((m) => m !== null)).map((m) => refine(MACHINES[m]!.id))]);
  const { w } = rig(machines, { dist: near + far, stage: num("s", 0) });
  w.stage = stage;
  const way = [Math.sin(turn), Math.cos(turn)] as const;
  for (const f of w.fighters) {
    const k = f.slot ? -far : near;
    Object.assign(f, { x: x + way[0] * k, z: z + way[1] * k, yaw: turn + (f.slot ? 0 : Math.PI) });
  }
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], (q.get("quality") ?? "mid") as Quality);
  if (q.has("from")) {
    const { follow } = view.viewers[0]!;
    const frame = follow.frame.bind(follow);
    const [eye, look] = [new Vector3(...list("from", "")), new Vector3(...list("to", "0,8,0"))];
    follow.frame = (alpha, at, ground, aspect) => frame(alpha, at, ground, aspect, { eye, look, fov: num("fov", 52), roll: 0 });
  }
  const album = new Album(renderer, cw, ch, cols, Math.ceil(ages.length / cols));
  for (let t = 0; t <= WARM + Math.max(...ages); t++) {
    stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    const share = blows.get(t - WARM);
    if (share !== undefined) {
      w.walls[i] = share;
      w.events.push({ t: share ? "chip" : "crumble", a: i, b: 0, x: x + way[0] * wide, y: y0 + (y1 - y0) * high, z: z + way[1] * wide, v: num("v", 120), s: "" });
      if (!share) w.stage = without(w.stage, solid as Parameters<typeof without>[1]);
    }
    view.tick();
    const n = ages.indexOf(t - WARM);
    if (n >= 0) await album.shoot(n % cols, Math.floor(n / cols), () => view.frame(1, () => cw / ch), `${t - WARM}`);
  }
}
