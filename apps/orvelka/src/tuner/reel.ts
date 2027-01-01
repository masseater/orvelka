import { Sound } from "#/audio/index.ts";
import type { Booth } from "./booth.ts";
import { button } from "./dom.ts";

const PACES = [
  [1, "等速"],
  [0.5, "2分の1"],
  [0.2, "5分の1"],
] as const;

export class Reel {
  private readonly box: HTMLElement;
  private readonly booth: Booth;
  private readonly loud: boolean;
  private sound: Sound | null = null;

  constructor(box: HTMLElement, booth: Booth, loud: boolean) {
    this.box = box;
    this.booth = booth;
    this.loud = loud;
    this.paint();
  }

  hear(): void {
    const { sound, booth } = this;
    if (sound?.playing) booth.sing(sound);
  }

  private paint(): void {
    const { theatre } = this.booth;
    const act =
      (go: () => void): (() => void) =>
      () => {
        go();
        this.paint();
      };
    this.box.replaceChildren(
      button(
        theatre.still ? "動かす" : "止める",
        theatre.still,
        act(() => (theatre.still = !theatre.still)),
      ),
      button(
        "1コマ進める",
        null,
        act(() => theatre.nudge()),
      ),
      ...PACES.map(([pace, name], i) =>
        button(
          name,
          !theatre.still && theatre.pace === pace,
          act(() => Object.assign(theatre, { pace, still: false })),
          i ? "" : "apart",
        ),
      ),
      button(
        "横から見る",
        this.booth.beside,
        act(() => this.booth.look(!this.booth.beside)),
        "apart",
      ),
      ...(this.loud ? [button("音", this.sound?.playing ?? false, () => this.listen())] : []),
    );
  }

  private listen(): void {
    if (this.sound) this.sound.rest(this.sound.playing);
    else {
      this.sound = new Sound(false);
      this.sound.volume = { sfx: 0.8, music: 0 };
      this.sound.start();
    }
    setTimeout(() => this.paint(), 200);
  }
}
