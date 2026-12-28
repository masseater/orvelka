import {
  CARDS,
  MACHINES,
  MAIN_REST,
  REACTIONS,
  SYSTEM,
  isMelee,
  type ActionDef,
} from "#/tuning/index.ts";
import { fine, knob, same, sheet, type Source } from "../sheet.ts";

type Held = "stagger" | "hardStagger" | "kneel";
const reactions = REACTIONS as Record<Held, { frames: number; bladed: number }>;
const react = SYSTEM.react as { rapidRenews: number };

const length = {
  base: reactions.stagger.frames,
  extra: reactions.hardStagger.frames - reactions.stagger.frames,
};
const lay = (base: number, extra: number): void => {
  reactions.stagger.frames = base;
  reactions.hardStagger.frames = base + extra;
};
const lastShot = (a: ActionDef): number => Math.max(a.start, ...a.spawns!.map((s) => s.at));
const MAINS = [...CARDS.values()].flatMap(({ def, weapon, fly }) =>
  weapon === "main" && !fly && !isMelee(def) && def.spawns
    ? def.total - lastShot(def) === MAIN_REST
      ? [def]
      : []
    : [],
);
let rest = MAIN_REST;
export const restNow = (): number => rest;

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
          "rest",
          "メインの後の間隔",
          "コマ",
          [10, 60, 1],
          {
            get: () => rest,
            set: (v) => {
              rest = v!;
              for (const def of MAINS) def.total = lastShot(def) + rest;
            },
          },
          same,
          "撃ち終えてから次の武装を出せるまで。BDを挟めば待たずに出せる",
        ),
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
            "blade",
            "格闘のよろけの長さ",
            "コマ",
            [28, 80, 1],
            {
              get: () => reactions.stagger.bladed,
              set: (v) => {
                reactions.hardStagger.bladed += v! - reactions.stagger.bladed;
                reactions.stagger.bladed = v!;
              },
            },
            same,
            "46より短くすると、ゆっくり押した格闘の連続技が途中で抜けられる",
          ),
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
        { name: "変える前", at: { base: 46, extra: 14, rest: 19 } },
        { name: "よろけをさらに短く", at: { base: 24, extra: 18 } },
        { name: "間隔をさらに長く", at: { rest: 40 } },
      ],
    },
  ],
  MACHINES.map((m) => m.id),
);
