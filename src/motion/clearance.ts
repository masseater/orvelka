import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { CELL, CLUMP, DENT, VEIL, shellsOf, type MechModel, type Shell } from "#/mech/index.ts";

function sample(s: Shell, x: number, y: number, z: number, out: Vector3): number {
  const [nx, ny, nz] = s.size;
  const gx = (x - s.lo.x) / CELL;
  const gy = (y - s.lo.y) / CELL;
  const gz = (z - s.lo.z) / CELL;
  if (gx < 0 || gy < 0 || gz < 0 || gx >= nx - 1 || gy >= ny - 1 || gz >= nz - 1) return 1;
  const i = Math.floor(gx),
    j = Math.floor(gy),
    k = Math.floor(gz);
  const u = gx - i,
    v = gy - j,
    w = gz - k;
  const o = i + nx * (j + ny * k);
  const d = s.sd;
  const a = nx,
    b = nx * ny;
  const c000 = d[o]!,
    c100 = d[o + 1]!,
    c010 = d[o + a]!,
    c110 = d[o + a + 1]!;
  const c001 = d[o + b]!,
    c101 = d[o + b + 1]!,
    c011 = d[o + a + b]!,
    c111 = d[o + a + b + 1]!;
  const y0 = (c000 * (1 - u) + c100 * u) * (1 - v) + (c010 * (1 - u) + c110 * u) * v;
  const y1 = (c001 * (1 - u) + c101 * u) * (1 - v) + (c011 * (1 - u) + c111 * u) * v;
  out.set(
    ((c100 - c000) * (1 - v) + (c110 - c010) * v) * (1 - w) +
      ((c101 - c001) * (1 - v) + (c111 - c011) * v) * w,
    ((c010 - c000) * (1 - u) + (c110 - c100) * u) * (1 - w) +
      ((c011 - c001) * (1 - u) + (c111 - c101) * u) * w,
    y1 - y0,
  );
  return y0 * (1 - w) + y1 * w;
}

export interface Rule {
  move: string;
  by: "turn" | "slide" | "lift";
  with: readonly string[];
  from: readonly string[];
  limit: number;
}

const both = (make: (n: "L" | "R") => Rule[]): Rule[] => [...make("L"), ...make("R")];

const CORE = ["chest", "waist", "pelvis", "head"] as const;
const BOBS = ["bobA", "bobB", "bobC", "bobD"] as const;

export const RULES: readonly Rule[] = [
  { move: "chest", by: "turn", with: ["chest"], from: ["pelvis"], limit: 0.4 },
  { move: "head", by: "turn", with: ["head"], from: ["chest", "bow"], limit: 0.7 },
  { move: "head", by: "lift", with: ["head"], from: ["chest"], limit: 1 },
  ...both((n) => [
    { move: `pack${n}`, by: "turn", with: [`pack${n}`], from: ["chest", "head"], limit: 0.4 },
    {
      move: `shoulder${n}`,
      by: "turn",
      with: [`shoulder${n}`, `elbow${n}`, `float${n}`, ...(n === "R" ? ["slide"] : [])],
      from: [
        ...CORE,
        "hipL",
        "hipR",
        "skirtFL",
        "skirtFR",
        `skirtS${n}`,
        "kneeL",
        "kneeR",
        `crane${n}`,
        ...(n === "L" ? ["bow"] : []),
      ],
      limit: 1.4,
    },
    {
      move: `elbow${n}`,
      by: "turn",
      with: [`elbow${n}`],
      from: [`shoulder${n}`, `crane${n}`, "chest", "head", ...(n === "L" ? ["bow"] : [])],
      limit: 1.4,
    },
  ]),
  {
    move: "wristR",
    by: "turn",
    with: ["blade", "gun"],
    from: [
      ...CORE,
      "hipL",
      "hipR",
      "kneeL",
      "kneeR",
      "skirtFL",
      "skirtFR",
      "skirtSL",
      "skirtSR",
      "elbowL",
      "shoulderR",
      "pauldronR",
      "bow",
      "sailL",
      "sailR",
      "ankleL",
      "ankleR",
      "bugle",
      "piper",
      "rack",
      "fan",
      "lens",
      "shell",
    ],
    limit: 1.6,
  },
  { move: "wristR", by: "turn", with: ["blade", "gun"], from: ["elbowR"], limit: 1.5 },
  {
    move: "wristL",
    by: "turn",
    with: ["gunL"],
    from: [
      ...CORE,
      "hipL",
      "hipR",
      "kneeL",
      "kneeR",
      "skirtFL",
      "skirtFR",
      "elbowR",
      "shoulderL",
      "pauldronL",
      "ankleL",
      "ankleR",
      "pumpL",
      "pumpR",
    ],
    limit: 1.6,
  },
  { move: "wristL", by: "turn", with: ["gunL"], from: ["elbowL"], limit: 1.5 },
  {
    move: "elbowR",
    by: "turn",
    with: ["slide"],
    from: [
      ...CORE,
      "hipL",
      "hipR",
      "kneeL",
      "kneeR",
      "ankleL",
      "ankleR",
      "skirtFL",
      "skirtFR",
      "skirtSL",
      "skirtSR",
      "elbowL",
      "pauldronR",
      "lens",
    ],
    limit: 1.6,
  },
  ...both((n) => [
    {
      move: `pauldron${n}`,
      by: "turn",
      with: [`pauldron${n}`, ...(n === "L" ? ["bow"] : [])],
      from: [
        "head",
        "chest",
        "shell",
        `shoulder${n}`,
        `elbow${n}`,
        `crane${n}`,
        ...(n === "R" ? ["blade", "gun", "slide"] : ["hipL", "kneeL", "skirtSL"]),
      ],
      limit: 0.5,
    },
    {
      move: `pauldron${n}`,
      by: "slide",
      with: [`pauldron${n}`, ...(n === "L" ? ["bow"] : [])],
      from: [
        `shoulder${n}`,
        `elbow${n}`,
        `float${n}`,
        `crane${n}`,
        `cannon${n}`,
        `davit${n}`,
        "head",
        "chest",
        "shell",
        `pack${n}`,
        ...(n === "R" ? ["blade", "gun", "slide", "bugle"] : ["hipL", "kneeL", "skirtSL", "piper"]),
      ],
      limit: 2,
    },
    {
      move: `sail${n}`,
      by: "turn",
      with: [`sail${n}`, `jib${n}`, `motor${n}`],
      from: ["head", "chest", `pauldron${n}`, `shoulder${n}`, `elbow${n}`, `hip${n}`, `knee${n}`],
      limit: 0.85,
    },
    {
      move: `gaiter${n}`,
      by: "lift",
      with: [`gaiter${n}`],
      from: [`ankle${n}`, `toe${n}`],
      limit: 0.9,
    },
    {
      move: `toe${n}`,
      by: "turn",
      with: [`toe${n}`],
      from: [`knee${n}`, `gaiter${n}`],
      limit: 0.7,
    },
    { move: `jib${n}`, by: "turn", with: [`jib${n}`], from: [`sail${n}`], limit: 0.3 },
    { move: `jib${n}`, by: "slide", with: [`jib${n}`], from: [`sail${n}`], limit: 0.6 },
    {
      move: `skirtF${n}`,
      by: "turn",
      with: [`skirtF${n}`],
      from: [`hip${n}`, "chest", "waist", "pelvis", `elbow${n}`],
      limit: 0.7,
    },
    {
      move: `skirtF${n}`,
      by: "slide",
      with: [`skirtF${n}`],
      from: [`hip${n}`, "chest", "waist", "pelvis"],
      limit: 1.4,
    },
    {
      move: `skirtS${n}`,
      by: "turn",
      with: [`skirtS${n}`],
      from: [`hip${n}`, `knee${n}`, "chest"],
      limit: 0.7,
    },
    {
      move: `skirtS${n}`,
      by: "slide",
      with: [`skirtS${n}`],
      from: [`hip${n}`, `knee${n}`, "chest"],
      limit: 0.9,
    },
  ]),
  ...both((n) => [
    {
      move: `float${n}`,
      by: "turn",
      with: [`float${n}`],
      from: [
        ...CORE,
        "hipL",
        "hipR",
        "kneeL",
        "kneeR",
        "ankleL",
        "ankleR",
        "skirtFL",
        "skirtFR",
        `shoulder${n}`,
        `pauldron${n}`,
        `boom${n}`,
        ...(n === "L" ? ["floatR"] : []),
      ],
      limit: 1,
    },
    {
      move: `float${n}`,
      by: "slide",
      with: [`float${n}`],
      from: [`shoulder${n}`, `pauldron${n}`, `elbow${n}`],
      limit: 0.5,
    },
    {
      move: `boom${n}`,
      by: "turn",
      with: [`boom${n}`],
      from: ["head", "chest", `pauldron${n}`, `shoulder${n}`, `elbow${n}`, `float${n}`],
      limit: 1.1,
    },
    {
      move: `scuteC${n}`,
      by: "turn",
      with: [`scuteC${n}`],
      from: [`hip${n}`, `knee${n}`, `ankle${n}`],
      limit: 0.7,
    },
    {
      move: `tail${n}`,
      by: "turn",
      with: [`tail${n}`, `screw${n}`],
      from: [
        "chest",
        "pelvis",
        `hip${n}`,
        `knee${n}`,
        `ankle${n}`,
        `elbow${n}`,
        `float${n}`,
        "skirtB",
      ],
      limit: 0.8,
    },
  ]),
  {
    move: "yoke",
    by: "turn",
    with: ["lens"],
    from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"],
    limit: 0.5,
  },
  {
    move: "fan",
    by: "turn",
    with: ["fan", "index"],
    from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"],
    limit: 0.4,
  },
  {
    move: "rack",
    by: "turn",
    with: ["rack"],
    from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "hipL", "hipR"],
    limit: 0.6,
  },
  {
    move: "shell",
    by: "turn",
    with: ["shell"],
    from: ["chest", "head", "pauldronL", "pauldronR", "shoulderL", "shoulderR"],
    limit: 0.5,
  },
  {
    move: "bugle",
    by: "turn",
    with: ["bugle"],
    from: ["chest", "head", "pauldronR", "shoulderR", "elbowR"],
    limit: 0.7,
  },
  {
    move: "piper",
    by: "turn",
    with: ["piper"],
    from: ["chest", "head", "pauldronL", "shoulderL", "elbowL", "bugle"],
    limit: 0.7,
  },
  { move: "piper", by: "slide", with: ["piper"], from: ["pauldronL", "chest", "head"], limit: 1.4 },
  { move: "tailA", by: "turn", with: ["tailA", "tailB"], from: ["head", "chest"], limit: 1.35 },
  { move: "tailB", by: "turn", with: ["tailB"], from: ["chest"], limit: 1.35 },
  {
    move: "tailC",
    by: "turn",
    with: ["tailC"],
    from: ["chest", "pelvis", "hipL", "hipR"],
    limit: 1,
  },
  {
    move: "hoistA",
    by: "turn",
    with: ["hoistA", "hoistB", "hoistC"],
    from: ["chest", "pauldronL", "shoulderL", "elbowL", "skirtSL"],
    limit: 0.8,
  },
  {
    move: "hoistB",
    by: "turn",
    with: ["hoistB", "hoistC"],
    from: ["elbowL", "skirtSL", "hipL", "kneeL"],
    limit: 0.9,
  },
  {
    move: "skirtB",
    by: "turn",
    with: ["skirtB"],
    from: ["hipL", "hipR", "kneeL", "kneeR", "chest"],
    limit: 0.8,
  },
  ...BOBS.map((n): Rule => ({
    move: n,
    by: "turn",
    with: [n],
    from: [
      "pelvis",
      "hipL",
      "hipR",
      "kneeL",
      "kneeR",
      "skirtFL",
      "skirtFR",
      "skirtB",
      "gun",
      "gunL",
      "elbowL",
      "elbowR",
    ],
    limit: 1.2,
  })),
];

interface Pair {
  mover: Bone;
  wall: Bone;
  a: Shell;
  b: Shell;
  slack: number;
  last: { at: Float64Array; deep: number; spot: Vector3; way: Vector3 };
}
const fresh = (): Pair["last"] => ({
  at: new Float64Array(32).fill(NaN),
  deep: 0,
  spot: new Vector3(),
  way: new Vector3(),
});
function still(at: Float64Array, from: number, now: readonly number[]): boolean {
  for (let i = 0; i < 16; i++) if (at[from + i] !== now[i]) return false;
  return true;
}
interface Fix {
  bone: Bone;
  turn: Quaternion;
  move: Vector3;
  shown: Quaternion;
  slid: Vector3;
  rest: Quaternion;
  place: Vector3;
  chase: number;
  jam: number;
  calm: number;
  tasks: Task[];
}
interface Held {
  bone: Bone;
  shell: Shell;
}
interface Task {
  fix: Fix;
  by: Rule["by"];
  limit: number;
  pairs: Pair[];
}

const RELAX = [0.4, 0.15] as const;
const AFRESH = [
  [1, 0.7],
  [0.3, 0.95],
] as const;
const CALM = 10;
const FREE = 0.02;
const JAM = 8;
const SLIP = 0.16;
const CHASE = 0.62;
const SNUG = /^(pack|sail|lens|fan|rack|shell|bugle|piper|tail|hoist|skirtB|boom|float)/;
const LOOSE = /^(pauldron|skirt|gaiter|jib|pack|toe|bob|tail|piper|boom)/;
const ARM = /^(shoulder|elbow)/;
const BEND = 0.4;
const SHIFT = 0.45;
const LAG = 0.08;
const WORSE = 0.05;
const NONE = new Quaternion();
const sizeOf = (x: Fix): number => x.turn.angleTo(NONE) + x.move.length();
const HELD: Record<string, readonly string[]> = {
  wristR: ["blade", "gun", "long", "short", "flagR"],
  wristL: ["pole", "flagL", "gunL"],
  elbowR: ["slide"],
  floatR: ["floatR"],
  floatL: ["floatL"],
};

export class Clearance {
  private readonly bones: Record<string, Bone>;
  private tasks: Task[] = [];
  private fixes: Fix[] = [];
  private rel = new Matrix4();
  private inv = new Matrix4();
  private p = new Vector3();
  private g = new Vector3();
  private c = new Vector3();
  private hitP = new Vector3();
  private hitN = new Vector3();
  private pivot = new Vector3();
  private axis = new Vector3();
  private q = new Quaternion();
  private q2 = new Quaternion();
  private was = new Quaternion();
  private turned = new Quaternion();
  private moved = new Vector3();

  private hands: { fix: Fix; held: Held[]; level: Quaternion }[] = [];

  private readonly shells: Map<string, Shell>;

  constructor(model: MechModel, bones: Record<string, Bone>) {
    this.bones = bones;
    const shells = (model.shells ??= shellsOf(model));
    this.shells = shells;
    bones["root"]!.updateMatrixWorld(true);
    const fixOf = (bone: Bone): Fix => {
      let fix = this.fixes.find((x) => x.bone === bone);
      if (!fix) {
        fix = {
          bone,
          turn: new Quaternion(),
          move: new Vector3(),
          shown: new Quaternion(),
          slid: new Vector3(),
          rest: new Quaternion(),
          place: new Vector3(),
          chase: LOOSE.test(bone.name) ? 0.85 : CHASE,
          jam: 0,
          calm: 0,
          tasks: [],
        };
        this.fixes.push(fix);
      }
      return fix;
    };
    for (const r of RULES) {
      const bone = bones[r.move];
      if (!bone) continue;
      const pairs: Pair[] = [];
      for (const m of r.with)
        for (const o of r.from) {
          const a = shells.get(m);
          const b = shells.get(o);
          if (!a || !b) continue;
          const pair = { mover: bones[m]!, wall: bones[o]!, a, b, slack: 0, last: fresh() };
          if (o === "pelvis" || SNUG.test(m)) pair.slack = this.probe(pair) * 0.85;
          else if (m.startsWith("gun") && o.startsWith("elbow"))
            pair.slack = this.probe(pair) + 0.02;
          pairs.push(pair);
        }
      if (!pairs.length) continue;
      const task: Task = { fix: fixOf(bone), by: r.by, limit: r.limit, pairs };
      task.fix.tasks.push(task);
      this.tasks.push(task);
    }
    for (const [wrist, names] of Object.entries(HELD)) {
      const held = names.flatMap((n) =>
        bones[n] && shells.has(n) ? [{ bone: bones[n]!, shell: shells.get(n)! }] : [],
      );
      if (held.length && bones[wrist])
        this.hands.push({ fix: fixOf(bones[wrist]), held, level: new Quaternion() });
    }
  }

  private probe(x: Pair): number {
    const { mover, wall, a, b, last } = x;
    if (mover.scale.x < 0.5 || wall.scale.x < 0.5) return 0;
    const from = mover.matrixWorld.elements,
      to = wall.matrixWorld.elements;
    if (still(last.at, 0, from) && still(last.at, 16, to)) {
      if (last.deep) {
        this.hitP.copy(last.spot);
        this.hitN.copy(last.way);
      }
      return last.deep;
    }
    this.c.copy(a.mid).applyMatrix4(mover.matrixWorld);
    this.p.copy(b.mid).applyMatrix4(wall.matrixWorld);
    let deep = 0;
    if (this.c.distanceTo(this.p) <= a.radius + b.radius) {
      deep = this.scan(a, mover, b, wall, 1, 0);
      deep = this.scan(b, wall, a, mover, -1, deep);
    }
    for (let i = 0; i < 16; i++) {
      last.at[i] = from[i]!;
      last.at[i + 16] = to[i]!;
    }
    last.deep = deep;
    if (deep) {
      last.spot.copy(this.hitP);
      last.way.copy(this.hitN);
    }
    return deep;
  }

  private scan(a: Shell, from: Bone, b: Shell, to: Bone, sign: number, deep: number): number {
    this.inv.copy(to.matrixWorld).invert();
    const m = this.rel.multiplyMatrices(this.inv, from.matrixWorld);
    const e = m.elements;
    const e0 = e[0]!,
      e1 = e[1]!,
      e2 = e[2]!,
      e4 = e[4]!,
      e5 = e[5]!,
      e6 = e[6]!,
      e8 = e[8]!,
      e9 = e[9]!,
      e10 = e[10]!,
      e12 = e[12]!,
      e13 = e[13]!,
      e14 = e[14]!;
    const nx = b.size[0],
      ny = b.size[1];
    const lx = b.lo.x,
      ly = b.lo.y,
      lz = b.lo.z;
    const hx = lx + nx * CELL,
      hy = ly + ny * CELL,
      hz = lz + b.size[2] * CELL;
    const s = a.points,
      clumps = a.clumps,
      dents = b.dents;
    const rim = b.veil.rim,
      dim = b.veil.dents,
      vx = b.veil.size[0],
      vy = b.veil.size[1];
    const wide = m.getMaxScaleOnAxis();
    const all = a.radius * wide + CLUMP.slack;
    const ax = e0 * a.mid.x + e4 * a.mid.y + e8 * a.mid.z + e12;
    const ay = e1 * a.mid.x + e5 * a.mid.y + e9 * a.mid.z + e13;
    const az = e2 * a.mid.x + e6 * a.mid.y + e10 * a.mid.z + e14;
    if (
      ax + all < lx ||
      ax - all > hx ||
      ay + all < ly ||
      ay - all > hy ||
      az + all < lz ||
      az - all > hz
    )
      return deep;
    const snug = wide < 1 + 1e-4;
    for (let g = 0, i = 0; g < clumps.length; g += CLUMP.step) {
      const end = clumps[g]!;
      const r = clumps[g + 4]! * wide;
      const cx = clumps[g + 1]!,
        cy = clumps[g + 2]!,
        cz = clumps[g + 3]!;
      const mx = e0 * cx + e4 * cy + e8 * cz + e12;
      const my = e1 * cx + e5 * cy + e9 * cz + e13;
      const mz = e2 * cx + e6 * cy + e10 * cz + e14;
      if (
        mx + r < lx ||
        mx - r > hx ||
        my + r < ly ||
        my - r > hy ||
        mz + r < lz ||
        mz - r > hz ||
        (snug &&
          dim[
            ((((mx - lx) / CELL + rim) / VEIL) | 0) +
              vx *
                (((((my - ly) / CELL + rim) / VEIL) | 0) +
                  vy * ((((mz - lz) / CELL + rim) / VEIL) | 0))
          ]! *
            DENT <=
            deep)
      ) {
        i = end;
        continue;
      }
      for (; i < end; i += 3) {
        const x = s[i]!,
          y = s[i + 1]!,
          z = s[i + 2]!;
        const px = e0 * x + e4 * y + e8 * z + e12;
        if (px < lx || px > hx) continue;
        const py = e1 * x + e5 * y + e9 * z + e13;
        if (py < ly || py > hy) continue;
        const pz = e2 * x + e6 * y + e10 * z + e14;
        if (pz < lz || pz > hz) continue;
        const cell =
          (((px - lx) / CELL) | 0) +
          nx * ((((py - ly) / CELL) | 0) + ny * (((pz - lz) / CELL) | 0));
        if (dents[cell]! * DENT <= deep) continue;
        const d = -sample(b, px, py, pz, this.g);
        if (d <= deep) continue;
        deep = d;
        this.hitP.set(px, py, pz).applyMatrix4(to.matrixWorld);
        this.hitN.copy(this.g).transformDirection(to.matrixWorld).multiplyScalar(sign);
      }
    }
    return deep;
  }

  private low(x: Held, floor: number): number {
    const e = x.bone.matrixWorld.elements;
    if (x.bone.getWorldScale(this.c).x < 0.5) return 0;
    const s = x.shell.points;
    let deep = 0;
    for (let i = 0; i < s.length; i += 3) {
      const d = floor - (e[1]! * s[i]! + e[5]! * s[i + 1]! + e[9]! * s[i + 2]! + e[13]!);
      if (d <= deep) continue;
      deep = d;
      this.hitP.set(s[i]!, s[i + 1]!, s[i + 2]!).applyMatrix4(x.bone.matrixWorld);
    }
    return deep;
  }

  private swivel(x: Fix, at: Vector3, push: Vector3, depth: number, most: number): number {
    const b = x.bone;
    const axis = at.sub(this.c.setFromMatrixPosition(b.matrixWorld)).cross(push);
    const lever = axis.length();
    if (lever < 0.35) return 0;
    const step = Math.min(depth / lever, most);
    this.q.setFromAxisAngle(axis.divideScalar(lever), step);
    b.parent!.getWorldQuaternion(this.q2);
    const local = this.q.multiply(this.q2).premultiply(this.q2.invert());
    x.turn.premultiply(local).normalize();
    b.quaternion.premultiply(local);
    b.updateMatrixWorld(true);
    return step;
  }

  private lift(floor: number): void {
    for (const { fix, held } of this.hands)
      for (let n = 0; n < 3; n++) {
        let worst = 0;
        for (const x of held) {
          const d = this.low(x, floor);
          if (d <= worst) continue;
          worst = d;
          this.pivot.copy(this.hitP);
        }
        if (worst < 0.02) break;
        this.swivel(fix, this.pivot, this.hitN.set(0, 1, 0), worst, BEND);
      }
  }

  gauge(pairs: readonly (readonly [mover: string, wall: string])[]): () => number {
    const list = pairs.flatMap(([m, o]) => {
      const a = this.shells.get(m);
      const b = this.shells.get(o);
      return a && b
        ? [{ mover: this.bones[m]!, wall: this.bones[o]!, a, b, slack: 0, last: fresh() }]
        : [];
    });
    return () => list.reduce((deep, x) => Math.max(deep, this.probe(x)), 0);
  }

  private bound(t: Task): void {
    const { turn, move } = t.fix;
    if (t.by === "turn") {
      const wide = turn.angleTo(NONE);
      if (wide > t.limit) turn.slerp(NONE, 1 - t.limit / wide);
    } else if (move.length() > t.limit) move.setLength(t.limit);
  }

  private note(): void {
    for (const x of this.fixes) {
      x.rest.copy(x.bone.quaternion);
      x.place.copy(x.bone.position);
    }
    for (const { fix, level } of this.hands) fix.bone.getWorldQuaternion(level);
  }

  private recall(root: Bone, floor: number, firm: boolean): void {
    this.note();
    root.updateMatrixWorld(true);
    for (const x of this.fixes) {
      const big = sizeOf(x) > FREE;
      if (!big) {
        x.turn.identity();
        x.move.set(0, 0, 0);
        continue;
      }
      if (firm && this.clear(x, floor)) {
        x.turn.identity();
        x.move.set(0, 0, 0);
      }
      this.pose(x);
    }
    root.updateMatrixWorld(true);
  }

  private pose(x: Fix): void {
    x.bone.quaternion.copy(x.rest).premultiply(x.turn);
    x.bone.position.copy(x.place).add(x.move);
    x.bone.updateMatrixWorld(true);
  }

  private clear(x: Fix, floor: number): boolean {
    const hand = this.hands.find((h) => h.fix === x);
    if (hand?.held.some((o) => this.low(o, floor) > FREE)) return false;
    return x.tasks.every((t) => t.pairs.every((o) => this.probe(o) - Math.max(0, o.slack) < 0.03));
  }

  private relax(x: Fix, floor: number): void {
    const size = sizeOf(x);
    if (size <= FREE) {
      x.jam = 0;
      return;
    }
    const turn = this.turned.copy(x.turn);
    const move = this.moved.copy(x.move);
    const ease = (k: number): void => {
      x.turn.copy(turn).slerp(NONE, k);
      x.move.copy(move).multiplyScalar(1 - k);
      this.keepLevel(x);
      this.pose(x);
    };
    if (x.jam < 0) return ease(Math.min(1, Math.min(SLIP, 0.04 * -x.jam--) / size));
    for (const k of RELAX) {
      ease(k);
      if (!this.clear(x, floor)) continue;
      x.jam = 0;
      return;
    }
    if (!ARM.test(x.bone.name) && ++x.jam % JAM === 0) {
      ease(1);
      if (this.clear(x, floor)) x.jam = -1;
      else if (x.chase > CHASE) {
        ease(0);
        const deep = Math.max(0.03, this.worst(x, floor));
        for (const [k, less] of AFRESH) {
          if (k === 1 && !x.bone.name.startsWith("pauldron")) continue;
          ease(k);
          for (let n = 0; n < 2; n++) for (const t of x.tasks) this.shove(t);
          if (sizeOf(x) > size * less || this.worst(x, floor) > deep) continue;
          if (k < 1) x.jam--;
          else x.calm = CALM;
          return;
        }
      }
    }
    ease(0);
  }

  private worst(x: Fix, floor: number): number {
    const hand = this.hands.find((h) => h.fix === x);
    let deep = hand ? Math.max(...hand.held.map((o) => this.low(o, floor))) : 0;
    for (const t of x.tasks)
      for (const o of t.pairs) deep = Math.max(deep, this.probe(o) - Math.max(0, o.slack));
    return deep;
  }

  private shove(t: Task): boolean {
    const loose = t.fix.chase > CHASE;
    const most = t.by === "turn" ? BEND : loose ? SHIFT * 2 : SHIFT;
    const held = this.hands.some((x) => x.fix === t.fix);
    this.was.copy(t.fix.turn);
    let first = 0;
    let spent = 0;
    let moved = false;
    for (let n = 0; n < (loose ? 5 : 3) && spent < most; n++) {
      let worst = 0;
      for (const x of t.pairs) {
        const d = this.probe(x) - Math.max(0, x.slack);
        if (d <= worst) continue;
        worst = d;
        this.pivot.copy(this.hitP);
        this.axis.copy(this.hitN);
      }
      if (worst < 0.03) break;
      first ||= worst;
      const b = t.fix.bone;
      if (t.by === "turn") {
        const step = this.swivel(t.fix, this.pivot, this.axis, worst, most - spent);
        if (!step) break;
        spent += step;
      } else {
        const step = Math.min(worst, most - spent);
        spent += step;
        if (t.by === "lift") this.c.set(0, step, 0);
        else {
          b.parent!.getWorldQuaternion(this.q2);
          this.c.copy(this.axis).applyQuaternion(this.q2.invert()).multiplyScalar(step);
        }
        t.fix.move.add(this.c);
        b.position.add(this.c);
        b.updateMatrixWorld(true);
      }
      moved = true;
    }
    this.bound(t);
    if (
      moved &&
      held &&
      t.pairs.some((x) => this.probe(x) - Math.max(0, x.slack) > first + WORSE)
    ) {
      t.fix.turn.copy(this.was);
      this.pose(t.fix);
    }
    return moved;
  }

  private keepLevel(fix: Fix): void {
    const hand = this.hands.find((x) => x.fix === fix);
    if (!hand) return;
    fix.bone.parent!.getWorldQuaternion(this.q2).invert();
    fix.rest.copy(this.q2).multiply(hand.level);
  }

  solve(root: Bone, floor: number, firm = false): void {
    root.parent?.updateWorldMatrix(true, false);
    this.recall(root, floor, firm);
    for (const x of this.fixes) this.relax(x, floor);
    for (let round = 0; round < 2; round++) {
      let moved = false;
      if (round === 0) this.lift(floor);
      for (const t of this.tasks) {
        if (t.fix.jam < 0) continue;
        this.keepLevel(t.fix);
        if (this.hands.some((x) => x.fix === t.fix)) {
          t.fix.bone.quaternion.copy(t.fix.rest).premultiply(t.fix.turn);
          t.fix.bone.updateMatrixWorld(true);
        }
        if (this.shove(t)) moved = true;
      }
      if (!moved) break;
    }
    this.lift(floor);
    this.show();
  }

  coast(): void {
    this.note();
    this.show();
  }

  private show(): void {
    for (const x of this.fixes) {
      const gap = x.shown.angleTo(x.turn);
      const slow = x.calm > 0 && x.calm-- > 0;
      x.shown.slerp(x.turn, slow ? 0.25 : Math.max(x.chase, 1 - LAG / Math.max(LAG, gap)));
      x.slid.lerp(x.move, slow ? 0.25 : x.chase);
      this.keepLevel(x);
      x.bone.quaternion.copy(x.rest).premultiply(x.shown);
      x.bone.position.copy(x.place).add(x.slid);
    }
  }
}
