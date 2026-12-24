export type G = CanvasRenderingContext2D;

export function caption(g: G, w: number, h: number, t: string): void {
  const s = h / 1080;
  g.save();
  g.font = `${52 * s}px ZenB`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.letterSpacing = `${1.5 * s}px`;
  const x = w / 2, y = h - 72 * s;
  g.shadowColor = "rgba(12,8,22,.7)";
  g.shadowBlur = 16 * s;
  g.strokeStyle = "#15111d";
  g.lineWidth = 13 * s;
  g.strokeText(t, x, y);
  g.shadowColor = "transparent";
  g.fillStyle = "#ffffff";
  g.fillText(t, x, y);
  g.restore();
}

export interface Shout {
  x: number;
  y: number;
  size: number;
  rot?: number;
  k?: number;
  seed?: number;
  font?: string;
  fill?: string;
  edge?: string;
  rim?: string;
  skew?: number;
  gap?: number;
  grow?: number;
  alpha?: number;
  jit?: number;
  wob?: number;
}
export function shout(g: G, w: number, h: number, t: string, o: Shout): void {
  const k = o.k ?? 1;
  if (k <= 0) return;
  const s = h / 1080;
  const r = (n: number): number => (Math.abs(Math.sin(n * 91.7 + (o.seed ?? 0) * 37.3) * 43758.5) % 1) - 0.5;
  g.save();
  g.globalAlpha = o.alpha ?? 1;
  g.translate(o.x * w, o.y * h);
  g.rotate(o.rot ?? 0);
  g.transform(1, 0, o.skew ?? 0, 1, 0, 0);
  g.scale(k, k);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  const list = [...t], size = o.size * s, gap = o.gap ?? 0.98, grow = o.grow ?? 0;
  const sizes = list.map((_, i) => size * (1 + grow * i));
  const wide = list.map((c) => ("!?‼".includes(c) ? 0.56 : "っゃゅょぁぃぅぇぉッャュョァィゥェォ".includes(c) ? 0.84 : "…".includes(c) ? 0.9 : 1));
  const total = sizes.reduce((a, b, i) => a + b * gap * wide[i]!, 0);
  const spots: [string, number, number, number, number][] = [];
  let x = -total / 2;
  list.forEach((c, i) => {
    const z = sizes[i]!, j = o.jit ?? 0.03;
    spots.push([c, x + (z * gap * wide[i]!) / 2 + r(i) * z * j, r(i + 9) * z * j * 1.5 + (i % 2 ? 1 : -1) * z * (o.wob ?? 0.03), z, r(i + 20) * 0.12]);
    x += z * gap * wide[i]!;
  });
  for (const pass of [0, 1, 2]) for (const [c, px, py, z, a] of spots) {
    g.save();
    g.translate(px, py);
    g.rotate(a);
    g.font = `${z}px ${o.font ?? "Dela"}`;
    if (pass === 0 && o.rim) {
      g.strokeStyle = o.rim;
      g.lineWidth = z * 0.3;
      g.strokeText(c, 0, 0);
    }
    if (pass === 1) {
      g.strokeStyle = o.edge ?? "#1a1420";
      g.lineWidth = z * 0.16;
      g.strokeText(c, 0, 0);
    }
    if (pass === 2) {
      g.fillStyle = o.fill ?? "#ffffff";
      g.fillText(c, 0, 0);
    }
    g.restore();
  }
  g.restore();
}
