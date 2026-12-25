import { NEUTRAL } from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Booth } from "../booth.ts";
import { $, Panel } from "../panel.ts";
import { ARMED, raw } from "./guns.ts";
import { SHEET } from "./knobs.ts";
import { studyOf } from "./measure.ts";
import { Range, SCENES } from "./range.ts";

const booth = await Booth.raise($("#view"));
const panel = new Panel({
  store: "orvelka-bullet",
  form: 1,
  sheet: SHEET,
  theatre: booth.theatre,
  names: MACHINES.map((m) => m.name),
  offered: ARMED,
  scenes: SCENES,
  first: { tab: "main", scene: "edge" },
  ranks: true,
  study: (_, target, now) => studyOf(target, (id) => SHEET.shown(id, now, target)),
  raw,
  play,
  board: () => void open(),
});
let range = new Range(panel.state.rider);

function play(scene: string): void {
  range.play(scene);
  if (scene !== "hand") booth.snap(range.world);
}

function tick(): void {
  const touched = booth.held.map(({ go }) => go).join("");
  const own = touched ? parse(touched)[0]! : booth.read();
  if (panel.state.scene !== "hand" && own !== NEUTRAL) panel.pick("hand");
  if (range.tick(own)) booth.snap(range.world);
  panel.meter(range.meter());
  booth.watch(range.world);
}

const open = (): Promise<void> => {
  const { rider, scene } = panel.state;
  return booth.enter([rider, rider], {
    world: () => (range = new Range(rider)).world,
    place: () => play(scene),
  });
};

panel.begin(() => booth.start(open(), tick));
