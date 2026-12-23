import { expect, test } from "vitest";
import { Sailor } from "./sailor.ts";
import { type Voyage, alike, autos, dropped, fibre, finish, seatOf, voyage, wifi } from "./voyage.ts";

const sides = [["参加した側", 1], ["部屋を作った側", 0]] as const;

test.each(sides)("%s の回線が3秒途切れても、CPU が代わり、戻って最後まで戦える", (_, i) => {
  const v = voyage(11 + i, wifi, 4);
  v.underway(12000, () => v.sea.isolate(v.crew[i]!.id, v.sea.now + 3000));
  finish(v);
  alike(v.crew);
  const n = autos(v.crew[2]!, seatOf(v.crew[i]!));
  expect(n).toBeGreaterThan(30);
  expect(n).toBeLessThan(400);
});

test.each(sides)("%s の回線が1秒ずつ3度途切れても、ほかの3人の入力は捨てられない", (_, i) => {
  const v = voyage(21 + i, fibre, 4);
  for (const at of [9000, 15000, 21000]) v.underway(at, () => v.sea.isolate(v.crew[i]!.id, v.sea.now + 1000));
  finish(v);
  alike(v.crew);
  for (const [k, c] of v.crew.entries()) {
    if (k === i) expect(dropped(c, seatOf(c))).toBeGreaterThan(0);
    else expect(dropped(c, seatOf(c))).toBe(0);
  }
});

test.each(sides)("%s が消えたら CPU が代わり、残った3人の結果が一致する", (_, i) => {
  const v = voyage(31 + i, wifi, 4);
  const lost = v.crew[i]!;
  v.underway(15000, () => {
    lost.dead = true;
    v.sea.vanish(lost.id);
  });
  const rest = v.crew.filter((c) => c !== lost);
  finish(v, rest);
  alike(rest);
  expect(autos(rest[0]!, seatOf(rest[0]!))).toBe(0);
  expect(rest[0]!.room.table!.members.length).toBe(3);
});

test.each(sides)("%s がページを読み直しても、同じ席に戻って最後まで戦える", (_, i) => {
  const v = voyage(41 + i, wifi, 4);
  const c = v.crew[i]!;
  v.underway(20000, () => {
    v.sea.vanish(c.id);
    c.frozen = v.sea.now + 4000;
  });
  v.underway(24000, () => {
    c.reload();
    for (const o of v.crew) if (o !== c) v.sea.connect(o.id, c.id);
  });
  finish(v);
  alike(v.crew);
  expect(c.bouts.length).toBe(2);
  const n = autos(v.crew[2]!, seatOf(c));
  expect(n).toBeGreaterThan(60);
  expect(n).toBeLessThan(600);
});

test("長く切れていた1人が戻っても、続けて遊んでいた3人の入力は残る", () => {
  const v = voyage(141, wifi, 4);
  const [a, b, c, d] = v.crew;
  v.underway(8000, () => [a!, b!, c!].forEach((o) => v.sea.block(d!.id, o.id, v.sea.now + 60000)));
  v.underway(9500, () => v.sea.isolate(d!.id, v.sea.now + 20000));
  finish(v);
  alike(v.crew);
  for (const o of [a!, b!, c!]) expect(dropped(o, seatOf(o))).toBe(0);
});

test.each(sides)("1対1で%s の画面が何度か固まっても、相手の入力は1つも消えず、相手が切断したことにもならない", (_, i) => {
  const v = voyage(151 + i, wifi, 2);
  const [still, awake] = [v.crew[i]!, v.crew[1 - i]!];
  for (const [at, nap] of [[3000, 400], [6000, 700], [9000, 1100], [12000, 6000]] as const) v.underway(at, () => (still.frozen = v.sea.now + nap));
  const { room } = still;
  const tick = room.tick.bind(room);
  let missed = 0;
  room.tick = () => {
    tick();
    if (room.running && !room.alive(awake.room.no)) missed++;
  };
  finish(v);
  alike(v.crew);
  expect(dropped(awake, seatOf(awake))).toBe(0);
  expect(missed).toBe(0);
});

test.each(sides)("%s だけが切り上げを選んだ試合は、もう片方の回線が3秒途切れても終わらない", (_, i) => {
  const v = voyage(161 + i, wifi, 2);
  const [bored, eager] = [v.crew[i]!, v.crew[1 - i]!];
  v.underway(4000, () => bored.wish({ do: "drop", bout: bored.room.table!.bout!.id, on: true }));
  v.underway(8000, () => v.sea.isolate(eager.id, v.sea.now + 3000));
  finish(v);
  alike(v.crew);
});

test("2人と2人に分かれた回線がつながり直すと、1つの試合に戻る", () => {
  const v = voyage(51, wifi, 4);
  v.underway(15000, () => {
    for (const a of ["a", "b"]) for (const b of ["c", "d"]) v.sea.cut(a, b, v.sea.now + 4000);
  });
  finish(v);
  alike(v.crew);
});

test("直接つながらない2人がいても、ほかの人を通して同じ試合になる", () => {
  const v = voyage(61, wifi, 4);
  v.sea.cut("b", "c", 1e9);
  v.sea.cut("a", "d", 1e9);
  finish(v);
  alike(v.crew);
  for (const c of v.crew) expect(autos(v.crew[1]!, seatOf(c))).toBe(0);
});

test("片方からだけ届かない回線でも、判定役が入れ替わり続けない", () => {
  const v = voyage(65, wifi, 4);
  v.underway(9000, () => ["b", "c", "d"].forEach((c) => v.sea.block("a", c, v.sea.now + 5000)));
  v.underway(24000, () => ["a", "c", "d"].forEach((c) => v.sea.block(c, "b", v.sea.now + 5000)));
  finish(v);
  alike(v.crew);
  expect(v.crew[0]!.room.reigns).toBeLessThan(8);
});

test.each(sides)("1対1で%s が消えても、CPU を相手に決着まで続く", (_, i) => {
  const v = voyage(71 + i, wifi, 2);
  const rest = v.crew[1 - i]!;
  v.underway(9000, () => {
    v.crew[i]!.dead = true;
    v.sea.vanish(v.crew[i]!.id);
  });
  finish(v, [rest]);
  alike([rest]);
  expect(dropped(rest, seatOf(rest))).toBe(0);
});

const settled = (c: Sailor): boolean => c.endings.length > 0;

function reunion(wait: number, ready: (a: Sailor, b: Sailor) => boolean): Voyage {
  for (let seed = 161; seed < 191; seed++) {
    const v = voyage(seed, wifi, 2, { sight: true });
    const [a, b] = [v.crew[0]!, v.crew[1]!];
    v.underway(3000, () => v.sea.isolate("b", 1e9));
    v.underway(13000, () => v.sea.sever("a", "b"));
    v.sea.sail(200000, () => settled(a) || settled(b));
    v.sea.sail(v.sea.now + wait);
    if (!ready(a, b)) continue;
    v.sea.isolate("b", 0);
    v.sea.connect("a", "b");
    return v;
  }
  throw new Error("条件に合う試合が無い");
}

test.each([
  ["相手の側だけ、10秒以上前に決着していた", 11000, (a: Sailor, b: Sailor) => settled(a) && !settled(b), 0],
  ["自分の側だけ決着していた", 500, (a: Sailor, b: Sailor) => !settled(a) && settled(b), 1],
  ["両方で別々に決着していた", 40000, (a: Sailor, b: Sailor) => settled(a) && settled(b) && a.endings[0]!.hash !== b.endings[0]!.hash, 1],
] as const)("回線が長く落ちているあいだに%sときも、つながり直すと2人とも同じ結果を見る", (_, wait, ready, returns) => {
  const v = reunion(wait, ready);
  v.sea.sail(200000, () => v.crew.every(settled) && v.crew[0]!.endings[0]!.hash === v.crew[1]!.endings[0]!.hash);
  v.sea.sail(v.sea.now + 9000);
  alike(v.crew);
  expect(v.crew[0]!.returns).toBe(0);
  expect(v.crew[1]!.returns).toBeGreaterThanOrEqual(returns);
});

test("画面を裏へ回した人の機体は CPU が動かし、戻ると操作が返る", () => {
  const v = voyage(81, wifi, 4);
  v.underway(9000, () => (v.crew[2]!.away = true));
  v.underway(14000, () => (v.crew[2]!.away = false));
  finish(v);
  alike(v.crew);
  const n = autos(v.crew[0]!, seatOf(v.crew[2]!));
  expect(n).toBeGreaterThan(280);
  expect(n).toBeLessThan(320);
});

test.each(sides)("%s の計算が途中で狂っても、試合の間に直り、全員が同じ結果になる", (_, i) => {
  const v = voyage(95 + i, wifi, 3);
  v.underway(9000, () => {
    const { timeline } = v.crew[i]!.room.bout!;
    for (let f = timeline.base; f <= timeline.head; f++) timeline.worldAt(f)!.fighters[0]!.hp -= 90;
  });
  finish(v);
  alike(v.crew, 1);
});

test("途中から来た人は観戦し、同じ結果を見る", () => {
  const v = voyage(91, wifi, 3);
  v.underway(20000, () => {
    const e = new Sailor(v.sea, "z", { skew: 777, ready: false });
    v.crew.push(e);
    for (const c of v.crew.slice(0, 3)) v.sea.connect(c.id, "z");
  });
  v.sea.sail(30000);
  finish(v);
  alike(v.crew);
});
