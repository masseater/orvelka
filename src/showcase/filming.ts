import { handOver } from "#/host.ts";
import type { StudioStage } from "./stage.ts";

const FORBIDDEN = /[\\/:*?"<>|\s]+/g;

const EDGE = 14;

const TOLD = {
  kept: "まだ保存していない",
  shut: "この画面では保存できない。パソコンのブラウザで開く",
  mute: "このブラウザでは動画を作れない。新しい Chrome か Edge で開く",
  broken: "動画を作れなかった",
} as const;

export class Filming {
  private readonly box = document.createElement("dialog");
  private readonly done = document.createElement("output");
  private readonly bar = document.createElement("progress");
  private readonly acts = document.createElement("div");
  private readonly view: HTMLElement;
  private cut = new AbortController();

  constructor(view: HTMLElement) {
    this.view = view;
    this.box.className = "filming";
    this.box.setAttribute("aria-label", "動画を保存");
    this.box.append(this.done, this.bar, this.acts);
    this.box.addEventListener("keydown", (e) => e.stopPropagation());
    this.box.addEventListener("cancel", () => this.cut.abort());
    document.body.append(this.box);
  }

  async shoot(stage: StudioStage, ...names: readonly string[]): Promise<void> {
    if (this.box.open) return;
    this.cut = new AbortController();
    const { signal } = this.cut;
    this.tell(0);
    const { bottom } = this.view.getBoundingClientRect();
    this.box.style.bottom = `${Math.max(0, innerHeight - bottom) + EDGE}px`;
    this.box.showModal();
    try {
      const film = await stage.film({ signal, told: (k) => this.tell(k) });
      await this.save(film, `${names.join("_").replaceAll(FORBIDDEN, "_")}.mp4`);
    } catch (e) {
      const { name } = e as Error;
      if (name === "AbortError") {
        this.box.close();
        return;
      }
      console.error(e);
      this.say(name === "NotSupportedError" ? TOLD.mute : TOLD.broken, [
        "もう一度",
        () => {
          this.box.close();
          void this.shoot(stage, ...names);
        },
      ]);
    }
  }

  private async save(film: Blob, name: string): Promise<void> {
    this.acts.replaceChildren();
    const end = await handOver(film, name);
    if (end === "saved") this.box.close();
    else this.say(TOLD[end], ["保存", () => void this.save(film, name)]);
  }

  private tell(k: number): void {
    this.box.classList.remove("ended");
    this.done.textContent = `${Math.floor(k * 100)}%`;
    this.bar.value = k;
    if (k === 0) this.offer(["中止", () => this.cut.abort()]);
  }

  private say(text: string, again: readonly [string, () => void]): void {
    this.box.classList.add("ended");
    this.done.textContent = text;
    this.offer(again, ["閉じる", () => this.box.close()]);
  }

  private offer(...acts: readonly (readonly [string, () => void])[]): void {
    this.acts.replaceChildren(
      ...acts.map(([name, act]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = name;
        b.onclick = act;
        return b;
      }),
    );
  }
}
