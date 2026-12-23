import { expect, test } from "vitest";
import { Sailor } from "./sailor.ts";
import { alike, autos, dropped, fibre, finish, seatOf, voyage, wifi } from "./voyage.ts";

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
    if (k === i) expect(dropped(c, seatOf(c))).toBeGreaterThan(20);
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
