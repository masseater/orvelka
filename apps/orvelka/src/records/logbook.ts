import { packed, type Drawing, type PackedTable } from "#/frames/index.ts";
import type { SavedReplay } from "#/replay/index.ts";
import type { Kind, MatchConfig, Mode } from "#/sortie/index.ts";
import type { TrainingOptions } from "#/training/index.ts";
import { bound, type Series } from "./series.ts";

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
const DRAWN = 150;

const nameless = ({ names: _names, ...rest }: SavedReplay): Omit<SavedReplay, "names"> => rest;
const inOrder = (book: IDBDatabase): void =>
  void book.createObjectStore(SHELF, { keyPath: ["at", "from"] });

class Shelf {
  private readonly name: string;
  private readonly build: (book: IDBDatabase) => void;
  private book: Promise<IDBDatabase> | null = null;

  constructor(name: string, build: (book: IDBDatabase) => void) {
    this.name = name;
    this.build = build;
  }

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

  async ask<T>(
    mode: IDBTransactionMode,
    act: (shelf: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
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
  private latest = "";
  private readonly matches: Shelf;
  private readonly runs = new Shelf("orvelka.endless", inOrder);
  private readonly drawings = new Shelf("orvelka.frames", inOrder);

  constructor(past: readonly SavedReplay[]) {
    this.matches = new Shelf("orvelka.log", (book) => {
      const shelf = book.createObjectStore(SHELF, { keyPath: "at" });
      for (const r of past) shelf.put(nameless(r));
    });
    void this.change(() => undefined);
    void this.attempt(() =>
      this.runs.ask("readonly", (shelf) => {
        const asked = shelf.openCursor(null, "prev");
        asked.onsuccess = () => {
          const last = asked.result;
          if (!last) return;
          const { at, from, bouts } = last.value as Series;
          this.endless += from + bouts.length;
          last.continue([at]);
        };
        return asked;
      }),
    );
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
      for (const s of [this.matches, this.runs, this.drawings]) s.forget();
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

  async add(run: Series): Promise<void> {
    const key = `${run.at} ${run.from}`;
    if (
      !(await this.attempt(() => this.runs.ask("readwrite", (shelf) => shelf.put(run)))) ||
      key === this.latest
    )
      return;
    this.latest = key;
    this.endless += run.bouts.length;
  }

  async draw(d: Drawing): Promise<void> {
    await this.attempt(async () => {
      await this.drawings.ask("readwrite", (shelf) => shelf.put(d));
      const old = (await this.drawings.ask("readonly", (shelf) => shelf.getAllKeys())).at(
        -DRAWN - 1,
      );
      if (old)
        await this.drawings.ask("readwrite", (shelf) => shelf.delete(IDBKeyRange.upperBound(old)));
    });
  }

  async burn(): Promise<void> {
    await this.change((shelf) => shelf.clear());
    for (const s of [this.runs, this.drawings])
      await this.attempt(() => s.ask("readwrite", (shelf) => shelf.clear()));
    this.endless = 0;
  }

  async pages(): Promise<(SavedReplay | Series | Drawing<PackedTable>)[]> {
    const read = <T>(shelf: Shelf): Promise<T[]> =>
      shelf.ask("readonly", (s) => s.getAll() as IDBRequest<T[]>);
    const [own, runs, drawings] = await Promise.all([
      read<SavedReplay>(this.matches),
      read<Series>(this.runs),
      read<Drawing>(this.drawings),
    ]);
    return [...own, ...bound(runs), ...(await Promise.all(drawings.map(packed)))];
  }
}
