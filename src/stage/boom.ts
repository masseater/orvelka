import {
  abs,
  attribute,
  cameraViewMatrix,
  clamp,
  dot,
  float,
  fract,
  fwidth,
  mix,
  normalize,
  positionWorld,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { BufferAttribute, DoubleSide, Mesh, NodeMaterial, type BufferGeometry } from "three/webgpu";
import {
  either,
  either3,
  f1,
  f2,
  f3,
  grainTexture,
  lin,
  shining,
  type Air,
  type F1,
  type F3,
  type F4,
} from "#/render/index.ts";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { SIDES, onSide, shaped, spread, woven } from "./border.ts";
import { FOAM, GOLD, LIP, along, sunlit, type Tide } from "./tide.ts";

const KIND = { float: 0, rope: 1, pole: 2 } as const;
const SPACED = 11;
const POLES = 73;
const LINKS = 3;
const REST = 0.75;
const FLOAT = [
  [-2.75, 0.2],
  [-2.45, 0.85],
  [-1.95, 1.15],
  [1.95, 1.15],
  [2.45, 0.85],
  [2.75, 0.2],
] as const;
const ROUND = 8;
const POLE = { r: 0.5, tall: 15, sunk: 1.5, out: 1.6 };
const DARK = lin(0x37322f);
const HEMP = lin(0xb7a47c);
const WET = lin(0x2b3733);
const MARGIN = [-1.6, 0, 1.4, 5, 17] as const;

interface Shape {
  place: number[];
  normal: number[];
  edge: number[];
  mark: number[];
  index: number[];
}

type Vert = readonly [across: number, up: number, run: number];

function tube(
  out: Shape,
  sides: number,
  rings: number,
  vert: (ring: number, turn: number) => { at: Vert; normal: Vert; mark: number },
  own: (run: number) => readonly [number, number, number, number],
): void {
  const from = out.place.length / 3;
  for (let k = 0; k < rings; k++)
    for (let i = 0; i <= sides; i++) {
      const { at, normal, mark } = vert(k, (i / sides) * Math.PI * 2);
      out.place.push(...at);
      out.normal.push(...normal);
      out.edge.push(...own(at[2]));
      out.mark.push(mark);
      if (!k || !i) continue;
      const [a, b] = [from + k * (sides + 1) + i, from + (k - 1) * (sides + 1) + i];
      out.index.push(b - 1, b, a, b - 1, a, a - 1);
    }
}

function strung(stage: Stage): BufferGeometry {
  const out: Shape = { place: [], normal: [], edge: [], mark: [], index: [] };
  const { half } = stage;
  for (const side of SIDES) {
    const own =
      (kind: number) =>
      (run: number): readonly [number, number, number, number] => [
        ...side,
        surfaceAt(stage, ...onSide(side, half, run)),
        kind,
      ];
    const spots = spread(half, SPACED);
    spots.forEach((run, i) => {
      const astray = Math.sin(i * 2.4 + side[0] * 3 + side[1]) * 0.7;
      tube(
        out,
        ROUND,
        FLOAT.length,
        (k, a) => {
          const [x, r] = FLOAT[k]!;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          return {
            at: [c * r + astray, s * r + REST, run + x],
            normal: [c, s, Math.sign(x) * (Math.abs(x) > 2.2 ? 1.2 : 0)],
            mark: x,
          };
        },
        own(KIND.float),
      );
    });
    const links = spots.length * LINKS;
    const runs = Array.from({ length: links + 1 }, (_, i) => -half + (i * 2 * half) / links);
    tube(
      out,
      4,
      runs.length,
      (k, a) => ({
        at: [Math.cos(a) * 0.24, Math.sin(a) * 0.24 + 0.4, runs[k]!],
        normal: [Math.cos(a), Math.sin(a), 0],
        mark: 0,
      }),
      own(KIND.rope),
    );
    for (const run of [-half, ...spread(half, POLES)])
      tube(
        out,
        ROUND,
        4,
        (k, a) => {
          const [c, s] = [Math.cos(a), -Math.sin(a)];
          const top = k > 1;
          const r = k === 3 ? 0 : POLE.r * (top ? 0.86 : 1);
          return {
            at: [c * r - POLE.out, k ? POLE.tall : -POLE.sunk, run + s * r],
            normal: [k === 3 ? 0 : c, k === 3 ? 1 : 0, k === 3 ? 0 : s],
            mark: k ? POLE.tall : -POLE.sunk,
          };
        },
        own(KIND.pole),
      );
  }
  return shaped(out.place, out.edge, out.index)
    .setAttribute("normal", new BufferAttribute(new Float32Array(out.normal), 3))
    .setAttribute("mark", new BufferAttribute(new Float32Array(out.mark), 1));
}

export function boom(stage: Stage, tide: Tide, air: Air): Mesh {
  const m = new NodeMaterial();
  m.side = DoubleSide;
  const local = attribute("position", "vec3") as unknown as F3;
  const lean = attribute("normal", "vec3") as unknown as F3;
  const edge = attribute("edge", "vec4") as unknown as F4;
  const [side, run] = [f2(edge.xy), f1(local.z)];
  const fixed = edge.w.greaterThan(1.5);
  const tall = f1(either(fixed, float(0), tide.high(run, f1(edge.z), side)));
  const foot = tide.line(run, side, f1(either(fixed, float(0), tide.give(run, side))));
  const across = f1(
    local.x
      .mul(either(fixed, float(1), smoothstep(6, 0, tall).mul(0.6).add(0.4)))
      .add(tall.mul(LIP.ahead)),
  );
  const up = f1(local.y.mul(either(fixed, tide.room(run, side), float(1))));
  m.positionNode = vec3(
    foot.x.sub(side.x.mul(across)),
    edge.z.add(up).add(tall.mul(LIP.up)),
    foot.y.sub(side.y.mul(across)),
  );
  const way = along(side);
  const normal = f3(
    normalize(
      varying(
        vec3(
          side.x.mul(lean.x).negate().add(way.x.mul(lean.z)),
          lean.y,
          side.y.mul(lean.x).negate().add(way.y.mul(lean.z)),
        ),
      ),
    ),
  );
  const [kind, mark, q] = [
    f1(varying(edge.w)),
    f1(varying(attribute("mark", "float"))),
    f1(varying(run)),
  ];
  const [white, gold, dark] = [FOAM, GOLD, DARK].map((c) => f3(vec3(...c))) as [F3, F3, F3];
  const split = (d: F1): F1 => {
    const w = fwidth(d).mul(0.7).add(0.001);
    return f1(smoothstep(w.negate(), w, d));
  };
  const reach = f1(abs(mark));
  const bodied = f3(
    mix(mix(gold, white, split(f1(reach.sub(0.7)))), dark, split(f1(reach.sub(2.45)))),
  );
  const bars = (x: F1): F1 => split(f1(abs(fract(x).sub(0.5)).sub(0.25)));
  const paint = f3(
    either3(
      kind.lessThan(0.5),
      bodied,
      either3(kind.lessThan(1.5), vec3(...HEMP), mix(gold, white, bars(f1(mark.div(5))))),
    ),
  );
  const worn = texture(grainTexture(), vec2(q.div(19), positionWorld.y.div(19))).x;
  const lit = f1(clamp(dot(normal, air.sun), 0, 1));
  const sky = f3(
    f3(air.sky)
      .mul(normal.y.mul(0.38).add(0.62))
      .add(f3(air.bounce).mul(normal.y.mul(-0.6).add(0.6))),
  );
  m.colorNode = f3(paint.mul(worn.mul(0.3).add(0.8)).mul(f3(air.light).mul(lit).add(sky)));
  m.normalNode = cameraViewMatrix.transformDirection(normal);
  const mesh = new Mesh(strung(stage), m);
  mesh.frustumCulled = false;
  return mesh;
}

export function margin(stage: Stage, air: Air): Mesh {
  const { half } = stage;
  const g = woven({ half, step: 6, lanes: MARGIN.length }, (side, along, lane) => {
    const out = MARGIN[lane]!;
    const run = along * (half + out);
    const [x, z] = onSide(side, half + out, run);
    return { place: [x, surfaceAt(stage, x, z) + 0.14, z], edge: [out, run] };
  });
  const m = shining();
  m.polygonOffset = true;
  m.polygonOffsetFactor = -4;
  m.polygonOffsetUnits = -8;
  const at = f3(positionWorld);
  const own = f2(attribute("edge", "vec2"));
  const ragged = f1(texture(grainTexture(), vec2(own.y.div(70), own.x.div(70))).x);
  const wet = f1(
    smoothstep(17, 1, own.x.add(ragged.sub(0.5).mul(12))).mul(smoothstep(-1.6, 0.4, own.x)),
  );
  const alpha = f1(wet.mul(0.46).mul(float(1).sub(air.fade(at).mul(0.4))));
  m.outputNode = vec4(sunlit(air, f3(vec3(...WET))).mul(alpha), alpha) as unknown as F4;
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.9;
  return mesh;
}
