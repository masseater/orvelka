import { Mesh, PerspectiveCamera, Vector3, type BufferGeometry } from "three/webgpu";
import { beforeAll, describe, expect, it } from "vite-plus/test";
import { Staging } from "#/camera/index.ts";
import type { Match } from "#/match/index.ts";
import { load } from "#/mech/index.ts";
import { bySlot, createWorld } from "#/sim/index.ts";
import { STAGES, machineIndex } from "#/tuning/index.ts";
import { raise } from "./chapter.ts";
import { SHOWCASES, campOf, costOf, opensCost } from "./showcase.ts";

const openers = SHOWCASES.filter(({ id }) => opensCost(id));
const ASPECT = 16 / 9;

beforeAll(() => Promise.all(openers.map(({ id }) => load(id))));

describe("コストの数字", () => {
  it.each(openers)(
    "$id が構える間、数字は画面の4割ほどの高さで上と左右から切れず、機体は前の2文字より右に立つ",
    ({ id, stage }) => {
      const raised: Mesh[] = [];
      const arena = {
        stand(shape: BufferGeometry): Mesh {
          raised.push(new Mesh(shape));
          return raised.at(-1)!;
        },
      };
      const machine = { machine: machineIndex(id), burst: 0 as const };
      const slot = 2 * campOf(id);
      const world = createWorld({
        stage: STAGES.findIndex((s) => s.id === stage),
        slots: [machine, null, machine, null],
        seed: 1,
      });
      raise({ view: { arena }, world } as unknown as Match, slot, String(costOf(id)));
      const [sign] = raised;
      sign!.updateMatrixWorld();
      const at = sign!.geometry.getAttribute("position");
      const face = Array.from({ length: at.count }, (_, i) =>
        new Vector3().fromBufferAttribute(at, i),
      ).filter((p) => p.y >= 0);

      const staging = new Staging(arena as never, world, [slot], { opening: "solo", ends: false });
      const camera = new PerspectiveCamera(40, ASPECT);
      const seen = (p: Vector3): Vector3 => p.clone().project(camera);
      for (let t = 0; t <= 90; t++) {
        staging.beat();
        if (t < 24 || t % 6) continue;
        const { eye, look, fov } = staging.take(0, 1, ASPECT)!;
        camera.position.copy(eye);
        camera.lookAt(look);
        Object.assign(camera, { fov });
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        const spots = face.map((p) => seen(sign!.localToWorld(p.clone())));
        const [left, right] = [Math.min, Math.max].map((f) => f(...spots.map((p) => p.x)));
        const [low, high] = [Math.min, Math.max].map((f) => f(...spots.map((p) => p.y)));
        expect(left, `${t}`).toBeGreaterThan(-1);
        expect(right, `${t}`).toBeLessThan(1);
        expect(high, `${t}`).toBeLessThan(1);
        expect((high! - low!) / 2, `${t}`).toBeGreaterThan(0.36);
        const { x, y, z } = bySlot(staging.world, slot)!;
        expect(seen(new Vector3(x, y + 10, z)).x, `${t}`).toBeGreaterThan((left! + right!) / 2);
      }
    },
  );
});
