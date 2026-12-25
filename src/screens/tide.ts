import { tintOf } from "#/faces/index.ts";
import { clock, type Ledger, type Wound } from "#/records/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { portrait } from "./names.ts";

const SAMPLE = 30;
const MINUTE = 3600;
const APART = 9;

export interface Tide {
  ledger: Ledger;
  frames: number;
  side: number;
  eye?: number | undefined;
  shown: readonly Wound[];
  now: Wound | undefined;
  machineOf: (slot: number) => number;
}

export function stretches(force: readonly number[]): { from: number; to: number; force: number }[] {
  const out: { from: number; to: number; force: number }[] = [];
  force.forEach((v, i) => {
    const last = out.at(-1);
    if (last?.force === v) last.to = i + 1;
    else out.push({ from: i, to: i + 1, force: v });
  });
  return out;
}

export function spread(at: readonly number[], apart: number, most: number): number[] {
  const out = at.map((x) => Math.min(most, Math.max(0, x)));
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i]!, out[i - 1]! + apart);
  for (let i = out.length - 1, top = most; i >= 0; i--, top = out[i + 1]! - apart)
    out[i] = Math.min(out[i]!, top);
  return out;
}

export function tideHtml({
  ledger,
  frames,
  side,

  eye,
  shown,
  now,
  machineOf,
}: Tide): string {
  const { gauge, wounds } = ledger;
  const span = Math.max(frames, gauge.length * SAMPLE, 1);
  const part = (frame: number): string => `${((frame / span) * 100).toFixed(2)}%`;
  const band = (team: number): string => {
    const force = gauge.map((g) => g[team as 0 | 1]);
    const falls = wounds.filter((o) => o.dead && o.slot >> 1 === team);
    const at = spread(
      falls.map((o) => (o.last / span) * 100),
      APART,
      100 - APART,
    );
    return `<div class="band ${team === side ? "own" : "foe"}">${stretches(force)
      .map(
        (s) =>
          `<i style="left:${part(s.from * SAMPLE)};width:${part((s.to - s.from) * SAMPLE)};--v:${(s.force / SYSTEM.teamGauge).toFixed(3)}"></i>`,
      )
      .join("")}${falls
      .map((o, i) => {
        const m = machineOf(o.slot);
        return `<span class="fallen${o === now ? " now" : ""}" style="left:${at[i]!.toFixed(2)}%;--tint:${tintOf(m)}"><span class="cut">${portrait(m, false)}</span></span>`;
      })
      .join("")}<b class="fig flat">${force.at(-1) ?? 0}</b></div>`;
  };
  const traded = wounds.filter((o) => o.slot === eye || o.by === eye);
  const most = Math.max(1, ...traded.map((o) => o.damage));
  const hits = traded
    .map(
      (o) =>
        `<i class="${o.by === eye ? "dealt" : "taken"}${o === now ? " now" : shown.includes(o) ? " shown" : ""}" style="left:${part(o.frame)};--v:${(o.damage / most).toFixed(3)}"></i>`,
    )
    .join("");
  const minutes = Array.from(
    { length: Math.floor(span / MINUTE) },
    (_, i) =>
      `<i class="fig flat" style="left:${part((i + 1) * MINUTE)}">${clock((i + 1) * MINUTE)}</i>`,
  ).join("");
  return `<div class="tide lean">${band(side)}<div class="hits">${hits}</div>${band(1 - side)}<div class="minutes">${minutes}</div></div>`;
}
