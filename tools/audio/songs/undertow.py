import numpy as np

from score import Song, line

song = Song(124)

sway = lambda n: f"{n}5!s6 {n}m1 {n}m1 {n}5s6 {n}m1 {n}m1"
swell = lambda n: f"{n}5!s3 {n}m1 {n}m1 {n}m1 {n}5s2 {n}5s3 {n}m1 {n}m1 {n}m1 {n}5s2"
tramp = lambda n, m: f"{n}5!s3 {n}5s3 {n}5s2 {n}m1 {n}m1 {n}m2 {m}5s4"
eighths = lambda n: " ".join([f"{n}m2"] * 8)
R1 = "E25!s3 E2m1 E2m1 E2m1 G25s2 E2m1 E2m1 E2m1 E2m1 A25s2 G25s2"
R2 = "E25!s3 E2m1 E2m1 E2m1 G25s2 E2m1 E2m1 D25s2 B15s4"
R3 = "C25!s3 C2m1 C2m1 C2m1 E25s2 C2m1 C2m1 C2m1 C2m1 G25s2 E25s2"
R4 = "A15!s3 A1m1 A1m1 A1m1 E25s2 A1m1 A1m1 D25s2 B15s2 D25s2"
R7 = "C25!s3 C2m1 C2m1 C2m1 C25s2 D25!s3 D2m1 D2m1 D2m1 D25s2"
R8 = "B15!s3 B15s3 B15s2 B1m1 B1m1 B1m1 B1m1 B15s4"

SECTIONS = [("intro", 0, 4), ("riff", 4, 8), ("theme", 12, 8), ("climb", 20, 4), ("chorus", 24, 16), ("deep", 40, 8), ("tide", 48, 8), ("back", 56, 3)]
LOOP = (6, 58)
HOT = (24, 40)
END = 59
LOUD = -11.0

GUITAR = {
    0: ["r16", "r16", "E25!s14 r2", "A15!s8 B15!s4 r4"],
    4: [R1, R2, R3, R4, R1, R2, R7, R8],
    12: [sway("E2"), sway("E2"), sway("D2"), sway("A1"), sway("E2"), sway("G1"), sway("D2"), "B15!s6 B1m1 B1m1 B15s4 B1m1 B1m1 B1m1 B1m1"],
    20: [eighths("G1"), eighths("A1"), "C25!s2 C2m1 C2m1 C2m2 C2m2 C25s2 C2m1 C2m1 C2m2 C2m2", "B15!s4 B1m2 B1m2 B15!s2 r6"],
    24: [swell(n) for n in ("E2", "G1", "D2", "A1", "E2", "G1", "B1", "D2", "E2", "G1", "D2", "A1", "C2", "D2", "E2")] + ["E25!s6 E25s2 D25s4 B15s4"],
    40: ["r16", "r16", "r16", "r16", "r16", "r16", "D25!s14 r2", "B15!s8 B15!s4 r4"],
    48: [tramp("E2", "G2"), tramp("D2", "F#2"), tramp("C2", "E2"), tramp("D2", "A2"), tramp("E2", "D2"), tramp("G1", "D2"), tramp("A1", "E2"), "B15!s3 B15s3 B15s2 r8"],
    56: [R1, R2, R3],
}
pulse = lambda n: " ".join([f"{n}s2"] * 8)
BASS = {
    24: [pulse(n) for n in ("E1", "G1", "D2", "A1", "E1", "G1", "B1", "D2", "E1", "G1", "D2", "A1", "C2", "D2", "E1")] + ["E1s2 E1s2 E1s2 E1s2 D2s2 D2s2 B1s2 B1s2"],
    40: [f"{n}s14 r2" for n in ("E1", "A1", "E1", "A1", "C2", "G1", "D2")] + ["B1s12 r4"],
}

CALL = "E4!:6 B4h:10 | D5:6 C#5h:2 B4:8 | E5!:6 D5h:2 B4:8 | A4:8 B4h:4 -:4"
OST = "E5!':3 B4':3 E5':2 G5!':3 G5':3 E5':2 | E5!':3 B4':3 E5':2 D5!':3 B4':3 A4':2 | E5!':3 C5':3 E5':2 G5!':3 G5':3 E5':2 | E5!':3 C#5':3 E5':2 A5!':3 A5':3 B5':2 | G5!':3 E5':3 G5':2 B5!':3 G5':3 E5':2 | E5!':3 B4':3 E5':2 D5!':3 F#5':3 E5':2 | C5!':3 G4':3 C5':2 D5!':3 A4':3 D5':2 | D#5!':3 B4':3 D#5':2 F#5!:8"
CHOP = ["E4!':3 E4':3 G4!':2 E4':2 E4':2 A4!':2 G4!':2", "E4!':3 E4':3 G4!':2 E4':2 D4!':2 B3!':4", "C4!':3 C4':3 E4!':2 C4':2 C4':2 G4!':2 E4!':2"]
RIFF = " | ".join(CHOP + ["A3!':3 A3':3 E4!':2 A3':2 D4!':2 B3!':2 D4!':2", CHOP[0], CHOP[1], "C4!':3 C4':3 C4!':2 D4!':3 D4':3 D4!':2", "B3!':3 B3!':3 B3!':2 B3':2 B3':2 B3!':4"])
THEME = "E5!:6 F#5h:2 G5:8 | F#5:4 E5h:4 D5:4 B4h:4 | D5!:6 E5h:2 F#5:8 | E5:6 C#5h:2 A4:4 C#5h:4 | E5!:6 F#5h:2 G5:4 B5h:4 | B5:6 A5h:2 G5:8 | A5!:6 G5h:2 F#5:4 D5h:4 | F#5!:8 D#5h:4 B4h:4"
TREAD = " | ".join(f"{n}!':6 {n}':2 {n}!':6 {n}':2" for n in ("E4", "E4", "D4", "A3", "E4", "G3", "D4", "B3"))
STAIR = "G4!:6 A4h:2 B4:4 D5h:4 | E5!:6 C#5h:2 E5:4 A5h:4 | G5!:6 E5h:2 G5:4 C6h:4 | B5!:8 -:8"
RISE = "G4:16 | A4:16 | C5:8 E5:8 | D#5!:8 -:8"
CLIMB = "G3@o:16 | A3h@o:16 | C4h@o:8 E4h@a:8 | D#4!@a:8 -:8"
HAUL = "E4!@a:6 F#4h@a:2 G4@o:4 E4h@o:4 | B4!@a:6 A4h@a:2 G4@o:8 | A4!@a:6 F#4h@a:2 D4@o:4 F#4h@o:4 | E4@o:12 C#4h@o:4 | E4!@a:6 F#4h@a:2 G4@o:4 B4h@a:4 | B4!@a:6 A4h@a:2 G4@o:8 | F#4@o:6 E4h@o:2 F#4@a:4 D4h@o:4 | A4!@a:12 -:4 | E4!@a:6 F#4h@a:2 G4@o:4 E4h@o:4 | B4!@a:6 A4h@a:2 G4@o:8 | A4!@a:6 B4h@a:2 A4@o:4 F#4h@o:4 | E4@o:8 A4h@a:8 | G4!@a:6 A4h@a:2 G4@o:4 E4h@o:4 | F#4@o:8 A4h@a:8 | B4!@a:16 | E4!@o:14 -:2"
HORN = "E4!:6 F#4:2 G4:4 E4:4 | B4!:6 A4:2 G4:8 | A4!:6 F#4:2 D4:4 F#4:4 | E4:12 C#4:4 | E4!:6 F#4:2 G4:4 B4:4 | B4!:6 A4:2 G4:8 | F#4:6 E4:2 F#4:4 D4:4 | A4!:12 -:4 | E4!:6 F#4:2 G4:4 E4:4 | B4!:6 A4:2 G4:8 | A4!:6 B4:2 A4:4 F#4:4 | E4:8 A4:8 | G4!:6 A4:2 G4:4 E4:4 | F#4:8 A4:8 | B4!:16 | E4!:14 -:2"
HIGH = "E6!:8 B5h:8 | B5:8 D6h:8 | F#6!:8 D6h:8 | C#6:8 E6h:8 | E6!:8 G6h:8 | G6:8 D6h:8 | D6!:8 F#6h:8 | F#6!:8 A5h:8 | E6!:8 B5h:8 | B5:8 D6h:8 | D6!:8 F#6h:8 | E6:8 C#6h:8 | E6!:8 G6h:8 | F#6:8 D6h:8 | G6!:16 | E6:14 -:2"
RUN = lambda a: " ".join(f"{n}':2" for n in a.split())
SPIN = " | ".join(RUN(b) for b in ["E4 B4 E5 B4 E4 B4 E5 B4", "G3 D4 G4 D4 B3 D4 G4 D4", "D4 A4 D5 A4 D4 A4 F#4 A4", "A3 E4 A4 E4 C#4 E4 A4 E4", "E4 B4 E5 B4 G4 B4 E5 B4", "G3 D4 G4 D4 B3 D4 G4 D4", "B3 F#4 B4 F#4 D4 F#4 B4 F#4", "D4 A4 D5 A4 F#4 A4 D5 A4", "E4 B4 E5 B4 E4 B4 E5 B4", "G3 D4 G4 D4 B3 D4 G4 D4", "D4 A4 D5 A4 F#4 A4 D5 A4", "A3 E4 A4 E4 C#4 E4 A4 E4", "C4 G4 C5 G4 E4 G4 C5 G4", "D4 A4 D5 A4 F#4 A4 D5 A4", "E4 B4 E5 B4 G4 B4 E5 B4", "E4 B4 G4 E4 B3 E4 G4 E4"])
ROOT = "E3!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | E3!:14 -:2 | G2!:14 -:2 | B2!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | G2!:14 -:2 | D3!:14 -:2 | A2!:14 -:2 | C3!:14 -:2 | D3!:14 -:2 | E3!:14 -:2 | E3!:8 D3!:4 B2!:4"
FIFTH = "B3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | B3!:14 -:2 | D3!:14 -:2 | F#3!:14 -:2 | A3!:14 -:2 | B3!:14 -:2 | D3!:14 -:2 | A3!:14 -:2 | E3!:14 -:2 | G3!:14 -:2 | A3!:14 -:2 | B3!:14 -:2 | B3!:8 A3!:4 F#3!:4"
chop = lambda n: f"{n}!':6 {n}!':2 {n}!':6 {n}!':2"
BEAT = " | ".join([chop(n) for n in ("E4", "G3", "D4", "A3", "E4", "G3", "B3", "D4", "E4", "G3", "D4", "A3", "C4", "D4", "E4")] + ["E4!':6 E4!':2 D4!':4 B3!':4"])
AIR = "B4:6 E5h:2 G5:8 | E5:8 C#5h:4 A4h:4 | B4:6 D5h:2 G5:8 | A5:8 E5h:4 C#5h:4 | E5:6 G5h:2 C6:8 | B5:8 G5h:4 D5h:4 | F#5!:8 A5h:8 | B5!:8 F#5h:4 -:4"
UNDER = "G3:16 | E3:16 | G3:16 | E3:8 C#3h:8 | E3:16 | D3:8 G3h:8 | F#3:8 A3h:8 | F#3:12 -:4"
CALLS = "E3!:6 B3h:10 | A3:16 | E3:16 | A3:8 C#4h:8 | G3:16 | B3:16 | A3!:16 | B3!:12 -:4"
STRAIN = "B4!:4 B4h:4 E5:8 | F#5:4 G5h:4 F#5:4 E5h:4 | G5!:12 E5:4 | F#5:8 D5h:4 -:4 | B4!:4 E5h:4 G5:8 | B5:6 A5h:2 G5:8 | A5!:6 G5h:2 E5:4 C#5h:4 | F#5!:8 -:8"
OVER = "G5!:8 B5h:8 | D6:8 A5h:8 | C6!:8 G5h:8 | A5:8 F#5h:4 -:4 | G5!:8 B5h:8 | D6:8 B5h:8 | C#6!:8 A5h:8 | D#6!:8 -:8"
stamp = lambda n, m: f"{n}!':3 {n}!':3 {n}!':2 {n}':1 {n}':3 {m}!':4"
STAMP = " | ".join([stamp("E4", "G4"), stamp("D4", "F#4"), stamp("C4", "E4"), stamp("D4", "A4"), stamp("E4", "D4"), stamp("G3", "D4"), stamp("A3", "E4"), "B3!':3 B3!':3 B3!':2 -:8"])
PLUCK = ["E3 B3 E4 G4 B4 G4 E4 B3", "A2 E3 A3 C#4 E4 C#4 A3 E3", "E3 B3 E4 G4 B4 G4 E4 B3", "A2 E3 A3 C#4 E4 C#4 A3 E3", "C3 G3 C4 E4 G4 E4 C4 G3", "G2 D3 B3 D4 G4 D4 B3 D3"]
SHOUT = {23: [(8, "F#4", "e", 3), (12, "B3", "o", 3)], 55: [(8, "F#4", "e", 3), (12, "B3", "o", 3)]}

SWELL = [2, 4, 12, 24, 48, 56]
BOOM = [0, 2, 12, 24, 32, 40, 44, 48, 52]
BELL = [0, 40, 44]
TIMP = [(0, 0, 40, 0.5), (1, 0, 40, 0.5), (2, 0, 40, 0.7), (3, 0, 45, 0.7), (3, 8, 47, 0.8), (3, 12, 47, 0.85), (23, 0, 47, 0.8), (40, 0, 40, 0.45), (42, 0, 40, 0.45), (44, 0, 48, 0.5), (46, 0, 50, 0.7), (47, 0, 47, 0.8), (47, 8, 47, 0.85)]

DRUMS = {
    0: [dict(A="o...............", **{"4": "o..o..o.o......."}), dict(z="........o.......", **{"4": "o..o..o.o...o.o."}), dict(K="X..X..X.X..X..X.", A="X...............", H="X...X...X...X...", S="........o......."), dict(K="X.......X.......", N="X...............", S="....mmxxX.xxXXXX", **{"4": ".........x......"})],
    4: [dict(K="X..xxxX.xxxxX.X.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", A="X..............."), dict(K="X..xxxX.xxX.X...", S="....X.......X..g", H="X.x.X.x.X.x.X.x."), dict(K="X..xxxX.xxxxX.X.", S="....X..g....X...", H="X.x.X.x.X.x.X.x."), dict(K="X..xxxX.xxX.X.X.", S="....X.......X.mm", H="X.x.X.x.X.x.X..."), dict(K="X..xxxX.xxxxX.X.", S="....X.......X...", H="X.x.X.x.X.x.X.x.", B="X..............."), dict(K="X..xxxX.xxX.X...", S="....X..g....X..g", H="X.x.X.x.X.x.X.x."), dict(K="X..xxxX.X..xxxX.", S="....X.......X...", H="X.x.X.x.X.x.X.x."), dict(K="X..X..X.xxxxX...", S="....X...x.xxX.XX", H="X...X...........", **{"2": ".........x......"})],
    12: [],
    20: [dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O...", A="X..............."), dict(K="X.x.X.x.X.x.X.x.", S="....X.......X...", H="O...O...O...O..."), dict(K="X.xxX.xxX.xxX.xx", S="x.x.x.x.x.x.x.xx", B="X.......X......."), dict(K="X...x...X.......", S="XxxxXxxxX.......", N="........X.......")],
    24: [],
    40: [dict(K="X...............", p="....o.......o...", **{"4": "........o.....o."}), dict(K="X...............", p="....o.......o...", **{"4": "........o.....oo"}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m.....o."}), dict(K="X.........x.....", p="....o.......o...", **{"4": "........m...o.o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..o."}), dict(K="X.......x.x.....", r="x...x...x...x...", **{"4": "X..o..o.X..o..oo"}), dict(K="X...x...X...x...", **{"4": "X..oo.o.X..oo.o.", "3": "......m.......mm"}, B="X..............."), dict(K="X...X...X...X...", S="mmmmxxxxX...XXXX", N="X.......X.......")],
    48: [],
}
for i in range(8):
    row = dict(K="X.....xxX.....xx" if i % 2 else "X.....x.X..x..x.", S="....X.......X...", r="X.x.X.x.X.x.X.x.")
    if i % 4 == 0:
        row["A" if i == 0 else "B"] = "X..............."
    if i % 2:
        row["S"] = "....X.......X..g"
    if i == 7:
        row.update(K="X.....x.X...X...", S="....X...xx.xX.XX", r="X.x.X.x.........", **{"1": "..........x....."})
    DRUMS[12].append(row)
for i in range(16):
    row = dict(K="X..xxxX.X..xxxXx" if i % 2 else "X..xxxX.X..xxxX.", S="....X.......X...", H="O...O...O...O...")
    if i % 4 == 0:
        row["A" if i % 8 == 0 else "B"] = "X..............."
    if i == 7:
        row.update(S="....X...x.xxX.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"2": ".........x......"})
    if i == 15:
        row.update(S="....X...xx.xX.XX", H="O...O...........", K="X.x.X.x.X...X...", **{"1": "..........x....."})
    DRUMS[24].append(row)
for i in range(8):
    row = dict(K="X..X..X.x.x.X...", N="X.......X.......", S="....X.......X..." if i > 3 else "............X...", **{"4": "X..X..X.oo.oX.o." if i % 2 else "X..X..X.oo..X.o."})
    if i % 4 == 0:
        row["A" if i == 0 else "B"] = "X..............."
    if i == 7:
        row = dict(K="X..X..X.........", A="X..X..X.........", S="........xxxxXXXX", **{"4": "............x.x."})
    DRUMS[48].append(row)
DRUMS[56] = DRUMS[4][:3]


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "undertow"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(st.riffs(st.merge(GUITAR, BASS), song), 28), T, name))
    back = " | ".join(OST.split(" | ")[:3])
    out["front"] = st.front([(part(CALL, 0), dict(brass=-18.0)), (part(OST, 4) + part(back, 56), dict(strings=-18.0)), (part(RIFF, 4) + part(" | ".join(CHOP), 56), dict(cellos=-18.0, bones=-20.0)), (part(THEME, 12), dict(fiddle=-16.5, strings=-16.5, brass=-19.5)), (part(TREAD, 12), dict(cellos=-19.0)), (part(STAIR, 20), dict(fiddle=-17.5, strings=-18.5, brass=-20.5)), (part(BEAT, 24), dict(cellos=-19.0, bones=-21.0)), (part(AIR, 40), dict(fiddle=-15.5)), (part(STRAIN, 48), dict(strings=-17.0, brass=-17.5)), (part(OVER, 48), dict(fiddle=-19.0)), (part(STAMP, 48), dict(cellos=-17.5, bones=-18.5))], T, name)
    haul = part(HAUL, 24)
    out["choir"] = st.crew(haul + part(CLIMB, 20), T, name, lift=[e for e in haul if e["at"] > song.at(31.9)])
    shouts = [dict(at=song.at(b, s), dur=d * song.step, note=st.number(n), mods="!v", bend=0, vowel=v) for b, row in SHOUT.items() for s, n, v, d in row]
    out["shout"] = st.yell(shouts, T, name)
    out["brass"] = st.brass([("horn", part(HORN, 24) + part(CALLS, 40), 3, 0.95, -0.3), ("tbn", part(ROOT, 24), 2, 0.95, 0.3), ("tbn", part(FIFTH, 24), 2, 0.92, 0.1), ("tba", part(ROOT, 24), 1, 0.95, 0.1)], T, name)
    out["strings"] = st.strings([("vln", part(HIGH, 24), 3, 0.97, -0.45), ("vla", part(SPIN, 24), 2, 0.95, 0.2), ("vc", part(SPIN, 24, shift=-12) + part(UNDER, 40), 2, 0.95, 0.45), ("vlntrem", part(RISE, 20), 2, 0.95, -0.4), ("vctrem", part(RISE, 20, shift=-12), 2, 0.95, 0.4)], T, name)
    out["pluck"] = st.pluck([(40 + i, r) for i, r in enumerate(PLUCK)], song, T, name)
    out["iron"] = st.iron(song, T, chain={}, swell=SWELL, boom=BOOM, bell=BELL, timpani=TIMP, key=name)
    hits = [h for b, rows in DRUMS.items() for i, r in enumerate(rows) for h in st.kit.beat(song, b + i, r)]
    out["drums"] = st.kitchen(hits, T, name)
    return out


LEVEL = dict(guitars=-21.3, bass=-18.4, choir=-25.1, shout=-20.5, brass=-16.7, strings=-14.8, pluck=-16.5, iron=-22.5, drums=-15.7)
RIDE = dict(guitars=[(0, 4, -3.5), (4, 12, 1.2), (12, 20, -1.0), (20, 24, -2.0), (24, 40, -1.2), (48, 56, 2.0), (56, 64, 1.2)], bass=[(0, 20, 2.0), (20, 24, 4.0), (48, 56, 2.0), (56, 64, 2.0)], choir=[(20, 24, -2.0), (24, 40, -4.0)], shout=[(20, 24, -2.0)], brass=[(24, 40, 1.0), (40, 48, 2.0)], strings=[(20, 24, -2.0), (24, 40, 6.0), (40, 48, 2.0)], drums=[(0, 4, 2.0), (4, 12, -2.0), (12, 20, 0.5), (20, 24, -1.9), (24, 40, 1.4), (40, 48, -2.0), (48, 56, -2.0), (56, 64, -2.0)])
SHAPE = [(4, 12, 1.8), (24, 40, 0.5), (40, 48, -1.0), (56, 64, 1.8)]
