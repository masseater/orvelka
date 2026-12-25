import type { World } from "./state.ts";

const view = new DataView(new ArrayBuffer(8));
function mix(h: number, n: number): number {
  view.setFloat64(0, n === 0 ? 0 : n);
  h = Math.imul(h ^ view.getUint32(0), 0x01000193);
  return Math.imul(h ^ view.getUint32(4), 0x01000193);
}

function mixAny(h: number, v: unknown): number {
  if (typeof v === "number") return mix(h, v);
  if (typeof v === "string") {
    for (let i = 0; i < v.length; i++) h = mix(h, v.charCodeAt(i));
    return h;
  }
  if (Array.isArray(v)) {
    for (const x of v) h = mixAny(h, x);
    return h;
  }
  if (v && typeof v === "object") {
    const id = (v as { id?: unknown }).id;
    if (typeof id === "string") return mixAny(h, id);
    for (const k of Object.keys(v))
      if (k !== "spec") h = mixAny(h, (v as Record<string, unknown>)[k]);
  }
  return h;
}

export function hashWorld(w: World): number {
  let h = 0x811c9dc5 | 0;
  h = mix(h, w.frame);
  h = mix(h, w.seed);
  h = mixAny(h, w.gauge);
  h = mix(h, w.timeLeft);
  h = mix(h, w.over);
  h = mix(h, w.winner);
  h = mix(h, w.halt);
  h = mix(h, w.haltBy);
  h = mixAny(h, w.walls);
  h = mixAny(h, w.fighters);
  h = mixAny(h, w.shots);
  h = mixAny(h, w.assists);
  return h >>> 0;
}

export function cloneWorld(w: World): World {
  return {
    ...w,
    events: [],
    walls: w.walls.slice(),
    gauge: [w.gauge[0], w.gauge[1]],
    fighters: w.fighters.map((f) => ({
      ...f,
      input: { ...f.input },
      ammo: f.ammo.slice(),
      reload: f.reload.slice(),
    })),
    shots: w.shots.map((s) => ({ ...s })),
    assists: w.assists.map((q) => ({ ...q })),
  };
}
