import { BufferAttribute, BufferGeometry } from "three/webgpu";
import {
  MAT,
  REEF,
  bolts,
  coatsOf,
  hull,
  lathe,
  loft,
  merge,
  rod,
  shipOf,
  slab,
  tube,
  type Poly,
} from "#/mech/index.ts";
import { hillHeight, surfaceAt } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { aged, skull, strew, vertebra } from "./carcass.ts";
import { dress } from "./dressing.ts";
import { hostsOf } from "./glass.ts";
import { rib } from "./growth.ts";
import { hulk, shed } from "./hulk.ts";
import { LOOKS } from "./looks.ts";
import {
  accent,
  crib,
  frame,
  gantry,
  main,
  mark,
  reseed,
  rnd,
  second,
  span,
  steel,
  trim,
} from "./props.ts";
import { quay, wedge } from "./quay.ts";
import type { Span } from "./quilt.ts";
import { roomAt } from "./site.ts";
import { StageBuilder } from "./stage-builder.ts";
import { wreck } from "./wrecks.ts";

function drift(b: StageBuilder, stage: Stage, s: Solid, tall: number): void {
  if (s.t === "hill" || s.t === "ramp") return;
  const n = 44;
  const own = s.x * 0.37 + s.z * 0.71;
  const narrow = s.t === "cyl" ? s.r : Math.min(s.hx, s.hz);
  const edge = (u: number, grow: number): V2 => {
    const c = Math.cos(u);
    const q = Math.sin(u);
    if (s.t === "cyl") return [c * (s.r + grow), q * (s.r + grow)];
    const k = 1 / Math.max(Math.abs(c) / s.hx, Math.abs(q) / s.hz);
    const l = Math.hypot(c * k, q * k);
    return [c * k * (1 + grow / l), q * k * (1 + grow / l)];
  };
  const yaw = s.t === "box" ? s.yaw : 0;
  const ring = (grow: (i: number) => number, lift: (i: number) => number): V3[] =>
    Array.from({ length: n }, (_, i): V3 => {
      const [x, z] = edge((-i / n) * Math.PI * 2, grow(i));
      const wx = s.x + x * Math.cos(yaw) + z * Math.sin(yaw);
      const wz = s.z - x * Math.sin(yaw) + z * Math.cos(yaw);
      return [x, surfaceAt(stage, wx, wz) + lift(i), z];
    });
  const rough = Math.min(1, narrow / 9);
  const heap = (i: number): number => {
    const u = (i / n) * Math.PI * 2;
    return Math.max(
      0.12,
      0.42 +
        0.4 * Math.sin(u * 2 + own) +
        rough * (0.28 * Math.sin(u * 5 + own * 2.3) + 0.12 * Math.sin(u * 11 + own)),
    );
  };
  const p = loft(
    [
      ring(
        (i) => 1.6 + heap(i) * tall * 2.6,
        () => -0.35,
      ),
      ring(
        (i) => 0.8 + heap(i) * tall * 1.2,
        (i) => heap(i) * tall * 0.34,
      ),
      ring(
        (i) => 0.2 + heap(i) * tall * 0.4,
        (i) => heap(i) * tall * 0.78,
      ),
      ring(
        () => -0.7,
        (i) => heap(i) * tall,
      ),
      ...(s.hp
        ? [
            ring(
              (i) => -Math.min(0.7 + heap(i) * tall * 1.3, narrow * 0.85),
              (i) => heap(i) * tall * 0.3,
            ),
          ]
        : []),
    ],
    stage.id === "saltpan" ? mark : stage.id === "drydock" ? main : REEF.silt,
    [false, !!s.hp],
  );
  for (const f of p.faces) f.soft = true;
  b.place(p, [s.x, 0, s.z], yaw, { bevel: 0.02 });
}

function litter(b: StageBuilder, stage: Stage): void {
  const list: Poly[] = [];
  for (let i = 0; i < 340; i++) {
    const x = span(-stage.half, stage.half);
    const z = span(-stage.half, stage.half);
    if (!roomAt(stage, x, z, 4, 0.9)) continue;
    const y = surfaceAt(stage, x, z);
    const k = 0.2 + 1.3 * rnd() ** 2.4;
    const t = rnd();
    let p: Poly;
    if (t < 0.5)
      p = lathe(
        [
          [k, -0.5],
          [k * 0.9, k * 0.3],
          [k * 0.4, k * 0.62],
        ],
        7,
        main,
        "y",
      ).scale(1, 0.8, span(0.7, 1.6));
    else if (t < 0.7)
      p = slab(
        [
          [-k * 2, 0],
          [k * 2, 0],
          [k * 1.4, k * 1.3],
          [-k * 1.1, k * 1.7],
        ],
        0.25,
        frame,
        { inset: 0.08 },
      ).turn(span(-0.6, 0.6), 0, span(0.7, 1.4));
    else if (t < 0.88)
      p = tube(
        [
          [-k * 2, 0.1, 0],
          [0, k * 0.7, 0.3],
          [k * 2, 0.1, 0.8],
        ],
        0.16 * k,
        steel,
        7,
      );
    else
      p = hull(
        [
          { y: -0.3, w: 1.6 * k, d: 1.1 * k, c: 0.12 },
          { y: 0.9 * k, w: 1.6 * k, d: 1.1 * k, c: 0.12 },
        ],
        accent,
      );
    list.push(p.turn(0, span(0, 6.28), 0).move(x, y, z));
  }
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0 });
}

function horizon(b: StageBuilder, stage: Stage): void {
  const far = stage.half;
  const k = far / 225;
  if (stage.id === "drydock") {
    hulk(b, [-60 * k, -10, 430 * k], 1.75, 0.1, 5);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283 + 0.2;
      const r = far * span(1.45, 1.9);
      if (Math.abs(a - 6.15) < 0.55 || a < 0.5) continue;
      const at: V3 = [
        Math.sin(a) * r,
        rim(stage, Math.sin(a) * r, Math.cos(a) * r) - 6,
        Math.cos(a) * r,
      ];
      const kind = i % 3;
      if (kind === 0) {
        const silo: Poly[] = [];
        for (let k = 0; k < 4; k++) {
          const h = 46 + (k % 2) * 7;
          const c = lathe(
            [
              [11, 0],
              [11, h],
              [9.6, h + 3.4],
              [3, h + 6.4],
              [2.6, h + 9],
            ],
            20,
            k % 2 ? second : main,
            "y",
          );
          for (let q = 1; q < 6; q++) c.seam([0, (h * q) / 6, 0], [0, 1, 0], 0.5);
          silo.push(c.move(-36 + k * 24, 0, 0));
        }
        silo.push(
          hull(
            [
              { y: 58, w: 92, d: 5, c: 0.6 },
              { y: 64, w: 92, d: 5, c: 0.6 },
            ],
            accent,
          ),
          rod([-46, 0, 0], [-46, 74, 0], 2.4, trim, 10),
        );
        b.place(merge(...silo), at, a, { bevel: 0.2 });
      } else shed(b, at, a, i % 6 === 1 ? 0 : i % 6 === 4 ? 2 : i % 6 === 2 ? 1 : 0, i);
    }
    for (const [x, z] of [
      [-420 * k, -260 * k],
      [380 * k, -390 * k],
      [90 * k, 470 * k],
    ] as V2[]) {
      const p = merge(
        rod([-9, 0, 0], [-3, 90, 0], 1.6, accent, 7),
        rod([9, 0, 0], [3, 90, 0], 1.6, accent, 7),
        rod([-34, 84, 0], [74, 104, 0], 2.2, accent, 7),
        rod([0, 90, 0], [0, 122, 0], 1.3, accent, 7),
        rod([0, 122, 0], [70, 103, 0], 0.4, frame, 6),
        rod([0, 122, 0], [-32, 85, 0], 0.4, frame, 6),
      );
      b.place(p, [x, rim(stage, x, z) - 3, z], span(0, 6), { bevel: 0.1 });
    }
    return;
  }
  if (stage.id === "saltpan") {
    hulk(b, [-90 * k, -12, 440 * k], 1.2, 0.2, 2);
    hulk(b, [330 * k, -14, -400 * k], 2.3, -0.24, 9);
    hulk(b, [-520 * k, -14, 60 * k], 2.9, 0.16, 17);
  } else {
    hulk(b, [-520 * k, -18, -250 * k], 0.5, 0.26, 21, MAT.heat);
    hulk(b, [120 * k, -16, 470 * k], 1.9, -0.3, 4, MAT.heat);
    for (let i = 0; i < 6; i++)
      vertebra(
        b,
        [-150 + i * 52, rim(stage, -150 + i * 52, -far - 110 - i * 9) - 3, -far - 110 - i * 9],
        1.4 + i * 0.05,
        12,
        12,
        26,
      );
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      for (const e of [-1, 1]) {
        const [x, z] = [far + 130 + e * (30 + 16 * Math.sin(t * 3.1)), -260 + t * 330];
        b.place(
          rib({ t: "cyl", x, z, r: 6, y0: 0, y1: 62 + 34 * Math.sin(t * 3.1), tag: "rib" }, -e)
            .poly,
          [x, 0, z],
          0,
          { bevel: 0.1 },
        );
      }
    }
  }
}

function rim(stage: Stage, x: number, z: number): number {
  const d = Math.max(Math.abs(x), Math.abs(z)) - (stage.half + 12);
  if (d <= 0) return 0;
  const k = Math.min(1, d / 260);
  return (
    k *
      k *
      (12 * Math.sin(x * 0.007 + 1.3) * Math.cos(z * 0.006) + 7 * Math.sin(x * 0.013 + z * 0.011)) +
    (d > 700 ? (d - 700) * 0.045 * (1 + 0.7 * Math.sin(x * 0.0021 + z * 0.0033)) : 0)
  );
}

export function buildStage(stage: Stage): {
  near: BufferGeometry;
  far: BufferGeometry;
  hosts: Span[];
} {
  reseed(97 + stage.id.length * 13);
  const look = LOOKS[stage.id]!;
  const b = new StageBuilder(stage.id, look.palette, 5, stage.solids.length);
  const gantries = stage.solids.filter(
    (s): s is Extract<Solid, { t: "box" }> => s.tag === "gantry" && s.t === "box",
  );
  const [host, coats] = [hostsOf(stage), coatsOf(stage)];
  stage.solids.forEach((s, i) =>
    b.under(host[i]!, () => {
      if ("hp" in s) return;
      if (s.t === "ramp") wedge(b, s);
      if (s.t === "cyl")
        b.place(
          lathe(
            [
              [s.r * 1.1, s.y0],
              [s.r * 1.1, s.y0 + 0.8],
              [s.r * 0.74, s.y0 + 1.2],
              [s.r * 0.66, s.y0 + 3.4],
              [s.r, s.y0 + 4.2],
              [s.r, s.y1 - 0.5],
              [s.r * 0.86, s.y1],
            ],
            24,
            second,
            "y",
          ),
          [s.x, 0, s.z],
          0,
          { bevel: 0.1 },
        );
      if (s.t === "box") {
        if (s.tag === "beam" || (s.tag.startsWith("ship") && s.tag !== "ship.stern")) return;
        if (s.tag === "ship.stern") hulk(b, [s.x, -1, s.z + 84], s.yaw, 0, 9, main, true);
        else if (s.tag === "hull") wreck(b, s, shipOf(coats[i]!));
        else if (s.tag === "quay") quay(b, s);
        else if (s.tag === "gantry")
          gantry(
            b,
            s,
            gantries.find((g) => g !== s)!,
          );
        else if (s.tag === "block") crib(b, s);
        else if (s.tag === "skull") skull(b, s);
        else if (s.tag === "vertebra") vertebra(b, [s.x, 0, s.z], s.yaw, s.hx, s.hz, s.y1);
        else {
          const p = hull(
            [
              { y: s.y0, w: s.hx * 2, d: s.hz * 2, c: 0.5 },
              { y: s.y1 - 0.7, w: s.hx * 2, d: s.hz * 2, c: 0.5 },
              { y: s.y1, w: s.hx * 2 - 1, d: s.hz * 2 - 1, c: 0.5 },
            ],
            s.tag === "deck" ? main : trim,
          );
          for (const i of [0, 2, 4, 6])
            for (const q of p.strips(p.cell(0, i), i % 4 ? [0, 0, 1] : [1, 0, 0], 4))
              p.panel(q, 0.18, 0.14);
          for (const q of p.strips(p.pick([0, 1, 0]), [1, 0, 0], 5))
            p.panel(q, 0.14, 0.1, 0.03, s.tag === "deck" ? frame : second);
          b.place(p, [s.x, 0, s.z], s.yaw, { bevel: 0.08 });
          b.place(
            bolts(
              [
                [-s.hx + 1.4, s.y1, -s.hz + 1.4],
                [s.hx - 1.4, s.y1, -s.hz + 1.4],
                [-s.hx + 1.4, s.y1, s.hz - 1.4],
                [s.hx - 1.4, s.y1, s.hz - 1.4],
              ],
              0.5,
              "y",
              steel,
            ),
            [s.x, 0, s.z],
            s.yaw,
            { bevel: 0.05 },
          );
        }
      }
    }),
  );
  for (const s of stage.id === "saltpan" ? stage.solids : [])
    if (s.tag !== "beam" && s.tag !== "ship.house")
      drift(
        b,
        stage,
        s,
        s.tag === "hull"
          ? 3.4
          : s.tag === "quay" || s.tag === "container" || s.tag === "gantry"
            ? 1.3
            : "r" in s && s.r < 4
              ? 1.1
              : 2.4,
      );
  dress(b, stage);
  if (stage.id === "whalefall") strew(b, stage);
  else litter(b, stage);
  const distant = new StageBuilder(`${stage.id}-far`, look.palette, 6);
  horizon(distant, stage);
  return { near: aged(b.geometry(), stage), far: distant.geometry(), hosts: b.spans };
}

export const COPING = 2;
const KERB = 0.9;
const LAID = 0.05;

export function buildDecks(stage: Stage): BufferGeometry | null {
  const [pos, host, idx]: [number[], number[], number[]] = [[], [], []];
  stage.solids.forEach((s, i) => {
    if (s.tag !== "quay" && s.t !== "ramp") return;
    if (s.t === "hill" || s.t === "cyl") return;
    const [low, high] = s.t === "ramp" ? [s.h0, s.h1] : [s.y1, s.y1];
    const [hx, hz] = s.t === "ramp" ? [s.hx - KERB, s.hz] : [s.hx - COPING, s.hz - COPING];
    const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
    const from = pos.length / 3;
    for (const [x, z] of [
      [-hx, -hz],
      [-hx, hz],
      [hx, hz],
      [hx, -hz],
    ] as V2[]) {
      pos.push(s.x + x * c + z * n, (z < 0 ? low : high) + LAID, s.z - x * n + z * c);
      host.push(i + 1);
    }
    idx.push(from, from + 1, from + 2, from, from + 2, from + 3);
  });
  if (!idx.length) return null;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aHost", new BufferAttribute(new Float32Array(host), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildGround(stage: Stage): BufferGeometry {
  const inner = 150;
  const e = stage.half + 12;
  const coords: number[] = [];
  const outer: number[] = [];
  for (let r = e + 14; r < 2700; r *= 1.075) outer.push(r);
  for (const r of outer.slice().reverse()) coords.push(-r);
  for (let i = 0; i <= inner; i++) coords.push(-e + (2 * e * i) / inner);
  coords.push(...outer);
  const n = coords.length;
  const pos = new Float32Array(n * n * 3);
  const idx: number[] = [];
  const hills = stage.solids.filter((s) => s.t === "hill");
  coords.forEach((z, j) =>
    coords.forEach((x, i) => {
      const k = j * n + i;
      pos[k * 3] = x;
      const hill = hills.reduce((h, s) => Math.max(h, hillHeight(s, x, z)), 0);
      pos[k * 3 + 1] = hill + rim(stage, x, z);
      pos[k * 3 + 2] = z;
      if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
    }),
  );
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
