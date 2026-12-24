export class Track {
  private values = new Int32Array(2048).fill(-1);
  end = 0;

  at(frame: number): number {
    return this.values[frame] ?? -1;
  }

  put(frame: number, word: number): void {
    if (frame >= this.values.length) {
      const longer = new Int32Array(Math.max(this.values.length * 2, frame + 1)).fill(-1);
      longer.set(this.values);
      this.values = longer;
    }
    this.values[frame] = word;
    if (frame >= this.end) this.end = frame + 1;
  }

  filledUntil(from: number): number {
    let f = from;
    while (f < this.end && this.values[f]! >= 0) f++;
    return f;
  }

  nextFilled(from: number): number {
    let f = from;
    while (f < this.end && this.values[f]! < 0) f++;
    return f;
  }

  clearFrom(frame: number): void {
    if (frame >= this.end) return;
    this.values.fill(-1, frame, this.end);
    this.end = frame;
  }
}
