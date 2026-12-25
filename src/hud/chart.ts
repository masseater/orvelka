import { INK, SALT, alpha, type Brush } from "#/lettering/index.ts";
import { aimedAt, alive, spec, type Fighter, type World } from "#/sim/index.ts";
import type { Box } from "./slate.ts";

export const ROUND = 84;
const FAR = 420;
const SHORES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

interface Berth {
  x: number;
  y: number;
}

export class Chart {
  private readonly b: Brush;
  private frames = 0;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(): void {
    this.frames++;
  }

  box({ x, y }: Berth): Box {
    const reach = ROUND + 4;
    return [x - reach, y - reach, x + reach, y + reach];
  }

  draw(
    w: World,
    me: Fighter,
    side: (team: number) => string,
    heading: number,
    sight: number,
    { x, y }: Berth,
  ): void {
    const { b } = this;
    const { g } = b;
    const scale = (d: number): number => ROUND * Math.min(1, Math.sqrt(d / FAR));
    g.beginPath();
    g.arc(x, y, ROUND, 0, 7);
    g.fillStyle = alpha(INK, 0.72);
    g.fill();
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, ROUND, -Math.PI / 2 - sight, -Math.PI / 2 + sight);
    g.closePath();
    g.fillStyle = alpha(SALT, 0.16);
    g.fill();
    g.strokeStyle = alpha(SALT, 0.4);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, scale(spec(me).lock), 0, 7);
    g.stroke();
    this.shore(me, w.stage.half, heading, scale, x, y);
    for (const f of w.fighters) {
      if (f === me || !alive(f)) continue;
      const bearing = Math.atan2(f.x - me.x, f.z - me.z) - heading;
      const d = scale(Math.hypot(f.x - me.x, f.z - me.z));
      const px = x - Math.sin(bearing) * d;
      const py = y - Math.cos(bearing) * d;
      const color = side(f.team);
      if (f.team !== me.team && aimedAt(f) === me.slot && this.frames % 24 < 14) {
        g.strokeStyle = alpha(color, 0.85);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(x, y);
        g.stroke();
      }
      this.blip(px, py, heading - f.yaw, 13, color);
      if (f.slot === me.target) {
        g.strokeStyle = SALT;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(px, py, 18, 0, 7);
        g.stroke();
      }
    }
    this.blip(x, y, heading - me.yaw, 11, SALT);
  }

  private shore(
    me: Fighter,
    half: number,
    heading: number,
    scale: (d: number) => number,
    x: number,
    y: number,
  ): void {
    const { g } = this.b;
    g.strokeStyle = SALT;
    g.lineWidth = 4;
    g.beginPath();
    for (const [nx, nz] of SHORES) {
      if (Math.abs(nx ? nx * half - me.x : nz * half - me.z) > FAR) continue;
      let on = false;
      for (let q = -half; q <= half; q += half / 44) {
        const dx = (nx ? nx * half : q) - me.x,
          dz = (nz ? nz * half : q) - me.z;
        const far = Math.sqrt(dx * dx + dz * dz);
        if (far > FAR) {
          on = false;
          continue;
        }
        const a = Math.atan2(dx, dz) - heading,
          r = scale(far);
        if (on) g.lineTo(x - Math.sin(a) * r, y - Math.cos(a) * r);
        else g.moveTo(x - Math.sin(a) * r, y - Math.cos(a) * r);
        on = true;
      }
    }
    g.stroke();
  }

  private blip(x: number, y: number, turn: number, r: number, color: string): void {
    const { g } = this.b;
    const at = (a: number, k: number): [number, number] => [
      x + Math.sin(turn + a) * r * k,
      y - Math.cos(turn + a) * r * k,
    ];
    this.b.shape([at(0, 1.25), at(2.45, 1), at(Math.PI, 0.35), at(-2.45, 1)]);
    g.lineWidth = 4;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = color;
    g.fill();
  }
}
