import { strike } from "#/bench/index.catalog.ts";
import type { RouteName } from "#/gunnery/index.routes.ts";
import type { ShowName } from "#/motion/index.ts";
import { ST, type Fighter, type World } from "#/sim/index.ts";
import { close, parse } from "#/trials/index.ts";
import {
  CARDS,
  MACHINES,
  FALLS,
  REACTIONS,
  derived,
  isMelee,
  trained,
  type Fall,
  type MoveCard,
  type ReactionKind,
} from "#/tuning/index.ts";

export interface ClipItem {
  id: string;
  group: "検査" | "演出" | "基本動作" | "武装・格闘";
  label: string;
  tag: string;
  total: number;
  kind: "show" | "script" | "strike" | "move";
  show?: ShowName;
  script?: string;
  strikeSpec?: ReactionKind;
  fall?: Fall;
  strikeAt?: number;
  card?: MoveCard;
  dist: number;
  supportsAir: boolean;
  flees?: RouteName;
}

const jumpHeldAfter = (
  id: string,
  how: ReactionKind,
  where: "" | "空中",
  after: number,
): ClipItem => {
  const strikeAt = where ? 26 : 10;
  return {
    id: `check.${id}`,
    group: "検査",
    label: `${where}${REACTIONS[how].name}ジャンプ`,
    tag: "HOLD",
    total: strikeAt + after,
    kind: "strike",
    strikeSpec: how,
    strikeAt,
    script: `${where ? "5C*22 5*5" : "5*11"} 5C*${after}`,
    dist: 65,
    supportsAir: false,
  };
};

const PASS = "8C 8 8C 8*8 8B";

const played = (
  id: string,
  label: string,
  tag: string,
  dist: number,
  script: string,
): ClipItem => ({
  id: `check.${id}`,
  group: "検査",
  label,
  tag,
  total: parse(script).length,
  kind: "script",
  script,
  dist,
  supportsAir: false,
});

const passThen = (id: string, next: string, move: string): ClipItem =>
  played(
    `pass.${id}`,
    `BD格から${next}`,
    "CAMERA",
    47,
    `5*6 ${PASS} 5*5 5B 5*5 5B 5*14 ${move} 5*90`,
  );

const CHECK_CLIPS: readonly ClipItem[] = [
  jumpHeldAfter("staggerJump", "stagger", "", 90),
  jumpHeldAfter("staggerJumpAir", "stagger", "空中", 90),
  jumpHeldAfter("knockJump", "knock", "", 125),
  passThen("back", "後ろBD", "2C 2 2C*40"),
  passThen("again", "BD格", PASS),
  played("recoil.sub", "歩いてサブ射撃", "RECOIL", 80, "8*30 5S 5*80"),
  played("recoil.spshot", "歩いて特殊射撃", "RECOIL", 80, "8*30 5X 5*110"),
  played("miss.b", "後格の空振り", "MISS", 160, "5*6 2B 5*90"),
  played("miss.d", "BD格の空振り", "MISS", 320, `5*6 ${PASS} 5*90`),
];

const SHOW_CLIPS: readonly ClipItem[] = [
  {
    id: "show.enter",
    group: "演出",
    label: "出撃",
    tag: "ENTER",
    total: 95,
    kind: "show",
    show: "enter",
    dist: 60,
    supportsAir: false,
  },
  {
    id: "show.burst",
    group: "演出",
    label: "覚醒",
    tag: "BURST",
    total: 95,
    kind: "show",
    show: "burst",
    dist: 60,
    supportsAir: false,
  },
  {
    id: "show.win",
    group: "演出",
    label: "勝利",
    tag: "WIN",
    total: 110,
    kind: "show",
    show: "win",
    dist: 60,
    supportsAir: false,
  },
  {
    id: "show.lose",
    group: "演出",
    label: "敗北",
    tag: "LOSE",
    total: 110,
    kind: "show",
    show: "lose",
    dist: 60,
    supportsAir: false,
  },
  {
    id: "show.fall",
    group: "演出",
    label: "撃墜",
    tag: "FALL",
    total: 100,
    kind: "show",
    show: "fall",
    dist: 60,
    supportsAir: false,
  },
];

export const REST = 160;
const LEVER: Record<string, string> = {
  "5": "レバーなし",
  "8": "前",
  "2": "後ろ",
  "6": "右",
  "4": "左",
};

const BASIC_CLIPS: readonly ClipItem[] = [
  {
    id: "basic.idle",
    group: "基本動作",
    label: "立ち",
    tag: "IDLE",
    total: 90,
    kind: "script",
    script: "5*90",
    dist: 65,
    supportsAir: false,
  },
  {
    id: "basic.walk",
    group: "基本動作",
    label: "歩行",
    tag: "WALK",
    total: 90,
    kind: "script",
    script: "8*90",
    dist: 80,
    supportsAir: false,
  },
  {
    id: "basic.dash",
    group: "基本動作",
    label: "ブーストダッシュ",
    tag: "BD",
    total: 80,
    kind: "script",
    script: "8C 8 8C 8*75",
    dist: 95,
    supportsAir: true,
  },
  {
    id: "basic.step",
    group: "基本動作",
    label: "ステップ",
    tag: "STEP",
    total: 85,
    kind: "script",
    script: "6 5 6 5*35 4 5 4 5*45",
    dist: 70,
    supportsAir: true,
  },
  {
    id: "basic.jump",
    group: "基本動作",
    label: "上昇・着地",
    tag: "JUMP",
    total: 95,
    kind: "script",
    script: "5C*28 5*67",
    dist: 65,
    supportsAir: false,
  },
  {
    id: "basic.guard",
    group: "基本動作",
    label: "ガード",
    tag: "GUARD",
    total: 75,
    kind: "script",
    script: "2 5 8 5*70",
    dist: 65,
    supportsAir: true,
  },
  {
    id: "basic.hit",
    group: "基本動作",
    label: "被弾よろけ",
    tag: "HIT",
    total: 85,
    kind: "strike",
    strikeSpec: "stagger",
    dist: 65,
    supportsAir: true,
  },
  {
    id: "basic.down",
    group: "基本動作",
    label: "ダウン",
    tag: "DOWN",
    total: 110,
    kind: "strike",
    strikeSpec: "knock",
    dist: 65,
    supportsAir: true,
  },
  ...["5", "8", "2", "6", "4"].map((way): ClipItem => ({
    id: `basic.ukemi.${way}`,
    group: "基本動作",
    label: `受け身 ${LEVER[way]}`,
    tag: "TECH",
    total: 125,
    kind: "strike",
    strikeSpec: "knock",
    script: `5*45 ${way}C*6 ${way}*30 5*44`,
    dist: 65,
    supportsAir: false,
  })),
  ...(Object.keys(FALLS) as Fall[]).map((fall): ClipItem => ({
    id: `basic.fall.${fall}`,
    group: "基本動作",
    label: `強制ダウン ${FALLS[fall].name}`,
    tag: "DOWN",
    total: 125,
    kind: "strike",
    strikeSpec: "knock",
    fall,
    dist: 65,
    supportsAir: true,
  })),
];

function zunda(machine: number): ClipItem {
  const main = MACHINES[machine]!.actions.main[0]!;
  const lastShot = Math.max(main.start, ...(main.spawns ?? []).map((s) => s.at));
  const fire = `A*2 5*${lastShot - 2}`;
  const dash = (way: string): string => `${way}C ${way} ${way}C ${way}*6`;
  const script = ["5*6", fire, dash("9"), fire, dash("7"), fire, "5*50"].join(" ");
  return {
    id: "basic.zunda",
    group: "基本動作",
    label: "ズンダ",
    tag: "ZUNDA",
    total: parse(script).length,
    kind: "script",
    script,
    dist: 110,
    supportsAir: true,
  };
}

const WEAPON_ORDER: Record<MoveCard["weapon"], number> = {
  main: 0,
  sub: 1,
  spShot: 2,
  spMelee: 3,
  chargeShot: 4,
  chargeMelee: 5,
  melee: 6,
  counter: 7,
  branch: 8,
  super: 9,
};

const tagOf = (c: MoveCard): string => {
  if (derived(c)) return c.key.toUpperCase();
  if (c.weapon === "super") return "SUPER";
  if (c.weapon === "chargeShot") return "CS";
  if (c.weapon === "chargeMelee") return "CM";
  if (c.weapon === "spShot") return "SP.S";
  if (c.weapon === "spMelee") return "SP.M";
  return c.key.toUpperCase();
};

const CHASED: ReadonlySet<MoveCard["weapon"]> = new Set(["main", "spShot", "chargeShot"]);
const FLED: readonly RouteName[] = ["右", "真上", "真下", "背後左"];

const chases = (cards: readonly MoveCard[]): ClipItem[] =>
  cards
    .filter(
      (c) =>
        CHASED.has(c.weapon) &&
        !derived(c) &&
        !c.fly &&
        !isMelee(c.def) &&
        c.def.spawns?.some(trained),
    )
    .flatMap((card) =>
      FLED.map((flees): ClipItem => ({
        id: `check.aim.${card.id}.${flees}`,
        group: "検査",
        label: `敵が${flees}へ ${card.def.label}`,
        tag: "AIM",
        total: card.weapon === "chargeShot" ? 170 : 120,
        kind: "move",
        card,
        dist: 70,
        supportsAir: false,
        flees,
      })),
    );

export function clipsForMachine(machine: number): ClipItem[] {
  const cards = [...CARDS.values()]
    .filter((c) => c.machine === machine)
    .sort(
      (a, b) =>
        Number(derived(a)) - Number(derived(b)) ||
        WEAPON_ORDER[a.weapon] - WEAPON_ORDER[b.weapon] ||
        a.mode - b.mode ||
        a.id.localeCompare(b.id),
    );
  const moves: ClipItem[] = cards.map((card) => {
    const melee = isMelee(card.def) || close(card);
    const modeTag = card.mode >= 0 ? ` M${card.mode}` : "";
    return {
      id: `move.${card.id}`,
      group: "武装・格闘",
      label: `${card.def.label}${modeTag}`,
      tag: tagOf(card),
      total: card.weapon === "super" ? 180 : melee ? 150 : 120,
      kind: "move",
      card,
      dist: melee ? 26 : 68,
      supportsAir: !card.fly,
    };
  });
  return [
    ...CHECK_CLIPS,
    ...chases(cards),
    ...SHOW_CLIPS,
    ...BASIC_CLIPS,
    zunda(machine),
    ...moves,
  ];
}

export function buildClipWords(
  clip: ClipItem,
  me: Fighter,
  air: boolean,
  openMove: (f: Fighter, c: MoveCard) => string,
): number[] {
  const up = air && clip.supportsAir ? "5C*26 5*6" : "5*6";
  if (clip.kind === "show") return parse("5*120");
  if (clip.kind === "strike")
    return parse(clip.script ?? (air && clip.supportsAir ? "5C*22 5*100" : "5*120"));
  if (clip.kind === "script") {
    const head = air && clip.supportsAir ? "5C*22 5*4 " : "";
    return parse(`${head}${clip.script ?? "5*90"}`);
  }
  const card = clip.card!;
  if (card.weapon === "super") {
    me.ex = 100;
    me.burstLeft = 900;
    me.superUsed = 0;
  }
  const held = card.weapon === "chargeShot" || card.weapon === "chargeMelee";
  return parse(`${held && !air ? "" : up} ${openMove(me, card)} 5*${REST}`);
}

export function applyClipStrike(
  clip: ClipItem,
  w: World,
  me: Fighter,
  frame: number,
  air: boolean,
): void {
  const fireAt = clip.strikeAt ?? (air && clip.supportsAir ? 26 : 10);
  if (clip.kind === "strike" && clip.strikeSpec && frame === fireAt) {
    strike(w, me, clip.strikeSpec, 2, clip.fall);
  }
}

const STATE_NAMES = new Map<number, string>([
  [ST.ground, "立ち"],
  [ST.rise, "上昇"],
  [ST.fall, "落下"],
  [ST.land, "着地"],
  [ST.down, "ダウン"],
  [ST.getUp, "起き上がり"],
  [ST.ukemi, "受け身"],
]);
const REACTING: ReadonlySet<number> = new Set([ST.stagger, ST.stun, ST.knock]);

export const stateNameOf = (f: Fighter): string =>
  REACTING.has(f.state) && f.reaction
    ? REACTIONS[f.reaction].name
    : (STATE_NAMES.get(f.state) ?? "");

export const STATE_LABELS = new Map<number, string>([
  [ST.ground, "GROUND"],
  [ST.rise, "RISE"],
  [ST.fall, "FALL"],
  [ST.dash, "DASH"],
  [ST.dashEnd, "DASH END"],
  [ST.step, "STEP"],
  [ST.stepEnd, "STEP END"],
  [ST.land, "LAND"],
  [ST.guard, "GUARD"],
  [ST.guardHit, "GUARD HIT"],
  [ST.slide, "SLIDE"],
  [ST.act, "ACT"],
  [ST.stagger, "STAGGER"],
  [ST.stun, "STUN"],
  [ST.knock, "KNOCK"],
  [ST.down, "DOWN"],
  [ST.getUp, "GET UP"],
  [ST.dead, "DEAD"],
  [ST.enter, "ENTER"],
  [ST.ukemi, "UKEMI"],
  [ST.burst, "BURST"],
  [ST.recoil, "RECOIL"],
  [ST.morph, "MORPH"],
]);
