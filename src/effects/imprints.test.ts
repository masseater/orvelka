import { expect, it } from "vite-plus/test";
import { groundAt, surfaceAt } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { meetsLedge } from "./imprints.ts";

const stage = (id: string) => STAGES.find((s) => s.id === id)!;
const meets = (id: string, x: number, z: number, r: number): boolean =>
  meetsLedge(stage(id), [x, groundAt(stage(id), x, z, 40), z], r);

it("丘の上の跡は、丘の形だけに沿わせる", () => {
  expect(surfaceAt(stage("whalefall"), 40, -100)).toBeGreaterThan(5);
  expect(meets("whalefall", 40, -100, 20)).toBe(false);
});

it("岸壁の上の跡は、岸壁の天面にも映す", () => {
  const { x, z } = stage("drydock").solids.find((s) => s.tag === "quay")!;
  expect(meets("drydock", x, z, 12)).toBe(true);
});

it("坂の上端の跡は、つながる岸壁の天面にも映し、下端の跡は坂と床だけに映す", () => {
  const ramp = stage("drydock").solids.find((s) => s.t === "ramp")!;
  if (ramp.t !== "ramp") throw new Error(ramp.t);
  expect(meets("drydock", ramp.x, ramp.z + ramp.hz - 4, 10)).toBe(true);
  expect(meets("drydock", ramp.x, ramp.z - ramp.hz + 4, 10)).toBe(false);
});
