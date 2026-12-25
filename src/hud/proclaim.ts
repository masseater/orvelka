import type { BattleView } from "#/battle/index.ts";
import { BODY, BURST, CUT, INK, SALT, SIDE, SLANT, alpha, type Brush } from "#/lettering/index.ts";
import { bySlot, spec, type World } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { emblem } from "./emblem.ts";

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
    g.translate(-0.012 * vh, 0.012 * vh);
    emblem(g, name, size, own ? SALT : alpha(hue, 0.35));
    g.translate(0.012 * vh, -0.012 * vh);
    emblem(g, name, size, own ? INK : hue);
    g.restore();
  }
  if (!narrow && click > 0) {
    const slide = (1 - out(click / 6)) * 0.5 * vh;
    const { reading } = BURSTS[by.burstType]!;
    const room = 0.4 * vh;
    const tall = Math.min(0.125 * vh, (0.125 * vh * room) / b.wide(reading, 0.125 * vh));
    const x = at + side * (size / 2 + 0.035 * vh + slide);
    const align = own ? "left" : "right";
    b.text(reading, x, tall * 0.36, tall, own ? INK : SALT, align);
    const kana = spec(by).kana;
    const who = names[by.slot];
    const h = 0.042 * vh;
    const long = b.wide(kana, h * 0.62, BODY) + h * 0.8;
    const y = tall * 0.36 + 0.022 * vh;
    b.plate(own ? x : x - long, y, long, h, own ? INK : SIDE[1], 0);
    b.text(
      kana,
      own ? x + h * 0.4 : x - h * 0.4,
      y + h * 0.74,
      h * 0.62,
      own ? SALT : INK,
      align,
      800,
      BODY,
    );
    if (who)
      b.text(
        who,
        own ? x + long + h * 0.4 : x - long - h * 0.4,
        y + h * 0.74,
        h * 0.62,
        own ? INK : SALT,
        align,
        800,
        BODY,
      );
  }
  g.restore();
}
