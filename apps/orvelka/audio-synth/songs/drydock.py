import numpy as np

from score import Song, line

song = Song(128)
MINOR = [11, 1, 2, 4, 6, 7, 9]

R1 = "B15!s3 B1m1 B1m1 B1m1 r2 B1m1 B1m1 D25s2 B1m2 E25s2"
R2 = "B15!s3 B1m1 B1m1 B1m1 r2 F25s2 E25s2 D25s2 C#25s2"
R4 = "B15!s3 B1m1 B1m1 B1m1 G15s4 A15s2 A15s2 B1m1 B1m1"
R8 = "B15!s3 B1m1 B1m1 B1m1 r2 D25s2 E25s2 F25s2 F#25s2"
stomp = lambda n: f"{n}5!s3 {n}m1 {n}m1 {n}m1 r2 {n}m1 {n}m1 {n}5s2 {n}m2 {n}5s2"
haul = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s4 {n}m1 {n}m1 {n}m2"
hang = lambda n: f"{n}5!s8 {n}5s6 {n}m1 {n}m1"
roll = lambda n: f"{n}5!s2 {n}m1 {n}m1 {n}m1 {n}m1 {n}m2 {n}5s2 {n}m1 {n}m1 {n}m1 {n}m1 {n}m2"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("march", 12, 8), ("climb", 20, 4), ("chorus", 24, 16), ("yard", 40, 8), ("solo", 48, 8), ("hush", 56, 4), ("back", 60, 3)]
LOOP = (6, 62)
HOT = (24, 40)
END = 63
LOUD = -11.0

GUITAR = {
    0: ["r16", "B15!s4 r12", "r16", "B15!s4 r4 G15!s4 A15!s4"],
    4: [R1, R2, R1, R4, R1, R2, R1, R8],
    12: [stomp("B1"), stomp("B1"), stomp("G1"), stomp("A1"), stomp("B1"), stomp("B1"), stomp("G1"), stomp("F#1")],
    20: [roll("E2"), roll("F#2"), roll("G2"), "A25!s4 A2m1 A2m1 A2m2 A25!s2 r6"],
    24: [haul("B1"), haul("G1"), haul("D2"), haul("A1"), haul("B1"), haul("G1"), haul("E2"), hang("F#1"), haul("B1"), haul("G1"), haul("D2"), haul("A1"), haul("G1"), haul("A1"), hang("B1"), "B15!s6 B1m1 B1m1 A15s4 F#15s4"],
    40: ["B1s3 r13", "B1s3 r5 D2s3 r5", "B1s3 r13", "B1s3 r5 A1s4 A#1s4", "B1m1 B1m1 r2 B1m1 B1m1 r2 B1m1 B1m1 r2 B1m1 B1m1 r2", "B1m1 B1m1 r2 B1m1 B1m1 r2 D2m1 D2m1 r2 D2m1 D2m1 r2", "B1m1 B1m1 B1m2 B1m1 B1m1 B1m2 B1m1 B1m1 B1m2 B1m1 B1m1 B1m2", "E25!s2 r2 E25!s2 r2 F#25!s2 r2 F#25!s4"],
    48: [roll("B1"), roll("B1"), roll("A1"), roll("A1"), roll("G1"), roll("G1"), roll("F#1"), "F#15!s4 F#1m1 F#1m1 F#1m2 F#15s8"],
    56: [hang("G1"), hang("A1"), hang("B1"), "B15!s4 r4 G15!s4 A15!s4"],
    60: [R1, R2, R1],
}
pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    24: [pulse(n) for n in ("B1", "G1", "D2", "A1", "B1", "G1", "E1", "F#1", "B1", "G1", "D2", "A1", "G1", "A1", "B1")] + ["B1s2 B1s2 B1s2 B1s2 A1s2 A1s2 F#1s2 F#1s2"],
    40: ["B1s14 r2", "B1s8 D2s6 r2", "B1s14 r2", "B1s8 A1s4 A#1s4"],
}

BRAKE = {b: ([(4, 0.7), (12, 0.9), (15, 0.35)] if b % 2 == 0 else [(4, 0.7), (7, 0.35), (12, 0.9)]) for b in list(range(4, 20)) + list(range(60, 63))}
ANVIL = {b: ([(4, 0.75), (12, 0.9)] if b % 4 != 3 else [(4, 0.75), (12, 0.8), (14, 0.9)]) for b in range(24, 40)}
ANVIL.update({0: [(0, 0.9), (4, 0.4), (8, 0.7), (12, 0.4)], 1: [(0, 0.9), (4, 0.4), (8, 0.7), (11, 0.35), (12, 0.5)], 2: [(0, 0.9), (4, 0.4), (8, 0.7), (12, 0.4)], 3: [(0, 0.9), (4, 0.5), (8, 0.8), (12, 0.9)]})
for b in range(40, 48):
    ANVIL[b] = [(4, 0.8), (12, 0.8)] if b < 44 else [(2, 0.5), (4, 0.9), (10, 0.5), (12, 0.9)]
CHAIN = {b: (0, 8) for b in range(40, 47)}
CHAIN.update({0: (0,), 2: (0,), 47: (0, 4, 8, 12), 56: (0,), 57: (0,), 58: (0,)})
SWELL = [4, 24, 48, 60]
BOOM = [1, 3, 24, 32, 40, 42, 56, 58]
BELL = [0, 2, 56]
TIMP = [(b, s, 47, v) for b in range(40, 44) for s, v in ((0, 0.6), (3, 0.35), (8, 0.55))] + [(47, 0, 40, 0.7), (47, 4, 40, 0.7), (47, 8, 42, 0.8), (47, 12, 42, 0.8), (23, 0, 45, 0.6), (23, 8, 45, 0.8)]

MARCH = "B3!:6 C#4h:2 D4:4 B3:4 | F#4!:10 E4h:2 D4:4 | D4!:6 E4h:2 D4:4 B3:4 | C#4:12 A3:4 | B3!:6 C#4h:2 D4:4 F#4:4 | A4!:6 F#4h:2 F#4:8 | G4!:6 A4h:2 E4:4 D4:4 | C#4:8 F#3:4 A#3:4"
HAUL = "B3@o:4 D4@o:4 F#4!@e:8 | G4@e:6 A4h@e:2 G4h@o:4 D4h@o:4 | F#4!@o:6 E4h@o:2 D4h@o:8 | E4@o:6 C#4h@o:2 A3h@o:8 | B3@o:4 D4@o:4 F#4!@e:8 | G4@a:6 A4h@a:2 G4h@a:8 | G4!@a:4 F#4h@a:4 E4h@a:8 | F#4@o:8 C#4h@o:4 F#4!@o:4 | B3@o:4 D4@o:4 F#4!@e:8 | G4@e:6 A4h@e:2 G4h@o:4 D4h@o:4 | F#4!@o:6 E4h@o:2 D4h@o:4 F#4h@o:4 | A4!@a:8 E4h@a:8 | G4!@a:8 D4h@a:8 | A4!@a:8 E4h@a:4 C#4h@a:4 | D4!@o:8 F#4h@o:8 | B3!@o:14 -:2"
HORN = "B3!:4 D4:4 F#4!:8 | G4:6 A4:2 G4:4 D4:4 | F#4!:6 E4:2 D4:8 | E4:6 C#4:2 A3:8 | B3!:4 D4:4 F#4!:8 | G4:6 A4:2 G4:8 | G4!:4 F#4:4 E4:8 | F#4:8 C#4:4 F#4:4 | B3!:4 D4:4 F#4!:8 | G4:6 A4:2 G4:4 D4:4 | F#4!:6 E4:2 D4:4 F#4:4 | A4!:8 E4:8 | G4!:8 D4:8 | A4!:8 E4:4 C#4:4 | D4!:8 F#4:8 | B3!:14 -:2"
ROOT = "B2!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | B2!:14 -:2 | G2!:14 -:2 | E3!:14 -:2 | F#2!:14 -:2 | B2!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | G2!:14 -:2 | A2!:14 -:2 | B2!:14 -:2 | B2!:8 A2!:4 F#2!:4"
FIFTH = "F#3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | F#3!:14 -:2 | D3!:14 -:2 | B3!:14 -:2 | C#3!:14 -:2 | F#3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | F#3!:14 -:2 | F#3!:8 E3!:4 C#3!:4"
YARD = "B1!:6 D2:2 C#2:8 | B1!:6 D2:2 E2:4 D2:4 | B1!:6 D2:2 C#2:8 | B1!:8 A1:4 A#1:4 | B1!:6 D2:2 C#2:8 | B1!:6 D2:2 E2:4 F#2:4 | B1!:4 D2:4 E2:4 F2:4 | E2!':4 E2!':4 F#2!':4 F#2!':4"
CLIMB = "E3@o:16 | F#3h@o:16 | G3@o:8 B3h@o:8 | C#4!@a:8 -:8"
SHOUT = {23: [(8, "E4", "i", 3), (12, "A3", "o", 3)], 1: [(0, "B3", "o", 4)], 3: [(0, "B3", "o", 4), (8, "B3", "e", 3), (12, "D4", "o", 3)]}
SHOUT[43] = [(8, "D4", "e", 3), (12, "B3", "o", 3)]
SHOUT[47] = [(0, "E4", "e", 2), (4, "E4", "e", 2), (8, "F#4", "o", 2), (12, "F#4", "o", 4)]
for b in (27, 35):
    SHOUT[b] = [(8, "A3", "o", 2), (12, "A3", "o", 3)]
SOLO = "B4^2!:6 D5:2 B4h:2 A4:2 F#4:4 | E4:2 F#4h:2 A4:2 B4h:2 D5^2~:8 | E5:6 C#5h:2 A4:2 B4h:2 C#5:4 | E5^2~!:12 F#5:4 | G5!:2 F#5h:2 D5:2 B4:2 G5:2 F#5h:2 D5:2 B4:2 | D5:1 E5h:1 F#5h:1 G5h:1 A5^2~:12 | F#5:1 E5h:1 C#5:1 A#4:1 F#5:1 E5h:1 C#5:1 A#4:1 C#5:2 E5h:2 F#5:2 A#5h:2 | B5^2~!:14 -:2"
ANSWER = "-:16 | -:8 B4:2 D5h:2 E5:2 G5h:2 | F#5~:12 -:4 | -:8 A4:2 C#5h:2 E5:2 A5h:2 | F#5~:12 -:4 | -:8 B5:4 A5h:4 | G5:4 B5h:4 G5:4 E5h:4 | F#5^2~:12 -:4 | F#5!:4 E5h:4 D5:8 | B4:4 D5h:4 G5~:8 | A5:4 F#5h:4 D5:8 | E5:4 C#5h:4 A4:8 | B4:4 D5h:4 G5:8 | A5:4 E5h:4 C#5:8 | D5:4 F#5h:4 B5~:8 | B5v:12 -:4"
HIGH = "F#5:8 B5h:8 | G5:16 | F#5:8 A5h:8 | E5:8 C#5h:8 | F#5:8 B5h:8 | B5:16 | B5:8 G5h:8 | F#5:8 A#5h:8 | B5:16 | D6:8 B5h:8 | A5:16 | C#6:8 A5h:8 | D6:16 | C#6:8 E6h:8 | D6:8 F#6h:8 | B5:16"
RUN = lambda a: " ".join(f"{n}':2" for n in a.split())
SPIN = " | ".join(RUN(b) for b in ["B3 F#3 B3 D4 B3 F#3 B3 D4", "B3 G3 B3 D4 B3 G3 B3 D4", "A3 F#3 A3 D4 A3 F#3 A3 D4", "A3 E3 A3 C#4 A3 E3 A3 C#4", "B3 F#3 B3 D4 B3 F#3 B3 D4", "B3 G3 B3 D4 B3 G3 B3 D4", "B3 G3 B3 E4 B3 G3 B3 E4", "A#3 F#3 A#3 C#4 A#3 F#3 A#3 C#4", "B3 F#3 B3 D4 B3 F#3 B3 D4", "B3 G3 B3 D4 B3 G3 B3 D4", "A3 F#3 A3 D4 A3 F#3 A3 D4", "A3 E3 A3 C#4 A3 E3 A3 C#4", "B3 G3 B3 D4 B3 G3 B3 D4", "A3 E3 A3 C#4 A3 E3 A3 C#4", "B3 F#3 B3 D4 B3 F#3 B3 D4", "B3 F#3 B3 D4 B3 A3 F#3 E3"])
STAIR = "G4!:6 A4h:2 B4:4 E5h:4 | A4!:6 B4h:2 C#5:4 F#5h:4 | B4!:6 A4h:2 B4:4 G5h:4 | E5!:4 A5h:4 -:8"
LONE = "F#5!:12 E5h:4 | D5:8 B4h:8 | F#5!:12 G5h:4 | E5:8 C#5h:4 A#4h:4 | B5!:12 A5h:4 | F#5:8 D5h:4 E5h:4 | G5:4 F#5h:4 E5:4 D5h:4 | E5!':4 E5!':4 F#5!':4 F#5!':4"
stamp = lambda n: f"{n}!':3 {n}':3 -:2 {n}':2 {n}!':2 {n}':2 {n}!':2"
pull = lambda n: f"{n}!':6 {n}':2 {n}!':4 {n}':2 {n}':2"
CHOP = ["B3!':3 B3':3 -:2 B3':2 D4!':2 B3':2 E4!':2", "B3!':3 B3':3 -:2 F4!':2 E4!':2 D4!':2 C#4!':2", "B3!':3 B3':3 -:2 B3':2 D4!':2 B3':2 E4!':2"]
RIFF = " | ".join(CHOP + ["B3!':3 B3':3 G3!':4 A3!':2 A3!':2 B3':2"] + CHOP + ["B3!':3 B3':3 -:2 D4!':2 E4!':2 F4!':2 F#4!':2"])
TREAD = " | ".join(stamp(n) for n in ("B3", "B3", "G3", "A3", "B3", "B3", "G3", "F#3"))
BEAT = " | ".join([pull(n) for n in ("B3", "G3", "D4", "A3", "B3", "G3", "E4")] + ["F#3!':8 F#3!':8"] + [pull(n) for n in ("B3", "G3", "D4", "A3", "G3", "A3")] + ["B3!':8 B3!':8", "B3!':6 B3':2 A3!':4 F#3!':4"])
RISE = "B4:16 | C#5:16 | D5:16 | E5!:8 -:8"
SURGE = "B4!:12 D5h:4 | F#5:8 F5:2 E5h:2 D5h:2 C#5h:2 | B4!:10 D5:4 E5h:2 | F#5!:8 D5:2 E5h:2 F5h:2 F#5h:2"
LAMENT = "B4:12 D5h:4 | C#5:12 E5h:4 | D5:8 F#5h:8 | F#5:4 -:12"
HUM = "D4@u:16 | E4h@u:16 | F#4h@u:12 E4h@u:4 | D4h@o:8 -:8"

DRUMS = {
    0: [dict(p="....x.......x...", K="X..............."), dict(K="X..............." , p="....x.......x..."), dict(K="X...............", p="....x.......x..."), dict(K="X.......X...X...", S="....mmxxX...XXXX", N="X...............")],
    4: [dict(K="X..xxx....X.X...", S="....X.......X...", H="X...X...X...X...", A="X..............."), dict(K="X..xxx..X.X...X.", S="....X.......X...", H="X...X...X...X..."), dict(K="X..xxx....X.X...", S="....X..g....X..g", H="X...X...X...X..."), dict(K="X..xxx..X...X.xx", S="....X.......X...", H="X...X...O...X..."), dict(K="X..xxx....X.X...", S="....X.......X...", H="X...X...X...X...", B="X..............."), dict(K="X..xxx..X.X...X.", S="....X..g....X...", H="X...X...X...X..."), dict(K="X..xxx....X.X...", S="....X.......X..g", H="X...X...X...X..."), dict(K="X..xxx..X.x.X.x.", S="....X...m.x.X.XX", H="X...X...........", **{"3": "..........x.....", "4": "..............x."})],
    12: [dict(K="X..xxx..xx..x.x.", S="....X.......X...", N="X...X...X...X...", A="X..............."), dict(K="X..xxx..xx..x.x.", S="....X.......X..g", N="X...X...X...X..."), dict(K="X..xxx..xx..x.x.", S="....X.......X...", N="X...X...X...X..."), dict(K="X..xxx..xx..x.xx", S="....X..g....X...", N="X...X...X...X..."), dict(K="X..xxx..xx..x.x.", S="....X.......X...", N="X...X...X...X...", B="X..............."), dict(K="X..xxx..xx..x.x.", S="....X.......X..g", N="X...X...X...X..."), dict(K="X..xxx..xx..x.x.", S="....X.......X...", N="X...X...X...X..."), dict(K="X..xxx..X...X...", S="....X...xx.xX.XX", N="X...X...........", **{"2": "..........x....."})],
    20: [dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O...", A="X..............."), dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O..."), dict(K="XxxxXxxxXxxxXxxx", S="x.x.x.x.x.x.x.x.", B="X.......X......."), dict(K="X...x...X.......", S="XxxxXxxxX.......", N="........X.......")],
    24: [],
    40: [dict(K="X.......X.......", **{"4": "X..x..x.X..x..x.", "3": "..............x."}), dict(K="X.......X.......", **{"4": "X..x..x.X..x..x.", "3": "............x.x."}), dict(K="X.......X.......", **{"4": "X..x..x.X..x..x.", "3": "..............x."}), dict(K="X.......X.......", **{"4": "X..x..x.X..x..x.", "3": "..........xxx.x."}), dict(K="X...x...X...x...", **{"4": "X..xX.x.X..xX.x.", "3": "......xx......xx"}, S="....X.......X..."), dict(K="X...x...X...x...", **{"4": "X..xX.x.X..xX.x.", "3": "......xx......xx"}, S="....X.......X..."), dict(K="X...X...X...X...", **{"4": "XxxxXxxxXxxxXxxx"}, S="....X...x...X.xx"), dict(K="X...X...X...X...", S="X...X...X...XXXX", A="X...X...X...X...")],
    48: [],
    56: [dict(K="X.........x.....", S="........X.......", r="x...x...x...x...", A="X..............."), dict(K="X.........x.....", S="........X.......", r="x...x...x...x..."), dict(K="X.........x...x.", S="........X.......", r="x...x...x...x...", B="X..............."), dict(K="X.......X...X...", S="....mmxxX...XXXX", N="X...............")],
}
for i in range(16):
    row = dict(K="X..xx.x.X..xx.xx" if i % 2 else "X..xx.x.X.x.x.x.", S="....X.......X...", H="O...O...O...O...")
    if i % 4 == 0:
        row["A" if i % 8 == 0 else "B"] = "X..............."
    if i % 8 == 3:
        row["S"] = "....X.......X.mx"
    if i in (7, 15):
        row.update(S="....X...xx.xX.XX", H="O...O...........", K="X..xx.x.X...X...", **{"1": "..........x.....", "3": ".............x.."})
    DRUMS[24].append(row)
for i in range(8):
    row = dict(K="X.xxxxx.X.xxxxx.", S="....X.......X...", r="X.x.X.x.X.x.X.x.")
    if i % 4 == 0:
        row["A"] = "X..............."
    if i == 7:
        row.update(K="X...X...X...X...", S="....X...xxxxXXXX", r="X.x.X.x.........", B="........X.......")
    DRUMS[48].append(row)
DRUMS[60] = DRUMS[4][:3]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "drydock"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song), 28), T, name))
    out["lead"] = st.solo(part(ANSWER, 24), T, name + "-a", -0.12, song)
    out["front"] = st.front([(part(SURGE, 8), dict(strings=-17.5, brass=-20.0)), (part(LAMENT, 56), dict(strings=-19.0)), (part(MARCH, 12, shift=12), dict(fiddle=-16.5, strings=-19.0)), (part(SOLO, 48), dict(fiddle=-17.0, strings=-19.0, brass=-21.0)), (part(STAIR, 20), dict(fiddle=-17.5, strings=-18.5, brass=-20.5)), (part(LONE, 40), dict(fiddle=-18.0, strings=-20.0)), (part(RIFF, 4) + part(" | ".join(CHOP), 60), dict(cellos=-18.0, bones=-20.0)), (part(TREAD, 12), dict(cellos=-19.0)), (part(BEAT, 24), dict(cellos=-18.0, bones=-20.0))], T, name)
    haul = part(HAUL, 24)
    out["choir"] = st.crew(haul + part(CLIMB, 20), T, name, lift=[e for e in haul if e["at"] > song.at(31.9)])
    out["hum"] = st.crew(part(HUM, 56), T, name + "-hum", "straight")
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["shout"] = st.yell(shouts, T, name)
    out["brass"] = st.brass([("horn", part(HORN, 24), 3, 0.97, -0.3), ("tbn", part(ROOT, 24), 2, 0.97, 0.3), ("tbn", part(FIFTH, 24), 2, 0.95, 0.1), ("tba", part(ROOT, 24) + part(YARD, 40, shift=12), 2, 0.97, 0.1), ("tbn", part(YARD, 40, shift=12), 2, 0.95, 0.35)], T, name)
    out["strings"] = st.strings([("vln", part(HIGH, 24), 2, 0.95, -0.45), ("vc", part(SPIN, 24), 3, 0.95, 0.4), ("vlntrem", part(RISE, 20), 2, 0.95, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.95, 0.4)], T, name)
    out["iron"] = st.iron(song, T, chain=CHAIN, swell=SWELL, boom=BOOM, bell=BELL, anvil=ANVIL, brake=BRAKE, timpani=TIMP, key=name)
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    out["drums"] = st.kitchen(hits, T, name)
    return out


LEVEL = dict(guitars=-20.7, bass=-17.2, lead=-15.3, choir=-24.0, hum=-24.0, shout=-20.9, brass=-13.8, strings=-17.5, iron=-21.4, drums=-15.0)
RIDE = dict(guitars=[(0, 4, 4.0), (4, 12, 0.7), (12, 20, -1.7), (20, 24, -1.5), (24, 40, -0.7), (40, 48, 1.5), (48, 56, -3.5), (56, 60, -1.0), (60, 72, 0.7)], bass=[(4, 12, 4.0), (12, 20, 2.0), (20, 24, 4.0), (40, 48, -2.0), (48, 56, 2.0), (56, 60, 3.0), (60, 72, 4.0)], choir=[(24, 40, -3.0)], hum=[(56, 60, -3.0)], brass=[(24, 40, 3.0), (40, 48, 4.0)], strings=[(20, 24, -2.0), (24, 40, 3.0)], iron=[(0, 4, -2.0), (20, 24, -6.0), (24, 40, 1.0), (40, 48, -1.0)], drums=[(0, 4, 2.0), (4, 12, -1.3), (12, 20, -1.6), (20, 24, -2.3), (24, 40, 2.5), (40, 48, -2.5), (48, 60, -1.0), (60, 72, -1.3)])
SHAPE = [(4, 12, 0.8), (12, 20, -0.7), (56, 60, -1.5), (60, 72, 0.8)]
