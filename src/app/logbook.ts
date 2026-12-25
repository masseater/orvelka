import type { TrainingOptions } from "./dummy.ts";
import type { Kind } from "./form.ts";
import type { MatchConfig, Mode } from "./match.ts";
import type { SavedReplay } from "./save.ts";
import { type Series, bound } from "./series.ts";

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

const SHELF = "matches";

const nameless = ({ names: _names, ...rest }: SavedReplay): Omit<SavedReplay, "names"> => rest;

class Shelf {
  private book: Promise<IDBDatabase> | null = null;

  constructor(private readonly name: string, private readonly build: (book: IDBDatabase) => void) {}

  private open(): Promise<IDBDatabase> {
    return new Promise((ok, no) => {
      const asked = indexedDB.open(this.name, 1);
      asked.onupgradeneeded = () => this.build(asked.result);
      asked.onsuccess = () => {
        asked.result.onversionchange = () => asked.result.close();
        ok(asked.result);
      };
      asked.onerror = () => no(asked.error);
    });
  }

  async ask<T>(mode: IDBTransactionMode, act: (shelf: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const book = await (this.book ??= this.open());
    return new Promise((ok, no) => {
      const t = book.transaction(SHELF, mode);
      const got = act(t.objectStore(SHELF));
      if (mode === "readwrite") t.commit();
      t.oncomplete = () => ok(got.result);
      t.onabort = () => no(t.error);
    });
  }

  forget(): void {
    this.book = null;
  }
}

export class Logbook {
  blocked = false;
  endless = 0;
  private own = 0;
  private readonly matches: Shelf;
  private readonly runs = new Shelf("orvelka.endless", (book) => book.createObjectStore(SHELF, { keyPath: ["at", "from"] }));

  constructor(past: readonly SavedReplay[]) {
    this.matches = new Shelf("orvelka.log", (book) => {
      const shelf = book.createObjectStore(SHELF, { keyPath: "at" });
      for (const r of past) shelf.put(nameless(r));
    });
    void this.change(() => undefined);
    void this.attempt(() => this.runs.ask("readonly", (shelf) => {
      const asked = shelf.openCursor(null, "prev");
      asked.onsuccess = () => {
        const last = asked.result;
        if (!last) return;
        const { at, from, bouts } = last.value as Series;
        this.endless += from + bouts.length;
        last.continue([at]);
      };
      return asked;
    }));
  }

  get count(): number {
    return this.own + this.endless;
  }

  private async attempt(act: () => Promise<unknown>): Promise<boolean> {
    try {
      await act();
      this.blocked = false;
    } catch (e) {
      console.warn(e);
      for (const s of [this.matches, this.runs]) s.forget();
      this.blocked = true;
    }
    return !this.blocked;
  }

  private change(act: (shelf: IDBObjectStore) => void): Promise<boolean> {
    return this.attempt(async () => {
      this.own = await this.matches.ask("readwrite", (shelf) => {
        act(shelf);
        return shelf.count();
      });
    });
  }

  write(e: LogEntry): Promise<boolean> {
    return this.change((shelf) => shelf.put(nameless(e)));
  }

  async add(run: Series): Promise<boolean> {
    const written = await this.attempt(() => this.runs.ask("readwrite", (shelf) => shelf.put(run)));
    if (written) this.endless += run.bouts.length;
    return written;
  }

  async burn(): Promise<void> {
    await this.change((shelf) => shelf.clear());
    await this.attempt(() => this.runs.ask("readwrite", (shelf) => shelf.clear()));
    this.endless = 0;
  }

  async pages(): Promise<(SavedReplay | Series)[]> {
    const read = <T>(shelf: Shelf): Promise<T[]> => shelf.ask("readonly", (s) => s.getAll() as IDBRequest<T[]>);
    const [own, runs] = await Promise.all([read<SavedReplay>(this.matches), read<Series>(this.runs)]);
    return [...own, ...bound(runs)];
  }
}
