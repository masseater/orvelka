import { FPS } from "#/film/index.ts";
import { STAGES, machineIndex } from "#/tuning/index.ts";
import { hold, type Bout, type Crew } from "./bout.ts";
import { raise } from "./chapter.ts";
import { campOf, costOf, opensCost, showcaseOf } from "./showcase.ts";

export class Debut {
  private readonly bout: Bout;
  private clock = 0;

  private constructor(bout: Bout) {
    this.bout = bout;
  }

  static async open(crew: Crew, id: string): Promise<Debut> {
    const { stage } = showcaseOf(id);
    const camp = campOf(id);
    const machine = { machine: machineIndex(id), burst: 0 as const };
    const bout = await hold(crew, {
      setup: {
        stage: STAGES.findIndex((s) => s.id === stage),
        slots: [machine, null, machine, null],
        seed: 1,
      },
      humans: [{ slot: 2 * camp, devices: [] }],
      levels: [],
      mode: "battle",
      opening: "solo",
    });
    if (opensCost(id)) raise(bout.match, 2 * camp, String(costOf(id)));
    bout.listen();
    return new Debut(bout);
  }

  tick(mute: boolean): void {
    this.bout.match.frame((++this.clock * 1000) / FPS, mute);
  }

  paint(pen: CanvasRenderingContext2D, wide: number, tall: number): void {
    const { domElement } = this.bout.match.view.viewers[0]!.target!;
    pen.drawImage(domElement as HTMLCanvasElement, 0, 0, wide, tall);
  }

  close(): void {
    this.bout.leave();
  }
}
