import { PerspectiveCamera, Vector3, type BufferGeometry, type Material } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { fit } from "#/render/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { nearby } from "./plots.ts";
import { Quilt, type Patch, type Span } from "./quilt.ts";
import { cut } from "./slabs.ts";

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
      const end = KINDS.flatMap((k) => rock.plots[k]).reduce((at, p) => {
        expect(p.start, stage.name).toBe(at);
        return at + p.count;
      }, 0);
      expect(end, stage.name).toBe(rock.shape.index!.count);
      expect(rock.near.drawRange, stage.name).toEqual({
        start: 0,
        count: rock.plots.low[0]!.start,
      });
    }
  });

  test("透かす物の面は、続いたまま1つの区画に収まる", () => {
    for (const { stage, rock } of made) {
      const index = rock.shape.index!.array;
      const owner = rock.shape.getAttribute("aHost").array;
      for (const { host, start, count } of rock.hosts) {
        for (let i = start; i < start + count; i++)
          if (owner[index[i]!] !== host)
            throw new Error(`${stage.name} の ${host} 番に、別の物の面が混ざる`);
        expect(
          rock.plots.near.some((p) => p.start <= start && start + count <= p.start + p.count),
          `${stage.name} ${host}`,
        ).toBe(true);
      }
    }
  });

  test("粗い形は、面の数を7割より少なくしても、面の広さはほとんど変わらない", () => {
    for (const { stage, rock } of made) {
      const facesOf = (plots: readonly Span[]): number => plots.reduce((n, p) => n + p.count, 0);
      expect(facesOf(rock.plots.low), stage.name).toBeLessThan(facesOf(rock.plots.near) * 0.7);
      rock.plots.near.forEach((p, i) => {
        const kept = areaOf(rock.shape, rock.plots.low[i]!) / areaOf(rock.shape, p);
        expect(kept, `${stage.name} の区画 ${i}`).toBeGreaterThan(0.85);
        expect(kept, `${stage.name} の区画 ${i}`).toBeLessThan(1.05);
      });
    }
  });

  test("どの区画も細かい形か粗い形の片方だけを、近い順に出し、描く細かさが下がるほど粗い形を増やす", () => {
    const { rock } = made[0]!;
    const pick = nearby(rock.plots);
    const camera = new PerspectiveCamera(56, 16 / 9, 0.6, 5200);
    camera.position.set(0, 20, 0);
    camera.updateMatrixWorld();
    const [fine, rough] = [rock.plots.near, rock.plots.low].map(
      (plots) => new Set(plots.map((p) => p.start)),
    );
    const near = [1440, 1080, 540].map((tall) => {
      fit(camera, tall);
      const shown = pick(camera);
      const away = shown.map(
        ({ ball }) => ball.center.distanceTo(camera.position) - ball.radius / 2,
      );
      expect(away).toEqual(away.toSorted((a, b) => a - b));
      expect(new Set(shown.map((p) => p.ball.center.toArray().join())).size).toBe(shown.length);
      expect(shown).toHaveLength(rock.plots.near.length + rock.plots.far.length);
      expect(shown.filter((p) => rough!.has(p.start)).length).toBeGreaterThan(0);
      return shown.filter((p) => fine!.has(p.start)).length;
    });
    expect(near[0]).toBeGreaterThan(near[1]!);
    expect(near[1]).toBeGreaterThan(near[2]!);
    expect(near[2]).toBeGreaterThan(0);
  });

  test("カメラに映る区画だけを描き、何も映らなくても1枚は描いて、絵の準備を試合の前に済ませる", () => {
    const { rock } = made[0]!;
    let list: readonly Patch[] = [];
    const quilt = new Quilt(
      rock.shape,
      {} as Material,
      rock.plots.near.length + rock.plots.far.length,
      (camera) => (list = nearby(rock.plots)(camera)),
    );
    const camera = new PerspectiveCamera(56, 16 / 9, 0.6, 5200);
    const drawn = (): number[] => {
      camera.updateMatrixWorld();
      quilt.onBeforeRender(null, null, camera);
      expect(quilt._multiDrawCount).toBe(quilt._mergedDrawCount);
      return Array.from(
        quilt._mergedDrawStarts.subarray(0, quilt._mergedDrawCount),
        (at) => at / quilt._multiDrawBytesPerElement,
      );
    };
    camera.position.set(0, 20, 0);
    const ahead = drawn();
    camera.rotation.y = Math.PI;
    const behind = drawn();
    expect(ahead.length).toBeLessThan(list.length);
    expect(new Set([...ahead, ...behind]).size).toBeGreaterThan(
      Math.max(ahead.length, behind.length),
    );
    camera.position.y = 4000;
    camera.rotation.set(Math.PI / 2, 0, 0);
    expect(drawn()).toEqual([0]);
    expect(quilt._mergedDrawCounts[0]).toBe(3);
  });
});
