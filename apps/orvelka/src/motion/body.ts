import { Euler, Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Sole } from "./feet.ts";
import { ease, mix } from "./keyframes.ts";
import { LegReach, SIDE, chain, legPose, type LegPose, type Side } from "./leg.ts";
import type { Pose, Style } from "./pose.ts";
import type { MechRig } from "./rig.ts";

const BOTH = ["L", "R"] as const;
const LIMB = ["shoulder", "elbow", "wrist"] as const;
const FOLD = 2.3;
const KNEE = 1.98;
const WRIST = 1.5;
const TWITCH = 0.95;
const SNAP = 1.9;
const HEEL = 1.15;
const THIGH = 1.36;
const ROLL = 0.5;
const CURL = 0.72;
const FALL = 0.3;
const SWING = { in: 0.7, out: 1.75, up: 1.3 };
const REST = { elbow: 0.8, hand: 0.85, wrist: 1.3, crook: { L: -0.55, R: 0.75 } } as const;
const TRUNK: ReadonlySet<string> = new Set(["chest", "pelvis", "rail", "pumpL", "pumpR"]);
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

const ELBOW: Record<1 | -1, { way: Vector3; out: Vector3 }> = {
  1: { way: new Vector3(0.36, -0.5, 0.79).normalize(), out: new Vector3(0.62, -0.72, -0.3) },
  [-1]: { way: new Vector3(-0.36, -0.5, 0.79).normalize(), out: new Vector3(-0.62, -0.72, -0.3) },
};
for (const o of Object.values(ELBOW)) o.out.addScaledVector(o.way, -o.out.dot(o.way)).normalize();
const elbowOf = (way: Vector3, s: 1 | -1): Vector3 =>
  ELBOW[s].out.clone().applyQuaternion(new Quaternion().setFromUnitVectors(ELBOW[s].way, way));

const reachable = (side: Side, { x, y, z }: Vector3, inner = SWING.in): Vector3 => {
  const out = clamp(Math.atan2(x, z) * SIDE[side], -inner, SWING.out) * SIDE[side];
  const up = clamp(Math.atan2(y, Math.hypot(x, z)), -SWING.up, SWING.up);
  return new Vector3(Math.sin(out) * Math.cos(up), Math.sin(up), Math.cos(out) * Math.cos(up));
};

const turnOf = (b: Bone): Quaternion =>
  new Quaternion().setFromRotationMatrix(chain(b, new Matrix4()));

export interface Bow {
  y: number;
  waist: number;
  chest: number;
  arms: number;
}

export interface Base {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export interface Kick {
  goal: Vector3;
  k: number;
}
interface Stand {
  ankle: Vector3;
  foot: Quaternion;
  k: number;
  out: number;
  pitch: number;
  lift: number;
  loose: number;
}

export class Body {
  readonly rig: MechRig;
  readonly style: Style;
  readonly rest: Record<string, Vector3> = {};
  readonly legOf: Record<Side, LegReach>;
  readonly sole: number;
  readonly ball: number;
  readonly heel: number;
  readonly tip: number;
  private readonly curl: number;
  private readonly loose: string[];
  readonly hub: number;
  readonly scale: number;
  readonly butt: number;
  readonly span: Record<Side, readonly [butt: number, tip: number]>;
  readonly flex: Record<Side, number> = { L: 0, R: 0 };
  readonly wrist: Record<Side, Quaternion> = { L: new Quaternion(), R: new Quaternion() };
  private readonly slack: number;
  private readonly lie: { back: number; bed: number; face: number; wide: number };
  private readonly ik = { L: legPose(), R: legPose() };
  private readonly fk = { L: legPose(), R: legPose() };

  bow: Bow = { y: 0, waist: 0, chest: 0, arms: 0 };

  planted({ x, y, z, yaw }: Base): Matrix4 {
    const root = this.rig.bones["root"]!;
    root.updateMatrix();
    return new Matrix4().makeRotationY(yaw).setPosition(x, y, z).multiply(root.matrix);
  }

  constructor(rig: MechRig, style: Style) {
    this.rig = rig;
    this.style = style;
    const { model } = rig;
    for (const b of model.bones) this.rest[b.name] = new Vector3(...b.at);
    const r = this.rest;
    const leg = (n: Side): LegReach =>
      new LegReach(r[`hip${n}`]!, r[`knee${n}`]!, r[`ankle${n}`]!, style.knee ?? KNEE);
    this.legOf = { L: leg("L"), R: leg("R") };
    this.curl = style.curl ?? CURL;
    this.loose = Object.keys(model.craft?.pose ?? {});
    this.sole = r["pelvis"]!.y + r["hipL"]!.y + r["kneeL"]!.y + r["ankleL"]!.y;
    this.ball = r["toeL"]!.z;
    this.heel = this.ball * 0.9;
    this.tip = Math.max(0.5, this.along("toeL")[1]);
    this.hub = r["pelvis"]!.y + 1;
    this.scale = (this.legOf.L.thigh + this.legOf.L.shin) / 7.75;
    this.slack = style.gunBody ? 0.3 : r["skirtFL"]!.z * 0.75;
    this.lie = this.thick();
    const ends = (bone: string): [number, number] => {
      const [low, high] = this.along(bone);
      return [low, Math.max(1, high)];
    };
    this.span = { R: ends("blade"), L: ends("pole") };
    this.butt = this.span.R[0];
  }

  local(v: Vector3): Vector3 {
    const root = this.rig.bones["root"]!;
    return this.aligned(v.clone().sub(root.position));
  }

  aligned(v: Vector3): Vector3 {
    return v.clone().applyQuaternion(this.rig.bones["root"]!.quaternion.clone().invert());
  }

  private along(bone: string): [number, number] {
    const { model } = this.rig;
    let root = 0;
    for (
      let q = model.bones.find((b) => b.name === bone);
      q;
      q = model.bones.find((n) => n.name === q!.parent)
    )
      root += q.at[2];
    const pos = model.solid.getAttribute("position");
    let [low, high] = [0, 0];
    for (const p of model.parts)
      if (p.bone === bone)
        for (let k = p.from; k < p.to; k++) {
          low = Math.min(low, pos.getZ(k) - root);
          high = Math.max(high, pos.getZ(k) - root);
        }
    return [low, high];
  }

  private thick(): { back: number; bed: number; face: number; wide: number } {
    const { model } = this.rig;
    const pos = model.solid.getAttribute("position");
    let back = 0;
    let bed = 0;
    let face = 0;
    let wide = 0;
    for (const p of model.parts) {
      const trunk = TRUNK.has(p.bone);
      if (!trunk && p.bone !== "shell") continue;
      const at = p.bone === "pelvis" ? 0 : this.rest["chest"]!.z + this.rest["waist"]!.z;
      for (let k = p.from; k < p.to; k++) {
        bed = Math.max(bed, -pos.getZ(k) + at);
        if (!trunk) continue;
        back = Math.max(back, -pos.getZ(k) + at);
        face = Math.max(face, pos.getZ(k) - at);
        if (p.bone === "chest") wide = Math.max(wide, Math.abs(pos.getX(k)));
      }
    }
    return {
      back: clamp(back, 1.5, 4),
      bed: clamp(bed, 1.5, 5),
      face: clamp(face, 1.5, 3.2),
      wide: clamp(wide, 1.8, 3),
    };
  }

  depth(front: boolean): number {
    const at = this.rest["chest"]!.z + this.rest["waist"]!.z;
    return front ? this.lie.face - at : this.lie.back + at;
  }

  set(name: string, x: number, y: number, z: number, order: "YXZ" | "ZYX" = "YXZ"): void {
    this.rig.bones[name]?.rotation.set(x, y, z, order);
  }

  settle(): void {
    const { bones } = this.rig;
    for (const n in bones) bones[n]!.position.copy(this.rest[n]!);
    for (const n of ["gun", "gunL", ...this.loose]) bones[n]?.quaternion.identity();
  }

  torso(p: Pose, thud: number): void {
    const b = this.rig.bones;
    const lie = p.tumble >= 0 ? this.lie.bed : this.lie.face;
    const root = b["root"]!;
    const prop = (this.style.prop ?? 0) * ease((p.tumble - 1.1) / 0.4) * clamp(p.sink, 0, 1);
    const q = root.quaternion.setFromAxisAngle(Y, p.spin);
    q.multiply(new Quaternion().setFromAxisAngle(X, prop - p.tumble))
      .multiply(new Quaternion().setFromAxisAngle(Z, p.cart))
      .multiply(new Quaternion().setFromAxisAngle(Y, p.screw));
    root.position.set(0, this.hub, 0).sub(new Vector3(0, this.hub, 0).applyQuaternion(q));
    root.position.y -= (this.hub - lie - 0.2) * clamp(p.sink, 0, 1.05);
    b["pelvis"]!.position.copy(this.rest["pelvis"]!).add(
      new Vector3(p.px, p.py + thud * 0.35, p.pz),
    );
    this.set("pelvis", p.pitch, p.yaw, p.roll);
    this.set("waist", p.waistX, p.waistY, p.waistZ);
    this.set(
      "chest",
      this.style.gunBody ? clamp(p.waistX + p.chestX, -0.5, 0.36) - p.waistX : p.chestX,
      p.chestY,
      p.chestZ,
    );
    this.tilt("waist", this.bow.waist);
    this.tilt("chest", this.bow.chest);
  }

  legs(
    p: Pose,
    at: Base,
    floor: number,
    soles: Record<Side, Sole>,
    free: Record<Side, number>,
    kicks: Partial<Record<Side, Kick>> = {},
  ): void {
    const b = this.rig.bones;
    const root = b["root"]!;
    const inv = root.quaternion.clone().invert();
    const sn = Math.sin(at.yaw);
    const cs = Math.cos(at.yaw);
    const stands: Record<Side, Stand> = {
      L: this.stand(p, at, sn, cs, soles.L, free.L),
      R: this.stand(p, at, sn, cs, soles.R, free.R),
    };
    const upright = Math.abs(p.tumble) < 0.02 && Math.abs(p.cart) < 0.02;
    if (upright) {
      this.fit(stands);
      this.unfold(stands, inv);
    }
    const set = { L: stands.L.pitch, R: stands.R.pitch };
    let low = this.tread(p, stands, inv, floor, kicks);
    if (
      Math.abs(p.tumble) < 0.3 &&
      Math.abs(p.cart) < 0.3 &&
      BOTH.some((m) => stands[m].k > 0.02 && stands[m].pitch > set[m] + 0.02)
    ) {
      this.fit(stands);
      low = this.tread(p, stands, inv, floor, kicks);
    }
    if (low > 0.02 && p.sink < 0.3) {
      root.position.y += Math.min(2.4, low);
      this.tread(p, stands, inv, floor, kicks);
    }
    const supine = ease((p.tumble - 0.7) / 0.7);
    for (const m of BOTH) {
      const side = SIDE[m];
      const thigh = new Vector3(0, -1, 0).applyQuaternion(b[`hip${m}`]!.quaternion);
      const flex = Math.atan2(thigh.z, Math.max(0.05, -thigh.y));
      const spread = Math.atan2(thigh.x * side, Math.max(0.2, Math.hypot(thigh.y, thigh.z)));
      this.set(`cuff${m}`, b[`knee${m}`]!.rotation.x * 0.5, 0, 0);
      this.set(
        `skirtF${m}`,
        mix(clamp(-flex * 1.12 - 0.14, -2, 0) - p.skirt * 0.12, FALL - flex, supine),
        0,
        side * spread * 0.9,
      );
      const slide = clamp(flex - 0.7, 0, 0.9) * this.slack;
      b[`skirtF${m}`]!.position.y += slide;
      b[`skirtF${m}`]!.position.z += slide * 0.5;
      this.set(
        `skirtS${m}`,
        clamp(-flex * 0.3, -0.5, 0.2),
        0,
        side * (clamp(spread, 0, 0.9) * 0.85 + p.skirt * 0.3 + clamp(flex, 0, 1) * 0.12),
      );
      this.flex[m] = flex;
    }
    this.set(
      "skirtB",
      clamp(Math.max(-this.flex.L, -this.flex.R) * 0.8, 0, 0.9) + p.skirt * 0.4,
      0,
      0,
    );
  }

  private tread(
    p: Pose,
    stands: Record<Side, Stand>,
    inv: Quaternion,
    floor: number,
    kicks: Partial<Record<Side, Kick>>,
  ): number {
    const b = this.rig.bones;
    const root = b["root"]!;
    const pelvis = b["pelvis"]!;
    let low = 0;
    for (const m of BOTH) {
      const s = stands[m];
      const side = SIDE[m];
      const hip = this.hip(m);
      const ik = this.ik[m];
      const fk = this.fk[m];
      const leg = this.legOf[m];
      for (let n = 0; s.k > 0.001 && n < 3; n++) {
        const { ankle, foot } = this.roll(s, s.pitch);
        leg.solve(
          hip,
          pelvis.quaternion,
          ankle.sub(root.position).applyQuaternion(inv),
          foot.premultiply(inv),
          s.out,
          ik,
        );
        const up =
          -2 * Math.atan2(ik.foot.x * Math.sign(ik.foot.w || 1), Math.abs(ik.foot.w)) -
          (this.style.heel ?? HEEL);
        if (up < 0.02) break;
        s.pitch = Math.min(1.1, s.pitch + up * 1.2);
      }
      const bank = 2 * Math.atan2(ik.foot.z * Math.sign(ik.foot.w || 1), Math.abs(ik.foot.w));
      if (Math.abs(bank) > ROLL)
        ik.foot.multiply(
          new Quaternion().setFromAxisAngle(Z, Math.sign(bank) * (ROLL - Math.abs(bank))),
        );
      const flat = s.pitch > 0 ? -Math.min(this.curl, s.pitch) : 0;
      let toe = flat;
      if (s.k < 0.999) {
        fk.hip.setFromEuler(new Euler(-p[`${m}h`], p[`${m}t`] * side, p[`${m}s`] * side, "ZXY"));
        fk.knee = clamp(p[`${m}b`], 0.03, (this.style.knee ?? KNEE) + 0.06);
        fk.foot.setFromAxisAngle(
          X,
          clamp(p[`${m}a`], -Math.min(0.7, this.style.heel ?? HEEL), 1.2),
        );
        fk.hip.slerp(ik.hip, s.k);
        fk.knee = mix(fk.knee, ik.knee, s.k);
        fk.foot.slerp(ik.foot, s.k);
        const kick = kicks[m];
        if (kick) this.swing(leg, hip, fk, kick);
        toe = -0.1 - 0.12 * Math.max(0, p[`${m}a`]);
        if (floor > -9) {
          const fall = this.above(leg, hip, fk, mix(floor, s.ankle.y - this.sole - s.lift, s.k));
          low = Math.max(low, fall.low);
          toe = Math.min(toe, fall.toe);
        }
        toe = mix(toe, flat, s.k);
      }
      const to = s.k < 0.999 ? fk : ik;
      b[`hip${m}`]!.quaternion.copy(to.hip);
      this.set(`knee${m}`, to.knee, 0, 0);
      b[`ankle${m}`]!.quaternion.copy(to.foot);
      this.set(`toe${m}`, toe, 0, 0);
    }
    return low;
  }

  private swing(leg: LegReach, hip: Vector3, o: LegPose, kick: Kick): void {
    const { quaternion: turn } = this.rig.bones["pelvis"]!;
    const thigh = turn.clone().multiply(o.hip);
    const shin = thigh.clone().multiply(new Quaternion().setFromAxisAngle(X, o.knee));
    const ankle = leg.kneeAt
      .clone()
      .applyQuaternion(thigh)
      .add(leg.ankleAt.clone().applyQuaternion(shin))
      .add(hip);
    const foot = shin.clone().multiply(o.foot);
    const lean = new Quaternion().setFromUnitVectors(
      ankle.sub(hip).normalize(),
      kick.goal.clone().sub(hip).normalize(),
    );
    const to = { hip: o.hip.clone(), knee: o.knee, foot: o.foot.clone() };
    leg.shift(hip, turn, kick.goal, foot.premultiply(lean), to);
    o.hip.slerp(to.hip, kick.k);
    o.knee = mix(o.knee, to.knee, kick.k);
    o.foot.slerp(to.foot, kick.k);
  }

  private stand(p: Pose, at: Base, sn: number, cs: number, s: Sole, free: number): Stand {
    const yaw = Math.atan2(Math.sin(s.yaw - at.yaw), Math.cos(s.yaw - at.yaw));
    const dx = s.x - at.x;
    const dz = s.z - at.z;
    const out = yaw - p.yaw - p.spin;
    return {
      ankle: new Vector3(dx * cs - dz * sn, s.y - at.y + s.lift + this.sole, dx * sn + dz * cs),
      foot: new Quaternion().setFromEuler(new Euler(-s.rise, yaw, -s.bank, "YXZ")),
      k: 1 - ease(free),
      out: clamp(Math.atan2(Math.sin(out), Math.cos(out)) * 0.72, -0.9, 0.9),
      pitch: s.pitch,
      lift: s.lift,
      loose: Math.min(1, free * 2.2),
    };
  }

  private roll(s: Stand, pitch: number): { ankle: Vector3; foot: Quaternion } {
    const foot = s.foot.clone().multiply(new Quaternion().setFromAxisAngle(X, pitch));
    const pivot = new Vector3(0, -this.sole, pitch >= 0 ? this.ball : -this.heel);
    const ankle = s.ankle
      .clone()
      .add(pivot.clone().applyQuaternion(s.foot))
      .sub(pivot.applyQuaternion(foot));
    ankle.y += Math.sin(Math.max(0, pitch - this.curl)) * this.tip;
    return { ankle, foot };
  }

  private hip(m: Side): Vector3 {
    const pelvis = this.rig.bones["pelvis"]!;
    return this.rest[`hip${m}`]!.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position);
  }

  private fit(stands: Record<Side, Stand>): void {
    const root = this.rig.bones["root"]!;
    let down = 0;
    let up = 0;
    for (const m of BOTH) {
      const s = stands[m];
      if (s.k < 0.02) continue;
      const { near, far } = this.legOf[m];
      const hip = this.hip(m).applyQuaternion(root.quaternion).add(root.position);
      const need = (pitch: number, span: number): number => {
        const a = this.roll(s, pitch).ankle;
        return (
          hip.y -
          a.y -
          Math.sqrt(Math.max(0.5, span * span - (a.x - hip.x) ** 2 - (a.z - hip.z) ** 2))
        );
      };
      let gap = need(s.pitch, far);
      if (gap > 0 && s.pitch >= -0.05) {
        s.pitch += clamp(
          Math.asin(clamp(gap / (this.ball * 1.15), 0, 1)),
          0,
          Math.max(0, 0.8 - s.pitch),
        );
        gap = need(s.pitch, far);
      }
      const rise = Math.max(0, gap) * s.loose;
      const sag = Math.min(s.lift, Math.max(0, -need(s.pitch, near)));
      s.ankle.y += rise - sag;
      s.lift += rise - sag;
      down = Math.max(down, Math.min(3.2, gap - rise) * s.k);
      up = Math.max(up, -need(s.pitch, near) * s.k);
    }
    this.rig.bones["pelvis"]!.position.y += up - down;
  }

  private unfold(stands: Record<Side, Stand>, inv: Quaternion): void {
    const { pelvis, root } = this.rig.bones as Record<"pelvis" | "root", Bone>;
    let lift = 0;
    for (const m of BOTH) {
      const s = stands[m];
      if (s.k < 0.5) continue;
      const { ankle, foot } = this.roll(s, s.pitch);
      const leg = this.legOf[m];
      leg.solve(
        this.hip(m),
        pelvis.quaternion,
        ankle.sub(root.position).applyQuaternion(inv),
        foot.premultiply(inv),
        s.out,
        this.ik[m],
      );
      const thigh = new Vector3(0, -1, 0).applyQuaternion(this.ik[m].hip);
      const over =
        Math.asin(clamp(thigh.z, -1, 1)) +
        Math.max(0, thigh.y) -
        (this.style.chassis?.thigh ?? THIGH);
      if (over > 0) lift = Math.max(lift, over * leg.thigh * 1.3 * s.k);
    }
    pelvis.position.y += Math.min(1.6, lift);
  }

  private above(
    leg: LegReach,
    hip: Vector3,
    o: LegPose,
    floor: number,
  ): { low: number; toe: number } {
    const { root, pelvis } = this.rig.bones as Record<"root" | "pelvis", Bone>;
    const shin = pelvis.quaternion
      .clone()
      .multiply(o.hip)
      .multiply(new Quaternion().setFromAxisAngle(X, o.knee));
    const ankle = leg.kneeAt
      .clone()
      .applyQuaternion(pelvis.quaternion.clone().multiply(o.hip))
      .add(leg.ankleAt.clone().applyQuaternion(shin))
      .add(hip);
    const foot = shin.clone().multiply(o.foot);
    const high = (v: Vector3): number => v.applyQuaternion(root.quaternion).y;
    const spots = (): Vector3[] =>
      [
        new Vector3(0, -this.sole, -this.heel),
        new Vector3(0, -this.sole, this.ball),
        new Vector3(
          0,
          -this.sole + this.tip * Math.sin(this.curl),
          this.ball + this.tip * Math.cos(this.curl),
        ),
      ].map((v) => v.applyQuaternion(foot));
    const deep = (v: Vector3): number => floor - high(ankle.clone().add(v)) - root.position.y;
    const worst = (): number => Math.max(...spots().map(deep));
    let low = worst();
    if (low > 0) {
      ankle.add(new Vector3(0, low, 0).applyQuaternion(root.quaternion.clone().invert()));
      const way = ankle.clone().sub(hip);
      if (way.length() < leg.near) ankle.copy(hip).addScaledVector(way.normalize(), leg.near);
      low = worst();
      for (let n = 0; low > 0.02 && n < 4; n++) {
        const [heel, ball, tip] = spots().map(deep) as [number, number, number];
        const front = Math.max(ball, tip);
        if (Math.abs(front - heel) < 0.05) break;
        const turn = clamp(low / (front > heel ? this.ball + this.tip : this.heel), 0.02, 0.35);
        foot.multiply(new Quaternion().setFromAxisAngle(X, front > heel ? -turn : turn));
        low = worst();
      }
      leg.shift(hip, pelvis.quaternion, ankle, foot, o);
    }
    const tilt = -Math.asin(clamp(high(new Vector3(0, 0, 1).applyQuaternion(foot)), -1, 1));
    const ball = -deep(new Vector3(0, -this.sole, this.ball).applyQuaternion(foot));
    return {
      low: Math.max(0, low),
      toe: clamp(Math.asin(clamp(ball / this.tip, -1, 1)) - tilt, -this.curl, 0.3),
    };
  }

  arms(p: Pose): void {
    for (const [k, m] of [
      ["r", "R"],
      ["l", "L"],
    ] as const) {
      const s = SIDE[m];
      const x = p[`${k}x`];
      const z = p[`${k}z`] * s;
      this.set(`shoulder${m}`, x, p[`${k}y`], z);
      this.tilt(`shoulder${m}`, this.bow.arms);
      this.set(`elbow${m}`, clamp(p[`${k}e`], -(this.style.fold ?? FOLD), 0.02), p[`${k}t`] * s, 0);
      this.set(`wrist${m}`, p[`${k}w`], p[`${k}wy`], 0);
      const grip = p[`${k}g`];
      this.set(`fingers${m}`, 0, 0, -s * grip * 1.24);
      this.set(`tips${m}`, 0, 0, -s * grip * 1.86);
    }
  }

  pads(): void {
    const b = this.rig.bones;
    for (const m of BOTH) {
      const [pad, joint] = [b[`pauldron${m}`]!, this.rest[`shoulder${m}`]!];
      const arm = new Vector3(0, -1, 0).applyQuaternion(b[`shoulder${m}`]!.quaternion);
      const out = clamp(Math.asin(clamp(arm.x * SIDE[m], -1, 1)) - 0.2, 0, 1.4);
      const up = clamp(arm.y + Math.max(0, arm.z), 0, 1);
      this.set(pad.name, -0.32 * arm.z, 0, SIDE[m] * (0.8 * out + 0.32 * up));
      const back = new Quaternion().setFromAxisAngle(X, -0.8 * Math.max(0, arm.y) ** 2);
      pad.quaternion.premultiply(back);
      pad.position.sub(joint).applyQuaternion(back).add(joint);
    }
  }

  private tilt(bone: string, up: number): void {
    const b = this.rig.bones[bone]!;
    b.quaternion.premultiply(this.raised(b.parent as Bone, up));
  }

  raised(within: Bone, up = this.bow.arms): Quaternion {
    const { y } = this.bow;
    const inv = this.rig.bones["root"]!.quaternion.clone().multiply(turnOf(within)).invert();
    const axis = new Vector3(-Math.cos(y), 0, Math.sin(y)).applyQuaternion(inv);
    return new Quaternion().setFromAxisAngle(axis, up);
  }

  private ahead(yaw: number, pitch: number): Vector3 {
    const { root, chest } = this.rig.bones;
    return new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    )
      .applyQuaternion(root!.quaternion.clone().invert())
      .applyQuaternion(turnOf(chest!).invert());
  }

  bearing(yaw: number, pitch: number): { out: number; up: number } {
    const { x, y, z } = this.ahead(yaw, pitch);
    return { out: Math.atan2(x, z), up: Math.atan2(y, Math.hypot(x, z)) };
  }

  level(side: Side, k: number, yaw: number, pitch: number): void {
    if (k < 0.02) return;
    const b = this.rig.bones;
    const now = new Vector3(0, -1, 0).transformDirection(
      chain(
        b[side === "R" ? "gun" : "gunL"] ? b[`wrist${side}`]! : b[`elbow${side}`]!,
        new Matrix4(),
      ),
    );
    const inv = turnOf(b["chest"]!).invert();
    const turn = new Quaternion().setFromUnitVectors(
      now.applyQuaternion(inv),
      reachable(side, this.ahead(yaw, pitch), this.style.inner),
    );
    b[`shoulder${side}`]!.quaternion.premultiply(new Quaternion().slerp(turn, k));
  }

  private toward(side: Side, goal: Vector3): Vector3 {
    const chest = chain(this.rig.bones["chest"]!, new Matrix4());
    return goal
      .clone()
      .sub(this.rig.bones[`shoulder${side}`]!.position.clone().applyMatrix4(chest))
      .applyQuaternion(new Quaternion().setFromRotationMatrix(chest).invert());
  }

  private aim(side: Side, hand: Vector3, way: Vector3, out: Vector3 | null): void {
    const { position: e, quaternion: fold } = this.rig.bones[`elbow${side}`]!;
    const turn = this.rig.bones[`shoulder${side}`]!.quaternion.setFromUnitVectors(
      hand.clone().applyQuaternion(fold).add(e).normalize(),
      way,
    );
    const elbow = e.clone().applyQuaternion(turn);
    elbow.addScaledVector(way, -elbow.dot(way));
    if (out && elbow.lengthSq() > 1e-4)
      turn.premultiply(new Quaternion().setFromUnitVectors(elbow.normalize(), out.normalize()));
  }

  private bend(side: Side, goal: Vector3, pole?: Vector3): void {
    const b = this.rig.bones;
    const e = b[`elbow${side}`]!.position;
    const w = b[`wrist${side}`]!.position;
    const way = this.toward(side, goal);
    const A = e.length();
    const B = w.length();
    const shut = Math.sqrt(A * A + B * B + 2 * A * B * Math.cos(this.style.fold ?? FOLD));
    const near = Math.max(Math.abs(A - B) + 2.5, shut);
    const d = clamp(way.length(), near, A + B - 0.06);
    if (way.length() < near)
      way.addScaledVector(ELBOW[SIDE[side]].way, (near - way.length()) * 1.15);
    way.normalize();
    b[`elbow${side}`]!.quaternion.setFromAxisAngle(
      X,
      Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1)) - Math.PI,
    );
    const out = pole ? pole.addScaledVector(way, -pole.dot(way)) : new Vector3();
    out.addScaledVector(elbowOf(way, SIDE[side]), 0.5 * (1 - ease(out.length() / 0.8)));
    this.aim(side, w, way, out);
  }

  sprawl(floor: number, k: number, armed: Record<Side, boolean>, thick = 0): void {
    const root = this.rig.bones["root"]!;
    const up = Y.clone().applyQuaternion(root.quaternion.clone().invert());
    const inv = turnOf(this.rig.bones["chest"]!).invert();
    for (const m of BOTH) {
      const from = this.spot(`shoulder${m}`);
      const arm = this.spot(`elbow${m}`).sub(from);
      const upper = arm.length();
      const lower = this.rig.bones[`wrist${m}`]!.position.length();
      const tall = from.dot(up) + root.position.y - floor;
      const dip = clamp((REST.elbow + thick - tall) / upper, -0.94, 0.5);
      const fall = clamp((REST.hand + thick - tall - upper * dip) / lower, -0.94, 0.94);
      const way = arm.addScaledVector(up, -arm.dot(up));
      if (way.lengthSq() < 0.3) way.set(SIDE[m], 0, 0);
      way.normalize();
      const elbow = way
        .clone()
        .multiplyScalar(upper * Math.sqrt(1 - dip * dip))
        .addScaledVector(up, upper * dip);
      way.applyAxisAngle(up, SIDE[m] * Math.sign(up.z || 1) * REST.crook[m]);
      const goal = from
        .add(elbow)
        .addScaledVector(way, lower * Math.sqrt(1 - fall * fall))
        .addScaledVector(up, lower * fall);
      this.blendArm(m, k, () => {
        this.bend(m, goal, elbow.applyQuaternion(inv));
        if (armed[m]) this.set(`wrist${m}`, REST.wrist, 0, 0);
      });
    }
  }

  pulled(side: Side, reach: () => void): Quaternion[] {
    const limb = LIMB.map((n) => this.rig.bones[`${n}${side}`]!.quaternion);
    const slack = limb.map((q) => q.clone().invert());
    reach();
    return limb.map((q, i) => q.clone().multiply(slack[i]!));
  }

  pull(side: Side, turns: readonly Quaternion[], k: number): void {
    for (const [i, turn] of turns.entries())
      this.rig.bones[`${LIMB[i]!}${side}`]!.quaternion.premultiply(new Quaternion().slerp(turn, k));
  }

  meet(side: Side, goal: Vector3, k: number): void {
    const b = this.rig.bones;
    const pole = b[`elbow${side}`]!.position.clone().applyQuaternion(
      b[`shoulder${side}`]!.quaternion,
    );
    this.blendArm(side, k, () => this.bend(side, goal, pole));
  }

  ram(side: Side, tip: Vector3, goal: Vector3, k: number): void {
    const b = this.rig.bones;
    const e = b[`elbow${side}`]!.position;
    const pole = e.clone().applyQuaternion(b[`shoulder${side}`]!.quaternion);
    this.blendArm(side, k, () => {
      const way = this.toward(side, goal);
      const far = way.length();
      const flat = Math.hypot(tip.y, tip.z);
      const swing =
        (far * far - e.lengthSq() - tip.lengthSq() - 2 * e.x * tip.x) /
        (2 * Math.hypot(e.y, e.z) * flat);
      b[`elbow${side}`]!.quaternion.setFromAxisAngle(
        X,
        clamp(
          -Math.acos(clamp(swing, -1, 1)) - Math.atan2(-tip.z, -tip.y),
          -(this.style.fold ?? FOLD),
          0,
        ),
      );
      way.normalize();
      pole.addScaledVector(way, -pole.dot(way));
      this.aim(side, tip, way, pole.lengthSq() > 0.02 ? pole : null);
    });
  }

  point(side: Side, bone: string, off: Vector3, goal: Vector3, k: number): void {
    const b = this.rig.bones;
    const from = this.spot(`shoulder${side}`);
    const inv = turnOf(b["chest"]!).invert();
    const way = (to: Vector3): Vector3 => to.clone().sub(from).applyQuaternion(inv).normalize();
    const turn = new Quaternion().setFromUnitVectors(way(this.spot(bone, off.clone())), way(goal));
    b[`shoulder${side}`]!.quaternion.premultiply(new Quaternion().slerp(turn, k));
  }

  spot(bone: string, off = new Vector3()): Vector3 {
    return off.applyMatrix4(chain(this.rig.bones[bone]!, new Matrix4()));
  }

  private grip(side: Side, d: Vector3, edge: Vector3): Quaternion {
    const back = new Vector3(0, 1, 0).applyQuaternion(turnOf(this.rig.bones[`elbow${side}`]!));
    back.addScaledVector(d, -back.dot(d));
    const y = edge.clone().addScaledVector(d, -edge.dot(d));
    if (y.lengthSq() > 1e-4) y.normalize();
    y.addScaledVector(back, 1.25);
    if (y.lengthSq() < 1e-4) y.set(0, 1, 0).addScaledVector(d, -d.y);
    y.normalize();
    const lean = back.length();
    const need = Math.cos(WRIST);
    if (lean > 1e-3 && y.dot(back) < need) {
      back.divideScalar(lean);
      const across = y.clone().addScaledVector(back, -y.dot(back));
      if (across.lengthSq() < 1e-4) across.crossVectors(d, back);
      const k = Math.min(1, need / lean);
      y.copy(back)
        .multiplyScalar(k)
        .addScaledVector(across.normalize(), Math.sqrt(1 - k * k));
    }
    return new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(y.clone().cross(d), y, d),
    );
  }

  private clench(side: Side, palm: Quaternion): void {
    const b = this.rig.bones;
    const hand = turnOf(b[`elbow${side}`]!).invert().multiply(palm);
    const down = new Vector3(0, -1, 0).applyQuaternion(hand);
    const fold = Math.acos(clamp(-down.y, -1, 1));
    if (fold > WRIST)
      hand.premultiply(
        new Quaternion().setFromAxisAngle(
          down.cross(new Vector3(0, -1, 0)).normalize(),
          fold - WRIST,
        ),
      );
    b[`wrist${side}`]!.quaternion.copy(hand);
  }

  private blendArm(side: Side, k: number, solve: () => void): void {
    const back = this.moved(side, solve);
    back(k);
  }

  moved(side: Side, solve: () => void): (k: number) => void {
    const list = LIMB.map((n) => this.rig.bones[`${n}${side}`]!) as [Bone, Bone, Bone];
    const [shoulder, elbow, wrist] = list;
    const fore = (): Quaternion => shoulder.quaternion.clone().multiply(elbow.quaternion);
    const held = (): { turns: Quaternion[]; crook: Vector3; hand: Vector3; palm: Quaternion } => {
      const crook = elbow.position.clone().applyQuaternion(shoulder.quaternion);
      return {
        turns: list.map((o) => o.quaternion.clone()),
        crook,
        hand: wrist.position.clone().applyQuaternion(fore()).add(crook),
        palm: fore().multiply(wrist.quaternion),
      };
    };
    const from = held();
    solve();
    const to = held();
    return (k) => {
      list.forEach((o, i) => o.quaternion.copy(from.turns[i]!).slerp(to.turns[i]!, k));
      if (k <= 0 || k >= 1) return;
      this.stretch(side, from.hand.clone().lerp(to.hand, k), from.crook.clone().lerp(to.crook, k));
      wrist.quaternion.copy(fore().invert().multiply(from.palm.clone().slerp(to.palm, k)));
    };
  }

  private stretch(side: Side, hand: Vector3, crook: Vector3): void {
    const shoulder = this.rig.bones[`shoulder${side}`]!;
    const elbow = this.rig.bones[`elbow${side}`]!;
    const upper = elbow.position.clone();
    const lower = this.rig.bones[`wrist${side}`]!.position.clone().applyQuaternion(
      elbow.quaternion,
    );
    const [A, B, d] = [upper.length(), lower.length(), hand.length()];
    const hinge = new Vector3().crossVectors(upper, lower);
    if (hinge.lengthSq() < 1e-6) hinge.copy(X).negate();
    const fold = Math.min(
      this.style.fold ?? FOLD,
      Math.acos(clamp((d * d - A * A - B * B) / (2 * A * B), -1, 1)),
    );
    const more = new Quaternion().setFromAxisAngle(hinge.normalize(), fold - upper.angleTo(lower));
    elbow.quaternion.premultiply(more);
    const way = hand.normalize();
    shoulder.quaternion.premultiply(
      new Quaternion().setFromUnitVectors(
        lower.applyQuaternion(more).add(upper).applyQuaternion(shoulder.quaternion).normalize(),
        way,
      ),
    );
    upper.applyQuaternion(shoulder.quaternion).addScaledVector(way, -upper.dot(way));
    crook.addScaledVector(way, -crook.dot(way));
    const swing = Math.atan2(way.dot(hinge.crossVectors(upper, crook)), upper.dot(crook));
    shoulder.quaternion.premultiply(
      more.setFromAxisAngle(way, swing * ease(Math.min(upper.length(), crook.length()) / 0.5)),
    );
  }

  around(g: Vector3, side: 1 | -1, pad: number, fore = 0.9): Vector3 {
    if (g.y > 4.4 || g.y < -4.5) return g;
    const at = this.rest["chest"]!.z + this.rest["waist"]!.z;
    const wide = this.lie.wide + pad;
    const deep = (z: number): number => (z >= 0 ? this.lie.face - at : this.lie.back + at) + pad;
    const inside = 1 - Math.hypot(g.x / wide, g.z / deep(g.z));
    if (inside <= 0) return g;
    g.x += inside * side * wide * 0.5;
    g.z += inside * fore * deep(1);
    const k = Math.hypot(g.x / wide, g.z / deep(g.z));
    if (k < 1) {
      g.x /= Math.max(0.1, k);
      g.z /= Math.max(0.1, k);
    }
    return g;
  }

  leash(h: Vector3, d: Vector3, grasp: number, two: number): Vector3 {
    const r = this.rest;
    const chest = chain(this.rig.bones["chest"]!, new Matrix4());
    const inv = chest.clone().invert();
    const out = h.clone().applyMatrix4(inv);
    const way = d.clone().transformDirection(inv);
    const far = (r["elbowR"]!.length() + r["wristR"]!.length()) * 0.97 + 0.45;
    for (let n = 0; n < 5; n++)
      for (const m of BOTH) {
        const k = m === "L" ? two : 1;
        if (k < 0.02) continue;
        const g = out.clone().addScaledVector(way, m === "L" ? grasp : 0);
        const to = this.around(g.clone(), SIDE[m], 0.85);
        const arm = to.clone().sub(r[`shoulder${m}`]!);
        if (arm.length() > far) to.addScaledVector(arm, far / arm.length() - 1);
        out.addScaledVector(to.sub(g), k);
        if (m === "R" && this.butt < -4) {
          const shaft = [0.4, 0.65, 0.9].map((q) =>
            out.clone().addScaledVector(way, this.butt * q),
          );
          for (const q of shaft)
            out.add(this.around(q.clone(), -1, 0.7, 0).sub(q).multiplyScalar(0.5));
        }
      }
    return out.applyMatrix4(chest);
  }

  comfort(grip: Vector3): number {
    const r = this.rest;
    const g = grip.clone().applyMatrix4(chain(this.rig.bones["chest"]!, new Matrix4()).invert());
    const far = r["elbowL"]!.length() + r["wristL"]!.length() + 0.45;
    const deep = this.lie.face - r["chest"]!.z - r["waist"]!.z;
    return (
      (1 - ease((-g.x - 0.9) / 1.5)) *
      ease((g.z - deep + 1.4) / 1.1 + Math.max(0, g.y - 3.4)) *
      (1 - ease((g.distanceTo(r["shoulderL"]!) - far) / 0.9))
    );
  }

  touch(side: Side, goal: Vector3, k: number): void {
    this.blendArm(side, k, () => this.bend(side, goal));
  }

  wield(side: Side, tool: Vector3, at: Vector3, d: Vector3, edge: Vector3, k: number): void {
    this.blendArm(side, k, () => {
      this.bend(side, at);
      const palm = this.grip(side, d, edge);
      this.bend(side, at.clone().sub(tool.clone().applyQuaternion(palm)));
      this.clench(side, palm);
    });
  }

  steady(firm: boolean): void {
    const most = firm ? SNAP : TWITCH;
    for (const m of BOTH) {
      const now = this.rig.bones[`wrist${m}`]!.quaternion;
      const last = this.wrist[m];
      const wide = last.angleTo(now);
      if (wide > most) now.copy(last.clone().slerp(now, most / wide));
      last.copy(now);
    }
  }
}
