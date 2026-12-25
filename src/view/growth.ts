import { MAT } from "../mech/build.ts";
import { merge } from "../mech/kit.ts";
import { type Poly, type V3, loft } from "../mech/poly.ts";
import type { Solid } from "../sim/stage.ts";
import { dice } from "./dice.ts";
import type { StageBuilder } from "./stagebuild.ts";

type Pillar = Extract<Solid, { t: "cyl" }>;

const { trim: clear, heat: tinged } = MAT;
const { rnd, span, reseed } = dice(31);
const SIDES = 6;
const FLAT = 0.74;

function prism(r: number, h: number, mat: number, tip: "cleft" | "chisel"): Poly {
  const turn = span(-0.16, 0.16);
  const ring = (y: number, wide: number, deep: number, cant = 0): V3[] => Array.from({ length: SIDES }, (_, i): V3 => {
    const u = ((i + (i % 2 ? turn : -turn)) / SIDES) * Math.PI * 2;
    const [x, z] = [Math.cos(u) * r * wide, Math.sin(u) * r * FLAT * deep];
    return [x, y + x * cant, z];
  });
  const body = [ring(0, 1.05, 1.05), ring(h * 0.55, 1, 1)];
  return loft(tip === "cleft" ? [...body, ring(h - r * 0.06, 0.98, 0.98), ring(h, 0.92, 0.9)] : [...body, ring(h - r * span(1.1, 1.7), 0.97, 0.97, span(-0.4, 0.4)), ring(h, span(0.12, 0.3), 0.8, span(-0.5, 0.5))], mat);
}

export function gypsum(b: StageBuilder, s: Pillar): void {
  reseed(Math.round(s.x * 131 + s.z * 17 + s.r * 1009));
  const at: V3 = [s.x, 0, s.z];
  const from = span(0, Math.PI * 2);
  const out = (u: number, away: number): [number, number] => [Math.cos(from + u) * s.r * away, Math.sin(from + u) * s.r * away];
  const columns = [
    ...[0, 1, 2].map((i) => ({ u: i * 2.1 + span(-0.2, 0.2), away: 0.34, wide: span(0.48, 0.58), tall: 1 - i * 0.012, lean: 0 })),
    ...[0, 1, 2, 3].map((i) => ({ u: i * 1.57 + span(0.4, 1), away: span(0.6, 0.68), wide: span(0.26, 0.4), tall: i ? span(0.44, 0.9) : span(1.08, 1.2), lean: span(0.02, 0.1) })),
  ];
  for (const { u, away, wide, tall, lean } of columns) {
    const [x, z] = out(u, away);
    const mat = !lean || rnd() < 0.6 ? clear : tinged;
    b.place(prism(s.r * wide, s.y1 * tall + 1, mat, lean ? "chisel" : "cleft").turn(0, span(0, Math.PI), 0).turn((z / s.r) * lean, 0, (-x / s.r) * lean).move(x, -1, z), at, 0, { bevel: 0.3 });
  }
  const beams = Array.from({ length: 7 }, (_, i) => {
    const [x, z] = out((i / 7) * Math.PI * 2 + span(-0.3, 0.3), span(0.72, 0.86));
    const lean = span(0.12, 0.46);
    return prism(s.r * span(0.1, 0.2), s.y1 * span(0.42, 0.88), rnd() < 0.3 ? tinged : clear, "chisel").turn(0, span(0, 3), 0).turn((-z / s.r) * lean, 0, (x / s.r) * lean).move(x, -1, z);
  });
  b.place(merge(...beams), at, 0, { bevel: 0.2 });
  const shoots = Array.from({ length: 12 }, (_, i) => {
    const [x, z] = out((i / 12) * Math.PI * 2 + span(-0.2, 0.2), span(0.78, 1.02));
    const lean = span(0.5, 1.15);
    return prism(span(0.5, 1.3), span(3, 8.5), rnd() < 0.4 ? tinged : clear, "chisel").turn(0, span(0, 3), 0).turn((z / s.r) * lean, 0, (-x / s.r) * lean).move(x, -0.8, z);
  });
  const crown = Array.from({ length: 9 }, (_, i) => {
    const trunk = columns[i % 3]!;
    const [x, z] = out(trunk.u, trunk.away);
    const [u, away] = [span(0, Math.PI * 2), s.r * trunk.wide * span(0.3, 0.72)];
    const lean = span(0.1, 0.7);
    return prism(span(0.3, 0.8), span(1, 2.6), rnd() < 0.35 ? tinged : clear, "chisel").turn(0, span(0, 3), 0).turn(Math.sin(u) * lean, 0, -Math.cos(u) * lean).move(x + Math.cos(u) * away, s.y1 - 0.7, z + Math.sin(u) * away);
  });
  b.place(merge(...shoots, ...crown), at, 0, { bevel: 0 });
}
