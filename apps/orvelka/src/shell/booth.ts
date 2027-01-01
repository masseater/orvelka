import { esc } from "#/html.ts";
import "./booth.css";

export interface Lever {
  id: string;
  key: string;
  text: string;
  value?: string;
  act: () => void;
}

const LINGER = 3200;

export class Booth {
  private readonly el = document.createElement("nav");
  private readonly tally = document.createElement("output");
  private readonly bar = document.createElement("div");
  private levers: readonly Lever[] = [];
  private drawn = "";
  private until = 0;
  private stirred = false;

  constructor(after: Element) {
    this.el.className = "booth lean";
    this.el.append(this.tally, this.bar);
    after.after(this.el);
    const stir = (e: PointerEvent): void => {
      if (e.type === "pointerdown" || e.movementX || e.movementY) this.wake();
    };
    addEventListener("pointermove", stir);
    addEventListener("pointerdown", stir);
    this.el.addEventListener("click", (e) => {
      const id = (e.target as Element).closest<HTMLElement>("[data-id]")?.dataset["id"];
      this.levers.find((l) => l.id === id)?.act();
    });
  }

  wake(): void {
    this.stirred = true;
  }

  get open(): boolean {
    return this.el.classList.contains("open");
  }

  show(levers: readonly Lever[], now: number, stirred: boolean, tally = ""): void {
    this.levers = levers;
    if (stirred || this.stirred) this.until = now + LINGER;
    this.stirred = false;
    this.el.classList.toggle("open", now < this.until);
    this.el.classList.toggle("tallied", !!tally);
    if (this.tally.textContent !== tally) this.tally.innerHTML = tally && `<b>${esc(tally)}</b>`;
    const html = levers
      .map(
        ({ id, key, text, value }) =>
          `<span data-id="${id}"><kbd><b>${esc(key)}</b></kbd><b>${esc(text)}</b>${value ? `<b class="now">${esc(value)}</b>` : ""}</span>`,
      )
      .join("");
    if (html === this.drawn) return;
    this.drawn = html;
    this.bar.innerHTML = html;
  }

  close(): void {
    if (this.levers.length) this.show([], 0, false);
    this.until = 0;
  }
}
