import { type Draw, seeded } from "./sets/prop.ts";

type G = CanvasRenderingContext2D;
const text = (g: G, t: string, font: string, x: number, y: number, o: { fill?: string; stroke?: string; w?: number; align?: CanvasTextAlign; sx?: number; rot?: number; track?: number; base?: CanvasTextBaseline } = {}): void => {
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  if (o.sx) g.scale(o.sx, 1);
  g.font = font;
  g.textAlign = o.align ?? "center";
  g.textBaseline = o.base ?? "middle";
  if (o.track) g.letterSpacing = `${o.track}px`;
  if (o.stroke) {
    g.lineJoin = "round";
    g.strokeStyle = o.stroke;
    g.lineWidth = o.w ?? 8;
    g.strokeText(t, 0, 0);
  }
  g.fillStyle = o.fill ?? "#1d1b24";
  g.fillText(t, 0, 0);
  g.restore();
};

export function suitIcon(g: G, x: number, y: number, s: number, o: { line?: string; body?: string; dark?: string; lit?: string; squat?: number; eye?: string; asleep?: boolean } = {}): void {
  const line = o.line ?? "#1d1b24", body = o.body ?? "#f3b51f", dark = o.dark ?? "#3a3a46", lit = o.lit ?? "#fff2c8", q = o.squat ?? 0;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineWidth = 3.2;
  g.lineJoin = "round";
  g.strokeStyle = line;
  const R = (a: number, b: number, w: number, h: number, r: number, f: string): void => {
    g.beginPath();
    g.roundRect(a, b, w, h, r);
    g.fillStyle = f;
    g.fill();
    g.stroke();
  };
  const d = q * 17;
  for (const k of [-1, 1]) {
    R(k * 15 - 8, -34 + d, 16, 22 - d * 0.4, 4, body);
    R(k * (15 + q * 6) - 9, -22 + d * 0.4, 18, 17 - d * 0.3, 4, body);
    R(k * (17 + q * 7) - 12, -9, 24, 9, 4, dark);
    R(k * (39 + q * 4) - 9, -78 + d, 18, 25, 6, dark);
    R(k * (41 + q * 7) - 12, -58 + d * 0.9, 24, 26, 7, body);
    R(k * (43 + q * 9) - 8, -34 + d * 0.8, 16, 12, 4, dark);
  }
  R(-27, -92 + d, 54, 62, 12, body);
  R(-22, -40 + d, 44, 12, 5, dark);
  for (const k of [-1, 1]) R(k * 37 - 15, -97 + d, 30, 24, 8, body);
  R(-19, -121 + d, 38, 28, 6, body);
  R(-15, -114 + d, 30, 13, 3, "#14151f");
  R(-22, -125 + d, 44, 7, 3, body);
  g.fillStyle = o.eye ?? "#fff2b8";
  for (const k of [-1, 1]) {
    g.beginPath();
    g.arc(k * 7, -107.5 + d, 3.7, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.arc(0, -64 + d, 17, 0, 7);
  g.fillStyle = dark;
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(0, -64 + d, 12.5, 0, 7);
  g.fillStyle = lit;
  g.fill();
  g.stroke();
  if (o.asleep) {
    g.beginPath();
    g.arc(0, -61 + d, 6.4, 0, 7);
    g.fillStyle = "#f6cfa8";
    g.fill();
    g.lineWidth = 1.8;
    g.stroke();
    g.beginPath();
    g.arc(0, -64.5 + d, 6.6, Math.PI, 0);
    g.closePath();
    g.fillStyle = "#fff";
    g.fill();
    g.stroke();
    for (const k of [-1, 1]) {
      g.beginPath();
      g.arc(k * 2.6, -61.3 + d, 1.4, 0.2, 2.94);
      g.stroke();
    }
  }
  g.restore();
}

const grainy = (g: G, w: number, h: number, seed: number, k = 0.05): void => {
  const r = seeded(seed);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "80,60,40" : "255,250,230"},${k * r()})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 6 + r() * 60, 2 + r() * 22, r() * 3, 0, 7);
    g.fill();
  }
};

export const flyer: Draw = (g, w, h) => {
  g.fillStyle = "#f8e58c";
  g.fillRect(0, 0, w, h);
  grainy(g, w, h, 5);
  g.fillStyle = "#c8281e";
  g.fillRect(0, 0, w, h * 0.036);
  g.save();
  g.translate(w * 0.5, 0);
  for (const [dx, dy, c] of [[9, 9, "#c8281e"], [0, 0, "#1d1a22"]] as [number, number, string][]) {
    text(g, "中の人、", `${w * 0.262}px Dela`, dx - w * 0.0, h * 0.165 + dy, { fill: c, sx: 0.92 });
    text(g, "急募", `${w * 0.44}px Dela`, dx, h * 0.395 + dy, { fill: c, sx: 1.0 });
  }
  g.restore();
  g.fillStyle = "#1d1a22";
  g.fillRect(w * 0.06, h * 0.535, w * 0.88, h * 0.006);
  text(g, "未経験可", `${w * 0.098}px ZenK`, w * 0.06, h * 0.595, { align: "left" });
  text(g, "座っているだけ", `${w * 0.098}px ZenK`, w * 0.06, h * 0.665, { align: "left", sx: 0.82 });
  text(g, "服装自由・昼食つき", `${w * 0.05}px ZenB`, w * 0.062, h * 0.722, { align: "left" });
  text(g, "乗り物酔いは要相談", `${w * 0.05}px ZenB`, w * 0.062, h * 0.761, { align: "left" });
  suitIcon(g, w * 0.785, h * 0.79, w * 0.00235 * 1.05, { line: "#1d1a22", body: "#f0a81a", asleep: false });
  g.save();
  g.translate(w * 0.32, h * 0.832);
  g.rotate(-0.03);
  g.fillStyle = "#c8281e";
  g.beginPath();
  g.roundRect(-w * 0.27, -h * 0.043, w * 0.54, h * 0.086, 14);
  g.fill();
  text(g, "時給", `${w * 0.07}px ZenK`, -w * 0.18, h * 0.004, { fill: "#fff6da" });
  text(g, "1500円", `${w * 0.105}px Dela`, w * 0.075, h * 0.003, { fill: "#fff6da", sx: 0.82 });
  g.restore();
  g.setLineDash([14, 10]);
  g.lineWidth = 3;
  g.strokeStyle = "#5a4a3a";
  g.beginPath();
  g.moveTo(0, h * 0.888);
  g.lineTo(w, h * 0.888);
  g.stroke();
  g.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const x = (w / 8) * (i + 0.5);
    if (i) {
      g.beginPath();
      g.moveTo((w / 8) * i, h * 0.888);
      g.lineTo((w / 8) * i, h);
      g.lineWidth = 3;
      g.strokeStyle = "#5a4a3a";
      g.stroke();
    }
    g.save();
    g.translate(x, h * 0.945);
    g.rotate(Math.PI / 2);
    text(g, "解体31号", `${w * 0.031}px ZenK`, 0, -w * 0.021);
    text(g, "整備場ウラ口", `${w * 0.024}px ZenB`, 0, w * 0.022);
    g.restore();
  }
};

export const ban: Draw = (g, w, h) => {
  g.fillStyle = "#fbfaf4";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#c8281e";
  g.lineWidth = w * 0.028;
  g.strokeRect(w * 0.035, h * 0.06, w * 0.93, h * 0.88);
  text(g, "使用禁止", `${h * 0.46}px ZenK`, w / 2, h * 0.42, { fill: "#c8281e", sx: Math.min(1, (w * 0.84) / (h * 1.84)) });
  text(g, "人が入っていないため", `${h * 0.14}px ZenB`, w / 2, h * 0.79, { fill: "#33303c", sx: 0.98 });
};

export const notice: Draw = (g, w, h) => {
  g.fillStyle = "#f6f4ec";
  g.fillRect(0, 0, w, h);
  grainy(g, w, h, 9, 0.03);
  text(g, "お 知 ら せ", `${w * 0.105}px Mincho`, w / 2, h * 0.115);
  g.fillStyle = "#1d1b24";
  g.fillRect(w * 0.12, h * 0.18, w * 0.76, 4);
  const L = ["法律の改正にともない、", "来月一日より、", "競技用スーツに、"];
  L.forEach((t, i) => text(g, t, `${w * 0.062}px Mincho`, w * 0.12, h * (0.262 + i * 0.077), { align: "left" }));
  text(g, "中の人は、不要", `${w * 0.108}px Mincho`, w / 2, h * 0.53);
  g.fillStyle = "#c8281e";
  g.fillRect(w * 0.105, h * 0.588, w * 0.79, 9);
  text(g, "となります。", `${w * 0.062}px Mincho`, w * 0.88, h * 0.65, { align: "right" });
  text(g, "全日本スーツ競技連盟", `${w * 0.045}px Mincho`, w * 0.84, h * 0.762, { align: "right" });
  g.save();
  g.translate(w * 0.86, h * 0.757);
  g.rotate(0.06);
  g.strokeStyle = "#c8281e";
  g.lineWidth = 7;
  g.strokeRect(-w * 0.062, -w * 0.062, w * 0.124, w * 0.124);
  text(g, "連盟", `${w * 0.046}px Mincho`, 0, -w * 0.026, { fill: "#c8281e" });
  text(g, "之印", `${w * 0.046}px Mincho`, 0, w * 0.028, { fill: "#c8281e" });
  g.restore();
};

export interface Row {
  a: string;
  b?: string;
  c?: string;
  ink?: string;
  big?: boolean;
}
export function slip(g: G, x: number, y: number, w: number, rows: Row[], o: { title: string; to: string; typed?: number; lh?: number; strike?: { row: number; k: number; with: string; w: number } }): void {
  const lh = o.lh ?? 76, h = 250 + rows.length * lh + 70;
  g.save();
  g.translate(x, y);
  g.shadowColor = "rgba(20,10,40,.5)";
  g.shadowBlur = 40;
  g.shadowOffsetY = 16;
  g.fillStyle = "#fbfaf2";
  g.fillRect(-w / 2, 0, w, h);
  g.shadowColor = "transparent";
  for (let i = 0; i < rows.length + 1; i++) {
    if (i % 2) continue;
    g.fillStyle = "#e6f0e2";
    g.fillRect(-w / 2 + 62, 212 + i * lh, w - 124, lh);
  }
  g.fillStyle = "#c9c6bd";
  for (let i = 0; i < h / 44; i++) for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * (w / 2 - 28), 24 + i * 44, 10, 0, 7);
    g.fill();
  }
  g.strokeStyle = "#cfd6c8";
  g.lineWidth = 2;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.setLineDash([5, 7]);
    g.moveTo(s * (w / 2 - 58), 0);
    g.lineTo(s * (w / 2 - 58), h);
    g.stroke();
    g.setLineDash([]);
  }
  text(g, o.title, "74px Dot", 0, 78, { fill: "#2a3350", track: 26 });
  text(g, o.to, "40px Dot", -w / 2 + 84, 158, { fill: "#2a3350", align: "left" });
  let n = o.typed ?? 1e9;
  rows.forEach((r, i) => {
    const cy = 212 + lh * (i + 0.5);
    const F = `${r.big ? 58 : 46}px Dot`;
    const put = (t: string | undefined, px: number, al: CanvasTextAlign, full: string | undefined): void => {
      if (!t || !full || n <= 0) return;
      const cut = t.slice(0, n);
      n -= t.length;
      g.font = F;
      const off = al === "right" ? -g.measureText(full).width : 0;
      text(g, cut, F, px + off, cy, { fill: r.ink ?? "#2a3350", align: "left" });
    };
    put(r.a, -w / 2 + 84, "left", r.a);
    put(r.b, w * 0.17, "right", r.b);
    put(r.c, w / 2 - 88, "right", r.c);
    if (o.strike && o.strike.row === i && o.strike.k > 0) {
      const k = Math.min(1, o.strike.k * 2), m = Math.max(0, o.strike.k * 2 - 1);
      g.strokeStyle = "#c8281e";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w * 0.17 - o.strike.w - 6, cy + 4);
      g.lineTo(w * 0.17 - o.strike.w - 6 + (o.strike.w + 14) * k, cy - 2);
      g.stroke();
      if (m > 0) text(g, o.strike.with.slice(0, Math.ceil(m * o.strike.with.length)), "80px Yusei", w * 0.17 - o.strike.w - 84, cy - 4, { fill: "#c8281e", rot: -0.06 });
    }
  });
  g.restore();
}

export const wait: Draw = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, "#bfe3ee");
  s.addColorStop(0.62, "#e9f5ee");
  s.addColorStop(0.63, "#8ec07a");
  s.addColorStop(1, "#5e9a5a");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#7fb0c0";
  g.beginPath();
  g.moveTo(0, h * 0.63);
  g.lineTo(w * 0.2, h * 0.42);
  g.lineTo(w * 0.36, h * 0.55);
  g.lineTo(w * 0.58, h * 0.33);
  g.lineTo(w * 0.8, h * 0.54);
  g.lineTo(w, h * 0.45);
  g.lineTo(w, h * 0.63);
  g.fill();
  const r = seeded(4);
  for (let i = 0; i < 190; i++) {
    const y = h * (0.67 + r() * 0.33), x = r() * w, k = (y / h - 0.6) * 2.6;
    g.fillStyle = ["#ff9ab0", "#ffd65a", "#ffffff", "#f27a6a"][Math.floor(r() * 4)]!;
    for (let j = 0; j < 5; j++) {
      g.beginPath();
      g.arc(x + Math.cos(j * 1.257) * 11 * k, y + Math.sin(j * 1.257) * 11 * k, 8 * k, 0, 7);
      g.fill();
    }
    g.fillStyle = "#e0922a";
    g.beginPath();
    g.arc(x, y, 6 * k, 0, 7);
    g.fill();
  }
  text(g, "しばらくお待ちください", `${h * 0.108}px Rock`, w / 2, h * 0.47, { fill: "#fffdf4", stroke: "#2f6a74", w: 22 });
};

export interface Lesson {
  t: number;
}
export function lesson(g: G, w: number, h: number, t: number): void {
  const E = (a: number, b: number): number => {
    const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  g.fillStyle = "#17324a";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(150,200,230,.13)";
  g.lineWidth = 2;
  for (let x = 0; x <= w; x += 48) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  const G0 = h * 0.735;
  g.strokeStyle = "#e9f2f0";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(w * 0.05, G0);
  g.lineTo(w * 0.95, G0);
  g.stroke();
  g.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    g.beginPath();
    g.moveTo(w * 0.05 + i * w * 0.0198, G0 + 6);
    g.lineTo(w * 0.05 + i * w * 0.0198 - 15, G0 + 26);
    g.stroke();
  }
  const x0 = w * 0.17, x1 = w * 0.55, top = h * 0.375;
  const at = (k: number): [number, number] => [x0 + (x1 - x0) * k, G0 - top * 4 * k * (1 - k) * 0.98];
  const j = E(0.2, 1.7);
  g.setLineDash([20, 14]);
  g.lineWidth = 6;
  g.strokeStyle = "#ffd24a";
  g.beginPath();
  for (let i = 0; i <= 60 * j; i++) g.lineTo(...at(i / 60));
  g.stroke();
  g.setLineDash([]);
  if (j > 0.02) for (const k of [0.18, 0.5]) if (j > k) {
    g.globalAlpha = 0.32;
    const [x, y] = at(k);
    suitIcon(g, x, y, 2.3, { line: "#0e2234" });
    g.globalAlpha = 1;
  }
  const [hx, hy] = at(j);
  const landed = t > 1.7;
  const sq = landed ? Math.exp(-(t - 1.7) * 1.2) * 0.9 + 0.1 : 0;
  suitIcon(g, hx, hy, 2.9, { line: "#0e2234", squat: landed ? sq : 0, asleep: true });
  text(g, "跳ぶ", `${h * 0.075}px Dela`, x0, G0 + h * 0.092, { fill: "#cfe6ee" });
  if (landed) {
    const k = E(1.7, 1.95);
    text(g, "着地", `${h * 0.075}px Dela`, x1, G0 + h * 0.092, { fill: "#ffd24a" });
    const bx = x1 + w * 0.105, bw = w * 0.27;
    g.save();
    g.globalAlpha = k;
    g.fillStyle = "#c8352a";
    g.beginPath();
    g.roundRect(bx, G0 - h * 0.15, bw * E(1.7, 2.2), h * 0.095, 10);
    g.fill();
    g.clip();
    text(g, "動けない", `${h * 0.066}px ZenK`, bx + bw / 2, G0 - h * 0.101, { fill: "#fff4e0" });
    g.restore();
  }
  if (t > 2.9) {
    const k = E(2.9, 3.3), r = h * (0.4 - 0.17 * k), cx = x1, cy = G0 - h * 0.17;
    g.strokeStyle = "#ff5a48";
    g.lineWidth = 8;
    g.globalAlpha = k;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + (1 - k) * 0.9;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66);
      g.lineTo(cx + Math.cos(a) * r * 1.32, cy + Math.sin(a) * r * 1.32);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}

export function gauge(g: G, x: number, y: number, s: number, o: { ours: number; theirs: number; clock: string; bare?: boolean }): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (const [k, v, c, n] of [[-1, o.ours, "#f3b51f", "解体・うさぎ"], [1, o.theirs, "#e2503c", "消防・警備"]] as [number, number, string, string][]) {
    g.fillStyle = "rgba(255,255,255,.16)";
    g.beginPath();
    g.roundRect(k < 0 ? -700 : 100, -34, 600, 68, 10);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    const w = 588 * v;
    g.roundRect(k < 0 ? -106 - w : 106, -28, w, 56, 7);
    g.fill();
    if (!o.bare) text(g, n, "54px ZenK", k * 400, -82, { fill: "#fff" });
  }
  text(g, o.clock, "86px Dot", 0, 2, { fill: "#fff" });
  g.restore();
}

export { text };
