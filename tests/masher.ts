import { parse } from "./drive.ts";

const DIRS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const FACES = ["A", "B", "S", "X", "Z"];

export class Masher {
  private plan: number[] = [];
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  private r(n: number): number {
    this.seed = Math.imul(this.seed ^ (this.seed >>> 15), 0x2c1b3c6d) ^ Math.imul(this.seed + 0x9e37, 0x297a2d39);
    return (this.seed >>> 0) % n;
  }

  private any(list: readonly string[]): string {
    return list[this.r(list.length)]!;
  }

  private script(): string {
    const d = this.any(DIRS);
    const e = this.any(DIRS);
    const n = 4 + this.r(24);
    const k = this.r(100);
    if (k < 8) return `${d}C ${d} ${d}C ${d}*8 ${this.any(["5", "8"])}B 5*24`;
    if (k < 28) return `${d}C ${d} ${d}C ${d}*${n} ${this.any(["5*6", `${e}C*9 ${e}*20`, `5 5C*9 ${e}*24`, `${e}${this.any(FACES)} ${e}*6`])}`;
    if (k < 62) return `${e}${this.any(FACES)} ${d}*${n} ${e}${this.any(FACES)} 5*${this.r(12)}`;
    if (k < 74) return `${d}${this.any(["A", "B"])}*118 ${e}${this.any(FACES)} 5*${this.r(20)}`;
    if (k < 80) return `${d} 5 ${d}*9 5C ${d}*12`;
    if (k < 84) return `2 8*${n}`;
    if (k < 90) return `${d}L*${this.any(["2", "60"])}`;
    if (k < 93) return `E ${d}*20 E`;
    if (k < 96) return this.any(["D 5*3", `${d}O 5*3`]);
    return `${d}*${n * 2}`;
  }

  put(script: string): void {
    this.plan = parse(script);
  }

  next(): number {
    if (!this.plan.length) this.plan = parse(this.script());
    return this.plan.shift()!;
  }
}
