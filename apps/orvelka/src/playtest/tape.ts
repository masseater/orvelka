import type { Fighter, ST } from "#/sim/index.ts";

declare global {
  interface Window {
    tape: OfflineAudioContext;
    rolling: boolean;
    heatOf: (f: Fighter, states: typeof ST, left: number) => number;
  }
}

export const steady = (): void => {
  let s = 0x2f6e2b1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const taped = (frames: number): void => {
  class Taped extends OfflineAudioContext {
    constructor() {
      super(2, Math.ceil((frames / 60) * 48000), 48000);
      window.tape = this;
    }

    override get state(): AudioContextState {
      return "running";
    }

    override resume(): Promise<void> {
      return window.rolling ? super.resume() : Promise.resolve();
    }
  }
  window.AudioContext = Taped as unknown as typeof AudioContext;
};

export const glowing = (): void => {
  const part = (v: number): number => Math.min(1, Math.max(0, v));
  window.heatOf = (f, states, left) => {
    if (f.action?.glide) return 1;
    if (f.meleePhase === 0 && f.meleeKey) return 1;
    const flare = part(1 - (f.stateFrame - 3) / 13);
    const heats: Record<number, number> = {
      [states.rise]: 1,
      [states.fall]: 0.25,
      [states.dash]: 0.6 + flare * 0.4,
      [states.morph]: 0.68 + flare * 0.32,
      [states.dashEnd]: 0.45,
      [states.step]: 0.55 + part(left / 4) * 0.45,
      [states.stepEnd]: 0.45,
      [states.land]: f.stateFrame < 3 ? 0.5 : 0,
      [states.act]: f.grounded ? 0 : 0.5,
      [states.guard]: f.grounded ? 0 : 0.5,
    };
    const heat = heats[f.state] ?? 0;
    return f.burstLeft > 0 ? Math.max(heat, 0.7) : heat;
  };
};
