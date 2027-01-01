import { Euler, Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ST, stageOf, sightedAt, type Fighter } from "#/sim/index.ts";
import type { Base, Body } from "./body.ts";
import { ease, mix, settle } from "./keyframes.ts";
import { SIDE, chain, type Side } from "./leg.ts";
import type { Part, Pose } from "./pose.ts";
import type { Aim } from "./recoil.ts";

const BOTH = ["L", "R"] as const;
const DT = 1 / 60;
const SNAP = 0.24;
const SHAFT = 0.743;
const UPRIGHT = -2;
const DIPPED = 0.95;
const SWIVEL = 0.4;
const LENS = 0.8;
const TOW = { back: 0.62, drop: 0.85, side: 0.62, shot: 1.1, from: 0.5, over: 1.5, wide: 2.2 };
const TOWED = [34, 0.55] as const;
const FACED = { back: 1.7, drop: 1.05, side: 0.5 };
const WAYS = ["back", "drop", "side"] as const;
const BUCK = { waist: 0.2, chest: 0.42, head: 0.48, twist: 0.36, tossed: 0.75 };
const HORN = { up: 0.7, down: 0.6, side: 0.35 };
const Y = new Vector3(0, 1, 0);
const LINES: readonly (readonly string[])[] = [
  ["tailA", "tailB", "tailC"],
  ["hoistA", "hoistB", "hoistC"],
];
const HANG: Readonly<Record<string, readonly [number, number, number]>> = {
  tailC: [0, -3.4, -0.6],
  hoistC: [0, -1, 0],
};
const CREST = ["crestA", "crestB", "crestC", "crestD"] as const;
const FAN = new Quaternion();
const WAVE = new Quaternion();
const LEAN = new Euler();
const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

interface Tail {
  bone: string;
  rest: Vector3;
  dir: Vector3;
  v: Vector3;
  q: Quaternion;
}
interface Line {
  root: string;
  tails: Tail[];
}
interface Flag {
  a: number;
  v: number;
  tip: Vector3 | null;
  wind: Vector3;
  way: Vector3;
}

const turnOf = (body: Body, name: string): Quaternion =>
  body.rig.bones["root"]!.quaternion.clone().multiply(
    new Quaternion().setFromRotationMatrix(chain(body.rig.bones[name]!, new Matrix4())),
  );

export class Dress {
  readonly body: Body;
  t: number;
  readonly sway = { x: 0, y: 0, z: 0 };
  thud = 0;
  private pace = { x: 0, y: 0, z: 0 };
  private pull = { x: 0, y: 0, z: 0 };
  private thudV = 0;
  private horn = 0;
  private climb = 0;
  private reel = 0;
  private furl = 0;
  private readonly tow = { back: 0, drop: 0, side: 0 };
  private readonly towV = { back: 0, drop: 0, side: 0 };
  private readonly drift: Record<string, Quaternion> = {};
  private readonly lines: Line[] = [];
  private readonly flags: Partial<Record<Side, Flag>> = {};

  constructor(body: Body, seed: number) {
    this.body = body;
    this.t = seed * 1.7;
    const r = body.rest;
    for (const names of LINES) {
      const tails = names
        .filter((n) => r[n])
        .map((bone, i): Tail => {
          const rest =
            r[names[i + 1] ?? ""]?.clone() ?? new Vector3(...(HANG[bone] ?? [0, -1.7, -1.4]));
          return {
            bone,
            rest: rest.normalize(),
            dir: new Vector3(0, -1, 0),
            v: new Vector3(),
            q: new Quaternion(),
          };
        });
      if (tails.length) this.lines.push({ root: body.rig.bones[names[0]!]!.parent!.name, tails });
    }
    for (const m of BOTH)
      if (r[`flag${m}`])
        this.flags[m] = { a: 0, v: 0, tip: null, wind: new Vector3(), way: new Vector3() };
  }

  reset(): void {
    for (const k of ["x", "y", "z"] as const) this.pace[k] = this.pull[k] = this.sway[k] = 0;
    for (const k of WAYS) this.tow[k] = this.towV[k] = 0;
    for (const m of BOTH) if (this.flags[m]) this.flags[m]!.tip = null;
    for (const n in this.drift) delete this.drift[n];
  }

  stamp(v: number): void {
    this.thudV -= v;
  }

  get fall(): number {
    return -this.pace.y;
  }
  get speed(): number {
    return Math.hypot(this.pace.x, this.pace.z);
  }

  drag(vy: number, ahead: number, side: number): void {
    const { heavy } = this.body.style;
    const now = { z: ahead, x: side, y: vy };
    const w = 10.5 * heavy;
    for (const k of ["z", "x", "y"] as const) {
      this.pull[k] -= clamp(now[k] - this.pace[k], -2.4, 2.4) * 1.25;
      this.pace[k] = now[k];
      this.pull[k] += (-w * w * this.sway[k] - 2 * 0.32 * w * this.pull[k]) * DT;
      this.sway[k] = clamp(this.sway[k] + this.pull[k] * DT, -0.5, 0.5);
    }
    [this.thud, this.thudV] = settle(this.thud, this.thudV, 27 * heavy, 0.42);
    this.climb += (clamp((vy - 0.2) * 2.5, 0, 1) - this.climb) * 0.2;
    const lag = {
      back: TOW.back * ease((ahead - TOW.from) / TOW.over),
      drop: TOW.drop * this.climb,
      side: TOW.side * clamp(side / TOW.wide, -1, 1),
    };
    for (const k of WAYS) {
      const [off, v] = settle(this.tow[k] - lag[k], this.towV[k], ...TOWED);
      this.tow[k] = lag[k] + off;
      this.towV[k] = v;
    }
    this.t += DT;
  }

  ride(jolt: number, aim: Aim, arm: Record<Side, number>, twist: number): Part {
    const { x, y, z } = this.sway;
    const calm = 1 - 0.7 * Math.max(aim.R, aim.L);
    const slack = this.body.style.chassis?.slack ?? 1;
    const r = (1 - aim.R) * slack;
    const l = (1 - aim.L) * slack;
    const lean = jolt * mix(1, BUCK.tossed, aim.toss);
    return {
      py: Math.min(0, y) * 1.6,
      waistX: (z * 0.2 - y * 0.16) * calm - lean * BUCK.waist,
      chestX: (z * 0.36 - y * 0.3) * calm - lean * BUCK.chest,
      waistY: twist * BUCK.twist * 0.4,
      chestY: twist * BUCK.twist * 0.6,
      chestZ: -x * 0.36 * calm,
      waistZ: -x * 0.18 * calm,
      rx: -z * 0.8 * r,
      lx: -z * l,
      rz: (x * 0.6 + Math.max(-0.25, y) * 0.8) * r,
      lz: (-x * 0.7 + Math.max(-0.25, y)) * l,
      re: (y * 0.5 - Math.abs(z) * 0.3) * r - arm.R * 1.5 * aim.R,
      le: (y * 0.7 - Math.abs(z) * 0.35) * l - arm.L * 1.5 * aim.L,
      sailBack: -z * 0.9 + jolt * 0.8,
      sailUp: y * 1.4,
      skirt: Math.abs(z) * 0.5 + Math.max(0, y) * 0.8,
      headX: (y * 0.25 - z * 0.2) * calm + lean * BUCK.head,
    };
  }

  wear(p: Pose, f: Fighter, jolt: number, aim: Aim): void {
    const { body, t } = this;
    const { bones } = body.rig;
    const { id } = body.rig.model;
    const { x: sx, y: sy, z: sz } = this.sway;
    for (const m of BOTH) {
      const s = SIDE[m];
      const wide = clamp(p.sail + (m === "L" ? p.sailL : 0), 0, 1.35);
      const lift = clamp(wide * 0.75 + p.sailUp * 0.5, -0.05, 2);
      const back = clamp(p.sailBack, -0.08 - 0.9 * Math.max(0, lift), 1.25);
      body.set(`sail${m}`, back * 0.7, s * (-wide * 0.35), s * lift, "ZYX");
      body.set(`jib${m}`, back * 0.25, s * wide * 0.3, s * (wide * 0.75), "ZYX");
      body.set(`pack${m}`, -p.pack * 0.5, 0, 0);
    }
    const grow = (name: string, k: number): void => {
      bones[name]?.scale.setScalar(k <= 0.01 ? 0.0001 : clamp(k, 0.05, 1));
    };
    grow("blade", body.style.swap ? ease(p.blade * 1.15) : p.blade > 0.5 ? 1 : 0);
    const tilt = p.pitch + p.chestX + p.waistX;
    if (id === "bollard") {
      const { out, up } = body.bearing(aim.y, aim.p);
      const lift = clamp(-p.aimP - up * aim.body - jolt * 0.5, UPRIGHT, mix(0.7, DIPPED, aim.body));
      const side = clamp(out, -SWIVEL, SWIVEL) * aim.body;
      const wide = clamp(1 - Math.abs(p.chestY) * 2, 0, 1) * (f.action ? 0 : 0.16);
      body.set("cannonL", lift, side + wide, 0);
      body.set("cannonR", lift, side - wide, 0);
    }
    if (id === "kedge") {
      this.reel +=
        (f.action && /^kedge\.(spshot|cs|super)/.test(f.action.id) ? 0.2 : 0) + this.speed * 0.006;
      grow("short", f.mode ? 0 : 1);
      grow("long", f.mode ? 1 : 0);
      body.set("drum", this.reel, 0, 0);
      body.set("boom", clamp(-p.pitch * 0.7 - p.chestX * 0.8 + p.pack * 0.5, -0.9, 0.5), 0, 0);
    }
    if (bones["fan"]) {
      const set = f.action ? sightedAt(f.action) : Infinity;
      const read =
        set < Infinity ? ease(f.moveFrame / 3) * (1 - ease((f.moveFrame - set - 18) / 12)) : 0;
      body.set(
        "fan",
        -0.1 - p.pack * 0.16 + sz * 0.25 - jolt * 0.3 * aim.R,
        sx * 0.2 * (1 - read),
        0,
      );
      body.set(
        "index",
        0,
        0,
        mix(
          clamp(p.pack * 0.6 + sx * 0.6, -0.75, 0.75),
          1.2 * Math.cos(Math.min(1, f.moveFrame / set) * 1.5 * Math.PI),
          read,
        ),
      );
    }
    if (bones["lens"]) {
      const { drop, side } = this.tow;
      const back = this.tow.back + Math.max(0, jolt) * TOW.shot;
      body.set("yoke", -back - drop, 0, side);
      body.set(
        "lens",
        clamp(-p.pitch * 0.5 - p.chestX * 0.5 - aim.p * aim.R, -LENS, LENS) +
          sz * 0.2 +
          back * FACED.back +
          drop * FACED.drop,
        sx * 0.25 - side * FACED.side,
        t * 0.12 + jolt * 0.6,
      );
    }
    if (bones["rack"]) body.set("rack", 0.16 + sz * 0.18, 0, sx * 0.25);
    if (bones["shell"]) body.set("shell", this.furl * 0.45 + sz * 0.08 - sy * 0.08, 0, sx * 0.06);
    if (bones["stalkL"]) {
      const fold = ease(clamp(p.pack, 0, 1)) * 1.85;
      const open = 1 - fold / 1.85;
      for (const m of BOTH) {
        const s = SIDE[m];
        body.set(`stalk${m}`, fold + sz * 0.5 - sy * 0.3 + jolt * 0.3, 0, sx * 0.4);
        body.set(
          `scope${m}`,
          -fold * 0.98 - sz * 0.3,
          open * 0.55 * Math.sin(t * 0.55 + s * 1.7) * Math.sin(t * 0.23 + s),
          0,
        );
      }
    }
    if (bones["motorL"]) {
      const lift = ease(clamp(p.heat * 1.6 - 0.35, 0, 1));
      const tip = clamp(p.sailBack, -0.1, 1.25) * 0.7;
      for (const m of BOTH)
        body.set(
          `motor${m}`,
          -1.02 * lift - tip * lift + sz * 0.3,
          0,
          -SIDE[m] * clamp(p.sail * 0.75 + p.sailUp * 0.5, 0, 1.3) * 0.8 * lift,
          "ZYX",
        );
    }
    if (bones["boomL"]) {
      const drop = mix(
        mix(SHAFT, 0.36, clamp((-f.vy - 0.2) * 2.5, 0, 1)),
        mix(0.14, 1.02, this.climb),
        ease(p.heat * 1.3),
      );
      const tail = clamp(SHAFT - tilt - drop, -0.42, 0.7) + sz * 0.3 - sy * 0.12;
      const lift = clamp(p.sailUp * 0.5 - sy * 0.5, -0.35, 0.6);
      const rise =
        f.state === ST.getUp ? ease(f.stateFrame / 4) * (1 - ease((f.stateFrame - 10) / 8)) : 0;
      const sweep = clamp(p.sailBack * 0.5 + sz * 0.34 - p.sail * 0.3 + rise * 0.5, -0.5, 0.75);
      for (const m of BOTH) {
        const s = SIDE[m];
        body.set(`tail${m}`, clamp(tail, -0.5, 0.8), -sx * 0.4, 0);
        body.set(`boom${m}`, 0, s * sweep, s * lift + sx * 0.3, "ZYX");
      }
    }
    if (bones["crestA"]) {
      const open = clamp(
        0.06 + ease(clamp(p.sail - 0.2, 0, 1)) * 0.34 + (f.burstLeft > 0 ? 0.2 : 0) + sz * 0.16,
        0,
        0.8,
      );
      for (const n of CREST) {
        const { turn } = body.rig.model.craft!.pose[n]!;
        bones[n]!.quaternion.identity().slerp(FAN.fromArray(turn!), open);
      }
    }
    const { shut } = body.rig.model;
    if (shut) this.furl = mix(this.furl, ease(clamp(p.pack, 0, 1)), 0.24);
    for (const n in shut) {
      WAVE.setFromEuler(LEAN.set(sz * 0.24 - sy * 0.18, 0, sx * 0.18));
      bones[n]!.quaternion.identity().slerp(FAN.fromArray(shut[n]!), this.furl).premultiply(WAVE);
    }
    if (bones["bugle"]) {
      this.horn = mix(
        this.horn,
        +(f.meleeKey ? !!stageOf(f)?.spawns?.length : f.action?.move === "stop"),
        0.12,
      );
      const { out, up } = body.bearing(aim.y, aim.p);
      const lift = clamp(mix(-tilt * 0.7, -up, this.horn), -HORN.up, HORN.down);
      body.set("bugle", lift - jolt * 0.5, clamp(out, -HORN.side, HORN.side) * this.horn, 0);
      body.set("piper", lift * 0.5 + sz * 0.1, 0, sx * 0.1);
      const blare = Math.min(1, Math.abs(jolt) * 3) * Math.sin(t * 150) * 0.08;
      bones["bugle"]!.scale.setScalar(1 + blare);
      bones["piper"]!.scale.setScalar(1 - blare);
    }
  }

  trail(at: Base, v: { x: number; y: number; z: number }): void {
    const turn = new Quaternion().setFromAxisAngle(Y, at.yaw);
    const { bones, model } = this.body.rig;
    for (const n in model.shut) {
      const parent = new Quaternion().setFromRotationMatrix(
        chain(bones[n]!.parent as Bone, new Matrix4()),
      );
      const want = parent.clone().multiply(bones[n]!.quaternion);
      const now = (this.drift[n] ??= want.clone());
      now.slerp(want, Math.max(0.3, 1 - 0.22 / Math.max(0.001, now.angleTo(want))));
      bones[n]!.quaternion.copy(parent.invert().multiply(now));
    }
    for (const { root, tails } of this.lines) {
      const parent = turn.clone().multiply(turnOf(this.body, root));
      tails.forEach((s, i) => {
        const rest = s.rest.clone().applyQuaternion(parent);
        const wave = Math.sin(this.t * 5.4 - i * 0.9) * (0.05 + 0.04 * i);
        const upturned = clamp(rest.y + 0.1, 0, 1);
        const want = rest
          .clone()
          .multiplyScalar(0.5 - 0.42 * upturned)
          .add(
            new Vector3(
              -v.x * 0.55 + wave * Math.cos(at.yaw),
              -0.62 - v.y * 0.55,
              -v.z * 0.55 - wave * Math.sin(at.yaw),
            ),
          )
          .normalize();
        const w = 13 - i * 2;
        s.v
          .addScaledVector(want.sub(s.dir), w * w * DT)
          .multiplyScalar(Math.exp(-1.6 * w * DT))
          .clampLength(0, 13);
        const dir = s.dir.clone().addScaledVector(s.v, DT).normalize();
        const wide = rest.angleTo(dir);
        const most = (i ? 0.95 : 0.75) + 0.8 * upturned;
        if (wide > most) dir.lerp(rest, 1 - most / wide).normalize();
        const q = new Quaternion().setFromUnitVectors(
          s.rest,
          dir.clone().applyQuaternion(parent.clone().invert()),
        );
        const turned = s.q.angleTo(q);
        if (turned > SNAP) q.copy(s.q.clone().slerp(q, SNAP / turned));
        s.q.copy(q);
        this.body.rig.bones[s.bone]!.quaternion.copy(q);
        parent.multiply(q);
        dir.copy(s.rest).applyQuaternion(parent);
        s.v.copy(dir).sub(s.dir).divideScalar(DT);
        s.dir.copy(dir);
      });
    }
    for (const m of BOTH) {
      const flag = this.flags[m];
      if (!flag) continue;
      const pole = this.body.rig.bones[m === "R" ? "blade" : "pole"]!;
      const world = turn.clone().multiply(turnOf(this.body, pole.name));
      const tip = new Vector3(0, 0, 6)
        .applyMatrix4(chain(pole, new Matrix4()))
        .applyQuaternion(this.body.rig.bones["root"]!.quaternion)
        .applyQuaternion(turn)
        .add(new Vector3(at.x, at.y, at.z));
      flag.wind.lerp(
        tip
          .clone()
          .sub(flag.tip ?? tip)
          .multiplyScalar(-1.2)
          .add(new Vector3(0.05, -0.5, 0.03)),
        0.4,
      );
      flag.tip = tip;
      const inv = world.clone().invert();
      const wind = flag.wind.clone().applyQuaternion(inv);
      const way = flag.way.applyQuaternion(inv);
      const off = m === "R" ? Math.PI / 2 : -Math.PI / 2;
      const now = Math.hypot(way.x, way.y) > 0.2 ? Math.atan2(way.y, way.x) - off : flag.a;
      const k = clamp(Math.hypot(wind.x, wind.y) / 0.5, 0.1, 2.4);
      flag.v +=
        (-wrap(now - Math.atan2(wind.y, wind.x) + off) * 60 * k - flag.v * 10 * Math.sqrt(k)) * DT;
      flag.a = wrap(now + clamp(flag.v * DT, -0.3, 0.3));
      flag.way.set(Math.cos(flag.a + off), Math.sin(flag.a + off), 0).applyQuaternion(world);
      this.body.set(
        `flag${m}`,
        0,
        0,
        flag.a + 0.1 * Math.sin(this.t * 7 + SIDE[m]) + 0.05 * Math.sin(this.t * 13.1),
      );
    }
  }
}
