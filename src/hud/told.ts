import { BURSTS } from "#/tuning/index.ts";
import { spell, words } from "#/words.ts";

spell(BURSTS.map((q) => q.name));

const CALLED = {
  down: "DOWN",
  last: "LAST",
  heat: "OVERHEAT",
  clear: "CLEAR",
  ready: "READY",
  go: "GO!",
  finish: "FINISH",
  over: "TIME UP",
  lost: "LOST",
};

export const TOLD = {
  ...CALLED,
  ...words(
    {
      killed: "撃破",
      deflected: "弾いた",
      again: "再出撃",
      stand: "背水",
      rally: "持ち直し",
    },
    {
      killed: "DESTROYED",
      deflected: "DEFLECTED",
      again: "RELAUNCH",
      stand: "LAST STAND",
      rally: "SECOND WIND",
    },
  ),
};
