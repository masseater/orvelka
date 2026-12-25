import { describe, it } from "vite-plus/test";
import { MACHINES } from "#/tuning/index.ts";
import { cutsMatch, figureFits, figureReads, linksMatch, pageHolds } from "./figure.ts";

describe("機体の紹介ページ", () => {
  it.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s: 図のつながりが、どの形態、段、コマでも、実際に出せるつながりと同じ",
    (_, i) => {
      linksMatch(i);
    },
  );
  it("「どの技からも」と書いた技は、書いた例外を除いて、どの技からも出せる", () => {
    for (const i of MACHINES.keys()) cutsMatch(i);
  });
  it("どの機体でも、全ての技、派生、変形、長所と短所が載り、壊れた表示が無い", () => {
    for (const i of MACHINES.keys()) pageHolds(i);
  });
  it("どの機体でも、図の札と文字が重ならず、枠からはみ出さない", () => {
    for (const i of MACHINES.keys()) figureFits(i);
  });
  it("どの機体でも、いちばん低い窓で図の字が読める", () => {
    for (const i of MACHINES.keys()) figureReads(i);
  });
});
