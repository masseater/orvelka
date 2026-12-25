import { clamp, wrap } from "#/math.ts";
import { ST, rouseIn, type Fighter, type World } from "#/sim/index.ts";
import { rebounds } from "#/tuning/index.ts";
import type { Dress } from "./dress.ts";
import { mix } from "./keyframes.ts";
import type { Kit } from "./kit.ts";
import type { Blow, Entry, Hang } from "./posing.ts";
import { airtime, fateOf } from "./thrown.ts";

const ROLLBACK = 8;
const BITE = { from: -0.7, to: 0.35 } as const;
const LURCH = { snap: 0.75, most: 3, deeper: 1.6, over: 6, loose: 0.3 } as const;
const SNAG = { first: 0.86, over: 8, loose: 0.24 } as const;
const LANDS = { sooner: 9, later: 3 } as const;

const deedOf = (f: Fighter): string =>
  `${f.state}${f.meleeKey}${f.meleeStage}${f.action?.id ?? ""}`;

export class Felt {
  awake = 0;
  held = 0;
  halted = 0;
  bound = 99;
  lurch = 0;
  snag = 0;
  hung: Hang = { tumble: 0, spin: 0, screw: 0 };
  air = 0;
  aloft = 1;
  blow: Blow = { ahead: -1, across: 0, up: 0, k: 1 };
  entry: Entry = {
    state: 0,
    fall: 0,
    speed: 0,
    tumble: 0,
    spin: 0,
    screw: 0,
    grounded: true,
    at: 0,
    air: 0,
    fate: "blown",
    sunk: false,
  };
  private readonly kit: Kit;
  private readonly dress: Dress;
  private hitNow = false;
  private hurt: Fighter["reaction"] = "";
  private caught = { af: -1, key: "", by: 0 };
  private state = -1;
  private stateFrame = 0;
  private key = "";

  constructor(kit: Kit, dress: Dress) {
    this.kit = kit;
    this.dress = dress;
  }

  start(): void {
    this.state = -1;
  }

  halt(f: Fighter): boolean {
    const still = f.hitstop > 0;
    this.halted = still ? this.halted + 1 : f.stateFrame > 8 ? 0 : this.halted;
    this.held = still ? this.held + 1 : 0;
    if (this.held === 1) this.hung = this.hang();
    this.snag = still
      ? 1 - (1 - SNAG.first) * Math.exp(-this.held / SNAG.over)
      : Math.max(0, this.snag - SNAG.loose);
    return still;
  }

  creep(f: Fighter, still: boolean): number {
    if (still) {
      const rest = f.hitstop / (this.held + f.hitstop);
      this.caught = {
        af: f.moveFrame,
        key: deedOf(f),
        by: mix(BITE.to, BITE.from, rest * rest),
      };
    }
    const { af, key, by } = this.caught;
    return af === f.moveFrame && key === deedOf(f) ? by : 0;
  }

  reel(f: Fighter, still: boolean): number {
    const { snap, most, deeper, over, loose } = LURCH;
    this.lurch = still
      ? Math.min(most, this.halted * snap) +
        deeper * (1 - Math.exp(-Math.max(0, this.halted - most / snap) / over))
      : Math.max(0, this.lurch - loose);
    return f.stateFrame + this.lurch;
  }

  struck(ahead: number, across: number, k: number, melee: boolean): void {
    this.blow = { ...this.blow, ahead, across, k: Math.min(1.4, k * (melee ? 1.25 : 0.9)) };
    this.hitNow = true;
  }

  notice(
    w: World,
    f: Fighter,
    { floor, still, grounded }: { floor: number; still: boolean; grounded: boolean },
  ): boolean {
    this.feel(w, f);
    const bounced =
      f.state === ST.knock &&
      this.state === ST.knock &&
      rebounds(this.hurt) &&
      !rebounds(f.reaction) &&
      f.stateFrame > 1;
    const enters =
      bounced ||
      f.state !== this.state ||
      (f.stateFrame < this.stateFrame &&
        (f.stateFrame <= 1 || this.stateFrame - f.stateFrame > ROLLBACK));
    const air = f.state === ST.knock ? airtime(f, Math.max(0, -floor)) : 0;
    this.air = enters ? air : clamp(air, this.air - LANDS.sooner, this.air + LANDS.later);
    this.aloft = enters ? 1 : still ? this.aloft : (this.aloft * this.air) / (this.air + 1);
    if (enters) this.enter(f, { still, air, bounced, grounded });
    else if (this.hitNow && !(still && this.entry.fate === "spike"))
      this.entry.fate = fateOf(f, this.blow);
    this.hurt = f.reaction;
    this.awake = rouseIn(f) > 0 ? 0 : this.awake + (still ? 0 : 1);
    return enters;
  }

  cuts(f: Fighter, deed: string, enters: boolean): boolean {
    const key = `${f.state}|${deed}`;
    const cut = key !== this.key || enters || this.hitNow;
    Object.assign(this, { hitNow: false, key, state: f.state, stateFrame: f.stateFrame });
    return cut;
  }

  private feel(w: World, f: Fighter): void {
    const e = w.events.findLast((x) => x.t === "hit" && x.a === f.slot);
    if (!e) return;
    const by = w.fighters.find((o) => o.slot === e.b);
    const thrown = (f.state === ST.knock || f.state === ST.stagger) && Math.hypot(f.vx, f.vz) > 0.2;
    const [x, z] = thrown || !by ? [f.vx, f.vz] : [f.x - by.x, f.z - by.z];
    const far = Math.hypot(x, z) || 1;
    const [s, c] = [Math.sin(f.yaw) / far, Math.cos(f.yaw) / far];
    this.blow = {
      ahead: x * s + z * c,
      across: x * c - z * s,
      up: clamp(f.vy / 1.6, -1, 1),
      k: this.blow.k || 1,
    };
    this.hitNow = true;
  }

  private hang(): Hang {
    const { tumble, spin, screw } = this.kit.p;
    return { tumble: wrap(tumble), spin: wrap(spin), screw: wrap(screw) };
  }

  private enter(
    f: Fighter,
    {
      still,
      air,
      bounced,
      grounded,
    }: { still: boolean; air: number; bounced: boolean; grounded: boolean },
  ): void {
    this.entry = {
      state: this.state,
      fall: Math.max(0, this.dress.fall),
      speed: this.dress.speed,
      ...this.hang(),
      grounded,
      at: bounced ? f.stateFrame : 0,
      air,
      fate: fateOf(f, this.blow),
      sunk: bounced ? this.entry.sunk : f.vy < -0.4,
    };
    if (f.state === ST.down && Math.abs(this.entry.tumble) < 0.3) this.entry.tumble = 1;
    if (f.state !== ST.down && f.state !== ST.getUp) this.halted = still ? 1 : 0;
    if (!still) this.lurch = 0;
  }
}
