import { describe, expect, it } from "vite-plus/test";
import type { Cue, Intent } from "#/controls/index.ts";
import { Menu, type Page, type Row, type Spec, type Tone } from "./menu.ts";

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
const plain = (n: number, more: Partial<Row> = {}): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, label: `行${i}`, ...more }));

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
    t.menu.open(
      make({ rows: [{ id: "x", label: "", off: "つながっていない", act: () => did++ }] }),
    );
    t.feed("ok");
    expect(did).toBe(0);
    expect(t.menu.word).toBe("つながっていない");
    expect(t.heard).toEqual(["no"]);
  });

  it("変えられない行を左右に動かすと、理由を出して値は変わらない", () => {
    const t = set();
    let v = 5;
    t.menu.open(
      make({
        rows: [
          {
            id: "x",
            label: "",
            value: () => String(v),
            change: (d) => (v += d),
            off: "決めるのは部屋主",
          },
        ],
      }),
    );
    t.feed("right");
    expect(v).toBe(5);
    expect(t.menu.word).toBe("決めるのは部屋主");
    expect(t.heard).toEqual(["no"]);
  });

  it("マウスで ◀ を押すと減り、▶ を押すと増える", () => {
    const t = set();
    let v = 5;
    t.menu.open(
      make({
        rows: [
          ...plain(1),
          { id: "x", label: "", value: () => String(v), change: (d) => (v += d) },
        ],
      }),
    );
    t.menu.press(1, "less");
    t.menu.press(1, "less");
    expect(v).toBe(3);
    t.menu.press(1, "more");
    expect(v).toBe(4);
    expect(t.menu.at).toBe(1);
  });
});

describe("取り消せない操作", () => {
  const page = (did: { n: number }): Page =>
    make({ rows: [{ id: "x", label: "消す", sure: "消える", act: () => did.n++ }, ...plain(1)] });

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
  const table = (v: { at: number }): Page =>
    make({
      rows: [
        {
          id: "x",
          label: "",
          table: {
            columns: [[1, 2, 3], [4, 5, 6], [7]],
            name: String,
            at: () => v.at,
            pick: (n) => (v.at = n),
          },
        },
        ...plain(1),
      ],
    });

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

describe("文字の欄", () => {
  const room = (more: Partial<Row> = {}) => {
    const t = set();
    const code = { text: "", sent: 0 };
    const entry = {
      at: () => code.text,
      set: (v: string) => (code.text = v),
      size: 4,
      letters: "23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
    };
    t.menu.open(
      make({
        rows: [
          ...plain(1),
          { id: "code", label: "コード", entry, act: () => code.sent++, ...more },
        ],
      }),
    );
    return { ...t, code, type: (text: string) => Array.from(text).forEach((c) => t.menu.type(c)) };
  };

  it("キーボードはそのまま打てる。小文字と全角は直し、使わない文字は受けない", () => {
    const t = room();
    t.type("ab");
    expect(t.code.text).toBe("");
    t.feed("down", "ok");
    t.type("k3-0Ｍ ");
    expect(t.code.text).toBe("K3M");
    t.type("xy");
    expect(t.code.text).toBe("K3MY");
    t.menu.type("Backspace");
    t.menu.type("Backspace");
    expect(t.code.text).toBe("K3");
    t.type("7");
    expect(t.code.text).toBe("K37");
  });

  it("パッドは上下で文字、左右で桁を選ぶ。空けたまま先の桁へは進めない", () => {
    const t = room();
    t.feed("down", "ok", "right");
    expect(t.menu.typing!.caret).toBe(0);
    t.feed("up", "up", "right", "down", "right", "down", "left", "left", "down");
    expect(t.code.text).toBe("2ZZ");
    expect(t.menu.at).toBe(1);
  });

  it("決めると1回で実行し、戻ると打つ前の文字に戻る", () => {
    const t = room();
    t.feed("down", "ok");
    t.type("ABCD");
    t.feed("ok");
    expect(t.code).toEqual({ text: "ABCD", sent: 1 });
    t.feed("ok");
    t.menu.type("Z");
    t.feed("back");
    expect(t.code).toEqual({ text: "ABCD", sent: 1 });
    expect(t.menu.page).toBe("a");
    t.feed("up");
    expect(t.menu.at).toBe(0);
  });

  it("そろうまでの決めるは次の桁へ進み、桁が空なら理由を出して打ち続けられる。そろうと実行する", () => {
    const t = room();
    const off = "4文字そろっていない";
    const spec = t.menu.spec!;
    t.menu.open({
      id: "c",
      make: () => ({
        ...spec,
        rows: spec.rows.map((r) => ({
          ...r,
          ...(r.entry && t.code.text.length < 4 ? { off } : {}),
        })),
      }),
    });
    const ok = (): string | undefined => t.menu.hints().find((h) => h.on === "ok")?.text;
    t.feed("down", "ok");
    expect(ok()).toBeUndefined();
    t.feed("ok");
    expect([t.menu.word, t.menu.typing!.caret]).toEqual([off, 0]);
    t.feed("up");
    expect([t.menu.word, ok()]).toEqual(["", "次の桁"]);
    t.feed("ok", "up", "ok", "up", "ok");
    expect([t.code.text, t.menu.typing!.caret, ok()]).toEqual(["222", 3, undefined]);
    t.feed("up");
    expect(ok()).toBe("決める");
    t.feed("ok");
    expect([t.code, t.menu.typing]).toEqual([{ text: "2222", sent: 1 }, null]);
  });

  it("自由な文字の欄は、漢字も絵文字も1文字ずつ数え、見えない文字と余りを捨てる。決めると端の空白を落とす", () => {
    const t = room({
      entry: {
        at: () => t.code.text,
        set: (v) => (t.code.text = v),
        size: 4,
        letters: "アイウ",
        free: true,
      },
    });
    t.feed("down", "ok");
    t.menu.write(" 南\u202E𠮷\n");
    expect([t.code.text, t.menu.typing!.caret]).toEqual([" 南𠮷", 3]);
    t.menu.write(" 南𠮷か\u3099ぜ");
    expect(t.code.text).toBe(" 南𠮷が");
    t.feed("left", "up", "right", "up");
    expect(t.code.text).toBe(" 南アア");
    expect(t.menu.hints()[0]).toEqual({ on: "all", text: "文字と桁", pad: true });
    t.feed("ok");
    expect(t.code).toEqual({ text: "南アア", sent: 1 });
    t.menu.paste("  北の海の風 ");
    expect(t.code.text).toBe("北の海の");
    t.feed("back");
    expect(t.code.text).toBe("南アア");
  });

  it("貼ると、どの行にいても欄に入る。戻ると貼る前に戻る", () => {
    const t = room();
    t.menu.paste("  k7-pq  rest");
    expect(t.code.text).toBe("K7PQ");
    expect(t.menu.row!.id).toBe("code");
    t.menu.paste("！？");
    expect(t.code.text).toBe("K7PQ");
    t.feed("back");
    expect(t.code.text).toBe("");
    t.menu.open(make({ rows: plain(2) }, "b"));
    t.menu.paste("ABCD");
    expect(t.code.text).toBe("");
  });
});

describe("画面の行き来", () => {
  it("戻ると、開いたときに選んでいた行へ戻る。行が増減していても同じ行を指す", () => {
    const t = set();
    let extra = 0;
    const home: Page = {
      id: "home",
      make: () => ({
        title: "",
        back: null,
        rows: [
          ...plain(extra),
          { id: "go", label: "", act: () => t.menu.open(make({ rows: plain(2) }, "next")) },
        ],
      }),
    };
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
    t.menu.open(
      make({
        rows: [
          {
            id: "x",
            label: "",
            act: () => t.menu.open(make({ rows: [{ id: "y", label: "", act: () => did++ }] }, "b")),
          },
        ],
      }),
    );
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

  it("一覧の途中で詳しい画面を開いて戻ると、続きから選べる。詳しい画面で決めると、一覧は閉じる", () => {
    const t = set();
    const v = { at: 1 };
    const detail = make(
      {
        more: () => ({ text: "", act: () => t.menu.pop() }),
        rows: [{ id: "y", label: "", act: () => t.menu.pop(true) }],
      },
      "detail",
    );
    t.menu.open(
      make({
        rows: [
          {
            id: "x",
            label: "",
            more: () => ({ text: "詳しく", act: () => t.menu.open(detail) }),
            table: { columns: [[1, 2, 3]], name: String, at: () => v.at, pick: (n) => (v.at = n) },
          },
        ],
      }),
    );
    t.feed("ok", "down", "more");
    expect(t.menu.page).toBe("detail");
    t.feed("more");
    t.feed("down");
    expect([t.menu.page, v.at]).toEqual(["a", 3]);
    t.feed("back");
    expect([t.menu.cell, v.at]).toEqual([null, 1]);
    t.feed("ok", "down", "more");
    t.feed("ok");
    expect([t.menu.page, t.menu.cell, v.at]).toEqual(["a", null, 2]);
  });

  it("詳しい画面の無い行と、文字を打っている間は、何も開かない", () => {
    const t = set();
    const open = (): void => t.menu.open(make({ rows: plain(1) }, "detail"));
    t.menu.open(
      make({
        rows: [
          ...plain(1),
          {
            id: "x",
            label: "",
            more: () => ({ text: "詳しく", act: open }),
            entry: { size: 6, at: () => "", set: () => undefined, letters: "AB" },
          },
        ],
      }),
    );
    t.feed("more", "down", "ok", "more");
    expect([t.menu.page, t.heard]).toEqual(["a", ["move", "ok"]]);
  });

  it("START は、出撃できる画面なら行に関わらず出撃する", () => {
    const t = set();
    let did = "";
    t.menu.open(
      make({
        start: () => (did += "出撃"),
        rows: [{ id: "x", label: "", act: () => (did += "行") }],
      }),
    );
    t.feed("start");
    expect(did).toBe("出撃");
  });
});

describe("操作の案内", () => {
  const hints = (row: Row, more: Partial<Spec> = {}): string[] => {
    const t = set();
    t.menu.open(make({ ...more, rows: [row, ...plain(1)] }));
    return t.menu.hints().map((h) => `${h.key ?? h.on} ${h.text}`);
  };
  const table = { columns: [[0], [1], [2]], name: String, at: () => 0, pick: () => undefined };

  it("行の種類が変わっても3つまでに収まり、◀ ▶ が見えている行では左右を書かない", () => {
    expect(hints({ id: "x", label: "", act: () => undefined })).toEqual([
      "move 選ぶ",
      "ok 決める",
      "back 戻る",
    ]);
    expect(hints({ id: "x", label: "", table })).toEqual(["move 選ぶ", "ok 一覧", "back 戻る"]);
    expect(hints({ id: "x", label: "", change: () => undefined })).toEqual([
      "move 選ぶ",
      "ok 切り替える",
      "back 戻る",
    ]);
    expect(
      hints({ id: "x", label: "", gauge: { at: () => 0, set: () => undefined, steps: 4 } }),
    ).toEqual(["move 選ぶ", "side 変える", "back 戻る"]);
  });

  it("文字を入れる行は、まだ使えない間も入れ方を出す。使えない普通の行は、決めるを出さない", () => {
    const entry = { size: 6, at: () => "", set: () => undefined, letters: "AB" };
    expect(hints({ id: "x", label: "", entry, off: "あと6文字", act: () => undefined })).toEqual([
      "move 選ぶ",
      "ok 文字を入れる",
      "back 戻る",
    ]);
    expect(hints({ id: "x", label: "", off: "理由", act: () => undefined })).toEqual([
      "move 選ぶ",
      "back 戻る",
    ]);
  });

  it("全ての向きの使い道を画面が決めていれば、それを1つにまとめて書く", () => {
    const change = (): void => undefined;
    expect(
      hints({ id: "x", label: "", change, act: () => undefined }, { all: "技と機体" }),
    ).toEqual(["all 技と機体", "ok 決める", "back 戻る"]);
    expect(hints({ id: "x", label: "", change }, { all: "技と機体" })).toEqual([
      "all 技と機体",
      "back 戻る",
    ]);
  });

  it("ボタンを待っている間は、やめ方だけを出す", () => {
    expect(hints({ id: "x", label: "", act: () => undefined }, { asking: () => "Esc" })).toEqual([
      "Esc やめる",
    ]);
  });
});
