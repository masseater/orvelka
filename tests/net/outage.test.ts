import { expect, test } from "vitest";
import { NEUTRAL } from "../../src/sim/input.ts";
import { MEANWHILE, type Trouble, breaks, falls, freezes, homecoming, quits, reloads, succession } from "./homecoming.ts";
import { Sailor } from "./sailor.ts";
import { type Voyage, alike, autos, dropped, fibre, finish, phone, seatOf, united, voyage, wifi } from "./voyage.ts";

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
  v.underway(15000, () => falls(v, lost));
  const rest = v.crew.filter((c) => c !== lost);
  finish(v, rest);
  alike(rest);
  expect(autos(rest[0]!, seatOf(rest[0]!))).toBe(0);
  expect(rest[0]!.room.table!.members.length).toBe(3);
});

test.each(sides)("%s がページを読み直しても、同じ席に戻って最後まで戦える", (_, i) => {
  const v = voyage(41 + i, wifi, 4);
  const c = v.crew[i]!;
  v.underway(20000, () => reloads(4000)(v, c));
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
  v.underway(8000, () => [a!, b!, c!].forEach((o) => v.sea.block(d!.id, o.id, v.sea.now + 21500)));
  v.underway(9500, () => v.sea.isolate(d!.id, v.sea.now + 20000));
  finish(v);
  alike(v.crew);
  for (const o of [a!, b!, c!]) expect(dropped(o, seatOf(o))).toBe(0);
});

test.each([2, 3, 4])("%i人の途中で、部屋を作った人の回線が3秒か10秒切れて戻っても、続けていた人の試合は巻き戻らず、入力も消えない", (n) => {
  for (const [seed, last] of [[501, 3000], [502, 3000], [503, 10000], [504, 10000], [505, 10000]] as const) {
    const v = voyage(seed, wifi, n);
    const [host, ...rest] = v.crew;
    v.underway(9000, () => v.sea.isolate(host!.id, v.sea.now + last));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
    expect(new Set(v.crew.map((c) => c.room.host))).toEqual(new Set([rest[0]!.room.host]));
  }
});

test.each([[2, 0], [2, 1500], [2, 3000], [3, 0], [4, 1500], [4, 3000]])("%i人の途中で、部屋を作った人の回線が切れ、%iミリ秒あとに PC も眠っても、続けていた人の試合は巻き戻らない", (n, lead) => {
  const v = voyage(511, phone, n);
  const [host, ...rest] = v.crew;
  v.underway(9000, () => v.sea.isolate(host!.id, v.sea.now + lead + 8000));
  v.underway(9000 + lead, () => host!.doze(8000));
  v.sea.sail(6000 + 9000 + lead + 8000 + 5000);
  expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
  for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
});

test.each(sides)("1対1で%s の回線が何度か途切れても、1.2秒までならどちらの入力も消えず、それより長くても相手の入力は消えない", (_, i) => {
  const v = voyage(201 + i, wifi, 2);
  const [cutter, other] = [v.crew[i]!, v.crew[1 - i]!];
  const cut = (last: number) => (): void => v.sea.isolate(cutter.id, v.sea.now + last);
  for (const [at, last] of [[6000, 500], [9000, 800], [12000, 1150]] as const) v.underway(at, cut(last));
  v.underway(15000, () => expect(v.crew.map((c) => dropped(c, seatOf(c)))).toEqual([0, 0]));
  v.underway(15000, cut(1700));
  finish(v);
  alike(v.crew);
  expect(dropped(other, seatOf(other))).toBe(0);
});

test("4人の途中で、まとめ役の人にだけ何も届かなくなっても、ほかの3人は3秒以内に引き継ぎ、試合は巻き戻らず、入力も消えない", () => {
  for (const web of [false, true]) {
    const v = voyage(221, wifi, 4);
    const [host, ...rest] = v.crew;
    v.underway(9000, () => {
      if (!web) v.sea.fail(host!.id, v.sea.now + 5000);
      for (const c of rest) v.sea.block(c.id, host!.id, v.sea.now + 5000);
    });
    v.underway(9000 + 2800, () => expect([united(rest), rest[0]!.room.host]).toEqual([true, 2]));
    v.sea.sail(6000 + 9000 + 5000 + 4000);
    expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
  }
});

test("途中で、切れていた人が戻ったすぐあとに、まとめ役の声だけが途切れても、戻った人が継ぎ、続けていた人の試合は巻き戻らない。別の人が切れたままでも同じ", () => {
  for (const seed of [251, 252, 253]) for (const n of [4, 5]) {
    const v = voyage(seed, wifi, n);
    const [host, heir, ...others] = v.crew;
    const rest = others.slice(0, 2);
    const lost = others[2];
    if (lost) v.underway(8000, () => v.sea.isolate(lost.id, Number.POSITIVE_INFINITY));
    v.underway(9000, () => v.sea.isolate(heir!.id, v.sea.now + 3000));
    v.underway(14000, () => v.crew.forEach((c) => c !== host && v.sea.block(host!.id, c.id, v.sea.now + 3000)));
    v.underway(16500, () => expect(rest.map((c) => c.room.host)).toEqual([2, 2]));
    v.sea.sail(6000 + 14000 + 3000 + 4000);
    expect(united([host!, heir!, ...rest])).toBe(true);
    expect(rest.map((c) => c.fell), `${seed} ${n}人`).toEqual([0, 0]);
    for (const c of roles(rest)[0]) expect(dropped(c, seatOf(c))).toBe(0);
  }
});

test("4人の途中で、まとめ役の人にだけ1秒あまり何も届かなくなっても、戻ったときに、ほかの3人の入力は消えない", () => {
  for (const last of [900, 1200, 1500]) for (const seed of [231, 232, 233]) {
    const v = voyage(seed, wifi, 4);
    const [host, ...rest] = v.crew;
    v.underway(9000, () => breaks(last, "耳")(v, host!));
    v.sea.sail(6000 + 9000 + last + 3000);
    expect(host!.room.hosting).toBe(true);
    expect(rest.map((c) => dropped(c, seatOf(c))), `${last} ${seed}`).toEqual([0, 0, 0]);
  }
});

test.each([[3, 1500], [3, 3000], [3, 12000], [4, 1500], [4, 3000], [4, 12000]])("%i人の途中で、まとめ役ともう1人の回線が%iミリ秒そろって切れ、先に2人どうしがつながり直しても、続けていた人の試合は巻き戻らない", (n, last) => {
  for (const seed of [241, 242]) {
    const v = voyage(seed, wifi, n);
    const [a, b, ...rest] = v.crew;
    v.underway(9000, () => {
      const back = v.sea.now + last;
      house(v, [a!, b!], last + 400);
      v.sea.cut(a!.id, b!.id, back);
    });
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
    expect(united(v.crew)).toBe(true);
  }
});

function house(v: Voyage, inside: Sailor[], last: number): void {
  const until = v.sea.now + last;
  for (const c of inside) {
    v.sea.fail(c.id, until);
    for (const o of v.crew) if (!inside.includes(o)) v.sea.cut(c.id, o.id, until);
  }
}

test.each([3, 4])("%i人の途中で、同じ家にいるまとめ役ともう1人が、互いにはつながったまま外とだけ切れても、続けていた人の試合は巻き戻らない", (n) => {
  for (const last of [1500, 3000, 12000]) {
    const v = voyage(251, wifi, n);
    const rest = v.crew.slice(2);
    v.underway(9000, () => house(v, v.crew.slice(0, 2), last));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(rest.map((c) => c.fell), `${last}`).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c)), `${last}`).toBe(0);
    expect(united(v.crew)).toBe(true);
  }
});

test.each([3, 4])("%i人の途中で、同じ家にいるまとめ役ともう1人が、1秒前後だけ外と切れても、戻って0.3秒で全員が同じ人に従い、続けていた人の操作は消えない", (n) => {
  for (const last of [700, 900, 1100, 1300]) {
    const v = voyage(251, wifi, n);
    v.underway(9000, () => house(v, v.crew.slice(0, 2), last));
    v.underway(9000 + last + 300, () => expect(united(v.crew), `${last}`).toBe(true));
    v.sea.sail(6000 + 9000 + last + 5000);
    for (const c of v.crew.slice(2)) expect(dropped(c, seatOf(c)), `${last}`).toBe(0);
  }
});

test.each([1500, 2100, 6700, 12000])("3人の途中で、同じ家にいる2人が、互いにはつながったまま外とだけ%iミリ秒切れても、1人で続けたまとめ役の試合は巻き戻らず、入力も消えない", (last) => {
  for (const seed of [251, 252]) {
    const v = voyage(seed, wifi, 3);
    const [host, ...pair] = v.crew;
    v.underway(9000, () => house(v, pair, last));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect([host!.fell, dropped(host!, seatOf(host!)), united(v.crew)], `${seed}`).toEqual([0, 0, true]);
  }
});

test.each([["まとめ役でない2人", [1, 2]], ["まとめ役のいる2人", [0, 1]]] as const)("同じ家にいる%sの回線が、どちらの側も決着したあとで戻っても、1人で続けた人の結果は変わらない", (_, pair) => {
  const v = voyage(255, wifi, 3, { sight: true });
  const inside = pair.map((i) => v.crew[i]!);
  const alone = v.crew.find((c) => !inside.includes(c))!;
  v.underway(9000, () => house(v, inside, 1e9));
  expect(v.sea.sail(200000, () => v.crew.every((c) => c.endings.length))).toBe(true);
  v.sea.sail(v.sea.now + 12000);
  const [end] = alone.endings;
  for (const c of inside) v.sea.heal(c.id);
  v.sea.sail(v.sea.now + 8000);
  expect([alone.fell, alone.endings, united(v.crew)]).toEqual([0, [end], true]);
  expect(inside.map((c) => c.endings.at(-1)!.hash)).toEqual(inside.map(() => end!.hash));
});

test.each([["まとめ役でない2人", [1, 2]], ["まとめ役のいる2人", [0, 1]]] as const)("同じ家にいる%sが、回線の切れたまま決着して次の試合を始め、その途中で戻っても、始めた試合は巻き戻らない", (_, pair) => {
  const v = voyage(255, wifi, 3);
  const inside = pair.map((i) => v.crew[i]!);
  v.underway(9000, () => house(v, inside, 1e9));
  expect(v.sea.sail(200000, () => v.crew.every((c) => c.endings.length && !c.room.table!.bout))).toBe(true);
  v.sea.sail(v.sea.now + 9000);
  for (const c of inside) c.wish({ do: "ready", ready: true });
  expect(v.sea.sail(v.sea.now + 20000, () => inside.every((c) => c.room.running && c.room.bout!.final > 600))).toBe(true);
  const next = inside[0]!.room.table!.bout!.id;
  for (const c of inside) {
    c.fell = 0;
    v.sea.heal(c.id);
  }
  v.sea.sail(v.sea.now + 6000);
  expect(inside.map((c) => c.fell)).toEqual([0, 0]);
  expect(v.crew.map((c) => c.room.table!.bout?.id)).toEqual([next, next, next]);
  expect(united(v.crew)).toBe(true);
});

test("3人の途中で、切れていた人が戻ってまとめ役が記録をまとめ直した直後に、その2人の家の回線が切れても、1人で続けた人の試合は巻き戻らない", () => {
  for (const seed of [257, 258]) for (const gap of [20, 30, 40]) {
    const v = voyage(seed, wifi, 3);
    const [host, late, alone] = v.crew;
    for (const o of [host!, alone!]) {
      v.sea.set(o.id, late!.id, { delay: 150 });
      v.sea.set(late!.id, o.id, { delay: 150 });
    }
    v.underway(9000, () => v.sea.isolate(late!.id, v.sea.now + 2200));
    expect(v.sea.sail(20000, () => host!.room.reigns > 1)).toBe(true);
    v.sea.sail(v.sea.now + gap);
    alone!.fell = 0;
    house(v, [host!, late!], 12000);
    v.sea.sail(v.sea.now + 12000 + 5000);
    expect([alone!.fell, dropped(alone!, seatOf(alone!)), united(v.crew)], `${seed} ${gap}`).toEqual([0, 0, true]);
  }
});

test("回線の切れた人が、消えたまとめ役に代わった人の部屋へ戻ったあとで、今度はその代わった人の回線が切れても、残った1人の試合は巻き戻らない", () => {
  for (const seed of [261, 262]) {
    const v = voyage(seed, wifi, 3);
    const [host, heir, back] = v.crew;
    v.underway(9000, () => v.sea.isolate(back!.id, v.sea.now + 3000));
    v.underway(10000, () => falls(v, host!));
    v.underway(14000, () => {
      back!.fell = 0;
      v.sea.isolate(heir!.id, v.sea.now + 12000);
    });
    v.sea.sail(6000 + 14000 + 12000 + 5000);
    expect([back!.fell, united([heir!, back!])], `${seed}`).toEqual([0, true]);
  }
});

test.each([300, 700, 1100])("まとめ役が落ちて%iミリ秒後に、残った人の一部の回線がそろって切れて戻っても、切れなかった人の試合は巻き戻らない", (gap) => {
  for (const [n, out] of [[3, [0]], [3, [1]], [4, [0]], [4, [0, 1]], [4, [1, 2]]] as const) {
    const v = voyage(261, wifi, n);
    let rest: Sailor[] = [];
    v.underway(9000, () => {
      const [host, ...line] = [...v.crew].sort((x, y) => x.room.no - y.room.no);
      rest = line.filter((_, i) => !(out as readonly number[]).includes(i));
      falls(v, host!);
      v.sea.at(v.sea.now + gap, () => house(v, line.filter((c) => !rest.includes(c)), 15000));
    });
    v.sea.sail(6000 + 9000 + gap + 15000 + 5000);
    expect(rest.map((c) => c.fell), `${n} ${out}`).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c)), `${n} ${out}`).toBe(0);
    expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
  }
});

test("まとめ役の画面が固まって代わり、全員がそろったすぐあとに、新しいまとめ役の回線が切れて戻っても、残った人の試合は巻き戻らない", () => {
  for (let gap = 0; gap <= 1200; gap += 200) {
    const v = voyage(273, wifi, 4);
    let lost: Sailor | undefined;
    v.underway(9000, () => (v.crew[0]!.frozen = v.sea.now + 1750));
    v.underway(9000 + 1750 + gap, () => {
      lost = v.crew.find((c) => c.room.hosting && c !== v.crew[0]);
      for (const c of v.crew) c.fell = 0;
      v.sea.isolate(lost!.id, v.sea.now + 15000);
    });
    v.sea.sail(6000 + 9000 + 1750 + gap + 15000 + 5000);
    expect(v.crew.filter((c) => c !== lost).map((c) => c.fell), `${gap}`).toEqual([0, 0, 0]);
    expect(united(v.crew), `${gap}`).toBe(true);
  }
});

const times = (from: number, to: number, step: number): number[] => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);

test.each<[string, readonly number[], boolean, readonly number[], Trouble]>([
  ["まとめ役が落ちて", [3, 4], false, [-1200, -900, -600, -100], falls],
  ["まとめ役が部屋を抜けて", [3, 4], false, [-1200, -900, -600, -100], quits],
  ["まとめ役の回線が5秒切れて", [3, 4], false, [-1200, -900, -600, -100], breaks(5000)],
  ["代わったまとめ役の声だけが1.1秒届かなくなって", [3], true, [-900, -600, -400], breaks(1100, "声")],
  ["代わったまとめ役の声だけが2秒届かなくなって", [3], true, [-400, -300, -100], breaks(2000, "声")],
  ["代わったまとめ役にだけ1.7秒何も届かなくなって", [3], true, [-1400, -1300, -900], breaks(1700, "耳")],
  ["まとめ役の画面が1.3秒固まって", [4], false, [-1300, -800, -300], freezes(1300, "描く")],
  ["まとめ役の画面が1.7秒固まり、起きてすぐ読むブラウザで", [3], false, [-700, -100, 0], freezes(1700, "読む")],
  ...times(700, 1500, 200).flatMap((last) => (["読む", "描く"] as const).map((first): [string, readonly number[], boolean, readonly number[], Trouble] => [`まとめ役の画面が${last}ミリ秒固まり、起きてすぐ${first}ブラウザで`, [4], false, [-400], freezes(last, first)])),
])("回線の切れていた人が戻る直前に、%sも、残りの人の試合は巻き戻らず、入力も消えない", (_, crews, heir, gaps, trouble) => {
  for (const n of crews) for (const gap of gaps) expect(homecoming(275, n, heir, gap, trouble), `${n} ${gap}`).toEqual({ fell: 0, lost: 0, united: true });
});

test.each([60, 80, 100, 120])("回線の切れていた人が戻り、切れていたあいだの記録を受け取り終える前の%iミリ秒で、まとめ役が部屋を抜けても、残りの人の試合は巻き戻らず、入力も消えない", (gap) => {
  for (const heir of [false, true]) expect(homecoming(275, 3, heir, gap, quits), `${heir}`).toEqual({ fell: 0, lost: 0, united: true });
});

test.each([-1400, -1100, -800])("だれも自分の回線を確かめられない3人で、切れていた1人の戻りから数えて%iミリ秒にまとめ役が落ちても、続けていた人の試合は巻き戻らない", (gap) => {
  for (const seed of [275, 276]) expect(homecoming(seed, 3, false, gap, falls, true), `${seed}`).toMatchObject({ fell: 0, united: true });
});

test.each([
  ["固まっていた画面が動き出す", 5, [900, 1000, 1100, 1200]],
  ["切れていた回線が戻る", 5, [900, 1000, 1100, 1200]],
  ["回線も切れる", 1, [220, 240, 260, 280]],
] as const)("まとめ役の回線が切れ、代わりが決まる前に、ほかの人の%sのが重なっても、続けていた人の試合は巻き戻らず、入力も消えない", (what, nth, gaps) => {
  for (const gap of gaps) expect(succession(281, wifi, 6, breaks(6000), nth, MEANWHILE[what]!(gap)), `${gap}`).toMatchObject({ fell: 0, lost: 0, united: true });
});

test("次に代わる人の固まっていた画面が動き出し、2人が同時にまとめ役に代わっても、その場で1人に決まり、続けていた人の試合は巻き戻らない", () => {
  const ends = [304, 308].flatMap((seed) => [240, 250].map((gap) => succession(seed, wifi, 5, breaks(6000), 1, MEANWHILE["固まっていた画面が動き出す"]!(gap))));
  expect(ends).toEqual(ends.map(() => ({ heirs: 2, fell: 0, lost: 0, united: true })));
});

test("切れていた人が戻り、まとめ役が人数を数え直した直後に落ちても、2秒で次の1人に代わり、続けていた人の試合は巻き戻らない", () => {
  for (const seed of [291, 292, 293]) {
    const v = voyage(seed, wifi, 4);
    const [host, late, ...rest] = v.crew;
    v.underway(9000, () => [host!, ...rest].forEach((c) => v.sea.cut(late!.id, c.id, v.sea.now + 3000)));
    expect(v.sea.sail(20000, () => rest.every((c) => c.room.reigns > 1))).toBe(true);
    falls(v, host!);
    v.sea.sail(v.sea.now + 2000);
    expect([united([late!, ...rest]), rest.map((c) => c.fell), rest.map((c) => dropped(c, seatOf(c)))], `${seed}`).toEqual([true, [0, 0], [0, 0]]);
  }
});

test("前の試合で回線の切れた人が、次の試合の途中に戻って部屋の記録を待つあいだに、まとめ役が落ちても、残った人の試合は巻き戻らない", () => {
  for (const seed of [1, 2]) {
    const v = voyage(seed, wifi, 3);
    v.sea.sail(5000);
    const [host, late, alone] = [...v.crew].sort((x, y) => x.room.no - y.room.no);
    v.underway(8000, () => v.sea.isolate(late!.id, Number.POSITIVE_INFINITY));
    v.sea.sail(24000);
    for (const c of [host!, alone!]) c.wish({ do: "drop", bout: c.room.table!.bout!.id, on: true });
    expect(v.sea.sail(30000, () => !host!.room.table!.bout && !alone!.room.table!.bout)).toBe(true);
    for (const c of [host!, alone!]) c.wish({ do: "ready", ready: true });
    expect(v.sea.sail(60000, () => alone!.room.running && alone!.room.bout!.final > 300)).toBe(true);
    const next = alone!.room.table!.bout!.id;
    alone!.fell = 0;
    v.sea.heal(late!.id);
    expect(v.sea.sail(v.sea.now + 5000, () => late!.room.host === host!.room.no && late!.room.table!.bout!.id !== next)).toBe(true);
    falls(v, host!);
    v.sea.sail(v.sea.now + 8000);
    expect([alone!.fell, alone!.room.table!.bout?.id, late!.room.table!.bout?.id, united([late!, alone!])], `${seed}`).toEqual([0, next, next, true]);
  }
});

test("まとめ役の声だけが5秒届かないあいだに、もう1人が落ちても、残りの1人の入力は消えない", () => {
  const v = voyage(229, wifi, 3);
  const [host, lost, other] = v.crew;
  v.underway(9000, () => breaks(5000, "声")(v, host!));
  v.underway(9800, () => falls(v, lost!));
  v.sea.sail(6000 + 9000 + 5000 + 4000);
  expect(dropped(other!, seatOf(other!))).toBe(0);
});

test("次の試合の読み込みでまとめ役の画面が固まっているあいだに、前の試合で回線の切れた人が戻っても、始まる試合は変わらない", () => {
  const v = voyage(276, wifi, 4);
  const [host, late, ...rest] = v.crew;
  const three = [host!, ...rest];
  v.underway(9000, () => {
    v.sea.isolate(late!.id, 1e9);
    for (const c of three) c.wish({ do: "drop", bout: c.room.table!.bout!.id, on: true });
  });
  v.sea.sail(6000 + 9000);
  v.sea.sail(60000, () => three.every((c) => c.room.table!.bout === null));
  for (const c of three) c.wish({ do: "ready", ready: true });
  v.sea.sail(60000, () => three.every((c) => c.room.table!.bout));
  const next = host!.room.table!.bout!.id;
  host!.frozen = v.sea.now + 3000;
  v.sea.heal(late!.id);
  v.sea.sail(v.sea.now + 9000);
  expect(v.crew.map((c) => c.room.table!.bout?.id)).toEqual(v.crew.map(() => next));
  expect(united(v.crew)).toBe(true);
});

test("まとめ役が2度代わったあとに戻った人へ、その間の記録がまとめて届いても、いちばん長い記録に従い、続けていた人の試合は巻き戻らない", () => {
  const v = voyage(271, wifi, 4);
  const [first, second, ...rest] = v.crew;
  v.underway(9000, () => v.sea.isolate(first!.id, v.sea.now + 16000));
  v.underway(14000, () => falls(v, second!));
  v.underway(9000 + 16000 + 300, () => expect(united([first!, ...rest])).toBe(true));
  v.sea.sail(6000 + 9000 + 16000 + 4000);
  expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
  for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
  expect(united([first!, ...rest])).toBe(true);
  expect(rest.some((c) => c.room.hosting)).toBe(true);
});

test("全員の回線が切れ、先に戻った2人が続けていたところへ、部屋を作った人があとから戻っても、2人の試合は巻き戻らない", () => {
  const v = voyage(291, wifi, 3);
  const [late, ...pair] = v.crew;
  v.underway(9000, () => {
    for (const c of pair) v.sea.isolate(c.id, v.sea.now + 12000);
    v.sea.isolate(late!.id, v.sea.now + 40000);
  });
  v.underway(9000 + 20000, () => pair.forEach((c) => (c.fell = 0)));
  v.underway(9000 + 39000, () => expect(united(pair)).toBe(true));
  v.sea.sail(6000 + 9000 + 40000 + 5000);
  expect(pair.map((c) => c.fell)).toEqual([0, 0]);
  expect(united(v.crew)).toBe(true);
  expect(late!.room.hosting).toBe(false);
});

const roles = (crew: Sailor[]): [Sailor[], Sailor[]] => [crew.filter((c) => seatOf(c) >= 0), crew.filter((c) => seatOf(c) < 0)];

test("ページの置き場所に誰も届かないとき、1人だけ離れた選手より、見学者と一緒にいた選手の試合が残る", () => {
  const v = voyage(301, wifi, 5);
  v.sea.mute = true;
  let kept: Sailor[] = [];
  v.underway(9000, () => {
    const [[, player, ...lost], [guest]] = roles(v.crew);
    kept = [player!, guest!];
    for (const x of lost) falls(v, x);
  });
  v.underway(12000, () => v.sea.isolate(v.crew[0]!.id, v.sea.now + 15000));
  v.sea.sail(6000 + 12000 + 15000 + 5000);
  expect(kept.map((c) => c.fell)).toEqual([0, 0]);
  expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
});

test("ほかの選手が抜けて見学者だけが残った部屋で、選手の回線が切れて戻っても、選手の試合が残る", () => {
  const v = voyage(311, wifi, 6);
  const [player] = v.crew;
  v.underway(9000, () => {
    for (const x of roles(v.crew)[0].slice(1)) falls(v, x);
  });
  v.underway(11000, () => expect(player!.room.online).toBe(true));
  v.underway(12000, () => v.sea.isolate(player!.id, v.sea.now + 15000));
  v.underway(15000, () => expect(player!.room.online).toBe(false));
  v.sea.sail(6000 + 12000 + 15000 + 5000);
  expect([player!.fell, dropped(player!, seatOf(player!))]).toEqual([0, 0]);
  expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
});

test("3人の途中で、1人の声が誰にも届かないあいだに、まとめ役の人に1秒だけ何も届かなくなっても、残りの1人の入力は消えない", () => {
  for (const seed of [281, 282, 283]) {
    const v = voyage(seed, wifi, 3);
    const [host, mute, other] = v.crew;
    v.underway(9000, () => breaks(6000, "声")(v, mute!));
    v.underway(11500, () => breaks(1000, "耳")(v, host!));
    v.sea.sail(6000 + 9000 + 6000 + 3000);
    expect(host!.room.hosting).toBe(true);
    expect(dropped(other!, seatOf(other!)), `${seed}`).toBe(0);
  }
});

test.each([1700, 2300, 3400])("1人が抜けたあと、まとめ役の人にだけ%iミリ秒何も届かなくなっても、残りの1人の入力は消えない", (last) => {
  const v = voyage(222, wifi, 3);
  const [lost, deaf, other] = v.crew;
  v.underway(4000, () => falls(v, lost!));
  v.underway(16000, () => {
    expect(other!.room.host).toBe(deaf!.room.no);
    breaks(last, "耳")(v, deaf!);
  });
  v.sea.sail(6000 + 16000 + last + 4000);
  expect(dropped(other!, seatOf(other!))).toBe(0);
});

test("1対1で、まとめ役でない人の声だけが届かなくなっても、まとめ役を奪い合わず、相手の試合は巻き戻らない", () => {
  const v = voyage(223, wifi, 2);
  const [host, mute] = v.crew;
  v.underway(9000, () => breaks(4000, "声")(v, mute!));
  v.sea.sail(6000 + 9000 + 4000 + 4000);
  expect([host!.fell, host!.room.reigns, dropped(host!, seatOf(host!))]).toEqual([0, 1, 0]);
});

test("部屋を作った人がページをすばやく読み直しても、ほかの3人の試合は巻き戻らない", () => {
  for (const last of [900, 1100, 1300]) {
    const v = voyage(224, wifi, 4);
    const [host, ...rest] = v.crew;
    v.underway(9000, () => reloads(last)(v, host!));
    v.underway(9000 + 1500, () => expect(united(v.crew)).toBe(true));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(rest.map((c) => c.fell)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
  }
});

test("まとめ役の回線が1.2秒あまり途切れ、引き継ぎと戻りがすれ違っても、0.5秒で全員が同じ人に従う", () => {
  for (let last = 1190; last <= 1640; last += 30) {
    const v = voyage(225, wifi, 4);
    v.underway(9000, () => v.sea.isolate(v.crew[0]!.id, v.sea.now + last));
    v.sea.sail(6000 + 9000 + last + 500);
    expect(united(v.crew), `${last}`).toBe(true);
  }
});

test("部屋を作った人の PC が20秒眠り、起きてから3秒のあいだ1人で進んでも、続けていた相手の試合は巻き戻らない", () => {
  const v = voyage(226, wifi, 2);
  const [still, awake] = v.crew;
  v.underway(9000, () => {
    still!.doze(20000);
    v.sea.cut(still!.id, awake!.id, v.sea.now + 23000);
  });
  v.sea.sail(6000 + 9000 + 23000 + 4000);
  expect([awake!.fell, dropped(awake!, seatOf(awake!))]).toEqual([0, 0]);
});

test("ページの置き場所に誰も届かないときでも、部屋を作った人が消えたら、つながっている2人が1.5秒で引き継いで続ける", () => {
  const v = voyage(211, wifi, 3);
  const [lost, ...rest] = v.crew;
  v.underway(9000, () => {
    for (const c of v.crew) v.sea.fail(c.id, 1e9);
    falls(v, lost!);
  });
  v.underway(10500, () => expect(rest.map((c) => c.room.host)).toEqual(rest.map(() => rest[0]!.room.no)));
  finish(v, rest);
  alike(rest);
  for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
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

test.each(sides)("4人の途中で%s の PC が10秒眠り、ブラウザの時計も止まっても、ほかの3人の試合は戻らず、本人はすぐ追いつく", (_, i) => {
  const v = voyage(191 + i, wifi, 4);
  const still = v.crew[i]!;
  const awake = v.crew.filter((c) => c !== still);
  v.underway(9000, () => still.doze(10000));
  const phase = (c: Sailor): number => c.room.bout!.phase(c.clock());
  v.underway(19500, () => expect(Math.abs(phase(still) - phase(awake[0]!))).toBeLessThan(4));
  finish(v);
  alike(v.crew);
  expect(awake[0]!.fell).toBe(0);
  for (const c of awake) expect(dropped(c, seatOf(c))).toBe(0);
});

test.each(sides)("試合の途中で%s の PC の日時が直されても、何も変わらない", (_, i) => {
  const v = voyage(197 + i, wifi, 4);
  v.underway(9000, () => (v.crew[i]!.leap = 3600000));
  v.underway(15000, () => (v.crew[i]!.leap = 0));
  finish(v);
  alike(v.crew);
  for (const c of v.crew) expect([c.room.host, dropped(c, seatOf(c))]).toEqual([1, 0]);
});

test.each(sides)("1対1の途中で%s の PC が2分眠り、ブラウザの時計も止まっていても、相手が1人で続けた分は巻き戻らない", (_, i) => {
  const v = voyage(181 + i, wifi, 2, { sight: true });
  const [still, awake] = [v.crew[i]!, v.crew[1 - i]!];
  v.underway(9000, () => still.doze(120000));
  v.underway(14000, () => v.sea.sever(still.id, awake.id));
  v.underway(129900, () => expect([awake.endings.length, awake.room.table!.bout]).toEqual([1, null]));
  v.underway(139000, () => v.sea.connect(still.id, awake.id));
  v.sea.sail(160000);
  expect(awake.endings.length).toBe(1);
  expect(still.endings.at(-1)?.hash).toBe(awake.endings[0]!.hash);
  expect([still, awake].map((c) => c.room.table!.members.length)).toEqual([2, 2]);
  expect(still.room.host).toBe(awake.room.no);
});

test.each(sides)("%s だけが切り上げを選んだ試合は、もう片方の回線が3秒途切れても終わらない", (_, i) => {
  const v = voyage(161 + i, wifi, 2);
  const [bored, eager] = [v.crew[i]!, v.crew[1 - i]!];
  v.underway(4000, () => bored.wish({ do: "drop", bout: bored.room.table!.bout!.id, on: true }));
  v.underway(8000, () => v.sea.isolate(eager.id, v.sea.now + 3000));
  finish(v);
  alike(v.crew);
});

test("切れていた人が一瞬だけ戻ってまた切れ、どちらの戻りぎわにもまとめ役の声が途切れていても、残りの人の試合は巻き戻らない", () => {
  const v = voyage(240, wifi, 3);
  const [late, ...rest] = v.crew;
  const part = (last: number): void => rest.forEach((c) => v.sea.cut(late!.id, c.id, v.sea.now + last));
  const hush = (last: number): void => {
    const [host, other] = rest[0]!.room.hosting ? rest : rest.toReversed();
    v.sea.block(host!.id, other!.id, v.sea.now + last);
  };
  v.underway(3000, () => v.sea.isolate(late!.id, v.sea.now + 2500));
  v.underway(9000, () => part(5000));
  v.underway(13400, () => hush(950));
  v.underway(14300, () => part(3000));
  v.underway(16700, () => hush(700));
  v.sea.sail(6000 + 22000);
  expect(united(v.crew)).toBe(true);
  expect(rest.map((c) => c.fell)).toEqual([0, 0]);
});

test("2人と2人に分かれた回線がつながり直すと、0.6秒で同じ人に従い、1つの試合に戻る", () => {
  const v = voyage(51, wifi, 4);
  v.underway(15000, () => {
    for (const a of ["a", "b"]) for (const b of ["c", "d"]) v.sea.cut(a, b, v.sea.now + 4000);
  });
  v.underway(15000 + 4000 + 600, () => expect(united(v.crew)).toBe(true));
  finish(v);
  alike(v.crew);
});

test("2人と2人に分かれたあと、まとめ役でない2人の間だけが先につながり直しても、その2人が伝えて、3秒で同じ人に従う", () => {
  const v = voyage(52, wifi, 4);
  v.underway(15000, () => {
    for (const a of ["a", "b"]) for (const b of ["c", "d"]) v.sea.cut(a, b, v.sea.now + (a === "b" && b === "d" ? 4000 : 14000));
  });
  v.underway(15000 + 4000 + 3000, () => expect(united(v.crew)).toBe(true));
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
  v.underway(9000, () => falls(v, v.crew[i]!));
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
    v.sea.heal("b");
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
  alike(v.crew, true);
  expect(v.crew[i]!.bouts.at(-1)!.mended).toBe(1);
});

test("受け取った記録が途中から違っていても、まとめ役の記録を取り直して、全員が同じ結果になる", () => {
  const v = voyage(97, wifi, 2);
  v.underway(9000, () => {
    const b = v.crew[1]!.room.bout!;
    const read = b.read.bind(b);
    b.read = (...packet) => {
      const { final } = b;
      read(...packet);
      if (b.mended) return;
      for (let f = final; f < b.final; f++) b.tape[seatOf(v.crew[0]!)]!.put(f, NEUTRAL + 1);
    };
  });
  finish(v);
  alike(v.crew, true);
  expect(v.crew[1]!.bouts.at(-1)!.mended).toBe(1);
});

test("部屋が分かれているあいだに見学者が見た決着が、合流のあとで届き、その見学者が抜けても、結果が人によって違ったことにはならない", () => {
  const v = voyage(100, wifi, 5);
  v.sea.sail(5000);
  const [host] = v.crew;
  const late = v.crew.find((c) => c.room.no === 5)!;
  const four = v.crew.filter((c) => c !== late);
  v.underway(9000, () => {
    const wish = { do: "done", verdict: { bout: host!.room.bout!.plan.id, winner: 1, hash: 7 }, seal: 7 };
    late.room.wire.sure(host!.id, JSON.stringify({ k: "wish", id: late.id, hops: 0, asked: [{ n: host!.room.member(5)!.heard + 1, wish }] }));
  });
  v.underway(9500, () => falls(v, late));
  finish(v, four);
  alike(four);
});

test("名簿から外れた見学者が決着のあとに戻っても、まとめ役を名乗らず、記録の残りを受け取って同じ結果を見る", () => {
  const v = voyage(98, wifi, 5);
  v.sea.sail(5000);
  const late = v.crew.find((c) => c.room.no === 5)!;
  const four = v.crew.filter((c) => c !== late);
  v.underway(9000, () => four.forEach((o) => v.sea.block(late.id, o.id, 1e9)));
  v.underway(20000, () => {
    expect(late.room.me).toBeUndefined();
    for (const o of four) v.sea.sever(o.id, late.id);
  });
  finish(v, four);
  const { reigns } = four[0]!.room;
  v.sea.heal(late.id);
  for (const o of four) v.sea.connect(o.id, late.id);
  v.sea.sail(v.sea.now + 12000);
  alike(v.crew);
  expect(late.room.reigns).toBe(reigns);
});

test("名簿から外れた見学者が、そのあいだに別の記録へ合わせた部屋へ戻っても、入り直して同じ結果を見る", () => {
  const v = voyage(99, wifi, 6);
  v.sea.sail(5000);
  const [first, second, third, fourth, late, mate] = [1, 2, 3, 4, 5, 6].map((no) => v.crew.find((c) => c.room.no === no)!);
  v.underway(9000, () => {
    for (const c of v.crew) if (c !== late) v.sea.block(late!.id, c.id, v.sea.now + 17000);
  });
  v.underway(14000, () => {
    for (const a of [first, late, mate]) for (const b of [second, third, fourth]) v.sea.cut(a!.id, b!.id, v.sea.now + 7000);
  });
  v.underway(20500, () => expect([late!.room.me, late!.room.host, second!.room.hosting]).toEqual([undefined, 1, true]));
  v.underway(22500, () => expect(first!.room.host).toBe(2));
  finish(v);
  alike(v.crew);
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
