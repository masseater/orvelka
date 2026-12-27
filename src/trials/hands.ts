import {
  BTN,
  NEUTRAL,
  ST,
  allReleased,
  isReacting,
  meleeOf,
  packPad,
  setState,
  spec,
  unpackPad,
  type Fighter,
} from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  meleeBy,
  type ActionDef,
  type BurstId,
  type MachineSpec,
  type MeleeKey,
  type MoveCard,
} from "#/tuning/index.ts";
import { cloneRig, parse, ready, rig, type Rig } from "./drive.ts";

type Way = -1 | 0 | 1;
type Part = "初段" | "中段" | "締め" | "単発" | "主射" | "射撃" | "覚醒技";
type End = "強制ダウン" | "受け身" | "倒れる" | "抜ける" | "当たらない";
export interface Tale {
  parts: readonly Part[];
  end: End;
  dmg: number;
  held: number;
  landed: boolean;
}

const LEAN: Record<string, readonly [Way, Way]> = {
  n: [0, 0],
  f: [0, 1],
  s: [1, 0],
  b: [0, -1],
  d: [0, 0],
};
const TAP = 4;
const BEAT = 9;
const PATIENCE = 140;
const SPRAY = 100;
const FLIGHT = 260;
const FRENZY = 420;
const CHASE = 60;
const BESIDE = 45;
const ROUNDS = 60;
const TANK = 5;
const UNANSWERED = 24;
export const SEEN = 60;
const BLAZE = 1200;

export interface Field {
  walks?: Way;
  high?: number | readonly [me: number, foe: number];
  aside?: boolean;
  mode?: number;
  boost?: number;
  burst?: BurstId;
}

export class Hand {
  readonly r: Rig;
  readonly late: number;
  private readonly walks: Way;
  private readonly high: readonly [me: number, foe: number];
  private readonly aside: boolean;
  private readonly boost: number;
  readonly parts: Part[] = [];
  dmg = 0;
  private at = 0;
  private from = 0;
  private last = 0;
  private seen = 0;
  private way: Way = 1;
  private caught = false;
  private spray = false;
  private landed = false;
  private afresh = false;
  private hold: Way = 0;
  private slipped: End | "" = "";

  constructor(
    machine: number,
    late: number,
    gap: number,
    prior = 0,
    { walks = 0, high = 0, aside = false, mode = 0, boost = 1, burst }: Field = {},
  ) {
    this.late = late;
    this.walks = walks;
    this.high = typeof high === "number" ? [high, high] : high;
    this.aside = aside;
    this.boost = SYSTEM.boostMax * boost;
    this.r = rig([machine, null, TANK, null], { dist: gap });
    Object.assign(this.me, { x: 0, target: 2, superUsed: 1, mode });
    if (burst !== undefined) Object.assign(this.me, { burstType: burst, burstLeft: BLAZE });
    Object.assign(this.foe, { x: 0, target: 0, hp: 9999, hpMax: 9999, downValue: prior });
    for (const f of [this.me, this.foe]) if (this.float(f)) setState(f, ST.fall);
  }
  clone(): Hand {
    const copy = Object.create(Hand.prototype) as Hand;
    Object.assign(copy, this, {
      r: cloneRig(this.r),
      parts: [...this.parts],
    });
    return copy;
  }
  get me(): Fighter {
    return this.r.w.fighters[0]!;
  }
  get foe(): Fighter {
    return this.r.w.fighters[1]!;
  }
  get apart(): number {
    return Math.hypot(this.me.x - this.foe.x, this.me.z - this.foe.z);
  }
  private get main(): ActionDef {
    const { main } = spec(this.me).actions;
    return main[this.me.mode] ?? main[0]!;
  }
  get light(): boolean {
    return (this.main.spawns![0]!.shot.flinch ?? 1) < 1;
  }
  get shining(): boolean {
    return (
      this.me.action === this.main &&
      this.r.w.shots.some((s) => s.owner === this.me.slot && s.spec.kind === "laser")
    );
  }
  get busy(): boolean {
    return (
      this.me.meleeKey !== "" ||
      (this.me.action !== null && !(this.light && this.me.action === this.main))
    );
  }
  get over(): boolean {
    return this.foe.yellowLock > 0 || this.slipped !== "" || this.at > 900;
  }

  private float(f: Fighter): boolean {
    const y = this.high[f === this.me ? 0 : 1];
    if (y) Object.assign(f, { y, vy: 0, grounded: 0 });
    return y > 0;
  }
  private squirm(): number {
    if (!this.caught) return packPad({ x: this.walks, y: 0, btn: 0 });
    if (this.foe.yellowLock) return NEUTRAL;
    return packPad({ x: this.at % 4 < 2 ? -1 : 1, y: 0, btn: this.at % 4 < 2 ? BTN.jump : 0 });
  }
  private partOf(id: string): Part {
    const { def, weapon } = CARDS.get(id)!;
    if (weapon === "super") return "覚醒技";
    if (!isMelee(def)) return def.blow ? "単発" : weapon === "main" ? "主射" : "射撃";
    const last = def.stages.length - 1;
    if (!last) return "単発";
    const stage = this.me.meleeKey && meleeOf(this.me)!.id === id ? this.me.meleeStage : 0;
    return stage === 0 ? "初段" : stage === last ? "締め" : "中段";
  }
  private trigger(): number {
    if (!this.spray) return 0;
    return this.main.loop || this.at % BEAT < TAP ? BTN.shot : 0;
  }
  tick(btn = 0, x: Way = 0, y: Way = 0): void {
    const { r, me, foe } = this;
    if (!this.parts.length) this.float(foe);
    const n = r.log.length;
    r.step([packPad({ x, y, btn: btn | this.trigger() }), NEUTRAL, this.squirm(), NEUTRAL]);
    this.at++;
    for (const e of r.log.slice(n))
      if (e.a === me.slot && (e.t === "shoot" || e.t === "swing")) this.afresh = true;
      else if (e.a === me.slot && e.t === "land") {
        this.landed = this.parts.length > 0;
        this.afresh = false;
      } else if (e.t === "hit" && e.a === foe.slot) {
        if (this.afresh) this.landed = false;
        if (!this.parts.length) {
          this.from = this.at;
          me.boost = Math.min(me.boost, this.boost);
        }
        this.parts.push(this.partOf(e.s.split("|")[0]!));
        this.dmg += e.v;
        this.last = this.at;
      }
    this.caught ||= this.parts.length > 0 && isReacting(foe);
    if (!this.caught || this.over || me.hp <= 0) return;
    this.last = this.at;
    if (foe.state === ST.ukemi) this.slipped = "受け身";
    else if (foe.state === ST.down) this.slipped = "倒れる";
    else if (!isReacting(foe)) this.slipped = "抜ける";
  }
  rest(frames: number, x: Way = 0, y: Way = 0): void {
    for (let i = 0; i < frames; i++) this.tick(0, x, y);
  }
  tap(btn: number, x: Way = 0, y: Way = 0): void {
    this.seen = this.parts.length;
    for (let i = 0; i < TAP; i++) this.tick(btn, x, y);
  }
  shoot(): void {
    this.spray = this.light;
    this.tap(BTN.shot);
    for (let i = 0; i < SPRAY && this.spray && !this.caught; i++) this.tick();
  }
  load(): void {
    this.me.ammo = this.me.ammo.map(() => ROUNDS);
  }
  use(card: MoveCard): void {
    const script = parse(ready(this.me, card));
    const beam = (card.def as ActionDef).spawns?.some((s) => s.shot.kind === "laser");
    this.load();
    for (const { btn, x, y } of script.map(unpackPad)) this.tick(btn, x, y);
    while (
      this.me.action &&
      !this.over &&
      (beam || (!this.parts.length && !allReleased(this.me.action, this.me.moveFrame)))
    )
      this.tick();
    if (!this.parts.length && this.apart > CHASE) this.dash();
    for (let i = 0; i < FLIGHT && !this.parts.length; i++) {
      this.hold = this.apart > CHASE ? 1 : 0;
      this.tick(0, 0, this.hold);
    }
    this.seen = 0;
  }
  strike(key: string): void {
    const [x, y] = LEAN[key]!;
    this.tap(BTN.melee, (x * this.way) as Way, y);
  }
  crown(btn = 0): boolean {
    Object.assign(this.me, { burstLeft: BLAZE, superUsed: 0 });
    this.tap(BTN.burst);
    for (let i = 0; i < CHASE && !this.over && !this.me.superUsed; i++) this.tick();
    const begun = this.me.superUsed > 0;
    for (
      let i = 0;
      i < 300 && !this.over && (this.busy || this.r.w.shots.some((s) => s.owner === this.me.slot));
      i++
    )
      this.tick(i % BEAT < TAP ? btn : 0);
    return begun;
  }
  ignite(burst: BurstId): void {
    Object.assign(this.me, { ex: 100, burstType: burst });
    this.tap(BTN.burst);
    while (this.r.w.halt) this.tick();
    this.rest(this.late);
  }
  hop(): void {
    this.way = -this.way as Way;
    for (const x of [this.way, 0, this.way] as const) this.rest(3, x);
  }
  dash(): void {
    const aside = this.aside && this.apart < BESIDE;
    for (const btn of [BTN.jump, 0, BTN.jump])
      for (let i = 0; i < 3; i++) this.tick(btn, aside ? this.way : 0, aside ? 0 : 1);
  }
  close(key: string): void {
    const d = meleeBy(this.me.machine, key);
    for (let i = 0; i < 90 && !this.over && this.apart > d.track * 0.8; i++) this.tick(0, 0, 1);
  }
  looses(): boolean {
    while (
      !this.over &&
      this.me.action &&
      (this.shining || !allReleased(this.me.action, this.me.moveFrame))
    )
      this.tick();
    this.rest(this.late);
    return !this.over;
  }
  sees(): boolean {
    for (let i = 0; i < PATIENCE && !this.over; i++) {
      if (this.caught && this.parts.length > this.seen && !this.shining) {
        this.rest(this.late, 0, this.hold);
        this.hold = 0;
        this.spray = false;
        return !this.over;
      }
      this.tick();
    }
    return false;
  }
  mash(btn: number, key = "n"): void {
    const [x, y] = LEAN[key]!;
    for (let i = 0; i < FRENZY && !this.over; i++)
      this.tick(i % BEAT < TAP ? btn : 0, (x * this.way) as Way, y);
  }
  finish(key: string, upto = Infinity, held = "n"): boolean {
    const end = meleeBy(this.me.machine, key).stages.length - 1;
    const last = Math.min(upto, end);
    const [x, y] = LEAN[held]!;
    this.strike(key);
    for (let i = TAP, idle = TAP; i < 400 && !this.over && idle <= UNANSWERED; i++) {
      idle = this.me.meleeKey ? 0 : idle + 1;
      const d = this.me.meleeKey === key ? meleeOf(this.me) : null;
      const s = d?.stages[this.me.meleeStage];
      if (d && s && this.me.meleeStage === last && this.me.hitsLanded >= (s.hits ?? 1)) {
        this.rest(this.late);
        return !this.over;
      }
      this.tick(end && i % BEAT < TAP ? BTN.melee : 0, (x * this.way) as Way, y);
    }
    return false;
  }
  tale(): Tale {
    for (let i = 0; i < 90 && !this.over && this.parts.length; i++) this.tick();
    const { parts, dmg, foe, landed } = this;
    return {
      parts,
      dmg,
      landed,
      end: !parts.length ? "当たらない" : foe.yellowLock ? "強制ダウン" : this.slipped || "抜ける",
      held: parts.length ? this.last - this.from : 0,
    };
  }
}

export interface Play {
  name: string;
  from: number | "d" | "s";
  prior?: number;
  only?: (m: MachineSpec) => boolean;
  go: (h: Hand) => void;
  fine: (t: Tale) => boolean;
}
const lastOf = (t: Tale): Part | undefined => t.parts.at(-1);
const settled = (t: Tale): boolean =>
  t.end === "強制ダウン" && lastOf(t) !== "初段" && lastOf(t) !== "中段";
const thrice = (t: Tale): boolean => t.end === "強制ダウン" && t.parts.length > 2;
const whole = (t: Tale): boolean => t.parts.includes("単発") || t.parts.includes("締め");
const felled =
  (by: Part) =>
  (t: Tale): boolean =>
    t.end === "強制ダウン" && lastOf(t) === by;
const untilLanding =
  (fine: Play["fine"]): Play["fine"] =>
  (t) =>
    fine(t) || t.landed;
const shotDown = untilLanding(felled("主射"));
const loop =
  (key: string) =>
  (h: Hand): void => {
    h.strike(key);
    while (h.sees()) {
      h.hop();
      h.strike(key);
    }
  };
const then =
  (open: (h: Hand) => void, next: (h: Hand) => void) =>
  (h: Hand): void => {
    open(h);
    if (h.sees()) next(h);
  };
const full =
  (key: string) =>
  (h: Hand): void => {
    h.hop();
    h.finish(key);
  };
const volley = (h: Hand): void => {
  do {
    if (h.busy || (h.parts.length && !h.me.grounded)) h.dash();
    h.shoot();
  } while (h.sees());
};
const drum = (h: Hand): void => {
  h.shoot();
  while (h.looses()) {
    h.dash();
    h.shoot();
  }
};
const lunge = (h: Hand): void => {
  h.dash();
  h.close("d");
  h.strike("d");
};
const again =
  (key: string) =>
  (h: Hand): void => {
    h.strike(key);
    while (h.sees()) h.strike(key);
  };
const ended =
  (key: string, next: (h: Hand) => void) =>
  (h: Hand): void => {
    if (h.finish(key)) next(h);
  };
const shot = (h: Hand): void => h.shoot();
const burst = (h: Hand): void => void h.crown();
const hit =
  (key: string) =>
  (h: Hand): void =>
    h.strike(key);
const hammer =
  (key: string, next = key) =>
  (h: Hand): void => {
    if (h.finish(key, Infinity, next === key ? key : "n")) h.mash(BTN.melee, next);
  };
const spray = (h: Hand): void => h.mash(BTN.shot);
const slashes =
  (key: MeleeKey) =>
  ({ melee }: MachineSpec): boolean =>
    isMelee(melee[key]);
const single =
  (key: MeleeKey) =>
  ({ melee }: MachineSpec): boolean => {
    const d = melee[key];
    return isMelee(d) && d.stages.length === 1;
  };
const leaps = ({ melee }: MachineSpec): boolean => !isMelee(melee.b) && melee.b.dive !== undefined;
const aimed = ({ actions }: MachineSpec): boolean =>
  (actions.main[0]!.spawns![0]!.shot.flinch ?? 1) >= 1;
const strung =
  (key: MeleeKey) =>
  (m: MachineSpec): boolean =>
    slashes(key)(m) && !single(key)(m);

export const PLAYS: readonly Play[] = [
  { name: "横が当たるたびに、ステップして横", from: 24, go: loop("s"), fine: thrice },
  { name: "Nが当たるたびに、ステップしてN", from: 24, go: loop("n"), fine: thrice },
  {
    name: "横が当たったら、ステップして横を出し切る",
    from: 24,
    only: strung("s"),
    go: then(hit("s"), full("s")),
    fine: settled,
  },
  {
    name: "相方の射撃が当たった敵に、横からステップして横を出し切る",
    from: 24,
    prior: 2,
    go: then(hit("s"), full("s")),
    fine: settled,
  },
  {
    name: "Nが当たったら、ステップしてNを出し切る",
    from: 24,
    only: strung("n"),
    go: then(hit("n"), full("n")),
    fine: settled,
  },
  { name: "Nを出し切って、主射", from: 24, go: ended("n", volley), fine: shotDown },
  { name: "横を出し切って、主射", from: 24, go: ended("s", volley), fine: shotDown },
  {
    name: "前格が当たったら、落ちるまで主射",
    from: 24,
    go: then(hit("f"), volley),
    fine: shotDown,
  },
  {
    name: "後格が当たったら、落ちるまで主射",
    from: 24,
    only: slashes("b"),
    go: then(hit("b"), volley),
    fine: shotDown,
  },
  {
    name: "ダッシュ格闘が当たったら、落ちるまで主射",
    from: 90,
    go: then(lunge, volley),
    fine: shotDown,
  },
  {
    name: "ダッシュ格闘が当たったら、横を出し切る",
    from: 90,
    only: strung("s"),
    go: then(lunge, full("s")),
    fine: settled,
  },
  {
    name: "ダッシュ格闘が当たったら、そのまま格闘を連打",
    from: 90,
    go: then(lunge, hammer("n")),
    fine: settled,
  },
  {
    name: "ダッシュ格闘が当たったら、そのまま横へ格闘を連打",
    from: 90,
    go: then(lunge, hammer("s")),
    fine: settled,
  },
  {
    name: "1段のN格が当たったら、そのまま格闘を連打",
    from: 24,
    only: single("n"),
    go: then(hit("n"), hammer("n")),
    fine: settled,
  },
  {
    name: "1段の横格が当たったら、そのまま横へ格闘を連打",
    from: 24,
    only: single("s"),
    go: then(hit("s"), hammer("s")),
    fine: settled,
  },
  {
    name: "1段の前格が当たったら、そのまま格闘を連打",
    from: 24,
    only: single("f"),
    go: then(hit("f"), hammer("n")),
    fine: settled,
  },
  {
    name: "1段の前格が当たったら、そのまま横へ格闘を連打",
    from: 24,
    only: single("f"),
    go: then(hit("f"), hammer("s")),
    fine: settled,
  },
  {
    name: "1段の後格が当たったら、そのまま格闘を連打",
    from: 24,
    only: single("b"),
    go: then(hit("b"), hammer("n")),
    fine: settled,
  },
  {
    name: "1段の後格が当たったら、そのまま横へ格闘を連打",
    from: 24,
    only: single("b"),
    go: then(hit("b"), hammer("s")),
    fine: settled,
  },
  {
    name: "1段のN格が当たるたびに、もう一度Nを1回",
    from: 24,
    only: single("n"),
    go: again("n"),
    fine: thrice,
  },
  {
    name: "1段の横格が当たるたびに、もう一度横を1回",
    from: 24,
    only: single("s"),
    go: again("s"),
    fine: thrice,
  },
  {
    name: "1段の前格が当たるたびに、もう一度前を1回",
    from: 24,
    only: single("f"),
    go: again("f"),
    fine: thrice,
  },
  {
    name: "1段の後格が当たるたびに、もう一度後を1回",
    from: 24,
    only: single("b"),
    go: again("b"),
    fine: thrice,
  },
  {
    name: "跳んで斬る格闘が当たるたびに、もう一度跳ぶ",
    from: 24,
    only: leaps,
    go: again("b"),
    fine: thrice,
  },
  {
    name: "Nを出し切って、そのまま格闘を連打",
    from: 24,
    only: strung("n"),
    go: hammer("n"),
    fine: settled,
  },
  {
    name: "横を出し切って、そのまま格闘を連打",
    from: 24,
    only: strung("s"),
    go: hammer("s", "n"),
    fine: settled,
  },
  {
    name: "横を出し切って、そのまま横へ格闘を連打",
    from: 24,
    only: strung("s"),
    go: hammer("s"),
    fine: settled,
  },
  {
    name: "前格を出し切って、そのまま格闘を連打",
    from: 24,
    only: strung("f"),
    go: hammer("f", "n"),
    fine: settled,
  },
  {
    name: "ダッシュ格闘を出し切って、そのまま格闘を連打",
    from: "d",
    only: strung("d"),
    go: (h) => {
      h.dash();
      h.close("d");
      hammer("d", "n")(h);
    },
    fine: settled,
  },
  {
    name: "ダッシュ格闘が当たったら、そのまま射撃を連打",
    from: 90,
    go: then(lunge, spray),
    fine: felled("主射"),
  },
  {
    name: "1段の前格が当たったら、そのまま射撃を連打",
    from: 24,
    only: single("f"),
    go: then(hit("f"), spray),
    fine: felled("主射"),
  },
  {
    name: "1段の後格が当たったら、そのまま射撃を連打",
    from: 24,
    only: single("b"),
    go: then(hit("b"), spray),
    fine: felled("主射"),
  },
  { name: "覚醒技", from: 60, go: burst, fine: felled("覚醒技") },
  { name: "横が当たったら、覚醒技", from: 24, go: then(hit("s"), burst), fine: felled("覚醒技") },
  { name: "横を出し切って、覚醒技", from: 24, go: ended("s", burst), fine: felled("覚醒技") },
  { name: "主射が当たったら、覚醒技", from: 70, go: then(shot, burst), fine: felled("覚醒技") },
  {
    name: "主射を、当たるのを待たずに撃ち続ける",
    from: 120,
    only: aimed,
    go: drum,
    fine: shotDown,
  },
  { name: "主射が当たるたびに、主射", from: SEEN, go: volley, fine: shotDown },
  {
    name: "主射が当たったら、ダッシュ格闘",
    from: "d",
    go: then(shot, (h) => {
      h.dash();
      h.close("d");
      h.finish("d");
    }),
    fine: untilLanding(whole),
  },
  {
    name: "主射が当たったら、横を出し切る",
    from: "s",
    go: then(shot, (h) => {
      h.dash();
      h.close("s");
      h.finish("s");
    }),
    fine: untilLanding(whole),
  },
];

const FIELD = [16, 170] as const;
const SPOTS = [0.15, 0.5, 0.85];
const PLAYED: readonly string[] = ["main", "melee", "counter", "super"];
export const armsOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter(
    (c) =>
      c.machine === machine &&
      !c.fly &&
      !derived(c) &&
      !isMelee(c.def) &&
      !PLAYED.includes(c.weapon),
  );
export function openings(card: MoveCard): Play[] {
  const { at } = (card.def as ActionDef).use!;
  const [near, far] = [Math.max(FIELD[0], at[0]), Math.min(FIELD[1], at[1])];
  return SPOTS.map((k) => Math.round(near + (far - near) * k)).map((from) => ({
    name: `${card.def.label}(${card.id})を${from}mで当てて、落ちるまで主射`,
    from,
    go: then((h) => h.use(card), volley),
    fine: (t) => !t.parts.length || t.landed || t.end === "強制ダウン",
  }));
}

const USUAL = 0.7;
const LONGEST = 32;
export function suits(machine: number, p: Play): boolean {
  return !p.only || p.only(MACHINES[machine]!);
}
export function act(machine: number, late: number, p: Play, o: Field = {}): Tale {
  const h = new Hand(
    machine,
    late,
    typeof p.from === "number" ? p.from : meleeBy(machine, p.from).track * USUAL,
    p.prior,
    o,
  );
  p.go(h);
  return h.tale();
}
export function either(machine: number, late: number, p: Play, o: Field): Tale {
  const t = act(machine, late, p, o);
  return p.fine(t) ? t : act(machine, late, p, { ...o, aside: true });
}
export function slackOf(
  machine: number,
  p: Play,
  tell = (late: number): Tale => act(machine, late, p),
  enough = LONGEST,
): number {
  for (let late = 0; late <= enough; late++) if (!p.fine(tell(late))) return late - 1;
  return enough;
}
