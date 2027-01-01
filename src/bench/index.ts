import { arms } from "./arms.ts";
import { assets } from "./assets.ts";
import { board } from "./board.ts";
import { bouts } from "./bouts.ts";
import { card } from "./card.ts";
import { cue } from "./cue.ts";
import { duel } from "./duel.ts";
import { fall } from "./fall.ts";
import type { GridItem } from "./darkroom.ts";
import { weigh } from "./load.ts";
import { model } from "./model.ts";
import { plant } from "./plant.ts";
import { portrait, type Brow } from "./portrait.ts";
import { reel } from "./reel.ts";
import { scenes } from "./scenes.ts";
import { sight } from "./sight.ts";
import { stage } from "./stage.ts";
import { strip } from "./strip.ts";
import { type } from "./type.ts";
import { views } from "./views.ts";

declare global {
  interface Window {
    benchReady?: boolean | string;
    benchInfo?: unknown;
    benchViews?: number;
    benchView?: (i: number) => void;
    benchPicture?: (
      name: string,
    ) => Promise<{ file: string; brow?: Brow; items?: { id: string; file: string }[] }>;
    benchMerge?: (items: readonly GridItem[]) => Promise<string>;
    benchPngToWebp?: (file: string) => Promise<string>;
  }
}

const q = new URLSearchParams(location.search);
const mode = q.get("mode") ?? "views";
const run = async (): Promise<void> => {
  if (mode === "model") await model(q);
  if (mode === "stage") await stage(q);
  if (mode === "duel") await duel(q);
  if (mode === "type") await type();
  if (mode === "strip") await strip(q);
  if (mode === "reel") await reel(q);
  if (mode === "bouts") await bouts(q);
  if (mode === "card") await card(q);
  if (mode === "cue") await cue(q);
  if (mode === "arms") await arms(q);
  if (mode === "sight") await sight(q);
  if (mode === "board") await board(q);
  if (mode === "load") await weigh(q);
  if (mode === "plant") await plant(q);
  if (mode === "fall") await fall(q);
  if (mode === "portrait") await portrait();
  if (mode === "views") await views(q);
  if (mode === "scenes") await scenes(q);
  if (mode === "assets") await assets(q);
  window.benchReady = true;
};
run().catch((e: unknown) => {
  console.error(e);
  window.benchReady = String(e);
});
