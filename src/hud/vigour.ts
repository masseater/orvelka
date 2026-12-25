import { ALERT, GOLD, SALT } from "#/lettering/index.ts";

export const vigour = (left: number): string => (left < 0.25 ? ALERT : left < 0.5 ? GOLD : SALT);

const FALL = 6;
const CALM = 0.88;

export class Wound {
  private hp = 0;
  private frames = 0;
  ghost = 0;
  hurt = 0;

  tick(hp: number, struck = hp < this.hp): void {
    this.frames++;
    this.hurt = struck ? 1 : this.hurt * CALM;
    if (hp > this.hp) this.ghost = hp;
    this.hp = hp;
    if (this.ghost > hp && this.frames % 2 === 0) this.ghost = Math.max(hp, this.ghost - FALL);
  }

  shake(reach: number): number {
    return this.hurt > 0.1 ? Math.sin(this.frames * 2.4) * this.hurt * reach : 0;
  }
}
