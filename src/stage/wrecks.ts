import { MAT, coat, hull, lathe, loft, merge, rod, slab, tube, type Poly } from "#/mech/index.ts";
import type { Solid } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { dice } from "./dice.ts";
import type { StageBuilder } from "./stage-builder.ts";
import { stencil } from "./stencil.ts";

type Hull = Extract<Solid, { t: "box" }>;
type Side = 1 | -1;

const { frame, steel, rubber, trim, mark, deep } = MAT;
const { rnd, span, reseed } = dice(71);

const SLICES = 9;
const SWELL = 1.012;
const HOLD = 5.5;
const LEVEL = {
  bilge: 0.16,
  turn: 0.4,
  foot: 0.27,
  boot: 0.31,
  name: 0.62,
  ports: 0.8,
  sheer: 0.94,
};
const SIDES: readonly Side[] = [1, -1];
const LETTERED: Record<Side, readonly number[]> = { [1]: [5, 6, 7], [-1]: [1, 2, 3] };
const PLATED: Record<Side, number> = { [1]: 2, [-1]: 4 };

interface Wreck {
  s: Hull;
  ship: number;
  high: number;
  rag: (k: number) => number;
  open: Set<string>;
}

const zAt = ({ s }: Wreck, k: number): number => -s.hz + (2 * s.hz * k) / SLICES;
const facing = (p: Poly, side: Side): Poly => p.turn(0, (side * Math.PI) / 2, 0);

function shell(w: Wreck): Poly {
  const {
    s: { hx, hz },
    ship,
    high,
    rag,
    open,
  } = w;
  const section = (z: number, k: number): V3[] => {
    const half: [number, number][] = [
      [hx * 0.5, 0],
      [hx * 0.93, high * LEVEL.bilge],
      [hx, high * LEVEL.turn],
      [hx, high],
    ];
    return [
      ...half.map(([x, y]): V3 => [x * k, y, z]),
      ...half.toReversed().map(([x, y]): V3 => [-x * k, y, z]),
    ];
  };
  const [side, sheer, boot, foot] = (["side", "sheer", "boot", "foot"] as const).map((band) =>
    coat(ship, band),
  ) as [number, number, number, number];
  const p = loft(
    Array.from({ length: SLICES + 1 }, (_, i) => {
      const end = i === 0 ? -1 : i === SLICES ? 1 : 0;
      return section(
        -hz + (2 * hz * i) / SLICES,
        end ? 1.02 : 1 + (SWELL - 1) * Math.sin(i * 2.7 + rag(3)),
      ).map(([x, y, z], k): V3 => [x, y, z + end * rag(k + (end + 1) * 9)]);
    }),
    side,
  );
  for (let k = 0; k < SLICES; k++) {
    for (const e of SIDES) {
      const f = p.cell(k, PLATED[e]);
      if (rnd() < 0.34 && !LETTERED[e].includes(k)) {
        p.recess(f, 0.5, 0.7, deep);
        open.add(`${e}${k}`);
      } else for (const q of p.strips(f, [0, 1, 0], 2)) p.panel(q, 0.16, 0.12, 0.03);
      p.panel(p.cell(k, e > 0 ? 1 : 5), 0.24, 0.1, 0.03);
    }
    if (rnd() < 0.6) p.panel(p.cell(k, 3), 0.6, 0.12, 0.03, frame);
  }
  const upright = (n: V3): boolean => Math.abs(n[0]) > 0.7;
  p.seam([0, high * LEVEL.boot, 0], [0, 1, 0], high * 0.08, boot, upright);
  p.seam([0, high * LEVEL.sheer, 0], [0, 1, 0], high * 0.05, sheer, upright);
  p.paint(
    foot,
    (n, f) => f.mat === side && Math.abs(n[0]) > 0.3 && p.center(f)[1] < high * LEVEL.foot,
  );
  p.paint(sheer, (n, f) => f.mat === side && upright(n) && p.center(f)[1] > high * LEVEL.sheer);
  for (const f of p.faces.slice())
    if (f.tag === "cap0" || f.tag === "cap1") p.recess(f, 0.9, HOLD, deep);
  return p;
}

function hold({ s: { hx, hz }, high }: Wreck, e: Side): Poly {
  const decks = [0.3, 0.62].map((t) =>
    slab(
      [
        [-4.6, high * t - 0.25],
        [0, high * t - 0.25],
        [0.6, high * t + 0.1],
        [-4.6, high * t + 0.25],
      ],
      hx * 1.8,
      frame,
      { inset: 0.1 },
    )
      .turn(0, e > 0 ? 0 : Math.PI, 0)
      .move(0, 0, e * (hz - 0.9)),
  );
  const posts = [-hx * 0.55, 0, hx * 0.5].map((x) =>
    hull(
      [
        { y: high * 0.06, w: 0.6, d: 0.9, x, z: e * (hz - 2), c: 0.1 },
        { y: high - 0.8, w: 0.6, d: 0.9, x, z: e * (hz - 2), c: 0.1 },
      ],
      steel,
    ),
  );
  const cables = Array.from({ length: 5 }, () => {
    const [x, y] = [span(-hx * 0.8, hx * 0.8), span(high * 0.3, high * 0.95)];
    return tube(
      [
        [x, y, e * (hz - 3)],
        [x + span(-0.4, 0.4), y - span(0.2, 1), e * (hz - 0.4)],
        [x + span(-1, 1), y - span(1, 3.4), e * (hz - 0.2)],
      ],
      0.09,
      rubber,
      4,
    );
  });
  return merge(...decks, ...posts, ...cables);
}

function rail({ s: { hx, hz }, ship, high, rag }: Wreck, e: Side): Poly[] {
  const n = Math.round(hz / 2.6);
  const tall = (q: number): number =>
    Math.min(
      4.6,
      0.7 + (Math.sin(q * 0.55 + rag(1) * 9 + e) + 0.6 * Math.sin(q * 1.7 + rag(2) * 9 + e)) * 1.9,
    );
  const lean = e * 0.35;
  return Array.from({ length: n }, (_, k) => {
    const [z0, z1] = [-hz + (2 * hz * k) / n, -hz + (2 * hz * (k + 1)) / n];
    const [u, v] = [Math.max(-0.2, tall(k)), Math.max(-0.2, tall(k + 1))];
    if (u < 0.3 && v < 0.3) return [];
    const foot: V3[] = [
      [e * (hx - 0.32), high - 0.6, z0],
      [e * (hx + 0.02), high - 0.6, z0],
      [e * (hx + 0.02), high - 0.6, z1],
      [e * (hx - 0.32), high - 0.6, z1],
    ];
    const top: V3[] = [
      [e * (hx - 0.3) + lean, high + u, z0],
      [e * hx + lean, high + u, z0],
      [e * hx + lean, high + v, z1],
      [e * (hx - 0.3) + lean, high + v, z1],
    ];
    const sheet = loft(
      [foot, top].map((r) => (e > 0 ? r : r.toReversed())),
      coat(ship, "sheer"),
    );
    return k % 2
      ? [
          sheet,
          tube(
            [
              [e * (hx - 0.5), high - 0.4, z0],
              [e * (hx - 0.5) + lean * 0.8, high + u + 0.7, z0 + 0.3],
            ],
            0.17,
            frame,
            4,
          ),
        ]
      : [sheet];
  }).flat();
}

function curls({ s: { hx, hz }, ship, high, rag }: Wreck, e: Side): Poly[] {
  return Array.from({ length: SLICES }, (_, k) => {
    const side = k % 3 === 2 ? 0 : k % 3 ? 1 : -1;
    const y = side ? high * (0.3 + 0.075 * k) : high - 0.15;
    const x = side ? side * hx : -hx * 0.8 + (k / SLICES) * hx * 1.6;
    const long = 1.8 + Math.abs(rag(k * 3 + e)) * 1.5;
    const curl = 0.6 + Math.abs(rag(k + 4)) * 0.7;
    const at = (t: number, o: number): V3 =>
      side
        ? [x + side * curl * t * t, y + o * 1.5 * (1 - t * 0.7), e * (hz - 0.4 + long * t)]
        : [x + o * 1.5 * (1 - t * 0.7), y + curl * t * t, e * (hz - 0.4 + long * t)];
    const strip = [0, 0.4, 0.75, 1].map((t): V3[] => {
      const [a, b] = [at(t, -1), at(t, 1)];
      const [dx, dy] = side ? [side * 0.22, 0] : [0, 0.22];
      const ring: V3[] = [a, b, [b[0] - dx, b[1] - dy, b[2]], [a[0] - dx, a[1] - dy, a[2]]];
      return (side ? side * e : -e) > 0 ? ring.toReversed() : ring;
    });
    return loft(strip, side ? coat(ship, y < high * LEVEL.foot ? "foot" : "side") : frame);
  });
}

function frames({ s: { hx, hz }, high }: Wreck): Poly[] {
  return Array.from({ length: SLICES * 2 - 1 }, (_, k) => {
    const z = -hz + (hz * (k + 1)) / SLICES;
    return rnd() < 0.2
      ? []
      : SIDES.map((e) =>
          tube(
            [
              [e * hx * 0.94, high * 0.18, z],
              [e * hx * 1.005, high * LEVEL.turn, z],
              [e * hx * 1.005, high * 0.98, z],
            ],
            0.13,
            frame,
            4,
          ),
        );
  }).flat();
}

function signs(w: Wreck): Poly[] {
  const {
    s: { hx },
    ship,
    high,
  } = w;
  const off = hx * SWELL + 0.16;
  const name = `${ship * 37 + 104}`;
  return SIDES.flatMap((e) => {
    const middle = zAt(w, LETTERED[e][1]! + 0.5);
    const cuts = LETTERED[-e as Side]
      .map((k, i) => ({ z: zAt(w, k + 0.5), word: `${i + 1}` }))
      .filter((_, i) => i !== 1);
    return [
      facing(stencil(name, high * 0.24, mark), e).move(e * off, high * LEVEL.name, middle),
      ...cuts.flatMap(({ z, word }) => [
        ...Array.from({ length: Math.floor((high * 0.52) / 1.7) }, (_, i) =>
          facing(
            slab(
              [
                [-0.17, 0],
                [0.17, 0],
                [0.17, 1.05],
                [-0.17, 1.05],
              ],
              0.06,
              mark,
              { axis: "z", inset: 0 },
            ),
            e,
          ).move(e * off, high * 0.41 + i * 1.7, z),
        ),
        facing(stencil(word, 2.4, mark), e).move(e * off, high * LEVEL.name, z + 1.9),
      ]),
    ];
  });
}

function ports(w: Wreck): Poly[] {
  const {
    s: { hx },
    high,
    open,
  } = w;
  const [x, y] = [hx * SWELL, high * LEVEL.ports];
  return SIDES.flatMap((e) =>
    Array.from({ length: SLICES * 2 }, (_, i) => i)
      .filter((i) => !open.has(`${e}${i >> 1}`) && !LETTERED[e].includes(i >> 1))
      .flatMap((i) => {
        const z = zAt(w, i / 2 + 0.25);
        const rim = lathe(
          [
            [0.86, 0],
            [0.86, 0.2],
            [0.5, 0.24],
          ],
          9,
          frame,
          "x",
        );
        rim.pick([1, 0, 0]).mat = deep;
        return [(e > 0 ? rim : rim.turn(0, Math.PI, 0)).move(e * x, y, z)];
      }),
  );
}

function gear({ s: { hx, hz }, ship, high }: Wreck): Poly[] {
  const [sheer, boot] = [coat(ship, "sheer"), coat(ship, "boot")];
  const hatch = (z: number, lid: boolean): Poly => {
    const p = hull(
      [
        { y: high, w: hx * 1.1, d: 9, z, c: 0.3 },
        { y: high + 0.8, w: hx * 1.1, d: 9, z, c: 0.3 },
      ],
      sheer,
    );
    const top = p.pick([0, 1, 0]);
    if (lid) p.strips(top, [0, 0, 1], 4).forEach((q) => p.panel(q, 0.16, 0.12, 0.03, frame));
    else p.recess(top, 0.6, 0.6, deep);
    return p;
  };
  const winch = (z: number, x: number): Poly =>
    merge(
      lathe(
        [
          [0.62, -1.3],
          [0.62, -1.2],
          [0.4, -1.15],
          [0.4, 1.15],
          [0.62, 1.2],
          [0.62, 1.3],
        ],
        9,
        steel,
        "x",
      ).move(x, high + 0.68, z),
      ...[-1.6, 1.6].map((o) =>
        hull(
          [
            { y: high, w: 0.3, d: 1.5, x: x + o, z, c: 0.05 },
            { y: high + 1.2, w: 0.3, d: 0.6, x: x + o, z, c: 0.05 },
          ],
          boot,
        ),
      ),
    );
  const bitts = SIDES.flatMap((e) =>
    [-0.62, -0.1, 0.5].flatMap((t) =>
      [-0.7, 0.7].map((o) =>
        lathe(
          [
            [0.36, high],
            [0.34, high + 0.8],
            [0.5, high + 0.9],
            [0.46, high + 1.05],
          ],
          7,
          frame,
          "y",
        ).move(e * hx * 0.84, 0, hz * t + o),
      ),
    ),
  );
  const boom = rod(
    [-hx * 0.62, high + 0.5, -hz * 0.42],
    [hx * 0.3, high + 0.9, hz * 0.34],
    0.34,
    trim,
    8,
  );
  return [
    hatch(-hz * 0.56, true),
    hatch(hz * 0.52, false),
    winch(-hz * 0.12, hx * 0.5),
    winch(hz * 0.2, -hx * 0.5),
    ...bitts,
    boom,
  ];
}

export function wreck(b: StageBuilder, s: Hull, ship: number): void {
  reseed(977 + ship * 53);
  const own = ship * 6.1 + 2;
  const w: Wreck = {
    s,
    ship,
    high: s.y1,
    rag: (k) => Math.sin(k * 5.3 + own) * 1.5 + Math.sin(k * 11.9 + own) * 0.9,
    open: new Set(),
  };
  const put = (list: Poly[], bevel: number): void =>
    b.place(merge(...list), [s.x, 0, s.z], s.yaw, { bevel });
  put([shell(w)], 0.09);
  put(gear(w), 0.05);
  put(
    SIDES.flatMap((e) => [hold(w, e), ...rail(w, e), ...curls(w, e)]),
    0,
  );
  put([...frames(w), ...ports(w), ...signs(w)], 0);
}
