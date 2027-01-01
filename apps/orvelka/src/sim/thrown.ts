import { SYSTEM, rebounds, type Stage } from "#/tuning/index.ts";
import { helpless } from "./condition.ts";
import { groundAt } from "./stage.ts";
import { ST, type Fighter } from "./state.ts";

export const rouseIn = (f: Fighter): number =>
  f.state !== ST.knock || helpless(f)
    ? Infinity
    : Math.max(
        0,
        SYSTEM.react.knockLock - f.stateFrame,
        f.stateLength - f.stateFrame,
        Math.ceil(f.vy / SYSTEM.react.knockGravity),
      );

export const plunge = (f: Fighter, vy = f.vy, ahead = 0): number =>
  Math.max(
    f.stateFrame + ahead < f.stateLength && !helpless(f)
      ? -SYSTEM.react.launched.sink
      : -SYSTEM.react.knockSink,
    vy - SYSTEM.react.knockGravity,
  );

type Speed = Pick<Fighter, "vx" | "vy" | "vz">;

export function flail(f: Fighter, v: Speed = f, ahead = 0): void {
  const keep =
    f.state === ST.knock
      ? SYSTEM.drag.knock
      : f.state === ST.stun
        ? SYSTEM.drag.stun
        : SYSTEM.drag.stagger;
  v.vx *= keep;
  v.vz *= keep;
  if (f.state === ST.knock) v.vy = plunge(f, v.vy, ahead);
  else if (f.grounded) v.vy = 0;
  else
    v.vy =
      f.state === ST.stun
        ? v.vy * SYSTEM.sink.stun.keep - SYSTEM.sink.stun.gravity
        : Math.max(
            SYSTEM.sink.stagger.terminal,
            v.vy * SYSTEM.sink.stagger.keep - SYSTEM.sink.stagger.gravity,
          );
}

export function flung(
  stage: Stage,
  f: Fighter,
  frames: number,
): { x: number; y: number; z: number } {
  const v = { vx: f.vx, vy: f.vy, vz: f.vz };
  let { x, y, z } = f;
  let floor = groundAt(stage, x, z, y);
  let bounces = rebounds(f.reaction) && !f.yellowLock;
  let aloft = !f.grounded;
  let lying = f.state === ST.down;
  for (let n = 1; n <= frames - f.hitstop; n++) {
    if (lying) {
      v.vx *= SYSTEM.drag.down;
      v.vz *= SYSTEM.drag.down;
    } else flail(f, v, n);
    x += v.vx;
    z += v.vz;
    if (!aloft) continue;
    y += v.vy;
    if (v.vy > 0 || y > floor) continue;
    floor = groundAt(stage, x, z, y - v.vy);
    if (y > floor) continue;
    y = floor;
    v.vy = SYSTEM.react.bounce;
    aloft = bounces;
    lying = !bounces && f.state === ST.knock;
    bounces = false;
  }
  return { x, y, z };
}
