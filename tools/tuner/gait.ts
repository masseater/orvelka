import { ST } from "../../src/sim/state.ts";
import { DASH, type Still, film, slip } from "./measure.ts";

export interface Gait {
  start: number;
  pace: number;
  round: number;
  stop: number;
  step: number;
  span: number;
  climb: number;
  fall: number;
  leap: number;
  bend: number;
}

const FAR = 300;
const SECOND = 60;
const TALL = 160;
const since = (f: readonly Still[], st: number): Still[] => f.slice(Math.max(0, f.findIndex((q) => q.st === st)));
const left = (f: readonly Still[], st: number): number => f.findIndex((q, i) => i > 0 && f[i - 1]!.st === st && q.st !== st);

export function gaitOf(machine: number, mode = 0): Gait {
  const scene = { mode };
  const run = since(film(machine, `6C 6 6C 6C*${SECOND * 4}`, "5", scene), ST.dash);
  const origin = run[0]!.x - run[0]!.v;
  const turned = since(film(machine, `6C 6 6C 6*22 8*${SECOND}`, "8", scene), ST.dash);
  const loose = film(machine, DASH, "5", scene);
  const step = slip(machine, false, scene);
  const up = since(film(machine, `5C*${SECOND}`, "5", scene), ST.rise);
  const down = film(machine, `5*${SECOND}`, "5", { ...scene, from: TALL });
  const leapt = film(machine, `${DASH} 5C*20`, "5", scene);
  const swung = film(machine, `${DASH} 5C*4 8C*16 8*${SECOND}`, "8", scene);
  const off = left(swung, ST.dash);
  return {
    start: run[11]!.x - origin,
    pace: (run.findIndex((q) => q.x - origin >= FAR) + 1) / SECOND,
    round: turned[30]!.v / Math.abs(turned[32]!.way - turned[31]!.way),
    stop: loose.at(-1)!.x - loose[left(loose, ST.dash) - 1]!.x,
    step: step.step,
    span: step.frames,
    climb: up[SECOND - 1]!.y,
    fall: TALL - down[SECOND - 1]!.y,
    leap: leapt.at(-1)!.x - leapt[left(leapt, ST.dash) - 1]!.x,
    bend: Math.min(180, (Math.abs(swung[Math.min(swung.length - 1, off + SECOND)]!.way - swung[off]!.way) * 180) / Math.PI),
  };
}
