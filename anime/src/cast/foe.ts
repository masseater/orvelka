import * as THREE from "three";
import { box, cyl, merge, mesh } from "../geom.ts";
import { type Pose, Rig, forged } from "../rig.ts";
import { type Ink, hex, material } from "../shade.ts";

const sheet = (word: string, color: string) => (key: string, g: CanvasRenderingContext2D, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.save();
  g.translate(w / 2, h * 0.52);
  if (key === "31") {
    g.scale(0.7, 1);
    g.font = `${h * 0.8}px Dela`;
    g.fillText(word === "消防" ? "9" : "7", 0, 0);
  } else {
    g.scale(0.56, 1);
    g.font = `${h * 0.72}px Dela`;
    g.fillText(word, 0, 0);
  }
  g.restore();
};

export class Foe {
  readonly rig: Rig;
  readonly group: THREE.Group;
  readonly gun = new THREE.Group();
  readonly baton: THREE.ShaderMaterial | null = null;
  private readonly body: THREE.ShaderMaterial;
  readonly kind: "fire" | "guard";

  private constructor(rig: Rig, body: THREE.ShaderMaterial, kind: "fire" | "guard") {
    this.rig = rig;
    this.group = rig.root;
    this.body = body;
    this.kind = kind;
    const inks: Record<number, Ink> = { 0: { base: 0x3a3d48, shade: 0x1f1e2a, hi: 0x9a9fb4, gloss: 0.8 }, 1: { base: 0xc3c8d2, shade: 0x747790, hi: 0xffffff, gloss: 1 }, 2: { base: kind === "fire" ? 0xd8412f : 0xe8ec5a, shade: kind === "fire" ? 0x8c2038 : 0x9a9a3a, gloss: 0.6 } };
    const m = material({ inks });
    const at = (g: THREE.BufferGeometry, k: number, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => ({ g, m: k, at: p, rot: r });
    const X = Math.PI / 2;
    const list = kind === "fire"
      ? [at(box(1.1, 1.3, 3.4, 0.15), 2, [0, 0, 0.6]), at(cyl(0.42, 3.6, 18), 1, [0, 0.1, 3.2], [X, 0, 0]), at(cyl(0.62, 0.7, 18, 0.5), 1, [0, 0.1, 5.1], [X, 0, 0]), at(cyl(0.55, 0.35, 18), 0, [0, 0.1, 2.3], [X, 0, 0]), at(cyl(0.7, 1.8, 18), 0, [0, -1.0, 0.2], [X, 0, 0]), at(box(0.4, 1.1, 0.5, 0.08), 0, [0, -0.6, -0.6])]
      : [at(box(0.75, 1.1, 3.6, 0.12), 0, [0, 0, 0.8]), at(cyl(0.24, 4.4, 14), 1, [0, 0.12, 4.2], [X, 0, 0]), at(box(0.5, 0.5, 1.1, 0.08), 0, [0, 0.12, 6.1]), at(box(0.42, 0.5, 1.6, 0.08), 2, [0, 0.82, 0.8]), at(box(0.4, 1.1, 0.5, 0.08), 0, [0, -0.7, -0.4])];
    this.gun.add(mesh(merge(list), m));
    this.gun.position.set(0, -1.2, 0.2);
    rig.bones.wristR!.add(this.gun);
    if (kind === "guard") {
      this.baton = material({ inks: { 0: { base: 0xff5a4a, shade: 0xff3a3a, glow: 1.1, line: 0.7 }, 1: inks[0]! } });
      const b = mesh(merge([{ g: cyl(0.3, 5.2, 16, 0.24), m: 0, at: [0, 0, 3.6], rot: [X, 0, 0] }, { g: cyl(0.32, 1.6, 14), m: 1, at: [0, 0, 0.3], rot: [X, 0, 0] }]), this.baton);
      const q = new THREE.Group();
      q.add(b);
      q.position.set(0, -1.2, 0);
      rig.bones.wristL!.add(q);
    }
  }

  static async load(kind: "fire" | "guard"): Promise<Foe> {
    const fire = kind === "fire";
    const f = await forged(fire ? "foeA" : "foeB", (p) => {
      const o: Record<number, Ink> = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { base: v.color, gloss: 0.6 }]));
      o[0] = fire ? { base: 0xd8372c, shade: 0x8a1c38, hi: 0xffa890, gloss: 0.8 } : { base: 0x3e58a0, shade: 0x232c62, hi: 0x9db8f0, gloss: 0.8 };
      o[14] = { ...o[0]!, kind: 1, extra: [0.62, 0, 1, 0.3] };
      o[1] = { base: 0x4a4c5a, shade: 0x2b2a3a, hi: 0x8f93a8, gloss: 0.5 };
      o[2] = fire ? { base: 0xf4efe2, shade: 0xb4abc0, gloss: 0.4 } : { base: 0xe2f05a, shade: 0x96a03c, gloss: 0.3 };
      o[4] = { base: 0xb6bac6, shade: 0x6d6c86, hi: 0xffffff, gloss: 1 };
      o[5] = { base: 0x2c2c36, shade: 0x18171f };
      o[7] = fire ? { base: 0xe8c04a, shade: 0x9a6a2c, hi: 0xfff0b0, gloss: 1 } : { base: 0x6a6258, shade: 0x3a3440 };
      o[8] = { base: 0x5a5d6c, shade: 0x35344a, gloss: 0.6 };
      o[9] = { base: 0x14141c, shade: 0x0c0b12, line: 0.6 };
      o[11] = { base: 0x494c5c, shade: 0x2a293a, hi: 0x9da2b8, gloss: 0.8 };
      o[13] = fire ? { base: 0xffe27a, shade: 0xffc040, glow: 1 } : { base: 0xff6a5a, shade: 0xff3a3a, glow: 1 };
      o[26] = { base: 0xf6f5f0, shade: 0xa9aac6, hi: 0xffffff, gloss: 0.8 };
      return o;
    }, { sheet: sheet(fire ? "消防" : "警備", fire ? "#fff4e0" : "#f4f6e0"), wear: 0.45 });
    const m = f.make();
    return new Foe(new Rig(f.head, f.geometry, m, 4), m, kind);
  }

  eye(k: number): void {
    this.body.uniforms.uKind!.value[13].y = Math.max(0.001, k);
    if (k <= 0.01) this.body.uniforms.uBase!.value[13].copy(hex(0x2a2a30));
  }

  pose(p: Pose & { gun?: [number, number, number] }): void {
    this.rig.pose(p);
    const g = p.gun ?? [90, 0, 0];
    this.gun.rotation.set((g[0] * Math.PI) / 180, (g[1] * Math.PI) / 180, (g[2] * Math.PI) / 180, "YXZ");
  }
}
