import { MAT, Poly, REEF, loft, merge } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import { cross, sub, unit, type V2, type V3 } from "#/vec.ts";
import type { Block, Part } from "./block.ts";
import { dice } from "./dice.ts";
import type { Weave } from "./fibre.ts";
import { LATTICE } from "./lattice.ts";
import { ease } from "./plan.ts";
import { layers, type Split } from "./shatter.ts";

type Pillar = Extract<Solid, { t: "cyl" }>;

const { trim: clear, heat: tinged } = MAT;
const { rnd, span, reseed } = dice(31);
const SIDES = 6;
const FLAT = 0.74;
const BURIED = LATTICE.buried;
const RIM = { stem: 0.1, blade: 0.07 };
const BRINE = { crest: 0.9, fall: 1.4, tilt: 0.05 };

interface Tip {
  narrow: { from: number; to: number };
  fall: number;
  ridge: number;
  cant: number;
}
const pointed = (r: number): Tip => ({
  narrow: { from: 0.55, to: 0.97 },
  fall: r * span(1.1, 1.7),
  ridge: span(0.12, 0.3),
  cant: span(-0.5, 0.5),
});
const dissolved = (): Tip => ({
  narrow: { from: span(0.6, 0.86), to: span(0.86, 0.98) },
  fall: BRINE.fall * span(0.6, 1),
  ridge: span(0.08, 0.55),
  cant: span(-BRINE.tilt, BRINE.tilt),
});

const STAND: readonly V3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

type Grown = Required<Pick<Part, "poly" | "lattice">>;

function prism(
  r: number,
  h: number,
  mat: number,
  tip: Tip,
  flat = FLAT,
): (stand: (p: Poly) => Poly) => Grown {
  const turn = span(-0.16, 0.16);
  const corners = Array.from({ length: SIDES }, (_, i): V2 => {
    const u = ((i + (i % 2 ? turn : -turn)) / SIDES) * Math.PI * 2;
    return [Math.cos(u), Math.sin(u) * flat];
  });
  const ring = (y: number, wide: number, deep: number, cant = 0): V3[] =>
    corners.map(([x, z]): V3 => [x * r * wide, y + x * r * wide * cant, z * r * deep]);
  const poly = loft(
    [
      ring(0, 1.05, 1.05),
      ring(h * tip.narrow.from, 1, 1),
      ring(h - tip.fall, tip.narrow.to, tip.narrow.to, tip.cant * 0.8),
      ring(h, tip.ridge, 0.8, tip.cant),
    ],
    mat,
  );
  return (stand) => {
    const marks = new Poly();
    for (const p of STAND) marks.vert(p);
    const [foot, ...ends] = stand(marks).pos as [V3, V3, V3, V3];
    const [x, y, z] = ends.map((e) => sub(e, foot)) as [V3, V3, V3];
    return {
      poly: stand(poly),
      lattice: { foot, axes: [x, y, z], corners, r, h, warm: mat === tinged },
    };
  };
}

const LEVELS = [0.24, 0.5, 0.76];

function cloven(
  x: number,
  z: number,
  yaw: number,
  deep: number,
  h: number,
  levels: readonly number[],
  halves: boolean,
): Split | undefined {
  const slope = (): number => span(-0.42, 0.42);
  const cuts = levels.map((t): Split => ({
    at: [x, h * (t + span(-0.06, 0.06)), z],
    way: [slope(), 1, slope()],
  }));
  const across = (): Split => {
    const off = deep * span(-0.3, 0.3);
    return {
      at: [x + Math.sin(yaw) * off, 0, z + Math.cos(yaw) * off],
      way: [Math.sin(yaw), span(-0.06, 0.06), Math.cos(yaw)],
    };
  };
  return layers(cuts, () => (halves ? across() : undefined));
}

interface Draft extends Omit<Block, "stem" | "plan"> {
  plan?: () => Split | undefined;
}

interface Cluster {
  trunks: number;
  away: V2;
  wide: V2;
  flat: number;
}
const CLUSTER: Record<"slender" | "stout", Cluster> = {
  slender: { trunks: 3, away: [0.43, 0.49], wide: [0.72, 0.78], flat: 0.85 },
  stout: { trunks: 4, away: [0.5, 0.56], wide: [0.6, 0.66], flat: 0.9 },
};

export function gypsum(s: Pillar): Block[] {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
  const from = span(0, Math.PI * 2);
  const out = (u: number, away: number): [number, number] => [
    Math.cos(from + u) * s.r * away,
    Math.sin(from + u) * s.r * away,
  ];
  const { trunks, away, wide, flat } = CLUSTER[s.r < 12 ? "slender" : "stout"];
  const step = (Math.PI * 2) / trunks;
  const level = Array.from({ length: trunks * 2 }, (_, i) => {
    const trunk = i < trunks;
    const u = (i % trunks) * step + (trunk ? span(-0.1, 0.1) : step / 2 + span(-0.12, 0.12));
    return {
      u,
      away: trunk ? span(...away) : span(0.76, 0.84),
      wide: trunk ? span(...wide) : span(0.36, 0.44),
      top: s.y1 + BRINE.crest * (trunk ? span(0.2, 1) : span(-0.7, 0.4)),
      halves: trunk,
    };
  });
  const stems = level.map(({ u, away, wide, top, halves }): Draft => {
    const [x, z] = out(u, away);
    const [r, h] = [s.r * wide, top + BURIED];
    const yaw = Math.PI / 2 - (from + u) + span(-0.16, 0.16);
    const shape = prism(
      r,
      h,
      clear,
      dissolved(),
      flat,
    )((p) => p.turn(0, yaw, 0).move(x, -BURIED, z));
    return {
      yaw,
      core: clear,
      parts: [{ ...shape, bevel: RIM.stem }],
      plan: () => cloven(x, z, yaw, r * flat, h, halves ? LEVELS : [0.36, 0.7], halves),
    };
  });
  const leaning = (
    u: number,
    away: number,
    [r, h, lean]: readonly [number, number, number],
    amber: number,
  ): Draft => {
    const [x, z] = out(u, away);
    const mat = rnd() < amber ? tinged : clear;
    const yaw = span(0, Math.PI);
    const shape = prism(
      r,
      h,
      mat,
      pointed(r),
    )((p) =>
      p
        .turn(0, yaw, 0)
        .turn((z / s.r) * lean, 0, (-x / s.r) * lean)
        .move(x, -BURIED, z),
    );
    return {
      yaw,
      core: mat,
      parts: [{ ...shape, bevel: RIM.blade }],
      plan: () => cloven(x, z, yaw, r * FLAT, h, h > s.y1 * 0.5 ? [0.36, 0.7] : [0.5], false),
    };
  };
  const flanks = [0.9, 0.52, 0.76, 0.4, 0.66].map((tall, i) =>
    leaning(
      i * 2.51 + span(-0.24, 0.24),
      span(0.9, 1),
      [s.r * span(0.28, 0.42), s.y1 * (tall + span(-0.07, 0.07)), span(0.05, 0.15)],
      0.45,
    ),
  );
  const beams = Array.from({ length: 6 }, (_, i) =>
    leaning(
      (i / 6) * Math.PI * 2 + span(-0.3, 0.3),
      span(0.86, 0.98),
      [s.r * span(0.1, 0.18), s.y1 * span(0.3, 0.66), span(0.2, 0.56)],
      0.3,
    ),
  );
  const shoots = Array.from({ length: 12 }, (_, i) => {
    const [x, z] = out((i / 12) * Math.PI * 2 + span(-0.2, 0.2), span(0.9, 1.08));
    const [lean, r] = [span(0.5, 1.15), span(0.5, 1.3)];
    const shape = prism(r, span(3, 8.5), rnd() < 0.4 ? tinged : clear, pointed(r));
    const yaw = span(0, 3);
    return shape((p) =>
      p
        .turn(0, yaw, 0)
        .turn((z / s.r) * lean, 0, (-x / s.r) * lean)
        .move(x, -0.8, z),
    );
  });
  for (let i = 0; i < 9; i++) {
    const host = level[i % level.length]!;
    const [x, z] = out(host.u + span(-0.3, 0.3), Math.min(0.94, host.away + host.wide * 0.6));
    const [r, lean] = [span(0.3, 0.7), span(0.1, 0.6)];
    const shape = prism(r, span(1, 1.7), rnd() < 0.35 ? tinged : clear, pointed(r));
    const yaw = span(0, 3);
    stems[i % level.length]!.parts.push({
      ...shape((p) =>
        p
          .turn(0, yaw, 0)
          .turn((z / s.r) * lean, 0, (-x / s.r) * lean)
          .move(x, s.y1 - 0.8, z),
      ),
      bevel: 0,
    });
  }
  const sprays = [0, 3, 6, 9].map((k): Draft => ({
    parts: shoots.slice(k, k + 3).map((shape) => ({ ...shape, bevel: 0 })),
  }));
  return [...stems, ...flanks, ...beams, ...sprays].map(({ plan, ...block }, stem) => ({
    ...block,
    stem,
    plan: plan?.(),
  }));
}

const SPINE = { rows: 26, sides: 18 };

const round = (n: number, at: (u: number) => V3): V3[] =>
  Array.from({ length: n }, (_, i) => at((i / n) * Math.PI * 2));
const smoothed = (p: Poly): Poly => {
  for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
  return p;
};

const ownOf = (s: Pillar): number => Math.abs(Math.sin(s.x * 12.7 + s.z * 4.31));
const overhang = (h: number, y: number): number => Math.max(0, y - h * 0.5) / (h * 0.5 + 14);
const leaning = (s: Pillar, side: number): { top: number; axis: (t: number) => V3 } => {
  const [h, own] = [s.y1, ownOf(s)];
  const top = h + 4 + own * 13;
  return {
    top,
    axis: (t) => [
      side * (overhang(h, t * top) ** 1.8 * 27 - 1.4 * Math.sin(t * 3)) +
        Math.sin(t * 5 + own * 6) * 0.35,
      t * top,
      Math.sin(t * 2.2 + own * 4) * 1.5 * t,
    ],
  };
};

export function rib(s: Pillar, side: number): { poly: Poly; axis: (t: number) => V3 } {
  const own = ownOf(s);
  const { axis } = leaning(s, side);
  const rings = Array.from({ length: SPINE.rows + 1 }, (_, k): V3[] => {
    const t = k / SPINE.rows;
    const [cx, at, cz] = axis(t);
    const y = at - (k === 0 ? 1.5 : 0);
    const knob = 0.42 * Math.exp(-(((t - 0.03) / 0.05) ** 2));
    const r = s.r * (1 - 0.68 * t ** 1.35 + knob - 0.1 * Math.exp(-(((t - 0.16) / 0.07) ** 2)));
    const tip = Math.max(0, (t - 0.9) / 0.1);
    return round(SPINE.sides, (u) => {
      const c = Math.cos(u);
      const groove = 1 - 0.3 * Math.exp(-(((c * side + 1) / 0.22) ** 2)) * Math.min(1, t * 5);
      const rough =
        1 + 0.05 * Math.sin(u * 3 + k * 0.9 + own * 9) + 0.03 * Math.sin(u * 7 - k * 1.7);
      const split = tip * (Math.sin(u * 2.5 + own * 20) * 0.8 + Math.sin(u * 5 + own * 7) * 0.5);
      return [
        cx + c * r * 0.62 * groove * rough,
        y - c * r * overhang(s.y1, y) * side + split,
        cz + Math.sin(u) * r * rough,
      ];
    });
  });
  const poly = smoothed(loft(rings, MAT.main));
  for (const f of poly.faces) {
    const k = Number(f.tag.slice(1));
    if (k < 2 || k > SPINE.rows - 2) f.mat = MAT.second;
  }
  return { poly, axis };
}

const inward = (s: Pillar): { yaw: number; turned: (p: V3) => V3 } => {
  const yaw = s.z < 0 ? -Math.PI / 2 : Math.PI / 2;
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  return { yaw, turned: ([x, y, z]) => [x * c + z * n, y, z * c - x * n] };
};

export const costaWeave = (s: Pillar): Weave => {
  const { turned } = inward(s);
  const { top, axis } = leaning(s, 1);
  return () =>
    ([x, y, z]) => {
      const t = Math.min(1, Math.max(0, (y - s.y0) / top));
      const [cx, , cz] = turned(axis(t));
      return {
        lie: "upright",
        off: [x - s.x - cx, z - s.z - cz],
        along: t * top,
        bared: Math.max(1 - ease(0, 0.08, t), ease(0.84, 1, t), 0.12),
      };
    };
};

export function costa(s: Pillar): Block[] {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
  const { yaw, turned } = inward(s);
  const { poly, axis } = rib(s, 1);
  const cuts = [0.13, 0.27, 0.41, 0.55, 0.69, 0.84].map((t): Split => {
    const at = t + span(-0.03, 0.03);
    const along = unit(sub(axis(at + 0.02), axis(at - 0.02)));
    return {
      at: turned(axis(at)),
      way: turned([along[0] + span(-0.35, 0.35), along[1], along[2] + span(-0.35, 0.35)]),
    };
  });
  return [
    {
      stem: 0,
      yaw,
      core: MAT.frame,
      parts: [{ poly: poly.turn(0, yaw, 0), bevel: 0.1 }],
      plan: layers(cuts),
    },
  ];
}

interface Organ {
  r: number;
  h: number;
  mat: number;
  lean: V3;
}

function pipe({ r, h, mat, lean }: Organ): Poly {
  const [sides, phase, lobes] = [r > 2 ? 12 : 8, span(0, 6), 2 + Math.floor(rnd() * 3)];
  const rows = Math.max(4, Math.round(h / 3.2));
  const lump = Array.from({ length: 40 }, () => span(-0.05, 0.05));
  const ring = (t: number, wide: number, drop = 0): V3[] =>
    round(sides, (u) => {
      const q =
        r *
        wide *
        (1 +
          0.09 * Math.sin(u * lobes + phase + t * 1.4) +
          lump[Math.round(u * 5 + t * 97) % lump.length]!);
      const y = h * t - drop + (t === 1 ? 0.35 * Math.sin(u * 2 + phase) : 0);
      return [Math.cos(u) * q + lean[0] * t * t, y, Math.sin(u) * q + lean[2] * t * t];
    });
  const outer = Array.from({ length: rows + 1 }, (_, k) => {
    const t = k < rows ? (k / (rows - 1)) * 0.95 : 1;
    return ring(t, 0.84 + 0.05 * Math.sin(k * 2.2 + phase) + 0.2 * t ** 5 + 0.2 * (1 - t) ** 6);
  });
  outer[0] = ring(0, 1.1, 1);
  const p = loft(
    [
      ...outer,
      ring(1, 0.86),
      ring(1, 0.6, Math.min(r * 1.1, h * 0.3)),
      ring(1, 0.5, Math.min(r * 2.4, h * 0.5)),
    ],
    mat,
  );
  for (const f of p.faces) {
    const k = f.tag === "cap1" ? rows + 3 : f.tag[0] === "r" ? Number(f.tag.slice(1)) : 0;
    f.soft = k !== rows && f.tag[0] === "r";
    if (k === rows || k === rows - 1) f.mat = REEF.lip;
    if (k > rows + 1) f.mat = REEF.gloom;
  }
  return p;
}

function brain(r: number, h: number): Poly {
  const [phase, sides] = [span(0, 6), 16];
  const fold = (u: number, t: number): number =>
    1 + 0.045 * Math.sin(u * 8 + 3 * Math.sin(t * 7 + phase) + phase);
  return smoothed(
    loft(
      [0, 0.16, 0.36, 0.58, 0.8, 0.95].map((t) =>
        round(sides, (u) => {
          const q = r * Math.sqrt(1 - t * t * 0.98) * fold(u, t);
          return [Math.cos(u) * q, h * t * fold(u + 1, t) - 0.6, Math.sin(u) * q];
        }),
      ),
      REEF.brain,
    ),
  );
}

function table(r: number, way: V3, sag = 1): Poly {
  const [phase, sides, from] = [span(0, 6), r > 5 ? 18 : 14, Math.atan2(way[2], way[0])];
  const lopsided = 0.22 * sag;
  const ring = (wide: number, y: number): V3[] =>
    round(sides, (u) => {
      const q =
        r *
        wide *
        (1 + 0.08 * Math.sin(u * 3 + phase) + 0.05 * Math.sin(u * 7 + phase * 2)) *
        (1 + lopsided * Math.cos(u - from));
      return [
        Math.cos(u) * q,
        y * r + 0.1 * sag * r * wide * Math.sin(u * 2 + phase),
        Math.sin(u) * q,
      ];
    });
  const p = smoothed(
    loft(
      [
        ring(0.16, -0.62),
        ring(0.3, -0.3),
        ring(0.94, -0.06),
        ring(1, 0.03),
        ring(0.9, 0.08),
        ring(0.4, 0.02),
      ],
      REEF.pale,
    ),
  );
  for (const f of p.faces) {
    if (f.tag === "r2") f.soft = false;
    if (f.tag === "r2" || f.tag === "r3") f.mat = REEF.lip;
  }
  return p;
}

const CANOPY = { trunk: 0.95, sag: 0.35, open: 1 };

export function reef(s: Pillar): Block[] {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
  const from = span(0, Math.PI * 2);
  const out = (u: number, away: number): V3 => [
    Math.cos(from + u) * s.r * away,
    0,
    Math.sin(from + u) * s.r * away,
  ];
  const organs = [
    { u: 0, away: 0.06, wide: 0.42, tall: CANOPY.trunk, mat: REEF.tube, plate: 0.8 },
    ...Array.from({ length: 5 }, (_, i) => {
      const open = i === CANOPY.open;
      return {
        u: i * 1.257 + span(-0.1, 0.1),
        away: span(0.52, 0.6),
        wide: span(0.27, 0.36),
        tall: open ? span(0.6, 0.74) : CANOPY.trunk - span(0, 0.03),
        mat: i % 3 === 1 ? REEF.pale : REEF.tube,
        plate: open ? 0 : span(0.5, 0.58),
      };
    }),
    ...Array.from({ length: 5 }, (_, i) => ({
      u: i * 1.257 + 0.63 + span(-0.2, 0.2),
      away: span(0.8, 0.92),
      wide: span(0.15, 0.22),
      tall: span(0.2, 0.46),
      mat: i % 2 ? REEF.pale : REEF.tube,
      plate: 0,
    })),
  ];
  const tubes = organs.map(({ u, away, wide, tall, mat }): Omit<Block, "stem"> => {
    const [x, , z] = out(u, away);
    const [r, h] = [s.r * wide, s.y1 * tall];
    const lean = out(u, away * span(0.02, 0.1));
    const poly = pipe({ r, h, mat, lean }).move(x, 0, z);
    const cuts = (tall > 0.6 ? [0.3, 0.55, 0.78] : [0.5]).map((t): Split => {
      const at = t + span(-0.06, 0.06);
      return {
        at: [x + lean[0] * at * at, h * at, z + lean[2] * at * at],
        way: [span(-0.5, 0.5), 1, span(-0.5, 0.5)],
      };
    });
    return { core: REEF.gloom, parts: [{ poly, bevel: 0, body: true }], plan: layers(cuts) };
  });
  const canopy = organs.flatMap(({ u, away, plate }, i): Block[] => {
    if (!plate) return [];
    const [x, , z] = out(u, away);
    const [r, y] = [s.r * plate, s.y1 - 0.2 - (i ? span(0.1, 0.8) : 0)];
    const turn = span(0, Math.PI);
    const cut = (a: number): Split => ({ at: [x, y, z], way: [Math.cos(a), 0.1, Math.sin(a)] });
    return [
      {
        stem: i,
        core: REEF.pale,
        parts: [
          {
            poly: table(r, out(u, 1), CANOPY.sag).move(x, y, z),
            bevel: 0,
            body: true,
          },
        ],
        plan: { ...cut(turn), low: cut(turn + 1.4) },
      },
    ];
  });
  const mounds = Array.from({ length: 5 }, (_, i): Omit<Block, "stem"> => {
    const [x, , z] = out(i * 1.257 + span(-0.3, 0.3), span(0.8, 0.94));
    const r = s.r * span(0.26, 0.42);
    return { parts: [{ poly: brain(r, r * span(0.8, 1.15)).move(x, 0, z), bevel: 0, body: true }] };
  });
  const shelves = Array.from({ length: 5 }, (_, i): Omit<Block, "stem"> => {
    const { u, away, wide, tall } = organs[1 + i]!;
    const [x, , z] = out(u, away + wide * 0.8);
    return {
      parts: [
        {
          poly: table(s.r * span(0.26, 0.4), out(u, 1)).move(x, s.y1 * tall * span(0.3, 0.74), z),
          bevel: 0,
          body: true,
        },
      ],
    };
  });
  return [
    ...[...tubes, ...mounds, ...shelves].map((block, stem): Block => ({ ...block, stem })),
    ...canopy,
  ];
}

function limb(
  path: readonly V3[],
  thick: (t: number) => number,
  sides: number,
  mat: number,
  tip: number,
): Poly {
  const phase = span(0, 6);
  const p = smoothed(
    loft(
      path.map((at, k) => {
        const way = unit(sub(path[Math.min(path.length - 1, k + 1)]!, path[Math.max(0, k - 1)]!));
        const x = unit(cross(Math.abs(way[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], way));
        const y = cross(way, x);
        const r = thick(k / (path.length - 1)) * (k === path.length - 1 ? 0.45 : 1);
        return round(sides, (u) => {
          const q = r * (1 + 0.12 * Math.sin(u * 2 + phase + k) + 0.06 * Math.sin(u * 3 + k * 2.1));
          const [c, s] = [Math.cos(u) * q, Math.sin(u) * q];
          return [
            at[0] + x[0] * c + y[0] * s,
            at[1] + x[1] * c + y[1] * s,
            at[2] + x[2] * c + y[2] * s,
          ];
        });
      }),
      mat,
    ),
  );
  for (const f of p.faces)
    if (f.tag === "cap1" || (f.tag[0] === "r" && Number(f.tag.slice(1)) >= path.length - 3))
      f.mat = tip;
  return p;
}

export function coral(s: Pillar): Block[] {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
  const [from, tall] = [span(0, Math.PI * 2), s.y1];
  const trunk = (t: number): V3 => [
    Math.sin(t * 2.4 + from) * s.r * 0.3 * t,
    tall * t - (t ? 0 : 1),
    Math.cos(t * 2 + from) * s.r * 0.3 * t,
  ];
  const girth = (t: number): number => s.r * (0.52 - 0.3 * t + 0.5 * Math.max(0, 0.12 - t));
  const stalk: Omit<Block, "stem"> = {
    core: REEF.lip,
    parts: [
      {
        poly: limb(
          [0, 0.05, 0.14, 0.26, 0.4, 0.54, 0.68, 0.8, 0.9, 0.96, 1].map(trunk),
          girth,
          9,
          REEF.stalk,
          REEF.bud,
        ),
        bevel: 0,
        body: true,
      },
    ],
    plan: layers(
      [0.2, 0.42, 0.64, 0.84].map((t): Split => ({
        at: trunk(t + span(-0.03, 0.03)),
        way: [span(-0.5, 0.5), 1, span(-0.5, 0.5)],
      })),
    ),
  };
  const boughs = Array.from({ length: 9 }, (_, i): Omit<Block, "stem"> => {
    const t = 0.18 + i * 0.076 + span(-0.02, 0.02);
    const [u, root] = [from + i * 2.4 + span(-0.3, 0.3), trunk(t)];
    const [reach, rise] = [
      s.r * span(0.95, 1.5) * (1 - t * 0.3),
      Math.min(tall * (1 - t) * 0.95, tall * span(0.2, 0.34)),
    ];
    const at = (k: number): V3 => [
      root[0] + Math.cos(u) * reach * Math.sin(k * 1.4),
      root[1] + rise * k ** 1.7,
      root[2] + Math.sin(u) * reach * Math.sin(k * 1.4),
    ];
    const twig = (k: number, off: number): Poly => {
      const [p, high] = [at(k), rise * span(0.26, 0.42)];
      return limb(
        [0, 0.4, 0.75, 1].map((q): V3 => [
          p[0] + Math.cos(u + off) * s.r * 0.5 * Math.sin(q * 1.4),
          p[1] + high * q ** 1.5,
          p[2] + Math.sin(u + off) * s.r * 0.5 * Math.sin(q * 1.4),
        ]),
        (q) => s.r * (0.12 - 0.06 * q),
        6,
        REEF.stalk,
        REEF.bud,
      );
    };
    return {
      parts: [
        {
          poly: merge(
            limb(
              [0, 0.25, 0.5, 0.72, 0.88, 1].map(at),
              (k) => s.r * (0.21 - 0.11 * k),
              7,
              REEF.stalk,
              REEF.bud,
            ),
            twig(0.42, span(0.8, 1.4)),
            twig(0.62, -span(0.8, 1.4)),
          ),
          bevel: 0,
          body: true,
        },
      ],
    };
  });
  return [stalk, ...boughs].map((block) => ({ ...block, stem: 0 }));
}
