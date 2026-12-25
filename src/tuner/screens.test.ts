import { afterEach, describe, expect, test } from "vite-plus/test";
import { CAMERA } from "#/camera/index.ts";
import { NEUTRAL } from "#/sim/index.ts";
import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import { SCREENS, pick } from "./pick.ts";
import { pegOf, record } from "./record.ts";
import type { Screen } from "./screen.ts";
import type { Values } from "./sheet.ts";

const LONGEST = 1200;
const screens = await Promise.all(SCREENS.map(async (id) => [id, await pick(id)] as const));
const inPlay = (screen: Screen): string => JSON.stringify([MACHINES, SYSTEM, CAMERA, screen.raw()]);
const pushed = ({ sheet, offered }: Screen, end: "min" | "max"): Values => {
  const v = { ...sheet.live };
  for (const k of sheet.knobs)
    for (const t of k.own ? offered : [offered[0]!])
      if (!k.idle?.(t)) v[sheet.keyOf(k.id, t)] = k.from(k[end], t);
  return v;
};

describe.each(screens)("調整画面 %s", (_, screen) => {
  const { sheet, scenes, offered, first } = screen;
  afterEach(() => sheet.write(sheet.live));

  test("つまみをどう動かしても、既定へ戻せばゲームの値は元のまま", () => {
    const shipped = inPlay(screen);
    sheet.write(sheet.live);
    expect(inPlay(screen)).toBe(shipped);
    for (const end of ["min", "max"] as const) {
      sheet.write(pushed(screen, end));
      expect(inPlay(screen)).not.toBe(shipped);
    }
    sheet.write(sheet.live);
    expect(inPlay(screen)).toBe(shipped);
  });

  test.each(scenes.map((s) => [s.name, s] as const))(
    "「%s」は、終わると最初からまた始まる",
    (_name, { id, group = first.tab }) => {
      const player = screen.player(offered[0]!);
      player.play(id, group);
      const spot = (): string => JSON.stringify([player.me.x, player.me.z, player.at]);
      const start = spot();
      let f = 0;
      while (f < LONGEST && !player.tick(NEUTRAL)) f++;
      expect(f).toBeGreaterThan(30);
      expect(f).toBeLessThan(LONGEST);
      player.play(id, group);
      expect(spot()).toBe(start);
    },
  );
});

test("コマ数のつまみを時間軸で引くと、引いた分だけ棒が伸びる", async () => {
  const { sheet, player, offered } = await pick("bullet");
  const [target] = offered as [number];
  const k = sheet.knobOf("start");
  const film = (more: number): ReturnType<typeof record>["roll"] => {
    const v = sheet.shown(k.id, sheet.live, target) + more;
    sheet.write({ ...sheet.live, [sheet.keyOf(k.id, target)]: k.from(v, target) });
    return record(player(target), "edge", "main").roll;
  };
  const [still, moved] = [film(0), film(5)];
  sheet.write(sheet.live);
  expect(pegOf(k, 5, still, moved)).toMatchObject({ id: "start", kind: "wind", per: 1 });
});
