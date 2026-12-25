import { expect, test } from "vite-plus/test";
import { Reader, Writer } from "../../src/net/bytes.ts";
import { Link } from "../../src/net/link.ts";

const packet = (from: Link, now: number): Uint8Array => {
  const w = new Writer();
  from.write(w, now);
  return w.done();
};

test("追い越されて遅れて届いた小包は、古いものとして扱い、往復の時間の計算にも使わない", () => {
  const [a, b] = [new Link(), new Link()];
  const [early, late] = [packet(a, 1000), packet(a, 1016)];
  expect([b.read(new Reader(late), 1036), b.read(new Reader(early), 1090)]).toEqual([true, false]);
  expect(b.heardAt).toBe(1090);
  expect(a.read(new Reader(packet(b, 1100)), 1120)).toBe(true);
  expect(a.oneWay * 2).toBe(1120 - 1016 - (1100 - 1036));
});
