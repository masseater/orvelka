import { MACHINES, SYSTEM, type PathKind } from "../tuning.ts";
import { clearAssists, dismissAll, stepAssists } from "./assist.ts";
import { PI, TAU, clamp, cos, len2, len3, sin, wrap } from "./math.ts";
import { spinOf } from "./course.ts";
import { endAction, gainEx, setState, type Hit } from "./hit.ts";
import { NEUTRAL, readInput } from "./input.ts";
import { heed, settle, stepFighter, travel } from "./fighter.ts";
import { resolveHits } from "./resolve.ts";
import { muzzle, stepShots } from "./shots.ts";
import { groundAt, pushOut } from "./stage.ts";
import { ST, type Fighter, type World, alive, allyOf, burstReady, bySlot, emit, loadAmmo, spec, stageOf } from "./state.ts";
import { plough } from "./walls.ts";

function kill(w: World, slot: number): void {
  const f = bySlot(w, slot)!;
  const m = spec(f);
  const wasBurst = f.burstLeft > 0;
  emit(w, "kill", f, m.cost, "", f.lastHitBy);
  const by = bySlot(w, f.lastHitBy);
  if (by && by !== f) by.kills++;
  f.deaths++;
  f.burstLeft = 0;
  if (!wasBurst) gainEx(f, SYSTEM.ex.ownDeath[m.cost]!);
  const mate = allyOf(w, f);
  if (mate) gainEx(mate, SYSTEM.ex.allyDeath[m.cost]!);
  endAction(f);
  dismissAll(w, slot, "lost");
  setState(f, ST.dead, SYSTEM.react.respawnFrames);
  f.hp = 0;
  f.vx = 0; f.vy = 0; f.vz = 0;
  f.kickX = 0; f.kickZ = 0;
  f.stop = 0;
  w.gauge[f.team as 0 | 1] = Math.max(0, w.gauge[f.team as 0 | 1] - m.cost);
}

function haven(w: World, f: Fighter): [number, number] {
  const R = SYSTEM.respawn;
  const mate = allyOf(w, f);
  const foes = w.fighters.filter((o) => o.team !== f.team && alive(o));
  const helped = mate !== undefined && alive(mate);
  const anchor = helped ? mate : foes[0];
  if (!anchor) return [w.stage.spawns[f.slot]![0], w.stage.spawns[f.slot]![1]];
  const lim = w.stage.half - R.edge;
  let best = -1e9;
  let at: [number, number] = [0, 0];
  for (let k = 0; k < R.ways; k++) {
    const a = (k / R.ways) * TAU + (f.team ? PI : 0);
    const x = clamp(anchor.x + sin(a) * (helped ? R.apart : R.alone), -lim, lim);
    const z = clamp(anchor.z + cos(a) * (helped ? R.apart : R.alone), -lim, lim);
    if (groundAt(w.stage, x, z, R.height) > R.roof) continue;
    const score = foes.reduce((n, o) => Math.min(n, len2(x - o.x, z - o.z)), R.safe) - len2(x, z) * R.center;
    if (score <= best) continue;
    best = score;
    at = [x, z];
  }
  return at;
}

function respawn(w: World, slot: number): void {
  const f = bySlot(w, slot)!;
  const m = spec(f);
  const left = w.gauge[f.team as 0 | 1];
  [f.x, f.z] = haven(w, f);
  f.y = SYSTEM.respawn.height;
  f.vx = 0; f.vz = 0; f.vy = -SYSTEM.respawn.fall;
  f.hp = Math.ceil(m.hp * Math.min(1, left / m.cost) - 1e-9);
  f.boost = SYSTEM.boostMax;
  f.corr = 0; f.taken = 0; f.downValue = 0; f.yellow = 0; f.hard = 0; f.flinch = 0; f.grounded = 0; f.mode = 0; f.modeLeft = 0;
  f.fold = 0; f.skips = m.skip?.times ?? 0; f.slow = 0;
  loadAmmo(f, true);
  setState(f, ST.enter);
  emit(w, "spawn", f, left < m.cost ? 1 : 0);
}

const CROSSING: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over"]);
const ghost = (f: Fighter): boolean => !alive(f) || f.st === ST.knock || f.grip !== null || stageOf(f)?.path !== undefined;
function presses(f: Fighter, v: Fighter): boolean {
  const way = stageOf(f)?.path?.way;
  return way !== undefined && !CROSSING.has(way) && f.mark === v.slot && alive(v) && v.grip === null;
}

function separate(w: World, shoving: boolean): void {
  const r = SYSTEM.body.radius * 1.75;
  for (let a = 0; a < w.fighters.length; a++) {
    for (let b = a + 1; b < w.fighters.length; b++) {
      const p = w.fighters[a]!;
      const q = w.fighters[b]!;
      const shared = !ghost(p) && !ghost(q);
      const [one, other] = shoving ? [q, p] : [p, q];
      const [mine, theirs] = shared ? (shoving ? [0.5, 0.5] : [0, 0]) : [presses(one, other) ? 1 : 0, presses(other, one) ? 1 : 0];
      if (mine + theirs === 0 || Math.abs(p.y - q.y) > SYSTEM.body.height - 2) continue;
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const d = len2(dx, dz);
      if (d >= r) continue;
      const crossed = dx * (dx - q.vx + p.vx) + dz * (dz - q.vz + p.vz) < 0;
      const [side, deep] = crossed ? [-1, r + d] : [1, r - d];
      const nx = d > 0.01 ? (side * dx) / d : 1;
      const nz = d > 0.01 ? (side * dz) / d : 0;
      p.x -= nx * deep * mine;
      p.z -= nz * deep * mine;
      q.x += nx * deep * theirs;
      q.z += nz * deep * theirs;
    }
  }
}

function haul(w: World, v: Fighter): void {
  const by = bySlot(w, v.gripBy)!;
  if (by.st !== ST.act) {
    endAction(v);
    setState(v, ST.knock);
    v.vy = SYSTEM.react.push.softLift;
    v.grounded = 0;
    return;
  }
  const [x, y, z] = muzzle(by, v.grip!.at);
  const [dx, dy, dz] = [x - v.x, y - v.y, z - v.z];
  const whirl = spinOf(w, by);
  const most = SYSTEM.melee.path.tugMax + len3(by.vx, by.vy, by.vz) + Math.abs(whirl) * len2(v.grip!.at[0], v.grip!.at[2]);
  const k = Math.min(1, most / Math.max(0.01, len3(dx, dy, dz)));
  const at = { x: v.x + dx * k, y: v.y + dy * k, z: v.z + dz * k, vx: dx * k, vy: 0, vz: dz * k };
  const [ax, az] = [at.x, at.z];
  plough(w, at, by.slot);
  Object.assign(at, { vx: 0, vz: 0 });
  pushOut(w.stage, at);
  const back = Math.min(1, most / Math.max(0.01, len2(at.x - ax, at.z - az)));
  const [px, pz] = [(at.x - ax) * back, (at.z - az) * back];
  by.x += px;
  by.z += pz;
  if (whirl) {
    by.aimX += px;
    by.aimZ += pz;
    v.yaw = wrap(v.yaw + whirl);
  }
  const floor = groundAt(w.stage, at.x, at.z, Math.max(v.y, at.y));
  v.grounded = at.y <= floor ? 1 : 0;
  at.y = Math.max(at.y, floor);
  Object.assign(v, at);
}

export function stepWorld(w: World, inputs: readonly number[]): void {
  w.events = [];
  if (w.over) {
    w.over++;
    inputs = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
  }
  w.frame++;
  const halted = w.halt > 0;
  for (const f of w.fighters) {
    const m = MACHINES[f.machine]!;
    readInput(f.input, inputs[f.slot] ?? NEUTRAL, m.charge.shot, m.charge.melee, f.st === ST.guard || f.st === ST.guardHit, m.morph !== undefined, f.st === ST.land || f.st === ST.burst, burstReady(f), halted || f.stop > 0, halted);
  }
  if (halted) {
    for (const f of w.fighters) heed(w, f);
    if (!--w.halt) w.haltBy = -1;
    return;
  }
  const hits: Hit[] = [];
  const order = w.frame % 2 ? w.fighters : w.fighters.slice().reverse();
  const moving = order.filter((f) => stepFighter(w, f, hits));
  for (const f of moving) travel(f);
  separate(w, true);
  for (const f of w.fighters) {
    if (f.st === ST.dead) continue;
    if (f.st === ST.knock) plough(w, f, f.lastHitBy);
    pushOut(w.stage, f, f.st === ST.dash || f.st === ST.step || f.st === ST.morph || (f.st === ST.act && (f.mk !== "" || !!f.act?.glide)));
    settle(w, f);
  }
  separate(w, false);
  for (const f of w.fighters) if (f.grip) haul(w, f);
  stepAssists(w, hits);
  hits.push(...stepShots(w));
  resolveHits(w, hits);
  w.shots = w.shots.filter((s) => !s.dead);
  clearAssists(w);

  for (const f of w.fighters) {
    if (f.st !== ST.dead && f.hp <= 0) kill(w, f.slot);
    else if (f.st === ST.dead) {
      f.sf++;
      if (f.sf >= f.sd && !w.over && w.gauge[f.team as 0 | 1] > 0) respawn(w, f.slot);
    }
  }
  if (!w.over) {
    if (!w.setup.training) w.timeLeft--;
    const [ours, theirs] = w.gauge;
    if (ours <= 0 || theirs <= 0 || w.timeLeft <= 0) {
      [w.over, w.halt, w.haltBy] = [1, 0, -1];
      w.winner = ours === theirs ? 2 : ours > theirs ? 0 : 1;
      emit(w, "over", null, w.winner);
    }
  }
}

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
    for (const k of Object.keys(v)) if (k !== "spec") h = mixAny(h, (v as Record<string, unknown>)[k]);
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
    fighters: w.fighters.map((f) => ({ ...f, input: { ...f.input }, ammo: f.ammo.slice(), reload: f.reload.slice() })),
    shots: w.shots.map((s) => ({ ...s })),
    assists: w.assists.map((q) => ({ ...q })),
  };
}
