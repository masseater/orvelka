import { atan2, cos, len2, sin, wrap } from "#/math.ts";
import { alive } from "#/sim/condition.ts";
import { spinOf } from "#/sim/path/index.ts";
import type { Fighter, Pose, World } from "#/sim/state.ts";
import { SYSTEM, type MeleeStage } from "#/tuning/index.ts";
import { hurtAssist, hurtShot } from "./broken.ts";
import type { Hit } from "./hit.ts";

export function swingHit(
  w: World,
  o: Pose,
  by: Fighter,
  s: MeleeStage,
  hits: Hit[],
  source: string,
  rate: number,
  scale = 1,
  remote = false,
): number {
  let n = 0;
  const reach = s.reach * scale;
  const whirl = remote ? 0 : spinOf(w, by);
  const inside = (x: number, y: number, z: number, pad: number): number => {
    const d = len2(x - o.x, z - o.z);
    if (d > reach + pad || Math.abs(y - o.y) > SYSTEM.melee.bladeTall) return -1;
    return d > 4 && Math.abs(wrap(atan2(x - o.x, z - o.z) - o.yaw)) > s.arc ? -1 : d;
  };
  for (const v of w.fighters) {
    if (v.team === by.team || !alive(v) || v.invincibleLeft > 0 || v.yellowLock) continue;
    const d = inside(v.x, v.y, v.z, 0);
    if (d < 0) continue;
    const nx = d > 0.1 ? (v.x - o.x) / d : sin(o.yaw);
    const nz = d > 0.1 ? (v.z - o.z) / d : cos(o.yaw);
    n++;
    const swept = s.grip !== undefined && v.slot !== by.moveTarget;
    const [ax, az] = whirl && v.grippedBy === by.slot ? [sin(o.yaw), cos(o.yaw)] : [nx, nz];
    const [dirX, dirZ] = whirl > 0 ? [az, -ax] : whirl < 0 ? [-az, ax] : [nx, nz];
    hits.push({
      victim: v,
      attacker: by,
      dmg: s.dmg,
      corr: s.corr,
      down: s.down,
      hit: swept ? "knock" : s.hit,
      stop: s.stop,
      freeze: s.freeze,
      grip: s.grip,
      fells: s.fells,
      flinch: 1,
      slow: 0,
      fromX: o.x,
      fromZ: o.z,
      above: false,
      dirX,
      dirZ,
      push: swept ? SYSTEM.melee.swept.push : s.launch[0],
      lift: swept ? SYSTEM.melee.swept.lift : s.launch[1],
      melee: true,
      rate,
      remote,
      source,
      shot: 0,
      x: o.x + ax * Math.max(3, d - 2),
      y: o.y + 11,
      z: o.z + az * Math.max(3, d - 2),
    });
  }
  for (const q of w.assists)
    if (q.team !== by.team && q.state === "work" && inside(q.x, q.y, q.z, 0) >= 0)
      hurtAssist(w, q, s.dmg);
  for (const q of w.shots)
    if (
      q.team !== by.team &&
      q.hp > 0 &&
      q.spec.kind === "drone" &&
      inside(q.x, q.y - 9, q.z, q.spec.radius) >= 0
    )
      hurtShot(w, q, s.dmg);
  return n;
}
