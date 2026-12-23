import { type Detail, type Loop, type Mesh, type Plane, type Tier, type Weave, affine, brick, clip, draped, empty, extruded, gather, lattice, lofted, loopOf, mapLoop, pierced, revolve, rounded, sphere, stain, sweep, twist } from "./mesh.ts";

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
export type Axis = "x" | "y" | "z";

const FAR = 1e3;
const WOVEN = 987654.25;
const DRAPED = 987655.25;
const S = Math.SQRT1_2;
const n = (v: number): string => {
  const s = String(+v.toFixed(9));
  return s[0] === "-" ? `(${s})` : s;
};

export class Gen {
  body: string[] = [];
  tables: Float64Array[] = [];
  private count = 0;
  readonly want: boolean;
  readonly far: number;
  readonly pins: boolean;
  pinned = false;

  constructor(want: boolean, far = 0, pins = false) {
    this.want = want;
    this.far = far;
    this.pins = pins;
  }

  v(e: string): string {
    const name = `v${this.count++}`;
    this.body.push(`const ${name}=${e};`);
    return name;
  }

  l(e: string): string {
    const name = `v${this.count++}`;
    this.body.push(`let ${name}=${e};`);
    return name;
  }

  raw(s: string): void {
    this.body.push(s);
  }

  table(data: ArrayLike<number>): string {
    this.tables.push(Float64Array.from(data));
    return `T${this.tables.length - 1}`;
  }
}

type Trace = (tol: number) => readonly Loop[] | null;
export interface Shape {
  lo: V2;
  hi: V2;
  e(g: Gen, u: string, v: string): string;
  loops?: Trace;
}

type Make = (d: Detail) => Mesh | null;
export interface Solid {
  lo: V3;
  hi: V3;
  e(g: Gen, x: string, y: string, z: string): [string, string];
  make?: Make;
  kids?: () => readonly Solid[];
  planes?: readonly Plane[];
  guards?: readonly Plane[];
}

type Emit = (g: Gen, x: string, y: string, z: string) => [string, string];
const solid = (lo: V3, hi: V3, e: Emit, make?: Make): Solid => (make ? { lo, hi, e, make } : { lo, hi, e });
const shape = (lo: V2, hi: V2, e: Shape["e"], loops?: Trace): Shape => (loops ? { lo, hi, e, loops } : { lo, hi, e });

export const bits = (s: Solid): readonly Solid[] => (s.kids ? s.kids() : [s]);
const leaf = ({ lo, hi, e, planes, guards }: Solid): Solid => ({ lo, hi, e, ...(planes ? { planes } : {}), ...(guards ? { guards } : {}) });
const once = <T>(f: () => T): (() => T) => {
  let v: T | undefined;
  return () => (v ??= f());
};
const each = (out: Solid, s: Solid, again: (k: Solid) => Solid, change: (m: Mesh, d: Detail) => Mesh): Solid => {
  if (s.kids) out.kids = once(() => bits(s).map(again));
  else if (s.make) {
    const make = s.make;
    out.make = (d) => {
      const m = make(d);
      return m && change(m, d);
    };
  }
  return out;
};
const clear = (k: Solid, r: Solid, room: number): boolean => {
  for (let i = 0; i < 3; i++) if (k.lo[i]! - room > r.hi[i]! || k.hi[i]! + room < r.lo[i]!) return true;
  return (r.guards ?? r.planes ?? []).some((p) => corners(k).every((c) => c[0] * p[0] + c[1] * p[1] + c[2] * p[2] - p[3] > room));
};
const beside = (k: Solid, line: Solid, room: number): boolean => {
  if (clear(k, line, room)) return true;
  const p = line.planes?.length === 1 ? line.planes[0]! : null;
  return !!p && corners(k).every((c) => c[0] * p[0] + c[1] * p[1] + c[2] * p[2] - p[3] < -room);
};
const spare = (out: Solid, s: Solid, free: (k: Solid) => Solid | null, redo: (rest: Solid) => Solid): Solid => {
  if (!s.kids && !s.make) return out;
  out.kids = once(() => {
    const all = bits(s), rest: Solid[] = [], kept: (Solid | null)[] = [];
    let slot = -1;
    for (const k of all) {
      const f = k.make ? free(k) : null;
      if (f) kept.push(f);
      else {
        if (slot < 0) {
          slot = kept.length;
          kept.push(null);
        }
        rest.push(k);
      }
    }
    if (slot >= 0) kept[slot] = rest.length === all.length ? leaf(out) : leaf(redo(add(...rest)));
    return kept as Solid[];
  });
  return out;
};

const PRELUDE = `
const {sqrt,abs,max,min,atan2,sin,cos,round,hypot,PI}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const poly=(T)=>{let lu=NaN,lv=NaN,ld=0;const N=T.length;return(u,v)=>{
if(u===lu&&v===lv)return ld;lu=u;lv=v;let d=1e18,s=1;
for(let i=0;i<N;i+=6){const wx=u-T[i],wy=v-T[i+1],ex=T[i+2],ey=T[i+3];
if(T[i+5]!==0){let t=(wx*ex+wy*ey)*T[i+4];t=t<0?0:t>1?1:t;const bx=wx-ex*t,by=wy-ey*t,q=bx*bx+by*by;if(q<d)d=q;}
const a=wy>=0,b=wy<ey,c=ex*wy>ey*wx;if(a?b&&c:!b&&!c)s=-s;}
return ld=s*sqrt(d);};};
const loom=(T)=>{const K=T[1],N=T[2],M=4+K,Z=M+K*N*4,E=new Float64Array(N*6);let lw=NaN;
const at=(w)=>{lw=w;let i=0;while(i<K-2&&w>T[5+i])i++;const a=T[4+i],h=T[5+i]-a;let t=(w-a)/h;t=t<0?0:t>1?1:t;
const t2=t*t,t3=t2*t,L=T[3],p=L?1-t:2*t3-3*t2+1,q=L?0:(t3-2*t2+t)*h,r=L?t:3*t2-2*t3,s=L?0:(t3-t2)*h;
for(let j=0,c=M+i*N*4,d=c+N*4,o=0;j<N;j++,c+=4,d+=4,o+=6){E[o]=p*T[c]+q*T[c+1]+r*T[d]+s*T[d+1];E[o+1]=p*T[c+2]+q*T[c+3]+r*T[d+2]+s*T[d+3];}
for(let j=0,o=0;j<N;j++,o+=6){const k=j===N-1?0:o+6,ex=E[k]-E[o],ey=E[k+1]-E[o+1];E[o+2]=ex;E[o+3]=ey;E[o+4]=1/max(1e-18,ex*ex+ey*ey);E[o+5]=T[Z+j];}};
return(u,v,w)=>{if(w!==lw)at(w);let d=1e18,s=1;
for(let i=0;i<E.length;i+=6){const wx=u-E[i],wy=v-E[i+1],ex=E[i+2],ey=E[i+3];
if(E[i+5]!==0){let t=(wx*ex+wy*ey)*E[i+4];t=t<0?0:t>1?1:t;const bx=wx-ex*t,by=wy-ey*t,q=bx*bx+by*by;if(q<d)d=q;}
const a=wy>=0,b=wy<ey,c=ex*wy>ey*wx;if(a?b&&c:!b&&!c)s=-s;}
return s*sqrt(d);};};
const drape=(T)=>{const nu=T[1],nv=T[2],h=T[3],K=[];const at=(i,j)=>4+(j*nu+i)*3;
for(let j=0;j+1<nv;j++)for(let i=0;i+1<nu;i++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);K.push([a,b,c],[a,c,d]);}
const Q=[];const grow=(L)=>{const id=Q.length;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of L)for(const v of t)for(let k=0;k<3;k++){lo[k]=min(lo[k],T[v+k]);hi[k]=max(hi[k],T[v+k]);}
Q.push(null);if(L.length<5){Q[id]=[lo,hi,L.map((t)=>{const o=[T[t[0]],T[t[0]+1],T[t[0]+2]];return[...o,T[t[1]]-o[0],T[t[1]+1]-o[1],T[t[1]+2]-o[2],T[t[2]]-o[0],T[t[2]+1]-o[1],T[t[2]+2]-o[2]];}),0,0];return id;}
let k=0;for(let q=1;q<3;q++)if(hi[q]-lo[q]>hi[k]-lo[k])k=q;L.sort((s,t)=>T[s[0]+k]+T[s[1]+k]+T[s[2]+k]-T[t[0]+k]-T[t[1]+k]-T[t[2]+k]);const m=L.length>>1;const a=grow(L.slice(0,m)),b=grow(L.slice(m));Q[id]=[lo,hi,null,a,b];return id;};grow(K);
const gapTo=(q,x,y,z)=>{const a=max(max(q[0][0]-x,x-q[1][0]),0),b=max(max(q[0][1]-y,y-q[1][1]),0),c=max(max(q[0][2]-z,z-q[1][2]),0);return a*a+b*b+c*c;};
const tri=(t,x,y,z)=>{const px=x-t[0],py=y-t[1],pz=z-t[2],bx=t[3],by=t[4],bz=t[5],cx=t[6],cy=t[7],cz=t[8];
const bb=bx*bx+by*by+bz*bz,bc=bx*cx+by*cy+bz*cz,cc=cx*cx+cy*cy+cz*cz,pb=px*bx+py*by+pz*bz,pc=px*cx+py*cy+pz*cz,D=bb*cc-bc*bc;
let u=D>1e-14?(cc*pb-bc*pc)/D:-1,v=D>1e-14?(bb*pc-bc*pb)/D:-1;
if(u<0||v<0||u+v>1){let best=1e18,bu=0,bv=0;const tryit=(s,t)=>{const dx=px-bx*s-cx*t,dy=py-by*s-cy*t,dz=pz-bz*s-cz*t,q=dx*dx+dy*dy+dz*dz;if(q<best){best=q;bu=s;bv=t;}};
tryit(clamp(pb/max(bb,1e-18),0,1),0);tryit(0,clamp(pc/max(cc,1e-18),0,1));const ex=cx-bx,ey=cy-by,ez=cz-bz,w=clamp(((px-bx)*ex+(py-by)*ey+(pz-bz)*ez)/max(ex*ex+ey*ey+ez*ez,1e-18),0,1);tryit(1-w,w);return best;}
const dx=px-bx*u-cx*v,dy=py-by*u-cy*v,dz=pz-bz*u-cz*v;return dx*dx+dy*dy+dz*dz;};
const heap=new Int32Array(128);return(x,y,z)=>{let best=1e18,n=0;heap[n++]=0;while(n){const q=Q[heap[--n]];if(gapTo(q,x,y,z)>=best)continue;if(q[2]){for(const t of q[2]){const d=tri(t,x,y,z);if(d<best)best=d;}continue;}
const a=gapTo(Q[q[3]],x,y,z),b=gapTo(Q[q[4]],x,y,z);if(a<b){if(b<best)heap[n++]=q[4];if(a<best)heap[n++]=q[3];}else{if(a<best)heap[n++]=q[3];if(b<best)heap[n++]=q[4];}}return sqrt(best)-h;};};
let along=0;
const chain=(T,x,y,z)=>{let d=1e18;
for(let i=0;i<T.length;i+=10){const wx=x-T[i],wy=y-T[i+1],wz=z-T[i+2],ex=T[i+3],ey=T[i+4],ez=T[i+5];
let t=(wx*ex+wy*ey+wz*ez)*T[i+6];t=t<0?0:t>1?1:t;const bx=wx-ex*t,by=wy-ey*t,bz=wz-ez*t;
const q=sqrt(bx*bx+by*by+bz*bz)-(T[i+7]+(T[i+8]-T[i+7])*t);if(q<d){d=q;along=T[i+9]+t/sqrt(T[i+6]);}}
return d;};
const track=(T,y,out)=>{const N=T[0],K=T[1];let i=0;while(i<N-2&&y>T[3+(i+1)*K])i++;
const a=3+i*K,b=a+K,y0=T[a],y1=T[b];let t=(y-y0)/(y1-y0);t=t<0?0:t>1?1:t;
if(T[2])for(let k=1;k<K;k+=2)out[(k-1)>>1]=T[a+k]+(T[b+k]-T[a+k])*t;
else for(let k=1;k<K;k+=2){const p=T[a+k],q=T[b+k],m=T[a+k+1]*(y1-y0),n=T[b+k+1]*(y1-y0),t2=t*t,t3=t2*t;
out[(k-1)>>1]=(2*t3-3*t2+1)*p+(t3-2*t2+t)*m+(3*t2-2*t3)*q+(t3-t2)*n;}};
`;

export interface Field {
  dist: (x: number, y: number, z: number) => number;
  mat: (x: number, y: number, z: number) => number;
  source: string;
}

export function compile(s: Solid, fallback: number, far = 0): Field {
  const one = (want: boolean): { code: string; tables: Float64Array[] } => {
    const g = new Gen(want, far);
    const [d, m] = s.e(g, "x", "y", "z");
    const polys = g.tables.map((_, i) => `const T${i}=TT[${i}],P${i}=T${i}[0]===${WOVEN}?loom(T${i}):T${i}[0]===${DRAPED}?drape(T${i}):poly(T${i});`).join("");
    return { code: `${PRELUDE}${polys}const O=new Float64Array(16);return (x,y,z)=>{${g.body.join("")}return ${want ? `${m}<0?${m}===-33?${fallback | 32}:${fallback}:${m}` : d};};`, tables: g.tables };
  };
  const a = one(false);
  const b = one(true);
  const make = (x: { code: string; tables: Float64Array[] }): Field["dist"] => new Function("TT", x.code)(x.tables) as Field["dist"];
  const source = `${b.code}|${b.tables.map((t) => Array.from(t).join()).join(";")}`;
  return { dist: make(a), mat: make(b), source };
}

export interface Pins {
  near: (x: number, y: number, z: number, out: Float64Array) => number;
  source: string;
}

export function compilePins(s: Solid): Pins | null {
  const g = new Gen(false, 0, true);
  s.e(g, "x", "y", "z");
  if (!g.pinned) return null;
  const code = `${PRELUDE}${g.tables.map((_, i) => `const T${i}=TT[${i}],P${i}=T${i}[0]===${WOVEN}?loom(T${i}):T${i}[0]===${DRAPED}?drape(T${i}):poly(T${i});`).join("")}const O=new Float64Array(16);let pin=1e9,pinR=0,pinM=-1;return (x,y,z,out)=>{pin=1e9;${g.body.join("")}out[0]=pinR;out[1]=pinM;return pin;};`;
  return { near: new Function("TT", code)(g.tables) as Pins["near"], source: `${code}|${g.tables.map((t) => Array.from(t).join()).join(";")}` };
}

type Corner = readonly [number, number, number?, number?];

const flatten = (points: readonly Corner[], tol: number): V2[] => trail(points, tol).p;

function trail(points: readonly Corner[], tol: number): { p: V2[]; soft: boolean[] } {
  const count = points.length;
  let area = 0;
  for (let i = 0; i < count; i++) {
    const a = points[i]!, b = points[(i + 1) % count]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  const turn = area > 0 ? 1 : -1;
  const edges: V2[][] = points.map((a, i) => {
    const b = points[(i + 1) % count]!;
    const s = a[3] ?? 0;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (!s || len < 1e-6) return [[a[0], a[1]], [b[0], b[1]]];
    const sag = s * turn;
    const r = (len * len) / 8 / Math.abs(sag) + Math.abs(sag) / 2;
    const half = 2 * Math.atan2(2 * Math.abs(sag), len);
    const steps = Math.max(2, Math.ceil(half / Math.acos(Math.max(0.2, 1 - tol / r))));
    const nx = dy / len, ny = -dx / len;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const cx = mx + nx * (sag - Math.sign(sag) * r), cy = my + ny * (sag - Math.sign(sag) * r);
    const a0 = Math.atan2(a[1] - cy, a[0] - cx);
    let a1 = Math.atan2(b[1] - cy, b[0] - cx);
    const dir = sag > 0 ? 1 : -1;
    while ((a1 - a0) * dir < 0) a1 += dir * Math.PI * 2;
    const out: V2[] = [];
    for (let k = 0; k <= steps; k++) {
      const q = a0 + ((a1 - a0) * k) / steps;
      out.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]);
    }
    out[0] = [a[0], a[1]];
    out[steps] = [b[0], b[1]];
    return out;
  });
  const trim = (line: V2[], t: number): V2[] => {
    let left = t;
    const out = line.slice();
    while (out.length > 1) {
      const a = out[0]!, b = out[1]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > left) {
        out[0] = [a[0] + ((b[0] - a[0]) * left) / len, a[1] + ((b[1] - a[1]) * left) / len];
        return out;
      }
      left -= len;
      out.shift();
    }
    return out;
  };
  const cuts = points.map((p, i) => {
    const r = p[2] ?? 0;
    if (!r) return null;
    const into = edges[(i + count - 1) % count]!, from = edges[i]!;
    const u = into.at(-2)!, v = from[1]!;
    const ax = u[0] - p[0], ay = u[1] - p[1], bx = v[0] - p[0], by = v[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    const cosine = Math.max(-1, Math.min(1, (ax * bx + ay * by) / la / lb));
    const inner = Math.acos(cosine);
    if (inner > Math.PI - 0.02) return null;
    return { r, t: r > 0 ? r / Math.tan(inner / 2) : -r, inner };
  });
  const out: V2[] = [], soft: boolean[] = [];
  const mark = (s: boolean): void => {
    while (soft.length < out.length) soft.push(s);
  };
  points.forEach((p, i) => {
    const c = cuts[i];
    const into = edges[(i + count - 1) % count]!;
    let body = edges[i]!;
    if (c) {
      const a = trim(into.slice().reverse(), c.t)[0]!;
      const b = trim(body, c.t)[0]!;
      out.push(a);
      if (c.r > 0) {
        const sweep = Math.PI - c.inner;
        const steps = Math.max(1, Math.ceil(sweep / 2 / Math.acos(Math.max(0.2, 1 - tol / c.r))));
        const w = Math.cos(sweep / 2);
        for (let k = 1; k < steps; k++) {
          const t = k / steps, s = 1 - t;
          const q = s * s + 2 * w * s * t + t * t;
          out.push([(s * s * a[0] + 2 * w * s * t * p[0] + t * t * b[0]) / q, (s * s * a[1] + 2 * w * s * t * p[1] + t * t * b[1]) / q]);
        }
      }
      out.push(b);
      mark(c.r > 0);
      body = trim(body, c.t);
    } else out.push([p[0], p[1]]);
    mark(false);
    const next = cuts[(i + 1) % count];
    const rest = next ? trim(body.slice().reverse(), next.t).reverse() : body;
    for (let k = 1; k < rest.length - 1; k++) out.push(rest[k]!);
    mark(true);
  });
  const keep = out.map((p, i) => {
    const q = out[(i + 1) % out.length]!;
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6;
  });
  return { p: out.filter((_, i) => keep[i]), soft: soft.filter((_, i) => keep[i]) };
}

const blunt = (points: readonly Corner[], tol: number): readonly Corner[] => (tol < 0.01 ? points : points.map((p) => (p[2] && Math.abs(p[2]) * (p[2] > 0 ? 0.41 : 0.7) < tol ? [p[0], p[1], 0, p[3] ?? 0] as const : p)));
const traced = (points: readonly Corner[]): Trace => (tol) => {
  const { p, soft } = trail(blunt(points, tol), tol);
  return p.length < 3 ? null : [loopOf(p, soft, tol)];
};

function outline(points: readonly V2[], seen: readonly boolean[], loops?: Trace): Shape {
  const data: number[] = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const ex = b[0] - a[0], ey = b[1] - a[1];
    data.push(a[0], a[1], ex, ey, 1 / Math.max(1e-18, ex * ex + ey * ey), seen[i] ? 1 : 0);
    x0 = Math.min(x0, a[0]);
    y0 = Math.min(y0, a[1]);
    x1 = Math.max(x1, a[0]);
    y1 = Math.max(y1, a[1]);
  });
  return shape([x0, y0], [x1, y1], (g, u, v) => {
    const t = g.table(data);
    return g.v(`P${t.slice(1)}(${u},${v})`);
  }, loops);
}

export function poly(points: readonly Corner[], tol = 0.0025): Shape {
  const p = flatten(points, tol);
  return outline(p, p.map(() => true), traced(points));
}

export function mirrored(points: readonly Corner[], tol = 0.0025): Shape {
  const first = points[0]!, last = points.at(-1)!;
  const line: Corner[] = [...(Math.abs(first[0]) > 1e-6 ? [[0, first[1]] as Corner] : []), ...points, ...(Math.abs(last[0]) > 1e-6 ? [[0, last[1]] as Corner] : [])];
  const ring: Corner[] = [...line, [-FAR, last[1]], [-FAR, first[1]]];
  const p = flatten(ring, tol);
  const seen = p.map((a, i) => {
    const b = p[(i + 1) % p.length]!;
    return a[0] > -FAR / 2 && b[0] > -FAR / 2;
  });
  const s = outline(p, seen);
  const wide = Math.max(...p.filter((q) => q[0] > -FAR / 2).map((q) => q[0]));
  const free = line.map((q, i): Corner => (i === 0 ? [0, q[1], 0, q[3] ?? 0] : i === line.length - 1 ? [0, q[1], 0, line[i - 1]![3] ?? 0] : q));
  const back = free.map((q, i): Corner => [-q[0], q[1], q[2] ?? 0, i ? (free[i - 1]![3] ?? 0) : 0]).filter((q) => q[0] < -1e-6).reverse();
  return shape([-wide, s.lo[1]], [wide, s.hi[1]], (g, u, v) => s.e(g, g.v(`abs(${u})`), v), traced([...free, ...back]));
}

export function spline(points: readonly V2[], closed = true, steps = 10): V2[] {
  const out: V2[] = [];
  const count = points.length;
  const at = (i: number): V2 => (closed ? points[(i + count) % count]! : points[Math.max(0, Math.min(count - 1, i))]!);
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(at(count - 1));
  return out;
}

export const circle = (r: number, x = 0, y = 0): Shape => shape([x - r, y - r], [x + r, y + r], (g, u, v) => g.v(`hypot(${u}-${n(x)},${v}-${n(y)})-${n(r)}`), (tol) => [rounded(r, x, y, tol)]);
export const rect = (w: number, h: number, r = 0, x = 0, y = 0): Shape =>
  shape([x - w, y - h], [x + w, y + h], (g, u, v) => {
    const a = g.v(`abs(${u}-${n(x)})-${n(w - Math.max(0, r))}`);
    const b = g.v(`abs(${v}-${n(y)})-${n(h - Math.max(0, r))}`);
    if (r < 0) return g.v(`max(${a},${b},(${a}+${b}+${n(-r)})*${S})`);
    return g.v(`(${a}>0&&${b}>0?sqrt(${a}*${a}+${b}*${b}):max(${a},${b}))-${n(r)}`);
  }, traced([[x - w, y - h, r], [x + w, y - h, r], [x + w, y + h, r], [x - w, y + h, r]]));
export const ngon = (count: number, r: number, spin = 0): Shape => poly(Array.from({ length: count }, (_, i) => [Math.cos((i / count) * Math.PI * 2 + spin) * r, Math.sin((i / count) * Math.PI * 2 + spin) * r] as V2));
export const slab2 = (a: number, b: number, axis: 0 | 1 = 1): Shape => shape(axis ? [-FAR, a] : [a, -FAR], axis ? [FAR, b] : [b, FAR], (g, u, v) => g.v(`abs(${axis ? v : u}-${n((a + b) / 2)})-${n((b - a) / 2)}`));
export const half2 = (nx: number, ny: number, d: number): Shape => {
  const l = Math.hypot(nx, ny);
  return shape([-FAR, -FAR], [FAR, FAR], (g, u, v) => g.v(`${u}*${n(nx / l)}+${v}*${n(ny / l)}-${n(d)}`));
};
export const grow2 = (s: Shape, d: number): Shape => shape([s.lo[0] - d, s.lo[1] - d], [s.hi[0] + d, s.hi[1] + d], (g, u, v) => g.v(`${s.e(g, u, v)}-${n(d)}`));
const recast = (s: Shape, f: (l: Loop) => Loop): Trace | undefined => {
  const loops = s.loops;
  return loops && ((tol) => loops(tol)?.map(f) ?? null);
};
export const move2 = (s: Shape, x: number, y: number): Shape => shape([s.lo[0] + x, s.lo[1] + y], [s.hi[0] + x, s.hi[1] + y], (g, u, v) => s.e(g, g.v(`${u}-${n(x)}`), g.v(`${v}-${n(y)}`)), recast(s, (l) => mapLoop(l, (p) => [p[0] + x, p[1] + y], (q) => q)));
export const turn2 = (s: Shape, a: number): Shape => {
  const c = Math.cos(a), k = Math.sin(a);
  const all = [s.lo, s.hi, [s.lo[0], s.hi[1]], [s.hi[0], s.lo[1]]].map((p) => [p[0]! * c - p[1]! * k, p[0]! * k + p[1]! * c]);
  return shape([Math.min(...all.map((p) => p[0]!)), Math.min(...all.map((p) => p[1]!))], [Math.max(...all.map((p) => p[0]!)), Math.max(...all.map((p) => p[1]!))], (g, u, v) => s.e(g, g.v(`${u}*${n(c)}+${v}*${n(k)}`), g.v(`${v}*${n(c)}-${u}*${n(k)}`)), recast(s, (l) => mapLoop(l, (p) => [p[0] * c - p[1] * k, p[0] * k + p[1] * c], (q) => [q[0] * c - q[1] * k, q[0] * k + q[1] * c])));
};
export const flip2 = (s: Shape): Shape => shape([-s.hi[0], s.lo[1]], [-s.lo[0], s.hi[1]], (g, u, v) => s.e(g, g.v(`-${u}`), v), recast(s, (l) => mapLoop(l, (p) => [-p[0], p[1]], (q) => [-q[0], q[1]], true)));
export const add2 = (...list: Shape[]): Shape => shape([Math.min(...list.map((s) => s.lo[0])), Math.min(...list.map((s) => s.lo[1]))], [Math.max(...list.map((s) => s.hi[0])), Math.max(...list.map((s) => s.hi[1]))], (g, u, v) => g.v(`min(${list.map((s) => s.e(g, u, v)).join()})`));
export const cut2 = (a: Shape, ...list: Shape[]): Shape => shape(a.lo, a.hi, (g, u, v) => g.v(`max(${a.e(g, u, v)},${list.map((s) => `-${s.e(g, u, v)}`).join()})`), a.loops && list.every((s) => s.loops) ? (tol) => {
  const outer = a.loops!(tol), holes = list.map((s) => s.loops!(tol));
  return outer && holes.every((h) => h) ? pierced(outer, holes.flatMap((h) => h!)) : null;
} : undefined);
export const meet2 = (...list: Shape[]): Shape => shape([Math.max(...list.map((s) => s.lo[0])), Math.max(...list.map((s) => s.lo[1]))], [Math.min(...list.map((s) => s.hi[0])), Math.min(...list.map((s) => s.hi[1]))], (g, u, v) => g.v(`max(${list.map((s) => s.e(g, u, v)).join()})`));
export const sym2 = (s: Shape): Shape => shape([-Math.max(Math.abs(s.lo[0]), Math.abs(s.hi[0])), s.lo[1]], [Math.max(Math.abs(s.lo[0]), Math.abs(s.hi[0])), s.hi[1]], (g, u, v) => s.e(g, g.v(`abs(${u})`), v));
export const wire2 = (points: readonly V2[], w: number, closed = false): Shape => {
  const list = closed ? [...points, points[0]!] : points;
  const data: number[] = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i]!, b = list[i + 1]!;
    const ex = b[0] - a[0], ey = b[1] - a[1];
    data.push(a[0], a[1], 0, ex, ey, 0, 1 / Math.max(1e-18, ex * ex + ey * ey), w, w, 0);
  }
  const xs = list.map((p) => p[0]), ys = list.map((p) => p[1]);
  return shape([Math.min(...xs) - w, Math.min(...ys) - w], [Math.max(...xs) + w, Math.max(...ys) + w], (g, u, v) => g.v(`chain(${g.table(data)},${u},${v},0)`));
};

const bevel = (g: Gen, a: string, b: string, c: number): string => (c > 0 ? g.v(`max(${a},${b},(${a}+${b}+${n(c)})*${S})`) : c < 0 ? g.v(`min(max(${a},${b}),${n(c)})+sqrt(max(${a}+${n(-c)},0)**2+max(${b}+${n(-c)},0)**2)`) : g.v(`max(${a},${b})`));

const plane = (axis: Axis, x: string, y: string, z: string): [string, string, string] => (axis === "x" ? [z, y, x] : axis === "y" ? [x, z, y] : [x, y, z]);
const place = (axis: Axis, u: number, v: number, w: number): V3 => (axis === "x" ? [w, v, u] : axis === "y" ? [u, w, v] : [u, v, w]);

export function extrude(s: Shape, axis: Axis, a: number, b: number, c = 0): Solid {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return solid(place(axis, s.lo[0], s.lo[1], lo), place(axis, s.hi[0], s.hi[1], hi), (g, x, y, z) => {
    const [u, v, w] = plane(axis, x, y, z);
    const d = s.e(g, u, v);
    const e = g.v(`abs(${w}-${n((lo + hi) / 2)})-${n((hi - lo) / 2)}`);
    return [bevel(g, d, e, c), "-1"];
  }, s.loops && ((o) => {
    const l = s.loops!(o.tol);
    return l && extruded(l, axis, lo, hi, c, o);
  }));
}

export function prism(s: Shape, axis: Axis, from = -FAR, to = FAR): Solid {
  if (from > -FAR || to < FAR) return extrude(s, axis, from, to);
  return solid(place(axis, s.lo[0], s.lo[1], -FAR), place(axis, s.hi[0], s.hi[1], FAR), (g, x, y, z) => {
    const [u, v] = plane(axis, x, y, z);
    return [s.e(g, u, v), "-1"];
  });
}

export function views(v: { front?: Shape; side?: Shape; top?: Shape }, c = 0): Solid {
  const lo = [-FAR, -FAR, -FAR], hi = [FAR, FAR, FAR];
  const clip = (i: number, a: number, b: number): void => {
    lo[i] = Math.max(lo[i]!, a);
    hi[i] = Math.min(hi[i]!, b);
  };
  if (v.front) { clip(0, v.front.lo[0], v.front.hi[0]); clip(1, v.front.lo[1], v.front.hi[1]); }
  if (v.side) { clip(2, v.side.lo[0], v.side.hi[0]); clip(1, v.side.lo[1], v.side.hi[1]); }
  if (v.top) { clip(0, v.top.lo[0], v.top.hi[0]); clip(2, v.top.lo[1], v.top.hi[1]); }
  return solid(lo as unknown as V3, hi as unknown as V3, (g, x, y, z) => {
    const d: string[] = [];
    if (v.front) d.push(v.front.e(g, x, y));
    if (v.side) d.push(v.side.e(g, z, y));
    if (v.top) d.push(v.top.e(g, x, z));
    if (d.length === 1) return [d[0]!, "-1"];
    if (d.length === 2) return [bevel(g, d[0]!, d[1]!, c), "-1"];
    const [p, q, r] = d as [string, string, string];
    if (c > 0) return [g.v(`max(${p},${q},${r},(${p}+${q}+${n(c)})*${S},(${p}+${r}+${n(c)})*${S},(${q}+${r}+${n(c)})*${S})`), "-1"];
    return [bevel(g, bevel(g, p, q, c), r, c), "-1"];
  });
}

export function lathe(s: Shape, axis: Axis = "y"): Solid {
  const r = Math.max(Math.abs(s.lo[0]), Math.abs(s.hi[0]));
  const a = axis === "x" ? [s.lo[1], -r, -r] : axis === "y" ? [-r, s.lo[1], -r] : [-r, -r, s.lo[1]];
  const b = axis === "x" ? [s.hi[1], r, r] : axis === "y" ? [r, s.hi[1], r] : [r, r, s.hi[1]];
  return solid(a as unknown as V3, b as unknown as V3, (g, x, y, z) => {
    const [p, q, h] = axis === "x" ? [y, z, x] : axis === "y" ? [x, z, y] : [x, y, z];
    return [s.e(g, g.v(`sqrt(${p}*${p}+${q}*${q})`), h!), "-1"];
  }, s.loops && ((o) => {
    const l = s.loops!(o.tol);
    return l && revolve(l, axis, o);
  }));
}

export const box = (w: number, h: number, d: number, c = 0): Solid =>
  solid([-w, -h, -d], [w, h, d], (g, x, y, z) => {
    const a = g.v(`abs(${x})-${n(w)}`), b = g.v(`abs(${y})-${n(h)}`), e = g.v(`abs(${z})-${n(d)}`);
    if (c > 0) return [g.v(`max(${a},${b},${e},(${a}+${b}+${n(c)})*${S},(${a}+${e}+${n(c)})*${S},(${b}+${e}+${n(c)})*${S})`), "-1"];
    if (c < 0) return [g.v(`sqrt(max(${a}+${n(-c)},0)**2+max(${b}+${n(-c)},0)**2+max(${e}+${n(-c)},0)**2)+min(max(${a},${b},${e})+${n(-c)},0)+${n(c)}`), "-1"];
    return [g.v(`max(${a},${b},${e})`), "-1"];
  }, c < 0 ? undefined : (o) => brick(w, h, d, c, o));

export const cyl = (r: number, a: number, b: number, axis: Axis = "y", c = 0, r2 = r): Solid => {
  const lo = Math.min(a, b), hi = Math.max(a, b), big = Math.max(r, r2);
  const p = axis === "x" ? [lo, -big, -big] : axis === "y" ? [-big, lo, -big] : [-big, -big, lo];
  const q = axis === "x" ? [hi, big, big] : axis === "y" ? [big, hi, big] : [big, big, hi];
  const slope = (r2 - r) / (b - a);
  const k = 1 / Math.sqrt(1 + slope * slope);
  return solid(p as unknown as V3, q as unknown as V3, (g, x, y, z) => {
    const [u, v, w] = axis === "x" ? [y, z, x] : axis === "y" ? [x, z, y] : [x, y, z];
    const d = slope ? g.v(`(sqrt(${u}*${u}+${v}*${v})-${n(r)}-(${w}-${n(a)})*${n(slope)})*${n(k)}`) : g.v(`sqrt(${u}*${u}+${v}*${v})-${n(r)}`);
    const e = g.v(`abs(${w}-${n((lo + hi) / 2)})-${n((hi - lo) / 2)}`);
    return [bevel(g, d, e, c), "-1"];
  }, (o) => {
    const [r0, r1] = a < b ? [r, r2] : [r2, r];
    const l = traced([[0, lo], [r0, lo, -Math.max(0, c)], [r1, hi, -Math.max(0, c)], [0, hi]])(o.tol);
    return l && revolve(l, axis, o);
  });
};

export const ball = (r: number): Solid => solid([-r, -r, -r], [r, r, r], (g, x, y, z) => [g.v(`sqrt(${x}*${x}+${y}*${y}+${z}*${z})-${n(r)}`), "-1"], (o) => sphere(r, r, r, o));
export const egg = (a: number, b: number, c: number): Solid =>
  solid([-a, -b, -c], [a, b, c], (g, x, y, z) => {
    const k = g.v(`hypot(${x}*${n(1 / a)},${y}*${n(1 / b)},${z}*${n(1 / c)})`);
    const q = g.v(`hypot(${x}*${n(1 / a / a)},${y}*${n(1 / b / b)},${z}*${n(1 / c / c)})`);
    return [g.v(`${k}*(${k}-1)/max(${q},1e-9)`), "-1"];
  }, (o) => sphere(a, b, c, o));
export const ring = (big: number, small: number, axis: Axis = "y"): Solid => lathe(circle(small, big, 0), axis);

export interface TubeOptions {
  taper?: number;
  pitch?: number;
  amp?: number;
}

export function curve(points: readonly V3[], steps = 8): V3[] {
  if (points.length < 3) return points.slice();
  const out: V3[] = [];
  const at = (i: number): V3 => points[Math.max(0, Math.min(points.length - 1, i))]!;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const f = (j: 0 | 1 | 2): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1), f(2)]);
    }
  }
  out.push(at(points.length - 1));
  return out;
}

export function tube(points: readonly V3[], r: number, o: TubeOptions = {}): Solid {
  const data: number[] = [];
  const lens = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1], p[2] - points[i]![2]));
  const total = lens.reduce((a, b) => a + b, 0);
  let run = 0;
  const end = o.taper ?? r;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i]!, b = points[i + 1]!;
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const l = lens[i]!;
    data.push(a[0], a[1], a[2], e[0], e[1], e[2], 1 / Math.max(1e-18, l * l), r + ((end - r) * run) / total, r + ((end - r) * (run + l)) / total, run);
    run += l;
  }
  const big = Math.max(r, end) + (o.amp ?? 0);
  const lo = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]!)) - big), hi = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]!)) + big);
  return solid(lo as unknown as V3, hi as unknown as V3, (g, x, y, z) => {
    const d = g.v(`chain(${g.table(data)},${x},${y},${z})`);
    if (!o.pitch) return [d, "-1"];
    return [g.v(`${d}+${n(o.amp ?? 0.03)}*cos(along*${n((Math.PI * 2) / o.pitch)})`), "-1"];
  }, (q) => sweep(points, r, { end, ...(o.pitch ? { pitch: o.pitch, amp: o.amp ?? 0.03 } : {}) }, q));
}

export interface Ring {
  y: number;
  w: number;
  f: number;
  b: number;
  c?: number;
  x?: number;
}

export function limb(rings: readonly Ring[], o: { round?: boolean; cap?: number; smooth?: boolean } = {}): Solid {
  const list = rings.slice().sort((p, q) => p.y - q.y);
  const props = list.map((r) => [r.w, (r.f + r.b) / 2, (r.f - r.b) / 2, r.c ?? 0.1, r.x ?? 0]);
  const slopes = props.map((p, i) => p.map((v, k) => {
    if (i === 0 || i === props.length - 1) return 0;
    const a = (v - props[i - 1]![k]!) / (list[i]!.y - list[i - 1]!.y), b = (props[i + 1]![k]! - v) / (list[i + 1]!.y - list[i]!.y);
    if (a * b <= 0) return 0;
    const wa = list[i]!.y - list[i - 1]!.y, wb = list[i + 1]!.y - list[i]!.y;
    return (3 * (wa + wb)) / ((2 * wb + wa) / a + (wb + 2 * wa) / b);
  }));
  const data = [list.length, 11, o.smooth === false ? 1 : 0];
  list.forEach((r, i) => {
    data.push(r.y);
    props[i]!.forEach((v, k) => data.push(v, slopes[i]![k]!));
  });
  let steep = 0;
  for (let i = 1; i < list.length; i++) for (const k of [0, 2]) steep = Math.max(steep, (Math.abs(props[i]![k]! - props[i - 1]![k]!) + Math.abs(props[i]![1]! - props[i - 1]![1]!)) / (list[i]!.y - list[i - 1]!.y));
  const k = 1 / Math.sqrt(1 + Math.min(4, steep * steep * 1.2));
  const w = Math.max(...list.map((r) => r.w + Math.abs(r.x ?? 0)));
  const y0 = list[0]!.y, y1 = list.at(-1)!.y;
  return solid([-w, y0, Math.min(...list.map((r) => r.b))], [w, y1, Math.max(...list.map((r) => r.f))], (g, x, y, z) => {
    g.raw(`track(${g.table(data)},${y},O);`);
    const [hw, mid, hd, c, off] = [0, 1, 2, 3, 4].map((i) => g.v(`O[${i}]`)) as [string, string, string, string, string];
    const a = g.v(`abs(${x}-${off})-${hw}`), b = g.v(`abs(${z}-${mid})-${hd}`);
    const d = o.round
      ? g.v(`(sqrt(max(${a}+${c},0)**2+max(${b}+${c},0)**2)+min(max(${a},${b})+${c},0)-${c})*${n(k)}`)
      : g.v(`max(${a},${b},(${a}+${b}+${c})*${S})*${n(k)}`);
    const e = g.v(`abs(${y}-${n((y0 + y1) / 2)})-${n((y1 - y0) / 2)}`);
    return [bevel(g, d, e, o.cap ?? 0.05), "-1"];
  }, (q) => {
    const arc = o.round ? (q.level === 0 ? 4 : q.level === 1 ? 2 : 1) : 1;
    const count = (arc + 1) * 4;
    const outline = (v: readonly number[]): V2[] => {
      const [hw, mid, hd, r0, off] = v as [number, number, number, number, number];
      const r = Math.min(r0, hw * 0.98, hd * 0.98);
      return ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).flatMap(([sx, sy], i) => Array.from({ length: arc + 1 }, (_, k): V2 => {
        const t = o.round ? (k / arc) * (Math.PI / 2) : k * (Math.PI / 2);
        const a = i % 2 ? Math.sin(t) : Math.cos(t), b = i % 2 ? Math.cos(t) : Math.sin(t);
        return [off! + sx * (hw - r + r * a), mid + sy * (hd - r + r * b)];
      }));
    };
    const at = props.map((v) => outline(v));
    const tiers = woven(list.map((r) => r.y), at, (i, j, k) => {
      const e = 1e-4, v = props[i]!, m = slopes[i]!;
      const a = outline(v.map((x, z) => x - m[z]! * e))[j]![k], b = outline(v.map((x, z) => x + m[z]! * e))[j]![k];
      return (b - a) / (2 * e);
    }, o.smooth === false, q.tol);
    return lofted(tiers, Array.from({ length: count }, (_, i) => (o.round ? i % (arc + 1) === 0 || i % (arc + 1) === arc ? false : false : true)), "y", o.cap ?? 0.05, q);
  });
}

function thinned(tiers: readonly Tier[], tol: number): Tier[] {
  const keep = new Set([0, tiers.length - 1]);
  const walk = (a: number, b: number): void => {
    if (b - a < 2) return;
    const from = tiers[a]!, to = tiers[b]!;
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const mid = tiers[i]!, t = (mid.w - from.w) / (to.w - from.w);
      let dev = 0;
      mid.p.forEach((p, j) => {
        const q = from.p[j]!, r = to.p[j]!;
        dev = Math.max(dev, Math.hypot(p[0] - q[0] - (r[0] - q[0]) * t, p[1] - q[1] - (r[1] - q[1]) * t));
      });
      if (dev > far) {
        far = dev;
        at = i;
      }
    }
    if (far <= tol) return;
    keep.add(at);
    walk(a, at);
    walk(at, b);
  };
  walk(0, tiers.length - 1);
  return tiers.filter((_, i) => keep.has(i));
}

function woven(at: readonly number[], rows: readonly (readonly V2[])[], slope: (i: number, j: number, k: 0 | 1) => number, linear: boolean, tol: number): Tier[] {
  const count = rows[0]!.length;
  const m = rows.map((r, i) => r.map((_, j): V2 => (linear ? [0, 0] : [slope(i, j, 0), slope(i, j, 1)])));
  const out: Tier[] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const a = rows[i]!, b = rows[i + 1]!, h = at[i + 1]! - at[i]!;
    if (linear) {
      const flat = a.map((p, j): V2 => [(b[j]![0] - p[0]) / h, (b[j]![1] - p[1]) / h]);
      const last = out.at(-1);
      if (last) out[out.length - 1] = { ...last, up: flat, down: last.up };
      else out.push({ w: at[i]!, p: a, up: flat });
      out.push({ w: at[i + 1]!, p: b, up: flat });
      continue;
    }
    let bend = 0;
    for (let j = 0; j < count; j++) for (const k of [0, 1] as const) {
      const d = (6 * (b[j]![k] - a[j]![k])) / h, p = m[i]![j]![k], q = m[i + 1]![j]![k];
      bend = Math.max(bend, Math.abs(d - 4 * p - 2 * q) * h, Math.abs(-d + 2 * p + 4 * q) * h);
    }
    const steps = Math.max(1, Math.min(14, Math.ceil(Math.sqrt(bend / (8 * tol)))));
    for (let s = i ? 1 : 0; s <= steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const p: V2[] = [], up: V2[] = [];
      for (let j = 0; j < count; j++) {
        const f = (k: 0 | 1): number => (2 * t3 - 3 * t2 + 1) * a[j]![k] + (t3 - 2 * t2 + t) * h * m[i]![j]![k] + (3 * t2 - 2 * t3) * b[j]![k] + (t3 - t2) * h * m[i + 1]![j]![k];
        const g = (k: 0 | 1): number => ((6 * t2 - 6 * t) * a[j]![k] + (6 * t - 6 * t2) * b[j]![k]) / h + (3 * t2 - 4 * t + 1) * m[i]![j]![k] + (3 * t2 - 2 * t) * m[i + 1]![j]![k];
        p.push([f(0), f(1)]);
        up.push([g(0), g(1)]);
      }
      out.push({ w: at[i]! + h * t, p, up });
    }
  }
  return thinned(out, tol * 0.6);
}

export type Knot = readonly [number, number, number?];
export interface Slice {
  at: number;
  p: readonly Knot[];
}

export function strand(p: readonly Knot[], hard: readonly boolean[], i: number): (t: number) => V2 {
  const count = p.length, j = (i + 1) % count, b = p[i]!, c = p[j]!;
  if (hard[i] && hard[j]) return (t) => [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t];
  const a = hard[i] ? null : p[(i + count - 1) % count]!, d = hard[j] ? null : p[(j + 1) % count]!;
  const l = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const lean = (from: Knot, mid: Knot, to: Knot, k: 0 | 1): number => {
    const u = Math.hypot(mid[0] - from[0], mid[1] - from[1]) || 1e-6, v = Math.hypot(to[0] - mid[0], to[1] - mid[1]) || 1e-6;
    return (((mid[k] - from[k]) / u) * v + ((to[k] - mid[k]) / v) * u) / (u + v);
  };
  const m0 = ([0, 1] as const).map((k) => (a ? lean(a, b, c, k) * l : Number.NaN)), m1 = ([0, 1] as const).map((k) => (d ? lean(b, c, d, k) * l : Number.NaN));
  for (const k of [0, 1] as const) {
    const chord = c[k] - b[k];
    if (!a) m0[k] = d ? 1.5 * chord - 0.5 * m1[k]! : chord;
    if (!d) m1[k] = a ? 1.5 * chord - 0.5 * m0[k]! : chord;
  }
  return (t) => {
    const t2 = t * t, t3 = t2 * t;
    const f = (k: 0 | 1): number => (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0[k]! + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1[k]!;
    return [f(0), f(1)];
  };
}

function thread(p: readonly Knot[], hard: readonly boolean[], steps: number, open: boolean): V2[] {
  const count = p.length;
  const out: V2[] = [];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    if (open && j === 0) {
      out.push([p[i]![0], p[i]![1]]);
      break;
    }
    if (hard[i] && hard[j]) {
      out.push([p[i]![0], p[i]![1]]);
      continue;
    }
    const run = strand(p, hard, i);
    for (let s = 0; s < steps; s++) out.push(run(s / steps));
  }
  return out;
}

export function loft(axis: Axis, slices: readonly Slice[], o: { c?: number; steps?: number; linear?: boolean; mirror?: "u" | "v"; veil?: readonly boolean[]; ink?: readonly number[]; ends?: number } = {}): Solid {
  const list = slices.slice().sort((a, b) => a.at - b.at);
  const hard = list[0]!.p.map((_, i) => list.some((q) => !!q.p[i]![2]));
  if (o.mirror) hard[0] = hard[hard.length - 1] = true;
  const rows = list.map((q) => {
    const line = thread(q.p, hard, o.steps ?? 6, !!o.mirror);
    if (!o.mirror) return line;
    const a = line[0]!, b = line.at(-1)!;
    return o.mirror === "u" ? [...line, [-50, b[1]] as V2, [-50, a[1]] as V2] : [...line, [b[0], -50] as V2, [a[0], -50] as V2];
  });
  const count = rows[0]!.length;
  const seen = rows[0]!.map((_, i) => (o.mirror && i >= count - 3 ? 0 : 1));
  const slope = (i: number, j: number, k: 0 | 1): number => {
    if (i === 0 || i === list.length - 1) {
      const a = i === 0 ? 0 : i - 1;
      return (rows[a + 1]![j]![k] - rows[a]![j]![k]) / (list[a + 1]!.at - list[a]!.at);
    }
    const p = list[i]!.at - list[i - 1]!.at, q = list[i + 1]!.at - list[i]!.at;
    const a = (rows[i]![j]![k] - rows[i - 1]![j]![k]) / p, b = (rows[i + 1]![j]![k] - rows[i]![j]![k]) / q;
    return a * b <= 0 ? 0 : (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  };
  const data = [WOVEN, list.length, count, o.linear ? 1 : 0, ...list.map((q) => q.at), ...rows.flatMap((r, i) => r.flatMap((v, j) => [v[0], slope(i, j, 0), v[1], slope(i, j, 1)])), ...seen];
  const shown = rows.flatMap((r) => r.filter((v) => v[0] > -49 && v[1] > -49));
  const u0 = Math.min(...shown.map((v) => v[0])), u1 = Math.max(...shown.map((v) => v[0])), v0 = Math.min(...shown.map((v) => v[1])), v1 = Math.max(...shown.map((v) => v[1]));
  const a = list[0]!.at, b = list.at(-1)!.at;
  return solid(place(axis, o.mirror === "u" ? -u1 : u0, o.mirror === "v" ? -v1 : v0, a), place(axis, u1, v1, b), (g, x, y, z) => {
    const [p, q, w] = plane(axis, x, y, z);
    const u = o.mirror === "u" ? g.v(`abs(${p})`) : p, v = o.mirror === "v" ? g.v(`abs(${q})`) : q;
    const h = g.v(`clamp(${w},${n(a)},${n(b)})`);
    const d = g.v(`P${g.table(data).slice(1)}(${u},${v},${h})`);
    const s = g.v(`(P${g.table(data).slice(1)}(${u},${v},${h}<${n((a + b) / 2)}?${h}+0.004:${h}-0.004)-${d})*250`);
    const e = g.v(`abs(${w}-${n((a + b) / 2)})-${n((b - a) / 2)}`);
    return [bevel(g, g.v(`${d}/sqrt(1+min(${s}*${s},24))`), e, o.c ?? 0), "-1"];
  }, (q) => {
    const crease = list[0]!.p.flatMap((_, i): boolean[] => {
      const j = (i + 1) % list[0]!.p.length;
      if (o.mirror && j === 0) return [hard[i]!];
      return hard[i] && hard[j] ? [true] : [hard[i]!, ...Array.from({ length: (o.steps ?? 6) - 1 }, () => false)];
    });
    const open = rows.map((r) => (o.mirror ? r.slice(0, -2) : r));
    const last = crease.length - 1;
    const k0 = o.mirror === "u" ? 0 : 1;
    const seam = o.mirror ? [0, last].map((j) => open.every((r) => Math.abs(r[j]![k0]) < 1e-6)) : [];
    const from = seam[1] ? last - 1 : last, to = seam[0] ? 1 : 0;
    const back = o.mirror ? Array.from({ length: Math.max(0, from - to + 1) }, (_, i) => from - i) : [];
    const turned = ([x, y]: V2): V2 => (o.mirror === "u" ? [-x, y] : [x, -y]);
    const full = <T>(r: readonly T[], f: (v: T) => T): T[] => [...r, ...back.map((j) => f(r[j]!))];
    const tiers = woven(list.map((r) => r.at), open, slope, !!o.linear, q.tol).map((t): Tier => ({ w: t.w, p: full(t.p, turned), up: full(t.up, turned), ...(t.down ? { down: full(t.down, turned) } : {}) }));
    const each = <T>(row: readonly T[] | undefined): T[] | null => (row ? list[0]!.p.flatMap((_, i): T[] => Array.from({ length: hard[i] && hard[(i + 1) % list[0]!.p.length] ? 1 : (o.steps ?? 6) }, () => row[i]!)) : null);
    return lofted(tiers, full(crease, (v) => v), axis, o.c ?? 0, q, each(o.veil), each(o.ink), o.ends);
  });
}

export type { Stop, Weave } from "./mesh.ts";
export const patch = (at: (u: number, v: number) => V3, o: Weave): Solid => {
  const { u, p, n: lean } = lattice(at, o, 0.004, false), thick = Math.max(o.t ?? 0, 0.06);
  const mid = p.flatMap((r, j) => r.flatMap((q, i) => q.map((v, k) => v - (lean[j]![i]![k]! * thick) / 2)));
  const data = [DRAPED, u.length, p.length, thick / 2, ...mid], room = thick + (o.lip ?? 0) + 0.02;
  const all = p.flat();
  return solid([0, 1, 2].map((k) => Math.min(...all.map((q) => q[k]!)) - room) as unknown as V3, [0, 1, 2].map((k) => Math.max(...all.map((q) => q[k]!)) + room) as unknown as V3, (g, x, y, z) => {
    const d = g.v(`P${g.table(data).slice(1)}(${x},${y},${z})`);
    return [g.far > 2 ? g.v(`${d}-${n(Math.max(0, 0.08 - thick / 2))}`) : d, "-1"];
  }, (d) => draped(at, o, d));
};

export const half = (nx: number, ny: number, nz: number, d: number): Solid => {
  const l = Math.hypot(nx, ny, nz);
  const lim = (v: number, s: number): number => (Math.abs(v / l) > 0.999 ? (v > 0 ? (s > 0 ? d : -FAR) : s > 0 ? FAR : -d) : s * FAR);
  return { ...solid([lim(nx, -1), lim(ny, -1), lim(nz, -1)], [lim(nx, 1), lim(ny, 1), lim(nz, 1)], (g, x, y, z) => [g.v(`${x}*${n(nx / l)}+${y}*${n(ny / l)}+${z}*${n(nz / l)}-${n(d)}`), "-1"]), planes: [[nx / l, ny / l, nz / l, d]] };
};

export const move = (s: Solid, x: number, y: number, z: number): Solid =>
  each(solid([s.lo[0] + x, s.lo[1] + y, s.lo[2] + z], [s.hi[0] + x, s.hi[1] + y, s.hi[2] + z], (g, a, b, c) => s.e(g, x ? g.v(`${a}-${n(x)}`) : a, y ? g.v(`${b}-${n(y)}`) : b, z ? g.v(`${c}-${n(z)}`) : c)), s, (k) => move(k, x, y, z), (m) => affine(m, [1, 0, 0, 0, 1, 0, 0, 0, 1], [x, y, z]));

const corners = (s: Solid): V3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? s.hi[0] : s.lo[0], i & 2 ? s.hi[1] : s.lo[1], i & 4 ? s.hi[2] : s.lo[2]]);
const hull = (points: readonly V3[]): [V3, V3] => [[0, 1, 2].map((k) => Math.max(-FAR, Math.min(...points.map((p) => p[k]!)))) as unknown as V3, [0, 1, 2].map((k) => Math.min(FAR, Math.max(...points.map((p) => p[k]!)))) as unknown as V3];

export function rotation(rx: number, ry: number, rz: number): number[] {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}

export function turn(s: Solid, rx: number, ry: number, rz: number): Solid {
  const m = rotation(rx, ry, rz);
  const wide = s.lo.some((v) => v <= -FAR) || s.hi.some((v) => v >= FAR);
  const [lo, hi] = wide ? [[-FAR, -FAR, -FAR] as V3, [FAR, FAR, FAR] as V3] : hull(corners(s).map((p) => [0, 1, 2].map((r) => m[r * 3]! * p[0] + m[r * 3 + 1]! * p[1] + m[r * 3 + 2]! * p[2]) as unknown as V3));
  return each(solid(lo, hi, (g, x, y, z) => {
    const q = [0, 1, 2].map((k) => g.v(`${x}*${n(m[k]!)}+${y}*${n(m[3 + k]!)}+${z}*${n(m[6 + k]!)}`)) as [string, string, string];
    return s.e(g, ...q);
  }), s, (k) => turn(k, rx, ry, rz), (q) => affine(q, m, [0, 0, 0]));
}

export function pose(s: Solid, right: V3, up: V3, fwd: V3, at: V3): Solid {
  const cols = [right, up, fwd];
  const sq = cols.map((c) => c[0] * c[0] + c[1] * c[1] + c[2] * c[2]);
  const k = Math.sqrt(Math.min(...sq));
  const wide = s.lo.some((v) => v <= -FAR) || s.hi.some((v) => v >= FAR);
  const [lo, hi] = wide ? [[-FAR, -FAR, -FAR] as V3, [FAR, FAR, FAR] as V3] : hull(corners(s).map((p) => [0, 1, 2].map((r) => at[r]! + right[r]! * p[0] + up[r]! * p[1] + fwd[r]! * p[2]) as unknown as V3));
  return each(solid(lo, hi, (g, x, y, z) => {
    const a = g.v(`${x}-${n(at[0])}`), b = g.v(`${y}-${n(at[1])}`), c = g.v(`${z}-${n(at[2])}`);
    const q = cols.map((v, i) => g.v(`${a}*${n(v[0] / sq[i]!)}+${b}*${n(v[1] / sq[i]!)}+${c}*${n(v[2] / sq[i]!)}`)) as [string, string, string];
    const [d, m] = s.e(g, ...q);
    return [Math.abs(k - 1) < 1e-9 ? d : g.v(`${d}*${n(k)}`), m];
  }), s, (q) => pose(q, right, up, fwd, at), (q) => affine(q, [right[0], up[0], fwd[0], right[1], up[1], fwd[1], right[2], up[2], fwd[2]], at));
}

export const deg = (v: number): number => (v * Math.PI) / 180;
export const spin = (s: Solid, x: number, y = 0, z = 0): Solid => turn(s, deg(x), deg(y), deg(z));
const FLIP = [-1, 0, 0, 0, 1, 0, 0, 0, 1];
export const flip = (s: Solid): Solid => each(solid([-s.hi[0], s.lo[1], s.lo[2]], [-s.lo[0], s.hi[1], s.hi[2]], (g, x, y, z) => s.e(g, g.v(`-${x}`), y, z)), s, flip, (m) => affine(m, FLIP, [0, 0, 0]));
export const sym = (s: Solid): Solid => {
  const r = Math.max(Math.abs(s.lo[0]), Math.abs(s.hi[0]));
  return each(solid([-r, s.lo[1], s.lo[2]], [r, s.hi[1], s.hi[2]], (g, x, y, z) => s.e(g, g.v(`abs(${x})`), y, z)), s, sym, (m) => {
    const half1 = s.lo[0] < -1e-6 ? clip(m, [-1, 0, 0, 0], false) : m;
    return gather([half1, affine(half1, FLIP, [0, 0, 0])]);
  });
};
export const scale = (s: Solid, k: number): Solid => each(solid(s.lo.map((v) => v * k) as unknown as V3, s.hi.map((v) => v * k) as unknown as V3, (g, x, y, z) => {
  const [d, m] = s.e(g, g.v(`${x}*${n(1 / k)}`), g.v(`${y}*${n(1 / k)}`), g.v(`${z}*${n(1 / k)}`));
  return [g.v(`${d}*${n(k)}`), m];
}), s, (q) => scale(q, k), (m) => affine(m, [k, 0, 0, 0, k, 0, 0, 0, k], [0, 0, 0]));

export function row(s: Solid, axis: Axis, pitch: number, from: number, to: number): Solid {
  const i = axis === "x" ? 0 : axis === "y" ? 1 : 2;
  const lo = [...s.lo], hi = [...s.hi];
  lo[i]! += pitch * from;
  hi[i]! += pitch * to;
  return each(solid(lo as unknown as V3, hi as unknown as V3, (g, x, y, z) => {
    const q = [x, y, z];
    q[i] = g.v(`${q[i]}-${n(pitch)}*clamp(round(${q[i]}/${n(pitch)}),${from},${to})`);
    return s.e(g, q[0]!, q[1]!, q[2]!);
  }), s, (k) => row(k, axis, pitch, from, to), (m) => gather(Array.from({ length: Math.round(to - from) + 1 }, (_, k) => {
    const t = (from + k) * pitch;
    return affine(m, [1, 0, 0, 0, 1, 0, 0, 0, 1], i === 0 ? [t, 0, 0] : i === 1 ? [0, t, 0] : [0, 0, t]);
  })));
}

export function around(s: Solid, axis: Axis, count: number, phase = 0): Solid {
  const pick = (p: V3): number => (axis === "x" ? Math.hypot(p[1], p[2]) : axis === "y" ? Math.hypot(p[0], p[2]) : Math.hypot(p[0], p[1]));
  const r = Math.max(...corners(s).map(pick));
  const lo = axis === "x" ? [s.lo[0], -r, -r] : axis === "y" ? [-r, s.lo[1], -r] : [-r, -r, s.lo[2]];
  const hi = axis === "x" ? [s.hi[0], r, r] : axis === "y" ? [r, s.hi[1], r] : [r, r, s.hi[2]];
  const step = (Math.PI * 2) / count;
  return each(solid(lo as unknown as V3, hi as unknown as V3, (g, x, y, z) => {
    const [u, v] = axis === "x" ? [y, z] : axis === "y" ? [z, x] : [x, y];
    const a = g.v(`round((atan2(${v},${u})-${n(phase)})/${n(step)})*${n(step)}+${n(phase)}`);
    const c = g.v(`cos(${a})`), k = g.v(`sin(${a})`);
    const p = g.v(`${u}*${c}+${v}*${k}`), q = g.v(`${v}*${c}-${u}*${k}`);
    return axis === "x" ? s.e(g, x, p, q) : axis === "y" ? s.e(g, q, y, p) : s.e(g, p, q, z);
  }), s, (k) => around(k, axis, count, phase), (m) => gather(Array.from({ length: count }, (_, i) => {
    const a = phase + i * step, c = Math.cos(a), k = Math.sin(a);
    return affine(m, axis === "x" ? [1, 0, 0, 0, c, -k, 0, k, c] : axis === "y" ? [c, 0, k, 0, 1, 0, -k, 0, c] : [c, -k, 0, k, c, 0, 0, 0, 1], [0, 0, 0]);
  })));
}

const reach = (s: Solid, g: Gen, x: string, y: string, z: string): string => {
  const parts: string[] = [];
  [x, y, z].forEach((v, i) => {
    const a = s.lo[i]!, b = s.hi[i]!;
    if (a <= -FAR && b >= FAR) return;
    if (a <= -FAR) parts.push(`${v}-${n(b)}`);
    else if (b >= FAR) parts.push(`${n(a)}-${v}`);
    else parts.push(`abs(${v}-${n((a + b) / 2)})-${n((b - a) / 2)}`);
  });
  return parts.length ? g.v(parts.length > 1 ? `max(${parts.join()})` : parts[0]!) : "";
};

const box3 = (list: readonly Solid[]): [V3, V3] => [[0, 1, 2].map((k) => Math.min(...list.map((s) => s.lo[k]!))) as unknown as V3, [0, 1, 2].map((k) => Math.max(...list.map((s) => s.hi[k]!))) as unknown as V3];

export function add(...parts: (Solid | null | undefined | false)[]): Solid {
  const list = parts.filter((s): s is Solid => !!s);
  if (list.length === 1) return list[0]!;
  const [lo, hi] = box3(list);
  const out = solid(lo, hi, (g, x, y, z) => {
    const d = g.l("1e9"), m = g.want ? g.l("-1") : "";
    list.forEach((s, i) => {
      const near = reach(s, g, x, y, z);
      g.raw(near && i ? `if(${near}<${d}){` : "{");
      const [a, b] = s.e(g, x, y, z);
      g.raw(g.want ? `if(${a}<${d}){${d}=${a};${m}=${b};}}` : `if(${a}<${d})${d}=${a};}`);
    });
    return [d, m || "-1"];
  });
  if (list.some((s) => s.kids || s.make)) out.kids = once(() => list.flatMap(bits));
  return out;
}

export function weld(k: number, ...list: Solid[]): Solid {
  const [lo, hi] = box3(list);
  return solid(lo.map((v) => v - k / 4) as unknown as V3, hi.map((v) => v + k / 4) as unknown as V3, (g, x, y, z) => {
    const first = list[0]!.e(g, x, y, z);
    const d = g.l(first[0]), m = g.want ? g.l(first[1]) : "";
    for (const s of list.slice(1)) {
      const [a, b] = s.e(g, x, y, z);
      const h = g.v(`max(${n(k)}-abs(${d}-${a}),0)`);
      if (g.want) g.raw(`if(${a}<${d})${m}=${b};`);
      g.raw(`${d}=min(${d},${a})-${h}*${h}*${n(0.25 / k)};`);
    }
    return [d, m || "-1"];
  });
}

export interface CutOptions {
  c?: number;
  mat?: number;
  hollow?: boolean;
}

export function cut(a: Solid, tools: Solid | readonly Solid[], o: CutOptions = {}): Solid {
  const list = Array.isArray(tools) ? (tools as readonly Solid[]) : [tools as Solid];
  const c = o.c ?? 0;
  const slices = c || o.mat !== undefined || !list.every((s) => s.planes?.length === 1) ? null : list.map((s) => s.planes![0]!.map((v) => -v) as unknown as Plane);
  return spare(solid(a.lo, a.hi, (g, x, y, z) => {
    const base = a.e(g, x, y, z);
    if (o.hollow && g.far > 2) return base;
    const d = g.l(base[0]), m = g.want ? g.l(base[1]) : "";
    for (const s of list) {
      const near = reach(s, g, x, y, z);
      g.raw(near ? `if(${n(c)}-${near}>${d}){` : "{");
      const [q, b] = s.e(g, x, y, z);
      const k = g.v(`-${q}`);
      if (g.want) g.raw(`if(${k}>${d})${m}=${o.mat === undefined ? (b === "-1" ? m : `${b}<0?${m}:${b}`) : o.mat};`);
      g.raw(c > 0 ? `${d}=max(${d},${k},(${d}+${k}+${n(c)})*${S});}` : `if(${k}>${d})${d}=${k};}`);
    }
    return [d, m || "-1"];
  }), a, (k) => (list.every((s) => clear(k, s, c + 0.001)) ? k : slices ? sliced(k, cut(leaf(k), tools, o), slices) : null), (rest) => cut(rest, tools, o));
}

const sliced = (k: Solid, s: Solid, planes: readonly Plane[], coat?: number): Solid => {
  const make = k.make!;
  return { ...leaf(s), make: (d) => {
    const m = make(d);
    return m && planes.reduce((q, p) => clip(q, p, true, coat), m);
  } };
};

export function meet(a: Solid, b: Solid, c = 0, coat?: number): Solid {
  const lo = a.lo.map((v, i) => Math.max(v, b.lo[i]!)) as unknown as V3, hi = a.hi.map((v, i) => Math.min(v, b.hi[i]!)) as unknown as V3;
  const out = solid(lo, hi, (g, x, y, z) => {
    const p = a.e(g, x, y, z), q = b.e(g, x, y, z);
    const m = g.want ? g.v(coat !== undefined ? `${q[0]}>${p[0]}?${coat}:${p[1]}` : q[1] === "-1" ? p[1] : `${q[0]}>${p[0]}&&${q[1]}>=0?${q[1]}:${p[1]}`) : "-1";
    return [bevel(g, p[0], q[0], c), m];
  });
  const guards = [...(a.guards ?? a.planes ?? []), ...(b.guards ?? b.planes ?? [])];
  if (guards.length) out.guards = guards;
  if (a.planes && b.planes && !c) out.planes = [...a.planes, ...b.planes];
  const planes = b.planes;
  if (!planes) return out;
  const inside = (k: Solid): boolean => corners(k).every((v) => planes.every((p) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2] - p[3] < -c));
  return spare(out, a, (k) => (inside(k) ? k : c ? null : sliced(k, meet(leaf(k), b, 0, coat), planes, coat)), (rest) => meet(rest, b, c, coat));
}

export const grow = (s: Solid, d: number): Solid => solid(s.lo.map((v) => v - d) as unknown as V3, s.hi.map((v) => v + d) as unknown as V3, (g, x, y, z) => {
  const [a, m] = s.e(g, x, y, z);
  return [g.v(`${a}-${n(d)}`), m];
});

export const shell = (s: Solid, t: number, mat?: number): Solid => solid(s.lo, s.hi, (g, x, y, z) => {
  const [a, m] = s.e(g, x, y, z);
  const k = g.v(`-${a}-${n(t)}`);
  return [g.v(`max(${a},${k})`), g.want && mat !== undefined ? g.v(`${k}>${a}?${mat}:${m}`) : m];
});

export function plate(base: Solid, region: Solid, high: number, o: { c?: number; mat?: number; inset?: number } = {}): Solid {
  const c = o.c ?? Math.min(0.05, high * 0.6);
  const own = (g: Gen, k: string): string => (k === "-1" ? k : g.v(`${k}<0?-1:${k}&31`));
  const lo = base.lo.map((v) => v - high) as unknown as V3, hi = base.hi.map((v) => v + high) as unknown as V3;
  return spare(solid(lo, hi, (g, x, y, z) => {
    const p = base.e(g, x, y, z);
    const d = g.l(p[0]), m = g.want ? g.l(p[1]) : "";
    const near = reach(region, g, x, y, z);
    g.raw(near ? `if(${near}<${d}+${n(high)}){` : "{");
    const r = region.e(g, x, y, z);
    const a = g.v(`${p[0]}-${n(high)}`);
    const t = bevel(g, a, r[0], c);
    g.raw(g.want ? `if(${t}<${d}){${d}=${t};${m}=${o.mat ?? own(g, p[1])};}}` : `if(${t}<${d})${d}=${t};}`);
    return [d, m || "-1"];
  }), base, (k) => (clear(k, region, high + 0.01) ? k : null), (rest) => plate(rest, region, high, o));
}

export function sink(base: Solid, region: Solid, deep: number, o: { c?: number; mat?: number } = {}): Solid {
  return spare(solid(base.lo, base.hi, (g, x, y, z) => {
    const p = base.e(g, x, y, z);
    const d = g.l(p[0]), m = g.want ? g.l(p[1]) : "";
    const near = reach(region, g, x, y, z);
    const c = o.c ?? 0;
    g.raw(near ? `if(${near}<${n(Math.max(0.12, c))}){` : "{");
    const r = region.e(g, x, y, z);
    const k = g.v(`min(-${r[0]},${p[0]}+${n(deep)})`);
    if (g.want && o.mat !== undefined) g.raw(`if(${r[0]}<0.002&&${p[0]}<-0.004)${m}=${o.mat};`);
    if (c > 0) g.raw(`{const w=min(${n(c)}*${S}-${r[0]}*${S}+${p[0]}*${S},${p[0]}+${n(deep)});if(w>${d})${d}=w;}`);
    g.raw(`if(${k}>${d})${d}=${k};}`);
    return [d, m || "-1"];
  }), base, (k) => (clear(k, region, 0.01 + (o.c ?? 0)) ? k : null), (rest) => sink(rest, region, deep, o));
}

export interface GrooveOptions {
  w?: number;
  deep?: number;
  mat?: number;
  on?: Solid;
}

export function groove(base: Solid, lines: Solid | readonly Solid[], o: GrooveOptions = {}): Solid {
  const { w = 0.06, deep = 0.05, mat, on } = o;
  const list = Array.isArray(lines) ? (lines as readonly Solid[]) : [lines as Solid];
  return spare(solid(base.lo, base.hi, (g, x, y, z) => {
    if (g.far > 1 || (g.far && !g.want)) return base.e(g, x, y, z);
    const p = base.e(g, x, y, z);
    const d = g.l(p[0]), m = g.want ? g.l(p[1]) : "";
    const mask = on ? on.e(g, x, y, z)[0] : "";
    for (const s of list) {
      const near = reach(s, g, x, y, z);
      g.raw(`if(abs(${p[0]})<0.4${near ? `&&${near}<${n(w)}` : ""}${mask ? `&&${mask}<0` : ""}){`);
      const r = s.e(g, x, y, z)[0];
      const k = g.v(`1-abs(${r})*${n(2 / w)}`);
      g.raw(`if(${k}>0){const q=${p[0]}+${n(g.far ? 0 : deep)}*${k};if(q>${d}){${d}=q;}${g.want ? `if(${k}>0.003&&q>=${d}-1e-9)${m}=${mat === undefined ? `${m}<0?-33:${m}|32` : mat};` : ""}}}`);
    }
    return [d, m || "-1"];
  }), base, (k) => ((on && clear(k, on, 0.01)) || list.every((s) => beside(k, s, w)) ? k : null), (rest) => groove(rest, lines, o));
}

export interface StudOptions {
  r?: number;
  off?: number;
  phase?: number;
  mat?: number;
  on?: Solid;
  ring?: V2;
}

export function stud(base: Solid, lines: Solid | readonly Solid[], axis: Axis, pitch: number, o: StudOptions = {}): Solid {
  const r = o.r ?? 0.06;
  const list = Array.isArray(lines) ? (lines as readonly Solid[]) : [lines as Solid];
  return spare(solid(base.lo, base.hi, (g, x, y, z) => {
    const p = base.e(g, x, y, z);
    if (!g.pins) return p;
    g.pinned = true;
    g.raw(`if(abs(${p[0]})<0.3){`);
    const mask = o.on ? o.on.e(g, x, y, z)[0] : "";
    if (mask) g.raw(`if(${mask}<0){`);
    let along: string;
    if (o.ring) {
      const [c, k] = axis === "x" ? [y, z] : axis === "y" ? [x, z] : [x, y];
      const u = g.v(`${c}-${n(o.ring[0])}`), v = g.v(`${k}-${n(o.ring[1])}`), step = (Math.PI * 2) / pitch;
      const a = g.v(`atan2(${v},${u})-${n(o.phase ?? 0)}`);
      along = g.v(`(${a}-${n(step)}*round(${a}/${n(step)}))*hypot(${u},${v})`);
    } else {
      const u = axis === "x" ? x : axis === "y" ? y : z;
      along = g.v(`${u}-${n(o.phase ?? 0)}-${n(pitch)}*round((${u}-${n(o.phase ?? 0)})/${n(pitch)})`);
    }
    for (const s of list) {
      const near = reach(s, g, x, y, z);
      g.raw(near ? `if(${near}<0.4){` : "{");
      const q = g.v(`hypot(abs(${s.e(g, x, y, z)[0]})-${n(o.off ?? 0)},${along})`);
      g.raw(`if(${q}<pin){pin=${q};pinR=${n(r)};pinM=${o.mat ?? -1};}}`);
    }
    if (mask) g.raw("}");
    g.raw("}");
    return p;
  }), base, (k) => ((o.on && clear(k, o.on, 0.01)) || list.every((s) => beside(k, s, r + (o.off ?? 0) + 0.02)) ? k : null), (rest) => stud(rest, lines, axis, pitch, o));
}

export const link = (a: number, big: number, small: number): Solid =>
  solid([-a - big - small, -big - small, -small], [a + big + small, big + small, small], (g, x, y, z) => [g.v(`hypot(hypot(max(abs(${x})-${n(a)},0),${y})-${n(big)},${z})-${n(small)}`), "-1"], (o) => {
    const k = o.level === 0 ? 5 : o.level === 1 ? 3 : 2;
    const bow = (s: number): V3[] => Array.from({ length: k + 1 }, (_, i): V3 => {
      const q = (i / k) * Math.PI;
      return [s * (a + Math.sin(q) * big), s * Math.cos(q) * big, 0];
    });
    const path = [...bow(1), ...bow(-1)];
    return sweep([...path, path[0]!], small, { closed: true }, o);
  });

export const apart = (...list: readonly Solid[]): Solid => {
  const at = (level: number): Solid => list[Math.min(level, list.length - 1)]!;
  return solid([0, 1, 2].map((k) => Math.min(...list.map((s) => s.lo[k]!))) as unknown as V3, [0, 1, 2].map((k) => Math.max(...list.map((s) => s.hi[k]!))) as unknown as V3, (g, x, y, z) => at(g.far).e(g, x, y, z), (d) => {
    const made = bits(at(d.level)).map((k) => k.make?.(d) ?? null);
    return made.every((m) => m) ? gather(made as Mesh[]) : null;
  });
};

export interface Spot {
  at: V3;
  up: V3;
  side: V3;
  r: number;
  a: number;
}
export const lobed = (spots: readonly Spot[], as: Solid): Solid => solid(as.lo, as.hi, (g, x, y, z) => as.e(g, x, y, z), () => twist(spots));

export const fine = (s: Solid, upto = 0): Solid => each(solid(s.lo, s.hi, (g, x, y, z) => (g.far > upto ? [String(FAR), "-1"] : s.e(g, x, y, z))), s, (k) => fine(k, upto), (m, d) => (d.level > upto ? empty() : m));

export const paint = (s: Solid, mat: number): Solid => each(solid(s.lo, s.hi, (g, x, y, z) => {
  const [d, m] = s.e(g, x, y, z);
  return [d, g.want ? (m === "-1" ? String(mat) : g.v(`${m}<0?${m}===-33?${mat | 32}:${mat}:${m}`)) : m];
}), s, (k) => paint(k, mat), (m) => ({ ...m, mat: m.mat.map((v) => (v < 0 ? mat : v)) }));

export function tint(s: Solid, region: Solid | readonly Solid[], mat: number, over = true): Solid {
  const list = Array.isArray(region) ? (region as readonly Solid[]) : [region as Solid];
  const inks = once(() => list.map((r) => compile(r, 0).dist));
  const dyed = (k: Solid): Solid => {
    const make = k.make!;
    return { ...leaf(tint(leaf(k), region, mat, over)), make: (d) => {
      const m = make(d);
      return m && inks().reduce((q, f, i) => (clear(k, list[i]!, 0.004) ? q : stain(q, f, mat, over, d.level === 0 ? 0.12 : d.level === 1 ? 0.25 : 0.5)), m);
    } };
  };
  return spare(solid(s.lo, s.hi, (g, x, y, z) => {
    const [d, m] = s.e(g, x, y, z);
    if (!g.want) return [d, m];
    const k = g.l(m);
    for (const r of list) {
      const near = reach(r, g, x, y, z);
      g.raw(`if(${near ? `${near}<=0.002` : "true"}${over ? "" : `&&${k}<0`}){`);
      const q = r.e(g, x, y, z)[0];
      g.raw(`if(${q}<0.002)${k}=${k}===-33||(${k}>0&&(${k}&32))?${mat | 32}:${mat};}`);
    }
    return [d, k];
  }), s, (k) => (list.every((r) => clear(k, r, 0.004)) ? k : dyed(k)), (rest) => tint(rest, region, mat, over));
}

export function edging(s: Solid, base: Solid, region: Solid, w: number, mat: number): Solid {
  return spare(solid(s.lo, s.hi, (g, x, y, z) => {
    const [d, m] = s.e(g, x, y, z);
    if (!g.want || g.far > 1) return [d, m];
    const k = g.l(m);
    const near = reach(region, g, x, y, z);
    g.raw(near ? `if(${near}<=0.012){` : "{");
    const r = region.e(g, x, y, z)[0];
    g.raw(`if(${r}<0.012&&${r}>${n(-w)}){`);
    const e = 0.004, at: [string, string, string][] = [[g.v(`${x}+${e}`), y, z], [x, g.v(`${y}+${e}`), z], [x, y, g.v(`${z}+${e}`)]];
    const b = base.e(g, x, y, z)[0];
    const u = at.map((q) => g.v(`(${region.e(g, ...q)[0]}-${r})*${1 / e}`)), v = at.map((q) => g.v(`(${base.e(g, ...q)[0]}-${b})*${1 / e}`));
    const dot = (a: readonly string[], c: readonly string[]): string => a.map((q, i) => `${q}*${c[i]}`).join("+");
    const f = g.v(`${dot(u, u)}-(${dot(u, v)})**2/max(${dot(v, v)},1e-9)`);
    g.raw(`if(${r}>${n(-w)}*sqrt(max(${f},0.05)))${k}=${mat};}}`);
    return [d, k];
  }), s, (k) => (clear(k, region, 0.01) ? k : null), (rest) => edging(rest, base, region, w, mat));
}

export function label(s: Solid, region: Solid, code: number): Solid {
  return spare(solid(s.lo, s.hi, (g, x, y, z) => {
    const [d, m] = s.e(g, x, y, z);
    if (!g.want || g.far > 1) return [d, m];
    const k = g.l(m);
    g.raw(`if(${reach(region, g, x, y, z) || "0"}<=0.002){`);
    const q = region.e(g, x, y, z)[0];
    g.raw(`if(${q}<0&&${k}>=0)${k}=(${k}&63)|${code << 6};}`);
    return [d, k];
  }), s, (k) => (clear(k, region, 0.01) ? k : null), (rest) => label(rest, region, code));
}

export const rim = (region: Solid, d: number): Solid => solid(region.lo.map((v) => v - Math.max(0, d)) as unknown as V3, region.hi.map((v) => v + Math.max(0, d)) as unknown as V3, (g, x, y, z) => [g.v(`${region.e(g, x, y, z)[0]}-${n(d)}`), "-1"]);
export const only = (region: Solid, ...limits: Solid[]): Solid => limits.reduce((a, b) => meet(a, b), region);
export const none = (region: Solid): Solid => solid([-FAR, -FAR, -FAR], [FAR, FAR, FAR], (g, x, y, z) => [g.v(`-${region.e(g, x, y, z)[0]}`), "-1"]);

export function swirl(axis: Axis, count: number, pitch: number, width: number, phase = 0, at: V2 = [0, 0]): Solid {
  const k = count / (Math.PI * 2);
  return solid([-FAR, -FAR, -FAR], [FAR, FAR, FAR], (g, x, y, z) => {
    const [u, v, w] = axis === "y" ? [z, x, y] : axis === "x" ? [y, z, x] : [x, y, z];
    const p = g.v(`${u}-${n(at[0])}`), q = g.v(`${v}-${n(at[1])}`);
    const t = g.v(`atan2(${q},${p})*${n(k)}+${w}*${n(1 / pitch)}+${n(phase)}`);
    const d = g.v(`abs(${t}-round(${t}))-${n(width / 2)}`);
    return [g.v(`${d}/hypot(${n(k)}/max(hypot(${p},${q}),0.05),${n(1 / pitch)})`), "-1"];
  });
}

export const skew = (s: Solid, axis: Axis, by: Axis, k: number): Solid => {
  const i = "xyz".indexOf(axis), j = "xyz".indexOf(by);
  const lo = [...s.lo], hi = [...s.hi];
  const a = k * s.lo[j]!, b = k * s.hi[j]!;
  lo[i]! += Math.min(a, b);
  hi[i]! += Math.max(a, b);
  const f = 1 / Math.sqrt(1 + k * k);
  return solid(lo as unknown as V3, hi as unknown as V3, (g, x, y, z) => {
    const q = [x, y, z];
    q[i] = g.v(`${q[i]}-${n(k)}*${q[j]}`);
    const [d, m] = s.e(g, q[0]!, q[1]!, q[2]!);
    return [g.v(`${d}*${n(f)}`), m];
  });
};

export function frameOf(n: V3, up?: V3, turnBy = 0): { right: V3; up: V3; n: V3 } {
  const unit = (v: V3): V3 => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const w = unit(n);
  const guess: V3 = up ?? (Math.abs(w[1]) > 0.9 ? [0, 0, w[1] > 0 ? -1 : 1] : [0, 1, 0]);
  const u = unit(cross(guess, w)), v = cross(w, u);
  const c = Math.cos(deg(turnBy)), k = Math.sin(deg(turnBy));
  return { right: [0, 1, 2].map((i) => u[i]! * c + v[i]! * k) as unknown as V3, up: [0, 1, 2].map((i) => v[i]! * c - u[i]! * k) as unknown as V3, n: w };
}

export function within(at: V3, right: V3, up: V3, n: V3, w: number, h: number, d: number): Solid {
  const span = [0, 1, 2].map((k) => Math.abs(right[k]!) * w + Math.abs(up[k]!) * h + Math.abs(n[k]!) * d);
  return solid(at.map((v, k) => v - span[k]!) as unknown as V3, at.map((v, k) => v + span[k]!) as unknown as V3, (g, x, y, z) => {
    const on = (v: V3): string => `abs((${x}-${num(at[0])})*${num(v[0])}+(${y}-${num(at[1])})*${num(v[1])}+(${z}-${num(at[2])})*${num(v[2])})`;
    return [g.v(`max(${on(right)}-${num(w)},${on(up)}-${num(h)},${on(n)}-${num(d)})`), "-1"];
  });
}
const num = n;
