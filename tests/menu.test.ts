import { describe, expect, it } from "vitest";
import type { Cue, Intent } from "../src/app/devices.ts";
import { Menu, type Page, type Row, type Spec, type Tone } from "../src/app/menu.ts";

const cue = (go: Intent, again = false): Cue => ({ go, again });

function make(spec: Partial<Spec> & { rows: Row[] }, id = "a"): Page {
  return { id, make: () => ({ title: id, ...spec }) };
}

function set() {
  const heard: Tone[] = [];
  const menu = new Menu((t) => heard.push(t));
  let now = 0;
  const feed = (...cues: (Intent | Cue)[]): void => {
    for (const c of cues) menu.feed([typeof c === "string" ? cue(c) : c], (now += 100));
  };
  return { menu, heard, feed, wait: (ms: number) => menu.feed([], (now += ms)), at: () => now };
}
const plain = (n: number, more: Partial<Row> = {}): Row[] => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, label: `行${i}`, ...more }));

describe("選ぶ", () => {
  it("押すと端から端へ回り、押し続けたくり返しは端で止まる", () => {
    const t = set();
    t.menu.open(make({ rows: plain(3) }));
    t.feed("up");
    expect(t.menu.at).toBe(2);
    t.feed(cue("down", true));
    expect(t.menu.at).toBe(2);
    t.feed("down");
    expect(t.menu.at).toBe(0);
    t.feed(cue("down", true), cue("down", true), cue("down", true), cue("down", true));
    expect(t.menu.at).toBe(2);
  });

  it("2列の画面では左右で隣の列へ移り、上下はその列の中を回る", () => {
    const t = set();
    t.menu.open(make({ rows: [0, 0, 0, 1, 1].map((col, i) => ({ id: `r${i}`, label: "", col })) }));
    t.feed("down", "down", "right");
    expect(t.menu.at).toBe(4);
    t.feed("down");
    expect(t.menu.at).toBe(3);
    t.feed("left", "up");
    expect(t.menu.at).toBe(2);
  });

  it("使えない行を決めると、理由を出して何も起きない", () => {
    const t = set();
    let did = 0;
    t.menu.open(make({ rows: [{ id: "x", label: "", off: "つながっていない", act: () => did++ }] }));
    t.feed("ok");
    expect(did).toBe(0);
    expect(t.menu.word).toBe("つながっていない");
    expect(t.heard).toEqual(["no"]);
  });

  it("マウスで ◀ を押すと減り、▶ を押すと増える", () => {
    const t = set();
    let v = 5;
    t.menu.open(make({ rows: [...plain(1), { id: "x", label: "", value: () => String(v), change: (d) => (v += d) }] }));
    t.menu.press(1, "less");
    t.menu.press(1, "less");
    expect(v).toBe(3);
    t.menu.press(1, "more");
    expect(v).toBe(4);
    expect(t.menu.at).toBe(1);
  });
});

describe("取り消せない操作", () => {
  const page = (did: { n: number }): Page => make({ rows: [{ id: "x", label: "消す", sure: "消える", act: () => did.n++ }, ...plain(1)] });

  it("2回目で初めて実行し、連打では実行しない", () => {
    const t = set();
    const did = { n: 0 };
    t.menu.open(page(did));
    t.feed("ok", "ok", "ok");
    expect(did.n).toBe(0);
    t.wait(300);
    t.feed("ok");
    expect(did.n).toBe(1);
  });

  it("別の行へ動くか戻ると、構えが解ける", () => {
    const t = set();
    const did = { n: 0 };
    t.menu.open(page(did));
    t.feed("ok", "down", "up");
    t.wait(500);
    t.feed("ok");
    expect(did.n).toBe(0);
    t.wait(500);
    t.feed("back");
    expect(t.menu.armed).toBe(false);
    expect(t.menu.page).toBe("a");
  });

  it("マウスでも2回押しで実行できる", () => {
    const t = set();
    const did = { n: 0 };
    t.menu.open(page(did));
    t.menu.press(0, "row");
    t.wait(500);
    t.menu.press(0, "row");
    expect(did.n).toBe(1);
  });
});

describe("一覧から選ぶ", () => {
  const table = (v: { at: number }): Page => make({ rows: [{ id: "x", label: "", table: { columns: [[1, 2, 3], [4, 5, 6], [7]], name: String, at: () => v.at, pick: (n) => (v.at = n) } }, ...plain(1)] });

  it("決めると一覧に入り、上下左右で動き、戻ると元の値に戻る", () => {
    const t = set();
    const v = { at: 2 };
    t.menu.open(table(v));
    t.feed("ok", "right");
    expect(v.at).toBe(5);
    t.feed("down", "right");
    expect(v.at).toBe(7);
    t.feed("right");
    expect(v.at).toBe(3);
    t.feed("back");
    expect(v.at).toBe(2);
    expect(t.menu.cell).toBeNull();
    expect(t.menu.page).toBe("a");
    t.feed("ok", "left", "left", "ok");
    expect(v.at).toBe(5);
    expect(t.menu.cell).toBeNull();
  });

  it("一覧に入らなくても左右で順に変えられ、押し続けると端で止まる", () => {
    const t = set();
    const v = { at: 6 };
    t.menu.open(table(v));
    t.feed("right", cue("right", true), cue("right", true));
    expect(v.at).toBe(7);
    t.feed("right");
    expect(v.at).toBe(1);
  });

  it("一覧を開いたまま別の行をクリックしても、選んだ値は残る", () => {
    const t = set();
    const v = { at: 1 };
    t.menu.open(table(v));
    t.feed("ok", "down");
    t.menu.press(1, "row");
    expect(v.at).toBe(2);
    expect(t.menu.at).toBe(1);
    expect(t.menu.cell).toBeNull();
  });
});

describe("画面の行き来", () => {
  it("戻ると、開いたときに選んでいた行へ戻る。行が増減していても同じ行を指す", () => {
    const t = set();
    let extra = 0;
    const home: Page = { id: "home", make: () => ({ title: "", back: null, rows: [...plain(extra), { id: "go", label: "", act: () => t.menu.open(make({ rows: plain(2) }, "next")) }] }) };
    t.menu.open(home);
    t.feed("ok");
    expect(t.menu.path).toEqual(["home", "next"]);
    extra = 3;
    t.feed("back");
    expect(t.menu.row!.id).toBe("go");
    expect(t.menu.at).toBe(3);
    t.feed("back");
    expect(t.menu.page).toBe("home");
  });

  it("画面が変わったコマの残りの入力は、次の画面へ届かない", () => {
    const t = set();
    let did = 0;
    t.menu.open(make({ rows: [{ id: "x", label: "", act: () => t.menu.open(make({ rows: [{ id: "y", label: "", act: () => did++ }] }, "b")) }] }));
    t.menu.feed([cue("ok"), cue("ok")], 1);
    expect(did).toBe(0);
    expect(t.menu.page).toBe("b");
  });

  it("結果が出た直後の連打は受け付けない", () => {
    const t = set();
    let did = 0;
    t.menu.open(make({ rows: [{ id: "x", label: "", act: () => did++ }] }));
    t.menu.mute(t.at() + 600);
    t.feed("ok", "ok", "ok");
    expect(did).toBe(0);
    t.wait(300);
    t.feed("ok");
    expect(did).toBe(1);
  });

  it("START は、出撃できる画面なら行に関わらず出撃する", () => {
    const t = set();
    let did = "";
    t.menu.open(make({ start: () => (did += "出撃"), rows: [{ id: "x", label: "", act: () => (did += "行") }] }));
    t.feed("start");
    expect(did).toBe("出撃");
  });
});
