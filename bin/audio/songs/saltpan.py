import numpy as np

from score import Song, line, third

song = Song(156)
MINOR = [2, 4, 5, 7, 9, 10, 0]

R1 = "D25!s2 D2m1 D2m1 D2m2 F25s2 D2m1 D2m1 D2m2 G25s2 F25s2"
R2 = "D25!s2 D2m1 D2m1 D2m2 C35s3 A25s3 G25s2 F25s2"
R3 = "D25!s2 D2m1 D2m1 F25s2 G25s2 A25s4 C35s2 A25s2"
R4 = "D25!s2 D2m1 D2m1 F25s2 G25s2 Bb25s4 A25s2 G25s2"
gallop = lambda n: f"{n}5!s2 {n}m1 {n}m1 {n}m2 {n}m1 {n}m1 {n}5s2 {n}m1 {n}m1 {n}m2 {n}m1 {n}m1"
drive = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s4 {n}5s2 {n}m1 {n}m1"
open5 = lambda n: f"{n}5!s10 {n}5s2 {n}5s4"
split = lambda a, b: f"{a}5!s6 {a}5s2 {b}5!s6 {b}5s2"
chug = lambda n, m: f"{n}5!s2 r1 {n}m1 r1 {n}m1 {n}m2 r2 {m}5s2 {n}m1 {n}m1 r2"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("call", 12, 8), ("climb", 20, 8), ("chorus", 28, 16), ("dock", 44, 8), ("solo", 52, 8), ("twin", 60, 8), ("calm", 68, 8), ("back", 76, 3)]
LOOP = (6, 78)
HOT = (28, 44)
END = 79
LOUD = -11.0

GUITAR = {
    0: ["D25!s3 r1 D25!s3 r1 r8", "F25!s3 r1 G25!s3 r1 r8", "D25!s2 D2m1 D2m1 D2m2 D2m1 D2m1 D25s2 D2m1 D2m1 D2m2 D2m1 D2m1", "F25!s2 F2m1 F2m1 G25s2 G2m1 G2m1 A25!s4 r4"],
    4: [R1, R2, R1, R3, R1, R2, R1, R4],
    12: [gallop("D2"), gallop("D2"), gallop("F2"), gallop("C2"), gallop("D2"), gallop("A1"), gallop("G1"), R3],
    20: ["G2m2 G2m2 G2m2 G2m2 G2m2 G2m2 G2m2 G2m2"] * 2 + ["A#1m2 A#1m2 A#1m2 A#1m2 A#1m2 A#1m2 A#1m2 A#1m2"] * 2 + ["C25!s2 C2m1 C2m1 C2m2 C2m2 C25s2 C2m1 C2m1 C2m2 C2m2"] * 2 + ["A15!s8 A15s8", "A15!s4 A1m2 A1m2 A15!s2 r6"],
    28: [open5("D2"), drive("D2"), open5("A#1"), drive("C2"), open5("D2"), drive("F2"), open5("G1"), "A15!s6 A1m1 A1m1 A15s2 A1m1 A1m1 A15s2 A1m1 A1m1", open5("D2"), drive("D2"), open5("A#1"), drive("C2"), open5("F2"), drive("C2"), split("A#1", "C2"), "D25!s6 D25s2 F25s4 C25s4"],
    44: [chug("D2", "F2"), chug("D2", "E2"), chug("D2", "F2"), "D25!s2 r1 D2m1 r1 D2m1 D2m2 A#15s4 C25s4", chug("D2", "F2"), chug("D2", "E2"), chug("D2", "G2"), "A15!s3 A15s3 A15s2 r8"],
    52: [gallop("D2"), gallop("D2"), gallop("C2"), gallop("C2"), gallop("A#1"), gallop("A#1"), gallop("C2"), "C25!s2 C2m1 C2m1 C2m2 C2m2 A15!s4 A15s4"],
    60: [open5("A#1"), open5("C2"), open5("D2"), drive("D2"), open5("A#1"), open5("C2"), open5("A1"), "A15!s6 A1m1 A1m1 A15s8"],
    68: ["r16", "r16", "r16", "r16", "r16", "r16", "r8 D2m2 D2m2 D2m2 D2m2", "F2m1 F2m1 F2m1 F2m1 G2m1 G2m1 G2m1 G2m1 A25!s4 r4"],
    76: [R1, R2, R1],
}

pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    28: [pulse("D2"), pulse("D2"), pulse("A#1"), pulse("C2"), pulse("D2"), pulse("F2"), pulse("G1"), pulse("A1"), pulse("D2"), pulse("D2"), pulse("A#1"), pulse("C2"), pulse("F2"), pulse("C2"), "A#1s2 A#1s2 A#1s2 A#1s2 C2s2 C2s2 C2s2 C2s2", "D2s2 D2s2 D2s2 D2s2 F2s2 F2s2 C2s2 C2s2"],
    60: [pulse("A#1"), pulse("C2"), pulse("D2"), pulse("D2"), pulse("A#1"), pulse("C2"), pulse("A1"), pulse("A1")],
    68: ["D2s14 r2", "A#1s14 r2", "F2s14 r2", "C2s14 r2", "D2s14 r2", "A#1s14 r2", "C2s8 D2s2 D2s2 D2s2 D2s2", "F2s2 F2s2 G2s2 G2s2 A2s4 r4"],
}

CALL = "D5^2:6 C5h:2 A4:4 G4/:4 | A4:6 G4h:2 F4:4 D4:4 | F4:2 G4h:2 A4:4 C5:4 A4h:4 | G4~:10 E4:2 G4:4 | D5!:6 E5h:2 F5:4 E5h:4 | E5:6 C5h:2 A4:4 C5:4 | B4:4 A4h:2 G4h:2 F4:2 G4:2 E4:4 | D4~:14 -:2"
SOLO = "D5^2!:8 F5:2 E5h:2 D5h:2 C5:2 | A4~:6 C5:2 D5^2:8 | E5:2 D5h:2 C5h:2 A4:2 G4:2 A4h:2 C5:2 D5h:2 | E5^2~:12 G5:4 | F5!:2 D5h:1 A#4:1 F5:2 D5h:1 A#4:1 G5:2 F5h:2 D5:2 F5h:2 | A5^2~!:10 G5:2 F5h:2 D5:2 | E5:1 F5h:1 G5h:1 E5:1 F5:1 G5h:1 A5h:1 F5:1 G5:1 A5h:1 C6h:1 A5h:1 G5:2 E5h:2 | G5:4 E5h:4 C#5:4 E5h:4"
FANFARE = "D5!:4 -:12 | F5!:4 G5!:4 -:8 | D5!:8 F5h:8 | F5!:4 G5:4 A5!:4 -:4"
SURGE = "D5!:12 E5h:4 | F5:8 E5h:4 C5:4 | D5!:8 F5:4 G5h:4 | A5!:8 A#5:4 G5h:4"
STRAIN = "A4!:12 D5h:4 | E5:12 G5h:4 | F5:8 G5h:8 | E5!:8 C#5!:8"
TWIN = "D5!:6 F5h:2 A#5:8 | G5:6 E5h:2 C5:8 | A5!:6 G5h:2 F5:4 E5h:4 | F5~:12 E5:2 F5h:2 | D5!:6 F5h:2 A#5:4 A5h:4 | G5:6 A5h:2 C6:8 | A5~!:16 | C#5:2 E5h:2 A5:12"
ANSWER = "-:16 | -:8 A5:2 G5h:2 F5h:2 E5h:2 | F5~:12 -:4 | -:8 G5:2 A5h:2 C6h:2 G5h:2 | A5~:12 -:4 | -:8 C6:4 A5h:4 | A#5^2~:10 A5h:2 G5h:4 | E5:4 C#5h:4 E5:4 A5h:4 | D5!:8 F5:4 A5h:4 | G5~:8 A5:4 F5h:4 | F5:4 D5h:4 A#4:4 D5h:4 | G5~:12 E5:4 | A5~!:16 | G5:6 E5h:2 C5:8 | D5:4 F5h:4 E5:4 G5h:4 | F5~!:14 -:2"

HAUL = "A3@o:6 A3@o:2 D4!@e:8 | E4@o:4 F4h@o:4 E4h@o:4 D4h@o:4 | F4!@e:12 D4@o:4 | E4@o:8 C4@o:8 | D4@o:6 E4h@o:2 F4@a:8 | A4!@a:4 G4h@a:4 F4h@a:4 E4h@a:4 | G4@o:12 F4h@o:4 | E4@o:14 -:2 | A3@o:6 A3@o:2 D4!@e:8 | E4@o:4 F4h@o:4 E4h@o:4 D4h@o:4 | F4!@e:12 G4@o:4 | G4@o:8 E4h@o:8 | A4!@a:12 A4@a:4 | G4@a:8 E4h@o:4 C4@o:4 | D4@o:8 E4@o:8 | D4!@o:14 -:2"
CLIMB = "G3@o:16 | A#3h@o:16 | D4@o:16 | F4h@a:16 | E4@o:16 | G4h@a:16 | A4!@a:14 -:2 | -:16"
SHOUT = {27: [(8, "E4", "i", 3), (12, "A3", "o", 3)], 3: [(8, "A3", "e", 3), (12, "A3", "o", 2)]}
SHOUT[47] = [(8, "D4", "e", 3), (12, "A3", "o", 3)]
SHOUT[51] = [(0, "A3", "e", 2), (3, "A3", "e", 2), (6, "A3", "e", 2), (12, "D4", "e", 3)]

HORN = "D4!:6 A3:2 D4:8 | E4:4 F4:4 E4:4 D4:4 | F4!:12 D4:4 | E4:8 C4:8 | D4:6 E4:2 F4:8 | A4!:4 G4:4 F4:4 E4:4 | G4!:12 F4:4 | E4:14 -:2 | D4!:6 A3:2 D4:8 | E4:4 F4:4 E4:4 D4:4 | F4!:12 G4:4 | G4:8 E4:8 | A4!:12 A4:4 | G4:8 E4:4 C4:4 | D4:8 E4:8 | D4!:14 -:2"
BONE = "D3!:14 -:2 | D3:14 -:2 | A#2!:14 -:2 | C3:14 -:2 | D3!:14 -:2 | F3:12 C3:2 -:2 | G2!:14 -:2 | A2:14 -:2 | D3!:14 -:2 | D3:14 -:2 | A#2!:14 -:2 | C3:14 -:2 | F3!:14 -:2 | C3:14 -:2 | A#2!:8 C3!:8 | D3!:14 -:2"
FIFTH = "A3!:14 -:2 | A3:14 -:2 | F3!:14 -:2 | G3:14 -:2 | A3!:14 -:2 | A3:14 -:2 | D3!:14 -:2 | E3:14 -:2 | A3!:14 -:2 | A3:14 -:2 | F3!:14 -:2 | G3:14 -:2 | C4!:14 -:2 | G3:14 -:2 | F3!:8 G3!:8 | A3!:14 -:2"

HIGH = "A5:16 | A5:16 | D5:8 F5h:8 | G5:16 | D5:8 A5h:8 | A5:8 C6h:8 | D6:16 | C#6:16 | D6:16 | A5:8 D6h:8 | A#5:16 | G5:8 C6h:8 | C6:16 | G5:8 C6h:8 | A#5:8 C6h:8 | D6:16"
RUN = lambda a: " ".join(f"{n}':2" for n in a.split())
SPIN = " | ".join(RUN(b) for b in ["D4 F4 A4 F4 D4 F4 A4 F4", "D4 A4 F4 A4 D4 A4 F4 D5", "D4 F4 A#4 F4 D4 F4 A#4 F4", "E4 G4 C5 G4 E4 G4 C5 G4", "D4 F4 A4 D5 D4 F4 A4 F4", "F4 A4 C5 A4 F4 A4 C5 A4", "D4 G4 A#4 G4 D4 G4 A#4 G4", "E4 A4 C#5 A4 E4 A4 C#5 A4", "D4 F4 A4 F4 D4 F4 A4 F4", "D4 A4 F4 A4 D4 A4 F4 D5", "D4 F4 A#4 F4 D4 F4 A#4 F4", "E4 G4 C5 G4 E4 G4 C5 G4", "F4 A4 C5 A4 F4 A4 C5 A4", "E4 G4 C5 G4 E4 G4 C5 G4", "D4 F4 A#4 F4 E4 G4 C5 G4", "D4 F4 A4 D5 A4 F4 D4 F4"])
GRIND = " | ".join(RUN(b) for b in ["D5 A4 D5 F5 D5 A4 G5 F5", "D5 A4 D5 C6 C6 A5 G5 F5", "D5 A4 D5 F5 D5 A4 G5 F5", "D5 A4 F5 G5 A5 D5 C6 A5", "D5 A4 D5 F5 D5 A4 G5 C5", "D5 A4 D5 C6 C6 A5 G5 F5", "D5 A4 D5 F5 D5 A4 G5 F5", "D5 A4 F5 G5 A#5 D5 A5 G5"])
long = lambda n: f"{n}!':10 {n}!':2 {n}!':4"
chop = lambda n: f"{n}!':6 {n}':2 {n}!':4 {n}!':2 {n}':2"
stab = lambda n, m: f"{n}!':3 {n}':2 {n}':1 {n}':4 {m}!':2 {n}':1 {n}':3"
STAB = " | ".join([stab("D4", "F4"), stab("D4", "E4"), stab("D4", "F4"), "D4!':3 D4':2 D4':1 D4':2 A#3!':4 C4!':4", stab("D4", "F4"), stab("D4", "E4"), stab("D4", "G4"), "A3!':3 A3!':3 A3!':2 -:8"])
PULSE = lambda a: " ".join(f"{n}{'!' * (i % 4 == 0)}':2" for i, n in enumerate(a.split()))
ROLL = " | ".join(PULSE(b) for b in ["D4 F4 A#4 F4 D4 F4 A#4 F4", "E4 G4 C5 G4 E4 G4 C5 G4", "D4 F4 A4 F4 D4 F4 D4 A4", "D4 A4 F4 A4 D4 F4 A4 D5", "D4 F4 A#4 F4 A#4 F4 D4 F4", "E4 G4 C5 G4 E4 G4 C5 G4", "A3 E4 A4 E4 A3 E4 A4 E4", "A3 E4 A4 E4 A3 E4 A4 E5"])
CHOP = ["D4!':6 F4!':6 G4!':2 F4!':2", "D4!':6 C4!':3 A3!':3 G3!':2 F3!':2", "D4!':6 F4!':6 G4!':2 F4!':2"]
RIFF = " | ".join(CHOP + ["D4!':4 F4!':2 G4!':2 A4!':4 C4!':2 A3!':2"] + CHOP + ["D4!':4 F4!':2 G4!':2 A#4!':4 A4!':2 G4!':2"])
TREAD = " | ".join([f"{n}!':2 {n}':2 {n}':2 {n}':2 {n}!':2 {n}':2 {n}':2 {n}':2" for n in ("D4", "D4", "F4", "C4", "D4", "A3", "G3")] + ["D4!':2 D4':2 F4!':2 G4!':2 A4!':4 C4!':2 A3!':2"])
BEAT = " | ".join([long("D4"), chop("D4"), long("A#3"), chop("C4"), long("D4"), "F4!':6 F4':2 F4!':4 C4!':2 C4':2", long("G3"), "A3!':6 A3':2 A3!':2 A3':2 A3!':2 A3':2", long("D4"), chop("D4"), long("A#3"), chop("C4"), long("F4"), chop("C4"), "A#3!':6 A#3!':2 C4!':6 C4!':2", "D4!':6 D4!':2 F4!':4 C4!':4"])
RISE = "G4:16 | A#4:16 | A#4:16 | D5:16 | C5:16 | E5:16 | E5:8 A5:8 | A5!:8 -:8"
QUIET = "D5:12 C5h:2 A4h:2 | F5:8 D5:8 | A5:8 G5h:4 F5h:4 | G5:12 E5:4 | F5:6 E5h:2 D5:8 | F5:8 A#5h:8 | A5:8 G5:8 | A5:8 C#6!:4 -:4"
PLUCK = [
    "D3 A3 D4 F4 A4 F4 D4 A3",
    "A#2 F3 D4 F4 A#4 F4 D4 F3",
    "F3 C4 F4 A4 C5 A4 F4 C4",
    "C3 G3 C4 E4 G4 E4 C4 G3",
    "D3 A3 D4 F4 A4 F4 D4 A3",
    "A#2 F3 D4 F4 A#4 F4 D4 F3",
    "C3 G3 E4 G4 D4 A3 F4 A4",
    "F3 C4 G3 D4 A3 E4 A4 -",
]

T = "x.x.x.x.x.x.x.x."
DRUMS = {
    0: [dict(K="X...X...x.......", A="X...............", B="....X...........", S="........o.x.X.X.", **{"3": ".........x.x....", "4": "...........x.x.x"}), dict(K="X...X...x.......", A="X...............", B="....X...........", **{"1": "........xx......", "2": "..........xx....", "3": "............xx..", "4": "..............xx"}), dict(K="X.xxX.xxX.xxX.xx", H="X...X...X...X...", S="....o.......o..."), dict(K="X.x.X.x.X.......", H="X...X...........", S="o.o.oo..mmxxX...", N="............X...")],
    4: [dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X.xx..X..X..X.X.", S="....X.......X..g", H="X.x.X.x.X.x.X.x."), dict(K="X.xx..X.x.xxX.X.", S="....X..g....X...", H="X.x.X.x.X.x.X.x."), dict(K="X.xxX.X.X...X.X.", S="....X.......X.mm", H="X.x.X.x.X...O...", B="........x......."), dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X.xx..X..X..X.X.", S="....X..g....X..g", H="X.x.X.x.X.x.X.x."), dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X.x.X.x.X.x.X.x."), dict(K="X.xxX.X.X.x.....", S="....X...xx..X.XX", H="X.x.X.x.........", **{"1": "..........xx....", "3": ".............x.."})],
    12: [dict(K="X.xxx.xxX.xxx.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X.xxx.xxX.xxx.xx", S="....X.......X..g", r="X.x.X.x.X.x.X.x."), dict(K="X.xxx.xxX.xxx.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x."), dict(K="X.xxx.xxX.xxx.xx", S="....X.......X.m.", r="X.x.X.x.X.x.X...", b="..............X."), dict(K="X.xxx.xxX.xxx.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X.xxx.xxX.xxx.xx", S="....X..g....X...", r="X.x.X.x.X.x.X.x."), dict(K="X.xxx.xxX.xxx.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x."), dict(K="X.xxX.X.X...X...", S="....X.....x.X.XX", r="X.x.X.x.........", **{"2": "........x.......", "3": ".........x......"})],
    20: [dict(K="X...x...X...x...", **{"4": "X.oox.ooX.oox.oo", "3": "......x.......x."}, S="............X...", A="X..............."), dict(K="X...x...X...x...", **{"4": "X.oox.ooX.oox.oo", "3": "......x.......xx"}, S="............X..."), dict(K="X...x...X...x...", **{"4": "X.oox.ooX.oox.oo", "3": "......x.......x."}, S="....X.......X...", B="X..............."), dict(K="X...x...X...x...", **{"4": "X.oox.ooX.oox.oo", "3": "......x.......xx"}, S="....X.......X.m."), dict(K="X.xxX.x.X.xxX.x.", S="....X.......X...", H="X.X.X.X.X.X.X.X.", A="X..............."), dict(K="X.xxX.x.X.xxX.x.", S="....X.......X.xx", H="X.X.X.X.X.X.X.X."), dict(K="X...X...X...X...", S="m.m.m.m.x.x.x.x.", H="O.......O.......", A="X..............."), dict(K="X...x.x.X.......", S="xxxxXXXXX.......", N="........X.......")],
    28: [],
    44: [dict(K="X..x.xx...X...x.", S="........X.......", N="X...x...X...x...", A="X..............."), dict(K="X..x.xx...X...x.", S="........X.....g.", N="X...x...X...x..."), dict(K="X..x.xx...X...x.", S="........X.......", N="X...x...X...x..."), dict(K="X..x.xx.X...X...", S="........X.....xx", N="X...x...X...X..."), dict(K="X..x.xx...X...x.", S="........X.......", M="X...x...X...x...", B="X..............."), dict(K="X..x.xx...X...x.", S="........X..g..g.", M="X...x...X...x..."), dict(K="X..x.xx...X...x.", S="........X.......", M="X...x...X...x..."), dict(K="X..X..X.........", A="X..X..X.........", S="........xxxxXXXX", **{"4": "............x.x."})],
    52: [],
    60: [],
    68: [dict(K="X.......x.......", p="....x.......x...", r="x.o.x.o.x.o.x.o.", A="x..............."), dict(K="X.......x.......", p="....x.......x...", r="x.o.x.o.x.o.x.o."), dict(K="X.......x.....x.", p="....x.......x...", r="x.o.x.o.x.o.x.o."), dict(K="X.......x.......", p="....x.......x...", r="x.o.x.o.x.o.x.o.", z="............x..."), dict(K="X.......x.......", R="....m.......m...", r="x.o.x.o.x.o.x.o."), dict(K="X.......x.....x.", R="....m.......m...", r="x.o.x.o.x.o.x.o."), dict(K="X.......X.X.X.X.", S="....m...o.o.o.o.", r="x.o.x.o.x...x..."), dict(K="X...X...X.......", S="ooooooooxxxxX...", N="............X...")],
}
for i in range(16):
    k = "X.x.X.xxX.x.X.xx" if i % 2 else "X.x.X.x.X.xxX.x."
    row = dict(K=k, S="....X.......X...", B="..X...X...X...X." if i % 4 == 3 else "................", H="O...O...O...O...")
    if i % 4 == 0:
        row["A"] = "X..............."
    if i == 7:
        row.update(S="....X...x.xxX.XX", B="X...............")
    if i == 15:
        row.update(K="X.x.X.x.X.......", S="....X...xx..XX..", H="O...O...........", **{"1": "..........xx....", "3": "..............xx"})
    DRUMS[28].append(row)
for i in range(8):
    row = dict(K="X.xxX.xxX.xxX.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.")
    if i % 4 == 0:
        row["A"] = "X..............."
    if i == 7:
        row.update(K="X.xxX.xxX...X...", S="....X...xxxxX.X.", B="........X...X...", r="X.x.X.x.........")
    DRUMS[52].append(row)
for i in range(8):
    row = dict(K="X.x.X.x.X.x.X.xx", S="....X.......X...", H="O...O...O...O...")
    if i % 2 == 0:
        row["A" if i % 4 else "B"] = "X..............."
    if i == 7:
        row.update(K="X...X...X...X...", S="....X...x.x.xxxx", H="O...O...........")
    DRUMS[60].append(row)
DRUMS[76] = DRUMS[4][:3]

BELL = [0]
CHAIN = {44: (0, 8), 45: (0, 8), 46: (0, 8), 47: (0, 8, 12), 48: (0, 8), 49: (0, 8), 50: (0, 8), 51: (0, 3, 6)}
SWELL = [28, 36, 52, 60, 76]
BOOM = [0, 28, 44, 60]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    out = {}
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, "saltpan") for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song)), T, "saltpan"))
    first = part(TWIN, 60) + part(ANSWER, 28)
    second = third(part(TWIN, 60), MINOR, 2)
    out["lead"] = st.solo(first, T, "saltpan-a", -0.18, song)
    out["harmony"] = st.solo(second, T, "saltpan-b", 0.42, song)
    lines = [(part(FANFARE, 0) + part(SURGE, 8), dict(brass=-18.0)), (part(STRAIN, 48), dict(strings=-17.0)), (part(CALL, 12), dict(strings=-16.5, brass=-19.0)), (part(SOLO, 52), dict(fiddle=-16.0, strings=-18.0, brass=-20.0)), (part(TWIN, 60), dict(strings=-16.0, brass=-17.0)), (part(GRIND, 4) + part(" | ".join(GRIND.split(" | ")[:3]), 76), dict(strings=-20.0)), (part(STAB, 44), dict(cellos=-18.0, bones=-20.0)), (part(ROLL, 60), dict(cellos=-16.5)), (part(BEAT, 28), dict(cellos=-18.0, bones=-20.0)), (part(RIFF, 4) + part(" | ".join(CHOP), 76), dict(cellos=-18.0, bones=-20.0)), (part(TREAD, 12), dict(cellos=-19.0))]
    out["front"] = st.front(lines, T, "saltpan")
    haul = part(HAUL, 28)
    climb = part(CLIMB, 20)
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["choir"] = st.crew(haul + climb, T, "saltpan", lift=[e for e in haul if e["at"] > song.at(35.9)])
    out["shout"] = st.yell(shouts, T, "saltpan")
    out["brass"] = st.brass([("horn", part(HORN, 28), 3, 0.95, -0.25), ("tbn", part(BONE, 28) + part(FIFTH, 28), 2, 0.95, 0.3), ("tba", part(BONE, 28), 1, 0.95, 0.1)], T, "saltpan")
    out["strings"] = st.strings([("vln", part(HIGH, 28), 2, 0.95, -0.45), ("vla", part(SPIN, 28), 2, 0.9, 0.25), ("vc", part(SPIN, 28, shift=-12), 2, 0.9, 0.45), ("vlntrem", part(RISE, 20), 2, 0.9, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.9, 0.4), ("solo", part(QUIET, 68), 1, 0.9, -0.1)], T, "saltpan")
    out["pluck"] = st.pluck([(68 + i, r) for i, r in enumerate(PLUCK)], song, T, "saltpan")
    out["iron"] = st.iron(song, T, chain=CHAIN, swell=SWELL, boom=BOOM, bell=BELL, key="saltpan")
    out["drums"] = st.kitchen(hits, T, "saltpan")
    return out


LEVEL = dict(guitars=-19.9, bass=-17.1, lead=-17.4, harmony=-23.4, choir=-24.1, shout=-22.9, brass=-16.5, strings=-15.4, pluck=-14.0, iron=-24.2, drums=-15.4)
RIDE = dict(guitars=[(0, 4, 0.5), (4, 12, 3.4), (12, 20, -1.8), (20, 28, -3.0), (28, 44, -1.6), (44, 52, 6.2), (52, 60, -1.5), (60, 68, -0.7), (76, 88, 3.4)], bass=[(0, 4, 2.0), (4, 12, -2.0), (12, 20, 4.0), (20, 44, 2.0), (44, 52, 4.0), (52, 60, 2.0), (60, 68, 4.0), (68, 76, 2.0), (76, 88, -2.0)], lead=[(28, 44, -1.0), (60, 68, -1.0)], choir=[(28, 44, -4.0)], shout=[(0, 4, -2.0), (44, 52, -5.0)], brass=[(12, 20, -2.0), (28, 44, 1.5)], strings=[(20, 28, 3.5), (28, 44, 5.0), (68, 76, 2.0)], pluck=[(68, 76, 6.0)], drums=[(4, 12, -3.6), (12, 20, 0.1), (20, 28, -2.0), (28, 44, 1.2), (44, 52, -2.7), (52, 60, -0.1), (60, 68, 1.6), (68, 76, -2.0), (76, 88, -3.6)], iron=[(44, 52, -4.0)])
SHAPE = [(4, 12, 1.8), (28, 44, 0.3), (60, 68, -0.5), (68, 76, -1.5), (76, 88, 1.8)]
