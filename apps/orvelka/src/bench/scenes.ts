import "#/style.css";
import { PerspectiveCamera } from "three/webgpu";
import { BattleView } from "#/battle/index.ts";
import { bytesOf } from "#/base64.ts";
import { Hud } from "#/hud/index.ts";
import { CUT, loadTypeface } from "#/lettering/index.ts";
import { Actor } from "#/motion/index.ts";
import { createPipeline } from "#/render/index.ts";
import { versus } from "#/screens/index.ts";
import type { MatchConfig } from "#/sortie/index.ts";
import {
  BTN,
  NEUTRAL,
  bySlot,
  createWorld,
  groundAt,
  packPad,
  stepWorld,
  type World,
} from "#/sim/index.ts";
import { createArena, createRenderer } from "#/stage/index.ts";
import { MACHINES, STAGES, type BurstId } from "#/tuning/index.ts";
import { advanceStaging, loadBattle } from "./album.ts";
import { discoverScenes, type SceneEntry } from "./catalog-discovery.ts";
import { encodeWebp, grabFrame, mergeGrid } from "./darkroom.ts";
import { parse } from "#/trials/index.ts";

const W = 1280;
const H = 720;
const QUALITY = 0.92;
const PAPER = "#151922";
const INK = "#ebe7df";
const RULE = "rgba(220, 214, 200, 0.25)";
const CHIP = "rgba(20, 25, 35, 0.78)";

async function captureFrame(
  renderer: Awaited<ReturnType<typeof createRenderer>>,
  view: BattleView,
  hud: Hud,
  w: World,
  hudLayer: HTMLCanvasElement,
  alpha = 1,
): Promise<string> {
  return grabFrame(renderer, W, H, () => view.frame(alpha, () => W / H, 1), {
    overlay: () => {
      hud.draw(w, view);
      return hudLayer;
    },
    quality: QUALITY,
  });
}

async function renderDomOverlay(html: string): Promise<void> {
  await loadTypeface();
  await document.fonts.ready;
  document.documentElement.style.fontSize = "min(100vh / 10.8, 100vw / 13.8)";
  document.body.innerHTML = html;
  await Promise.all([...document.images].map((img) => img.decode().catch(() => undefined)));
}

async function renderVersusDom(): Promise<void> {
  const cfg: MatchConfig = {
    kind: "tag",
    mode: "battle",
    humans: [{ slot: 0, devices: ["keysA"] }],
    levels: [3, 3, 3, 3],
    setup: {
      stage: 0,
      seed: 1,
      slots: [
        { machine: 0, burst: 0 },
        { machine: 1, burst: 1 },
        { machine: 2, burst: 2 },
        { machine: 4, burst: 3 },
      ],
    },
    names: { 0: "YOU", 1: "CPU", 2: "FOE 1", 3: "FOE 2" },
  };
  await renderDomOverlay(
    `<div class="screen"><div class="veil" style="inset:0">${versus(cfg)}</div></div>`,
  );
}

async function renderTitleDom(renderer: Awaited<ReturnType<typeof createRenderer>>): Promise<void> {
  const stage = STAGES[0]!;
  const w = createWorld({
    stage: 0,
    seed: 1,
    slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
  });
  await loadBattle(renderer, w);
  const arena = createArena(renderer, stage);
  const me = bySlot(w, 0)!;
  const y = groundAt(stage, 0, 0, 200);
  Object.assign(me, { x: 0, y, z: 0, yaw: 0.25, grounded: 1, state: 0 });
  const actor = new Actor(0, me);
  for (let i = 0; i < 40; i++) actor.motion.tick(w, me);
  actor.place(w, me, 1);
  arena.scene.add(actor.rig.mesh);
  const camera = new PerspectiveCamera(40, W / H, 0.5, 4000);
  camera.position.set(-13, me.y + 13.5, 38);
  camera.lookAt(-8, me.y + 11.5, 0);
  const pipe = createPipeline(renderer, arena, camera, "high");
  let bg = "";
  try {
    bg = await grabFrame(renderer, W, H, () => pipe.render(), { quality: QUALITY });
  } finally {
    pipe.dispose();
    arena.dispose();
  }
  await renderDomOverlay(
    `<img src="data:image/webp;base64,${bg}" style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover"><div class="screen title"><header class="lean"><h1 class="fig"><span class="flat">ORVELKA</span></h1><p><b class="flat">キーかボタンを押す</b></p></header></div>`,
  );
}

async function renderScene3d(
  renderer: Awaited<ReturnType<typeof createRenderer>>,
  entry: SceneEntry,
): Promise<string> {
  const stageIndex = entry.stage ?? 0;
  const burstId: BurstId = entry.burst ?? 0;
  const heroMachine = entry.machine ?? 0;
  const slots = [
    { machine: heroMachine, burst: burstId },
    { machine: (heroMachine + 4) % MACHINES.length, burst: ((burstId + 1) % 4) as BurstId },
    { machine: (heroMachine + 2) % MACHINES.length, burst: ((burstId + 2) % 4) as BurstId },
    { machine: (heroMachine + 7) % MACHINES.length, burst: ((burstId + 3) % 4) as BurstId },
  ];
  const w = createWorld({ stage: stageIndex, seed: 7, slots });
  await loadBattle(renderer, w);
  const opening = entry.id === "opening" ? "full" : null;
  const ends = entry.id === "finish" || entry.id === "victory";
  const view = new BattleView(renderer, w, [{ slot: 0, target: null }], "mid", { opening, ends });
  try {
    const hudLayer = document.createElement("canvas");
    hudLayer.width = W;
    hudLayer.height = H;
    const hud = new Hud(hudLayer, 0, 0);
    hud.names = { 0: "YOU", 1: "ALLY", 2: "FOE 1", 3: "FOE 2" };
    const s = view.staging;
    const me = bySlot(w, 0)!;
    const foe = bySlot(w, 2)!;

    if (entry.id.startsWith("burst-")) {
      me.ex = 100;
      const pad = packPad({ x: 0, y: 0, btn: BTN.burst });
      for (let t = 0; t < 18; t++) {
        stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
        view.tick();
        hud.tick(w);
      }
      stepWorld(w, [pad, NEUTRAL, NEUTRAL, NEUTRAL]);
      view.tick();
      hud.tick(w);
      if (entry.id === "burst-aura") {
        for (let t = 0; t < CUT.clear + 45; t++) {
          if (!view.cutin.on) stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
          view.tick();
          hud.tick(w);
        }
      } else {
        for (let t = 0; t < CUT.click + 7; t++) {
          if (view.cutin.now && view.cutin.now.t >= CUT.click + 6) break;
          if (!view.cutin.on) stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
          view.tick();
          hud.tick(w);
        }
      }
      return await captureFrame(renderer, view, hud, w, hudLayer, 1);
    }

    if (entry.id === "opening") {
      let flow = 0;
      for (let t = 0; t < 240 && s.phase === "open"; t++) {
        flow = advanceStaging(s, view, hud, w, flow);
        if (t >= 205) break;
      }
      return await captureFrame(renderer, view, hud, w, hudLayer, 1);
    }

    if (entry.id === "finish" || entry.id === "victory") {
      const [x, z] = [130, 180];
      Object.assign(foe, {
        x,
        z,
        y: groundAt(w.stage, x, z, 4),
        yaw: 0,
        hp: 1,
        stood: 1,
        target: me.slot,
      });
      Object.assign(me, {
        x,
        z: z + 30,
        y: groundAt(w.stage, x, z + 30, 4),
        yaw: Math.PI,
        target: foe.slot,
      });
      w.gauge[foe.team] = 2000;
      const words = parse("5*4 5B 5*300");
      for (let t = 0; s.phase === "play" && t < 300; t++) {
        stepWorld(w, [words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
        s.watch(w);
        view.tick();
        hud.tick(w);
      }
      const targetTicks = entry.id === "finish" ? 18 : 420;
      let flow = 0;
      for (let t = 0; t < targetTicks; t++) {
        flow = advanceStaging(s, view, hud, w, flow);
        if (entry.id === "victory" && s.phase === "tableau" && s.t >= 80) break;
      }
      return await captureFrame(renderer, view, hud, w, hudLayer, 1);
    }

    const stage = STAGES[stageIndex]!;
    Object.assign(me, {
      x: 0,
      z: 80,
      y: groundAt(stage, 0, 80, 4),
      yaw: Math.PI,
      target: foe.slot,
    });
    Object.assign(foe, {
      x: 6,
      z: -40,
      y: groundAt(stage, 6, -40, 4),
      yaw: 0,
      target: me.slot,
    });
    const shot = packPad({ x: 0, y: 0, btn: BTN.shot });
    const boost = packPad({ x: 1, y: 0, btn: BTN.jump });
    for (let t = 0; t < 44; t++) {
      const p0 = t === 26 ? shot : t >= 10 && t < 24 ? boost : NEUTRAL;
      const p2 = t === 20 ? shot : NEUTRAL;
      stepWorld(w, [p0, NEUTRAL, p2, NEUTRAL]);
      view.tick();
      hud.tick(w);
    }
    return await captureFrame(renderer, view, hud, w, hudLayer, 1);
  } finally {
    view.dispose();
  }
}

async function pngToWebp(file: string): Promise<string> {
  const copy = bytesOf(file);
  const bitmap = await createImageBitmap(new Blob([copy as BlobPart], { type: "image/png" }));
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return encodeWebp(canvas, QUALITY);
}

export async function scenes(q: URLSearchParams): Promise<void> {
  const single = q.get("scene");
  if (single === "versus") {
    await renderVersusDom();
    window.benchPngToWebp = pngToWebp;
    return;
  }
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  if (single === "title") {
    await renderTitleDom(renderer);
    window.benchPngToWebp = pngToWebp;
    return;
  }
  const list = discoverScenes();
  window.benchPicture = async (name) => {
    const entry = list.find((s) => s.id === name);
    if (!entry || entry.kind !== "bench") throw new Error(`unknown scene: ${name}`);
    return { file: await renderScene3d(renderer, entry) };
  };
  window.benchMerge = (items) =>
    mergeGrid(items, {
      cols: 3,
      cellW: 640,
      cellH: 360,
      paper: PAPER,
      ink: INK,
      rule: RULE,
      chip: CHIP,
    });
  window.benchPngToWebp = pngToWebp;
  if (single) {
    const entry = list.find((s) => s.id === single);
    if (entry?.kind === "bench") {
      const file = await renderScene3d(renderer, entry);
      const img = new Image();
      img.src = `data:image/webp;base64,${file}`;
      img.style.cssText = "max-width:100vw;height:auto;display:block";
      document.body.append(img);
    }
  }
}
