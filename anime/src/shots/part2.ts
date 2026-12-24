import * as THREE from "three";
import { I, LAP, P, breathe, face, tremble } from "../acting.ts";
import { wait } from "../cards.ts";
import type { Reel } from "../film.ts";
import { ball, merge, mesh } from "../geom.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, wave, wob } from "../kit.ts";
import { dur, talk } from "../lines.ts";
import { fistGo, stick, trail } from "../props.ts";
import { over } from "../rig.ts";
import { KNOB } from "../sets/cabin.ts";
import { dress, material } from "../shade.ts";
import { type Sdf, both, capsule, egg, halfSpace, net, union } from "../soft.ts";
import type { World } from "../world.ts";
import { porthole } from "./common.ts";

const v = (p: V3): THREE.Vector3 => new THREE.Vector3(...p);
const thumb = (w: World): THREE.Mesh => w.prop("thumb", "cel", () => {
  const m = mesh(merge([{ g: ball(0.05, 16), m: 0, scale: [0.72, 0.86, 0.95] }, { g: new THREE.CapsuleGeometry(0.0145, 0.05, 4, 12), m: 0, at: [0, 0.058, -0.012], rot: [-0.16, 0, 0] }, ...[0, 1, 2, 3].map((i) => ({ g: new THREE.CapsuleGeometry(0.0125, 0.028, 4, 10), m: 0, at: [0.002, 0.024 - i * 0.021, 0.042] as V3, rot: [0, 0, Math.PI / 2] as V3 }))]), material({ inks: { 0: { base: 0xf3c69c, shade: 0xcb8a6c } } }));
  (m.material as THREE.ShaderMaterial).uniforms.uPartLines!.value = 0;
  return m;
});

const frame = (d: V3): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
  const x = v(d).normalize(), z = x.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  return [x, z.clone().cross(x), z];
};
const pointer = (w: World): THREE.Group => w.prop("pointer", "cel", () => {
  const tip = -0.152, at = (x: number, y: number, z: number): V3 => [x + tip, y, z];
  const rod = (r: number[], ...p: V3[]): Sdf => union(0.004, ...p.slice(1).map((q, i) => capsule(p[i]!, q, r[i]!, r[i + 1]!)));
  const curl = (z: number, x: number, r: number): Sdf => rod([r, r, r * 0.95, r * 0.88], at(0.07 + x, 0.006, z), at(0.104 + x, -0.003, z), at(0.101 + x, -0.031, z), at(0.076 + x, -0.036, z));
  const hand = union(0.003,
    union(0.014, egg(at(0.04, -0.002, -0.001), [0.052, 0.028, 0.041]), capsule(at(-0.06, 0, 0), at(0.012, 0, 0), 0.025, 0.028), rod([0.0142, 0.0132, 0.0112], at(0.066, 0.008, 0.026), at(0.11, 0.014, 0.027), at(0.14, 0.004, 0.026))),
    curl(0.0075, 0, 0.0132), curl(-0.0115, -0.004, 0.0128), curl(-0.029, -0.013, 0.0114),
    rod([0.0165, 0.0142, 0.0118], at(0.016, -0.006, 0.03), at(0.052, -0.013, 0.045), at(0.088, -0.02, 0.037)),
  );
  const sleeve = union(0.02, capsule(at(-0.62, 0, 0), at(-0.1, 0, 0), 0.07, 0.05), egg(at(-0.098, -0.004, 0), [0.03, 0.055, 0.054]), egg(at(-0.17, 0.002, 0), [0.04, 0.059, 0.057]), egg(at(-0.29, -0.004, 0), [0.05, 0.067, 0.064]));
  const cuff = both(both(capsule(at(-0.1, 0, 0), at(0.01, 0, 0), 0.042, 0.037), halfSpace(1, 0, 0, tip - 0.016), 0.006), halfSpace(-1, 0, 0, 0.095 - tip), 0.004);
  const skin = material({ inks: { 0: { base: 0xf3c69c, shade: 0xcb8a6c } }, paint: `
    vec2 fn=vec2((vLocal.x+.0165)/.0092,(vLocal.z-.0262)/.0078);vec2 tn=vec2((vLocal.x+.0665)/.0095,(vLocal.y+.0135)/.0072);
    float nl0=vLocalN.y>.25&&vLocal.x>-.03?length(fn):9.;float nl1=vLocalN.z>.35&&vLocal.z>.036&&vLocal.x>-.08?length(tn):9.;float nq=min(nl0,nl1);
    base=mix(base,vec3(1.,.90,.80),step(nq,.86));base=mix(base,shade,step(.86,nq)*step(nq,1.));` });
  const coat = { inks: { 0: { base: 0xe26a4a, shade: 0x9c3650 } } };
  const o = new THREE.Group();
  for (const [f, lo, hi, h, m] of [
    [hand, at(-0.07, -0.056, -0.05), at(0.158, 0.04, 0.066), 0.0022, skin],
    [sleeve, at(-0.64, -0.08, -0.08), at(-0.03, 0.08, 0.08), 0.006, material(coat)],
    [cuff, at(-0.1, -0.05, -0.05), at(-0.01, 0.05, 0.05), 0.0032, material({ ...coat, paint: "float rk=step(.33,abs(fract(atan(vLocal.y,vLocal.z)*4.6)-.5));base=mix(base,shade,rk*.55);shade*=1.-rk*.18;" })],
  ] as [Sdf, V3, V3, number, THREE.ShaderMaterial][]) {
    const n = net(f, lo, hi, h), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(n.nor, 3));
    g.setIndex(new THREE.BufferAttribute(n.idx, 1));
    m.uniforms.uPartLines!.value = 0;
    o.add(mesh(dress(g, 0, 0.66), m));
  }
  return o;
});

export const part2: Reel = (w) => {
  const { hero, fx, stage } = w;
  const n7 = dur("N07"), n8 = dur("N08"), n9 = dur("N09"), n10 = dur("N10"), n11 = dur("N11"), d1 = dur("D01");
  const yell = (t: number): [Parameters<typeof w.person>[1], Parameters<typeof w.person>[2]] => {
    const s = wob(t * 14, 3) * 5, o = Math.floor(t * 8) % 2;
    return [
      { ...I.sit, at: [0, -0.15, 0], spine: [16 + s, 0, 0], neck: [-6, 0, s * 0.8], head: [-10 + s, s * 1.4, s], handL: { at: [0.2, 0.86 + 0.03 * wave(t, 6), 0.3] }, handR: { at: [-0.2, 0.86 - 0.03 * wave(t, 6), 0.3] } },
      { eyes: "tight", mouth: "shout", brow: -1, sweat: 1, lift: o ? 1 : 0 },
    ];
  };
  return [
    {
      id: "S06a", len: 0.45 + n7 + 0.3, say: [["N07", 0.45]],
      cue: [["crowd", 0, 0.5], ["yell_far", 0.1, 0.5], ["rattle", 0.1, 0.5], ["servo_small", 0.5, 0.5]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [-0.5, 0.65, 0.62] }, { bgBlur: 9, focus: [7, 20, 1], near: 4 });
        w.arena.cheer(0.5, t * 1.5);
        const look = on(k, 0.3, 0.7);
        w.act(tremble(over(P.stand!, { yaw: -10, hips: [0, -0.3, 0], chest: [2, 0, 0], head: [2 + 20 * look, 8, 0], L: { a: [2, 0, 16], b: [-20, 0, 0], grip: 0.6 }, R: { a: [2, 0, 16], b: [-20, 0, 0], grip: 0.6 } }), t, 0.55), "bored", { look: [0.1, -0.7 * look], lid: 0.56, wipeL: 3 });
        const [p, m] = yell(k);
        w.ride(w.shouter, { ...p, at: [-0.24, -0.19, 0.12], footL: { at: [0.02, 0.48, 0.2] }, footR: { at: [-0.02, 0.48, 0.2] } }, m, 1);
        hero.glint(0.4);
        const h = hand(t, 0.012, 2);
        w.cam(29, [1.25 + h[0], 2.3 + h[1], 6.4 - t * 0.12], [0.05, 2.72, 0]);
        w.shade([0, 2.4, 0], 4);
        if (k > 0.2) {
          const a = Math.floor(k * 6) % 3;
          w.shout("ぉぉぉ…", { x: 0.715, y: 0.66 + a * 0.006, size: 54, rot: 0.16, k: 1, font: "Yusei", fill: "#fff6de" });
        }
      },
    },
    {
      id: "S06b", len: 0.42 + n8 + 0.42, say: [["N08", 0.42]],
      cue: [["yell", 0, 1.2], ["rattle", 0, 1]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [-0.2, 0.5, 0.8] }, { bgBlur: 14, focus: [0.8, 6, 1], near: 2.4 });
        w.arena.cheer(0.5, t * 1.5);
        w.act(tremble(over(P.stand!, { yaw: 0 }), t, 0.7), "bored");
        w.ride(w.shouter, ...yell(k), 1);
        const p = porthole(w), s = 0.012;
        w.cam(39, [p.x + 0.1 + wob(t * 20, 1) * s, p.y + 0.08 + wob(t * 22, 2) * s, p.z + 1.45 - on(t, 0, 0.2, "out") * 0.18], [p.x, p.y + 0.12, p.z - 0.2], 5);
        w.shade(p, 1.4);
        const a = Math.floor(k * 8) % 2;
        w.shout("うおおおおお!!", { x: 0.5, y: 0.12, size: 142, rot: -0.06 + a * 0.012, k: ease.back(ramp(k, 0, 0.14)), font: "Rock", fill: "#fff", grow: 0.24 });
      },
    },
    {
      id: "S07a", len: 0.75 + n9 + 0.3, say: [["N09", 0.75]],
      cue: [["sway", 0, 1], ["gulp", 0.55, 1]],
      draw: (t, k) => {
        w.show("cabin");
        w.mood("cabin", { bounce: [0x90b080, 0.16] });
        w.cabin.front.visible = false;
        const a = wave(t, 0.62, 0.1), b = wave(t, 0.45, 0.3), up = on(k, 0.45, 0.72, "out");
        w.cabin.bag.rotation.z = -a * 0.5;
        w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffcc80, 0.3);
        const body: Parameters<typeof w.person>[1] = { ...I.sit, at: [a * 0.05, -0.24, -0.06], hips: [0, 0.05, 0], hipsTurn: [-4, 0, a * 7], spine: [8 + b * 5, 0, a * 6], neck: [6, 0, a * 7], head: [8 + b * 8 - up * 10, a * 8, a * 12] };
        const look: Parameters<typeof w.person>[2] = { eyes: up > 0.5 ? "wide" : "dizzy", mouth: up > 0.5 ? "flat" : "wave", pale: 0.4 + 0.6 * on(k, 0, 0.7), sweat: 1, brow: 1 };
        w.person(w.clerk, body, look);
        w.person(w.clerk, { ...body, handR: blend(w.clerk.doll.held(LAP.handR), w.clerk.doll.held({ palm: [-0.012, 0.035, 0.196], face: [0.05, 0.05, -1], toward: [0.9, 0.42, -0.12], hint: [-0.8, -0.7, 0.15], on: "head" }), up) }, look);
        w.cam(41, [0.1 + a * 0.03, 1.06, 1.42 - 0.12 * on(t, 0.4, 0.8)], [a * 0.03, 1.03, 0], a * 13);
        w.shade([0, 0.9, 0], 1.4);
      },
    },
    {
      id: "S07b", len: 1.7, cue: [["wait_tune", 0, 1]],
      draw: (t) => {
        w.mood("noon");
        const g = w.over();
        wait(g, stage.w, stage.h);
        g.fillStyle = `rgba(20,16,30,${0.05 + 0.03 * wob(t * 13, 2)})`;
        for (let i = 0; i < 6; i++) g.fillRect(0, ((i * 0.19 + t * 0.21) % 1) * stage.h, stage.w, 3 * (stage.h / 1080));
      },
    },
    {
      id: "S08a", len: 0.35 + d1 + 0.2, say: [["D01", 0.35]],
      cue: [["cabin_hum", 0, 0.6]],
      draw: (t, k) => {
        w.show("cabin");
        w.mood("cabin");
        w.cabin.front.visible = false;
        w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffcc80, 0.32);
        const go = on(k, 0.15, 0.6), jig = 0.012 * wave(k, 3.1);
        w.person(w.student, { ...I.sit, at: [-0.05, -0.25, -0.06], hips: [0, 0.05, 0], hipsTurn: [2, 16, -5], spine: [6, 8, -5], neck: [2, 6, -4], head: [4, lerp(8, 30, go), -10], handL: { at: mix3([0.18, 0.84, 0.28], [0.41, 1.1 + jig, 0.3], go), hint: [0.3, -1, -0.2], turn: [-8, 0, 62] }, handR: { at: [-0.14, 0.74, 0.24] } }, { eyes: "open", mouth: talk("D01", t - 0.35) > 0.25 ? "a" : "grin", look: [0.9, -0.3], brow: 0.6, lift: 1 });
        w.cam(39, [-0.3, 1.13, 1.42], [0.19, 1.04, 0.08], -3);
        w.shade([0.1, 0.9, 0], 1.4);
      },
    },
    {
      id: "S08b", len: 0.15 + n10 + 0.32, say: [["N10", 0.15]],
      cue: [["cabin_hum", 0, 0.6], ["button", 0.15 + n10 - 0.12, 1.2]],
      draw: (t, k) => {
        w.show("cabin");
        w.mood("cabin");
        w.cabin.front.visible = false;
        w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffcc80, 0.32);
        const hit = 0.15 + n10 - 0.12;
        const near = keys(k, [[0.1, 0.34], [0.75, 0.1, "out3"], [1.25, 0.15, "io"], [1.75, 0.035, "io"], [2.2, 0.075, "io"], [hit - 0.45, 0.045, "io"], [hit - 0.14, 0.095, "io"], [hit, -0.02, "in"], [hit + 0.4, -0.016]]) as number;
        const itch = near > 0.005 ? 0.004 : 0, away: V3 = [0.853, -0.3, 0.428], [bx, by, bz] = KNOB;
        const p = pointer(w);
        p.position.set(bx - 0.05 - away[0] * near, by + 0.004 - away[1] * near + itch * wave(k, 2.6), bz - away[2] * near + itch * wave(k, 1.7));
        p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...frame(away))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0.03 * wave(k, 2.6) * (near > 0.005 ? 1 : 0))));
        w.cabin.knob.position.x = bx + Math.max(0, -near);
        w.later(() => { w.cabin.knob.position.x = bx; });
        const j = k >= hit ? jolt(t - hit, 0.01, 9, 12) : 0;
        w.cam(25, [-0.06, 1.18 + j, 1.02 - 0.12 * on(t, 0, hit)], [0.5, 0.985, 0.32], 4);
        w.shade([0.4, 0.95, 0.3], 0.7);
        if (k >= hit) w.shout("ぽち", { x: 0.25, y: 0.3, size: 130, rot: -0.12, k: ease.back(ramp(k, hit, hit + 0.12)), font: "Rock", fill: "#fff" });
      },
    },
    {
      id: "S09a", len: 1.75, say: [["N11", 0.5]],
      cue: [["crowd", 0, 0.6], ["fist_fire", 0.12, 1.2], ["beep_sad", 1.1, 0.5]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [-0.45, 0.65, 0.62] }, { bgBlur: 4, focus: [9, 40, 0.8] });
        w.arena.cheer(0.4, t * 1.5);
        const F = 0.12, d = k - F, kick = d > 0 ? Math.exp(-d * 5) : 0;
        const see = on(k, 0.75, 1.05);
        w.act(over(P.stand!, { yaw: 6, hips: [0, -0.3 - kick * 0.8, -kick * 0.6], hipsTurn: [-kick * 10, kick * 16, 0], chest: [-kick * 6, kick * 10, 0], head: [lerp(0, 14, see), lerp(-4, -52, see), lerp(0, -6, see)], L: { a: [-6, 0, 18 + kick * 20], b: [-24, 0, 0], grip: 0.6 }, R: { a: [-86 + 40 * on(k, 0.55, 0.95), 6, 8], b: [-6, 0, 0], grip: 1 }, footL: { at: [0.6, 0, 0.7], yaw: 12 }, footR: { at: [-0.6, 0, -0.8], yaw: -22 } }), k > 1.05 ? "tiny" : k < F ? "plain" : "wide", { look: [-0.4 * see, -0.2 * see], lid: 0 });
        w.ride(w.student, { ...I.sit, at: [0, -0.13, 0] }, { eyes: "open", mouth: "grin" }, 1);
        hero.offHand(k >= F);
        const wr = hero.rig.spot("elbowR", [0, 0, 0]);
        if (d >= 0) {
          const dir: V3 = [0.12, 0.42, 1];
          const at = wr.clone().addScaledVector(v(dir).normalize(), 0.6 + d * 34);
          if (d < 0.7) fistGo(w, at, dir, 0, 1);
          trail(w, (u) => { const q = wr.clone().addScaledVector(v(dir).normalize(), 0.4 + Math.max(0, u - F) * 34); return [q.x, q.y, q.z]; }, t, { rate: 48, r: 0.28, dur: 0.8, from: F, till: F + 0.35, up: 0.2, spread: 0.12 });
          fx.puff(wr, 0.2, 3, 0.2 + d * 1.4);
          fx.plume(wr, k - F - 0.3, { rate: 7, r: 0.11, up: [0.05, 0.7, 0], dur: 0.9, spread: 0.1, seed: 4 });
          if (d < 0.1) fx.burst(wr, 1.6, 0xffd070, 1, 3, 10);
        }
        w.cam(38, [2.1, 1.35, 7.6], [-0.2, 2.35, 0.2], -3);
        w.shade([0, 2, 0], 6);
        if (k >= F && k < 1.1) w.shout("しゅぽんっ", { x: 0.7, y: 0.17, size: 128, rot: 0.1, k: ease.back(ramp(k, F, F + 0.14)), font: "Rock", fill: "#fff", grow: 0.24 });
      },
    },
    {
      id: "S09b", len: 1.25, cue: [["fist_away", 0, 1], ["twinkle", 0.72, 1]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight");
        const T = 0.72;
        const far = v([-1.5, 5, 0]).add(v([0.32, 0.5, -1]).normalize().multiplyScalar(4 + ease.out(ramp(t, 0, T)) * 190));
        if (t < T) {
          fistGo(w, far, [0.25, 0.5, -1], t * 9, 1);
          trail(w, (u) => { const q = v([-1.5, 5, 0]).add(v([0.32, 0.5, -1]).normalize().multiplyScalar(4 + ease.out(ramp(Math.max(0, u), 0, T)) * 190)); return [q.x, q.y, q.z]; }, t, { rate: 40, r: 0.9, dur: 1.1, from: 0, up: 0.1, spread: 0.2 });
        }
        w.cam(44, [0, 1.6, 9], [6, 21, -30], 4);
        w.shade([0, 3, 0], 8);
        const s = k - T;
        if (s >= 0 && s < 0.42) {
          const g = w.over(), [x, y] = w.screen(far), H = stage.h, q = Math.sin(Math.PI * ramp(s, 0, 0.42));
          g.save();
          g.translate(x * stage.w, y * H);
          g.rotate(0.2 + s * 0.8);
          g.fillStyle = "#fffdf0";
          for (const [a, b] of [[0.17, 0.012], [0.012, 0.17]] as [number, number][]) {
            g.beginPath();
            g.moveTo(-a * H * q, 0);
            g.quadraticCurveTo(0, 0, 0, -b * H * q);
            g.quadraticCurveTo(0, 0, a * H * q, 0);
            g.quadraticCurveTo(0, 0, 0, b * H * q);
            g.quadraticCurveTo(0, 0, -a * H * q, 0);
            g.fill();
          }
          g.restore();
        }
      },
    },
    {
      id: "S09c", len: Math.max(1.0, 0.5 + n11 - 3.0 + 0.6), cue: [["thumb", 0.1, 0.7]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [-0.2, 0.5, 0.8] }, { bgBlur: 14, focus: [0.8, 6, 1], near: 2.4 });
        w.act(breathe(over(P.stand!, { yaw: 0 }), t), "tiny");
        hero.offHand(true);
        const up = on(k, 0.0, 0.17, "back");
        w.ride(w.student, { ...I.sit, at: [0, -0.13, 0], spine: [10, 0, 0], neck: [0, 0, 4], head: [-8, 0, 7], handR: { at: [-0.13, 0.8 + 0.22 * up, 0.32], hint: [-1, -0.8, 0], turn: [-150, 0, 0] } }, { eyes: "smile", mouth: "grin" }, 1);
        const p = w.student.doll.bones.handR!;
        w.student.parts.handR!.visible = false;
        w.later(() => { w.student.parts.handR!.visible = true; });
        const o = thumb(w);
        stick(o, p, [0, -0.03, 0], [0, 0, 0], 1.25);
        o.quaternion.setFromEuler(new THREE.Euler(0.1, -1.0, 0.1));
        const c = porthole(w);
        w.cam(29, [c.x - 0.08, c.y + 0.04, c.z + 1.32], [c.x, c.y, c.z - 0.2], -4);
        w.shade(c, 1.4);
      },
    },
  ];
};
void [face, blend, mesh];
