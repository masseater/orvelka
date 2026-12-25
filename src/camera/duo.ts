import { Vector3 } from "three/webgpu";
import { surfaceAt } from "#/sim/index.ts";
import type { Take } from "./camera.ts";
import { aim, placed, zoom, type Lens, type Pane } from "./frame.ts";
import { crowded, openness, roomy, sees, type Mass, type Scenery } from "./sight.ts";

export interface Moment {
  front: Mass;
  back: Mass;
  others: readonly Mass[];
}

export interface Pairing {
  scenery: Scenery;
  moments: readonly Moment[];
  pane: Pane;
  lens: Lens;
  lit: number;
  aspect: number;
  backlit: boolean;
}

const RAD = Math.PI / 180;
const ASIDE = [9, 16, 25, 37, 52, 70, 88].map((a) => a * RAD);
const BEHIND = [21, 29, 40, 56, 78, 108];
const HIGH = [2.4, 8.5];
const RIM = 6;
const NEAR = 17;
const CALM = 9 * RAD;
const LEAST = { own: 0.3, hit: 0.2, blast: 0.5 };
const PASSING = -0.2;
const CROWD = { most: 0.25, toll: 5 };
const SEEN = 0.8;
const MIDWAY = [0.25, 0.5, 0.75];
const SCREEN: Pane = { left: 0, right: 1, top: 0, bottom: 1 };
export const GRAZE = 0.1;

const boxes = new WeakMap<Mass, readonly Vector3[]>();

export function corners(m: Mass): readonly Vector3[] {
  const known = boxes.get(m);
  if (known) return known;
  const { at, tall, half } = m;
  const box = [0, tall].flatMap((y) =>
    [-half, half].flatMap((x) =>
      [-half, half].map((z) => new Vector3(at.x + x, at.y + y, at.z + z)),
    ),
  );
  boxes.set(m, box);
  return box;
}

const tallness = (p: Pane): number => p.bottom - p.top;

function covered(front: Pane, back: Pane): number {
  const wide = Math.min(front.right, back.right) - Math.max(front.left, back.left);
  const tall = Math.min(front.bottom, back.bottom) - Math.max(front.top, back.top);
  return (
    (Math.max(0, wide) * Math.max(0, tall)) /
    Math.max(1e-6, (back.right - back.left) * tallness(back))
  );
}

export function veiled(take: Take, subject: Mass, others: readonly Mass[], aspect: number): number {
  const far = take.eye.distanceTo(subject.at);
  const pane = placed(take, corners(subject), aspect);
  return Math.max(
    0,
    ...others
      .filter((o) => take.eye.distanceTo(o.at) < far)
      .map((o) => covered(placed(take, corners(o), aspect), pane)),
  );
}

const middleOf = ({ at, tall }: Mass): Vector3 => at.clone().setY(at.y + tall / 2);

const bearing = ({ eye, look }: Take): Vector3 => look.clone().sub(eye).normalize();

const pointsOf = ({ front, back }: Moment): Vector3[] => [...corners(front), ...corners(back)];

export function seatFor(q: Pairing): Take | null {
  const { scenery, moments, pane, lens, lit, aspect, backlit } = q;
  const { stage } = scenery;
  const last = moments.at(-1)!;
  const framed = backlit ? [last] : [moments[0]!, last];
  const views = framed.map((m) => ({ ...m, points: pointsOf(m) }));
  const axis = Math.atan2(last.front.at.x - last.back.at.x, last.front.at.z - last.back.at.z);
  const spots = moments.map(({ front }) => middleOf(front));

  const judged = (eye: Vector3, yaw: number): { take: Take; score: number } => {
    const shots = views.map(({ points }) => zoom(eye, points, pane, lens, aspect));
    const fov = Math.max(...shots.map((s) => s.fov));
    const over = Math.max(...shots.map((s) => s.over));
    const takes = views.map(({ points }): Take => ({
      eye,
      look: aim(eye, points, pane, fov, aspect).look,
      fov,
      roll: 0,
    }));
    const small = takes.some((take, n) => {
      const [own, foe] = [views[n]!.front, views[n]!.back].map((m) =>
        tallness(placed(take, corners(m), aspect)),
      ) as [number, number];
      return own < LEAST.own || foe < (backlit ? LEAST.blast : LEAST.hit);
    });
    const worth = views.reduce((sum, { front, back }, n) => {
      const [f, b] = [front, back].map((m) => placed(takes[n]!, corners(m), aspect)) as [
        Pane,
        Pane,
      ];
      const hidden = covered(f, b);
      return (
        sum +
        Math.min(1, tallness(b) / (backlit ? 0.7 : 0.34)) * 1.6 -
        Math.abs(tallness(f) - 0.62) * 1.4 -
        (backlit ? Math.abs(hidden - 0.3) * 1.2 : Math.max(0, hidden - 0.1) * 2.4) +
        (f.left + f.right < b.left + b.right ? 0.6 : 0)
      );
    }, 0);
    const flaws = moments.reduce((sum, { front, back, others }, n) => {
      const take = takes[Math.min(n, takes.length - 1)]!;
      const shade = [backlit ? last.front : front, back].map((m) =>
        veiled(take, m, others, aspect),
      );
      const away = 1 - covered(SCREEN, placed(take, corners(front), aspect));
      return sum + Math.max(0, Math.max(...shade) - GRAZE) * 8 + away * 3.6;
    }, 0);
    const swing = bearing(takes[0]!).angleTo(bearing(takes.at(-1)!));
    return {
      take: takes[0]!,
      score:
        worth / views.length -
        Math.max(0, over - 1) * 20 -
        flaws / moments.length -
        (small ? 9 : 0) -
        Math.max(0, swing - CALM) * 6 +
        Math.cos(yaw - lit) * (backlit ? 0 : 0.35),
    };
  };

  const { at } = last.front;
  const eyes = ASIDE.flatMap((aside) => [axis + aside, axis - aside]).flatMap((yaw) =>
    BEHIND.flatMap((behind) =>
      HIGH.map((high) => {
        const eye = new Vector3(at.x + Math.sin(yaw) * behind, 0, at.z + Math.cos(yaw) * behind);
        eye.y = Math.max(at.y + high, surfaceAt(stage, eye.x, eye.z) + 2);
        return { eye, yaw };
      }),
    ),
  );
  const between = moments.flatMap(({ front, back }) =>
    MIDWAY.map((k) => middleOf(front).lerp(middleOf(back), k)),
  );
  const plain = (eye: Vector3): boolean =>
    roomy(scenery, eye) &&
    sees(scenery, eye, between) &&
    moments.every(({ front, back }) =>
      [front, back].every((m) => openness(scenery, eye, m) > SEEN),
    );
  const ranked = eyes
    .filter(
      ({ eye }) =>
        Math.max(Math.abs(eye.x), Math.abs(eye.z)) <= stage.half - RIM &&
        spots.every((s) => s.distanceTo(eye) >= NEAR),
    )
    .map(({ eye, yaw }) => judged(eye, yaw))
    .sort((a, b) => b.score - a.score);
  let best = { take: null as Take | null, score: PASSING };
  for (const { take, score } of ranked) {
    if (score <= best.score) break;
    const crowd = crowded(scenery, take, last.front, aspect);
    const worth = score - crowd * CROWD.toll;
    if (crowd < CROWD.most && worth > best.score && plain(take.eye)) best = { take, score: worth };
  }
  return best.take;
}
