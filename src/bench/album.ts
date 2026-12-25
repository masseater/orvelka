import { ACESFilmicToneMapping, Color, PCFShadowMap, Scene, WebGPURenderer } from "three/webgpu";
import { rig } from "../../tests/drive.ts";
import { crew } from "../app/foundry.ts";
import { refine } from "../mech/index.ts";
import { stock } from "../mech/munition.ts";
import { STAGES } from "../sim/stage.ts";
import type { World } from "../sim/state.ts";
import { type BurstId, MACHINES } from "../tuning.ts";
import { loadTypeface } from "../ui/typeface.ts";
import { createRenderer } from "../view/arena.ts";
import { finishDraws } from "../view/ahead.ts";
import { BattleView } from "../view/battle.ts";
import type { Quality } from "../view/pipeline.ts";
import { plumes } from "../view/plume.ts";
import { STUDIO, environment } from "../view/sky.ts";
import { numbers } from "./query.ts";

export async function screen(q: URLSearchParams, w = innerWidth, h = innerHeight, ratio = devicePixelRatio): Promise<WebGPURenderer> {
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h);
  return renderer;
}

export async function studio(w: number, h: number, wall: number, { antialias = true, exposure = 0.8 } = {}): Promise<{ renderer: WebGPURenderer; scene: Scene }> {
  const renderer = new WebGPURenderer({ antialias });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(w, h);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  document.body.append(renderer.domElement);
  await renderer.init();
  const scene = new Scene();
  scene.background = new Color(wall);
  scene.environment = environment(renderer, STUDIO).texture;
  await finishDraws(renderer);
  scene.environmentIntensity = 0.75;
  return { renderer, scene };
}

export function field(q: URLSearchParams, list: Parameters<typeof rig>[0], dist: number, burst: BurstId = 0): World {
  const num = numbers(q);
  const { w } = rig(list, { dist, stage: num("s", 0), burst });
  w.stage = STAGES[num("s", 0)]!;
  for (const f of w.fighters) {
    f.x += num("x", 130);
    f.z += num("z", 180);
  }
  return w;
}

export async function loadBattle(renderer: WebGPURenderer, w: World): Promise<void> {
  await Promise.all([loadTypeface(), stock(), plumes(renderer), ...crew(w.fighters.map((f) => f.machine)).map((i) => refine(MACHINES[i]!.id))]);
}

export function battleView(renderer: WebGPURenderer, q: URLSearchParams, w: World, { slots = [0], quality = "mid", craft }: { slots?: number[]; quality?: Quality; craft?: ConstructorParameters<typeof BattleView>[4] } = {}): BattleView {
  return new BattleView(renderer, w, slots.map((slot) => ({ slot, target: null })), (q.get("quality") ?? quality) as Quality, craft);
}

const canvas = (width: number, height: number): HTMLCanvasElement => Object.assign(document.createElement("canvas"), { width, height });

export class Album {
  readonly layer: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private warm = false;

  constructor(private readonly renderer: WebGPURenderer, private readonly w: number, private readonly h: number, cols: number, rows: number) {
    this.layer = canvas(w, h);
    const board = canvas(w * cols, h * rows);
    document.body.append(board);
    this.pen = board.getContext("2d")!;
  }

  async shoot(col: number, row: number, frame: () => void, note: string, { over, corner, px = 13, at = [6, 14] }: { over?: (() => void) | undefined; corner?: (() => readonly [number, number]) | undefined; px?: number; at?: readonly [number, number] } = {}): Promise<void> {
    await finishDraws(this.renderer);
    for (let k = this.warm ? 1 : 0; k < 2; k++) {
      await new Promise(requestAnimationFrame);
      frame();
    }
    this.warm = true;
    const { pen, w, h } = this, [x, y] = [col * w, row * h];
    if (corner) pen.drawImage(this.renderer.domElement, ...corner(), w, h, x, y, w, h);
    else pen.drawImage(this.renderer.domElement, x, y, w, h);
    if (over) {
      over();
      pen.drawImage(this.layer, x, y);
    }
    pen.fillStyle = "#fff";
    pen.font = `${px}px monospace`;
    pen.fillText(note, x + at[0], y + at[1]);
  }
}
