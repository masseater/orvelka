import { bustOf, faceOf, tintOf, viewOf } from "#/faces/index.ts";
import { ROSTER } from "#/mech/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";

const PANEL = "#0c0d12";
const LOOKS = `
  html, body { background: ${PANEL}; }
  section { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 4px; }
  .bust { width: 200px; height: 150px; }
  .whole { height: 350px; margin: 0 6px 6px 0; }
  .view { width: 250px; }
`;

export async function faces(): Promise<void> {
  const machines = MACHINES.map((_, i) => i);
  const busts = (order: readonly number[]): string =>
    order
      .map((i) => `<img class="bust" src="${bustOf(i)}" style="background:${tintOf(i)}">`)
      .join("");
  const wholes = machines.map((i) => `<img class="whole" src="${faceOf(i)}">`).join("");
  const views = STAGES.map((_, i) => `<img class="view" src="${viewOf(i)}">`).join("");
  document.head.append(Object.assign(document.createElement("style"), { textContent: LOOKS }));
  document.body.innerHTML = [busts(machines), busts(ROSTER), wholes, views]
    .map((row) => `<section>${row}</section>`)
    .join("");
  await Promise.all([...document.images].map((image) => image.decode()));
}
