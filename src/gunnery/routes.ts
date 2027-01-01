import { ST, setState, type Fighter } from "#/sim/index.ts";

export const FAR = 70;
const HIGH = 90;
const RUSH = 4;
const NEAR = 40;

type Spot = readonly [x: number, y: number, z: number];
type Path = (n: number) => Spot;
interface Route {
  path: Path;
  high?: true;
}

const to =
  (x: number, y: number, z: number): Path =>
  (n) => {
    const k = Math.min(1, (n * RUSH) / Math.hypot(x, y, z - FAR));
    return [x * k, y * k, FAR + (z - FAR) * k];
  };
const round =
  (side: number): Path =>
  (n) => {
    const a = Math.min(Math.PI, (n * RUSH) / NEAR);
    const far = (FAR - NEAR) * Math.max(0, 1 - n / 8);
    return [side * Math.sin(a) * NEAR, 0, Math.cos(a) * NEAR + far];
  };

export const ROUTES = {
  止まる: { path: () => [0, 0, FAR] },
  浮いて止まる: { path: () => [0, HIGH, FAR], high: true },
  右: { path: (n) => [-n * RUSH, 0, FAR] },
  左: { path: (n) => [n * RUSH, 0, FAR] },
  真上: { path: to(0, 70, 4) },
  真下: { path: to(0, 0, 4), high: true },
  背後: { path: to(6, 0, -FAR) },
  背後左: { path: round(1) },
  背後右: { path: round(-1) },
} satisfies Record<string, Route>;
export type RouteName = keyof typeof ROUTES;

export function lift(f: Fighter): void {
  if (f.grounded) setState(f, ST.fall);
  Object.assign(f, { y: HIGH, vy: 0, grounded: 0 });
}

export function hover(me: Fighter, name: RouteName): void {
  if ("high" in ROUTES[name]) lift(me);
}

export function flee(foe: Fighter, name: RouteName, n: number, step: () => void): void {
  const { path } = ROUTES[name];
  const [[x0, y0, z0], [x, y, z]] = [path(Math.max(0, n - 1)), path(n)];
  Object.assign(foe, { state: ST.fall, stateFrame: 1, grounded: 0, hitstop: 0, action: null });
  Object.assign(foe, { x: x0, y: y0, z: z0, vx: x - x0, vy: y - y0, vz: z - z0 });
  step();
  Object.assign(foe, { x, y, z });
}
