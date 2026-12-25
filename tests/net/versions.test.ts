import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { codeFromHash, inviteLink, keysOf } from "../../src/net/code.ts";
import { ticketOfThisTab } from "../../src/net/mesh.ts";
import { Room } from "../../src/net/room.ts";
import { fibre } from "./match.ts";
import { Network } from "./network.ts";

const SENDER_CLOCKS_BYTES = 24;
const OWN_VERSION = 0xa1b2c3d4;
const hands = [{ machine: 3, burst: 1 as const }];

function pageBesideOneOfOtherVersion(openAfterMs: number) {
  const network = new Network(5, fibre);
  const notes: unknown[] = [];
  const beats: number[][] = [];
  const other = network.transport("other");
  other.listen({ connected: () => undefined, disconnected: () => undefined, receiveLossy: (_, bytes) => void beats.push([...bytes]), receiveReliable: (_, text) => void notes.push(JSON.parse(text)) });
  const room = new Room(network.transport("me"), { rev: OWN_VERSION, name: "ミナミ", hands, openAfterMs, leadTime: () => 1000, inputDelay: () => 2, now: () => network.now, wallClock: () => network.now, random: () => 0.5 });
  network.connect("me", "other");
  room.tick();
  network.run(500);
  return { network, other, notes, beats };
}

afterEach(() => void vi.unstubAllGlobals());

describe("ほかのバージョンのページも読む所は、形を変えない", () => {
  test("招待リンク", () => {
    expect(inviteLink("ABC234", "https://example.com/orvelka/?short#room=ZZZZZZ")).toBe("https://example.com/orvelka/?short#room=ABC234");
    expect(codeFromHash("#room=abc234")).toBe("ABC234");
  });

  test("番号から作る、待ち合わせの場所と合言葉", async () => {
    const { room, secret } = await keysOf("ABC234");
    expect([room.slice(0, 16), secret.slice(0, 16)]).toEqual(["940b502e2036a410", "0f0e1785ca38c471"]);
  });

  test("席の控え", () => {
    const saved = new Map([["orvelka.seat.v1", '{"code":"ABC234","key":"鍵","founder":true}']]);
    vi.stubGlobal("sessionStorage", { getItem: (key: string) => saved.get(key) ?? null });
    vi.stubGlobal("localStorage", null);
    expect(ticketOfThisTab()).toEqual({ code: "ABC234", key: "鍵", founder: true });
  });

  test("入りたいと伝える手紙", () => {
    const { notes } = pageBesideOneOfOtherVersion(Number.POSITIVE_INFINITY);
    expect(notes[0]).toEqual({ k: "hello", id: "me", hops: 0, rev: OWN_VERSION, name: "ミナミ", hands });
  });

  test("バージョンが違うと断る手紙", () => {
    const { network, other, notes } = pageBesideOneOfOtherVersion(0);
    other.sendReliable("me", JSON.stringify({ k: "hello", id: "other", hops: 0, rev: 1, name: "カワセミ", hands }));
    network.run(1000);
    expect(notes.at(-1)).toEqual({ k: "no", id: "other", hops: 0, why: { rev: OWN_VERSION } });
  });

  test("部屋に居る人が送り続ける合図の、バージョンと人数", () => {
    const { beats } = pageBesideOneOfOtherVersion(0);
    expect(beats[0]!.slice(SENDER_CLOCKS_BYTES, SENDER_CLOCKS_BYTES + 6)).toEqual([2, 0xa1, 0xb2, 0xc3, 0xd4, 1]);
  });
});
