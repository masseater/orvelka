import type { TrainingOptions } from "./dummy.ts";
import type { Kind } from "./form.ts";
import type { MatchConfig, Mode } from "./match.ts";
import type { SavedReplay } from "./save.ts";

export interface Turn {
  at: number;
  reset?: true;
  options?: TrainingOptions;
}

export interface LogEntry extends SavedReplay {
  mode: Kind | Mode | "drill" | "online";
  over: boolean;
  own: number[];
  levels: number[];
  pad: boolean;
  refresh: number;
  late: number;
  marks: number[];
  turns: Turn[];
  drill: string | undefined;
  course: MatchConfig["course"];
  online: { people: boolean[]; delay: number; auto: number[] } | null;
}

const NAME = "orvelka.log";
const SHELF = "matches";

const nameless = ({ names: _names, ...rest }: SavedReplay): Omit<SavedReplay, "names"> => rest;

const open = (past: readonly SavedReplay[]): Promise<IDBDatabase> => new Promise((ok, no) => {
  const asked = indexedDB.open(NAME, 1);
  asked.onupgradeneeded = () => {
    const shelf = asked.result.createObjectStore(SHELF, { keyPath: "at" });
    for (const r of past) shelf.put(nameless(r));
  };
  asked.onsuccess = () => {
    asked.result.onversionchange = () => asked.result.close();
    ok(asked.result);
  };
  asked.onerror = () => no(asked.error);
});

export class Logbook {
  count = 0;
  blocked = false;
  private book: Promise<IDBDatabase> | null = null;

  constructor(private readonly past: readonly SavedReplay[]) {
    void this.change(() => undefined);
  }

  private async ask<T>(mode: IDBTransactionMode, act: (shelf: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const book = await (this.book ??= open(this.past));
    return new Promise((ok, no) => {
      const t = book.transaction(SHELF, mode);
      const got = act(t.objectStore(SHELF));
      t.commit();
      t.oncomplete = () => ok(got.result);
      t.onabort = () => no(t.error);
    });
  }

  private async change(act: (shelf: IDBObjectStore) => void): Promise<void> {
    try {
      this.count = await this.ask("readwrite", (shelf) => {
        act(shelf);
        return shelf.count();
      });
      this.blocked = false;
    } catch (e) {
      console.warn(e);
      this.book = null;
      this.blocked = true;
    }
  }

  write(e: LogEntry): Promise<void> {
    return this.change((shelf) => shelf.put(nameless(e)));
  }

  burn(): Promise<void> {
    return this.change((shelf) => shelf.clear());
  }

  pages(): Promise<SavedReplay[]> {
    return this.ask("readonly", (shelf) => shelf.getAll());
  }
}
