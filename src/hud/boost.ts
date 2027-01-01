import { BURST, GOLD, INK, JET, SALT, alpha, trace, type Brush } from "#/lettering/index.ts";
import { dashCost, spec, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { FOOT, HULL } from "./hull.ts";
import { arcade, cap, charged, pressed, type Caps } from "./keys.ts";
import { RACK } from "./rack.ts";
import { TOLD } from "./told.ts";

const TALL = 26;
const MOST = 560;
const COUNT = 126;
const LOW = 0.42;
const SHOWN = 0.1;
const CHARGE = { tall: 12, gap: 14, cap: 28 } as const;
const HOLDS = ["chargeShot", "chargeMelee"] as const;

export function gauge(vw: number): { x: number; wide: number } {
  const [from, to] = [HULL + COUNT, vw - RACK];
  const wide = Math.min(MOST, to - from);
  return { x: Math.min(to - wide, Math.max(from, vw / 2 - wide / 2)), wide };
}

const holdsOf = (me: Fighter): readonly [number, number] => {
  const { charge, actions } = spec(me);
  return [
    me.input.shotHold / charge.shot,
    actions.chargeMelee ? me.input.meleeHold / charge.melee : 0,
  ];
};
export const charging = (me: Fighter): boolean => holdsOf(me).some((k) => k >= SHOWN);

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
    holdsOf(me).forEach((k, i) => {
      this.held[i] = Math.min(1, k);
      this.full[i] = k >= 1 ? this.full[i]! + 1 : 0;
    });
  }

  draw(me: Fighter, vw: number, vh: number): void {
    const { b } = this;
    const { x, wide } = gauge(vw);
    const y = vh - FOOT - TALL;
    const k = me.boost / SYSTEM.boostMax;
    const cost = dashCost(me) / SYSTEM.boostMax;
    const color = k < LOW ? GOLD : me.burstLeft > 0 ? BURST[me.burstType]! : SALT;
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
      count(Math.max(1, Math.ceil(k / cost - 0.02)), color);
    }
    const half = (wide - CHARGE.gap) / 2;
    HOLDS.forEach((key, i) => {
      if (this.held[i]! >= SHOWN)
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
    const lit = ready && charged(this.full[i]!);
    const color = alpha(SALT, !ready ? 0.4 : this.full[i] ? 1 : 0.72);
    const { tall } = CHARGE;
    const long = cap(b, pressed(this.caps, key), x, y - 14, CHARGE.cap, ready, lit);
    b.slab(x + long, y - 3, wide - long, tall + 6, alpha(INK, 0.78));
    b.slab(x + long + 3, y, (wide - long - 6) * this.held[i]!, tall, color);
  }
}
