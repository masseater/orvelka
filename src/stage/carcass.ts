import type { BufferGeometry } from "three/webgpu";
import { MAT, REEF, lathe, loft, merge, type Poly } from "#/mech/index.ts";
import { surfaceAt } from "#/sim/index.ts";
import { STAGES, type Solid, type Stage } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { dice } from "./dice.ts";
import { LOOKS, linear } from "./looks.ts";
import { ease, roll } from "./plan.ts";
import type { StageBuilder } from "./stage-builder.ts";
import { CREEKS } from "./tideway.ts";

type Boxy = Extract<Solid, { t: "box" }>;

const { main: bone, second: marrow, frame: porous, deep: hollow } = MAT;
const { rnd, span, reseed } = dice(59);

const lump = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const along = (t: number, keys: readonly V2[]): number => {
  const i = Math.max(
    1,
    keys.findIndex(([at]) => t <= at),
  );
  const [[a, u], [b, v]] = [keys[i - 1]!, keys[i]!];
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return lerp(u, v, k * k * (3 - 2 * k));
};
const around = (n: number, at: (c: number, s: number, i: number) => V3): V3[] =>
  Array.from({ length: n }, (_, i) =>
    at(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2), i),
  );
const softly = (p: Poly): Poly => {
  for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
  return p;
};
const blunt = (v: number, k: number): number => Math.sign(v) * Math.abs(v) ** k;

const ROOF: readonly V2[] = [
  [0, 0.64],
  [0.09, 0.9],
  [0.26, 1.04],
  [0.46, 1.06],
  [0.64, 1],
  [0.8, 1.04],
  [0.9, 0.98],
  [1, 0.8],
];
const TEMPLE: readonly V2[] = [
  [0, 0.6],
  [0.24, 0.92],
  [0.47, 0.88],
  [0.63, 0.66],
  [0.78, 1.04],
  [0.88, 1.1],
  [1, 0.96],
];
const CHEEK: readonly V2[] = [
  [0, 0.5],
  [0.34, 0.92],
  [0.5, 0.9],
  [0.64, 0.86],
  [0.82, 1.14],
  [1, 0.98],
];
const CROWN: readonly V2[] = [
  [0, 0.9],
  [0.12, 0.98],
  [0.3, 1],
  [0.8, 1],
  [0.94, 0.99],
  [1, 0.95],
];
const CHIN: readonly V2[] = [
  [0, 0.5],
  [0.3, 0.26],
  [0.6, 0.02],
  [1, -0.06],
];
const CRANIUM = { rows: 28, sides: 40, front: -1.14, back: 0.99 };
const ORBIT = { at: 0.47, up: 0.52 };
const FOSSA = { at: 0.64, up: 0.62 };
const NARES = { at: 0.23, off: 0.15 };
const NAPE = {
  up: 0.4,
  bulge: 0.15,
  rings: [0.965, 0.91, 0.84, 0.75, 0.65, 0.55, 0.45, 0.36, 0.28, 0.21, 0.17],
};
const VERTEX = { at: 0.56, back: 0.96 };

const shield = (q: number, c: number, s: number): number => {
  const [side, upper] = [Math.min(1, Math.abs(c) * 1.6), Math.max(0, s) ** 0.6];
  return (
    NAPE.bulge * Math.sqrt(Math.max(0, 1 - q * q)) -
    0.17 * lump(q, 0.78, 0.17) * upper * (1 - 0.7 * lump(c, 0, 0.13)) +
    0.05 * lump(q, 0.99, 0.04) * upper +
    0.09 * lump(q, 0.74, 0.17) * side * lump(s, -0.75, 0.4) +
    0.15 * lump(q, 0.36, 0.1) * lump(Math.abs(c), 0.86, 0.3) * lump(s, -0.35, 0.5) -
    (q < 0.19 ? 0.34 : 0)
  );
};

const relief = (t: number, off: number): number => {
  const spread = (t - VERTEX.at) / (VERTEX.back - VERTEX.at);
  const seam = spread > 0 ? 0.95 * spread ** 0.8 : 0;
  return (
    0.95 * lump(off, seam, 0.075) * ease(-0.06, 0.1, spread) +
    0.6 * lump(off, 0, 0.09) * ease(0.3, 0.42, t) * (1 - ease(0.52, 0.62, t)) +
    0.55 * lump(t, 0.45 + off * 0.03, 0.035) * ease(0.2, 0.5, off) -
    0.6 * lump(off, 0.42, 0.2) * lump(t, 0.36, 0.09) -
    0.75 * lump(off, 0.3, 0.2) * lump(spread, 0.75, 0.3)
  );
};

function threaded(points: readonly V2[], n: number): V2[] {
  const spot = (i: number): V2 => points[Math.min(points.length - 1, Math.max(0, i))]!;
  return Array.from({ length: n + 1 }, (_, k): V2 => {
    const at = (k / n) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(at));
    const [t, a, b, c, d] = [at - i, spot(i - 1), spot(i), spot(i + 1), spot(i + 2)];
    return [0, 1].map(
      (q) =>
        b[q]! +
        0.5 *
          t *
          (c[q]! -
            a[q]! +
            t *
              (2 * a[q]! -
                5 * b[q]! +
                4 * c[q]! -
                d[q]! +
                t * (3 * (b[q]! - c[q]!) + d[q]! - a[q]!))),
    ) as unknown as V2;
  });
}

function cranium(hx: number, hz: number, h: number): Poly {
  const { rows, sides, front, back } = CRANIUM;
  const half = sides / 2;
  const section = (t: number): V3[] => {
    const wide = (keys: readonly V2[]): number => along(t, keys) * hx;
    const [roof, temple, cheek] = [wide(ROOF), wide(TEMPLE), wide(CHEEK)];
    const [top, low] = [along(t, CROWN) * h, along(t, CHIN) * h];
    const socket = 0.34 * lump(t, ORBIT.at, 0.07);
    const line = threaded(
      [
        [0, top],
        [roof * 0.36, top - 0.004 * h],
        [roof * 0.7, top - 0.016 * h],
        [roof * 0.93, top - 0.05 * h],
        [roof * 1.04, lerp(top, low, 0.15)],
        [lerp(roof, temple, 0.6), lerp(top, low, 0.29)],
        [temple * (1 - socket), lerp(top, low, 0.44)],
        [cheek * (1 - socket * 0.4), lerp(top, low, 0.62)],
        [cheek * 0.96, lerp(top, low, 0.8)],
        [cheek * 0.72, lerp(top, low, 0.96)],
        [cheek * 0.34, low],
        [0, low],
      ],
      half,
    );
    const z = lerp(hz * front, hz * back, t);
    const bowed = z + hz * 0.05 * ease(0.7, 1, t);
    return around(sides, (_, __, i) => {
      const k = (i + sides - half / 2) % sides;
      const [x, y] = line[k <= half ? k : sides - k]!;
      const off = Math.min(1, x / (hx || 1));
      const worn = ease(0.8, 0.94, y / top) * relief(t, off) * (h / 31) ** 0.5;
      return [k <= half ? -x : x, y + worn, lerp(bowed, z, off)];
    });
  };
  const rear = section(1);
  const p = softly(
    loft(
      [
        ...Array.from({ length: rows + 1 }, (_, k) => section(k / rows)),
        ...NAPE.rings.map((q) =>
          around(sides, (c, s, i): V3 => {
            const [x, y, z] = rear[i]!;
            const own = ease(0.22, 0.6, q);
            return [
              lerp(c * hx * 0.86, x, own) * q,
              h * NAPE.up + lerp(s * hx * 0.98, y - h * NAPE.up, own) * q,
              z + hz * shield(q, c, s),
            ];
          }),
        ),
      ],
      bone,
    ),
  );
  const inner = `r${rows + NAPE.rings.length - 1}`;
  for (const f of p.faces) if (f.tag === "cap1" || f.tag === inner) f.mat = hollow;
  return p;
}

const pebble = (at: V3, [x, y, z]: V3, mat: number): Poly =>
  softly(
    loft(
      [0.12, 0.3, 0.5, 0.7, 0.88].map((t) => {
        const [r, w] = [Math.sin(t * Math.PI), -Math.cos(t * Math.PI)];
        return around(16, (c, s) => [at[0] + c * r * x, at[1] + s * r * y, at[2] + w * z]);
      }),
      mat,
    ),
  );

function beak(hx: number, hz: number, h: number, k: number): Poly {
  const reach = 50 * k;
  return softly(
    loft(
      Array.from({ length: 21 }, (_, n): V3[] => {
        const t = n / 20;
        const root = ease(-0.02, 0.12, t);
        const w = lerp(hx * 0.78, 3.6 * k, t ** 0.72) * (n === 20 ? 0.6 : 1) * lerp(0.7, 1, root);
        const crown = lerp(h * 0.9, 2.6 * k, t ** 1.7) + Math.sin(t * Math.PI) * h * 0.05;
        const thick = lerp(5.2, 1.3, t ** 0.7) * k * lerp(0.4, 1, root);
        return around(32, (c, s) => {
          const [x, across] = [blunt(c, 0.8), Math.abs(blunt(c, 0.8))];
          const slit = lump(across, 0, 0.07) * lerp(1.5, 0.5, t) + 0.55 * lump(across, 0.42, 0.06);
          return [
            x * w,
            crown -
              across ** 1.7 * w * 0.42 +
              (s > 0 ? s ** 0.5 * thick * 0.5 - slit * thick * 0.62 * s : s * thick * 0.6),
            -hz * 0.7 - t * reach,
          ];
        });
      }),
      bone,
    ),
  );
}

const strut = (
  n: number,
  sides: number,
  mat: number,
  at: (t: number) => { spot: V3; wide: number; thick: number; tilt?: number },
): Poly =>
  softly(
    loft(
      Array.from({ length: n + 1 }, (_, k): V3[] => {
        const { spot, wide, thick, tilt = 0 } = at(k / n);
        const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
        return around(sides, (c, s) => {
          const [u, v] = [blunt(c, 0.8) * wide, blunt(s, 0.8) * thick];
          return [spot[0] + u * cos - v * sin, spot[1] + u * sin + v * cos, spot[2]];
        });
      }),
      mat,
    ),
  );

export function skull(b: StageBuilder, s: Boxy): void {
  const { hx, hz, y1: h } = s;
  const [k, at] = [h / 31, [s.x, 0, s.z] as V3];
  const reach = 50 * k;
  const deep = (t: number): number => hz * lerp(CRANIUM.front, CRANIUM.back, t);
  const list = [beak(hx, hz, h, k)];
  for (const e of [-1, 1])
    list.push(
      pebble(
        [e * hx * 0.42, h * ORBIT.up, deep(ORBIT.at)],
        [hx * 0.24, h * 0.15, hz * 0.15],
        hollow,
      ),
      pebble(
        [e * hx * 0.34, h * FOSSA.up, deep(FOSSA.at)],
        [hx * 0.22, h * 0.17, hz * 0.13],
        hollow,
      ),
      strut(9, 10, bone, (t) => ({
        spot: [
          e * hx * (1.04 + 0.05 * Math.sin(t * Math.PI)),
          h * lerp(0.36, 0.47, t),
          deep(lerp(0.8, 0.55, t)),
        ],
        wide: hx * lerp(0.13, 0.045, t),
        thick: h * lerp(0.13, 0.05, t),
      })),
      pebble([e * hx * NARES.off, h * 0.97, deep(NARES.at)], [hx * 0.055, 1.2, hz * 0.14], hollow),
      strut(20, 12, marrow, (t) => ({
        spot: [
          e * (hx * 0.98 + Math.sin(Math.PI * t ** 0.86) * hx * 0.36 - t ** 2.4 * hx * 0.84),
          lerp(3.4, 1.3, t) * k + 1.5 * k * lump(t, 0.17, 0.06),
          hz * 0.44 - t * (hz * 1.36 + reach),
        ],
        wide: lerp(1.9, 1, t) * k,
        thick: (lerp(3.2, 1.4, t) + 0.8 * lump(t, 0, 0.06)) * k,
        tilt: e * 0.16,
      })),
    );
  b.place(cranium(hx, hz, h), at, s.yaw, { bevel: 0.1 });
  for (const p of list) b.place(p, at, s.yaw, { bevel: 0.08 });
}

interface Root {
  back: number;
  wide: number;
}
const ROOTS = { cleared: { back: 1.18, wide: 0.27 }, upright: { back: 0.3, wide: 0.5 } };
interface Joint {
  hx: number;
  hz: number;
  h: number;
  worn: boolean;
  kept: number;
  own: number;
  root: Root;
}
const DRUM = {
  rows: [0, 0.05, 0.14, 0.3, 0.5, 0.7, 0.86, 0.95, 1],
  sides: 30,
  toppled: { wide: 1.08, waist: 0.18, upper: 0.66, lower: 0.66 },
  lying: { wide: 1.13, waist: 0.17, upper: 0.5, lower: 0.92 },
};
const PLATE: readonly V2[] = [
  [0.4, 0.05],
  [0.44, 0.016],
  [0.64, 0.044],
  [0.86, 0.034],
  [0.9, -0.012],
];
const DORSAL = { full: 19, bare: 9, toppled: 0.55 };

function drum({ hx, hz, h, worn, own }: Joint): Poly {
  const { rows, sides } = DRUM;
  const { wide, waist, upper: over, lower: under } = DRUM[worn ? "lying" : "toppled"];
  const r = h / 2;
  const body = (t: number, scale: number, sunk: number): V3[] => {
    const pinch = Math.sin(t * Math.PI) ** 1.4;
    const lip = 0.05 * (lump(t, 0.045, 0.045) + lump(t, 0.955, 0.045)) - (t % 1 ? 0 : 0.045);
    return around(sides, (c, s, i) => {
      const upper = worn && s > 0;
      const bent = s > 0 ? over : under;
      const rough = 1 + 0.012 * Math.sin(i * 1.05 + t * 7 + own * 9);
      const [u, v] = [blunt(c, bent), blunt(s, bent)];
      const across = wide + lip - waist * pinch * (upper ? lerp(1, 0.6, s) : 1);
      const tall = (upper ? 1.035 : 1) + lip - waist * pinch * (upper ? 0.22 : 0.9);
      const canal = upper
        ? ease(0.6, 0.95, s) * (0.1 * lump(c, 0, 0.17) - 0.07 * lump(Math.abs(c), 0.36, 0.1))
        : 0;
      return [
        u * hx * across * rough * scale,
        r + v * r * (tall - canal * scale) * scale,
        lerp(-hz, hz, t) + (t < 0.5 ? 1 : -1) * sunk * hz,
      ];
    });
  };
  const p = softly(
    loft(
      [
        ...PLATE.map(([scale, sunk]) => body(0, scale, sunk)),
        ...rows.map((t) => body(t, 1, 0)),
        ...PLATE.toReversed().map(([scale, sunk]) => body(1, scale, sunk)),
      ],
      bone,
    ),
  );
  const last = PLATE.length * 2 + rows.length - 2;
  const flat = new Set(PLATE.flatMap((_, i) => [`r${i}`, `r${last - i}`]));
  for (const f of p.faces) if (flat.has(f.tag)) f.soft = false;
  return p;
}

function processes({ hx, hz, h, kept, own, root }: Joint): Poly[] {
  const r = h / 2;
  const blade = kept > 0.75;
  const paddle = (e: number): Poly => {
    const snapped = e * (own - 0.5) > 0.12;
    const reach = hx * (snapped ? 0.42 : 0.95);
    return softly(
      loft(
        Array.from({ length: 8 }, (_, k): V3[] => {
          const t = k / 7;
          const last = k === 7;
          const w =
            hz * (0.6 - 0.16 * Math.sin(t * Math.PI) + (snapped ? 0 : 0.12 * ease(0.5, 0.9, t)));
          const d = lerp(r * 0.2, 0.6, t ** 0.6) * (last && !snapped ? 0.4 : 1);
          return around(14, (c, s, i) => [
            e *
              (hx * 0.78 +
                t * reach +
                (last && snapped ? 0.12 * hx * Math.sin(i * 2.3 + own * 9) : 0) -
                (snapped ? 0 : t ** 3 * c * c * hx * 0.18)),
            r * 1.04 - t * t * r * 0.3 * (reach / hx) + blunt(s, 0.7) * d * e,
            blunt(c, 0.8) * w * (last && !snapped ? 0.86 : 1) - t * hz * 0.34,
          ]);
        }),
        bone,
      ),
    );
  };
  const arch = (e: number): Poly =>
    softly(
      loft(
        Array.from({ length: 5 }, (_, k): V3[] => {
          const t = k / 4;
          return around(10, (c, s) => [
            e * hx * lerp(0.44, 0.07, t ** 1.4) + blunt(c, 0.8) * lerp(0.17, 0.11, t) * hx,
            lerp(h * 0.88, h * (1.03 + 0.2 * kept), t),
            -blunt(s, 0.8) * hz * root.wide * lerp(0.48, 0.96, t) -
              hz * (root.back - 0.2 + t * 0.2),
          ]);
        }),
        bone,
      ),
    );
  const spine = softly(
    loft(
      Array.from({ length: 9 }, (_, k): V3[] => {
        const t = k / 8;
        const w =
          hz *
          (root.wide * (1 - 0.11 * Math.sin(t * Math.PI)) + (blade ? 0.2 * ease(0.6, 1, t) : 0));
        const d = lerp(0.17, 0.08, t) * hx * (k === 8 && blade ? 0.6 : 1);
        const torn = k === 8 && !blade ? 1 : 0;
        return around(12, (c, s, i) => [
          blunt(c, 0.7) * d,
          h * (1 + 0.18 * kept) +
            t * h * 0.62 * kept +
            torn * h * 0.05 * Math.sin(i * 1.9 + own * 7),
          -blunt(s, 0.8) * w - hz * root.back - t ** 1.5 * hz * 0.7 * kept,
        ]);
      }),
      bone,
    ),
  );
  return [paddle(1), paddle(-1), arch(1), arch(-1), spine];
}

const standsAt = ([x, , z]: V3): boolean =>
  STAGES.some(({ solids }) => solids.some((s) => s.tag === "vertebra" && s.x === x && s.z === z));

export function vertebra(
  b: StageBuilder,
  at: V3,
  yaw: number,
  hx: number,
  hz: number,
  h: number,
): void {
  const own = Math.abs(Math.sin(at[0] * 3.7 + at[2] * 1.3));
  const climbed = standsAt(at);
  const toppled = climbed && at[2] !== 0 && h < DORSAL.full;
  const root = ROOTS[climbed ? "cleared" : "upright"];
  const joint = toppled
    ? { hx, hz: h / 2, h: hz * 2, worn: false, kept: DORSAL.toppled, own, root }
    : { hx, hz, h, worn: climbed, kept: ease(DORSAL.bare, DORSAL.full, h), own, root };
  for (const p of [drum(joint), ...processes(joint)])
    b.place(toppled ? p.turn(-Math.PI / 2, 0, 0).move(0, h / 2, hz) : p, at, yaw, { bevel: 0.1 });
}

const plume = (): Poly =>
  merge(
    ...Array.from({ length: 4 + Math.floor(rnd() * 4) }, (_, i) => {
      const [u, tall] = [i * 2.4 + span(-0.4, 0.4), span(1.1, 3)];
      const lean = span(0.15, 0.75);
      return lathe(
        [
          [0.13, -0.3],
          [0.1, tall * 0.55],
          [span(0.2, 0.34), tall * 0.78],
          [0.04, tall],
        ],
        4,
        REEF.plume,
      )
        .turn(Math.sin(u) * lean, 0, -Math.cos(u) * lean)
        .move(Math.cos(u) * 0.35, 0, Math.sin(u) * 0.35);
    }),
  );

const clam = (r: number): Poly => {
  const fan = (k: number, y: number, back: number): V3[] =>
    Array.from({ length: 13 }, (_, i): V3 => {
      const a = lerp(-1.9, 1.9, i / 12);
      const ribbed = r * k * (1 + (i % 2 ? 0.07 : -0.04));
      return [Math.sin(a) * ribbed, y * r * (i % 2 ? 1.08 : 1), Math.cos(a) * ribbed - back * r];
    });
  return softly(
    loft([fan(1, -0.12, 0), fan(0.8, 0.26, 0.05), fan(0.4, 0.44, 0.2)], REEF.shell),
  ).turn(span(-0.3, 0.3), span(0, 6.28), rnd() < 0.3 ? Math.PI + span(-0.3, 0.3) : span(-0.4, 0.4));
};

export function strew(b: StageBuilder, stage: Stage): void {
  reseed(907);
  const list: Poly[] = [];
  const lay = (p: Poly, x: number, z: number): void => {
    if (Math.max(Math.abs(x), Math.abs(z)) < stage.half)
      list.push(p.move(x, surfaceAt(stage, x, z), z));
  };
  for (const creek of CREEKS)
    for (let i = 1; i < creek.length; i++) {
      const [[x, z], [u, w]] = [creek[i - 1]!, creek[i]!];
      if (rnd() < 0.45) continue;
      const long = Math.hypot(u - x, w - z) || 1;
      const off = (rnd() < 0.5 ? -1 : 1) * span(6, 11);
      const [px, pz] = [x + (-(w - z) / long) * off, z + ((u - x) / long) * off];
      for (let n = 1 + Math.floor(rnd() ** 2 * 6); n > 0; n--)
        lay(clam(span(0.5, 1) + rnd() ** 4 * 1.7), px + span(-3.4, 3.4), pz + span(-3.4, 3.4));
    }
  for (const s of stage.solids) {
    if (s.tag === "rib" && s.t === "cyl")
      for (let n = 0; n < 2; n++) {
        const a = span(0, 6.28);
        lay(plume(), s.x + Math.cos(a) * (s.r + 0.9), s.z + Math.sin(a) * (s.r + 0.9));
      }
    if ((s.tag !== "vertebra" && s.tag !== "skull") || s.t !== "box") continue;
    for (let n = s.tag === "skull" ? 9 : 4; n > 0; n--) {
      const [e, side] = [rnd() < 0.5 ? 1 : -1, rnd() < 0.5];
      const [lx, lz] = side
        ? [e * (s.hx + span(0.4, 2)), span(-1, 1) * s.hz]
        : [span(-1, 1) * s.hx, e * (s.hz + span(0.4, 2))];
      const [c, q] = [Math.cos(s.yaw), Math.sin(s.yaw)];
      lay(plume(), s.x + lx * c + lz * q, s.z - lx * q + lz * c);
    }
  }
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0.03 });
}

const STAIN: V3 = [0.46, 0.36, 0.24];
const RISE = { low: 0, high: 7 };

export function aged(g: BufferGeometry, stage: Stage): BufferGeometry {
  if (stage.id !== "whalefall") return g;
  const { palette } = LOOKS[stage.id]!;
  const bones = [bone, marrow, porous].map((m) => linear(palette[m]!.color).map(Math.fround));
  const [at, color] = [g.getAttribute("position").array, g.getAttribute("aColor").array];
  for (let v = 0; v < at.length; v += 3) {
    if (!bones.some((c) => c.every((x, k) => x === color[v + k]))) continue;
    const [x, y, z] = [at[v]!, at[v + 1]!, at[v + 2]!];
    const up =
      y - surfaceAt(stage, x, z) + roll(x + y * 0.6, z - y * 0.4, 6, 41) * 3 + roll(x, z, 2.2, 42);
    const old = 1 - ease(RISE.low, RISE.high, up);
    for (let k = 0; k < 3; k++) color[v + k]! *= lerp(1, STAIN[k]!, old);
  }
  return g;
}
