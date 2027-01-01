import { lettersInUse, tongue } from "#/words.ts";
import { BODY, FIGURE } from "./palette.ts";
import { glyphs, type Glyph } from "./strokes.ts";

const EM = 1000;
const UNIT = 86;

function outline(line: readonly [number, number][], half: number): [number, number][] {
  const pts = line.filter(
    (p, i) => i === 0 || Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) > 0.01,
  );
  const closed =
    pts.length > 3 && Math.hypot(pts[0]![0] - pts.at(-1)![0], pts[0]![1] - pts.at(-1)![1]) < 0.01;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  const dir = (a: readonly [number, number], b: readonly [number, number]): [number, number] => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  pts.forEach((p, i) => {
    const prev = i ? dir(pts[i - 1]!, p) : closed ? dir(pts.at(-2)!, p) : null;
    const next = i + 1 < pts.length ? dir(p, pts[i + 1]!) : closed ? dir(p, pts[1]!) : null;
    const a = prev ?? next!;
    const b = next ?? prev!;
    const nx = -(a[1] + b[1]);
    const ny = a[0] + b[0];
    const l = Math.hypot(nx, ny) || 1;
    const c = Math.max(0.42, (nx / l) * -a[1] + (ny / l) * a[0]);
    const k = half / c;
    left.push([p[0] + (nx / l) * k, p[1] + (ny / l) * k]);
    right.push([p[0] - (nx / l) * k, p[1] - (ny / l) * k]);
  });
  return [...left, ...right.reverse()];
}

class Bytes {
  data: number[] = [];
  u8(v: number): this {
    this.data.push(v & 255);
    return this;
  }
  u16(v: number): this {
    return this.u8(v >> 8).u8(v);
  }
  u32(v: number): this {
    return this.u16(v >>> 16).u16(v & 65535);
  }
  tag(s: string): this {
    for (const c of s) this.u8(c.charCodeAt(0));
    return this;
  }
  pad(): this {
    while (this.data.length % 4) this.u8(0);
    return this;
  }
}

const BINS = 24;

function profile(g: Glyph, half: number): { l: number[]; r: number[] } {
  const l = Array.from({ length: BINS }, () => Infinity);
  const r = Array.from({ length: BINS }, () => -Infinity);
  for (const s of g.strokes)
    s.forEach(([x, y], i) => {
      const [px, py] = s[i - 1] ?? [x, y];
      for (let k = 0; k <= 12; k++) {
        const at = px + ((x - px) * k) / 12;
        const up = py + ((y - py) * k) / 12;
        for (
          let b = Math.max(0, Math.ceil(((up - half) / 8) * BINS - 0.5));
          b < BINS && ((b + 0.5) / BINS) * 8 <= up + half;
          b++
        ) {
          l[b] = Math.min(l[b]!, at - half);
          r[b] = Math.max(r[b]!, at + half);
        }
      }
    });
  return { l, r };
}

function kernPairs(
  list: readonly { g: Glyph; id: number }[],
  half: number,
  side: number,
): [number, number, number][] {
  const kin = (c: number): number => (c >= 65 && c <= 90 ? 1 : c >= 0x30a1 && c <= 0x30fc ? 2 : 0);
  const near = (v: readonly number[], pick: (...n: number[]) => number): number[] =>
    v.map((_, k) => pick(...v.slice(Math.max(0, k - 3), k + 4)));
  const cuts = list
    .filter(({ g }) => kin(g.code))
    .map(({ g, id }) => {
      const { l, r } = profile(g, half);
      return {
        id,
        kin: kin(g.code),
        width: g.width,
        l,
        r,
        wideL: near(l, Math.min),
        wideR: near(r, Math.max),
      };
    });
  const pairs: [number, number, number][] = [];
  for (const a of cuts)
    for (const b of cuts) {
      if (a.kin !== b.kin) continue;
      let sum = 0;
      let least = Infinity;
      for (let k = 0; k < BINS; k++) {
        const gap = a.width - a.r[k]! + b.l[k]! + side * 2;
        least = Math.min(
          least,
          a.width - a.wideR[k]! + b.l[k]! + side * 2,
          a.width - a.r[k]! + b.wideL[k]! + side * 2,
        );
        sum += Math.min(gap, side * 2 + 2.6);
      }
      const loose = sum / BINS - (side * 2 - half * 2) - 0.5;
      const cut = Math.min(loose * 0.7, least - half * 1.1);
      if (cut > 0.2) pairs.push([a.id, b.id, -Math.round(cut * UNIT)]);
    }
  return pairs;
}

export interface Mark {
  x: number;
  width: number;
  strokes: { line: [number, number][]; half: number; edge: [number, number][] }[];
}

export function typeset(text: string, weight = 132): { width: number; marks: Mark[] } {
  const half = weight / 2 / UNIT;
  const side = (weight * 0.7) / UNIT;
  const all = glyphs();
  const list = Array.from(text).map((c, id) => ({
    id,
    g: all.find((g) => g.code === c.codePointAt(0))!,
  }));
  const pairs = kernPairs(list, half, side);
  let x = 0;
  const marks = list.map(({ g }, i) => {
    const at = x + side;
    x += g.width + side * 2 + (pairs.find(([a, b]) => a === i && b === i + 1)?.[2] ?? 0) / UNIT;
    return {
      x: at,
      width: g.width,
      strokes: g.strokes.map((line, k) => {
        const h = k >= g.strokes.length - g.thin ? Math.min(half, 0.52) * 0.8 : half;
        return { line, half: h, edge: outline(line, h) };
      }),
    };
  });
  return { width: x, marks };
}

export function buildFont(weight: number): ArrayBuffer {
  const half = weight / 2 / UNIT;
  const side = weight * 0.7;
  const list = glyphs().sort((a, b) => a.code - b.code);
  const lower = list
    .filter((g) => g.code >= 65 && g.code <= 90)
    .map((g) => ({ ...g, code: g.code + 32 }));
  const full = [...list, ...lower].sort((a, b) => a.code - b.code);
  const glyf = new Bytes();
  const loca: number[] = [0];
  const widths: [number, number][] = [[600, 0]];
  let maxPoints = 0;
  let maxContours = 0;
  loca.push(0, 0);
  widths.push([300, 0]);
  for (const g of full) {
    const contours = g.strokes.map((s, i) =>
      outline(s, i >= g.strokes.length - g.thin ? Math.min(half, 0.52) * 0.8 : half).map(
        ([x, y]) => [Math.round(side + x * UNIT), Math.round(y * UNIT)] as [number, number],
      ),
    );
    const all = contours.flat();
    const x0 = Math.min(...all.map((p) => p[0]));
    const x1 = Math.max(...all.map((p) => p[0]));
    const y0 = Math.min(...all.map((p) => p[1]));
    const y1 = Math.max(...all.map((p) => p[1]));
    glyf.u16(contours.length).u16(x0).u16(y0).u16(x1).u16(y1);
    let n = -1;
    for (const c of contours) glyf.u16((n += c.length));
    glyf.u16(0);
    for (const _ of all) glyf.u8(1);
    let q = 0;
    for (const p of all) {
      glyf.u16(p[0] - q);
      q = p[0];
    }
    q = 0;
    for (const p of all) {
      glyf.u16(p[1] - q);
      q = p[1];
    }
    glyf.pad();
    loca.push(glyf.data.length);
    const tab = g.code >= 48 && g.code <= 57;
    widths.push([Math.round((tab ? 5.1 : g.width) * UNIT + side * 2), x0]);
    maxPoints = Math.max(maxPoints, all.length);
    maxContours = Math.max(maxContours, contours.length);
  }
  const count = widths.length;
  const map: [number, number][] = [
    [32, 1],
    ...full.map((g, i) => [g.code, i + 2] as [number, number]),
  ];
  const groups: [number, number, number][] = [];
  for (const [c, i] of map) {
    const last = groups.at(-1);
    if (last && last[1] + 1 === c && last[2] + (c - last[0]) === i) last[1] = c;
    else groups.push([c, c, i]);
  }
  const cmap = new Bytes()
    .u16(0)
    .u16(1)
    .u16(3)
    .u16(10)
    .u32(12)
    .u16(12)
    .u16(0)
    .u32(16 + groups.length * 12)
    .u32(0)
    .u32(groups.length);
  for (const [a, b, i] of groups) cmap.u32(a).u32(b).u32(i);
  const asc = 860;
  const desc = -160;
  const head = new Bytes()
    .u32(0x10000)
    .u32(0x10000)
    .u32(0)
    .u32(0x5f0f3cf5)
    .u16(3)
    .u16(EM)
    .u32(0)
    .u32(0)
    .u32(0)
    .u32(0)
    .u16(-200)
    .u16(-200)
    .u16(1000)
    .u16(900)
    .u16(0)
    .u16(8)
    .u16(2)
    .u16(1)
    .u16(0);
  const hhea = new Bytes()
    .u32(0x10000)
    .u16(asc)
    .u16(desc)
    .u16(0)
    .u16(1000)
    .u16(0)
    .u16(0)
    .u16(1000)
    .u16(1)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(count);
  const hmtx = new Bytes();
  for (const [w, l] of widths) hmtx.u16(w).u16(l);
  const maxp = new Bytes()
    .u32(0x10000)
    .u16(count)
    .u16(maxPoints)
    .u16(maxContours)
    .u16(0)
    .u16(0)
    .u16(1)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0)
    .u16(0);
  const locaB = new Bytes();
  for (const v of loca) locaB.u32(v);
  const os2 = new Bytes().u16(4).u16(560).u16(700).u16(5).u16(0);
  for (let i = 0; i < 10; i++) os2.u16(i === 9 ? 50 : i === 8 ? 300 : 0);
  os2.u16(0);
  for (let i = 0; i < 10; i++) os2.u8(0);
  os2
    .u32(0)
    .u32(0)
    .u32(0)
    .u32(0)
    .tag("ORVK")
    .u16(0x40)
    .u16(32)
    .u16(0xffff)
    .u16(asc)
    .u16(desc)
    .u16(0)
    .u16(asc)
    .u16(-desc)
    .u32(1)
    .u32(0)
    .u16(500)
    .u16(688)
    .u16(0)
    .u16(32)
    .u16(0);
  const pairs = kernPairs(
    full.map((g, i) => ({ g, id: i + 2 })),
    half,
    side / UNIT,
  );
  const fold = 2 ** Math.floor(Math.log2(Math.max(1, pairs.length)));
  const kern = new Bytes()
    .u16(0)
    .u16(1)
    .u16(0)
    .u16(14 + pairs.length * 6)
    .u16(1)
    .u16(pairs.length)
    .u16(fold * 6)
    .u16(Math.log2(fold))
    .u16((pairs.length - fold) * 6);
  for (const [a, b, v] of pairs) kern.u16(a).u16(b).u16(v);
  const names: [number, string][] = [
    [1, "Orvelka Draft"],
    [2, "Regular"],
    [4, "Orvelka Draft"],
    [6, "OrvelkaDraft"],
  ];
  const store = new Bytes();
  const name = new Bytes()
    .u16(0)
    .u16(names.length)
    .u16(6 + names.length * 12);
  for (const [id, s] of names) {
    name
      .u16(3)
      .u16(1)
      .u16(0x409)
      .u16(id)
      .u16(s.length * 2)
      .u16(store.data.length);
    for (const c of s) store.u16(c.charCodeAt(0));
  }
  name.data.push(...store.data);
  const post = new Bytes().u32(0x30000).u32(0).u16(-80).u16(60).u32(0).u32(0).u32(0).u32(0).u32(0);
  const tables: [string, Bytes][] = [
    ["OS/2", os2],
    ["cmap", cmap],
    ["glyf", glyf],
    ["head", head],
    ["hhea", hhea],
    ["hmtx", hmtx],
    ["kern", kern],
    ["loca", locaB],
    ["maxp", maxp],
    ["name", name],
    ["post", post],
  ];
  const file = new Bytes()
    .u32(0x10000)
    .u16(tables.length)
    .u16(128)
    .u16(3)
    .u16(tables.length * 16 - 128);
  let at = 12 + tables.length * 16;
  const body: number[] = [];
  for (const [tag, b] of tables) {
    const len = b.data.length;
    b.pad();
    let sum = 0;
    for (let i = 0; i < b.data.length; i += 4)
      sum =
        (sum +
          ((b.data[i]! << 24) |
            (b.data[i + 1]! << 16) |
            (b.data[i + 2]! << 8) |
            b.data[i + 3]!)) >>>
        0;
    file.tag(tag).u32(sum).u32(at).u32(len);
    for (const v of b.data) body.push(v);
    at += b.data.length;
  }
  return new Uint8Array([...file.data, ...body]).buffer;
}

export async function loadTypeface(): Promise<void> {
  document.documentElement.lang = tongue;
  const drafts = (
    [
      ["400", 88],
      ["700", 132],
    ] as const
  ).map(async ([weight, thick]) => {
    const face = new FontFace("Orvelka", buildFont(thick), { weight });
    await face.load();
    document.fonts.add(face);
  });
  await Promise.all([
    ...drafts,
    document.fonts.load(`italic 900 1em ${FIGURE}`, "0A"),
    document.fonts.load('900 1em "Orvelka Latin"', "0A"),
    document.fonts.load(`800 1em ${BODY}`, `0A${lettersInUse()}`),
  ]);
}
