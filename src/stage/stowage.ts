import { CRATE_COATS, MAT, Poly, crateCoat, isPale, loft, merge } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import type { Block, Part } from "./block.ts";
import { dice } from "./dice.ts";
import { stencil } from "./stencil.ts";

type Boxy = Extract<Solid, { t: "box" }>;

const { steel, deep, mark, gun } = MAT;
const { rnd, span, reseed } = dice(43);
const UNIT = { long: 12.2, wide: 2.6, tall: 2.7 };
const GAP = 0.08;
const RAIL = 0.2;
const SUNK = 0.25;
const NAMED = 0.08;
const LINES = ["SALVOR", "DRYLINE", "TIDEWAY", "HALCYON", "LODESTAR", "ORVELKA"];

export const box = (w: number, h: number, d: number, mat: number): Poly =>
  loft(
    [-h / 2, h / 2].map((y): V3[] => [
      [-w / 2, y, -d / 2],
      [w / 2, y, -d / 2],
      [w / 2, y, d / 2],
      [-w / 2, y, d / 2],
    ]),
    mat,
  );

export function sheet(line: readonly V2[], tall: number, mat: number): Poly {
  const p = new Poly();
  const [low, high] = [-tall / 2, tall / 2].map((y) => line.map(([x, z]) => p.vert([x, y, z]))) as [
    number[],
    number[],
  ];
  for (let i = 1; i < line.length; i++) p.face([low[i - 1]!, low[i]!, high[i]!, high[i - 1]!], mat);
  return p;
}

export function fluted(
  long: number,
  tall: number,
  pitch: number,
  depth: number,
  mat: number,
): Poly {
  const n = Math.max(1, Math.round(long / pitch)) * 2;
  return sheet(
    Array.from({ length: n + 1 }, (_, i): V2 => [-long / 2 + (long * i) / n, i % 2 ? depth : 0]),
    tall,
    mat,
  );
}

function sunk(shell: Poly, way: V3): void {
  const f = shell.pick(way);
  shell.inset(f, RAIL);
  shell.inset(f, 0.02, -SUNK);
  shell.faces.splice(shell.faces.indexOf(f), 1);
}

export const flat = (word: string, tall: number, mat: number): Poly => {
  const p = stencil(word, tall, mat);
  p.faces = p.faces.filter((f) => p.normal(f)[2] > 0.5);
  return p;
};

interface Bare {
  sides: readonly (0 | 1)[];
  ends: readonly (0 | 1)[];
  top: boolean;
}

function container(
  l: number,
  h: number,
  w: number,
  mat: number,
  { sides, ends, top }: Bare,
): Part[] {
  const shell = box(l, h, w, mat);
  const skins: Poly[] = [];
  for (const back of sides) {
    sunk(shell, [0, 0, back ? -1 : 1]);
    const wall = fluted(l - RAIL * 2, h - RAIL * 2, 1.24, 0.22, mat).move(0, 0, w / 2 - SUNK);
    skins.push(back ? wall.turn(0, Math.PI, 0) : wall);
    if (rnd() < NAMED) {
      const word = flat(
        LINES[Math.floor(rnd() * LINES.length)]!,
        1.35,
        isPale(mat) ? gun : mark,
      ).move(span(-0.12, 0.12) * l, 0.05, w / 2 + 0.01);
      skins.push(back ? word.turn(0, Math.PI, 0) : word);
    }
  }
  for (const back of ends) {
    const [wide, tall] = [w - RAIL * 2, h - RAIL * 2];
    const doors = rnd() < 0.55;
    sunk(shell, [back ? -1 : 1, 0, 0]);
    const wall = doors
      ? merge(
          sheet(
            [
              [-wide / 2, 0],
              [wide / 2, 0],
            ],
            tall,
            mat,
          ),
          sheet(
            [
              [-0.05, 0.03],
              [0.05, 0.03],
            ],
            tall,
            deep,
          ),
          ...[-0.36, -0.14, 0.14, 0.36].map((x) =>
            sheet(
              [
                [x * wide - 0.06, 0.05],
                [x * wide + 0.06, 0.05],
              ],
              tall,
              steel,
            ),
          ),
        )
      : fluted(wide, tall, 0.75, 0.16, mat);
    skins.push(wall.move(0, 0, l / 2 - SUNK).turn(0, back ? -Math.PI / 2 : Math.PI / 2, 0));
  }
  if (top) {
    sunk(shell, [0, 1, 0]);
    skins.push(
      fluted(l - RAIL * 2, w - RAIL * 2, 1.7, 0.14, mat)
        .turn(-Math.PI / 2, 0, 0)
        .move(0, h / 2 - 0.15, 0),
    );
  }
  return [
    { poly: shell, bevel: 0, body: true },
    ...(skins.length ? [{ poly: merge(...skins), bevel: 0 }] : []),
  ];
}

export function stow(s: Boxy, own: number): Block[] {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.y1 * 1009));
  const along = s.hx >= s.hz;
  const [long, wide, tall] = [Math.max(s.hx, s.hz) * 2, Math.min(s.hx, s.hz) * 2, s.y1 - s.y0];
  const [nl, nw, nh] = [
    Math.max(1, Math.round(long / UNIT.long)),
    Math.max(1, Math.round(wide / UNIT.wide)),
    Math.max(1, Math.round(tall / UNIT.tall)),
  ];
  const [l, w, h] = [long / nl, wide / nw, tall / nh];
  const out: Block[] = [];
  for (let i = 0; i < nl; i++)
    for (let j = 0; j < nw; j++)
      for (let k = 0; k < nh; k++) {
        const bare: Bare = {
          ends: ([0, 1] as const).filter((e) => (e ? i === 0 : i === nl - 1)),
          sides: ([0, 1] as const).filter((e) => (e ? j === 0 : j === nw - 1)),
          top: k === nh - 1,
        };
        if (!bare.top && !bare.ends.length && !bare.sides.length) continue;
        const mat = rnd() < 0.42 ? own : crateCoat(Math.floor(rnd() * CRATE_COATS));
        const parts = container(l - GAP, h - 0.04, w - GAP, mat, bare);
        const [x, y, z] = [
          (i + 0.5) * l - long / 2 + span(-0.06, 0.06),
          (k + 0.5) * h,
          (j + 0.5) * w - wide / 2 + span(-0.05, 0.05),
        ];
        const skew = span(-0.006, 0.006);
        for (const { poly } of parts) {
          poly.turn(0, skew, 0).move(x, y, z);
          if (!along) poly.turn(0, Math.PI / 2, 0);
        }
        out.push({ stem: i * nw + j, parts, yaw: along ? 0 : Math.PI / 2 });
      }
  return out;
}
