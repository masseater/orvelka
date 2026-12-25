import { attribute, mrt, vec4 } from "three/tsl";
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  LineBasicNodeMaterial,
  LineSegments,
  type Node,
  type Scene,
} from "three/webgpu";
import { ST, alive, stageOf, type World } from "#/sim/index.ts";
import { HEAVY, SYSTEM } from "#/tuning/index.ts";

const MAX = 9000;

export class HitBoxes {
  private pos = new Float32Array(MAX * 3);
  private col = new Float32Array(MAX * 3);
  private n = 0;
  private g = new BufferGeometry();
  readonly mesh: LineSegments;

  constructor(scene: Scene) {
    for (const [name, a] of [
      ["position", this.pos],
      ["aTint", this.col],
    ] as const) {
      const b = new BufferAttribute(a, 3);
      b.setUsage(DynamicDrawUsage);
      this.g.setAttribute(name, b);
    }
    const m = new LineBasicNodeMaterial({ depthTest: false, transparent: true, fog: false });
    m.colorNode = attribute("aTint", "vec3") as unknown as Node<"vec3">;
    m.mrtNode = mrt({ normal: vec4(0, 0, 0, 0) });
    this.mesh = new LineSegments(this.g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    scene.add(this.mesh);
  }

  private line(a: number[], b: number[], c: number[]): void {
    if (this.n + 2 > MAX) return;
    for (const p of [a, b]) {
      this.pos.set(p, this.n * 3);
      this.col.set(c, this.n * 3);
      this.n++;
    }
  }

  private ring(
    x: number,
    y: number,
    z: number,
    r: number,
    c: number[],
    from = 0,
    to = Math.PI * 2,
    n = 24,
  ): void {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n;
      const b = from + ((to - from) * (i + 1)) / n;
      this.line(
        [x + Math.sin(a) * r, y, z + Math.cos(a) * r],
        [x + Math.sin(b) * r, y, z + Math.cos(b) * r],
        c,
      );
    }
  }

  update(w: World, on: boolean): void {
    this.mesh.visible = on;
    if (!on) return;
    this.n = 0;
    const { radius, height } = SYSTEM.body;
    for (const f of w.fighters) {
      if (!alive(f)) continue;
      const safe = f.invincibleLeft > 0 || f.yellowLock > 0;
      const c = safe ? [1, 0.8, 0.1] : f.state === ST.land ? [1, 0.2, 0.1] : [0.2, 1, 0.7];
      for (const y of [0, height / 2, height]) this.ring(f.x, f.y + y, f.z, radius, c);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.line(
          [f.x + Math.sin(a) * radius, f.y, f.z + Math.cos(a) * radius],
          [f.x + Math.sin(a) * radius, f.y + height, f.z + Math.cos(a) * radius],
          c,
        );
      }
      const s = stageOf(f) ?? (f.action ? HEAVY[f.action.id] : undefined);
      if (s) {
        const hot = f.moveFrame >= s.start && f.moveFrame < s.start + s.active;
        const k = hot ? [1, 0.05, 0.1] : [0.5, 0.3, 0.5];
        for (const y of [4, 11])
          this.ring(f.x, f.y + y, f.z, s.reach, k, f.yaw - s.arc, f.yaw + s.arc);
        for (const e of [-1, 1])
          this.line(
            [f.x, f.y + 11, f.z],
            [
              f.x + Math.sin(f.yaw + s.arc * e) * s.reach,
              f.y + 11,
              f.z + Math.cos(f.yaw + s.arc * e) * s.reach,
            ],
            k,
          );
      }
    }
    for (const s of w.shots) {
      const c = s.tracking ? [1, 0.1, 0.1] : [0.75, 0.75, 0.75];
      const r = s.spec.radius;
      if (s.spec.kind === "laser") {
        const e = [s.x + s.vx * s.length, s.y + s.vy * s.length, s.z + s.vz * s.length];
        for (const [ox, oy] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ] as const)
          this.line([s.x + ox, s.y + oy, s.z], [e[0]! + ox, e[1]! + oy, e[2]!], c);
        continue;
      }
      if (s.spec.kind === "wall") continue;
      this.ring(s.x, s.y, s.z, r, c, 0, Math.PI * 2, 14);
      this.line([s.x, s.y - r, s.z], [s.x, s.y + r, s.z], c);
      this.line([s.x, s.y, s.z], [s.x + s.vx * 5, s.y + s.vy * 5, s.z + s.vz * 5], c);
    }
    (this.g.attributes["position"] as BufferAttribute).needsUpdate = true;
    (this.g.attributes["aTint"] as BufferAttribute).needsUpdate = true;
    this.g.setDrawRange(0, this.n);
  }
}
