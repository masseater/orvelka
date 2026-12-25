import { ALERT, BURST, GOLD, INK, JET, SALT, alpha, trace, type Brush } from "#/lettering/index.ts";
import { dashCost, spec, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { FOOT, HULL } from "./hull.ts";
import { arcade, cap, pressed, type Caps } from "./keys.ts";
import { RACK } from "./rack.ts";
import { TOLD } from "./told.ts";

const TALL = 26;
const MOST = 560;
const COUNT = 84;
const CHARGE = { tall: 12, gap: 14, cap: 28 } as const;
const HOLDS = ["chargeShot", "chargeMelee"] as const;

export class Boost {
  private readonly b: Brush;
  private frames = 0;
  private spent = 0;
  private readonly held = [0, 0];
  private readonly full = [0, 0];
  private loaded: readonly boolean[] = [true, true];
  caps: Caps = arcade;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(me: Fighter, loaded: readonly boolean[]): void {
    this.frames++;
    this.loaded = loaded;
    this.spent = me.boost <= 0 ? this.spent + 1 : 0;
    const { charge, actions } = spec(me);
    const now = [
      me.input.shotHold / charge.shot,
      actions.chargeMelee ? me.input.meleeHold / charge.melee : 0,
    ];
    now.forEach((k, i) => {
      this.held[i] = Math.min(1, k);
      this.full[i] = k >= 1 ? this.full[i]! + 1 : 0;
    });
  }

  draw(me: Fighter, vw: number, vh: number): void {
    const { b } = this;
    const [from, to] = [HULL + COUNT, vw - RACK];
    const wide = Math.min(MOST, to - from);
    const x = Math.min(to - wide, Math.max(from, vw / 2 - wide / 2));
    const y = vh - FOOT - TALL;
    const k = me.boost / SYSTEM.boostMax;
    const cost = dashCost(me) / SYSTEM.boostMax;
    const color =
      me.burstLeft > 0 ? BURST[me.burstType]! : k < 0.16 ? ALERT : k < 0.42 ? GOLD : SALT;
    const count = (n: number, tint: string): void => {
      const long = b.figure(String(n), x - 16, y + 36, 74, tint, { align: "right", bare: true });
      trace(b.g, JET, x - 40 - long, y + 11, 1.12, tint, 0, true);
    };
    if (this.spent) this.overheat(x, y, wide, count);
    else {
      b.slab(x - 5, y - 5, wide + 10, TALL + 10, alpha(INK, 0.78));
      b.slab(x, y, wide * k, TALL, color);
      for (let i = 1; i * cost < 0.995; i++)
        b.slab(
          x + wide * i * cost - 1.5,
          y,
          3,
          TALL,
          i * cost <= k ? alpha(INK, 0.6) : alpha(SALT, 0.35),
        );
      count(Math.floor(k / cost + 0.02), color);
    }
    const half = (wide - CHARGE.gap) / 2;
    HOLDS.forEach((key, i) => {
      if (this.held[i]! >= 0.1)
        this.charge(i, key, x + 8 + i * (half + CHARGE.gap), y - 30, half - 8);
    });
  }

  private overheat(
    x: number,
    y: number,
    wide: number,
    count: (n: number, tint: string) => void,
  ): void {
    const { b } = this;
    const lit = this.frames % 14 < 7;
    b.slab(x - 5, y - 5, wide + 10, TALL + 10, alpha(INK, 0.9));
    b.slab(x, y, wide, 4, GOLD);
    b.slab(x - 5, y + TALL - 4, wide, 4, GOLD);
    b.figure(TOLD.heat, x + wide / 2 + 3, y + 25, 34, GOLD, { align: "center" });
    count(0, lit ? GOLD : alpha(GOLD, 0.35));
  }

  private charge(i: number, key: (typeof HOLDS)[number], x: number, y: number, wide: number): void {
    const { b } = this;
    const ready = this.loaded[i]!;
    const hot = this.full[i]! > 0 && ready;
    const lit = hot && this.full[i]! % 10 < 5;
    const color = ready ? SALT : alpha(SALT, 0.4);
    const { tall } = CHARGE;
    const long = cap(b, pressed(this.caps, key), x, y - 14, CHARGE.cap, ready, lit);
    b.slab(x + long, y - 3, wide - long, tall + 6, alpha(INK, 0.78));
    b.slab(x + long + 3, y, (wide - long - 6) * this.held[i]!, tall, lit ? GOLD : color);
  }
}
