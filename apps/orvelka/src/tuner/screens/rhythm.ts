import { MACHINES } from "#/tuning/index.ts";
import { Bout } from "../rhythm/bout.ts";
import { SHEET, STRINGS, blocksIn, nameOf, rollOf } from "../rhythm/knobs.ts";
import { screen } from "../screen.ts";

const machineOf = (t: number): string => MACHINES[STRINGS[t]!.machine]!.name;

export default screen({
  title: "格闘のリズム",
  about:
    "溜め、当てたときに止まる長さ、余韻、次の一撃までの間を、時間軸の棒をつまんで変える。画面の機体が同じ格闘を繰り返し、全機の格闘を同じ縮尺で並べて比べられる。",
  form: 2,
  sheet: SHEET,
  names: STRINGS.map((c, t) => `${machineOf(t)} ${nameOf(c)}`),
  offered: STRINGS.map((_, t) => t),
  scenes: [{ id: "string", name: "繰り返す" }],
  player: (t) => new Bout(t),
  roll: rollOf,
  shelf: (t) => ({ group: machineOf(t), name: nameOf(STRINGS[t]!), blocks: () => blocksIn(t) }),
  sound: true,
});
