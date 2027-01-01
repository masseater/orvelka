import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { bolts, coatsOf, hull, lathe, merge, shipOf, slab, tube, type Poly } from "#/mech/index.ts";
import { hillHeight, surfaceAt } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import type { V2 } from "#/vec.ts";
import { buildBanks } from "./banks.ts";
import { aged, skull, strew, vertebra } from "./carcass.ts";
import { dress } from "./dressing.ts";
import { hostsOf } from "./glass.ts";
import { hulk } from "./hulk.ts";
import { LOOKS } from "./looks.ts";
import {
  accent,
  crib,
  frame,
  gantry,
  main,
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
import { rim, skyline } from "./skyline.ts";
import { StageBuilder } from "./stage-builder.ts";
import { wreck } from "./wrecks.ts";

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
  dress(b, stage);
  if (stage.id === "whalefall") strew(b, stage);
  else litter(b, stage);
  const distant = new StageBuilder(`${stage.id}-far`, look.palette, 6);
  skyline(distant, stage);
  return { near: aged(b.geometry(), stage), far: distant.geometry(), hosts: b.spans };
}

export const COPING = 2;
const KERB = 0.9;
const LAID = 0.05;

export function buildDecks(stage: Stage): BufferGeometry | null {
  if (stage.id === "saltpan") return buildBanks(stage);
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
