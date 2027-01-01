import { Vector3 } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { mechOf } from "#/mech/index.ts";
import { segmentHit, type Fighter } from "#/sim/index.ts";
import { enter, rig, type Rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, type MoveCard } from "#/tuning/index.ts";
import { Follow, crestOf, deckOf } from "./camera.ts";
import { cut, duet, type CameraCue } from "./cue-kit.ts";
import { cuesOf } from "./cues.ts";

const DEG = 180 / Math.PI;
const CORE = 9.5;
const MASH = " 5*5 5B";
const wrap = (a: number): number => a - Math.round(a / 360) * 360;

class Watch {
  private readonly r: Rig;
  private readonly follow: Follow;
  private readonly f: Fighter;
  private readonly t: Fighter;
  private head = 0;
  private lost = 0;
  private facing = 0;
  turned = 0;
  most = 0;
  unseen = 0;
  mirrored = 0;
  far = 0;
  walled = 0;

  constructor(r: Rig) {
    this.r = r;
    [this.f, this.t] = [r.w.fighters[0]!, r.w.fighters[1]!];
    const model = mechOf(MACHINES[this.f.machine]!.id);
    this.follow = Object.assign(new Follow(), { crest: crestOf(model), deck: deckOf(model) });
    for (let i = 0; i < 40; i++) this.tick();
    Object.assign(this, { unseen: 0, far: 0, walled: 0 });
    this.release();
  }

  release(): void {
    this.turned = this.most = this.facing = this.mirrored = 0;
  }

  play(script: string): void {
    this.r.play([script], 0, () => this.tick());
  }

  tick(cue?: CameraCue | null): void {
    const { f, t, follow, head } = this;
    const { stage } = this.r.w;
    const { camera } = follow;
    follow.tick(stage, f, t, [], cue);
    follow.frame(1, new Vector3(f.x, f.y, f.z), stage, 16 / 9);
    const { x, z } = camera.getWorldDirection(new Vector3());
    this.head = Math.atan2(x, z) * DEG;
    this.turned += wrap(this.head - head);
    this.most = Math.max(this.most, Math.abs(this.turned));
    const foe = new Vector3(t.x, t.y + CORE, t.z).project(camera);
    this.lost = foe.z < 1 && Math.max(Math.abs(foe.x), Math.abs(foe.y)) < 1 ? 0 : this.lost + 1;
    this.unseen = Math.max(this.unseen, this.lost);
    const [dx, dz] = [t.x - f.x, t.z - f.z];
    const across = Math.abs(wrap(this.head - Math.atan2(dx, dz) * DEG)) > 115;
    this.facing = across && Math.hypot(dx, dz) > 8 ? this.facing + 1 : 0;
    this.mirrored = Math.max(this.mirrored, this.facing);
    const own = new Vector3(f.x, f.y + CORE, f.z);
    const eye = camera.position;
    this.far = Math.max(this.far, eye.distanceTo(own));
    if (segmentHit(stage, own.x, own.y, own.z, eye.x, eye.y, eye.z) >= 0) this.walled++;
  }
}

const dashes = [...CARDS.values()].filter((c) => c.key === "melee.d" && isMelee(c.def));
const paired = dashes.filter((c) => cuesOf(c.def)[0]!.some((q) => q.duet));
const named = (c: MoveCard): [string, MoveCard] => [MACHINES[c.machine]!.id, c];
const against = (c: MoveCard, dist: number): Rig =>
  rig([c.machine, null, c.machine ? 0 : 1, null], { dist, training: true });

describe.each([
  ["2機を横から撮る演出", duet()({ start: 10, total: 40 }, 0)[0]!],
  ["斜めから撮る演出", cut()({ start: 10, total: 40 }, 0)[0]!],
])("%s", (_, cue) => {
  test.each([1, 2, 3, 4])("敵と%i回すれ違ってから解いても、カメラが回りすぎない", (times) => {
    for (const aside of [0, 14])
      for (let held = 2; held <= 30; held += 4) {
        const r = against(dashes[0]!, 40);
        const [f, t] = [r.w.fighters[0]!, r.w.fighters[1]!];
        const watch = new Watch(r);
        for (let n = 1; n <= times; n++) {
          const [x, z] = [f.x, f.z];
          for (let i = 1; i <= (n < times ? 20 : held); i++) {
            const k = Math.min(1, i / 12);
            f.x = x + (t.x + (n % 2 ? aside : -aside) - x) * k;
            f.z = z + (t.z - z) * 2 * k;
            watch.tick(cue);
          }
        }
        watch.release();
        for (let i = 0; i < 90; i++) watch.tick(null);
        expect({ aside, held, over: watch.most > 215 }).toEqual({ aside, held, over: false });
      }
  });
});

test.each(dashes.map(named))(
  "%s のBD格は、途中で動いても、カメラが回りすぎず、敵を見失わない",
  (_, c) => {
    for (const move of ["5C*40", "2C 2 2C*40", "6 5 6 5*40"])
      for (const more of [2, 4, 10]) {
        const r = against(c, 30);
        const watch = new Watch(r);
        watch.play(`${enter(r.w.fighters[0]!, c)}${MASH.repeat(more)} 5*20`);
        watch.release();
        watch.play(`${move} 5*30`);
        const at = `${move} ${more}`;
        expect({ at, over: watch.most > 225 }).toEqual({ at, over: false });
        expect({ at, lost: watch.unseen > 5 }).toEqual({ at, lost: false });
        expect({ at, away: watch.far > 100 }).toEqual({ at, away: false });
      }
  },
);

test.each(paired.map(named))(
  "%s のBD格は、敵の後ろに壁があっても、カメラが壁の中に留まらない",
  (_, c) => {
    for (const dist of [30, 60])
      for (const room of [4, 14, 30]) {
        const r = against(c, dist);
        const { x, z } = r.w.fighters[1]!;
        const size = { hx: 60, hz: 20, y0: 0, y1: 80, yaw: 0 };
        const solids = [{ t: "box" as const, tag: "wall", x, z: z - room - 20, ...size }];
        r.w.stage = { ...r.w.stage, solids };
        const watch = new Watch(r);
        watch.play(`${enter(r.w.fighters[0]!, c)}${MASH.repeat(22)}`);
        expect({ dist, room, walled: watch.walled > 25 }).toEqual({ dist, room, walled: false });
      }
  },
);

test.each(dashes.map(named))(
  "%s のBD格を、当てた後や空振りの後にもう一度出しても、カメラが回りすぎない",
  (_, c) => {
    for (const { dodged = 0, more = 0, wait } of [
      { more: 2, wait: 14 },
      { more: 5, wait: 14 },
      { dodged: 999, wait: 40 },
    ]) {
      const r = against(c, 40);
      r.w.fighters[1]!.invincibleLeft = dodged;
      const dash = enter(r.w.fighters[0]!, c);
      const watch = new Watch(r);
      watch.play(`${dash}${MASH.repeat(more)} 5*${wait} ${dash} 5*60`);
      expect({ dodged, more, over: watch.most > 200 }).toEqual({ dodged, more, over: false });
    }
  },
);

test.each(paired.map(named))(
  "%s のBD格からもう一度BD格を出しても、カメラが敵の側から見返さない",
  (_, c) => {
    for (const wait of [2, 6, 14, 24])
      for (let more = 0; more <= 8; more++) {
        const r = against(c, 30);
        const dash = enter(r.w.fighters[0]!, c);
        const watch = new Watch(r);
        watch.play(`${dash}${MASH.repeat(more)} 5*${wait}`);
        watch.release();
        watch.play(`${dash} 5*60`);
        const back = watch.mirrored > 10;
        expect({ wait, more, back }).toEqual({ wait, more, back: false });
      }
  },
);
