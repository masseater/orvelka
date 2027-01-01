import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { MechRig } from "./rig.ts";

const CUTS = new Set([
  "pelvis",
  "chest",
  "head",
  "pauldronL",
  "pauldronR",
  "shoulderL",
  "shoulderR",
  "elbowL",
  "elbowR",
  "hipL",
  "hipR",
  "kneeL",
  "kneeR",
  "skirtFL",
  "skirtFR",
  "skirtSL",
  "skirtSR",
  "skirtB",
  "cannonL",
  "cannonR",
  "packL",
  "packR",
  "sailL",
  "sailR",
  "jibL",
  "jibR",
  "motorL",
  "motorR",
  "crestA",
  "keel",
  "gun",
  "blade",
  "shield",
  "bow",
  "drum",
  "boom",
  "long",
  "short",
  "lens",
  "fan",
  "rack",
  "bugle",
  "piper",
  "shell",
  "tailA",
  "tailC",
  "pole",
  "flagR",
  "gunL",
  "rail",
  "pumpL",
  "pumpR",
  "bobA",
  "bobB",
  "bobC",
  "bobD",
  "boomL",
  "boomR",
  "tailL",
  "tailR",
  "floatL",
  "floatR",
]);
export const FUSE = 9;
const GONE = 112;
const FADE = 22;

interface Lump {
  bone: Bone;
  mid: Vector3;
  half: Vector3;
}

export interface Piece extends Lump {
  at: Vector3;
  turn: Quaternion;
  was: Vector3;
  spun: Quaternion;
  scale: number;
  v: Vector3;
  axis: Vector3;
  rate: number;
  girth: number;
  rest: boolean;
  bump: number;
  smoky: boolean;
}

function lumps({ model, bones }: MechRig): Lump[] {
  const rest: Record<string, Vector3> = {};
  const root: Record<string, string> = {};
  const parts = new Set(model.parts.map((p) => p.bone));
  for (const b of model.bones) {
    const up = b.parent;
    rest[b.name] = new Vector3(...b.at).add(up ? rest[up]! : new Vector3());
    root[b.name] = !up || (CUTS.has(b.name) && parts.has(b.name)) ? b.name : root[up]!;
  }
  const pos = model.solid.getAttribute("position");
  const [p, low, high] = [
    new Vector3(),
    {} as Record<string, Vector3>,
    {} as Record<string, Vector3>,
  ];
  for (const q of model.parts) {
    const r = root[q.bone]!;
    low[r] ??= new Vector3(Infinity, Infinity, Infinity);
    high[r] ??= new Vector3(-Infinity, -Infinity, -Infinity);
    for (let k = q.from; k < q.to; k++) {
      p.set(pos.getX(k), pos.getY(k), pos.getZ(k));
      low[r].min(p);
      high[r].max(p);
    }
  }
  return Object.keys(low).map((n) => ({
    bone: bones[n]!,
    mid: low[n]!.clone().add(high[n]!).multiplyScalar(0.5).sub(rest[n]!),
    half: high[n]!.clone().sub(low[n]!).multiplyScalar(0.5),
  }));
}

const [M, S, T, U, Q] = [
  new Matrix4(),
  new Vector3(),
  new Vector3(),
  new Vector3(),
  new Quaternion(),
];

export class Wreck {
  private readonly rig: MechRig;
  t = -1;
  pieces: Piece[] = [];
  private list: Lump[] | null = null;
  private readonly drift = new Vector3();
  private seed = 1;

  constructor(rig: MechRig) {
    this.rig = rig;
  }

  get on(): boolean {
    return this.t >= 0;
  }

  get loose(): number {
    return this.t - FUSE;
  }

  private dice(a = 1, b = -a): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return b + (a - b) * (this.seed / 2147483647);
  }

  start(drift: Vector3, seed: number): void {
    this.clear();
    this.seed = (seed * 7919 + 13) % 2147483647 || 1;
    this.drift.copy(drift).clampLength(0, 2.2);
    this.t = 0;
  }

  clear(): void {
    for (const p of this.pieces) p.bone.matrixWorldAutoUpdate = true;
    this.pieces = [];
    this.t = -1;
  }

  private shatter(): void {
    this.list ??= lumps(this.rig);
    const core = this.rig.bones["chest"]!.getWorldPosition(new Vector3());
    core.y -= 1.5;
    for (const l of this.list) {
      const [at, turn] = [new Vector3(), new Quaternion()];
      l.bone.matrixWorld.decompose(at, turn, S);
      const scale = S.x;
      if (scale < 0.3) continue;
      at.copy(l.mid)
        .multiplyScalar(scale)
        .applyQuaternion(turn)
        .add(U.setFromMatrixPosition(l.bone.matrixWorld));
      const girth = Math.cbrt(l.half.x * l.half.y * l.half.z) * scale;
      const out = at.clone().sub(core);
      out.y = Math.max(out.y * 0.5, -0.4);
      out.normalize().add(T.set(this.dice(0.55), this.dice(0.75, 0.05), this.dice(0.55)));
      const k = this.dice(1.45, 0.75) / (0.62 + girth * 0.36);
      const v = out.multiplyScalar(k).addScaledVector(this.drift, 0.55);
      v.y += this.dice(0.75, 0.3);
      this.pieces.push({
        ...l,
        at,
        turn,
        was: at.clone(),
        spun: turn.clone(),
        scale,
        v,
        axis: new Vector3(this.dice(), this.dice(), this.dice()).normalize(),
        rate: this.dice(0.3, 0.1) / (0.7 + girth * 0.35),
        girth,
        rest: false,
        bump: 0,
        smoky: this.dice() > -0.25,
      });
      l.bone.matrixWorldAutoUpdate = false;
    }
  }

  tick(stage: Stage): void {
    if (++this.t === FUSE) this.shatter();
    for (const p of this.pieces) {
      p.was.copy(p.at);
      p.spun.copy(p.turn);
      p.bump = 0;
      if (p.rest) continue;
      p.v.multiplyScalar(0.988);
      p.v.y -= 0.052;
      p.at.add(p.v);
      p.turn.premultiply(Q.setFromAxisAngle(p.axis, p.rate)).normalize();
      const e = M.makeRotationFromQuaternion(p.turn).elements;
      const lean = [e[1]!, e[5]!, e[9]!] as const;
      const under =
        (Math.abs(lean[0]) * p.half.x +
          Math.abs(lean[1]) * p.half.y +
          Math.abs(lean[2]) * p.half.z) *
        p.scale *
        0.86;
      const floor = groundAt(stage, p.at.x, p.at.z, p.at.y + 1) + under;
      if (p.at.y > floor) continue;
      p.at.y = floor;
      const i = lean.reduce((best, v, k) => (Math.abs(v) > Math.abs(lean[best]!) ? k : best), 0);
      T.set(e[i * 4]!, e[i * 4 + 1]!, e[i * 4 + 2]!).multiplyScalar(Math.sign(lean[i]!) || 1);
      p.turn
        .premultiply(Q.setFromUnitVectors(T, U.set(0, 1, 0)).slerp(new Quaternion(), 0.72))
        .normalize();
      if (p.v.y < 0) {
        p.bump = Math.min(1, -p.v.y / 1.4) * Math.min(1, p.girth / 1.6);
        p.v.y *= -0.32;
        p.rate *= 0.55;
        p.axis.set(p.v.z, this.dice(0.4), -p.v.x).normalize();
      }
      p.v.x *= 0.72;
      p.v.z *= 0.72;
      if (p.v.lengthSq() < 0.012 && Math.abs(lean[i]!) > 0.985) p.rest = true;
    }
  }

  place(alpha: number): void {
    const k = Math.min(1, Math.max(0, (GONE + FADE - this.t - alpha) / FADE));
    this.rig.mesh.visible = k > 0;
    for (const p of this.pieces) {
      const s = p.scale * Math.max(0.001, k);
      Q.slerpQuaternions(p.spun, p.turn, alpha);
      T.copy(p.mid)
        .multiplyScalar(-s)
        .applyQuaternion(Q)
        .add(U.lerpVectors(p.was, p.at, alpha));
      p.bone.matrixWorld.compose(T, Q, S.setScalar(s));
    }
  }
}
