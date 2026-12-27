import { ACESFilmicToneMapping, Color, PCFShadowMap, Scene, WebGPURenderer } from "three/webgpu";
import { BattleView } from "#/battle/index.ts";
import { plumes } from "#/effects/index.ts";
import type { Hud } from "#/hud/index.ts";
import { loadTypeface } from "#/lettering/index.ts";
import { crew, refine, stock } from "#/mech/index.ts";
import { finishDraws, type Quality } from "#/render/index.ts";
import { NEUTRAL, stepWorld, type World } from "#/sim/index.ts";
import { STUDIO, createRenderer, environment, quarry } from "#/stage/index.ts";
import { rig } from "#/trials/index.ts";
import { MACHINES, STAGES, type BurstId } from "#/tuning/index.ts";
import { numbers } from "./query.ts";

export async function screen(
  q: URLSearchParams,
  w = innerWidth,
  h = innerHeight,
  ratio = devicePixelRatio,
): Promise<WebGPURenderer> {
  const renderer = await createRenderer(false, q.has("gl"));
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h);
  return renderer;
}

export async function studio(
  w: number,
  h: number,
  wall: number,
  { antialias = true, exposure = 0.8 } = {},
): Promise<{ renderer: WebGPURenderer; scene: Scene }> {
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

export function field(
  q: URLSearchParams,
  list: Parameters<typeof rig>[0],
  dist: number,
  burst: BurstId = 0,
): World {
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
  await Promise.all([
    loadTypeface(),
    stock(),
    plumes(renderer),
    quarry(w.stage),
    ...crew(w.fighters.map((f) => f.machine)).map((i) => refine(MACHINES[i]!.id)),
  ]);
}

export function advanceStaging(
  s: BattleView["staging"],
  view: BattleView,
  hud: Hud,
  w: World,
  flow: number,
  skip = false,
): number {
  s.beat(skip);
  if (s.holds) {
    view.tick();
    return flow;
  }
  let next = flow + s.pace;
  if (next >= 1) {
    next -= 1;
    stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    s.watch(w);
    view.tick();
    hud.tick(w);
  }
  return next;
}

export function battleView(
  renderer: WebGPURenderer,
  q: URLSearchParams,
  w: World,
  {
    slots = [0],
    quality = "mid",
    craft,
  }: {
    slots?: number[];
    quality?: Quality;
    craft?: ConstructorParameters<typeof BattleView>[4];
  } = {},
): BattleView {
  return new BattleView(
    renderer,
    w,
    slots.map((slot) => ({ slot, target: null })),
    (q.get("quality") ?? quality) as Quality,
    craft,
  );
}

const canvas = (width: number, height: number): HTMLCanvasElement =>
  Object.assign(document.createElement("canvas"), { width, height });

export class Album {
  private readonly renderer: WebGPURenderer;
  private readonly w: number;
  private readonly h: number;
  readonly layer: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D;
  private warm = false;

  constructor(renderer: WebGPURenderer, w: number, h: number, cols: number, rows: number) {
    this.renderer = renderer;
    this.w = w;
    this.h = h;
    this.layer = canvas(w, h);
    const board = canvas(w * cols, h * rows);
    document.body.append(board);
    this.pen = board.getContext("2d")!;
  }

  async shoot(
    col: number,
    row: number,
    frame: () => void,
    note: string,
    {
      over,
      corner,
      px = 13,
      at = [6, 14],
    }: {
      over?: (() => void) | undefined;
      corner?: (() => readonly [number, number]) | undefined;
      px?: number;
      at?: readonly [number, number];
    } = {},
  ): Promise<void> {
    await finishDraws(this.renderer);
    for (let k = this.warm ? 1 : 0; k < 2; k++) {
      await new Promise(requestAnimationFrame);
      frame();
    }
    this.warm = true;
    const { pen, w, h } = this,
      [x, y] = [col * w, row * h];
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
