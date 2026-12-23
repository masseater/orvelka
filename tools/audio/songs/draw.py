from score import Song, line

song = Song(100)

SECTIONS = [("draw", 0, 3)]
LOOP = None
HOT = None
END = 3
LOUD = -16.0
MATCH = 0.0

HORN = "A3!:6 A3:2 D4!:8 | E4:14 -:2 | E4:4 D4h:12"
ROOT = "D3!:14 -:2 | A2:14 -:2 | G2:14 -:2"
FIFTH = "A3!:14 -:2 | D3:14 -:2 | D3:14 -:2"
BOWED = "D3:14 -:2 | A2:14 -:2 | G2:16"
OVER = "F3:14 -:2 | A3:14 -:2 | G3:16"
PICK = "D3:2 A3:2 D4:4 A4!:8 | A2:2 E3:2 A3:4 D4!:8 | G2:2 D3:2 G3:4 D4!:8"


def stems(st):
    T = song.at(END) + 3.0
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "draw"
    out = {}
    out["green"] = st.hollow(part(PICK, 0), T, name, "green", -0.25, 0.5, 1.2)
    out["horn"] = st.brass([("horn", part(HORN, 0), 2, 0.8, -0.1), ("tbn", part(ROOT, 0), 2, 0.7, 0.3), ("tbn", part(FIFTH, 0), 1, 0.7, 0.1)], T, name)
    out["strings"] = st.strings([("vc", part(BOWED, 0), 2, 0.7, 0.35), ("vla", part(OVER, 0), 2, 0.6, -0.35)], T, name)
    out["iron"] = st.iron(song, T, boom=[0], bell=[2], swell=[1], timpani=[(0, 0, 50, 0.7), (1, 0, 45, 0.6)], key=name)
    return out


LEVEL = dict(green=-21.0, horn=-17.5, strings=-20.0, iron=-20.5)
RIDE = {}
