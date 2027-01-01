import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Body } from "./body.ts";
import type { Reacher, Rim } from "./lead.ts";
import type { Side } from "./leg.ts";

const SINK = 1.5;
const SHUT = 0.25;
const OPEN = 0.34;
const KICKED = 2.6;
const TOUCHING = -0.9;
const PRESSED = 0.9;
const PALM = new Vector3(-0.46, -0.6, 0);

export class Cannon implements Reacher {
  private readonly body: Body;
  private readonly mouth: Vector3;
  private readonly fore: Vector3;
  private sunk = 0;

  constructor(body: Body) {
    this.body = body;
    const { muzzles } = body.rig.model;
    this.mouth = new Vector3(...muzzles["gun"]!.at);
    this.fore = new Vector3(...muzzles["fore"]!.at);
  }

  tick(pressed: number, jumped: boolean): void {
    this.sunk = jumped ? 0 : this.sunk + clamp(+(pressed > PRESSED) - this.sunk, -OPEN, SHUT);
  }

  head(side: Side): { bone: string; at: Vector3; bend: boolean } | null {
    if (side === "L") return null;
    return {
      bone: "slide",
      at: this.mouth.clone().setY(this.mouth.y + SINK * this.sunk),
      bend: true,
    };
  }

  long(): number {
    return 0;
  }

  extra(side: Side): number {
    return side === "R" ? TOUCHING : 0;
  }

  jut(): number {
    return 0;
  }

  edge(side: Side): Rim | null {
    return side === "R" ? { bone: "@slide", root: [0, -4.4, 0], tip: [0, -5.4, 0] } : null;
  }

  brace(k: number): void {
    const { body } = this;
    const at = body.spot("slide", this.fore.clone());
    const to = (x: number, y: number, z: number): Vector3 =>
      body.spot("slide", new Vector3(x, y, z).add(this.fore)).sub(at);
    body.wield("L", PALM, at, to(0, -1, 0), to(1, 0, -0.6), k);
  }

  pose(jolt: number): void {
    this.body.rig.bones["slide"]!.position.y += Math.max(
      SINK * this.sunk,
      clamp(jolt, -0.06, 0.6) * KICKED,
    );
  }
}
