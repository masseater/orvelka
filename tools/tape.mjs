export const steady = () => {
  let s = 0x2f6e2b1;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const taped = (frames) => {
  window.AudioContext = class extends OfflineAudioContext {
    constructor() {
      super(2, Math.ceil((frames / 60) * 48000), 48000);
      window.tape = this;
    }
    get state() { return "running"; }
    resume() { return window.rolling ? super.resume() : Promise.resolve(); }
  };
};

export const glowing = () => {
  const part = (v) => Math.min(1, Math.max(0, v));
  window.heatOf = (f, ST, left) => {
    if (f.act?.glide) return 1;
    if (f.mPhase === 0 && f.mk) return 1;
    const flare = part(1 - (f.sf - 3) / 13);
    const heat = {
      [ST.rise]: 1, [ST.fall]: 0.25, [ST.dash]: 0.6 + flare * 0.4, [ST.morph]: 0.68 + flare * 0.32, [ST.dashEnd]: 0.45, [ST.step]: 0.55 + part(left / 4) * 0.45, [ST.stepEnd]: 0.45,
      [ST.land]: f.sf < 3 ? 0.5 : 0, [ST.act]: f.grounded ? 0 : 0.5, [ST.guard]: f.grounded ? 0 : 0.5,
    }[f.st] ?? 0;
    return f.burstLeft > 0 ? Math.max(heat, 0.7) : heat;
  };
};
