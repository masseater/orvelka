import { Matrix4, Scene, Vector3, type WebGPURenderer } from "three/webgpu";
import { mechOf, refine } from "#/mech/index.ts";
import { outlineOf, turnLetters, type Actor } from "#/motion/index.ts";
import { Marks, createCutout, type Cutout } from "#/render/index.ts";
import { createRenderer, release } from "#/stage/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { expose, print, spread, trim, whet, type Plate } from "./darkroom.ts";
import { light } from "./lights.ts";
import { posed, stanceOf, type Stance } from "./stances.ts";
import { Viewfinder, type Box, type Crop } from "./viewfinder.ts";
import { vista } from "./vista.ts";

const RAD = Math.PI / 180;
const FINEST = 2;
const LOOK = { turn: 34, tilt: -9, away: 3.3, heat: 0.6, edge: 0x9db3d6, times: 16, whet: 0.35 };
const WHOLE = { wide: 1000, tall: 1200, margin: 12, bytes: 160_000 };
const BUST = {
  wide: 560,
  tall: 420,
  x: 0.55,
  y: 0.36,
  lowest: 0.46,
  above: 10,
  head: 150,
  shoulders: 460,
  bytes: 45_000,
};
const VIEW = { bytes: 100_000 };
export type Brow = readonly [x: number, y: number, tall: number];
const SHOULDERS = ["pauldronL", "pauldronR", "shoulderL", "shoulderR", "chest"];

function headOf({ rig: { mesh } }: Actor): { tall: number; high: number; yaw: number } {
  const { bones, rest } = mesh.joints;
  const i = bones.findIndex((b) => b.name === "head");
  const moved = new Matrix4().multiplyMatrices(bones[i]!.matrixWorld, rest[i]!);
  const way = new Vector3(0, 0, 1).transformDirection(moved);
  return {
    tall: new Vector3().setFromMatrixPosition(rest[i]!.clone().invert()).y,
    high: new Vector3().setFromMatrixPosition(bones[i]!.matrixWorld).y,
    yaw: Math.atan2(way.x, way.z),
  };
}

class Sitting {
  private readonly renderer: WebGPURenderer;
  private readonly scene = new Scene();
  private readonly finder = new Viewfinder();
  private readonly cutout: Cutout;
  private readonly glimmer: (i: number) => void;

  constructor(renderer: WebGPURenderer) {
    this.renderer = renderer;
    this.glimmer = light(renderer, this.scene);
    this.cutout = createCutout(renderer, this.scene, this.finder.camera);
  }

  async whole(machine: number, turned: boolean): Promise<{ plate: Plate; brow: Brow }> {
    const actor = await this.pose(machine, stanceOf(machine, false), turned);
    const outline = outlineOf(actor.rig);
    const [low, high] = outline.reduce(
      ([a, b], [, y]) => [Math.min(a, y), Math.max(b, y)],
      [Infinity, -Infinity],
    );
    this.aim(actor, (low + high) / 2);
    const { left, right, top, bottom } = this.finder.boxOf(outline);
    const head = this.finder.boxOf(outlineOf(actor.rig, (bone) => bone === "head"));
    const [across, down] = [right - left, bottom - top];
    const zoom = Math.min(WHOLE.wide / across, WHOLE.tall / down);
    const spare = 2 * WHOLE.margin;
    const crop = {
      wide: Math.ceil(across * zoom + 2 * spare),
      tall: Math.ceil(down * zoom + 2 * spare),
      zoom,
      left: left - spare / zoom,
      top: top - spare / zoom,
    };
    const plate = trim(await this.take(actor, crop), WHOLE.margin);
    const x = ((head.left + head.right) / 2 - crop.left) * zoom - plate.left;
    const y = ((head.top + head.bottom) / 2 - crop.top) * zoom - plate.top;
    const tall = (head.bottom - head.top) * zoom;
    return { plate, brow: [x / plate.wide, y / plate.tall, tall / plate.tall] };
  }

  async bust(machine: number): Promise<Plate> {
    const actor = await this.pose(machine, stanceOf(machine, true));
    this.aim(actor, headOf(actor).high);
    const seen = (names: readonly string[]): Box =>
      this.finder.boxOf(outlineOf(actor.rig, (bone) => names.includes(bone)));
    const worn: string[] = [];
    actor.rig.bones["head"]!.traverse((b) => worn.push(b.name));
    const [head, crown, body] = [seen(["head"]), seen(worn), seen(SHOULDERS)];
    const zoom = Math.sqrt(
      (BUST.head / (head.bottom - head.top)) * (BUST.shoulders / (body.right - body.left)),
    );
    const { wide, tall } = BUST;
    const face = (head.top + head.bottom) / 2;
    const room = ((face - crown.top) * zoom + BUST.above) / tall;
    const down = Math.min(BUST.lowest, Math.max(BUST.y, room));
    return this.take(actor, {
      wide,
      tall,
      zoom,
      left: (head.left + head.right) / 2 - (wide * BUST.x) / zoom,
      top: face - (tall * down) / zoom,
    });
  }

  private async pose(machine: number, stance: Stance, turned = false): Promise<Actor> {
    const { id } = MACHINES[machine]!;
    await refine(id);
    const { sheet } = mechOf(id);
    if (sheet) turnLetters(sheet, turned);
    const actor = posed(machine, stance);
    const { mesh, uniforms, sight, code } = actor.rig;
    sight.pin(FINEST);
    code.value = Marks.code(0);
    uniforms.dust.value = uniforms.burst.value = uniforms.flash.value = 0;
    uniforms.heat.value = LOOK.heat;
    uniforms.side.value.set(LOOK.edge);
    mesh.position.set(0, 0, 0);
    mesh.rotation.y += LOOK.turn * RAD - headOf(actor).yaw;
    mesh.freeze();
    return actor;
  }

  private aim(actor: Actor, level: number): void {
    const away = headOf(actor).tall * LOOK.away;
    this.finder.stand(new Vector3(0, level, 0), away, LOOK.tilt * RAD);
  }

  private async take({ rig: { mesh } }: Actor, crop: Crop): Promise<Plate> {
    this.scene.add(mesh);
    const plate = await expose(this.renderer, crop.wide, crop.tall, LOOK.times, (i) => {
      this.finder.crop(crop, spread(i, 2) - 0.5, spread(i, 3) - 0.5);
      this.glimmer(i);
      this.cutout.render();
    });
    this.scene.remove(mesh);
    release(mesh, () => true);
    return whet(plate, LOOK.whet);
  }
}

export async function portrait(): Promise<void> {
  const renderer = await createRenderer();
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.frameAutoUpdate = false;
  const sitting = new Sitting(renderer);
  window.benchPicture = async (name) => {
    const stage = STAGES.findIndex((_, i) => name === `stage${i}`);
    if (stage >= 0) return { file: await print(await vista(renderer, stage), VIEW.bytes) };
    const [id, how] = name.split(".");
    const machine = MACHINES.findIndex((m) => m.id === id);
    if (how === "bust") return { file: await print(await sitting.bust(machine), BUST.bytes) };
    const { plate, brow } = await sitting.whole(machine, how === "turned");
    return { file: await print(plate, WHOLE.bytes), brow };
  };
}
