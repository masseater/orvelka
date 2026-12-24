import { MACHINES } from "../../src/tuning.ts";
import { Sailor, plain } from "./sailor.ts";
import { Sea, type Weather } from "./sea.ts";

const QUICKEST = 1000;

export interface Storm {
  fault: string | null;
  log: string[];
  crew: Sailor[];
  struck: ReadonlySet<Sailor>;
  sea: Sea;
}

export interface Season {
  long?: boolean;
  many?: boolean;
}

export function storm(seed: number, { long = false, many = false }: Season = {}): Storm {
  const dice = new Sea(seed * 7919, { delay: 0, sway: 0, loss: 0, twice: 0 });
  const roll = (n: number): number => Math.floor(dice.random() * n);
  const span = (a: number, b: number): number => a + dice.random() * (b - a);
  const weather = (): Weather => ({ delay: span(5, 90), sway: span(1, 40), loss: dice.random() < 0.3 ? span(0.03, 0.15) : span(0, 0.02), twice: span(0, 0.01), ...(dice.random() < 0.3 ? { burst: { every: span(2000, 6000), last: span(80, 300), delay: span(50, 300) } } : {}) });
  const sea = new Sea(seed, weather());
  sea.mute = seed % 3 === 0;
  const n = many ? 5 + roll(4) : 2 + roll(3);
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"].slice(0, many || roll(4) ? n : n + 1);
  const crew = ids.map((id, i) => new Sailor(sea, id, { opens: i === 0, skew: span(-20000, 20000), drift: 1 + span(-8e-5, 8e-5), delay: 1 + roll(4), machine: (seed + i * 5) % MACHINES.length, jitter: span(1, 12), load: span(100, 1500), ready: false, sight: true }));
  const struck = new Set<Sailor>();
  const s: Storm = { fault: null, log: [], crew, struck, sea };
  const note = (text: string, ...who: Sailor[]): void => {
    s.log.push(`${Math.round(sea.now)} ${text}`);
    for (const c of who) struck.add(c);
  };
  const fail = (x: Sailor, last: number): void => {
    if (!many || dice.random() < 0.8) sea.fail(x.id, sea.now + last);
  };
  for (const [i, a] of crew.entries()) for (const b of crew.slice(i + 1)) {
    if (dice.random() < 0.3) {
      sea.set(a.id, b.id, weather());
      sea.set(b.id, a.id, weather());
    }
    sea.at(span(50, 1500), () => sea.connect(a.id, b.id));
  }
  const ask = (): void => {
    for (const c of crew) {
      const q = c.room.table?.seats.find((x) => x.no === c.room.no);
      if (q && !q.ready && !c.room.table!.bout && !c.endings.length) c.wish({ do: "ready", ready: true });
    }
    if (!crew.some((c) => c.bouts.length)) sea.at(sea.now + 2000, ask);
  };
  sea.at(6000, ask);
  let calm = 0;
  const dead = new Set<Sailor>();
  const reading = new Set<Sailor>();
  const keeper = (x: Sailor): boolean => crew.some((c) => c !== x && !dead.has(c) && !reading.has(c) && c.room.me);
  for (let k = many ? 2 + roll(8) : 1 + roll(6), at = span(9000, 16000); k > 0; k--, at += span(500, 9000)) {
    const x = crew[roll(crew.length)]!;
    const y = crew.filter((c) => c !== x)[roll(crew.length - 1)]!;
    const kind = roll(long ? 12 : 8);
    const last = kind < 8 ? span(200, 7000) : span(11000, 70000);
    calm = Math.max(calm, at + last + 1500);
    sea.at(at, () => {
      if (dead.has(x) || x.frozen > sea.now) return;
      if (kind === 0) {
        note(`${x.id} が ${Math.round(last)}ms 孤立`, x);
        sea.isolate(x.id, sea.now + last);
      } else if (kind === 1) {
        note(`${x.id} と ${y.id} の間が ${Math.round(last)}ms 切れる`, x, y);
        sea.cut(x.id, y.id, sea.now + last);
      } else if (kind === 2) {
        note(`${x.id} から外へ ${Math.round(last)}ms 届かない`, x);
        fail(x, last);
        for (const c of crew) if (c !== x) sea.block(x.id, c.id, sea.now + last);
      } else if (kind === 3) {
        note(`${x.id} へ ${Math.round(last)}ms 届かない`, x);
        fail(x, last);
        for (const c of crew) if (c !== x) sea.block(c.id, x.id, sea.now + last);
      } else if (kind === 4) {
        const asleep = Math.floor(last) % 2;
        note(`${x.id} の${asleep ? " PC が" : "画面が"} ${Math.round(last)}ms ${asleep ? "眠る" : "止まる"}`, x);
        if (asleep) x.doze(last);
        else x.frozen = sea.now + last;
      } else if (kind === 5 && keeper(x)) {
        const away = Math.max(QUICKEST, last);
        note(`${x.id} が読み直す（${Math.round(away)}ms）`, x);
        sea.vanish(x.id);
        reading.add(x);
        x.frozen = sea.now + away + 1;
        sea.at(sea.now + away, () => {
          reading.delete(x);
          x.reload();
          for (const c of crew) if (c !== x && !dead.has(c)) sea.connect(c.id, x.id);
        });
      } else if (kind === 6 && keeper(x)) {
        note(`${x.id} が消える`, x);
        dead.add(x);
        x.dead = true;
        sea.vanish(x.id);
      } else if (kind === 7) {
        const home = Math.floor(last) % 2;
        if (home) note(`${x.id} と ${y.id} の家の回線が ${Math.round(last)}ms 切れる`, x, y);
        else note(`${x.id} と ${y.id}、ほかの2つに ${Math.round(last)}ms 分かれる`, ...crew);
        for (const a of [x, y]) {
          if (home) fail(a, last);
          for (const b of crew) if (b !== x && b !== y) sea.cut(a.id, b.id, sea.now + last);
        }
      } else if (kind > 7 && keeper(x)) {
        const asleep = Math.floor(last) % 2;
        const home = !asleep && Math.floor(last / 2) % 2 ? [x, y] : [x];
        note(`${home.map((c) => c.id).join(" と ")} の${asleep ? " PC が" : home[1] ? "家の回線が" : "回線が"} ${Math.round(last)}ms ${asleep ? "眠る" : "落ちる"}`, ...home);
        if (asleep) x.doze(last);
        const all = (run: (a: string, b: string) => void) => (): void => {
          for (const c of home) for (const o of crew) if (!home.includes(o) && !dead.has(o) && !dead.has(c)) run(o.id, c.id);
        };
        for (const c of home) {
          sea.fail(c.id, sea.now + last);
          for (const o of crew) if (!home.includes(o)) sea.cut(c.id, o.id, sea.now + last);
        }
        sea.at(sea.now + 10000, all((a, b) => sea.sever(a, b)));
        sea.at(sea.now + last, all((a, b) => sea.connect(a, b)));
      }
    });
  }
  const started = sea.sail(60000, () => crew.some((c) => c.bouts.length));
  if (!started) return { ...s, fault: "試合が始まらない" };
  const living = (): Sailor[] => crew.filter((c) => !dead.has(c));
  const idle = (c: Sailor): boolean => c.reloads > 0 && !!c.room.me && !c.room.bout;
  const settled = (): boolean => sea.now > calm + 9000 && living().every((c) => (c.endings.length || idle(c)) && c.room.table && !c.room.table.bout);
  for (let t = sea.now; !settled(); t += 1000) {
    if (t > 420000) break;
    sea.sail(t);
  }
  sea.sail(sea.now + 9000);
  const crowd = living();
  const rest = crowd.filter((c) => c.endings.length || !idle(c));
  const ends = rest.map((c) => c.endings.at(-1));
  const faults: string[] = [];
  if (ends.some((e) => !e)) faults.push(`決着していない: ${rest.filter((c) => !c.endings.length).map((c) => c.id)}`);
  else if (new Set(ends.map((e) => `${e!.bout} ${e!.hash} ${e!.winner}`)).size > 1) faults.push(`結果が食い違う: ${ends.map((e) => `${e!.hash}/${e!.winner}`)}`);
  else if (rest.some((c) => plain(c.bouts.at(-1)!) !== ends[0]!.hash)) faults.push("記録を計算し直すと違う結果になる");
  if (rest.some((c) => c.bouts.some((b) => b.mended))) faults.push("途中の計算が食い違う");
  const view = crowd.map((c) => JSON.stringify([c.room.host, c.room.reigns, { ...c.room.table, start: 0 }]));
  if (new Set(view).size > 1) faults.push(`部屋の状態が食い違う: ${view.join("\n")}`);
  if (rest.some((c) => c.room.table?.last?.split)) faults.push("結果の申告が食い違った");
  s.fault = faults.length ? faults.join(" / ") : null;
  return s;
}
