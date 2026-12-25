from score import Song, line
from soft import cells

song = Song(84)

SECTIONS = [("intro", 0, 2), ("quay", 2, 8), ("tide", 10, 8), ("crew", 18, 8), ("lamp", 26, 4), ("back", 30, 3)]
LOOP = (4, 32)
HOT = None
END = 33
LOUD = -16.5
MATCH = 0.0

DM = "D3:2 A3:2 D4:1 F4:3 A4!:2 F4:2 D4:2 A3:2"
DN = "D3:2 A3:2 D4:1 A4!:3 D5:2 A4:2 D4:2 A3:2"
DO = "D3:2 A3:2 D4:1 A4!:3 D5:2 A4:2 F4:2 D4:2"
BB = "A#2:2 F3:2 D4:1 F4!:3 A#4:2 F4:2 D4:2 F3:2"
CC = "C3:2 G3:2 C4:1 E4!:3 G4:2 E4:2 D4:2 G3:2"
FF = "F3:2 C4:2 A4:1 C5!:3 A4:2 C4:2 G4:2 C4:2"
GM = "G2:2 D3:2 A#3:1 D4!:3 G4:2 D4:2 A#3:2 D3:2"
AA = "A2:2 E3:2 A3:1 C#4!:3 E4:2 C#4:2 A3:2 E3:2"
AS = "A2:2 E3:2 A3:1 D4!:3 E4:2 D4:2 A3:2 E3:2"
AM = "A2:2 E3:2 C4:1 E4!:3 A4:2 E4:2 C4:2 E3:2"
VERSE = [DM, DN, BB, CC, DO, FF, GM, AA]
PICK = VERSE[:1] + [DN] + VERSE + [BB, CC, AM, DN, GM, BB, AS, AA] + VERSE + [BB, GM, DM, AA] + VERSE[:3]
PICK[0], PICK[1] = DM, DN

LOWS = "D2:6 -:2 A1:3 -:1 D2:3 -:1 | D2:6 -:2 C2:3 -:1 A1:3 -:1 | A#1:6 -:2 F1:3 -:1 A#1:3 -:1 | C2:6 -:2 G1:3 -:1 C2:3 -:1 | D2:6 -:2 A1:3 -:1 D2:3 -:1 | F1:6 -:2 C2:3 -:1 F1:3 -:1 | G1:6 -:2 D2:3 -:1 G1:3 -:1 | A1:6 -:2 E2:3 -:1 C#2:3 -:1"
DEEP = "A#1:6 -:2 F1:3 -:1 A#1:3 -:1 | C2:6 -:2 E2:3 -:1 G2:3 -:1 | A1:6 -:2 E2:3 -:1 A1:3 -:1 | D2:6 -:2 A1:3 -:1 D2:3 -:1 | G1:6 -:2 D2:3 -:1 G1:3 -:1 | A#1:6 -:2 F1:3 -:1 A#1:3 -:1 | A1:6 -:2 E2:3 -:1 A1:3 -:1 | A1:6 -:2 E2:3 -:1 C#2:3 -:1"
REST = "A#1:12 -:4 | G1:12 -:4 | D2:12 -:4 | A1:6 -:2 E2:3 -:1 C#2:3 -:1"

HORN = "A3:6 A3:2 D4!:8 | E4:4 F4h:4 E4h:4 D4h:4 | F4!:12 D4:4 | E4:8 C4h:8 | D4:6 E4h:2 F4:8 | A4!:4 G4h:4 F4h:4 E4h:4 | G4:12 F4h:4 | E4:14 -:2"
CELLO = "D4:6 F4h:2 A#4!:8 | G4:6 E4h:2 C4:8 | E4:6 C4h:2 A4!:8 | F4:4 E4h:4 D4:8 | D4:6 G4h:2 A#4!:8 | F4:6 D4h:2 F4:8 | E4:16 | E4:8 C#4h:6 -:2"
PAD = "F3:16 | G3:16 | E3:16 | A3:16 | G3:16 | F3:16 | A3:16 | A3:14 -:2"
PADTWO = "A3:16 | A3:16 | D3:16 | G3:16 | A3:16 | C4:16 | A#3:16 | A3:14 -:2"
ROOTS = "D3:16 | D3:16 | A#2:16 | C3:16 | D3:16 | A2:16 | G2:16 | A2:14 -:2"
HUM = "D4@u:16 | E4h@u:16 | C4h@u:16 | D4h@u:14 -:2 | D4@u:16 | D4h@u:16 | D4h@u:16 | C#4h@u:14 -:2"
SHANTY = "A3@o:6 A3@o:2 D4!@o:8 | E4@o:4 F4h@o:4 E4h@o:4 D4h@o:4 | F4!@o:12 D4@o:4 | E4@o:8 C4h@o:8 | D4@o:6 E4h@o:2 F4@o:8 | A4!@o:4 G4h@o:4 F4h@o:4 E4h@o:4 | G4@o:12 F4h@o:4 | E4@o:14 -:2"
FAR = "-:16 | -:8 A4:4 D5h:4 | -:16 | -:8 G4:4 C5h:4 | -:16 | -:16 | D5:12 -:4 | C#5:8 A4h:6 -:2"
LAMP = "D4:12 F4h:4 | G4:8 D4h:8 | F4:12 D4h:4 | E4:14 -:2"
TWANG = "-:8 F5:2 D5:2 A#4:4 | -:8 E5:2 C5:2 G4:4 | -:16 | -:8 F5:2 D5:2 A4:4 | -:8 D5:2 A#4:2 G4:4 | -:8 F5:2 D5:2 A#4:4 | -:16 | -:16"
END4 = "D5:3 F5:3 A#5:2 F5:8 | D5:3 G5:3 A#5:2 G5:8 | D5:3 A5:3 F5:2 D5:8 | E5:3 A5:3 E5:2 C#5:8"

SWING = dict(k="4.......3.......", c="....4.......4...", r="4.2.3.2.4.2.3.2.", p="....2.......2...")
TURN = dict(k="4.......3.....2.", c="....4.......4..2", r="4.2.3.2.4.2.3.22", p="....2.......2...")
TOMS = dict(k="4.......3.......", c="....4...........", u="........3.2.....", t="............3.4.", r="4.2.3.2.4.......")
OPEN = dict(k="3...............", p="....2.......2...", r="4.......3.......")


def stems(st):
    T = song.at(END) + 5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "menu"
    out = {}
    out["green"] = st.hollow([e for b, t in enumerate(PICK) for e in part(t, b)], T, name, "green", -0.35, 0.42)
    out["black"] = st.hollow(part(TWANG, 10) + part(END4, 26), T, name, "black", 0.5, 0.5, 1.2)
    out["upright"] = st.upright(part(LOWS, 2) + part(DEEP, 10) + part(LOWS, 18) + part(REST, 26) + part("|".join(LOWS.split("|")[:3]), 30), T, name)
    out["horn"] = st.brass([("horn", part(HORN, 2) + part(FAR, 18) + part(LAMP, 26) + part("|".join(HORN.split("|")[:3]), 30), 1, 0.42, 0.15)], T, name)
    out["strings"] = st.strings([("vc", part(CELLO, 10), 2, 0.55, 0.3), ("vla", part(PAD, 10) + part(PADTWO, 18), 2, 0.4, -0.35), ("vc", part(ROOTS, 18), 2, 0.4, 0.1)], T, name)
    out["choir"] = st.crew(part(HUM, 10) + part(SHANTY, 18), T, name, "pp")
    rows = [(b, TURN if b % 4 == 1 else SWING) for b in range(2, 26)] + [(26, OPEN), (27, OPEN), (28, OPEN), (29, TOMS), (30, SWING), (31, SWING), (32, SWING)]
    rows[15] = (17, TOMS)
    out["light"] = st.light([h for b, r in rows for h in cells(song, b, r)], T, name)
    out["iron"] = st.iron(song, T, swell=[10, 18], bell=[0, 26], key=name)
    out["quay"] = st.quay(T, [("f:424870", (0.2), -2, (("hp", 160), ("lp", 5200)), 0.0), ("f:361414", 2.0, -8, (("hp", 90), ("lp", 1500)), -3.0)], [("f:323558", song.at(1, 6), 0.5, 1.8, -3, (("hp", 140), ("lp", 4200)), -4, -0.6), ("f:323558", song.at(9, 8), 2.4, 1.9, -5, (("hp", 140), ("lp", 4200)), -5, 0.6), ("f:323558", song.at(27, 6), 0.9, 1.9, -4, (("hp", 140), ("lp", 4200)), -4, -0.5)])
    return out


LEVEL = dict(green=-18.5, black=-22.0, upright=-20.5, horn=-20.5, strings=-23.0, choir=-22.5, light=-23.5, iron=-31.0, quay=-34.0)
RIDE = dict(green=[(0, 2, 1.0), (18, 26, -1.5), (26, 30, 1.0)], horn=[(18, 26, -3.0)], strings=[(18, 26, -2.0)])
