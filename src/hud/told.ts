import { BURSTS, MACHINES, STAGES } from "#/tuning/index.ts";
import { spell, words } from "#/words.ts";

export const UPRIGHT = "人型";

spell([
  UPRIGHT,
  BURSTS.map((q) => q.name),
  STAGES.map((q) => q.kana),
  MACHINES.map((m) => [m.kana, m.morph?.name, m.modes.map((q) => q.name)]),
]);

const CALLED = {
  down: "DOWN",
  last: "LAST",
  heat: "OVERHEAT",
  clear: "CLEAR",
  ready: "READY",
  go: "GO!",
  finish: "FINISH",
  over: "TIME UP",
};

export const TOLD = {
  ...CALLED,
  ...words(
    {
      killed: "撃破",
      lost: "被撃破",
      deflected: "弾いた",
      again: "再出撃",
      stand: "背水",
      rally: "持ち直し",
    },
    {
      killed: "DESTROYED",
      lost: "LOST",
      deflected: "DEFLECTED",
      again: "RELAUNCH",
      stand: "LAST STAND",
      rally: "SECOND WIND",
    },
  ),
};
