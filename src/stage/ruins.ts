import { Matrix4, Quaternion, Vector3, type Vector4 } from "three/webgpu";
import { groundAt, type SimEvent, type World } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Breakable, Chunk, Upright } from "./brittle.ts";
import { dice } from "./dice.ts";
import type { Poses } from "./poses.ts";

interface Temper {
  gap: number;
  slip: number;
  bend: number;
  crest: readonly [number, number];
  crush: boolean;
}

const TEMPERS: Record<Breakable, Temper> = {
  saltstack: { gap: 0.055, slip: 0.45, bend: 0.01, crest: [0.8, 1.9], crush: false },
  windpump: { gap: 0, slip: 0.3, bend: 0.07, crest: [0.4, 1.2], crush: true },
  salthouse: { gap: 0, slip: 0.8, bend: 0.03, crest: [0.3, 1.1], crush: true },
  container: { gap: 0.015, slip: 1.1, bend: 0.012, crest: [0.6, 1.5], crush: true },
  scaffold: { gap: 0, slip: 0.6, bend: 0.08, crest: [0.4, 1.2], crush: true },
  floodlight: { gap: 0, slip: 0.25, bend: 0.09, crest: [0.5, 1.3], crush: true },
  rib: { gap: 0.03, slip: 0.45, bend: 0.03, crest: [0.9, 1.9], crush: false },
  reef: { gap: 0.04, slip: 0.45, bend: 0.015, crest: [0.7, 1.8], crush: false },
  coral: { gap: 0.03, slip: 0.3, bend: 0.05, crest: [0.5, 1.3], crush: false },
};

const G = 0.022;
const BREEZE = 0.035;
const UP = new Vector3(0, 1, 0);
const DRAG = 0.996;
const SETTLED = 52;
const AT_MOST = 400;
const { rnd, span, reseed } = dice(17);

const [M, N, Q, P, U, V] = [
  new Matrix4(),
  new Matrix4(),
  new Quaternion(),
  new Vector3(),
  new Vector3(),
  new Vector3(),
];

export interface Thud {
  host: number;
  at: Vector3;
  along: Vector3;
  size: number;
  speed: number;
  down: number;
}
interface Blow {
  at: Vector3;
  power: number;
  crash: boolean;
}

class Body {
  readonly i: number;
  readonly chunk: Chunk;
  private readonly temper: Temper;
  readonly at: Vector3;
  readonly was: Vector3;
  readonly turn = new Quaternion();
  readonly spun = new Quaternion();
  readonly v = new Vector3();
  readonly spin = new Vector3();
  readonly girth: number;
  private readonly axes: readonly { way: Vector3; half: number }[];
  private readonly crest: number;
  private flat = 1;
  private lain = 1;
  private side = -1;
  private down = 0;
  loose = false;
  rest = false;

  constructor(i: number, chunk: Chunk, temper: Temper) {
    this.i = i;
    this.chunk = chunk;
    this.temper = temper;
    const { at, half, yaw } = chunk;
    this.at = new Vector3(...at);
    this.was = this.at.clone();
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    this.axes = [new Vector3(c, 0, -s), new Vector3(0, 1, 0), new Vector3(s, 0, c)].map(
      (way, k) => ({ way, half: half[k]! }),
    );
    this.girth = Math.cbrt(half[0] * half[1] * half[2]);
    this.crest = span(...temper.crest);
  }

  get along(): Vector3 {
    const { way, half } = this.axes.reduce((a, b) => (b.half > a.half ? b : a));
    return way.clone().applyQuaternion(this.turn).multiplyScalar(half);
  }

  private get under(): number {
    return this.axes.reduce(
      (sum, { way, half }) => sum + Math.abs(U.copy(way).applyQuaternion(this.turn).y) * half,
      0,
    );
  }

  private lay(): void {
    if (this.side < 0)
      this.side = this.axes.reduce((best, { way, half }, k) => {
        const ease = (q: { way: Vector3; half: number }): number =>
          q.half / (0.3 + Math.abs(U.copy(q.way).applyQuaternion(this.turn).y));
        return half && ease({ way, half }) < ease(this.axes[best]!) ? k : best;
      }, 0);
    U.copy(this.axes[this.side]!.way).applyQuaternion(this.turn);
    V.set(0, Math.sign(U.y) || 1, 0);
    this.turn
      .premultiply(
        Q.setFromUnitVectors(U, V).slerp(
          new Quaternion(),
          1 - Math.min(0.2, 0.03 + this.down * 0.012),
        ),
      )
      .normalize();
  }

  tick(stage: Stage): number {
    if (!this.loose) return 0;
    this.was.copy(this.at);
    this.spun.copy(this.turn);
    this.lain = this.flat;
    if (this.rest) return 0;
    const speed = -this.v.y;
    this.v.multiplyScalar(DRAG);
    this.v.y -= G;
    this.at.add(this.v);
    const rate = this.spin.length();
    if (rate > 1e-5)
      this.turn
        .premultiply(Q.setFromAxisAngle(U.copy(this.spin).divideScalar(rate), rate))
        .normalize();
    const floor = groundAt(stage, this.at.x, this.at.z, this.at.y + 1);
    const under = this.under * this.flat;
    if (!this.down && this.at.y - under > floor) return 0;
    const met = !this.down;
    this.down++;
    this.v.set(this.v.x * 0.8, 0, this.v.z * 0.8);
    this.spin.multiplyScalar(0.7);
    this.lay();
    const tall = this.under;
    const pull = Math.min(0.15, 0.03 + this.down * 0.01);
    if (this.temper.crush) this.flat += (Math.min(1, this.crest / (2 * tall)) - this.flat) * 0.2;
    const goal = floor + (this.temper.crush ? tall * this.flat : Math.min(tall, this.crest - tall));
    this.at.y = met ? Math.max(this.at.y, floor) : this.at.y + (goal - this.at.y) * pull;
    if (this.down > SETTLED) this.rest = true;
    return met ? Math.max(0.05, speed) : 0;
  }

  pose(alpha: number): Matrix4 {
    const flat = this.lain + (this.flat - this.lain) * alpha;
    const wide = 1 + (1 - flat) * 0.12;
    Q.slerpQuaternions(this.spun, this.turn, alpha);
    P.lerpVectors(this.was, this.at, alpha);
    M.compose(P, Q, U.set(1, 1, 1));
    if (flat < 1)
      M.premultiply(
        N.makeTranslation(P.x, P.y, P.z)
          .multiply(new Matrix4().makeScale(wide, flat, wide))
          .multiply(new Matrix4().makeTranslation(-P.x, -P.y, -P.z)),
      );
    const [x, y, z] = this.chunk.at;
    return M.multiply(N.makeTranslation(-x, -y, -z));
  }
}

class Topple {
  private readonly bodies: readonly Body[];
  private readonly pivot: Vector3;
  private readonly axis: Vector3;
  private readonly long: number;
  private wait: number;
  private readonly until: number;
  private readonly gives: number;
  private angle = 0;
  private sag = 0;
  private rate: number;
  private readonly from: Vector3[];
  private readonly turned = new Quaternion();
  over = false;

  constructor(
    bodies: readonly Body[],
    pivot: Vector3,
    axis: Vector3,
    long: number,
    push: number,
    wait: number,
    until: number,
    gives: number,
  ) {
    this.bodies = bodies;
    this.pivot = pivot;
    this.axis = axis;
    this.long = long;
    this.wait = wait;
    this.until = until;
    this.gives = gives;
    this.rate = push;
    this.from = bodies.map((b) => b.at.clone().sub(pivot));
  }

  tick(stage: Stage): void {
    if (this.wait-- > 0) return;
    this.rate += ((1.5 * G) / this.long) * Math.sin(this.angle + 0.03);
    this.angle += this.rate;
    if (this.wait < -this.gives) this.sag += G * 0.7;
    this.pivot.y -= this.sag;
    this.turned.setFromAxisAngle(this.axis, this.angle);
    let meets = false;
    this.bodies.forEach((b, k) => {
      b.was.copy(b.at);
      b.spun.copy(b.turn);
      b.at.copy(this.from[k]!).applyQuaternion(this.turned).add(this.pivot);
      b.turn.copy(this.turned);
      meets ||= b.at.y < groundAt(stage, b.at.x, b.at.z, b.at.y + 1) + b.girth * 0.8;
    });
    if (this.angle > this.until || (meets && this.angle > 0.2)) this.release();
  }

  private release(): void {
    this.over = true;
    for (const b of this.bodies) {
      b.v.copy(b.at).sub(b.was);
      b.v.add(P.set(span(-0.05, 0.05), span(-0.02, 0.03), span(-0.05, 0.05)));
      b.spin
        .copy(this.axis)
        .multiplyScalar(this.rate)
        .add(
          P.set(span(-0.02, 0.02), span(-0.02, 0.02), span(-0.02, 0.02)).divideScalar(
            Math.max(0.6, b.girth * 0.4),
          ),
        );
      b.loose = true;
    }
  }
}

const aside = (way: Vector3, turn: number): Vector3 => way.clone().applyAxisAngle(UP, turn);

class Ruin {
  readonly host: number;
  private readonly first: number;
  private readonly chunks: readonly Chunk[];
  private readonly poses: Poses;
  private readonly state: Vector4;
  share = 1;
  readonly thuds: Thud[] = [];
  private bodies: Body[] = [];
  private topples: Topple[] = [];
  private blow: Blow | null = null;
  private readonly lean = new Vector3();
  private readonly swung = new Vector3();
  private readonly swing = new Vector3();
  private readonly aims = new Vector3();
  private readonly shifts: Vector3[];
  private readonly foot: Vector3;
  private readonly high: number;
  private readonly wide: number;
  private stirred = false;
  private lain = 0;
  private angle = 0;
  private readonly wheel: number;
  private readonly mass: number;
  private readonly temper: Temper;

  constructor(
    host: number,
    first: number,
    chunks: readonly Chunk[],
    solid: Upright,
    poses: Poses,
    state: Vector4,
  ) {
    this.host = host;
    this.first = first;
    this.chunks = chunks;
    this.poses = poses;
    this.state = state;
    this.temper = TEMPERS[solid.tag];
    this.foot = new Vector3(solid.x, solid.y0, solid.z);
    this.high = solid.y1 - solid.y0;
    this.wide = Math.max(...chunks.map((c) => Math.hypot(c.at[0] - solid.x, c.at[2] - solid.z)));
    this.shifts = chunks.map(() => new Vector3());
    this.mass = chunks.reduce((sum, { half: [a, b, c] }) => sum + a * b * c, 0);
    this.wheel = chunks.findIndex((c) => c.turns);
  }

  get falls(): boolean {
    return this.bodies.some((b) => !b.rest);
  }

  get lies(): boolean {
    return this.bodies.length > 0;
  }

  struck(e: SimEvent): void {
    this.blow = { at: new Vector3(e.x, e.y, e.z), power: e.v, crash: e.s === "" };
    this.state.z = Math.max(this.state.z, Math.min(0.5, 0.12 + e.v / 300));
    if (e.t !== "chip" || this.lies) return;
    const way = this.way(this.blow);
    const k = Math.min(1, e.v / 90);
    const { slip } = this.temper;
    this.chunks.forEach((c, i) => {
      const near = Math.max(
        0,
        1 - Math.hypot(c.at[0] - e.x, c.at[1] - e.y, c.at[2] - e.z) / (this.wide + 5),
      );
      this.shifts[i]!.addScaledVector(way, near * k * slip * 0.7)
        .add(P.set(rnd() - 0.5, rnd() - 0.6, rnd() - 0.5).multiplyScalar(near * k * slip * 0.7))
        .clampLength(0, slip);
    });
    const reach = Math.max(0.2, (e.y - this.foot.y) / this.high);
    this.swing.addScaledVector(way, this.temper.bend * reach * (0.4 + k));
    this.aims
      .addScaledVector(way, this.temper.bend * reach * k * 0.6)
      .clampLength(0, this.temper.bend * 5);
    this.stirred = true;
  }

  private way({ at }: Blow): Vector3 {
    const d = new Vector3(this.foot.x - at.x, 0, this.foot.z - at.z);
    return d.lengthSq() > 0.01 ? d.normalize() : aside(d.set(0, 0, 1), this.host * 2.4);
  }

  tick(share: number, stage: Stage): boolean {
    this.thuds.length = 0;
    this.state.z = this.state.z < 0.02 ? 0 : this.state.z * 0.78;
    const mended = share > this.share;
    this.share = share;
    this.angle += BREEZE;
    if (mended) return this.mend();
    if (share <= 0 && !this.lies) {
      this.collapse();
      return true;
    }
    if (this.falls) {
      for (const b of this.bodies) {
        const speed = b.tick(stage);
        if (speed > 0)
          this.thuds.push({
            host: this.host,
            at: b.at,
            along: b.along,
            size: b.girth,
            speed,
            down: (this.lain += b.girth ** 3 / this.mass),
          });
      }
      for (const t of this.topples) if (!t.over) t.tick(stage);
      return !this.falls && this.settle();
    }
    if (this.stirred) this.sway();
    return false;
  }

  private sway(): void {
    this.swung.copy(this.lean);
    this.swing.addScaledVector(P.copy(this.aims).sub(this.lean), 0.09).multiplyScalar(0.88);
    this.lean.add(this.swing);
    if (this.swing.length() + this.lean.distanceTo(this.aims) < 1e-5) this.stirred = false;
  }

  private settle(): true {
    this.chunks.forEach((_, i) => this.poses.loosen(this.first + i, false));
    return true;
  }

  private mend(): boolean {
    const fallen = this.lies;
    this.bodies = [];
    this.topples = [];
    this.blow = null;
    for (const v of [this.lean, this.swung, this.swing, this.aims, ...this.shifts]) v.set(0, 0, 0);
    this.state.w = 0;
    this.chunks.forEach((_, i) => this.poses.loosen(this.first + i, false));
    this.stirred = true;
    return fallen;
  }

  private collapse(): void {
    reseed(this.host * 977 + 5);
    const { foot, high, temper } = this;
    const blow = this.blow ?? {
      at: P.copy(foot)
        .add(aside(new Vector3(0, high * 0.4, -this.wide), this.host * 2.4))
        .clone(),
      power: 60,
      crash: false,
    };
    const way = this.way(blow);
    const strong = Math.min(1, blow.power / 200);
    this.state.w = 1;
    this.stirred = false;
    this.lain = 0;
    this.bodies = this.chunks.map((c, i) => new Body(this.first + i, c, temper));
    this.chunks.forEach((_, i) => this.poses.loosen(this.first + i, true));
    const stems = Map.groupBy(this.bodies, (b) => b.chunk.stem);
    for (const all of stems.values()) {
      const axis = all
        .reduce((sum, b) => sum.add(b.at), new Vector3())
        .divideScalar(all.length)
        .setY(foot.y);
      const out = axis.clone().sub(foot).divideScalar(this.wide);
      const [low, top] = [
        Math.min(...all.map((b) => b.at.y - b.chunk.half[1])),
        Math.max(...all.map((b) => b.at.y + b.chunk.half[1])),
      ];
      const split =
        Math.min(Math.max(blow.at.y, low + (top - low) * 0.12), low + (top - low) * 0.6) +
        span(-0.08, 0.08) * high;
      const [upper, lower] = [
        all.filter((b) => b.at.y > split),
        all.filter((b) => b.at.y <= split),
      ];
      const girth = Math.max(...all.map((b) => Math.min(b.chunk.half[0], b.chunk.half[2])));
      const over = (
        list: Body[],
        base: number,
        toward: Vector3,
        push: number,
        wait: number,
        until: number,
        gives: number,
      ): void => {
        if (!list.length) return;
        toward.setY(0).normalize();
        const pivot = axis
          .clone()
          .addScaledVector(toward, girth * 0.8)
          .setY(base);
        const long = Math.max(4, Math.max(...list.map((b) => b.at.y + b.chunk.half[1])) - base);
        this.topples.push(
          new Topple(
            list,
            pivot,
            new Vector3(toward.z, 0, -toward.x),
            long,
            push,
            wait,
            until,
            gives,
          ),
        );
      };
      over(
        upper,
        lower.length ? split : low,
        aside(way, span(-0.4, 0.4)).addScaledVector(out, 0.5),
        0.015 + strong * 0.017 + rnd() * 0.005,
        rnd() * 4,
        span(0.42, 0.7),
        lower.length ? 4 + rnd() * 6 : 99,
      );
      over(
        lower,
        low + 1,
        aside(way, span(-0.7, 0.7)).multiplyScalar(0.6).add(out.clone().multiplyScalar(1.4)),
        0.02 + rnd() * 0.012,
        5 + rnd() * 9,
        span(0.8, 1.2),
        99,
      );
    }
  }

  finish(stage: Stage): void {
    for (let t = 0; t < AT_MOST && this.falls; t++) this.tick(0, stage);
    this.thuds.length = 0;
  }

  place(alpha: number): void {
    if (this.lies) for (const b of this.bodies) this.poses.lay(b.i, b.pose(alpha));
    else this.stand(alpha);
  }

  whirl(alpha: number): void {
    if (this.wheel >= 0 && !this.lies) this.set(this.wheel, this.bent(alpha), alpha);
  }

  private bent(alpha: number): Matrix4 {
    const { foot } = this;
    U.lerpVectors(this.swung, this.lean, alpha);
    const angle = U.length();
    const m = new Matrix4();
    return angle > 1e-6
      ? m
          .makeTranslation(foot.x, foot.y, foot.z)
          .multiply(N.makeRotationAxis(V.set(U.z, 0, -U.x).divideScalar(angle), angle))
          .multiply(N.makeTranslation(-foot.x, -foot.y, -foot.z))
      : m;
  }

  private set(i: number, bent: Matrix4, alpha: number): void {
    const {
      at: [x, y, z],
      turns,
    } = this.chunks[i]!;
    const [shift, open] = [this.shifts[i]!, 1 - this.temper.gap * (1 - this.share) ** 1.3];
    M.makeTranslation(x + shift.x, y + shift.y, z + shift.z).multiply(
      N.makeScale(open, open, open),
    );
    if (turns) M.multiply(N.makeRotationAxis(V.set(...turns), this.angle + alpha * BREEZE));
    this.poses.lay(this.first + i, M.multiply(N.makeTranslation(-x, -y, -z)).premultiply(bent));
  }

  private stand(alpha: number): void {
    const bent = this.bent(alpha);
    for (let i = 0; i < this.chunks.length; i++) this.set(i, bent, alpha);
  }

  get moving(): boolean {
    return this.falls || this.stirred;
  }
}

export class Ruins {
  private readonly changed: (falling: readonly number[], fallen: readonly number[]) => void;
  readonly thuds: Thud[] = [];
  private readonly all: Ruin[];
  private readonly drawn = new Set<Ruin>();
  private fresh = true;

  constructor(
    field: Stage,
    chunks: readonly Chunk[],
    poses: Poses,
    states: readonly Vector4[],
    changed: (falling: readonly number[], fallen: readonly number[]) => void,
  ) {
    this.changed = changed;
    const starts = new Map<number, number>();
    chunks.forEach((c, i) => starts.has(c.host) || starts.set(c.host, i));
    this.all = [...starts].map(
      ([host, first]) =>
        new Ruin(
          host,
          first,
          chunks.filter((c) => c.host === host),
          field.solids[host - 1] as Upright,
          poses,
          states[host]!,
        ),
    );
  }

  tick({ walls, stage, events }: Pick<World, "walls" | "stage" | "events">): void {
    this.thuds.length = 0;
    for (const e of events)
      if (e.t === "chip" || e.t === "crumble") this.all.find((r) => r.host === e.a + 1)?.struck(e);
    let changed = false;
    for (const r of this.all) {
      const share = walls[r.host - 1] ?? 1;
      if (share !== r.share || r.moving) this.drawn.add(r);
      if (r.tick(share, stage)) changed = true;
      if (this.fresh && r.lies) r.finish(stage);
      this.thuds.push(...r.thuds);
    }
    this.fresh = false;
    if (changed)
      this.changed(
        ...(([(r) => r.falls, (r) => r.lies] as ((r: Ruin) => boolean)[]).map((is) =>
          this.all.filter(is).map((r) => r.host),
        ) as [number[], number[]]),
      );
  }

  frame(alpha: number): void {
    for (const r of this.all) r.whirl(alpha);
    for (const r of this.drawn) {
      r.place(alpha);
      if (!r.moving) this.drawn.delete(r);
    }
  }
}
