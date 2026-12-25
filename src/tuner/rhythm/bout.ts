import { NEUTRAL, ST, isReacting, spec } from "#/sim/index.ts";
import { enter, parse } from "#/trials/index.ts";
import { Player } from "../player.ts";
import { STRINGS } from "./knobs.ts";

const HERE = 204;
const LANE = 120;
const APART = 36;
const BEFORE = 16;
const AFTER = 56;
const LONGEST = 900;
const MASH = "5B 5*8";
const [DUMMY, SPARE] = [0, 6];

export class Bout extends Player {
  override broken = -1;
  private string: number;
  private script: number[] = [];
  private since = -1;
  private rest = 0;
  private key = "";

  constructor(string: number) {
    const { machine } = STRINGS[string]!;
    super(machine, machine === DUMMY ? SPARE : DUMMY);
    this.string = string;
  }

  protected get over(): boolean {
    return this.rest > AFTER || this.clock > LONGEST;
  }

  override get at(): number {
    return this.key === STRINGS[this.string]!.id ? this.since : -1;
  }

  override get noticed(): number | undefined {
    if (!this.byHand || !this.key || this.key === STRINGS[this.string]!.id) return undefined;
    const now = STRINGS.findIndex((c) => c.id === this.key);
    if (now < 0) return undefined;
    this.string = now;
    return now;
  }

  override suits(string: number): boolean {
    const same = STRINGS[string]!.machine === STRINGS[this.string]!.machine;
    if (same) this.string = string;
    return same;
  }

  protected place(): void {
    this.put([LANE, HERE], [LANE, HERE - APART]);
    Object.assign(this, { rest: 0, since: -1, broken: -1, key: "" });
    const card = STRINGS[this.string]!;
    const mash = "auto" in card.def ? "" : ` 5*7${` ${MASH}`.repeat(60)}`;
    this.script = parse(`5*${BEFORE} ${enter(this.me, card)}${mash}`);
  }

  protected words(own: number): readonly [number, number] {
    return [this.byHand ? own : (this.script[this.clock] ?? NEUTRAL), NEUTRAL];
  }

  protected override watch(): void {
    const { me, foe } = this;
    const key = me.meleeKey && me.meleePhase === 1 ? `${spec(me).id}.${me.meleeKey}` : "";
    if (key && (key !== this.key || (!me.meleeStage && me.moveFrame === 1 && this.since > 1)))
      Object.assign(this, { key, since: -1, broken: -1 });
    if (key) {
      this.since++;
      this.rest = 0;
      const free = !isReacting(foe) && foe.state !== ST.down && !foe.yellowLock;
      if (this.broken < 0 && me.meleeStage && !me.hitsLanded && free) this.broken = me.meleeStage;
    } else if (this.key) {
      this.rest++;
      if (this.rest > 1) this.since = -1;
    }
  }
}
