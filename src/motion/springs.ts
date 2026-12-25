import { clamp, wrap } from "#/math.ts";
import { spring } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import { CHANNELS, zero, type Channel, type Pose } from "./pose.ts";

const set = (...list: Channel[]): ReadonlySet<Channel> => new Set(list);
const ARMS = set(
  "rx",
  "ry",
  "rz",
  "re",
  "rt",
  "rw",
  "rwy",
  "rg",
  "rf",
  "lx",
  "ly",
  "lz",
  "le",
  "lt",
  "lw",
  "lwy",
  "lg",
  "lf",
  "hold",
  "grip",
);
const SOFT = set("sail", "sailL", "sailUp", "sailBack", "skirt", "heat", "pack");
const HIPS = set(
  "py",
  "pz",
  "px",
  "pitch",
  "roll",
  "yaw",
  "tumble",
  "cart",
  "spin",
  "screw",
  "sink",
);
const LENGTH = set("py", "pz", "px", "Lx", "Lz", "Rx", "Rz");
const ROUND = set("tumble", "spin", "screw", "twirl", "cart");
const PACES = [
  ["flap", 0.42],
  ["arms", 0.66],
  ["stiff", 0.84],
  ["stiff", 0.74],
] as const;
const PLACE = Object.fromEntries(CHANNELS.map((c, i) => [c, i])) as Record<Channel, number>;
const RULES = CHANNELS.map((c) => ({
  c,
  leg: /^[LR]/.test(c),
  round: ROUND.has(c),
  far: LENGTH.has(c) ? 1.4 : ROUND.has(c) ? 2.4 : 0.42,
  pace: SOFT.has(c) ? 0 : ARMS.has(c) ? 1 : HIPS.has(c) ? 2 : 3,
}));
export const BRUNT = 0.55;

export class Springs {
  readonly aimed: Pose = zero();
  private readonly kit: Kit;
  private readonly gap = new Float64Array(CHANNELS.length);
  private readonly rush = new Float64Array(CHANNELS.length);
  private readonly shove = new Float64Array(CHANNELS.length);
  private readonly prior = new Float64Array(CHANNELS.length);
  private since = 9;

  constructor(kit: Kit) {
    this.kit = kit;
  }

  get give(): number {
    return 0.42 + 0.58 * Math.min(1, this.since / 3);
  }

  kick(c: Channel, v: number): void {
    this.shove[PLACE[c]]! += v;
  }

  rest(): void {
    for (const x of [this.gap, this.rush, this.shove]) x.fill(0);
  }

  age(cut: boolean, braced: boolean, still: boolean): void {
    if (cut) this.since = braced ? 3 : 0;
    else if (!still) this.since++;
  }

  join(
    goal: Pose,
    {
      cut,
      jumped,
      frozen,
      firm,
      whirl,
      ...paces
    }: {
      cut: boolean;
      jumped: boolean;
      frozen: boolean;
      firm: boolean;
      whirl: boolean;
      stiff: number;
      arms: number;
      flap: number;
    },
  ): void {
    const { gap, rush, shove, aimed, prior } = this;
    const { p, style } = this.kit;
    const { give } = this;
    const springs = PACES.map(([pace, z]) => spring(paces[pace] * give, z));
    RULES.forEach(({ c, leg, far, round, pace }, i) => {
      const from = p[c];
      const to = goal[c];
      let now = to;
      if (jumped || c === "gun" || (c === "blade" && !style.swap)) gap[i] = rush[i] = 0;
      else if (c === "blade") now = clamp(from + (to > 0.5 ? 0.26 : -0.2), 0, 1);
      else if (c === "heat") now = from + (to - from) * (to > from ? 0.5 : 0.3);
      else {
        if (cut || (!frozen && (leg || !firm) && Math.abs(to - aimed[c]) > far)) {
          gap[i] = round ? wrap(from - to) : from - to;
          rush[i] =
            cut && !(round && (firm || whirl)) ? clamp((from - prior[i]!) * 33, -22, 22) : 0;
        }
        const { xx, xv, vx, vv } = springs[pace]!;
        const x = gap[i]!,
          v = rush[i]! + shove[i]!;
        gap[i] = frozen ? x * BRUNT : x * xx + v * xv;
        rush[i] = frozen ? v : x * vx + v * vv;
        now = to + gap[i]!;
      }
      p[c] = now;
      prior[i] = jumped ? now : from;
      shove[i] = 0;
      aimed[c] = to;
    });
  }
}
