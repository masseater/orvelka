import { describe, expect, test } from "vitest";
import { PLAYS } from "../src/ai/book.ts";
import { Cpu } from "../src/ai/cpu.ts";
import { look, miss } from "../src/ai/eye.ts";
import { playMatch } from "../src/ai/league.ts";
import { BTN, NEUTRAL } from "../src/sim/input.ts";
import { launch } from "../src/sim/shots.ts";
import { ST, type SimEvent, type World, aimedAt, bySlot, createWorld, isReacting } from "../src/sim/state.ts";
import { cloneWorld, stepWorld } from "../src/sim/world.ts";
import { type BurstId, CPU, MACHINES, SYSTEM, machineIndex } from "../src/tuning.ts";
import { type Rig, parse, rig, setupOf } from "./drive.ts";
import { Masher } from "./masher.ts";

const FACES = BTN.shot | BTN.melee | BTN.jump | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;

describe("CPU", () => {
  test("海神のほかは、押したものが相手の動きに出てから、反応の速さの分だけ遅れて気づく", { timeout: 60000 }, () => {
    const changed = { press: 0, escape: 0, pile: 0 };
    const body = (w: World, slot: number): string => {
      const { x, y, z, st, sf, boost, hp, mHits, stop } = bySlot(w, slot)!;
      return JSON.stringify([x, y, z, st, sf, boost, hp, mHits, stop]);
    };
    const step = (w: World, crew: Cpu[], word: number): number[] => {
      const said = crew.map((m) => m.think(w));
      stepWorld(w, [word, ...said]);
      return said;
    };
    const differ = (a: World, b: World, minds: Cpu[], words: readonly number[], others: readonly number[], quick: number, note: string): number => {
      const [as, bs] = [minds.map((m) => m.clone()), minds.map((m) => m.clone())];
      const touched = new Set<number>();
      let n = 0;
      for (let k = 0; k < quick + 20 && touched.size < minds.length; k++) {
        for (const { slot } of minds) if (body(a, slot) !== body(b, slot)) touched.add(slot);
        const [p, q] = [step(a, as, words[k] ?? NEUTRAL), step(b, bs, others[k] ?? NEUTRAL)];
        minds.forEach(({ slot }, i) => {
          if (touched.has(slot) || p[i] === q[i]) return;
          expect(k, `${note} ${slot}`).toBeGreaterThanOrEqual(quick);
          n++;
        });
      }
      return n;
    };
    CPU.levels.forEach((skill, level) => {
      if (skill.brink) return;
      const quick = Math.min(skill.react[0], skill.track);
      for (const seed of [3, 4, 5, 6]) {
        const w = createWorld(setupOf(seed));
        const hand = new Masher(seed * 31 + level);
        const words = Array.from({ length: 1500 }, () => hand.next());
        const minds = [1, 2, 3].map((slot) => new Cpu(slot, level, seed));
        for (let i = 0; i < 1400 && !w.over; i++) {
          const note = `${skill.name} ${seed} ${i}`;
          if (words[i]! & ~words[Math.max(0, i - 1)]! & (FACES << 4)) changed.press += differ(cloneWorld(w), cloneWorld(w), minds, words.slice(i), [], quick, note);
          const v = bySlot(w, 0)!;
          if (i % 4 === 0 && isReacting(v) && w.fighters.some((f) => f.mHits > 0 && aimedAt(f) === 0)) {
            const caught = cloneWorld(w);
            bySlot(caught, 0)!.ex = 100;
            changed.escape += differ(cloneWorld(caught), caught, minds, [BTN.burst << 4], [], quick, `${note} 覚醒抜け`);
          }
          const beaten = i % 4 === 0 && w.fighters.find((f) => isReacting(f) && !f.yellow && w.fighters.some((o) => o.slot > 0 && o.mHits > 0 && aimedAt(o) === f.slot));
          if (beaten) {
            const piled = cloneWorld(w);
            const sore = bySlot(piled, beaten.slot)!;
            sore.corr += 0.2;
            sore.downValue = Math.min(SYSTEM.damage.downLimit - 0.1, sore.downValue + 2);
            changed.pile += differ(cloneWorld(w), piled, minds, words.slice(i), words.slice(i), quick, `${note} 相方の弾`);
          }
          step(w, minds, words[i]!);
        }
      }
    });
    expect(changed.press).toBeGreaterThan(100);
    expect(changed.escape).toBeGreaterThan(20);
    expect(changed.pile).toBeGreaterThan(20);
  });
  test("変形して飛び、押し続けて撃ち、巻き切ってから撃ち、水面を跳ねる", { timeout: 60000 }, () => {
    const crew = ["ballast", "skipjack", "outrigger", "capstan"];
    const log: SimEvent[] = [];
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 41 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        log.push(...w.events);
      });
    }
    const count = (t: SimEvent["t"], slot: number, s = "", v = -1): number => log.filter((e) => e.t === t && e.a === slot && e.s.startsWith(s) && (v < 0 || e.v === v)).length;
    crew.forEach((id, slot) => expect(count("morph", slot, "", 1), id).toBeGreaterThan(6));
    expect(count("shoot", 0, "ballast.main") / count("charge", 0, "ballast.main")).toBeGreaterThan(3);
    expect(count("skip", 1)).toBeGreaterThan(2);
    expect(count("charge", 3, "capstan.main.three")).toBeGreaterThan(2);
  });
  test("ブーストが減ると、離れていても、ぴょん格で早く地面へ降りる", { timeout: 60000 }, () => {
    const crew = ["halyard", "cutwater", "harpoon", "ballast"];
    const used = [0, 0, 0, 0];
    let away = 0;
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch({ stage: s % 3, seed: 61 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        for (const e of w.events) {
          if (e.t !== "charge" || e.s !== `${crew[e.a]}.b`) continue;
          used[e.a]!++;
          const [f, t] = [bySlot(w, e.a)!, bySlot(w, aimedAt(bySlot(w, e.a)!))!];
          if (Math.hypot(f.x - t.x, f.z - t.z) > 60) away++;
        }
      });
    }
    crew.forEach((id, slot) => expect(used[slot], id).toBeGreaterThan(0));
    expect(away).toBeGreaterThan(2);
  });
  test("盾で防げないプレッシャーは溜めを見て範囲の外へ離れ、狙い直すミサイルは突っ込む前に踏む。弱いほど遅れる", { timeout: 60000 }, () => {
    const caught = (level: number, id: string, dist: number, script: string, frames: number): number => MACHINES.filter((_, machine) => {
      const r = rig([machineIndex(id.split(".")[0]!), null, machine, null], { dist });
      const mind = new Cpu(2, level, machine);
      const words = parse(script);
      for (let k = 0; k < frames; k++) r.step([words[k] ?? NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
      return r.log.some((e) => e.t === "hit" && e.a === 2 && e.s === id);
    }).length;
    const total = (level: number, id: string, dists: number[], script: string, frames: number): number => dists.reduce((n, d) => n + caught(level, id, d, script, frames), 0);
    const [slow, quick] = [0, CPU.levels.length - 1].map((level) => ({ pulse: total(level, "foghorn.spmelee", [24, 30, 36, 44], "5Z*3", 60), swarm: total(level, "bollard.sub", [120, 160, 200], "5S*3", 170) }));
    expect(quick!.pulse).toBeLessThan(10);
    expect(slow!.pulse).toBeGreaterThan(quick!.pulse + 12);
    expect(quick!.swarm).toBeLessThan(22);
    expect(slow!.swarm).toBeGreaterThan(quick!.swarm + 10);
  });
  test("海神は、当たる直前まで弾を引き付けて避け、近くで撃つ構えには、弾が出る前に避け始める", { timeout: 60000 }, () => {
    const [shot] = parse("5A");
    const duels = (level: number, dists: number[]): { hits: number; early: number; left: number[] } => {
      const got = { hits: 0, early: 0, left: [] as number[] };
      for (const dist of dists) for (const machine of MACHINES.keys()) {
        const r = rig([machineIndex("halyard"), null, machine, null], { dist });
        const mind = new Cpu(2, level, machine);
        const [shooter, me] = [bySlot(r.w, 0)!, bySlot(r.w, 2)!];
        let [calm, out] = [true, false];
        for (let k = 0; k < 90; k++) {
          const pad = mind.think(r.w);
          shooter.inv = 2;
          r.step([k === 20 ? shot! : NEUTRAL, NEUTRAL, pad, NEUTRAL]);
          shooter.inv = 0;
          const s = r.w.shots.find((q) => q.owner === 0);
          out ||= s !== undefined;
          if (!calm || k < 20 || me.st !== ST.step || me.sf > 1) continue;
          const left = s && ((me.x - s.x) * s.vx + (me.z - s.z) * s.vz) / (s.vx ** 2 + s.vz ** 2);
          if (left !== undefined && left > 0) got.left.push(left);
          else if (!out) got.early++;
          calm = false;
        }
        if (r.log.some((e) => e.t === "hit" && e.a === 2)) got.hits++;
      }
      return got;
    };
    const top = CPU.levels.length - 1;
    const [near, far] = [duels(top, [30, 40, 50]), duels(top, [120, 140, 160, 180])];
    expect(near.hits).toBeLessThan(4);
    expect(duels(top - 1, [30, 40, 50]).hits).toBeGreaterThan(near.hits + 4);
    expect(near.early).toBeGreaterThan(5);
    expect(far.left.length).toBeGreaterThan(8);
    expect(Math.max(...far.left)).toBeLessThan(CPU.levels[top]!.brink! + 1);
  });
  test("狙っていない敵が横から撃つ弾は、弾の進む線から離れる向きに避ける", { timeout: 60000 }, () => {
    const [shot] = parse("5A");
    const got = { steps: 0, hits: 0 };
    for (const level of [4, 5]) for (const dist of [60, 80, 100, 120]) for (const at of [10, 34]) for (const side of [-1, 1]) for (const machine of MACHINES.keys()) {
      const r = rig([machineIndex("fender"), machineIndex("halyard"), machine, null], { dist: 160 });
      const mind = new Cpu(2, level, machine);
      const me = bySlot(r.w, 2)!;
      Object.assign(bySlot(r.w, 1)!, { x: side * dist, z: me.z, yaw: -side * Math.PI / 2 });
      let stepped = false;
      for (let k = 0; k < at + 60; k++) {
        const coming = look(r.w, me).threats.some((t) => t.kind === "shot" && miss(t, me).at > 0 && miss(t, me).off < 17);
        r.step([NEUTRAL, k === at ? shot! : NEUTRAL, mind.think(r.w), NEUTRAL]);
        stepped ||= coming && me.st === ST.step && me.sf <= 1;
      }
      if (!stepped) continue;
      got.steps++;
      if (r.log.some((e) => e.t === "hit" && e.a === 2)) got.hits++;
    }
    expect(got.steps).toBeGreaterThan(60);
    expect(got.hits / got.steps).toBeLessThan(0.12);
  });
  test("燃え残る炎は回り込んで避け、構えの長い照射は、放たれる前に線から外れる", { timeout: 60000 }, () => {
    const blaze = PLAYS.get("halyard.spmelee")!.def.spawns![0]!.shot.leave!;
    const runs = [4, 5].flatMap((level) => [...MACHINES.keys()].flatMap((machine) => [1, 2, 3].map((seed) => {
      const r = rig([machineIndex("halyard"), null, machine, null], { dist: 300 });
      const z = bySlot(r.w, 2)!.z + 45;
      for (const x of [-33, -22, -11, 0, 11, 22, 33]) launch(r.w, bySlot(r.w, 0)!, { ...blaze, life: 900 }, [x, 1, z], 0, 0, 0, "halyard.spmelee", 1, { slot: 2, live: false, track: false, x, y: 0, z, vx: 0, vz: 0 });
      const mind = new Cpu(2, level, machine * 5 + seed);
      for (let k = 0; k < 240; k++) {
        const word = mind.think(r.w);
        r.step([NEUTRAL, NEUTRAL, k < 40 ? NEUTRAL : word, NEUTRAL]);
      }
      return { burnt: r.log.some((e) => e.t === "hit" && e.a === 2), past: bySlot(r.w, 2)!.z > z };
    })));
    expect(runs.filter((q) => q.past).length / runs.length).toBeGreaterThan(0.8);
    expect(runs.filter((q) => q.burnt).length / runs.length).toBeLessThan(0.25);
    const [wide] = parse("5X");
    const caught = (level: number): number => {
      const hits = [90, 130, 170].flatMap((dist) => [...MACHINES.keys()].flatMap((machine) => [0, 25, 50].map((lead) => {
        const r = rig([machineIndex("bollard"), null, machine, null], { dist });
        const mind = new Cpu(2, level, machine + lead);
        for (let k = 0; k < lead + 130; k++) r.step([k >= lead && k < lead + 3 ? wide! : NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
        return r.log.some((e) => e.t === "hit" && e.a === 2);
      })));
      return hits.filter(Boolean).length / hits.length;
    };
    const [weak, strong, top] = [0, 4, 5].map(caught);
    expect(strong).toBeLessThan(weak! - 0.1);
    expect(top).toBeLessThan(strong! - 0.1);
  });
  test("霧は遠くから狙われた時に、綱の機雷は追われたらすぐに出し、針は残っている時だけ引き戻す", { timeout: 60000 }, () => {
    const uses = (id: string, dist: number, each: (r: Rig) => void, when: (r: Rig) => boolean = () => true): { at: number; since: number }[] => Array.from({ length: 16 }, (_, seed) => {
      const r = rig([machineIndex("halyard"), null, machineIndex(id.split(".")[0]!), machineIndex("kedge")], { dist });
      const mind = new Cpu(2, 4, seed + 1);
      const list = [];
      let last = -Infinity;
      for (let k = 0; k < 300; k++) {
        each(r);
        if (when(r)) last = k;
        r.step([NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
        if (r.w.events.some((e) => e.t === "charge" && e.a === 2 && e.s === id)) list.push({ at: k, since: k - last });
      }
      return list;
    }).flat();
    const eye = (slot: number) => (r: Rig): void => {
      bySlot(r.w, 0)!.target = slot;
    };
    const chase = (speed: number) => (r: Rig): void => {
      const [f, me] = [bySlot(r.w, 0)!, bySlot(r.w, 2)!];
      const [dx, dz] = [me.x - f.x, me.z - f.z];
      const v = Math.hypot(dx, dz) > 50 ? speed / Math.hypot(dx, dz) : 0;
      Object.assign(f, { target: 2, vx: dx * v, vz: dz * v, x: f.x + dx * v, z: f.z + dz * v });
    };
    const mean = (list: { at: number }[]): number => list.reduce((n, q) => n + q.at, 0) / list.length;
    expect(uses("foghorn.sub", 130, eye(2)).length).toBeGreaterThan(5);
    expect(uses("foghorn.sub", 130, eye(3)).length).toBeLessThan(3);
    expect(mean(uses("kedge.sub.a", 130, chase(3)))).toBeLessThan(mean(uses("kedge.sub.a", 130, chase(0))) - 50);
    const pulls = uses("fid.spshot.back", 80, eye(2), (r) => r.w.shots.some((s) => s.spec.relay?.includes("fid.spshot.back")));
    expect(pulls.length).toBeGreaterThan(3);
    expect(Math.max(...pulls.map((q) => q.since))).toBeLessThan(20);
  });
  test("手で装填する弾倉は、撃ち終わりの硬直から装填を始め、隙を撃つときのほかは途中でやめない", { timeout: 60000 }, () => {
    const crew = ["kedge", "bollard", "kedge", "bollard"];
    const got = { loads: 0, early: 0, dropped: 0 };
    for (let s = 0; s < 32; s++) {
      const was = crew.map(() => ({ loading: 0, busy: false }));
      playMatch({ stage: s % 3, seed: 71 + s, slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })) }, 4, (w) => {
        was.forEach((p, slot) => {
          const f = bySlot(w, slot)!;
          if (f.loading && !p.loading) {
            got.loads++;
            if (p.busy) got.early++;
          }
          if (!f.loading && p.loading && f.ammo[p.loading - 1] === 0) got.dropped++;
          Object.assign(p, { loading: f.loading, busy: f.act !== null });
        });
      });
    }
    expect(got.early).toBeGreaterThan(120);
    expect(got.dropped / got.loads).toBeLessThan(0.32);
  });
  test("強いほど勝つ", { timeout: 60000 }, () => {
    for (const [strong, weak] of [[4, 1], [5, 4]] as const) {
      let won = 0;
      for (let s = 0; s < 24; s++) {
        const side = s % 2;
        const t = playMatch(setupOf(300 + s), [0, 1, 2, 3].map((i) => (i >> 1 === side ? strong : weak)));
        if (t.winner === side) won++;
      }
      expect(won, CPU.levels[strong]!.name).toBeGreaterThan(17);
    }
  });
});
