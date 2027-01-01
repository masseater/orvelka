import { STROKES } from "#/lettering/index.ts";
import { ETCHINGS } from "./scrimshaw.ts";

type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const INK: Record<string, string> = {
  k: "#1b1d22",
  w: "#f2ecde",
  r: "#b3271c",
  y: "#e8b41f",
  b: "#22406f",
  g: "#2f7d6b",
  o: "#dd6a1c",
  s: "#8f969b",
};
const TRACK = 1.7;
const EM = 5;

const wide = (text: string): number =>
  Array.from(text).reduce((a, c) => a + (c === " " ? 3 : (STROKES[c]?.[0] ?? 4)) + TRACK, -TRACK);

function write(
  g: Pen,
  text: string,
  x: number,
  y: number,
  k: number,
  weight: number,
  ink: string,
): void {
  g.strokeStyle = ink;
  g.lineWidth = weight * k;
  g.lineJoin = "miter";
  g.lineCap = "butt";
  g.miterLimit = 3;
  let at = x;
  for (const c of text) {
    const glyph = STROKES[c];
    if (glyph)
      for (const line of glyph[1].split("/")) {
        g.beginPath();
        line.split(" ").forEach((p, i) => {
          const [u, v] = p.split(",").map(Number) as [number, number];
          if (i) g.lineTo(at + u * k, y - v * k);
          else g.moveTo(at + u * k, y - v * k);
        });
        g.stroke();
      }
    at += ((c === " " ? 3 : (glyph?.[0] ?? 4)) + TRACK) * k;
  }
}

const flag: Record<string, (g: Pen, s: number) => void> = {
  a: (g, s) => {
    g.fillStyle = INK.w!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.b!;
    g.beginPath();
    g.moveTo(s * 0.45, 0);
    g.lineTo(s, 0);
    g.lineTo(s * 0.76, s / 2);
    g.lineTo(s, s);
    g.lineTo(s * 0.45, s);
    g.fill();
  },
  b: (g, s) => {
    g.fillStyle = INK.r!;
    g.fillRect(0, 0, s, s);
  },
  c: (g, s) =>
    ["b", "w", "r", "w", "b"].forEach((c, i) => {
      g.fillStyle = INK[c]!;
      g.fillRect(0, (s * i) / 5, s, s / 5 + 1);
    }),
  f: (g, s) => {
    g.fillStyle = INK.w!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.r!;
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s, s / 2);
    g.lineTo(s / 2, s);
    g.lineTo(0, s / 2);
    g.fill();
  },
  h: (g, s) => {
    g.fillStyle = INK.w!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.r!;
    g.fillRect(s / 2, 0, s / 2, s);
  },
  k: (g, s) => {
    g.fillStyle = INK.y!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.b!;
    g.fillRect(s / 2, 0, s / 2, s);
  },
  l: (g, s) => {
    g.fillStyle = INK.y!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.k!;
    g.fillRect(s / 2, 0, s / 2, s / 2);
    g.fillRect(0, s / 2, s / 2, s / 2);
  },
  o: (g, s) => {
    g.fillStyle = INK.y!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.r!;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(s, 0);
    g.lineTo(s, s);
    g.fill();
  },
  s: (g, s) => {
    g.fillStyle = INK.w!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.b!;
    g.fillRect(s * 0.28, s * 0.28, s * 0.44, s * 0.44);
  },
  x: (g, s) => {
    g.fillStyle = INK.w!;
    g.fillRect(0, 0, s, s);
    g.fillStyle = INK.b!;
    g.fillRect(0, s * 0.38, s, s * 0.24);
    g.fillRect(s * 0.38, 0, s * 0.24, s);
  },
};

interface Kind {
  size(arg: string): [number, number];
  draw(g: Pen, w: number, h: number, ink: string, arg: string): void;
}

const KIND: Record<string, Kind> = {
  text: {
    size: (t) => [wide(t) * EM + EM * 2, EM * 10],
    draw: (g, _w, h, ink, t) => write(g, t, EM, h - EM, EM, 1.35, ink),
  },
  num: {
    size: (t) => [wide(t) * 11 + 24, 112],
    draw: (g, _w, h, ink, t) => write(g, t, 12, h - 12, 11, 2, ink),
  },
  box: {
    size: (t) => [wide(t) * EM + EM * 6, EM * 13],
    draw: (g, w, h, ink, t) => {
      g.strokeStyle = ink;
      g.lineWidth = 5;
      g.strokeRect(3, 3, w - 6, h - 6);
      write(g, t, EM * 3, h - EM * 2.5, EM, 1.35, ink);
    },
  },
  bar: {
    size: (t) => [wide(t) * EM + EM * 5, EM * 13],
    draw: (g, w, h, ink, t) => {
      g.fillStyle = ink;
      g.fillRect(0, 0, w, h);
      write(
        g,
        t,
        EM * 2.5,
        h - EM * 2.5,
        EM,
        1.35,
        ink === INK.w || ink === INK.y ? INK.k! : INK.w!,
      );
    },
  },
  hazard: {
    size: (a) => [40 * Number(a || 4), 40],
    draw: (g, w, h, ink) => {
      g.fillStyle = ink;
      g.fillRect(0, 0, w, h);
      g.fillStyle = INK.k!;
      for (let x = -h; x < w + h; x += h) {
        g.beginPath();
        g.moveTo(x, h);
        g.lineTo(x + h, 0);
        g.lineTo(x + h * 1.5, 0);
        g.lineTo(x + h * 0.5, h);
        g.fill();
      }
    },
  },
  line: {
    size: () => [120, 90],
    draw: (g, w, h, ink) => {
      g.strokeStyle = ink;
      g.lineWidth = 8;
      g.beginPath();
      g.arc(w / 2, h / 2, 32, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(8, h / 2);
      g.lineTo(w - 8, h / 2);
      g.stroke();
    },
  },
  draft: {
    size: (t) => [70, 34 * Number(t || 5)],
    draw: (g, w, h, ink, t) => {
      const rows = Number(t || 5);
      g.strokeStyle = ink;
      for (let i = 0; i < rows; i++) {
        const y = h - 4 - i * 34;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(w - 26, y - 3);
        g.lineTo(w - 4, y - 3);
        g.stroke();
        g.beginPath();
        g.moveTo(w - 16, y - 19);
        g.lineTo(w - 4, y - 19);
        g.stroke();
        write(g, String((i * 2 + 2) % 10), 8, y, 2.8, 1.5, ink);
      }
    },
  },
  plimsoll: {
    size: () => [186, 124],
    draw: (g, _w, _h, ink) => {
      g.strokeStyle = ink;
      g.fillStyle = ink;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(52, 66, 31, 0, Math.PI * 2);
      g.stroke();
      g.fillRect(4, 62, 96, 8);
      g.fillRect(14, 4, 76, 8);
      g.fillRect(124, 12, 7, 108);
      [16, 34].forEach((y, i) => {
        g.fillRect(104, y, 24, 6);
        write(g, ["TF", "F"][i]!, i ? 93 : 82, y + 11, 2.2, 1.6, ink);
      });
      [52, 70, 88, 112].forEach((y, i) => {
        g.fillRect(126, y, 30, 6);
        write(g, ["T", "S", "W", "WNA"][i]!, 160, y + 11, 2.2, 1.6, ink);
      });
    },
  },
  arrow: {
    size: () => [90, 60],
    draw: (g, w, h, ink) => {
      g.fillStyle = ink;
      g.beginPath();
      for (const [i, [x, y]] of [
        [4, h / 2 - 8],
        [w - 36, h / 2 - 8],
        [w - 36, 4],
        [w - 4, h / 2],
        [w - 36, h - 4],
        [w - 36, h / 2 + 8],
        [4, h / 2 + 8],
      ].entries()) {
        if (i) g.lineTo(x!, y!);
        else g.moveTo(x!, y!);
      }
      g.fill();
    },
  },
  chev: {
    size: (a) => [34 * Number(a || 3) + 30, 64],
    draw: (g, _w, h, ink, a) => {
      g.fillStyle = ink;
      for (let i = 0; i < Number(a || 3); i++) {
        const x = 3 + i * 34;
        g.beginPath();
        g.moveTo(x, 3);
        g.lineTo(x + 18, 3);
        g.lineTo(x + 42, h / 2);
        g.lineTo(x + 18, h - 3);
        g.lineTo(x, h - 3);
        g.lineTo(x + 24, h / 2);
        g.fill();
      }
    },
  },
  tri: {
    size: () => [72, 66],
    draw: (g, w, h, ink) => {
      g.strokeStyle = ink;
      g.lineWidth = 7;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(w / 2, 6);
      g.lineTo(w - 6, h - 6);
      g.lineTo(6, h - 6);
      g.closePath();
      g.stroke();
      g.fillStyle = ink;
      g.fillRect(w / 2 - 3.5, 24, 7, 18);
      g.fillRect(w / 2 - 3.5, 46, 7, 7);
    },
  },
  anchor: {
    size: () => [96, 112],
    draw: (g, w, h, ink) => {
      g.strokeStyle = ink;
      g.fillStyle = ink;
      g.lineWidth = 9;
      const x = w / 2;
      g.beginPath();
      g.arc(x, 15, 9, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(x, 25);
      g.lineTo(x, h - 8);
      g.moveTo(x - 24, 40);
      g.lineTo(x + 24, 40);
      g.stroke();
      g.beginPath();
      g.arc(x, h - 46, 37, 0.12 * Math.PI, 0.88 * Math.PI);
      g.stroke();
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + s * 46, h - 50);
        g.lineTo(x + s * 22, h - 34);
        g.lineTo(x + s * 45, h - 20);
        g.fill();
      }
    },
  },
  oculus: {
    size: () => [150, 92],
    draw: (g, w, h, ink) => {
      const shape = (k: number): void => {
        g.beginPath();
        g.moveTo(w / 2 - 74 * k, h * 0.56);
        g.quadraticCurveTo(w / 2 - 20 * k, h * 0.56 - 62 * k, w / 2 + 40 * k, h * 0.56 - 26 * k);
        g.lineTo(w / 2 + 74 * k, h * 0.56 - 12 * k);
        g.quadraticCurveTo(w / 2 + 26 * k, h * 0.56 + 52 * k, w / 2 - 74 * k, h * 0.56);
        g.fill();
      };
      g.fillStyle = INK.k!;
      shape(1);
      g.fillStyle = ink;
      shape(0.8);
      g.fillStyle = INK.k!;
      g.beginPath();
      g.arc(w / 2 + 2, h * 0.5, 25, 0, Math.PI * 2);
      g.fill();
    },
  },
  ring: {
    size: () => [96, 96],
    draw: (g, w, h, ink, a) => {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(w / 2, h / 2, 46, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = INK[a[0] ?? "w"] ?? INK.w!;
      g.beginPath();
      g.arc(w / 2, h / 2, 31, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = INK[a[1] ?? "r"] ?? INK.r!;
      g.beginPath();
      g.arc(w / 2, h / 2, 15, 0, Math.PI * 2);
      g.fill();
    },
  },
  wig: {
    size: () => [120, 120],
    draw: (g, w, h, ink) => {
      for (const s of [-1, 1]) {
        g.save();
        g.translate(w / 2, h * 0.62);
        g.rotate(s * 0.66);
        g.fillStyle = ink;
        g.fillRect(-3, -66, 6, 104);
        g.translate(s * 3, -64);
        g.scale(s, 1);
        g.fillStyle = INK.y!;
        g.fillRect(0, 0, 38, 38);
        g.fillStyle = INK.r!;
        g.beginPath();
        g.moveTo(38, 0);
        g.lineTo(38, 38);
        g.lineTo(0, 38);
        g.fill();
        g.restore();
      }
    },
  },
  scrim: {
    size: (a) => ETCHINGS[a]!.size,
    draw: (g, _w, _h, ink, a) => ETCHINGS[a]!.draw(g, ink),
  },
  arc: {
    size: () => [440, 440],
    draw: (g, w, _h, ink, t) => {
      const [top, low] = t.split("+") as [string, string?];
      const r = 190,
        gap = 1.2;
      const round = (text: string, under: boolean): void => {
        const k = Math.min(4.6, (0.72 * r) / (wide(text) * gap)),
          span = (wide(text) * k * gap) / r;
        let run = 0;
        for (const c of text) {
          const own = (c === " " ? 3 : (STROKES[c]?.[0] ?? 4)) + TRACK,
            a = ((run + (own - TRACK) / 2) * k * gap) / r - span / 2;
          g.save();
          g.translate(w / 2, w / 2);
          g.rotate(under ? -a : a);
          write(g, c, (-(own - TRACK) * k) / 2, (under ? r : -r) + k * 3.5, k, 1.7, ink);
          g.restore();
          run += own;
        }
      };
      round(top, false);
      if (low) round(low, true);
    },
  },
  code: {
    size: () => [120, 40],
    draw: (g, w, h, ink) => {
      g.fillStyle = ink;
      let x = 4,
        s = 77;
      while (x < w - 8) {
        s = (Math.imul(s, 1664525) + 1013904223) | 0;
        const a = 2 + ((s >>> 9) % 3) * 2,
          b = 3 + ((s >>> 14) % 3) * 2;
        g.fillRect(x, 4, a, h - 8);
        x += a + b;
      }
    },
  },
  flag: {
    size: () => [80, 80],
    draw: (g, w, _h, _ink, a) => {
      flag[a]?.(g, w);
      g.strokeStyle = INK.k!;
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, w - 3, w - 3);
    },
  },
};

const LETTERED = new Set(["text", "num", "box", "bar", "draft", "plimsoll", "arc"]);

const parse = (key: string): [Kind, string, string] => {
  const [kind, ink, ...arg] = key.split("/");
  const k = KIND[kind!];
  if (!k) throw new Error(`sticker ${key}`);
  return [k, INK[ink!] ?? INK.k!, arg.join("/")];
};

export function aspect(key: string): number {
  const [k, , arg] = parse(key);
  const [w, h] = k.size(arg);
  return w / h;
}

export interface Sheet {
  size: number;
  spots: { key: string; x: number; y: number; w: number; h: number }[];
}

export function layout(keys: readonly string[]): Sheet {
  const pad = 8;
  for (const size of [256, 512, 1024]) {
    const items = keys
      .map((key, i) => {
        const [k, , arg] = parse(key);
        const [w, h] = k.size(arg);
        const fit = Math.min(1, (size - pad * 2) / w);
        return { key, i, w: Math.ceil(w * fit), h: Math.ceil(h * fit) };
      })
      .sort((a, b) => b.h - a.h || a.i - b.i);
    const spots: Sheet["spots"] = Array.from({ length: keys.length });
    let x = pad,
      y = pad,
      tall = 0;
    for (const o of items) {
      if (x + o.w + pad > size) {
        x = pad;
        y += tall + pad;
        tall = 0;
      }
      spots[o.i] = { key: o.key, x, y, w: o.w, h: o.h };
      x += o.w + pad;
      tall = Math.max(tall, o.h);
    }
    if (y + tall + pad <= size) return { size, spots };
  }
  throw new Error("sticker sheet is full");
}

export function draw(sheet: Sheet, g: Pen, turned = false): void {
  for (const s of sheet.spots) {
    const [k, ink, arg] = parse(s.key);
    const [w, h] = k.size(arg);
    g.save();
    g.translate(s.x, s.y);
    g.beginPath();
    g.rect(0, 0, s.w, s.h);
    g.clip();
    g.scale(s.w / w, s.h / h);
    if (turned && LETTERED.has(s.key.split("/")[0]!)) g.transform(-1, 0, 0, 1, w, 0);
    k.draw(g, w, h, ink, arg);
    g.restore();
  }
}
