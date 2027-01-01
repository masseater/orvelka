import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  reachOf,
  trains,
  type ActionDef,
  type MoveCard,
  type ShotSpec,
} from "#/tuning/index.ts";
import { DEG } from "#/math.ts";
import { knob, same, sheet, times, type Knob, type Source } from "../sheet.ts";

type Loose<T> = { -readonly [K in keyof T]: T[K] };
type Class = "plain" | "snipe" | "beam" | "other";
export interface Arm {
  card: MoveCard;
  def: Loose<ActionDef>;
  shots: readonly Loose<ShotSpec>[];
  was: ActionDef;
  kind: Class;
}

const SHARP = SYSTEM.lock.aimTurn / DEG;
const STRAIGHT: ReadonlySet<string> = new Set(["shot", "boomerang", "fin"]);

const classOf = ({ weapon, fly }: MoveCard, def: ActionDef): Class => {
  if (def.spawns![0]!.shot.kind === "laser") return "beam";
  if (def.aimTurn !== undefined) return "snipe";
  const rapid = def.spawns!.some((s) => (s.shot.flinch ?? 1) < 1);
  return weapon === "main" && !fly && !rapid ? "plain" : "other";
};
export const ARMS: readonly Arm[] = [...CARDS.values()].flatMap((card) => {
  const def = card.def;
  if (isMelee(def) || !def.spawns?.length || derived(card) || card.fly) return [];
  if (MACHINES[card.machine]!.draft || card.weapon === "super") return [];
  const shots = [...new Set(def.spawns.map((s) => s.shot))];
  return [{ card, def, shots, was: structuredClone(def), kind: classOf(card, def) }];
});
export const NAMES = ARMS.map(({ card, def }) => `${MACHINES[card.machine]!.name} ${def.label}`);

const own = ARMS.map(({ was }) => was.start);
const late: Record<"plain" | "snipe" | "beam", number> = { plain: 0, snipe: 0, beam: 0 };

function lay(i: number): void {
  const { def, was, kind } = ARMS[i]!;
  const by = Math.max(1, own[i]! + (kind === "other" ? 0 : late[kind])) - was.start;
  def.start = was.start + by;
  def.total = was.total + by;
  def.spawns!.forEach((s, k) => void (s.at = was.spawns![k]!.at + by));
  if (was.loop) def.loop = { ...was.loop, from: was.loop.from + by, to: was.loop.to + by };
}

const together = (...kinds: (keyof typeof late)[]): Source => ({
  get: () => late[kinds[0]!],
  set: (v) => {
    for (const kind of kinds) late[kind] = v!;
    ARMS.forEach((_, i) => lay(i));
  },
});
const mine = (k: Knob): Knob => ({ ...k, own: true });
const straight = (i: number): boolean => STRAIGHT.has(ARMS[i]!.shots[0]!.kind);

const limit = (id: "up" | "down", to: "aimUp" | "aimDown", name: string, help: string): Knob =>
  mine({
    ...knob(
      id,
      name,
      "度",
      [0, 90, 1],
      {
        get: (i) => (trains(ARMS[i]!.def) ? reachOf(ARMS[i]!.def)[id] : undefined),
        set: (v, i) => void (ARMS[i]!.def[to] = v),
      },
      times(1 / DEG),
      help,
    ),
    idle: (i) => !trains(ARMS[i]!.def),
  });

export const SHEET = sheet(
  [
    {
      id: "main",
      name: "発生と銃口補正",
      knobs: [
        mine(
          knob(
            "start",
            "発生",
            "コマ",
            [4, 70, 1],
            {
              get: (i) => own[i],
              set: (v, i) => {
                own[i] = v!;
                lay(i);
              },
            },
            same,
            "押してから弾が出るまで。60コマで1秒",
          ),
        ),
        mine(
          knob(
            "turn",
            "銃口補正の追う速さ",
            "度",
            [0, SHARP, 0.1],
            {
              get: (i) => ARMS[i]!.def.aimTurn ?? SYSTEM.lock.aimTurn,
              set: (v, i) => void (ARMS[i]!.def.aimTurn = v),
            },
            times(1 / DEG),
            `弾が出る瞬間まで、敵を追って狙いを1コマに何度回せるか`,
          ),
        ),
        mine({
          ...knob(
            "leads",
            "銃口補正の先読み",
            "%",
            [0, 100, 5],
            {
              get: (i) => (straight(i) ? (ARMS[i]!.shots[0]!.leads ?? 0) : undefined),
              set: (v, i) => {
                for (const shot of ARMS[i]!.shots) if (v !== undefined) shot.leads = v;
              },
            },
            times(100),
            "敵の横の動きを、弾が届くまでの分だけ先に狙う。100なら、同じ速さで走り続ける敵に当たる",
          ),
          idle: (i) => !straight(i),
        }),
        limit(
          "up",
          "aimUp",
          "銃口が上へ向く限り",
          "敵がこれより上にいても、銃口と弾はこの角度で止まる",
        ),
        limit(
          "down",
          "aimDown",
          "銃口が下へ向く限り",
          "敵がこれより下にいても、銃口と弾はこの角度で止まる",
        ),
        knob(
          "plain",
          "普通のメインをまとめて遅く",
          "コマ",
          [-10, 20, 1],
          together("plain"),
          same,
          "連射、狙撃、照射のメインは動かない",
        ),
        knob(
          "slow",
          "狙撃と照射をまとめて遅く",
          "コマ",
          [-20, 30, 1],
          together("snipe", "beam"),
          same,
          "機体ごとの差は残る",
        ),
      ],
      presets: [
        { name: "メインをさらに3コマ遅く", at: { plain: 3 } },
        { name: "狙撃と照射をさらに8コマ遅く", at: { slow: 8 } },
        { name: "この武装の銃口補正を弱く", at: { turn: 0.5, leads: 0 } },
        { name: "この武装の銃口補正を最大に", at: { turn: SHARP, leads: 100 } },
      ],
    },
  ],
  ARMS.map(({ def }) => def.id),
);
