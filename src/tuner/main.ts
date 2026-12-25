import { NEUTRAL } from "#/sim/index.ts";
import { Booth } from "./booth.ts";
import { $ } from "./dom.ts";
import { Panel } from "./panel.ts";
import { SCREENS, pick } from "./pick.ts";
import { HAND } from "./player.ts";
import { Reel } from "./reel.ts";
import "./tuner.css";

declare const __SCREEN__: string;

async function raise(name: string): Promise<void> {
  const screen = await pick(name);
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

async function list(): Promise<void> {
  document.title = "調整画面";
  const all = await Promise.all(SCREENS.map(async (name) => ({ name, ...(await pick(name)) })));
  const nav = document.createElement("nav");
  nav.append(
    ...all.map(({ name, title, about }) => {
      const a = document.createElement("a");
      a.href = `?${name}`;
      const [head, text] = [document.createElement("b"), document.createElement("span")];
      head.textContent = title;
      text.textContent = about;
      a.append(head, text);
      return a;
    }),
  );
  document.body.replaceChildren(nav);
}

const name = __SCREEN__ || location.search.slice(1);
await (SCREENS.includes(name) ? raise(name) : list());
