import * as THREE from "three";
import { I, P, breathe, run as sprint, tremble } from "../acting.ts";
import * as cards from "../cards.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, wave, wob } from "../kit.ts";
import { dur, line, talk } from "../lines.ts";
import { stick } from "../props.ts";
import { over } from "../rig.ts";
import type { World } from "../world.ts";
import { belly, breadBag, dial, eyesOf, upright, v } from "./common.ts";
import { asleep } from "./part4.ts";
import { beams, flakes, winter } from "./part7.ts";

const claps = (t: number): number => t * 1.5;
type Bodies = Parameters<World["person"]>[1];
type Looks = Parameters<World["person"]>[2];

export const place = (w: World, k: number): { at: V3; yaw: number; eye: THREE.Vector3 } => {
  const s = w.arena.seatAt(1, 13, k), x = s.at[0] + Math.sin(s.yaw) * 0.24, z = s.at[2] + Math.cos(s.yaw) * 0.24;
  return { at: [x, s.at[1] - 0.55, z], yaw: (s.yaw * 180) / Math.PI, eye: new THREE.Vector3(x, s.at[1] + 0.38, z) };
};
export function fans(w: World, t: number, o: { clap?: number; gaze?: number } = {}): void {
  const c = o.clap ?? 1, g = o.gaze ?? 0;
  for (const [i, [p, k]] of ([[w.shouter, 64], [w.student, 65], [w.clerk, 67]] as [typeof w.ina, number][]).entries()) {
    const s = place(w, k), b = Math.abs(Math.sin((claps(t) + i * 0.03) * Math.PI)), side = k < 66 ? -1 : 1;
    const open = 0.05 + 0.17 * b;
    const pose: Bodies = { ...I.sit, at: s.at, yaw: s.yaw, footL: { at: [0.04, 0.1, 0.5] }, footR: { at: [-0.04, 0.1, 0.5] }, spine: [6, 14 * side * g, 0], head: [-4, 46 * side * g, 0], handL: { at: mix3([0.06, 0.79, 0.26], [open, 1.03, 0.34], c), turn: [0, 90 * c, 30 * c] }, handR: { at: mix3([-0.06, 0.79, 0.26], [-open, 1.03, 0.34], c), turn: [0, -90 * c, -30 * c] } };
    const look: Looks = c > 0.5 ? { eyes: i === 0 ? "tight" : "open", mouth: b < 0.5 ? "shout" : "a", brow: -0.4 } : { eyes: g > 0.5 ? "wide" : "open", mouth: g > 0.5 ? "o" : "line", brow: 0.4 };
    w.person(p, pose, look);
  }
}
export function around(w: World, e: THREE.Vector3, r: number, gap = 0): void {
  w.prop("neighbours", "cel", () => w.arena.neighbours());
  w.arena.seat(e, r, { eye: w.stage.camera.position, gap });
}
export function dozing(w: World, k: number, o: Bodies = {}, m: Looks = {}): void {
  const s = place(w, 66), [p, q] = asleep(k, 1);
  w.person(w.ina, { ...p, at: s.at, yaw: s.yaw, footL: { at: [0.04, 0.1, 0.5] }, footR: { at: [-0.04, 0.1, 0.5] }, ...o }, { ...q, ...m });
  stick(breadBag(w), w.ina.doll.bones.hips!, [0, 0.03, 0.24], [0.12, 0.4, 0]);
}
export function advert(w: World, k: number, t: number): void {
  const n = Math.floor(t * 12), step = Math.min(4, Math.floor(k * 5)), key = step >= 4 ? "ad4" : `ad${step}-${n}`;
  w.board(key, (g, W, H) => {
    if (step < 1) {
      g.fillStyle = "#0b1022";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) {
        const a = Math.abs(Math.sin(i * 91.7 + n * 13.1) * 43758.5) % 1, b = Math.abs(Math.sin(i * 37.3 + n * 7.7) * 24634.6) % 1;
        g.fillStyle = `rgba(${a > 0.5 ? "255,255,255" : "120,160,255"},${0.25 + 0.6 * b})`;
        g.fillRect(a * W, b * H, 30 + 150 * b, 5);
      }
      return;
    }
    g.fillStyle = "#f8dc6c";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#c8281e";
    g.fillRect(0, 0, W, H * 0.045);
    g.fillRect(0, H * 0.955, W, H * 0.045);
    cards.text(g, "中の人、急募", "258px Dela", W * 0.5 + 7, H * 0.285 + 7, { fill: "#c8281e", sx: 0.86 });
    cards.text(g, "中の人、急募", "258px Dela", W * 0.5, H * 0.285, { fill: "#1d1a22", sx: 0.86 });
    if (step >= 2) {
      g.fillStyle = "#1d1a22";
      g.fillRect(W * 0.06, H * 0.47, W * 0.88, H * 0.17);
      cards.text(g, "一名　いますぐ", "132px Dela", W * 0.5, H * 0.557, { fill: "#fff1c9" });
    }
    if (step >= 3) cards.text(g, "着地で起きない人", "150px Dela", W * 0.5, H * 0.795, { fill: "#c8281e", sx: 0.94 });
  });
}

export const part8: Reel = (w) => {
  const { hero, fx, stage } = w;
  const D = dur;
  const a4 = line("A04"), i10 = D("I10"), s5 = D("S05"), i11 = D("I11"), s6 = D("S06"), i12 = D("I12"), n35 = D("N35");
  const seats: Parameters<World["mood"]>[1] = { sun: [-0.72, 0.62, 0.3], amb: 0x9aa6ea, fog: [0x3c4a7c, 0.6, 40, 220] };
  const wide = (t: number, o: Parameters<World["mood"]>[1] = {}): void => {
    winter(w, o);
    w.arena.cheer(1, claps(t));
    w.versus("解体", "消防", 0.09, 0.72, String(91 - Math.floor(t)));
  };
  const quiet = (turn = 1, at: THREE.Vector3 = new THREE.Vector3(0, 2, 0)): void => {
    winter(w);
    w.arena.cheer(0, 0, turn, at);
    advert(w, 1, 9);
  };
  const spot: V3 = [0.62, 0, 2.05];
  const guest = (k: number, o: Bodies = {}, m: Looks = {}): void => {
    const b = Math.sin(k * 5.2) * Math.exp(-k * 0.12);
    w.person(w.ina, { at: spot, yaw: 196, chest: [b * 1.6, 0, 0], head: [-16, 0, 0], handL: { at: [0.07, 0.86, 0.24] }, handR: { at: [-0.07, 0.86, 0.24] }, ...o }, { eyes: "open", look: [0, 0.6], blush: 1, mouth: "line", ...m });
    stick(breadBag(w), w.ina.doll.bones.chest!, [0, -0.32, 0.2], [0.1, 0.4, 0], 0.95);
  };
  const bow = over(P.kneel!, { at: [0, 0, 0], yaw: 10, chest: [14, 0, 0], head: [16, 8, 0] });
  return [
    {
      id: "S38a", len: 0.7, say: [["N34", 0.42]], cue: [["snap", 0, 1], ["chant_far", 0, 0.8]],
      draw: (t) => {
        wide(t, seats);
        const e = place(w, 66).eye;
        w.cam(40, [6, 9, e.z + 3], [e.x, e.y - 0.6, e.z]);
        w.shade(e, 14);
        stage.look.near = 40;
        flakes(w);
      },
    },
    {
      id: "S38b", len: 0.6, cue: [["snap", 0, 1]],
      draw: (t) => {
        wide(t + 0.7, seats);
        const e = place(w, 66).eye;
        fans(w, t + 0.7);
        dozing(w, t);
        w.cam(15, [e.x - 34, e.y + 2, e.z + 1], [e.x, e.y - 0.4, e.z]);
        around(w, e, 13);
        w.shade(e, 5);
        stage.look.near = 34;
        stage.look.kuwa = 2;
        flakes(w);
      },
    },
    {
      id: "S38c", len: Math.max(2.9, 0.42 + D("N34") - 1.3 + 1.6), cue: [["snap", 0, 1], ["snore", 0.55, 1], ["snore", 2.4, 1]],
      draw: (t, k) => {
        wide(t + 1.3);
        const e = place(w, 66).eye;
        fans(w, t + 1.3);
        dozing(w, k);
        const h = hand(t, 0.01, 2), m = on(t, 0, 3.4, "lin");
        w.cam(31, [e.x - 3.15 + 0.35 * m + h[0], e.y + 0.32 + h[1], e.z + 0.5], [e.x, e.y - 0.12, e.z + 0.02]);
        around(w, e, 7, 2.9);
        w.shade(e, 2.6);
        w.lamp(0, [e.x - 1.6, e.y + 1.0, e.z + 0.4], 3, 0xffe4d0, 0.4);
        stage.look.near = 3.6;
        stage.look.focus = [2.4, 7, 0.8];
        flakes(w, { size: 0.03, box: [12, 8, 12], wind: [0.4, -0.9, 0.2] });
        w.shout("ぐう", { x: 0.64, y: 0.3 - 0.02 * Math.sin(k * 1.9), size: 82, rot: 0.1, k: 0.9 + 0.12 * Math.sin(k * 1.9), font: "Mincho", fill: "#ffe2b0", grow: 0, alpha: on(k, 0.5, 0.8) });
      },
    },
    {
      id: "S39a", len: 1.75, cue: [["servo_small", 0.15, 0.8], ["antenna", 0.75, 1], ["static", 1.2, 0.8]],
      draw: (t, k) => {
        winter(w, {}, { bgBlur: 5, focus: [4, 26, 0.8], near: 4 });
        w.arena.cheer(1, claps(t));
        const up = on(k, 0.1, 0.5), turn = on(k, 0.7, 1.05);
        w.act(tremble(over(P.kneel!, { at: [0, 0, 0], yaw: 12, head: [lerp(20, -14, up), -26 * turn, 0] }), t, 0.3), k < 0.5 ? "tiny" : "wide", { look: [-0.5 * turn, 0.4 * turn], wipeL: 10 * up, wipeR: 10 * up });
        const e = eyesOf(w), h = hand(t, 0.008, 1);
        w.cam(32, [-0.75 + h[0], 1.7 + h[1], 4.7], [0.0, 2.02, 0.4], 0);
        w.shade(e, 3);
        const a = hero.rig.spot("beacon", [1.4, 3.2, -0.6]);
        if (k > 0.78) fx.ring(a, 0.3 + ((t * 2) % 1) * 1.5, (t * 2) % 1, 0xffe27a, 3);
        flakes(w);
      },
    },
    {
      id: "S39b", len: 0.75 + a4.len + 0.55, say: [["A04", 0.75]],
      cue: [["static", 0, 1], ["screen_on", 0.42, 1], ["chant_die", 0.5, 1]],
      draw: (t, k) => {
        winter(w);
        const ad = k < 0.42 ? 0 : k < 0.75 + (a4.subs[1]?.at ?? 1.6) ? 0.25 : k < 0.75 + (a4.subs[2]?.at ?? 3.2) ? 0.45 : 0.99;
        advert(w, ad, t);
        w.arena.cheer(1 - on(k, 0.9, 2.6), claps(t));
        w.act(breathe(over(P.kneel!, { at: [-2.9, 0, 3.5], yaw: 186, head: [-24, 0, 0] }), t), "plain");
        const m = on(t, 0.4, 0.75 + a4.len);
        w.cam(lerp(33, 24, m), [1.4, 1.0, 15.5], [-0.2, lerp(8.4, 11.4, m), -30], 0.6);
        w.shade([-2.9, 2, 3.5], 5);
        w.lamp(0, [-1.8, 4.2, 1.2], 6, 0xffd868, 0.55 * on(k, 0.4, 0.6));
        stage.look.near = 8;
        flakes(w);
      },
    },
    {
      id: "S40a", len: 1.9, cue: [["heads_turn", 0.35, 1]],
      draw: (t, k) => {
        const e = place(w, 66).eye, q = new THREE.Vector3(-26, 11, 70);
        winter(w, { sun: [0.3, 0.62, -0.72], amb: 0x9aa6ea, fog: [0x3c4a7c, 0.5, 40, 220] });
        advert(w, 1, 9);
        w.arena.cheer(0, 0, on(k, 0.35, 1.2), e);
        const m = on(t, 0.2, 1.9);
        w.cam(17, [q.x + 4 + m * 2.4, q.y + 1.6, q.z - 27], [q.x + m * 2.4, q.y + 0.2, q.z]);
        around(w, q, 17);
        w.shade(q, 9);
        stage.look.near = 26;
        flakes(w, { wind: [0.5, -1.4, 0.2], size: 0.04 });
      },
    },
    {
      id: "S40b", len: 3.0 + D("I09") + 0.9, say: [["I09", 3.0]],
      cue: [["snore", 0.0, 0.8], ["poke", 0.75, 0.7], ["poke", 1.1, 0.7], ["cloth", 2.75, 0.6]],
      draw: (t, k) => {
        const e = place(w, 66).eye;
        winter(w);
        advert(w, 1, 9);
        w.arena.cheer(0, 0, 1, e);
        fans(w, t, { clap: 0, gaze: 1 });
        const st = place(w, 65), poke = Math.max(Math.sin(Math.PI * ramp(k, 0.6, 0.9)), Math.sin(Math.PI * ramp(k, 0.95, 1.25)));
        const out = on(k, 0.34, 0.56) * (1 - on(k, 1.42, 1.7));
        const still: Bodies = { ...I.sit, at: st.at, yaw: st.yaw, footL: { at: [0.04, 0.1, 0.5] }, footR: { at: [-0.04, 0.1, 0.5] }, spine: [6, -14, 0], head: [-4, -46, 0], handL: { at: [0.06, 0.79, 0.26] }, handR: { at: [-0.06, 0.79, 0.26] } };
        w.person(w.student, blend(still, { ...still, spine: [8, -14, 18], head: [-2, -42, -10], handR: { at: [-0.68 - 0.09 * poke, 0.98, 0.18], turn: [0, 0, -40] } }, out), { eyes: "wide", mouth: "o", brow: 0.4 });
        const wake = on(k, 1.25, 1.6), see = on(k, 1.75, 2.1), arm = on(k, 2.7, 3.0, "back"), m = talk("I09", t - 3.0);
        const j = 0.03 * poke;
        const [p] = asleep(k, 1);
        dozing(w, k, blend(p, { ...I.sit, head: [lerp(6, -16, see), lerp(0, -34, see), 0], neck: [0, 0, 0], spine: [2, 0, 0], handL: { at: [0.06, 0.8, 0.24] }, handR: { at: mix3([-0.06, 0.8, 0.24], [-0.22, 1.62, 0.06], arm), hint: [-1, 0.1, -0.3], turn: [-10 * arm, 0, 0] } }, wake), { eyes: k < 1.35 ? "sleep" : k < 1.8 ? "half" : k > 1.98 && k < 2.1 ? "sleep" : "open", look: [-0.45 * see, 0.5 * see], mouth: k < 1.35 ? "sleep" : m > 0.45 ? "a" : m > 0.15 ? "i" : "line", brow: 0.5 * wake, blush: 0.6 });
        const s = place(w, 66);
        w.ina.group.position.x += j;
        w.later(() => {
          w.ina.group.position.set(...s.at);
        });
        const h = hand(t, 0.01, 6);
        w.cam(31, [e.x - 3.0 + h[0], e.y + 0.4 + h[1], e.z + 0.3], [e.x, e.y + 0.02, e.z]);
        around(w, e, 7, 3.2);
        w.shade(e, 2.6);
        w.lamp(0, [e.x - 1.6, e.y + 1.0, e.z - 0.2], 3, 0xffe2a0, 0.5);
        stage.look.near = 3.6;
        stage.look.focus = [2.4, 7, 0.8];
        flakes(w, { size: 0.03, box: [12, 8, 12], wind: [0.3, -0.7, 0.2] });
      },
    },
    {
      id: "S41a", len: 2.6, cue: [["snow_step", 0.05, 0.8], ["snow_step", 0.38, 0.8], ["snow_step", 0.72, 0.8], ["snow_step", 1.05, 0.8], ["snow_step", 1.4, 0.8], ["snow_step", 1.75, 0.8], ["snow_step", 2.1, 0.8], ["gun_down", 0.8, 0.8]],
      draw: (t, k) => {
        quiet();
        const low = on(k, 0.7, 1.3);
        w.foe("fire", over(blend(P.aimR!, P.stand!, low), { at: [-3.5, 0, 6.6], yaw: 160, head: [0, -44 * low, 0] }));
        w.foe("guard", over(blend(P.aimR!, P.stand!, low), { at: [4.5, 0, 6.8], yaw: 206, head: [0, 30 * low, 0] }));
        w.act(breathe(over(bow, { head: [8, 30, 0] }), t), "wide", { look: [0.6, -0.3] });
        const go = t * 3.1, z = 11.2 - go, x = 2.3 - go * 0.18;
        const r = sprint(k);
        w.person(w.ina, { ...r, at: [x, 0, z], yaw: 188, handR: { at: [-0.06, 1.42, 0.12], hint: [-1, -0.3, 0] }, handL: { at: [0.1, 0.92, 0.26] } }, { eyes: "open", mouth: "o", blush: 1 });
        stick(breadBag(w), w.ina.doll.bones.chest!, [0.05, -0.28, 0.2], [0.1, 0.4, 0], 0.95);
        for (let i = 0; i < 15; i++) {
          const a = i * 0.185, u = t - a;
          if (u > 0) for (const j of [0, 1, 2]) fx.puff([2.3 - a * 3.1 * 0.18 + (i % 2 ? 0.09 : -0.09) + (j - 1) * 0.07 * (1 + u), 0.03 + 0.16 * u - 0.2 * u * u, 11.1 - a * 3.1 + j * 0.05], 0.03 + 0.05 * Math.min(1, u * 5), i * 3 + j, u / 0.5);
        }
        w.cam(32, [-0.5, 1.0, 14.6], [0.1, 1.9, 0]);
        w.shade([0, 2, 4], 9);
        stage.look.near = 6;
        flakes(w, { wind: [0.5, -1.2, 0.2] });
      },
    },
    {
      id: "S41b", len: 0.8 + i10 + 0.35 + s5 + 0.4, say: [["I10", 0.8], ["S05", 0.8 + i10 + 0.35]],
      cue: [["breath_ina", 0.05, 0.8], ["hatch_open", 0.8 + i10 + 0.1, 0.9]],
      draw: (t, k) => {
        quiet();
        const s0 = 0.8 + i10 + 0.35, m = talk("I10", t - 0.8), op = on(k, s0 - 0.25, s0 + 0.3, "out"), pant = Math.max(0, 1 - k / 1.6);
        w.act(breathe(over(bow, { hatch: -118 * op, head: [20, 14, 0] }), t), "plain", { mouth: talk("S05", t - s0), look: [0.3, -0.7] });
        guest(k, { yaw: 200, spine: [6 * pant + 3 * pant * Math.sin(k * 11), 0, 0], head: [-18, 4, 0] }, { mouth: m > 0.45 ? "a" : m > 0.15 ? "o" : pant > 0.3 ? "o" : "line" });
        const h = hand(t, 0.01, 4);
        w.cam(35, [3.6 + h[0], 1.35 + h[1], 5.2], [0.2, 1.62, 0.8]);
        w.shade([0.2, 1.6, 1], 4);
        w.lamp(0, [1.9, 1.8, 3.2], 3, 0xffe0c0, 0.35);
        stage.look.near = 4.6;
        flakes(w, { wind: [0.5, -1.2, 0.2] });
      },
    },
    {
      id: "S41c", len: 0.35 + i11 + 0.3, say: [["I11", 0.35]],
      draw: (t, k) => {
        quiet();
        const m = talk("I11", t - 0.35), tilt = on(k, 0.25, 0.5, "back");
        w.act(over(bow, { hatch: -118 }), "plain");
        w.foe("fire", breathe(over(P.stand!, { at: [1.0, 0, 11.4], yaw: 186, head: [6, 0, 0] }), t));
        w.foe("guard", breathe(over(P.stand!, { at: [6.5, 0, 12.0], yaw: 200, head: [6, 0, 0] }), t + 1));
        guest(k, { head: [-14, -4, 13 * tilt], neck: [0, 0, 6 * tilt] }, { mouth: m > 0.45 ? "a" : m > 0.15 ? "i" : "line", brow: 0.5 * tilt });
        w.cam(29, [0.1, 1.02, 0.42], [spot[0], 1.22, spot[2]]);
        w.shade([spot[0], 1.1, spot[2]], 2.2);
        w.lamp(0, [0.1, 1.9, 1.1], 2.4, 0xffe0c0, 0.5);
        stage.look.near = 3;
        stage.look.focus = [1.5, 6, 0.9];
        flakes(w, { size: 0.03, box: [14, 8, 14], wind: [0.4, -0.9, 0.2] });
        hero.rig.mesh.visible = false;
      },
    },
    {
      id: "S41d", len: 0.45 + s6 + 0.25, say: [["S06", 0.45]], cue: [["servo_small", 0.05, 0.5]],
      draw: (t, k) => {
        quiet();
        const away = on(k, 0.1, 0.4);
        w.act(breathe(over(bow, { hatch: -118, head: [8, 8 - 30 * away, 0] }), t), "bored", { mouth: talk("S06", t - 0.45), look: [-0.55 * away, 0.05] });
        const e = eyesOf(w);
        w.cam(29, [e.x - 0.25, e.y - 0.35, e.z + 2.7], [e.x + 0.02, e.y - 0.12, e.z]);
        w.shade(e, 2);
        stage.look.near = 3.4;
        stage.look.focus = [2.4, 9, 0.9];
        flakes(w, { size: 0.04, box: [16, 10, 16], wind: [0.4, -0.9, 0.2] });
      },
    },
    {
      id: "S41e", len: 0.35 + i12 + 1.0, say: [["I12", 0.4]],
      draw: (t, k) => {
        quiet();
        const m = talk("I12", t - 0.4), glad = on(k, 0.4 + i12 + 0.05, 0.4 + i12 + 0.35);
        w.act(over(bow, { hatch: -118 }), "plain");
        w.foe("fire", breathe(over(P.stand!, { at: [1.0, 0, 11.4], yaw: 186, head: [6, 0, 0] }), t));
        w.foe("guard", breathe(over(P.stand!, { at: [6.5, 0, 12.0], yaw: 200, head: [6, 0, 0] }), t + 1));
        guest(k, { head: [-16 - 4 * glad, -2, 4 * glad] }, { eyes: glad > 0.5 ? "smile" : k > 0.2 ? "wide" : "open", mouth: m > 0.4 ? "a" : m > 0.15 ? "o" : glad > 0.4 ? "grin" : k > 0.2 ? "o" : "line", brow: 0.7 });
        w.cam(27, [0.1, 1.04, 0.42], [spot[0], 1.24, spot[2]]);
        w.shade([spot[0], 1.1, spot[2]], 2.2);
        w.lamp(0, [0.1, 1.9, 1.1], 2.4, 0xffe0c0, 0.5);
        stage.look.near = 3;
        stage.look.focus = [1.5, 6, 0.9];
        flakes(w, { size: 0.03, box: [14, 8, 14], wind: [0.4, -0.9, 0.2] });
        hero.rig.mesh.visible = false;
      },
    },
    {
      id: "S42a", len: 1.5, cue: [["hatch_close", 0.12, 1.2], ["lamp_on", 0.42, 1]],
      draw: (_, k) => {
        quiet();
        const sh = on(k, 0.02, 0.16, "in"), lit = k > 0.45 && !(k > 0.55 && k < 0.63) ? 1 : 0;
        w.act(over(bow, { hatch: -118 * (1 - sh) }), "plain");
        w.ride(w.ina, { ...I.sit, head: [-6, 0, 0] }, { eyes: "smile", mouth: "smile", blush: 1 }, lit);
        hero.glint(0.4);
        const c = belly(w), j = k > 0.14 ? jolt(k - 0.14, 0.02, 8, 9) : 0, n = new THREE.Vector3(0.12, 0, 1).transformDirection(hero.rig.bones.chest!.matrixWorld);
        w.cam(30, [c.x + n.x * 2.1 + 0.2, c.y + n.y * 2.1 + 0.16 + j, c.z + n.z * 2.1], [c.x, c.y + 0.03 + j, c.z]);
        w.shade(c, 1.8);
        stage.look.near = 3;
        flakes(w, { size: 0.03, box: [12, 8, 12], wind: [0.4, -0.9, 0.2] });
      },
    },
    {
      id: "S42b", len: 0.75 + n35 + 0.55, say: [["N35", 0.75]], cue: [["damper", 0.25, 1.1], ["needle", 0.3, 0.8]],
      draw: (_, k) => {
        winter(w, {}, { bgBlur: 7, focus: [1.4, 7, 1], near: 3 });
        w.arena.cheer(0, 0, 1);
        const load = on(k, 0.25, 0.7, "out"), bob = k > 0.25 ? jolt(k - 0.25, 1, 4.4, 3.0) : 0;
        w.act(over(P.crouch!, { at: [0, 0, 0], yaw: 30, hips: [0, -2.4 - 0.36 * load - 0.18 * bob, -1.0], hipsTurn: [12, 0, 0] }), "plain");
        w.warmth = 1;
        const o = dial(w, Math.max(0, Math.min(100, 58 * load + 8 * bob * load)), "kg");
        stick(o, hero.rig.bones.hipL!, [2.0, -1.9, 0.3], [0, Math.PI / 2, 0], 0.32);
        upright(o);
        const d = o.position.clone(), n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
        w.cam(31, [d.x + n.x * 1.2 + 0.3, d.y + 0.1, d.z + n.z * 1.2 + 0.35], [d.x - 0.02, d.y - 0.04, d.z + 0.06], -4);
        w.shade(d, 2);
        w.lamp(0, [d.x + 1.0, d.y + 0.6, d.z + 0.8], 2.2, 0xffc890, 0.5 * load);
        flakes(w, { size: 0.02, box: [9, 6, 9], wind: [0.4, -0.7, 0.2] });
      },
    },
    {
      id: "S42c", len: 1.9, cue: [["eye_on", 0.4, 1], ["servo", 0.8, 0.9]],
      draw: (_, k) => {
        quiet();
        const warm = on(k, 0.35, 0.8), up = on(k, 0.75, 1.5);
        w.act(over(blend(bow, over(P.stand!, { yaw: 10, head: [4, 0, 0] }), up), { at: [0, 0, 0] }), k < 0.4 ? "shut" : "plain", { bright: 0.6 + 0.5 * warm });
        w.ride(w.ina, { ...I.sit, head: [-4, 0, 0] }, { eyes: "open", mouth: "smile", blush: 1 }, 1);
        w.warmth = warm;
        const e = eyesOf(w);
        w.cam(33, [-0.9, 1.65 + 0.4 * up, 5.0], [0.02, lerp(2.0, 2.75, up), 0]);
        w.shade([0, 2, 0], 4);
        stage.look.near = 5;
        stage.look.focus = [4.2, 20, 0.9];
        flakes(w, { wind: [0.5, -1.2, 0.2] });
        beams(w, 0.08);
        void e;
      },
    },
  ];
};
void [keys, wave, wob, v, ease];
