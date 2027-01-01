import type { Mesh } from "three/webgpu";
import { MAT, type Palette } from "#/mech/index.ts";
import { surfaceAt, type World } from "#/sim/index.ts";
import { LOOKS, letters, type Arena, type Letter, type Spot } from "#/stage/index.ts";

export type Outcome = "win" | "lose" | "draw";

const WORDS: Record<Outcome, { text: string; tall: number; face: number }> = {
  win: { text: "WIN", tall: 23, face: 0xe79a08 },
  lose: { text: "LOSE", tall: 16.5, face: 0xa8264a },
  draw: { text: "DRAW", tall: 14.6, face: 0xe9dfca },
};
const BACK = 36;
const [FIRST, NEXT] = [34, 9];
const SEEN = 26;
const BOUNCE = 9;
const SUNK = 0.5;

export const descent = (s: number): number => (s > 0 ? 1.5 * s + 0.03 * s * s : 0);

interface Stone {
  mesh: Mesh;
  item: Letter;
  sole: number;
  floor: number;
  x: number;
  z: number;
}

interface Word {
  width: number;
  stones: Stone[];
}

function cut(arena: Arena, { stage }: World, kind: Outcome): Word {
  const { text, tall, face } = WORDS[kind];
  const palette: Palette = {
    ...LOOKS[stage.id]!.palette,
    [MAT.trim]: { color: face, rough: 0.62, metal: 0.05 },
    [MAT.frame]: { color: 0x2f2226, rough: 0.7, metal: 0.3 },
  };
  const { list, width } = letters(text, palette, {
    tall,
    deep: tall * 0.16,
    face: MAT.trim,
    side: MAT.frame,
    back: MAT.frame,
  });
  const stones = list.map((item) => {
    const mesh = arena.stand(item.geometry);
    mesh.visible = false;
    item.geometry.computeBoundingBox();
    return { mesh, item, sole: item.geometry.boundingBox!.min.y, floor: 0, x: 0, z: 0 };
  });
  return { width, stones };
}

export class Verdict {
  private readonly world: World;
  private readonly words: Record<Outcome, Word>;

  constructor(arena: Arena, world: World) {
    this.world = world;
    this.words = {
      win: cut(arena, world, "win"),
      lose: cut(arena, world, "lose"),
      draw: cut(arena, world, "draw"),
    };
  }

  start(kind: Outcome, c: Spot, edge: number): { x: number; z: number } {
    return this.at(c, edge - this.words[kind].width);
  }

  lay(kind: Outcome, c: Spot, edge: number): void {
    const { width, stones } = this.words[kind];
    for (const stone of stones) {
      const { mesh, item, sole } = stone;
      const x = item.x - width + edge;
      const [from, mid] = [this.at(c, x), this.at(c, x + item.width / 2)];
      mesh.position.set(from.x, 0, from.z);
      mesh.rotation.y = c.yaw;
      const floor = surfaceAt(this.world.stage, mid.x, mid.z) - sole - SUNK;
      Object.assign(stone, mid, { floor });
    }
  }

  fall(kinds: Iterable<Outcome>, u: number): { x: number; y: number; z: number }[] {
    const thuds: { x: number; y: number; z: number }[] = [];
    for (const kind of kinds)
      this.words[kind].stones.forEach(({ mesh, floor, x, z }, n) => {
        const s = FIRST + n * NEXT - u;
        const jolt = s > 0 || s <= -BOUNCE ? 0 : 1 + s / BOUNCE;
        mesh.visible = s < SEEN;
        mesh.position.y =
          floor + descent(s) * 1.6 + Math.abs(Math.sin((-s / BOUNCE) * Math.PI)) * 0.9 * jolt;
        mesh.rotation.z = Math.sin(s * 0.9) * 0.012 * jolt;
        if (s === 0) thuds.push({ x, y: floor, z });
      });
    return thuds;
  }

  dispose(): void {
    for (const { stones } of Object.values(this.words))
      for (const { item } of stones) item.geometry.dispose();
  }

  private at(c: Spot, x: number): { x: number; z: number } {
    const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    return { x: c.x + k * x - s * BACK, z: c.z - s * x - k * BACK };
  }
}
