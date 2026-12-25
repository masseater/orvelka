import { Bubbles } from "./bubbles.ts";
import { billow, hashed, type Grain } from "./grain.ts";

export type Way = readonly [x: number, z: number];
type V3 = readonly [number, number, number];

export interface Formation {
  floor: number;
  deep: number;
  far: number;
  edge: number;
  thick: number;
  at(x: number, y: number, z: number, fine: number): number;
}

const LUMPS = [
  [6, 0.6],
  [12, 0.27],
  [24, 0.13],
] as const;
const GOLDEN = 2.39996;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ramp = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

class Dice {
  private k = 0;
  private readonly salt: number;

  constructor(salt: number) {
    this.salt = salt;
  }

  roll(): number {
    return hashed(this.k++, this.salt);
  }

  span(a: number, b: number): number {
    return lerp(a, b, this.roll());
  }
}

function heap(at: Bubbles, d: Dice, x: number, z: number, r: number, tall: number): void {
  const heads = Math.min(15, Math.round(3.4 + r / 210));
  for (let k = 0; k < heads; k++) {
    const turn = k * GOLDEN + d.span(-0.4, 0.4);
    const out = Math.sqrt(k / heads) * d.span(0.86, 1.1);
    const high = tall * (1 - 0.86 * Math.min(1, out) ** 1.15) * (k ? d.span(0.6, 1.12) : 1);
    let own = r * lerp(0.44, 0.27, out) * d.span(0.85, 1.12);
    let [px, py, pz] = [
      x + Math.cos(turn) * out * r * 1.15,
      own * d.span(0, 0.3),
      z + Math.sin(turn) * out * r * 0.85,
    ];
    for (;;) {
      at.add(px, py, pz, own);
      const kids = Math.round(d.span(9, 14));
      for (let q = 0; q < kids; q++) {
        const up = d.span(-0.3, 0.95);
        const a = q * GOLDEN + turn;
        const side = Math.sqrt(1 - up * up);
        const kr = own * d.span(0.22, 0.46);
        const reach = own * d.span(0.74, 1.02);
        const y = py + up * reach;
        if (y + kr < 60) continue;
        at.add(px + Math.cos(a) * side * reach, y, pz + Math.sin(a) * side * reach, kr);
      }
      if (py + own * 0.8 > high) break;
      py += own * d.span(0.5, 0.8);
      px += own * d.span(-0.3, 0.3);
      pz += own * d.span(-0.3, 0.3);
      own *= d.span(0.9, 1);
    }
  }
}

function cumulus(sun: Way): Formation {
  const deep = 7200;
  const body = new Bubbles(46000, deep, 420, 260);
  const d = new Dice(41);
  const taken: [number, number, number][] = [];
  const lay = (x: number, z: number, r: number, tall: number): void => {
    taken.push([x, z, r]);
    heap(body, d, x, z, r, tall);
  };
  const away = (turn: number, far: number): Way => {
    const a = Math.atan2(-sun[1], -sun[0]) + turn;
    return [Math.cos(a) * far, Math.sin(a) * far];
  };
  for (const [turn, far, r, tall] of [
    [0.1, 13600, 3300, 5600],
    [-0.27, 16500, 2900, 3700],
    [0.46, 15200, 2400, 2700],
    [2.2, 15500, 2700, 3000],
    [-1.35, 17500, 3000, 3900],
    [1.45, 8200, 1300, 950],
    [-0.75, 6900, 1100, 760],
    [-2.3, 9800, 1700, 1300],
  ] as const)
    lay(...away(turn, far), r, tall);
  const soft = billow(64, [[3, 1]], 61);
  for (let k = 0; k < 14000 && taken.length < 900; k++) {
    const far = Math.sqrt(d.roll()) * 45000;
    const a = d.span(0, Math.PI * 2);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const full = ramp(-0.12, 0.2, slow(soft, x, z, 30000, 0.3));
    const r = lerp(230, 2300, d.roll() ** 3.2) * ramp(600, 6400, far) * lerp(0.4, 1.1, full);
    if (r < 170 || d.roll() > full * 1.3 + 0.1) continue;
    if (taken.some(([p, q, s]) => Math.hypot(p - x, q - z) < (s + r) * 1.2 + 120)) continue;
    lay(x, z, r, r * d.span(0.45, 0.9));
  }
  body.settle();
  const curd = billow(128, LUMPS, 5);
  return {
    floor: 1250,
    deep,
    far: 26000,
    edge: 30,
    thick: 0.034,
    at(x, y, z, fine) {
      const own = body.at(x, y, z);
      if (own < -170) return own + 60;
      const up = ramp(-60, 360, y);
      const big = curd.at(x / 3300, y / 3300, z / 3300) - 0.52;
      let whole = Math.min(own + big * lerp(110, 290, up), y * 0.85 + big * 150 + 20);
      if (fine > 40 || whole < -80 || whole > 130) return whole;
      whole += (curd.at(x / 800 + 0.3, y / 800, z / 800) - 0.5) * lerp(56, 100, up);
      if (fine > 9 || whole < -30 || whole > 50) return whole;
      return whole + (curd.at(x / 210, y / 210 + 0.6, z / 210) - 0.5) * 34;
    },
  };
}

const slow = (curd: Grain, x: number, z: number, wide: number, at: number): number =>
  curd.at(x / wide, at, z / wide) - 0.5;

function streets(sun: Way, climb: number): Formation {
  const [floor, half, flat, mid] = [3000, 56000, 1.7, 250];
  const hole = (floor + mid) / climb;
  const body = new Bubbles(half, 1400, 420, 200);
  const d = new Dice(77);
  const soft = billow(64, [[3, 1]], 15);
  const pitch = 470;
  const count = Math.floor(half / pitch);
  for (let j = -count; j <= count; j++)
    for (let i = -count; i <= count; i++) {
      const [x0, z0] = [
        (i + d.span(-0.36, 0.36)) * pitch,
        (j + d.span(-0.36, 0.36) + (i % 2) * 0.5) * pitch * 0.82,
      ];
      const x = x0 + slow(soft, x0, z0, 19000, 0.2) * 5200;
      const lane = 0.5 + 0.5 * Math.cos((x / 3300) * Math.PI * 2);
      const patch = slow(soft, x0, z0, 26000, 0.7) * 2.2;
      const glare = Math.hypot(x0 - sun[0] * hole, z0 - sun[1] * hole);
      const full = ramp(0.16, 1, lane * 0.95 + patch * 0.8 + 0.02) * ramp(500, 2300, glare);
      if (full < 0.12) continue;
      body.add(
        x0,
        mid * flat + d.span(-60, 60),
        z0,
        pitch * lerp(0.2, 0.72, full * d.span(0.6, 1)),
      );
    }
  body.settle();
  const curd = billow(128, LUMPS, 9);
  return {
    floor,
    deep: 620,
    far: 34000,
    edge: 60,
    thick: 0.012,
    at(x, y, z, fine) {
      const own = body.at(x, y * flat, z);
      if (own < -150) return own;
      const big = curd.at(x / 2100, y / 2100, z / 2100) - 0.5;
      const whole = own + big * 230;
      if (fine > 40 || whole < -60 || whole > 110) return whole;
      return whole + (curd.at(x / 560 + 0.3, y / 560, z / 560) - 0.5) * 96;
    },
  };
}

const GIRTH = [
  [0, 0.03],
  [0.03, 0.064],
  [0.12, 0.098],
  [0.28, 0.114],
  [0.44, 0.1],
  [0.6, 0.068],
  [0.76, 0.038],
  [0.9, 0.021],
  [1, 0.019],
] as const;

const girth = (s: number): number => {
  const k = Math.max(
    1,
    GIRTH.findIndex(([at]) => s <= at),
  );
  const [[a, u], [b, v]] = [GIRTH[k - 1]!, GIRTH[k]!];
  return lerp(u, v, (s - a) / (b - a));
};

function whale(at: Bubbles, d: Dice, [x, y, z]: V3, [hx, hz]: Way, long: number): void {
  const put = (s: number, up: number, side: number, r: number): void =>
    at.add(
      x + (hx * (0.5 - s) - hz * side) * long,
      y + up * long,
      z + (hz * (0.5 - s) + hx * side) * long,
      r * long,
    );
  const spine = (s: number): number =>
    0.05 * Math.sin((0.62 - s) * 3.1) + 0.2 * Math.max(0, s - 0.62) ** 1.4;
  for (let k = 0; k <= 60; k++) {
    const s = k / 60;
    const r = girth(s);
    put(s, spine(s) - 0.12 * r, 0, r);
    if (s < 0.05 || s > 0.72) continue;
    for (let q = 0; q < 6; q++) {
      const a = d.span(-0.1, Math.PI + 0.1);
      const own = r * d.span(0.2, 0.46);
      put(
        s + d.span(-0.01, 0.01),
        spine(s) - 0.12 * r + Math.sin(a) * r * 0.86,
        Math.cos(a) * r * 0.86,
        own,
      );
    }
  }
  for (const e of [-1, 1]) {
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      put(
        1 + 0.075 * t ** 1.5 - 0.012,
        spine(1) + 0.006 + e * t * 0.1,
        e * t * 0.075,
        lerp(0.021, 0.0095, t ** 1.4),
      );
    }
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      put(
        0.27 + 0.2 * t ** 1.15,
        spine(0.27) - 0.07 - 0.13 * t ** 0.9,
        e * (0.07 + 0.08 * t),
        lerp(0.026, 0.012, t) + 0.006 * Math.sin(t * Math.PI),
      );
    }
  }
  for (let k = 0; k < 5; k++) put(0.63 + k * 0.011, spine(0.63) + 0.058 + k * 0.004, 0, 0.014);
}

function sea(sun: Way): Formation {
  const floor = 1500;
  const deep = 5200;
  const over = 4600;
  const body = new Bubbles(46000, 3200, 420, 260);
  const d = new Dice(19);
  const soft = billow(64, [[3, 1]], 23);
  const [ax, az] = [-sun[0], -sun[1]];
  const turn = (a: number): Way => [
    ax * Math.cos(a) - az * Math.sin(a),
    az * Math.cos(a) + ax * Math.sin(a),
  ];
  const [wx, wz] = turn(0.22);
  whale(body, d, [wx * 7600, 1250, wz * 7600], [wz * 0.94 + wx * 0.2, -wx * 0.94 + wz * 0.2], 5600);
  for (let k = 0; k < 420; k++) {
    const far = d.span(17000, 45000);
    const a = d.span(0, Math.PI * 2);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const r = lerp(260, 1900, d.roll() ** 2.4);
    if (d.roll() < ramp(-0.12, 0.2, slow(soft, x, z, 30000, 0.3)))
      heap(body, d, x, z, r, r * d.span(0.35, 0.8));
  }
  body.settle();
  const lead = Math.atan2(sun[1], sun[0]) + 0.5;
  const [c, s] = [Math.cos(lead), Math.sin(lead)];
  const curd = billow(128, LUMPS, 31);
  const ripple = (x: number, y: number, z: number, fine: number): number => {
    const gap = Math.abs(y - over);
    if (gap > 420) return 300 - gap;
    const [u, v] = [x * c + z * s, z * c - x * s];
    const bend = slow(soft, u * 0.8, v * 0.5, 21000, 0.1) * 3.4 + slow(soft, u, v, 5200, 0.6) * 0.5;
    const wave = 0.5 + 0.5 * Math.cos((u / 1150 + bend) * Math.PI * 2);
    const full = ramp(-0.16, 0.24, slow(soft, x, z, 30000, 0.75));
    const split = slow(soft, u * 1.6, v * 0.7, 6200, 0.35) * 1.5;
    const wisp = fine < 60 ? (curd.at(u / 2100, y / 1500, v / 4300) - 0.5) * 1.1 : 0;
    const rise = (wave ** 1.4 * full + split * full + wisp * (0.4 + 0.6 * full) - 0.2) * 300;
    const own = rise - gap;
    return own > 0 ? own * 0.055 : Math.max(-120, own * 0.5);
  };
  return {
    floor,
    deep,
    far: 27000,
    edge: 30,
    thick: 0.03,
    at(x, y, z, fine) {
      if (y > 3000) return ripple(x, y, z, fine);
      const own = body.at(x, y, z);
      if (own < -120) return own + 40;
      const up = ramp(-60, 360, y);
      const big = curd.at(x / 2900, y / 2900, z / 2900) - 0.52;
      const whole = Math.min(own + big * lerp(70, 210, up), y * 0.85 + big * 150 + 20);
      if (fine > 40 || whole < -60 || whole > 110) return whole;
      return whole + (curd.at(x / 700 + 0.3, y / 700, z / 700) - 0.5) * 62;
    },
  };
}

export const FORMATIONS: Record<string, (sun: Way, climb: number) => Formation> = {
  saltpan: cumulus,
  drydock: streets,
  whalefall: sea,
};
