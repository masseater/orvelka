import { Matrix4, Vector3 } from "three/webgpu";
import type { BattleView } from "#/battle/index.ts";
import { Hud } from "#/hud/index.ts";
import { loadTypeface } from "#/lettering/index.ts";
import {
  bySlot,
  createFighter,
  createWorld,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { MACHINES, STAGES, type BurstId } from "#/tuning/index.ts";
import { numbers } from "./query.ts";
import type { Kept } from "./sight.ts";

export interface Case {
  scene?: number;
  crew?: (number | null)[];
  put?: Record<string, unknown>;
  at?: Record<number, [number, number, number]>;
  events?: Partial<SimEvent>[];
  ticks?: number;
  names?: Record<number, string>;
  notice?: Parameters<Hud["notice"]>[0];
  hint?: string;
}

function swap(w: World, f: Fighter, machine: number): Fighter {
  const { x, y, z, yaw, vx, vy, vz, target, team, state, stateFrame, stateLength } = f;
  return Object.assign(createFighter(f.slot, { machine, burst: f.burstType as BurstId }, w.stage), {
    x,
    y,
    z,
    yaw,
    vx,
    vy,
    vz,
    target,
    team,
    state: state,
    stateFrame: stateFrame,
    stateLength: stateLength,
  });
}

function put(into: unknown, path: string, value: unknown): void {
  const keys = path.split(".");
  const last = keys.pop()!;
  const at = keys.reduce((o, k) => (o as Record<string, unknown>)[k], into) as Record<
    string,
    unknown
  >;
  at[last] = value;
}

const plain = (): Kept => {
  const { stage: _, ...w } = createWorld({
    stage: 0,
    seed: 1,
    slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })),
  });
  const eye = new Matrix4().makePerspective(-0.95, 0.95, 0.53, -0.53, 1, 3000);
  return {
    image: "",
    w,
    inv: new Matrix4().makeRotationY(Math.PI).setPosition(26, -28, -210).toArray(),
    proj: eye.toArray(),
    heading: Math.PI,
    at: w.fighters.map((f) => [f.slot, f.x, f.y, f.z]),
  };
};

function viewOf(k: Kept): BattleView {
  const m = new Matrix4().fromArray(k.proj).multiply(new Matrix4().fromArray(k.inv));
  const inv = new Matrix4().fromArray(k.inv);
  const p = new Vector3();
  return {
    actors: k.at.map(([slot, x, y, z]) => ({ slot, at: new Vector3(x, y, z) })),
    viewers: [{ follow: { heading: k.heading } }],
    cutin: { now: null },
    staging: {
      hud: 1,
      phase: "play",
      span: 0,
      since: 999,
      skippable: false,
      whole: false,
      scene: { cast: "front", u: 0, down: [0, 0] },
    },
    project: (_: number, x: number, y: number, z: number) => {
      const front = p.set(x, y, z).applyMatrix4(inv).z < -0.5;
      p.set(x, y, z).applyMatrix4(m);
      return { x: p.x, y: p.y, front };
    },
  } as unknown as BattleView;
}

export async function board(q: URLSearchParams): Promise<void> {
  const given = window as unknown as { benchScenes?: Kept[]; benchCases?: Case[] };
  const scenes = given.benchScenes ?? [plain()];
  const cases = given.benchCases ?? [{}];
  const num = numbers(q);
  const [cw, ch, cols, tile] = [num("cw", 1920), num("ch", 1080), num("cols", 1), num("tile", 1)];
  await loadTypeface();
  const sheet = document.createElement("canvas");
  sheet.width = cw * cols * tile;
  sheet.height = ch * Math.ceil(cases.length / cols) * tile;
  document.body.append(sheet);
  const ctx = sheet.getContext("2d")!;
  const spent: number[] = [];
  for (const [n, c] of cases.entries()) {
    const k = structuredClone(scenes[(c.scene ?? 0) % scenes.length]!);
    const w = { ...k.w, stage: STAGES[k.w.setup.stage]!, events: [] } as World;
    c.crew?.forEach((m, slot) => {
      const i = w.fighters.findIndex((f) => f.slot === slot);
      if (m !== null && i >= 0) w.fighters[i] = swap(w, w.fighters[i]!, m);
    });
    for (const [path, v] of Object.entries(c.put ?? {})) {
      if (/^\d\./.test(path)) put(bySlot(w, Number(path[0]))!, path.slice(2), v);
      else put(w, path, v);
    }
    const layer = document.createElement("canvas");
    layer.width = cw;
    layer.height = ch;
    const hud = new Hud(layer, 0, 0);
    if (c.names) hud.names = c.names;
    if (c.hint) hud.hints = [{ text: c.hint }];
    const view = viewOf({ ...k, at: k.at.map((q) => (c.at?.[q[0]] ? [q[0], ...c.at[q[0]]!] : q)) });
    const ticks = c.ticks ?? 40;
    for (let t = 0; t < ticks; t++) {
      w.events =
        t === 0
          ? (c.events ?? []).map((e) => ({
              t: "hit",
              a: 0,
              b: -1,
              x: 0,
              y: 0,
              z: 0,
              v: 0,
              s: "",
              ...e,
            }))
          : [];
      if (t === 0 && c.notice) hud.notice({ life: 200, ...c.notice });
      hud.tick(w);
      hud.draw(w, view);
    }
    for (let i = 0; i < 12; i++) {
      const t = performance.now();
      hud.draw(w, view);
      layer.getContext("2d")!.getImageData(0, 0, 1, 1);
      if (i > 3) spent.push(performance.now() - t);
    }
    const [x, y] = [(n % cols) * cw * tile, Math.floor(n / cols) * ch * tile];
    if (k.image) {
      const image = new Image();
      image.src = k.image;
      await image.decode();
      ctx.drawImage(image, x, y, cw * tile, ch * tile);
    } else {
      ctx.fillStyle = "#b9a790";
      ctx.fillRect(x, y, cw * tile, ch * tile);
    }
    ctx.drawImage(layer, x, y, cw * tile, ch * tile);
  }
  window.benchInfo = {
    ms: Number((spent.reduce((a, b) => a + b, 0) / spent.length).toFixed(2)),
    machines: MACHINES.length,
  };
}
