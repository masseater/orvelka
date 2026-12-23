import { MACHINES } from "../tuning.ts";

export interface Leg {
  stage: number;
  foes: [number, number];
  level: number;
  note: string;
}
export interface Course {
  id: string;
  name: string;
  sub: string;
  legs: Leg[];
}

const PLAN: readonly Course[] = [
  {
    id: "shoal", name: "アサセ", sub: "浅瀬", legs: [
      { stage: 0, foes: [3, 3], level: 0, note: "動きの遅い相手。着地を撃つ練習" },
      { stage: 0, foes: [7, 10], level: 0, note: "槍を投げる機体と、殻にこもる機体" },
      { stage: 1, foes: [2, 11], level: 1, note: "高台の砲撃機と、砲撃を呼ぶ機体" },
      { stage: 2, foes: [8, 1], level: 1, note: "前へ出てくる二人" },
      { stage: 0, foes: [12, 3], level: 1, note: "撃ち続ける二人。撃ち尽くしたときに攻める" },
      { stage: 1, foes: [0, 2], level: 2, note: "前衛と砲撃の組" },
    ],
  },
  {
    id: "offing", name: "ガイヨウ", sub: "外洋", legs: [
      { stage: 2, foes: [1, 7], level: 1, note: "格闘機が二人" },
      { stage: 0, foes: [2, 6], level: 2, note: "砲撃と子機" },
      { stage: 1, foes: [4, 10], level: 2, note: "置きレンズと貝砲台。置き物から壊す" },
      { stage: 2, foes: [9, 1], level: 2, note: "霧に隠れて近づく格闘機" },
      { stage: 0, foes: [13, 14], level: 2, note: "飛び回る二人。変形を解いて滑るところを撃つ" },
      { stage: 0, foes: [0, 5], level: 3, note: "3000が二人" },
      { stage: 1, foes: [1, 11], level: 3, note: "引き寄せと砲撃要請" },
    ],
  },
  {
    id: "abyss", name: "フカミ", sub: "深み", legs: [
      { stage: 1, foes: [3, 5], level: 3, note: "援護を受ける格闘機" },
      { stage: 2, foes: [8, 4], level: 3, note: "受け止める盾役と、遠くの照射" },
      { stage: 0, foes: [7, 0], level: 3, note: "前衛が二人" },
      { stage: 2, foes: [9, 10], level: 4, note: "近づかせない組" },
      { stage: 1, foes: [6, 2], level: 4, note: "着地を見逃さない" },
      { stage: 2, foes: [15, 14], level: 4, note: "重い一発と、途切れない砲撃" },
      { stage: 0, foes: [4, 5], level: 4, note: "最後の二人" },
    ],
  },
];

export const COURSES: readonly Course[] = PLAN.map(({ legs, sub, ...c }) => {
  const open = legs.filter((l) => l.foes.every((i) => !MACHINES[i]!.draft));
  return { ...c, sub: `${sub} 全${open.length}戦`, legs: open };
});
