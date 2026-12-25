type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type P = readonly [number, number];

export interface Etching {
  size: [number, number];
  draw(g: Pen, ink: string): void;
}

function bend(g: Pen, p: readonly P[], closed = false): void {
  const n = p.length;
  const at = (i: number): P => (closed ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!);
  g.moveTo(p[0]![0], p[0]![1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    g.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6,
      b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6,
      c[1] - (d[1] - b[1]) / 6,
      c[0],
      c[1],
    );
  }
}
const line = (g: Pen, p: readonly P[], w: number): void => {
  g.lineWidth = w;
  g.beginPath();
  bend(g, p);
  g.stroke();
};
const straight = (g: Pen, p: readonly P[], w: number): void => {
  g.lineWidth = w;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const within = (g: Pen, shape: () => void, body: () => void): void => {
  g.save();
  g.beginPath();
  shape();
  g.clip();
  body();
  g.restore();
};

const BACK: readonly P[] = [
  [14, 23],
  [22, 19],
  [30, 14],
  [36, 13],
  [48, 9],
  [64, 6],
  [82, 6],
  [94, 9],
  [99, 15],
];
const BELLY: readonly P[] = [
  [99, 15],
  [100, 23],
  [97, 30],
  [84, 34],
  [70, 38],
  [54, 41],
  [38, 38],
  [26, 32],
  [16, 28],
];
const FLUKE: readonly P[] = [
  [17, 25],
  [10, 20],
  [4, 9],
  [-5, 3],
  [-2, 14],
  [2, 22],
  [-3, 31],
  [-8, 41],
  [2, 38],
  [10, 31],
  [17, 27],
];

function whale(g: Pen, q: number): void {
  g.beginPath();
  bend(g, [...BACK, ...BELLY.slice(1)], true);
  g.lineWidth = q * 1.5;
  g.stroke();
  g.beginPath();
  bend(g, FLUKE, true);
  g.fill();
  within(
    g,
    () => bend(g, [...BACK, ...BELLY.slice(1)], true),
    () => {
      for (let i = 0; i < 12; i++)
        line(
          g,
          [
            [14 + i * 4.4, 43],
            [18 + i * 4.4, 34 - (i % 3) * 1.5],
            [23 + i * 4.4, 24 + (i % 4) * 1.8],
          ],
          q * 0.62,
        );
      for (let i = 0; i < 10; i++)
        line(
          g,
          [
            [36 + i * 5.6, 3],
            [39 + i * 5.6, 10],
            [41 + i * 5.6, 14.5 - (i % 3) * 1.6],
          ],
          q * 0.5,
        );
    },
  );
  line(
    g,
    [
      [99, 26.5],
      [88, 28.6],
      [75, 29],
      [69, 30.5],
    ],
    q * 1.1,
  );
  line(
    g,
    [
      [96, 31],
      [86, 34],
      [76, 35.6],
    ],
    q * 0.9,
  );
  for (let i = 0; i < 7; i++)
    straight(
      g,
      [
        [78 + i * 2.8, 33.9 - i * 0.45],
        [78.8 + i * 2.8, 31.4 - i * 0.3],
      ],
      q * 0.7,
    );
  g.beginPath();
  g.arc(71, 26, 1.5, 0, Math.PI * 2);
  g.fill();
  line(
    g,
    [
      [67, 24],
      [71, 22.6],
      [75, 24.2],
    ],
    q * 0.7,
  );
  g.beginPath();
  bend(
    g,
    [
      [62, 33],
      [54, 40],
      [46, 45],
      [44, 42],
      [50, 35],
      [56, 31],
    ],
    true,
  );
  g.fill();
  for (const [a, b] of [
    [4, -8],
    [10, -11],
    [16, -8],
    [21, -2],
  ] as const)
    line(
      g,
      [
        [95, 7],
        [95 + a * 0.5, b * 0.9],
        [95 + a, b],
        [95 + a * 1.35, b + 5],
      ],
      q * 0.8,
    );
}

function sail(g: Pen, x: number, top: number, low: number, a: number, b: number, w: number): void {
  const swell = (low - top) * 0.18;
  const edge = (): void => {
    g.moveTo(x - a, top);
    g.lineTo(x + a, top);
    g.quadraticCurveTo(x + (a + b) / 2 + swell, (top + low) / 2, x + b, low);
    g.quadraticCurveTo(x, low - swell * 1.1, x - b, low);
    g.quadraticCurveTo(x - (a + b) / 2 + swell, (top + low) / 2, x - a, top);
  };
  g.lineWidth = w;
  g.beginPath();
  edge();
  g.stroke();
  within(g, edge, () => {
    for (let i = 0; i < 6; i++)
      straight(
        g,
        [
          [x + b * (0.18 + i * 0.16), top - 4],
          [x + b * (0.26 + i * 0.17), low + 4],
        ],
        w * 0.5,
      );
  });
  straight(
    g,
    [
      [x - a - 4, top],
      [x + a + 4, top],
    ],
    w * 1.5,
  );
}

function ship(g: Pen, q: number): void {
  const hull = (): void => {
    g.moveTo(-104, -20);
    g.quadraticCurveTo(-30, -6, 60, -10);
    g.quadraticCurveTo(94, -14, 116, -28);
    g.quadraticCurveTo(110, 6, 92, 22);
    g.lineTo(-84, 22);
    g.quadraticCurveTo(-104, 6, -104, -20);
  };
  g.beginPath();
  hull();
  g.lineWidth = q * 1.3;
  g.stroke();
  within(g, hull, () => {
    g.fillRect(-120, 6, 260, 30);
    for (let i = 0; i < 9; i++) g.fillRect(-84 + i * 20, -7, 9, 7);
  });
  straight(
    g,
    [
      [112, -26],
      [166, -48],
    ],
    q * 1.6,
  );
  for (const [m, top] of [
    [-62, -168],
    [4, -192],
    [66, -176],
  ] as const)
    straight(
      g,
      [
        [m, -12],
        [m, top],
      ],
      q * 1.6,
    );
  for (const [m, rows] of [
    [
      -62,
      [
        [-156, -128, 13, 18],
        [-122, -84, 20, 27],
      ],
    ],
    [
      4,
      [
        [-180, -150, 15, 21],
        [-144, -100, 24, 31],
        [-94, -40, 33, 38],
      ],
    ],
    [
      66,
      [
        [-164, -136, 14, 20],
        [-130, -90, 22, 29],
        [-84, -36, 31, 35],
      ],
    ],
  ] as const)
    for (const [t, l, a, b] of rows) sail(g, m + 2, t!, l!, a!, b!, q);
  g.beginPath();
  g.moveTo(-64, -76);
  g.lineTo(-64, -26);
  g.lineTo(-122, -22);
  g.quadraticCurveTo(-110, -52, -96, -70);
  g.closePath();
  g.lineWidth = q;
  g.stroke();
  for (const [a, b, c] of [
    [-150, 158, -44],
    [-118, 138, -36],
    [-92, 118, -28],
  ] as const) {
    g.beginPath();
    g.moveTo(72, a);
    g.lineTo(b, c);
    g.quadraticCurveTo(98, c - 26, 78, c - 22);
    g.closePath();
    g.stroke();
  }
  for (const [m, top] of [
    [-62, -168],
    [4, -192],
    [66, -176],
  ] as const) {
    g.beginPath();
    g.moveTo(m, top);
    g.quadraticCurveTo(m - 14, top - 8, m - 26, top - 1);
    g.lineTo(m - 24, top + 8);
    g.quadraticCurveTo(m - 13, top + 1, m, top + 9);
    g.fill();
  }
  for (const [m, l] of [
    [-62, -96],
    [4, -36],
    [66, -34],
  ] as const)
    for (const s of [-16, 16])
      straight(
        g,
        [
          [m + s, -12],
          [m, l - 40],
        ],
        q * 0.5,
      );
}

function sea(g: Pen, x0: number, x1: number, y: number, rows: number, w: number): void {
  for (let r = 0; r < rows; r++) {
    const n = Math.round((x1 - x0) / 34),
      d = (x1 - x0) / n,
      up = y + r * 13;
    g.lineWidth = w * (1 - r * 0.09);
    for (let i = 0; i < n; i++) {
      const a = x0 + (i + (r % 2) * 0.5) * d;
      if ((i * 7 + r * 3) % 5 === 4) continue;
      g.beginPath();
      g.moveTo(a, up);
      g.quadraticCurveTo(a + d * 0.3, up + 9, a + d * 0.62, up + 2);
      g.quadraticCurveTo(a + d * 0.8, up - 5, a + d * 0.95, up - 1);
      g.stroke();
    }
  }
}

function boat(g: Pen, q: number): void {
  g.beginPath();
  g.moveTo(-46, -10);
  g.quadraticCurveTo(0, 2, 48, -14);
  g.quadraticCurveTo(38, 10, 22, 13);
  g.lineTo(-24, 13);
  g.quadraticCurveTo(-40, 9, -46, -10);
  g.fill();
  for (const i of [-26, -12, 2, 15]) {
    g.beginPath();
    g.arc(i, -13, 3.6, 0, Math.PI * 2);
    g.fill();
    straight(
      g,
      [
        [i, -9],
        [i + 3, -1],
      ],
      q * 2.6,
    );
    straight(
      g,
      [
        [i + 2, -4],
        [i - 13, 20],
      ],
      q,
    );
  }
  g.beginPath();
  g.arc(35, -37, 4, 0, Math.PI * 2);
  g.fill();
  straight(
    g,
    [
      [34, -33],
      [31, -20],
      [36, -8],
    ],
    q * 3,
  );
  straight(
    g,
    [
      [33, -30],
      [42, -38],
    ],
    q * 2,
  );
  straight(
    g,
    [
      [22, -45],
      [78, -29],
    ],
    q * 1.1,
  );
}

function twist(g: Pen, a: P, b: P, w: number, ink: string): void {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy),
    n = Math.round(l / (w * 1.7));
  g.save();
  g.translate(a[0], a[1]);
  g.rotate(Math.atan2(dy, dx));
  g.strokeStyle = ink;
  g.lineWidth = w * 0.24;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, s * w * 0.5);
    g.lineTo(l, s * w * 0.5);
    g.stroke();
  }
  for (let i = 0; i <= n; i++) {
    g.beginPath();
    g.moveTo((i / n) * l - w * 0.4, w * 0.5);
    g.quadraticCurveTo((i / n) * l + w * 0.1, 0, (i / n) * l + w * 0.4, -w * 0.5);
    g.stroke();
  }
  g.restore();
}

function star(g: Pen, x: number, y: number, r: number, w: number): void {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      out = i % 2 ? 0.42 : i % 4 ? 0.7 : 1;
    if (i % 2) continue;
    const tip: P = [x + Math.sin(a) * r * out, y - Math.cos(a) * r * out];
    for (const s of [-1, 1]) {
      const b = a + (s * Math.PI) / 8;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(...tip);
      g.lineTo(x + Math.sin(b) * r * 0.32, y - Math.cos(b) * r * 0.32);
      g.closePath();
      g.lineWidth = w;
      if (s > 0) g.fill();
      g.stroke();
    }
  }
}

function place(
  g: Pen,
  draw: (g: Pen, q: number) => void,
  x: number,
  y: number,
  k: number,
  w: number,
  tilt = 0,
): void {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(k, k);
  draw(g, w / k);
  g.restore();
}

const ready = (g: Pen, ink: string): void => {
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineJoin = "round";
  g.lineCap = "round";
};

export const ETCHINGS: Record<string, Etching> = {
  chase: {
    size: [330, 560],
    draw: (g, ink) => {
      ready(g, ink);
      twist(g, [6, 22], [324, 22], 15, ink);
      place(g, ship, 158, 250, 1, 3.4);
      sea(g, 14, 316, 280, 3, 3);
      place(g, whale, 74, 352, 1.95, 3.6, -0.1);
      sea(g, 30, 312, 442, 2, 3);
      place(g, boat, 120, 498, 1.05, 3);
      sea(g, 60, 250, 526, 2, 2.8);
    },
  },
  whale: {
    size: [264, 150],
    draw: (g, ink) => {
      ready(g, ink);
      place(g, whale, 26, 40, 1.85, 4.2, 0.02);
      sea(g, 16, 250, 128, 2, 3.4);
    },
  },
  star: {
    size: [180, 180],
    draw: (g, ink) => {
      ready(g, ink);
      star(g, 90, 90, 80, 3);
      g.lineWidth = 3;
      for (const r of [50, 57]) {
        g.beginPath();
        g.arc(90, 90, r, 0, Math.PI * 2);
        g.stroke();
      }
    },
  },
  rope: {
    size: [320, 24],
    draw: (g, ink) => {
      ready(g, ink);
      twist(g, [4, 12], [316, 12], 17, ink);
    },
  },
};
