interface Shelf {
  docs: { id: string; data(): unknown }[];
}
export interface Store {
  doc(path: string): {
    set(data: object): Promise<unknown>;
    update(data: object): Promise<unknown>;
    delete(): Promise<unknown>;
  };
  collection(path: string): {
    onSnapshot(told: (now: Shelf) => void, failed: (e: unknown) => void): () => void;
  };
}
interface Host<S> {
  use?: (name: string) => Promise<unknown>;
  hot?: {
    snapshot(f: () => object): void;
    ready?(f: (d: { state?: S }) => void): void;
    data?: { state?: S };
  };
}
const PATIENCE = 12000;

const hostOf = <S>(): Host<S> | undefined => (window as unknown as { claude?: Host<S> }).claude;

export function unpack(): void {
  if (!import.meta.env.PROD) return;
  const plain = globalThis.fetch;
  globalThis.fetch = async (from, how) => {
    const url = from instanceof Request ? from.url : String(from);
    if (!url.endsWith(".bin")) return plain(from, how);
    const packed = await plain(`${url}.txt`, how);
    return packed.ok
      ? new Response(Uint8Array.from(atob(await packed.text()), (c) => c.charCodeAt(0)))
      : packed;
  };
}

export class Keep<S extends object> {
  private readonly name: string;
  private readonly state: () => S;

  constructor(name: string, state: () => S) {
    this.name = name;
    this.state = state;
  }

  remember(): void {
    try {
      localStorage.setItem(this.name, JSON.stringify(this.state()));
    } catch {
      return;
    }
  }

  recall(): S | undefined {
    try {
      return (JSON.parse(localStorage.getItem(this.name) ?? "null") as S | null) ?? undefined;
    } catch {
      return undefined;
    }
  }

  boot(start: (had: S | undefined) => void): void {
    const hot = hostOf<S>()?.hot;
    const go = (d: { state?: S }): void => {
      hot?.snapshot(() => ({ state: this.state() }));
      start(d.state ?? this.recall());
    };
    if (hot?.ready) hot.ready(go);
    else go(hot?.data ?? {});
  }
}

export const storeOf = async (): Promise<Store | null> =>
  ((await Promise.race([
    hostOf()?.use?.("db"),
    new Promise((r) => setTimeout(() => r(null), PATIENCE)),
  ])) as Store | null | undefined) ?? null;

async function stored(data: { at: string }): Promise<boolean> {
  try {
    const db = await storeOf();
    if (!db) return false;
    await db.doc(`picks/${data.at.replaceAll(/[^0-9]/g, "")}`).set(data);
    return true;
  } catch {
    return false;
  }
}

export async function copyOut(text: string, said: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    said.textContent = "コピーした。チャットに貼れば、ゲームに入れる";
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    said.replaceChildren("この文字をチャットへ貼る", box);
    box.select();
  }
}

export async function settle(data: object, text: string, said: HTMLElement): Promise<void> {
  said.textContent = "保存している";
  if (await stored({ at: new Date().toISOString(), ...data }))
    said.textContent = "保存した。チャットで一言くれれば、すぐゲームに入れる";
  else await copyOut(text, said);
}
