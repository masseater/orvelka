import { describe, expect, it } from "vite-plus/test";
import { refusingSide } from "./nat.ts";

const sdp = (...lines: string[]): string =>
  [
    "v=0",
    "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
    ...lines.map((l) => `a=candidate:${l}`),
    "a=ice-ufrag:ab12",
    "",
  ].join("\r\n");
const host = (base: string): string =>
  `${base} 1 udp 2113937151 5a1c.local 52000 typ host generation 0`;
const outside = (base: string, address: string): string =>
  `${base} 1 udp 1677729535 ${address} typ srflx raddr 0.0.0.0 rport 0 generation 0`;

const plain = sdp(host("1"), outside("2", "198.51.100.7 52000"));
const symmetric = sdp(
  host("1"),
  outside("2", "198.51.100.7 27972"),
  outside("2", "198.51.100.7 19383"),
);
const symmetricFirefox = sdp(
  "0 1 UDP 2122252543 5a1c.local 57123 typ host",
  "2 1 TCP 2105524479 5a1c.local 9 typ host tcptype active",
  "1 1 UDP 1686052863 198.51.100.7 39003 typ srflx raddr 0.0.0.0 rport 0",
  "1 1 UDP 1686050303 198.51.100.7 39004 typ srflx raddr 0.0.0.0 rport 0",
);
const noOutside = sdp(host("1"));

describe("直接つながらない原因の見立て", () => {
  it("相手ごとに出口の番号が変わる回線と、外から見た住所が分からない回線を、原因として名指しする", () => {
    for (const bad of [symmetric, symmetricFirefox, noOutside])
      expect([refusingSide(bad, plain), refusingSide(plain, bad)]).toEqual(["own", "far"]);
  });

  it("両方に当てはまるときは、自分の側を先に伝える", () => {
    expect(refusingSide(symmetric, noOutside)).toBe("own");
  });

  it("決め手がないときは、どちらとも言わない", () => {
    const wifiAndCable = sdp(
      host("1"),
      host("3"),
      outside("2", "198.51.100.7 52000"),
      outside("4", "198.51.100.7 53000"),
    );
    const firefox = sdp(
      "0 1 UDP 2122187007 5a1c.local 52000 typ host",
      "1 1 UDP 1685987327 198.51.100.7 52000 typ srflx raddr 0.0.0.0 rport 0",
    );
    expect([refusingSide(plain, plain), refusingSide(wifiAndCable, firefox)]).toEqual([null, null]);
  });
});
