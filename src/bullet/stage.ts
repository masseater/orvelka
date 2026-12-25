import { BattleView } from "#/battle/index.ts";
import { Devices, defaultBindings } from "#/controls/index.ts";
import { Foundry, crew } from "#/mech/index.ts";
import { bySlot } from "#/sim/index.ts";
import { createRenderer, quarry } from "#/stage/index.ts";
import { STAGES, machineIndex } from "#/tuning/index.ts";
import { LANE, Range } from "./range.ts";

const devices = new Devices(defaultBindings());
const foundry = new Foundry();

let renderer: Awaited<ReturnType<typeof createRenderer>>;
let el: HTMLElement;
let view: BattleView | null = null;
let range = new Range("halyard");
let polled = false;

function fit(): void {
  const { clientWidth: w, clientHeight: h } = el;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.max(1, 1080 / h)));
  renderer.setSize(w, h, false);
}

function snap(): void {
  if (!view) return;
  view.effects.clear();
  for (const a of view.actors) a.snap(bySlot(range.world, a.slot)!);
}

export async function open(
  box: HTMLElement,
  id: string,
  progress: (part: number) => void,
): Promise<void> {
  el = box;
  if (!renderer) {
    renderer = await createRenderer();
    new ResizeObserver(fit).observe(el);
  }
  const canvas = renderer.getCanvasTarget().domElement as HTMLCanvasElement;
  if (canvas.parentNode !== el) el.prepend(canvas);
  const i = machineIndex(id);
  const list = crew([i, i]);
  let done = 0;
  const step = (): void => progress(++done / (list.length + 2));
  await quarry(STAGES[LANE.stage]!);
  step();
  for (const one of list) {
    await foundry.make(one);
    step();
  }
  view?.dispose();
  view = null;
  const { scene } = range;
  range = new Range(id);
  fit();
  const next = new BattleView(
    renderer,
    range.world,
    [{ slot: 0, target: renderer.getCanvasTarget() }],
    matchMedia("(max-width: 820px)").matches ? "low" : "mid",
  );
  if (scene !== "hand") range.play(scene);
  next.tick();
  await next.rehearse();
  view = next;
  range.replay();
  snap();
}

export function play(id: string): void {
  range.play(id);
  if (id !== "hand") snap();
}

export function tick(): void {
  if (!polled) devices.poll(performance.now());
  polled = true;
  if (range.tick(devices.read(["keysA", "pad0"]))) snap();
  view?.staging.watch(range.world);
  view?.tick();
}

export function draw(between: number): void {
  devices.settle();
  polled = false;
  view?.frame(between, () => el.clientWidth / Math.max(1, el.clientHeight));
}

export const meter = (): [string, string, string][] => range.meter();
