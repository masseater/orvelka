import numpy as np

from score import Song, line

song = Song(144)
MINOR = [4, 6, 7, 9, 11, 0, 2]

beat8 = lambda n: f"{n}5!s2 {n}m2 {n}m2 {n}5s2 {n}m2 {n}m2 {n}5s2 {n}m2"
wave = lambda n: f"{n}5!s4 {n}m1 {n}m1 {n}m2 {n}5s2 {n}m1 {n}m1 {n}5s2 {n}m1 {n}m1"
hang = lambda n: f"{n}5!s8 {n}5s8"
long5 = lambda n: f"{n}5!s16"
surge = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s4 {n}5s2 {n}m1 {n}m1"
R1 = "E25!s2 E2m1 E2m1 E2m2 G25s2 E2m1 E2m1 E2m2 F#25s2 G25s2"
R2 = "E25!s2 E2m1 E2m1 E2m2 D25s3 B15s3 D25s2 E2m1 E2m1"
R3 = "C25!s2 C2m1 C2m1 C2m2 G25s2 C2m1 C2m1 C2m2 F#25s2 E25s2"
R4 = "D25!s2 D2m1 D2m1 D2m2 A25s2 D2m1 D2m1 F#25s2 E25s2 D25s2"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("theme", 12, 8), ("climb", 20, 4), ("chorus", 24, 16), ("deep", 40, 8), ("duet", 48, 8), ("tide", 56, 4), ("back", 60, 3)]
LOOP = (6, 62)
HOT = (24, 40)
END = 63
LOUD = -11.0

GUITAR = {
    0: ["r16", "r16", "E25!s16", "D25!s8 B15!s4 r4"],
    4: [R1, R2, R3, R4, R1, R2, R3, "B15!s2 B1m1 B1m1 B1m2 F#25s2 B1m1 B1m1 B1m2 B15s4"],
    12: [wave("E2"), wave("E2"), wave("C2"), wave("D2"), wave("E2"), wave("G2"), wave("A1"), wave("B1")],
    20: [beat8("A1"), beat8("C2"), beat8("D2"), "B15!s4 B1m1 B1m1 B1m2 B15!s2 r6"],
    24: [surge("C2"), surge("D2"), surge("E2"), surge("G2"), surge("C2"), surge("D2"), surge("B1"), hang("B1"), surge("C2"), surge("D2"), surge("E2"), surge("G2"), surge("A1"), surge("B1"), surge("E2"), "E25!s6 E2m1 E2m1 D25s4 B15s4"],
    40: ["r16", "r16", "r16", "r16", "r16", "r16", long5("C2"), "D25!s8 B15!s4 r4"],
    48: [wave("E2"), wave("C2"), wave("G2"), wave("D2"), wave("E2"), wave("C2"), wave("A1"), "B15!s4 B1m1 B1m1 B1m2 B15s8"],
    56: [hang("C2"), hang("D2"), hang("E2"), "E25!s4 r4 D25!s4 B15!s4"],
    60: [R1, R2, R3],
}
pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    24: [pulse(n) for n in ("C2", "D2", "E1", "G1", "C2", "D2", "B1", "B1", "C2", "D2", "E1", "G1", "A1", "B1", "E1")] + ["E1s2 E1s2 E1s2 E1s2 D2s2 D2s2 B1s2 B1s2"],
    40: ["E1s14 r2", "C2s14 r2", "G1s14 r2", "D2s14 r2", "E1s14 r2", "C2s14 r2", "C2s14 r2", "D2s8 B1s6 r2"],
}

THEME = "B4!:6 E5h:2 E5:8 | D5:4 B4h:4 G4:4 A4h:4 | G4!:12 E4:4 | F#4:6 A4h:2 D5:8 | E5!:6 G5h:2 G5:8 | D5:4 B4h:4 D5:4 G5h:4 | E5!:8 C5h:4 A4h:4 | B4:8 D#5h:8"
LEADTHEME = "B4/!:6 E5/:2 E5~:8 | D5:4 B4h:4 G4:4 A4h:4 | G4~!:12 E4:4 | F#4:6 A4h:2 D5^2~:8 | E5!:6 G5h:2 G5~:8 | D5:4 B4h:4 D5:4 G5h:4 | E5^2~!:8 C5:4 A4h:4 | B4~:8 D#5/~:8"
HAUL = "E4@a:8 G4!h@a:8 | A4!@a:8 F#4h@a:4 D4h@a:4 | E4@o:6 D4h@o:2 B3h@o:8 | D4@o:8 G4!h@o:8 | G4@a:6 A4h@a:2 G4h@a:4 E4h@a:4 | F#4@a:12 D4h@a:4 | F#4!@o:16 | D#4h@o:12 -:4 | E4@a:8 G4!h@a:8 | A4!@a:8 F#4h@a:4 A4h@a:4 | G4!@a:8 E4h@a:8 | D4@o:8 G4h@o:8 | A4!@a:6 G4h@a:2 E4h@a:8 | F#4@a:8 D#4h@a:4 F#4h@a:4 | E4!@o:16 | E4h@o:12 -:4"
HORN = "E4!:8 G4:8 | A4!:8 F#4:4 D4:4 | E4!:6 D4:2 B3:8 | D4:8 G4:8 | G4!:6 A4:2 G4:4 E4:4 | F#4:12 D4:4 | F#4!:16 | D#4:12 -:4 | E4!:8 G4:8 | A4!:8 F#4:4 A4:4 | G4!:8 E4:8 | D4:8 G4:8 | A4!:6 G4:2 E4:8 | F#4:8 D#4:4 F#4:4 | E4!:16 | E4:12 -:4"
ROOT = "C3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | G2!:14 -:2 | C3!:14 -:2 | D3!:14 -:2 | B2!:14 -:2 | B2!:14 -:2 | C3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | G2!:14 -:2 | A2!:14 -:2 | B2!:14 -:2 | E3!:14 -:2 | E3!:8 D3!:4 B2!:4"
FIFTH = "G3!:14 -:2 | A3!:14 -:2 | B3!:14 -:2 | D3!:14 -:2 | G3!:14 -:2 | A3!:14 -:2 | F#3!:14 -:2 | F#3!:14 -:2 | G3!:14 -:2 | A3!:14 -:2 | B3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | F#3!:14 -:2 | B3!:14 -:2 | B3!:8 A3!:4 F#3!:4"
CALLS = "E3!:6 B3h:10 | -:16 | G3!:6 D4h:10 | A3:8 -:8"
DEEP = "E3:6 B3h:10 | C4:8 B3h:4 G3h:4 | D3:6 G3h:2 B3:8 | A3:12 F#3:4 | E3:6 B3h:10 | E4:8 D4h:4 B3h:4 | C4!:8 G4h:8 | F#4!:8 D#4h:8"
CLIMB = "A3@o:16 | C4h@o:16 | D4h@o:8 F#4h@a:8 | F#4!@a:8 -:8"
VIOLIN = "G5!:8 C6h:8 | A5:8 D6h:8 | G5!:8 B5h:8 | B5:8 D6h:8 | E6!:8 C6h:8 | D6:8 A5h:8 | B5!:16 | D#6:12 -:4 | G5!:8 C6h:8 | A5:8 D6h:8 | B5!:8 G5h:8 | B5:8 D6h:8 | C6!:8 E6h:8 | D#6:8 F#6h:8 | G6!:16 | E6h:12 -:4"
RUN = lambda a: " ".join(f"{n}':2" for n in a.split())
SPIN = " | ".join(RUN(b) for b in ["C4 G4 C5 E5 C5 G4 E4 G4", "D4 A4 D5 F#5 D5 A4 F#4 A4", "E4 B4 E5 G5 E5 B4 G4 B4", "D4 G4 B4 D5 B4 G4 D4 G4", "C4 G4 C5 E5 C5 G4 E4 G4", "D4 A4 D5 F#5 D5 A4 F#4 A4", "B3 F#4 B4 D#5 B4 F#4 D#4 F#4", "B3 F#4 B4 D#5 B4 F#4 D#4 F#4", "C4 G4 C5 E5 C5 G4 E4 G4", "D4 A4 D5 F#5 D5 A4 F#4 A4", "E4 B4 E5 G5 E5 B4 G4 B4", "D4 G4 B4 D5 B4 G4 D4 G4", "C4 A4 C5 E5 C5 A4 E4 A4", "B3 F#4 B4 D#5 B4 F#4 D#4 F#4", "E4 B4 E5 G5 E5 B4 G4 B4", "E4 B4 E5 G5 D4 A4 B3 F#4"])
UNDER = "E3:16 | G3:8 D3h:8 | E3:16 | D3:8 A3h:8 | B3:16 | B3:8 G3h:8 | C4:8 E3h:8 | F#3:16"
DAWN = "E5:16 | G5h:16 | E5!:8 B5h:8 | F#5:4 -:12"
SURGE = "E5!:12 D5h:4 | B4:8 D5h:8 | C5:8 E5h:4 G5h:4 | F#5!:8 D#5h:8"
EBB = "E5!:8 G5h:8 | F#5!:8 A5h:8 | B5!:12 G5h:4 | B5:4 -:12"
STAIR = "A4!:6 B4h:2 C5:4 E5h:4 | E5!:6 D5h:2 E5:4 G5h:4 | F#5!:6 E5h:2 F#5:4 A5h:4 | B5!:8 -:8"
chop = lambda n: f"{n}!':6 {n}':2 {n}!':4 {n}!':2 {n}':2"
CHOP = ["E4!':2 E4':2 E4':2 G4!':2 E4':2 E4':2 F#4!':2 G4!':2", "E4!':2 E4':2 E4':2 D4!':3 B3!':3 D4!':2 E4':2", "C4!':2 C4':2 C4':2 G4!':2 C4':2 C4':2 F#4!':2 E4!':2"]
RIFF = " | ".join(CHOP + ["D4!':2 D4':2 D4':2 A4!':2 D4':2 F#4!':2 E4!':2 D4!':2"] + CHOP + ["B3!':2 B3':2 B3':2 F#4!':2 B3':2 B3':2 B3!':4"])
TREAD = " | ".join(f"{n}!':4 {n}':2 {n}':2 {n}!':2 {n}':2 {n}!':2 {n}':2" for n in ("E4", "E4", "C4", "D4", "E4", "G3", "A3", "B3"))
BEAT = " | ".join([chop(n) for n in ("C4", "D4", "E4", "G3", "C4", "D4", "B3")] + ["B3!':8 B3!':8"] + [chop(n) for n in ("C4", "D4", "E4", "G3", "A3", "B3", "E4")] + ["E4!':6 E4':2 D4!':4 B3!':4"])
RISE = "A4:16 | C5:16 | D5:8 F#5:8 | F#5!:8 -:8"
DUET = "E5/!:6 B5/:2 B5~:8 | G5:6 E5h:2 C5~:8 | D5!:6 G5h:2 B5~:8 | A5:6 F#5h:2 D5~:8 | E5!:2 F#5h:2 G5:4 B5^2~:8 | C6:4 B5h:2 G5h:2 E5:4 G5h:4 | A5!:2 E5h:2 C5:2 E5h:2 A5:4 C6h:4 | B5^2~!:16"
UPPER = "G5/!:6 E6/:2 E6~:8 | C6:6 G5h:2 E5~:8 | G5!:6 B5h:2 D6~:8 | F#5:6 D5h:2 F#5~:8 | G5!:2 A5h:2 B5:4 E6^2~:8 | E6:4 D6h:2 C6h:2 G5:4 C6h:4 | C6!:2 A5h:2 E5:2 A5h:2 C6:4 E6h:4 | D#6^2~!:16"
ANSWER = "-:16 | -:16 | -:8 E5:2 G5h:2 B5:4 | D6^2~:12 -:4 | -:16 | -:8 A5:2 D6h:2 F#5:4 | B5~:12 -:4 | F#5:4 D#5h:4 B4:4 F#5h:4 | G5!:4 E5h:4 C5:8 | A5:4 F#5h:4 D5:8 | E5:2 G5h:2 B5^2~:12 | D6:4 B5h:4 G5:8 | A5:4 C6h:4 E6~:8 | D#6:8 B5h:8 | E6^2~!:16 | E6v:10 -:6"
PLUCK = ["E3 B3 E4 G4 B4 G4 E4 B3", "C3 G3 E4 G4 B4 G4 E4 G3", "G2 D3 B3 D4 G4 D4 B3 D3", "D3 A3 D4 F#4 A4 F#4 D4 A3", "E3 B3 E4 G4 B4 G4 E4 B3", "C3 G3 E4 G4 B4 G4 E4 G3"]
SHOUT = {23: [(8, "E4", "e", 3), (12, "B3", "o", 3)], 59: [(8, "F#4", "e", 3), (12, "B3", "o", 3)]}

SWELL = [2, 4, 24, 48, 56, 60]
BOOM = [0, 2, 24, 32, 40, 44, 56, 58]
BELL = [0, 40, 44]
CHAIN = {}
TIMP = [(0, 0, 40, 0.5), (1, 0, 40, 0.5), (2, 0, 40, 0.7), (3, 8, 47, 0.7), (3, 12, 47, 0.8), (40, 0, 40, 0.45), (42, 0, 43, 0.45), (44, 0, 40, 0.55), (46, 0, 48, 0.7), (47, 0, 50, 0.8), (47, 8, 47, 0.8), (23, 0, 47, 0.8)]

DRUMS = {
    0: [dict(A="o..............."), dict(z="........o......."), dict(K="X...............", B="X...............", **{"4": "............x.x."}), dict(K="X.......X.......", N="X...............", S="....mmxxX.xxXXXX", **{"4": ".........x......"})],
    4: [dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X...X...X...X...", A="X..............."), dict(K="X.xx..X..X..X.xx", S="....X.......X..g", H="X...X...X...X..."), dict(K="X.xx..X.x.xxX.X.", S="....X..g....X...", H="X...X...X...X..."), dict(K="X.xx..X.x.X.X.X.", S="....X.......X.mm", H="X...X...X...X..."), dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X...X...X...X...", B="X..............."), dict(K="X.xx..X..X..X.xx", S="....X..g....X..g", H="X...X...X...X..."), dict(K="X.xx..X.x.xxX.X.", S="....X.......X...", H="X...X...X...X..."), dict(K="X.xx..X.X...X...", S="....X...x.xxX.XX", H="X...X...........", **{"2": ".........x......"})],
    12: [dict(K="X.x.X.x.X.x.X.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X.x.X.x.X.x.X.xx", S="....X.......X..g", r="X.x.X.x.X.x.X.x."), dict(K="X.x.X.x.X.x.X.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x."), dict(K="X.x.X.x.X.x.X.xx", S="....X..g....X...", r="X.x.X.x.X.x.X...", b="..............X."), dict(K="X.x.X.x.X.x.X.xx", S="....X.......X...", r="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X.x.X.x.X.x.X.xx", S="....X.......X..g", r="X.x.X.x.X.x.X.x."), dict(K="X.x.X.x.X.x.X.xx", S="....X..g....X...", r="X.x.X.x.X.x.X.x."), dict(K="X.x.X.x.X...X...", S="....X...xx.xX.XX", r="X.x.X.x.........", **{"1": "..........x....."})],
    20: [dict(K="X.xxX.xxX.xxX.xx", S="....X.......X...", H="O...O...O...O...", A="X..............."), dict(K="X.xxX.xxX.xxX.xx", S="....X.......X...", H="O...O...O...O..."), dict(K="XxxxXxxxXxxxXxxx", S="x.x.x.x.x.x.x.xx", B="X.......X......."), dict(K="X...x...X.......", S="XxxxXxxxX.......", N="........X.......")],
    24: [],
    40: [dict(K="X...............", p="....o.......o...", **{"4": "........o.....o."}), dict(K="X...............", p="....o.......o...", **{"4": "........o.....oo"}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m.....o."}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m...o.o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..oo"}), dict(K="X...x...X...x...", **{"4": "X..oo.o.X..oo.o.", "3": "......m.......mm"}, B="X..............."), dict(K="X...X...X...X...", S="mmmmxxxxX...XXXX", N="X.......X.......")],
    48: [],
    56: [dict(K="X.........x.....", S="........X.......", H="O...O...O...O...", A="X..............."), dict(K="X.........x...x.", S="........X.......", H="O...O...O...O..."), dict(K="X.........x.....", S="........X.....xx", H="O...O...O...O...", B="X..............."), dict(K="X.......X...X...", S="....mmxxX...XXXX", N="X.......X...X...")],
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
    DRUMS[48].append(row)
DRUMS[60] = DRUMS[4][:3]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "whalefall"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song), 28), T, name))
    out["lead"] = st.solo(part(ANSWER, 24), T, name + "-a", -0.22, song)
    out["front"] = st.front([(part(DAWN, 0), dict(fiddle=-19.0)), (part(SURGE, 8), dict(strings=-17.5, brass=-20.0)), (part(EBB, 56), dict(fiddle=-16.0, strings=-18.0)), (part(LEADTHEME, 12), dict(fiddle=-15.0, strings=-17.0)), (part(DUET, 48), dict(strings=-16.5)), (part(UPPER, 48), dict(fiddle=-19.0)), (part(STAIR, 20), dict(fiddle=-17.5, strings=-18.5, brass=-20.5)), (part(RIFF, 4) + part(" | ".join(CHOP), 60), dict(cellos=-18.0, bones=-20.0)), (part(BEAT, 24), dict(cellos=-19.0, bones=-21.0)), (part(TREAD, 12), dict(cellos=-19.0))], T, name)
    haul = part(HAUL, 24)
    out["choir"] = st.crew(haul + part(CLIMB, 20), T, name, lift=[e for e in haul if e["at"] > song.at(31.9)])
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["shout"] = st.yell(shouts, T, name)
    out["brass"] = st.brass([("horn", part(HORN, 24) + part(CALLS, 0) + part(DEEP, 40), 3, 0.95, -0.3), ("tbn", part(ROOT, 24), 2, 0.95, 0.3), ("tbn", part(FIFTH, 24), 2, 0.92, 0.1), ("tba", part(ROOT, 24), 1, 0.95, 0.1)], T, name)
    out["strings"] = st.strings([("vln", part(VIOLIN, 24) + part(THEME, 12), 3, 0.97, -0.45), ("vla", part(SPIN, 24), 2, 0.95, 0.2), ("vc", part(THEME, 12, shift=-12) + part(UNDER, 40), 2, 0.95, 0.45), ("vlntrem", part(RISE, 20), 2, 0.95, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.95, 0.4)], T, name)
    out["pluck"] = st.pluck([(40 + i, r) for i, r in enumerate(PLUCK)], song, T, name)
    out["iron"] = st.iron(song, T, chain=CHAIN, swell=SWELL, boom=BOOM, bell=BELL, timpani=TIMP, key=name)
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    out["drums"] = st.kitchen(hits, T, name)
    return out


LEVEL = dict(guitars=-21.3, bass=-18.4, lead=-21.3, choir=-25.1, shout=-19.6, brass=-16.7, strings=-14.8, pluck=-18.5, iron=-22.5, drums=-15.7)
RIDE = dict(guitars=[(0, 4, -3.5), (4, 12, 0.8), (12, 20, -0.4), (20, 24, -2.0), (24, 40, -1.1), (48, 56, -3.0), (56, 60, 2.5), (60, 72, 0.8)], bass=[(0, 20, 2.0), (20, 24, 4.0), (48, 56, 2.0), (56, 60, -2.0), (60, 72, 2.0)], choir=[(20, 24, -2.0), (24, 40, -4.0)], shout=[(20, 24, -2.0), (56, 60, 3.0)], brass=[(0, 4, 4.0), (24, 40, 1.0), (40, 48, 2.0)], strings=[(20, 24, -2.0), (24, 40, 6.0), (40, 48, 2.0)], drums=[(0, 4, 2.0), (4, 12, -3.0), (12, 20, 1.5), (20, 24, -1.9), (24, 40, 1.4), (40, 48, -2.0), (48, 56, -1.2), (56, 60, -5.7), (60, 72, -3.0)], iron=[(56, 60, -3.0)])
SHAPE = [(4, 12, 2.0), (12, 20, -1.0), (24, 40, 0.7), (60, 72, 2.0)]
