import type { WebGPURenderer } from "three/webgpu";
import { FPS, assemble } from "#/film/index.ts";
import { Fit } from "#/frames/index.ts";
import type { SaveData } from "#/save/index.ts";
import { Showroom } from "#/shell/index.ts";
import { machineIndex } from "#/tuning/index.ts";

const HOME = 0;
const CATCH_UP = 4;

export class Porch {
  private readonly room: Showroom;
  private readonly canvas: HTMLCanvasElement;
  private clock = 0;

  private constructor(room: Showroom, canvas: HTMLCanvasElement) {
    this.room = room;
    this.canvas = canvas;
  }

  static async open(renderer: WebGPURenderer, save: SaveData, hero: string): Promise<Porch> {
    const machine = machineIndex(hero);
    await assemble([machine], HOME);
    const room = new Showroom(renderer, save, new Fit(0), HOME, document.createElement("div"));
    room.vantage = { shift: 0.27, rise: 0, near: 63 };
    room.show(machine);
    while (room.work) await room.work;
    while (!room.stocked) await new Promise((go) => setTimeout(go, 50));
    return new Porch(room, renderer.domElement);
  }

  tick(mute: boolean): void {
    if (++this.clock % CATCH_UP && mute) return;
    this.room.frame((this.clock * 1000) / FPS);
  }

  paint(pen: CanvasRenderingContext2D, wide: number, tall: number): void {
    pen.drawImage(this.canvas, 0, 0, wide, tall);
  }

  close(): void {
    this.room.dispose();
  }
}
