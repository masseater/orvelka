import { MACHINES } from "#/tuning/index.ts";
import { Network, type Quality } from "./network.ts";
import { Player, recomputedHash } from "./player.ts";

const PAGE_LOADS_IN_MS = 1000;
const CONNECTION_DIES_AFTER_MS = 10000;

export interface Mishaps {
  fault: string | null;
  log: string[];
  players: Player[];
  affected: ReadonlySet<Player>;
  network: Network;
}

export interface Season {
  long?: boolean;
  many?: boolean;
}

export function randomMishaps(seed: number, { long = false, many = false }: Season = {}): Mishaps {
  const dice = new Network(seed * 7919, { delay: 0, jitter: 0, loss: 0, duplicated: 0 });
  const roll = (n: number): number => Math.floor(dice.random() * n);
  const between = (a: number, b: number): number => a + dice.random() * (b - a);
  const anyQuality = (): Quality => ({
    delay: between(5, 90),
    jitter: between(1, 40),
    loss: dice.random() < 0.3 ? between(0.03, 0.15) : between(0, 0.02),
    duplicated: between(0, 0.01),
    ...(dice.random() < 0.3
      ? { burst: { every: between(2000, 6000), last: between(80, 300), delay: between(50, 300) } }
      : {}),
  });

  const network = new Network(seed, anyQuality());
  network.siteUnreachable = seed % 3 === 0;
  const seated = many ? 5 + roll(4) : 2 + roll(3);
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"].slice(
    0,
    many || roll(4) ? seated : seated + 1,
  );
  const players = ids.map(
    (id, i) =>
      new Player(network, id, {
        opensRoom: i === 0,
        clockOffset: between(-20000, 20000),
        clockSpeed: 1 + between(-8e-5, 8e-5),
        inputDelay: 1 + roll(4),
        machine: (seed + i * 5) % MACHINES.length,
        frameJitterMs: between(1, 12),
        loadingMs: between(100, 1500),
        getsReady: false,
        playsBack: true,
      }),
  );
  for (const [i, a] of players.entries())
    for (const b of players.slice(i + 1)) {
      if (dice.random() < 0.3) {
        network.setQuality(a.id, b.id, anyQuality());
        network.setQuality(b.id, a.id, anyQuality());
      }
      network.at(between(50, 1500), () => network.connect(a.id, b.id));
    }
  const getReady = (): void => {
    for (const p of players) {
      const seat = p.room.table?.seats.find((s) => s.no === p.room.no);
      if (seat && !seat.ready && !p.room.table!.bout && !p.endings.length)
        p.request({ do: "ready", ready: true });
    }
    if (!players.some((p) => p.bouts.length)) network.at(network.now + 2000, getReady);
  };
  network.at(6000, getReady);

  const log: string[] = [];
  const affected = new Set<Player>();
  const note = (text: string, ...who: Player[]): void => {
    log.push(`${Math.round(network.now)} ${text}`);
    for (const p of who) affected.add(p);
  };
  const cutFromSiteToo = (p: Player, last: number): void => {
    const onlyPeersAreLost = many && dice.random() >= 0.8;
    if (!onlyPeersAreLost) network.cutFromSite(p.id, network.now + last);
  };
  const dead = new Set<Player>();
  const reloading = new Set<Player>();
  const roomSurvivesWithout = (x: Player): boolean =>
    players.some((p) => p !== x && !dead.has(p) && !reloading.has(p) && p.room.me);

  const isolate = (x: Player, last: number): void => {
    note(`${x.id} が ${Math.round(last)}ms 孤立`, x);
    network.isolate(x.id, network.now + last);
  };
  const cutPair = (x: Player, last: number, y: Player): void => {
    note(`${x.id} と ${y.id} の間が ${Math.round(last)}ms 切れる`, x, y);
    network.cut(x.id, y.id, network.now + last);
  };
  const loseVoice = (x: Player, last: number): void => {
    note(`${x.id} から外へ ${Math.round(last)}ms 届かない`, x);
    cutFromSiteToo(x, last);
    for (const p of players) if (p !== x) network.block(x.id, p.id, network.now + last);
  };
  const loseEars = (x: Player, last: number): void => {
    note(`${x.id} へ ${Math.round(last)}ms 届かない`, x);
    cutFromSiteToo(x, last);
    for (const p of players) if (p !== x) network.block(p.id, x.id, network.now + last);
  };
  const freeze = (x: Player, last: number): void => {
    const pcSleeps = Math.floor(last) % 2 === 1;
    note(
      `${x.id} の${pcSleeps ? " PC が" : "画面が"} ${Math.round(last)}ms ${pcSleeps ? "眠る" : "止まる"}`,
      x,
    );
    if (pcSleeps) x.sleep(last);
    else x.frozenUntil = network.now + last;
  };
  const reload = (x: Player, last: number): void => {
    const connectsAfter = Math.max(PAGE_LOADS_IN_MS, last);
    note(`${x.id} が読み直す（つながるまで ${Math.round(connectsAfter)}ms）`, x);
    network.vanish(x.id);
    reloading.add(x);
    x.frozenUntil = network.now + PAGE_LOADS_IN_MS + 1;
    network.at(network.now + PAGE_LOADS_IN_MS, () => x.reload());
    network.at(network.now + connectsAfter, () => {
      reloading.delete(x);
      for (const p of players) if (p !== x && !dead.has(p)) network.connect(p.id, x.id);
    });
  };
  const die = (x: Player): void => {
    note(`${x.id} が消える`, x);
    dead.add(x);
    x.dead = true;
    network.vanish(x.id);
  };
  const cutTogether = (x: Player, last: number, y: Player): void => {
    const sameHome = Math.floor(last) % 2 === 1;
    if (sameHome) note(`${x.id} と ${y.id} の家の回線が ${Math.round(last)}ms 切れる`, x, y);
    else note(`${x.id} と ${y.id}、ほかの2つに ${Math.round(last)}ms 分かれる`, ...players);
    for (const a of [x, y]) {
      if (sameHome) cutFromSiteToo(a, last);
      for (const b of players) if (b !== x && b !== y) network.cut(a.id, b.id, network.now + last);
    }
  };
  const loseConnections = (x: Player, last: number, y: Player): void => {
    const pcSleeps = Math.floor(last) % 2 === 1;
    const home = !pcSleeps && Math.floor(last / 2) % 2 ? [x, y] : [x];
    note(
      `${home.map((p) => p.id).join(" と ")} の${pcSleeps ? " PC が" : home[1] ? "家の回線が" : "回線が"} ${Math.round(last)}ms ${pcSleeps ? "眠る" : "落ちる"}`,
      ...home,
    );
    if (pcSleeps) x.sleep(last);
    const eachPair = (run: (outside: string, inside: string) => void) => (): void => {
      for (const inside of home)
        for (const outside of players)
          if (!home.includes(outside) && !dead.has(outside) && !dead.has(inside))
            run(outside.id, inside.id);
    };
    for (const inside of home) {
      network.cutFromSite(inside.id, network.now + last);
      for (const outside of players)
        if (!home.includes(outside)) network.cut(inside.id, outside.id, network.now + last);
    }
    network.at(
      network.now + CONNECTION_DIES_AFTER_MS,
      eachPair((a, b) => network.dropConnection(a, b)),
    );
    network.at(
      network.now + last,
      eachPair((a, b) => network.connect(a, b)),
    );
  };
  const SHORT = [isolate, cutPair, loseVoice, loseEars, freeze, reload, die, cutTogether];
  const NEEDS_SOMEONE_LEFT = new Set<unknown>([reload, die, loseConnections]);

  let calmFrom = 0;
  for (
    let k = many ? 2 + roll(8) : 1 + roll(6), at = between(9000, 16000);
    k > 0;
    k--, at += between(500, 9000)
  ) {
    const x = players[roll(players.length)]!;
    const y = players.filter((p) => p !== x)[roll(players.length - 1)]!;
    const happen = SHORT[roll(long ? 12 : SHORT.length)] ?? loseConnections;
    const last = happen === loseConnections ? between(11000, 70000) : between(200, 7000);
    calmFrom = Math.max(calmFrom, at + last + 1500);
    network.at(at, () => {
      if (
        dead.has(x) ||
        x.frozenUntil > network.now ||
        (NEEDS_SOMEONE_LEFT.has(happen) && !roomSurvivesWithout(x))
      )
        return;
      happen(x, last, y);
    });
  }

  const ending = (fault: string | null): Mishaps => ({ fault, log, players, affected, network });
  const started = network.run(60000, () => players.some((p) => p.bouts.length));
  if (!started) return ending("試合が始まらない");
  const alive = (): Player[] => players.filter((p) => !dead.has(p));
  const cameBackAfterTheEnd = (p: Player): boolean => p.reloads > 0 && !!p.room.me && !p.room.bout;
  const allDone = (): boolean =>
    network.now > calmFrom + 9000 &&
    alive().every(
      (p) => (p.endings.length || cameBackAfterTheEnd(p)) && p.room.table && !p.room.table.bout,
    );
  for (let t = network.now; !allDone() && t <= 420000; t += 1000) network.run(t);
  network.run(network.now + 9000);
  return ending(
    faultOf(
      alive(),
      alive().filter((p) => p.endings.length || !cameBackAfterTheEnd(p)),
    ),
  );
}

function faultOf(alive: Player[], judged: Player[]): string | null {
  const ends = judged.map((p) => p.endings.at(-1));
  const faults: string[] = [];
  if (ends.some((e) => !e))
    faults.push(`決着していない: ${judged.filter((p) => !p.endings.length).map((p) => p.id)}`);
  else if (new Set(ends.map((e) => `${e!.bout} ${e!.hash} ${e!.winner}`)).size > 1)
    faults.push(`結果が食い違う: ${ends.map((e) => `${e!.hash}/${e!.winner}`)}`);
  else if (judged.some((p) => recomputedHash(p.bouts.at(-1)!) !== ends[0]!.hash))
    faults.push("記録を計算し直すと違う結果になる");
  if (judged.some((p) => p.bouts.some((bout) => bout.repairs))) faults.push("途中の計算が食い違う");
  const views = alive.map(({ room }) =>
    JSON.stringify([room.host, room.reignCount, { ...room.table, startsAt: 0 }]),
  );
  if (new Set(views).size > 1) faults.push(`部屋の状態が食い違う: ${views.join("\n")}`);
  if (judged.some((p) => p.room.table?.lastResult?.disputed)) faults.push("結果の申告が食い違った");
  return faults.length ? faults.join(" / ") : null;
}
