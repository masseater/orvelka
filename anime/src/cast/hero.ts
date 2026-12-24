import * as THREE from "three";
import { ball, box, mesh } from "../geom.ts";
import { cushion } from "../props.ts";
import { type Face, type Pose, Rig, type V3, forged } from "../rig.ts";
import { printed } from "../sets/prop.ts";
import { type Ink, dress, hex, light, material } from "../shade.ts";

const INKY = "#23222c";

const STROKES: [number, number, number, number][] = [[0.08, 0.06, 0.94, 0.03], [0.5, 0.05, 0.52, 0.95], [0.52, 0.48, 0.88, 0.46], [0.2, 0.42, 0.22, 0.95], [0.0, 0.97, 1.0, 0.93]];
function tally(g: CanvasRenderingContext2D, w: number, count = 31, last = 1): void {
  g.strokeStyle = INKY;
  g.lineCap = "round";
  g.lineJoin = "round";
  const mark = (x: number, y: number, s: number, n: number, k: number): void => {
    g.lineWidth = s * 0.13;
    STROKES.slice(0, Math.ceil(n)).forEach(([a, b, c0, d0], i) => {
      const u = Math.min(1, n - i), c = a + (c0 - a) * u, d = b + (d0 - b) * u;
      const j = (q: number): number => Math.sin(k * 7.1 + i * 3.3 + q * 5.7) * 0.03;
      g.beginPath();
      g.moveTo(x + (a + j(1)) * s, y + (b + j(2)) * s);
      g.quadraticCurveTo(x + ((a + c) / 2 + j(3)) * s, y + ((b + d) / 2 + j(4)) * s, x + (c + j(5)) * s, y + (d + j(6)) * s);
      g.stroke();
    });
  };
  const all = count - 1 + last;
  for (let i = 0; i < Math.ceil(all / 5); i++) mark(...spotOf(i, w), w * 0.165, Math.min(5, all - i * 5), i);
}
const spotOf = (i: number, w: number): [number, number] => [w * (0.07 + (i % 4) * 0.215), w * (0.06 + Math.floor(i / 4) * 0.265)];
const PLATE = 2.7;
export function tallyPoint(count: number, k: number): V3 {
  const i = Math.floor((count - 1) / 5), n = (count - 1) % 5, [x, y] = spotOf(i, 1), q = STROKES[n]!;
  const u = x + 0.165 * (q[0] + (q[2] - q[0]) * k), v = y + 0.165 * (q[1] + (q[3] - q[1]) * k);
  return [2.74, 0.1 + PLATE * 0.297 - v * PLATE, (0.5 - u) * PLATE];
}

const sheet = (key: string, g: CanvasRenderingContext2D, w: number, h: number): void => {
  const text = (t: string, font: string, size: number, x: number, y: number, color = INKY, sx = 1): void => {
    g.save();
    g.translate(x, y);
    g.scale(sx, 1);
    g.font = `${size}px ${font}`;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t, 0, 0);
    g.restore();
  };
  g.clearRect(0, 0, w, h);
  if (key.startsWith("tally") || key === "logo") return;
  if (key.startsWith("logo")) {
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(0.583, 1);
    g.lineWidth = w * 0.07;
    g.strokeStyle = INKY;
    g.beginPath();
    g.arc(0, 0, w * 0.41, 0, 7);
    g.stroke();
    g.restore();
    text("解", "Dela", h * 0.56, w / 2, h * 0.5, INKY, 0.583);
  } else if (key === "31") text("31", "Dela", h * 0.86, w / 2, h * 0.52, INKY, 0.72);
  else if (key === "plate") text("解体専用", "Dela", h * 0.78, w / 2, h * 0.52, INKY, 0.27);
  else if (key === "caution") {
    g.fillStyle = "#f6f2e4";
    g.fillRect(0, 0, w, h);
    text("うしろに立つな", "ZenK", h * 0.74, w / 2, h * 0.5, "#c4281f", 0.185);
  } else if (key === "fly") {
    g.fillStyle = "#c4281f";
    g.fillRect(0, 0, w, h);
    text("飛びます", "ZenK", h * 0.36, w / 2, h * 0.34, "#fff6e2", 0.64);
    g.fillStyle = "#fff6e2";
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.93);
    g.lineTo(w * 0.3, h * 0.6);
    g.lineTo(w * 0.7, h * 0.6);
    g.fill();
  } else if (key === "side") {
    g.fillStyle = "#f6f2e4";
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.47, 0, 7);
    g.fill();
    text("乗員", "ZenK", h * 0.27, w / 2, h * 0.33);
    text("1名", "Dela", h * 0.32, w / 2, h * 0.66);
  }
};

const VISOR_HEAD = /* glsl */ `
uniform vec4 uEye,uEye2;uniform vec3 uEyeA,uEyeB;uniform sampler2D uMirror;uniform float uMirrorOn;
vec2 eyeAt(vec2 p,float side){
  p-=vec2(side*.74+uEye2.x*.2,.98+uEye2.y*.14);
  float r=.41*uEye.w;
  float d=length(p)-r;
  float up=p.y-r*(1.-2.*uEye.x)-uEye.z*p.x*side;
  float lo=-(p.y+r*(1.-2.*uEye.y))+p.x*p.x*.5*uEye.y;
  float e=max(d,max(up,lo));
  vec2 q=p-vec2(0.,-.16);
  float arc=max(abs(length(q)-.36)-.075,-(q.y-.06));
  float o=mix(e,arc,step(.5,uEye2.w));
  float core=uEye2.w>.5?1.:smoothstep(r*1.0,r*.2,length(p));
  return vec2(o,core);
}
`;
const VISOR = /* glsl */ `
  vec2 vp=vLocal.xy;
  base=mix(vec3(.05,.06,.10),vec3(.11,.13,.20),smoothstep(.3,1.6,vp.y));
  shade=base;hi=base;
  float str=vp.x*.82+vp.y*.95;
  float band=smoothstep(.0,.02,.13-abs(str+.05))+smoothstep(.0,.02,.035-abs(str+.27));
  base=mix(base,vec3(.45,.56,.72),band*.42);shade=mix(shade,vec3(.32,.4,.56),band*.42);
  if(uMirrorOn>0.){vec4 mr=texture(uMirror,vec2(vp.x/3.1+.5,(vp.y-.36)/1.24));base=mix(base,mr.rgb,mr.a*uMirrorOn);shade=base;}
  for(int s=0;s<2;s++){
    vec2 e=eyeAt(vp,s==0?1.:-1.);
    float aa=fwidth(e.x)*.7+.002;
    float on=smoothstep(aa,-aa,e.x);
    float ring=smoothstep(aa,-aa,abs(e.x+.055)-.012)*step(uEye2.w,.5);
    vec3 col=mix(uEyeB,uEyeA,smoothstep(.0,.65,e.y));
    col=mix(col,uEyeB*.6,ring*.75);
    base=mix(base,col*uEye2.z,on);shade=mix(shade,col*uEye2.z,on);
    glow=max(glow,on*uEye2.z*.75);
  }
`;
const MOUTH = /* glsl */ `
  vec2 mp=vLocal.xy;
  float cell=floor((mp.x+.65)/.13);
  float gapx=step(.16,fract((mp.x+.65)/.13))*step(abs(mp.y),.085);
  float dist=abs(cell-4.5)/5.;
  float on=gapx*step(dist,uTalk*1.15+.02*step(.02,uTalk));
  base=mix(vec3(.10,.11,.15),vec3(.2,.2,.26),gapx);shade=base*.8;
  vec3 lc=mix(vec3(1.,.72,.24),vec3(1.,.42,.2),dist);
  base=mix(base,lc,on);shade=mix(shade,lc,on);glow=on*.8;
`;

export const EYES: Record<string, Face> = {
  plain: { lid: 0.12, low: 0, tilt: 0, size: 1, smile: 0 },
  bored: { lid: 0.5, low: 0.04, tilt: 0, size: 1, smile: 0 },
  sharp: { lid: 0.3, low: 0.08, tilt: 0.34, size: 1, smile: 0 },
  wide: { lid: 0, low: 0, tilt: 0, size: 1.16, smile: 0 },
  tiny: { lid: 0, low: 0, tilt: 0, size: 0.55, smile: 0 },
  soft: { lid: 0.3, low: 0.2, tilt: -0.12, size: 1, smile: 0 },
  sad: { lid: 0.34, low: 0, tilt: -0.34, size: 1, smile: 0 },
  shut: { lid: 0.94, low: 0.02, tilt: 0, size: 1, smile: 0 },
  smile: { smile: 1, size: 1, lid: 0, low: 0, tilt: 0 },
};

export interface Sticker {
  mesh: THREE.Mesh;
  redraw: (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => void;
}
export function sticker(rig: Rig, bone: string, at: V3, n: V3, w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Sticker {
  const geo = rig.mesh.geometry, P = geo.getAttribute("position"), I = geo.index!, S = geo.getAttribute("skinIndex");
  const id = rig.head.bones.findIndex((b) => b.name === bone);
  const home = new THREE.Vector3();
  for (let b: (typeof rig.head.bones)[number] | undefined = rig.head.bones[id]; b; b = rig.head.bones.find((q) => q.name === b!.parent)) home.add(new THREE.Vector3(...b.at));
  const N = new THREE.Vector3(...n).normalize(), up0 = new THREE.Vector3(0, 1, 0);
  const R = new THREE.Vector3().crossVectors(up0, N).normalize(), U = new THREE.Vector3().crossVectors(N, R);
  const tris: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  const v = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(P, i);
  const c = new THREE.Vector3(...at);
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i);
    if (S.getX(a) !== id) continue;
    const A = v(a), B = v(I.getX(i + 1)), C = v(I.getX(i + 2));
    const f = B.clone().sub(A).cross(C.clone().sub(A));
    if (f.dot(N) <= 0) continue;
    tris.push([A, B, C]);
  }
  const g = new THREE.PlaneGeometry(w, h, 18, 12), Q = g.getAttribute("position"), ray = new THREE.Ray(), hit = new THREE.Vector3();
  for (let i = 0; i < Q.count; i++) {
    const o = c.clone().addScaledVector(R, Q.getX(i)).addScaledVector(U, Q.getY(i)).addScaledVector(N, 3);
    ray.set(o, N.clone().negate());
    let best = 9;
    for (const [A, B, C] of tris) if (ray.intersectTriangle(A, B, C, false, hit)) best = Math.min(best, hit.distanceTo(o));
    o.addScaledVector(N, -(best < 9 ? best : 3) + 0.03).sub(home);
    Q.setXYZ(i, o.x, o.y, o.z);
  }
  g.computeVertexNormals();
  const k = document.createElement("canvas");
  k.width = px;
  k.height = Math.round((px * h) / w);
  const t = new THREE.CanvasTexture(k);
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  const redraw = (d: typeof draw): void => {
    const x = k.getContext("2d")!;
    x.clearRect(0, 0, k.width, k.height);
    d(x, k.width, k.height);
    t.needsUpdate = true;
  };
  redraw(draw);
  const m = mesh(dress(g, 0), printed(t, { cel: true, line: 0 }), false);
  (m.material as THREE.ShaderMaterial).uniforms.uPartLines!.value = 0;
  rig.bones[bone]!.add(m);
  return { mesh: m, redraw };
}

function clear(geo: THREE.BufferGeometry, head: Rig["head"], bone: string, lo: V3, hi: V3): void {
  const P = geo.getAttribute("position"), S = geo.getAttribute("skinIndex"), I = geo.index!;
  const id = head.bones.findIndex((b) => b.name === bone), home: V3 = [0, 0, 0];
  for (let b: (typeof head.bones)[number] | undefined = head.bones[id]; b; b = head.bones.find((q) => q.name === b!.parent)) for (let i = 0; i < 3; i++) home[i]! += b.at[i]!;
  const inside = (v: number): boolean => S.getX(v) === id && [0, 1, 2].every((i) => P.getComponent(v, i) - home[i]! >= lo[i]! && P.getComponent(v, i) - home[i]! <= hi[i]!);
  const keep: number[] = [];
  for (let i = 0; i < I.count; i += 3) {
    const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)];
    if (!t.every(inside)) keep.push(...t);
  }
  geo.setIndex(keep);
}

export class Hero {
  readonly rig: Rig;
  readonly fist: Rig;
  readonly group = new THREE.Group();
  private readonly visor: THREE.ShaderMaterial;
  private readonly mouth: THREE.ShaderMaterial;
  private readonly body: THREE.ShaderMaterial;
  private readonly beacon: THREE.ShaderMaterial;
  private readonly glass: THREE.ShaderMaterial;
  private readonly lining: THREE.ShaderMaterial;
  readonly beam: THREE.Mesh;
  readonly seat = new THREE.Group();
  readonly cushion: THREE.Mesh;
  fanTurn = 0;

  private tallied = "31:1";
  private readonly marks: Sticker;

  private constructor(rig: Rig, fist: Rig, body: THREE.ShaderMaterial) {
    this.rig = rig;
    this.fist = fist;
    this.body = body;
    this.group.add(rig.root);
    const v = new THREE.PlaneGeometry(3.3, 1.5, 24, 6);
    const P = v.getAttribute("position");
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i) + 0.98;
      P.setXYZ(i, x, y, 1.44 - 0.1 * x * x + (y - 0.98) * -0.1);
    }
    v.computeVertexNormals();
    this.visor = material({ inks: { 0: { base: 0x101420, line: 0.6 } }, head: VISOR_HEAD, paint: VISOR, uniforms: { uEye: { value: new THREE.Vector4(0.1, 0, 0, 1) }, uEye2: { value: new THREE.Vector4(0, 0, 1, 0) }, uEyeA: { value: hex(0xfffbe8) }, uEyeB: { value: hex(0xffd37a) }, uMirror: { value: null }, uMirrorOn: { value: 0 } } });
    const vm = mesh(dress(v, 0), this.visor, false);
    rig.bones.head!.add(vm);
    this.mouth = material({ inks: { 0: { base: 0x181a22, line: 0.5 } }, head: "uniform float uTalk;", paint: MOUTH, uniforms: { uTalk: { value: 0 } } });
    const mm = mesh(box(1.42, 0.24, 0.1, 0.02), this.mouth, false);
    mm.position.set(0, 0.115, 1.47);
    mm.rotation.x = 0.7;
    rig.bones.head!.add(mm);
    const g = new THREE.CircleGeometry(1.42, 40);
    this.glass = material({ inks: { 0: { base: 0xd6ecff, shade: 0xb9d4f2, line: 0 } }, head: "uniform float uGlint;", uniforms: { uGlint: { value: 0 } }, paint: `
      vec2 gp=vLocal.xy/1.42;float st=gp.x*.75+gp.y;
      float on=step(abs(st-1.03-uGlint),.085)+step(abs(st-.85-uGlint),.025)+step(abs(st+1.02),.05);
      on*=step(length(gp),.9);
      if(on<.5)discard;` });
    const pane = mesh(dress(g, 0), this.glass, false);
    pane.position.set(-1.98, 0, 0.56);
    rig.bones.hatch!.add(pane);
    this.lining = material({ inks: { 0: { base: 0x1b1b24, shade: 0x121119, line: 0.7 } } });
    this.lining.uniforms.uPartLines!.value = 0;
    for (const s of [1, -1]) {
      const wall = new THREE.CircleGeometry(1.1, 40);
      wall.rotateY((-s * Math.PI) / 2);
      wall.translate(s * 2.26, 3.7, -0.1);
      rig.bones.chest!.add(mesh(dress(wall, 0), this.lining, false));
    }
    this.beacon = material({ inks: { 0: { base: 0xff8a1e, shade: 0xc4520e, hi: 0xffd9a0, gloss: 1, line: 0.8 } } });
    const bc = mesh(new THREE.CapsuleGeometry(0.4, 0.42, 4, 18), this.beacon, false);
    bc.position.set(0, 0.44, 0);
    rig.bones.beacon!.add(bc);
    const cone = new THREE.ConeGeometry(1.6, 9, 24, 1, true);
    cone.translate(0, -4.5, 0);
    cone.rotateX(-Math.PI / 2);
    this.beam = new THREE.Mesh(cone);
    this.beam.visible = false;
    rig.bones.chest!.add(this.seat);
    this.seat.scale.setScalar(4);
    this.cushion = cushion();
    this.cushion.position.set(0, 0.0935, 0);
    this.seat.add(this.cushion);
    this.marks = sticker(rig, "pauldronL", [6.5, 12.25, -0.1], [1, 0, 0], PLATE, PLATE * 0.594, 768, (g, w) => tally(g, w));
    const word = (t: string, font: string, k: number, sx = 1) => (g: CanvasRenderingContext2D, w: number, h: number): void => {
      g.translate(w / 2, h * 0.53);
      g.scale(sx, 1);
      g.font = `${h * k}px ${font}`;
      g.fillStyle = INKY;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t, 0, 0);
    };
    sticker(rig, "pauldronR", [-6.5, 12.25, -0.1], [-1, 0, 0], 1.6, 1.6, 384, (g, w, h) => {
      g.lineWidth = w * 0.07;
      g.strokeStyle = INKY;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.43, 0, 7);
      g.stroke();
      word("解", "Dela", 0.56)(g, w, h);
    });
    void ball;
  }

  static async load(): Promise<Hero> {
    const inks = (p: Record<number, { color: number }>): Record<number, Ink> => {
      const o: Record<number, Ink> = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { base: v.color, gloss: 0.6 }]));
      o[0] = { base: 0xf5b41d, shade: 0xbf6a1e, hi: 0xfff0b4, gloss: 0.75 };
      o[14] = { ...o[0]!, kind: 1, extra: [0.62, 0, 1, 0.3] };
      o[1] = { base: 0x4a4c5a, shade: 0x2b2a3a, hi: 0x8f93a8, gloss: 0.5 };
      o[2] = { base: 0xf2ede0, shade: 0xb4abc0, gloss: 0.4 };
      o[3] = { base: 0x3a3c4a, shade: 0x22212e, gloss: 0.5 };
      o[4] = { base: 0xaeb2c0, shade: 0x6d6c86, hi: 0xffffff, gloss: 1 };
      o[5] = { base: 0x2c2c36, shade: 0x18171f };
      o[8] = { base: 0x5a5d6c, shade: 0x35344a, gloss: 0.6 };
      o[9] = { base: 0x17171f, shade: 0x0e0d14, line: 0.6 };
      o[11] = { base: 0x494c5c, shade: 0x2a293a, hi: 0x9da2b8, gloss: 0.8 };
      o[12] = { base: 0x1b1b24, shade: 0x121119, line: 0.7 };
      o[13] = { base: 0xffe6b0, shade: 0xc9a070, hi: 0xffffff, gloss: 0.6 };
      o[25] = { base: 0xd8362a, shade: 0x8e1f33, hi: 0xffa08a, gloss: 0.7 };
      return o;
    };
    const f = await forged("suit", inks, { sheet, wear: 0.62 });
    clear(f.geometry, f.head, "chest", [-1.15, 0.5, -0.86], [1.15, 0.95, 1.2]);
    const arm = new Set(["elbowR", "wristR", "fingersR", "tipsR"]);
    const m = f.make();
    const rig = new Rig(f.head, f.geometry, m, 4);
    const fist = new Rig(f.head, f.geometry, f.make(), 4, arm);
    return new Hero(rig, fist, m);
  }

  tally(count: number, last = 1): void {
    const key = `${count}:${last.toFixed(2)}`;
    if (key === this.tallied) return;
    this.tallied = key;
    this.marks.redraw((g, w) => tally(g, w, count, last));
  }

  face(f: Face): void {
    const u = this.visor.uniforms;
    u.uEye!.value.set(f.lid ?? 0.12, f.low ?? 0, f.tilt ?? 0, f.size ?? 1);
    u.uEye2!.value.set(f.look?.[0] ?? 0, f.look?.[1] ?? 0, f.bright ?? 1, f.smile ?? 0);
    this.mouth.uniforms.uTalk!.value = f.mouth ?? 0;
    const D = Math.PI / 180;
    this.rig.bones.wiperL!.rotation.z = (f.wipeL ?? 0) * D;
    this.rig.bones.wiperR!.rotation.z = -(f.wipeR ?? f.wipeL ?? 0) * D;
  }

  tint(a: number, b: number): void {
    this.visor.uniforms.uEyeA!.value.copy(hex(a));
    this.visor.uniforms.uEyeB!.value.copy(hex(b));
  }

  mirror(t: THREE.Texture | null, k: number): void {
    this.visor.uniforms.uMirror!.value = t;
    this.visor.uniforms.uMirrorOn!.value = k;
  }

  glint(k: number): void {
    this.glass.uniforms.uGlint!.value = k;
  }

  lamps(k: number): void {
    const b = this.body.uniforms;
    b.uKind!.value[13].y = k;
  }

  beaconOn(k: number, t: number): void {
    const w = Math.max(0, Math.sin(t * 9)) * k;
    this.beacon.uniforms.uKind!.value[0].y = w * 1.2;
    this.beacon.uniforms.uBase!.value[0].copy(hex(0xff8a1e)).lerp(hex(0xffd070), w);
  }

  cabin(k: number): void {
    for (const [u, i] of [[this.body.uniforms, 12], [this.lining.uniforms, 0]] as const) {
      u.uBase!.value[i].copy(hex(0x1b1b24)).lerp(hex(0xf0a850), k);
      u.uShade!.value[i].copy(hex(0x121119)).lerp(hex(0xc87434), k);
      u.uKind!.value[i].y = k * 0.38;
    }
    const at = this.rig.spot("chest", [0, 3.6, 1.3]);
    light.uLamps.value[5]!.set(at.x, at.y, at.z, k > 0 ? 1.15 : 0);
    light.uLampColors.value[5]!.set(1, 0.72, 0.38, k * 0.75);
  }

  pose(p: Pose): void {
    this.rig.pose(p);
    this.rig.bones.fan!.rotation.z = this.fanTurn;
    if (p.face) this.face(p.face);
  }

  offHand(off: boolean): void {
    this.rig.bones.elbowR!.scale.setScalar(off ? 0.0001 : 1);
  }
}
