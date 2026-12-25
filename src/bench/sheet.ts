import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OrthographicCamera,
  Scene,
  WebGPURenderer,
} from "three/webgpu";
import { BLUEPRINTS, bake } from "#/mech/index.ts";

export async function sheet(q: URLSearchParams): Promise<void> {
  const list =
    q.get("m") === "all"
      ? BLUEPRINTS
      : BLUEPRINTS.filter((b) => b.id === (q.get("m") ?? "halyard"));
  const shadow = q.has("shadow");
  const W = innerWidth;
  const H = innerHeight;
  const renderer = new WebGPURenderer({ antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(W, H);
  document.body.append(renderer.domElement);
  await renderer.init();
  const scene = new Scene();
  scene.background = new Color(0xd9d1bf);
  scene.add(new AmbientLight(0xffffff, 1.5));
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-3, 6, 9);
  scene.add(sun);
  const views: [string, number, number][] = [
    ["正面", 0, 0],
    ["側面", -Math.PI / 2, 0],
    ["背面", Math.PI, 0],
    ["斜め", -0.65, 0.22],
  ];
  const perM = 1 / 1;
  const total = list.length * (shadow ? 1 : 4);
  const cell = 21;
  const wide = cell * total * perM;
  const high = (wide * H) / W;
  const cam = new OrthographicCamera(-wide / 2, wide / 2, high / 2, -high / 2, 0.1, 400);
  cam.position.set(0, 0, 200);
  let col = 0;
  for (const b of list) {
    const make = (): Group => {
      const g = new Group();
      for (const m of b.masses) {
        const polys = m.both ? [m.poly, m.poly.mirror()] : [m.poly];
        for (const p of polys) {
          const k = bake(p, 0.02);
          const geo = new BufferGeometry();
          geo.setAttribute("position", new BufferAttribute(new Float32Array(k.pos), 3));
          geo.setIndex(k.idx);
          geo.computeVertexNormals();
          g.add(
            new Mesh(
              geo,
              shadow
                ? new MeshBasicMaterial({ color: 0x2a2226 })
                : new MeshLambertMaterial({ color: m.color, flatShading: true }),
            ),
          );
          if (!shadow)
            g.add(
              new LineSegments(
                new EdgesGeometry(geo, 30),
                new LineBasicMaterial({ color: 0x2a2226 }),
              ),
            );
        }
      }
      return g;
    };
    for (const v of shadow ? [views[3]!] : views) {
      const g = make();
      const pivot = new Group();
      g.position.y = -9;
      pivot.add(g);
      pivot.rotation.set(v[2], v[1], 0, "XYZ");
      pivot.position.set(
        (col - (total - 1) / 2) * cell,
        shadow ? -high * 0.02 : 12.4 - high / 2,
        0,
      );
      scene.add(pivot);
      const t = document.createElement("div");
      t.textContent = shadow ? b.name : v[0];
      t.style.cssText = `position:absolute;bottom:18px;left:${((col + 0.5) / total) * 100}%;transform:translateX(-50%);font:600 15px "Noto Sans CJK JP",sans-serif;color:#2a2226`;
      document.body.append(t);
      col++;
    }
  }
  if (!shadow && list.length === 1) {
    const b = list[0]!;
    const h = document.createElement("div");
    h.style.cssText = `position:absolute;top:22px;left:28px;right:28px;color:#2a2226;font:15px/1.7 "Noto Sans CJK JP",sans-serif;display:flex;gap:36px;align-items:flex-start`;
    h.innerHTML = `<div style="font:800 34px/1.1 'Noto Sans CJK JP',sans-serif">${b.name}<div style="font:600 15px/1.9 'Noto Sans CJK JP'">${b.role} 全高 ${b.height}m</div></div><div style="flex:1"><b>設計思想</b> ${b.idea}<br><b>輪郭</b> ${b.shape}</div><div style="display:flex;gap:10px">${b.swatches.map(([c, n]) => `<div style="width:84px"><div style="height:40px;background:#${c.toString(16).padStart(6, "0")}"></div>${n}</div>`).join("")}</div>`;
    document.body.append(h);
  }
  renderer.render(scene, cam);
}
