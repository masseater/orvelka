import {
  BLEED,
  CAPTION,
  HEADLINE,
  LEFT,
  SOLID,
  TALL,
  WIDE,
  band,
  chip,
  nameplate,
  type Row,
} from "#/film/index.ts";
import { Brush, GOLD, INK, LEAN, SALT, SIDE, SPACE, alpha, entered } from "#/lettering/index.ts";
import { nameOf } from "#/names.ts";
import { KIND, MACHINES, machineIndex } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { Sign } from "./story.ts";

const HOME = "masseater.github.io/orvelka";
const Y = { headline: 890, caption: 662, shared: 520, gauge: 628 } as const;
const SAID = words(HEADLINE, CAPTION);
const TAG: Row = { tall: 58, size: 38, foot: 43 };
const OVER = SPACE.gap + TAG.tall;

const TOLD = words(
  {
    game: "2対2の3D対戦アクション",
    where: "ブラウザだけで動く",
    role: {
      melee: KIND.melee.name,
      duelist: KIND.duelist.name,
      allround: KIND.allround.name,
      gunner: KIND.gunner.name,
      artillery: KIND.artillery.name,
    },
    left: "残り戦力",
    played: "キーボード、ゲームパッド",
    sound: "音源",
  },
  {
    game: "2 on 2 3D arena action",
    where: "Runs in your browser",
    role: {
      melee: "Melee",
      duelist: "Melee all-rounder",
      allround: "All-rounder",
      gunner: "Ranged all-rounder",
      artillery: "Ranged",
    },
    left: "Force left",
    played: "Keyboard, gamepad",
    sound: "Sound",
  },
);
const CREDITS = [
  `${TOLD.sound}  CC BY 4.0`,
  "CrocellKit: DrumGizmo.org",
  "epic-choir: thepok, VocalSet",
  "Sonic Palimpsest: University of Kent",
];

export class Signs {
  private readonly b: Brush;

  constructor(g: CanvasRenderingContext2D) {
    this.b = new Brush(g);
  }

  draw(sign: Sign, t: number, gauge: readonly [number, number]): void {
    const { b } = this;
    b.g.save();
    b.g.textBaseline = "alphabetic";
    if (sign.kind === "tagline") {
      chip(b, TOLD.where, Y.headline - OVER, t - 5, TAG);
      band(b, TOLD.game, Y.headline, HEADLINE, t);
    }
    if (sign.kind === "line") {
      if (sign.split) this.middle(sign.text, t);
      else band(b, sign.text, Y.caption, SAID, t);
    }
    if (sign.kind === "aim") {
      band(b, sign.text, Y.gauge - SPACE.gap - SAID.tall, SAID, t);
      this.forces(gauge, t - 6);
    }
    if (sign.kind === "gauge" && gauge[1]) {
      chip(b, TOLD.left, Y.gauge - OVER, t, TAG);
      this.forces(gauge, t);
    }
    if (sign.kind === "machine") {
      const machine = MACHINES[machineIndex(sign.id)]!;
      nameplate(b, machine, Y.headline, t + 2);
      chip(b, TOLD.role[machine.kind], Y.headline - OVER, t - 6, TAG);
    }
    if (sign.kind === "trait") {
      chip(b, nameOf(machineIndex(sign.id)), Y.caption - OVER, t, TAG);
      band(b, sign.text, Y.caption, SAID, t - 3);
    }
    if (sign.kind === "card") this.card(t);
    b.g.restore();
  }

  private middle(text: string, t: number): void {
    const { b } = this;
    const { tall, size, foot } = SAID;
    const long = b.sayLong(text, size) + 104;
    b.g.globalAlpha = entered(t);
    b.slab((WIDE - long) / 2, Y.shared, long, tall, SOLID);
    b.say(text, WIDE / 2, Y.shared + foot, size, SALT, { align: "center", lean: true });
  }

  private forces(sides: readonly [number, number], t: number): void {
    const { b } = this;
    const [long, tall] = [250, 118];
    const away = (entered(t) - 1) * (LEFT + BLEED + 2 * long);
    sides.forEach((left, i) => {
      const x = LEFT - 32 + i * (long + SPACE.gap) + away;
      const from = i ? x : away - BLEED;
      b.slab(from, Y.gauge, x + long - from, tall, SIDE[i]!);
      b.figure(String(left), x + long / 2 + 12, Y.gauge + 101, 128, INK, {
        align: "center",
        grow: 1.3 - 0.3 * entered(t),
      });
    });
  }

  private card(t: number): void {
    const { b } = this;
    const edge = 1180 * entered(t);
    b.area(
      [
        [0, 0],
        [edge, 0],
        [edge - TALL * LEAN, TALL],
        [0, TALL],
      ],
      alpha(INK, 0.86),
    );
    const from = (late: number): number => (entered(t - late) - 1) * WIDE;
    b.figure("ORVELKA", LEFT + from(3), 372, 330, SALT);
    b.say(TOLD.game, LEFT + from(6), 470, 48, SALT, { lean: true });
    const x = from(9);
    b.slab(x - BLEED, 520, LEFT + b.sayLong(HOME, 66) + 40 + BLEED, 112, GOLD);
    b.say(HOME, x + LEFT, 604, 66, INK);
    b.say(TOLD.where, LEFT + from(12), 700, 38, SALT);
    b.say(TOLD.played, LEFT + from(12), 754, 28, SALT);
    CREDITS.forEach((line, i) => b.say(line, LEFT + from(15), 898 + i * 42, 28, SALT));
  }
}
