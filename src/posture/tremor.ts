import { Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { mechOf } from "#/mech/index.ts";
import type { Actor } from "#/motion/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { exercise } from "./exercise.ts";
import { sceneOf } from "./flow.ts";

export interface Trace {
  axis: string;
  layers: string[];
  rows: [at: number, scene: string, ...values: number[]][];
}
export interface Tremor {
  machine: string;
  bone: string;
  size: number;
  sum: number;
  beat: string;
  from: number;
  to: number;
  scene: string;
  layer: string;
  trace?: Trace;
}

const FAINT = 0.02;
const SPAN = 16;
const EVEN = 0.3;
const EDGE = 0.05;
const LEAST = 0.08;
const LONG = 700;
const GAPS = 2;
const WHOLE = ["root.turn", "root.move"];
const LEVER = 8;
const WHEEL = /^(screw[LR]|barrel|bars)$/;

type Part = "contact" | "jab" | "grasp" | "body" | "dress" | "clear" | "drape";
type Step = readonly [part: Part, method: string];
const POSE = "pose";
const SPRING = "springs.join";
const FINAL = "final";
const STEPS: readonly Step[] = [
  ["contact", "close"],
  ["jab", "poke"],
  ["body", "legs"],
  ["body", "arms"],
  ["body", "level"],
  ["dress", "wear"],
  ["body", "wield"],
  ["grasp", "clasp"],
  ["body", "steady"],
  ["body", "pads"],
  ["dress", "trail"],
  ["clear", "solve"],
  ["drape", "lay"],
  ["grasp", "clasp"],
];
const nameOf = ([part, method]: Step): string => `${part}.${method}`;
const again = (name: string): string => `${name} 2`;
const LAYERS = STEPS.reduce<string[]>(
  (all, s) => [...all, all.includes(nameOf(s)) ? again(nameOf(s)) : nameOf(s)],
  [POSE, SPRING],
);

type Call = (...a: unknown[]) => unknown;
type Host = Record<string, Call>;

function turnsOf(x: Float64Array, len: number): number[] {
  const list: number[] = [];
  let [lo, hi, way] = [0, 0, 0];
  for (let t = 1; t < len; t++) {
    const v = x[t]!;
    if (v < x[lo]!) lo = t;
    if (v > x[hi]!) hi = t;
    if (way >= 0 && x[hi]! - v > FAINT) {
      list.push(hi);
      [way, lo] = [-1, t];
    } else if (way <= 0 && v - x[lo]! > FAINT) {
      list.push(lo);
      [way, hi] = [1, t];
    }
  }
  return [...list, way > 0 ? hi : lo];
}

export function swings(x: Float64Array, len: number, into = new Float64Array(len)): Float64Array {
  const at = turnsOf(x, len);
  for (let i = 0; i + 4 < at.length; i++) {
    const [from, to] = [at[i]!, at[i + 4]!];
    if (to - from > SPAN) continue;
    const four = [0, 1, 2, 3].map((k) => Math.abs(x[at[i + k + 1]!]! - x[at[i + k]!]!));
    const least = Math.min(...four);
    if (least < Math.max(...four) * EVEN) continue;
    for (let t = from; t <= to; t++) into[t] = Math.max(into[t]!, least);
  }
  return into;
}

class Track {
  private readonly of = new Map<string, Float64Array[]>();

  at(layer: string, line: number): Float64Array {
    const lines = this.of.get(layer) ?? [];
    this.of.set(layer, lines);
    return (lines[line] ??= new Float64Array(LONG).fill(NaN));
  }

  sizes(layer: string, bone: number, from: number, to: number): number[] | null {
    if (!this.of.get(layer)?.[bone * 3]) return null;
    const cuts = [0, 1, 2].map((c) => this.at(layer, bone * 3 + c).slice(from, to));
    if (cuts[0]!.filter(Number.isNaN).length > GAPS) return null;
    return cuts.map((cut) => {
      let held = cut.find((x) => !Number.isNaN(x))!;
      const whole = cut.map((x) => (held = Number.isNaN(x) ? held : x));
      return Math.max(...swings(whole, whole.length));
    });
  }

  clear(): void {
    this.of.clear();
  }
}

export class Seismograph {
  private readonly machine: string;
  private readonly deep: boolean;
  private readonly focus?: Pick<Tremor, "beat" | "bone">;
  private readonly found: Tremor[] = [];
  private frames = 0;
  private readonly names: string[];
  private readonly parents: number[];
  private readonly tips: Vector3[];
  private readonly track = new Track();
  private readonly mats: Matrix4[];
  private readonly v = new Vector3();
  private readonly hub: number;
  private readonly last = new Quaternion();
  private readonly turned = [0, 0, 0];
  private started: Quaternion[] = [];
  private readonly early = new Set<string>();
  private scenes: string[] = [];
  private beat = "";
  private len = 0;
  private actor!: Actor;

  constructor(machine: string, deep = false, focus?: Pick<Tremor, "beat" | "bone">) {
    this.machine = machine;
    this.deep = deep;
    this.focus = focus;
    const model = mechOf(machine);
    const pos = model.solid.getAttribute("position");
    const home: Record<string, Vector3> = {};
    for (const b of model.bones)
      home[b.name] = new Vector3(...b.at).add(home[b.parent ?? ""] ?? new Vector3());
    const list = model.bones.filter((b) => b.name !== "root" && !WHEEL.test(b.name));
    this.names = list.map((b) => b.name);
    this.parents = list.map((b) => this.names.indexOf(b.parent ?? ""));
    this.mats = list.map(() => new Matrix4());
    this.tips = list.map((b) => {
      const tip = new Vector3();
      for (const p of model.parts)
        if (p.bone === b.name)
          for (let k = p.from; k < p.to; k += 3) {
            this.v.fromBufferAttribute(pos, k).sub(home[b.name]!);
            if (this.v.lengthSq() > tip.lengthSq()) tip.copy(this.v);
          }
      return tip;
    });
    this.hub = home["pelvis"]!.y;
  }

  private listen(): void {
    const { motion } = this.actor as unknown as {
      motion: Record<Part, Host> & { springs: { aimed: unknown }; p: unknown; build: Call };
    };
    const past = new Set<string>();
    for (const [part, method] of new Map(STEPS.map((s) => [nameOf(s), s])).values()) {
      const host = motion[part];
      const run = host[method]!;
      host[method] = (...a) => {
        const out = run.apply(host, a);
        const name = `${part}.${method}`;
        this.note(past.has(name) && LAYERS.includes(again(name)) ? again(name) : name);
        past.add(name);
        return out;
      };
    }
    const { build } = motion;
    const bare = Object.getPrototypeOf(motion.body) as Host;
    motion.build = (...a: unknown[]) => {
      past.clear();
      const { bones } = this.actor.rig;
      this.started = this.names.map((n) => bones[n]!.quaternion.clone());
      this.early.clear();
      motion.body["settle"]!();
      for (const [layer, pose] of [
        [POSE, motion.springs.aimed],
        [SPRING, motion.p],
      ] as const) {
        bare["torso"]!.call(motion.body, pose, 0);
        bare["arms"]!.call(motion.body, pose);
        this.note(layer);
      }
      build.apply(motion, a);
      for (const key of this.early) {
        const [layer, bone] = key.split("|") as [string, string];
        if (!this.still(+bone) && this.len < LONG)
          for (let c = 0; c < 3; c++) this.track.at(layer, +bone * 3 + c)[this.len] = NaN;
      }
    };
  }

  private still(bone: number): boolean {
    return this.actor.rig.bones[this.names[bone]!]!.quaternion.equals(this.started[bone]!);
  }

  private note(layer: string): void {
    const { bones } = this.actor.rig;
    if (this.len >= LONG) return;
    this.names.forEach((name, i) => {
      const b = bones[name]!;
      const mat = this.mats[i]!.compose(b.position, b.quaternion, b.scale);
      if (this.parents[i]! >= 0) mat.premultiply(this.mats[this.parents[i]!]!);
      if (b.scale.x < 0.5) this.v.set(0, 0, 0);
      else this.v.copy(this.tips[i]!).applyMatrix4(mat);
      if (layer !== FINAL && this.still(i)) this.early.add(`${layer}|${i}`);
      else this.early.delete(`${layer}|${i}`);
      const base = i * 3;
      this.track.at(layer, base)[this.len] = this.v.x;
      this.track.at(layer, base + 1)[this.len] = this.v.y;
      this.track.at(layer, base + 2)[this.len] = this.v.z;
    });
  }

  take(w: World, f: Fighter, beat: string, n: number, actor: Actor): void {
    if (n === 0) {
      this.flush();
      this.beat = beat;
      this.turned.fill(0);
      this.actor = actor;
      if (this.deep) this.listen();
    }
    this.actor.place(w, f, 1);
    if (this.len >= LONG) return;
    this.note(FINAL);
    const root = this.actor.rig.bones["root"]!.matrixWorld;
    const whole = new Quaternion().setFromRotationMatrix(root);
    if (n > 0) {
      const d = this.last.invert().multiply(whole);
      const s = 2 * LEVER * Math.sign(d.w || 1);
      [d.x, d.y, d.z].forEach((x, c) => (this.turned[c]! += x * s));
    }
    this.last.copy(whole);
    const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
    const at = this.v.set(0, this.hub, 0).applyMatrix4(root).sub(f);
    [...this.turned, at.x * c - at.z * s, at.y, at.x * s + at.z * c].forEach(
      (x, k) => (this.track.at(FINAL, this.names.length * 3 + k)[this.len] = x),
    );
    this.scenes.push(sceneOf(f));
    this.len++;
    this.frames++;
  }

  private causeOf(
    bone: number,
    from: number,
    to: number,
    size: number,
  ): Pick<Tremor, "layer" | "trace"> {
    if (bone >= this.names.length) return { layer: "" };
    const [lo, hi] = [Math.max(0, from - 2), Math.min(this.len, to + 3)];
    const seen = LAYERS.flatMap((layer) => {
      const sizes = this.track.sizes(layer, bone, lo, hi);
      return sizes ? [{ layer, size: Math.max(...sizes) }] : [];
    });
    const layer = seen.find((_, i) => seen.slice(i).every((s) => s.size >= size / 2))?.layer ?? "";
    if (!this.focus || this.focus.beat !== this.beat || this.focus.bone !== this.names[bone])
      return { layer };
    const sizes = this.track.sizes(FINAL, bone, lo, hi)!;
    const c = sizes.indexOf(Math.max(...sizes));
    const layers = [...seen.map((s) => s.layer), FINAL];
    const rows = Array.from({ length: hi - lo }, (_, k): Trace["rows"][number] => [
      lo + k,
      this.scenes[lo + k]!,
      ...layers.map((l) => this.track.at(l, bone * 3 + c)[lo + k]!),
    ]);
    return { layer, trace: { axis: "xyz"[c]!, layers, rows } };
  }

  private flush(): void {
    [...this.names, ...WHOLE].forEach((bone, i) => {
      const e = new Float64Array(this.len);
      for (let c = 0; c < 3; c++)
        if (this.len) swings(this.track.at(FINAL, i * 3 + c), this.len, e);
      for (let t = 0; t < this.len; t++) {
        const from = t;
        let [size, sum] = [0, 0];
        for (; t < this.len && e[t]! >= EDGE; t++) {
          size = Math.max(size, e[t]!);
          sum += e[t]!;
        }
        if (size < LEAST) continue;
        const to = t - 1;
        this.found.push({
          machine: this.machine,
          bone,
          size,
          sum,
          beat: this.beat,
          from,
          to,
          scene: this.scenes[(from + to) >> 1]!,
          ...this.causeOf(i, from, to, size),
        });
      }
    });
    this.track.clear();
    this.scenes = [];
    this.len = 0;
  }

  read(): { rows: Tremor[]; shake: number } {
    this.flush();
    const rows = this.found.sort((a, b) => b.sum - a.sum);
    return { rows, shake: (1000 * rows.reduce((n, r) => n + r.sum, 0)) / this.frames };
  }
}

export function tremors(
  machine: number,
  focus?: Pick<Tremor, "beat" | "bone">,
): ReturnType<Seismograph["read"]> {
  const needle = new Seismograph(MACHINES[machine]!.id, true, focus);
  exercise(machine, (w, f, beat, n, actor) => {
    if (n >= 0) needle.take(w, f, beat, n, actor);
  });
  return needle.read();
}
