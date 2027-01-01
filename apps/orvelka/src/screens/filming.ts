import { editionPage } from "#/online/index.ts";
import { ROOM_REV, type SavedReplay } from "#/replay/index.ts";
import type { Settings } from "#/save/index.ts";

export interface Request {
  replay: SavedReplay;
  seat: number | null;
  settings: Settings;
}

export interface Order extends Request {
  drawn: (part: number) => void;
  finished: (film: Blob) => void;
  failed: (why: unknown) => void;
}

export type Studio = HTMLIFrameElement & { order: Order };

export class EditionGone extends Error {}

export class Filming {
  private readonly beside: Element;
  private readonly q: URLSearchParams;
  part = 0;
  private studio: HTMLIFrameElement | null = null;
  private since = 0;
  private close: (film: Blob | null) => void = () => undefined;

  constructor(beside: Element, q: URLSearchParams) {
    this.beside = beside;
    this.q = q;
  }

  readonly able = "VideoEncoder" in globalThis && "suspend" in OfflineAudioContext.prototype;

  get busy(): boolean {
    return this.studio !== null;
  }

  get left(): number {
    const spent = (performance.now() - this.since) / 1000;
    return this.part && spent > 1 ? (spent * (1 - this.part)) / this.part : Infinity;
  }

  start(request: Request): Promise<Blob | null> {
    const studio = document.createElement("iframe");
    studio.className = "studio";
    studio.tabIndex = -1;
    studio.ariaHidden = "true";
    studio.src = `${editionPage(ROOM_REV).href}?film=replay${this.q.has("gl") ? "&gl" : ""}`;
    this.part = 0;
    this.studio = studio;
    return new Promise<Blob | null>((done, fail) => {
      this.close = done;
      const order: Order = {
        ...request,
        drawn: (part) => {
          if (!this.part) this.since = performance.now();
          this.part = part;
        },
        finished: (film) => done(new Blob([film], { type: film.type })),
        failed: fail,
      };
      const gone = (): void => fail(new EditionGone(studio.src));
      studio.addEventListener(
        "load",
        () => studio.contentDocument?.querySelector("#stage") ?? gone(),
      );
      studio.addEventListener("error", gone);
      this.beside.after(Object.assign(studio, { order }));
    }).finally(() => {
      studio.remove();
      this.studio = null;
    });
  }

  stop(): void {
    this.close(null);
  }
}
