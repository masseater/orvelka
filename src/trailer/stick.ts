import { INK, SALT, alpha, type Brush } from "#/lettering/index.ts";
import { BTN, unpackPad } from "#/sim/index.ts";
import { words } from "#/words.ts";

const GATE = { x: 100, y: 84, ring: 58, knob: 27, throw: 33 } as const;
const PANEL = { wide: 492, tall: 168 } as const;
const CAP = { from: 190, step: 74, y: 34, size: 64 } as const;
const HOLD = 7;
const FOLLOW = 0.6;
const TOLD = words(
  { shot: "射撃", melee: "格闘", jump: "ジャンプ", search: "サーチ" },
  { shot: "Shot", melee: "Melee", jump: "Jump", search: "Search" },
);
const KEYS = [
  { name: "A", say: TOLD.shot, bits: BTN.shot | BTN.sub | BTN.spShot | BTN.burst },
  { name: "B", say: TOLD.melee, bits: BTN.melee | BTN.sub | BTN.spMelee | BTN.burst },
  { name: "C", say: TOLD.jump, bits: BTN.jump | BTN.spShot | BTN.spMelee | BTN.burst },
  { name: "D", say: TOLD.search, bits: BTN.search },
] as const;

export class Stick {
  private x = 0;
  private y = 0;
  private readonly glow = KEYS.map(() => 0);

  tick(word: number): void {
    const { x, y, btn } = unpackPad(word);
    const k = x && y ? Math.SQRT1_2 : 1;
    this.x += (x * k - this.x) * FOLLOW;
    this.y += (-y * k - this.y) * FOLLOW;
    KEYS.forEach(({ bits }, i) => {
      this.glow[i] = btn & bits ? HOLD : Math.max(0, this.glow[i]! - 1);
    });
  }

  draw(b: Brush, left: number, top: number): void {
    const { g } = b;
    const disc = (x: number, y: number, r: number, color: string): void => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = color;
      g.fill();
    };
    g.save();
    g.translate(left, top);
    b.slab(0, 0, PANEL.wide, PANEL.tall, alpha(INK, 0.86));
    disc(GATE.x, GATE.y, GATE.ring, alpha(SALT, 0.2));
    const [kx, ky] = [GATE.x + this.x * GATE.throw, GATE.y + this.y * GATE.throw];
    g.beginPath();
    g.moveTo(GATE.x, GATE.y);
    g.lineTo(kx, ky);
    g.lineWidth = 14;
    g.lineCap = "round";
    g.strokeStyle = alpha(SALT, 0.55);
    g.stroke();
    disc(kx, ky, GATE.knob, SALT);
    KEYS.forEach(({ name, say }, i) => {
      const lit = this.glow[i]! / HOLD;
      const { from, step, y, size } = CAP;
      const x = from + i * step;
      b.slab(x, y, size, size, alpha(SALT, 0.2 + 0.8 * lit));
      const middle = x + size / 2 + 6;
      b.figure(name, middle, y + 51, 52, lit > 0.4 ? INK : SALT, { align: "center" });
      b.say(say, middle - 14, y + 96, 18, SALT, { align: "center", room: step - 6 });
    });
    g.restore();
  }
}
