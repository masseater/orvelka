import { describe, expect, it } from "vite-plus/test";
import { Fit } from "./fit.ts";

const QHD = 2560 * 1440;
interface Rig {
  gpu: number;
  base?: number;
  cpu?: number;
  driver?: number;
  cap?: number;
  strict?: boolean;
  seconds?: number;
  full?: number;
  timer?: boolean;
  load?: (ms: number) => number;
  noise?: () => number;
}
const play = (
  fit: Fit,
  {
    gpu,
    base = 0,
    cpu = 4,
    driver = 0,
    cap = 1000 / 60,
    strict = false,
    seconds = 20,
    full = QHD,
    timer = false,
    load = () => 1,
    noise = () => 1,
  }: Rig,
): number[] => {
  const out: number[] = [];
  const told: { at: number; ms: number }[] = [];
  fit.blind = !timer;
  for (let t = 0, back = 0; t < seconds * 1000;) {
    const s = fit.scale(full);
    if (out.at(-1) !== s) out.push(s);
    const ms = load(t) * (base + gpu * ((full * s * s) / QHD));
    back += Math.max(cpu, ms, driver * noise(), cap);
    const gap = Math.max(1, strict ? Math.ceil(back / cap - 0.001) : Math.round(back / cap)) * cap;
    back = strict ? 0 : back - gap;
    t += gap;
    if (fit.timed) told.push({ at: t + 40, ms });
    while (told[0] && told[0].at <= t) fit.paint(told.shift()!.ms);
    fit.feed(gap, cpu);
  }
  return out;
};
const rough = (seed: number): (() => number) => {
  let x = seed;
  const roll = (): number => (x = (x * 48271) % 2147483647) / 2147483647;
  return () =>
    Math.exp(0.35 * Math.sqrt(-2 * Math.log(roll())) * Math.cos(2 * Math.PI * roll()) - 0.06);
};

describe("描画の細かさのおまかせ", () => {
  it("間に合っていれば、100% のまま変えない", () => {
    expect(play(new Fit(0), { gpu: 12 })).toEqual([1]);
    expect(play(new Fit(0), { gpu: 6, cap: 1000 / 144 })).toEqual([1]);
  });
  it("描くのが間に合わなければ、間に合う所まで下げて止まる", () => {
    expect(play(new Fit(0), { gpu: 21 }).at(-1)).toBe(0.85);
    expect(play(new Fit(0), { gpu: 40 }).at(-1)).toBe(0.6);
    expect(play(new Fit(0), { gpu: 90 }).at(-1)).toBe(0.5);
  });
  it("画面の書き換えを待ってコマが丸ごと遅れる PC でも、間に合う所で止まり、次に開けばその1段上を試す", () => {
    const first = new Fit(0);
    expect(play(first, { gpu: 21, strict: true })).toEqual([1, 0.7]);
    expect(play(new Fit(first.kept), { gpu: 21, strict: true })).toEqual([0.85]);
    expect(play(new Fit(0), { gpu: 17.4, strict: true }).at(-1)).toBe(0.7);
  });
  it("1秒に数コマしか描けない PC でも下げる", () => {
    expect(play(new Fit(0), { gpu: 260, seconds: 30 }).at(-1)).toBe(0.5);
  });
  it("わずかに間に合わないだけでも、下げて60にする", () => {
    expect(play(new Fit(0), { gpu: 18 })).toEqual([1, 0.85]);
  });
  it("試合の始まりの演出(約5秒)のうちに決まる", () => {
    for (const gpu of [21, 30, 40, 60]) {
      const fit = new Fit(0);
      const steps = play(fit, { gpu, base: 2, seconds: 5 });
      expect(play(fit, { gpu, base: 2 })).toEqual([steps.at(-1)]);
    }
  });
  it("下げてからは、その試合のあいだ上げない", () => {
    for (const gpu of [18, 21, 26, 33, 47]) {
      const steps = play(new Fit(0), { gpu, seconds: 120 });
      expect(steps).toEqual(steps.toSorted((a, b) => b - a));
    }
  });
  it("計算が間に合わないだけなら下げない", () => {
    expect(play(new Fit(0), { gpu: 5, cpu: 25 })).toEqual([1]);
  });
  it("省電力などでコマ数そのものが抑えられていて、下げても変わらなければ、元に戻す", () => {
    expect(play(new Fit(0), { gpu: 10, cap: 1000 / 30, seconds: 60 })).toEqual([1, 0.7, 1]);
  });
  it("遅いのが画素のせいでなければ、100% に戻して、もう試さない", () => {
    for (const timer of [false, true])
      expect(play(new Fit(0), { gpu: 2, base: 28, timer, seconds: 60 })).toEqual([
        1,
        timer ? 0.6 : 0.7,
        1,
      ]);
  });
  it("コマの間隔が大きく揺れる PC でも、たまたま速かっただけの所で止まらない", () => {
    for (const timer of [false, true]) {
      const ends = Array.from({ length: 60 }, (_, k) =>
        play(new Fit(0), { gpu: 8, driver: 28, timer, noise: rough(k + 1), seconds: 60 }).at(-1),
      );
      expect(
        ends.filter((s) => s !== 1).length,
        timer ? "GPU の時間あり" : "GPU の時間なし",
      ).toBeLessThanOrEqual(1);
    }
  });
  it("GPU の時間が分かり、それが短ければ、間隔が遅くても試さない", () => {
    expect(play(new Fit(0), { gpu: 9, cap: 1000 / 30, timer: true, seconds: 60 })).toEqual([1]);
    expect(play(new Fit(0), { gpu: 9, driver: 30, timer: true, seconds: 60 })).toEqual([1]);
  });
  it("GPU の時間が分かれば、1度で合う所まで下げる", () => {
    expect(play(new Fit(0), { gpu: 17.4, strict: true, timer: true })).toEqual([1, 0.85]);
    expect(play(new Fit(0), { gpu: 26, timer: true })).toEqual([1, 0.7]);
    expect(play(new Fit(0), { gpu: 40, timer: true })).toEqual([1, 0.5]);
  });
  it("下げた直後に場面が重くなっても、効いていないと取り違えない", () => {
    for (const rise of [1.4, 1.5, 1.6, 1.8, 2]) {
      const steps = play(new Fit(0), { gpu: 24, seconds: 60, load: (t) => (t < 1600 ? 1 : rise) });
      expect(steps.at(-1), `${rise}倍`).toBeLessThan(0.85);
    }
  });
  it("たまに止まるだけでは下げない", () => {
    const fit = new Fit(0);
    for (let i = 0; i < 6000; i++) {
      fit.scale(QHD);
      fit.feed(i % 45 ? 1000 / 60 : i % 450 ? 110 : 9000, 4);
    }
    expect(fit.at).toBe(1);
  });
  it("次に開いたときは、前に決まった所の1段上から試し、だめならすぐ戻る", () => {
    const first = new Fit(0);
    play(first, { gpu: 40 });
    const again = new Fit(first.kept);
    expect(play(again, { gpu: 40 })).toEqual([0.7, 0.6]);
    expect(again.kept).toBe(first.kept);
    const faster = new Fit(first.kept);
    expect(play(faster, { gpu: 30 })).toEqual([0.7]);
    expect(faster.kept).toBeGreaterThan(first.kept);
  });
  it("開いただけで遊ばなければ、覚えた所を変えない", () => {
    expect(new Fit(1_300_000).kept).toBe(1_300_000);
    expect(new Fit(0).kept).toBe(0);
  });
  it("窓を小さくすれば、その分だけ細かく描く", () => {
    const fit = new Fit(0);
    play(fit, { gpu: 40 });
    expect(fit.scale(1280 * 720)).toBe(1);
    expect(fit.scale(QHD)).toBe(0.6);
  });
});
