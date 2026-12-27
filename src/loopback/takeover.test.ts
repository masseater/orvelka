import { expect, test } from "vite-plus/test";
import { expectUnharmed, followOneHost, lostInputs, onlineMatch, wifi } from "./match.ts";
import { Player } from "./player.ts";
import {
  HEIR_RETURNS,
  UNHARMED,
  byRoomNumber,
  cutHomeFromOutside,
  freezes,
  hostFailsAroundReturn,
  hostFailsWhileHeirReturns,
  leaves,
  losesLine,
  vanishes,
  type Trouble,
} from "./scenes.ts";

test.each([300, 1100])(
  "まとめ役が落ちて%iミリ秒後に、残った人の一部の回線がそろって切れて戻っても、切れなかった人の試合は巻き戻らない",
  (gap) => {
    for (const [n, out] of [
      [3, [0]],
      [4, [0]],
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
  for (const gap of [0, 600, 1200]) {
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

test.each<[string, readonly number[], boolean, readonly number[], Trouble]>([
  ["まとめ役が落ちて", [3, 4], false, [-1200, -600, -100], vanishes],
  ["まとめ役が部屋を抜けて", [3, 4], false, [-1200, -600, -100], leaves],
  ["まとめ役の回線が5秒切れて", [3, 4], false, [-1200, -600, -100], losesLine(5000)],
  ["代わったまとめ役の声だけが1.1秒届かなくなって", [3], true, [-900, -400], losesLine(1100, "声")],
  ["代わったまとめ役の声だけが2秒届かなくなって", [3], true, [-400, -100], losesLine(2000, "声")],
  [
    "代わったまとめ役にだけ1.7秒何も届かなくなって",
    [3],
    true,
    [-1400, -900],
    losesLine(1700, "耳"),
  ],
  ["まとめ役の画面が1.3秒固まって", [4], false, [-1300, -300], freezes(1300, "描く")],
  [
    "まとめ役の画面が1.7秒固まり、起きてすぐ読むブラウザで",
    [3],
    false,
    [-700, 0],
    freezes(1700, "読む"),
  ],
  ...[700, 1100, 1500].flatMap((last) =>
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

test.each([60, 120])(
  "回線の切れていた人が戻り、切れていたあいだの記録を受け取り終える前の%iミリ秒で、まとめ役が部屋を抜けても、残りの人の試合は巻き戻らず、入力も消えない",
  (gap) => {
    for (const hostWasReplaced of [false, true])
      expect(
        hostFailsAroundReturn({ seed: 275, n: 3, hostWasReplaced, gap, trouble: leaves }),
        `${hostWasReplaced}`,
      ).toEqual(UNHARMED);
  },
);

test.each([-1400, -800])(
  "だれも自分の回線を確かめられない3人で、切れていた1人の戻りから数えて%iミリ秒にまとめ役が落ちても、続けていた人の試合は巻き戻らない",
  (gap) => {
    for (const seed of [275])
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
  ["固まっていた画面が動き出す", 5, [900, 1200]],
  ["切れていた回線が戻る", 5, [900, 1200]],
  ["回線も切れる", 1, [220, 280]],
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
  for (const seed of [291]) {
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
  for (const seed of [1]) {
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
