import type { BattleView } from "#/battle/index.ts";
import { BURST, CUT, INK, SALT, SIDE, SLANT, alpha, type Brush } from "#/lettering/index.ts";
import { bySlot, spec, type World } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";

const out = (x: number): number => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

export function proclaim(
  b: Brush,
  w: World,
  view: BattleView,
  team: number,
  names: Record<number, string>,
  vw: number,
  vh: number,
): void {
  const { now } = view.cutin;
  if (!now || now.open <= 0) return;
  const by = bySlot(w, now.slot)!;
  const own = by.team === team;
  const side = own ? 1 : -1;
  const { g } = b;
  const click = now.t - CUT.click;
  const hue = BURST[by.burstType]!;
  const wide = vw / vh;
  const half = (x: number): number => (SLANT.half - SLANT.taper * x) * now.open;
  const edge = (x: number, up: 1 | -1): [number, number] => [
    vw / 2 + side * x * vh,
    vh / 2 - (SLANT.lift + SLANT.tilt * x + up * half(x)) * vh,
  ];
  g.save();
  b.shape([edge(-wide / 2, 1), edge(wide / 2, 1), edge(wide / 2, -1), edge(-wide / 2, -1)]);
  g.clip();
  g.translate(vw / 2, vh / 2 - SLANT.lift * vh);
  g.rotate(-side * Math.atan(SLANT.tilt));
  g.transform(1, 0, -side * 0.12, 1, 0, 0);
  const narrow = wide < 1.3;
  const size = (narrow ? 0.2 : 0.29) * vh;
  const at = side * (narrow ? 0.21 : 0.24) * vh;
  const slam = out((click + 3) / 3);
  if (click > -3) {
    g.save();
    g.translate(at + side * click * 0.0006 * vh, 0);
    g.scale(2.4 - 1.4 * slam, 2.4 - 1.4 * slam);
    g.globalAlpha = slam;
    const { name } = BURSTS[by.burstType]!;
    const drop = 0.012 * vh;
    for (const [off, color] of [
      [drop, own ? SALT : alpha(hue, 0.35)],
      [0, own ? INK : hue],
    ] as const)
      b.seal(name, -off, size * 0.37 + off, size * 1.04, color);
    g.restore();
  }
  if (!narrow && click > 0) {
    const slide = (1 - out(click / 6)) * 540;
    const x = at + side * (size / 2 + 38 + slide);
    const align = own ? "left" : "right";
    const { reading } = BURSTS[by.burstType]!;
    const tall = b.figureLong(reading, 178) > 454 ? 128 : 178;
    b.figure(reading, x, 54, tall, own ? INK : SALT, { align, room: 454 });
    const { kana } = spec(by);
    const who = names[by.slot];
    const y = 74;
    const long = b.sayLong(kana, 28) + 46;
    b.slab(own ? x : x - long, y, long, 50, own ? INK : SIDE[1]);
    b.say(kana, own ? x + 27 : x - long + 27, y + 35, 28, own ? SALT : INK);
    if (who)
      b.say(who, own ? x + long + 26 : x - long - 16, y + 35, 28, own ? INK : SALT, { align });
  }
  g.restore();
}
