import numpy as np

from score import Song, line

song = Song(132)

SECTIONS = [("win", 0, 4)]
LOOP = None
HOT = None
END = 4
LOUD = -12.5
MATCH = 0.4

GUITAR = {0: ["D25!s6 D25s2 D25!s8", "A#15!s8 C25!s8", "D25!s16", "r16"]}
VOICE = "A3!@e:6 A3!@e:2 D4!@o:8 | F4!@a:8 G4!h@a:4 A4h@a:4 | A4!@o:16 | A4h@o:8 -:8"
HORN = "A3!:6 A3:2 D4!:8 | F4!:8 E4:4 G4:4 | F#4!:16 | F#4:12 -:4"
CROWN = "-:8 A4!':2 A4':2 D5!':4 | D5!:8 E5:4 C5:4 | D5!:16 | D5:12 -:4"
ROOT = "D3!:14 -:2 | A#2!:8 C3!:8 | D3!:16 | D3:12 -:4"
FIFTH = "A3!:14 -:2 | F3!:8 G3!:8 | A3!:16 | A3:12 -:4"
SILK = "-:16 | D5':2 F5':2 A#5':2 D6':2 C5':2 E5':2 G5':2 C6':2 | D6!:16 | D6:12 -:4"
BOWED = "D3:14 -:2 | A#2:8 C3:8 | D3!:16 | D3:12 -:4"
LEAD = "-:16 | -:16 | D6^2~!:16 | A5v:8 -:8"
DRUMS = [dict(K="X.....X.X.......", S="........X.......", A="X.......X.......", **{"4": "............x.x."}), dict(K="X.......X.......", S="....mmxx....xxXX", N="X.......X.......", **{"1": "..........xx...."}), dict(K="X...............", S="X...............", A="X...............", B="X..............."), dict()]


def stems(st):
    T = song.at(END) + 3.5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "win"
    out = {}
    gtr = st.riffs(GUITAR, song)
    sides = [st.rhythm(gtr, T, s, name) for s in (0, 1)]
    out["guitars"] = np.stack([sides[0] + 0.12 * sides[1], sides[1] + 0.12 * sides[0]], axis=1)
    out["bass"] = st.stereo(st.lows(st.low(gtr, 28), T, name))
    out["lead"] = st.solo(part(LEAD, 0), T, name + "-a", 0.0, song)
    out["choir"] = st.crew(part(VOICE, 0), T, name)
    out["brass"] = st.brass([("horn", part(HORN, 0), 3, 0.98, -0.3), ("tpt", part(CROWN, 0), 2, 0.9, 0.25), ("tbn", part(ROOT, 0), 2, 0.98, 0.35), ("tbn", part(FIFTH, 0), 2, 0.95, 0.1), ("tba", part(ROOT, 0), 1, 0.98, 0.0)], T, name)
    out["strings"] = st.strings([("vln", part(SILK, 0), 3, 0.97, -0.4), ("vc", part(BOWED, 0), 2, 0.95, 0.4)], T, name)
    out["iron"] = st.iron(song, T, swell=[2], boom=[0, 2], bell=[2], timpani=[(1, k * 0.5, 45, 0.3 + k * 0.02) for k in range(32)] + [(2, 0, 50, 1.0)], key=name)
    out["drums"] = st.kitchen([h for i, r in enumerate(DRUMS) for h in st.kit.beat(song, i, r)], T, name + "-2")
    return out


LEVEL = dict(drums=-15.5, guitars=-18.5, bass=-20.0, lead=-22.5, choir=-16.5, brass=-17.5, strings=-20.0, iron=-19.5)
RIDE = {}
