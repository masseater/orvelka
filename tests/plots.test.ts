import { type BufferGeometry, type Material, type Mesh, PerspectiveCamera, Vector3 } from "three/webgpu";
import { describe, expect, test } from "vitest";
import { STAGES } from "../src/sim/stage.ts";
import { fit } from "../src/view/density.ts";
import type { Span } from "../src/view/glass.ts";
import { Plots } from "../src/view/plots.ts";
import { cut } from "../src/view/slabs.ts";

const made = STAGES.map((stage) => ({ stage, rock: cut(stage) }));
const KINDS = ["near", "low", "far"] as const;

const areaOf = (g: BufferGeometry, { start, count }: Span): number => {
  const at = g.getAttribute("position");
  const index = g.index!.array;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let sum = 0;
  for (let i = start; i < start + count; i += 3) {
    a.fromBufferAttribute(at, index[i]!);
    b.fromBufferAttribute(at, index[i + 1]!).sub(a);
    c.fromBufferAttribute(at, index[i + 2]!).sub(a);
    sum += b.cross(c).length() / 2;
  }
  return sum;
};

describe("ステージを区画に分け、遠い区画は粗い形で描く", () => {
  test("どの面も、ちょうど1つの区画が受け持つ", () => {
    for (const { stage, rock } of made) {
      for (const k of KINDS) {
        const end = rock.plots[k].reduce((at, p) => {
          expect(p.start, `${stage.name} ${k}`).toBe(at);
          return at + p.count;
        }, 0);
        expect(end, `${stage.name} ${k}`).toBe(rock[k].index!.count);
      }
    }
  });

  test("透かす物の面は、続いたまま1つの区画に収まる", () => {
    for (const { stage, rock } of made) {
      const index = rock.near.index!.array;
      const owner = rock.near.getAttribute("aHost").array;
      for (const { host, start, count } of rock.hosts) {
        for (let i = start; i < start + count; i++) if (owner[index[i]!] !== host) throw new Error(`${stage.name} の ${host} 番に、別の物の面が混ざる`);
        expect(rock.plots.near.some((p) => p.start <= start && start + count <= p.start + p.count), `${stage.name} ${host}`).toBe(true);
      }
    }
  });

  test("粗い形は、面の数を7割より少なくしても、面の広さはほとんど変わらない", () => {
    for (const { stage, rock } of made) {
      expect(rock.low.index!.count, stage.name).toBeLessThan(rock.near.index!.count * 0.7);
      rock.plots.near.forEach((p, i) => {
        const kept = areaOf(rock.low, rock.plots.low[i]!) / areaOf(rock.near, p);
        expect(kept, `${stage.name} の区画 ${i}`).toBeGreaterThan(0.85);
        expect(kept, `${stage.name} の区画 ${i}`).toBeLessThan(1.05);
      });
    }
  });

  test("どの区画も細かい形か粗い形の片方だけを出し、描く細かさが下がるほど粗い形を増やす", () => {
    const { rock } = made[0]!;
    const plots = new Plots(rock, {} as Material);
    const shown = (g: BufferGeometry): number => plots.children.filter((m) => m.visible && (m as Mesh).geometry.index === g.index).length;
    const camera = new PerspectiveCamera(56, 16 / 9, 0.6, 5200);
    camera.position.set(0, 20, 0);
    camera.updateMatrixWorld();
    const near = [1440, 1080, 540].map((tall) => {
      fit(camera, tall);
      plots.update(camera);
      expect(shown(rock.near) + shown(rock.low)).toBe(rock.plots.near.length);
      return shown(rock.near);
    });
    expect(near[0]).toBeGreaterThan(near[1]!);
    expect(near[1]).toBeGreaterThan(near[2]!);
    expect(near[2]).toBeGreaterThan(0);
  });
});
