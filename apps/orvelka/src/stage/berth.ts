import { ease, roll, type Plan } from "./plan.ts";

export const BERTH = {
  lane: 26,
  pour: 36,
  rail: { at: 78, end: 262 },
  gutter: { at: 123, half: 1.9, end: 312, lid: 14, deep: 1.2 },
  keel: { side: 26, pitch: 6.4, wide: 1.5, long: 1.05 },
  bay: 25,
  mouths: [1, 6, 10],
};

const SHIP = { stern: -206, tail: 58, waist: 58, bow: 222, beam: 42, transom: 24, sharp: 2.3 };
const APRON = { x: 168, z: 268 };
const DUNE = 74;

const beamAt = (z: number): number => {
  const { stern, tail, waist, bow, beam, transom, sharp } = SHIP;
  if (z < stern + tail)
    return transom + (beam - transom) * Math.sin((Math.max(0, (z - stern) / tail) * Math.PI) / 2);
  return z > waist ? beam * (1 - ((z - waist) / (bow - waist)) ** sharp) : beam;
};

export const hulled = (x: number, z: number): number => {
  const slope = (beamAt(z + 1) - beamAt(z - 1)) / 2;
  return Math.min((beamAt(z) - Math.abs(x)) / Math.sqrt(1 + slope * slope), z - SHIP.stern);
};

export const berth = (): Plan => ({
  ways: [],
  wind: [-0.86, 0.5],
  spot(x, z, o) {
    const out = Math.max(Math.abs(x) - APRON.x, Math.abs(z) - APRON.z);
    const swept =
      out + roll(x, z, 118, 21) * 46 + roll(x, z, 37, 22) * 15 - ease(34, 4, o.gap) * 30;
    return {
      shore: hulled(x, z),
      kind: 0.5 + swept / DUNE,
      way: 1e3,
      stain: Math.exp(-Math.max(0, o.iron + roll(x, z, 9, 26) * 3) / 6),
    };
  },
});
