import { EYES, Hero } from "./cast/hero.ts";
import { fonts } from "./fonts.ts";
import { hex, light } from "./shade.ts";
import { Arena } from "./sets/arena.ts";
import { HEAVENS, Sky } from "./sets/sky.ts";
import { LOOK, Stage } from "./stage.ts";

const q = new URLSearchParams(location.search);
const w = Number(q.get("w") ?? 960), h = Number(q.get("h") ?? 540), ss = Number(q.get("ss") ?? 1);
const stage = new Stage(document.querySelector("canvas")!, w, h, ss);
let hero: Hero, arena: Arena, sky: Sky;
async function main(): Promise<void> {
  await fonts();
  hero = await Hero.load();
  arena = new Arena(Number(q.get("crowd") ?? 1));
  sky = new Sky();
  stage.bg.add(sky.mesh, arena.group);
  stage.cel.add(hero.group);
}
const ready = main();
(window as unknown as Record<string, unknown>).film = {
  ready,
  draw: (i: number) => {
    const night = i >= 3;
    sky.set(night ? HEAVENS.snow! : HEAVENS.dusk!);
    light.uSun.value.set(...(night ? [0.45, 0.8, 0.35] : [-0.75, 0.3, -0.5]) as [number, number, number]).normalize();
    light.uKey.value.copy(hex(night ? 0xe6eeff : 0xffd9a8));
    light.uAmb.value.copy(hex(night ? 0x8a96d0 : 0xb89ac8));
    light.uSky.value.copy(hex(night ? 0x5a6aa8 : 0xb8a0d8));
    light.uGround.value.copy(hex(night ? 0x4a5488 : 0xc89a80));
    light.uFog.value.set(...hex(night ? 0x5a6894 : 0xf0b890).toArray(), 0.75);
    light.uFogRange.value.set(30, 190);
    light.uSnow.value = night ? 0.8 : 0;
    light.uSnowCel.value = night ? 0.4 : 0;
    arena.lamps(night ? 1 : 0.3);
    arena.cheer(1, 0.3);
    arena.show((g, W, H) => {
      g.fillStyle = "#101a2e";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#ffd24a";
      g.font = "300px Dela";
      g.textAlign = "center";
      g.fillText("第一試合", W / 2, H * 0.62);
    });
    hero.pose({ at: [0, 0, 0], yaw: 20, L: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.35 }, R: { a: [0, 0, 10], b: [-14, 0, 0], grip: 0.6 }, face: { wipeL: 8 } });
    hero.face({ ...EYES.plain!, wipeL: 8 });
    hero.cabin(1);
    stage.shadow.center.set(0, 2, 0);
    stage.shadow.radius = 24;
    stage.look = { ...LOOK, kuwa: 4, cast: night ? 0x5a68a8 : 0x8a6a96, para1: night ? [0x8fb0ff, 0.1] : [0xffb060, 0.22], paraDir: [-0.7, 0.7, -0.1, -0.1] };
    const V = [[14, 1.2, 20, 0, 5, 0, 40], [-3, 9, 46, 0, 8, -40, 45], [0, 30, 52, 0, 0, -10, 50], [10, 1.4, 16, 0, 6, -10, 45], [0, 34, 56, 0, 0, -10, 50], [4, 2, 12, 0, 4, 60, 40]][i]!;
    stage.camera.fov = V[6]!;
    stage.camera.aspect = w / h;
    stage.camera.position.set(V[0]!, V[1]!, V[2]!);
    stage.camera.lookAt(V[3]!, V[4]!, V[5]!);
    stage.camera.updateProjectionMatrix();
    sky.follow(stage.camera);
    stage.render();
  },
};
