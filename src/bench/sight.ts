import {
  Color,
  MeshBasicNodeMaterial,
  type Material,
  type Mesh,
  type NodeMaterial,
  type Object3D,
} from "three/webgpu";
import { Cpu } from "#/ai/index.ts";
import { Hud } from "#/hud/index.ts";
import { finishDraws } from "#/render/index.ts";
import { NEUTRAL, ST, bySlot, createWorld, stepWorld, type World } from "#/sim/index.ts";
import { battleView, loadBattle, screen } from "./album.ts";
import { lists, numbers } from "./query.ts";

const IDS = [
  [255, 0, 0],
  [0, 0, 255],
  [0, 255, 0],
  [255, 255, 0],
] as const;
const NAMES = ["own", "mate", "foeA", "foeB"];

interface Lab {
  l: Float32Array;
  a: Float32Array;
  b: Float32Array;
}

interface Sample {
  t: number;
  slot: number;
  dist: number;
  tall: number;
  share: number;
  by: Record<string, number>;
  edge: number;
  weak: number;
  pop: number;
  noise: number;
}

const lin = Float32Array.from({ length: 256 }, (_, i) =>
  i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4,
);

function lab(d: Uint8ClampedArray): Lab {
  const n = d.length / 4;
  const out = { l: new Float32Array(n), a: new Float32Array(n), b: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [lin[d[i * 4]!]!, lin[d[i * 4 + 1]!]!, lin[d[i * 4 + 2]!]!];
    const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    out.l[i] = 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z;
    out.a[i] = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
    out.b[i] = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  }
  return out;
}

const at = (list: number[], q: number): number => {
  if (!list.length) return NaN;
  const s = list.toSorted((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * q))]!;
};

class Mean {
  n = 0;
  l = 0;
  a = 0;
  b = 0;
  ll = 0;

  add(c: Lab, i: number): void {
    this.n++;
    this.l += c.l[i]!;
    this.a += c.a[i]!;
    this.b += c.b[i]!;
    this.ll += c.l[i]! ** 2;
  }

  from(o: Mean): number {
    return Math.hypot(
      this.l / this.n - o.l / o.n,
      this.a / this.n - o.a / o.n,
      this.b / this.n - o.b / o.n,
    );
  }

  get spread(): number {
    return Math.sqrt(Math.max(0, this.ll / this.n - (this.l / this.n) ** 2));
  }
}

export interface Kept {
  image: string;
  w: Omit<World, "stage">;
  inv: number[];
  proj: number[];
  heading: number;
  at: [slot: number, x: number, y: number, z: number][];
}

const flat = (c: readonly number[]): MeshBasicNodeMaterial =>
  new MeshBasicNodeMaterial({
    color: new Color(...(c.map((v) => v / 255) as [number, number, number])),
    fog: false,
    toneMapped: false,
  });

export async function sight(q: URLSearchParams): Promise<void> {
  const num = numbers(q);
  const list = lists(q)("p", "0,1,2,3");
  const [cw, ch, cols] = [num("cw", 960), num("ch", 540), num("cols", 4)];
  const [from, every, count] = [num("from", 200), num("every", 130), num("n", 12)];
  const renderer = await screen(q, cw, ch, 1);
  const seed = num("seed", 1);
  const w = createWorld({
    stage: num("s", 0),
    seed,
    slots: list.map((machine) => ({ machine, burst: 0 })),
  });
  const minds = w.fighters.map((f) => new Cpu(f.slot, num("level", 2), seed));
  await loadBattle(renderer, w);
  const view = battleView(renderer, q, w);
  await finishDraws(renderer);
  const board = document.createElement("canvas");
  const tile = num("tile", 0.5);
  board.width = cw * cols * tile;
  board.height = ch * Math.ceil(count / cols) * tile;
  document.body.append(board);
  const ctx = board.getContext("2d")!;
  const read = document.createElement("canvas");
  read.width = cw;
  read.height = ch;
  const pen = read.getContext("2d", { willReadFrequently: true })!;
  const layer = document.createElement("canvas");
  layer.width = cw;
  layer.height = ch;
  const hud = new Hud(layer, 0, 0);
  const pixels = (): Uint8ClampedArray => {
    pen.drawImage(renderer.domElement, 0, 0, cw, ch);
    return pen.getImageData(0, 0, cw, ch).data;
  };
  const paint = IDS.map(flat);
  const void0 = flat([0, 0, 0]);
  const stuff = new Map<Material, Material>();
  const masks = async (only: number): Promise<Uint8ClampedArray> => {
    const { scene } = view.arena;
    const back: (() => void)[] = [];
    const rigs = new Map<Object3D, number>(
      view.actors.map((a) => [a.rig.mesh as Object3D, a.slot]),
    );
    const hide = (o: Object3D): void => {
      const was = o.visible;
      o.visible = false;
      back.push(() => void (o.visible = was));
    };
    for (const o of scene.children) {
      const slot = rigs.get(o);
      if (slot !== undefined) {
        if (only >= 0 && slot !== only) {
          hide(o);
          continue;
        }
        const { rig } = view.actors.find((a) => a.slot === slot)!;
        const { mesh } = rig;
        rig.veil(0);
        hide(rig.ghost);
        const was = mesh.material;
        mesh.material = paint[slot] as unknown as typeof mesh.material;
        back.push(() => void (mesh.material = was));
        continue;
      }
      const m = (o as Mesh).material as Material | undefined;
      if (!(o as Mesh).isMesh || !m || m.transparent || !m.depthWrite || only >= 0) {
        if (!(o as { isLight?: boolean }).isLight) hide(o);
        continue;
      }
      if (!stuff.has(m)) {
        const [dull, own] = [void0.clone() as NodeMaterial, m as NodeMaterial];
        dull.maskNode = own.maskNode;
        dull.setupPosition = own.setupPosition.bind(own);
        stuff.set(m, dull);
      }
      (o as Mesh).material = stuff.get(m)!;
      back.push(() => void ((o as Mesh).material = m));
    }
    const fog = scene.fog;
    scene.fog = null;
    await new Promise(requestAnimationFrame);
    renderer.render(scene, view.viewers[0]!.follow.camera);
    const out = pixels();
    scene.fog = fog;
    for (const b of back) b();
    return out;
  };
  const idAt = (d: Uint8ClampedArray, i: number): number =>
    IDS.findIndex(
      (c) =>
        Math.abs(d[i * 4]! - c[0]) < 90 &&
        Math.abs(d[i * 4 + 1]! - c[1]) < 90 &&
        Math.abs(d[i * 4 + 2]! - c[2]) < 90,
    );
  const samples: Sample[] = [];
  const shots: number[] = [];
  const kept: Kept[] = [];
  let hidden = 0;
  let n = 0;
  for (let t = 0; n < count; t++) {
    const words = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
    for (const m of minds) words[m.slot] = m.think(w);
    stepWorld(w, words);
    view.tick();
    hud.tick(w);
    if (w.over) break;
    if (t < from || (t - from) % every) continue;
    const me = bySlot(w, 0)!;
    for (let k = n ? 1 : 0; k < 2; k++) {
      await new Promise(requestAnimationFrame);
      view.frame(1, () => cw / ch);
    }
    const c = lab(pixels());
    const [x0, y0] = [(n % cols) * cw * tile, Math.floor(n / cols) * ch * tile];
    ctx.drawImage(read, x0, y0, cw * tile, ch * tile);
    if (!q.has("bare")) {
      hud.draw(w, view);
      ctx.drawImage(layer, x0, y0, cw * tile, ch * tile);
    }
    n++;
    if (q.has("keep")) {
      const { camera, heading } = view.viewers[0]!.follow;
      const { stage: _, ...rest } = w;
      kept.push({
        image: read.toDataURL("image/jpeg", 0.93),
        w: JSON.parse(JSON.stringify(rest)) as Kept["w"],
        inv: camera.matrixWorldInverse.toArray(),
        proj: camera.projectionMatrix.toArray(),
        heading,
        at: view.actors.map((a) => [a.slot, a.at.x, a.at.y, a.at.z]),
      });
      continue;
    }
    const seen = await masks(-1);
    const ids = Int8Array.from({ length: cw * ch }, (_, i) => idAt(seen, i));
    for (const f of w.fighters) {
      if (f.slot === 0 || f.state === ST.dead) continue;
      const whole = await masks(f.slot);
      const by = [0, 0, 0, 0, 0];
      let [full, own, top, low] = [0, 0, ch, 0];
      for (let i = 0; i < ids.length; i++) {
        if (idAt(whole, i) !== f.slot) continue;
        full++;
        const y = Math.floor(i / cw);
        top = Math.min(top, y);
        low = Math.max(low, y);
        if (ids[i] === f.slot) own++;
        else by[ids[i]! + 1]!++;
      }
      if (full < 40) continue;
      const tall = low - top + 1;
      const s: Sample = {
        t,
        slot: f.slot,
        dist: Math.round(Math.hypot(f.x - me.x, f.y - me.y, f.z - me.z)),
        tall: tall / ch,
        share: own / full,
        by: {
          prop: by[0]! / full,
          ...Object.fromEntries(NAMES.map((k, i) => [k, by[i + 1]! / full])),
        },
        edge: NaN,
        weak: NaN,
        pop: NaN,
        noise: NaN,
      };
      samples.push(s);
      if (f.slot === me.target && own / full < 0.5) hidden++;
      if (own < 40) continue;
      const r = Math.max(3, Math.round(tall * 0.07));
      const gaps: number[] = [];
      const ring = new Mean();
      const body = new Mean();
      const wide = Math.round(tall * 0.4);
      const near = new Uint8Array(cw * ch);
      for (let i = 0; i < ids.length; i++) {
        if (ids[i] !== f.slot) continue;
        body.add(c, i);
        const [x, y] = [i % cw, Math.floor(i / cw)];
        const rim =
          x < 1 || y < 1 || x >= cw - 1 || y >= ch - 1
            ? false
            : ids[i - 1] !== f.slot ||
              ids[i + 1] !== f.slot ||
              ids[i - cw] !== f.slot ||
              ids[i + cw] !== f.slot;
        if (!rim) continue;
        for (let v = Math.max(0, y - wide); v <= Math.min(ch - 1, y + wide); v += 2)
          for (let u = Math.max(0, x - wide); u <= Math.min(cw - 1, x + wide); u += 2)
            near[v * cw + u] = 1;
        const [inner, outer] = [new Mean(), new Mean()];
        for (let v = -r; v <= r; v++)
          for (let u = -r; u <= r; u++) {
            const [px, py] = [x + u, y + v];
            if (px < 0 || py < 0 || px >= cw || py >= ch) continue;
            const k = py * cw + px;
            (ids[k] === f.slot ? inner : outer).add(c, k);
          }
        if (outer.n > 2 && inner.n > 2) gaps.push(inner.from(outer));
      }
      for (let i = 0; i < near.length; i++)
        if (near[i] && ids[i] !== f.slot && ids[i] !== 0) ring.add(c, i);
      s.edge = at(gaps, 0.5);
      s.weak = gaps.filter((g) => g < 0.08).length / Math.max(1, gaps.length);
      s.noise = ring.spread;
      s.pop = body.from(ring);
    }
    for (const s of w.shots) {
      if (s.team === me.team || s.spec.kind === "wall") continue;
      const p = view.project(0, s.x, s.y, s.z);
      if (!p.front || Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95) continue;
      const [x, y] = [(p.x * 0.5 + 0.5) * cw, (0.5 - p.y * 0.5) * ch];
      if (ids[Math.round(y) * cw + Math.round(x)] === 0) continue;
      const e = view.viewers[0]!.follow.camera.matrixWorld.elements;
      const d = Math.hypot(s.x - e[12]!, s.y - e[13]!, s.z - e[14]!);
      const r = Math.max(2.5, ((s.spec.radius ?? 1) / d) * ch * 0.94);
      const [core, out] = [new Mean(), new Mean()];
      for (let v = -Math.ceil(r * 3 + 4); v <= r * 3 + 4; v++)
        for (let u = -Math.ceil(r * 3 + 4); u <= r * 3 + 4; u++) {
          const [px, py] = [Math.round(x + u), Math.round(y + v)];
          if (px < 0 || py < 0 || px >= cw || py >= ch) continue;
          const g = Math.hypot(u, v);
          if (g <= r) core.add(c, py * cw + px);
          else if (g > r * 2 + 2) out.add(c, py * cw + px);
        }
      if (core.n && out.n) shots.push(core.from(out));
    }
    ctx.fillStyle = "#000b";
    ctx.fillRect(x0, y0 + ch * tile - 44, 330, 44);
    ctx.fillStyle = "#fff";
    ctx.font = "12px monospace";
    samples
      .filter((s) => s.t === t)
      .forEach((s, i) =>
        ctx.fillText(
          `${NAMES[s.slot]}${s.slot === me.target ? "*" : " "} d${s.dist} 見${(s.share * 100).toFixed(0)}% 縁${s.edge.toFixed(3)} 弱${(s.weak * 100).toFixed(0)}% 体${s.pop.toFixed(3)} 雑${s.noise.toFixed(3)}`,
          x0 + 4,
          y0 + ch * tile - 32 + i * 13,
        ),
      );
  }
  const foes = samples.filter((s) => s.slot > 1);
  const seen = foes.filter((s) => s.share > 0.25 && !Number.isNaN(s.edge));
  const near = (v: number): number => Math.round(v * 1000) / 1000;
  window.benchInfo = {
    foes: foes.length,
    edge: near(
      at(
        seen.map((s) => s.edge),
        0.5,
      ),
    ),
    edgeLow: near(
      at(
        seen.map((s) => s.edge),
        0.2,
      ),
    ),
    weak: near(seen.reduce((a, s) => a + s.weak, 0) / seen.length),
    pop: near(
      at(
        seen.map((s) => s.pop),
        0.5,
      ),
    ),
    popLow: near(
      at(
        seen.map((s) => s.pop),
        0.2,
      ),
    ),
    noise: near(
      at(
        seen.map((s) => s.noise),
        0.5,
      ),
    ),
    tall: near(
      at(
        seen.map((s) => s.tall),
        0.5,
      ),
    ),
    ownHides: near(foes.reduce((a, s) => a + s.by["own"]!, 0) / foes.length),
    mateHides: near(foes.reduce((a, s) => a + s.by["mate"]!, 0) / foes.length),
    propHides: near(foes.reduce((a, s) => a + s.by["prop"]!, 0) / foes.length),
    hidden,
    shots: shots.length,
    shot: near(at(shots, 0.5)),
    shotLow: near(at(shots, 0.2)),
  };
  (window as unknown as { benchKept: Kept[] }).benchKept = kept;
}
