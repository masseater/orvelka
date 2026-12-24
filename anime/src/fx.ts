import * as THREE from "three";
import { hex } from "./shade.ts";
import { seeded } from "./sets/prop.ts";
import { fxDepth } from "./stage.ts";

export type V3 = [number, number, number];
const v3 = (p: V3 | THREE.Vector3): THREE.Vector3 => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p));

const DEPTH = /* glsl */ `
uniform sampler2D uCelB,uBgGeo;uniform vec2 uRes;
float sceneZ(){vec2 q=gl_FragCoord.xy/uRes;float a=texture(uCelB,q).a;float b=texture(uBgGeo,q).z;a=a<=0.?1e6:a;b=b<=0.?1e6:b;return min(a,b);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+11.3;a*=.5;}return s;}
`;
const base = (vert: string, frag: string, uniforms: Record<string, THREE.IUniform>, add = false): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: vert,
  fragmentShader: `precision highp float;precision highp int;layout(location=0) out vec4 oC;${DEPTH}${frag}`,
  uniforms: { ...fxDepth, ...uniforms },
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
});

export interface Puff {
  p: THREE.Vector3;
  r: number;
  seed: number;
  life: number;
  tone: number;
}

const MAXP = 520, MAXS = 700;

export class Fx {
  readonly group = new THREE.Group();
  private readonly puffMesh: THREE.InstancedMesh | THREE.Mesh;
  private readonly puffGeo: THREE.InstancedBufferGeometry;
  readonly puffMat: THREE.ShaderMaterial;
  private readonly puffs: Puff[] = [];
  private readonly sparkGeo: THREE.InstancedBufferGeometry;
  private sparks: { a: THREE.Vector3; b: THREE.Vector3; w: number; c: THREE.Vector3; k: number }[] = [];
  private readonly beams: THREE.Mesh[] = [];
  private beamN = 0;
  private readonly flames: THREE.Mesh[] = [];
  private flameN = 0;
  private readonly bursts: THREE.Mesh[] = [];
  private burstN = 0;
  private readonly rings: THREE.Mesh[] = [];
  private ringN = 0;
  private readonly cones: THREE.Mesh[] = [];
  private coneN = 0;
  readonly lines: THREE.Mesh;
  readonly snow: THREE.Mesh;
  readonly rain: THREE.Mesh;

  constructor() {
    const quad = (): THREE.InstancedBufferGeometry => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      return g;
    };
    this.puffGeo = quad();
    this.puffGeo.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4));
    this.puffGeo.setAttribute("aDat", new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4));
    this.puffMat = base(
      `in vec4 aPos,aDat;out vec2 vP;out vec4 vD;out float vZ,vR;void main(){vec4 v=viewMatrix*vec4(aPos.xyz,1.);float a=aDat.x*6.28;vec2 q=position.xy*1.25;vP=q;vD=aDat;vR=aPos.w;v.xy+=q*aPos.w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,
      `in vec2 vP;in vec4 vD;in float vZ,vR;uniform vec3 uLit,uMid,uDark,uLine;uniform vec2 uLight;uniform float uGlow;
      void main(){
        float sd=vD.x,life=vD.y;float best=-1.;vec3 n=vec3(0.,0.,1.);float edge=-1.;
        for(int i=0;i<8;i++){float fi=float(i);float a=fi*2.399+sd*17.;float q=i==0?0.:.36+.2*h21(vec2(fi,sd*31.));
          vec2 c=vec2(cos(a),sin(a))*q;float r=i==0?.58:.27+.22*h21(vec2(fi+3.,sd*19.));
          vec2 d=vP-c;float e=r*r-dot(d,d);
          if(e>0.){float h=sqrt(e)+(1.-q)*.35;if(h>best){best=h;n=normalize(vec3(d,sqrt(e)+.05));}}
          edge=max(edge,r-length(d));}
        if(edge<=0.)discard;
        float w=fb(vP*2.6+sd*40.);
        float er=smoothstep(.0,1.,life);
        float hole=w-(er*er*1.05-.08)-(1.-er)*.0;
        if(hole<0.)discard;
        float z=vZ-best*vR*.8;
        if(sceneZ()<z)discard;
        float l=dot(n.xy,uLight)*.75+n.z*.28+(w-.5)*.55;
        float t1=smoothstep(.16,.19,l),t2=smoothstep(.56,.59,l);
        vec3 c=mix(uDark,uMid,t1);c=mix(c,uLit,t2);
        c=vD.z>1.5?mix(c*vec3(.44,.38,.44),vec3(1.,.62,.3),.45*(1.-smoothstep(.0,.34,life))):mix(c,c*1.12,vD.z);
        float lw=fwidth(edge)*1.4;
        float li=1.-smoothstep(lw*.6,lw*1.3,edge);li=max(li,1.-smoothstep(.0,.035,hole));
        c=mix(c,uLine,li*.75*(1.-er*.5));
        float soft=1.;
        oC=vec4(c*(1.+uGlow),1.)*soft;
      }`,
      { uLit: { value: hex(0xfff6e6) }, uMid: { value: hex(0xe2cdb4) }, uDark: { value: hex(0xa5899a) }, uLine: { value: hex(0x5a4658) }, uLight: { value: new THREE.Vector2(0.5, 0.75) }, uGlow: { value: 0 } },
    );
    this.puffMesh = new THREE.Mesh(this.puffGeo, this.puffMat);
    this.sparkGeo = quad();
    this.sparkGeo.setAttribute("aA", new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4));
    this.sparkGeo.setAttribute("aB", new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4));
    this.sparkGeo.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 3), 3));
    const strip = `vec4 a=viewMatrix*vec4(A,1.),b=viewMatrix*vec4(B,1.);
      float n=-.06;if(a.z>n&&b.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(a.z>n)a=mix(a,b,(a.z-n)/(a.z-b.z));if(b.z>n)b=mix(b,a,(b.z-n)/(b.z-a.z));
      vec3 ax=b.xyz-a.xyz;vec3 mid=mix(a.xyz,b.xyz,position.y*.5+.5);
      vec3 sd=normalize(cross(ax,-mid)+vec3(1e-6,0.,0.));`;
    const sparkMat = base(
      `in vec4 aA,aB;in vec3 aC;out vec2 vP;out vec3 vC;out float vZ,vK;void main(){vec3 A=aA.xyz,B=aB.xyz;${strip}vP=position.xy;vC=aC;vK=aB.w;vec3 p=mid+sd*position.x*aA.w;vZ=-p.z;gl_Position=projectionMatrix*vec4(p,1.);}`,
      `in vec2 vP;in vec3 vC;in float vZ,vK;void main(){if(sceneZ()<vZ)discard;float t=vP.y*.5+.5;float w=abs(vP.x)-(t*.95+.05);if(w>0.)discard;vec3 c=mix(vC,vec3(1.),smoothstep(.5,.2,abs(vP.x)));oC=vec4(c*(vK+.5),1.);}`, {},
    );
    const sparkMesh = new THREE.Mesh(this.sparkGeo, sparkMat);
    this.group.add(this.puffMesh, sparkMesh);
    const single = (m: THREE.ShaderMaterial, n: number, list: THREE.Mesh[], order: number): void => {
      const g = new THREE.PlaneGeometry(2, 2, 1, 1);
      for (let i = 0; i < n; i++) {
        const o = new THREE.Mesh(g, m.clone());
        Object.assign((o.material as THREE.ShaderMaterial).uniforms, fxDepth);
        o.renderOrder = order;
        o.visible = false;
        list.push(o);
        this.group.add(o);
      }
    };
    single(base(
      `uniform vec3 uA,uB;uniform float uW;out vec2 vP;out float vZ,vL;void main(){vec3 A=uA,B=uB;${strip}vP=position.xy;vL=length(uB-uA);vec3 p=mid+sd*position.x*uW;vZ=-p.z;gl_Position=projectionMatrix*vec4(p,1.);}`,
      `in vec2 vP;in float vZ,vL;uniform vec3 uCol;uniform float uT,uK,uW;void main(){if(sceneZ()<vZ-uW*.3)discard;
        float y=(vP.y*.5+.5)*vL/uW;float wob=(vn(vec2(y*.55-uT*26.,uT*7.))-.5)*.30+(vn(vec2(y*1.7-uT*50.,3.))-.5)*.14;
        float d=abs(vP.x+wob*.35);float cap=min(1.,min((vP.y*.5+.5)*vL,(1.-(vP.y*.5+.5))*vL)/uW*.9);
        float r=.62*sqrt(max(0.,cap*(2.-cap)))*uK;
        float core=step(d,r*.52),mid=step(d,r*.82),rim=step(d,r);
        float halo=max(0.,1.-d)*.0+exp(-max(0.,d-r)*7.)*.55*uK*smoothstep(1.,.75,d);
        vec3 c=mix(uCol*.55,uCol,mid);c=mix(c,vec3(1.),core);
        oC=vec4(mix(uCol*halo,c*1.7,rim),rim);}`,
      { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: hex(0xff6a3a) }, uT: { value: 0 }, uK: { value: 1 } },
    ), 14, this.beams, 3);
    single(base(
      `uniform vec3 uA,uB;uniform float uW;out vec2 vP;out float vZ;void main(){vec3 A=uA,B=uB;${strip}vP=position.xy;vec3 p=mid+sd*position.x*uW;vZ=-p.z;gl_Position=projectionMatrix*vec4(p,1.);}`,
      `in vec2 vP;in float vZ;uniform vec3 uCol,uCol2;uniform float uT,uK;void main(){if(sceneZ()<vZ)discard;
        float y=vP.y*.5+.5;float n=(vn(vec2(vP.x*2.2+uT*3.,y*3.2-uT*17.))-.5);
        float r=(sin(min(1.,y*3.2)*1.5708))*(1.-pow(y,1.6))*.86*(1.+n*.8)*uK;
        float d=abs(vP.x+n*.22*y);
        if(d>r){float h=exp(-(d-r)*5.)*.35*(1.-y)*uK*smoothstep(1.,.7,abs(vP.x));oC=vec4(uCol*h,0.);return;}
        vec3 c=uCol;c=mix(c,uCol2,step(d,r*.7)*step(y,.72));c=mix(c,vec3(1.),step(d,r*.42)*step(y,.45));oC=vec4(c*1.5,1.);}`,
      { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: hex(0xff7a2a) }, uCol2: { value: hex(0xffd45a) }, uT: { value: 0 }, uK: { value: 1 } },
    ), 14, this.flames, 2);
    single(base(
      `uniform vec3 uA;uniform float uW,uRot;out vec2 vP;out float vZ;void main(){vec4 v=viewMatrix*vec4(uA,1.);vP=position.xy;float c=cos(uRot),s=sin(uRot);v.xy+=mat2(c,s,-s,c)*position.xy*uW;vZ=-v.z;gl_Position=projectionMatrix*v;}`,
      `in vec2 vP;in float vZ;uniform vec3 uCol;uniform float uK,uN,uSeed;void main(){if(sceneZ()<vZ-1.2)discard;
        float a=atan(vP.y,vP.x),r=length(vP);float s=floor((a/6.2831853+.5)*uN);float f=abs(fract((a/6.2831853+.5)*uN)-.5)*2.;
        float len=(.35+.65*h21(vec2(s,uSeed)))*uK;float in0=.26*uK;
        float e=mix(in0,len,pow(1.-f,1.7));
        float rim=step(r,e),core=step(r,e*.68);
        float halo=exp(-r*3.2)*.8*uK;
        oC=vec4(mix(uCol*halo,mix(uCol,vec3(1.),core)*1.6,rim),rim);}`,
      { uA: { value: new THREE.Vector3() }, uW: { value: 1 }, uRot: { value: 0 }, uCol: { value: hex(0xffa040) }, uK: { value: 1 }, uN: { value: 11 }, uSeed: { value: 0 } },
    ), 10, this.bursts, 4);
    single(base(
      `uniform vec3 uA;uniform float uW;out vec2 vP;out float vZ;void main(){vP=position.xy;vec4 v=viewMatrix*vec4(uA+vec3(position.x,0.,-position.y)*uW,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`,
      `in vec2 vP;in float vZ;uniform vec3 uCol;uniform float uK,uSeed;void main(){if(sceneZ()<vZ-.35)discard;
        float r=length(vP),a=atan(vP.y,vP.x);float n=vn(vec2(cos(a),sin(a))*3.+uSeed)*.12+vn(vec2(cos(a),sin(a))*9.+uSeed)*.06;
        float o=.94-n,i=o-mix(.34,.015,uK);float on=step(r,o)*step(i,r);on*=step(uK*1.15-.2,vn(vP*7.+uSeed*3.)+.08);
        if(on<.5)discard;oC=vec4(uCol,1.);}`,
      { uA: { value: new THREE.Vector3() }, uW: { value: 1 }, uCol: { value: hex(0xffffff) }, uK: { value: 0 }, uSeed: { value: 0 } },
    ), 8, this.rings, 1);
    const cone = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, -0.5, 0);
    for (let i = 0; i < 8; i++) {
      const o = new THREE.Mesh(cone, base(
        `uniform vec3 uA,uB;uniform vec2 uRad;out float vT,vZ,vE;void main(){float t=-position.y;vec3 d=normalize(uB-uA);vec3 u=normalize(cross(d,abs(d.y)>.9?vec3(1,0,0):vec3(0,1,0)));vec3 w=cross(d,u);vec3 n=u*position.x+w*position.z;vec3 p=mix(uA,uB,t)+n*mix(uRad.x,uRad.y,t);vT=t;vec4 v=viewMatrix*vec4(p,1.);vZ=-v.z;vec3 q=normalize(cameraPosition-p);vE=abs(dot(n,q));gl_Position=projectionMatrix*v;}`,
        `in float vT,vZ,vE;uniform vec3 uCol;uniform float uK;void main(){float s=smoothstep(0.,2.5,sceneZ()-vZ);float a=pow(vE,1.6)*(1.-vT)*uK*s;a=mix(a,floor(a*14.+h21(gl_FragCoord.xy)*.9)/14.,.4);oC=vec4(uCol*a,0.);}`,
        { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uRad: { value: new THREE.Vector2(1, 5) }, uCol: { value: hex(0xffffff) }, uK: { value: 0.2 } }, true,
      ));
      o.visible = false;
      this.cones.push(o);
      this.group.add(o);
    }
    this.lines = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), base(
      `out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
      `in vec2 vP;uniform vec2 uC,uDir;uniform vec3 uCol;uniform float uK,uIn,uSeed,uN,uMode;void main(){
        vec2 q=vP-uC;q.x*=uRes.x/uRes.y;float on;
        if(uMode<.5){float a=atan(q.y,q.x)/6.2831853+.5,r=length(q);float s=floor(a*uN);float f=abs(fract(a*uN)-.5);float h=h21(vec2(s,uSeed)),h2=h21(vec2(s,uSeed+9.));
          float st=uIn+h*.55;float w=.46*(.25+.75*h2)*smoothstep(st,st+1.1,r);on=step(f,w)*step(.38,h2)*step(st,r);}
        else{vec2 d=normalize(uDir);float u=dot(q,d),v=dot(q,vec2(-d.y,d.x));float s=floor(v*uN);float f=abs(fract(v*uN)-.5);float h=h21(vec2(s,3.)),h2=h21(vec2(s,8.));
          float ph=fract(u*.22+uSeed*(1.2+h)+h2*7.);on=step(f,.40*sin(ph*3.1416)*(.2+.8*h2))*step(ph,.55)*step(1.-uIn,h);}
        if(on<.5)discard;oC=vec4(uCol,1.)*uK;}`,
      { uC: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) }, uCol: { value: hex(0xffffff) }, uK: { value: 0 }, uIn: { value: 0.75 }, uSeed: { value: 0 }, uN: { value: 150 }, uMode: { value: 0 } },
    ));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 9;
    this.group.add(this.lines);

    const rnd = seeded(77);
    const flakes = (n: number, vert: string, frag: string, u: Record<string, THREE.IUniform>): THREE.Mesh => {
      const g = quad();
      const s = new Float32Array(n * 4);
      for (let i = 0; i < s.length; i++) s[i] = rnd();
      g.setAttribute("aS", new THREE.InstancedBufferAttribute(s, 4));
      g.instanceCount = n;
      const o = new THREE.Mesh(g, base(vert, frag, u));
      o.frustumCulled = false;
      o.visible = false;
      o.renderOrder = 6;
      this.group.add(o);
      return o;
    };
    this.snow = flakes(5200,
      `in vec4 aS;out vec2 vP;out float vZ,vF,vS;uniform vec3 uMid,uBox,uWind;uniform float uT,uSize,uSway;uniform vec4 uBurst;uniform float uBurstT;
      void main(){vec3 p=aS.xyz*uBox+uWind*uT*(.75+.5*aS.w);p.x+=sin(uT*(.7+aS.w)+aS.x*40.)*uSway;p.z+=cos(uT*(.6+aS.y)+aS.z*40.)*uSway;
        vec3 o=uMid-uBox*.5;p=mod(p-o,uBox)+o;
        if(uBurst.w>0.&&uBurstT>0.){vec3 d=p-uBurst.xyz;float r=length(d);float fr=uBurstT*26.*exp(-uBurstT*.9);float k=exp(-r*.12)*uBurst.w*smoothstep(0.,1.,(fr+3.-r)*.4);p+=normalize(d*vec3(1.,.35,1.)+vec3(0.,.8,0.))*k*(1.-exp(-uBurstT*3.))*5.;}
        vec4 v=viewMatrix*vec4(p,1.);vZ=-v.z;vF=smoothstep(uBox.z*.5,uBox.z*.36,length(p-cameraPosition));float sz=uSize*(.55+aS.w);vS=aS.x;vP=position.xy;v.xy+=position.xy*sz;gl_Position=projectionMatrix*v;}`,
      `in vec2 vP;in float vZ,vF,vS;uniform vec3 uCol;uniform float uSoft,uK;void main(){if(vZ<.35||sceneZ()<vZ)discard;float r=length(vP*(1.+.06*sin(atan(vP.y,vP.x)*3.+vS*30.)));float px=fwidth(r);float a=1.-smoothstep(1.-max(px,uSoft),1.,r);a*=vF*uK;if(a<.01)discard;a*=mix(1.,.35,smoothstep(2.2,.5,vZ));oC=vec4(uCol*a,a);}`,
      { uMid: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(50, 26, 50) }, uWind: { value: new THREE.Vector3(0.5, -1.5, 0.3) }, uT: { value: 0 }, uSize: { value: 0.05 }, uSway: { value: 0.35 }, uBurst: { value: new THREE.Vector4() }, uBurstT: { value: 0 }, uCol: { value: hex(0xf4f8ff) }, uSoft: { value: 0.25 }, uK: { value: 1 } });
    this.rain = flakes(2600,
      `in vec4 aS;out vec2 vP;out float vZ;uniform vec3 uMid,uBox,uWind;uniform float uT;void main(){vec3 p=aS.xyz*uBox+uWind*uT*(.9+.2*aS.w);vec3 o=uMid-uBox*.5;p=mod(p-o,uBox)+o;vec3 A=p,B=p-normalize(uWind)*(.5+.4*aS.w);${strip}vP=position.xy;vec3 q=mid+sd*position.x*.009;vZ=-q.z;gl_Position=projectionMatrix*vec4(q,1.);}`,
      `in vec2 vP;in float vZ;uniform vec3 uCol;uniform float uK;void main(){if(sceneZ()<vZ)discard;float a=uK*(1.-abs(vP.y))*.6;oC=vec4(uCol*a,a);}`,
      { uMid: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(34, 20, 34) }, uWind: { value: new THREE.Vector3(1.2, -17, 0.6) }, uT: { value: 0 }, uCol: { value: hex(0xdfeaf6) }, uK: { value: 1 } });
    for (const c of this.group.children) c.frustumCulled = false;
  }

  clear(): void {
    this.puffs.length = 0;
    this.sparks = [];
    this.beamN = this.flameN = this.burstN = this.ringN = this.coneN = 0;
    for (const l of [this.beams, this.flames, this.bursts, this.rings, this.cones]) for (const o of l) o.visible = false;
    (this.lines.material as THREE.ShaderMaterial).uniforms.uK!.value = 0;
    this.lines.visible = this.snow.visible = this.rain.visible = false;
    this.smokeInk(0xf1e6d6, 0xd6c3b0, 0xa28c98, 0x5a4658, 0);
  }

  smokeInk(lit: number, mid: number, dark: number, line: number, glow = 0): void {
    const u = this.puffMat.uniforms;
    u.uLit!.value.copy(hex(lit));
    u.uMid!.value.copy(hex(mid));
    u.uDark!.value.copy(hex(dark));
    u.uLine!.value.copy(hex(line));
    u.uGlow!.value = glow;
  }

  puff(p: V3 | THREE.Vector3, r: number, seed: number, life: number, tone = 0): void {
    if (life >= 1 || r <= 0 || this.puffs.length >= MAXP) return;
    this.puffs.push({ p: v3(p).clone(), r, seed: (seed * 0.61803) % 1, life, tone });
  }

  dust(c: V3 | THREE.Vector3, t: number, o: { n?: number; r?: number; speed?: number; rise?: number; dur?: number; seed?: number; arc?: [number, number]; ring?: number } = {}): void {
    if (t < 0) return;
    const at = v3(c), rnd = seeded(o.seed ?? 1), n = o.n ?? 22, dur = o.dur ?? 1.5;
    for (let i = 0; i < n; i++) {
      const u = rnd(), v = rnd(), w = rnd(), q = rnd();
      const a = o.arc ? o.arc[0] + (o.arc[1] - o.arc[0]) * u : ((i + u * 0.8) / n) * Math.PI * 2;
      const life = t / (dur * (0.65 + 0.6 * v));
      const s = (o.speed ?? 5) * (0.55 + 0.75 * w) * (1 - Math.exp(-t * 3.2)) / 3.2;
      const d = (o.ring ?? 0.8) + s;
      const r = (o.r ?? 0.7) * (0.55 + 0.75 * q) * (0.35 + 1.15 * (1 - Math.exp(-t * 5)));
      this.puff([at.x + Math.cos(a) * d, at.y + r * 0.55 + (o.rise ?? 0.7) * (1 - Math.exp(-t * 1.5)) * v, at.z + Math.sin(a) * d], r, i * 1.37 + (o.seed ?? 1) * 3.1, life, v > 0.7 ? 1 : 0);
    }
  }

  plume(c: V3 | THREE.Vector3, t: number, o: { rate?: number; r?: number; up?: V3; dur?: number; seed?: number; spread?: number; from?: number; till?: number } = {}): void {
    const at = v3(c), rate = o.rate ?? 9, dur = o.dur ?? 1.6, up = o.up ?? [0, 1.6, 0], sp = o.spread ?? 0.35;
    const t0 = o.from ?? -1e3, t1 = Math.min(t, o.till ?? 1e9);
    for (let i = Math.max(Math.ceil(t0 * rate), Math.ceil((t - dur) * rate)); i / rate <= t1; i++) {
      const age = t - i / rate;
      if (age < 0) continue;
      const a = Math.abs(Math.sin(i * 12.9898 + (o.seed ?? 0)) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233 + (o.seed ?? 0)) * 24634.6) % 1;
      const k = 1 - Math.exp(-age * 1.4);
      this.puff([at.x + up[0] * k * 1.1 + (a - 0.5) * sp * (1 + age * 2), at.y + up[1] * k * 1.1, at.z + up[2] * k * 1.1 + (b - 0.5) * sp * (1 + age * 2)], (o.r ?? 0.4) * (0.5 + 1.2 * k) * (0.8 + 0.4 * a), i + (o.seed ?? 0) * 7, age / dur, 0);
    }
  }

  spark(a: V3 | THREE.Vector3, b: V3 | THREE.Vector3, w: number, color: number, k = 1.3): void {
    if (this.sparks.length < MAXS) this.sparks.push({ a: v3(a).clone(), b: v3(b).clone(), w, c: hex(color), k });
  }

  sparksOut(c: V3 | THREE.Vector3, t: number, o: { n?: number; speed?: number; dur?: number; color?: number; seed?: number; dir?: V3; w?: number; g?: number; spread?: number } = {}): void {
    if (t < 0) return;
    const at = v3(c), rnd = seeded(o.seed ?? 5), dur = o.dur ?? 0.7, g = o.g ?? 12, d0 = o.dir ? v3(o.dir).clone().normalize() : null;
    for (let i = 0; i < (o.n ?? 30); i++) {
      const th = rnd() * 6.283, z = rnd() * 2 - 1, s = (o.speed ?? 12) * (0.35 + rnd()), l = dur * (0.45 + 0.7 * rnd());
      const d = new THREE.Vector3(Math.sqrt(1 - z * z) * Math.cos(th), z, Math.sqrt(1 - z * z) * Math.sin(th));
      if (d0) d.multiplyScalar(o.spread ?? 0.7).add(d0).normalize();
      if (t > l) continue;
      const pos = (u: number): THREE.Vector3 => at.clone().addScaledVector(d, (s * (1 - Math.exp(-u * 3))) / 3).add(new THREE.Vector3(0, -0.5 * g * u * u, 0));
      const p1 = pos(t), p0 = pos(Math.max(0, t - 0.045));
      if (p1.y < 0.02) continue;
      this.spark(p0, p1, (o.w ?? 0.06) * (1 - t / l), o.color ?? 0xffb040);
    }
  }

  beam(a: V3 | THREE.Vector3, b: V3 | THREE.Vector3, w: number, color: number, t: number, k = 1): void {
    const o = this.beams[this.beamN++];
    if (!o || k <= 0.01) return;
    const u = (o.material as THREE.ShaderMaterial).uniforms;
    o.visible = true;
    u.uA!.value.copy(v3(a));
    u.uB!.value.copy(v3(b));
    u.uW!.value = w;
    u.uCol!.value.copy(hex(color));
    u.uT!.value = t;
    u.uK!.value = k;
  }

  shot(from: V3 | THREE.Vector3, to: V3 | THREE.Vector3, t: number, o: { speed?: number; len?: number; w?: number; color?: number } = {}): boolean {
    if (t < 0) return false;
    const a = v3(from), b = v3(to), d = b.clone().sub(a), l = d.length();
    d.normalize();
    const head = t * (o.speed ?? 60), tail = head - (o.len ?? 7);
    if (tail > l) return false;
    this.beam(a.clone().addScaledVector(d, Math.max(0, tail)), a.clone().addScaledVector(d, Math.min(l, head)), o.w ?? 0.45, o.color ?? 0xff6a3a, t);
    return true;
  }

  flame(a: V3 | THREE.Vector3, dir: V3 | THREE.Vector3, len: number, w: number, t: number, k = 1, color = 0xff7a2a, color2 = 0xffd45a): void {
    const o = this.flames[this.flameN++];
    if (!o || k <= 0.02) return;
    const u = (o.material as THREE.ShaderMaterial).uniforms;
    o.visible = true;
    u.uA!.value.copy(v3(a));
    u.uB!.value.copy(v3(a)).addScaledVector(v3(dir).clone().normalize(), len * (0.6 + 0.4 * k));
    u.uW!.value = w;
    u.uT!.value = t;
    u.uK!.value = k;
    u.uCol!.value.copy(hex(color));
    u.uCol2!.value.copy(hex(color2));
  }

  burst(at: V3 | THREE.Vector3, r: number, color: number, k = 1, seed = 0, n = 11): void {
    const o = this.bursts[this.burstN++];
    if (!o || k <= 0) return;
    const u = (o.material as THREE.ShaderMaterial).uniforms;
    o.visible = true;
    u.uA!.value.copy(v3(at));
    u.uW!.value = r;
    u.uCol!.value.copy(hex(color));
    u.uK!.value = k;
    u.uSeed!.value = seed;
    u.uRot!.value = seed * 1.7;
    u.uN!.value = n;
  }

  ring(at: V3 | THREE.Vector3, r: number, k: number, color = 0xffffff, seed = 0): void {
    const o = this.rings[this.ringN++];
    if (!o || k <= 0 || k >= 1) return;
    const u = (o.material as THREE.ShaderMaterial).uniforms;
    o.visible = true;
    u.uA!.value.copy(v3(at));
    u.uW!.value = r;
    u.uK!.value = k;
    u.uCol!.value.copy(hex(color));
    u.uSeed!.value = seed;
  }

  shaft(a: V3 | THREE.Vector3, b: V3 | THREE.Vector3, r0: number, r1: number, color: number, k: number): void {
    const o = this.cones[this.coneN++];
    if (!o || k <= 0) return;
    const u = (o.material as THREE.ShaderMaterial).uniforms;
    o.visible = true;
    u.uA!.value.copy(v3(a));
    u.uB!.value.copy(v3(b));
    u.uRad!.value.set(r0, r1);
    u.uCol!.value.copy(hex(color));
    u.uK!.value = k;
  }

  focus(k: number, seed: number, o: { inner?: number; color?: number; n?: number; at?: [number, number] } = {}): void {
    const u = (this.lines.material as THREE.ShaderMaterial).uniforms;
    this.lines.visible = k > 0;
    u.uMode!.value = 0;
    u.uK!.value = k;
    u.uSeed!.value = seed;
    u.uIn!.value = o.inner ?? 0.75;
    u.uCol!.value.copy(hex(o.color ?? 0xffffff));
    u.uN!.value = o.n ?? 150;
    u.uC!.value.set(...(o.at ?? [0, 0]));
  }

  streaks(k: number, t: number, dir: [number, number], o: { density?: number; color?: number; n?: number } = {}): void {
    const u = (this.lines.material as THREE.ShaderMaterial).uniforms;
    this.lines.visible = k > 0;
    u.uMode!.value = 1;
    u.uK!.value = k;
    u.uSeed!.value = t;
    u.uDir!.value.set(...dir);
    u.uIn!.value = o.density ?? 0.3;
    u.uCol!.value.copy(hex(o.color ?? 0xffffff));
    u.uN!.value = o.n ?? 26;
    u.uC!.value.set(0, 0);
  }

  snowfall(c: THREE.Vector3, t: number, o: { size?: number; wind?: V3; box?: V3; sway?: number; k?: number; burst?: V3; burstT?: number; power?: number; soft?: number } = {}): void {
    const u = (this.snow.material as THREE.ShaderMaterial).uniforms;
    this.snow.visible = true;
    u.uMid!.value.copy(c);
    u.uT!.value = t;
    u.uSize!.value = o.size ?? 0.05;
    u.uWind!.value.set(...(o.wind ?? [0.5, -1.5, 0.3]));
    u.uBox!.value.set(...(o.box ?? [50, 26, 50]));
    u.uSway!.value = o.sway ?? 0.35;
    u.uK!.value = o.k ?? 1;
    u.uSoft!.value = o.soft ?? 0.25;
    u.uBurst!.value.set(...(o.burst ?? [0, 0, 0]), o.burst ? (o.power ?? 1) : 0);
    u.uBurstT!.value = o.burstT ?? 0;
  }

  rainfall(c: THREE.Vector3, t: number, k = 1): void {
    const u = (this.rain.material as THREE.ShaderMaterial).uniforms;
    this.rain.visible = true;
    u.uMid!.value.copy(c);
    u.uT!.value = t;
    u.uK!.value = k;
  }

  flush(cam: THREE.Camera, sun: THREE.Vector3): void {
    const vm = cam.matrixWorldInverse;
    const z = (p: THREE.Vector3): number => vm.elements[2]! * p.x + vm.elements[6]! * p.y + vm.elements[10]! * p.z + vm.elements[14]!;
    this.puffs.sort((a, b) => z(a.p) - z(b.p));
    const A = this.puffGeo.getAttribute("aPos") as THREE.InstancedBufferAttribute, B = this.puffGeo.getAttribute("aDat") as THREE.InstancedBufferAttribute;
    this.puffs.forEach((p, i) => {
      A.setXYZW(i, p.p.x, p.p.y, p.p.z, p.r);
      B.setXYZW(i, p.seed, p.life, p.tone, 0);
    });
    A.needsUpdate = B.needsUpdate = true;
    this.puffGeo.instanceCount = this.puffs.length;
    this.puffMesh.visible = this.puffs.length > 0;
    const s = sun.clone().transformDirection(vm);
    this.puffMat.uniforms.uLight!.value.set(s.x, s.y);
    const C = this.sparkGeo.getAttribute("aA") as THREE.InstancedBufferAttribute, D = this.sparkGeo.getAttribute("aB") as THREE.InstancedBufferAttribute, E = this.sparkGeo.getAttribute("aC") as THREE.InstancedBufferAttribute;
    this.sparks.forEach((q, i) => {
      C.setXYZW(i, q.a.x, q.a.y, q.a.z, q.w);
      D.setXYZW(i, q.b.x, q.b.y, q.b.z, q.k);
      E.setXYZ(i, q.c.x, q.c.y, q.c.z);
    });
    C.needsUpdate = D.needsUpdate = E.needsUpdate = true;
    this.sparkGeo.instanceCount = this.sparks.length;
  }
}
