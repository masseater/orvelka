import { OrthographicCamera, Vector3, type WebGPURenderer } from "three/webgpu";
import { bytesOf } from "#/base64.ts";
import { loadTypeface } from "#/lettering/index.ts";
import { mechOf, refine } from "#/mech/index.ts";
import { createRig, outlineOf, turnLetters, type MechRig } from "#/motion/index.ts";
import { Marks } from "#/render/index.ts";
import { createRenderer, release } from "#/stage/index.ts";
import { canvasOf, encodeWebp, expose, spread, whet } from "./darkroom.ts";
import { openBooth, type Booth } from "./lights.ts";
import { guideLines, layoutViews, type Bounds, type SheetSize } from "./views-layout.ts";

export interface SheetItem {
  label: string;
  file: string;
}

const SHEET: SheetSize = {
  wide: 1920,
  tall: 1080,
  padX: 96,
  padY: 72,
  minGap: 64,
  maxGap: 220,
};
const MERGE = {
  cols: 3,
  cellW: 960,
  cellH: 540,
  pad: 12,
  font: '700 20px "Orvelka", sans-serif',
  ink: "#2a2623",
  rule: "rgba(145, 140, 132, 0.34)",
  quality: 0.92,
};
const PAPER = "#f4f3ef";
const LINE_SOLID = "rgba(115, 109, 100, 0.5)";
const LINE_DASHED = "rgba(115, 109, 100, 0.38)";
const HIDDEN = new Set(["blade", "long", "coil1", "coil2", "coil3"]);
const MARGIN = 28;
const SAMPLES = 8;
const WHET = 0.35;
const FINEST = 2;
const QUALITY = 0.94;

function boundsOf(points: readonly (readonly [number, number, number])[]): Bounds {
  const b: Bounds = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity,
  };
  for (const [x, y, z] of points) {
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    if (z < b.minZ) b.minZ = z;
    if (z > b.maxZ) b.maxZ = z;
  }
  return b;
}

function boneY(rig: MechRig, name: string): number {
  const bone = rig.bones[name];
  if (!bone) return NaN;
  return new Vector3().setFromMatrixPosition(bone.matrixWorld).y;
}

function headTop(rig: MechRig): number {
  const pts = outlineOf(rig, (name) => name === "head");
  if (!pts.length) return NaN;
  return pts.reduce((top, [, y]) => Math.max(top, y), -Infinity);
}

class Turntable {
  private readonly renderer: WebGPURenderer;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 160);
  private readonly booth: Booth;

  constructor(renderer: WebGPURenderer) {
    this.renderer = renderer;
    this.booth = openBooth(renderer, this.camera);
  }

  async render(id: string): Promise<OffscreenCanvas> {
    await refine(id);
    const model = mechOf(id);
    if (model.sheet) turnLetters(model.sheet, false);
    const rig = createRig(model);
    rig.sight.pin(FINEST);
    rig.code.value = Marks.code(0);
    rig.uniforms.dust.value = rig.uniforms.burst.value = rig.uniforms.flash.value = 0;
    rig.uniforms.heat.value = 0.6;
    rig.uniforms.side.value.set(0x9db3d6);
    for (const name of HIDDEN) rig.bones[name]?.scale.setScalar(0.0001);
    rig.mesh.position.set(0, 0, 0);
    rig.mesh.rotation.set(0, 0, 0);
    rig.mesh.freeze();

    const bounds = boundsOf(outlineOf(rig, (name) => !HIDDEN.has(name)));
    const layout = layoutViews(bounds, SHEET);
    const midY = (bounds.minY + bounds.maxY) / 2;
    const reach = Math.max(
      40,
      bounds.maxX - bounds.minX,
      bounds.maxY - bounds.minY,
      bounds.maxZ - bounds.minZ,
    );
    const away = reach + 24;
    this.camera.near = 1;
    this.camera.far = away + reach + 24;

    const sheet = new OffscreenCanvas(SHEET.wide, SHEET.tall);
    const ctx = sheet.getContext("2d")!;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, SHEET.wide, SHEET.tall);
    ctx.lineWidth = 1;
    for (const line of guideLines(
      [
        bounds.minY,
        bounds.maxY,
        headTop(rig),
        boneY(rig, "shoulderL"),
        boneY(rig, "pelvis"),
        boneY(rig, "kneeL"),
      ],
      [boneY(rig, "head"), boneY(rig, "elbowL"), boneY(rig, "ankleL")],
      layout.yPx,
    )) {
      const y = Math.floor(line.y) + 0.5;
      ctx.strokeStyle = line.dashed ? LINE_DASHED : LINE_SOLID;
      ctx.setLineDash(line.dashed ? [6, 6] : []);
      ctx.beginPath();
      ctx.moveTo(layout.guideLeft, y);
      ctx.lineTo(layout.guideRight, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    this.booth.scene.add(rig.mesh);
    for (const slot of layout.slots) {
      rig.mesh.rotation.y = slot.angle;
      rig.mesh.freeze();
      const cropW = Math.ceil(slot.w + 2 * MARGIN);
      const cropH = Math.ceil(slot.h + 2 * MARGIN);
      const halfW = cropW / (2 * layout.zoom);
      const halfH = cropH / (2 * layout.zoom);
      const drawX = Math.round(slot.x - MARGIN);
      const drawY = Math.round(slot.y - MARGIN);
      const plate = await expose(this.renderer, cropW, cropH, SAMPLES, (i) => {
        const jx = (spread(i, 2) - 0.5) / layout.zoom;
        const jy = (spread(i, 3) - 0.5) / layout.zoom;
        this.camera.left = -halfW + jx;
        this.camera.right = halfW + jx;
        this.camera.top = halfH + jy;
        this.camera.bottom = -halfH + jy;
        this.camera.position.set(slot.centerX, midY, away);
        this.camera.lookAt(slot.centerX, midY, 0);
        this.camera.updateProjectionMatrix();
        this.camera.updateMatrixWorld(true);
        this.booth.glimmer(i);
        this.booth.cutout.render();
      });
      ctx.drawImage(canvasOf(whet(plate, WHET)), drawX, drawY);
    }
    this.booth.scene.remove(rig.mesh);
    release(rig.mesh, () => true);
    return sheet;
  }
}

async function mergeSheets(items: readonly SheetItem[]): Promise<string> {
  await loadTypeface();
  const rows = Math.ceil(items.length / MERGE.cols);
  const wide = MERGE.cols * MERGE.cellW;
  const tall = rows * MERGE.cellH;
  const board = new OffscreenCanvas(wide, tall);
  const ctx = board.getContext("2d")!;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, wide, tall);
  ctx.font = MERGE.font;
  ctx.textBaseline = "top";
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const col = i % MERGE.cols;
    const row = Math.floor(i / MERGE.cols);
    const x = col * MERGE.cellW;
    const y = row * MERGE.cellH;
    const copy = bytesOf(item.file);
    const bitmap = await createImageBitmap(new Blob([copy as BlobPart], { type: "image/webp" }));
    ctx.drawImage(bitmap, x, y, MERGE.cellW, MERGE.cellH);
    bitmap.close();
    ctx.fillStyle = MERGE.ink;
    ctx.fillText(item.label, x + MERGE.pad, y + MERGE.pad);
  }
  ctx.strokeStyle = MERGE.rule;
  ctx.lineWidth = 1;
  for (let col = 1; col < MERGE.cols; col++) {
    const x = col * MERGE.cellW + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, tall);
    ctx.stroke();
  }
  for (let row = 1; row < rows; row++) {
    const y = row * MERGE.cellH + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(wide, y);
    ctx.stroke();
  }
  return encodeWebp(board, MERGE.quality);
}

export async function views(q: URLSearchParams): Promise<void> {
  const renderer = await createRenderer();
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.frameAutoUpdate = false;
  const turntable = new Turntable(renderer);
  window.benchPicture = async (name) => ({
    file: await encodeWebp(await turntable.render(name), QUALITY),
  });
  window.benchMerge = mergeSheets;
  const preview = q.get("m");
  if (preview) {
    const rendered = await turntable.render(preview);
    const canvas = Object.assign(document.createElement("canvas"), {
      width: rendered.width,
      height: rendered.height,
    });
    canvas.style.cssText = "max-width:100vw;height:auto;display:block";
    canvas.getContext("2d")!.drawImage(rendered, 0, 0);
    document.body.append(canvas);
  }
}
