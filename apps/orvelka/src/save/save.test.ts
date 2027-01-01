import { describe, expect, it, vi } from "vite-plus/test";
import { ACTIONS, DEVICES, defaultBindings } from "#/controls/index.ts";
import { SIDES } from "#/lettering/index.ts";
import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import {
  KEPT,
  RECENT,
  REV,
  packWords,
  replayOf,
  trim,
  unpackWords,
  type SavedReplay,
} from "#/replay/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { COURSES, Lots, formOf, hand, sortie, type Cast, type Form } from "#/sortie/index.ts";
import { SCALES, load, saveOf, store, wipe, type SaveData, type Shelf } from "./save.ts";

const KEY = "orvelka.save.v1";
class Drawer implements Shelf {
  private room: number;
  box = new Map<string, string>([["other.app", "1"]]);
  constructor(room = Infinity) {
    this.room = room;
  }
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
const fixed = (f: Form): Cast => ({ ...f, lots: false });
const from = (raw: unknown): SaveData => {
  const d = new Drawer();
  d.setItem(KEY, typeof raw === "string" ? raw : JSON.stringify(raw));
  return load(d);
};
const replay = (more: Partial<SavedReplay> = {}): SavedReplay => ({
  name: "2対2 塩の原",
  at: 1,
  setup: {
    stage: 0,
    seed: 7,
    slots: [
      { machine: 0, burst: 0 },
      { machine: 1, burst: 1 },
      { machine: 2, burst: 0 },
      { machine: 3, burst: 1 },
    ],
  },
  words: packWords([
    [5, 5, 21],
    [5, 5, 5],
    [5, 5, 5],
    [5, 5, 5],
  ]),
  frames: 3,
  hash: 9,
  winner: 0,
  seat: 0,
  rev: REV,
  kept: true,
  ...more,
});

describe("壊れたセーブ", () => {
  it("どの値が壊れていても、使える値に直して始められる", () => {
    const d = from({
      settings: {
        quality: "ultra",
        scale: 0.4,
        size: 7,
        sides: SIDES.length,
        shake: 9,
        flash: -2,
        reach: 1.3,
        rumble: -1,
        sfx: "大",
        music: -3,
        tune: "polka",
        alerts: 0,
        superCam: "off",
        fps: null,
      },
      last: { me: 40, stage: 9, meBurst: 7, foeALevel: -4, foeA: 1.5, devA: 2, devB: 2 },
      course: { shoal: 99, nowhere: 3 },
      lessons: { dash: 1, land: "x" },
      replays: [null, 3, { name: "x" }, replay()],
      training: { dummy: "play", stun: 3, level: 9, hull: 0.7 },
    });
    expect(d.settings).toEqual({
      quality: "mid",
      scale: 0.5,
      size: 1.4,
      sides: 0,
      shake: 1,
      flash: 0,
      reach: 1.18,
      rumble: 0,
      sfx: 0.8,
      music: 0,
      tune: "",
      alerts: true,
      superCam: true,
      fps: false,
    });
    expect(d.course).toEqual({ shoal: COURSES.find((c) => c.id === "shoal")!.legs.length });
    expect(d.lessons).toEqual({ dash: 1 });
    expect(d.replays).toHaveLength(1);
    expect(d.training).toMatchObject({ dummy: "stand", stun: true, level: 2, hull: 1 });
    const f = formOf(d.last);
    expect(f).toMatchObject({ me: 0, stage: 0, meBurst: 0, foeALevel: 2, foeA: 7 });
    expect(f.devA).not.toBe(f.devB);
  });

  it("細かさを選べなかった頃の 100% はおまかせに変え、選んで決めた値は変えない", () => {
    expect(from({ settings: { scale: 1 } }).settings.scale).toBe(0);
    expect(from({ settings: { scale: 0.7 } }).settings.scale).toBe(0.7);
    expect(from({ settings: { scale: 1 }, fits: { battle: 1.5e6 } })).toMatchObject({
      settings: { scale: 1 },
      fits: { battle: 1.5e6, room: 0 },
    });
  });

  it("文字化け、空、別の形でも始められる", () => {
    for (const raw of [
      "",
      "{",
      "null",
      "[]",
      "3",
      '"x"',
      '{"settings":[],"bindings":null,"replays":{}}',
    ])
      expect(from(raw), raw).toEqual(saveOf(null));
    expect(load(null)).toEqual(saveOf(null));
  });

  it("でたらめに壊した2000通りを読んでも落ちず、もう一度読んでも同じ値になる", () => {
    let s = 11;
    const r = (n: number): number => ((s = Math.imul(s, 1103515245) + 12345) >>> 8) % n;
    const junk: unknown[] = [
      null,
      "",
      "x",
      -1,
      0,
      1e9,
      0.5,
      true,
      [],
      {},
      [null],
      "KeyJ",
      "b99",
      "Escape",
    ];
    const spoil = (v: unknown): unknown => {
      if (r(14) === 0) return junk[r(junk.length)];
      if (Array.isArray(v)) return v.map(spoil);
      if (typeof v === "object" && v)
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x)]));
      return v;
    };
    const base = {
      ...saveOf(null),
      course: { shoal: 2 },
      lessons: { dash: 1 },
      last: { ...formOf({}) },
      replays: [replay(), replay({ kept: false })],
    };
    for (let i = 0; i < 2000; i++) {
      const d = saveOf(spoil(base));
      expect(saveOf(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(SCALES).toContain(d.settings.scale);
      for (const id of DEVICES) {
        const used = ACTIONS.map((a) => d.bindings[id][a]).filter(Boolean);
        expect(new Set(used).size, JSON.stringify(d.bindings[id])).toBe(used.length);
        expect(ACTIONS.filter((a) => a !== "pause" && d.bindings[id][a] === "Escape")).toEqual([]);
      }
      for (const q of d.replays) expect(unpackWords(q.words)).toHaveLength(4);
      for (const kind of ["tag", "solo", "pair", "training"] as const) {
        const c = sortie(
          kind,
          new Lots(
            () => d.lots,
            () => 0.5,
          ).cast(kind, formOf(d.last)),
          { seed: i },
        );
        for (const x of c.setup.slots) if (x) expect(ROSTER).toContain(x.machine);
      }
    }
  });
});

describe("キーの配置の引き継ぎ", () => {
  it("いまは無い操作が残っていても、ほかのキーを動かさずに読む", () => {
    const old = defaultBindings();
    const d = from({
      bindings: {
        keysA: { ...old.keysA, shot: "Semicolon", line: "KeyG" },
        pad0: { ...old.pad0, line: "b6" },
      },
    });
    expect(d.bindings).toEqual({ ...old, keysA: { ...old.keysA, shot: "Semicolon" } });
  });

  it("Ctrl などの割り当てられないキーと、別の機器の番号は捨てる", () => {
    const d = from({
      bindings: { keysA: { shot: "ControlLeft", jump: "b0" }, pad0: { shot: "KeyJ", up: "x1-" } },
    });
    expect(d.bindings.keysA.shot).toBe("KeyJ");
    expect(d.bindings.pad0).toMatchObject({ shot: "b2", up: "x1-" });
  });
});

describe("機体の並びの引き継ぎ", () => {
  const ids = (d: SaveData, k: string): string | undefined => MACHINES[d.last[k]!]?.id;
  const four = (...machines: number[]): SavedReplay => {
    const r = replay();
    const slots = r.setup.slots.map((s, i) => ({ ...s, machine: machines[i]! }));
    return { ...r, setup: { ...r.setup, slots } } as SavedReplay;
  };
  it("並びを書いていない頃の番号は、同じ機体の今の番号に読み替える", () => {
    const d = from({ last: { me: 11, mate: 4 }, lots: { own: [11, 5, 0], rest: [] } });
    expect([ids(d, "me"), ids(d, "mate")]).toEqual(["semaphore", "fresnel"]);
    expect(d.lots.own.map((i) => MACHINES[i]!.id)).toEqual(["semaphore", "halyard"]);
  });
  it("いまはいない機体を選んでいたら、初めての時と同じ機体に戻る", () => {
    expect(from({ last: { me: 5 } }).last["me"]).toBe(from({}).last["me"]);
  });
  it("いまはいない機体が出るリプレイは捨て、残りは読み替える", () => {
    const d = from({ replays: [four(0, 1, 2, 5), four(0, 1, 2, 11)] });
    expect(d.replays.map((r) => r.setup.slots.map((s) => s && MACHINES[s.machine]!.id))).toEqual([
      ["halyard", "cutwater", "bollard", "semaphore"],
    ]);
  });
  it("書き直した後は、何度読んでも番号が変わらない", () => {
    const once = from({ last: { me: 11 } });
    expect(from(once).last).toEqual(once.last);
  });
});

describe("書き込み", () => {
  it("入りきらないときは、残すと決めていないリプレイの古い方から減らす", () => {
    const d = saveOf(null);
    d.replays = [
      replay({ at: 4, kept: false }),
      replay({ at: 3 }),
      replay({ at: 2, kept: false }),
      replay({ at: 1 }),
    ];
    const full = JSON.stringify(d).length;
    expect(store(d, new Drawer(full))).toBe("kept");
    expect(store(d, new Drawer(full - 10))).toBe("trimmed");
    expect(d.replays.map((r) => r.at)).toEqual([4, 3, 1]);
  });

  it("保存できない環境では、手元のリプレイを減らさない", () => {
    const d = saveOf(null);
    d.replays = [replay()];
    expect(store(d, new Drawer(0))).toBe("blocked");
    expect(store(d, null)).toBe("blocked");
    expect(d.replays).toHaveLength(1);
  });

  it("全て消しても、同じ場所にある別のアプリの保存は残る", () => {
    const shelf = new Drawer();
    store(saveOf(null), shelf);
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
    for (const r of [
      replay(),
      replay({ names: { 0: "ミナミ", 1: "CPU", 2: "カワセミ 1P", 3: "カワセミ 2P" } }),
    ]) {
      expect(replayOf(JSON.parse(JSON.stringify(r)))).toEqual(r);
      expect(unpackWords(r.words)[0]).toEqual([5, 5, 21]);
    }
  });

  it("名前は、文字だけを決まった長さまで読む", () => {
    expect(
      replayOf({ ...replay(), names: { 0: "あ".repeat(99), 1: 3, 2: null, 9: "だれ" } })!.names,
    ).toEqual({ 0: "あ".repeat(16) });
    expect(replayOf({ ...replay(), names: "ミナミ" })).toEqual(replay());
  });

  it("違うファイル、途中で切れたファイルは断る", () => {
    const r = replay();
    const bad: unknown[] = [
      null,
      [],
      { a: 1 },
      { ...r, words: "" },
      { ...r, words: r.words.slice(0, 4) },
      { ...r, words: "@@" },
      { ...r, words: 3 },
      { ...r, setup: { ...r.setup, stage: 9 } },
      { ...r, setup: { ...r.setup, slots: [null, null, null, null] } },
      {
        ...r,
        setup: {
          ...r.setup,
          slots: [{ machine: 99, burst: 0 }, null, { machine: 0, burst: 0 }, null],
        },
      },
      { ...r, frames: 0 },
    ];
    for (const b of bad) expect(replayOf(b), JSON.stringify(b)?.slice(0, 80)).toBeNull();
  });
});

describe("編成から試合を作る", () => {
  it("選んだ CPU の強さが、対戦でも使われる", () => {
    const c = sortie("pair", fixed({ ...formOf({}), two: 1, foeALevel: 4, foeBLevel: 1 }), {
      seed: 1,
    });
    expect(c.levels[1]).toBe(4);
    expect(c.levels[3]).toBe(1);
    expect(c.humans.map((h) => h.slot)).toEqual([0, 2]);
  });

  it("動きを減らす設定の人には、揺れを消し、光を半分にして始める。自分で選んだ値はそのまま使う", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") }));
    const { shake, flash } = saveOf(null).settings;
    const chosen = saveOf({ settings: { shake: 1, flash: 1 } }).settings;
    vi.unstubAllGlobals();
    expect([shake, flash]).toEqual([0, 0.5]);
    expect([chosen.shake, chosen.flash]).toEqual([1, 1]);
    expect(saveOf(null).settings).toMatchObject({ shake: 1, flash: 1 });
  });

  it("二人の機器は重ならない。同じものを選ぶと入れ替わる", () => {
    const f = formOf({ devA: 0, devB: 2 });
    hand(f, "devA", 2);
    expect([f.devA, f.devB]).toEqual([2, 0]);
    expect(formOf({ devA: 1, devB: 1 })).toMatchObject({ devA: 1, devB: 0 });
  });

  it("ステージをランダムにすると、くり返すうちに全てのステージが出る", () => {
    const places = new Set<number>();
    for (let seed = 1; seed < 400; seed++)
      places.add(
        sortie("tag", fixed({ ...formOf({}), stage: ANY }), { seed: seed * 7919 }).setup.stage,
      );
    expect(places.size).toBe(3);
  });

  it("コースの全ての戦いが、いまいる機体で組めて、相方は敵より弱くない", () => {
    for (const c of COURSES)
      c.legs.forEach((_, leg) => {
        const cfg = sortie("course", fixed(formOf({})), { seed: 1, course: { id: c.id, leg } });
        for (const s of cfg.setup.slots) expect(ROSTER).toContain(s!.machine);
        expect(cfg.levels[1]).toBeGreaterThanOrEqual(Math.max(cfg.levels[2]!, cfg.levels[3]!));
      });
  });
});
