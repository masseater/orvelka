import { Vector3 } from "three/webgpu";
import { Staging } from "#/camera/index.ts";
import { TALL, WIDE } from "#/film/index.ts";
import { MAT } from "#/mech/index.ts";
import type { Match } from "#/match/index.ts";
import { hoist, spanOf } from "#/stage/index.ts";

const PLATE = { deep: 1.8, face: MAT.trim, side: MAT.frame, back: MAT.frame };
const FRAME = { tall: 0.44, left: 0.03, middle: 0.4, back: 26, at: 90 } as const;

export function raise({ view, world }: Match, slot: number, word: string): void {
  const { arena } = view;
  const scout = new Staging(arena, world, [slot], { opening: "solo", ends: false });
  for (let t = 0; t <= FRAME.at; t++) scout.beat();
  const { eye, look, fov } = scout.take(0, 1, WIDE / TALL)!;
  const { x, y, z } = scout.world.fighters.find((f) => f.slot === slot)!;
  const ahead = new Vector3(look.x - eye.x, 0, look.z - eye.z).normalize();
  const away = new Vector3(x, y, z).sub(eye).dot(ahead) + FRAME.back;
  const high = 2 * away * Math.tan((fov * Math.PI) / 360);
  const tall = FRAME.tall * high;
  const across = (FRAME.left - 0.5) * high * (WIDE / TALL) + spanOf(word, tall) / 2;
  const rise = (look.y - eye.y) / Math.hypot(look.x - eye.x, look.z - eye.z);
  hoist(arena, world.stage, {
    word,
    plate: { ...PLATE, tall },
    mount: "legs",
    at: [
      eye.x + ahead.x * away - ahead.z * across,
      eye.y + rise * away + (0.5 - FRAME.middle) * high - tall / 2,
      eye.z + ahead.z * away + ahead.x * across,
    ],
    yaw: Math.atan2(-ahead.x, -ahead.z),
  });
}
