import numpy as np

from score import Song, line

song = Song(168)

gallop = lambda n: f"{n}5!s4 {n}m1 {n}m1 {n}m2 {n}5s2 {n}m1 {n}m1 {n}5s4"
push = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s4 {n}5s2 {n}m1 {n}m1"
stomp = lambda n, m: f"{n}5!s3 r1 {n}5s2 r2 {n}m1 {n}m1 r2 {m}5s2 r2"
eighths = lambda n: " ".join([f"{n}m2"] * 8)
R1 = "B15!s2 B1m1 B1m1 B1m2 D25s2 B1m1 B1m1 B1m2 E25s2 D25s2"
R2 = "B15!s2 B1m1 B1m1 B1m2 B1m1 B1m1 C#25s2 B1m1 B1m1 A15s4"
R3 = "G15!s2 G1m1 G1m1 G1m2 B15s2 G1m1 G1m1 G1m2 D25s2 B15s2"
R4 = "A15!s2 A1m1 A1m1 A1m2 E25s2 A1m1 A1m1 A1m2 C#25s2 E25s2"
R7 = "G15!s2 G1m1 G1m1 G1m2 G1m2 A15s2 A1m1 A1m1 A1m2 A1m2"
R8 = "F#15!s2 F#1m1 F#1m1 F#1m2 C#25s2 F#15s2 F#15s2 F#15!s4"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("reel", 12, 8), ("climb", 20, 4), ("chorus", 24, 16), ("stamp", 40, 8), ("hush", 48, 8), ("solo", 56, 8), ("round", 64, 8), ("back", 72, 3)]
LOOP = (6, 74)
HOT = (24, 40)
END = 75
LOUD = -11.0

GUITAR = {
    0: ["B15!s4 r12", "B15!s4 r12", "G15!s4 r4 A15!s4 r4", "F#15!s8 F#15!s4 r4"],
    4: [R1, R2, R3, R4, R1, R2, R7, R8],
    12: [gallop("B1"), gallop("A1"), gallop("G1"), "D25!s4 D2m1 D2m1 D2m2 A15s2 A1m1 A1m1 A15s4", gallop("B1"), gallop("A1"), gallop("G1"), "F#15!s6 F#1m1 F#1m1 F#15s8"],
    20: [eighths("E2"), eighths("G1"), "A15!s2 A1m1 A1m1 A1m2 A1m2 A15s2 A1m1 A1m1 A1m2 A1m2", "F#15!s4 F#1m2 F#1m2 F#15!s2 r6"],
    24: [push("B1"), push("G1"), push("D2"), push("A1"), push("B1"), push("G1"), push("E2"), push("F#1"), push("B1"), push("G1"), push("D2"), push("A1"), push("E2"), "G15!s6 G15s2 A15!s6 A15s2", push("B1"), "B15!s6 B15s2 A15s4 F#15s4"],
    40: [stomp("B1", "D2"), stomp("B1", "E2"), stomp("G1", "B1"), stomp("A1", "C#2"), stomp("B1", "D2"), stomp("B1", "F#2"), stomp("E2", "G2"), "F#15!s3 F#15s3 F#15s2 r8"],
    48: ["r16", "r16", "r16", "r16", "r16", "r16", "E25!s14 r2", "F#15!s8 F#15!s4 r4"],
    56: [gallop("B1"), gallop("A1"), gallop("G1"), gallop("D2"), gallop("E2"), gallop("B1"), gallop("G1"), "F#15!s4 F#1m1 F#1m1 F#1m2 F#15s8"],
    64: [gallop("B1"), gallop("A1"), gallop("G1"), "D25!s4 D2m1 D2m1 D2m2 A15s2 A1m1 A1m1 A15s4", gallop("B1"), gallop("A1"), gallop("G1"), "F#15!s6 F#1m1 F#1m1 F#15s8"],
    72: [R1, R2, R3],
}
pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    24: [pulse(n) for n in ("B1", "G1", "D2", "A1", "B1", "G1", "E1", "F#1", "B1", "G1", "D2", "A1", "E1")] + ["G1s2 G1s2 G1s2 G1s2 A1s2 A1s2 A1s2 A1s2", pulse("B1"), "B1s2 B1s2 B1s2 B1s2 A1s2 A1s2 F#1s2 F#1s2"],
    48: [f"{n}s14 r2" for n in ("G1", "D2", "A1", "B1", "G1", "D2", "E1")] + ["F#1s12 r4"],
    56: [pulse(n) for n in ("B1", "A1", "G1", "D2", "E1", "B1", "G1", "F#1")],
}

BRAKE = {b: ([(4, 0.7), (12, 0.9)] if b % 2 == 0 else [(4, 0.7), (7, 0.35), (12, 0.9)]) for b in list(range(4, 11)) + list(range(72, 75))}
ANVIL = {b: [(4, 0.75), (12, 0.9)] if b % 4 != 3 else [(4, 0.75), (12, 0.8), (14, 0.9)] for b in list(range(24, 40)) + list(range(64, 72))}
ANVIL.update({0: [(0, 0.9), (4, 0.4), (6, 0.35), (8, 0.7), (12, 0.4)], 1: [(0, 0.9), (4, 0.4), (6, 0.35), (8, 0.7), (11, 0.35), (12, 0.5)], 2: [(0, 0.9), (4, 0.4), (8, 0.8), (12, 0.4)], 3: [(0, 0.9), (4, 0.5), (8, 0.8), (12, 0.9)]})
for b in range(40, 47):
    ANVIL[b] = [(4, 0.85), (10, 0.45), (12, 0.9)]
CHAIN = {0: (0,), 2: (0,), 47: (0, 3, 6), 48: (0,), 50: (0,)}
SWELL = [4, 12, 24, 40, 56, 64, 72]
BOOM = [0, 1, 2, 3, 24, 32, 40, 44, 48, 56]
BELL = [0, 48, 52]
TIMP = [(2, 0, 43, 0.7), (2, 8, 45, 0.7), (3, 0, 42, 0.8), (3, 8, 42, 0.85), (23, 0, 42, 0.7), (23, 8, 42, 0.85), (48, 0, 43, 0.45), (52, 0, 43, 0.45), (54, 0, 40, 0.65), (55, 0, 42, 0.75), (55, 8, 42, 0.85)] + [(b, s, 47, v) for b in range(40, 46) for s, v in ((0, 0.6), (8, 0.5))]

RUN = lambda a: " ".join(f"{n}{'!' * (i % 4 == 0)}':2" for i, n in enumerate(a.split()))
CALL = "F#5!:6 F#5h:2 B5:8 | A5:4 B5h:4 A5h:4 F#5h:4 | G5!:8 E5h:8 | F#5!:8 F#5:4 -:4"
REEL = " | ".join([RUN(b) for b in ["B4 D5 F#5 B5 F#5 D5 B4 D5", "C#5 E5 D5 C#5 B4 C#5 A4 C#5", "B4 D5 G5 B5 G5 D5 B4 D5", "C#5 E5 A5 E5 C#5 B4 C#5 E5", "B4 D5 F#5 B5 F#5 D5 B4 D5", "C#5 E5 D5 C#5 B4 C#5 A4 E5", "G5 D5 B4 D5 A5 E5 C#5 E5"]] + ["F#5!':2 C#5':2 A#4':2 C#5':2 F#5!':2 F#5':2 F#5!:4"])
CHOP = ["B3!':2 B3':2 B3':2 D4!':2 B3':2 B3':2 E4!':2 D4!':2", "B3!':2 B3':2 B3':2 B3':2 C#4!':2 B3':2 A3!':4", "G3!':2 G3':2 G3':2 B3!':2 G3':2 G3':2 D4!':2 B3!':2"]
RIFF = " | ".join(CHOP + ["A3!':2 A3':2 A3':2 E4!':2 A3':2 A3':2 C#4!':2 E4!':2", CHOP[0], CHOP[1], "G3!':2 G3':2 G3':2 G3':2 A3!':2 A3':2 A3':2 A3':2", "F#3!':2 F#3':2 F#3':2 C#4!':2 F#3':2 F#3':2 F#3!':4"])
TUNE = "F#5!:4 B4h:2 D5h:2 F#5:4 E5h:2 D5h:2 | E5!:4 A4h:2 C#5h:2 E5:4 D5h:2 C#5h:2 | D5!:4 G4h:2 B4h:2 D5:4 E5h:4 | F#5:4 D5h:4 E5:4 C#5h:4 | F#5!:4 B4h:2 D5h:2 F#5:4 B5h:4 | A5!:4 E5h:2 C#5h:2 E5:4 A5h:4 | B5!:6 A5h:2 G5:4 D5h:4 | C#5:4 E5h:4 F#5!:8"
OVER = "D6!:8 B5h:8 | C#6:8 A5h:8 | B5!:8 G5h:8 | A5:8 A5:8 | D6!:8 F#6h:8 | E6:8 C#6h:8 | D6!:8 B5h:8 | A#5:8 C#6h:8"
drive = lambda n: f"{n}!':4 {n}':2 {n}':2 {n}!':2 {n}':2 {n}!':4"
TREAD = " | ".join([drive(n) for n in ("B3", "A3", "G3")] + ["D4!':4 D4':2 D4':2 A3!':2 A3':2 A3!':4"] + [drive(n) for n in ("B3", "A3", "G3")] + ["F#3!':4 F#3':2 F#3':2 F#3!':8"])
STAIR = "E4!:6 F#4h:2 G4:4 B4h:4 | D5!:6 C#5h:2 D5:4 G5h:4 | C#5!:6 D5h:2 E5:4 A5h:4 | F#5!:8 -:8"
RISE = "E4:16 | G4:16 | C#5:16 | C#5!:8 -:8"
CLIMB = "E3@o:16 | G3h@o:16 | A3h@o:8 C#4h@a:8 | C#4!@a:8 -:8"
HAUL = "F#4!@a:6 E4h@a:2 D4@o:4 F#4h@o:4 | G4@o:6 A4h@o:2 B4@a:4 G4h@o:4 | F#4!@a:6 G4h@a:2 A4@a:4 F#4h@a:4 | E4@o:12 C#4h@o:4 | F#4!@a:6 E4h@a:2 D4@o:4 F#4h@o:4 | B4!@a:6 A4h@a:2 G4@o:8 | G4@o:6 F#4h@o:2 E4@o:4 G4h@o:4 | F#4!@a:12 -:4 | F#4!@a:6 E4h@a:2 D4@o:4 F#4h@o:4 | G4@o:6 A4h@o:2 B4@a:4 G4h@o:4 | A4!@a:6 G4h@a:2 F#4@o:4 A4h@a:4 | E4@o:8 A4h@a:8 | B4!@a:6 A4h@a:2 G4@o:4 E4h@o:4 | G4@o:8 A4h@a:8 | B4!@a:16 | B3!@o:14 -:2"
HORN = "F#4!:6 E4:2 D4:4 F#4:4 | G4:6 A4:2 B4:4 G4:4 | F#4!:6 G4:2 A4:4 F#4:4 | E4:12 C#4:4 | F#4!:6 E4:2 D4:4 F#4:4 | B4!:6 A4:2 G4:8 | G4:6 F#4:2 E4:4 G4:4 | F#4!:12 -:4 | F#4!:6 E4:2 D4:4 F#4:4 | G4:6 A4:2 B4:4 G4:4 | A4!:6 G4:2 F#4:4 A4:4 | E4:8 A4:8 | B4!:6 A4:2 G4:4 E4:4 | G4:8 A4:8 | B4!:16 | B3!:14 -:2"
HIGH = "B5!:8 F#5h:8 | G5:8 B5h:8 | A5!:8 D6h:8 | C#6:8 A5h:8 | B5!:8 D6h:8 | D6:8 B5h:8 | B5!:8 E6h:8 | C#6!:8 A#5h:8 | B5!:8 F#5h:8 | G5:8 B5h:8 | A5!:8 D6h:8 | C#6:8 E6h:8 | E6!:8 G6h:8 | D6:8 C#6h:8 | F#6!:16 | D6:14 -:2"
SPIN = " | ".join(RUN(b) for b in ["B3 F#4 B4 F#4 D4 F#4 B4 F#4", "G3 D4 G4 D4 B3 D4 G4 D4", "D4 A4 D5 A4 F#4 A4 D5 A4", "A3 E4 A4 E4 C#4 E4 A4 E4", "B3 F#4 B4 F#4 D4 F#4 B4 F#4", "G3 D4 B4 D4 G4 B4 D5 B4", "E4 B4 E5 B4 G4 B4 E5 B4", "F#3 C#4 F#4 A#4 C#5 A#4 F#4 C#4", "B3 F#4 B4 F#4 D4 F#4 B4 F#4", "G3 D4 G4 D4 B3 D4 G4 D4", "D4 A4 D5 A4 F#4 A4 D5 A4", "A3 E4 A4 E4 C#4 E4 A4 E4", "E4 B4 E5 B4 G4 B4 E5 B4", "G3 D4 G4 B4 A3 E4 A4 C#5", "B3 F#4 B4 D5 F#5 D5 B4 F#4", "B3 F#4 D4 B3 F#3 B3 D4 B3"])
ROOT = "B2!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | B2!:14 -:2 | G2!:14 -:2 | E3!:14 -:2 | F#2!:14 -:2 | B2!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | E3!:14 -:2 | G2!:8 A2!:8 | B2!:14 -:2 | B2!:8 A2!:4 F#2!:4"
FIFTH = "F#3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | F#3!:14 -:2 | D3!:14 -:2 | B3!:14 -:2 | C#3!:14 -:2 | F#3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | B3!:14 -:2 | D3!:8 E3!:8 | F#3!:14 -:2 | F#3!:8 E3!:4 C#3!:4"
chop = lambda n: f"{n}!':6 {n}':2 {n}!':4 {n}!':2 {n}':2"
BEAT = " | ".join([chop(n) for n in ("B3", "G3", "D4", "A3", "B3", "G3", "E4", "F#3", "B3", "G3", "D4", "A3", "E4")] + ["G3!':6 G3!':2 A3!':6 A3!':2", chop("B3"), "B3!':6 B3!':2 A3!':4 F#3!':4"])
STRAIN = "B4!:4 B4h:4 F#4:8 | D5:6 C#5h:2 B4:8 | B4!:4 D5h:4 G5:8 | E5:6 D5h:2 C#5:8 | B4!:4 B4h:4 F#5:8 | D5:6 E5h:2 F#5:8 | G5!:6 F#5h:2 E5:8 | F#5!:8 -:8"
stamp = lambda n, m: f"{n}!':4 {n}!':4 {n}':1 {n}':3 {m}!':4"
STAMP = " | ".join([stamp("B3", "D4"), stamp("B3", "E4"), stamp("G3", "B3"), stamp("A3", "C#4"), stamp("B3", "D4"), stamp("B3", "F#4"), stamp("E4", "G4"), "F#3!':3 F#3!':3 F#3!':2 -:8"])
AIR = "B4:6 A4h:2 D5:8 | F#5:8 E5h:4 D5h:4 | C#5:12 E5h:4 | D5:6 A4h:2 B4:8 | D5:6 E5h:2 G5:8 | A5:8 F#5h:4 D5h:4 | G5!:8 B5h:8 | A#5!:8 F#5h:4 -:4"
UNDER = "D4:16 | A3:16 | A3:16 | F#3:16 | B3:16 | A3:8 F#3h:8 | B3:16 | C#4:12 -:4"
CALLS = "G3!:6 D4h:10 | F#3:16 | E3:16 | D4:8 B3h:8 | D4:16 | F#3:16 | E3!:16 | F#3!:12 -:4"
DRIVE = " | ".join([drive(n) for n in ("B3", "A3", "G3", "D4", "E4", "B3", "G3")] + ["F#3!':4 F#3':2 F#3':2 F#3!':8"])
PLUCK = ["G2 D3 B3 D4 G4 D4 B3 D3", "D3 A3 D4 A4 F#4 A4 D4 A3", "A2 E3 A3 E4 A4 E4 A3 E3", "B2 F#3 D4 F#4 B4 F#4 D4 F#3", "G2 D3 B3 D4 G4 D4 B3 D3", "D3 A3 D4 A4 F#4 A4 D4 A3"]
SOLO = "F#5!:2 B5h:2 A5h:2 F#5h:2 D5:2 F#5h:2 B5:4 | A5!:2 E5h:2 C#5h:2 E5h:2 A5:6 G5h:2 | G5!:2 D5h:2 B4h:2 D5h:2 G5:2 A5h:2 B5:4 | A5:6 F#5h:2 D5:8 | E5!:2 G5h:2 B5h:2 G5h:2 E6:8 | D6:4 C#6h:2 B5h:2 F#5:8 | G5!:2 B5h:2 D6h:2 B5h:2 G5:4 B5h:4 | C#6!:8 A#5h:4 F#5h:4"
SHOUT = {23: [(8, "B3", "e", 3), (12, "F#3", "o", 3)], 47: [(8, "B3", "e", 3), (12, "F#3", "o", 3)]}

DRUMS = {
    0: [dict(K="X...............", A="X..............."), dict(K="X...............", **{"4": "............x.x."}), dict(K="X.......X.......", B="X.......X......."), dict(K="X.......X.......", N="X...............", S="....mmxxX.xxXXXX")],
    4: [dict(K="X.x.x.x.X.x.x.x.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X.x.x.x.X.x.x.xx", S="....X.......X..g", H="X.x.X.x.X.x.X.x."), dict(K="X.x.x.x.X.x.x.x.", S="....X.......X...", H="X.x.X.x.X.x.X.x."), dict(K="X.x.x.x.X.x.X.x.", S="....X.......X.mm", H="X.x.X.x.X.x.X..."), dict(K="X.x.x.x.X.x.x.x.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X.x.x.x.X.x.x.xx", S="....X.......X..g", H="X.x.X.x.X.x.X.x."), dict(K="X.x.x.x.X.x.x.x.", S="....X.......X...", H="X.x.X.x.X.x.X.x."), dict(K="X.x.X.x.X...X...", S="....X...x.x.X.XX", H="X...X...........", **{"2": ".........x......"})],
    12: [],
    20: [dict(K="X...X...X...X...", S="....X.......X...", H="O...O...O...O...", A="X..............."), dict(K="X...X...X...X...", S="....X.......X...", H="O...O...O...O..."), dict(K="X.x.X.x.X.x.X.x.", S="x.x.x.x.x.x.x.xx", B="X.......X......."), dict(K="X...x...X.......", S="XxxxXxxxX.......", N="........X.......")],
    24: [],
    40: [dict(K="X.....x...x.....", S="........X.......", H="O...O...O...O...", A="X..............."), dict(K="X.....x...x...x.", S="........X.......", H="O...O...O...O..."), dict(K="X.....x...x.....", S="........X.......", H="O...O...O...O..."), dict(K="X.....x...x...x.", S="........X.....xx", H="O...O...O...O..."), dict(K="X.....x...x.....", S="........X.......", N="X...X...X...X...", B="X..............."), dict(K="X.....x...x...x.", S="........X.......", N="X...X...X...X..."), dict(K="X.....x...x.....", S="........X.....xx", N="X...X...X...X..."), dict(K="X..X..X.........", A="X..X..X.........", S="........xxxxXXXX", **{"4": "............x.x."})],
    48: [dict(K="X...............", p="....o.......o..."), dict(K="X...............", p="....o.......o...", z="........o......."), dict(K="X.......x.......", p="....o.......o..."), dict(K="X.......x.......", p="....o.......o...", z="........o......."), dict(K="X.......x.......", r="x...x...x...x...", **{"4": "X..o..o.X..o..o."}), dict(K="X.......x.......", r="x...x...x...x...", **{"4": "X..o..o.X..o..oo"}), dict(K="X...x...X...x...", **{"4": "X..oo.o.X..oo.o.", "3": "......m.......mm"}, B="X..............."), dict(K="X...X...X...X...", S="mmmmxxxxX...XXXX", N="X.......X.......")],
    56: [],
    64: [],
}
for i in range(16):
    row = dict(K="X.x.X.xxX.x.X.xx" if i % 2 else "X.x.X.x.X.x.X.xx", S="....X.......X...", H="O...O...O...O...")
    if i % 4 == 0:
        row["A" if i % 8 == 0 else "B"] = "X..............."
    if i == 7:
        row.update(S="....X...x.x.X.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"2": ".........x......"})
    if i == 15:
        row.update(S="....X...xx..X.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"1": "..........x....."})
    DRUMS[24].append(row)
for at in (12, 56, 64):
    for i in range(8):
        row = dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", r="X.x.X.x.X.x.X.x.")
        if i % 4 == 0:
            row["A" if i == 0 else "B"] = "X..............."
        if i % 2:
            row["S"] = "....X.......X..g"
        if i == 7:
            row.update(K="X.x.X.x.X...X...", S="....X...xxx.X.XX", r="X.x.X.x.........")
        DRUMS[at].append(row)
DRUMS[72] = DRUMS[4][:3]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "rivet"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song)), T, name))
    back = " | ".join(REEL.split(" | ")[:3])
    out["front"] = st.front([(part(CALL, 0), dict(strings=-18.0, brass=-18.5)), (part(REEL, 4) + part(back, 72), dict(fiddle=-17.5, strings=-18.5)), (part(RIFF, 4) + part(" | ".join(CHOP), 72), dict(cellos=-18.0, bones=-20.0)), (part(TUNE, 12) + part(TUNE, 64), dict(fiddle=-16.0, strings=-17.0, brass=-20.0)), (part(TREAD, 12) + part(TREAD, 64), dict(cellos=-19.0)), (part(OVER, 64), dict(fiddle=-18.5)), (part(STAIR, 20), dict(fiddle=-17.5, strings=-18.5, brass=-20.5)), (part(BEAT, 24), dict(cellos=-19.0, bones=-21.0)), (part(STRAIN, 40), dict(strings=-17.0, brass=-17.5)), (part(STAMP, 40), dict(cellos=-17.5, bones=-18.5)), (part(AIR, 48), dict(fiddle=-15.5)), (part(SOLO, 56), dict(fiddle=-15.5, strings=-18.0, brass=-20.5)), (part(DRIVE, 56), dict(cellos=-19.0, bones=-21.0))], T, name)
    haul = part(HAUL, 24)
    out["choir"] = st.crew(haul + part(CLIMB, 20), T, name, lift=[e for e in haul if e["at"] > song.at(31.9)])
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["shout"] = st.yell(shouts, T, name)
    out["brass"] = st.brass([("horn", part(HORN, 24) + part(CALLS, 48), 3, 0.95, -0.3), ("tbn", part(ROOT, 24), 2, 0.95, 0.3), ("tbn", part(FIFTH, 24), 2, 0.92, 0.1), ("tba", part(ROOT, 24), 1, 0.95, 0.1)], T, name)
    out["strings"] = st.strings([("vln", part(HIGH, 24), 3, 0.97, -0.45), ("vla", part(SPIN, 24), 2, 0.95, 0.2), ("vc", part(SPIN, 24, shift=-12) + part(UNDER, 48), 2, 0.95, 0.45), ("vlntrem", part(RISE, 20), 2, 0.95, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.95, 0.4)], T, name)
    out["pluck"] = st.pluck([(48 + i, r) for i, r in enumerate(PLUCK)], song, T, name)
    out["iron"] = st.iron(song, T, chain=CHAIN, swell=SWELL, boom=BOOM, bell=BELL, anvil=ANVIL, brake=BRAKE, timpani=TIMP, key=name)
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    out["drums"] = st.kitchen(hits, T, name)
    return out


LEVEL = dict(guitars=-20.7, bass=-17.6, choir=-24.6, shout=-20.5, brass=-16.0, strings=-15.0, pluck=-16.5, iron=-21.8, drums=-15.2)
RIDE = dict(guitars=[(0, 4, -1.0), (4, 12, 1.0), (12, 20, -1.0), (20, 24, -2.0), (24, 40, -1.5), (40, 48, 2.0), (56, 64, -2.0), (64, 72, -1.5), (72, 80, 1.0)], bass=[(0, 20, 2.0), (20, 24, 4.0), (40, 48, 2.0), (56, 72, 2.0), (72, 80, 2.0)], choir=[(20, 24, -2.0), (24, 40, -4.0)], shout=[(20, 24, -2.0)], brass=[(24, 40, 1.0), (48, 56, 2.0)], strings=[(20, 24, -2.0), (24, 40, 6.0), (48, 56, 2.0)], drums=[(0, 4, 1.0), (4, 12, -2.0), (12, 20, 0.0), (20, 24, -1.9), (24, 40, 1.2), (40, 48, -2.0), (48, 56, -2.0), (56, 72, 0.0), (72, 80, -2.0)], iron=[(24, 40, -4.0), (64, 72, -4.0)])
SHAPE = [(4, 12, 1.2), (24, 40, 0.5), (48, 56, -1.0), (72, 80, 1.2)]
