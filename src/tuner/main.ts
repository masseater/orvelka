import { NEUTRAL } from "#/sim/index.ts";
import { Booth } from "./booth.ts";
import { $ } from "./dom.ts";
import { Panel } from "./panel.ts";
import { SCREENS } from "./pick.ts";
import { HAND } from "./player.ts";
import { Reel } from "./reel.ts";
import type { Screen } from "./screen.ts";
import "./tuner.css";

function entitle(name: string): void {
  const titles = $<HTMLSelectElement>("#screen");
  for (const [id, { title }] of SCREENS) titles.add(new Option(title, id));
  titles.value = name;
  titles.onchange = () => (location.hash = titles.value);
  document.title = SCREENS.get(name)!.title;
}

async function raise(name: string, screen: Screen): Promise<void> {
  entitle(name);
  const booth = await Booth.raise($("#view"));
  const play = (scene: string): void => {
    booth.player?.play(scene, panel.state.tab);
    if (scene !== HAND) booth.snap();
  };
  const begin = (): void => play(panel.state.scene);
  const open = (): Promise<void> => booth.show(screen.player(panel.state.rider), begin);
  const panel = new Panel(name, screen, booth.theatre, {
    play,
    board: (target) => (booth.player?.suits(target) ? begin() : void open()),
  });
  const reel = new Reel($("#reel"), booth, !!screen.sound);
  panel.begin(() =>
    booth.start(open(), (player, own) => {
      if (panel.state.scene !== HAND && own !== NEUTRAL) panel.pick(HAND);
      if (player.tick(own)) booth.snap();
      if (player.noticed !== undefined) panel.notice(player.noticed);
      panel.follow(player.meter(), player.at, player.broken);
      booth.watch();
      reel.hear();
    }),
  );
}

function list(): void {
  const nav = document.createElement("nav");
  nav.append(
    ...[...SCREENS].map(([name, { title, about }]) => {
      const a = document.createElement("a");
      a.href = `#${name}`;
      const [head, text] = [document.createElement("b"), document.createElement("span")];
      head.textContent = title;
      text.textContent = about;
      a.append(head, text);
      return a;
    }),
  );
  document.body.replaceChildren(nav);
}

addEventListener("hashchange", () => location.reload());
const name = location.hash.slice(1);
const screen = SCREENS.get(name);
if (screen) await raise(name, screen);
else list();
