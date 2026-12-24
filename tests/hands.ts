import { emptied } from "../src/sim/cancel.ts";
import { setState } from "../src/sim/hit.ts";
import { BTN, NEUTRAL, packPad, unpackPad } from "../src/sim/input.ts";
import { resolveHits } from "../src/sim/resolve.ts";
import { ST, type Fighter, isReacting, meleeOf, spec } from "../src/sim/state.ts";
import { type ActionDef, CARDS, type HitKind, MACHINES, type MachineSpec, type MeleeKey, type MoveCard, derived, isMelee, meleeBy, stretchOf } from "../src/tuning.ts";
import { type Rig, blowOn, parse, ready, rig } from "./drive.ts";

type Way = -1 | 0 | 1;
type Part = "初段" | "中段" | "締め" | "単発" | "主射" | "射撃" | "覚醒技";
type End = "強制ダウン" | "受け身" | "倒れる" | "抜ける" | "当たらない" | "相方が落とす";
export interface Tale {
  parts: readonly Part[];
  end: End;
  dmg: number;
  held: number;
  landed: boolean;
}

const LEAN: Record<string, readonly [Way, Way]> = { n: [0, 0], f: [0, 1], s: [1, 0], b: [0, -1], d: [0, 0] };
const TAP = 4;
const BEAT = 9;
const PATIENCE = 140;
const SPRAY = 100;
const FLIGHT = 260;
const FRENZY = 240;
const CHASE = 60;
const BESIDE = 45;
const ROUNDS = 60;
const TANK = 5;
const BLAZE = 1;
const MATE = 0;
const HEFT = 2;
const HURL = { push: 2.8, lift: 1.1 };
const FLAT = { push: 0, lift: 0 };

export interface Aid {
  hit: HitKind;
  when: number;
  blade?: boolean;
}
interface Field {
  walks?: Way;
  high?: number;
  aside?: boolean;
  aid?: Aid;
}

export class Hand {
  readonly r: Rig;
  readonly late: number;
  private readonly walks: Way;
  private readonly high: number;
  private readonly aside: boolean;
  private readonly aid: Aid | undefined;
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
  private hold: Way = 0;
  private slipped: End | "" = "";

  constructor(machine: number, late: number, gap: number, prior = 0, { walks = 0, high = 0, aside = false, aid }: Field = {}) {
    this.late = late;
    this.walks = walks;
    this.high = high;
    this.aside = aside;
    this.aid = aid;
    this.r = rig([machine, aid ? MATE : null, TANK, null], { dist: gap });
    Object.assign(this.me, { x: 0, target: 2, superUsed: 1 });
    Object.assign(this.foe, { x: 0, target: 0, hp: 9999, hpMax: 9999, downValue: prior });
    if (!high) return;
    this.float(this.me);
    this.float(this.foe);
    setState(this.me, ST.fall);
    setState(this.foe, ST.fall);
  }
  get me(): Fighter { return this.r.w.fighters[0]!; }
  get foe(): Fighter { return this.r.w.fighters.at(-1)!; }
  get apart(): number { return Math.hypot(this.me.x - this.foe.x, this.me.z - this.foe.z); }
  private get main(): ActionDef {
    const { main } = spec(this.me).actions;
    return main[this.me.mode] ?? main[0]!;
  }
  get light(): boolean { return (this.main.spawns![0]!.shot.flinch ?? 1) < 1; }
  get busy(): boolean { return this.me.mk !== "" || (this.me.act !== null && !(this.light && this.me.act === this.main)); }
  get over(): boolean { return this.foe.yellow > 0 || this.slipped !== "" || this.at > 900; }

  private float(f: Fighter): void {
    Object.assign(f, { y: this.high, vy: 0, grounded: 0 });
  }
  private squirm(): number {
    if (!this.caught) return packPad({ x: this.walks, y: 0, btn: 0 });
    if (this.foe.yellow) return NEUTRAL;
    return packPad({ x: this.at % 4 < 2 ? -1 : 1, y: 0, btn: this.at % 4 < 2 ? BTN.jump : 0 });
  }
  private partOf(id: string): Part {
    const { def, weapon } = CARDS.get(id)!;
    if (weapon === "super") return "覚醒技";
    if (!isMelee(def)) return def.blow ? "単発" : weapon === "main" ? "主射" : "射撃";
    const last = def.stages.length - 1;
    if (!last) return "単発";
    const stage = this.me.mk && meleeOf(this.me)!.id === id ? this.me.mStage : 0;
    return stage === 0 ? "初段" : stage === last ? "締め" : "中段";
  }
  private trigger(): number {
    if (!this.spray) return 0;
    return this.main.loop || this.at % BEAT < TAP ? BTN.shot : 0;
  }
  private help({ hit, blade = false }: Aid): void {
    const { r, foe } = this;
    resolveHits(r.w, [blowOn(foe, r.w.fighters[1]!, hit, 1, 0, blade, { down: HEFT, ...(blade ? HURL : FLAT) })]);
    if (foe.yellow) this.slipped = "相方が落とす";
  }
  tick(btn = 0, x: Way = 0, y: Way = 0): void {
    const { r, me, foe } = this;
    if (this.high && !this.parts.length) this.float(foe);
    const n = r.log.length;
    r.step([packPad({ x, y, btn: btn | this.trigger() }), NEUTRAL, this.squirm(), NEUTRAL]);
    this.at++;
    this.landed ||= this.parts.length > 0 && r.log.slice(n).some((e) => e.t === "land" && e.a === me.slot);
    for (const e of r.log.slice(n)) if (e.t === "hit" && e.a === foe.slot) {
      if (!this.parts.length) this.from = this.at;
      this.parts.push(this.partOf(e.s.split("|")[0]!));
      this.dmg += e.v;
      this.last = this.at;
    }
    if (this.aid && this.parts.length && this.at === this.from + this.aid.when && !this.over) this.help(this.aid);
    this.caught ||= this.parts.length > 0 && isReacting(foe);
    if (!this.caught || this.over || me.hp <= 0) return;
    this.last = this.at;
    if (foe.st === ST.ukemi) this.slipped = "受け身";
    else if (foe.st === ST.down) this.slipped = "倒れる";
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
  use(card: MoveCard): void {
    const script = parse(ready(this.me, card));
    const beam = (card.def as ActionDef).spawns?.some((s) => s.shot.kind === "laser");
    this.me.ammo = this.me.ammo.map(() => ROUNDS);
    for (const { btn, x, y } of script.map(unpackPad)) this.tick(btn, x, y);
    while (this.me.act && !this.over && (beam || (!this.parts.length && !emptied(this.me.act, this.me.af)))) this.tick();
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
  crown(): void {
    Object.assign(this.me, { burst: BLAZE, burstLeft: 900, superUsed: 0 });
    this.tap(BTN.burst);
    for (let i = 0; i < CHASE && !this.over && !this.me.superUsed; i++) this.tick();
    for (let i = 0; i < 300 && !this.over && (this.me.act || this.r.w.shots.some((s) => s.owner === this.me.slot)); i++) this.tick();
  }
  hop(): void {
    this.way = -this.way as Way;
    for (const x of [this.way, 0, this.way] as const) this.rest(3, x);
  }
  dash(): void {
    const aside = this.aside && this.apart < BESIDE;
    for (const btn of [BTN.jump, 0, BTN.jump]) for (let i = 0; i < 3; i++) this.tick(btn, aside ? this.way : 0, aside ? 0 : 1);
  }
  close(key: string): void {
    const d = meleeBy(this.me.machine, key);
    for (let i = 0; i < 90 && !this.over && this.apart > stretchOf(d) * 0.8; i++) this.tick(0, 0, 1);
  }
  sees(): boolean {
    for (let i = 0; i < PATIENCE && !this.over; i++) {
      if (this.caught && this.parts.length > this.seen) {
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
    const press = [btn, (x * this.way) as Way, y] as const;
    for (let i = 0; i < FRENZY && !this.over; i++) this.tick(...(i % BEAT < TAP ? press : ([] as const)));
  }
  finish(key: string, upto = Infinity): boolean {
    const end = meleeBy(this.me.machine, key).stages.length - 1;
    const last = Math.min(upto, end);
    this.strike(key);
    for (let i = TAP, idle = TAP; i < 400 && !this.over && idle <= 12; i++) {
      idle = this.me.mk ? 0 : idle + 1;
      const d = this.me.mk === key ? meleeOf(this.me) : null;
      const s = d?.stages[this.me.mStage];
      if (d && s && this.me.mStage === last && this.me.mHits >= (s.hits ?? 1)) {
        this.rest(this.late);
        return !this.over;
      }
      this.tick(end && i % BEAT < TAP ? BTN.melee : 0);
    }
    return false;
  }
  tale(): Tale {
    for (let i = 0; i < 90 && !this.over && this.parts.length; i++) this.tick();
    const { parts, dmg, foe, landed } = this;
    return { parts, dmg, landed, end: !parts.length ? "当たらない" : this.slipped || (foe.yellow ? "強制ダウン" : "抜ける"), held: parts.length ? this.last - this.from : 0 };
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
const settled = (t: Tale): boolean => t.end === "強制ダウン" && lastOf(t) !== "初段" && lastOf(t) !== "中段";
const thrice = (t: Tale): boolean => t.end === "強制ダウン" && t.parts.length > 2;
const ends = (part: Part) => (t: Tale): boolean => lastOf(t) === part;
const felled = (by: Part) => (t: Tale): boolean => t.end === "強制ダウン" && lastOf(t) === by;
const loop = (key: string) => (h: Hand): void => {
  h.strike(key);
  while (h.sees()) {
    h.hop();
    h.strike(key);
  }
};
const then = (open: (h: Hand) => void, next: (h: Hand) => void) => (h: Hand): void => {
  open(h);
  if (h.sees()) next(h);
};
const full = (key: string) => (h: Hand): void => {
  h.hop();
  h.finish(key);
};
const volley = (h: Hand): void => {
  do {
    if (h.busy || (h.parts.length && !h.me.grounded)) h.dash();
    h.shoot();
  } while (h.sees());
};
const lunge = (h: Hand): void => {
  h.dash();
  h.close("d");
  h.strike("d");
};
const ended = (key: string, next: (h: Hand) => void) => (h: Hand): void => {
  if (h.finish(key)) next(h);
};
const shot = (h: Hand): void => h.shoot();
const burst = (h: Hand): void => h.crown();
const hit = (key: string) => (h: Hand): void => h.strike(key);
const hammer = (key: string) => (h: Hand): void => {
  if (h.finish(key)) h.mash(BTN.melee, key);
};
const spray = (h: Hand): void => h.mash(BTN.shot);
const slashes = (key: MeleeKey) => ({ melee }: MachineSpec): boolean => isMelee(melee[key]);
const single = (key: MeleeKey) => ({ melee }: MachineSpec): boolean => {
  const d = melee[key];
  return isMelee(d) && d.stages.length === 1;
};
const strung = (key: MeleeKey) => (m: MachineSpec): boolean => slashes(key)(m) && !single(key)(m);

export const PLAYS: readonly Play[] = [
  { name: "横が当たるたびに、ステップして横", from: 24, go: loop("s"), fine: thrice },
  { name: "Nが当たるたびに、ステップしてN", from: 24, go: loop("n"), fine: thrice },
  { name: "横が当たったら、ステップして横を出し切る", from: 24, only: strung("s"), go: then(hit("s"), full("s")), fine: settled },
  { name: "相方の射撃が当たった敵に、横からステップして横を出し切る", from: 24, prior: 2, go: then(hit("s"), full("s")), fine: settled },
  { name: "Nが当たったら、ステップしてNを出し切る", from: 24, only: strung("n"), go: then(hit("n"), full("n")), fine: settled },
  { name: "Nを出し切って、主射", from: 24, go: ended("n", volley), fine: felled("主射") },
  { name: "横を出し切って、主射", from: 24, go: ended("s", volley), fine: felled("主射") },
  { name: "前格が当たったら、落ちるまで主射", from: 24, go: then(hit("f"), volley), fine: felled("主射") },
  { name: "後格が当たったら、落ちるまで主射", from: 24, only: slashes("b"), go: then(hit("b"), volley), fine: felled("主射") },
  { name: "ダッシュ格闘が当たったら、落ちるまで主射", from: 90, go: then(lunge, volley), fine: felled("主射") },
  { name: "ダッシュ格闘が当たったら、横を出し切る", from: 90, only: strung("s"), go: then(lunge, full("s")), fine: settled },
  { name: "ダッシュ格闘が当たったら、そのまま格闘を連打", from: 90, go: then(lunge, hammer("n")), fine: settled },
  { name: "ダッシュ格闘が当たったら、そのまま横へ格闘を連打", from: 90, go: then(lunge, hammer("s")), fine: settled },
  { name: "1段のN格が当たったら、そのまま格闘を連打", from: 24, only: single("n"), go: then(hit("n"), hammer("n")), fine: settled },
  { name: "1段の横格が当たったら、そのまま横へ格闘を連打", from: 24, only: single("s"), go: then(hit("s"), hammer("s")), fine: settled },
  { name: "1段の前格が当たったら、そのまま格闘を連打", from: 24, only: single("f"), go: then(hit("f"), hammer("n")), fine: settled },
  { name: "1段の前格が当たったら、そのまま横へ格闘を連打", from: 24, only: single("f"), go: then(hit("f"), hammer("s")), fine: settled },
  { name: "1段の後格が当たったら、そのまま格闘を連打", from: 24, only: single("b"), go: then(hit("b"), hammer("n")), fine: settled },
  { name: "1段の後格が当たったら、そのまま横へ格闘を連打", from: 24, only: single("b"), go: then(hit("b"), hammer("s")), fine: settled },
  { name: "ダッシュ格闘が当たったら、そのまま射撃を連打", from: 90, go: then(lunge, spray), fine: felled("主射") },
  { name: "1段の前格が当たったら、そのまま射撃を連打", from: 24, only: single("f"), go: then(hit("f"), spray), fine: felled("主射") },
  { name: "1段の後格が当たったら、そのまま射撃を連打", from: 24, only: single("b"), go: then(hit("b"), spray), fine: felled("主射") },
  { name: "覚醒技", from: 60, go: burst, fine: felled("覚醒技") },
  { name: "横が当たったら、覚醒技", from: 24, go: then(hit("s"), burst), fine: felled("覚醒技") },
  { name: "横を出し切って、覚醒技", from: 24, go: ended("s", burst), fine: felled("覚醒技") },
  { name: "主射が当たったら、覚醒技", from: 70, go: then(shot, burst), fine: felled("覚醒技") },
  { name: "主射が当たるたびに、主射", from: 120, go: volley, fine: felled("主射") },
  { name: "主射が当たったら、ダッシュ格闘", from: "d", go: then(shot, (h) => { h.dash(); h.close("d"); h.finish("d"); }), fine: (t) => ends("単発")(t) || ends("締め")(t) },
  { name: "主射が当たったら、横を出し切る", from: "s", go: then(shot, (h) => { h.dash(); h.close("s"); h.finish("s"); }), fine: (t) => ends("単発")(t) || ends("締め")(t) },
];

const FIELD = [16, 170] as const;
const SPOTS = [0.15, 0.5, 0.85];
const PLAYED: readonly string[] = ["main", "melee", "counter", "super"];
export const armsOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && !derived(c) && !isMelee(c.def) && !PLAYED.includes(c.weapon));
export function openings(card: MoveCard): Play[] {
  const { at } = (card.def as ActionDef).use!;
  const [near, far] = [Math.max(FIELD[0], at[0]), Math.min(FIELD[1], at[1])];
  return SPOTS.map((k) => Math.round(near + (far - near) * k)).map((from) => ({
    name: `${card.def.label}(${card.id})を${from}mで当てて、落ちるまで主射`, from, go: then((h) => h.use(card), volley), fine: (t) => !t.parts.length || t.end === "強制ダウン",
  }));
}

const USUAL = 0.8;
const LONGEST = 32;
export function suits(machine: number, p: Play): boolean {
  return !p.only || p.only(MACHINES[machine]!);
}
export function act(machine: number, late: number, p: Play, o: Field = {}): Tale {
  const h = new Hand(machine, late, typeof p.from === "number" ? p.from : stretchOf(meleeBy(machine, p.from)) * USUAL, p.prior, o);
  p.go(h);
  return h.tale();
}
export function either(machine: number, late: number, p: Play, o: Field): Tale {
  const t = act(machine, late, p, o);
  return p.fine(t) ? t : act(machine, late, p, { ...o, aside: true });
}
export function slackOf(machine: number, p: Play, tell = (late: number): Tale => act(machine, late, p)): number {
  for (let late = 0; late <= LONGEST; late++) if (!p.fine(tell(late))) return late - 1;
  return LONGEST;
}
