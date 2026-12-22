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

export const COURSES: Course[] = [
  {
    id: "shoal", name: "アサセ", sub: "浅瀬 全5戦", legs: [
      { stage: 0, foes: [3, 3], level: 0, note: "動きの遅い相手。着地を撃つ練習" },
      { stage: 0, foes: [1, 3], level: 0, note: "格闘機が混ざる" },
      { stage: 1, foes: [2, 3], level: 1, note: "高台の砲撃機" },
      { stage: 2, foes: [0, 1], level: 1, note: "前へ出てくる二人" },
      { stage: 1, foes: [0, 2], level: 2, note: "前衛と砲撃の組" },
    ],
  },
  {
    id: "offing", name: "ガイヨウ", sub: "外洋 全6戦", legs: [
      { stage: 2, foes: [1, 1], level: 1, note: "格闘機が二人" },
      { stage: 0, foes: [2, 2], level: 2, note: "撃ち続ける二人" },
      { stage: 1, foes: [0, 3], level: 2, note: "3000と1500の組" },
      { stage: 2, foes: [2, 1], level: 2, note: "霧の骨場" },
      { stage: 0, foes: [0, 0], level: 3, note: "3000が二人" },
      { stage: 1, foes: [1, 2], level: 3, note: "引き寄せと砲撃" },
    ],
  },
  {
    id: "abyss", name: "フカミ", sub: "深み 全6戦", legs: [
      { stage: 1, foes: [3, 1], level: 3, note: "援護を受ける格闘機" },
      { stage: 2, foes: [0, 2], level: 3, note: "遠近の組" },
      { stage: 0, foes: [1, 0], level: 3, note: "前衛が二人" },
      { stage: 2, foes: [2, 3], level: 4, note: "近づかせない組" },
      { stage: 1, foes: [0, 1], level: 4, note: "着地を見逃さない" },
      { stage: 0, foes: [0, 3], level: 4, note: "最後の二人" },
    ],
  },
];
