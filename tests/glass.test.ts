import { type Material, Vector3, Vector4 } from "three/webgpu";
import { describe, expect, test } from "vitest";
import { STAGES } from "../src/sim/stage.ts";
import { Glass, hostsOf } from "../src/view/glass.ts";
import { buildStage } from "../src/view/stagebuild.ts";

const plain = {} as Material;
const made = STAGES.map((stage) => ({ stage, ...buildStage(stage) }));
const [saltpan, drydock] = made as [(typeof made)[number], (typeof made)[number]];

const open = ({ stage, near, hosts }: (typeof made)[number]): { glass: Glass; state: Vector4[]; of: (tag: string) => number } => {
  const state = Array.from({ length: stage.solids.length + 1 }, () => new Vector4());
  const owner = hostsOf(stage);
  return { glass: new Glass(stage, near, hosts, plain, state), state, of: (tag) => owner[stage.solids.findIndex((s) => s.tag === tag)]! };
};
const run = (glass: Glass, n: number, eye: Vector3, at: Vector3 | null): void => {
  for (let k = 0; k < n; k++) glass.tick(0, eye, at);
  glass.show(0, eye, at);
};

describe("自機の前の物を、薄いガラスのように透かす", () => {
  test("ガラスになる面は、どれも自分の障害物の面だけを、重なりなく受け持つ", () => {
    for (const { stage, near, hosts } of made) {
      const index = near.index!.array;
      const owner = near.getAttribute("aHost").array;
      const solid = hostsOf(stage).filter((h) => h);
      expect(new Set(hosts.map((h) => h.host)), stage.name).toEqual(new Set(solid));
      let last = 0;
      for (const { host, start, count } of hosts) {
        expect(start).toBeGreaterThanOrEqual(last);
        expect(count % 3).toBe(0);
        last = start + count;
        for (let i = start; i < last; i++) if (owner[index[i]!] !== host) throw new Error(`${stage.name} の ${host} 番に、別の物の面が混ざる`);
      }
      expect(last).toBeLessThanOrEqual(index.length);
    }
  });

  test("柱がカメラと自機の間に入ると薄れ、外れるとしばらくして戻る", () => {
    const { glass, state, of } = open(saltpan);
    const k = of("saltstack");
    const at = new Vector3(-140, 0, 0);
    run(glass, 1, new Vector3(-190, 14, 0), at);
    expect(state[k]!.x).toBeGreaterThan(0);
    run(glass, 8, new Vector3(-190, 14, 0), at);
    expect(state[k]!.x).toBe(1);
    run(glass, 6, new Vector3(-110, 14, 0), at);
    expect(state[k]!.x).toBe(1);
    run(glass, 40, new Vector3(-110, 14, 0), at);
    expect(state[k]!.x).toBe(0);
  });

  test("カメラが物の中に入っても薄れ、離れた物はそのまま残る", () => {
    const { glass, state, of } = open(saltpan);
    run(glass, 10, new Vector3(-98, 12, 104), new Vector3(-70, 0, 104));
    expect(state[of("hull")]!.x).toBe(1);
    expect(state.filter((s) => s.x > 0)).toHaveLength(1);
  });

  test("岸壁と大きな船は、自機のまわりだけを透かす", () => {
    const a = open(saltpan);
    const b = open(drydock);
    expect(a.state[a.of("ship.stern")]!.y).toBe(1);
    expect(a.state[a.of("hull")]!.y).toBe(0);
    expect(b.state[b.of("quay")]!.y).toBe(1);
    expect(b.state[b.of("container")]!.y).toBe(0);
  });

  test("演出のカメラでは何も透かさず、板も描かない", () => {
    const { glass, state } = open(saltpan);
    const eye = new Vector3(-190, 14, 0);
    run(glass, 10, eye, new Vector3(-140, 0, 0));
    expect(glass.meshes.some((m) => m.visible)).toBe(true);
    run(glass, 1, eye, null);
    expect(state.every((s) => s.x === 0)).toBe(true);
    expect(glass.meshes.some((m) => m.visible)).toBe(false);
  });
});
