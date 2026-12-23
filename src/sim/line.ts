import { SYSTEM } from "../tuning.ts";
import { applyHit, dismiss, endAction, gainEx, setState } from "./hit.ts";
import { BTN } from "./input.ts";
import { clamp, len2, len3 } from "./math.ts";
import { segmentHit } from "./stage.ts";
import { ST, type Fighter, type Line, type World, alive, allyOf, bySlot, emit, isReacting } from "./state.ts";

const L = SYSTEM.line;
const C = SYSTEM.body.center;

export const savable = (f: Fighter): boolean =>
  (f.st === ST.land && f.sd - f.sf > 3) || (!f.grounded && f.vy < 0 && f.boost < SYSTEM.boostMax * L.lowBoost && (f.st === ST.fall || f.st === ST.dashEnd || f.st === ST.stepEnd));

const steady = (f: Fighter): boolean => alive(f) && !isReacting(f) && f.st !== ST.burst;

export function lineSpan(w: World, team: number): { a: Fighter; b: Fighter; d: number } | null {
  const pair = w.fighters.filter((f) => f.team === team);
  const [a, b] = pair;
  if (!a || !b || !alive(a) || !alive(b)) return null;
  return { a, b, d: len3(a.x - b.x, a.y - b.y, a.z - b.z) };
}

export function canHaul(w: World, f: Fighter): boolean {
  const m = allyOf(w, f);
  const k = w.lines[f.team as 0 | 1];
  if (!m || w.setup.noLine || k.cool > 0 || k.haul >= 0 || !alive(m) || !steady(f) || f.st === ST.land || f.st === ST.haul || f.stop > 0) return false;
  return f.boost >= L.haulCost && savable(m) && len3(m.x - f.x, m.y - f.y, m.z - f.z) <= L.reach;
}

function rest(k: Line, frames: number): void {
  k.cool = frames;
  k.coolMax = frames;
  k.haul = -1;
  k.by = -1;
  k.taut = 0;
}

function haul(w: World, f: Fighter, m: Fighter, k: Line): void {
  k.haul = m.slot;
  k.by = f.slot;
  k.taut = 0;
  f.boost = Math.max(0, f.boost - L.haulCost);
  f.saves++;
  m.boost = Math.min(SYSTEM.boostMax, m.boost + L.haulGive);
  m.airborneOver = 0;
  const dx = f.x - m.x;
  const dz = f.z - m.z;
  const d = Math.max(1, len2(dx, dz));
  const pull = clamp(d - 16, 0, L.haulPull) / L.haulFrames;
  endAction(m);
  setState(m, ST.haul, L.haulFrames);
  m.vx = (dx / d) * pull * 1.5;
  m.vz = (dz / d) * pull * 1.5;
  m.vy = L.haulLift;
  m.grounded = 0;
  gainEx(f, L.haulEx);
  emit(w, "haul", f, 0, "", m.slot);
}

function crossed(w: World, a: Fighter, b: Fighter, team: number): { x: number; y: number; z: number; slot: number } | null {
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const l2 = Math.max(1, ux * ux + uy * uy + uz * uz);
  const edge = L.ends / Math.sqrt(l2);
  for (const s of w.shots) {
    if (s.team === team || s.spec.kind === "fog" || s.spec.kind === "wall" || s.spec.kind === "drone" || s.spec.kind === "mine") continue;
    const n = s.spec.kind === "laser" ? 24 : 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = s.spec.kind === "laser" ? s.x + s.vx * s.length * t : s.px + (s.x - s.px) * t;
      const y = s.spec.kind === "laser" ? s.y + s.vy * s.length * t : s.py + (s.y - s.py) * t;
      const z = s.spec.kind === "laser" ? s.z + s.vz * s.length * t : s.pz + (s.z - s.pz) * t;
      const k = ((x - a.x) * ux + (y - a.y - C) * uy + (z - a.z) * uz) / l2;
      if (k < edge || k > 1 - edge) continue;
      if (len3(x - a.x - ux * k, y - a.y - C - uy * k, z - a.z - uz * k) < L.cutRadius + s.spec.radius) return { x, y, z, slot: s.owner };
    }
  }
  return null;
}

function trip(w: World, a: Fighter, b: Fighter, by: Fighter, k: Line): void {
  const ux = b.x - a.x;
  const uz = b.z - a.z;
  const l = Math.max(1, len2(ux, uz));
  const edge = L.ends / l;
  if (edge > 0.45) return;
  const crosses = (v: { x: number; y: number; z: number }): boolean => {
    const t = ((v.x - a.x) * ux + (v.z - a.z) * uz) / (l * l);
    return t >= edge && t <= 1 - edge && len2(v.x - a.x - ux * t, v.z - a.z - uz * t) <= L.tripRadius && Math.abs(a.y + (b.y - a.y) * t - v.y) <= L.tripHeight;
  };
  for (const q of w.assists) if (q.team !== by.team && q.spec.style === "rush" && q.state === "work" && crosses(q)) dismiss(w, q, "broken");
  for (const v of w.fighters) {
    if (v.team === by.team || !alive(v) || v.inv > 0 || v.yellow || isReacting(v) || v.st === ST.step || v.st === ST.haul || !crosses(v)) continue;
    const nx = v.vx || -uz / l;
    const nz = v.vz || ux / l;
    const n = Math.max(0.01, len2(nx, nz));
    const at = { x: v.x, y: v.y + C, z: v.z };
    const r = applyHit(w, {
      victim: v, attacker: by, dmg: L.tripDamage, corr: 0.05, down: 0.3, hit: "stagger", flinch: 1, fromX: v.x + nx, fromZ: v.z + nz, dirX: -nx / n, dirZ: -nz / n, push: 0.3, lift: 0,
      melee: false, rate: 1, heavy: false, remote: false, source: "line.trip", ...at,
    });
    if (r === "miss") continue;
    if (r === "hit") {
      v.vx *= 0.2;
      v.vz *= 0.2;
      by.trips++;
      emit(w, "trip", by, 0, "", v.slot, at);
    }
    rest(k, L.cool);
    return;
  }
}

export function stepLines(w: World): void {
  if (w.setup.noLine) return;
  for (const team of [0, 1] as const) {
    const k = w.lines[team];
    if (k.cool > 0 && --k.cool === 0) emit(w, "lineReady", lineSpan(w, team)?.a ?? null);
    const span = lineSpan(w, team);
    if (!span) {
      if (k.haul >= 0 || k.taut) rest(k, L.cool);
      continue;
    }
    const { a, b, d } = span;
    if (k.haul >= 0) {
      const m = bySlot(w, k.haul)!;
      const by = bySlot(w, k.by)!;
      if (m.st !== ST.haul) {
        rest(k, L.cool);
        continue;
      }
      const cut = m.sf > 1 ? crossed(w, a, b, team) : null;
      if (cut || isReacting(by)) {
        m.boost = 0;
        setState(m, ST.fall);
        m.vy = Math.min(m.vy, -0.4);
        const foe = cut ? bySlot(w, cut.slot) : undefined;
        if (foe) foe.cuts++;
        rest(k, L.coolCut);
        emit(w, "snap", m, 0, "", foe?.slot ?? -1, cut ?? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + C, z: (a.z + b.z) / 2 });
      }
      continue;
    }
    if (k.cool > 0) continue;
    const puller = [a, b].find((f) => f.input.lineAge <= SYSTEM.input.buffer && canHaul(w, f));
    if (puller) {
      puller.input.lineAge = 99;
      haul(w, puller, allyOf(w, puller)!, k);
      continue;
    }
    const holds = (f: Fighter): boolean => (f.input.btn & BTN.line) !== 0 && f.input.lineAge >= L.hold && steady(f) && f.st !== ST.land && f.boost > 0;
    const by = k.by >= 0 ? bySlot(w, k.by)! : [a, b].find(holds);
    if (!by) continue;
    const mate = by === a ? b : a;
    const open = holds(by) && steady(mate) && d <= L.reach && d >= L.shortest && segmentHit(w.stage, a.x, a.y + C, a.z, b.x, b.y + C, b.z) < 0;
    if (!open) {
      if (k.taut) rest(k, L.coolDrop + k.taut * 2);
      k.by = -1;
      k.taut = 0;
      continue;
    }
    if (!k.taut) emit(w, "taut", by, 0, "", mate.slot);
    k.by = by.slot;
    k.taut++;
    by.boost = Math.max(0, by.boost - L.tautDrain);
    if (k.taut > L.warn) trip(w, a, b, by, k);
    if (k.taut >= L.tautMax) rest(k, L.cool);
  }
}
