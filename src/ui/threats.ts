import { lockState } from "../sim/shots.ts";
import { ST, type Fighter, type World, aimedAt, alive } from "../sim/state.ts";
import { swarms } from "../tuning.ts";
import type { Mark } from "./marks.ts";
import { ALERT, GOLD } from "./palette.ts";

export interface Threat {
  kind: Mark | "lock";
  x: number;
  z: number;
  y: number;
  near: number;
  key: string;
  by: number;
  wait?: true;
}

const CLOSE = 95;
const RANK = ["melee", "laser", "missile", "shot", "mine", "lock"];

export const hueOf = (t: Threat): string => (t.wait || t.kind === "lock" ? GOLD : ALERT);
const weigh = (t: Threat): number => (t.wait ? RANK.length - 1.5 : RANK.indexOf(t.kind));
export const worst = (list: readonly Threat[]): Threat[] => list.toSorted((a, z) => weigh(a) - weigh(z) || z.near - a.near);

export function threatsTo(w: World, me: Fighter): Threat[] {
  const out: Threat[] = [];
  if (!alive(me)) return out;
  for (const s of w.shots) {
    if (s.team === me.team || s.spec.kind === "wall" || s.spec.kind === "drone") continue;
    const d = Math.hypot(s.x - me.x, s.y - me.y, s.z - me.z);
    if (s.spec.kind === "mine") {
      if (d < 26) out.push({ kind: "mine", x: s.x, y: s.y, z: s.z, near: 1 - d / 40, key: `m${s.id}`, by: -1 });
      continue;
    }
    if (s.spec.kind === "laser") {
      if (s.target === me.slot) out.push({ kind: "laser", x: s.x, y: s.y, z: s.z, near: 0.9, key: `l${s.id}`, by: s.owner });
      continue;
    }
    if (s.target !== me.slot) continue;
    const closing = (me.x - s.x) * s.vx + (me.z - s.z) * s.vz;
    if (closing <= 0) continue;
    out.push({ kind: swarms(s.spec) ? "missile" : "shot", x: s.x, y: s.y, z: s.z, near: Math.max(0, 1 - d / 190), key: `s${s.owner}${s.source}`, by: s.owner });
  }
  for (const q of w.assists) {
    if (q.team === me.team || q.target !== me.slot || q.state !== "work" || q.spec.style !== "rush") continue;
    const d = Math.hypot(q.x - me.x, q.y - me.y, q.z - me.z);
    if (d < CLOSE) out.push({ kind: "melee", x: q.x, y: q.y, z: q.z, near: 1 - d / 120, key: `a${q.id}`, by: -1 });
  }
  for (const f of w.fighters) {
    if (f.team === me.team || !alive(f) || aimedAt(f) !== me.slot) continue;
    const d = Math.hypot(f.x - me.x, f.y - me.y, f.z - me.z);
    const rushing = f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee" || f.act?.blow);
    if (rushing && d < CLOSE) out.push({ kind: "melee", x: f.x, y: f.y, z: f.z, near: 1 - d / 120, key: `b${f.slot}`, by: f.slot });
    else if (f.st === ST.act && f.act && f.act.weapon === "shot" && f.af < f.act.start && f.act.start >= 20) out.push({ kind: "laser", x: f.x, y: f.y, z: f.z, near: 0.6, key: `c${f.slot}`, by: f.slot, wait: true });
    else if (lockState(w, f).red) out.push({ kind: "lock", x: f.x, y: f.y, z: f.z, near: 0, key: `k${f.slot}`, by: f.slot });
  }
  return out;
}
