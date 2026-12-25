import { bustOf, faceOf } from "#/faces/index.ts";
import { ANY } from "#/net/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";

const NAMES = words(
  { any: "ランダム", machines: MACHINES.map((m) => m.kana), stages: STAGES.map((s) => s.kana) },
  { any: "RANDOM", machines: MACHINES.map((m) => m.name), stages: STAGES.map((s) => s.name) },
);

export const machineName = (v: number): string => (v === ANY ? NAMES.any : NAMES.machines[v]!);
export const stageName = (v: number): string => (v === ANY ? NAMES.any : NAMES.stages[v]!);

export const strips = ({ desk }: App, ids: readonly string[]): readonly (readonly string[])[] =>
  desk.tall ? ids.map((id) => [id]) : [ids];

const picture =
  (srcOf: (machine: number) => string) =>
  (v: number, turned: boolean): string =>
    v === ANY
      ? '<i class="any fig flat">?</i>'
      : `<img data-now="${v}" class="${turned ? "flip" : "flat"}" src="${srcOf(v)}" alt="" decoding="sync">`;
export const portrait = picture(bustOf);
export const figure = picture(faceOf);
