import numpy as np

from score import Song, line

song = Song(136)

wide = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s6 {n}m1 {n}m1"
push = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s4 {n}5s2 {n}m1 {n}m1"
tramp = lambda n, m: f"{n}5!s2 r2 {n}m1 {n}m1 {n}m2 r2 {m}5s2 {n}m2 r2"
eighths = lambda n: " ".join([f"{n}m2"] * 8)
R1 = "D25!s3 D25s3 D2m1 D2m1 D25s3 F25s3 D2m1 D2m1"
R2 = "D25!s3 D25s3 D2m1 D2m1 C35s3 A25s3 D2m1 D2m1"
R3 = "A#15!s3 A#15s3 A#1m1 A#1m1 A#15s3 F25s3 A#1m1 A#1m1"
R4 = "C25!s3 C25s3 C2m1 C2m1 C25s3 G25s3 A25s2"
R5 = "G15!s3 G15s3 G1m1 G1m1 G15s3 D25s3 G1m1 G1m1"
R6 = "A15!s3 A15s3 A15s2 A1m1 A1m1 A1m1 A1m1 A15s4"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("theme", 12, 8), ("climb", 20, 4), ("chorus", 24, 16), ("deep", 40, 8), ("march", 48, 8), ("duet", 56, 8), ("back", 64, 3)]
LOOP = (6, 66)
HOT = (24, 40)
END = 67
LOUD = -11.0

GUITAR = {
    0: ["r16", "r16", "D25!s14 r2", "C25!s8 A15!s4 r4"],
    4: [R1, R2, R3, R4, R1, R2, R5, R6],
    12: [wide("D2"), wide("A#1"), wide("F2"), wide("C2"), wide("G1"), wide("D2"), wide("A#1"), "A15!s6 A1m1 A1m1 A15s4 A1m1 A1m1 A1m1 A1m1"],
    20: [eighths("G1"), eighths("A#1"), "C25!s2 C2m1 C2m1 C2m2 C2m2 C25s2 C2m1 C2m1 C2m2 C2m2", "A15!s4 A1m2 A1m2 A15!s2 r6"],
    24: [push("D2"), push("A#1"), push("F2"), push("C2"), push("D2"), push("A#1"), push("G1"), push("A1"), push("D2"), push("A#1"), push("F2"), push("C2"), push("G1"), "A#15!s6 A#15s2 C25!s6 C25s2", push("D2"), "D25!s6 D25s2 C25s4 A15s4"],
    40: ["r16", "r16", "r16", "r16", "r16", "r16", "A#15!s14 r2", "C25!s8 A15!s4 r4"],
    48: [tramp("D2", "F2"), tramp("D2", "G2"), tramp("A#1", "D2"), tramp("C2", "E2"), tramp("D2", "F2"), tramp("D2", "A2"), tramp("G1", "A#1"), "A15!s3 A15s3 A15s2 r8"],
    56: [push("A#1"), push("C2"), push("D2"), push("F2"), push("G1"), push("A#1"), "C25!s6 C2m1 C2m1 C25s8", "A15!s6 A1m1 A1m1 A15s8"],
    64: [R1, R2, R3],
}
pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    24: [pulse(n) for n in ("D2", "A#1", "F1", "C2", "D2", "A#1", "G1", "A1", "D2", "A#1", "F1", "C2", "G1")] + ["A#1s2 A#1s2 A#1s2 A#1s2 C2s2 C2s2 C2s2 C2s2", pulse("D2"), "D2s2 D2s2 D2s2 D2s2 C2s2 C2s2 A1s2 A1s2"],
    40: [f"{n}s14 r2" for n in ("D2", "A#1", "F1", "C2", "G1", "D2", "A#1")] + ["C2s8 A1s6 r2"],
    56: [pulse(n) for n in ("A#1", "C2", "D2", "F1", "G1", "A#1", "C2", "A1")],
}

CALL = "A4!:6 A4h:2 D5:8 | E5:4 F5h:4 E5h:4 D5h:4 | F5!:12 D5:4 | E5:8 C#5h:4 -:4"
OST = "D5!':3 A4':3 D5':2 F5!':3 F5':3 E5':2 | D5!':3 A4':3 D5':2 C5!':3 A4':3 F4':2 | D5!':3 A#4':3 D5':2 F5!':3 F5':3 D5':2 | E5!':3 C5':3 E5':2 G5!':3 G5':3 A5':2 | F5!':3 D5':3 F5':2 A5!':3 F5':3 D5':2 | D5!':3 A4':3 D5':2 C5!':3 E5':3 D5':2 | A#4!':3 G4':3 A#4':2 D5!':3 D5':3 G5':2 | E5!':3 C#5':3 E5':2 A5!:8"
CHOP = ["D4!':3 D4!':3 D4':2 D4!':3 F4!':3 D4':2", "D4!':3 D4!':3 D4':2 C4!':3 A3!':3 D4':2", "A#3!':3 A#3!':3 A#3':2 A#3!':3 F4!':3 A#3':2"]
RIFF = " | ".join(CHOP + ["C4!':3 C4!':3 C4':2 C4!':3 G4!':3 A4!':2", CHOP[0], CHOP[1], "G3!':3 G3!':3 G3':2 G3!':3 D4!':3 G3':2", "A3!':3 A3!':3 A3!':2 A3':2 A3':2 A3!':4"])
THEME = "A4!:6 D5h:2 F5:8 | F5:4 D5h:4 A#4:4 D5h:4 | C5!:6 F5h:2 A5:8 | G5:6 E5h:2 C5:4 E5h:4 | D5!:6 G5h:2 A#5:8 | A5:4 F5h:4 D5:4 F5h:4 | F5!:6 D5h:2 A#4:4 D5h:4 | E5!:8 C#5h:4 A4h:4"
TREAD = " | ".join(f"{n}!':4 {n}':2 {n}':2 {n}!':4 {n}':2 {n}':2" for n in ("D4", "A#3", "F4", "C4", "G3", "D4", "A#3", "A3"))
STAIR = "G4!:6 A4h:2 A#4:4 D5h:4 | D5!:6 C5h:2 D5:4 F5h:4 | E5!:6 F5h:2 G5:4 C6h:4 | A5!:8 -:8"
RISE = "G4:16 | A#4:16 | C5:8 E5:8 | E5!:8 -:8"
CLIMB = "G3@o:16 | A#3h@o:16 | C4h@o:8 E4h@a:8 | E4!@a:8 -:8"
HAUL = "A4!@a:6 G4h@a:2 F4@o:4 E4h@o:4 | F4@o:6 D4h@o:2 D4@o:8 | A4!@a:6 A4h@a:2 F4@a:4 C4h@a:4 | G4@o:6 E4h@o:2 C4@o:4 E4h@o:4 | A4!@a:6 G4h@a:2 F4@o:4 A4h@a:4 | A#4!@a:6 A4h@a:2 F4@o:8 | G4@o:6 A4h@o:2 A#4@a:4 G4h@o:4 | A4!@a:12 -:4 | A4!@a:6 G4h@a:2 F4@o:4 E4h@o:4 | F4@o:6 D4h@o:2 F4@o:8 | A4!@a:6 A4h@a:2 F4@a:4 C4h@a:4 | G4@o:12 E4h@o:4 | A#4!@a:6 A4h@a:2 G4@o:8 | F4@o:8 G4h@o:8 | A4!@a:6 G4h@a:2 F4@o:8 | D4!@o:14 -:2"
HORN = "A4!:6 G4:2 F4:4 E4:4 | F4:6 D4:2 D4:8 | A4!:6 A4:2 F4:4 C4:4 | G4:6 E4:2 C4:4 E4:4 | A4!:6 G4:2 F4:4 A4:4 | A#4!:6 A4:2 F4:8 | G4:6 A4:2 A#4:4 G4:4 | A4!:12 -:4 | A4!:6 G4:2 F4:4 E4:4 | F4:6 D4:2 F4:8 | A4!:6 A4:2 F4:4 C4:4 | G4:12 E4:4 | A#4!:6 A4:2 G4:8 | F4:8 G4:8 | A4!:6 G4:2 F4:8 | D4!:14 -:2"
HIGH = "D6!:8 A5h:8 | A#5:8 D6h:8 | C6!:8 F6h:8 | E6:8 C6h:8 | D6!:8 F6h:8 | F6:8 D6h:8 | D6!:8 G6h:8 | E6!:8 C#6h:8 | D6!:8 A5h:8 | A#5:8 D6h:8 | C6!:8 F6h:8 | E6:8 G6h:8 | G6!:8 D6h:8 | D6:8 E6h:8 | F6!:16 | D6:14 -:2"
RUN = lambda a: " ".join(f"{n}':2" for n in a.split())
SPIN = " | ".join(RUN(b) for b in ["D4 A4 D5 A4 D4 A4 D5 A4", "A#3 F4 A#4 D5 A#4 F4 D4 F4", "F4 A4 C5 A4 F4 C5 A4 C5", "C4 G4 C5 E5 C5 G4 E4 G4", "D4 A4 D5 F5 D5 A4 F4 A4", "A#3 F4 D5 F4 A#3 F4 D5 F4", "G3 D4 G4 D4 A#3 D4 G4 D4", "A3 E4 A4 C#5 E5 C#5 A4 E4", "D4 A4 D5 A4 D4 A4 D5 A4", "A#3 F4 A#4 D5 A#4 F4 D4 F4", "F4 A4 C5 A4 F4 C5 A4 C5", "C4 G4 C5 E5 C5 G4 E4 G4", "G3 D4 A#4 D4 G4 D5 A#4 D5", "A#3 F4 A#4 F4 C4 G4 C5 G4", "D4 A4 D5 A4 F4 A4 D5 A4", "D4 A4 F4 D4 A3 D4 F4 D4"])
ROOT = "D3!:14 -:2 | A#2!:14 -:2 | F3!:14 -:2 | C3!:14 -:2 | D3!:14 -:2 | A#2!:14 -:2 | G2!:14 -:2 | A2!:14 -:2 | D3!:14 -:2 | A#2!:14 -:2 | F3!:14 -:2 | C3!:14 -:2 | G2!:14 -:2 | A#2!:8 C3!:8 | D3!:14 -:2 | D3!:8 C3!:4 A2!:4"
FIFTH = "A3!:14 -:2 | F3!:14 -:2 | C4!:14 -:2 | G3!:14 -:2 | A3!:14 -:2 | F3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | A3!:14 -:2 | F3!:14 -:2 | C4!:14 -:2 | G3!:14 -:2 | D3!:14 -:2 | F3!:8 G3!:8 | A3!:14 -:2 | A3!:8 G3!:4 E3!:4"
chop = lambda n: f"{n}!':6 {n}':2 {n}!':4 {n}!':2 {n}':2"
BEAT = " | ".join([chop(n) for n in ("D4", "A#3", "F4", "C4", "D4", "F4", "G3", "A3", "D4", "A#3", "F4", "C4", "G3")] + ["A#3!':6 A#3!':2 C4!':6 C4!':2", chop("D4"), "D4!':6 D4!':2 C4!':4 A3!':4"])
PRESS = " | ".join([chop(n) for n in ("A#3", "C4", "D4", "F4", "G3", "A#3")] + ["C4!':6 C4':2 C4!':8", "A3!':6 A3':2 A3!':8"])
AIR = "D5:6 E5h:2 F5:8 | D5:8 F5h:4 A#5h:4 | A5:12 G5h:4 | G5:6 E5h:2 C5:8 | A#4:6 C5h:2 D5:8 | F5:8 E5h:4 D5h:4 | F5!:8 A#5h:8 | G5!:8 A5h:4 -:4"
UNDER = "A3:16 | F3:8 A#3h:8 | C4:16 | G3:8 C4h:8 | D3:16 | A3:8 F3h:8 | D3:8 F3h:8 | E3:8 E3:4 -:4"
CALLS = "D3!:6 A3h:10 | F3:16 | A3:16 | G3:16 | A#3:16 | A3:16 | A#3!:16 | C4!:8 C#4h:4 -:4"
STRAIN = "-:16 | -:16 | -:16 | -:16 | A4!:6 F4h:2 D4:8 | E4:4 F4h:4 G4:4 A4h:4 | A#4!:6 G4h:2 D5:8 | E5!:8 -:8"
stamp = lambda n, m: f"{n}!':4 {n}':1 {n}':1 {n}':4 {m}!':2 {n}':4"
STAMP = " | ".join([stamp("D4", "F4"), stamp("D4", "G4"), stamp("A#3", "D4"), stamp("C4", "E4"), stamp("D4", "F4"), stamp("D4", "A4"), stamp("G3", "A#3"), "A3!':3 A3!':3 A3!':2 -:8"])
DUET = "F5!:6 G5h:2 A#5:8 | G5:6 E5h:2 C5:4 E5h:4 | F5!:6 E5h:2 D5:4 A5h:4 | C6!:8 A5h:8 | A#5!:6 A5h:2 G5:4 D5h:4 | F5:6 G5h:2 A#5:8 | C6!:6 A#5h:2 G5:8 | A5!:16"
UPPER = "D6!:16 | C6:8 G5h:8 | A5!:8 D6h:8 | F6!:16 | D6!:8 A#5h:8 | D6:16 | E6!:8 G6h:8 | E6!:16"
PLUCK = ["D3 A3 D4 A4 F4 A4 D4 A3", "A#2 F3 D4 F4 A#4 F4 D4 F3", "F3 C4 F4 A4 C5 A4 F4 C4", "C3 G3 E4 G4 C5 G4 E4 G3", "G2 D3 A#3 D4 G4 D4 A#3 D3", "D3 A3 F4 D4 A4 E4 D4 A3"]
SHOUT = {23: [(8, "D4", "e", 3), (12, "A3", "o", 3)], 55: [(8, "E4", "e", 3), (12, "A3", "o", 3)]}

SWELL = [2, 4, 12, 24, 48, 56, 64]
BOOM = [0, 2, 12, 24, 32, 40, 48, 56]
BELL = [0, 40, 44]
CHAIN = {48: (0, 8), 49: (0, 8), 50: (0, 8), 51: (0, 8), 52: (0, 8), 53: (0, 8), 54: (0, 8), 55: (0, 3, 6)}
TIMP = [(0, 0, 50, 0.5), (1, 0, 45, 0.5), (2, 0, 50, 0.7), (3, 0, 48, 0.7), (3, 8, 45, 0.8), (3, 12, 45, 0.85), (40, 0, 50, 0.45), (42, 0, 41, 0.45), (44, 0, 43, 0.5), (46, 0, 46, 0.7), (47, 0, 48, 0.8), (47, 8, 45, 0.85), (23, 0, 45, 0.8)]

DRUMS = {
    0: [dict(A="o...............", **{"4": "o.....o.o......."}), dict(z="........o.......", **{"4": "o.....o.o..o..o."}), dict(K="X..X..X.X..X..X.", A="X...............", H="X...X...X...X...", S="........o......."), dict(K="X.......X.......", N="X...............", S="....mmxxX.xxXXXX", **{"4": ".........x......"})],
    4: [dict(K="X..X..X.X..X..Xx", S="....X.......X...", H="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X..X..X.X..X..Xx", S="....X.......X..g", H="X.x.X.x.X.x.X.x."), dict(K="X..X..X.X..X..Xx", S="....X..g....X...", H="X.x.X.x.X.x.X.x."), dict(K="X..X..X.X..X..X.", S="....X.......X.mm", H="X.x.X.x.X.x.X..."), dict(K="X..X..X.X..X..Xx", S="....X.......X...", H="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X..X..X.X..X..Xx", S="....X..g....X..g", H="X.x.X.x.X.x.X.x."), dict(K="X..X..X.X..X..Xx", S="....X.......X...", H="X.x.X.x.X.x.X.x."), dict(K="X..X..X.X...X...", S="....X...x.xxX.XX", H="X...X...........", **{"2": ".........x......"})],
    12: [dict(K="X.....x.X.....xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X.....x.X..x..x.", S="....X.......X..g", r="X.x.X.x.X.x.X.x."), dict(K="X.....x.X.....xx", S="....X.......X...", r="X.x.X.x.X.x.X.x."), dict(K="X.....x.X..x..x.", S="....X..g....X...", r="X.x.X.x.X.x.X...", b="..............X."), dict(K="X.....x.X.....xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X.....x.X..x..x.", S="....X.......X..g", r="X.x.X.x.X.x.X.x."), dict(K="X.....x.X.....xx", S="....X..g....X...", r="X.x.X.x.X.x.X.x."), dict(K="X.....x.X...X...", S="....X...xx.xX.XX", r="X.x.X.x.........", **{"1": "..........x....."})],
    20: [dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O...", A="X..............."), dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O..."), dict(K="X.xxX.xxX.xxX.xx", S="x.x.x.x.x.x.x.xx", B="X.......X......."), dict(K="X...x...X.......", S="XxxxXxxxX.......", N="........X.......")],
    24: [],
    40: [dict(K="X...............", p="....o.......o...", **{"4": "........o.....o."}), dict(K="X...............", p="....o.......o...", **{"4": "........o.....oo"}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m.....o."}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m...o.o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..oo"}), dict(K="X...x...X...x...", **{"4": "X..oo.o.X..oo.o.", "3": "......m.......mm"}, B="X..............."), dict(K="X...X...X...X...", S="mmmmxxxxX...XXXX", N="X.......X.......")],
    48: [dict(K="X...x...X...x...", **{"4": "X..ooox.X..o..o."}, N="X.......X.......", S="..........x.....", A="X..............."), dict(K="X...x...X...x...", **{"4": "X..ooox.X..o..o."}, N="X.......X.......", S="..........x....."), dict(K="X...x...X...x...", **{"4": "X..ooox.X..o..o."}, N="X.......X.......", S="..........x....."), dict(K="X...x...X...x...", **{"4": "X..ooox.X..o.oox"}, N="X.......X.......", S="..........x....."), dict(K="X...x...X...x...", S="....X.......X...", M="X...x...X...x...", **{"4": "X..ooo..X..o..o."}, B="X..............."), dict(K="X...x...X...x...", S="....X.......X...", M="X...x...X...x...", **{"4": "X..ooo..X..o..o."}), dict(K="X...x...X...x...", S="....X.......X...", M="X...x...X...x...", **{"4": "X..ooo..X..o..o."}), dict(K="X..X..X.........", A="X..X..X.........", S="........xxxxXXXX", **{"4": "............x.x."})],
    56: [],
}
for i in range(16):
    row = dict(K="X.x.X.xxX.x.X.xx" if i % 2 else "X.x.X.x.X.x.X.xx", S="....X.......X...", H="O...O...O...O...")
    if i % 4 == 0:
        row["A" if i % 8 == 0 else "B"] = "X..............."
    if i == 7:
        row.update(S="....X...x.xxX.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"2": ".........x......"})
    if i == 15:
        row.update(S="....X...xx.xX.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"1": "..........x....."})
    DRUMS[24].append(row)
for i in range(8):
    row = dict(K="X.xxX.xxX.xxX.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.")
    if i % 4 == 0:
        row["B"] = "X..............."
    if i == 7:
        row.update(K="X...X...X...X...", S="....X...xxxxXXXX", r="X.x.X.x.........", A="........X.......")
    DRUMS[56].append(row)
DRUMS[64] = DRUMS[4][:3]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "mirage"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song)), T, name))
    back = " | ".join(OST.split(" | ")[:3])
    out["front"] = st.front([(part(CALL, 0), dict(brass=-18.0)), (part(OST, 4) + part(back, 64), dict(strings=-18.0)), (part(RIFF, 4) + part(" | ".join(CHOP), 64), dict(cellos=-18.0, bones=-20.0)), (part(THEME, 12), dict(fiddle=-16.5, strings=-16.5, brass=-19.5)), (part(TREAD, 12), dict(cellos=-19.0)), (part(STAIR, 20), dict(fiddle=-17.5, strings=-18.5, brass=-20.5)), (part(BEAT, 24), dict(cellos=-19.0, bones=-21.0)), (part(AIR, 40), dict(fiddle=-15.5)), (part(STRAIN, 48), dict(strings=-17.0, brass=-18.0)), (part(STAMP, 48), dict(cellos=-17.5, bones=-18.5)), (part(DUET, 56), dict(strings=-16.5, brass=-20.0)), (part(UPPER, 56), dict(fiddle=-19.0)), (part(PRESS, 56), dict(cellos=-19.0, bones=-21.0))], T, name)
    haul = part(HAUL, 24)
    out["choir"] = st.crew(haul + part(CLIMB, 20), T, name, lift=[e for e in haul if e["at"] > song.at(31.9)])
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["shout"] = st.yell(shouts, T, name)
    out["brass"] = st.brass([("horn", part(HORN, 24) + part(CALLS, 40), 3, 0.95, -0.3), ("tbn", part(ROOT, 24), 2, 0.95, 0.3), ("tbn", part(FIFTH, 24), 2, 0.92, 0.1), ("tba", part(ROOT, 24), 1, 0.95, 0.1)], T, name)
    out["strings"] = st.strings([("vln", part(HIGH, 24), 3, 0.97, -0.45), ("vla", part(SPIN, 24), 2, 0.95, 0.2), ("vc", part(SPIN, 24, shift=-12) + part(UNDER, 40), 2, 0.95, 0.45), ("vlntrem", part(RISE, 20), 2, 0.95, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.95, 0.4)], T, name)
    out["pluck"] = st.pluck([(40 + i, r) for i, r in enumerate(PLUCK)], song, T, name)
    out["iron"] = st.iron(song, T, chain=CHAIN, swell=SWELL, boom=BOOM, bell=BELL, timpani=TIMP, key=name)
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    out["drums"] = st.kitchen(hits, T, name)
    return out


LEVEL = dict(guitars=-21.0, bass=-18.0, choir=-25.1, shout=-20.5, brass=-16.7, strings=-14.8, pluck=-16.5, iron=-22.5, drums=-15.6)
RIDE = dict(guitars=[(0, 4, -3.5), (4, 12, 1.5), (12, 20, -1.0), (20, 24, -2.0), (24, 40, -1.2), (48, 56, 3.0), (56, 64, -2.5), (64, 72, 1.5)], bass=[(0, 20, 2.0), (20, 24, 4.0), (48, 56, 2.0), (56, 64, 2.0), (64, 72, 2.0)], choir=[(20, 24, -2.0), (24, 40, -4.0)], shout=[(20, 24, -2.0)], brass=[(24, 40, 1.0), (40, 48, 2.0)], strings=[(20, 24, -2.0), (24, 40, 6.0), (40, 48, 2.0)], drums=[(0, 4, 2.0), (4, 12, -2.0), (12, 20, 0.5), (20, 24, -1.9), (24, 40, 1.4), (40, 48, -2.0), (48, 56, -2.5), (56, 64, 0.0), (64, 72, -2.0)], iron=[(48, 56, -3.0)])
SHAPE = [(4, 12, 1.8), (24, 40, 0.5), (40, 48, -1.0), (64, 72, 1.8)]
