export const DUMMY = [
  { id: "stand", name: "棒立ち" },
  { id: "walk", name: "歩く" },
  { id: "jump", name: "上昇と着地" },
  { id: "dash", name: "ダッシュと着地" },
  { id: "step", name: "ステップ" },
  { id: "guard", name: "盾" },
  { id: "shoot", name: "射撃" },
  { id: "melee", name: "格闘" },
  { id: "cpu", name: "CPU 強風" },
  { id: "play", name: "記録を再生" },
] as const;
export type DummyId = (typeof DUMMY)[number]["id"];

export interface TrainingOptions {
  dummy: DummyId;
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
  keys: true,
  stun: true,
  boost: true,
  homing: true,
  boxes: false,
  heal: true,
  ex: false,
});
