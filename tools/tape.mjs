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
