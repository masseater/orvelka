import type { WebGPURenderer } from "three/webgpu";
import type { Sound } from "#/audio/index.ts";
import { Devices } from "#/controls/index.ts";
import { assemble } from "#/film/index.ts";
import { Fit } from "#/frames/index.ts";
import { Match } from "#/match/index.ts";
import type { SaveData } from "#/save/index.ts";
import type { MatchConfig } from "#/sortie/index.ts";

export interface Crew {
  renderer: WebGPURenderer;
  sound: Sound;
  save: SaveData;
}

export interface Bout {
  match: Match;
  listen: () => void;
  leave: () => void;
}

export async function hold(
  { renderer, save, sound: speaker }: Crew,
  cfg: MatchConfig,
): Promise<Bout> {
  const { slots, stage } = cfg.setup;
  await assemble(
    slots.flatMap((s) => (s ? [s.machine] : [])),
    stage,
  );
  const home = renderer.getCanvasTarget();
  let open = false;
  const sound = {
    battle: (...a: Parameters<Sound["battle"]>) => open && speaker.battle(...a),
    stage: (...a: Parameters<Sound["stage"]>) => open && speaker.stage(...a),
  } as unknown as Sound;
  const match = new Match(
    renderer,
    cfg,
    new Devices(save.bindings, { listen: () => undefined, pads: () => [] }),
    sound,
    save,
    new Fit(0),
    document.createElement("div"),
  );
  await match.rehearse();
  Object.defineProperty(match.view.staging, "skippable", { value: false });
  return {
    match,
    listen: () => {
      open = true;
    },
    leave: () => {
      open = false;
      match.dispose();
      renderer.setCanvasTarget(home);
    },
  };
}
