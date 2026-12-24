import { BufferGeometry, type Material, Mesh, Sphere, Vector3, type Vector4 } from "three/webgpu";
import { type Solid, type Stage, segmentHit } from "../sim/stage.ts";

export interface Span {
  host: number;
  start: number;
  count: number;
  at: [number, number, number];
  r: number;
}

type Body = Extract<Solid, { y1: number }> | Extract<Solid, { t: "ramp" }>;

interface Host {
  mesh: Mesh;
  span: Span;
  bodies: { solid: Body; alone: Stage }[];
}

interface Sight {
  fade: Float32Array;
  hold: Uint8Array;
}

const CLEAR = 1 / 8;
const RETURN = 1 / 18;
const LINGER = 14;
const SHELL = 2;
const NEAR = 20;
const SHOULDER = 3.5;
const SPOTS = [[0, 3], [0, 9], [0, 16], [-SHOULDER, 9], [SHOULDER, 9]] as const;
const SWELL = 1.2;
const VAST = /^(quay|ship)/;

export const hostsOf = (stage: Stage): number[] => {
  const first = (tag: string): number => stage.solids.findIndex((s) => s.tag === tag) + 1;
  const crane = stage.solids.reduce((best, s, i) => (s.tag === "gantry" && (best < 0 || s.x < stage.solids[best]!.x) ? i : best), -1) + 1;
  return stage.solids.map((s, i) => (s.t === "hill" ? 0 : s.tag === "beam" ? crane : s.tag.startsWith("ship") ? first("ship.stern") : i + 1));
};

export function spanOf(g: BufferGeometry, host: number, start: number, count: number): Span {
  const index = g.getIndex()!.array;
  const pos = g.getAttribute("position").array;
  const lo = new Vector3(Infinity, Infinity, Infinity);
  const hi = lo.clone().negate();
  const v = new Vector3();
  for (let i = start; i < start + count; i++) {
    v.fromArray(pos, index[i]! * 3);
    lo.min(v);
    hi.max(v);
  }
  return { host, start, count, at: v.copy(lo).add(hi).multiplyScalar(0.5).toArray(), r: lo.distanceTo(hi) / 2 };
}

const cuts = new WeakMap<readonly Span[], BufferGeometry[]>();

export function sharesOf(shape: BufferGeometry, spans: readonly Span[]): BufferGeometry[] {
  const found = cuts.get(spans) ?? spans.map(({ start, count, at, r }) => {
    const g = new BufferGeometry().setIndex(shape.getIndex());
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
    g.setDrawRange(start, count);
    g.boundingSphere = new Sphere(new Vector3(...at), r);
    return g;
  });
  cuts.set(spans, found);
  return found;
}

const within = (s: Body, p: Vector3): boolean => {
  const top = s.t === "ramp" ? Math.max(s.h0, s.h1) : s.y1;
  const foot = s.t === "ramp" ? 0 : s.y0;
  if (p.y > top + SHELL || p.y < foot - SHELL) return false;
  const [dx, dz] = [p.x - s.x, p.z - s.z];
  if (s.t === "cyl") return Math.hypot(dx, dz) < s.r * SWELL + SHELL;
  const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  return Math.abs(dx * c - dz * n) < s.hx + SHELL && Math.abs(dx * n + dz * c) < s.hz + SHELL;
};

export class Glass {
  readonly meshes: Mesh[];
  private readonly hosts: Host[];
  private readonly sights: Sight[] = [];
  private readonly side = new Vector3();
  private readonly p = new Vector3();

  constructor(stage: Stage, shape: BufferGeometry, spans: readonly Span[], material: Material, private readonly state: Vector4[]) {
    const owner = hostsOf(stage);
    const panes = sharesOf(shape, spans);
    this.hosts = spans.map((span, k) => {
      const mesh = new Mesh(panes[k], material);
      mesh.receiveShadow = true;
      mesh.visible = false;
      const bodies = stage.solids.flatMap((s, i) => {
        if (owner[i] !== span.host || s.t === "hill") return [];
        const solid = s.t === "cyl" ? { ...s, r: s.r * SWELL } : s;
        return [{ solid: s, alone: { ...stage, solids: [solid] } }];
      });
      state[span.host]!.set(0, bodies.some((b) => VAST.test(b.solid.tag)) ? 1 : 0, 0, 0);
      return { mesh, span, bodies };
    });
    this.meshes = this.hosts.map((h) => h.mesh);
  }

  private hides(h: Host, eye: Vector3, at: Vector3): boolean {
    const { side, p } = this;
    return h.bodies.some(({ solid, alone }) => within(solid, eye) || SPOTS.some(([x, y]) => {
      p.copy(at).addScaledVector(side, x);
      return segmentHit(alone, eye.x, eye.y, eye.z, p.x, at.y + y, p.z) >= 0;
    }));
  }

  tick(i: number, eye: Vector3, at: Vector3 | null): void {
    const s = (this.sights[i] ??= { fade: new Float32Array(this.hosts.length), hold: new Uint8Array(this.hosts.length) });
    if (!at) {
      s.fade.fill(0);
      s.hold.fill(0);
      return;
    }
    this.side.set(eye.z - at.z, 0, at.x - eye.x).normalize();
    const reach = eye.distanceTo(at);
    this.hosts.forEach((h, k) => {
      const far = this.p.set(...h.span.at).distanceTo(eye) > h.span.r + reach + SHELL;
      if (!far && this.hides(h, eye, at)) s.hold[k] = LINGER;
      else if (s.hold[k]) s.hold[k]!--;
      s.fade[k] = Math.min(1, Math.max(0, s.fade[k]! + (s.hold[k] ? CLEAR : -RETURN)));
    });
  }

  show(i: number, eye: Vector3, at: Vector3 | null): void {
    const s = this.sights[i];
    const reach = at ? eye.distanceTo(at) : 0;
    this.hosts.forEach((h, k) => {
      const fade = (at && s?.fade[k]) || 0;
      this.state[h.span.host]!.x = fade * fade * (3 - 2 * fade);
      const d = this.p.set(...h.span.at).distanceTo(eye);
      h.mesh.visible = !!at && (fade > 0 || d < h.span.r + Math.max(NEAR, reach));
      h.mesh.renderOrder = -d;
    });
  }
}
