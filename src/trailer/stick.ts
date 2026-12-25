import { BODY, GOLD, INK, ROSE, SALT, SEA, alpha, type Brush } from "#/lettering/index.ts";
import { BTN, unpackPad } from "#/sim/index.ts";

const GATE = { x: 96, y: 92, ring: 58, knob: 29, throw: 33 } as const;
const PLATE = { w: 452, h: 184, skew: 0.1 } as const;
const HOLD = 7;
const FOLLOW = 0.6;
const KEYS = [
  { name: "A", say: "射撃", color: GOLD, bits: BTN.shot | BTN.sub | BTN.spShot | BTN.burst },
  { name: "B", say: "格闘", color: ROSE, bits: BTN.melee | BTN.sub | BTN.spMelee | BTN.burst },
  { name: "C", say: "ジャンプ", color: SEA, bits: BTN.jump | BTN.spShot | BTN.spMelee | BTN.burst },
  { name: "D", say: "サーチ", color: SALT, bits: BTN.search },
] as const;
const FIRST = 222;
const STEP = 70;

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
    b.plate(PLATE.h * PLATE.skew, 0, PLATE.w, PLATE.h, alpha(INK, 0.9), PLATE.skew);
    disc(GATE.x, GATE.y, GATE.ring, alpha(SALT, 0.16));
    g.lineWidth = 3;
    g.strokeStyle = alpha(SALT, 0.5);
    g.stroke();
    const [kx, ky] = [GATE.x + this.x * GATE.throw, GATE.y + this.y * GATE.throw];
    g.beginPath();
    g.moveTo(GATE.x, GATE.y);
    g.lineTo(kx, ky);
    g.lineWidth = 14;
    g.lineCap = "round";
    g.strokeStyle = alpha(SALT, 0.55);
    g.stroke();
    disc(kx, ky + 3, GATE.knob, alpha(INK, 0.6));
    disc(kx, ky, GATE.knob, SALT);
    KEYS.forEach(({ name, say, color }, i) => {
      const lit = this.glow[i]! / HOLD;
      const [x, y] = [FIRST + i * STEP, GATE.y - 16];
      disc(x, y, 27, alpha(color, 0.24));
      if (lit) disc(x, y, 27 + 4 * lit, alpha(color, 0.35 + 0.65 * lit));
      b.text(name, x, y + 11, 32, lit > 0.4 ? INK : alpha(SALT, 0.8), "center");
      b.text(say, x, y + 58, 17, alpha(SALT, lit ? 1 : 0.7), "center", 700, BODY);
    });
    g.restore();
  }
}
