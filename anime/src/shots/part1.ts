import * as THREE from "three";
import { P, face, breathe, tremble } from "../acting.ts";
import { suitIcon, text } from "../cards.ts";
import { tallyPoint } from "../cast/hero.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, wob } from "../kit.ts";
import { dur, line } from "../lines.ts";
import { box, cyl, merge, mesh } from "../geom.ts";
import { material } from "../shade.ts";
import { boom, fistTo, jets, leaf, stick, trail } from "../props.ts";
import { over, reach } from "../rig.ts";
import { seeded } from "../sets/prop.ts";

const v = (p: V3): THREE.Vector3 => new THREE.Vector3(...p);
const crouched = over(P.crouch!, { hips: [0, -3.6, -1.2], hipsTurn: [16, 0, 0], chest: [8, 0, 0], head: [6, 30, 0], footL: { at: [0.8, 0, 0.8], yaw: 20 }, footR: { at: [-0.8, 0, 0.8], yaw: -20 }, L: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.6 }, R: { a: [-60, 0, 24], b: [-34, 0, 0], grip: 0.02 }, knees: 30 });


export const part1: Reel = (w) => {
  const { hero, fx, stage } = w;
  const n1 = dur("N01"), n5 = dur("N05"), n6 = dur("N06");
  return [
    {
      id: "S01", len: 1.0 + n1 + 1.9, say: [["N01", 1.0]],
      cue: [["street", 0, 1], ["paper_slap", 0.42, 1], ["paper_rub", 0.75, 0.8], ["paper_rub", 1.9, 0.8], ["servo", 4.2, 0.5], ["finger_tap", 1.0 + n1 + 0.45, 0.8], ["servo_small", 1.0 + n1 + 1.0, 0.6]],
      draw: (t, k) => {
        w.show("street");
        w.mood("street", {}, { bgBlur: 6, focus: [5, 26, 0.8] });
        w.street.flyers.visible = false;
        const end = 1.0 + n1;
        const press = on(k, 0.12, 0.42, "out3"), rub = on(k, 0.7, 1.7), rub2 = on(k, 1.85, 2.9), off = on(k, 3.1, 4.3);
        const back = on(k, end + 0.1, end + 0.45, "out"), fix = on(k, end + 0.5, end + 0.75, "out"), rest = on(k, end + 0.95, end + 1.5);
        let tip = mix3([1.1, 2.3, 1.2], [0.13, 1.84, 0.235], press);
        tip = mix3(tip, [-0.12, 1.77, 0.235], rub);
        tip = mix3(tip, [0.06, 1.44, 0.24], rub2);
        tip = mix3(tip, [0.95, 1.75, 1.15], off);
        tip = mix3(tip, [0.22, 1.39, 0.27], back);
        tip = mix3(tip, [0.19, 1.365, 0.26], fix);
        tip = mix3(tip, [1.0, 1.2, 1.3], rest);
        w.street.lead.rotation.z = lerp(0.05, 0.05, press) - 0.05 * fix;
        w.street.lead.scale.setScalar(press > 0.5 ? 1.004 : 1.03);
        const look = blend({ head: [6, 34, 0] as V3 }, { head: [10, 40, -10] as V3 }, on(k, end - 0.6, end));
        const p = breathe(over(crouched, { at: [2.3, 0, 1.2], yaw: -38, head: look.head }), k);
        const blink = k > 5.2 && k < 5.35 ? 0.9 : 0;
        w.act(p, "plain", { wipeL: 6 + 6 * on(k, end, end + 0.3), look: [-0.4, -0.25], lid: Math.max(0.16, blink) });
        reach(hero.rig, "R", v(tip), { tip: [0.4, -1.55, 0], bone: "tipsR" });
        const m = on(t, 3.0, end + 0.2, "io5");
        const h = hand(t, 0.012);
        const c = mix3([-0.22, 1.72, 1.34], [-2.2, 1.55, 7.4], m), l = mix3([0, 1.62, 0.1], [1.15, 1.85, 0.2], m);
        w.cam(lerp(33, 37, m), [c[0] + h[0], c[1] + h[1], c[2]], l);
        w.shade([1.2, 2, 0.6], 7);
        stage.look.near = lerp(2.2, 9, m);
        if (k >= 0.42 && k < 1.0) w.shout("ぺた", { x: 0.69, y: 0.24, size: 92, rot: -0.16, k: ease.back(ramp(k, 0.38, 0.52)), font: "Rock", fill: "#fff", grow: 0.12 });
      },
    },
    {
      id: "S02a", len: 4.4, say: [["N02", 0.25], ["N03", 0.25 + dur("N02") + 0.65]],
      cue: [["servo", 0.35, 0.8], ["swing", 1.0, 1], ["hit_wall", 1.25, 1.2], ["collapse", 1.4, 1.2]],
      draw: (t, k) => {
        w.show("site");
        const H = 1.25;
        w.mood("noon", { sun: [0.6, 0.62, 0.5], fog: [0xd8e8f0, 0.6, 26, 140] });
        w.site.fall(k - H - 0.05);
        const p = keys(k, [[0.1, P.ready!], [0.55, P.cock!], [1.1, over(P.cock!, { hips: [0, -1.7, -0.9], chest: [6, -34, 0] })], [H, P.punch!, "in3"], [2.2, over(P.punch!, { hips: [0, -1.5, 1.6] })], [3.3, over(P.stand!, { head: [-10, 24, 0] })]]);
        const go = on(k, 0.8, H, "in") * 1.5;
        w.act(over(p, { at: [-1.2, 0, -7.6 - go], yaw: 176 }), "sharp");
        const near = t > H ? jolt(t - H, 0.16, 3.4, 11) : 0;
        const c: V3 = [-3.9 + t * 0.1 + near, 0.7 + near * 0.6, -1.4 + t * 0.2];
        w.cam(54, c, [-0.2, 5.0 - 0.9 * on(t, 1.6, 4.2), -12]);
        w.shade([0, 6, -10], 22);
        stage.look.kuwa = 4;
        if (t < H) w.fx.streaks(0, 0, [1, 0]);
        const d = k - H;
        if (d >= 0) {
          const at: V3 = [-1.4, 2.6, -12.4];
          if (d < 0.1) fx.burst(at, 4.5, 0xffffff, 1, 3 + Math.floor(d * 24));
          fx.sparksOut(at, d, { n: 26, speed: 14, color: 0xffe0a0, dir: [0, 0.4, 1], seed: 4 });
          const far: [number, number] = [Math.PI * 0.98, Math.PI * 2.02];
          fx.dust([-1.2, 1.6, -12.6], d - 0.03, { n: 16, r: 0.8, speed: 5, rise: 1.4, dur: 1.4, seed: 2, ring: 0.6 });
          fx.dust([0, 0, -13.6], d - 0.7, { n: 46, r: 1.8, speed: 15, rise: 2.6, dur: 4.2, seed: 8, ring: 3.4, arc: far });
          fx.dust([0, 1, -14], d - 1.2, { n: 60, r: 2.4, speed: 22, rise: 4.6, dur: 5, seed: 12, ring: 2, arc: far });
          fx.dust([0, 3, -15], d - 1.5, { n: 30, r: 2.4, speed: 12, rise: 5.6, dur: 5, seed: 17, ring: 1, arc: far });
        }
        stage.look.impact = d >= 0 && d < 0.125 ? 1 : 0;
        stage.look.impactA = d < 0.05 ? 0x15121c : 0xfff8e8;
        stage.look.impactB = d < 0.05 ? 0xffd24a : 0x1d1826;
        fx.smokeInk(0xeee2d2, 0xd3c0ae, 0xa48f9b, 0x7a6474);
      },
    },
    {
      id: "S02b", len: 2.1, cue: [["brush", 0.45, 1], ["servo_small", 1.3, 0.5]],
      draw: (t, k) => {
        w.show("site");
        w.mood("noon", { sun: [0.5, 0.62, 0.62] }, { bgBlur: 9, focus: [4, 14, 1], near: 4 });
        w.site.fall(9);
        const s = on(k, 0.45, 0.95, "io");
        hero.tally(31, s);
        w.act(over(P.stand!, { at: [0, 0, 0], yaw: -76, L: { a: [-6, 0, 16] }, head: [8, 34, 0] }), "plain", { look: [0.3, -0.3], wipeL: 8 });
        const a = hero.rig.spot("pauldronL", tallyPoint(31, 0)), b = hero.rig.spot("pauldronL", tallyPoint(31, 1));
        const tip = a.clone().lerp(b, s);
        const away = 1 - on(k, 0.12, 0.42, "out") + on(k, 1.05, 1.5, "in");
        tip.add(v([-0.7, -0.5, 0.7]).multiplyScalar(away));
        const brush = w.prop("brush", "cel", () => mesh(merge([{ g: cyl(0.028, 0.52, 12, 0.02), m: 0, at: [0, 0.42, 0] }, { g: box(0.13, 0.1, 0.045, 0.01), m: 1, at: [0, 0.13, 0] }, { g: box(0.12, 0.11, 0.036, 0.01), m: 2, at: [0, 0.045, 0] }]), material({ inks: { 0: { base: 0xc98a4e, shade: 0x7a4a40 }, 1: { base: 0xb9bcc6, shade: 0x6d6c86, gloss: 1 }, 2: { base: 0x23222c, shade: 0x15141c } } })));
        const lie = v([-0.62, -0.5, 0.6]).normalize();
        brush.position.copy(tip);
        brush.quaternion.setFromUnitVectors(v([0, 1, 0]), lie);
        fistTo(w, tip.clone().addScaledVector(lie, 0.42), [0.72, 0.62, -0.3], 1.9, 0.72);
        const h = hand(t, 0.01, 3);
        w.cam(27, [0.75 + h[0], 3.42 + h[1], 4.1 - t * 0.08], [0.38, 3.12, 0.4]);
        w.shade([0, 3, 0], 4);
        fx.plume([-5, 0, -22], t + 6, { rate: 4, r: 2.0, up: [0.6, 2.2, 0], dur: 5, spread: 4, seed: 3 });
      },
    },
    {
      id: "S03a", len: 1.7, say: [["N04", 0.1]],
      cue: [["crowd", 0, 1], ["boost", 0, 1], ["beam", 0.3, 0.9, -0.4], ["beam", 0.72, 0.9, 0.5], ["beam", 1.1, 1, -0.2]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight");
        w.arena.cheer(1, t * 2.2);
        const at = (u: number): V3 => [Math.sin(u * 4.2 + 0.9) * 3.4, 0, -25 + u * 15.5];
        const p = at(t), dx = Math.cos(t * 4.2 + 0.9);
        w.act(over(P.skate!, { at: [p[0], 0.12, p[2]], yaw: dx * 26, lean: [0, 0, -dx * 11], hipsTurn: [26, dx * 10, 0], head: [-28, -dx * 16, 0] }), "sharp");
        jets(w, 1, t);
        trail(w, at, t, { rate: 26, r: 0.75, dur: 0.9, from: -1, up: 0.5 });
        fx.shot([4, 3.2, 14], [at(0.5)[0] + 2.2, 0, -21], t - 0.3, { speed: 130, len: 11, w: 0.55, color: 0xff4a5e });
        fx.shot([-3, 2.6, 12], [at(0.9)[0] - 2.6, 0, -15], t - 0.68, { speed: 130, len: 11, w: 0.55, color: 0xff4a5e });
        fx.shot([1.2, 3.4, 12], [at(1.2)[0] + 2.4, 0.2, -10], t - 1.06, { speed: 130, len: 11, w: 0.55, color: 0xff4a5e });
        for (const [x, z, u] of [[at(0.5)[0] + 2.2, -21, 0.57], [at(0.9)[0] - 2.6, -15, 0.89], [at(1.2)[0] + 2.4, -10, 1.23]] as V3[]) {
          fx.sparksOut([x, 0.2, z], k - u, { n: 22, speed: 12, dir: [0, 1, 0], seed: z });
          fx.dust([x, 0, z], k - u, { n: 14, r: 0.8, speed: 5, dur: 1.2, seed: 4 });
        }
        const s = Math.sin(t * 47) * 0.02;
        w.cam(44 - t * 4, [1.6, 0.75, 5.5 + s], [p[0] * 0.55, 2.4, p[2]], -4);
        w.shade([p[0], 2, p[2]], 9);
        stage.look.radial = [0.5, 0.5, 0.05];
        fx.focus(0.55, Math.floor(k * 12), { inner: 0.86, n: 170 });
      },
    },
    {
      id: "S03b", len: 0.95, cue: [["swing", 0.2, 1], ["hit_metal", 0.42, 1.3]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [0.3, 0.7, 0.62] });
        w.arena.cheer(1, t * 2.2);
        const H = 0.4, d = k - H;
        const p = keys(k, [[0.0, P.cock!], [0.28, over(P.cock!, { hips: [0, -1.7, -0.8] })], [H, P.punch!, "in3"], [0.95, over(P.punch!, { hips: [0, -1.6, 1.8] })]]);
        w.act(over(p, { at: [-2.6 + on(k, 0.2, H, "in") * 1.5, 0, 0], yaw: 88 }), "sharp");
        const u = Math.max(0, d);
        w.foe("fire", over(d < 0 ? P.ready! : P.hit!, { at: [1.95 + u * 13, u * 2.2 - u * u * 3, 0], yaw: -90, lean: [-u * 60, 0, 0], gun: [60, 0, 0], L: { a: [-50, 0, 40], b: [-40, 0, 0] } }));
        const s = d >= 0 ? jolt(d, 0.16, 5, 14) : 0;
        w.cam(38, [0.6 + s, 1.5 + s, 8.6 - on(t, 0, 0.95) * 0.7], [0.35 + u * 1.2, 2.5, 0], 5);
        w.shade([0, 2, 0], 8);
        if (d >= 0) {
          const at: V3 = [0.75, 2.75, 0.4];
          if (d < 0.17) fx.burst(at, 3.4, 0xffffff, 1, 2 + Math.floor(d * 24), 12);
          fx.sparksOut(at, d, { n: 60, speed: 17, dir: [1, 0.3, 0.2], spread: 0.9, color: 0xffc050, w: 0.09, seed: 3 });
        }
        stage.look.impact = d >= 0 && d < 0.125 ? 1 : 0;
        stage.look.impactA = d < 0.05 ? 0x14111c : 0xffffff;
        stage.look.impactB = d < 0.05 ? 0xf5b41d : 0xc0261e;
        stage.look.streak = [0.05 + (d > 0 ? 0.02 : 0), 0];
        fx.streaks(0.7, t, [1, 0.04], { density: 0.34 });
      },
    },
    {
      id: "S03c", len: Math.max(1.6, dur("N04") + 0.1 - 2.65 + 0.7), cue: [["explode", 0.06, 1.2], ["servo_small", 0.8, 0.6]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [-0.3, 0.6, 0.72] }, { bgBlur: 3, focus: [14, 60, 0.6] });
        w.arena.cheer(1, t * 2.2);
        const g = keys(k, [[0.3, 0.95], [0.6, 0.1], [0.9, 0.95]]);
        w.act(over(P.stand!, { at: [-1.0, 0, 0], yaw: 14, chest: [0, 6, 0], head: [2, -10, 0], hips: [0, -0.4, 0], footL: { at: [0.9, 0, 0.4] }, footR: { at: [-0.9, 0, -0.4] }, L: { a: [4, 0, 22], b: [-20, 0, 0], grip: 0.9 }, R: { a: [-20, 0, 14], b: [-70, 0, 0], c: [0, 60, 0], grip: g } }), "plain", { wipeL: 4 + 10 * on(k, 0.9, 1.1), lid: 0.34 });
        boom(w, [3.6, 1.6, -11], t - 0.02, { size: 1.55, seed: 2 });
        fx.smokeInk(0xffe2a0, 0xf08a3c, 0x6a4a58, 0x3a2434, 0.05);
        const s = jolt(t, 0.07, 4, 12);
        w.cam(33, [0.3 + s, 1.25 + s, 8.2 - t * 0.25], [0.15, 2.35, 0]);
        w.lamp(0, [3.6, 2, -8], 16, 0xff9a40, 1.3 * Math.exp(-t * 1.6));
        w.shade([0, 2, 0], 7);
      },
    },
    {
      id: "S04", len: n5 + 0.9, say: [["N05", 0.35]],
      cue: [["paper_slap", 0.92, 1], ["wiper", 1.72, 1], ["paper_slap", 2.42, 1], ["wiper", 3.02, 1], ["paper_slap", 3.6, 1], ["paper_slap", 3.82, 1], ["paper_slap", 4.0, 1.1], ["paper_slap", 4.12, 1.1]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("fight", { sun: [0.45, 0.6, 0.66] }, { bgBlur: 14, focus: [4, 12, 1], near: 4 });
        w.arena.cheer(0.2, t);
        const slaps: [number, number, V3][] = [[0.9, 1.72, [0.0, 0.92, -0.05]], [2.4, 3.02, [0.1, 1.0, 0.13]], [3.58, 99, [-0.55, 1.02, -0.18]], [3.8, 99, [0.62, 0.86, 0.12]], [3.98, 99, [0.02, 0.52, -0.02]], [4.1, 99, [0.0, 1.3, 0.05]]];
        let nod = 0;
        for (const [a] of slaps) nod += k >= a ? Math.exp(-(k - a) * 9) * 7 : 0;
        const sweep = (a: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (k - a) / 0.42)));
        const wipe = 78 * Math.max(sweep(1.62), sweep(2.92));
        w.act(breathe(over(P.stand!, { at: [0, 0, 0], yaw: 0, head: [2 - nod, 0, 0] }), t), k < 0.9 ? "plain" : "bored", { wipeL: wipe, wipeR: wipe, look: [0, k > 1.9 && k < 2.4 ? 0.4 : 0] });
        slaps.forEach(([a, off, at], i) => {
          if (k < a - 0.13) return;
          const o = w.prop(`ban${i}`, "cel", () => leaf(0.9, 0.52, 0.12, w.ban));
          const z = i === 5 ? 2.5 : i > 1 ? 1.78 + i * 0.05 : 1.74;
          const fly = 1 - on(k, a - 0.13, a, "in");
          const gone = Math.max(0, k - off);
          stick(o, hero.rig.bones.head!, [at[0] * 1 + fly * 2.6 - gone * 9 * (i ? -1 : 1), at[1] + fly * 2.4 + gone * 3 - gone * gone * 6, z + fly * 3.5 + gone * 3], [gone * 5, fly * 0.7 + gone * 3, at[2] + fly * 0.6 + gone * 4 * (i ? 1 : -1)]);
          o.visible = gone < 0.8;
        });
        const h = hand(t, 0.008);
        const s = slaps.reduce((q, [a]) => q + (k >= a ? jolt(t - a, 0.02, 10, 12) : 0), 0);
        w.cam(25, [0.42 + h[0], 3.55 + h[1] + s, 3.9], [0.02, 3.68, 0.2]);
        w.shade([0, 3.4, 0], 3);
      },
    },
    {
      id: "S05", len: n6 + 1.5, say: [["N06", 0.6]],
      cue: [["evening", 0, 1], ["paper_slap", 0.35, 0.6, -0.4], ["servo", 1.4, 0.6, -0.3], ["step_far", 2.6, 0.5, -0.5]],
      draw: (t, k) => {
        w.show("street");
        w.mood("evening");
        const up = on(k, 1.4, 2.6);
        const p = blend(over(crouched, { head: [10, 0, 0], R: { a: [-70, 0, 10], b: [-20, 0, 0], grip: 0.05 } }), over(P.stand!, { hips: [0, -0.7, -0.2], chest: [10, 0, 0], head: [16, -34, 0], hipsTurn: [6, 0, 0], L: { a: [-6, 0, 12], b: [-16, 0, 0], grip: 0.3 }, R: { a: [-10, 0, 12], b: [-20, 0, 0], grip: 0.3 } }), up);
        w.act(over(p, { at: [-9.2, 0, 1.75], yaw: 172 }), "bored");
        if (up < 0.5) reach(hero.rig, "R", v([-8.9, 1.15 + 0.2 * on(k, 0.4, 1.2), -0.62 + 1.2 * on(k, 1.2, 1.6)]), { tip: [0.4, -1.55, 0], bone: "tipsR" });
        const m = on(t, 0, n6 + 1.5, "io");
        w.cam(41, [lerp(2.6, -2.2, m), 1.35, 7.4], [lerp(-1.6, -5.6, m), 1.95, -0.6]);
        w.shade([-6, 2, 1], 11);
        stage.look.near = 8;
      },
    },
    {
      id: "T01", len: 2.9, cue: [["title", 0, 1]],
      draw: (t, k) => {
        w.mood("noon");
        const g = w.over(), W = stage.w, H = stage.h, s = H / 1080, r = seeded(5);
        const j = Math.floor(k * 6);
        const z = 1 + 0.05 * (1 - ease.out3(ramp(t, 0, 0.35))) + t * 0.006;
        g.save();
        g.translate(W / 2, H / 2);
        g.scale(z * s, z * s);
        g.fillStyle = "#f8dc6c";
        g.fillRect(-1100, -700, 2200, 1400);
        for (let i = 0; i < 260; i++) {
          g.fillStyle = `rgba(${r() < 0.5 ? "120,80,30" : "255,250,210"},${0.05 * r()})`;
          g.beginPath();
          g.ellipse((r() - 0.5) * 2200, (r() - 0.5) * 1300, 10 + r() * 90, 3 + r() * 30, r() * 3, 0, 7);
          g.fill();
        }
        g.fillStyle = "#c8281e";
        g.fillRect(-1100, -560, 2200, 62);
        g.fillRect(-1100, 498, 2200, 62);
        const q = (i: number): number => wob(j * 1.7 + i, i) * 2.2;
        const drop = ease.out3(ramp(t, 0.0, 0.16));
        for (const [d, c] of [[13, "#c8281e"], [0, "#1d1a22"]] as [number, string][]) {
          text(g, "中の人、", "238px Dela", -360 + d + q(1), -262 + d + q(2), { fill: c, sx: 0.98 });
          text(g, "急募", "560px Dela", -330 + d + q(3), 120 + d + q(4) + (1 - drop) * -40, { fill: c });
        }
        suitIcon(g, 560 + q(5), 452, 5.9, { line: "#1d1a22", body: "#f0a81a", lit: "#fff6da" });
        g.restore();
        stage.look.fade = 0;
      },
    },
  ];
};
void line;
