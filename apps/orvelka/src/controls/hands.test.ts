import { afterEach, expect, it, vi } from "vite-plus/test";
import { keysAtHand } from "./hands.ts";

afterEach(() => vi.unstubAllGlobals());

const screen = (fingers: boolean): EventTarget => {
  const port = new EventTarget();
  vi.stubGlobal("matchMedia", () => ({ matches: fingers }));
  vi.stubGlobal("addEventListener", port.addEventListener.bind(port));
  return port;
};

it("指だけの機器では、キーが押されるかパッドがつながるまで待つ", async () => {
  for (const sign of ["keydown", "gamepadconnected"]) {
    const port = screen(true);
    let came = false;
    const hands = keysAtHand()!.then(() => (came = true));
    port.dispatchEvent(new Event("pointerdown"));
    await Promise.resolve();
    expect(came).toBe(false);
    port.dispatchEvent(new Event(sign));
    await hands;
    expect(came).toBe(true);
  }
});

it("マウスのある機器では待たない", () => {
  screen(false);
  expect(keysAtHand()).toBeUndefined();
});
