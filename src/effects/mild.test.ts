import { Group, Vector3 } from "three/webgpu";
import { expect, it } from "vite-plus/test";
import { LOOKS } from "#/stage/index.ts";
import { Lamps } from "#/stage/lamps.ts";
import { STAGES } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import { Kit } from "./kit.ts";

const field = STAGES[0]!;

const seen = (force: number): { flash: number; spark: number; fire: number; smoke: number } => {
  const kit = new Kit(new Group(), LOOKS[field.id]!, { lamps: new Lamps(), field, wet: () => 0 });
  kit.force = force;
  for (const size of [45, 2])
    kit.glows.add(GLOW.star, { at: [0, 0, 0], size, color: [1, 1, 1], life: 7 });
  kit.clouds.add({ at: [0, 0, 0], size: 9, life: 40, tint: [1, 1, 1], fire: 1.2 });
  kit.clouds.tick();
  kit.eye(1, new Vector3(0, 0, 130));
  const glows = kit.glows.mesh.geometry.getAttribute("i1");
  const puffs = kit.clouds.mesh.geometry;
  return {
    flash: glows.getW(0),
    spark: glows.getW(1),
    fire: puffs.getAttribute("i2").getZ(0),
    smoke: puffs.getAttribute("i1").getW(0),
  };
};

it("光の強さを0にすると、画面を覆う光と煙の火が弱まり、火花と煙はそのまま見える", () => {
  const [full, mild] = [seen(1), seen(0)];
  expect(mild.flash / full.flash).toBeLessThan(0.2);
  expect(mild.fire / full.fire).toBeLessThan(0.3);
  expect(mild.spark).toBeCloseTo(full.spark);
  expect(mild.smoke).toBeCloseTo(full.smoke);
});
