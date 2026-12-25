import { describe, expect, test } from "vite-plus/test";
import { Cpu, PLAYS, closestPass, look, playMatch } from "#/ai/index.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  aimedAt,
  bySlot,
  cloneWorld,
  createWorld,
  firesAt,
  goalAt,
  isReacting,
  launch,
  packPad,
  stepWorld,
  unpackPad,
  type Pad,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import {
  CPU,
  MACHINES,
  SYSTEM,
  machineIndex,
  type ActionDef,
  type BurstId,
} from "#/tuning/index.ts";
import { parse, rig, setupOf, type Rig } from "./drive.ts";
import { Masher } from "./masher.ts";

const mirrored = (word: number): number => {
  const pad = unpackPad(word);
  return packPad({ ...pad, x: -pad.x as Pad["x"], y: -pad.y as Pad["y"] });
};
const FACES = BTN.shot | BTN.melee | BTN.jump | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;

describe("CPU", () => {
  test(
    "海神のほかは、押したものが相手の動きに出てから、反応の速さの分だけ遅れて気づく",
    { timeout: 240000 },
    () => {
      const changed = { press: 0, release: 0, lever: 0, escape: 0, pile: 0 };
      const body = (w: World, slot: number): string => {
        const { x, y, z, state, stateFrame, boost, hp, hitsLanded, hitstop } = bySlot(w, slot)!;
        return JSON.stringify([x, y, z, state, stateFrame, boost, hp, hitsLanded, hitstop]);
      };
      const step = (w: World, crew: Cpu[], word: number): number[] => {
        const said = crew.map((m) => m.think(w));
        stepWorld(w, [word, ...said]);
        return said;
      };
      const differ = (
        a: World,
        b: World,
        minds: Cpu[],
        words: readonly number[],
        others: readonly number[],
        quick: number,
        note: string,
      ): number => {
        const [as, bs] = [minds.map((m) => m.clone()), minds.map((m) => m.clone())];
        const touched = new Set<number>();
        let n = 0;
        for (let k = 0; k < quick + 20 && touched.size < minds.length; k++) {
          for (const { slot } of minds) if (body(a, slot) !== body(b, slot)) touched.add(slot);
          const [p, q] = [step(a, as, words[k] ?? NEUTRAL), step(b, bs, others[k] ?? NEUTRAL)];
          a.halt = b.halt = Math.max(a.halt, b.halt);
          while (b.halt > 0)
            for (const [w, crew] of [
              [a, as],
              [b, bs],
            ] as const)
              step(w, crew, NEUTRAL);
          minds.forEach(({ slot }, i) => {
            if (touched.has(slot) || p[i] === q[i]) return;
            expect(k, `${note} ${slot}`).toBeGreaterThanOrEqual(quick);
            n++;
          });
        }
        return n;
      };
      CPU.levels.forEach((skill, level) => {
        if (skill.dodgesFramesBeforeHit) return;
        const quick = Math.min(skill.noticesAfter[0], skill.seesFramesAgo);
        for (const [seed, played] of [
          [3, "skipjack"],
          [4, "fresnel"],
          [5, "sextant"],
          [6, "halyard"],
        ] as const) {
          const setup = setupOf(seed);
          setup.slots[0]!.machine = machineIndex(played);
          const w = createWorld(setup);
          const hand = new Masher(seed * 31 + level);
          const words = Array.from({ length: 1500 }, () => hand.next());
          const minds = [1, 2, 3].map((slot) => new Cpu(slot, level, seed));
          for (let i = 0; i < 1400 && !w.over; i++) {
            const note = `${skill.name} ${seed} ${i}`;
            const [was, now] = [words[Math.max(0, i - 1)]!, words[i]!];
            const otherwise = (others: readonly number[], how: string): number =>
              differ(
                cloneWorld(w),
                cloneWorld(w),
                minds,
                words.slice(i),
                others,
                quick,
                `${note} ${how}`,
              );
            if (now & ~was & (FACES << 4)) changed.press += otherwise([], "押す");
            const released = was & ~now & (FACES << 4);
            if (released)
              changed.release += otherwise(
                words.slice(i).map((word, k) => (k < 30 ? word | released : word)),
                "離す",
              );
            if ((now & 15) !== (was & 15))
              changed.lever += otherwise(words.slice(i).map(mirrored), "倒す");
            const v = bySlot(w, 0)!;
            if (i % 4 === 0 && isReacting(v) && !v.yellowLock) {
              const caught = cloneWorld(w);
              bySlot(caught, 0)!.ex = 100;
              changed.escape += differ(
                cloneWorld(caught),
                caught,
                minds,
                [BTN.burst << 4],
                [],
                quick,
                `${note} 覚醒抜け`,
              );
            }
            const beaten =
              i % 4 === 0 &&
              w.fighters.find(
                (f) =>
                  isReacting(f) &&
                  !f.yellowLock &&
                  w.fighters.some((o) => o.slot > 0 && o.hitsLanded > 0 && aimedAt(o) === f.slot),
              );
            if (beaten) {
              const piled = cloneWorld(w);
              const sore = bySlot(piled, beaten.slot)!;
              sore.correction += 0.2;
              sore.downValue = Math.min(SYSTEM.damage.downLimit - 0.1, sore.downValue + 2);
              changed.pile += differ(
                cloneWorld(w),
                piled,
                minds,
                words.slice(i),
                words.slice(i),
                quick,
                `${note} 相方の弾`,
              );
            }
            step(w, minds, words[i]!);
          }
        }
      });
      expect(changed.press).toBeGreaterThan(100);
      expect(changed.release).toBeGreaterThan(60);
      expect(changed.lever).toBeGreaterThan(40);
      expect(changed.escape).toBeGreaterThan(20);
      expect(changed.pile).toBeGreaterThan(20);
    },
  );
  test("変形して飛び、押し続けて撃ち、巻き切ってから撃ち、水面を跳ねる", { timeout: 60000 }, () => {
    const crew = ["ballast", "skipjack", "outrigger", "capstan"];
    const log: SimEvent[] = [];
    for (const s of [0, 1, 2, 3, 4, 5]) {
      playMatch(
        {
          stage: s % 3,
          seed: 41 + s,
          slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })),
        },
        4,
        (w) => {
          log.push(...w.events);
        },
      );
    }
    const count = (t: SimEvent["t"], slot: number, s = "", v = -1): number =>
      log.filter((e) => e.t === t && e.a === slot && e.s.startsWith(s) && (v < 0 || e.v === v))
        .length;
    crew.forEach((id, slot) => expect(count("morph", slot, "", 1), id).toBeGreaterThan(6));
    expect(count("shoot", 0, "ballast.main") / count("charge", 0, "ballast.main")).toBeGreaterThan(
      3,
    );
    expect(count("skip", 1)).toBeGreaterThan(2);
    expect(count("charge", 3, "capstan.main.three")).toBeGreaterThan(2);
  });
  test(
    "ブーストが減ると、離れていても、ぴょん格で跳んで降り、当たらなければ着地の隙を横ステップで抜ける",
    { timeout: 60000 },
    () => {
      const crew = ["halyard", "cutwater", "harpoon", "ballast"];
      const used = [0, 0, 0, 0];
      let [away, missed, stepped] = [0, 0, 0];
      for (const s of [0, 1, 2, 3, 4, 5]) {
        const landed = [false, false, false, false];
        playMatch(
          {
            stage: s % 3,
            seed: 61 + s,
            slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })),
          },
          4,
          (w) => {
            for (const e of w.events) {
              if (e.t !== "charge" || e.s !== `${crew[e.a]}.b`) continue;
              used[e.a]!++;
              const [f, t] = [bySlot(w, e.a)!, bySlot(w, aimedAt(bySlot(w, e.a)!))!];
              if (Math.hypot(f.x - t.x, f.z - t.z) > 60) away++;
            }
            for (const f of w.fighters) {
              const lies =
                f.action?.id === `${crew[f.slot]}.b` && f.grounded === 1 && f.hitsLanded === 0;
              if (landed[f.slot] && !lies && f.hitsLanded === 0) {
                missed++;
                if (f.state === ST.step) stepped++;
              }
              landed[f.slot] = lies;
            }
          },
        );
      }
      crew.forEach((id, slot) => expect(used[slot], id).toBeGreaterThan(0));
      expect(away).toBeGreaterThan(2);
      expect(stepped / missed).toBeGreaterThan(0.35);
    },
  );
  test(
    "盾で防げないプレッシャーは溜めを見て範囲の外へ離れ、狙い直すミサイルは突っ込む前に踏む。弱いほど遅れる",
    { timeout: 60000 },
    () => {
      const caught = (
        level: number,
        id: string,
        dist: number,
        script: string,
        frames: number,
      ): number =>
        MACHINES.filter((_, machine) => {
          const r = rig([machineIndex(id.split(".")[0]!), null, machine, null], { dist });
          const mind = new Cpu(2, level, machine);
          const words = parse(script);
          for (let k = 0; k < frames; k++)
            r.step([words[k] ?? NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
          return r.log.some((e) => e.t === "hit" && e.a === 2 && e.s === id);
        }).length;
      const total = (
        level: number,
        id: string,
        dists: number[],
        script: string,
        frames: number,
      ): number => dists.reduce((n, d) => n + caught(level, id, d, script, frames), 0);
      const [slow, quick] = [0, CPU.levels.length - 1].map((level) => ({
        pulse: total(level, "foghorn.spmelee", [24, 30, 36, 44], "5Z*3", 60),
        swarm: total(level, "bollard.sub", [120, 160, 200], "5S*3", 170),
      }));
      expect(quick!.pulse).toBeLessThan(10);
      expect(slow!.pulse).toBeGreaterThan(quick!.pulse + 12);
      expect(quick!.swarm).toBeLessThan(22);
      expect(slow!.swarm).toBeGreaterThan(quick!.swarm + 10);
    },
  );
  test(
    "海神は、当たる直前まで弾を引き付けて避け、近くで撃つ構えには、弾が出る前に避け始める",
    { timeout: 60000 },
    () => {
      const [shot] = parse("5A");
      const many = [0, 100, 200];
      const duels = (
        level: number,
        dists: number[],
        deals = [0],
      ): { hits: number; early: number; left: number[] } => {
        const got = { hits: 0, early: 0, left: [] as number[] };
        for (const [dist, deal] of dists.flatMap((d) => deals.map((k) => [d, k] as const)))
          for (const machine of MACHINES.keys()) {
            const r = rig([machineIndex("halyard"), null, machine, null], { dist });
            const mind = new Cpu(2, level, machine + deal);
            const [shooter, me] = [bySlot(r.w, 0)!, bySlot(r.w, 2)!];
            let [calm, out] = [true, false];
            for (let k = 0; k < 90; k++) {
              const pad = mind.think(r.w);
              shooter.invincibleLeft = 2;
              r.step([k === 20 ? shot! : NEUTRAL, NEUTRAL, pad, NEUTRAL]);
              shooter.invincibleLeft = 0;
              const s = r.w.shots.find((q) => q.owner === 0);
              out ||= s !== undefined;
              if (!calm || k < 20 || me.state !== ST.step || me.stateFrame > 1) continue;
              const left =
                s && ((me.x - s.x) * s.vx + (me.z - s.z) * s.vz) / (s.vx ** 2 + s.vz ** 2);
              if (left !== undefined && left > 0) got.left.push(left);
              else if (!out) got.early++;
              calm = false;
            }
            if (r.log.some((e) => e.t === "hit" && e.a === 2)) got.hits++;
          }
        return got;
      };
      const top = CPU.levels.length - 1;
      const near = duels(top, [30, 40, 50], many);
      const far = duels(top, [120, 140, 160, 180]);
      expect(near.hits).toBeLessThan(12);
      expect(duels(top - 1, [30, 40, 50], many).hits).toBeGreaterThan(near.hits + 18);
      expect(near.early).toBeGreaterThan(15);
      expect(far.left.length).toBeGreaterThan(8);
      expect(Math.max(...far.left)).toBeLessThan(CPU.levels[top]!.dodgesFramesBeforeHit! + 1);
    },
  );
  test(
    "狙っていない敵が横から撃つ弾は、弾の進む線から離れる向きに避ける",
    { timeout: 60000 },
    () => {
      const [shot] = parse("5A");
      const got = { steps: 0, hits: 0 };
      for (const level of [4, 5])
        for (const dist of [60, 80, 100, 120])
          for (const at of [10, 34])
            for (const side of [-1, 1])
              for (const machine of MACHINES.keys()) {
                const r = rig([machineIndex("fender"), machineIndex("halyard"), machine, null], {
                  dist: 160,
                });
                const mind = new Cpu(2, level, machine);
                const me = bySlot(r.w, 2)!;
                Object.assign(bySlot(r.w, 1)!, {
                  x: side * dist,
                  z: me.z,
                  yaw: (-side * Math.PI) / 2,
                });
                let stepped = false;
                for (let k = 0; k < at + 60; k++) {
                  const coming = look(r.w, me).threats.some(
                    (t) =>
                      t.kind === "shot" && closestPass(t, me).at > 0 && closestPass(t, me).off < 17,
                  );
                  r.step([NEUTRAL, k === at ? shot! : NEUTRAL, mind.think(r.w), NEUTRAL]);
                  stepped ||= coming && me.state === ST.step && me.stateFrame <= 1;
                }
                if (!stepped) continue;
                got.steps++;
                if (r.log.some((e) => e.t === "hit" && e.a === 2)) got.hits++;
              }
      expect(got.steps).toBeGreaterThan(60);
      expect(got.hits / got.steps).toBeLessThan(0.12);
    },
  );
  test(
    "燃え残る炎は回り込んで避け、構えの長い照射は、放たれる前に線から外れる",
    { timeout: 60000 },
    () => {
      const blaze = PLAYS.get("halyard.cm")!.def.spawns![0]!.shot.leave!;
      const runs = [4, 5].flatMap((level) =>
        [...MACHINES.keys()].flatMap((machine) =>
          [1, 2, 3].map((seed) => {
            const r = rig([machineIndex("halyard"), null, machine, null], { dist: 300 });
            const z = bySlot(r.w, 2)!.z + 45;
            for (const x of [-33, -22, -11, 0, 11, 22, 33])
              launch(
                r.w,
                bySlot(r.w, 0)!,
                { ...blaze, life: 900 },
                [x, 1, z],
                0,
                0,
                0,
                "halyard.cm",
                1,
                { ...goalAt(2, undefined, false), x, z },
              );
            const mind = new Cpu(2, level, machine * 5 + seed);
            for (let k = 0; k < 240; k++) {
              const word = mind.think(r.w);
              r.step([NEUTRAL, NEUTRAL, k < 40 ? NEUTRAL : word, NEUTRAL]);
            }
            return {
              burnt: r.log.some((e) => e.t === "hit" && e.a === 2),
              past: bySlot(r.w, 2)!.z > z,
            };
          }),
        ),
      );
      expect(runs.filter((q) => q.past).length / runs.length).toBeGreaterThan(0.8);
      expect(runs.filter((q) => q.burnt).length / runs.length).toBeLessThan(0.25);
      const [wide] = parse("5X");
      const caught = (level: number): number => {
        const hits = [90, 130, 170].flatMap((dist) =>
          [...MACHINES.keys()].flatMap((machine) =>
            [0, 25, 50].map((lead) => {
              const r = rig([machineIndex("bollard"), null, machine, null], { dist });
              const mind = new Cpu(2, level, machine + lead);
              for (let k = 0; k < lead + 130; k++)
                r.step([
                  k >= lead && k < lead + 3 ? wide! : NEUTRAL,
                  NEUTRAL,
                  mind.think(r.w),
                  NEUTRAL,
                ]);
              return r.log.some((e) => e.t === "hit" && e.a === 2);
            }),
          ),
        );
        return hits.filter(Boolean).length / hits.length;
      };
      const [weak, strong, top] = [0, 4, 5].map(caught);
      expect(strong).toBeLessThan(weak! - 0.1);
      expect(top).toBeLessThan(strong! - 0.1);
    },
  );
  test("周りを飛んで撃つ子機は、撃たれる直前に踏んで外す", { timeout: 60000 }, () => {
    const caught = (level: number): number => {
      const got = { balls: new Set<string>(), hits: 0 };
      for (const [id, script] of [
        ["davit", "5X*3"],
        ["sextant", "5S*3"],
      ] as const)
        for (const dist of [60, 90, 120])
          for (const machine of MACHINES.keys()) {
            const r = rig([machineIndex(id), null, machine, null], { dist });
            const mind = new Cpu(2, level, machine + dist);
            const words = parse(`5*10 ${script}`);
            for (let k = 0; k < 150; k++) {
              r.step([words[k] ?? NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
              for (const s of r.w.shots)
                if (s.owner === 0 && s.spec.kind !== "drone")
                  got.balls.add(`${id}${dist}.${machine}.${s.id}`);
            }
            got.hits += r.log.filter((e) => e.t === "hit" && e.a === 2).length;
          }
      return got.hits / got.balls.size;
    };
    const [weak, strong, top] = [0, 4, 5].map(caught);
    expect(weak).toBeGreaterThan(0.6);
    expect(strong).toBeLessThan(0.55);
    expect(top).toBeLessThan(0.55);
  });
  test("突進が当たったら、敵が落ちる前に、続く技へつなぐ", { timeout: 60000 }, () => {
    const rams = [
      ["davit.spmelee", "5Z*3"],
      ["semaphore.spmelee.fore", "8Z*3"],
      ["ballast.spmelee", "5Z*3"],
      ["fender.spmelee.fore", "8Z*3"],
    ] as const;
    const strings = rams.flatMap(([id, script]) =>
      [30, 45, 60].flatMap((dist) =>
        [1, 2, 3, 4].map((seed) => {
          const r = rig([machineIndex(id.split(".")[0]!), null, machineIndex("halyard"), null], {
            dist,
          });
          const mind = new Cpu(0, 4, seed);
          const words = parse(script);
          let landed = false;
          for (let k = 0; k < 160; k++) {
            const word = mind.think(r.w);
            landed ||= bySlot(r.w, 0)!.hitsLanded > 0;
            r.step([landed ? word : (words[k] ?? NEUTRAL), NEUTRAL, NEUTRAL, NEUTRAL]);
          }
          return new Set(r.log.flatMap((e) => (e.t === "hit" && e.a === 2 ? [e.s] : []))).size;
        }),
      ),
    );
    expect(strings.filter((n) => n > 1).length / strings.length).toBeGreaterThan(0.9);
  });
  test("撃った弾を捨てずに、弾が出る直前からダッシュを始める", { timeout: 60000 }, () => {
    const got = { shots: 0, early: 0, lost: 0 };
    for (let s = 0; s < 12; s++) {
      const was = [0, 1, 2, 3].map(() => ({ act: null as ActionDef | null, af: 0, parting: 0 }));
      playMatch(setupOf(300 + s), 4, (w) =>
        was.forEach((p, slot) => {
          const f = bySlot(w, slot)!;
          const at = p.act?.spawns ? firesAt(p.act) : -1;
          if (p.af < at && f.action === p.act && f.moveFrame >= at) got.shots++;
          if (f.firesAnyway && !p.parting) got.early++;
          if (
            p.act &&
            p.af < at - SYSTEM.input.firesAnywayWithin &&
            f.action !== p.act &&
            f.state === ST.dash
          )
            got.lost++;
          Object.assign(p, { act: f.action, af: f.moveFrame, parting: f.firesAnyway });
        }),
      );
    }
    expect(got.early / got.shots).toBeGreaterThan(0.12);
    expect(got.lost / got.shots).toBeLessThan(0.02);
  });
  test(
    "霧は遠くから狙われた時に、綱の機雷は追われたらすぐに出し、針は残っている時だけ引き戻す",
    { timeout: 60000 },
    () => {
      const uses = (
        id: string,
        dist: number,
        each: (r: Rig) => void,
        when: (r: Rig) => boolean = () => true,
        tries = 48,
      ): number[] =>
        Array.from({ length: tries }, (_, seed) => {
          const r = rig(
            [machineIndex("halyard"), null, machineIndex(id.split(".")[0]!), machineIndex("kedge")],
            { dist },
          );
          const mind = new Cpu(2, 4, seed + 1);
          const list = [];
          let last = -Infinity;
          for (let k = 0; k < 300; k++) {
            each(r);
            if (when(r)) last = k;
            r.step([NEUTRAL, NEUTRAL, mind.think(r.w), NEUTRAL]);
            if (r.w.events.some((e) => e.t === "charge" && e.a === 2 && e.s === id))
              list.push(k - last);
          }
          return list;
        }).flat();
      const eye =
        (slot: number) =>
        (r: Rig): void => {
          bySlot(r.w, 0)!.target = slot;
        };
      const chase =
        (speed: number) =>
        (r: Rig): void => {
          const [f, me] = [bySlot(r.w, 0)!, bySlot(r.w, 2)!];
          const [dx, dz] = [me.x - f.x, me.z - f.z];
          const v = Math.hypot(dx, dz) > 50 ? speed / Math.hypot(dx, dz) : 0;
          Object.assign(f, { target: 2, vx: dx * v, vz: dz * v, x: f.x + dx * v, z: f.z + dz * v });
        };
      const [fogs, idle, nets, spare] = [
        uses("foghorn.sub", 130, eye(2)),
        uses("foghorn.sub", 130, eye(3)),
        uses("kedge.sub.a", 130, chase(3)),
        uses("kedge.sub.a", 130, chase(0)),
      ].map((list) => list.length);
      expect(fogs).toBeGreaterThan(15);
      expect(idle).toBeLessThan(8);
      expect(nets).toBeGreaterThan(24);
      expect(spare).toBeLessThan(8);
      const pulls = uses(
        "fid.spshot.back",
        80,
        eye(2),
        (r) => r.w.shots.some((s) => s.spec.relay?.includes("fid.spshot.back")),
        144,
      );
      expect(pulls.length).toBeGreaterThan(3);
      expect(Math.max(...pulls)).toBeLessThan(20);
    },
  );
  test(
    "手で装填する弾倉は、撃ち終わりの硬直から装填を始め、隙を撃つときのほかは途中でやめない",
    { timeout: 240000 },
    () => {
      const crew = ["kedge", "bollard", "kedge", "bollard"];
      const got = { loads: 0, early: 0, dropped: 0 };
      for (let s = 0; s < 32; s++) {
        const was = crew.map(() => ({ loading: 0, busy: false }));
        playMatch(
          {
            stage: s % 3,
            seed: 71 + s,
            slots: crew.map((id) => ({ machine: machineIndex(id), burst: (s % 4) as BurstId })),
          },
          4,
          (w) => {
            was.forEach((p, slot) => {
              const f = bySlot(w, slot)!;
              if (f.loading && !p.loading) {
                got.loads++;
                if (p.busy) got.early++;
              }
              if (!f.loading && p.loading && f.ammo[p.loading - 1] === 0) got.dropped++;
              Object.assign(p, { loading: f.loading, busy: f.action !== null });
            });
          },
        );
      }
      expect(got.early).toBeGreaterThan(120);
      expect(got.dropped / got.loads).toBeLessThan(0.32);
    },
  );
  test("強いほど勝つ", { timeout: 240000 }, () => {
    for (const [strong, weak] of [
      [4, 1],
      [5, 4],
    ] as const) {
      let won = 0;
      for (let s = 0; s < 24; s++) {
        const side = s % 2;
        const t = playMatch(
          setupOf(300 + s),
          [0, 1, 2, 3].map((i) => (i >> 1 === side ? strong : weak)),
        );
        if (t.winner === side) won++;
      }
      expect(won, CPU.levels[strong]!.name).toBeGreaterThan(17);
    }
  });
});
