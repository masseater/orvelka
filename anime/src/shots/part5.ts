import * as THREE from "three";
import { I, P, both, breathe, hop } from "../acting.ts";
import type { Reach } from "../doll.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, keys, lerp, mix3, on, ramp, wave } from "../kit.ts";
import { dur, line, talk } from "../lines.ts";
import { fistTo, jets } from "../props.ts";
import { over, reach } from "../rig.ts";
import { box, cyl, merge, mesh } from "../geom.ts";
import { material } from "../shade.ts";
import { bagged, belly, cup, dayAt, hold, into, leaves, penDays, roll, v } from "./common.ts";
import { BAR, asleep, bunny, inside } from "./part4.ts";

const HOME: V3 = [-2.2, 0, -2.6];

export const part5: Reel = (w) => {
  const { hero, fx, stage } = w;
  const D = dur;
  const eve = (): void => {
    w.show("garage");
    w.mood("garageEve");
    w.garage.open(0.72);
    w.garage.lit(0.5, 0.75);
    w.garage.chair.visible = true;
    w.garage.chair.position.set(0.35, 0, 0.15);
    w.garage.chair.rotation.y = -0.55;
  };
  const REST = { ...both({ palm: [0.02, -0.13, 0.16], face: [0, 0, -1], toward: [-1, 0.2, 0], hint: [1, -0.4, 0.2], on: "chest" }, { palm: [0.0, -0.112, 0.194], face: [0, 0, -1], toward: [-1, 0.12, -0.3], hint: [1, -0.4, 0.2], on: "chest" }) };
  const night = (): void => {
    w.show("garage");
    w.mood("garageNight");
    w.garage.open(0);
    w.garage.lit(0.9, 0.35);
    w.garage.chair.visible = false;
    w.lamp(0, [-4.2, 5.1, -2.6], 8, 0xffc070, 0.75);
  };
  const seated = over(P.sit!, { at: HOME, yaw: 26, head: [18, 26, 0] });
  const chat = (k: number, o: Parameters<typeof w.person>[1] = {}, m: Parameters<typeof w.person>[2] = {}): void => {
    w.person(w.ina, { at: [0.35, -0.22, 0.15], yaw: -32, hips: [0, -0.02, 0], hipsTurn: [-4, 0, 0], spine: [5, 0, 0], footL: { at: [0.02, 0.22, 0.34] }, footR: { at: [-0.02, 0.22, 0.34] }, ...hold("hips"), ...o }, m);
    void k;
  };
  const damp = (k: number): ReturnType<typeof hop> => hop(k, { up: -2, down: 0, high: 1, soft: 1 });
  const n23 = line("N23"), n24 = line("N24"), i6 = line("I06"), i7 = line("I07");
  return [
    {
      id: "S23a", len: 1.05 + D("I04") + 0.5, say: [["I04", 1.25]],
      cue: [["hatch_open", 0.1, 1], ["evening", 0, 0.5], ["cloth", 0.9, 0.4]],
      draw: (t, k) => {
        eve();
        const op = on(k, 0.1, 0.65, "out"), wake = on(k, 0.75, 1.1);
        w.act(breathe(over(P.sit!, { at: HOME, yaw: 26, head: [28, 0, 0], hatch: -118 * op, L: { a: [10, 0, 34], b: [-30, 0, 0] } }), t), "plain", { look: [0, -0.7], lid: 0.2 });
        const m = talk("I04", t - 1.25), [p, q] = asleep(k, 0);
        w.ride(w.ina, blend(p, { ...I.sit, hips: [0, 0.05, 0], head: [-12, 0, 2], handL: { palm: [0.062, 0.462, 0.168], face: [-0.35, 0.1, -1], toward: [-0.4, 1, 0.08], hint: [1, -0.6, 0], on: "hips" } }, wake), { ...q, eyes: wake < 0.5 ? "sleep" : k < 1.9 ? "half" : "open", mouth: m > 0.4 ? "a" : m > 0.15 ? "o" : "line", look: [0, 0.6] }, 1);
        const c = belly(w), h = hand(t, 0.008, 1);
        w.cam(33, [c.x + 0.28 + h[0], c.y - 0.14 + h[1], c.z + 1.75], [c.x - 0.06, c.y + 0.06, c.z - 0.2], 1.5);
        w.lamp(1, [c.x - 0.5, c.y + 0.8, c.z + 1.0], 1.8, 0xffc890, 0.4);
        w.shade(c, 2);
        stage.look.near = 3;
      },
    },
    {
      id: "S23b", len: 0.5 + D("I05") + 1.5, say: [["I05", 0.5]],
      cue: [["paper", 0.35, 0.8], ["servo_small", 1.9, 0.6]],
      draw: (t, k) => {
        eve();
        const e = 0.5 + D("I05"), give = on(k, e - 0.6, e + 0.15), back = on(k, e + 0.45, e + 0.9), look = on(k, e + 0.2, e + 0.6);
        w.act(breathe(over(seated, { at: [-1.35, 0, -0.95], chest: [17, 10, 0], L: { a: [-44, 0, 6], b: [-60, 0, 0], c: [8, 88, 0], grip: 0.1 }, head: [16 + 8 * look, 22 + 6 * look, 0] }), t), "plain", { look: [0.35, -0.6], lid: 0.2 });
        const palm = v([-0.36, 0.86, -0.02]);
        reach(hero.rig, "L", palm, { tip: [0, -0.5, 0], bone: "fingersL" });
        const f = hero.rig.spot("fingersL", [0, 0.1, 0]);
        const m = talk("I05", t - 0.5);
        const set = into([f.x, f.y + 0.13, f.z], [0.35, -0.22, 0.15], -32), c = mix3([-0.02, 1.03, 0.27], [set[0], set[1] + 0.06 * Math.sin(Math.PI * give), set[2]], give);
        const held: Reach = { palm: [c[0] - 0.055, c[1], c[2]], face: [1, 0, 0], toward: [0.15, -0.1, 1], hint: [-1, -0.5, 0] };
        const home: Reach = { palm: [-0.104, 0.7975, 0.1744], face: [1, 0, -0.1], toward: [0.15, -0.12, 1], hint: [-1, -0.5, -0.5] };
        chat(k, { handR: blend(held, home, back), head: [-12, -8, -4], spine: [5 + 10 * give * (1 - back), 0, 4 * give * (1 - back)] }, { eyes: "open", look: [-0.3, 0.5], mouth: m > 0.45 ? "a" : m > 0.18 ? "o" : "smile", blush: 0.6 });
        bagged(w, "hips");
        const r = roll(w);
        if (back <= 0.02) w.ina.doll.root.localToWorld(r.position.set(...c));
        else r.position.set(f.x, f.y + 0.13, f.z);
        r.rotation.set(0, 0, 0);
        r.scale.setScalar(1);
        const h = hand(t, 0.01, 2);
        w.cam(36, [2.75 + h[0], 1.6 + h[1], 3.7], [-0.72, 1.42, -0.5]);
        w.shade([-1, 1.4, -1], 5);
        w.lamp(0, [0.9, 1.9, 1.4], 3.4, 0xffd0a0, 0.4);
        w.lamp(1, [0.4, 3.2, 1.0], 4.6, 0xffb070, 0.6);
      },
    },
    {
      id: "S24a", len: 0.45 + (i6.subs[1]?.at ?? 2) + 0.05, say: [["I06", 0.45]],
      cue: [["room_night", 0, 1], ["clock", 0, 1]],
      draw: (t, k) => {
        w.show("room");
        w.mood("room");
        w.room.hand.rotation.z = -Math.floor(t * 1 + 0.2) * 0.1047;
        w.lamp(0, [1.6, 1.9, -1.6], 4.2, 0x9ec6ff, 0.75);
        w.person(w.ina, { at: [0.2, 0.28, 0.62], lean: [-88, 0, 0], head: [2, 26, 0], ...REST }, { eyes: "open", look: [0.5, 0.2] });
        w.ina.hat({ off: true });
        const m = on(t, 0, 3, "lin");
        w.cam(35, [-0.55 + m * 0.18, 1.02, 1.95], [1.75, 0.98, -2.1]);
        w.shade([0.6, 0.6, -0.6], 3.4);
        void k;
      },
    },
    {
      id: "S24b", len: i6.len - (i6.subs[1]?.at ?? 2) + 0.75,
      cue: [["clock", 0, 1]],
      draw: (t, k) => {
        w.show("room");
        w.mood("room");
        w.room.hand.rotation.z = -Math.floor(t + 3.2) * 0.1047;
        w.lamp(0, [0.9, 1.6, -1.5], 3.6, 0x9ec6ff, 0.7);
        const bl = k > 1.35 && k < 1.5;
        w.person(w.ina, { at: [0.2, 0.28, 0.62], lean: [-88, 0, 0], head: [0, 6, 4], ...REST }, { eyes: bl ? "sleep" : "open", look: [0.3, 0.3], mouth: "line", brow: 0.5 });
        w.ina.hat({ off: true });
        w.cam(28, [1.0, 1.72 - 0.12 * on(t, 0, 4, "lin"), 0.55], [0.2, 0.36, -0.52], -8);
        w.shade([0.2, 0.4, -0.3], 2);
        stage.look.near = 2.6;
      },
    },
    {
      id: "S25a", len: 0.45 + i7.len + 0.4, say: [["I07", 0.45]],
      cue: [["fan", 0, 0.6], ["pat", 0.45 + (i7.subs[1]?.at ?? 2.6) + 0.25, 0.8], ["pat", 0.45 + (i7.subs[1]?.at ?? 2.6) + 0.55, 0.8]],
      draw: (t, k) => {
        eve();
        w.garage.chair.visible = false;
        const two = 0.45 + (i7.subs[1]?.at ?? 2.6), pat = Math.max(Math.sin(Math.PI * ramp(k, two + 0.08, two + 0.3)), Math.sin(Math.PI * ramp(k, two + 0.38, two + 0.6)));
        w.act(breathe(over(P.sit!, { at: HOME, yaw: 26, head: [26, -20, 0], R: { a: [24, 0, 40], b: [-26, 0, 0], grip: 0.3 } }), t), "plain", { look: [-0.35, -0.7], lid: 0.2 });
        hero.cabin(0.35);
        w.warmth = 1;
        const c = belly(w), m = talk("I07", t - 0.45), a = (26 * Math.PI) / 180;
        const D0 = v([Math.sin(a), 0, Math.cos(a)]), R0 = v([-Math.cos(a), 0, Math.sin(a)]);
        const q = c.clone().addScaledVector(D0, 0.42).addScaledVector(R0, 0.66);
        const at: V3 = [q.x, 0, q.z], yaw = 26 + 90 + 14;
        const touch = c.clone().addScaledVector(R0, 0.24).addScaledVector(D0, 0.05 + 0.07 * (1 - pat)), o = into(touch, at, yaw), q0 = into(touch.clone().sub(D0), at, yaw);
        w.person(w.ina, { at, yaw, head: [-14, -26, 4], spine: [4, 0, 0], handR: { at: [-0.14, 0.7, 0.12] }, handL: { palm: o, face: [q0[0] - o[0], 0, q0[2] - o[2]], toward: [0.1, 1, 0.1], hint: [1, -0.6, 0] } }, { eyes: k > two ? "smile" : "open", look: [-0.1, 0.5], mouth: m > 0.45 ? "a" : m > 0.18 ? "o" : "smile", blush: 0.8 });
        const h = hand(t, 0.008, 3), e = c.clone().addScaledVector(D0, 3.3).addScaledVector(R0, 0.15);
        w.cam(38, [e.x + h[0], 1.45 + h[1], e.z], [c.x + R0.x * 0.16, 1.72, c.z + R0.z * 0.16]);
        w.shade([-1.4, 1.4, -1.6], 3.4);
        w.lamp(0, [e.x - 0.8, 2.2, e.z - 0.9], 3.2, 0xffd0a0, 0.45);
        stage.look.near = 4;
      },
    },
    {
      id: "S25b", len: 1.35 + D("S03") + 1.0, say: [["S03", 1.35]],
      cue: [["fan_stop", 0.25, 1], ["fan_fast", 1.35 + D("S03") + 0.1, 1]],
      draw: (t, k) => {
        eve();
        const a = 1.35 + D("S03") + 0.1;
        const turn = (u: number): number => (u < 0.25 ? u * 9 : u < 0.8 ? 2.25 + 2.4 * ease.out(ramp(u, 0.25, 0.8)) : u < a ? 4.65 : 4.65 + (u - a) * (u - a) * 26);
        hero.fanTurn = turn(t);
        const shy = on(k, 0.55, 0.95);
        w.act(breathe(over(P.sit!, { at: HOME, yaw: 26, head: [6, lerp(10, -64, shy), 0] }), t, k < 0.25 || k > a ? 1 : 0), "bored", { mouth: talk("S03", t - 1.35), look: [-0.5 * shy, 0.1] });
        w.warmth = 1;
        w.person(w.ina, { at: [-0.75, 0, -1.2], yaw: 220, head: [-16, 8, 8], handR: { at: [-0.05, 1.05, 0.28] } }, { eyes: "smile", mouth: "smile", blush: 0.8 });
        const f = hero.rig.spot("fan", [0, 0, 0]);
        w.cam(38, [f.x - 1.9, f.y + 0.5, f.z - 1.75], [f.x + 0.4, f.y + 0.6, f.z + 0.45], -3);
        w.shade([-2.2, 2, -2.6], 3);
        w.lamp(0, [f.x - 1.4, f.y + 1.2, f.z - 1.6], 4, 0xffc890, 0.4);
        for (const [i, side] of [1, -1].entries()) for (let j = 0; j < 3; j++) {
          const s = t - a - 0.12 - i * 0.1 - j * 0.07;
          if (s < 0) continue;
          const u = s / 1.1, q = hero.rig.spot("chest", [1.5 * side, 7.1, -3.45]);
          fx.puff([q.x - 0.1 * j, q.y + 0.1 + 0.55 * ease.out(Math.min(1, u)) + j * 0.06, q.z - 0.08 * j], (0.09 + 0.12 * ease.out(Math.min(1, u))) * (1 - j * 0.2), i * 5 + j + 2, u);
        }
        stage.look.near = 3.4;
      },
    },
    {
      id: "S26a", len: BAR, say: [["N23", 0.55]], cue: [["waltz", 0, 1], ["rain", 0, 1], ["touch_wet", 0, 0.9]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("rain");
        w.arena.cheer(0.4, t * 1.33);
        w.arena.ground.uniforms.uWet!.value = 1;
        const h = damp(k);
        w.act(over(h.pose, { at: [0, 0, 0], yaw: -24 }), "plain", { wipeL: 70 * Math.abs(wave(t, 0.66)), wipeR: 70 * Math.abs(wave(t, 0.66)) });
        w.ride(w.ina, ...asleep(k), 1);
        for (let i = 0; i < 3; i++) fx.ring([0, 0.02, 0.2], 1.0 + i * 0.7 + k * 1.3, 0.35 + 0.65 * ramp(k, i * 0.12, 1.0 + i * 0.12), 0xaab8c8, 3 + i);
        w.cam(36, [-1.7, 0.5, 8.4], [-0.05, 1.95, 0], -2);
        fx.rainfall(stage.camera.position, t);
        w.shade([0, 2, 0], 6);
      },
    },
    {
      id: "S26b", len: BAR, cue: [["snore", 0.3, 0.6]],
      draw: (t, k) => {
        inside(w, t, { mood: "cabin", fov: 34, from: [0.26, 1.12, 1.34], look: [0, 1.03, 0], roll: 3 * Math.sin((t / BAR) * 6.283) });
        w.mood("cabin", { key: 0xc8d6ea, amb: 0xb4b0d0 });
        w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffb878, 0.45);
        w.cabin.bag.rotation.z = 0.25 * Math.sin((t / BAR) * 6.283 - 0.5);
        const [p, m] = asleep(k, 1), z = on(k, 0.4, 0.9) * -20;
        w.person(w.ina, { ...p, at: [0, -0.16, -0.06], neck: [8, 0, 8 + z * 0.6], head: [12, 9 + z, 13 + z] }, m);
      },
    },
    {
      id: "S26c", len: BAR, cue: [["leaves", 0, 1], ["touch_soft", 0, 0.8]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("autumn");
        w.arena.cheer(1, t * 1.33);
        const h = damp(k);
        w.act(over(h.pose, { at: [0, 0, 0], yaw: 34 }), "soft");
        w.ride(w.ina, ...asleep(k), 1);
        leaves(w, t + 4, [0, 0, 0.6], { stir: 0.28, since: k });
        w.cam(36, [2.2, 0.55, 8.2], [0.1, 1.95, 0], 2);
        w.shade([0, 2, 0], 7);
      },
    },
    {
      id: "S26d", len: BAR * 2, cue: [["pen", 0.0, 0.9], ["pen", 0.5, 0.9], ["pen", 1.0, 0.9], ["page", 1.36, 0.9], ["pen", 1.6, 0.9], ["pen", 2.1, 0.9], ["pen", 2.6, 0.9]],
      draw: (_, k) => {
        eve();
        w.garage.chair.visible = w.garage.dates.visible = false;
        const flip = on(k, 1.34, 1.6), late = k >= 1.5, list = late ? [8, 15, 22] : [12, 19, 26], b = late ? k - 1.58 : k;
        const n = Math.max(0, Math.min(2, Math.floor(b / 0.5))), u = ramp(b - n * 0.5, 0.04, 0.34);
        const nov = penDays(w, "nov", 11, [1, 3, ...(late ? list.slice(0, n) : [])], late ? list[n]! : 0, late ? ease.io(u) : 0);
        const oct = penDays(w, "oct", 10, [3, 5, ...(late ? [12, 19] : list.slice(0, n))], late ? 26 : list[n]!, late ? 1 : ease.io(u));
        for (const [i, o] of [nov, oct].entries()) {
          o.position.set(-1.6, 3.02, -6.72 + i * 0.012);
          o.rotation.set(i ? -flip * 2.9 : 0, 0, 0.012);
        }
        oct.visible = flip < 1;
        const at = dayAt(late ? nov : oct, list[n]!, -1.9 + ease.io(u) * 6.9);
        const away = flip > 0 && flip < 1 ? Math.sin(flip * Math.PI) : 0;
        const pen = w.prop("pen", "cel", () => mesh(merge([{ g: cyl(0.004, 0.03, 10, 0.016), m: 1, at: [0, 0.015, 0] }, { g: cyl(0.02, 0.2, 14), m: 0, at: [0, 0.13, 0] }, { g: cyl(0.021, 0.05, 14), m: 1, at: [0, 0.25, 0] }]), material({ inks: { 0: { base: 0xf4f0e6, shade: 0xa8a0b8 }, 1: { base: 0xe02a1c, shade: 0x8e1f33 } } })));
        const lie = v([0.42, 0.34, 0.84]).normalize(), tip = at.clone().add(v([0.5 * away, -0.4 * away, 0.35 * away + 0.012 + 0.05 * (1 - Math.min(1, u * 8)) + (u >= 1 ? 0.05 : 0)]));
        pen.position.copy(tip);
        pen.quaternion.setFromUnitVectors(v([0, 1, 0]), lie);
        fistTo(w, tip.clone().addScaledVector(lie, 0.2), [-0.42, -0.1, -0.9], 2.6, 0.72);
        w.cam(29, [-1.35, 2.3, -4.15], [-1.52, 2.24, -6.7], 1.5);
        w.shade([-1.6, 2.2, -6.2], 2.2);
        w.lamp(0, [-1.0, 3.2, -5.2], 3, 0xffd8b0, 0.35);
        stage.look.near = 4;
      },
    },
    {
      id: "S26e", len: Math.max(BAR, 0.55 + n23.len + 0.5 - BAR * 5), cue: [["touch_soft", 0, 0.8], ["night_crowd", 0, 0.8]],
      draw: (t, k) => {
        w.show("arena");
        w.mood("nightGame");
        w.arena.lamps(1);
        w.arena.cheer(1, t * 1.33);
        const h = damp(k);
        w.act(over(h.pose, { at: [0, 0, 0], yaw: 8 }), "soft");
        w.ride(w.ina, ...asleep(k), 1);
        fx.dust([0, 0, 0.2], k, { n: 18, r: 0.25, speed: 1.9, rise: 0.2, dur: 1.5, seed: 4, ring: 1.1 });
        for (const [x, z] of [[-73, -73], [73, -73]] as [number, number][]) fx.shaft([x, 47, z], [0, 0, 0], 2, 16, 0xdfe8ff, 0.1);
        w.cam(38, [0.6, 0.45, 9.2], [0.1, 2.35, 0], 0);
        w.shade([0, 2, 0], 7);
      },
    },
    {
      id: "S27a", len: 2.5, say: [["N24", 0.55]], cue: [["night_garage", 0, 0.8], ["jump_soft", 0.45, 0.7], ["touch_soft", 1.55, 0.9]],
      draw: (t, k) => {
        night();
        const o = { up: 0.45, down: 1.55, high: 1.25, soft: 1, hang: 0.3 };
        const h = hop(k, o), y = hop(t, o).y;
        w.act(over(h.pose, { at: [-1.4, y, -1.8], yaw: 24, head: [14, 0, 0] }), "plain", { look: [0, -0.6], lid: 0.24 });
        w.warmth = 0;
        jets(w, h.thrust * 0.4, t, { feet: 1, back: 0 });
        fx.dust([-1.4, 0, -1.7], k - 1.55, { n: 16, r: 0.22, speed: 1.6, rise: 0.15, dur: 1.4, seed: 4, ring: 1.0 });
        fx.shaft([-9.5, 6.2, -2.4], [-2.4, 0, 1.6], 0.9, 2.2, 0xa8c0ff, 0.2);
        w.cam(38, [3.6, 0.7, 6.4], [-1.05, 2.3, -1.6], 1);
        w.shade([-1.4, 2, -1.8], 6);
      },
    },
    {
      id: "S27b", len: 1.9, cue: [["water", 0.25, 0.9]],
      draw: (t, k) => {
        w.show("cabin");
        w.mood("cabinCold");
        w.cabin.front.visible = false;
        w.cabin.lamp.uniforms.uKind!.value[0].y = 0.1;
        const d = k - 0.25, a = d > 0 ? Math.exp(-d * 2.2) : 0;
        const c = cup(w, 0.16 * a * Math.cos(d * 11), a, t);
        w.cabin.cushion.position.set(0, 0.52 - 0.012 * a * Math.cos(d * 9), 0.02);
        c.position.set(0, 0.565 - 0.012 * a * Math.cos(d * 9), 0.06);
        c.scale.setScalar(1.25);
        w.cabin.bag.rotation.z = 0.1 * a * Math.cos(d * 6);
        w.lamp(0, [0.2, 1.2, 0.8], 1.8, 0xbcd2ff, 0.4);
        w.cam(27, [0.15, 1.02, 0.78], [0, 0.6, 0.05], -3);
        w.shade([0, 0.7, 0], 0.8);
        stage.look.near = 1.6;
      },
    },
    {
      id: "S27c", len: Math.max(2.3, 0.55 + n24.len + 0.6 - 4.4), cue: [["hatch_open", 0.15, 0.7], ["servo_small", 0.7, 0.6]],
      draw: (t, k) => {
        night();
        const op = on(k, 0.12, 0.55, "out"), peer = on(k, 0.45, 0.95), nod = Math.sin(Math.PI * ramp(k, 1.35, 1.7));
        w.act(breathe(over(P.crouch!, { at: [-1.4, 0, -1.8], yaw: 24, hips: [0, -3.2, -1.0], hatch: -118 * op, hipsTurn: [6, 0, 0], chest: [2 + 4 * peer, 0, 0], head: [10 + 20 * peer + nod * 8, 0, 0], L: { a: [14, 0, 40], b: [-40, 0, 0], grip: 0.4 }, R: { a: [-30, 0, 30], b: [-76, 0, 0], grip: 0.4 } }), t), k > 1.1 ? "smile" : "wide", { look: [0, -0.6] });
        hero.cabin(0);
        const s = hero.seat;
        s.updateWorldMatrix(true, false);
        const c = cup(w, 0, 0, t), p = new THREE.Vector3(0, 0.145, 0.1).applyMatrix4(s.matrixWorld);
        c.position.copy(p);
        c.scale.setScalar(1.35);
        c.quaternion.identity();
        w.lamp(1, [p.x + 0.4, p.y + 0.5, p.z + 0.9], 2.0, 0xffd8a8, 0.55);
        const q = belly(w);
        w.cam(46, [q.x + 0.75, q.y - 0.02, q.z + 1.65], [q.x + 0.02, q.y + 0.42, q.z - 0.1], -2);
        w.shade([-1.4, 2, -1.8], 4);
        stage.look.near = 4;
      },
    },
    {
      id: "S28a", len: 0.8 + D("R01") + 0.45, say: [["R01", 0.8]], cue: [["squeak_step", 0.1, 0.6]],
      draw: (t, k) => {
        night();
        bunny(w, [1.4, 0, 1.3], 214, t, { run: 0, look: [0, 0, 7 * on(k, 0.4, 0.8)] });
        w.warmth = 0;
        const h = hand(t, 0.008, 4);
        w.cam(33, [-0.55 + h[0], 2.35 + h[1], -2.3], [1.42, 2.72, 1.3], 2);
        w.shade([1, 2, 1], 4);
        w.lamp(1, [-0.4, 3.6, -1.6], 5, 0xffd0a0, 0.6);
        stage.look.near = 5;
      },
    },
    {
      id: "S28b", len: 0.55 + D("N25") + 0.75, say: [["N25", 0.55]], cue: [["hatch_close", 0.12, 0.8], ["servo_small", 0.5, 0.6]],
      draw: (t, k) => {
        night();
        const sh = on(k, 0.05, 0.2, "in"), off = on(k, 1.1, 1.5);
        const p = over(P.crouch!, { at: [-1.4, 0, -1.8], yaw: 24, hips: [0, -2.8 + 0.5 * off, -1.0], hipsTurn: [6, 0, 0], chest: [2, -10 * off, 0], hatch: -118 * (1 - sh), head: [2, 26 - 70 * off, 0], L: { a: [-44, -40, 14], b: [-78, 0, 0], grip: 0.4 }, R: { a: [-30, 0, 26], b: [-70, 0, 0], grip: 0.8 } });
        w.act(breathe(p, t), k < 0.25 ? "smile" : k < 0.62 ? "wide" : "bored", { look: [0.45 - 0.85 * off, 0], wipeL: 4 });
        const e = hero.rig.spot("head", [0, 0.9, 1.4]), h = hand(t, 0.008, 5);
        bunny(w, [1.75, 0, 1.0], 214, t, { run: 0 });
        w.cam(31, [0.85 + h[0], 2.1 + h[1], 3.4], [-0.85, 2.05, -0.8], -1);
        w.shade([-0.6, 2, -0.6], 5);
        w.lamp(1, [0.2, 3.8, 1.2], 5, 0xffd0a0, 0.5);
        void e;
      },
    },
  ];
};
void [box, keys];
