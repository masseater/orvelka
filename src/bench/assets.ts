import {
  Color,
  CylinderGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  Vector3,
  type WebGPURenderer,
} from "three/webgpu";
import { BattleView } from "#/battle/index.ts";
import { Effects, plumes } from "#/effects/index.ts";
import { loadTypeface } from "#/lettering/index.ts";
import { munition, refine, stock } from "#/mech/index.ts";
import { Actor, mechMaterial } from "#/motion/index.ts";
import { createPipeline, finishDraws } from "#/render/index.ts";
import { NEUTRAL, ST, bySlot, createWorld, stepWorld, type Shot, type World } from "#/sim/index.ts";
import { LOOKS, createArena, createRenderer, quarry } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { CARDS, MACHINES, STAGES, type ShotSpec } from "#/tuning/index.ts";
import { loadBattle } from "./album.ts";
import {
  discoverEffects,
  discoverShots,
  discoverStages,
  discoverSupers,
  type EffectEntry,
  type ShotEntry,
} from "./catalog-discovery.ts";
import {
  canvasOf,
  encodeWebp,
  expose,
  grabFrame,
  mergeGrid,
  spread,
  whet,
  type GridItem,
} from "./darkroom.ts";
import { openBooth } from "./lights.ts";
import { open } from "./pick.ts";
import { vista } from "./vista.ts";

const LIGHT_PAPER = "#f4f3ef";
const LIGHT_INK = "#2a2623";
const LIGHT_RULE = "rgba(145, 140, 132, 0.34)";
const DARK_PAPER = "#141923";
const DARK_INK = "#ebe7df";
const DARK_RULE = "rgba(220, 214, 200, 0.25)";
const DARK_CHIP = "rgba(16, 20, 28, 0.82)";

const mergeDark = (
  items: readonly GridItem[],
  cols: number,
  cellW: number,
  cellH: number,
  font?: string,
): Promise<string> =>
  mergeGrid(items, {
    cols,
    cellW,
    cellH,
    paper: DARK_PAPER,
    ink: DARK_INK,
    rule: DARK_RULE,
    chip: DARK_CHIP,
    pad: 10,
    ...(font ? { font } : {}),
  });
const GROUND_LOOKS = new Set(["pool", "fog", "blaze", "surf", "mine", "wall", "pulse", "star"]);

function projectedBounds(
  positions: {
    count: number;
    getX(i: number): number;
    getY(i: number): number;
    getZ(i: number): number;
  },
  camera: OrthographicCamera,
): { minX: number; maxX: number; minY: number; maxY: number } {
  let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
  const v = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.set(positions.getX(i), positions.getY(i), positions.getZ(i)).applyMatrix4(
      camera.matrixWorldInverse,
    );
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  return { minX, maxX, minY, maxY };
}

async function renderMunitions(
  renderer: WebGPURenderer,
  names: readonly string[],
): Promise<string> {
  await stock();
  const [cellW, cellH, pad] = [320, 240, 34];
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const booth = openBooth(renderer, camera);
  const { material, uniforms } = mechMaterial(null, 1, true);
  uniforms.dust.value = 0;
  uniforms.heat.value = 1;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.frameAutoUpdate = false;
  const items: GridItem[] = [];
  const yaw = (-35 * Math.PI) / 180;
  const pitch = (22 * Math.PI) / 180;
  const dir = new Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  for (const name of names) {
    const geo = munition(name);
    const mesh = new Mesh(geo, material);
    mesh.updateMatrixWorld(true);
    const pos = geo.getAttribute("position");
    camera.position.copy(dir).multiplyScalar(40);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const b = projectedBounds(pos, camera);
    const wWorld = Math.max(0.2, b.maxX - b.minX);
    const hWorld = Math.max(0.2, b.maxY - b.minY);
    const zoom = Math.min((cellW - 2 * pad) / wWorld, (cellH - 2 * pad - 20) / hWorld);
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    const halfW = cellW / (2 * zoom);
    const halfH = cellH / (2 * zoom);
    booth.scene.add(mesh);
    const plate = await expose(renderer, cellW, cellH, 4, (i) => {
      const jx = (spread(i, 2) - 0.5) / zoom;
      const jy = (spread(i, 3) - 0.5) / zoom;
      camera.left = cx - halfW + jx;
      camera.right = cx + halfW + jx;
      camera.top = cy + halfH + jy;
      camera.bottom = cy - halfH + jy;
      camera.updateProjectionMatrix();
      booth.glimmer(i);
      booth.cutout.render();
    });
    booth.scene.remove(mesh);
    const cell = new OffscreenCanvas(cellW, cellH);
    const ctx = cell.getContext("2d")!;
    ctx.fillStyle = LIGHT_PAPER;
    ctx.fillRect(0, 0, cellW, cellH);
    ctx.drawImage(canvasOf(whet(plate, 0.35)), 0, 10);
    items.push({ label: name.toUpperCase(), file: await encodeWebp(cell, 0.92) });
  }
  booth.cutout.dispose();
  renderer.frameAutoUpdate = true;
  return mergeGrid(items, {
    cols: 6,
    cellW,
    cellH,
    paper: LIGHT_PAPER,
    ink: LIGHT_INK,
    rule: LIGHT_RULE,
    pad: 10,
    font: '700 18px "Orvelka", sans-serif',
  });
}

function makeShot(spec: ShotSpec, cardId: string, owner: number, team: number, id: number): Shot {
  const grounded = GROUND_LOOKS.has(spec.look);
  const y = grounded ? (spec.look === "wall" ? 0 : 1.5) : 10;
  const speed = Math.max(0.01, spec.speed);
  const isLaser = spec.look === "laser";
  const moving = !grounded && !isLaser && spec.look !== "ray";
  const z = moving ? -24 : isLaser ? -32 : 0;
  const vz = isLaser || spec.look === "ray" ? 1 : moving ? speed : 0;
  return {
    id,
    spec,
    owner,
    team,
    target: 2,
    tracking: 1,
    x: 0,
    y,
    z,
    prevX: 0,
    prevY: y,
    prevZ: z,
    vx: 0,
    vy: 0,
    vz,
    age: 0,
    dead: 0,
    hitMask: 0,
    hits: 0,
    hp: spec.hp ?? 100,
    damageRate: 1,
    length: isLaser || spec.look === "ray" ? 110 : 0,
    source: cardId,
    spawnIndex: 0,
    mirroredLength: 0,
    fuse: 0,
    bearer: -1,
  };
}

async function withDarkArena(
  renderer: WebGPURenderer,
  { cols, cellW, cellH, font }: { cols: number; cellW: number; cellH: number; font: string },
  run: (ctx: {
    arena: ReturnType<typeof createArena>;
    camera: PerspectiveCamera;
    flat: (typeof STAGES)[number];
    snap: (label: string, effects: Effects, w: World, actors: Actor[]) => Promise<void>;
  }) => Promise<void>,
): Promise<string> {
  const base = STAGES[0]!;
  const flat = { ...base, solids: [] };
  await Promise.all([
    loadTypeface(),
    stock(),
    plumes(renderer),
    quarry(base),
    refine(MACHINES[0]!.id),
    refine(MACHINES[1]!.id),
    refine(MACHINES[2]!.id),
  ]);
  const arena = createArena(renderer, base);
  for (const child of arena.scene.children) {
    if ("isLight" in child && child.isLight) continue;
    child.visible = false;
  }
  arena.scene.background = new Color(DARK_PAPER);
  arena.scene.fog = null;
  const floor = new Mesh(
    new CylinderGeometry(400, 400, 0.4, 64),
    new MeshStandardNodeMaterial({ color: 0x1d2432, roughness: 0.94 }),
  );
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  arena.scene.add(floor);
  const camera = new PerspectiveCamera(42, cellW / cellH, 0.5, 2000);
  const pipe = createPipeline(renderer, arena, camera, "mid");
  renderer.setPixelRatio(1);
  renderer.setSize(cellW, cellH, false);
  await finishDraws(renderer);
  const items: GridItem[] = [];
  const snap = async (label: string, effects: Effects, w: World, actors: Actor[]) => {
    effects.frame(w, actors, 1, camera.position);
    items.push({
      label,
      file: await grabFrame(renderer, cellW, cellH, () => pipe.render()),
    });
  };
  try {
    await run({ arena, camera, flat, snap });
  } finally {
    pipe.dispose();
    arena.dispose();
  }
  return mergeDark(items, cols, cellW, cellH, font);
}

async function renderShots(
  renderer: WebGPURenderer,
  entries: readonly ShotEntry[],
): Promise<string> {
  return withDarkArena(
    renderer,
    { cols: 5, cellW: 480, cellH: 300, font: '700 15px "Orvelka", sans-serif' },
    async ({ arena, camera, flat, snap }) => {
      const w = createWorld({
        stage: 0,
        seed: 1,
        slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
      });
      w.stage = flat;
      const actors = w.fighters.map((f) => new Actor(f.slot, f));
      const effects = new Effects(arena, LOOKS[flat.id]!, actors);
      effects.face(0);
      for (const a of actors) a.rig.mesh.visible = false;
      let nextId = 100;
      for (const entry of entries) {
        effects.clear();
        w.shots = [];
        w.events = [];
        const shot = makeShot(entry.spec, entry.cardId, 0, 0, nextId++);
        w.shots.push(shot);
        const ticks = entry.spec.look === "laser" || entry.spec.look === "ray" ? 8 : 12;
        for (let t = 0; t < ticks; t++) {
          w.frame++;
          shot.age = t + 1;
          shot.prevX = shot.x;
          shot.prevY = shot.y;
          shot.prevZ = shot.z;
          if (
            !GROUND_LOOKS.has(entry.spec.look) &&
            entry.spec.look !== "laser" &&
            entry.spec.look !== "ray"
          ) {
            const pace = Math.min(4.2, Math.max(0.8, entry.spec.speed));
            shot.z += pace;
            shot.vz = pace;
          }
          w.events =
            t === 0
              ? [
                  {
                    t: "shoot",
                    a: 0,
                    b: shot.id,
                    x: shot.x,
                    y: shot.y,
                    z: shot.z,
                    v: 0,
                    s: `${entry.cardId}|${entry.look}`,
                  },
                ]
              : [];
          effects.tick(w, actors);
        }
        const r = Math.max(2, entry.spec.radius);
        if (entry.spec.look === "laser" || entry.spec.look === "ray") {
          camera.position.set(Math.max(46, r * 4.5), Math.max(24, r * 2), 62);
          camera.lookAt(0, 10, 16);
        } else if (GROUND_LOOKS.has(entry.spec.look)) {
          const dist = Math.max(36, r * 3.8);
          camera.position.set(dist * 0.65, dist * 0.72, dist * 0.78);
          camera.lookAt(0, entry.spec.look === "wall" ? 6 : 2, 0);
        } else {
          const midZ = (-24 + shot.z) / 2;
          const span = Math.max(32, Math.abs(shot.z - -24) * 0.85, r * 6);
          camera.position.set(-span * 0.8, span * 0.42 + 6, midZ + span * 0.72);
          camera.lookAt(0, shot.y, midZ + 4);
        }
        await snap(entry.label, effects, w, actors);
      }
    },
  );
}

async function renderEffects(
  renderer: WebGPURenderer,
  entries: readonly EffectEntry[],
): Promise<string> {
  return withDarkArena(
    renderer,
    { cols: 4, cellW: 480, cellH: 300, font: '700 17px "Orvelka", sans-serif' },
    async ({ arena, camera, flat, snap }) => {
      const w = createWorld({
        stage: 0,
        seed: 2,
        slots: [{ machine: 0, burst: 0 }, null, { machine: 2, burst: 0 }, null],
      });
      w.stage = flat;
      const actors = w.fighters.map((f) => new Actor(f.slot, f));
      for (const a of actors) arena.scene.add(a.rig.mesh);
      const effects = new Effects(arena, LOOKS[flat.id]!, actors);
      effects.face(0);
      const [me, foe] = w.fighters as [World["fighters"][0], World["fighters"][0]];
      for (const entry of entries) {
        effects.clear();
        Object.assign(me, {
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: 0,
          hp: me.hpMax,
          state: ST.ground,
          burstLeft: 0,
          burstType: 0,
        });
        Object.assign(foe, {
          x: 0,
          y: 0,
          z: 22,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: Math.PI,
          hp: foe.hpMax,
          state: ST.ground,
        });
        for (const a of actors) {
          a.rig.mesh.visible =
            entry.kind === "burst" ||
            entry.kind === "jets" ||
            entry.kind === "blade" ||
            entry.kind === "guard" ||
            entry.kind === "parry" ||
            entry.kind === "demise"
              ? a.slot === 0
              : true;
          a.snap(bySlot(w, a.slot)!);
        }
        w.shots = [];
        w.events = [];
        const run = (ticks: number, evt?: World["events"]): void => {
          for (let t = 0; t < ticks; t++) {
            w.frame++;
            w.events = t === 0 && evt ? evt : [];
            if (entry.kind === "jets") {
              me.state = ST.dash;
              me.vz = 3;
              me.boost = 80;
            }
            if (entry.kind === "blade") stepWorld(w, [parse("5B")[0]!, NEUTRAL, NEUTRAL, NEUTRAL]);
            for (const a of actors) a.tick(w, bySlot(w, a.slot)!);
            effects.tick(w, actors);
          }
        };
        if (entry.kind === "burst") {
          me.burstType = entry.burst ?? 0;
          me.burstLeft = 60;
          run(6, [{ t: "burst", a: 0, b: 0, x: 0, y: 9, z: 0, v: 0, s: "" }]);
        } else if (entry.kind === "hit") {
          run(5, [{ t: "hit", a: 2, b: 0, x: 0, y: 9, z: 18, v: 90, s: "halyard.main" }]);
        } else if (entry.kind === "blast") {
          run(6, [{ t: "blast", a: 0, b: 0, x: 0, y: 6, z: 0, v: 14, s: "shell" }]);
        } else if (entry.kind === "guard") {
          run(5, [{ t: "guard", a: 0, b: 2, x: 0, y: 9, z: 5, v: 0, s: "" }]);
        } else if (entry.kind === "parry") {
          run(5, [{ t: "deflect", a: 0, b: 2, x: 0, y: 9, z: 5, v: 0, s: "" }]);
        } else if (entry.kind === "clash") {
          run(5, [{ t: "clash", a: 0, b: 2, x: 0, y: 9, z: 11, v: 0, s: "" }]);
        } else if (entry.kind === "blade") {
          me.state = ST.ground;
          for (let t = 0; t < 18; t++) {
            w.frame++;
            stepWorld(w, [t === 2 ? parse("5B")[0]! : NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
            for (const a of actors) a.tick(w, bySlot(w, a.slot)!);
            effects.tick(w, actors);
            if (actors[0]!.blade.length > 3) break;
          }
        } else if (entry.kind === "demise") {
          run(6, [{ t: "kill", a: 0, b: 2, x: 0, y: 9, z: 0, v: 0, s: "halyard" }]);
        } else if (entry.kind === "jets") {
          run(10);
        }
        const lookZ =
          entry.kind === "hit" || entry.kind === "clash" || entry.kind === "blade" ? 11 : 0;
        camera.position.set(
          entry.kind === "demise" || entry.kind === "blast" ? 42 : 30,
          18,
          lookZ + 38,
        );
        camera.lookAt(0, 9, lookZ);
        for (const a of actors) a.place(w, bySlot(w, a.slot)!, 1);
        await snap(entry.label, effects, w, actors);
      }
    },
  );
}

async function renderSupers(renderer: WebGPURenderer): Promise<string> {
  const [cellW, cellH] = [640, 360];
  const list = discoverSupers();
  const items: GridItem[] = [];
  renderer.setPixelRatio(1);
  renderer.setSize(cellW, cellH, false);
  for (const entry of list) {
    const card = CARDS.get(entry.cardId)!;
    const foeMachine = entry.machine ? 0 : 1;
    const w = createWorld({
      stage: 0,
      seed: 3,
      slots: [{ machine: entry.machine, burst: 0 }, null, { machine: foeMachine, burst: 0 }, null],
    });
    await loadBattle(renderer, w);
    const [me, foe] = w.fighters as [World["fighters"][0], World["fighters"][0]];
    Object.assign(me, {
      x: 0,
      y: 0,
      z: 60,
      yaw: Math.PI,
      ex: 100,
      burstLeft: 600,
      target: foe.slot,
    });
    Object.assign(foe, { x: 0, y: 0, z: -30, yaw: 0, hp: 9999, hpMax: 9999, target: me.slot });
    const view = new BattleView(renderer, w, [{ slot: 0, target: null }], "mid");
    await finishDraws(renderer);
    const words = parse(`5*10 ${open(me, card)} 5*200`);
    let firedAt = -1;
    for (let t = 0; t < words.length; t++) {
      stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      view.tick();
      if (
        firedAt < 0 &&
        w.events.some(
          (e) => (e.t === "super" || e.t === "shoot" || e.t === "hit") && (e.a === 0 || e.b === 0),
        )
      )
        firedAt = t;
      if (firedAt >= 0 && t >= firedAt + 14) break;
    }
    items.push({
      label: entry.label,
      file: await grabFrame(renderer, cellW, cellH, () => view.frame(1, () => cellW / cellH, 1)),
    });
    view.dispose();
  }
  return mergeDark(items, 3, cellW, cellH);
}

async function renderStages(renderer: WebGPURenderer): Promise<string> {
  const items: GridItem[] = [];
  for (const s of discoverStages()) {
    const plate = await vista(renderer, s.stage);
    items.push({ label: s.label, file: await encodeWebp(canvasOf(plate), 0.92) });
  }
  return mergeDark(items, 3, 960, 540);
}

export async function assets(q: URLSearchParams): Promise<void> {
  const renderer = await createRenderer(false, q.has("gl"));
  window.benchPicture = async (name) => {
    if (name === "munitions")
      return { file: await renderMunitions(renderer, (await import("#/mech/index.ts")).ROUNDS) };
    if (name === "shots") return { file: await renderShots(renderer, discoverShots()) };
    if (name === "effects") return { file: await renderEffects(renderer, discoverEffects()) };
    if (name === "supers") return { file: await renderSupers(renderer) };
    if (name === "stages") return { file: await renderStages(renderer) };
    throw new Error(`unknown asset group: ${name}`);
  };
  const show = q.get("group");
  if (show) {
    const { file } = await window.benchPicture(show);
    const img = new Image();
    img.src = `data:image/webp;base64,${file}`;
    img.style.cssText = "max-width:100vw;height:auto;display:block";
    document.body.append(img);
  }
}
