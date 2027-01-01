import { NEUTRAL, isReacting, type Fighter } from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { Player, type Said } from "../player.ts";

const WORD = (script: string): number => parse(script)[0]!;
const LEAD = 20;
const FAR = 100;
const LONGEST = 420;
const LINGER = 45;
const TAP = 4;
const ROUND = 150;
const DASH = parse("8C 8 8C 8*3");
const [SHOT, BLOW, RUN, LEAP] = [WORD("5A"), WORD("8B"), WORD("6"), WORD("6C")];

export const SCENES = [
  { id: "once", name: "1発当てる" },
  { id: "hold", name: "撃ち続ける" },
  { id: "chain", name: "ダッシュを挟んで撃つ" },
  { id: "blow", name: "ダッシュして斬る" },
  { id: "shot", name: "撃たれる" },
] as const;

export class Duel extends Player {
  private readonly far: number;
  private queue: number[] = [];
  private fired = false;
  private hurt = 0;
  private stuck = 0;
  private hits = 0;
  private rest = 0;
  private felled = false;

  constructor(machine: number, far = FAR) {
    super(machine);
    this.far = far;
  }

  protected get over(): boolean {
    return this.rest > LINGER || this.clock > LONGEST;
  }

  protected place(): void {
    this.put([120, 205], [120, 205 - this.far]);
    [this.queue, this.fired, this.hits, this.stuck, this.rest] = [[], false, 0, 0, 0];
    this.hurt = this.scene === "shot" ? 0 : 2;
  }

  protected override take(): void {
    this.clock = 0;
    this.scene = "";
    this.place();
  }

  protected words(own: number): readonly [number, number] {
    if (this.byHand) return [own, this.hurt && this.stuck ? this.flee(this.foe) : this.pester()];
    if (this.hurt) return [this.press(), this.flee(this.foe)];
    return [this.flee(this.me), this.clock === LEAD ? SHOT : NEUTRAL];
  }

  override meter(): Said {
    const { hits, stuck, rest, felled, hurt } = this;
    if (!hits) return [];
    const [who, did, off] = hurt ? ["敵", "当てて", "逃げられた"] : ["自分", "当たって", "抜けた"];
    const end = rest ? `${did}${felled ? "強制ダウン" : off}` : "つながっている";
    return [
      [String(stuck), "コマ", `${who}が動けない`],
      [String(hits), "発", end],
    ];
  }

  protected override watch(): void {
    const { world, me } = this;
    for (const e of world.events) {
      if (e.t === "shoot" && e.a === me.slot && !this.fired) {
        this.fired = true;
        if (this.scene === "chain" || this.scene === "blow") this.queue = [...DASH];
      }
      if (e.t === "hit" && e.v > 0) this.count(e.a);
    }
    if (this.byHand && this.rest > LINGER) this.hits = this.stuck = this.rest = 0;
    if (this.hits && this.held(this.victim)) this.stuck++;
    else if ((this.stuck || (this.hits && this.victim.yellowLock)) && !this.rest++)
      this.felled = this.victim.yellowLock > 0;
  }

  private get victim(): Fighter {
    return this.hurt ? this.foe : this.me;
  }

  private held(f: Fighter): boolean {
    return isReacting(f) && !f.yellowLock;
  }

  private count(slot: number): void {
    if (this.byHand && (slot !== this.hurt || this.rest)) {
      [this.hurt, this.hits, this.stuck, this.rest] = [slot, 0, 0, 0];
    }
    if (slot === this.hurt && !this.rest) this.hits++;
  }

  private press(): number {
    const { queue, scene, clock } = this;
    if (clock < LEAD || (scene === "once" && this.fired) || this.rest) return NEUTRAL;
    const next = queue.shift();
    if (next !== undefined) return next;
    if (scene === "chain") this.fired = false;
    if (clock % TAP) return NEUTRAL;
    return scene === "blow" && this.fired ? BLOW : SHOT;
  }

  private flee(f: Fighter): number {
    if (f.slot !== this.hurt || !this.hits) return NEUTRAL;
    if (this.held(f)) return this.clock % 2 ? LEAP : RUN;
    return this.rest < LINGER ? RUN : NEUTRAL;
  }

  private pester(): number {
    return this.clock % ROUND === LEAD ? SHOT : NEUTRAL;
  }
}
