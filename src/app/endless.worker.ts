import { playMatch } from "../ai/league.ts";
import type { Pairing, Verdict } from "./endless.ts";

self.onmessage = ({ data: { setup, levels } }: MessageEvent<Pairing>) => {
  const { frames, winner } = playMatch(setup, levels);
  self.postMessage([frames, winner] satisfies Verdict);
};
