import { MAT, hull, lathe, loft, merge, rod, slab, tube, type Poly } from "#/mech/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { link } from "./props.ts";
import type { StageBuilder } from "./stage-builder.ts";

const { main, second, accent, frame, steel, trim, deep, mark, rubber, edge: iron } = MAT;

const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const H = 46;

const beam = (z: number): number => {
  const t = (z + 150) / 300;
  return (
    25 *
    (t < 0.14
      ? 0.74 + (t / 0.14) * 0.26
      : t > 0.66
        ? Math.max(0.03, 1 - ((t - 0.66) / 0.34) ** 1.9)
        : 1)
  );
};
const sheer = (z: number): number =>
  H + 14 * Math.max(0, (z - 40) / 110) ** 1.7 + 5 * Math.max(0, (-z - 90) / 60) ** 2;

const rakeAt = (z: number): number => Math.max(0, z - 110) * 0.5;

const flank = (z: number): V2[] => {
  const w = beam(z);
  const h = sheer(z);
  const rise = Math.max(0, (z - 96) / 54) ** 2 * 15 + Math.max(0, (-z - 108) / 42) ** 2 * 17;
  const flare = Math.max(0, (z - 50) / 100);
  return [
    [w * 0.42, rise],
    [w * (0.86 - flare * 0.35), rise + 5],
    [w * (1 - flare * 0.32), rise + 13],
    [w * (1 - flare * 0.12), h * 0.62],
    [w, h],
  ];
};

export const halves = { stern: [-150, -18], fore: [26, 150] } as const;

export function wideAt(z: number, y: number): number {
  const side = flank(z);
  if (y <= side[0]![1]) return 0;
  const i = side.findIndex(([, high]) => high > y);
  const [[a, low], [b, high]] = [side[i - 1]!, side[i]!];
  return a + ((b - a) * (y - low)) / (high - low);
}

export const section = (z: number): V3[] => {
  const right = flank(z);
  const rake = rakeAt(z);
  const h = sheer(z);
  return [
    ...right.map(([x, y]): V3 => [x, y, z + rake * (y / h)]),
    ...right.toReversed().map(([x, y]): V3 => [-x, y, z + rake * (y / h)]),
  ];
};

const MOORED = -1;

const hawse = (): Poly =>
  merge(
    lathe(
      [
        [2.3, -2],
        [3.5, -2],
        [3.7, 0.5],
        [3.2, 1.2],
        [2.5, 1.2],
        [2.1, 0.5],
        [2.1, -2],
      ],
      20,
      iron,
      "z",
      [false, false],
    ),
    lathe(
      [
        [2.2, -0.5],
        [2.2, -0.3],
      ],
      20,
      deep,
      "z",
    ),
  );

function bower(): Poly {
  const fluke = merge(
    slab(
      [
        [2.2, -16.4],
        [5.6, -16],
        [7.4, -12.6],
        [7, -7.4],
        [6.2, -6.6],
        [4.6, -10],
        [3.6, -13],
      ],
      1.9,
      iron,
      { axis: "z", inset: 0.5, shoulder: 0.5 },
    ),
    slab(
      [
        [4.3, -14.6],
        [5.4, -14.2],
        [6.5, -11.8],
        [6.5, -8.4],
        [5.4, -11],
      ],
      2.7,
      iron,
      { axis: "z", inset: 0.3, shoulder: 0.4 },
    ),
  );
  return merge(
    hull(
      [
        { y: -15, w: 2.6, d: 2.2, c: 0.4 },
        { y: -6, w: 1.9, d: 1.8, c: 0.4 },
        { y: -1.4, w: 1.7, d: 1.6, c: 0.4 },
        { y: 1, w: 2.3, d: 1.2, c: 0.4 },
        { y: 2, w: 1.4, d: 1.1, c: 0.3 },
      ],
      iron,
    ),
    hull(
      [
        { y: -18, w: 6, d: 2.4, c: 0.8 },
        { y: -16.8, w: 9.4, d: 4, c: 1 },
        { y: -14.6, w: 8.2, d: 4.4, c: 1 },
        { y: -13.4, w: 4, d: 3, c: 0.8 },
      ],
      iron,
    ),
    fluke,
    fluke.mirror(),
    lathe(
      [
        [0.8, -1.9],
        [0.8, 1.9],
      ],
      10,
      steel,
      "z",
    ).move(0, -15.6, 0.9),
  )
    .turn(-0.06, 0, 0)
    .move(0, -1.6, 2);
}

function cable(path: readonly V3[]): Poly {
  const runs = path.slice(1).map((to, i) => {
    const from = path[i]!;
    const way: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    return { from, way, long: Math.hypot(...way) };
  });
  const list: Poly[] = [];
  let spare = 0;
  for (const { from, way, long } of runs) {
    for (; spare < long; spare += 2.8) {
      const t = spare / long;
      list.push(
        link(iron)
          .scale(1.9)
          .turn(0, 0, (list.length % 2) * 1.57)
          .turn(-Math.asin(way[1] / long), 0, 0)
          .turn(0, Math.atan2(way[0], way[2]), 0)
          .move(from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t),
      );
    }
    spare -= long;
  }
  return merge(...list);
}

export function hulk(
  b: StageBuilder,
  at: V3,
  yaw: number,
  roll: number,
  seed: number,
  plate: number = main,
  pass = false,
): void {
  const put = (p: Poly, bevel: number): void =>
    b.place(p.turn(roll * 0.28, 0, roll), at, yaw, { bevel });
  const skin = (from: number, to: number, n: number, torn: number): void => {
    const rings = Array.from({ length: n + 1 }, (_, i) => {
      const z = from + ((to - from) * i) / n;
      const ragged = torn < 0 ? i === 0 : torn > 0 ? i === n : false;
      return section(z).map((p, k): V3 =>
        ragged ? [p[0], p[1], p[2] + torn * 9 * (noise(k * 3.1 + seed) - 0.3)] : p,
      );
    });
    const p = loft(rings, plate);
    for (let k = 0; k < n; k++)
      for (const i of [2, 3, 5, 6]) {
        const f = p.cell(k, i);
        const r = noise(k * 7.7 + i * 3.3 + seed);
        if (r < 0.1 && i !== 5) p.recess(f, 2.2, 3, deep);
        else if (r < 0.75) p.panel(f, 0.5, 0.35, 0.12);
      }
    for (const f of p.faces.slice())
      if (f.tag === "cap0" || f.tag === "cap1") {
        if ((f.tag === "cap0" && torn < 0) || (f.tag === "cap1" && torn > 0))
          p.recess(f, 1.6, 26, deep);
      }
    p.seam([0, 15, 0], [0, 1, 0], 2.2, accent, (m) => Math.abs(m[1]) < 0.7);
    p.seam([0, 6.5, 0], [0, 1, 0], 13, second, (m) => Math.abs(m[1]) < 0.8);
    put(p, 0.3);
  };
  skin(...halves.stern, 9, 1);
  skin(...halves.fore, 9, -1);

  const bones: Poly[] = [];
  for (let z = -22; z <= 32; z += 5.4) {
    if (pass && z > -17 && z < 25) continue;
    const s = section(z);
    const cut = 0.45 + 0.55 * noise(z + seed);
    for (const e of [1, -1]) {
      const pts = s.slice(0, 5).map(([x, y, q]): V3 => [x * e * 0.97, y, q]);
      const keep = Math.max(2, Math.round(pts.length * (e > 0 ? cut : 1)));
      bones.push(tube(pts.slice(0, keep), 0.62, frame, 7));
    }
    bones.push(rod([-beam(z) * 0.42, 0.6, z], [beam(z) * 0.42, 0.6, z], 0.7, frame, 7));
    if (noise(z * 2 + seed) > 0.45)
      bones.push(rod([-beam(z) * 0.95, 30, z], [beam(z) * 0.95, 29, z], 0.5, frame, 7));
  }
  if (!pass)
    for (const x of [-20, 0, 20])
      bones.push(rod([x, x ? 14 : 0.4, -26], [x, x ? 14 : 0.4, 34], 0.8, steel, 7));
  if (!pass)
    bones.push(
      tube(
        [
          [-24, 34, -20],
          [-23, 31, 2],
          [-26, 24, 20],
        ],
        0.7,
        steel,
        7,
      ),
      tube(
        [
          [24, H, -20],
          [25, 40, -8],
          [29, 30, 2],
        ],
        0.6,
        steel,
        7,
      ),
    );
  put(merge(...bones), 0.04);

  const decks: Poly[] = [];
  let y = sheer(-104) - 2;
  for (const [w, d, h] of [
    [41, 46, 9],
    [37, 38, 8],
    [33, 30, 8],
    [29, 21, 9],
  ] as V3[]) {
    const p = hull(
      [
        { y, w, d, z: -106, c: 1.4 },
        { y: y + h, w: w - 0.6, d: d - 0.6, z: -106, c: 1.4 },
      ],
      mark,
    );
    const wheel = w === 29;
    for (const dir of [
      [0, 0, 1],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, -1],
    ] as V3[]) {
      const f = p.pick(dir);
      if (wheel) {
        for (const q of p.strips(f, [0, 1, 0], 3).slice(1, 2))
          p.strips(q, dir[2] ? [1, 0, 0] : [0, 0, 1], 7).forEach((g) =>
            p.recess(g, 0.35, 0.6, deep),
          );
      } else
        p.strips(f, dir[2] ? [1, 0, 0] : [0, 0, 1], Math.round((dir[2] ? w : d) / 4.6)).forEach(
          (g, i) =>
            noise(i * 5.3 + w + dir[0]) < 0.62
              ? p.recess(g, 1.4, 0.5, deep)
              : p.panel(g, 0.5, 0.15),
        );
    }
    decks.push(
      p,
      slab(
        [
          [-d / 2 - 1.4, y + h],
          [d / 2 + 1.4, y + h],
          [d / 2 + 1.4, y + h + 0.7],
          [-d / 2 - 1.4, y + h + 0.7],
        ],
        w + 3.4,
        trim,
        { inset: 0.1 },
      ).move(0, 0, -106),
    );
    const rails: Poly[] = [];
    for (const e of [-1, 1]) {
      for (const u of [1.0, 1.9])
        rails.push(
          tube(
            [
              [e * (w / 2 + 1.4), y + h + 0.7 + u, -106 - d / 2],
              [e * (w / 2 + 1.4), y + h + 0.7 + u - (noise(w + e) > 0.5 ? 0.8 : 0), -106 + d / 2],
            ],
            0.11,
            steel,
            5,
          ),
        );
      for (let q = 0; q <= d; q += 4)
        rails.push(
          rod(
            [e * (w / 2 + 1.4), y + h + 0.7, -106 - d / 2 + q],
            [e * (w / 2 + 1.4), y + h + 2.6, -106 - d / 2 + q],
            0.1,
            steel,
            5,
          ),
        );
    }
    put(merge(...rails), 0.01);
    y += h + 0.7;
  }
  const foot = sheer(-138);
  for (const [w, d, from, to] of [
    [23, 23, -2, 10],
    [16, 21.6, 10, 20.8],
  ] as const) {
    const p = hull(
      [
        { y: foot + from, w, d, z: -135.4, c: 1.4 },
        { y: foot + to, w: w - 0.8, d: d - 0.8, z: -135.4, c: 1.4 },
      ],
      mark,
    );
    for (const dir of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, -1],
    ] as V3[]) {
      p.strips(p.pick(dir), dir[2] ? [1, 0, 0] : [0, 0, 1], dir[2] ? 3 : 4).forEach((g, i) =>
        i % 2 ? p.recess(g, 1.2, 0.5, deep) : p.panel(g, 0.5, 0.15),
      );
    }
    decks.push(p);
  }
  put(merge(...decks), 0.12);
  const funnel = loft(
    [0, 1, 2, 3].map((k): V3[] =>
      Array.from({ length: 18 }, (_, i): V3 => {
        const a = (i / 18) * Math.PI * 2;
        return [Math.cos(a) * (6.4 - k * 0.3), k * 8, Math.sin(a) * (9.4 - k * 0.5) - k * 1.4];
      }),
    ),
    second,
  );
  for (const f of funnel.faces) if (f.tag[0] === "r") f.soft = true;
  funnel.seam([0, 17, 0], [0, 1, 0], 5, accent);
  funnel.recess(funnel.pick([0, 1, 0], "cap1"), 0.8, 4, deep);
  put(
    merge(
      funnel.move(0, foot + 20, -134),
      rod([0, y, -104], [1.5, y + 30, -106], 0.8, frame, 8),
      rod([-9, y + 19, -105], [10, y + 21, -105], 0.4, frame, 6),
      hull(
        [
          { y: y + 9, w: 11, d: 1.4, z: -103, c: 0.3 },
          { y: y + 11, w: 11, d: 1.4, z: -103, c: 0.3 },
        ],
        trim,
      ),
    ),
    0.08,
  );

  const gear: Poly[] = [];
  for (const z of [-58, 62]) {
    const h = sheer(z);
    const lean = z > 0 ? 9 : 0;
    for (const e of [-1, 1])
      gear.push(
        lathe(
          [
            [1.6, 0],
            [1.3, 34],
            [0.8, 38],
          ],
          12,
          accent,
          "y",
        )
          .turn(0, 0, -lean * 0.02)
          .move(e * 13, h - 1, z),
      );
    gear.push(
      rod([-13, h + 30, z], [13 + lean * 0.7, h + 30, z], 1, accent, 8),
      rod([-12, h + 5, z], [-9, h + 24, z + 46], 0.7, accent, 8),
      rod([13, h + 5, z], [21, h + 2, z - 40], 0.7, accent, 8),
      rod([-12, h + 32, z], [-9, h + 24, z + 46], 0.16, rubber, 5),
    );
    gear.push(
      hull(
        [
          { y: h - 1, w: 24, d: 20, z: z + 26 * Math.sign(z + 1), c: 1 },
          { y: h + 4, w: 24, d: 20, z: z + 26 * Math.sign(z + 1), c: 1 },
        ],
        trim,
      ),
    );
  }
  const z0 = 139;
  gear.push(rod([0, sheer(z0), z0], [0, sheer(z0) + 17, z0 + 3], 0.5, steel, 7));
  const bow = 117;
  const high = sheer(bow) - 11;
  const out = wideAt(bow, high);
  const along = bow + rakeAt(bow) * (high / sheer(bow));
  for (const e of [-1, 1])
    gear.push(
      merge(hawse(), ...(e === MOORED ? [] : [bower()]))
        .turn(0, e * (Math.PI / 2 - 0.32), 0)
        .move(e * out, high, along),
    );
  gear.push(
    cable([
      [MOORED * (out + 1.4), high - 1.4, along + 0.4],
      [MOORED * (out + 3), high - 20, along + 3],
      [MOORED * (out + 9), 3, along + 14],
      [MOORED * (out + 14), 0.4, along + 20],
      [MOORED * (out + 28), 0, along + 28],
    ]),
  );
  for (let q = 0; q < 24; q++)
    gear.push(
      rod(
        [beam(-70) + 0.3, 8 + q * 1.6, -71],
        [beam(-70) + 0.3, 8 + q * 1.6, -68.6],
        0.12,
        steel,
        5,
      ),
    );
  put(merge(...gear), 0.05);
}

export function shed(b: StageBuilder, at: V3, yaw: number, kind: number, seed: number): void {
  const list: Poly[] = [];
  const W = 74 + noise(seed) * 34;
  const D = 58;
  if (kind === 0) {
    const h = 23;
    const p = slab(
      [
        [-W / 2, 0],
        [W / 2, 0],
        [W / 2, h],
        [0, h + 17],
        [-W / 2, h],
      ],
      D,
      main,
      { axis: "z", inset: 0 },
    );
    b.place(p, at, yaw, { bevel: 0.2 });
    const front: Poly[] = [];
    for (const e of [-1, 1]) {
      const z = e * (D / 2);
      const door = hull(
        [
          { y: 0, w: 22, d: 0.8, z, c: 0.1 },
          { y: 19, w: 22, d: 0.8, z, c: 0.1 },
        ],
        frame,
      );
      door.recess(door.pick([0, 0, e]), 1, 0.5, deep);
      front.push(
        door,
        hull(
          [
            { y: 0, w: 9, d: 1.4, x: -7, z: z + e * 0.9, c: 0.1 },
            { y: 18.4, w: 9, d: 1.4, x: -7, z: z + e * 0.9, c: 0.1 },
          ],
          accent,
        ),
      );
      for (const x of [-W * 0.36, -W * 0.25, W * 0.25, W * 0.36]) {
        const q = hull(
          [
            { y: 9, w: 6, d: 0.8, x, z, c: 0.1 },
            { y: 18, w: 6, d: 0.8, x, z, c: 0.1 },
          ],
          trim,
        );
        q.strips(q.pick([0, 0, e]), [0, 1, 0], 3).forEach((g) => q.recess(g, 0.3, 0.4, deep));
        front.push(q);
      }
      front.push(
        lathe(
          [
            [0.4, z - 0.8],
            [4.4, z - 0.8],
            [4.4, z + 0.8],
            [0.4, z + 0.8],
          ],
          18,
          deep,
          "z",
        ).move(0, 30, 0),
      );
    }
    for (let k = 0; k < 9; k++)
      for (const e of [-1, 1])
        front.push(
          rod(
            [0, h + 17.5, -D / 2 + (k * D) / 8],
            [(e * W) / 2 + e * 1.4, h - 0.6, -D / 2 + (k * D) / 8],
            0.5,
            k % 4 === 1 ? accent : trim,
            6,
          ),
        );
    front.push(
      hull(
        [
          { y: h + 15, w: 7, d: D * 0.7, c: 0.4 },
          { y: h + 21, w: 7, d: D * 0.7, c: 0.4 },
        ],
        second,
      ),
    );
    b.place(merge(...front), at, yaw, { bevel: 0.06 });
    return;
  }
  const bays = 4;
  const w = W / bays;
  const h = 21;
  for (let k = 0; k <= bays; k++)
    for (let j = 0; j <= 4; j++)
      list.push(
        rod(
          [-W / 2 + k * w, 0, -D / 2 + (j * D) / 4],
          [-W / 2 + k * w, h, -D / 2 + (j * D) / 4],
          0.75,
          frame,
          7,
        ),
      );
  for (let j = 0; j <= 4; j++) {
    const z = -D / 2 + (j * D) / 4;
    list.push(rod([-W / 2, h, z], [W / 2, h, z], 0.6, frame, 6));
    for (let k = 0; k < bays; k++) {
      const x = -W / 2 + k * w;
      if (kind === 2 && noise(k + j * 2.7 + seed) < 0.24) continue;
      list.push(
        rod([x, h, z], [x + 3, h + 12, z], 0.55, frame, 6),
        rod([x + 3, h + 12, z], [x + w, h, z], 0.55, frame, 6),
        rod([x + 3, h + 12, z], [x + w * 0.5, h, z], 0.32, steel, 5),
        rod([x + w * 0.62, h + 5, z], [x + w * 0.5, h, z], 0.32, steel, 5),
      );
    }
  }
  b.place(merge(...list), at, yaw, { bevel: 0.04 });
  const cover: Poly[] = [];
  for (let k = 0; k < bays; k++)
    for (let j = 0; j < 4; j++) {
      const x = -W / 2 + k * w;
      const z = -D / 2 + ((j + 0.5) * D) / 4;
      const r = noise(k * 3.7 + j * 1.9 + seed);
      if (r > (kind === 1 ? 0.24 : 0.62)) {
        const sag = r < 0.5 ? -1.6 : 0;
        const s = slab(
          [
            [-(w - 3) / 2 - 0.4, 0],
            [(w - 3) / 2 + 0.6, 0],
            [(w - 3) / 2 + 0.6, 0.5],
            [-(w - 3) / 2 - 0.4, 0.5],
          ],
          D / 4 - 0.3,
          second,
          { axis: "z", inset: 0 },
        );
        const ang = Math.atan2(12, w - 3);
        cover.push(
          s
            .scale(1 / Math.cos(ang), 1, 1)
            .turn(0, 0, -ang)
            .move(x + 3 + (w - 3) / 2, h + 6.4 + sag, z),
        );
      }
      if (r > 0.2)
        cover.push(
          slab(
            [
              [0, h],
              [0.4, h],
              [3.4, h + 12],
              [3, h + 12],
            ],
            D / 4 - 0.6,
            r > 0.6 ? trim : deep,
            { axis: "z", inset: 0 },
          ).move(x, 0, z),
        );
    }
  for (const e of [-1, 1]) {
    for (let k = 0; k < bays * 2; k++) {
      const r = noise(k * 9.1 + e + seed);
      if (r < (kind === 1 ? 0.12 : 0.5)) continue;
      const q = hull(
        [
          {
            y: 0,
            w: w / 2 - 0.3,
            d: 0.7,
            x: -W / 2 + (k + 0.5) * (w / 2),
            z: (e * D) / 2,
            c: 0.08,
          },
          {
            y: h * (r > 0.6 ? 1 : 0.55),
            w: w / 2 - 0.3,
            d: 0.7,
            x: -W / 2 + (k + 0.5) * (w / 2),
            z: (e * D) / 2,
            c: 0.08,
          },
        ],
        k % 3 ? main : second,
      );
      if (r > 0.6)
        q.strips(q.pick([0, 0, e]), [0, 1, 0], 4).forEach((g, i) =>
          i === 2 ? q.recess(g, 0.8, 0.4, deep) : q.panel(g, 0.25, 0.1),
        );
      cover.push(q);
    }
    for (let j = 0; j < 4; j++)
      if (noise(j + e * 7 + seed) > 0.3)
        cover.push(
          hull(
            [
              {
                y: 0,
                w: 0.7,
                d: D / 4 - 0.3,
                x: (e * W) / 2,
                z: -D / 2 + ((j + 0.5) * D) / 4,
                c: 0.08,
              },
              {
                y: h,
                w: 0.7,
                d: D / 4 - 0.3,
                x: (e * W) / 2,
                z: -D / 2 + ((j + 0.5) * D) / 4,
                c: 0.08,
              },
            ],
            main,
          ),
        );
  }
  b.place(merge(...cover), at, yaw, { bevel: 0.04 });
}
