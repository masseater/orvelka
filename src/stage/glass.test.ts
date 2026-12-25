import { Vector3, Vector4, type Material } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { STAGES } from "#/tuning/index.ts";
import { buildBrittle } from "./brittle.ts";
import { Glass, KEEPS, hostsOf } from "./glass.ts";
import { buildStage } from "./scenery.ts";

const plain = {} as Material;
const made = STAGES.map((stage) => ({
  stage,
  whole: buildStage(stage),
  brittle: buildBrittle(stage),
}));
const [saltpan, drydock, whalefall] = made as [
  (typeof made)[number],
  (typeof made)[number],
  (typeof made)[number],
];
const keeps = (state: Vector4, kept: number): boolean => Math.floor(state.y / kept) % 2 === 1;

const open = ({
  stage,
  whole,
  brittle,
}: (typeof made)[number]): { glass: Glass; state: Vector4[]; of: (tag: string) => number } => {
  const state = Array.from({ length: stage.solids.length + 1 }, () => new Vector4());
  const owner = hostsOf(stage);
  const glass = new Glass(
    stage,
    [
      { shape: whole.near, hosts: whole.hosts, material: plain },
      { shape: brittle.shape, hosts: brittle.hosts, material: plain },
    ],
    state,
  );
  return { glass, state, of: (tag) => owner[stage.solids.findIndex((s) => s.tag === tag)]! };
};
const run = (glass: Glass, n: number, eye: Vector3, at: Vector3 | null): void => {
  for (let k = 0; k < n; k++) glass.tick(0, eye, at);
  glass.show(0, eye, at);
};

describe("自機の前の物を、薄いガラスのように透かす", () => {
  test("ガラスになる面は、どれも自分の障害物の面だけを、重なりなく受け持つ", () => {
    for (const { stage, whole, brittle } of made) {
      const hosts = [...whole.hosts, ...brittle.hosts].map((h) => h.host);
      expect(
        hosts.toSorted((a, b) => a - b),
        stage.name,
      ).toEqual([...new Set(hostsOf(stage).filter((h) => h))].toSorted((a, b) => a - b));
      for (const { shape, spans, hostAt } of [
        { shape: whole.near, spans: whole.hosts, hostAt: (own: number) => own },
        {
          shape: brittle.shape,
          spans: brittle.hosts,
          hostAt: (own: number) => brittle.chunks[own]!.host,
        },
      ]) {
        const index = shape.index!.array;
        const owner = shape.getAttribute("aHost").array;
        let last = 0;
        for (const { host, start, count } of spans) {
          expect(start).toBeGreaterThanOrEqual(last);
          expect(count % 3).toBe(0);
          last = start + count;
          for (let i = start; i < last; i++)
            if (hostAt(owner[index[i]!]!) !== host)
              throw new Error(`${stage.name} の ${host} 番に、別の物の面が混ざる`);
        }
        expect(last).toBeLessThanOrEqual(index.length);
      }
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
    expect(keeps(a.state[a.of("ship.stern")]!, KEEPS.vast)).toBe(true);
    expect(keeps(a.state[a.of("hull")]!, KEEPS.vast)).toBe(false);
    expect(keeps(b.state[b.of("quay")]!, KEEPS.vast)).toBe(true);
    expect(keeps(b.state[b.of("container")]!, KEEPS.vast)).toBe(false);
  });

  test("船、クレーン、肋骨は、向きを確かめる目印として霞に沈ませない", () => {
    const [a, b, c] = [open(saltpan), open(drydock), open(whalefall)];
    const seen = ({ state, of }: ReturnType<typeof open>, tag: string): boolean =>
      keeps(state[of(tag)]!, KEEPS.landmark);
    expect([seen(a, "ship.stern"), seen(a, "ship.bow"), seen(b, "gantry"), seen(c, "rib")]).toEqual(
      [true, true, true, true],
    );
    expect([seen(a, "saltstack"), seen(b, "quay"), seen(b, "container")]).toEqual([
      false,
      false,
      false,
    ]);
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
