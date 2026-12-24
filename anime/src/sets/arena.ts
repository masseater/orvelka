import * as THREE from "three";
import { ball, box, cyl, merge, mesh, type V3 } from "../geom.ts";
import { type Ink, dress, hex, light, material } from "../shade.ts";
import { type P3, type Sdf, both, capsule, cutBy, egg, halfSpace, net, skinned, union } from "../soft.ts";
import { board, paint, printed, seeded, sheet } from "./prop.ts";

const ADS: [string, string, string, string][] = [
  ["まるふく製パン", "#fff3d6", "#c23a2e", "Rock"], ["ボルト一本から　高田ねじ", "#1f3a6e", "#ffe9a8", "ZenK"], ["解体・はつり・なんでも屋", "#f3b51f", "#1d1b24", "Dela"],
  ["銭湯　亀の湯", "#2c7f92", "#ffffff", "Mincho"], ["中古重機　うごきます", "#e8e4d8", "#23314f", "Dela"], ["ラーメン　二回戦", "#b3261e", "#ffe37a", "Yusei"],
  ["保険は　みずほらし生命", "#dfe9ef", "#2b5a4a", "ZenK"], ["整骨院　こしのもり", "#3f7f55", "#fff7dc", "Rock"],
];

const FIGURE = /* glsl */ `
uniform float uCheer,uTurn,uBeat,uClear,uReach;uniform vec3 uTurnAt,uClearAt;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const FIGURE_BODY = /* glsl */ `
  float id=hs(instanceMatrix[3].xz*1.37);
  float id2=hs(instanceMatrix[3].zx*2.11+3.);
  if(aMat>2.5&&aMat<4.5){
    float up=uCheer*smoothstep(.15,.5,id2)*(1.9+.35*sin(uBeat*6.2831853+id*.9))*uReach;
    float c0=cos(-up),s0=sin(-up);
    vec3 q=transformed-vec3(0.,.44,0.);
    q.yz=mat2(c0,s0,-s0,c0)*q.yz;
    transformed=q+vec3(0.,.44,0.);
    objectNormal.yz=mat2(c0,s0,-s0,c0)*objectNormal.yz;
  }
  if(uTurn>0.){
    mat3 rm=mat3(instanceMatrix);
    vec3 tg=transpose(rm)*(uTurnAt-instanceMatrix[3].xyz);
    float an=atan(tg.x,tg.z)*smoothstep(0.,1.,clamp(uTurn*1.7-id*.7,0.,1.));
    if(transformed.y<.5)an*=.55;
    float c1=cos(an),s1=sin(an);
    transformed.xz=mat2(c1,-s1,s1,c1)*transformed.xz;
    objectNormal.xz=mat2(c1,-s1,s1,c1)*objectNormal.xz;
  }
  transformed.y+=uCheer*abs(sin((uBeat+id*.16)*3.14159))*.12*step(.35,id2);
  if(distance(uClearAt,instanceMatrix[3].xyz+vec3(0.,.4,0.))<uClear)transformed=vec3(0.);
`;

const FACE = `
      if(vMat>4.5){float pr=hash1(vTint.yz*5.3);
        if(vMat<5.5)base=pr<.35?vec3(.20,.23,.36):pr<.6?vec3(.29,.27,.30):pr<.8?vec3(.46,.39,.31):vec3(.13,.13,.17);
        else base=pr<.4?vec3(.82,.82,.84):pr<.75?vec3(.20,.17,.18):vec3(.45,.24,.18);
        shade=base*vec3(.60,.56,.72);}
      if(vMat>.5&&vMat<1.5||vMat>3.5&&vMat<4.5){base=uBase[1];shade=uShade[1];
        if(vLocalN.z>.1&&vMat<1.5){
          vec2 f=vec2(abs(vLocal.x),vLocal.y);
          float who=hash1(vTint.zx*7.7);
          float ck=smoothstep(.030,.012,length((f-vec2(.070,.628))*vec2(1.,1.35)));
          base=mix(base,vec3(.96,.52,.44),ck*.55);shade=mix(shade,vec3(.72,.30,.36),ck*.5);
          float ey=length((f-vec2(.044,.668))*vec2(1.,.62));
          if(ey<.0135){base=vec3(.13,.09,.12);shade=base;}
          if(length(vec2(vLocal.x,vLocal.y)-vec2(sign(vLocal.x)*.044+.004,.673))<.0042){base=vec3(1.);shade=vec3(.9);}
          float bw=abs(f.y-(.700+.004*who-.25*(f.x-.044)*(f.x-.044)*40.));
          if(f.x>.026&&f.x<.064&&bw<.0032){base=vec3(.24,.15,.16);shade=base;}
          float op=uCheer*(.35+.65*abs(sin((uBeat+who*.2)*3.14159)));
          vec2 mc=vec2(vLocal.x,vLocal.y-.604);
          vec2 mr=vec2(.017+.010*op,.0045+.021*op);
          float md=length(mc/mr);
          if(md<1.&&(op<.1||mc.y<mr.y*.55)){base=mc.y<-mr.y*.25?vec3(.92,.42,.42):vec3(.45,.10,.14);shade=base*.72;}
        }}`;
const LOCKS = `
      if(vMat>1.5&&vMat<2.5){
        float an=atan(vLocal.x,-vLocal.z-.02),wv=sin(an*17.)*.5+sin(an*41.+2.)*.3;
        float strand=step(.47,abs(fract(an*4.6+.25*sin(vLocal.y*30.))-.5))*step(vLocal.y,.735+.012*wv);
        float ring=step(abs(vLocal.y-.752-.004*wv),.007+.006*sin(an*17.+1.)*sin(an*5.));
        base=mix(base,base*2.1+.07,ring);base=mix(base,shade*.8,strand);shade=mix(shade,shade*.6,strand);
      }`;

export function crowdMaterial(kind: "paint" | "cel" = "paint"): THREE.ShaderMaterial {
  return material({
    kind, tinted: true, crisp: "fine",
    inks: { 0: { base: 0xffffff, shade: 0x9a92b4, extra: [0.5, 0, 1, 0.1] }, 1: { base: 0xf0c49c, shade: 0xb07a70, extra: [0.5, 0, 1, 0.05] }, 2: { base: 0x2c2630, shade: 0x1a1622, extra: [0.5, 0, 1, 0.1] }, 3: { base: 0xffffff, shade: 0x9a92b4, extra: [0.5, 0, 1, 0.1] }, 4: { base: 0xf0c49c, shade: 0xb07a70 } },
    vhead: FIGURE, vbody: FIGURE_BODY, head: "uniform vec4 uTone;uniform float uCheer,uBeat;",
    paint: `${kind === "cel" ? FACE : `
      if(vMat>.5&&vMat<1.5||vMat>3.5){base=uBase[1];shade=uShade[1];
        if(vLocalN.z>.1&&vMat<1.5){vec2 fc=vec2(abs(vLocal.x)-.045,vLocal.y-.665);
          if(length(fc*vec2(1.,.72))<.017){base=vec3(.13,.09,.12);shade=base;}
          vec2 mc=vec2(vLocal.x,vLocal.y-.605);if(length(mc*vec2(.7,1.))<.016){base=vec3(.5,.18,.2);shade=base*.7;}}}`}
      if(vMat>1.5&&vMat<2.5){float r=hash1(vTint.xy*9.1);vec3 hc=r<.6?vec3(.16,.14,.18):r<.8?vec3(.36,.24,.19):r<.92?vec3(.72,.72,.76):vec3(.75,.28,.24);base=hc;shade=hc*.6;}${kind === "cel" ? LOCKS : ""}
      base=mix(base,uTone.rgb,uTone.a);shade=mix(shade,uTone.rgb*.55,uTone.a);`,
    uniforms: { uCheer: { value: 0 }, uTurn: { value: 0 }, uBeat: { value: 0 }, uClear: { value: 0 }, uReach: { value: 1 }, uTone: { value: new THREE.Vector4(0, 0, 0, 0) }, uTurnAt: { value: new THREE.Vector3() }, uClearAt: { value: new THREE.Vector3() } },
  });
}

export function figure(): THREE.BufferGeometry {
  return merge([
    { g: box(0.4, 0.46, 0.25, 0.09), m: 0, at: [0, 0.3, 0] },
    { g: box(0.36, 0.16, 0.46, 0.05), m: 0, at: [0, 0.08, 0.16] },
    { g: ball(0.125, 10), m: 1, at: [0, 0.66, 0.01], scale: [1, 1.08, 1] },
    { g: new THREE.SphereGeometry(0.142, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.56), m: 2, at: [0, 0.685, -0.022], rot: [-0.32, 0, 0] },
    ...[1, -1].flatMap((s) => [{ g: box(0.1, 0.36, 0.11, 0.03), m: 3, at: [s * 0.235, 0.29, 0.03] as V3 }, { g: ball(0.055, 6), m: 4, at: [s * 0.235, 0.08, 0.04] as V3 }]),
  ]);
}

export function spectator(kind: number): THREE.BufferGeometry {
  const solid = (f: Sdf, lo: P3, hi: P3, h: number): THREE.BufferGeometry => skinned(net(f, lo, hi, h), 0, () => [[0, 1]]);
  const skull = egg([0, 0.665, 0.008], [0.118, 0.132, 0.122]);
  const torso = union(0.09, egg([0, 0.455, -0.005], [0.2, 0.075, 0.1]), egg([0, 0.3, 0], [0.175, 0.24, 0.125]), egg([0, 0.545, -0.012], [0.07, 0.035, 0.066]));
  const head = union(0.012, skull, capsule([0, 0.5, -0.01], [0, 0.6, -0.006], 0.052, 0.048), egg([0.118, 0.65, 0], [0.016, 0.032, 0.024]), egg([-0.118, 0.65, 0], [0.016, 0.032, 0.024]));
  const shell = egg([0, 0.69, -0.012], [0.136, 0.134, 0.142]);
  const tufts = Array.from({ length: 11 }, (_, i): Sdf => {
    const a = i * 2.4, r = 0.03 + 0.012 * (i % 3), y = 0.79 - 0.012 * i;
    return capsule([Math.sin(a) * 0.05, y - 0.02, Math.cos(a) * 0.05 - 0.02], [Math.sin(a + 0.35) * 0.142, y - 0.085 + 0.02 * (i % 2), Math.cos(a + 0.35) * 0.142 - 0.02], r, 0.007);
  });
  const crop = both(union(0.03, shell, ...tufts), halfSpace(0, -1, 0.62, -0.648), 0.012);
  const bob = cutBy(union(0.05, egg([0, 0.695, -0.016], [0.142, 0.138, 0.148]), egg([0, 0.59, -0.045], [0.14, 0.1, 0.1])), egg([0, 0.62, 0.13], [0.096, 0.11, 0.09]), 0.02);
  const nape = both(egg([0, 0.675, -0.012], [0.128, 0.128, 0.134]), halfSpace(0, -1, 0.62, -0.638), 0.01);
  const dome = both(egg([0, 0.705, -0.006], [0.142, 0.128, 0.148]), halfSpace(0, -1, 0.1, -0.7), 0.01);
  const brim = both(both(egg([0, 0.712, 0.14], [0.105, 0.05, 0.11]), halfSpace(0, 1, 0.12, 0.742), 0.006), halfSpace(0, -1, -0.12, -0.742 + 0.016), 0.006);
  const arm = (s: number): Sdf => union(0.03, capsule([s * 0.19, 0.44, 0.0], [s * 0.232, 0.27, 0.018], 0.056, 0.047), capsule([s * 0.232, 0.27, 0.018], [s * 0.222, 0.115, 0.036], 0.047, 0.04));
  const fist = (s: number): Sdf => union(0.012, egg([s * 0.222, 0.062, 0.042], [0.036, 0.046, 0.046]), ...[-0.024, -0.008, 0.008, 0.024].map((z): Sdf => egg([s * 0.204, 0.036, 0.044 + z], [0.026, 0.02, 0.0095])), capsule([s * 0.2, 0.075, 0.08], [s * 0.19, 0.045, 0.062], 0.012, 0.01));
  const leg = (s: number): Sdf => union(0.03, capsule([s * 0.08, 0.1, -0.01], [s * 0.098, 0.105, 0.47], 0.086, 0.068), capsule([s * 0.098, 0.1, 0.495], [s * 0.1, -0.3, 0.52], 0.064, 0.054));
  const shoe = (s: number): Sdf => union(0.03, capsule([s * 0.1, -0.31, 0.52], [s * 0.1, -0.4, 0.525], 0.05, 0.048), egg([s * 0.102, -0.42, 0.57], [0.052, 0.046, 0.1]));
  return merge([
    { g: solid(torso, [-0.24, 0.02, -0.16], [0.24, 0.62, 0.16], 0.016), m: 0 },
    ...[1, -1].flatMap((s) => {
      const lo = s > 0 ? -0.02 : -0.2, hi = lo + 0.22;
      return [{ g: solid(leg(s), [lo, -0.37, -0.12], [hi, 0.22, 0.6], 0.018), m: 5 }, { g: solid(shoe(s), [lo, -0.49, 0.44], [hi, -0.24, 0.7], 0.014), m: 6 }];
    }),
    { g: solid(head, [-0.15, 0.48, -0.15], [0.15, 0.82, 0.15], 0.011), m: 1 },
    ...(kind === 2 ? [{ g: solid(nape, [-0.15, 0.52, -0.16], [0.15, 0.82, 0.14], 0.012), m: 2 }, { g: solid(union(0.006, dome, brim), [-0.17, 0.64, -0.17], [0.17, 0.85, 0.28], 0.011), m: 0 }] : [{ g: solid(kind ? bob : crop, [-0.2, 0.46, -0.2], [0.2, 0.86, 0.17], 0.0105), m: 2 }]),
    ...[1, -1].flatMap((s) => {
      const side = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const [x0, x1] = side(0.11, 0.31), [h0, h1] = side(0.16, 0.28);
      return [{ g: solid(arm(s), [x0, 0.05, -0.08], [x1, 0.52, 0.1], 0.013), m: 3 }, { g: solid(fist(s), [h0, -0.01, -0.02], [h1, 0.13, 0.11], 0.0075), m: 4 }];
    }),
  ]);
}

const WEAR = [0x3c4a6a, 0x6a3b44, 0x3f5b4c, 0xd8d2c4, 0x2a2a34, 0x8a6a4a, 0x9a3f3a, 0x55607a, 0xb8925a, 0x474055, 0xe0b04a, 0x6f8aa8, 0x7a7f86];

const NEAR = 400;
export class Arena {
  readonly group = new THREE.Group();
  readonly crowdMat = crowdMaterial();
  readonly crowd: THREE.InstancedMesh;
  private readonly closeMat = crowdMaterial("cel");
  private close: THREE.InstancedMesh[] = [];
  private spots: { m: THREE.Matrix4; c: THREE.Vector3 }[] = [];
  readonly screen: THREE.CanvasTexture;
  readonly screenCanvas: HTMLCanvasElement;
  readonly screenMat: THREE.ShaderMaterial;
  readonly lampMat: THREE.ShaderMaterial;
  readonly ground: THREE.ShaderMaterial;
  readonly props = new THREE.Group();
  readonly towers = new THREE.Group();
  readonly standsGroup = new THREE.Group();
  readonly seatAt: (side: number, row: number, k: number) => { at: V3; yaw: number };

  constructor(density = 1) {
    const g = this.group;
    this.ground = paint({ 0: { base: 0xb9aa98, shade: 0x7a6a86, extra: [0.5, 0, 1, 0.28] } }, {
      brush: 0.22,
      dry: true,
      head: "uniform float uWet;uniform vec4 uScar;",
      paint: `
        vec2 gp=vWorld.xz;
        vec2 sl=abs(fract(gp/7.5)-.5);
        float joint=smoothstep(.4935,.4965,max(sl.x,sl.y));
        float patchy=hash1(floor(gp/7.5));
        base*=.93+.12*patchy;shade*=.93+.12*patchy;
        base=mix(base,base*.62,joint*.8);
        float rr=length(gp);
        float ln=step(abs(rr-14.),.16)+step(max(abs(gp.x),abs(gp.y)),52.2)*step(51.8,max(abs(gp.x),abs(gp.y)))+step(abs(gp.y),.16)*step(14.,rr)*step(rr,52.);
        ln=clamp(ln,0.,1.)*smoothstep(.35,.5,fbm2(gp*1.7)+.12);
        base=mix(base,vec3(.95,.92,.86),ln*.75);
        float ck=abs(fbm2(gp*.35)-.5);float crack=1.-smoothstep(.0,.006,ck);
        base=mix(base,base*.55,crack*.65*step(.45,fbm2(gp*.09+4.)));
        float soot=smoothstep(.58,.78,fbm2(gp*.12+9.));base*=1.-soot*.35;
        float tr=fbm2(vec2(gp.x*.18+sin(gp.y*.05)*3.,gp.y*.012+2.));float tire=smoothstep(.012,.0,abs(tr-.52)-.004)*.35;base*=1.-tire;
        if(uSnow>0.){
          float sn=fbm2(gp*.45)*.55+fbm2(gp*2.6+8.)*.45;
          float cover=smoothstep(.30,.44,sn+uSnow*.62-.42-uScar.w*.0);
          float sd=1.-smoothstep(uScar.z*.55,uScar.z,length(gp-uScar.xy)+(fbm2(gp*1.4)-.5)*1.6);cover*=1.-sd*step(.01,uScar.z);
          base=mix(base*.62,vec3(.90,.93,.99)-.06*fbm2(gp*1.3),cover);shade=mix(shade*.6,vec3(.46,.54,.78),cover);
        }`,
      uniforms: { uWet: { value: 0 }, uScar: { value: new THREE.Vector4(0, 0, 0, 0) } },
    });
    const floor = mesh(dress(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), 0), this.ground, false);
    g.add(floor);
    const con: Record<number, Ink> = { 0: { base: 0xa8a6a4, shade: 0x625c7c, extra: [0.5, 0, 1, 0.3] }, 1: { base: 0x6d7484, shade: 0x3c3e5c, extra: [0.5, 0, 1, 0.2] }, 2: { base: 0x3d6fa8, shade: 0x27407a }, 3: { base: 0xf0b428, shade: 0xa0622a }, 4: { base: 0x2e2e3a, shade: 0x1b1a26 } };
    const cm = paint(con, { brush: 0.35 });
    const stand = merge([
      ...[0, 1, 2, 3].flatMap((k) => {
        const a = (k * Math.PI) / 2, rot: V3 = [0, a, 0];
        const at = (x: number, y: number, z: number): V3 => [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z];
        const n = 22;
        return [
          { g: box(121, 5.4, 1.2), m: 0, at: at(0, 2.7, 60.6), rot },
          { g: box(121, 0.35, 1.7), m: 3, at: at(0, 5.5, 60.5), rot },
          { g: box(121, 0.5, 0.2), m: 4, at: at(0, 0.25, 59.95), rot },
          ...Array.from({ length: 21 }, (_, i) => ({ g: box(0.12, 1.1, 0.12), m: 1, at: at(-60 + i * 6, 6.1, 61.1), rot })),
          { g: box(121, 0.12, 0.12), m: 1, at: at(0, 6.65, 61.1), rot },
          ...Array.from({ length: n }, (_, r) => ({ g: box(121, 0.62, 1.05), m: r % 2 ? 0 : 0, at: at(0, 5.6 + r * 0.55, 62 + r * 1.0), rot })),
          { g: box(130, 7, 2), m: 1, at: at(0, 5.6 + n * 0.55 + 2, 62 + n + 1), rot },
          { g: box(124, 14, 1), m: 0, at: at(0, 5, 62 + n + 1), rot },
        ];
      }),
      ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => [
        { g: box(25, 20, 25, 0.6), m: 0, at: [x! * 73, 10, z! * 73] as V3 },
        { g: box(26, 1.2, 26, 0.3), m: 1, at: [x! * 73, 20.4, z! * 73] as V3 },
      ]),
    ]);
    this.standsGroup.add(mesh(stand, cm, false));
    ADS.forEach(([word, back, ink, font], i) => {
      const t = sheet(1024, 256, (c, w, h) => {
        c.fillStyle = back;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = ink;
        c.lineWidth = 8;
        c.strokeRect(14, 14, w - 28, h - 28);
        c.fillStyle = ink;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `150px ${font}`;
        const q = c.measureText(word).width, s = Math.min(1, (w * 0.88) / q);
        c.translate(w / 2, h * 0.52);
        c.scale(s, Math.max(0.8, s));
        c.fillText(word, 0, 0);
      });
      const m = printed(t);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const slot = ((i + k * 3) % 8) - 3.5;
        const x = slot * 14.6, z = 59.94;
        this.standsGroup.add(board(13.4, 3.4, m, [Math.cos(a) * -x + Math.sin(a) * z, 3.1, Math.sin(a) * x + Math.cos(a) * z], [0, a + Math.PI, 0]));
      }
    });
    const R = 21, C = Math.round(116 / 1.02);
    this.seatAt = (side, row, k) => {
      const a = (side * Math.PI) / 2, x = (k - C / 2) * 1.02, z = 61.9 + row * 1.0;
      return { at: [Math.cos(a) * x + Math.sin(a) * z, 5.92 + row * 0.55, -Math.sin(a) * x + Math.cos(a) * z], yaw: a + Math.PI };
    };
    const rnd = seeded(7);
    const spots: { m: THREE.Matrix4; c: THREE.Vector3 }[] = [];
    for (let k = 0; k < 4; k++) for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) {
      const u = rnd(), v = rnd(), q = rnd(), t = rnd();
      if (u > 0.86 * density || (k === 1 && r === 13 && i >= 62 && i <= 70)) continue;
      const s = this.seatAt(k, r, i);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(s.at[0], s.at[1], s.at[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.yaw + (v - 0.5) * 0.5, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.98 + t * 0.2));
      spots.push({ m, c: hex(WEAR[Math.floor(q * WEAR.length)]!).multiplyScalar(0.85 + t * 0.3) });
    }
    this.spots = spots;
    const fg = figure();
    const tint = new Float32Array(spots.length * 3);
    this.crowd = new THREE.InstancedMesh(fg, this.crowdMat, spots.length);
    spots.forEach((s, i) => {
      this.crowd.setMatrixAt(i, s.m);
      tint.set(s.c.toArray(), i * 3);
    });
    fg.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3));
    this.crowd.frustumCulled = false;
    this.standsGroup.add(this.crowd);
    g.add(this.standsGroup);

    this.lampMat = paint({ 0: { base: 0xfff6dc, glow: 0.02 }, 1: { base: 0x3a3e50, shade: 0x20223a } });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as [number, number][]) {
      const t = new THREE.Group();
      const list = [
        ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ g: cyl(0.28, 24, 8), m: 1, at: [a! * 1.4, 32, b! * 1.4] as V3 })),
        ...Array.from({ length: 8 }, (_, i) => [0, 1].map((q) => ({ g: box(0.18, 4.1, 0.18), m: 1, at: [q ? 1.4 : -1.4, 22 + i * 3, 0] as V3, rot: [(i % 2 ? 1 : -1) * 0.75, 0, 0] as V3 }))).flat(),
        ...Array.from({ length: 8 }, (_, i) => [0, 1].map((q) => ({ g: box(0.18, 4.1, 0.18), m: 1, at: [0, 22 + i * 3, q ? 1.4 : -1.4] as V3, rot: [0, 0, (i % 2 ? 1 : -1) * 0.75] as V3 }))).flat(),
        { g: box(17, 9.4, 1.0, 0.2), m: 1, at: [0, 48, 0] as V3 },
        ...Array.from({ length: 28 }, (_, i) => ({ g: cyl(0.86, 0.5, 14), m: 0, at: [((i % 7) - 3) * 2.3, 48 + (Math.floor(i / 7) - 1.5) * 2.2, 0.6] as V3, rot: [Math.PI / 2, 0, 0] as V3 })),
      ];
      t.add(mesh(merge(list), this.lampMat, false));
      t.position.set(x * 74, 0, z * 74);
      t.rotation.y = Math.atan2(-x, -z);
      this.towers.add(t);
    }
    g.add(this.towers);

    this.screenCanvas = document.createElement("canvas");
    this.screenCanvas.width = 1600;
    this.screenCanvas.height = 800;
    this.screen = new THREE.CanvasTexture(this.screenCanvas);
    this.screen.anisotropy = 8;
    this.screen.minFilter = THREE.LinearMipmapLinearFilter;
    this.screenMat = printed(this.screen, { glow: 0.55 });
    const sc = new THREE.Group();
    sc.add(mesh(merge([{ g: box(38, 20, 2.4, 0.4), m: 1 }, { g: box(1.6, 16, 1.6), m: 1, at: [-13, -16, 0] }, { g: box(1.6, 16, 1.6), m: 1, at: [13, -16, 0] }, { g: box(40, 1.2, 3), m: 3, at: [0, 10.4, 0] }]), cm, false));
    sc.add(board(36, 18, this.screenMat, [0, 0, 1.3]));
    sc.position.set(0, 33, -86);
    sc.rotation.x = 0.09;
    g.add(sc);

    const pm = paint({
      0: { base: 0xc2553c, shade: 0x6e2f50 }, 1: { base: 0x3f6f8c, shade: 0x263c66 }, 2: { base: 0xd8a83c, shade: 0x8a5a3e }, 3: { base: 0xb4b0aa, shade: 0x67607e }, 4: { base: 0x3a3a46, shade: 0x201f2c }, 5: { base: 0x6d8a5a, shade: 0x3a5056 },
    }, { brush: 0.8, paint: `if(vMat<2.5||vMat>4.5){float rb=fract(vLocal.x*1.6+vLocal.z*1.6);float r1=smoothstep(.0,.08,rb)*smoothstep(.5,.42,rb);base*=.86+.14*r1;shade*=.86+.14*r1;float ru=smoothstep(.6,.78,fbm(vLocal*vec3(1.4,.5,1.4)));base=mix(base,vec3(.42,.27,.22),ru*.6);}` });
    const cont = (m: number, at: V3, ry: number) => [{ g: box(6.2, 2.6, 2.5, 0.05), m, at: [at[0], at[1] + 1.35, at[2]] as V3, rot: [0, ry, 0] as V3 }, { g: box(6.3, 0.14, 2.6), m: 4, at: [at[0], at[1] + 0.07, at[2]] as V3, rot: [0, ry, 0] as V3 }, { g: box(6.3, 0.14, 2.6), m: 4, at: [at[0], at[1] + 2.68, at[2]] as V3, rot: [0, ry, 0] as V3 }];
    const pile = merge([
      ...cont(0, [-22, 0, -12], 0.3), ...cont(1, [-21.4, 2.7, -11.6], 0.16), ...cont(5, [24, 0, -18], -0.5), ...cont(0, [30, 0, 12], 1.2), ...cont(1, [-30, 0, 20], 0.9), ...cont(2, [-29.4, 2.7, 19.4], 1.05), ...cont(2, [12, 0, -34], 0.1), ...cont(5, [-8, 0, 38], -0.2),
      ...Array.from({ length: 7 }, (_, i) => ({ g: box(3.2, 1.3, 0.8, 0.12), m: 3, at: [-10 + i * 3.6 + (i % 2) * 0.3, 0.65, -24 + (i % 3) * 0.5] as V3, rot: [0, (i % 2 ? 1 : -1) * 0.08, 0] as V3 })),
      ...Array.from({ length: 5 }, (_, i) => ({ g: cyl(0.75, 5.6, 16), m: 3, at: [17 + (i % 3) * 1.55 + (i > 2 ? 0.8 : 0), 0.78 + (i > 2 ? 1.34 : 0), 26] as V3, rot: [Math.PI / 2, 0, 0.0] as V3 })),
      ...Array.from({ length: 9 }, (_, i) => ({ g: box(1.6 + (i % 3) * 0.7, 0.9 + (i % 4) * 0.4, 1.5, 0.1), m: 3, at: [38 + Math.sin(i * 9) * 4, 0.5, -36 + Math.cos(i * 7) * 4] as V3, rot: [i * 0.7, i, i * 0.4] as V3 })),
    ]);
    this.props.add(mesh(pile, pm));
    g.add(this.props);
  }

  lamps(k: number): void {
    this.lampMat.uniforms.uKind!.value[0].y = Math.max(0.02, k);
    this.lampMat.uniforms.uBase!.value[0].copy(hex(0x9aa0b4)).lerp(hex(0xfffaf0), Math.min(1, k));
  }

  cheer(k: number, beat: number, turn = 0, at?: THREE.Vector3): void {
    const u = this.crowdMat.uniforms;
    u.uCheer!.value = k;
    u.uBeat!.value = beat;
    u.uTurn!.value = turn;
    u.uClear!.value = 0;
    if (at) u.uTurnAt!.value.copy(at);
  }

  neighbours(): THREE.Group {
    const g = new THREE.Group();
    this.close = [0, 1, 2].map((kind) => {
      const f = spectator(kind), m = new THREE.InstancedMesh(f, this.closeMat, NEAR);
      f.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(NEAR * 3), 3));
      m.frustumCulled = false;
      g.add(m);
      return m;
    });
    this.closeMat.uniforms.uPartLines!.value = 0;
    return g;
  }

  seat(center: THREE.Vector3, r: number, o: { eye?: THREE.Vector3; gap?: number; tone?: number; k?: number } = {}): void {
    const from = this.crowdMat.uniforms, to = this.closeMat.uniforms;
    for (const key of ["uCheer", "uBeat", "uTurn"]) to[key]!.value = from[key]!.value;
    to.uTurnAt!.value.copy(from.uTurnAt!.value);
    to.uReach!.value = 1.32;
    const c = hex(o.tone ?? 0x3a1a34);
    to.uTone!.value.set(c.x, c.y, c.z, o.k ?? 0);
    from.uClear!.value = r;
    from.uClearAt!.value.copy(center);
    const n = [0, 0, 0], p = new THREE.Vector3();
    this.spots.forEach((s, i) => {
      p.setFromMatrixPosition(s.m).y += 0.4;
      const kind = (i * 7) % 5 < 2 ? 0 : (i * 7) % 5 < 4 ? 1 : 2, m = this.close[kind]!;
      if (p.distanceTo(center) >= r || (o.eye && p.distanceTo(o.eye) < (o.gap ?? 1.25)) || n[kind]! >= NEAR) return;
      m.setMatrixAt(n[kind]!, s.m);
      (m.geometry.getAttribute("aTint") as THREE.InstancedBufferAttribute).setXYZ(n[kind]!, s.c.x, s.c.y, s.c.z);
      n[kind]!++;
    });
    this.close.forEach((m, i) => {
      m.count = n[i]!;
      m.instanceMatrix.needsUpdate = true;
      m.geometry.getAttribute("aTint")!.needsUpdate = true;
    });
  }

  show(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void {
    const c = this.screenCanvas.getContext("2d")!;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    draw(c, this.screenCanvas.width, this.screenCanvas.height);
    c.restore();
    this.screen.needsUpdate = true;
  }
}
void light;
