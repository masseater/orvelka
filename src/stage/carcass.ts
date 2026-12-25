import type { BufferGeometry } from "three/webgpu";
import { MAT, REEF, lathe, loft, merge, type Poly } from "#/mech/index.ts";
import { surfaceAt } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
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

const WIDTH: readonly V2[] = [
  [0, 0.5],
  [0.24, 0.66],
  [0.42, 1.04],
  [0.56, 0.94],
  [0.7, 0.82],
  [0.86, 1.04],
  [1, 0.94],
];
const CROWN: readonly V2[] = [
  [0, 0.52],
  [0.26, 0.66],
  [0.5, 0.84],
  [0.76, 1],
  [0.9, 0.9],
  [1, 0.66],
];
const CHIN: readonly V2[] = [
  [0, 0.3],
  [0.3, 0.16],
  [0.6, 0],
  [1, -0.06],
];
const CRANIUM = { rows: 27, sides: 44, front: -1.08, back: 0.96 };
const ORBIT = { at: 0.47, up: -0.04 };
const FOSSA = { at: 0.69, up: 0.3 };
const NAPE = { up: 0.33, rings: [0.95, 0.86, 0.74, 0.62, 0.5, 0.4, 0.31, 0.24, 0.18, 0.16] };

const shield = (q: number, c: number, s: number): number => {
  const side = Math.min(1, Math.abs(c) * 1.6);
  return (
    0.03 * lump(q, 0.95, 0.06) -
    0.07 * lump(q, 0.66, 0.24) * side +
    0.12 * lump(c, 0, 0.12) * Math.max(0, s) * lump(q, 0.66, 0.34) +
    0.13 * lump(q, 0.3, 0.09) * side * lump(s, -0.5, 0.6) -
    (q < 0.17 ? 0.24 : 0)
  );
};

function cranium(hx: number, hz: number, h: number): Poly {
  const { rows, sides, front, back } = CRANIUM;
  const section = (t: number): V3[] => {
    const [w, top, low] = [along(t, WIDTH) * hx, along(t, CROWN) * h, along(t, CHIN) * h];
    const [mid, tall] = [(top + low) / 2, (top - low) / 2];
    const square = ease(0.5, 0.8, t);
    return around(sides, (c, s) => {
      const [side, roof] = [Math.min(1, Math.abs(c) * 1.5), Math.max(0, s)];
      const out =
        1 -
        side * 0.5 * lump(t, ORBIT.at, 0.075) * lump(s, ORBIT.up, 0.3) -
        side * 0.44 * lump(t, FOSSA.at, 0.065) * lump(s, FOSSA.up, 0.34) +
        side * 0.2 * lump(t, 0.46, 0.12) * lump(s, 0.46, 0.2) +
        side * 0.12 * lump(t, 0.87, 0.09) * lump(s, -0.3, 0.4) +
        side * 0.1 * lump(t, 0.6, 0.2) * lump(s, -0.42, 0.18);
      const narrow = 1 - lerp(0.44, 0.34, square) * roof ** 2.4;
      const lift =
        roof *
        (0.04 * lump(t, 0.77, 0.08) +
          0.05 * lump(c, 0, 0.1) * lump(t, 0.6, 0.16) -
          0.09 * lump(Math.abs(c), 0.36, 0.2) * lump(t, 0.93, 0.08));
      return [
        blunt(c, lerp(0.78, 0.62, square)) * w * out * narrow,
        mid + blunt(s, lerp(0.88, 0.66, square)) * tall + lift * h,
        lerp(hz * front, hz * back, t),
      ];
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
        const w = lerp(hx * 0.8, 3.6 * k, t ** 0.72) * (n === 20 ? 0.6 : 1);
        const crown = lerp(h * 0.56, 2.6 * k, t ** 1.55) + Math.sin(t * Math.PI) * h * 0.09;
        const thick = lerp(3.4, 1.3, t) * k;
        return around(40, (c, s) => {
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
      pebble([e * hx * 0.47, h * 0.42, deep(ORBIT.at)], [hx * 0.24, h * 0.15, hz * 0.17], hollow),
      pebble([e * hx * 0.4, h * 0.6, deep(FOSSA.at)], [hx * 0.2, h * 0.17, hz * 0.12], hollow),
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

export function vertebra(
  b: StageBuilder,
  at: V3,
  yaw: number,
  hx: number,
  hz: number,
  h: number,
): void {
  const r = h * 0.42;
  const drum = softly(
    loft(
      Array.from({ length: 13 }, (_, k): V3[] => {
        const t = k / 12;
        const w = 1.08 - 0.27 * Math.sin(t * Math.PI) ** 0.7 - (k === 0 || k === 12 ? 0.07 : 0);
        return around(30, (c, s, i) => [
          c * hx * 0.98 * w * (1 + 0.025 * Math.sin(i * 1.05 + k * 0.4)),
          r + s * r * w * (s > 0 ? 0.92 : 1),
          -hz + 2 * hz * t,
        ]);
      }),
      bone,
    ),
  );
  for (const f of drum.faces.slice())
    if (f.tag === "cap0" || f.tag === "cap1") {
      drum.inset(f, hx * 0.13);
      drum.recess(f, hx * 0.07, 0.24, bone);
    }
  const paddle = (e: number): Poly =>
    softly(
      loft(
        Array.from({ length: 10 }, (_, k): V3[] => {
          const t = k / 9;
          const w = hz * (0.52 - 0.2 * Math.sin(t * Math.PI) + 0.24 * ease(0.55, 0.95, t));
          const d = lerp(2.2, 0.75, t ** 0.7) * (k === 9 ? 0.5 : 1);
          return around(16, (c, s) => [
            e * (hx * 0.7 + t * hx * 1.6),
            r * 1.12 + t * t * h * 0.2 - t * h * 0.1 + blunt(s, 0.7) * d * e,
            blunt(c, 0.8) * w - t * hz * 0.45,
          ]);
        }),
        bone,
      ),
    );
  const arch = (e: number): Poly =>
    softly(
      loft(
        Array.from({ length: 7 }, (_, k): V3[] => {
          const t = k / 6;
          return around(12, (c, s) => [
            e * hx * lerp(0.4, 0.06, t ** 1.6) + blunt(c, 0.8) * lerp(2.5, 1.7, t),
            lerp(r * 1.72, h * 1.16, t),
            -blunt(s, 0.8) * hz * lerp(0.34, 0.46, t) - hz * (0.1 + t * 0.1),
          ]);
        }),
        bone,
      ),
    );
  const spine = softly(
    loft(
      Array.from({ length: 12 }, (_, k): V3[] => {
        const t = k / 11;
        const w = hz * (0.56 - 0.18 * Math.sin(t * Math.PI) + 0.2 * ease(0.7, 1, t));
        const d = lerp(2.1, 1, t) * (k === 11 ? 0.6 : 1);
        return around(16, (c, s) => [
          blunt(c, 0.7) * d,
          h * 1.04 + t * h * 0.66,
          -blunt(s, 0.8) * w - hz * 0.2 - t * t * hz * 0.8,
        ]);
      }),
      bone,
    ),
  );
  for (const p of [drum, paddle(1), paddle(-1), arch(1), arch(-1), spine])
    b.place(p, at, yaw, { bevel: 0.1 });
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
