import { BOT, words } from "#/words.ts";

const NAMES = words(
  {
    stand: "棒立ち",
    walk: "歩く",
    jump: "ジャンプ",
    dash: "ダッシュ",
    step: "ステップ",
    guard: "盾",
    shoot: "射撃",
    melee: "格闘",
    cpu: BOT,
    play: "記録を再生",
  },
  {
    stand: "Stand",
    walk: "Walk",
    jump: "Jump",
    dash: "Dash",
    step: "Step",
    guard: "Guard",
    shoot: "Shoot",
    melee: "Melee",
    cpu: BOT,
    play: "Playback",
  },
);
export type DummyId = keyof typeof NAMES;
export const DUMMY = (Object.keys(NAMES) as DummyId[]).map((id) => ({ id, name: NAMES[id] }));

export const HULLS = [1, 0.5, 0.33, 0.2] as const;

export interface TrainingOptions {
  dummy: DummyId;
  level: number;
  hull: (typeof HULLS)[number];
  keys: boolean;
  stun: boolean;
  boost: boolean;
  homing: boolean;
  boxes: boolean;
  heal: boolean;
  ex: boolean;
}
export const defaultTraining = (): TrainingOptions => ({
  dummy: "stand",
  level: 2,
  hull: 1,
  keys: true,
  stun: true,
  boost: true,
  homing: true,
  boxes: false,
  heal: true,
  ex: false,
});
