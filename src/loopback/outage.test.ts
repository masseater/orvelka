import { expect, test } from "vite-plus/test";
import { NEUTRAL } from "#/sim/index.ts";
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
  type OnlineMatch,
} from "./match.ts";
import { Player } from "./player.ts";
import {
  HEIR_RETURNS,
  freezes,
  hostFailsAroundReturn,
  hostFailsWhileHeirReturns,
  leaves,
  losesLine,
  reloads,
  vanishes,
  type Trouble,
} from "./scenes.ts";

const sides = [
  ["参加した側", 1],
  ["部屋を作った側", 0],
] as const;
const byRoomNumber = (a: Player, b: Player): number => a.room.no - b.room.no;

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
      [502, 3000],
      [503, 10000],
      [504, 10000],
      [505, 10000],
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
  for (const seed of [701, 704, 705]) {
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
  for (const seed of [251, 252, 253])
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
  for (const last of [900, 1200, 1500])
    for (const seed of [231, 232, 233]) {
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
  [3, 3000],
  [3, 12000],
  [4, 1500],
  [4, 3000],
  [4, 12000],
])(
  "%i人の途中で、まとめ役ともう1人の回線が%iミリ秒そろって切れ、先に2人どうしがつながり直しても、続けていた人の試合は巻き戻らない",
  (n, last) => {
    for (const seed of [241, 242]) {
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

function cutHomeFromOutside(match: OnlineMatch, inside: Player[], last: number): void {
  const until = match.network.now + last;
  for (const p of inside) {
    match.network.cutFromSite(p.id, until);
    for (const other of match.players)
      if (!inside.includes(other)) match.network.cut(p.id, other.id, until);
  }
}

test.each([3, 4])(
  "%i人の途中で、同じ家にいるまとめ役ともう1人が、互いにはつながったまま外とだけ切れても、続けていた人の試合は巻き戻らない",
  (n) => {
    for (const last of [1500, 3000, 12000]) {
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
    for (const last of [700, 900, 1100, 1300]) {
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

test.each([1500, 2100, 6700, 12000])(
  "3人の途中で、同じ家にいる2人が、互いにはつながったまま外とだけ%iミリ秒切れても、1人で続けたまとめ役の試合は巻き戻らず、入力も消えない",
  (last) => {
    for (const seed of [251, 252]) {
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
  for (const seed of [257, 258])
    for (const gap of [20, 30, 40]) {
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
  for (const seed of [261, 262]) {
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

test.each([300, 700, 1100])(
  "まとめ役が落ちて%iミリ秒後に、残った人の一部の回線がそろって切れて戻っても、切れなかった人の試合は巻き戻らない",
  (gap) => {
    for (const [n, out] of [
      [3, [0]],
      [3, [1]],
      [4, [0]],
      [4, [0, 1]],
      [4, [1, 2]],
    ] as const) {
      const match = onlineMatch(261, wifi, n);
      let rest: Player[] = [];
      match.afterStart(9000, () => {
        const [host, ...line] = [...match.players].sort(byRoomNumber);
        rest = line.filter((_, i) => !(out as readonly number[]).includes(i));
        vanishes(match, host!);
        match.network.at(match.network.now + gap, () =>
          cutHomeFromOutside(
            match,
            line.filter((p) => !rest.includes(p)),
            15000,
          ),
        );
      });
      match.runTo(9000 + gap + 15000 + 5000);
      expectUnharmed(rest, `${n} ${out}`);
      expect(followOneHost(match.players.filter((p) => !p.dead))).toBe(true);
    }
  },
);

test("まとめ役の画面が固まって代わり、全員がそろったすぐあとに、新しいまとめ役の回線が切れて戻っても、残った人の試合は巻き戻らない", () => {
  for (let gap = 0; gap <= 1200; gap += 200) {
    const match = onlineMatch(273, wifi, 4);
    let lost: Player | undefined;
    match.afterStart(9000, () => (match.players[0]!.frozenUntil = match.network.now + 1750));
    match.afterStart(9000 + 1750 + gap, () => {
      lost = match.players.find((p) => p.room.isHost && p !== match.players[0]);
      for (const p of match.players) p.rewound = 0;
      match.network.isolate(lost!.id, match.network.now + 15000);
    });
    match.runTo(9000 + 1750 + gap + 15000 + 5000);
    expect(
      match.players.filter((p) => p !== lost).map((p) => p.rewound),
      `${gap}`,
    ).toEqual([0, 0, 0]);
    expect(followOneHost(match.players), `${gap}`).toBe(true);
  }
});

const UNHARMED = { rewound: 0, lostInputs: 0, united: true };

const times = (from: number, to: number, step: number): number[] =>
  Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);

test.each<[string, readonly number[], boolean, readonly number[], Trouble]>([
  ["まとめ役が落ちて", [3, 4], false, [-1200, -900, -600, -100], vanishes],
  ["まとめ役が部屋を抜けて", [3, 4], false, [-1200, -900, -600, -100], leaves],
  ["まとめ役の回線が5秒切れて", [3, 4], false, [-1200, -900, -600, -100], losesLine(5000)],
  [
    "代わったまとめ役の声だけが1.1秒届かなくなって",
    [3],
    true,
    [-900, -600, -400],
    losesLine(1100, "声"),
  ],
  [
    "代わったまとめ役の声だけが2秒届かなくなって",
    [3],
    true,
    [-400, -300, -100],
    losesLine(2000, "声"),
  ],
  [
    "代わったまとめ役にだけ1.7秒何も届かなくなって",
    [3],
    true,
    [-1400, -1300, -900],
    losesLine(1700, "耳"),
  ],
  ["まとめ役の画面が1.3秒固まって", [4], false, [-1300, -800, -300], freezes(1300, "描く")],
  [
    "まとめ役の画面が1.7秒固まり、起きてすぐ読むブラウザで",
    [3],
    false,
    [-700, -100, 0],
    freezes(1700, "読む"),
  ],
  ...times(700, 1500, 200).flatMap((last) =>
    (["読む", "描く"] as const).map(
      (first): [string, readonly number[], boolean, readonly number[], Trouble] => [
        `まとめ役の画面が${last}ミリ秒固まり、起きてすぐ${first}ブラウザで`,
        [4],
        false,
        [-400],
        freezes(last, first),
      ],
    ),
  ),
])(
  "回線の切れていた人が戻る直前に、%sも、残りの人の試合は巻き戻らず、入力も消えない",
  (_, sizes, hostWasReplaced, gaps, trouble) => {
    for (const n of sizes)
      for (const gap of gaps)
        expect(
          hostFailsAroundReturn({ seed: 275, n, hostWasReplaced, gap, trouble }),
          `${n} ${gap}`,
        ).toEqual(UNHARMED);
  },
);

test.each([60, 80, 100, 120])(
  "回線の切れていた人が戻り、切れていたあいだの記録を受け取り終える前の%iミリ秒で、まとめ役が部屋を抜けても、残りの人の試合は巻き戻らず、入力も消えない",
  (gap) => {
    for (const hostWasReplaced of [false, true])
      expect(
        hostFailsAroundReturn({ seed: 275, n: 3, hostWasReplaced, gap, trouble: leaves }),
        `${hostWasReplaced}`,
      ).toEqual(UNHARMED);
  },
);

test.each([-1400, -1100, -800])(
  "だれも自分の回線を確かめられない3人で、切れていた1人の戻りから数えて%iミリ秒にまとめ役が落ちても、続けていた人の試合は巻き戻らない",
  (gap) => {
    for (const seed of [275, 276])
      expect(
        hostFailsAroundReturn({
          seed,
          n: 3,
          hostWasReplaced: false,
          gap,
          trouble: vanishes,
          siteUnreachable: true,
        }),
        `${seed}`,
      ).toMatchObject({ rewound: 0, united: true });
  },
);

test.each([
  ["固まっていた画面が動き出す", 5, [900, 1000, 1100, 1200]],
  ["切れていた回線が戻る", 5, [900, 1000, 1100, 1200]],
  ["回線も切れる", 1, [220, 240, 260, 280]],
] as const)(
  "まとめ役の回線が切れ、代わりが決まる前に、ほかの人の%sのが重なっても、続けていた人の試合は巻き戻らず、入力も消えない",
  (what, nthInLine, gaps) => {
    for (const gap of gaps)
      expect(
        hostFailsWhileHeirReturns({
          seed: 281,
          quality: wifi,
          n: 6,
          hostFails: losesLine(6000),
          nthInLine,
          heir: HEIR_RETURNS[what]!(gap),
        }),
        `${gap}`,
      ).toMatchObject(UNHARMED);
  },
);

test("次に代わる人の固まっていた画面が動き出し、2人が同時にまとめ役に代わっても、その場で1人に決まり、続けていた人の試合は巻き戻らない", () => {
  const outcomes = [304, 308].flatMap((seed) =>
    [240, 250].map((gap) =>
      hostFailsWhileHeirReturns({
        seed,
        quality: wifi,
        n: 5,
        hostFails: losesLine(6000),
        nthInLine: 1,
        heir: HEIR_RETURNS["固まっていた画面が動き出す"]!(gap),
      }),
    ),
  );
  for (const outcome of outcomes) expect(outcome).toMatchObject(UNHARMED);
  expect(Math.max(...outcomes.map((o) => o.hostsAtOnce))).toBe(2);
});

test("切れていた人が戻り、まとめ役が人数を数え直した直後に落ちても、2秒で次の1人に代わり、続けていた人の試合は巻き戻らない", () => {
  for (const seed of [291, 292, 293]) {
    const match = onlineMatch(seed, wifi, 4);
    const [host, late, ...rest] = match.players;
    match.afterStart(9000, () =>
      [host!, ...rest].forEach((p) => match.network.cut(late!.id, p.id, match.network.now + 3000)),
    );
    expect(match.network.run(20000, () => rest.every((p) => p.room.reignCount > 1))).toBe(true);
    vanishes(match, host!);
    match.network.run(match.network.now + 2000);
    expect(
      [followOneHost([late!, ...rest]), rest.map((p) => p.rewound), rest.map((p) => lostInputs(p))],
      `${seed}`,
    ).toEqual([true, [0, 0], [0, 0]]);
  }
});

test("前の試合で回線の切れた人が、次の試合の途中に戻って部屋の記録を待つあいだに、まとめ役が落ちても、残った人の試合は巻き戻らない", () => {
  for (const seed of [1, 2]) {
    const match = onlineMatch(seed, wifi, 3);
    match.network.run(5000);
    const [host, late, alone] = [...match.players].sort(byRoomNumber);
    match.afterStart(8000, () => match.network.isolate(late!.id, Number.POSITIVE_INFINITY));
    match.network.run(24000);
    for (const p of [host!, alone!])
      p.request({ do: "stop", bout: p.room.table!.bout!.id, on: true });
    expect(
      match.network.run(30000, () => !host!.room.table!.bout && !alone!.room.table!.bout),
    ).toBe(true);
    for (const p of [host!, alone!]) p.request({ do: "ready", ready: true });
    expect(
      match.network.run(
        60000,
        () => alone!.room.boutIsRunning && alone!.room.bout!.decidedUntil > 300,
      ),
    ).toBe(true);
    const next = alone!.room.table!.bout!.id;
    alone!.rewound = 0;
    match.network.heal(late!.id);
    expect(
      match.network.run(
        match.network.now + 5000,
        () => late!.room.host === host!.room.no && late!.room.table!.bout!.id !== next,
      ),
    ).toBe(true);
    vanishes(match, host!);
    match.network.run(match.network.now + 8000);
    expect(
      [
        alone!.rewound,
        alone!.room.table!.bout?.id,
        late!.room.table!.bout?.id,
        followOneHost([late!, alone!]),
      ],
      `${seed}`,
    ).toEqual([0, next, next, true]);
  }
});

test("まとめ役の声だけが5秒届かないあいだに、もう1人が落ちても、残りの1人の入力は消えない", () => {
  const match = onlineMatch(229, wifi, 3);
  const [host, lost, other] = match.players;
  match.afterStart(9000, () => losesLine(5000, "声")(match, host!));
  match.afterStart(9800, () => vanishes(match, lost!));
  match.runTo(9000 + 5000 + 4000);
  expect(lostInputs(other!)).toBe(0);
});

test("次の試合の読み込みでまとめ役の画面が固まっているあいだに、前の試合で回線の切れた人が戻っても、始まる試合は変わらない", () => {
  const match = onlineMatch(276, wifi, 4);
  const [host, late, ...rest] = match.players;
  const three = [host!, ...rest];
  match.afterStart(9000, () => {
    match.network.isolate(late!.id, 1e9);
    for (const p of three) p.request({ do: "stop", bout: p.room.table!.bout!.id, on: true });
  });
  match.runTo(9000);
  match.network.run(60000, () => three.every((p) => p.room.table!.bout === null));
  for (const p of three) p.request({ do: "ready", ready: true });
  match.network.run(60000, () => three.every((p) => p.room.table!.bout));
  const next = host!.room.table!.bout!.id;
  host!.frozenUntil = match.network.now + 3000;
  match.network.heal(late!.id);
  match.network.run(match.network.now + 9000);
  expect(match.players.map((p) => p.room.table!.bout?.id)).toEqual(match.players.map(() => next));
  expect(followOneHost(match.players)).toBe(true);
});

test("まとめ役が2度代わったあとに戻った人へ、その間の記録がまとめて届いても、いちばん長い記録に従い、続けていた人の試合は巻き戻らない", () => {
  const match = onlineMatch(271, wifi, 4);
  const [first, second, ...rest] = match.players;
  match.afterStart(9000, () => match.network.isolate(first!.id, match.network.now + 16000));
  match.afterStart(14000, () => vanishes(match, second!));
  match.afterStart(9000 + 16000 + 300, () => expect(followOneHost([first!, ...rest])).toBe(true));
  match.runTo(9000 + 16000 + 4000);
  expectUnharmed(rest);
  expect(followOneHost([first!, ...rest])).toBe(true);
  expect(rest.some((p) => p.room.isHost)).toBe(true);
});

test("全員の回線が切れ、先に戻った2人が続けていたところへ、部屋を作った人があとから戻っても、2人の試合は巻き戻らない", () => {
  const match = onlineMatch(291, wifi, 3);
  const [late, ...pair] = match.players;
  match.afterStart(9000, () => {
    for (const p of pair) match.network.isolate(p.id, match.network.now + 12000);
    match.network.isolate(late!.id, match.network.now + 40000);
  });
  match.afterStart(9000 + 20000, () => pair.forEach((p) => (p.rewound = 0)));
  match.afterStart(9000 + 39000, () => expect(followOneHost(pair)).toBe(true));
  match.runTo(9000 + 40000 + 5000);
  expect(pair.map((p) => p.rewound)).toEqual([0, 0]);
  expect(followOneHost(match.players)).toBe(true);
  expect(late!.room.isHost).toBe(false);
});

const seated = (players: Player[]): Player[] => players.filter((p) => slotOf(p) >= 0);
const watching = (players: Player[]): Player[] => players.filter((p) => slotOf(p) < 0);

test("ページの置き場所に誰も届かないとき、1人だけ離れた選手より、見学者と一緒にいた選手の試合が残る", () => {
  const match = onlineMatch(301, wifi, 5);
  match.network.siteUnreachable = true;
  let kept: Player[] = [];
  match.afterStart(9000, () => {
    const [, player, ...lost] = seated(match.players);
    kept = [player!, watching(match.players)[0]!];
    for (const p of lost) vanishes(match, p);
  });
  match.afterStart(12000, () =>
    match.network.isolate(match.players[0]!.id, match.network.now + 15000),
  );
  match.runTo(12000 + 15000 + 5000);
  expect(kept.map((p) => p.rewound)).toEqual([0, 0]);
  expect(followOneHost(match.players.filter((p) => !p.dead))).toBe(true);
});

test("ほかの選手が抜けて見学者だけが残った部屋で、選手の回線が切れて戻っても、選手の試合が残る", () => {
  const match = onlineMatch(311, wifi, 6);
  const [player] = match.players;
  match.afterStart(9000, () => {
    for (const p of seated(match.players).slice(1)) vanishes(match, p);
  });
  match.afterStart(11000, () => expect(player!.room.siteReached).toBe(true));
  match.afterStart(12000, () => match.network.isolate(player!.id, match.network.now + 15000));
  match.afterStart(15000, () => expect(player!.room.siteReached).toBe(false));
  match.runTo(12000 + 15000 + 5000);
  expect([player!.rewound, lostInputs(player!) <= 1]).toEqual([0, true]);
  expect(followOneHost(match.players.filter((p) => !p.dead))).toBe(true);
});

test("3人の途中で、1人の声が誰にも届かないあいだに、まとめ役の人に1秒だけ何も届かなくなっても、残りの1人の入力は消えない", () => {
  for (const seed of [281, 282, 283]) {
    const match = onlineMatch(seed, wifi, 3);
    const [host, mute, other] = match.players;
    match.afterStart(9000, () => losesLine(6000, "声")(match, mute!));
    match.afterStart(11500, () => losesLine(1000, "耳")(match, host!));
    match.runTo(9000 + 6000 + 3000);
    expect(host!.room.isHost).toBe(true);
    expect(lostInputs(other!), `${seed}`).toBe(0);
  }
});

test.each([1700, 2300, 3400])(
  "1人が抜けたあと、まとめ役の人にだけ%iミリ秒何も届かなくなっても、残りの1人の入力は消えない",
  (last) => {
    const match = onlineMatch(222, wifi, 3);
    const [lost, deaf, other] = match.players;
    match.afterStart(4000, () => vanishes(match, lost!));
    match.afterStart(16000, () => {
      expect(other!.room.host).toBe(deaf!.room.no);
      losesLine(last, "耳")(match, deaf!);
    });
    match.runTo(16000 + last + 4000);
    expect(lostInputs(other!)).toBe(0);
  },
);

test("1対1で、まとめ役でない人の声だけが届かなくなっても、まとめ役を奪い合わず、相手の試合は巻き戻らない", () => {
  const match = onlineMatch(223, wifi, 2);
  const [host, mute] = match.players;
  match.afterStart(9000, () => losesLine(4000, "声")(match, mute!));
  match.runTo(9000 + 4000 + 4000);
  expect([host!.rewound, host!.room.reignCount, lostInputs(host!)]).toEqual([0, 1, 0]);
});

test("部屋を作った人がページをすばやく読み直しても、ほかの3人の試合は巻き戻らない", () => {
  for (const last of [900, 1100, 1300]) {
    const match = onlineMatch(224, wifi, 4);
    const [host, ...rest] = match.players;
    match.afterStart(9000, () => reloads(last)(match, host!));
    match.afterStart(9000 + 1500, () => expect(followOneHost(match.players)).toBe(true));
    match.runTo(9000 + last + 5000);
    expectUnharmed(rest);
  }
});

test("部屋を作った人がページを読み直し、つながるまでに1人で部屋を開き直していても、ほかの3人の試合は続き、元の席に戻る", () => {
  const match = onlineMatch(227, wifi, 4);
  const [host, ...rest] = match.players;
  match.afterStart(9000, () => match.network.vanish(host!.id));
  match.afterStart(10000, () => host!.reload());
  match.afterStart(16000, () => {
    expect([host!.room.isHost, host!.room.table!.members.length]).toEqual([true, 1]);
    for (const p of rest) match.network.connect(p.id, host!.id);
  });
  match.runTo(20000);
  expect(followOneHost(match.players)).toBe(true);
  expect(slotOf(host!)).toBe(host!.bouts[0]!.ownSlots[0]);
  expectUnharmed(rest);
});

test("まとめ役と直接つながらない人がページを読み直しても、席を失わない", () => {
  const match = onlineMatch(228, wifi, 4);
  const [host, near, far, reader] = match.players;
  match.network.cut(host!.id, reader!.id, 1e9);
  match.afterStart(9000, () => match.network.vanish(reader!.id));
  match.afterStart(10000, () => {
    reader!.reload();
    for (const p of [near, far]) match.network.connect(p!.id, reader!.id);
  });
  match.runTo(9000);
  const { no } = reader!.room;
  finish(match);
  expect([reader!.room.no, host!.room.isGone(no)]).toEqual([no, false]);
  expectSameResult(match.players);
});

test("まとめ役の回線が1.2秒あまり途切れ、引き継ぎと戻りがすれ違っても、0.5秒で全員が同じ人に従う", () => {
  for (let last = 1190; last <= 1640; last += 30) {
    const match = onlineMatch(225, wifi, 4);
    match.afterStart(9000, () =>
      match.network.isolate(match.players[0]!.id, match.network.now + last),
    );
    match.runTo(9000 + last + 500);
    expect(followOneHost(match.players), `${last}`).toBe(true);
  }
});

test("部屋を作った人の PC が20秒眠り、起きてから3秒のあいだ1人で進んでも、続けていた相手の試合は巻き戻らない", () => {
  const match = onlineMatch(226, wifi, 2);
  const [still, awake] = match.players;
  match.afterStart(9000, () => {
    still!.sleep(20000);
    match.network.cut(still!.id, awake!.id, match.network.now + 23000);
  });
  match.runTo(9000 + 23000 + 4000);
  expectUnharmed([awake!]);
});

test("ページの置き場所に誰も届かないときでも、部屋を作った人が消えたら、つながっている2人が1.5秒で引き継いで続ける", () => {
  const match = onlineMatch(211, wifi, 3);
  const [lost, ...rest] = match.players;
  match.afterStart(9000, () => {
    for (const p of match.players) match.network.cutFromSite(p.id, 1e9);
    vanishes(match, lost!);
  });
  match.afterStart(10500, () =>
    expect(rest.map((p) => p.room.host)).toEqual(rest.map(() => rest[0]!.room.no)),
  );
  finish(match, rest);
  expectSameResult(rest);
  for (const p of rest) expect(lostInputs(p)).toBe(0);
});

test.each(sides)(
  "1対1で%s の画面が何度か固まっても、相手の入力は1つも消えず、相手が切断したことにもならない",
  (_, i) => {
    const match = onlineMatch(151 + i, wifi, 2);
    const [still, awake] = [match.players[i]!, match.players[1 - i]!];
    for (const [at, nap] of [
      [3000, 400],
      [6000, 700],
      [9000, 1100],
      [12000, 6000],
    ] as const)
      match.afterStart(at, () => (still.frozenUntil = match.network.now + nap));
    const { room } = still;
    const tick = room.tick.bind(room);
    let missed = 0;
    room.tick = () => {
      tick();
      if (room.boutIsRunning && !room.isHeard(awake.room.no)) missed++;
    };
    finish(match);
    expectSameResult(match.players);
    expect(lostInputs(awake)).toBe(0);
    expect(missed).toBe(0);
  },
);

test.each(sides)(
  "4人の途中で%s の PC が10秒眠り、ブラウザの時計も止まっても、ほかの3人の試合は戻らず、本人はすぐ追いつく",
  (_, i) => {
    const match = onlineMatch(191 + i, wifi, 4);
    const still = match.players[i]!;
    const awake = match.players.filter((p) => p !== still);
    match.afterStart(9000, () => still.sleep(10000));
    const phase = (p: Player): number => p.room.bout!.frameAt(p.clock());
    match.afterStart(19500, () =>
      expect(Math.abs(phase(still) - phase(awake[0]!))).toBeLessThan(4),
    );
    finish(match);
    expectSameResult(match.players);
    expect(awake[0]!.rewound).toBe(0);
    for (const p of awake) expect(lostInputs(p)).toBe(0);
  },
);

test.each(sides)("試合の途中で%s の PC の日時が直されても、何も変わらない", (_, i) => {
  const match = onlineMatch(197 + i, wifi, 4);
  match.afterStart(9000, () => (match.players[i]!.wallClockError = 3600000));
  match.afterStart(15000, () => (match.players[i]!.wallClockError = 0));
  finish(match);
  expectSameResult(match.players);
  for (const p of match.players) expect([p.room.host, lostInputs(p)]).toEqual([1, 0]);
});

test.each(sides)(
  "1対1の途中で%s の PC が2分眠り、ブラウザの時計も止まっていても、相手が1人で続けた分は巻き戻らない",
  (_, i) => {
    const match = onlineMatch(181 + i, wifi, 2, { playsBack: true });
    const [still, awake] = [match.players[i]!, match.players[1 - i]!];
    match.afterStart(9000, () => still.sleep(120000));
    match.afterStart(14000, () => match.network.dropConnection(still.id, awake.id));
    match.afterStart(129900, () =>
      expect([awake.endings.length, awake.room.table!.bout]).toEqual([1, null]),
    );
    match.afterStart(139000, () => match.network.connect(still.id, awake.id));
    match.network.run(160000);
    expect(awake.endings.length).toBe(1);
    expect(still.endings.at(-1)?.hash).toBe(awake.endings[0]!.hash);
    expect([still, awake].map((p) => p.room.table!.members.length)).toEqual([2, 2]);
    expect(still.room.host).toBe(awake.room.no);
  },
);

test.each(sides)(
  "%s だけが切り上げを選んだ試合は、もう片方の回線が3秒途切れても終わらない",
  (_, i) => {
    const match = onlineMatch(161 + i, wifi, 2);
    const [bored, eager] = [match.players[i]!, match.players[1 - i]!];
    match.afterStart(4000, () =>
      bored.request({ do: "stop", bout: bored.room.table!.bout!.id, on: true }),
    );
    match.afterStart(8000, () => match.network.isolate(eager.id, match.network.now + 3000));
    finish(match);
    expectSameResult(match.players);
  },
);

test("切れていた人が一瞬だけ戻ってまた切れ、どちらの戻りぎわにもまとめ役の声が途切れていても、残りの人の試合は巻き戻らない", () => {
  const match = onlineMatch(240, wifi, 3);
  const [late, ...rest] = match.players;
  const cutLate = (last: number): void =>
    rest.forEach((p) => match.network.cut(late!.id, p.id, match.network.now + last));
  const silenceHost = (last: number): void => {
    const [host, other] = rest[0]!.room.isHost ? rest : rest.toReversed();
    match.network.block(host!.id, other!.id, match.network.now + last);
  };
  match.afterStart(3000, () => match.network.isolate(late!.id, match.network.now + 2500));
  match.afterStart(9000, () => cutLate(5000));
  match.afterStart(13400, () => silenceHost(950));
  match.afterStart(14300, () => cutLate(3000));
  match.afterStart(16700, () => silenceHost(700));
  match.runTo(22000);
  expect(followOneHost(match.players)).toBe(true);
  expect(rest.map((p) => p.rewound)).toEqual([0, 0]);
});

test("2人と2人に分かれた回線がつながり直すと、0.6秒で同じ人に従い、1つの試合に戻る", () => {
  const match = onlineMatch(51, wifi, 4);
  match.afterStart(15000, () => {
    for (const a of ["a", "b"])
      for (const b of ["c", "d"]) match.network.cut(a, b, match.network.now + 4000);
  });
  match.afterStart(15000 + 4000 + 600, () => expect(followOneHost(match.players)).toBe(true));
  finish(match);
  expectSameResult(match.players);
});

test("2人と2人に分かれたあと、まとめ役でない2人の間だけが先につながり直しても、その2人が伝えて、3秒で同じ人に従う", () => {
  const match = onlineMatch(52, wifi, 4);
  match.afterStart(15000, () => {
    for (const a of ["a", "b"])
      for (const b of ["c", "d"])
        match.network.cut(a, b, match.network.now + (a === "b" && b === "d" ? 4000 : 14000));
  });
  match.afterStart(15000 + 4000 + 3000, () => expect(followOneHost(match.players)).toBe(true));
  finish(match);
  expectSameResult(match.players);
});

test("直接つながらない2人がいても、ほかの人を通して同じ試合になる", () => {
  const match = onlineMatch(61, wifi, 4);
  match.network.cut("b", "c", 1e9);
  match.network.cut("a", "d", 1e9);
  finish(match);
  expectSameResult(match.players);
  for (const p of match.players) expect(framesPlayedByCpu(match.players[1]!, slotOf(p))).toBe(0);
});

test("片方からだけ届かない回線でも、まとめ役が入れ替わり続けない", () => {
  const match = onlineMatch(65, wifi, 4);
  match.afterStart(9000, () =>
    ["b", "c", "d"].forEach((c) => match.network.block("a", c, match.network.now + 5000)),
  );
  match.afterStart(24000, () =>
    ["a", "c", "d"].forEach((c) => match.network.block(c, "b", match.network.now + 5000)),
  );
  finish(match);
  expectSameResult(match.players);
  expect(match.players[0]!.room.reignCount).toBeLessThan(8);
});

test.each(sides)("1対1で%s が消えても、CPU を相手に決着まで続く", (_, i) => {
  const match = onlineMatch(71 + i, wifi, 2);
  const rest = match.players[1 - i]!;
  match.afterStart(9000, () => vanishes(match, match.players[i]!));
  finish(match, [rest]);
  expectSameResult([rest]);
  expect(lostInputs(rest)).toBe(0);
});

const hasSeenEnd = (p: Player): boolean => p.endings.length > 0;

function reconnectAfterLongCut(
  waitAfterEnd: number,
  isWanted: (a: Player, b: Player) => boolean,
): OnlineMatch {
  for (let seed = 161; seed < 191; seed++) {
    const match = onlineMatch(seed, wifi, 2, { playsBack: true });
    const [a, b] = [match.players[0]!, match.players[1]!];
    match.afterStart(3000, () => match.network.isolate("b", 1e9));
    match.afterStart(13000, () => match.network.dropConnection("a", "b"));
    match.network.run(200000, () => hasSeenEnd(a) || hasSeenEnd(b));
    match.network.run(match.network.now + waitAfterEnd);
    if (!isWanted(a, b)) continue;
    match.network.heal("b");
    match.network.connect("a", "b");
    return match;
  }
  throw new Error("条件に合う試合が無い");
}

test.each([
  [
    "相手の側だけ、10秒以上前に決着していた",
    11000,
    (a: Player, b: Player) => hasSeenEnd(a) && !hasSeenEnd(b),
    0,
  ],
  ["自分の側だけ決着していた", 500, (a: Player, b: Player) => !hasSeenEnd(a) && hasSeenEnd(b), 1],
  [
    "両方で別々に決着していた",
    40000,
    (a: Player, b: Player) =>
      hasSeenEnd(a) && hasSeenEnd(b) && a.endings[0]!.hash !== b.endings[0]!.hash,
    1,
  ],
] as const)(
  "回線が長く落ちているあいだに%sときも、つながり直すと2人とも同じ結果を見る",
  (_, waitAfterEnd, isWanted, overturnedAtLeast) => {
    const match = reconnectAfterLongCut(waitAfterEnd, isWanted);
    match.network.run(
      200000,
      () =>
        match.players.every(hasSeenEnd) &&
        match.players[0]!.endings[0]!.hash === match.players[1]!.endings[0]!.hash,
    );
    match.network.run(match.network.now + 9000);
    expectSameResult(match.players);
    expect(match.players[0]!.overturned).toBe(0);
    expect(match.players[1]!.overturned).toBeGreaterThanOrEqual(overturnedAtLeast);
  },
);

test("画面を裏へ回した人の機体は CPU が動かし、戻ると操作が返る", () => {
  const match = onlineMatch(81, wifi, 4);
  match.afterStart(9000, () => (match.players[2]!.letsCpuPlay = true));
  match.afterStart(14000, () => (match.players[2]!.letsCpuPlay = false));
  finish(match);
  expectSameResult(match.players);
  const n = framesPlayedByCpu(match.players[0]!, slotOf(match.players[2]!));
  expect(n).toBeGreaterThan(280);
  expect(n).toBeLessThan(320);
});

test.each(sides)("%s の計算が途中で狂っても、試合の間に直り、全員が同じ結果になる", (_, i) => {
  const match = onlineMatch(95 + i, wifi, 3);
  match.afterStart(9000, () => {
    const { timeline } = match.players[i]!.room.bout!;
    for (let f = timeline.settledFrame; f <= timeline.headFrame; f++)
      timeline.worldAt(f)!.fighters[0]!.hp -= 90;
  });
  finish(match);
  expectSameResult(match.players, true);
  expect(match.players[i]!.bouts.at(-1)!.repairs).toBe(1);
});

test("受け取った記録が途中から違っていても、まとめ役の記録を取り直して、全員が同じ結果になる", () => {
  const match = onlineMatch(97, wifi, 2);
  match.afterStart(9000, () => {
    const bout = match.players[1]!.room.bout!;
    const read = bout.read.bind(bout);
    bout.read = (...packet) => {
      const { decidedUntil } = bout;
      read(...packet);
      if (bout.repairs) return;
      for (let f = decidedUntil; f < bout.decidedUntil; f++)
        bout.decided[slotOf(match.players[0]!)]!.put(f, NEUTRAL + 1);
    };
  });
  finish(match);
  expectSameResult(match.players, true);
  expect(match.players[1]!.bouts.at(-1)!.repairs).toBe(1);
});

test("部屋が分かれているあいだに見学者が見た決着が、合流のあとで届き、その見学者が抜けても、結果が人によって違ったことにはならない", () => {
  const match = onlineMatch(100, wifi, 5);
  match.network.run(5000);
  const [host] = match.players;
  const late = match.players.find((p) => p.room.no === 5)!;
  const four = match.players.filter((p) => p !== late);
  match.afterStart(9000, () => {
    const request = {
      do: "finish",
      result: { bout: host!.room.bout!.plan.id, winner: 1, hash: 7 },
      reign: 7,
    };
    late.room.transport.sendReliable(
      host!.id,
      JSON.stringify({
        k: "wish",
        id: late.id,
        hops: 0,
        asked: [{ n: host!.room.member(5)!.grantedUntil + 1, request }],
      }),
    );
  });
  match.afterStart(9500, () => vanishes(match, late));
  finish(match, four);
  expectSameResult(four);
});

test("名簿から外れた見学者は、見ていた試合をそのまま映し続け、決着のあとに戻っても、まとめ役を名乗らず、記録の残りを3秒で受け取って同じ結果を見る", () => {
  const match = onlineMatch(98, wifi, 5);
  match.network.run(5000);
  const late = match.players.find((p) => p.room.no === 5)!;
  const four = match.players.filter((p) => p !== late);
  match.afterStart(9000, () =>
    four.forEach((other) => match.network.block(late.id, other.id, 1e9)),
  );
  match.afterStart(31000, () => {
    expect([late.room.me, late.bouts.length]).toEqual([undefined, 1]);
    for (const other of four) match.network.dropConnection(other.id, late.id);
  });
  finish(match, four);
  const { reignCount } = four[0]!.room;
  match.network.heal(late.id);
  for (const other of four) match.network.connect(other.id, late.id);
  match.network.run(match.network.now + 3000);
  expectSameResult(match.players);
  expect(late.room.reignCount).toBe(reignCount);
});

test("名簿から外れた見学者が、そのあいだに別の記録へ合わせた部屋へ戻っても、入り直して同じ結果を見る", () => {
  const match = onlineMatch(99, wifi, 6);
  match.network.run(5000);
  const [first, second, third, fourth, late, mate] = [1, 2, 3, 4, 5, 6].map((no) =>
    match.players.find((p) => p.room.no === no)!,
  );
  match.afterStart(9000, () => {
    for (const p of match.players)
      if (p !== late) match.network.block(late!.id, p.id, match.network.now + 29000);
  });
  match.afterStart(26000, () => {
    for (const a of [first, late, mate])
      for (const b of [second, third, fourth])
        match.network.cut(a!.id, b!.id, match.network.now + 7000);
  });
  match.afterStart(32500, () =>
    expect([late!.room.me, late!.room.host, second!.room.isHost]).toEqual([undefined, 1, true]),
  );
  match.afterStart(34500, () => expect(first!.room.host).toBe(2));
  finish(match);
  expectSameResult(match.players);
});

test("途中から来た人は観戦し、同じ結果を見る", () => {
  const match = onlineMatch(91, wifi, 3);
  match.afterStart(20000, () => {
    const late = new Player(match.network, "z", { clockOffset: 777, getsReady: false });
    match.players.push(late);
    for (const p of match.players.slice(0, 3)) match.network.connect(p.id, "z");
  });
  match.network.run(30000);
  finish(match);
  expectSameResult(match.players);
});
