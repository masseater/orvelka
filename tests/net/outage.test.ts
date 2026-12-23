import { expect, test } from "vitest";
import { NEUTRAL } from "../../src/sim/input.ts";
import { Sailor } from "./sailor.ts";
import { type Voyage, alike, autos, dropped, fibre, finish, phone, seatOf, voyage, wifi } from "./voyage.ts";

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

interface Log {
  back: number;
}

function rolls(c: Sailor): Log {
  const log = { back: 0 };
  const { room } = c;
  const tick = room.tick.bind(room);
  let most = 0;
  room.tick = () => {
    tick();
    const final = room.bout?.final ?? 0;
    if (final < most) log.back = Math.max(log.back, most - final);
    most = Math.max(most, final);
  };
  return log;
}

test.each([2, 3, 4])("%i人の途中で、部屋を作った人の回線が3秒か10秒切れて戻っても、続けていた人の試合は巻き戻らず、入力も消えない", (n) => {
  for (const [seed, last] of [[501, 3000], [502, 3000], [503, 10000], [504, 10000], [505, 10000]] as const) {
    const v = voyage(seed, wifi, n);
    const [host, ...rest] = v.crew;
    const logs = rest.map(rolls);
    v.underway(9000, () => v.sea.isolate(host!.id, v.sea.now + last));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
    expect(new Set(v.crew.map((c) => c.room.host))).toEqual(new Set([rest[0]!.room.host]));
  }
});

test.each([[2, 0], [2, 1500], [2, 3000], [3, 0], [4, 1500], [4, 3000]])("%i人の途中で、部屋を作った人の回線が切れ、%iミリ秒あとに PC も眠っても、続けていた人の試合は巻き戻らない", (n, lead) => {
  const v = voyage(511, phone, n);
  const [host, ...rest] = v.crew;
  const logs = rest.map(rolls);
  v.underway(9000, () => v.sea.isolate(host!.id, v.sea.now + lead + 8000));
  v.underway(9000 + lead, () => host!.doze(8000));
  v.sea.sail(6000 + 9000 + lead + 8000 + 5000);
  expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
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

const united = (crew: Sailor[]): boolean => {
  const [host, ...rest] = crew.filter((c) => c.room.hosting);
  return !!host && !rest.length && crew.every((c) => c.room.host === host.room.no);
};

test("4人の途中で、まとめ役の人にだけ何も届かなくなっても、ほかの3人は3秒以内に引き継ぎ、試合は巻き戻らず、入力も消えない", () => {
  for (const web of [false, true]) {
    const v = voyage(221, wifi, 4);
    const [host, ...rest] = v.crew;
    const logs = rest.map(rolls);
    v.underway(9000, () => {
      if (!web) v.sea.fail(host!.id, v.sea.now + 5000);
      for (const c of rest) v.sea.block(c.id, host!.id, v.sea.now + 5000);
    });
    v.underway(9000 + 2800, () => expect([united(rest), rest[0]!.room.host]).toEqual([true, 2]));
    v.sea.sail(6000 + 9000 + 5000 + 4000);
    expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
  }
});

test("4人の途中で、まとめ役の人にだけ1秒あまり何も届かなくなっても、戻ったときに、ほかの3人の入力は消えない", () => {
  for (const last of [900, 1200, 1500]) for (const seed of [231, 232, 233]) {
    const v = voyage(seed, wifi, 4);
    const [host, ...rest] = v.crew;
    v.underway(9000, () => {
      v.sea.fail(host!.id, v.sea.now + last);
      for (const c of rest) v.sea.block(c.id, host!.id, v.sea.now + last);
    });
    v.sea.sail(6000 + 9000 + last + 3000);
    expect(host!.room.hosting).toBe(true);
    expect(rest.map((c) => dropped(c, seatOf(c))), `${last} ${seed}`).toEqual([0, 0, 0]);
  }
});

test.each([[3, 1500], [3, 3000], [3, 12000], [4, 1500], [4, 3000], [4, 12000]])("%i人の途中で、まとめ役ともう1人の回線が%iミリ秒そろって切れ、先に2人どうしがつながり直しても、続けていた人の試合は巻き戻らない", (n, last) => {
  for (const seed of [241, 242]) {
    const v = voyage(seed, wifi, n);
    const [a, b, ...rest] = v.crew;
    const logs = rest.map(rolls);
    v.underway(9000, () => {
      const back = v.sea.now + last;
      for (const c of [a!, b!]) v.sea.isolate(c.id, back + 400);
      v.sea.cut(a!.id, b!.id, back);
    });
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c))).toBe(0);
    expect(united(v.crew)).toBe(true);
  }
});

function house(v: Voyage, inside: Sailor[], last: number): void {
  for (const c of inside) v.sea.isolate(c.id, v.sea.now + last);
  for (const [i, c] of inside.entries()) for (const o of inside.slice(i + 1)) v.sea.cut(c.id, o.id, 0);
}

test.each([3, 4])("%i人の途中で、同じ家にいるまとめ役ともう1人が、互いにはつながったまま外とだけ切れても、続けていた人の試合は巻き戻らない", (n) => {
  for (const last of [1500, 3000, 12000]) {
    const v = voyage(251, wifi, n);
    const rest = v.crew.slice(2);
    const logs = rest.map(rolls);
    v.underway(9000, () => house(v, v.crew.slice(0, 2), last));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(logs.map((l) => l.back), `${last}`).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c)), `${last}`).toBe(0);
    expect(united(v.crew)).toBe(true);
  }
});

test.each([3, 4])("%i人の途中で、同じ家にいるまとめ役ともう1人が、1秒前後だけ外と切れても、戻って0.3秒で全員が同じ人に従い、続けていた人の操作は15コマまでしか消えない", (n) => {
  for (const last of [900, 1100, 1300]) {
    const v = voyage(251, wifi, n);
    v.underway(9000, () => house(v, v.crew.slice(0, 2), last));
    v.underway(9000 + last + 300, () => expect(united(v.crew), `${last}`).toBe(true));
    v.sea.sail(6000 + 9000 + last + 5000);
    for (const c of v.crew.slice(2)) expect(dropped(c, seatOf(c)), `${last}`).toBeLessThanOrEqual(15);
  }
});

test.each([300, 700, 1100])("まとめ役が落ちて%iミリ秒後に、残った人の一部の回線がそろって切れて戻っても、切れなかった人の試合は巻き戻らない", (gap) => {
  for (const [n, out] of [[3, [0]], [3, [1]], [4, [0]], [4, [0, 1]], [4, [1, 2]]] as const) {
    const v = voyage(261, wifi, n);
    let rest: Sailor[] = [];
    let logs: Log[] = [];
    v.underway(9000, () => {
      const [host, ...line] = [...v.crew].sort((x, y) => x.room.no - y.room.no);
      rest = line.filter((_, i) => !(out as readonly number[]).includes(i));
      logs = rest.map(rolls);
      host!.dead = true;
      v.sea.vanish(host!.id);
      v.sea.at(v.sea.now + gap, () => house(v, line.filter((c) => !rest.includes(c)), 15000));
    });
    v.sea.sail(6000 + 9000 + gap + 15000 + 5000);
    expect(logs.map((l) => l.back), `${n} ${out}`).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c)), `${n} ${out}`).toBe(0);
    expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
  }
});

test("まとめ役の画面が固まって代わり、全員がそろったすぐあとに、新しいまとめ役の回線が切れて戻っても、残った人の試合は巻き戻らない", () => {
  for (let gap = 0; gap <= 1200; gap += 200) {
    const v = voyage(273, wifi, 4);
    let lost: Sailor | undefined;
    let logs: Log[] = [];
    v.underway(9000, () => (v.crew[0]!.frozen = v.sea.now + 1750));
    v.underway(9000 + 1750 + gap, () => {
      lost = v.crew.find((c) => c.room.hosting && c !== v.crew[0]);
      logs = v.crew.filter((c) => c !== lost).map(rolls);
      v.sea.isolate(lost!.id, v.sea.now + 15000);
    });
    v.sea.sail(6000 + 9000 + 1750 + gap + 15000 + 5000);
    expect(logs.map((l) => l.back), `${gap}`).toEqual([0, 0, 0]);
    expect(united(v.crew), `${gap}`).toBe(true);
  }
});

test.each([["届いた分を先に読む", 1], ["先に1コマ進める", 0]])("まとめ役の画面が固まっているあいだに、回線の切れていた人が戻っても、%sブラウザで、残りの人の試合は巻き戻らない", (_, order) => {
  for (const nap of [700, 1100, 1300, 1500]) {
    const v = voyage(277, wifi, 4);
    const [host, late, ...rest] = v.crew;
    const logs = [host!, ...rest].map(rolls);
    v.underway(9000, () => v.sea.isolate(late!.id, v.sea.now + 10000));
    v.underway(18600, () => (host!.frozen = Math.floor((v.sea.now + nap) / 2) * 2 + order));
    v.sea.sail(6000 + 9000 + 10000 + 4000);
    expect(logs.map((l) => l.back), `${nap}`).toEqual([0, 0, 0]);
    expect(united(v.crew), `${nap}`).toBe(true);
  }
});

const partings = [
  ["落ちて", (v: Voyage, c: Sailor) => {
    c.dead = true;
    v.sea.vanish(c.id);
  }],
  ["部屋を抜けて", (_: Voyage, c: Sailor) => {
    c.dead = true;
    c.room.quit();
  }],
  ["回線が5秒切れて", (v: Voyage, c: Sailor) => v.sea.isolate(c.id, v.sea.now + 5000)],
] as const;

test.each(partings)("回線の切れていた人が戻る直前に、まとめ役が%sも、残りの人の試合は巻き戻らない", (_, part) => {
  for (const n of [3, 4]) for (const lead of [1200, 900, 600, 100]) {
    const v = voyage(275, wifi, n);
    const [host, late, ...rest] = v.crew;
    const logs = rest.map(rolls);
    v.underway(9000, () => v.sea.isolate(late!.id, v.sea.now + 10000));
    v.underway(9000 + 10000 - lead, () => part(v, host!));
    v.sea.sail(6000 + 9000 + 10000 + 5000 + 4000);
    expect(logs.map((l) => l.back), `${n} ${lead}`).toEqual(rest.map(() => 0));
    for (const c of rest) expect(dropped(c, seatOf(c)), `${n} ${lead}`).toBe(0);
    expect(united(v.crew.filter((c) => !c.dead)), `${n} ${lead}`).toBe(true);
  }
});

const mute = (v: Voyage, host: Sailor, until: number): void => v.crew.forEach((c) => c !== host && v.sea.block(host.id, c.id, until));
const deafen = (v: Voyage, host: Sailor, until: number): void => v.crew.slice(1).forEach((c) => c !== host && v.sea.block(c.id, host.id, until));

test.each([
  ["の声だけが1.1秒届かなくなって", 1100, [900, 600, 400], mute],
  ["の声だけが2秒届かなくなって", 2000, [400, 300, 100], mute],
  ["だけに1.7秒何も届かなくなって", 1700, [1400, 1300, 900], deafen],
] as const)("部屋を作った人が戻る直前に、代わったまとめ役%sも、残りの人の試合は巻き戻らない", (_, last, leads, hush) => {
  for (const lead of leads) {
    const v = voyage(275, wifi, 3);
    const [late, ...rest] = v.crew;
    const logs = rest.map((c) => ({ c, log: rolls(c) }));
    v.underway(3000, () => v.sea.isolate(late!.id, v.sea.now + 2500));
    v.underway(9000, () => v.sea.isolate(late!.id, v.sea.now + 10000));
    let host: Sailor;
    v.underway(9000 + 10000 - lead, () => {
      host = rest.find((c) => c.room.hosting)!;
      v.sea.fail(host.id, v.sea.now + last);
      hush(v, host, v.sea.now + last);
    });
    v.sea.sail(6000 + 9000 + 10000 + 5000);
    expect(logs.find(({ c }) => c !== host)!.log.back, `${lead}`).toBe(0);
    expect(united(v.crew), `${lead}`).toBe(true);
  }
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
  v.sea.isolate(late!.id, v.sea.now);
  v.sea.sail(v.sea.now + 9000);
  expect(v.crew.map((c) => c.room.table!.bout?.id)).toEqual(v.crew.map(() => next));
  expect(united(v.crew)).toBe(true);
});

test("まとめ役が2度代わったあとに戻った人へ、その間の記録がまとめて届いても、いちばん長い記録に従い、続けていた人の試合は巻き戻らない", () => {
  const v = voyage(271, wifi, 4);
  const [first, second, ...rest] = v.crew;
  const logs = rest.map(rolls);
  v.underway(9000, () => v.sea.isolate(first!.id, v.sea.now + 16000));
  v.underway(14000, () => {
    second!.dead = true;
    v.sea.vanish(second!.id);
  });
  v.underway(9000 + 16000 + 300, () => expect(united([first!, ...rest])).toBe(true));
  v.sea.sail(6000 + 9000 + 16000 + 4000);
  expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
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
  let logs: Log[] = [];
  v.underway(9000 + 20000, () => (logs = pair.map(rolls)));
  v.underway(9000 + 39000, () => expect(united(pair)).toBe(true));
  v.sea.sail(6000 + 9000 + 40000 + 5000);
  expect(logs.map((l) => l.back)).toEqual([0, 0]);
  expect(united(v.crew)).toBe(true);
  expect(late!.room.hosting).toBe(false);
});

const roles = (crew: Sailor[]): [Sailor[], Sailor[]] => [crew.filter((c) => seatOf(c) >= 0), crew.filter((c) => seatOf(c) < 0)];

test("ページの置き場所に誰も届かないとき、1人だけ離れた選手より、見学者と一緒にいた選手の試合が残る", () => {
  const v = voyage(301, wifi, 5);
  v.sea.mute = true;
  let logs: Log[] = [];
  v.underway(9000, () => {
    const [[, player, ...lost], [guest]] = roles(v.crew);
    logs = [player!, guest!].map(rolls);
    for (const x of lost) {
      x.dead = true;
      v.sea.vanish(x.id);
    }
  });
  v.underway(12000, () => v.sea.isolate(v.crew[0]!.id, v.sea.now + 15000));
  v.sea.sail(6000 + 12000 + 15000 + 5000);
  expect(logs.map((l) => l.back)).toEqual([0, 0]);
  expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
});

test("ほかの選手が抜けて見学者だけが残った部屋で、選手の回線が切れて戻っても、選手の試合が残る", () => {
  const v = voyage(311, wifi, 6);
  const [player] = v.crew;
  const log = rolls(player!);
  v.underway(9000, () => {
    for (const x of roles(v.crew)[0].slice(1)) {
      x.dead = true;
      v.sea.vanish(x.id);
    }
  });
  v.underway(11000, () => expect(player!.room.online).toBe(true));
  v.underway(12000, () => v.sea.isolate(player!.id, v.sea.now + 15000));
  v.underway(15000, () => expect(player!.room.online).toBe(false));
  v.sea.sail(6000 + 12000 + 15000 + 5000);
  expect([log.back, dropped(player!, seatOf(player!))]).toEqual([0, 0]);
  expect(united(v.crew.filter((c) => !c.dead))).toBe(true);
});

test("3人の途中で、1人の声が誰にも届かないあいだに、まとめ役の人に1秒だけ何も届かなくなっても、残りの1人の入力は消えない", () => {
  for (const seed of [281, 282, 283]) {
    const v = voyage(seed, wifi, 3);
    const [host, mute, other] = v.crew;
    v.underway(9000, () => {
      v.sea.fail(mute!.id, v.sea.now + 6000);
      for (const c of [host!, other!]) v.sea.block(mute!.id, c.id, v.sea.now + 6000);
    });
    v.underway(11500, () => {
      v.sea.fail(host!.id, v.sea.now + 1000);
      for (const c of [mute!, other!]) v.sea.block(c.id, host!.id, v.sea.now + 1000);
    });
    v.sea.sail(6000 + 9000 + 6000 + 3000);
    expect(host!.room.hosting).toBe(true);
    expect(dropped(other!, seatOf(other!)), `${seed}`).toBe(0);
  }
});

test("1人が抜けたあと、まとめ役の人にだけ何も届かなくなっても、残りの1人の入力は消えない", () => {
  const v = voyage(222, wifi, 3);
  const [lost, deaf, other] = v.crew;
  v.underway(4000, () => {
    lost!.dead = true;
    v.sea.vanish(lost!.id);
  });
  v.underway(16000, () => {
    expect(other!.room.host).toBe(deaf!.room.no);
    v.sea.fail(deaf!.id, v.sea.now + 3400);
    v.sea.block(other!.id, deaf!.id, v.sea.now + 3400);
  });
  v.sea.sail(6000 + 16000 + 3400 + 4000);
  expect(dropped(other!, seatOf(other!))).toBe(0);
});

test("1対1で、まとめ役でない人の声だけが届かなくなっても、まとめ役を奪い合わず、相手の試合は巻き戻らない", () => {
  const v = voyage(223, wifi, 2);
  const [host, mute] = v.crew;
  const log = rolls(host!);
  v.underway(9000, () => {
    v.sea.fail(mute!.id, v.sea.now + 4000);
    v.sea.block(mute!.id, host!.id, v.sea.now + 4000);
  });
  v.sea.sail(6000 + 9000 + 4000 + 4000);
  expect([log.back, host!.room.reigns, dropped(host!, seatOf(host!))]).toEqual([0, 1, 0]);
});

test("部屋を作った人がページをすばやく読み直しても、ほかの3人の試合は巻き戻らない", () => {
  for (const last of [900, 1100, 1300]) {
    const v = voyage(224, wifi, 4);
    const [host, ...rest] = v.crew;
    const logs = rest.map(rolls);
    v.underway(9000, () => {
      v.sea.vanish(host!.id);
      host!.frozen = v.sea.now + last;
    });
    v.underway(9000 + last, () => {
      host!.reload();
      for (const c of rest) v.sea.connect(c.id, host!.id);
    });
    v.underway(9000 + 1500, () => expect(united(v.crew)).toBe(true));
    v.sea.sail(6000 + 9000 + last + 5000);
    expect(logs.map((l) => l.back)).toEqual(rest.map(() => 0));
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
  const log = rolls(awake!);
  v.underway(9000, () => {
    still!.doze(20000);
    v.sea.cut(still!.id, awake!.id, v.sea.now + 23000);
  });
  v.sea.sail(6000 + 9000 + 23000 + 4000);
  expect([log.back, dropped(awake!, seatOf(awake!))]).toEqual([0, 0]);
});

test("ページの置き場所に誰も届かないときでも、部屋を作った人が消えたら、つながっている2人が引き継いで続ける", () => {
  const v = voyage(211, wifi, 3);
  const [lost, ...rest] = v.crew;
  v.underway(9000, () => {
    for (const c of v.crew) v.sea.fail(c.id, 1e9);
    lost!.dead = true;
    v.sea.vanish(lost!.id);
  });
  v.underway(12000, () => expect(rest.map((c) => c.room.host)).toEqual(rest.map(() => rest[0]!.room.no)));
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
  const log = rolls(awake[0]!);
  v.underway(9000, () => still.doze(10000));
  const phase = (c: Sailor): number => c.room.bout!.phase(c.clock());
  v.underway(19500, () => expect(Math.abs(phase(still) - phase(awake[0]!))).toBeLessThan(4));
  finish(v);
  alike(v.crew);
  expect(log.back).toBe(0);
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
  const logs = rest.map(rolls);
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
  expect(logs.map((l) => l.back)).toEqual([0, 0]);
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
  v.sea.isolate(late.id, v.sea.now);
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
