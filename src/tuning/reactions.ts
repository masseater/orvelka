type Launch = readonly [forward: number, up: number];
interface Held {
  name: string;
  state: "stagger" | "stun";
  frames: number;
  launch: Launch;
  draws?: true;
  collapses?: true;
}
interface Thrown {
  name: string;
  state: "knock";
  ukemi?: number;
  launch: Launch;
  rebounds?: true;
}

const TABLE = {
  stagger: { name: "よろけ", state: "stagger", frames: 28, launch: [0.55, 0] },
  midStagger: { name: "中よろけ", state: "stagger", frames: 42, launch: [0.5, 0.1] },
  heavyStagger: { name: "大よろけ", state: "stagger", frames: 56, launch: [0.5, 0.1] },
  kneel: { name: "引き寄せ", state: "stun", frames: 54, launch: [0, 0], draws: true },
  stun: { name: "弱スタン", state: "stun", frames: 90, launch: [0, 0] },
  hardStun: { name: "強スタン", state: "stun", frames: 90, launch: [0, 0], collapses: true },
  burn: { name: "炎上スタン", state: "stun", frames: 60, launch: [0, 0] },
  hold: { name: "掴み", state: "stun", frames: 90, launch: [0, 0] },
  knock: { name: "吹き飛び", state: "knock", ukemi: 52, launch: [1.1, 1.4] },
  float: { name: "打ち上げ", state: "knock", ukemi: 60, launch: [1.1, 1.3] },
  flip: { name: "半回転ダウン", state: "knock", ukemi: 78, launch: [0.5, 1.6] },
  dust: { name: "砂埃ダウン", state: "knock", launch: [0.3, 1.9] },
  spin: { name: "回転ダウン", state: "knock", launch: [2.8, 1] },
  slam: { name: "叩きつけ", state: "knock", launch: [0.8, -2.4] },
  bounce: { name: "バウンド", state: "knock", launch: [0.5, -1.4], rebounds: true },
  forced: { name: "強制ダウン", state: "knock", launch: [1.1, 1.3] },
} as const satisfies Record<string, Held | Thrown>;

interface Falling {
  name: string;
  launch: Launch;
}
const FALLING = {
  drill: { name: "錐揉み", launch: [1.1, 1.3] },
  hurl: { name: "縦回転", launch: [0.8, 1.9] },
  pierce: { name: "水平", launch: [2.3, 0.75] },
  slump: { name: "崩れ落ち", launch: [0.35, 0.55] },
  sweep: { name: "横回転", launch: [1.4, 1.1] },
  spike: { name: "叩きつけ", launch: [0.8, -2.4] },
} as const satisfies Record<string, Falling>;

export type Fall = keyof typeof FALLING;
export const FALLS: Readonly<Record<Fall, Falling>> = FALLING;

export type ReactionKind = keyof typeof TABLE;
export type HitKind = Exclude<ReactionKind, "forced">;
export const REACTIONS: Readonly<Record<ReactionKind, Held | Thrown>> = TABLE;
export const HIT_KINDS = (Object.keys(TABLE) as ReactionKind[]).filter(
  (k): k is Exclude<HitKind, "hold"> => k !== "forced" && k !== "hold",
);

export const launches = (kind: ReactionKind): boolean => REACTIONS[kind].state === "knock";
const keyed = (test: (r: Held | Thrown) => boolean): ((kind: ReactionKind | "") => boolean) => {
  const kinds: ReadonlySet<string> = new Set(
    Object.entries(REACTIONS).flatMap(([k, r]) => (test(r) ? [k] : [])),
  );
  return (kind) => kinds.has(kind);
};
export const untechable = keyed((r) => r.state === "knock" && r.ukemi === undefined);
export const rebounds = keyed((r) => r.state === "knock" && r.rebounds === true);
export const collapses = keyed((r) => r.state !== "knock" && r.collapses === true);

const OWN_FALL: Partial<Record<ReactionKind, Fall>> = {
  flip: "hurl",
  dust: "sweep",
  slam: "spike",
  bounce: "spike",
};
export const fallOf = (kind: ReactionKind, struck: Fall = "drill"): Fall =>
  OWN_FALL[kind] ?? struck;
