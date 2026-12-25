import { Matrix4, Vector3, Vector4 } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { groundAt, without, type SimEvent } from "#/sim/index.ts";
import { STAGES, SYSTEM } from "#/tuning/index.ts";
import { breaks, buildBrittle, type Mosaic } from "./brittle.ts";
import { Poses } from "./poses.ts";
import { Ruins } from "./ruins.ts";

const made = STAGES.map((stage) => ({
  stage,
  brittle: buildBrittle(stage),
  bare: { ...stage, solids: stage.solids.filter((s) => !breaks(s)) },
}));
type Made = (typeof made)[number];

const CRACKED = 0.4;
const FALL = 90;
const KNEE = SYSTEM.body.height / 4;
const LONGEST = 240;
const ROW = 64 * 4 * 4;

class Show {
  private readonly of: Made;
  readonly walls: number[];
  readonly told: { loose: readonly number[]; fallen: readonly number[] }[] = [];
  private readonly poses: Poses;
  private readonly ruins: Ruins;

  constructor(of: Made) {
    this.of = of;
    const { stage, brittle } = of;
    this.walls = stage.solids.map(() => 1);
    this.poses = new Poses(brittle.chunks.map((c) => c.host));
    this.ruins = new Ruins(
      stage,
      brittle.chunks,
      this.poses,
      this.walls.map(() => new Vector4()).concat(new Vector4()),
      (loose, fallen) => this.told.push({ loose, fallen }),
    );
  }

  play(ticks: number, events: SimEvent[] = []): void {
    const { stage } = this.of;
    const open = stage.solids
      .filter((_, i) => this.walls[i]! <= 0)
      .reduce((s, solid) => without(s, solid as Parameters<typeof without>[1]), stage);
    for (let t = 0; t < ticks; t++)
      this.ruins.tick({ walls: this.walls, stage: open, events: t ? [] : events });
    this.ruins.frame(1);
  }

  poseOf(chunk: number): Matrix4 {
    const data = this.poses.map.image.data as Float32Array;
    const at = Math.floor(chunk / 64) * ROW + (chunk % 64) * 16;
    const [a, b, c] = [0, 4, 8].map((k) => data.subarray(at + k, at + k + 4)) as [
      Float32Array,
      Float32Array,
      Float32Array,
    ];
    return new Matrix4().set(
      a[0]!,
      a[1]!,
      a[2]!,
      a[3]!,
      b[0]!,
      b[1]!,
      b[2]!,
      b[3]!,
      c[0]!,
      c[1]!,
      c[2]!,
      c[3]!,
      0,
      0,
      0,
      1,
    );
  }

  get still(): boolean {
    return this.of.brittle.chunks.every((c, i) => c.turns || this.poseOf(i).equals(new Matrix4()));
  }
}

const struck = ({ stage }: Made, i: number, t: "chip" | "crumble"): SimEvent => {
  const { x, z, y0, y1 } = stage.solids[i] as Extract<
    Made["stage"]["solids"][number],
    { y0: number }
  >;
  return { t, a: i, b: 0, x: x + 3, y: y0 + (y1 - y0) * 0.5, z: z + 1, v: 90, s: "" };
};

const highest = ({ bare, brittle }: Made, show: Show): number => {
  const [at, owner] = [brittle.shape.getAttribute("position"), brittle.shape.getAttribute("aHost")];
  const [poses, p] = [brittle.chunks.map((_, i) => show.poseOf(i)), new Vector3()];
  let most = 0;
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i).applyMatrix4(poses[owner.getX(i)]!);
    most = Math.max(most, p.y - groundAt(bare, p.x, p.z, p.y + 1));
  }
  return most;
};

const hostsOf = ({ chunks }: Mosaic): Set<number> => new Set(chunks.map((c) => c.host));

describe("壊れる障害物は、崩れるときの破片を組み上げた形で立っている", () => {
  test("耐久のある物には、どれも形がある", () => {
    for (const { stage, brittle } of made) {
      const solid = stage.solids.flatMap((s, i) => ("hp" in s ? [i + 1] : []));
      expect(solid.length, stage.name).toBeGreaterThan(0);
      expect(hostsOf(brittle), stage.name).toEqual(new Set(solid));
      expect(
        brittle.plots.map((p) => p.host),
        stage.name,
      ).toEqual(solid);
    }
  });

  test("どの面も、自分の障害物の破片の1つに付いている", () => {
    for (const {
      stage,
      brittle: { shape, chunks, plots },
    } of made) {
      const [index, owner] = [shape.index!.array, shape.getAttribute("aHost").array];
      const faces = new Uint32Array(chunks.length);
      for (const { host, start, count } of plots)
        for (let i = start; i < start + count; i += 3) {
          const own = owner[index[i]!]!;
          if (
            owner[index[i + 1]!] !== own ||
            owner[index[i + 2]!] !== own ||
            chunks[own]!.host !== host
          )
            throw new Error(`${stage.name} の ${host} 番の面が、2つの破片にまたがる`);
          faces[own]!++;
        }
      expect(
        faces.every((n) => n > 0),
        stage.name,
      ).toBe(true);
      expect(
        plots.reduce((n, p) => n + p.count, 0),
        stage.name,
      ).toBe(index.length);
    }
  });

  test("機体の背より低い所は、当たる形から大きくはみ出さない", () => {
    for (const { stage, brittle } of made)
      for (const {
        host,
        at: [x, y, z],
        half,
      } of brittle.chunks) {
        const s = stage.solids[host - 1] as Extract<
          Made["stage"]["solids"][number],
          { y0: number }
        >;
        const wide = s.t === "cyl" ? s.r : Math.hypot(s.hx, s.hz);
        if (y < SYSTEM.body.height)
          expect(Math.hypot(x - s.x, z - s.z), `${stage.name} ${s.tag}`).toBeLessThan(
            wide * 1.7 + 1,
          );
        expect(y - half[1], `${stage.name} ${s.tag}`).toBeGreaterThan(s.y0 - 2);
      }
  });
});

describe("壊れる障害物の見た目は、試合の残り耐久だけに従う", () => {
  test("耐久が残るうちは立ったまま欠け、なくなると1秒半で崩れきって、機体の膝より低い瓦礫になる", () => {
    for (const m of made) {
      const show = new Show(m);
      show.play(1);
      const whole = highest(m, show);
      const solid = [...hostsOf(m.brittle)].map((h) => h - 1);
      for (const i of solid) show.walls[i] = CRACKED;
      show.play(
        LONGEST,
        solid.map((i) => struck(m, i, "chip")),
      );
      expect(show.told, m.stage.name).toEqual([]);
      expect(show.still, m.stage.name).toBe(false);
      expect(Math.abs(highest(m, show) - whole), m.stage.name).toBeLessThan(3);
      for (const i of solid) show.walls[i] = 0;
      show.play(
        1,
        solid.map((i) => struck(m, i, "crumble")),
      );
      expect(show.told.at(-1), m.stage.name).toEqual({
        loose: solid.map((i) => i + 1),
        fallen: solid.map((i) => i + 1),
      });
      show.play(FALL);
      expect(highest(m, show), m.stage.name).toBeLessThan(KNEE);
      show.play(LONGEST);
      expect(show.told.at(-1), m.stage.name).toEqual({
        loose: [],
        fallen: solid.map((i) => i + 1),
      });
      expect(highest(m, show), m.stage.name).toBeLessThan(KNEE);
    }
  }, 30000);

  test("崩れている途中で耐久が戻れば、もとどおりに立つ", () => {
    for (const m of made) {
      const show = new Show(m);
      show.play(1);
      expect(show.still).toBe(true);
      const solid = [...hostsOf(m.brittle)].map((h) => h - 1);
      for (const back of [8, 30, LONGEST]) {
        for (const i of solid) show.walls[i] = 0;
        show.play(
          back,
          solid.map((i) => struck(m, i, "crumble")),
        );
        expect(show.still, m.stage.name).toBe(false);
        for (const i of solid) show.walls[i] = 1;
        show.play(1);
        expect(show.still, m.stage.name).toBe(true);
        expect(show.told.at(-1), m.stage.name).toEqual({ loose: [], fallen: [] });
      }
    }
  }, 30000);

  test("途中から見る人には、もう壊れた物を、崩れ終えた姿で見せる", () => {
    const [m] = made as [Made];
    const show = new Show(m);
    const [first] = hostsOf(m.brittle) as unknown as [number];
    show.walls[first - 1] = 0;
    show.play(1);
    expect(show.told).toEqual([{ loose: [], fallen: [first] }]);
  });
});
