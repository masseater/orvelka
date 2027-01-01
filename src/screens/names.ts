import { browOf, bustOf, faceOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { nameOf, placeOf } from "#/names.ts";
import { ANY } from "#/net/index.ts";
import { CPU, MACHINES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";

const RANDOM = words("ランダム", "RANDOM");

export const machineName = (v: number): string => (v === ANY ? RANDOM : nameOf(v));
export const stageName = (v: number): string => (v === ANY ? RANDOM : placeOf(v));

const wide = (text: string): number =>
  Array.from(text).reduce((sum, c) => sum + (c < "\u0080" ? 0.62 : 1), 0);
export const longStyle = (text: string, floor = 6): string =>
  ` style="--long:${Math.max(floor, wide(text)).toFixed(1)}"`;

export const labelHtml = (text: string): string => `<b class="flat">${esc(text)}</b>`;
export const titleHtml = (title: string): string =>
  `<kbd data-on="back" data-key="back"></kbd><h1 class="big">${esc(title)}</h1>`;

export const userHtml = (name: string): string =>
  `<b class="user"${longStyle(name)}>${labelHtml(name)}</b>`;

export const nameplateHtml = (v: number): string =>
  v === ANY
    ? ""
    : `<p class="nameplate lean"><span class="flat"><i class="fig">${MACHINES[v]!.cost}</i><b>${esc(nameOf(v))}</b></span></p>`;

export const strips = ({ desk }: App, ids: readonly string[]): readonly (readonly string[])[] =>
  desk.tall ? ids.map((id) => [id]) : [ids];

export const strengthHtml = (level: number, id = "", key = false): string =>
  `<div class="pips"${id ? ` data-id="${id}"` : ""}><i class="fig flat">${level + 1}</i><ol data-gauge>${CPU.levels.map((_, i) => `<li${i <= level ? ' class="on"' : ""}></li>`).join("")}</ol>${key ? '<kbd data-on="more" data-key="more"></kbd>' : ""}</div>`;

const picture =
  (
    srcOf: (machine: number, turned: boolean) => string,
    lookOf: (machine: number) => string = () => "",
  ) =>
  (v: number, turned = false): string =>
    v === ANY
      ? '<i class="any fig flat">?</i>'
      : `<img data-now="${v}" class="${turned ? "flip" : "flat"}"${lookOf(v)} src="${srcOf(v, turned)}" alt="" decoding="sync">`;
export const portrait = picture(bustOf);
export const figure = picture(faceOf);
export const cameo = picture(faceOf, (v) => {
  const [x, y, head] = browOf(v) as [number, number, number];
  const grown = Math.min(1.3, Math.max(0.9, (0.12 / head) ** 0.6)).toFixed(2);
  return ` style="--x:${x};--y:${y};--grown:${grown}"`;
});
