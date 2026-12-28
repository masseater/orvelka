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

type Held = "stagger" | "midStagger" | "heavyStagger" | "kneel";
const reactions = REACTIONS as Record<Held, { frames: number }>;
const react = SYSTEM.react as { rapidRenews: number };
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

const lasts = (kind: Held): Source => ({
  get: () => reactions[kind].frames,
  set: (v) => void (reactions[kind].frames = v!),
});

export const during = <T>(frames: number, look: () => T): T => {
  const [plain, mid] = [reactions.stagger.frames, reactions.midStagger.frames];
  reactions.stagger.frames = reactions.midStagger.frames = frames;
  const got = look();
  reactions.stagger.frames = plain;
  reactions.midStagger.frames = mid;
  return got;
};

export const SHEET = sheet(
  [
    {
      id: "main",
      name: "よろけ",
      knobs: [
        knob("base", "よろけ", "コマ", [14, 92, 1], lasts("stagger"), same, "60コマで1秒"),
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
          "mid",
          "中よろけ",
          "コマ",
          [16, 92, 1],
          lasts("midStagger"),
          same,
          "散弾掌砲、横滑り撃ち、分光拡散と、格闘を受け止めた返し技",
        ),
        knob(
          "heavy",
          "大よろけ",
          "コマ",
          [28, 112, 1],
          lasts("heavyStagger"),
          same,
          "格闘の途中の段。56より短くすると、ゆっくり押した連続技が途中で抜けられる",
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
            "引き寄せの長さ",
            "コマ",
            [20, 108, 1],
            lasts("kneel"),
            same,
            "引き寄せる武装が当たったとき",
          ),
        ),
      ],
      presets: [
        { name: "変える前", at: { base: 46, mid: 60, heavy: 74, rest: 19 } },
        { name: "よろけをさらに短く", at: { base: 24 } },
        { name: "間隔をさらに長く", at: { rest: 40 } },
      ],
    },
  ],
  MACHINES.map((m) => m.id),
);
