import { expect, test } from "vite-plus/test";
import {
  expectSameResult,
  expectUnharmed,
  fibre,
  finish,
  followOneHost,
  framesPlayedByCpu,
  lostInputs,
  onlineMatch,
  phone,
  slotOf,
  wifi,
} from "./match.ts";
import { cutHomeFromOutside, losesLine, reloads, sides, vanishes } from "./scenes.ts";

test.each(sides)("%s の回線が3秒途切れても、CPU が代わり、戻って最後まで戦える", (_, i) => {
  const match = onlineMatch(11 + i, wifi, 4);
  match.afterStart(12000, () =>
    match.network.isolate(match.players[i]!.id, match.network.now + 3000),
  );
  finish(match);
  expectSameResult(match.players);
  const n = framesPlayedByCpu(match.players[2]!, slotOf(match.players[i]!));
  expect(n).toBeGreaterThan(30);
  expect(n).toBeLessThan(400);
});

test.each(sides)("%s の回線が1秒ずつ3度途切れても、ほかの3人の入力は捨てられない", (_, i) => {
  const match = onlineMatch(21 + i, fibre, 4);
  for (const at of [9000, 15000, 21000])
    match.afterStart(at, () =>
      match.network.isolate(match.players[i]!.id, match.network.now + 1000),
    );
  finish(match);
  expectSameResult(match.players);
  for (const [k, p] of match.players.entries()) {
    if (k === i) expect(lostInputs(p)).toBeGreaterThan(0);
    else expect(lostInputs(p)).toBe(0);
  }
});

test.each(sides)("%s が消えたら CPU が代わり、残った3人の結果が一致する", (_, i) => {
  const match = onlineMatch(31 + i, wifi, 4);
  const lost = match.players[i]!;
  match.afterStart(15000, () => vanishes(match, lost));
  const rest = match.players.filter((p) => p !== lost);
  finish(match, rest);
  expectSameResult(rest);
  expect(framesPlayedByCpu(rest[0]!, slotOf(rest[0]!))).toBe(0);
  expect(rest[0]!.room.table!.members.length).toBe(3);
});

test.each(sides)("%s がページを読み直しても、同じ席に戻って最後まで戦える", (_, i) => {
  const match = onlineMatch(41 + i, wifi, 4);
  const p = match.players[i]!;
  match.afterStart(20000, () => reloads(4000)(match, p));
  finish(match);
  expectSameResult(match.players);
  expect(p.bouts.length).toBe(2);
  const n = framesPlayedByCpu(match.players[2]!, slotOf(p));
  expect(n).toBeGreaterThan(60);
  expect(n).toBeLessThan(600);
});

test("長く切れていた1人が戻っても、続けて遊んでいた3人の入力は残る", () => {
  const match = onlineMatch(141, wifi, 4);
  const others = match.players.slice(0, 3);
  const late = match.players[3]!;
  match.afterStart(8000, () =>
    others.forEach((other) => match.network.block(late.id, other.id, match.network.now + 21500)),
  );
  match.afterStart(9500, () => match.network.isolate(late.id, match.network.now + 20000));
  finish(match);
  expectSameResult(match.players);
  for (const other of others) expect(lostInputs(other)).toBe(0);
});

test.each([2, 3, 4])(
  "%i人の途中で、部屋を作った人の回線が3秒か10秒切れて戻っても、続けていた人の試合は巻き戻らず、入力も消えない",
  (n) => {
    for (const [seed, last] of [
      [501, 3000],
      [503, 10000],
    ] as const) {
      const match = onlineMatch(seed, wifi, n);
      const [host, ...rest] = match.players;
      match.afterStart(9000, () => match.network.isolate(host!.id, match.network.now + last));
      match.runTo(9000 + last + 5000);
      expectUnharmed(rest);
      expect(new Set(match.players.map((p) => p.room.host))).toEqual(new Set([rest[0]!.room.host]));
    }
  },
);

test.each([
  [2, 0],
  [2, 1500],
  [2, 3000],
  [3, 0],
  [4, 1500],
  [4, 3000],
])(
  "%i人の途中で、部屋を作った人の回線が切れ、%iミリ秒あとに PC も眠っても、続けていた人の試合は巻き戻らない",
  (n, lead) => {
    const match = onlineMatch(511, phone, n);
    const [host, ...rest] = match.players;
    match.afterStart(9000, () => match.network.isolate(host!.id, match.network.now + lead + 8000));
    match.afterStart(9000 + lead, () => host!.sleep(8000));
    match.runTo(9000 + lead + 8000 + 5000);
    expectUnharmed(rest);
  },
);

test.each(sides)(
  "1対1で%s の回線が何度か途切れても、1.2秒までならどちらの入力も消えず、それより長くても相手の入力は消えない",
  (_, i) => {
    const match = onlineMatch(201 + i, wifi, 2);
    const [cutter, other] = [match.players[i]!, match.players[1 - i]!];
    const cut = (last: number) => (): void =>
      match.network.isolate(cutter.id, match.network.now + last);
    for (const [at, last] of [
      [6000, 500],
      [9000, 800],
      [12000, 1150],
    ] as const)
      match.afterStart(at, cut(last));
    match.afterStart(15000, () => expect(match.players.map((p) => lostInputs(p))).toEqual([0, 0]));
    match.afterStart(15000, cut(1700));
    finish(match);
    expectSameResult(match.players);
    expect(lostInputs(other)).toBe(0);
  },
);

test("1対1で、まとめ役でない人の回線が1.4秒切れて戻っても、切れた人の画面の試合は巻き戻らない", () => {
  for (const seed of [701]) {
    const match = onlineMatch(seed, phone, 2);
    const cut = match.players[1]!;
    match.afterStart(3000, () => match.network.isolate(cut.id, match.network.now + 1400));
    match.runTo(3000 + 1400 + 1500);
    expect(cut.rewound, `${seed}`).toBe(0);
  }
});

test("4人の途中で、まとめ役の人にだけ何も届かなくなっても、ほかの3人は3秒以内に引き継ぎ、試合は巻き戻らず、入力も消えない", () => {
  for (const siteStaysReachable of [false, true]) {
    const match = onlineMatch(221, wifi, 4);
    const [host, ...rest] = match.players;
    match.afterStart(9000, () => {
      if (!siteStaysReachable) match.network.cutFromSite(host!.id, match.network.now + 5000);
      for (const p of rest) match.network.block(p.id, host!.id, match.network.now + 5000);
    });
    match.afterStart(9000 + 2800, () =>
      expect([followOneHost(rest), rest[0]!.room.host]).toEqual([true, 2]),
    );
    match.runTo(9000 + 5000 + 4000);
    expectUnharmed(rest);
  }
});

test("途中で、切れていた人が戻ったすぐあとに、まとめ役の声だけが途切れても、戻った人が継ぎ、続けていた人の試合は巻き戻らない。別の人が切れたままでも同じ", () => {
  for (const seed of [251])
    for (const n of [4, 5]) {
      const match = onlineMatch(seed, wifi, n);
      const [host, heir, ...others] = match.players;
      const rest = others.slice(0, 2);
      const lost = others[2];
      if (lost)
        match.afterStart(8000, () => match.network.isolate(lost.id, Number.POSITIVE_INFINITY));
      match.afterStart(9000, () => match.network.isolate(heir!.id, match.network.now + 3000));
      match.afterStart(14000, () =>
        match.players.forEach(
          (p) => p !== host && match.network.block(host!.id, p.id, match.network.now + 3000),
        ),
      );
      match.afterStart(16500, () => expect(rest.map((p) => p.room.host)).toEqual([2, 2]));
      match.runTo(14000 + 3000 + 4000);
      expect(followOneHost([host!, heir!, ...rest])).toBe(true);
      expectUnharmed(rest, `${seed} ${n}人`);
    }
});

test("4人の途中で、まとめ役の人にだけ1秒あまり何も届かなくなっても、戻ったときに、ほかの3人の入力は消えない", () => {
  for (const last of [900, 1500])
    for (const seed of [231]) {
      const match = onlineMatch(seed, wifi, 4);
      const [host, ...rest] = match.players;
      match.afterStart(9000, () => losesLine(last, "耳")(match, host!));
      match.runTo(9000 + last + 3000);
      expect(host!.room.isHost).toBe(true);
      expect(
        rest.map((p) => lostInputs(p)),
        `${last} ${seed}`,
      ).toEqual([0, 0, 0]);
    }
});

test.each([
  [3, 1500],
  [3, 12000],
  [4, 1500],
  [4, 12000],
])(
  "%i人の途中で、まとめ役ともう1人の回線が%iミリ秒そろって切れ、先に2人どうしがつながり直しても、続けていた人の試合は巻き戻らない",
  (n, last) => {
    for (const seed of [241]) {
      const match = onlineMatch(seed, wifi, n);
      const [a, b, ...rest] = match.players;
      match.afterStart(9000, () => {
        const back = match.network.now + last;
        cutHomeFromOutside(match, [a!, b!], last + 400);
        match.network.cut(a!.id, b!.id, back);
      });
      match.runTo(9000 + last + 5000);
      expectUnharmed(rest);
      expect(followOneHost(match.players)).toBe(true);
    }
  },
);

test.each([3, 4])(
  "%i人の途中で、同じ家にいるまとめ役ともう1人が、互いにはつながったまま外とだけ切れても、続けていた人の試合は巻き戻らない",
  (n) => {
    for (const last of [1500, 12000]) {
      const match = onlineMatch(251, wifi, n);
      const rest = match.players.slice(2);
      match.afterStart(9000, () => cutHomeFromOutside(match, match.players.slice(0, 2), last));
      match.runTo(9000 + last + 5000);
      expectUnharmed(rest, `${last}`);
      expect(followOneHost(match.players)).toBe(true);
    }
  },
);

test.each([3, 4])(
  "%i人の途中で、同じ家にいるまとめ役ともう1人が、1秒前後だけ外と切れても、戻って0.3秒で全員が同じ人に従い、続けていた人の操作は消えない",
  (n) => {
    for (const last of [700, 1100, 1300]) {
      const match = onlineMatch(251, wifi, n);
      match.afterStart(9000, () => cutHomeFromOutside(match, match.players.slice(0, 2), last));
      match.afterStart(9000 + last + 300, () =>
        expect(followOneHost(match.players), `${last}`).toBe(true),
      );
      match.runTo(9000 + last + 5000);
      for (const p of match.players.slice(2)) expect(lostInputs(p), `${last}`).toBe(0);
    }
  },
);

test.each([1500, 6700, 12000])(
  "3人の途中で、同じ家にいる2人が、互いにはつながったまま外とだけ%iミリ秒切れても、1人で続けたまとめ役の試合は巻き戻らず、入力も消えない",
  (last) => {
    for (const seed of [251]) {
      const match = onlineMatch(seed, wifi, 3);
      const [host, ...pair] = match.players;
      match.afterStart(9000, () => cutHomeFromOutside(match, pair, last));
      match.runTo(9000 + last + 5000);
      expect([host!.rewound, lostInputs(host!), followOneHost(match.players)], `${seed}`).toEqual([
        0,
        0,
        true,
      ]);
    }
  },
);

test.each([
  ["まとめ役でない2人", [1, 2]],
  ["まとめ役のいる2人", [0, 1]],
] as const)(
  "同じ家にいる%sの回線が、どちらの側も決着したあとで戻っても、1人で続けた人の結果は変わらない",
  (_, pair) => {
    const match = onlineMatch(255, wifi, 3, { playsBack: true });
    const inside = pair.map((i) => match.players[i]!);
    const alone = match.players.find((p) => !inside.includes(p))!;
    match.afterStart(9000, () => cutHomeFromOutside(match, inside, 1e9));
    expect(match.network.run(200000, () => match.players.every((p) => p.endings.length))).toBe(
      true,
    );
    match.network.run(match.network.now + 12000);
    const [end] = alone.endings;
    for (const p of inside) match.network.heal(p.id);
    match.network.run(match.network.now + 30000);
    expect([alone.rewound, alone.endings, followOneHost(match.players)]).toEqual([0, [end], true]);
    expect(inside.map((p) => p.endings.at(-1)!.hash)).toEqual(inside.map(() => end!.hash));
  },
);

test.each([
  ["まとめ役でない2人", [1, 2]],
  ["まとめ役のいる2人", [0, 1]],
] as const)(
  "同じ家にいる%sが、回線の切れたまま決着して次の試合を始め、その途中で戻っても、始めた試合は巻き戻らない",
  (_, pair) => {
    const match = onlineMatch(255, wifi, 3);
    const inside = pair.map((i) => match.players[i]!);
    match.afterStart(9000, () => cutHomeFromOutside(match, inside, 1e9));
    expect(
      match.network.run(200000, () =>
        match.players.every((p) => p.endings.length && !p.room.table!.bout),
      ),
    ).toBe(true);
    match.network.run(match.network.now + 9000);
    for (const p of inside) p.request({ do: "ready", ready: true });
    expect(
      match.network.run(match.network.now + 20000, () =>
        inside.every((p) => p.room.boutIsRunning && p.room.bout!.decidedUntil > 600),
      ),
    ).toBe(true);
    const next = inside[0]!.room.table!.bout!.id;
    for (const p of inside) {
      p.rewound = 0;
      match.network.heal(p.id);
    }
    match.network.run(match.network.now + 6000);
    expect(inside.map((p) => p.rewound)).toEqual([0, 0]);
    expect(match.players.map((p) => p.room.table!.bout?.id)).toEqual([next, next, next]);
    expect(followOneHost(match.players)).toBe(true);
  },
);

test("3人の途中で、切れていた人が戻ってまとめ役が記録をまとめ直した直後に、その2人の家の回線が切れても、1人で続けた人の試合は巻き戻らない", () => {
  for (const seed of [257])
    for (const gap of [20, 40]) {
      const match = onlineMatch(seed, wifi, 3);
      const [host, late, alone] = match.players;
      for (const other of [host!, alone!]) {
        match.network.setQuality(other.id, late!.id, { delay: 150 });
        match.network.setQuality(late!.id, other.id, { delay: 150 });
      }
      match.afterStart(9000, () => match.network.isolate(late!.id, match.network.now + 2200));
      expect(match.network.run(20000, () => host!.room.reignCount > 1)).toBe(true);
      match.network.run(match.network.now + gap);
      alone!.rewound = 0;
      cutHomeFromOutside(match, [host!, late!], 12000);
      match.network.run(match.network.now + 12000 + 5000);
      expect(
        [alone!.rewound, lostInputs(alone!), followOneHost(match.players)],
        `${seed} ${gap}`,
      ).toEqual([0, 0, true]);
    }
});

test("回線の切れた人が、消えたまとめ役に代わった人の部屋へ戻ったあとで、今度はその代わった人の回線が切れても、残った1人の試合は巻き戻らない", () => {
  for (const seed of [261]) {
    const match = onlineMatch(seed, wifi, 3);
    const [host, heir, back] = match.players;
    match.afterStart(9000, () => match.network.isolate(back!.id, match.network.now + 3000));
    match.afterStart(10000, () => vanishes(match, host!));
    match.afterStart(14000, () => {
      back!.rewound = 0;
      match.network.isolate(heir!.id, match.network.now + 12000);
    });
    match.runTo(14000 + 12000 + 5000);
    expect([back!.rewound, followOneHost([heir!, back!])], `${seed}`).toEqual([0, true]);
  }
});
