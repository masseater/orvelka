const FINGERS = "(hover: none) and (pointer: coarse)";
const SIGNS = ["keydown", "gamepadconnected"];

export const keysAtHand = (): Promise<unknown> | undefined =>
  matchMedia(FINGERS).matches
    ? new Promise((go) => {
        for (const sign of SIGNS) addEventListener(sign, go, { once: true });
      })
    : undefined;
