import {
  Fn,
  If,
  abs,
  cameraPosition,
  clamp,
  cos,
  cross,
  dFdx,
  dFdy,
  dot,
  exp,
  float,
  floor,
  fract,
  length,
  log2,
  mat3,
  max,
  min,
  mix,
  normalize,
  positionWorld,
  pow,
  reflect,
  refract,
  sign,
  sin,
  smoothstep,
  step,
  texture,
  varying,
  vec2,
  vec3,
} from "three/tsl";
import {
  either3,
  f1,
  f2,
  f3,
  f4,
  grainTexture,
  type F1,
  type F3,
  type F4,
} from "#/render/index.ts";
import type { Daylight } from "./daylight.ts";
import { held } from "./held.ts";
import { LATTICE } from "./lattice.ts";

const DENSE = 1.53;
const APOTHEM = 0.866;
const GHOST = { apothem: 0.56, tip: 0.4 };
const GRAIN = 512;
const TINT = { clear: vec3(0.58, 0.82, 0.85), tinged: vec3(0.94, 0.68, 0.34) };
const MILK = { clear: vec3(0.95, 0.98, 1), tinged: vec3(1, 0.86, 0.62) };
const CLAY = vec3(0.56, 0.38, 0.24);
const SPLIT = { way: normalize(vec3(0.42, 1, 0.3)), apart: 7.5 };
const PAINT = { clear: vec3(0.65, 0.64, 0.6), tinged: vec3(0.69, 0.56, 0.39) };

export interface Gem {
  stance: F3;
  seat: F4;
  wear: F4;
  normal: F3;
  etched: F1;
  day: Daylight;
  swing: (across: F3, up: F3) => [F3, F3];
}

const warmth = (stance: F3): F1 => f1(step(0.5, stance.z));
export const paintOf = (stance: F3): F3 => f3(mix(PAINT.clear, PAINT.tinged, warmth(stance)));

function axesOf(stance: F3): [F3, F3] {
  const lean = stance.xy.sub(0.5).mul(2);
  const up = vec3(lean.x, dot(lean, lean).oneMinus().max(0).sqrt(), lean.y);
  const flank = normalize(cross(up, vec3(0, 0, 1)));
  const turn = fract(stance.z.mul(2)).mul(Math.PI * 2);
  return [f3(flank.mul(cos(turn)).add(cross(flank, up).mul(sin(turn)))), f3(up)];
}

export const latticed = (kind: F1): F1 =>
  f1(step(LATTICE.kind - 0.1, kind).mul(step(kind, LATTICE.kind + 0.1)));

const steep = <T extends F1 | F3>(v: T): T =>
  v.add(step(abs(v as F1), 1e-4).mul(2e-4)) as unknown as T;
const sided = (x: unknown, z: unknown): F3 =>
  f3(
    vec3(APOTHEM, 0, -APOTHEM)
      .mul(x as F1)
      .add(vec3(0.5, 1, 0.5).mul(z as F1)),
  );

interface Run {
  near: F1;
  far: F1;
  enters: F3;
  leaves: F3;
  roofed: F1;
  capped: F1;
}

function across(at: F3, way: F3, apothem: number, low: F1, high: F1): Run {
  const slope = held.three(steep(sided(way.x, way.z)));
  const middle = held.three(sided(at.x, at.z).div(slope).negate());
  const reach = held.three(abs(slope).reciprocal().mul(apothem));
  const climb = held.one(steep(way.y));
  const ends = held.two(vec2(low, high).sub(at.y).div(climb));
  const [nears, fars] = [held.three(middle.sub(reach)), held.three(middle.add(reach))];
  const [over, under] = [held.one(min(ends.x, ends.y)), held.one(max(ends.x, ends.y))];
  const near = held.one(max(nears.x, nears.y, nears.z, over));
  const far = held.one(min(fars.x, fars.y, fars.z, under));
  return {
    near,
    far,
    enters: f3(step(near, nears).mul(sign(slope)).negate()),
    leaves: f3(step(fars, vec3(far)).mul(sign(slope))),
    roofed: f1(step(near, over)),
    capped: f1(step(under, far)),
  };
}

export function crystal({ stance, seat, wear, normal, etched, day, swing }: Gem): {
  color: F3;
  glow: F3;
  rough: F1;
} {
  const [side, rise] = swing(...axesOf(stance)).map((way) => f3(varying(way))) as [F3, F3];
  const drawn = Fn(() => {
    const color = held.three(vec3(0, 0, 0));
    const glow = held.three(vec3(0, 0, 0));
    const lean = held.three(normal);
    const own = held.four(wear);
    const size = held.one(seat.w.mul(LATTICE.wide).max(0.05));
    const at = held.three(
      vec3(
        seat.x.sub(0.5).mul(2 * LATTICE.spread),
        seat.z.mul(LATTICE.tall),
        seat.y.sub(0.5).mul(2 * LATTICE.spread),
      ),
    );
    const scale = held.three(vec3(size, 1, size.mul(LATTICE.flat)));
    const speck = held.one(
      length(dFdx(positionWorld))
        .add(length(dFdy(positionWorld)))
        .mul(0.5 * GRAIN),
    );
    const plates = held.one(at.z.mul(5));
    const fine = held.one(abs(dFdx(plates)).add(abs(dFdy(plates))));
    const rough = held.one(float(0.12));
    If(latticed(f1(own.w)).greaterThan(0.5), () => {
      const [X, Y] = [held.three(normalize(side)), held.three(normalize(rise))];
      const Z = held.three(cross(X, Y));
      const into = (v: F3): F3 => held.three(vec3(dot(v, X), dot(v, Y), dot(v, Z)).div(scale));
      const facing = (sides: F3, capped: F1, climbs: F1): F3 =>
        held.three(
          normalize(
            either3(
              capped.greaterThan(0.5),
              Y.mul(climbs),
              X.mul(dot(sides, vec3(APOTHEM, 0, -APOTHEM))).add(
                Z.mul(dot(sides, vec3(0.5, 1, 0.5)).div(LATTICE.flat)),
              ),
            ),
          ),
        );

      const amber = held.one(warmth(stance));
      const tall = held.one(own.z.mul(LATTICE.tall));
      const chance = held.one(fract(seat.w.mul(91.7).add(own.z.mul(157.3))));
      const girth = held.one(size.mul(0.08).add(0.7));
      const stain = smoothstep(tall.mul(0.34), 0, at.y).mul(0.5);
      const tint = held.three(mix(TINT.clear, TINT.tinged, max(amber, stain)));
      const milk = held.three(mix(MILK.clear, MILK.tinged, max(amber, stain)));
      const dimmed = (thick: F1): F3 => f3(pow(tint, vec3(thick.div(size).mul(girth))));

      const eye = held.three(normalize(positionWorld.sub(cameraPosition)));
      const bent = held.three(normalize(refract(eye, lean, 1 / DENSE)));
      const way = into(f3(bent));
      const hull = across(at, way, APOTHEM, f1(float(LATTICE.buried)), tall);
      const thick = held.one(clamp(hull.far, 0.02, 60));
      const wall = facing(hull.leaves, hull.capped, f1(sign(way.y)));
      const gone = held.three(refract(bent, wall.negate(), DENSE));
      const kept = held.one(step(dot(gone, gone), 0.25));
      const beyond = held.three(
        day.beyond(f3(either3(kept.greaterThan(0.5), reflect(bent, wall), gone)), f1(float(0.3))),
      );

      const ghost = across(at, way, GHOST.apothem, f1(float(0)), f1(tall.sub(size.mul(GHOST.tip))));
      const [first, last] = [held.one(max(ghost.near, 0)), held.one(min(ghost.far, thick))];
      const chord = held.one(max(last.sub(first), 0).div(size));
      const blurred = held.one(log2(max(speck, 1e-6)));
      const cloud = (p: F3, k: number, stretch: number): F4 => {
        const spot = f2(
          vec2(
            p.x.add(p.z.mul(0.7)).add(chance.mul(37)),
            p.y.sub(p.x.mul(0.25)).add(p.z.mul(0.2)).mul(stretch).add(chance.mul(61)),
          ).mul(k),
        );
        return f4(
          (texture(grainTexture(), spot) as unknown as { level(n: unknown): F4 }).level(
            max(blurred.add(Math.log2(k)), 0),
          ),
        );
      };
      const inside = (far: F1): F3 => held.three(at.add(way.mul(far)).mul(scale));
      const seen = held.one(first.add(chord.mul(size).mul(0.35)));
      const veil = held.one(cloud(inside(seen), 0.021, 0.45).x);
      const wisp = held.four(cloud(inside(f1(first.add(size.mul(0.1)))), 0.062, 0.4));
      const fleck = held.one(smoothstep(0.68, 0.8, wisp.y).mul(smoothstep(0.5, 0.62, veil)));
      const misty = held.one(
        smoothstep(0.38, 0.62, veil.mul(0.6).add(wisp.x.mul(0.4)))
          .mul(2.3)
          .add(0.12)
          .add(fleck.mul(0.6)),
      );
      const hidden = held.one(
        exp(
          chord
            .mul(misty)
            .mul(1.9)
            .add(thick.div(size).mul(mix(float(0.55), float(0.16), smoothstep(0.4, 2.4, size))))
            .negate(),
        ).oneMinus(),
      );

      const sunward = into(day.way);
      const start = held.three(at.add(way.mul(seen)));
      const lit = across(start, sunward, APOTHEM, f1(float(LATTICE.buried)), tall);
      const shell = facing(ghost.enters, ghost.roofed, f1(sign(way.y).negate()));
      const facet = held.one(clamp(dot(shell, day.way).mul(0.45).add(0.6), 0.25, 1));
      const around = held.three(
        day.beyond(f3(normalize(lean.add(vec3(0, 0.4, 0)))), f1(float(0.8))),
      );
      const clay = smoothstep(0.44, 0.72, wisp.w).mul(mix(float(0.12), float(0.75), amber));
      const shade = smoothstep(0.32, 0.68, veil.mul(0.45).add(wisp.x.mul(0.55)));
      const inward = held.three(
        milk
          .mul(
            day.rays
              .mul(0.34)
              .mul(dimmed(f1(max(lit.far, 0))))
              .mul(facet)
              .add(around.mul(0.45)),
          )
          .mul(mix(float(0.58), float(1.1), shade))
          .mul(mix(vec3(1, 1, 1), CLAY, clay)),
      );

      const slant = SPLIT.way as unknown as F3;
      const [run, height] = [
        held.one(steep(f1(dot(slant, way.mul(scale))))),
        held.one(dot(slant, at.mul(scale)).div(SPLIT.apart).add(chance.mul(5))),
      ];
      const next = held.one(floor(height).add(step(0, run)));
      const reach = held.one(next.sub(height).mul(SPLIT.apart).div(run));
      const flaw = cloud(f3(inside(reach).add(next.mul(3.7))), 0.05, 1);
      const cracked = held.one(
        smoothstep(0.52, 0.6, flaw.x)
          .mul(step(reach, thick))
          .mul(smoothstep(0.2, 0.7, size)),
      );
      const sheet = held.three(normalize(X.mul(slant.x).add(Y.mul(slant.y)).add(Z.mul(slant.z))));
      const silver = day.beyond(f3(reflect(bent, sheet)), f1(float(0.25)));

      const body = held.three(
        mix(beyond.mul(dimmed(f1(thick.add(kept.mul(size))))), inward.mul(dimmed(first)), hidden),
      );
      body.assign(mix(body, silver.mul(dimmed(reach)), cracked.mul(0.4)));

      const cell = floor(plates);
      const pick = fract(cell.mul(0.618).add(chance.mul(7)));
      const line = smoothstep(
        fine.mul(1.4).add(0.012),
        0,
        abs(fract(plates).sub(pick.mul(0.6).add(0.2))),
      )
        .mul(step(0.45, pick))
        .mul(smoothstep(0.6, 0.12, fine))
        .mul(smoothstep(0.85, 0.5, abs(dot(lean, Z))))
        .mul(smoothstep(0.75, 0.3, abs(dot(lean, Y))));
      const worn = held.one(smoothstep(0.3, 0.66, etched));
      const rim = held.one(
        max(
          smoothstep(0.35, 1, own.x).mul(worn.mul(0.75).add(0.25)),
          line.mul(worn.mul(0.45).add(0.1)),
        ),
      );
      const flare = held.three(
        milk.mul(
          around.mul(0.5).add(day.rays.mul(clamp(dot(lean, day.way), 0, 1).mul(0.1).add(0.05))),
        ),
      );
      glow.assign(mix(body, max(flare, body), rim).mul(own.y.mul(0.55).oneMinus()));
      color.assign(milk.mul(rim.mul(0.12).add(0.06)));
      rough.assign(mix(float(0.1), float(0.34), worn));
    });
    return mat3(color, glow, vec3(rough, 0, 0));
  })().toVar() as unknown as { element(i: number): F3 };
  return {
    color: drawn.element(0),
    glow: drawn.element(1),
    rough: f1(drawn.element(2).x),
  };
}
