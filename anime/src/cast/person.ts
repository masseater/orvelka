import * as THREE from "three";
import { Doll, type DollPose, type V3 } from "../doll.ts";
import { type Sdf, both, capsule, cutBy, egg, halfSpace, net, skinned, union } from "../soft.ts";
import { ramp } from "../kit.ts";
import { type Ink, material } from "../shade.ts";

export interface Mien {
  eyes?: "open" | "sleep" | "smile" | "half" | "wide" | "tight" | "dizzy" | "far" | "peek";
  look?: [number, number];
  brow?: number;
  lift?: number;
  mouth?: "line" | "smile" | "o" | "a" | "i" | "yawn" | "sleep" | "grin" | "wave" | "shout" | "flat" | "pout";
  open?: number;
  blush?: number;
  pale?: number;
  sweat?: number;
  tear?: number;
}

interface Tools {
  union: typeof union;
  egg: typeof egg;
  capsule: typeof capsule;
  cutBy: typeof cutBy;
  halfSpace: typeof halfSpace;
}
export interface Build {
  size: number;
  wide: number;
  belly: number;
  skirt: boolean;
  inks: { skin: Ink; coat: Ink; pants: Ink; shoe: Ink; hair: Ink; cap?: Ink; trim: Ink };
  hair: (t: Tools) => Sdf;
  hairPaint?: string;
  cap?: boolean;
  crown?: Build["hair"];
  coatPaint?: string;
  face: (g: CanvasRenderingContext2D, m: Mien) => void;
  hood?: boolean;
  fine?: number;
  bighead?: number;
}

const HEAD_C: V3 = [0, 1.3, 0];
const F0 = -0.165, F1 = 1.125, FS = 0.33;

const BONES: [string, string | null, V3][] = [
  ["hips", null, [0, 0.66, 0]],
  ["spine", "hips", [0, 0.8, 0]],
  ["chest", "spine", [0, 0.94, 0]],
  ["neck", "chest", [0, 1.075, -0.005]],
  ["head", "neck", [0, 1.155, 0]],
  ["armL", "chest", [0.145, 1.02, 0]],
  ["foreL", "armL", [0.275, 0.83, 0]],
  ["handL", "foreL", [0.385, 0.65, 0.02]],
  ["armR", "chest", [-0.145, 1.02, 0]],
  ["foreR", "armR", [-0.275, 0.83, 0]],
  ["handR", "foreR", [-0.385, 0.65, 0.02]],
  ["legL", "hips", [0.085, 0.62, 0]],
  ["shinL", "legL", [0.088, 0.35, 0.01]],
  ["footL", "shinL", [0.088, 0.08, 0]],
  ["legR", "hips", [-0.085, 0.62, 0]],
  ["shinR", "legR", [-0.088, 0.35, 0.01]],
  ["footR", "shinR", [-0.088, 0.08, 0]],
  ["hat", "head", [0, 1.34, -0.02]],
];

const segments = (w: number): [string, Sdf][] => {
  const at = Object.fromEntries(BONES.map(([n, , p]) => [n, p])) as Record<string, V3>;
  const s = (a: V3, b: V3, r: number): Sdf => capsule(a, b, r);
  return [
    ["hips", s([-0.05, 0.68, 0], [0.05, 0.68, 0], 0.13 * w)],
    ["spine", s([-0.05, 0.82, 0], [0.05, 0.82, 0], 0.13 * w)],
    ["chest", s([-0.07, 0.99, 0], [0.07, 0.99, 0], 0.1 * w)],
    ["neck", s([0, 1.09, 0], [0, 1.13, 0], 0.05)],
    ["head", s([0, 1.27, 0], [0, 1.36, 0], 0.13)],
    ["armL", s(at.armL!, at.foreL!, 0.05)],
    ["foreL", s(at.foreL!, at.handL!, 0.045)],
    ["handL", s([0.405, 0.615, 0.025], [0.43, 0.55, 0.03], 0.035)],
    ["armR", s(at.armR!, at.foreR!, 0.05)],
    ["foreR", s(at.foreR!, at.handR!, 0.045)],
    ["handR", s([-0.405, 0.615, 0.025], [-0.43, 0.55, 0.03], 0.035)],
    ["legL", s(at.legL!, at.shinL!, 0.07)],
    ["shinL", s(at.shinL!, at.footL!, 0.055)],
    ["footL", s([0.088, 0.04, 0], [0.088, 0.035, 0.1], 0.04)],
    ["legR", s(at.legR!, at.shinR!, 0.07)],
    ["shinR", s(at.shinR!, at.footR!, 0.055)],
    ["footR", s([-0.088, 0.04, 0], [-0.088, 0.035, 0.1], 0.04)],
    ["hat", s([0, 1.36, 0], [0, 1.4, 0], 0.13)],
  ];
};

const LIFT = 0.52, ARM: readonly [number, number] = [0.145, 1.02];
const unlift = (s: number, f: Sdf): Sdf => {
  const c = Math.cos(LIFT), n = Math.sin(LIFT);
  return (x, y, z) => {
    const u = s * x - ARM[0], v = y - ARM[1];
    return f(s * (ARM[0] + u * c + v * n), ARM[1] - u * n + v * c, z);
  };
};

const weigher = (list: [string, Sdf][], allow: string[], blend: number | ((y: number) => number)) => {
  const use = list.map(([n, f], i) => [i, f, n] as const).filter(([, , n]) => allow.includes(n));
  return (x: number, y: number, z: number): [number, number][] => {
    const d = use.map(([, f]) => f(x, y, z));
    const m = Math.min(...d), wide = typeof blend === "number" ? blend : blend(y);
    return use.map(([i], k) => [i, Math.max(0, 1 - (d[k]! - m) / wide) ** 2] as [number, number]).filter((q) => q[1] > 0);
  };
};

const FACE = /* glsl */ `
  if(vLocalN.z>-.05){
    vec2 fq=vec2((vLocal.x-(${F0}))/${FS},(vLocal.y-${F1.toFixed(3)})/${FS});
    if(fq.x>0.&&fq.x<1.&&fq.y>0.&&fq.y<1.){vec4 t=texture(uFace,fq);base=mix(base,t.rgb,t.a);shade=mix(shade,t.rgb*mix(vec3(.80,.72,.78),vec3(1.),step(.0,dot(t.rgb,vec3(1.))*-1.+.75)),t.a);}
  }
  base=mix(base,vec3(.70,.80,.72),uPale*.55);shade=mix(shade,vec3(.47,.55,.60),uPale*.55);
`;

export class Person {
  readonly doll: Doll;
  readonly group: THREE.Group;
  readonly parts: Record<string, THREE.SkinnedMesh> = {};
  readonly mats: Record<string, THREE.ShaderMaterial> = {};
  private readonly canvas: HTMLCanvasElement;
  private readonly tex: THREE.CanvasTexture;
  private readonly build: Build;
  private shown = "";

  constructor(b: Build) {
    this.build = b;
    this.doll = new Doll(BONES);
    this.group = this.doll.root;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = 1024;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.tex.anisotropy = 8;
    const w = b.wide, k = b.fine ?? 1;
    const segs = segments(w);
    const all = BONES.map((x) => x[0]);
    const upper = ["hips", "spine", "chest", "neck", "armL", "foreL", "armR", "foreR", "legL", "legR"];
    const mats = this.mats;
    const ink = (i: Ink): Record<number, Ink> => ({ 0: i });
    mats.skin = material({ inks: ink(b.inks.skin), head: "uniform sampler2D uFace;uniform float uPale;", paint: FACE, uniforms: { uFace: { value: this.tex }, uPale: { value: 0 } } });
    mats.coat = material({ inks: { 0: b.inks.coat, 1: b.inks.trim }, paint: b.coatPaint ?? "" });
    mats.pants = material({ inks: ink(b.inks.pants) });
    mats.shoe = material({ inks: ink(b.inks.shoe) });
    mats.hair = material({ inks: ink(b.inks.hair), paint: b.hairPaint ?? "" });
    for (const m of Object.values(mats)) m.uniforms.uPartLines!.value = 0;

    const skull = union(0.05, egg([0, 1.315, -0.005], [0.128, 0.135, 0.135]), egg([0, 1.245, 0.035], [0.118, 0.095, 0.105]), egg([0.052, 1.222, 0.062], [0.058, 0.052, 0.055]), egg([-0.052, 1.222, 0.062], [0.058, 0.052, 0.055]), egg([0, 1.178, 0.06], [0.05, 0.035, 0.045]));
    const nose = egg([0, 1.26, 0.138], [0.0155, 0.0165, 0.0185]);
    const ears = union(0.01, egg([0.13, 1.262, 0.0], [0.018, 0.034, 0.026]), egg([-0.13, 1.262, 0.0], [0.018, 0.034, 0.026]));
    const neck = capsule([0, 1.18, 0.0], [0, 1.04, -0.012], 0.046, 0.054);
    const head = union(0.014, union(0.03, skull, neck), nose, ears);
    this.add("skin", head, [-0.17, 1.02, -0.17], [0.17, 1.47, 0.19], 0.0062 * k, weigher(segs, ["neck", "head", "chest"], 0.05), "skin");
    const hand = (s: number): Sdf => union(0.006,
      union(0.014, egg([s * 0.42, 0.592, 0.028], [0.022, 0.04, 0.036]), capsule([s * 0.395, 0.65, 0.022], [s * 0.415, 0.605, 0.026], 0.025)),
      ...[-0.0255, -0.0085, 0.0085, 0.0255].map((z, i) => capsule([s * 0.428, 0.566, 0.028 + z], [s * (0.441 + 0.002 * i), 0.566 - [0.044, 0.053, 0.051, 0.04][i]!, 0.028 + z * 1.12], 0.0098, 0.0083)),
      capsule([s * 0.414, 0.606, 0.055], [s * 0.406, 0.562, 0.079], 0.0112, 0.0092),
    );
    this.add("handL", hand(1), [0.35, 0.48, -0.04], [0.49, 0.69, 0.11], 0.0036 * k, weigher(segs, ["handL", "foreL"], 0.03), "skin");
    this.add("handR", hand(-1), [-0.49, 0.48, -0.04], [-0.35, 0.69, 0.11], 0.0036 * k, weigher(segs, ["handR", "foreR"], 0.03), "skin");
    const sleeve = (s: number): Sdf => union(0.03, capsule([s * 0.135, 1.025, 0], [s * 0.275, 0.83, 0], 0.062 * w ** 0.4, 0.056), capsule([s * 0.275, 0.83, 0], [s * 0.375, 0.668, 0.018], 0.056, 0.05));
    const cuff = (s: number): Sdf => halfSpace(s * 0.52, -0.85, 0.05, s * 0.52 * s * 0.392 - 0.85 * 0.645 + 0.001);
    const hem = b.skirt ? 0.5 : 0.62;
    const trunk = union(0.07,
      egg([0, 0.985, -0.004], [0.158 * w, 0.115, 0.1 * w]),
      egg([0, 0.84, 0.012 * b.belly], [0.158 * w, 0.2, (0.1 + 0.03 * b.belly) * w]),
      egg([0, 0.68, 0.006], [0.172 * w, 0.17, 0.128 * w]),
      ...(b.skirt ? [capsule([0.05, 0.62, 0], [0.066, 0.5, 0.004], 0.115 * w, 0.118 * w), capsule([-0.05, 0.62, 0], [-0.066, 0.5, 0.004], 0.115 * w, 0.118 * w)] : []),
    );
    const collar = egg([0, 1.088, -0.004], [0.075, 0.03, 0.07]);
    const hoody = b.hood ? union(0.03, egg([0, 1.085, -0.075], [0.12, 0.075, 0.075]), egg([0, 1.075, 0.02], [0.095, 0.04, 0.08])) : collar;
    const coat = both(union(0.035, trunk, ...[1, -1].map((s) => unlift(s, both(sleeve(s), cuff(s), 0.006))), hoody), halfSpace(0, -1, 0, -hem), 0.012);
    const reach = segs.map(([n, f]): [string, Sdf] => [n, /^(arm|fore)/.test(n) ? unlift(n.endsWith("L") ? 1 : -1, f) : f]);
    this.add("coat", coat, [-0.6, hem - 0.03, -0.24], [0.6, 1.17, 0.26], 0.0092 * k, weigher(reach, upper, (y) => 0.075 + 0.045 * ramp(y, 0.72, 0.86) * (1 - ramp(y, 1.03, 1.07))), "coat", LIFT);
    const leg = (s: number): Sdf => union(0.02, capsule([s * 0.082, 0.66, 0], [s * 0.088, 0.35, 0.008], 0.082 * w, 0.064), capsule([s * 0.088, 0.35, 0.008], [s * 0.088, 0.15, 0.0], 0.064, 0.056));
    this.add("pants", union(0.02, leg(1), leg(-1), egg([0, 0.68, 0], [0.155 * w, 0.09, 0.11 * w])), [-0.24, 0.08, -0.2], [0.24, 0.8, 0.2], 0.0095 * k, weigher(segs, ["hips", "legL", "shinL", "legR", "shinR"], 0.06), "pants");
    const boot = (s: number): Sdf => both(union(0.03, capsule([s * 0.088, 0.225, 0], [s * 0.088, 0.075, 0.0], 0.069, 0.057), egg([s * 0.09, 0.042, 0.052], [0.056, 0.05, 0.112])), halfSpace(0, 1, 0, 0.235), 0.01);
    this.add("shoeL", both(boot(1), halfSpace(0, -1, 0, 0), 0.008), [0.0, -0.02, -0.1], [0.18, 0.26, 0.2], 0.0075 * k, weigher(segs, ["shinL", "footL"], 0.04), "shoe");
    this.add("shoeR", both(boot(-1), halfSpace(0, -1, 0, 0), 0.008), [-0.18, -0.02, -0.1], [0.0, 0.26, 0.2], 0.0075 * k, weigher(segs, ["shinR", "footR"], 0.04), "shoe");
    const solid = weigher(segs, ["head"], 1);
    const tools = { union, egg, capsule, cutBy, halfSpace };
    this.add("hair", b.hair(tools), [-0.25, 1.08, -0.25], [0.25, b.cap ? 1.55 : 1.62, 0.21], b.cap ? 0.0068 * k : 0.0062, solid, "hair");
    if (b.crown) this.add("crown", b.crown(tools), [-0.25, 1.2, -0.25], [0.25, 1.55, 0.21], 0.0068 * k, solid, "hair");
    if (b.cap) {
      mats.cap = material({ inks: ink(b.inks.cap!), paint: `
        float cy=(vLocal.y-1.335)-(vLocal.z*.16);
        float ga=atan(vLocal.x,vLocal.z)*14.;float gather=step(.32,abs(fract(ga+hash1(vec2(floor(ga),3.))*.5)-.5))*step(.034,cy)*step(cy,.05+.02*hash1(vec2(floor(ga),7.)))*step(-.02,vLocal.z);
        shade=mix(shade,shade*.93,gather);base=mix(base,mix(base,shade,.55),gather);
        float band=step(cy,.030)*step(-.02,cy);
        if(band>.5&&vMat<.5){base=mix(base,vec3(.45,.62,.80),step(.021,cy)+step(cy,.0045));shade=mix(shade,vec3(.30,.40,.60),step(.021,cy)+step(cy,.0045));}
        if(cy>.034&&vLocal.z<.02){vec2 mg=abs(fract(vec2(atan(vLocal.x,-vLocal.z)*9.,vLocal.y*62.))-.5);float mk=step(.40,max(mg.x,mg.y));base=mix(base,base*vec3(.80,.85,.93),mk);}` });
      mats.cap.uniforms.uPartLines!.value = 0;
      const tilt = halfSpace(0, -1, 0.16, -1.33);
      const dome = both(union(0.05, egg([0, 1.36, -0.018], [0.17, 0.112, 0.172]), egg([0.02, 1.4, -0.055], [0.142, 0.092, 0.125])), tilt, 0.014);
      const brim = both(both(egg([0, 1.36, 0.12], [0.128, 0.05, 0.108]), halfSpace(0, 1, 0.22, 1.385), 0.006), halfSpace(0, -1, -0.1, -1.355), 0.006);
      this.add("cap", union(0.008, dome, brim), [-0.2, 1.28, -0.22], [0.2, 1.53, 0.26], 0.0068 * k, weigher(segs, ["hat"], 1), "cap");
    }
    void all;
    this.look({});
  }

  private add(name: string, f: Sdf, lo: V3, hi: V3, h: number, w: (x: number, y: number, z: number) => [number, number][], mat: string, lift = 0): void {
    const m = this.doll.skin(skinned(net(f, lo, hi, h), 0, w), this.mats[mat]!, lift);
    this.parts[name] = m;
  }

  look(m: Mien): void {
    const key = JSON.stringify(m);
    this.mats.skin!.uniforms.uPale!.value = m.pale ?? 0;
    if (key === this.shown) return;
    this.shown = key;
    const g = this.canvas.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 1024, 1024);
    const s = 1024 / FS;
    g.setTransform(s, 0, 0, -s, -F0 * s, 1024 + F1 * s);
    g.lineCap = "round";
    g.lineJoin = "round";
    this.build.face(g, m);
    this.tex.needsUpdate = true;
  }

  hat(o: { off?: boolean; up?: number; pitch?: number } = {}): void {
    const b = this.doll.bones.hat!, up = o.up ?? 0;
    b.position.copy(this.doll.rest.hat!).y += up;
    b.rotation.set(((o.pitch ?? 0) * Math.PI) / 180, 0, 0);
    if (this.parts.cap) this.parts.cap.visible = !o.off;
    if (this.parts.crown) this.parts.crown.visible = !!o.off || up > 0.03;
  }

  pose(p: DollPose, m?: Mien): void {
    this.hat();
    this.doll.pose({ ...p, size: (p.size ?? 1) * this.build.size });
    this.doll.bones.head!.scale.setScalar(this.build.bighead ?? 1.06);
    if (m) this.look(m);
  }
}

export const HEAD_AT = HEAD_C;

const LINE = "#4a2a2c";
export interface Features {
  gap: number;
  y: number;
  r: number;
  brow: string;
  browW: number;
  glasses?: boolean;
  stubble?: boolean;
  aged?: boolean;
  lash?: boolean;
}

export function features(o: Features): (g: CanvasRenderingContext2D, m: Mien) => void {
  return (g, m) => {
    const P = (list: [number, number][], w: number, color = LINE, close = false, fill?: string): void => {
      g.beginPath();
      list.forEach(([x, y], i) => {
        if (i === 0) g.moveTo(x, y);
        else if (i === 1 && list.length === 3) g.quadraticCurveTo(list[1]![0], list[1]![1], list[2]![0], list[2]![1]);
        else if (list.length !== 3) g.lineTo(x, y);
      });
      if (close) g.closePath();
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w > 0) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.stroke();
      }
    };
    const E = (x: number, y: number, a: number, b: number, fill: string, r = 0): void => {
      g.beginPath();
      g.ellipse(x, y, a, b, r, 0, 7);
      g.fillStyle = fill;
      g.fill();
    };
    const blush = m.blush ?? 0.55;
    for (const s of [1, -1]) {
      const q = g.createRadialGradient(s * 0.066, 1.226, 0.002, s * 0.066, 1.226, 0.03);
      q.addColorStop(0, `rgba(232,110,92,${0.5 * blush})`);
      q.addColorStop(0.7, `rgba(232,110,92,${0.32 * blush})`);
      q.addColorStop(1, "rgba(232,110,92,0)");
      g.fillStyle = q;
      g.fillRect(s * 0.066 - 0.04, 1.19, 0.08, 0.075);
      for (const i of [-1, 0, 1]) P([[s * 0.066 + i * 0.0085 + 0.0025, 1.2325], [s * 0.066 + i * 0.0085 - 0.0025, 1.2215]], 0.0022, `rgba(190,72,66,${0.75 * blush})`);
    }
    const y = o.y, r = o.r, gx = o.gap;
    const lk = m.look ?? [0, 0];
    for (const s of [1, -1]) {
      const e = m.eyes === "peek" ? (s > 0 ? "half" : "sleep") : m.eyes ?? "open";
      const x = s * gx;
      if (e === "open" || e === "half" || e === "wide" || e === "far") {
        const a = r * (e === "wide" ? 0.8 : 0.78), b = r * (e === "half" ? 0.62 : e === "wide" ? 1.25 : 1.12);
        if (e === "wide") {
          E(x, y, r * 1.55, r * 1.75, "#fffaf2");
          g.lineWidth = 0.0032;
          g.strokeStyle = LINE;
          g.stroke();
          E(x + lk[0] * r * 0.7, y + lk[1] * r * 0.7, r * 0.55, r * 0.62, "#2a1a20");
        } else {
          g.save();
          if (e === "half") {
            g.beginPath();
            g.rect(x - 0.05, y - 0.05, 0.1, 0.05 + r * 0.1);
            g.clip();
          }
          E(x + lk[0] * r * 0.8, y + lk[1] * r * 0.6, a, b * (e === "half" ? 1.5 : 1), "#2a1a20");
          E(x + lk[0] * r * 0.8 + r * 0.24, y + lk[1] * r * 0.6 + r * 0.42, r * 0.24, r * 0.28, "#fff8ee");
          g.restore();
          if (e === "half") P([[x - s * r * 1.35, y + r * 0.05], [x, y + r * 0.42], [x + s * r * 1.5, y - r * 0.02]], 0.0046);
          else P([[x - s * r * 1.05, y + r * 1.2], [x + s * r * 0.3, y + r * 1.92], [x + s * r * 1.55, y + r * 0.92]], 0.0038);
        }
        if (o.lash) P([[x + s * r * 1.35, y + r * 1.0], [x + s * r * 2.0, y + r * 1.05], [x + s * r * 2.25, y + r * 1.3]], 0.003);
      } else if (e === "sleep") {
        P([[x - r * 1.5, y - r * 0.05], [x, y - r * 1.35], [x + r * 1.5, y - r * 0.05]], 0.0052);
        P([[x + s * r * 1.35, y - r * 0.2], [x + s * r * 1.9, y - r * 0.5], [x + s * r * 2.1, y - r * 0.55]], 0.003);
      } else if (e === "smile") {
        P([[x - r * 1.5, y - r * 0.55], [x, y + r * 1.35], [x + r * 1.5, y - r * 0.55]], 0.0056);
      } else if (e === "tight") {
        P([[x - s * r * 1.4, y + r * 1.0], [x + s * r * 0.9, y]], 0.0054);
        P([[x - s * r * 1.4, y - r * 1.0], [x + s * r * 0.9, y]], 0.0054);
        g.beginPath();
        g.moveTo(x + s * r * 1.4, y + r * 1.0);
        g.lineTo(x - s * r * 0.8, y);
        g.lineTo(x + s * r * 1.4, y - r * 1.0);
        g.strokeStyle = LINE;
        g.lineWidth = 0.0054;
        g.stroke();
      } else if (e === "dizzy") {
        g.beginPath();
        for (let i = 0; i < 40; i++) {
          const a = i * 0.42, d = r * 1.5 * (i / 40);
          g.lineTo(x + Math.cos(a * s) * d, y + Math.sin(a * s) * d);
        }
        g.strokeStyle = LINE;
        g.lineWidth = 0.004;
        g.stroke();
      }
      if (o.aged) {
        P([[x + s * r * 2.3, y + r * 0.35], [x + s * r * 2.7, y + r * 0.45], [x + s * r * 3.0, y + r * 0.75]], 0.0019, "rgba(150,86,72,.75)");
        P([[x + s * r * 2.3, y - r * 0.25], [x + s * r * 2.7, y - r * 0.35], [x + s * r * 3.0, y - r * 0.6]], 0.0019, "rgba(150,86,72,.75)");
        P([[x - s * r * 0.9, y - r * 1.75], [x + s * r * 0.2, y - r * 2.2], [x + s * r * 1.2, y - r * 1.8]], 0.0019, "rgba(150,86,72,.5)");
        P([[s * 0.026, 1.249], [s * 0.041, 1.236], [s * 0.043, 1.219]], 0.0021, "rgba(160,88,72,.7)");
      }
      const by = y + r * 3.1 + (m.lift ?? 0) * r * 1.2, tl = (m.brow ?? 0) * r * 0.9;
      P([[x - s * r * 1.35, by - tl * 1], [x + s * r * 0.4, by + r * 0.62], [x + s * r * 1.9, by - r * 0.25 + tl * 0.7]], o.browW, o.brow);
      if (o.glasses) {
        g.beginPath();
        g.roundRect(x - 0.031, y - 0.024, 0.062, 0.05, 0.016);
        g.fillStyle = "rgba(230,245,255,.35)";
        g.fill();
        g.lineWidth = 0.0046;
        g.strokeStyle = "#26232e";
        g.stroke();
        P([[x + s * 0.031, y + 0.006], [x + s * 0.06, y + 0.01], [x + s * 0.08, y + 0.01]], 0.0046, "#26232e");
      }
    }
    if (o.glasses) P([[-gx + 0.031, y + 0.004], [0, y + 0.012], [gx - 0.031, y + 0.004]], 0.0046, "#26232e");
    P([[-0.0105, 1.2525], [0.001, 1.2455], [0.0125, 1.2525]], 0.003, "rgba(150,70,60,.8)");
    const my = 1.202, k = m.mouth ?? "line", op = m.open ?? 1;
    const wide = (w: number, h: number, c: number, tongue = true): void => {
      const q = new Path2D();
      q.moveTo(-w, my + c);
      q.quadraticCurveTo(0, my + c * 0.4 + 0.002, w, my + c);
      q.bezierCurveTo(w * 1.05, my - h * 0.9, w * 0.5, my - h * 1.25, 0, my - h * 1.25);
      q.bezierCurveTo(-w * 0.5, my - h * 1.25, -w * 1.05, my - h * 0.9, -w, my + c);
      q.closePath();
      g.fillStyle = "#7c2430";
      g.fill(q);
      g.save();
      g.clip(q);
      if (tongue) E(0, my - h * 1.2, w * 0.72, h * 0.55, "#e07a78");
      g.restore();
      g.strokeStyle = LINE;
      g.lineWidth = 0.0034;
      g.stroke(q);
    };
    if (k === "line") P([[-0.017, my + 0.0005], [0.0, my - 0.005], [0.018, my + 0.0015]], 0.0042);
    else if (k === "flat") P([[-0.015, my], [0.0, my], [0.015, my]], 0.0042);
    else if (k === "smile") {
      P([[-0.027, my + 0.006], [0, my - 0.0165], [0.027, my + 0.006]], 0.0044);
      for (const s of [1, -1]) P([[s * 0.0245, my + 0.0095], [s * 0.0305, my + 0.007], [s * 0.031, my + 0.0015]], 0.0028);
    } else if (k === "grin") wide(0.03, 0.024 * op, 0.006);
    else if (k === "o") {
      E(0, my - 0.004, 0.0088, 0.0105 * op + 0.002, "#7c2430");
      g.strokeStyle = LINE;
      g.lineWidth = 0.0034;
      g.stroke();
    } else if (k === "a") wide(0.0185, 0.005 + 0.019 * op, 0.002);
    else if (k === "i") wide(0.022, 0.004 + 0.008 * op, 0.0035, false);
    else if (k === "yawn") {
      E(0, my - 0.012, 0.022, 0.032 * op + 0.002, "#7c2430");
      E(0, my - 0.03, 0.0145, 0.012 * op, "#e07a78");
      g.beginPath();
      g.ellipse(0, my - 0.012, 0.022, 0.032 * op + 0.002, 0, 0, 7);
      g.strokeStyle = LINE;
      g.lineWidth = 0.0036;
      g.stroke();
    } else if (k === "sleep") {
      E(0.004, my - 0.004, 0.0105, 0.004 + 0.0055 * op, "#7c2430");
      g.strokeStyle = LINE;
      g.lineWidth = 0.0032;
      g.stroke();
    } else if (k === "shout") {
      const q = new Path2D();
      q.moveTo(-0.036, my + 0.012);
      q.bezierCurveTo(-0.02, my + 0.024, 0.02, my + 0.024, 0.036, my + 0.012);
      q.bezierCurveTo(0.042, my - 0.04 * op, 0.024, my - 0.055 * op, 0, my - 0.055 * op);
      q.bezierCurveTo(-0.024, my - 0.055 * op, -0.042, my - 0.04 * op, -0.036, my + 0.012);
      q.closePath();
      g.fillStyle = "#6e1c2a";
      g.fill(q);
      g.save();
      g.clip(q);
      g.fillStyle = "#fff6ea";
      g.fillRect(-0.05, my + 0.006, 0.1, 0.02);
      E(0, my - 0.05 * op, 0.024, 0.024, "#e07a78");
      g.restore();
      g.strokeStyle = LINE;
      g.lineWidth = 0.004;
      g.stroke(q);
    } else if (k === "wave") {
      g.beginPath();
      for (let i = 0; i <= 24; i++) g.lineTo(-0.026 + (0.052 * i) / 24, my - 0.002 + Math.sin(i * 0.95) * 0.0042);
      g.strokeStyle = LINE;
      g.lineWidth = 0.0044;
      g.stroke();
    } else if (k === "pout") P([[-0.014, my - 0.005], [0, my + 0.0055], [0.014, my - 0.005]], 0.0044);
    if (o.stubble) for (let i = 0; i < 90; i++) {
      const a = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1, b = Math.abs(Math.sin(i * 311.7) * 24634.6) % 1;
      const x = (a - 0.5) * 0.12, q = 1.158 + b * 0.05 + Math.abs(x) * 0.35;
      if (Math.hypot(x, q - my) > 0.024) P([[x, q], [x + 0.001, q - 0.0035]], 0.0016, "rgba(70,50,60,.55)");
    }
    if (m.sweat) for (const [x, q] of [[0.085, 1.31], [-0.092, 1.275]] as [number, number][]) {
      g.beginPath();
      g.moveTo(x, q + 0.02);
      g.quadraticCurveTo(x + 0.011, q - 0.002, x, q - 0.006);
      g.quadraticCurveTo(x - 0.011, q - 0.002, x, q + 0.02);
      g.fillStyle = "#cfeeff";
      g.fill();
      g.strokeStyle = "#5a86a8";
      g.lineWidth = 0.0024;
      g.stroke();
    }
    if (m.tear) E(gx + r * 1.3, y - r * 1.1, 0.0042, 0.0052, "#d6f1ff");
  };
}

const perm: Build["hair"] = ({ union: u, egg: e, cutBy: c, halfSpace: h }) => {
  const list: Sdf[] = [];
  for (let i = 0; i < 15; i++) {
    const a = ((i / 14) * 1.5 - 0.75) * Math.PI + Math.PI;
    const j = Math.sin(i * 12.9) * 0.5;
    const R = 0.137;
    list.push(e([Math.sin(a) * R, 1.262 + j * 0.022 + (i % 2) * 0.034, Math.cos(a) * R * 0.98 - 0.006], [0.043, 0.041, 0.043]));
    if (i > 1 && i < 13) list.push(e([Math.sin(a + 0.1) * R * 0.92, 1.202 + j * 0.014, Math.cos(a + 0.1) * R * 0.95 - 0.006], [0.038, 0.034, 0.038]));
  }
  list.push(e([0.045, 1.362, 0.104], [0.032, 0.018, 0.026]), e([-0.045, 1.362, 0.104], [0.032, 0.018, 0.026]));
  list.push(e([0, 1.31, -0.02], [0.14, 0.12, 0.144]));
  void h;
  return c(u(0.012, ...list), e([0, 1.255, 0.1], [0.108, 0.108, 0.12]), 0.01);
};

const curls: Build["hair"] = ({ union: u, egg: e, cutBy: c }) => {
  const list: Sdf[] = [e([0, 1.325, -0.018], [0.143, 0.139, 0.148])];
  for (const [row, [lat, n, size]] of ([[4, 1, 0.05], [30, 7, 0.046], [56, 11, 0.045], [80, 14, 0.043]] as [number, number, number][]).entries()) for (let i = 0; i < n; i++) {
    const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2, b = (lat * Math.PI) / 180, j = Math.sin(i * 12.9 + row * 5.1);
    const y = 1.325 + Math.cos(b) * 0.132 + j * 0.007;
    if (Math.cos(a) > 0.1 && y < 1.375) continue;
    const R = size * (1 + j * 0.08);
    list.push(e([Math.sin(b) * Math.sin(a) * 0.139, y, -0.014 + Math.sin(b) * Math.cos(a) * 0.141], [R, R * 0.92, R]));
  }
  return c(u(0.01, ...list), e([0, 1.258, 0.105], [0.108, 0.112, 0.12]), 0.01);
};

export const inagaki = (): Person => new Person({
  size: 1, wide: 1.1, belly: 1.2, skirt: true, cap: true, bighead: 1.13,
  inks: {
    skin: { base: 0xf8d2ae, shade: 0xe09c7c }, coat: { base: 0xf4f3ee, shade: 0xb3b4cf, line: 0.95 }, trim: { base: 0x7fa6cf },
    pants: { base: 0x8d97a8, shade: 0x5d6480 }, shoe: { base: 0xf6f5f0, shade: 0xaeb0cc }, hair: { base: 0x5a4038, shade: 0x35252c, hi: 0x93705c, gloss: 0.7 }, cap: { base: 0xfbfbf8, shade: 0xb9bfdc },
  },
  hair: perm,
  crown: curls,
  coatPaint: `
    float fz=step(0.,vLocal.z);
    float neckd=length(vec2(vLocal.x,(vLocal.y-1.088)*1.6));
    float seam=step(abs(vLocal.x-.006),.0017)*fz*step(vLocal.y,1.05);
    float pk=0.;vec2 pq=abs(vec2(abs(vLocal.x)-.088,vLocal.y-.655))-vec2(.046,.05);float pd=max(pq.x,pq.y);pk=step(abs(pd),.0016)*fz;
    float bt=0.;for(int i=0;i<5;i++){bt=max(bt,step(length(vec2(vLocal.x-.02,vLocal.y-(1.0-float(i)*.098))),.0075)*fz);}
    vec2 aq=vec2(abs(vLocal.x)-${ARM[0]},vLocal.y-${ARM[1]});aq=vec2(${ARM[0]},${ARM[1]})+vec2(dot(aq,vec2(${Math.cos(LIFT).toFixed(5)},${Math.sin(LIFT).toFixed(5)})),dot(aq,vec2(${(-Math.sin(LIFT)).toFixed(5)},${Math.cos(LIFT).toFixed(5)})));
    float cu=step(.0,dot(vec2(aq.x-.352,-(aq.y-.71)),vec2(.52,.85)))*step(.25,aq.x);
    float col=step(1.066,vLocal.y)*step(abs(vLocal.x),.09);
    base=mix(base,uBase[1],max(cu,col));shade=mix(shade,uShade[1],max(cu,col));
    base=mix(base,shade*.8,max(seam,pk));shade=mix(shade,shade*.75,max(seam,pk));
    base=mix(base,uBase[1],bt);shade=mix(shade,uShade[1],bt);`,
  face: features({ gap: 0.05, y: 1.283, r: 0.0118, brow: "#6b4a40", browW: 0.0052, aged: true, lash: false }),
});

const scalp = ({ union: u, egg: e, cutBy: c, halfSpace: h }: Tools, ...top: Sdf[]): Sdf => {
  const cap = u(0.03, e([0, 1.336, -0.012], [0.1405, 0.126, 0.147]), e([0, 1.27, -0.045], [0.1325, 0.098, 0.1]));
  const face = u(0.02, e([0, 1.243, 0.108], [0.114, 0.104, 0.122]), ...[1, -1].map((s) => e([s * 0.142, 1.246, 0.006], [0.036, 0.05, 0.034])));
  return c(c(u(0.02, cap, ...top), face, 0.006), h(0, 1, -0.3, 1.2), 0.008);
};
const locks = ({ capsule: k }: Tools, r1: number, r2: number, ...list: readonly [V3, V3][]): Sdf[] => list.map(([a, b]) => k(a, b, r1, r2));
const ring = (y: number, k: number): string => `
    float ha=atan(vLocal.x,vLocal.z+.02);
    float zig=abs(fract(ha*2.9+.2)-.5)*2.,zag=abs(fract(ha*7.1)-.5)*2.;
    float hr=abs(vLocal.y-(${y.toFixed(3)}+zig*.016-zag*.007));
    base=mix(base,hi,step(hr,.0075+.003*zag)*step(.22,fract(ha*.9+.35))*${k.toFixed(2)});`;

export const shouter = (): Person => new Person({
  size: 1.12, wide: 1.12, belly: 0.5, skirt: false, fine: 1.25,
  inks: { skin: { base: 0xefb98a, shade: 0xc07d5c }, coat: { base: 0x5f8f5a, shade: 0x365a4e }, trim: { base: 0xf0e6c8 }, pants: { base: 0x4a5064 }, shoe: { base: 0x5a3a2c }, hair: { base: 0x2f2936, shade: 0x19161f, hi: 0x6f6684 } },
  hair: (t) => t.union(0.008,
    scalp(t, t.cutBy(t.egg([0, 1.392, -0.006], [0.143, 0.12, 0.146]), t.halfSpace(0, -1, 0, -1.462), 0.02)),
    ...locks(t, 0.021, 0.006, ...([-0.088, -0.054, -0.018, 0.02, 0.056, 0.09] as const).map((x, i): [V3, V3] => [[x * 0.92, 1.388, 0.128 - x * x * 5], [x + 0.006, 1.336 - 0.008 * (i % 2), 0.134 - x * x * 5.4]])),
    ...locks(t, 0.019, 0.009, ...[1, -1].map((q): [V3, V3] => [[q * 0.127, 1.33, 0.034], [q * 0.126, 1.246, 0.04]])),
  ),
  hairPaint: ring(1.42, 0.55),
  face: features({ gap: 0.052, y: 1.285, r: 0.0125, brow: "#2b2530", browW: 0.012, stubble: true }),
});

export const clerk = (): Person => new Person({
  size: 1.12, wide: 0.92, belly: 0.4, skirt: false, fine: 1.25,
  inks: { skin: { base: 0xf6d3b0, shade: 0xd09c86 }, coat: { base: 0x4d5a78, shade: 0x2c3352 }, trim: { base: 0xf5f3ee }, pants: { base: 0x3c465e }, shoe: { base: 0x2a2630 }, hair: { base: 0x2c2a3a, shade: 0x171524, hi: 0x707494 } },
  hair: (t) => t.union(0.006,
    t.cutBy(scalp(t, t.egg([-0.03, 1.4, 0.02], [0.116, 0.062, 0.112])), t.egg([0.004, 1.322, 0.132], [0.096, 0.082, 0.082]), 0.008),
    t.egg([0.09, 1.374, 0.0], [0.049, 0.06, 0.092]),
    ...locks(t, 0.03, 0.011, [[0.03, 1.43, 0.07], [-0.088, 1.39, 0.108]], [[0.0, 1.43, 0.06], [-0.118, 1.352, 0.074]]),
    ...locks(t, 0.013, 0.004, [[0.012, 1.42, 0.098], [-0.026, 1.352, 0.143]], [[-0.03, 1.41, 0.102], [-0.068, 1.356, 0.134]]),
    ...locks(t, 0.022, 0.009, [[0.078, 1.41, 0.07], [0.12, 1.342, 0.052]]),
    ...locks(t, 0.018, 0.008, ...[1, -1].map((q): [V3, V3] => [[q * 0.127, 1.335, 0.034], [q * 0.1265, 1.262, 0.036]])),
  ),
  hairPaint: ring(1.418, 0.5),
  coatPaint: `
    float fz=step(0.,vLocal.z);
    float vy=(1.08-vLocal.y);
    float v=step(abs(vLocal.x),.052-vy*.26)*fz*step(0.,vy);
    base=mix(base,uBase[1],v);shade=mix(shade,uShade[1],v);
    float tie=step(abs(vLocal.x),.012+vy*.03)*step(vy,.19)*fz*step(.0,vy);
    base=mix(base,vec3(.78,.22,.24),tie*v);shade=mix(shade,vec3(.5,.12,.24),tie*v);
    float lap=step(abs(abs(vLocal.x)-(.056-vy*.26)),.0022)*fz*step(0.,vy)*step(vy,.21);
    base=mix(base,shade*.7,lap);`,
  face: features({ gap: 0.05, y: 1.28, r: 0.0112, brow: "#2a2632", browW: 0.006, glasses: true }),
});

export const student = (): Person => new Person({
  size: 1.13, wide: 0.94, belly: 0.3, skirt: false, hood: true, fine: 1.25,
  inks: { skin: { base: 0xf3c69c, shade: 0xcb8a6c }, coat: { base: 0xe26a4a, shade: 0x9c3650 }, trim: { base: 0xffffff }, pants: { base: 0x3e4c74 }, shoe: { base: 0xf0f0f0 }, hair: { base: 0xf4d070, shade: 0xd59a58, hi: 0xfff4c4 } },
  hair: (t) => t.union(0.012,
    scalp(t, ...locks(t, 0.054, 0.009,
      [[0, 1.4, 0.05], [0.082, 1.508, 0.112]], [[0.064, 1.39, 0.03], [0.176, 1.452, 0.066]], [[-0.064, 1.4, 0.035], [-0.03, 1.548, 0.064]],
      [[0.01, 1.41, -0.03], [0.1, 1.532, -0.03]], [[0.084, 1.35, -0.03], [0.196, 1.372, -0.05]], [[-0.085, 1.38, -0.025], [-0.12, 1.51, -0.012]],
      [[0.02, 1.38, -0.085], [0.094, 1.47, -0.158]], [[-0.06, 1.38, -0.08], [-0.058, 1.512, -0.13]], [[0.065, 1.32, -0.085], [0.142, 1.33, -0.17]],
      [[-0.05, 1.32, -0.095], [-0.062, 1.38, -0.2]], [[0.01, 1.275, -0.09], [0.034, 1.268, -0.192]], [[-0.09, 1.335, -0.03], [-0.186, 1.402, -0.05]],
    )),
    ...locks(t, 0.032, 0.007, [[0.055, 1.24, -0.095], [0.08, 1.178, -0.135]], [[-0.05, 1.24, -0.095], [-0.072, 1.172, -0.133]], [[0, 1.235, -0.105], [0.004, 1.162, -0.146]]),
    ...locks(t, 0.03, 0.007, [[-0.068, 1.4, 0.078], [-0.108, 1.318, 0.1]], [[-0.03, 1.41, 0.098], [-0.056, 1.326, 0.136]], [[0.012, 1.412, 0.102], [0.01, 1.318, 0.144]], [[0.052, 1.405, 0.092], [0.072, 1.326, 0.128]], [[0.086, 1.39, 0.066], [0.12, 1.31, 0.082]]),
  ),
  hairPaint: ring(1.375, 0.7),
  coatPaint: `
    float fz=step(0.,vLocal.z);
    float str=(step(abs(abs(vLocal.x)-.028),.004)*step(.95,vLocal.y)*step(vLocal.y,1.04)+step(abs(vLocal.y-.72),.0017)*step(abs(vLocal.x),.1))*fz;
    base=mix(base,uBase[1],clamp(str,0.,1.));`,
  face: features({ gap: 0.052, y: 1.283, r: 0.0125, brow: "#a87434", browW: 0.007 }),
});
