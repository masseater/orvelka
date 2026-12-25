import type { Solid, Stage } from "#/tuning/index.ts";
import type { V2 } from "#/vec.ts";
import { footings } from "./banks.ts";
import { berth } from "./berth.ts";
import { chance, curved, ease, roll, type Plan } from "./plan.ts";
import { tideway } from "./tideway.ts";

export const SITE = { cells: 512, side: 1024, reach: 16, layers: 4, tall: 90, gap: 32 };
export const KIND = { fresh: 0, briny: 0.7, crust: 0.85, raked: 1 };

const FAR = 1e3;
const SPREAD = 34;
const EDGE = 490;
const FOOT = 0.92;
const { cells, side, reach } = SITE;
const pitch = side / cells;
const centre = (i: number): number => ((i + 0.5) / cells - 0.5) * side;
const cellOf = (x: number): number =>
  Math.min(cells, Math.max(0, Math.round((x / side + 0.5) * cells)));

const field = (): Float32Array => new Float32Array(cells * cells).fill(FAR);
const lower =
  (out: Float32Array) =>
  (i: number, d: number): void => {
    if (d < out[i]!) out[i] = d;
  };

function press(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  away: (x: number, z: number) => number,
  mark: (i: number, d: number) => void,
): void {
  const [i0, i1, k0, k1] = [
    cellOf(x0 - SPREAD),
    cellOf(x1 + SPREAD),
    cellOf(z0 - SPREAD),
    cellOf(z1 + SPREAD),
  ];
  for (let k = k0; k < k1; k++)
    for (let i = i0; i < i1; i++) mark(k * cells + i, away(centre(i), centre(k)));
}

function pressPath(out: Float32Array, path: readonly V2[]): void {
  path.forEach((b, i) => {
    const a = path[i - 1];
    if (!a) return;
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const long = dx * dx + dz * dz;
    press(
      Math.min(a[0], b[0]),
      Math.min(a[1], b[1]),
      Math.max(a[0], b[0]),
      Math.max(a[1], b[1]),
      (x, z) => {
        const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / long));
        const [u, v] = [x - a[0] - dx * t, z - a[1] - dz * t];
        return Math.sqrt(u * u + v * v);
      },
      lower(out),
    );
  });
}

function pressArea(out: Float32Array, area: readonly V2[]): void {
  const [xs, zs] = [area.map((p) => p[0]), area.map((p) => p[1])];
  press(
    Math.min(...xs),
    Math.min(...zs),
    Math.max(...xs),
    Math.max(...zs),
    (x, z) => {
      let [near, within] = [Infinity, false];
      area.forEach(([ax, az], i) => {
        const [bx, bz] = area[(i + 1) % area.length]!;
        const [dx, dz] = [bx - ax, bz - az];
        const long = dx * dx + dz * dz || 1;
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / long));
        near = Math.min(near, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2);
        if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) within = !within;
      });
      return Math.sqrt(near) * (within ? -1 : 1);
    },
    lower(out),
  );
}

type Standing = Exclude<Solid, { t: "hill" }>;
const topOf = (s: Standing): number => (s.t === "ramp" ? Math.max(s.h0, s.h1) : s.y1);
const grounded = (s: Standing): boolean => s.t === "ramp" || s.y0 < 1 || s.tag === "ship.house";
const RUSTED = /^(hull|deck|container|gantry|ship\.(stern|bow))$/;

function pressSolid(s: Standing, mark: (i: number, d: number) => void): void {
  const wide = s.t === "cyl" ? s.r : Math.sqrt(s.hx * s.hx + s.hz * s.hz);
  const [c, n] = s.t === "cyl" ? [1, 0] : [Math.cos(s.yaw), Math.sin(s.yaw)];
  press(
    s.x - wide,
    s.z - wide,
    s.x + wide,
    s.z + wide,
    (x, z) => {
      const [dx, dz] = [x - s.x, z - s.z];
      if (s.t === "cyl") return Math.sqrt(dx * dx + dz * dz) - s.r;
      const [u, v] = [Math.abs(dx * c - dz * n) - s.hx, Math.abs(dx * n + dz * c) - s.hz];
      const [p, q] = [Math.max(u, 0), Math.max(v, 0)];
      return Math.sqrt(p * p + q * q) + Math.min(Math.max(u, v), 0);
    },
    mark,
  );
}

export function raze(site: Uint8Array, was: Uint8Array, s: Solid, gone: boolean): void {
  if (s.t === "hill" || !grounded(s)) return;
  const heights = cells * cells * 4 * 2;
  pressSolid(s, (i, d) => {
    if (d <= 0) site[heights + i * 4] = gone ? 0 : was[heights + i * 4]!;
  });
}

export const PANS = {
  turn: 0.21,
  across: [-600, -470, -352, -246, -128, -12, 96, 208, 330, 446, 600],
  shortest: 112,
  longest: 178,
  bank: 3.6,
  wet: 0.5,
  bed: [27, 43],
  wall: 1.5,
};
const haul: V2[][] = [
  [
    [460, -236],
    [300, -214],
    [168, -178],
    [72, -96],
    [-38, -44],
    [-150, -44],
    [-262, -8],
    [-352, -34],
    [-460, -84],
  ],
  [
    [104, 460],
    [128, 330],
    [118, 214],
    [52, 96],
    [36, 22],
    [44, -46],
    [72, -96],
  ],
];
export const HAUL = haul.map(curved);

interface Pan {
  from: number;
  long: number;
  k: number;
  salted: number;
  use: "wet" | "raked" | "crust";
}

const [cosine, sine] = [Math.cos(PANS.turn), Math.sin(PANS.turn)];
const column = (i: number): { left: number; right: number; from: number; long: number } => {
  const long = PANS.shortest + (PANS.longest - PANS.shortest) * chance(i, 0, 11);
  return { left: PANS.across[i]!, right: PANS.across[i + 1]!, from: chance(i, 0, 12) * long, long };
};
const pan = (i: number, k: number): Pan => {
  const { left, right, from, long } = column(i);
  const wet = chance(i, k, 14) < PANS.wet;
  return {
    from,
    long,
    k,
    salted: Math.min(1, Math.max(0, 0.5 - (left + right) / 2200 + (chance(i, k, 13) - 0.5) * 0.7)),
    use: wet ? "wet" : chance(i, k, 15) < 0.6 ? "raked" : "crust",
  };
};

export function rakedBeds(): V2[] {
  const out: V2[] = [];
  for (let i = 0; i + 1 < PANS.across.length; i++) {
    const { left, right, from, long } = column(i);
    for (let k = Math.floor((from - EDGE) / long); k * long - from < EDGE; k++) {
      if (pan(i, k).use !== "raked") continue;
      for (let u = left + PANS.bed[0]! / 2; u < right - PANS.bed[0]! / 2; u += PANS.bed[0]!)
        for (
          let v = k * long - from + PANS.bed[1]! / 2;
          v < (k + 1) * long - from - PANS.bed[1]! / 4;
          v += PANS.bed[1]!
        )
          out.push([u * cosine + v * sine, v * cosine - u * sine]);
    }
  }
  return out.filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < EDGE - 40);
}

const COLLAR = { wide: 2.8, rough: 1.8 };

const saltworks = (stage: Stage): Plan => {
  const walled = (v: number, long: number): number => {
    const at = v / long - Math.floor(v / long);
    return Math.min(at, 1 - at) * long;
  };
  const known = new Map<number, Pan>();
  return {
    ways: HAUL,
    piles: footings(stage),
    spot(x, z, o) {
      const [px, pz] = [
        x + roll(x, z, 74, 1) * 5 + roll(x, z, 17, 2) * 1.6,
        z + roll(x, z, 74, 3) * 5 + roll(x, z, 17, 4) * 1.6,
      ];
      const [u, v] = [px * cosine - pz * sine, px * sine + pz * cosine];
      const i = PANS.across.findIndex((edge) => u < edge) - 1;
      const { left, right, from, long } = column(i);
      const k = Math.floor((v + from) / long);
      const key = i * 64 + k + 32;
      const { use, salted } = known.get(key) ?? known.set(key, pan(i, k)).get(key)!;
      const wall = Math.min(u - left, right - u, walled(v + from, long)) - PANS.bank;
      const bed =
        Math.min(walled(u - left, PANS.bed[0]!), walled(v + from, PANS.bed[1]!)) - PANS.wall;
      const collar = o.pile - COLLAR.wide - COLLAR.rough * roll(x, z, 12, 7);
      return {
        shore: Math.min(use === "raked" ? Math.min(wall, bed) : wall, o.way - 11, o.hill, collar),
        kind: use === "wet" ? KIND.fresh + (KIND.briny - KIND.fresh) * salted : KIND[use],
        way: o.way + roll(x, z, 23, 5) * 1.2,
        stain: Math.exp(-Math.max(0, o.iron + roll(x, z, 9, 6) * 3) / 7),
      };
    },
  };
};

const PLANS: Record<string, (stage: Stage) => Plan> = {
  saltpan: saltworks,
  drydock: berth,
  whalefall: tideway,
};

const TAIL = { step: 3, paces: 13, tallest: 16, run: 2.4 };

function tails(tops: Float32Array, stood: Float32Array, [wx, wz]: V2): Float32Array {
  const out = new Float32Array(cells * cells);
  const [dx, dz] = [(wx * TAIL.step) / pitch, (wz * TAIL.step) / pitch];
  for (let k = 0, i = 0; k < cells; k++)
    for (let j = 0; j < cells; j++, i++) {
      const from = tops[i]! > 0 ? stood : tops;
      for (let n = 1; n <= TAIL.paces; n++) {
        const [u, v] = [Math.round(j - dx * n), Math.round(k - dz * n)];
        if (u < 0 || v < 0 || u >= cells || v >= cells) break;
        const tall = Math.min(TAIL.tallest, from[v * cells + u]!);
        out[i] = Math.max(out[i]!, 1 - (n * TAIL.step) / (tall * TAIL.run + 1e-6));
      }
    }
  return out;
}

const DECKED = /^(quay|ramp)$/;
const HUNG = /^(beam|ship)/;
const LATTICED = /^(gantry|scaffold)$/;
const SHEER = 0.42;
const OVERRUN = 6;
const decked = (s: Standing): Standing => (s.t === "ramp" ? { ...s, hz: s.hz + OVERRUN } : s);

export function survey(stage: Stage, hues: readonly number[]): Uint8Array {
  const plan = PLANS[stage.id]?.(stage);
  const [ways, hills, solids, irons, shores] = [field(), field(), field(), field(), field()];
  const piles = field();
  const [decks, perches] = [field(), field()];
  const stood = new Float32Array(cells * cells);
  for (const path of plan?.ways ?? []) pressPath(ways, path);
  for (const area of plan?.piles ?? []) pressArea(piles, area);
  const [tops, hue] = [new Float32Array(cells * cells), new Uint32Array(cells * cells)];
  const sheer = new Float32Array(cells * cells).fill(1);
  stage.solids.forEach((s, own) => {
    if (s.t === "hill")
      press(
        s.x - s.r,
        s.z - s.r,
        s.x + s.r,
        s.z + s.r,
        (x, z) => Math.sqrt((x - s.x) ** 2 + (z - s.z) ** 2) - s.r * FOOT,
        lower(hills),
      );
    if (s.t === "hill") return;
    if (!grounded(s)) {
      if (s.t !== "ramp" && !HUNG.test(s.tag))
        pressSolid(s, (i, d) => {
          perches[i] = Math.min(perches[i]!, d);
          if (d <= 0) stood[i] = Math.max(stood[i]!, s.y1 - s.y0);
        });
      return;
    }
    const [top, rusty] = [topOf(s), RUSTED.test(s.tag)];
    if (DECKED.test(s.tag)) pressSolid(decked(s), lower(decks));
    pressSolid(s, (i, d) => {
      if (rusty && d < irons[i]!) irons[i] = d;
      const covers = d <= 0 && top >= tops[i]!;
      if (covers || (d < solids[i]! && tops[i] === 0)) {
        hue[i] = hues[own]!;
        sheer[i] = LATTICED.test(s.tag) ? SHEER : 1;
      }
      if (d < solids[i]!) solids[i] = d;
      if (covers) tops[i] = top;
    });
  });
  const lee = plan?.wind && tails(tops, stood, plan.wind);
  const layer = cells * cells * 4;
  const out = new Uint8Array(layer * SITE.layers);
  const byte = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let k = 0, i = 0; k < cells; k++)
    for (let j = 0; j < cells; j++, i++) {
      const [x, z] = [centre(j), centre(k)];
      const s = plan?.spot(x, z, {
        way: ways[i]!,
        iron: irons[i]!,
        hill: hills[i]!,
        gap: solids[i]!,
        pile: piles[i]!,
      }) ?? { shore: -reach, kind: 0, way: FAR, stain: 0 };
      const shore = Math.min(
        reach,
        Math.max(-reach, Math.min(s.shore, EDGE - Math.max(Math.abs(x), Math.abs(z)))),
      );
      shores[i] = shore;
      out.set(
        [byte(0.5 + shore / (2 * reach)), byte(s.kind), byte(s.way / reach), byte(s.stain)],
        i * 4,
      );
      out.set([0, 0, byte(ease(9, 0, solids[i]!)), byte(lee?.[i] ?? 0)], layer + i * 4);
      out.set(
        [
          byte(tops[i]! / SITE.tall),
          byte(solids[i]! / SITE.gap),
          byte(0.5 - decks[i]! / (2 * reach)),
          byte(ease(9, 0, perches[i]!)),
        ],
        layer * 2 + i * 4,
      );
      out.set(
        [hue[i]! >> 16, (hue[i]! >> 8) & 255, hue[i]! & 255, byte(sheer[i]!)],
        layer * 3 + i * 4,
      );
    }
  for (let k = 0; k < cells; k++)
    for (let j = 0; j < cells; j++) {
      const read = (a: number, b: number): number =>
        shores[Math.min(cells - 1, Math.max(0, b)) * cells + Math.min(cells - 1, Math.max(0, a))]!;
      const o = layer + (k * cells + j) * 4;
      out[o] = byte(0.5 + (read(j + 1, k) - read(j - 1, k)) / (4 * pitch));
      out[o + 1] = byte(0.5 + (read(j, k + 1) - read(j, k - 1)) / (4 * pitch));
    }
  return out;
}

export const roomAt = (stage: Stage, x: number, z: number, r: number, corner = 1): boolean =>
  stage.solids.every(
    (s) =>
      s.t === "hill" ||
      Math.hypot(x - s.x, z - s.z) > r + ("r" in s ? s.r : Math.hypot(s.hx, s.hz) * corner),
  );
