import { grab, type Sound } from "#/audio/index.ts";
import { bustOf, tintOf } from "#/faces/index.ts";
import { BLEED, TALL, WIDE } from "#/film/index.ts";
import { Brush, GOLD, INK, LEAN, SPACE, entered } from "#/lettering/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { Crew } from "./bout.ts";
import { SHOWCASES } from "./showcase.ts";

const [ACROSS, DOWN] = [6, 3];
const CELL = {
  wide: (WIDE - TALL * LEAN - SPACE.gap * (ACROSS - 1)) / ACROSS,
  tall: (TALL - SPACE.gap * (DOWN - 1)) / DOWN,
} as const;
const ZOOM = { most: 1.32, settles: 90, by: 0.12 } as const;
const UNIT = words("機体", "Machines");

export class Roster {
  private readonly sound: Sound;
  private readonly busts: readonly ImageBitmap[];
  private readonly pulse: number;
  private clock = -1;

  private constructor(sound: Sound, busts: readonly ImageBitmap[], pulse: number) {
    this.sound = sound;
    this.busts = busts;
    this.pulse = pulse;
  }

  static async open({ sound }: Crew, beat: number): Promise<Roster> {
    const busts = await Promise.all(
      SHOWCASES.map(async ({ id }) =>
        createImageBitmap(await grab(bustOf(machineIndex(id)), (r) => r.blob())),
      ),
    );
    return new Roster(sound, busts, beat / 4);
  }

  private since(order: number): number {
    const last = order === this.busts.length;
    const turn = (order % ACROSS) + Math.floor(order / ACROSS) + Number(last);
    return this.clock - Math.round(turn * this.pulse);
  }

  tick(): void {
    this.clock++;
    const landed = [...this.busts.keys()].some((order) => this.since(order) === 0);
    if (landed) this.sound.blip("move");
    if (this.since(this.busts.length) === 0) this.sound.blip("ok");
  }

  private cell(b: Brush, order: number, color: string, run: (mid: number, foot: number) => void) {
    const [across, down] = [order % ACROSS, Math.floor(order / ACROSS)];
    const shown = entered(this.since(order));
    const { wide, tall } = CELL;
    const y = down * (tall + SPACE.gap);
    const x = across * (wide + SPACE.gap) + (TALL - y - tall) * LEAN;
    const from = across ? x : -BLEED;
    const to = across === ACROSS - 1 ? WIDE + BLEED : x + wide;
    b.within(from, y, (to - from) * shown, tall, () => {
      b.slab(from, y, to - from, tall, color);
      run(x + (wide + tall * LEAN) / 2, y + tall);
    });
  }

  paint(pen: CanvasRenderingContext2D, across: number): void {
    const b = new Brush(pen);
    pen.save();
    pen.scale(across / WIDE, across / WIDE);
    pen.textBaseline = "alphabetic";
    b.slab(-BLEED * 2, 0, WIDE + BLEED * 4, TALL, INK);
    this.busts.forEach((bust, order) => {
      const id = machineIndex(SHOWCASES[order]!.id);
      const t = Math.min(1, Math.max(0, this.since(order) / ZOOM.settles));
      const tall = CELL.tall * (ZOOM.most - ZOOM.by * t);
      const wide = (tall * bust.width) / bust.height;
      this.cell(b, order, tintOf(id), (mid, foot) =>
        pen.drawImage(
          bust,
          order % ACROSS ? mid - wide / 2 : Math.min(0, mid - wide / 2),
          foot - tall * 0.94,
          wide,
          tall,
        ),
      );
    });
    const last = this.busts.length;
    const grow = 1.3 - 0.3 * entered(this.since(last));
    this.cell(b, last, GOLD, (mid, foot) => {
      b.figure(String(MACHINES.length), mid, foot - 128, 178, INK, { align: "center", grow });
      b.say(UNIT, mid - 16, foot - 62, 48, INK, { align: "center" });
    });
    pen.restore();
  }

  close(): void {
    for (const bust of this.busts) bust.close();
  }
}
