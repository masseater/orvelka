import {
  Mesh,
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
import { NEUTRAL, bySlot, createWorld, stepWorld, type World } from "#/sim/index.ts";
import { LOOKS, createRenderer, quarry } from "#/stage/index.ts";
import { parse } from "#/trials/index.ts";
import { CARDS, MACHINES, STAGES } from "#/tuning/index.ts";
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
import {
  DARK_PAPER,
  cameraForEffect,
  cameraForShot,
  createDarkArena,
  makeShot,
  resetEffectScene,
  stepEffectScene,
  stepShot,
} from "./studio.ts";
import { vista } from "./vista.ts";

const LIGHT_PAPER = "#f4f3ef";
const LIGHT_INK = "#2a2623";
const LIGHT_RULE = "rgba(145, 140, 132, 0.34)";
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

async function withDarkArena(
  renderer: WebGPURenderer,
  { cols, cellW, cellH, font }: { cols: number; cellW: number; cellH: number; font: string },
  run: (ctx: {
    arena: ReturnType<typeof createDarkArena>["arena"];
    camera: PerspectiveCamera;
    flat: ReturnType<typeof createDarkArena>["flat"];
    snap: (label: string, effects: Effects, w: World, actors: Actor[]) => Promise<void>;
  }) => Promise<void>,
): Promise<string> {
  const base = STAGES[0]!;
  await Promise.all([
    loadTypeface(),
    stock(),
    plumes(renderer),
    quarry(base),
    refine(MACHINES[0]!.id),
    refine(MACHINES[1]!.id),
    refine(MACHINES[2]!.id),
  ]);
  const { arena, flat } = createDarkArena(renderer, base);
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
        for (let t = 0; t < ticks; t++) stepShot(shot, entry, w, actors, effects, t);
        cameraForShot(camera, entry, shot);
        await snap(entry.label, effects, w, actors);
      }
    },
  );
}

const EFFECT_SNAP_TICKS: Record<EffectEntry["kind"], number> = {
  burst: 6,
  hit: 5,
  blast: 6,
  guard: 5,
  parry: 5,
  clash: 5,
  blade: 18,
  demise: 6,
  jets: 10,
};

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
      for (const entry of entries) {
        resetEffectScene(entry, w, actors, effects);
        const ticks = EFFECT_SNAP_TICKS[entry.kind];
        for (let t = 0; t < ticks; t++) {
          stepEffectScene(entry, t, w, actors, effects);
          if (entry.kind === "blade" && actors[0]!.blade.length > 3) break;
        }
        cameraForEffect(camera, entry);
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
