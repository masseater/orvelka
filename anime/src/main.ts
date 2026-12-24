import { Film } from "./film.ts";
import { part1 } from "./shots/part1.ts";
import { part2 } from "./shots/part2.ts";
import { part3 } from "./shots/part3.ts";
import { part4 } from "./shots/part4.ts";
import { part5 } from "./shots/part5.ts";
import { part6 } from "./shots/part6.ts";
import { part7 } from "./shots/part7.ts";
import { part8 } from "./shots/part8.ts";
import { part9 } from "./shots/part9.ts";
import { World } from "./world.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 1920), h = Number(q.get("h") ?? 1080), ss = Number(q.get("ss") ?? 1);
const world = new World(document.querySelector("canvas")!, w, h, ss, Number(q.get("crowd") ?? 1));
let film: Film;
const ready = world.load().then(() => {
  film = new Film(world, [part1, part2, part3, part4, part5, part6, part7, part8, part9]);
  Object.assign(window, { score: film.score() });
});
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => film.draw(i),
  cuts: () => film.cuts.map((c) => ({ id: c.cut.id, from: c.from, frames: c.frames })),
  total: () => film.total,
  score: () => film.score(),
};
