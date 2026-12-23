from score import Song, line

song = Song(84)

SECTIONS = [("lose", 0, 3)]
LOOP = None
HOT = None
END = 3
LOUD = -17.5
MATCH = 0.0

PICK = "G2:2 D3:2 A#3:1 D4:3 G4!:8 | A2:2 E3:2 A3:1 C#4:3 E4!:8 | D3:2 A3:2 D4:1 A4:3 D5!:8"
HORN = "D4:6 C4h:2 A#3:8 | E4:8 C#4h:8 | D4:14 -:2"
CELLO = "G2:14 -:2 | A2:14 -:2 | D2:16"
OVER = "A#3:14 -:2 | A3:14 -:2 | A3:16"
HUM = "D4@u:14 -:2 | C#4@u:14 -:2 | D4@u:16"


def stems(st):
    T = song.at(END) + 3.5
    part = lambda text, bar, **k: line(song, text, bar, **k)
    name = "lose"
    out = {}
    out["green"] = st.hollow(part(PICK, 0), T, name, "green", -0.25, 0.4, 1.4)
    out["horn"] = st.brass([("horn", part(HORN, 0), 1, 0.5, 0.1)], T, name)
    out["strings"] = st.strings([("vc", part(CELLO, 0), 2, 0.6, 0.35), ("vla", part(OVER, 0), 2, 0.5, -0.35)], T, name)
    out["choir"] = st.crew(part(HUM, 0), T, name, "pp")
    out["iron"] = st.iron(song, T, boom=[0, 2], bell=[2], chain={0: [0]}, timpani=[(1, 0, 45, 0.5), (2, 0, 38, 0.6)], key=name)
    return out


LEVEL = dict(green=-20.0, horn=-19.0, strings=-20.0, choir=-23.0, iron=-22.0)
RIDE = {}
