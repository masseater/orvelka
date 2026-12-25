import { BufferGeometry, Line3, Vector3, type Material, type Vector4 } from "three/webgpu";
import { segmentHit } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import { Quilt, patchOf, type Patch, type Span } from "./quilt.ts";

type Body = Extract<Solid, { y1: number }> | Extract<Solid, { t: "ramp" }>;

interface Host extends Patch {
  host: number;
  pane: number;
  away: number;
  bodies: { solid: Body; alone: Stage }[];
}

export interface Pane {
  shape: BufferGeometry;
  hosts: readonly Span[];
  material: Material;
}

interface Sight {
  fade: Float32Array;
  hold: Uint8Array;
}

const CLEAR = 1 / 8;
const RETURN = 1 / 18;
const LINGER = 14;
const SHELL = 2;
const SHOULDER = 3.5;
export const HEART = 9;
export const PARTING = { lens: 0.5, spread: 8, soft: 1.7, close: 18 };
const CONE = (PARTING.lens + PARTING.spread) * PARTING.soft;
const SPOTS = [
  [0, 3],
  [0, HEART],
  [0, 16],
  [-SHOULDER, HEART],
  [SHOULDER, HEART],
] as const;
const SWELL = 1.2;
const VAST = /^(quay|ship)/;
const LANDMARK = /^(ship|gantry|beam|rib)/;
export const KEEPS = { vast: 1, landmark: 2 };

export const hostsOf = (stage: Stage): number[] => {
  const first = (tag: string): number => stage.solids.findIndex((s) => s.tag === tag) + 1;
  const crane =
    stage.solids.reduce(
      (best, s, i) => (s.tag === "gantry" && (best < 0 || s.x < stage.solids[best]!.x) ? i : best),
      -1,
    ) + 1;
  return stage.solids.map((s, i) =>
    s.t === "hill"
      ? 0
      : s.tag === "beam"
        ? crane
        : s.tag.startsWith("ship")
          ? first("ship.stern")
          : i + 1,
  );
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
  return {
    host,
    start,
    count,
    at: v.copy(lo).add(hi).multiplyScalar(0.5).toArray(),
    r: lo.distanceTo(hi) / 2,
  };
}

export function share(shape: BufferGeometry, start: number, count: number): BufferGeometry {
  const g = new BufferGeometry().setIndex(shape.getIndex());
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  g.setDrawRange(start, count);
  g.boundingSphere = shape.boundingSphere;
  return g;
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
  private readonly state: Vector4[];
  readonly meshes: Quilt[];
  private readonly hosts: Host[];
  private readonly shown: Host[][];
  private readonly sights: Sight[] = [];
  private readonly side = new Vector3();
  private readonly p = new Vector3();
  private readonly line = new Line3();

  constructor(stage: Stage, panes: readonly Pane[], state: Vector4[]) {
    this.state = state;
    const owner = hostsOf(stage);
    this.shown = panes.map(() => []);
    this.hosts = panes.flatMap(({ hosts }, pane) =>
      hosts.map((span) => {
        const bodies = stage.solids.flatMap((s, i) => {
          if (owner[i] !== span.host || s.t === "hill") return [];
          const solid = s.t === "cyl" ? { ...s, r: s.r * SWELL } : s;
          return [{ solid: s, alone: { ...stage, solids: [solid] } }];
        });
        const any = (tags: RegExp): number => (bodies.some((b) => tags.test(b.solid.tag)) ? 1 : 0);
        state[span.host]!.set(0, any(VAST) * KEEPS.vast + any(LANDMARK) * KEEPS.landmark, 0, 0);
        return { ...patchOf(span), host: span.host, pane, away: 0, bodies };
      }),
    );
    this.meshes = panes.map(({ shape, hosts, material }, pane) =>
      Object.assign(new Quilt(shape, material, hosts.length, () => this.shown[pane]!), {
        renderOrder: -1,
        visible: false,
      }),
    );
  }

  private lies(h: Host): boolean {
    return this.state[h.host]!.w > 0;
  }

  private hides(h: Host, eye: Vector3, at: Vector3): boolean {
    const { side, p } = this;
    return (
      !this.lies(h) &&
      h.bodies.some(
        ({ solid, alone }) =>
          within(solid, eye) ||
          SPOTS.some(([x, y]) => {
            p.copy(at).addScaledVector(side, x);
            return segmentHit(alone, eye.x, eye.y, eye.z, p.x, at.y + y, p.z) >= 0;
          }),
      )
    );
  }

  tick(i: number, eye: Vector3, at: Vector3 | null): void {
    const s = (this.sights[i] ??= {
      fade: new Float32Array(this.hosts.length),
      hold: new Uint8Array(this.hosts.length),
    });
    if (!at) {
      s.fade.fill(0);
      s.hold.fill(0);
      return;
    }
    this.side.set(eye.z - at.z, 0, at.x - eye.x).normalize();
    const reach = eye.distanceTo(at);
    this.hosts.forEach((h, k) => {
      const far = h.ball.center.distanceTo(eye) > h.ball.radius + reach + SHELL;
      if (!far && this.hides(h, eye, at)) s.hold[k] = LINGER;
      else if (s.hold[k]) s.hold[k]!--;
      s.fade[k] = Math.min(1, Math.max(0, s.fade[k]! + (s.hold[k] ? CLEAR : -RETURN)));
    });
  }

  show(i: number, eye: Vector3, at: Vector3 | null): void {
    const { shown, line, p } = this;
    const s = this.sights[i];
    for (const list of shown) list.length = 0;
    if (at) line.set(eye, line.end.copy(at).setY(at.y + HEART));
    this.hosts.forEach((h, k) => {
      const fade = (at && s?.fade[k]) || 0;
      this.state[h.host]!.x = fade * fade * (3 - 2 * fade);
      if (!at || this.lies(h)) return;
      const { center, radius } = h.ball;
      h.away = center.distanceTo(eye);
      if (
        fade > 0 ||
        h.away < radius + PARTING.close ||
        line.closestPointToPoint(center, true, p).distanceTo(center) < radius + CONE
      )
        shown[h.pane]!.push(h);
    });
    shown.forEach((list, k) => {
      list.sort((a, b) => b.away - a.away);
      this.meshes[k]!.visible = list.length > 0;
    });
  }
}
