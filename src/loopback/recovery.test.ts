import { expect, test } from "vite-plus/test";
import { NEUTRAL } from "#/sim/index.ts";
import {
  expectSameResult,
  expectUnharmed,
  finish,
  followOneHost,
  framesPlayedByCpu,
  lostInputs,
  onlineMatch,
  slotOf,
  wifi,
  type OnlineMatch,
} from "./match.ts";
import { Player } from "./player.ts";
import { losesLine, reloads, sides, vanishes } from "./scenes.ts";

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
  for (const seed of [281]) {
    const match = onlineMatch(seed, wifi, 3);
    const [host, mute, other] = match.players;
    match.afterStart(9000, () => losesLine(6000, "声")(match, mute!));
    match.afterStart(11500, () => losesLine(1000, "耳")(match, host!));
    match.runTo(9000 + 6000 + 3000);
    expect(host!.room.isHost).toBe(true);
    expect(lostInputs(other!), `${seed}`).toBe(0);
  }
});

test.each([1700, 3400])(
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
  for (const last of [900, 1300]) {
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
