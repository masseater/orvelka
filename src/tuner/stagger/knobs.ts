import { MACHINES, REACTIONS, SYSTEM } from "#/tuning/index.ts";
import { fine, knob, same, sheet, type Source } from "../sheet.ts";

type Held = "stagger" | "hardStagger" | "kneel";
const reactions = REACTIONS as Record<Held, { frames: number }>;
const react = SYSTEM.react as { rapidRenews: number };

const length = {
  base: reactions.stagger.frames,
  extra: reactions.hardStagger.frames - reactions.stagger.frames,
};
const lay = (base: number, extra: number): void => {
  reactions.stagger.frames = base;
  reactions.hardStagger.frames = base + extra;
};
const spot = (key: keyof typeof length): Source => ({
  get: () => length[key],
  set: (v) => {
    length[key] = v!;
    lay(length.base, length.extra);
  },
});

export const during = <T>(frames: number, look: () => T): T => {
  lay(frames, 0);
  const got = look();
  lay(length.base, length.extra);
  return got;
};

export const SHEET = sheet(
  [
    {
      id: "main",
      name: "よろけ",
      knobs: [
        knob("base", "よろけの長さ", "コマ", [16, 92, 1], spot("base"), same, "60コマで1秒"),
        knob(
          "extra",
          "強よろけの上乗せ",
          "コマ",
          [0, 40, 1],
          spot("extra"),
          same,
          "強よろけは、よろけよりこの分だけ長い",
        ),
        knob(
          "rapid",
          "連射で延びる",
          "",
          [0, 1, 1],
          { get: () => react.rapidRenews, set: (v) => void (react.rapidRenews = v!) },
          same,
          "1は、よろけ中も連射が当たるたびに数え直す。KEDGEとBALLASTで効く",
        ),
        fine(
          knob(
            "kneel",
            "膝つきよろけの長さ",
            "コマ",
            [20, 108, 1],
            {
              get: () => reactions.kneel.frames,
              set: (v) => void (reactions.kneel.frames = v!),
            },
            same,
            "引き寄せる武装が当たったとき",
          ),
        ),
      ],
      presets: [
        { name: "2割短く", at: { base: 38, extra: 12 } },
        { name: "3割短く（おすすめ）", at: { base: 32, extra: 10 } },
        { name: "4割短く", at: { base: 28, extra: 9 } },
      ],
    },
  ],
  MACHINES.map((m) => m.id),
);
