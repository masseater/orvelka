import { describe, expect, it } from "vitest";
import { COURSES } from "../src/app/course.ts";
import { ACTIONS, DEVICES, defaultBindings } from "../src/app/devices.ts";
import { ANY, ROSTER, formOf, hand, sortie } from "../src/app/form.ts";
import { REV } from "../src/app/rev.ts";
import { KEPT, RECENT, type SaveData, type SavedReplay, type Shelf, SCALES, load, packWords, parse, replayOf, store, trim, unpackWords, wipe } from "../src/app/save.ts";

const KEY = "orvelka.save.v1";
class Drawer implements Shelf {
  box = new Map<string, string>([["other.app", "1"]]);
  constructor(private room = Infinity) {}
  getItem(k: string): string | null {
    return this.box.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (v.length > this.room) throw new Error("QuotaExceededError");
    this.box.set(k, v);
  }
  removeItem(k: string): void {
    this.box.delete(k);
  }
}
const from = (raw: unknown): SaveData => {
  const d = new Drawer();
  d.setItem(KEY, typeof raw === "string" ? raw : JSON.stringify(raw));
  return load(d);
};
const replay = (more: Partial<SavedReplay> = {}): SavedReplay => ({
  name: "2対2 塩の原", at: 1, setup: { stage: 0, seed: 7, slots: [{ machine: 0, burst: 0 }, { machine: 1, burst: 1 }, { machine: 2, burst: 0 }, { machine: 3, burst: 1 }] },
  words: packWords([[5, 5, 21], [5, 5, 5], [5, 5, 5], [5, 5, 5]]), frames: 3, hash: 9, winner: 0, seat: 0, rev: REV, kept: true, ...more,
});

describe("壊れたセーブ", () => {
  it("どの値が壊れていても、使える値に直して始められる", () => {
    const d = from({ settings: { quality: "ultra", scale: 0, shake: 9, sfx: "大", music: -3, alerts: 0, fps: null }, last: { me: 40, stage: 9, meBurst: 7, level: -4, foeA: 1.5, devA: 2, devB: 2 }, course: { shoal: 99, nowhere: 3 }, lessons: { dash: 1, land: "x" }, replays: [null, 3, { name: "x" }, replay()], training: { dummy: "play", stun: 3 } });
    expect(d.settings).toEqual({ quality: "mid", scale: 0.5, shake: 1, sfx: 0.8, music: 0, alerts: true, fps: false });
    expect(d.course).toEqual({ shoal: 5 });
    expect(d.lessons).toEqual({ dash: 1 });
    expect(d.replays).toHaveLength(1);
    expect(d.training).toMatchObject({ dummy: "stand", stun: true });
    const f = formOf(d.last);
    expect(f).toMatchObject({ me: 0, stage: 0, meBurst: 0, level: 2, foeA: 1 });
    expect(f.devA).not.toBe(f.devB);
  });

  it("文字化け、空、別の形でも始められる", () => {
    for (const raw of ["", "{", "null", "[]", "3", '"x"', '{"settings":[],"bindings":null,"replays":{}}']) expect(from(raw), raw).toEqual(parse(null));
    expect(load(null)).toEqual(parse(null));
  });

  it("でたらめに壊した2000通りを読んでも落ちず、もう一度読んでも同じ値になる", () => {
    let s = 11;
    const r = (n: number): number => ((s = Math.imul(s, 1103515245) + 12345) >>> 8) % n;
    const junk: unknown[] = [null, "", "x", -1, 0, 1e9, 0.5, true, [], {}, [null], "KeyJ", "b99", "Escape"];
    const spoil = (v: unknown): unknown => {
      if (r(14) === 0) return junk[r(junk.length)];
      if (Array.isArray(v)) return v.map(spoil);
      if (typeof v === "object" && v) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x)]));
      return v;
    };
    const base = { ...parse(null), course: { shoal: 2 }, lessons: { dash: 1 }, last: { ...formOf({}) }, replays: [replay(), replay({ kept: false })] };
    for (let i = 0; i < 2000; i++) {
      const d = parse(spoil(base));
      expect(parse(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(SCALES).toContain(d.settings.scale);
      for (const id of DEVICES) {
        const used = ACTIONS.map((a) => d.bindings[id][a]).filter(Boolean);
        expect(new Set(used).size, JSON.stringify(d.bindings[id])).toBe(used.length);
      }
      for (const q of d.replays) expect(unpackWords(q.words)).toHaveLength(4);
      for (const kind of ["tag", "solo", "pair", "training"] as const) {
        const c = sortie(kind, formOf(d.last), { seed: i });
        for (const x of c.setup.slots) if (x) expect(ROSTER).toContain(x.machine);
      }
    }
  });
});

describe("キーの配置の引き継ぎ", () => {
  it("綱が無かった頃の配置は、使っていたキーを動かさずに読む", () => {
    const old = defaultBindings();
    const { line: _, ...keys } = { ...old.keysA, shot: "Semicolon" };
    const d = from({ bindings: { keysA: keys } });
    expect(d.bindings.keysA.shot).toBe("Semicolon");
    expect(d.bindings.keysA.line).not.toBe("Semicolon");
    expect(d.bindings.keysB).toEqual(old.keysB);
  });

  it("Ctrl などの割り当てられないキーと、別の機器の番号は捨てる", () => {
    const d = from({ bindings: { keysA: { shot: "ControlLeft", jump: "b0" }, pad0: { shot: "KeyJ", up: "x1-" } } });
    expect(d.bindings.keysA.shot).toBe("KeyJ");
    expect(d.bindings.pad0).toMatchObject({ shot: "b2", up: "x1-" });
  });
});

describe("書き込み", () => {
  it("入りきらないときは、残すと決めていないリプレイの古い方から減らす", () => {
    const d = parse(null);
    d.replays = [replay({ at: 4, kept: false }), replay({ at: 3 }), replay({ at: 2, kept: false }), replay({ at: 1 })];
    const full = JSON.stringify(d).length;
    expect(store(d, new Drawer(full))).toBe("kept");
    expect(store(d, new Drawer(full - 10))).toBe("trimmed");
    expect(d.replays.map((r) => r.at)).toEqual([4, 3, 1]);
  });

  it("保存できない環境では、手元のリプレイを減らさない", () => {
    const d = parse(null);
    d.replays = [replay()];
    expect(store(d, new Drawer(0))).toBe("blocked");
    expect(store(d, null)).toBe("blocked");
    expect(d.replays).toHaveLength(1);
  });

  it("全て消しても、同じ場所にある別のアプリの保存は残る", () => {
    const shelf = new Drawer();
    store(parse(null), shelf);
    wipe(shelf);
    expect([...shelf.box.keys()]).toEqual(["other.app"]);
  });

  it("自動で残すのは新しい方から決まった数まで。残すと決めたものは消えない", () => {
    const list = Array.from({ length: 40 }, (_, i) => replay({ at: 40 - i, kept: i % 2 === 1 }));
    const left = trim(list);
    expect(left.filter((r) => !r.kept)).toHaveLength(RECENT);
    expect(left.filter((r) => r.kept)).toHaveLength(20);
    expect(trim(Array.from({ length: 80 }, () => replay()))).toHaveLength(KEPT);
  });
});

describe("リプレイのファイル", () => {
  it("書き出したものは読める", () => {
    const r = replay();
    expect(replayOf(JSON.parse(JSON.stringify(r)))).toEqual(r);
    expect(unpackWords(r.words)[0]).toEqual([5, 5, 21]);
  });

  it("違うファイル、途中で切れたファイルは断る", () => {
    const r = replay();
    const bad: unknown[] = [null, [], { a: 1 }, { ...r, words: "" }, { ...r, words: r.words.slice(0, 4) }, { ...r, words: "@@" }, { ...r, words: 3 }, { ...r, setup: { ...r.setup, stage: 9 } }, { ...r, setup: { ...r.setup, slots: [null, null, null, null] } }, { ...r, setup: { ...r.setup, slots: [{ machine: 99, burst: 0 }, null, { machine: 0, burst: 0 }, null] } }, { ...r, frames: 0 }];
    for (const b of bad) expect(replayOf(b), JSON.stringify(b)?.slice(0, 80)).toBeNull();
  });
});

describe("編成から試合を作る", () => {
  it("選んだ CPU の強さが、対戦でも使われる", () => {
    const c = sortie("pair", { ...formOf({}), two: 1, level: 4 }, { seed: 1 });
    expect(c.levels[1]).toBe(4);
    expect(c.levels[3]).toBe(4);
    expect(c.humans.map((h) => h.slot)).toEqual([0, 2]);
  });

  it("二人の機器は重ならない。同じものを選ぶと入れ替わる", () => {
    const f = formOf({ devA: 0, devB: 2 });
    hand(f, "devA", 2);
    expect([f.devA, f.devB]).toEqual([2, 0]);
    expect(formOf({ devA: 1, devB: 1 })).toMatchObject({ devA: 1, devB: 0 });
  });

  it("おまかせは、敵どうしが同じ機体にならず、くり返すと全機が出る", () => {
    const f = { ...formOf({}), mate: ANY, foeA: ANY, foeB: ANY, stage: ANY };
    const seen = new Set<number>();
    const places = new Set<number>();
    for (let seed = 1; seed < 400; seed++) {
      const { slots, stage } = sortie("tag", f, { seed: seed * 7919 }).setup;
      expect(slots[2]!.machine).not.toBe(slots[3]!.machine);
      expect(slots[1]!.machine).not.toBe(f.me);
      for (const s of slots) seen.add(s!.machine);
      places.add(stage);
    }
    expect(seen.size).toBe(ROSTER.length);
    expect(places.size).toBe(3);
  });

  it("コースの全ての戦いが、いまいる機体で組める", () => {
    for (const c of COURSES) c.legs.forEach((_, leg) => {
      const cfg = sortie("course", formOf({}), { seed: 1, course: { id: c.id, leg } });
      for (const s of cfg.setup.slots) expect(ROSTER).toContain(s!.machine);
    });
  });
});
