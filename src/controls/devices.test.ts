import { beforeEach, describe, expect, it } from "vite-plus/test";
import { BTN, unpackPad } from "#/sim/index.ts";
import {
  Devices,
  assign,
  defaultBindings,
  type Action,
  type DeviceId,
  type KeyPress,
  type PadLike,
  type Port,
  type Refusal,
} from "./devices.ts";

type Fake = { -readonly [K in keyof PadLike]: PadLike[K] } & {
  axes: number[];
  buttons: { pressed: boolean; value: number }[];
};

class Desk implements Port {
  hands = new Map<string, ((e: KeyPress) => void)[]>();
  list: (Fake | null)[] = [null, null, null, null];
  kept: string[] = [];
  felt: [pad: number, strong: number, weak: number][] = [];
  motors = true;
  listen(type: string, f: (e: KeyPress) => void): void {
    this.hands.set(type, [...(this.hands.get(type) ?? []), f]);
  }
  pads(): readonly (PadLike | null)[] {
    return this.list;
  }
  send(type: string, code = "", more: Partial<KeyPress> = {}): void {
    const e: KeyPress = {
      code,
      key: "",
      repeat: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      timeStamp: 0,
      preventDefault: () => this.kept.push(code),
      ...more,
    };
    for (const f of this.hands.get(type) ?? []) f(e);
  }
  plug(
    i: number,
    id = "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
    mapping = "standard",
  ): Fake {
    const p: Fake = {
      id,
      index: i,
      connected: true,
      mapping,
      axes: mapping === "standard" ? [0, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.28571],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    this.list[i] = p;
    return p;
  }
  wire(i: number): void {
    this.list[i]!.vibrationActuator = {
      playEffect: (_, how) => {
        this.felt.push([i, how.strongMagnitude, how.weakMagnitude]);
        return Promise.resolve();
      },
    };
  }
  pull(i: number): void {
    this.list[i] = null;
  }
  button(i: number, b: number, on: boolean): void {
    this.list[i]!.buttons[b] = { pressed: on, value: on ? 1 : 0 };
  }
}

let desk: Desk;
let d: Devices;
let t: number;
const HZ = 1000 / 60;
const frame = (n = 1, ms = HZ): string[] => {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    t += ms;
    d.poll(t);
    out.push(...d.cues.map((c) => (c.again ? `${c.go}…` : c.go)));
  }
  return out;
};
const tap = (code: string, more?: Partial<KeyPress>): string[] => {
  desk.send("keydown", code, more);
  const a = frame(2);
  desk.send("keyup", code);
  return [...a, ...frame(2)];
};
const push = (i: number, b: number): string[] => {
  desk.button(i, b, true);
  const a = frame(2);
  desk.button(i, b, false);
  const z = frame(2);
  d.settle();
  return [...a, ...z];
};
const SOLO: DeviceId[] = ["keysA", "keysB", "pad0", "pad1"];
const word = (ids: DeviceId[] = SOLO) => {
  const w = unpackPad(d.read(ids));
  d.settle();
  return w;
};

beforeEach(() => {
  desk = new Desk();
  d = new Devices(defaultBindings(), desk);
  t = 0;
});

describe("メニューでのキーの意味", () => {
  it("矢印、Enter、テンキーの Enter、Esc は、配置をどう変えても同じ意味のまま", () => {
    const list: [string, string][] = [
      ["ArrowDown", "down"],
      ["ArrowUp", "up"],
      ["ArrowLeft", "left"],
      ["ArrowRight", "right"],
      ["Enter", "ok"],
      ["NumpadEnter", "ok"],
      ["Escape", "back"],
      ["Backspace", "back"],
    ];
    for (const [code, go] of list) expect(tap(code), code).toEqual([go]);
    d.bindings.keysA.pause = "KeyM";
    d.bindings.keysA.shot = "ArrowDown";
    d.bindings.keysA.melee = "Enter";
    for (const [code, go] of list) expect(tap(code), code).toEqual([go]);
    expect(tap("KeyM")).toEqual(["back"]);
  });

  it("レバーに割り当てたキーは、決定や戻るに割り当てていたキーでもレバーとして動く", () => {
    assign(d.bindings.keysA, "down", "KeyK");
    assign(d.bindings.keysA, "up", "KeyJ");
    expect(tap("KeyK")).toEqual(["down"]);
    expect(tap("KeyJ")).toEqual(["up"]);
  });

  it("射撃とジャンプで決定、格闘で戻り、サーチで詳しく見る", () => {
    expect(tap("KeyJ")).toEqual(["ok"]);
    expect(tap("Space")).toEqual(["ok"]);
    expect(tap("KeyK")).toEqual(["back"]);
    expect(tap("KeyL")).toEqual(["more"]);
    expect(d.prompt().more).toBe("L");
    expect(tap("KeyG")).toEqual([]);
  });

  it("Ctrl や Cmd を伴うキーはブラウザへ渡す", () => {
    for (const mod of ["ctrlKey", "metaKey", "altKey"] as const)
      expect(tap("ArrowDown", { [mod]: true }), mod).toEqual([]);
    expect(desk.kept).toEqual([]);
    tap("Slash");
    tap("Tab");
    expect(desk.kept).toEqual(["Slash", "Tab"]);
    expect(tap("F11")).toEqual([]);
    expect(desk.kept).not.toContain("F11");
  });

  it("コマ落ちの間に押して離したキーも、順番のまま届く", () => {
    for (const c of ["ArrowDown", "ArrowDown", "Enter"]) {
      desk.send("keydown", c);
      desk.send("keyup", c);
    }
    expect(frame(1, 900)).toEqual(["down", "down", "ok"]);
    expect(frame(3)).toEqual([]);
  });

  it("押し続けたときの送りは、画面の速さによらず同じ間隔になる", () => {
    const run = (hz: number): number => {
      desk.send("keydown", "ArrowDown");
      const n = frame(Math.round(hz), 1000 / hz).length;
      desk.send("keyup", "ArrowDown");
      frame(1);
      return n;
    };
    const slow = run(60);
    expect(Math.abs(run(240) - slow)).toBeLessThanOrEqual(1);
    expect(Math.abs(run(30) - slow)).toBeLessThanOrEqual(1);
    expect(slow).toBeGreaterThan(5);
    desk.send("keydown", "ArrowDown");
    expect(frame(36, 1000 / 240)).toEqual(["down"]);
  });

  it("重いコマが挟まっても、一度に二つ以上は送らない", () => {
    desk.send("keydown", "ArrowDown");
    frame(1);
    expect(frame(1, 2000)).toEqual(["down…"]);
  });

  it("窓から外れたら、押したままのキーを忘れる", () => {
    desk.send("keydown", "KeyD");
    expect(word().x).toBe(1);
    desk.send("blur");
    expect(word().x).toBe(0);
    expect(frame(60)).toEqual(["right"]);
  });

  it("Cmd を離したときに、離した合図の来ないキーを忘れる", () => {
    desk.send("keydown", "KeyD");
    desk.send("keyup", "MetaLeft");
    expect(word().x).toBe(0);
  });
});

describe("文字を打つ", () => {
  it("文字は欄へ、矢印と Enter と Esc はメニューへ渡す。IME が動いていてもキーの位置から読む", () => {
    let text = "";
    d.sink = (c) => (text += c === "Backspace" ? "<" : c);
    expect(tap("KeyW", { key: "w" })).toEqual([]);
    expect(tap("KeyJ", { key: "Process" })).toEqual([]);
    expect(tap("Digit7", { key: "Unidentified" })).toEqual([]);
    expect(tap("Backspace", { key: "Backspace" })).toEqual([]);
    expect(tap("Tab", { key: "Tab" })).toEqual([]);
    expect(text).toBe("wJ7<");
    expect(tap("ArrowUp", { key: "ArrowUp" })).toEqual(["up"]);
    expect(tap("Enter", { key: "Enter" })).toEqual(["ok"]);
    expect(tap("Escape", { key: "Escape" })).toEqual(["back"]);
    d.sink = null;
    expect(tap("KeyW", { key: "w" })).toEqual(["up"]);
  });

  it("本物の入力欄へ打つ間は、変換中の Enter と Esc も文字もブラウザに任せ、変換が済んだ Enter と Esc だけを受ける", () => {
    let text = "";
    d.paste = (v) => (text = v);
    d.writing = true;
    for (const more of [
      { key: "n" },
      { key: "Process", isComposing: true },
      { key: "Enter", isComposing: true },
      { key: "Enter", keyCode: 229 },
      { key: "Escape", isComposing: true },
      { key: "ArrowLeft" },
      { key: "v", ctrlKey: true },
    ])
      expect(tap("KeyN", more)).toEqual([]);
    expect(desk.kept).toEqual([]);
    expect(tap("Enter", { key: "Enter", repeat: true })).toEqual([]);
    expect(tap("Enter", { key: "Enter" })).toEqual(["ok"]);
    expect(tap("Escape", { key: "Escape" })).toEqual(["back"]);
    expect(tap("Tab", { key: "Tab" })).toEqual([]);
    expect(desk.kept).toEqual(["Enter", "Enter", "Escape", "Tab"]);
    desk.send("paste", "", { clipboardData: { getData: () => "二重" } });
    expect(text).toBe("");
  });

  it("貼った文字は、欄を開いていなくても届く", () => {
    let text = "";
    d.paste = (v) => (text = v);
    desk.send("paste", "", { clipboardData: { getData: () => "AB12" } });
    expect(text).toBe("AB12");
  });

  it("メニューを開いている間は、試合へ何も入らない", () => {
    desk.send("keydown", "KeyW");
    frame();
    expect(word().y).toBe(1);
    d.away = true;
    expect(word().y).toBe(0);
  });
});

describe("パッド", () => {
  it("下のボタンで決定、右のボタンで戻り、上のボタンで詳しく見る。任天堂のパッドは A で決定、B で戻る", () => {
    desk.plug(0);
    expect(push(0, 0)).toEqual(["ok"]);
    expect(push(0, 1)).toEqual(["back"]);
    expect(push(0, 3)).toEqual(["more"]);
    expect(push(0, 9)).toEqual(["start"]);
    expect(d.prompt()).toMatchObject({ kind: "pad", ok: "A", back: "B", more: "Y" });
    desk.plug(1, "Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)");
    expect(push(1, 1)).toEqual(["ok"]);
    expect(d.prompt()).toMatchObject({ ok: "A", back: "B" });
    desk.plug(2, "DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)");
    expect(push(2, 0)).toEqual(["ok"]);
    expect(d.prompt()).toMatchObject({ ok: "×", back: "○" });
    tap("ArrowDown");
    expect(d.prompt()).toMatchObject({ kind: "keys", ok: "Enter" });
  });

  it("射撃に割り当てたボタンでも決定できる。戻る、詳しく見る、始めるに使うボタンの意味は変わらない", () => {
    desk.plug(0);
    expect(push(0, 2)).toEqual(["ok"]);
    d.bindings.pad0.shot = "b7";
    expect([push(0, 2), push(0, 7)]).toEqual([[], ["ok"]]);
    d.bindings.pad0.shot = "b1";
    expect([push(0, 7), push(0, 1)]).toEqual([[], ["back"]]);
  });

  it("スティックのふらつきで二重に動かず、斜めでは向きを変えない", () => {
    const p = desk.plug(0);
    p.axes[1] = 0.7;
    expect(frame(3)).toEqual(["down"]);
    p.axes[1] = 0.48;
    expect(frame(3)).toEqual([]);
    p.axes[0] = 0.5;
    p.axes[1] = 0.55;
    expect(frame(3)).toEqual([]);
    p.axes[0] = p.axes[1] = 0;
    expect(frame(3)).toEqual([]);
  });

  it("最初に押したパッドが 1 になり、押していないパッドは席を取らない", () => {
    desk.plug(0, "何も押さない機器");
    const p = desk.plug(2);
    expect(frame(3)).toEqual([]);
    expect(d.ready("pad0")).toBe(false);
    push(2, 3);
    expect(d.ready("pad0")).toBe(true);
    p.buttons[2] = { pressed: true, value: 1 };
    frame();
    expect(word(["pad0"]).btn).toBe(BTN.shot);
    expect(word(["pad1"]).btn).toBe(0);
  });

  it("1 を抜いても 2 の席は動かず、つなぎ直すと 1 に戻る", () => {
    desk.plug(0, "甲");
    desk.plug(1, "乙");
    push(0, 0);
    push(1, 0);
    desk.pull(0);
    frame();
    expect(d.lost).toEqual(["pad0"]);
    frame();
    expect(d.lost).toEqual([]);
    desk.button(1, 2, true);
    frame();
    expect(word(["pad1"]).btn).toBe(BTN.shot);
    expect(word(["pad0"]).btn).toBe(0);
    desk.plug(3, "甲");
    push(3, 0);
    expect(d.ready("pad0")).toBe(true);
  });

  it("十字だけの機器(軸9)も方向として読む", () => {
    const p = desk.plug(0, "Arcade Stick", "");
    push(0, 0);
    p.axes[9] = 1 / 7;
    expect(frame(2)).toEqual(["down"]);
    expect(word(["pad0"]).y).toBe(-1);
    p.axes[9] = 1.28571;
    frame();
    expect(word(["pad0"]).y).toBe(0);
  });
});

describe("機器の呼び名", () => {
  it("キーボードは、移動と攻撃に割り当てたキーで呼ぶ。割り当てを変えると名前も変わる", () => {
    expect([d.called("keysA"), d.called("keysB")]).toEqual(["WASD", "矢印とテンキー"]);
    assign(d.bindings.keysA, "up", "KeyE");
    expect(d.called("keysA")).toBe("EASD");
    assign(d.bindings.keysA, "up", "CapsLock");
    expect(d.called("keysA")).toBe("キーボード 1");
    assign(d.bindings.keysB, "melee", "KeyM");
    expect(d.called("keysB")).toBe("矢印");
  });
});

describe("試合へ渡す入力", () => {
  it("一人のときは、どの機器でも動く。左右のキーボードで同じキーなら左の割り当てが勝つ", () => {
    desk.plug(1);
    push(1, 0);
    desk.send("keydown", "ArrowUp");
    expect(word()).toMatchObject({ y: 1 });
    desk.send("keyup", "ArrowUp");
    frame();
    d.bindings.keysA.sub = "ArrowUp";
    desk.send("keydown", "ArrowUp");
    expect(word()).toMatchObject({ y: 0, btn: BTN.sub });
  });

  it("計算の無いコマに押して離しても、次の計算まで残る", () => {
    desk.send("keydown", "KeyJ");
    desk.send("keyup", "KeyJ");
    frame(3, 4);
    expect(word().btn).toBe(BTN.shot);
    expect(word().btn).toBe(0);
  });

  it("メニューを閉じた決定のボタンは、離すまで試合に入らない。レバーは入る", () => {
    desk.plug(0);
    push(0, 5);
    desk.send("keydown", "KeyJ");
    desk.send("keydown", "KeyD");
    desk.button(0, 0, true);
    frame();
    d.hush();
    expect(word()).toEqual({ x: 1, y: 0, btn: 0 });
    frame(20);
    expect(word().btn).toBe(0);
    desk.send("keyup", "KeyJ");
    desk.button(0, 0, false);
    frame();
    desk.send("keydown", "KeyJ");
    desk.button(0, 0, true);
    frame();
    expect(word().btn).toBe(BTN.shot | BTN.jump);
  });

  it("ポーズは割り当てたボタンで効き、Esc でもいつでも効く", () => {
    const pressed = (code: string): boolean => {
      desk.send("keydown", code);
      frame();
      const on = d.hit("pause");
      desk.send("keyup", code);
      frame();
      return on;
    };
    d.bindings.keysA.pause = "KeyM";
    expect([pressed("KeyM"), pressed("Escape"), pressed("KeyJ")]).toEqual([true, true, false]);
    d.bindings.keysB.pause = "Escape";
    expect(pressed("Escape")).toBe(true);
  });
});

describe("パッドの振動", () => {
  const blow = { strong: 0.8, weak: 0.4, ms: 100 };
  beforeEach(() => {
    for (const i of [0, 1]) {
      desk.plug(i);
      desk.wire(i);
      push(i, 0);
    }
  });
  it("一人で遊ぶときは、最後に触った機器がパッドなら、そのパッドだけが震える", () => {
    d.shake(SOLO, blow);
    expect(desk.felt).toEqual([[1, 0.8, 0.4]]);
    push(0, 0);
    d.shake(SOLO, blow);
    expect(desk.felt).toEqual([
      [1, 0.8, 0.4],
      [0, 0.8, 0.4],
    ]);
    tap("KeyJ");
    d.shake(SOLO, blow);
    expect(desk.felt).toHaveLength(2);
  });
  it("二人で遊ぶときは、それぞれのパッドが震える", () => {
    d.shake(["pad0"], blow);
    d.shake(["pad1"], blow);
    d.shake(["keysA"], blow);
    expect(desk.felt.map(([i]) => i)).toEqual([0, 1]);
  });
  it("設定した強さを掛け、0% では震えない", () => {
    d.force = 0.5;
    d.shake(["pad0"], blow);
    expect(desk.felt).toEqual([[0, 0.4, 0.2]]);
    d.force = 0;
    d.shake(["pad0"], blow);
    expect(desk.felt).toHaveLength(1);
  });
  it("モーターの無いパッドや、抜けたパッドでは何もしない", () => {
    desk.list[0]!.vibrationActuator = null;
    d.shake(["pad0"], blow);
    desk.pull(1);
    frame();
    d.shake(["pad1"], blow);
    expect(desk.felt).toEqual([]);
  });
});

describe("割り当て", () => {
  const ask = (id: DeviceId, action: Action): { got: string[] } => {
    const out = { got: [] as string[] };
    d.ask(
      id,
      action,
      (c) => out.got.push(c),
      (why: Refusal) => out.got.push(`×${why}`),
    );
    return out;
  };

  it("Esc で取り消せる。ポーズへの割り当てだけは Esc を受け取る", () => {
    const a = ask("keysA", "shot");
    expect(tap("Escape")).toEqual([]);
    expect(a.got).toEqual(["×cancel"]);
    const b = ask("keysA", "pause");
    tap("Escape");
    expect(b.got).toEqual(["Escape"]);
    expect(tap("Escape")).toEqual(["back"]);
  });

  it("割り当てたキーが、続けてメニューを動かさない", () => {
    const a = ask("keysA", "melee");
    desk.send("keydown", "Enter");
    expect(frame(40)).toEqual([]);
    desk.send("keyup", "Enter");
    expect(a.got).toEqual(["Enter"]);
    expect(tap("Enter")).toEqual(["ok"]);
  });

  it("Ctrl と F1〜F12 は断る", () => {
    for (const code of ["ControlLeft", "MetaLeft", "F5"]) {
      const a = ask("keysA", "shot");
      desk.send("keydown", code, { ctrlKey: code === "ControlLeft", metaKey: code === "MetaLeft" });
      expect(a.got, code).toEqual(["×barred"]);
    }
  });

  it("パッドの割り当て待ちは、Esc、時間切れ、抜けたことで必ず終わる", () => {
    desk.plug(0);
    push(0, 0);
    let a = ask("pad0", "shot");
    frame(5);
    tap("Escape");
    expect(a.got).toEqual(["×cancel"]);
    a = ask("pad0", "shot");
    frame(1);
    expect(d.waiting).toMatchObject({ action: "shot", left: 10 });
    frame(11, 1000);
    expect(a.got).toEqual(["×late"]);
    a = ask("pad0", "shot");
    frame(2);
    desk.pull(0);
    frame(1);
    expect(a.got).toEqual(["×lost"]);
    expect(d.waiting).toBeNull();
    a = ask("pad1", "shot");
    frame(1);
    expect(a.got).toEqual(["×lost"]);
  });

  it("選ぶときに長く押していたボタンも、離せば割り当てられる", () => {
    desk.plug(0);
    desk.button(0, 0, true);
    frame(30);
    const a = ask("pad0", "shot");
    frame(30);
    expect(a.got).toEqual([]);
    desk.button(0, 0, false);
    frame(3);
    desk.button(0, 0, true);
    expect(frame(3)).toEqual([]);
    expect(a.got).toEqual(["b0"]);
  });

  it("左スティックの傾きは、レバーにだけ割り当てられる", () => {
    const p = desk.plug(0);
    push(0, 0);
    let a = ask("pad0", "shot");
    frame(1);
    p.axes[1] = -1;
    frame(3);
    expect(a.got).toEqual([]);
    p.axes[1] = 0;
    p.axes[3] = -1;
    frame(3);
    expect(a.got).toEqual(["x3-"]);
    p.axes[3] = 0;
    frame(2);
    a = ask("pad0", "up");
    frame(1);
    p.axes[1] = -1;
    frame(2);
    expect(a.got).toEqual(["x1-"]);
  });

  it("使っているキーを割り当てると、相手と入れ替わる", () => {
    const set = defaultBindings().keysA;
    expect(assign(set, "shot", "KeyK")).toBe("melee");
    expect([set.shot, set.melee]).toEqual(["KeyK", "KeyJ"]);
    expect(assign(set, "shot", "KeyK")).toBeNull();
    expect(new Set(Object.values(set)).size).toBe(Object.values(set).length);
  });

  it("ポーズを使用中のキーへ替えても、Esc はほかの動作へ移らない", () => {
    const set = defaultBindings().keysA;
    expect(assign(set, "pause", "KeyJ")).toBe("shot");
    expect([set.pause, set.shot]).toEqual(["KeyJ", ""]);
    expect(assign(set, "pause", "KeyK")).toBe("melee");
    expect([set.pause, set.melee]).toEqual(["KeyK", "KeyJ"]);
  });
});

it("struck は、新しく押したコマだけ立つ", () => {
  desk.plug(0);
  frame();
  expect(d.struck).toBe(false);
  desk.send("keydown", "KeyG");
  frame();
  expect(d.struck).toBe(true);
  frame();
  expect(d.struck).toBe(false);
  desk.button(0, 3, true);
  frame();
  expect(d.struck).toBe(true);
  desk.send("pointerdown");
  frame();
  expect(d.struck).toBe(true);
  frame();
  expect(d.struck).toBe(false);
});
