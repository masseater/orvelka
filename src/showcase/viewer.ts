import { Keep, storeOf, unpack, type Store } from "#/host.ts";
import { MACHINES } from "#/tuning/index.ts";
import { clipsForMachine, type ClipItem } from "./clips.ts";
import type { CameraPreset } from "./orbit.ts";
import { StudioStage } from "./stage.ts";

interface Sight {
  clip: string;
  frame: number;
  eye: "orbit" | "game";
  yaw: number;
  pitch: number;
  distance: number;
  foe: boolean;
  shade: boolean;
  ground: boolean;
}
interface Point {
  title?: string;
  text: string;
  sight: Partial<Sight>;
  order: number;
  answer?: "fix" | "keep";
  own?: boolean;
}

const PAPER = { wall: 0xc9ced2, floor: 0x9aaccb };
const SPIN = 0.45;
const ANSWERS = [
  ["fix", "直す"],
  ["keep", "今のまま"],
] as const;

const $ = <T extends HTMLElement>(at: string): T => document.querySelector<T>(at)!;
const press = (b: HTMLElement, on: boolean): void => b.setAttribute("aria-pressed", String(on));
const slug = (clip: ClipItem): string => clip.id.replaceAll(".", "-");

unpack();
const asked =
  document.documentElement.dataset["machine"] ??
  new URLSearchParams(location.search).get("machine") ??
  "cutwater";
const machine = MACHINES.findIndex((m) => m.id === asked);
const clips = clipsForMachine(machine).toSorted((a, b) => rank(a) - rank(b));
const idle = clips.find((c) => c.id === "basic.idle")!;

let clip = idle;
let playing = true;
let spinning = true;
let foe = false;
let shade = false;
let ground = false;
let eye: Sight["eye"] = "orbit";
let settled = false;
let current = "";
let store: Store | null = null;

const time = $<HTMLInputElement>("#time");
const boot = $("#boot");
const stage = new StudioStage(
  $("#view"),
  (text) => (boot.textContent = text === null ? "" : "読み込み中"),
  ({ frame, total }) => {
    time.max = String(total);
    time.value = String(frame);
    $("#count").textContent = `${frame}/${total}`;
  },
  () => {},
  PAPER,
);

function rank(c: ClipItem): number {
  return ["基本動作", "武装・格闘", "演出"].indexOf(c.group);
}

const struck = (c: ClipItem): boolean => c.kind === "move" || c.kind === "strike";

function paint(): void {
  for (const b of document.querySelectorAll<HTMLElement>("#clips button")) {
    const on = b.dataset["clip"] === clip.id;
    b.setAttribute("aria-current", String(on));
  }
  press($("#play"), playing);
  $("#play").textContent = playing ? "止める" : "再生";
  press($("#spin"), spinning);
  press($("#foe"), foe);
  press($("#shade"), shade);
  press($("#ground"), ground);
  press($("#free"), eye === "orbit");
  press($("#game"), eye === "game");
  $<HTMLButtonElement>("#game").disabled = clip.kind === "show";
  for (const b of document.querySelectorAll<HTMLElement>("#points .go"))
    b.setAttribute("aria-current", String(b.dataset["point"] === current));
}

function look(): void {
  stage.look({ eye, alone: !foe, shaded: shade, spin: spinning ? SPIN : 0 });
  paint();
}

function run(on: boolean): void {
  playing = on;
  stage.setPlaying(on);
  paint();
}

async function show(to: Partial<Sight>): Promise<void> {
  const { orbit } = stage;
  const kept = settled ? { yaw: orbit.yaw, pitch: orbit.pitch, distance: orbit.distance } : {};
  const next = clips.find((c) => c.id === to.clip) ?? clip;
  if (next !== clip) foe = struck(next);
  clip = next;
  if (clip.kind === "show") eye = "orbit";
  eye = to.eye ?? eye;
  foe = to.foe ?? foe;
  shade = to.shade ?? shade;
  ground = to.ground ?? ground;
  if (to.frame !== undefined || to.yaw !== undefined) spinning = false;
  run(to.frame === undefined);
  look();
  await stage.loadMotion(machine, clip, ground ? 0 : -1, false);
  Object.assign(orbit, kept);
  for (const k of ["yaw", "pitch", "distance"] as const) orbit[k] = to[k] ?? orbit[k];
  settled = true;
  if (to.frame !== undefined) stage.seek(to.frame);
  orbit.apply();
  look();
}

function choose(to: ClipItem): void {
  current = "";
  history.replaceState(null, "", `#${slug(to)}`);
  void show({ clip: to.id });
}

function sight(): Sight {
  const { yaw, pitch, distance } = stage.orbit;
  return {
    clip: clip.id,
    frame: Number(time.value),
    eye,
    yaw: Number(yaw.toFixed(3)),
    pitch: Number(pitch.toFixed(3)),
    distance: Number(distance.toFixed(1)),
    foe,
    shade,
    ground,
  };
}

function button(text: string, act: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.onclick = act;
  return b;
}

function row(id: string, p: Point): HTMLLIElement {
  const li = document.createElement("li");
  const go = button("", () => {
    current = id;
    void show(p.sight);
  });
  go.className = "go";
  go.dataset["point"] = id;
  if (p.title) go.append(Object.assign(document.createElement("b"), { textContent: p.title }));
  go.append(Object.assign(document.createElement("span"), { textContent: p.text }));
  const picks = document.createElement("div");
  picks.setAttribute("role", "group");
  if (p.own)
    picks.append(button("消す", () => void store?.doc(`points/${id}`).delete().catch(refuse)));
  else
    picks.append(
      ...ANSWERS.map(([answer, name]) => {
        const b = button(
          name,
          () => void store?.doc(`points/${id}`).update({ answer }).catch(refuse),
        );
        press(b, p.answer === answer);
        return b;
      }),
    );
  li.append(go, picks);
  return li;
}

const refuse = (): void => void ($("#said").textContent = "保存できなかった。もう一度押す");

async function gather(): Promise<void> {
  store = await storeOf().catch(() => null);
  $("#add").hidden = !store;
  store?.collection("points").onSnapshot(({ docs }) => {
    const points = docs
      .map((d) => [d.id, d.data() as Point] as const)
      .toSorted(([, a], [, b]) => a.order - b.order);
    $("#points").replaceChildren(...points.map(([id, p]) => row(id, p)));
    paint();
  }, refuse);
}

for (const [i, c] of clips.entries()) {
  if (i && clips[i - 1]!.group !== c.group) $("#clips").append(document.createElement("hr"));
  const b = button(c.label, () => choose(c));
  b.dataset["clip"] = c.id;
  $("#clips").append(b);
}
$("#free").onclick = () => ((eye = "orbit"), look());
$("#game").onclick = () => ((eye = "game"), look());
$("#spin").onclick = () => ((spinning = !spinning), (eye = "orbit"), look());
$("#foe").onclick = () => ((foe = !foe), look());
$("#shade").onclick = () => ((shade = !shade), look());
$("#ground").onclick = () => void show({ ground: !ground });
for (const b of document.querySelectorAll<HTMLElement>("[data-cam]"))
  b.onclick = () => {
    [eye, spinning] = ["orbit", false];
    stage.setCameraPreset(b.dataset["cam"] as CameraPreset);
    look();
  };
$("#view").addEventListener("pointerdown", (e) => {
  if ((e.target as HTMLElement).closest("button")) return;
  [eye, spinning] = ["orbit", false];
  look();
});
$("#play").onclick = () => run(!playing);
const step = (by: number): void => {
  run(false);
  stage.nudge(by);
};
$("#back").onclick = () => step(-1);
$("#on").onclick = () => step(1);
time.oninput = () => {
  run(false);
  stage.seek(Number(time.value));
};
for (const b of document.querySelectorAll<HTMLElement>("[data-pace]"))
  b.onclick = () => {
    stage.setSpeed(Number(b.dataset["pace"]));
    for (const o of document.querySelectorAll<HTMLElement>("[data-pace]")) press(o, o === b);
  };
addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).closest("textarea, input, button")) return;
  if (e.code === "Space") run(!playing);
  else if (e.code === "ArrowLeft") step(-1);
  else if (e.code === "ArrowRight") step(1);
  else return;
  e.preventDefault();
});
const text = $<HTMLTextAreaElement>("#text");
$<HTMLFormElement>("#add").onsubmit = (e) => {
  e.preventDefault();
  if (!store || !text.value.trim()) return;
  const now = Date.now();
  const point: Point = { text: text.value.trim(), sight: sight(), order: now, own: true };
  store
    .doc(`points/p${now}`)
    .set(point)
    .then(() => {
      text.value = "";
      $("#said").textContent = "";
    }, refuse);
};

const keep = new Keep<Partial<Sight> & { draft?: string }>("orvelka-viewer", () => ({
  ...sight(),
  draft: text.value,
}));
const landed = (): ClipItem | undefined => clips.find((c) => slug(c) === location.hash.slice(1));
addEventListener("hashchange", () => {
  const to = landed();
  if (to && to !== clip) choose(to);
});
void gather();
if (await stage.init(machine))
  keep.boot((had) => {
    text.value = had?.draft ?? "";
    const { frame: _, draft: __, ...last } = had ?? {};
    void show({ ...last, clip: landed()?.id ?? last.clip ?? idle.id });
  });
else boot.textContent = "このブラウザでは3Dを表示できない";
