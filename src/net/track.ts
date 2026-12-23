export class Track {
  private words = new Int32Array(2048).fill(-1);
  end = 0;

  at(frame: number): number {
    return this.words[frame] ?? -1;
  }

  put(frame: number, word: number): void {
    if (frame >= this.words.length) {
      const longer = new Int32Array(Math.max(this.words.length * 2, frame + 1)).fill(-1);
      longer.set(this.words);
      this.words = longer;
    }
    this.words[frame] = word;
    if (frame >= this.end) this.end = frame + 1;
  }

  gap(from: number): number {
    let f = from;
    while (f < this.end && this.words[f]! >= 0) f++;
    return f;
  }

  next(from: number): number {
    let f = from;
    while (f < this.end && this.words[f]! < 0) f++;
    return f;
  }

  before(frame: number): number {
    let f = Math.min(frame, this.end) - 1;
    while (f >= 0 && this.words[f]! < 0) f--;
    return f;
  }

  cut(frame: number): void {
    if (frame >= this.end) return;
    this.words.fill(-1, frame, this.end);
    this.end = frame;
  }
}
