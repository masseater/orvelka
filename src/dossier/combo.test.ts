import { describe, it } from "vite-plus/test";
import { MACHINES } from "#/tuning/index.ts";
import { chainsFit, chainsHold, flipKeeps, playsAsWritten } from "./score.ts";

const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const]));

describe("機体のおすすめコンボ", () => {
  it.each(CREW)("%s: 札の通りに押すと、どのコンボも、書いてある威力で倒しきる", (_, i) => {
    playsAsWritten(i);
  });
  it.each(CREW)("%s: 札が帯に収まり、行が重ならず、枠からはみ出さない", (_, i) => {
    chainsFit(i);
  });
  it("どの機体でも、選んだ技の内訳が載り、壊れた表示が無い", () => {
    for (const [, i] of CREW) chainsHold(i);
  });
  it("図を切り替えても、選んでいた技のまま", () => {
    for (const [, i] of CREW) flipKeeps(i);
  });
});
