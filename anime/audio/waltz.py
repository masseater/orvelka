from ensemble import SR, Sheet, db, eq, np, play, pluck, seat, space, stereo, strike

F, CE, DM, FC, BB, FA, GM, C7, F7 = "A3+C4+F4", "G3+C4+E4", "A3+C4+F4", "A3+C4+E4", "A3+D4+F4", "A3+C4+F4", "A#3+D4+F4", "A#3+C4+E4", "A3+C4+D#4"
THEME = ["-:4 C5:4 F5:4", "G5h:8 E5h:4", "-:4 A4:4 D5:4", "E5h:8 C5h:4", "-:4 D5:4 F5:4", "A5h:8 G5h:2 F5h:2", "-:4 D5:4 E5:4", "G5h:8 E5h:4"]
LOW = ["F2:4 -:8", "E2:4 -:8", "D2:4 -:8", "C2:4 -:8", "A#1:4 -:8", "A1:4 -:8", "G1:4 -:8", "C2:4 -:8"]
TENTH = ["A3:12", "G3h:12", "F3h:12", "E3h:12", "D3h:12", "C3h:12", "A#2h:12", "A#2h:8 C3h:4"]
RUN = "C4:1 F4:1 A4:1 C5:1 F5:1 A5:1 C6:1 A5:1 F5:1 C5:1 A4:1 G4:1"
REST = "-:12"
BD, SN, TAP, TRI, CYM, SWELL = "Percussion/BDrumNewhit_v%d_*.wav", "Percussion/Snare2-HitSN_v%d_*.wav", "Percussion/Snare2-taps_v%d_*.wav", "Percussion/Triangle6-Hit_v%d_*.wav", "Percussion/susCymb1-hit_%s_*.wav", "Percussion/susCymb1-cresc-%s_v1.wav"
LOGHI, LOGLO, CLAVE, TAMB = "Percussion/LogDrumHi_MedM_v%d_*.wav", "Percussion/LogDrumLo_MedM_v%d_*.wav", "Percussion/Claves1_Hit_v%d_*.wav", "Percussion/Tamb1-Hit_v%d_*.wav"
TIMP = "Percussion/Timpani/Timpani1_Hit_v%d_*.wav"


def bars(*cells):
    return " | ".join(c for cell in cells for c in ([cell] if isinstance(cell, str) else cell))


def pah(*chords):
    return bars([f"-:4 {c}':3 -:1 {c}':3 -:1" for c in chords])


class Cue:
    log = []

    def __init__(self, name, start, stop, tail=2.6, lead=0.4):
        Cue.log.append(self)
        self.name, self.start, self.o = name, start, start - lead
        self.T = stop - start + lead + tail
        self.parts, self.sung, self.cuts = [], [], None

    def sheet(self, times, steps=12):
        return Sheet([t - self.o for t in times], steps)

    def steady(self, start, n, seconds=1.5, steps=12):
        return self.sheet([start + i * seconds for i in range(n + 1)], steps)

    def dyn(self, *points):
        return [(t - self.o, v) for t, v in points]

    def keep(self, kind, events, want):
        self.sung += [dict(e, kind=kind, want=want) for e in events]

    def play(self, want, kind, events, **k):
        self.keep(kind, events, want)
        self.parts.append((lambda key: play(events, self.T, kind, key, **k), want))

    def pluck(self, want, kind, events, **k):
        self.keep(kind, events, want)
        self.parts.append((lambda key: pluck([dict(e, till=self.till(e)) for e in events], self.T, kind, key, **k), want))

    def till(self, e):
        after = [o["at"] for o in self.sung if o["at"] > e["at"] + 0.07 and abs(o["note"] - e["note"]) % 12 == 1]
        return min(after, default=None)

    def note(self, at, name, dur=0.5, mods=""):
        from stock import number

        return [dict(at=at - self.o, dur=dur, note=number(n), mods=mods) for n in name.split("+")]

    def strike(self, want, rows):
        self.parts.append((lambda key: strike([(at - self.o, *r) for at, *r in rows], self.T, key), want))

    def stop(self, at, fade=0.06):
        self.cuts = (at - self.o, fade)

    def done(self, gain=0.0, room=("hall", -16.0, 2.4), ride=None, muffle=None):
        dry = np.zeros((int(self.T * SR), 2), np.float32)
        for i, (part, want) in enumerate(self.parts):
            y = seat(part(f"{self.name}{i}"), want)
            dry[: len(y)] += y[: len(dry)]
        if muffle:
            t = np.arange(len(dry)) / SR + self.o
            far = eq(dry, ("lp", 420, 4), ("bell", 160, 3.0, 0.8)) * db(-4)
            m = np.zeros(len(dry), np.float32)
            for a, b in muffle:
                m = np.maximum(m, np.clip(np.minimum((t - a) / 0.05, (b - t) / 0.05), 0, 1))
            dry = dry * (1 - m)[:, None] + far * m[:, None]
        if self.cuts:
            at, fade = self.cuts
            t = np.arange(len(dry)) / SR
            dry *= np.clip(1 - (t - at) / fade, 0, 1).astype(np.float32)[:, None]
        name, wet, size = room
        out = dry + space(dry, name, wet, size, 0.018, 200, 7500)
        if ride:
            t = np.arange(len(out)) / SR + self.o
            out = out * db(np.interp(t, [p[0] for p in ride], [p[1] for p in ride])).astype(np.float32)[:, None]
        return self.o, out * db(gain)


class Film:
    def __init__(self, score):
        self.cut = {c["id"]: c for c in score["cuts"]}
        self.said = {s["id"]: (s["at"], s["at"] + s["len"]) for s in score["say"]}
        self.cues = score["cue"]

    def at(self, id, t=0.0):
        return self.cut[id]["from"] + t

    def end(self, id):
        return self.cut[id]["from"] + self.cut[id]["len"]

    def hit(self, id, name, k=0):
        return [c["at"] for c in self.cues if c["cut"] == id and c["name"] == name][k]

    def hits(self, id, name):
        return [c["at"] for c in self.cues if c["cut"] == id and c["name"] == name]


def hiring(f):
    a, b = f.hit("S01", "paper_slap"), f.at("S02a")
    q = Cue("hiring", a, b, 0.8)
    s = q.sheet([a + (b - a) * i / 5 for i in range(6)], 16)
    low = bars("D2':2 -:4 A1':2 D2':2 -:2 F2':2 -:2", "D2':2 -:4 A1':2 D2':2 -:2 C2':2 -:2", "A#1':2 -:4 F2':2 A#1':2 -:2 D2':2 -:2", "A1':2 -:4 D2':2 A1':2 -:2 F2':2 -:2", "A1':2 -:4 E2':2 A1!':2 -:2 -:4")
    off = lambda c: f"-:4 {c}':2 -:6 {c}':2 -:2"
    q.pluck(-23, "cbpizz", s.line(low), vel=0.62, where=0.05)
    q.play(-27, "tba", s.line(low), vel=0.4, where=0.2)
    q.pluck(-27, "vlapizz", s.line(bars(off("F3+A3"), off("F3+A3"), off("G3+A#3"), off("F3+A3"), "-:4 G3+C#4':2 -:10")), vel=0.45, where=-0.3)
    q.play(-22, "bn", s.line(bars("A2':2 -:2 D3':2 -:2 E3!:5 -:1 C#3':2", "D3':2 -:2 A2':2 -:2 D3:6 -:2", "A#2':2 -:2 D3':2 -:2 G3!:5 -:1 E3':2", "F3':2 -:2 D3':2 -:2 A2:6 -:2", "A2':2 B2':2 C#3':2 E3':2 A3!:4 -:4")), vel=0.6, where=-0.12)
    q.strike(-33, [(s.at(i, k) + q.o, LOGHI % (1 + (k == 12)), 0, 0, 0.4) for i in range(5) for k in (4, 12)][:9])
    return q.done(0, ("yarn", -14.0, 1.6))


def wreck(f):
    a, hit = f.at("S02a"), f.hit("S02a", "hit_wall")
    q = Cue("wreck", a, f.end("S02b"), 1.2)
    grow = q.dyn((a, 0.15), (hit, 0.85))
    q.play(-22, "vctrem", q.note(a, "D3", hit - a), dyn=grow, where=0.2)
    q.play(-22, "cbtrem", q.note(a, "D2", hit - a), dyn=grow, where=0.1)
    q.play(-16, "tbn", q.note(hit, "D2+A2", 0.5, "'!"), vel=0.95, where=0.25)
    q.play(-16, "tba", q.note(hit, "D2", 0.5, "'!"), vel=0.95, where=0.1)
    q.pluck(-18, "piano", q.note(hit, "D1+D2", 0.6, "!"), vel=0.95, ring=0.6)
    q.strike(-16, [(hit, BD % 6, 0, 0, 1.0)])
    b, c = f.at("S02b"), f.end("S02b")
    s = q.sheet([b, c], 16)
    q.play(-23, "bn", s.line("-:2 A2':2 D3':2 E3':2 -:2 C#3':2 D3':2 -:2"), vel=0.55, where=-0.12)
    q.pluck(-24, "cbpizz", s.line("D2':2 -:4 A1':2 -:2 A1':2 D2':2 -:2"), vel=0.55, where=0.05)
    return q.done(0, ("yarn", -14.0, 1.6))


def skirmish(f):
    a, boom = f.at("S03a"), f.hit("S03c", "explode")
    q = Cue("skirmish", a, f.end("S03c"), 1.5)
    s = q.sheet([a, (a + boom) / 2, boom, boom + (boom - a) / 2], 16)
    run = "D4':2 D4':2 F4':2 D4':2 G4':2 D4':2 A4':2 G4':2"
    q.play(-22, "vln", s.line(bars(run, "D4':2 F4':2 G4':2 A#4':2 A4':2 B4':2 C#5':2 E5':2")), vel=0.85, players=2, where=-0.35)
    q.play(-23, "vla", s.line(bars(run, "D4':2 D4':2 D4':2 D4':2 E4':2 E4':2 E4':2 E4':2"), shift=-12), vel=0.85, players=2, where=0.3)
    q.play(-20, "tba", s.line(bars("D2':4 D2':4 F2':4 G2':4", "A#1':4 A#1':4 A1':4 A1':4", "D2!:6 -:10")), vel=0.85, where=0.1)
    q.play(-19, "horn", s.line(bars("A3:4 D4!:4 E4h:6 C#4h:2", "D4h:8 E4:4 C#4:4", "D4+F4!:10 -:6")), vel=0.88, players=2, where=-0.2)
    q.play(-20, "tpt", s.line(bars("-:16", "-:8 A4':2 A4':2 A4':4", "A4+D5!:10 -:6")), vel=0.88, where=0.15)
    q.play(-20, "tbn", s.line(bars("D3+A3':4 -:12", "D3+A#3':4 -:4 E3+A3':4 -:4", "D3+A3!:10 -:6")), vel=0.9, where=0.3)
    q.strike(-20, [(s.at(i, k) + q.o, SN % v, g, 0, 0.35) for i in range(2) for k, v, g in ((4, 7, 0), (12, 7, 0), (14, 3, -7), (15, 3, -5))] + [(s.at(1, 13) + q.o, SN % 5, -4, 0, 0.3)])
    q.strike(-19, [(s.at(i, k) + q.o, BD % 5, 0, 0, 0.9) for i in range(2) for k in (0, 8)] + [(boom, BD % 7, 2, 0, 1.4), (boom, CYM % "f", -7, 0, 2.2)])
    return q.done(0)


def pasting(f):
    ats = f.hits("S04", "paper_slap")
    q = Cue("pasting", ats[0], f.end("S04"), 0.8)
    for t, n in zip(ats, ["D2", "D#2", "E2", "F2", "F#2", "G2"]):
        q.pluck(-23, "cbpizz", q.note(t, n, 0.1, "!"), vel=0.7, where=0.05, ring=0.25)
        q.play(-27, "bn", q.note(t, n, 0.15, "'"), vel=0.55, where=-0.15)
    q.strike(-29, [(t, LOGLO % 2, 0, i, 0.4) for i, t in enumerate(ats)])
    end = f.said["N05"][1] + 0.12
    q.play(-24, "bn", q.note(end, "C#3", 0.16, "'") + q.note(end + 0.24, "D2", 0.2, "'"), vel=0.6, where=-0.15)
    q.pluck(-24, "cbpizz", q.note(end + 0.24, "D2", 0.3), vel=0.6, where=0.05)
    return q.done(0, ("yarn", -14.0, 1.6))


def title(f):
    a, t, e = f.at("S05"), f.at("T01"), f.end("T01")
    q = Cue("title", a, e, 2.0)
    s = q.sheet([a, (a + t) / 2, t, (t + e) / 2, e, e + (e - t) / 2])
    q.play(-23, "cl", s.line(bars("-:4 A3:4 D4:4", "E4h:8 C4h:4", "-:4 C5:4 F5:4", "G5h:8 E5h:4")), dyn=q.dyn((a, 0.32), (t - 0.1, 0.36), (t, 0.6), (e, 0.5)), where=-0.12)
    soft = q.dyn((a, 0.22), (t - 0.2, 0.3), (t, 0.62), (e, 0.4))
    q.play(-26, "vc", s.line(bars("D3:12", "C3h:12", "F3:12", "E3h:12")), dyn=soft, players=2, where=0.3)
    q.play(-26, "vla", s.line(bars("F3+A3:12", "G3+A#3:12", "A3+C4:12", "A#3+C4:12")), dyn=soft, players=2, where=-0.05)
    q.play(-26, "vln", s.line(bars(REST, REST, "F4+A4:12", "E4+G4:12")), dyn=soft, players=2, where=-0.35)
    q.pluck(-21, "harp", s.line(bars(REST, REST, "F2+C3+A3+C4+F4:4 C5:4 F5:4", "E2+C3+G3+C4:4 G4:4 C5:4")), vel=0.6, roll=0.025, where=-0.3)
    q.pluck(-30, "glock", s.line(bars(REST, REST, "-:4 C6:4 F6:4", "G6:8 E6:4")), vel=0.5, where=0.3)
    q.pluck(-23, "cbpizz", s.line(bars(REST, REST, "F2:4 -:8", "E2:4 -:8")), vel=0.6, where=0.05)
    q.strike(-30, [(t, TRI % 2, 0, 0, 1.8)])
    return q.done(0)


def galop(f):
    ts = [f.at("S06a"), (f.at("S06a") + f.at("S06b")) / 2, f.at("S06b"), f.at("S07a"), f.at("S07b")]
    q = Cue("galop", ts[0], ts[-1], 0.6)
    s = q.sheet(ts, 16)
    tune = bars("D5':2 A4':2 F5':2 D5':2 E5':2 C#5':2 D5':2 -:2", "G5':2 D5':2 A#4':2 G4':2 A4':2 C#5':2 E5':2 A4':2", "D5':1 D#5':1 E5':1 F5':1 F#5':1 G5':1 G#5':1 A5':1 A#5!':2 -:2 A5!':2 -:2")
    q.pluck(-24, "xylo", s.line(tune), vel=0.6, where=0.3)
    q.play(-24, "cl", s.line(tune), vel=0.5, where=-0.2)
    low = bars("D2':2 -:2 A1':2 -:2 D2':2 -:2 A1':2 -:2", "G2':2 -:2 D2':2 -:2 A1':2 -:2 E2':2 -:2", "A1':2 -:2 A1':2 -:2 A#1!':2 -:2 A1!':2 -:2")
    q.play(-25, "tba", s.line(low), vel=0.55, where=0.1)
    q.pluck(-24, "cbpizz", s.line(low), vel=0.6, where=0.05)
    beat = lambda x, y: f"-:2 {x}':2 -:2 {x}':2 -:2 {y}':2 -:2 {y}':2"
    q.pluck(-26, "vlapizz", s.line(bars(beat("F3+A3", "F3+A3"), beat("G3+A#3", "G3+C#4"))), vel=0.5, where=-0.3)
    q.strike(-29, [(s.at(i, k) + q.o, TAP % (2 + (k % 8 == 4)), 0, 0, 0.2) for i in range(3) for k in range(2, 16, 4)])
    q.play(-22, "bn", s.line("F3:3 E3h:3 D#3h:3 D3h:3 C#3h:4", 3), vel=0.55, where=-0.1)
    q.play(-26, "bnsus", s.line("D3:3 C#3h:3 C3h:3 B2h:3 A#2h:4", 3), vel=0.5, where=0.15)
    q.stop(ts[-1] - 0.03, 0.03)
    return q.done(0, ("yarn", -14.0, 1.6))


def hold_please(f):
    a, b = f.at("S07b"), f.end("S07b")
    q = Cue("hold", a, b, 0.3, 0.1)
    s = q.sheet([a, b], 16)
    q.play(-19, "fl", s.line("D5:2 G5:2 B5h:4 A5h:2 G5h:2 E5h:4"), vel=0.6, where=0.1)
    q.pluck(-21, "harp", s.line("G3:2 D4:2 G4:2 D5:2 C4:2 E4:2 G4:2 C5:2"), vel=0.6, where=-0.3)
    q.pluck(-28, "glock", s.line("D6:2 G6:2 B6:4 A6:2 G6:2 E6:4"), vel=0.5, where=0.35)
    q.play(-26, "vln", s.line("B4+D5:8 C5+E5:8"), vel=0.4, players=2, where=-0.2)
    q.stop(b - 0.04, 0.04)
    return q.done(0)


def swagger(f):
    a, b = f.at("S08a"), f.hit("S08b", "button")
    q = Cue("swagger", a, b, 0.5)
    s = q.sheet([a + (b - a) * i / 3 for i in range(4)], 16)
    q.pluck(-22, "cbpizz", s.line(bars("D2:4 F2:4 G2:4 G#2:4", "A2:4 C3:4 A2:4 G2:4", "F2:4 D2:4 E2:4 C#2:4")), vel=0.6, where=0.0, ring=0.3)
    q.strike(-31, [(s.at(i, k) + q.o, CLAVE % 1, 0, -5, 0.2) for i in range(3) for k in (4, 12)])
    q.strike(-34, [(s.at(i, k) + q.o, TAP % 1, 0, 0, 0.2) for i in range(3) for k in (0, 4, 7, 8, 12, 15)])
    q.stop(b, 0.04)
    return q.done(0, ("mess", -12.0, 1.2))


def lost_hand(f):
    a = f.said["N11"][0] + 0.55
    tw, th = f.hit("S09b", "twinkle"), f.hit("S09c", "thumb")
    q = Cue("losthand", a, f.end("S09c"), 1.6)
    q.play(-24, "bn", q.note(a, "F3", 0.42) + q.note(a + 0.45, "E3", 0.42, "h") + q.note(a + 0.9, "D3", 0.8, "h"), vel=0.45, where=-0.1)
    q.pluck(-26, "glock", q.note(tw, "D6", 0.2) + q.note(tw + 0.07, "A6", 0.2) + q.note(tw + 0.14, "D7", 0.8), vel=0.5, where=0.35, ring=1.2)
    q.pluck(-22, "cbpizz", q.note(th, "D2", 0.4), vel=0.6)
    q.pluck(-26, "vlapizz", q.note(th, "F3+A3", 0.3), vel=0.55, where=-0.2)
    q.strike(-28, [(th, TRI % 1, 0, 0, 1.4)])
    return q.done(0)


LULL = ["D5:8 C5h:4", "C#5h:8 A#4h:4", "C5h:8 A4h:4", "D5:4 C5h:4 A4h:4", "A#4:8 A4h:4", "G4h:4 A4h:4 A#4h:4", "A4h:12"]
ROCK = ["A#2:2 F3:2 A3:2 D4:2 A3:2 F3:2", "A#2:2 F3:2 G3:2 C#4:2 G3:2 F3:2", "A2:2 F3:2 A3:2 C4:2 A3:2 F3:2", "F#2:2 C3:2 A3:2 D4:2 A3:2 C3:2", "G2:2 D3:2 F3:2 A#3:2 F3:2 D3:2", "C3:2 G3:2 A#3:2 E4:2 A#3:2 G3:2", "F2:2 C3:2 A3:2 C4:2 F4:4"]


def morning(f):
    a = f.at("S10") + 0.45
    stop = f.said["I01"][1]
    q = Cue("morning", a, stop, 3.0)
    n = max(3, round((stop - a) / 2.3))
    s = q.sheet([a + (stop - a) * i / n for i in range(n + 1)])
    q.play(-22, "cl", s.line(bars(LULL[:2], "C5h:9 -:3")), vel=0.42, where=-0.1)
    hang = "C3:2 G3:2 A#3:2 D4:2 F4:2 A#4:2"
    q.pluck(-25, "harp", s.line(bars("A#2:2 F3:2 A3:2 D4:2 F4:2 A4:2", "A#2:2 F3:2 G3:2 C#4:2 F4:2 G4:2", "A2:2 F3:2 A3:2 C4:2 F4:2 C4:2", [hang] * (n - 3))), vel=0.45, where=-0.3, spread=0.2)
    q.play(-31, "vc", s.line(bars(REST, "A#2:12", "A2h:12", "C3h:12")[: 10_000] if n > 3 else bars(REST, "A#2:12", "A2h:12")), vel=0.3, players=2, where=0.3)
    q.play(-31, "vla", s.line(bars(REST, "F3+C#4:12", "F3+C4:12", "F3+A#3:12") if n > 3 else bars(REST, "F3+C#4:12", "F3+C4:12")), vel=0.3, players=2, where=-0.05)
    return q.done(0)


def curt(f):
    a = f.said["S01"][1] + 0.1
    q = Cue("curt", a, a + 1, 1.0)
    q.play(-25, "bn", q.note(a, "A2", 0.15, "'") + q.note(a + 0.28, "D2", 0.2, "'"), vel=0.55, where=-0.1)
    q.pluck(-25, "cbpizz", q.note(a + 0.28, "D2", 0.3), vel=0.5)
    return q.done(0, ("yarn", -14.0, 1.6))


def boarding(f):
    a, b, lamp, c, d = f.at("S12a"), f.at("S12b"), f.hit("S12b", "lamp_on"), f.at("S12d"), f.end("S12d")
    q = Cue("boarding", a, d, 0.5)
    s = q.sheet([a + (b - a) * i / 2 for i in range(3)])
    q.pluck(-24, "cbpizz", s.line(bars("F2:4 -:8", "C2:4 -:8")), vel=0.5)
    q.pluck(-27, "vlapizz", s.line(pah("A3+C4", "A#3+E4")), vel=0.42, where=-0.3)
    q.play(-24, "cl", s.line(bars("-:4 C5':4 F5':4", "G5':4 -:4 E5':4")), vel=0.45, where=-0.1)
    warm = q.dyn((lamp, 0.16), (lamp + 0.9, 0.42), (c, 0.3))
    for kind, chord, side in (("cb", "F2", 0.1), ("vc", "F2+C3", 0.3), ("vla", "A3+C4", -0.05), ("vln", "F4+A4+C5", -0.35)):
        q.play(-27, kind, q.note(lamp, chord, c - lamp), dyn=warm, players=2 if kind != "cb" else 1, where=side, bite=-90)
    q.pluck(-25, "harp", [e for i, n in enumerate(["F3", "C4", "F4", "A4", "C5", "F5"]) for e in q.note(lamp + 0.06 * i, n, 1.5)], vel=0.45, where=-0.3)
    q.pluck(-31, "glock", q.note(lamp + 0.05, "C6+F6", 1.5), vel=0.45, where=0.35)
    grow = q.dyn((c, 0.2), (d, 0.85))
    q.play(-23, "horn", q.note(c, "C3+C4", d - c - 0.06), dyn=grow, players=2, where=-0.2)
    q.play(-25, "vctrem", q.note(c, "C3", d - c - 0.06), dyn=grow, where=0.3)
    q.play(-26, "vlntrem", q.note(c, "G4+A#4", d - c - 0.06), dyn=grow, where=-0.35)
    roll = np.arange(c + 0.2, d - 0.05, 0.075)
    q.strike(-23, [(float(t), SN % (1 if i < len(roll) * 0.35 else 3 if i < len(roll) * 0.75 else 5), -16 + 16 * i / len(roll), 0, 0.2) for i, t in enumerate(roll)])
    return q.done(0)


def fanfare(f):
    a, gong = f.at("S13a"), f.hit("S13b", "gong")
    q = Cue("fanfare", a, gong, 1.4)
    s = q.steady(a, 3, 2.0, 16)
    q.play(-17, "tpt", s.line(bars("C5':1 C5':1 C5':2 F5!:4 G5!h:6 E5h:2", "F5!h:12 -:4")), vel=0.88, players=2, where=0.12)
    q.play(-19, "horn", s.line(bars("A3+C4:4 A3+F4!:4 A#3+E4!:8", "A3+F4!:12 -:4")), vel=0.88, players=2, where=-0.25)
    q.play(-20, "tbn", s.line(bars("F3:4 F3!:4 C3+G3!:8", "F2+C3!:12 -:4")), vel=0.88, where=0.3)
    q.play(-21, "tba", s.line(bars("F2:4 F2!:4 C2!:8", "F2!:12 -:4")), vel=0.85, where=0.1)
    q.strike(-20, [(s.at(0, k) + q.o, SN % v, g, 0, 0.3) for k, v, g in ((0, 5, -3), (1, 5, -4), (2, 7, -1), (4, 9, 0), (8, 9, 0), (14, 5, -4), (15, 5, -3))] + [(s.at(1, 0) + q.o, SN % 9, 0, 0, 0.4)])
    q.strike(-19, [(s.at(0, 4) + q.o, BD % 5, 0, 0, 1.0), (s.at(0, 8) + q.o, BD % 5, 0, 0, 1.0), (s.at(1) + q.o, BD % 6, 1, 0, 1.4), (s.at(1) + q.o, CYM % "f", -9, 0, 2.0)])
    c = s.at(1, 14) + q.o
    roll = np.arange(c, gong - 0.12, 0.07)
    q.strike(-24, [(float(t), SN % (1 if i < len(roll) * 0.4 else 3 if i < len(roll) * 0.8 else 5), -15 + 15 * i / len(roll), 0, 0.2) for i, t in enumerate(roll)])
    return q.done(0, ("far", -17.0, 3.0))


OSTI = dict(Dm="D4':2 D4':2 F4':2 D4':2 G4':2 D4':2 A4':2 D4':2", Bb="D4':2 D4':2 F4':2 D4':2 A#4':2 D4':2 A4':2 F4':2", Gm="D4':2 D4':2 G4':2 D4':2 A#4':2 D4':2 A4':2 G4':2", A="E4':2 E4':2 G4':2 E4':2 A4':2 E4':2 C#5':2 A4':2")
ROOT = dict(Dm="D2':4 D2':4 F2':4 D2':4", Bb="A#1':4 A#1':4 D2':4 F2':4", Gm="G2':4 G2':4 A#1':4 D2':4", A="A1':4 A1':4 C#2':4 E2':4")
STAB = dict(Dm="D3+A3", Bb="D3+A#3", Gm="D3+G3", A="E3+A3")


def battle(f):
    a, slam = f.hit("S13b", "boost"), f.hit("S16b", "slam")
    n = max(8, round((slam - a) / 1.45))
    q = Cue("battle", a, slam, 1.6)
    s = q.sheet([a + (slam - a) * i / n for i in range(n + 2)], 16)
    plan = (["Dm", "Dm", "Bb", "Gm", "A", "A", "Dm", "Bb", "Gm", "A"] + ["A"] * 4)[:n]
    plan[-2:] = ["Gm", "A"]
    q.play(-23, "vln", s.line(bars([OSTI[c] for c in plan])), vel=0.8, players=2, where=-0.35)
    q.play(-24, "vla", s.line(bars([OSTI[c] for c in plan]), shift=-12), vel=0.8, players=2, where=0.3)
    q.play(-21, "tba", s.line(bars([ROOT[c] for c in plan])), vel=0.75, where=0.1)
    q.play(-23, "cb", s.line(bars([ROOT[c] for c in plan])), vel=0.85, where=0.15)
    q.play(-22, "tbn", s.line(bars([f"{STAB[c]}':4 -:6 {STAB[c]}':2 -:4" for c in plan])), vel=0.8, where=0.3)
    tune = ["A3:4 D4!:4 E4h:6 C#4h:2", "D4h:12 -:4", "F4:4 A#4!:4 C5h:6 A4h:2", "A#4h:8 A4h:4 G4h:4", "A4h:12 -:4", "-:16", "A3:4 D4!:4 E4h:6 C#4h:2", "D4h:6 E4:2 F4h:8"][: n - 2] + ["G4:8 A4:8", "A4:4 A#4h:4 B4h:4 C#5h:4"]
    q.play(-19, "horn", s.line(bars(tune)), vel=0.85, players=3, where=-0.2)
    q.play(-22, "tpt", s.line(bars(["-:16"] * (n - 2), "G4':4 A#4':4 A4':4 D5':4", "C#5':2 C#5':2 E5':4 A4':2 A4':2 E5':4")), vel=0.82, where=0.12)
    kit = [(s.at(i, k) + q.o, SN % v, g, 0, 0.3) for i in range(n) for k, v, g in ((4, 7, 0), (7, 1, -11), (10, 1, -10), (12, 7, 0), (14, 3, -8), (15, 3, -7))]
    q.strike(-22, kit)
    q.strike(-20, [(s.at(i, k) + q.o, BD % v, 0, 0, 0.8) for i in range(n) for k, v in ((0, 5), (8, 4))] + [(s.at(0) + q.o, CYM % "f", -8, 0, 2.0)])
    q.strike(-23, [(slam - 1.9, SWELL % "Short", 0, 0, 2.2)])
    q.stop(slam - 0.02, 0.05)
    o, x = q.done(0, muffle=[(f.at("S15a"), f.end("S15a"))], ride=[(f.at("S16a") - 0.1, 0), (f.at("S16a") + 0.2, -3), (slam - 0.5, 0)])
    h = Cue("dosun", slam, slam + 1.5, 1.6)
    h.play(-15, "tba", h.note(slam, "D2", 0.8, "!"), vel=0.98, where=0.05)
    h.play(-16, "tbn", h.note(slam, "D2+A2", 0.6, "!'"), vel=0.98, where=0.2)
    h.pluck(-17, "piano", h.note(slam, "D1+A1", 0.8, "!"), vel=0.95, ring=0.8)
    h.strike(-14, [(slam, BD % 7, 0, -2, 1.6)])
    return [(o, x), h.done(0)]


def excuses(f):
    a = f.said["N15"][1] + 0.12
    q = Cue("excuses", a, f.said["N16"][1] + 0.8, 1.2)
    b = f.said["N16"][1] + 0.05
    q.pluck(-24, "cbpizz", q.note(a, "D2", 0.2) + q.note(a + 0.3, "A1", 0.3) + q.note(b + 0.3, "C#2", 0.4), vel=0.55)
    q.play(-25, "bn", q.note(b, "E3", 0.14, "'") + q.note(b + 0.3, "C#3", 0.3), vel=0.5, where=-0.1)
    q.pluck(-29, "vlapizz", q.note(a + 0.15, "F3+A3", 0.2), vel=0.45, where=-0.3)
    return q.done(0, ("yarn", -14.0, 1.6))


def first_landing(f):
    a, land = f.at("S18a"), f.hit("S18b", "waltz_one")
    near = f.hit("S19", "beam_near")
    q = Cue("firstlanding", a, near, 0.8)
    hush = q.dyn((a, 0.12), (land - 0.5, 0.34))
    q.play(-29, "vlntrem", q.note(a, "E5+G5", land - a - 0.5), dyn=hush, where=-0.3)
    q.play(-30, "vla", q.note(a, "A#3+E4", land - a - 0.5), dyn=hush, players=2, where=0.1, bite=-90)
    up = ["C4", "E4", "G4", "A#4", "C5"]
    step = (land - 0.75 - (a + 0.85)) / len(up)
    q.pluck(-26, "harp", [e for i, n in enumerate(up) for e in q.note(a + 0.85 + i * step, n, step)], vel=0.4, where=-0.3)
    s = q.steady(land, 3)
    q.pluck(-22, "cbpizz", s.line(bars(LOW[:2])), vel=0.5)
    q.pluck(-23, "harp", s.line(bars("F2+C3+A3:4 C5:4 F5:4", "E2+C3+G3:12")), vel=0.45, roll=0.03, where=-0.3)
    q.play(-21, "cl", s.line(bars(THEME[:2])), vel=0.42, where=-0.1)
    q.pluck(-31, "glock", s.line(bars("-:4 C6:4 F6:4", "G6:12")), vel=0.4, where=0.35)
    pad = q.dyn((land, 0.18), (land + 1.5, 0.3), (land + 3, 0.2))
    q.play(-28, "vc", s.line(bars("A2:12", "G2h:12")), dyn=pad, players=2, where=0.3, bite=-90)
    q.play(-28, "vla", s.line(bars("C4+F4:12", "C4+E4:12")), dyn=pad, players=2, where=-0.05, bite=-90)
    q.stop(near + 0.05, 0.35)
    return q.done(0)


def lecture(f):
    a, b = f.at("S20a"), f.at("S21a")
    n = max(6, round((b - a) / 1.5))
    q = Cue("lecture", a, b, 0.6)
    s = q.sheet([a + (b - a) * i / n for i in range(n + 1)])
    turn = [("F2", "A3+C4"), ("C2", "A#3+E4"), ("F2", "A3+C4"), ("C2", "A#3+E4"), ("A#1", "A#3+D4"), ("F2", "A3+C4"), ("G2", "B3+F4"), ("C2", "A#3+E4")]
    seq = [turn[i % 8] for i in range(n)]
    seq[-2:] = [("G2", "B3+F4"), ("C2", "A#3+E4")]
    q.pluck(-23, "cbpizz", s.line(bars([f"{r}:4 -:8" for r, _ in seq])), vel=0.5, where=0.05)
    q.pluck(-26, "vlapizz", s.line(pah(*[c for _, c in seq])), vel=0.42, where=-0.3)
    fill = {0: "-:12", 1: "-:4 G4':2 A4':2 A#4':2 G4':2", 2: "A4':4 F4':4 -:4", 3: "-:4 G4':2 A4':2 A#4':2 C5':2", 4: "D5':4 A#4':4 -:4", 5: "-:4 C5':2 A4':2 F4':2 A4':2", 6: "D5':4 B4':4 -:4", 7: "C5':4 G4':4 E4':4"}
    line = [fill[i % 8] for i in range(n)]
    line[-1] = "C5':4 A#4':4 G4':4"
    q.play(-26, "cl", s.line(bars(line)), vel=0.4, where=0.15)
    q.play(-28, "bn", s.line(bars([f"{r}':3 -:9" for r, _ in seq])), vel=0.4, where=-0.15)
    q.strike(-34, [(s.at(i, k) + q.o, LOGHI % 1, 0, 3, 0.25) for i in range(n) for k in (4, 8)])
    return q.done(0, ("yarn", -14.0, 1.6))


def waltz(f):
    a = f.at("S21a")
    q = Cue("waltz", a, a + 15, 2.6)
    s = q.steady(a, 11)
    up = q.dyn((a, 0.5), (a + 6, 0.55), (a + 10.5, 0.74), (a + 13.5, 0.92))
    q.play(-20, "cl", s.line(bars(THEME), 1), dyn=up, where=-0.12)
    q.play(-20.5, "solo", s.line(bars([REST] * 4, THEME[4:], "F5h:8 -:4"), 1), dyn=up, where=0.18)
    q.play(-23, "vln", s.line(bars("-:4 D5:4 E5:4", "G5h:8 E5h:4", "A4+C5+F5!:5 -:7"), 7), dyn=up, players=3, where=-0.35)
    q.play(-25, "vc", s.line(bars(TENTH, "A2+F3!:5 -:7"), 1), dyn=q.dyn((a, 0.38), (a + 7.5, 0.45), (a + 13, 0.8)), players=2, where=0.3)
    q.play(-28, "fl", s.line(bars(REST, "-:4 C6:2 A#5h:2 G5h:4", REST, "-:4 A5:2 G5h:2 E5h:4", REST, "-:4 C6:4 D6h:4", REST, "C6h:12", "C6h:5 -:7"), 1), vel=0.5, where=0.25)
    q.pluck(-22, "cbpizz", s.line(bars(LOW, "F2!:4 -:8"), 1), vel=0.6, where=0.08)
    q.pluck(-26, "harp", s.line(bars(LOW), 1, 12), vel=0.5, where=-0.35)
    q.pluck(-25, "vlapizz", s.line(pah(F, CE, DM, FC, BB, FA, "A#3+D4+G4", C7), 1), dyn=q.dyn((a, 0.36), (a + 13, 0.62)), where=-0.25)
    q.pluck(-23, "harp", s.line(RUN), vel=0.5, where=-0.3, spread=0.3)
    q.pluck(-32, "glock", s.line(bars("F6:12", "G6:12", REST, "E6:12", REST, "A6:12"), 1), vel=0.4, where=0.35)
    q.play(-24, "horn", s.line(bars("A#3+D4:12", "A#3+E4h:12", "A3+F4!:5 -:7"), 7), dyn=up, players=2, where=-0.2)
    q.play(-23, "tpt", s.line(bars("-:8 G4':2 G4':2", "C5+F5!:5 -:7"), 8), vel=0.8, where=0.12)
    q.play(-23, "tbn", s.line(bars("C3+G3!:10 -:2", "F3+A3!:5 -:7"), 8), vel=0.85, where=0.3)
    q.strike(-34, [(s.at(i) + q.o, TRI % 1, 0, 0, 1.2) for i in (1, 3, 5, 7)] + [(s.at(i, 8) + q.o, TAMB % 1, -8, 0, 0.3) for i in range(5, 9)])
    q.strike(-20, [(s.at(8) + q.o, BD % 6, 0, 0, 1.2), (s.at(8) + q.o, CYM % "f", -8, 0, 2.5), (s.at(9) + q.o, BD % 6, 0, 0, 1.2)])
    return q.done(0)


def cashier(f):
    a, till, e = f.at("S22"), f.hit("S22", "till"), f.end("S22")
    q = Cue("cashier", a, e, 0.8)
    s = q.sheet([a, (a + till) / 2, till, till + (till - a) / 2], 16)
    tune = bars("F5':2 C5':2 F5':2 G5':2 E5':2 C5':2 E5':2 G5':2", "A5':2 F5':2 D5':2 F5':2 G5':2 E5':2 C5':2 E5':2", "F5!':4 -:12")
    q.pluck(-25, "xylo", s.line(tune), vel=0.55, where=0.3)
    q.play(-25, "cl", s.line(tune), vel=0.45, where=-0.2)
    q.pluck(-24, "cbpizz", s.line(bars("F2':4 C2':4 C2':4 G1':4", "D2':4 A#1':4 C2':4 C2':4", "F2!':4 -:12")), vel=0.55)
    q.pluck(-27, "vlapizz", s.line(bars("-:4 A3+C4':4 -:4 G3+C4':4", "-:4 A3+D4':4 -:4 A#3+C4':4", "A3+C4+F4!':4 -:12")), vel=0.5, where=-0.3)
    q.strike(-29, [(till, TRI % 2, 0, 0, 1.2)])
    return q.done(0, ("yarn", -14.0, 1.6))


def evening(f):
    a, b, c, stop = f.at("S23a") + 0.4, f.at("S24a"), f.at("S25a"), f.hit("S25b", "fan_stop")
    q = Cue("evening", a, stop, 1.2)
    third = (b - a) / 3
    s = q.sheet([a, a + third, a + 2 * third, b, (b + c) / 2, c, c + (stop - c) * 0.46, stop])
    q.pluck(-22, "piano", s.line(bars(LULL[:3], REST, REST, LULL[5:7])), vel=0.42, where=0.1, ring=0.5)
    q.pluck(-26, "piano", s.line(bars(ROCK[:3], "F#2:4 C3:4 A3:4", "G2:4 D3:4 F3:4", ROCK[5:7])), vel=0.34, where=-0.05, ring=0.7)
    q.pluck(-24, "harp", s.line(bars(LULL[3:5]), 3), vel=0.42, where=-0.25)
    q.pluck(-33, "glock", s.line(bars(LULL[3:5]), 3, 12), vel=0.35, where=0.3)
    q.play(-26, "cl", s.line(bars("C5:8 A4h:4"), 2), vel=0.35, where=-0.15)
    pad = q.dyn((a, 0.2), (c, 0.25), (stop, 0.42))
    q.play(-29, "vc", s.line(bars("A#2:12", "A#2h:12", "A2h:12", REST, REST, "C3:12", "F2h+C3:12".replace("h", ""))), dyn=pad, players=2, where=0.3, bite=-90)
    q.play(-29, "vla", s.line(bars("F3+A3:12", "F3+G3:12", "F3+A3:12", REST, REST, "G3+E4:12", "A3+F4:12")), dyn=pad, players=2, where=-0.05, bite=-90)
    q.play(-29, "vln", s.line(bars("G4:12", "C5:12"), 5), dyn=pad, players=2, where=-0.35, bite=-90)
    q.stop(stop, 0.05)
    return q.done(0, ("parlor", -11.0, 1.2))


def autumn(f):
    a, end = f.at("S26a"), f.at("S28a")
    land, up = f.hit("S27a", "touch_soft"), f.at("S27a")
    q = Cue("autumn", a - 1.0, end, 0.5)
    rest = end - land
    s = q.sheet([a + 1.5 * i for i in range(6)] + [up, land, land + rest * 0.31, land + rest * 0.64, end])
    tune = bars(THEME[:4], "D#5h:8 C5h:4", THEME[4:], "G5h:4 F5h:4 E5h:4")
    lift = q.dyn((a, 0.5), (a + 6, 0.58), (up, 0.7), (end, 0.6))
    q.pluck(-23, "harp", [e for i, n in enumerate(["C4", "E4", "G4", "A#4", "C5", "E5", "G5"]) for e in q.note(a - 0.8 + i * 0.105, n, 0.5)], vel=0.5, where=-0.3)
    q.play(-20, "solo", s.line(tune), dyn=lift, where=0.12)
    q.play(-25, "cl", s.line(bars("-:4 A4:4 C5:4", "E5h:8 C5h:4", "-:4 F4:4 A4:4", "C5h:8 A4h:4", "C5h:8 A4h:4", "-:4 A4:4 D5:4", "F5h:8 E5h:2 C5h:2", "-:4 A#4:4 C5:4", "E5h:8 C5h:4", "A#4h:8 G4h:4")), dyn=lift, where=-0.2)
    bass = bars(LOW[:4], "A1:4 -:8", LOW[4:], "C2:4 -:8")
    q.pluck(-22, "cbpizz", s.line(bass), vel=0.55, where=0.05)
    q.pluck(-25, "vlapizz", s.line(pah(F, CE, DM, FC, F7, BB, FA, "A#3+D4+G4", C7, "G3+A#3+C4")), vel=0.45, where=-0.3)
    q.pluck(-28, "piano", s.line(bars("F4:2 A4:2 C5:2 F5:2 C5:2 A4:2", "E4:2 G4:2 C5:2 E5:2 C5:2 G4:2", "F4:2 A4:2 D5:2 F5:2 D5:2 A4:2", "E4:2 A4:2 C5:2 E5:2 C5:2 A4:2", "D#4:2 A4:2 C5:2 D#5:2 C5:2 A4:2", "D4:2 F4:2 A4:2 D5:2 A4:2 F4:2", "C4:2 F4:2 A4:2 C5:2 A4:2 F4:2", "D4:2 G4:2 A#4:2 D5:2 A#4:2 G4:2", "E4:2 G4:2 A#4:2 C5:2 A#4:2 G4:2", "C4:2 E4:2 G4:2 A#4:2 G4:2 E4:2"), shift=12), vel=0.3, where=0.3)
    q.play(-26, "vc", s.line(bars(TENTH[:4], "D#3h:12", TENTH[4:7], "A#2h:12", "C3h:12")), vel=0.42, players=2, where=0.3)
    q.play(-27, "horn", s.line(bars("D4:12", "C4h:12", "D4h:12", "E4h:12", "C4h:12"), 5), vel=0.4, where=-0.25)
    q.strike(-35, [(s.at(i) + q.o, TRI % 1, 0, 0, 1.2) for i in (0, 2, 5, 7)])
    q.stop(end + 0.02, 0.06)
    return q.done(0)


def teased(f):
    a, b = f.said["R01"][1] + 0.12, f.said["N25"][1] + 0.1
    q = Cue("teased", a, b + 0.6, 1.0)
    q.play(-25, "bn", q.note(a, "A2", 0.14, "'") + q.note(a + 0.26, "D2", 0.2, "'") + q.note(b, "C#3", 0.14, "'") + q.note(b + 0.24, "D2", 0.2, "'"), vel=0.55, where=-0.1)
    q.pluck(-25, "cbpizz", q.note(a + 0.26, "D2", 0.3) + q.note(b + 0.24, "D2", 0.3), vel=0.55)
    return q.done(0, ("yarn", -14.0, 1.6))


def parting(f):
    a, b, c, d, e, off = f.at("S29b"), f.at("S30a"), f.at("S30b"), f.at("S30c"), f.at("S31"), f.hit("S31", "lamp_off")
    q = Cue("parting", a, f.end("S31"), 3.0)
    s = q.sheet([a, b, c, (c + d) / 2, d, (d + e) / 2, e, off, off + 2.5])
    soft = q.dyn((a, 0.12), (b, 0.26), (d, 0.4), (e, 0.28), (off, 0.16))
    q.play(-28, "cb", s.line(bars("D2:12", "A#1h:12", "D2h:12", "C2h:12", "A#1h:12", "A1h:12", "G1h:6 A1h:6")), dyn=soft, where=0.1, bite=-90)
    q.play(-27, "vc", s.line(bars("A2:12", "F2h:12", "F2+A2:12", "E2+A2:12", "F2+D3:12", "F2+C3:12", "D3:6 E3h:6")), dyn=soft, players=2, where=0.3, bite=-90)
    q.play(-28, "vla", s.line(bars(REST, "D3+A3:12", "D3+F3:12".replace("D3", "D4"), "C4+E4:12", "D4+F4:12", "C4+F4:12", "A#3+D4:6 G3+C#4:6")), dyn=soft, players=2, where=-0.05, bite=-90)
    q.play(-21, "solo", s.line(bars("-:4 A4:4 D5:4", "E5h:8 C5h:4", "-:4 F4:4 A#4:4", "C5h:8 A4h:4", "A#4h:6 A4h:6"), 2), dyn=q.dyn((c, 0.42), (d, 0.5), (e, 0.36), (off, 0.2)), where=0.1)
    q.pluck(-26, "piano", s.line(bars("D3:4 -:8", "C3:4 -:8", "A#2:4 -:8", "A2:4 -:8"), 2), vel=0.3, where=0.2, ring=1.4)
    q.pluck(-25, "piano", q.note(f.hit("S31", "fan_stop") + 0.5, "D2+A2", 1.5), vel=0.3, where=0.1, ring=2.0)
    q.stop(off, 0.5)
    o, x = q.done(0)
    k = Cue("dark", f.hit("S31", "fan_stop") + 0.5, f.end("S31"), 3.0)
    k.pluck(-25, "piano", k.note(k.start, "D2+A2", 1.6), vel=0.3, where=0.1, ring=2.4)
    return [(o, x), k.done(0)]


COLD = dict(D="D3':2 D3':2 D#3':2 D3':2 F3':2 D#3':2", E="D3':2 D3':2 G3':2 D3':2 A#3':2 G3':2", G="D3':2 D3':2 G3':2 A3':2 A#3':2 A3':2", A="C#3':2 C#3':2 G3':2 C#3':2 A#3':2 G3':2")


def limp(f):
    a, slam, boom = f.at("S32b"), f.hit("S33a", "slam"), f.hit("S33b", "explode")
    n = max(4, round((slam - a) / 1.0))
    q = Cue("limp", a, boom, 1.8)
    s = q.sheet([a + (slam - a) * i / n for i in range(n)] + [slam, (slam + boom) / 2, boom, boom + 0.9])
    plan = (["D", "E", "D", "E", "G", "A", "G", "A"])[: n - 2] + ["G", "A"]
    osti = [COLD[c] for c in plan] + [COLD["D"], COLD["A"]]
    q.play(-21, "vc", s.line(bars(osti)), vel=0.85, players=2, where=0.3)
    q.play(-22, "vla", s.line(bars(osti), shift=12), vel=0.8, players=2, where=-0.1)
    q.play(-23, "vln", s.line(bars(osti), shift=24), vel=0.75, players=2, where=-0.4)
    q.play(-25, "vlntrem", s.line(bars([{"D": "A5:12", "E": "A#5:12", "G": "A#5:12", "A": "C#6:12"}[c] for c in plan])), vel=0.6, where=-0.3)
    beat = ["D2!':4 -:8"] * n + ["D2!':3 -:9", "D2':4 -:8", "D2!:8 -:4"]
    q.play(-18, "tba", s.line(bars(beat)), vel=0.92, where=0.1)
    q.play(-19, "tbn", s.line(bars(["-:12"] * n, "D3+A3+D#3!':3 -:9", REST, "D3+A3!:8 -:4")), vel=0.95, where=0.3)
    q.play(-20, "horn", s.line(bars(["-:4 A3:4 D4!:4", "D#4h:8 C#4h:4"] * (n // 2), [REST] * (n % 2), "D4+D#4!':3 -:9", REST, "D4+F4!:8 -:4")), vel=0.85, players=2, where=-0.2)
    q.strike(-17, [(s.at(i) + q.o, BD % 6, 0, 0, 0.9) for i in range(n)] + [(slam, BD % 7, 2, 0, 1.3), (boom, BD % 7, 2, 0, 1.4), (boom, CYM % "f", -8, 0, 2.0)])
    q.strike(-24, [(s.at(i, k) + q.o, SN % v, g, 0, 0.25) for i in range(n) for k, v, g in ((4, 5, 0), (8, 5, 0), (10, 3, -7))])
    return q.done(0)


def stutter(f):
    a, b, slam, boom = f.at("S33c"), f.at("S33d"), f.hit("S33e", "slam"), f.hit("S33e", "explode")
    q = Cue("stutter", a, boom, 2.0)
    pale = q.dyn((a, 0.14), (b, 0.24), (slam, 0.6))
    q.play(-27, "vlntrem", q.note(a, "D5+D#5", b - a) + q.note(b, "E5+F5", slam - b - 0.05), dyn=pale, where=-0.3)
    q.play(-26, "cbtrem", q.note(a, "D2", slam - a - 0.05), dyn=pale, where=0.1)
    q.strike(-25, [(float(t), BD % 2, 0 if i % 2 == 0 else -4, 0, 0.7) for i, t in enumerate(np.arange(a + 0.3, slam - 0.3, 0.55))])
    w = (slam - b) / 6
    q.play(-23, "solo", q.note(b + w * 1.0, "C5", w * 0.7) + q.note(b + w * 1.8, "F5", w * 0.5) + q.note(b + w * 3.2, "C5", w * 0.6) + q.note(b + w * 3.9, "F#5", w * 1.4), vel=0.42, where=0.1)
    for t, g in ((slam, -17), (boom, -16)):
        q.play(g, "tba", q.note(t, "D2", 0.5, "!'"), vel=0.97, where=0.1)
        q.play(g - 1, "tbn", q.note(t, "D3+D#3+A3", 0.5, "!'"), vel=0.97, where=0.3)
        q.play(g - 2, "horn", q.note(t, "D4+D#4", 0.5, "!'"), vel=0.95, where=-0.2)
    q.strike(-15, [(slam, BD % 7, 0, 0, 1.3), (boom, BD % 7, 0, 0, 1.6), (boom, CYM % "f", -8, 0, 2.0)])
    return q.done(0)


def hollow(f):
    a, b = f.at("S34"), f.end("S34")
    q = Cue("hollow", a, b, 1.5)
    q.play(-30, "cb", q.note(a + 0.3, "D2", b - a - 0.4), vel=0.2, where=0.1, bite=-90)
    q.play(-33, "vln", q.note(a + 0.8, "A5", b - a - 1.0), vel=0.15, where=-0.2, bite=-90)
    q.pluck(-28, "harp", q.note(a + 1.2, "D3", 1.0) + q.note(a + 2.6, "A3", 1.0) + q.note(b - 0.6, "D#4", 1.0), vel=0.35, where=-0.2)
    return q.done(0)


def toppled(f):
    hop, boom, drop = f.hits("S35a", "hop_toy"), f.hit("S35a", "explode"), f.hit("S35a", "toy_fall")
    a, b = f.at("S35b"), f.end("S35b")
    q = Cue("toppled", hop[0], b, 1.0)
    q.pluck(-26, "xylo", [e for t, n in zip(hop, ["D5", "D#5", "E5"]) for e in q.note(t, n, 0.15)], vel=0.6, where=0.3)
    q.pluck(-26, "xylo", [e for i, n in enumerate(["C#5", "A4", "G4"]) for e in q.note(drop + i * 0.14, n, 0.2)], vel=0.5, where=0.3)
    q.play(-19, "tba", q.note(boom, "D2", 0.4, "!'"), vel=0.95, where=0.1)
    q.play(-20, "tbn", q.note(boom, "D3+G#3", 0.4, "!'"), vel=0.95, where=0.3)
    grow = q.dyn((a, 0.3), (b, 0.8))
    q.play(-24, "tba", q.note(a, "D2", b - a - 0.1), dyn=grow, where=0.1)
    q.play(-25, "vctrem", q.note(a, "D3+D#3", b - a - 0.1), dyn=grow, where=0.3)
    q.play(-26, "vlntrem", q.note(a, "A5+A#5", b - a - 0.1), dyn=grow, where=-0.3)
    q.strike(-22, [(float(t), BD % 5, 0, 0, 0.9) for t in np.arange(a, b - 0.2, 1.0)])
    q.stop(b, 0.1)
    return q.done(0)


def recalled(f):
    t = f.hit("S37", "snore") + 0.62
    q = Cue("recalled", t, t + 3, 3.0)
    q.pluck(-27, "harp", q.note(t, "C5", 1.5) + q.note(t + 0.5, "F5", 2.0), vel=0.36, where=-0.1)
    q.pluck(-35, "glock", q.note(t + 0.5, "F6", 2.0), vel=0.3, where=0.2)
    return q.done(0)


def found(f):
    q = Cue("found", f.at("S38a"), f.end("S38c"), 2.0)
    for id, n, u in (("S38a", "D2", "D3+A3"), ("S38b", "E2", "E3+B3"), ("S38c", "F2", "F3+C4")):
        t = f.at(id)
        q.pluck(-17, "cbpizz", q.note(t, n, 0.4, "!"), vel=0.95)
        q.pluck(-19, "vcpizz", q.note(t, u, 0.35, "!"), vel=0.9, where=0.25)
        q.pluck(-20, "vlapizz", [dict(e, note=e["note"] + 12) for e in q.note(t, u, 0.3, "!")], vel=0.9, where=-0.25)
    q.strike(-20, [(f.at(i), BD % 5, 0, 0, 0.8) for i in ("S38a", "S38b", "S38c")])
    a, b = max(f.at("S38c") + 0.75, f.said["N34"][1] - 0.6), f.end("S38c")
    glow = q.dyn((a, 0.12), (a + 1.1, 0.34), (b, 0.24))
    q.play(-25, "vc", q.note(a, "F2+C3", b - a), dyn=glow, players=2, where=0.3, bite=-90)
    q.play(-26, "vla", q.note(a, "A3+E4", b - a), dyn=glow, players=2, where=-0.05, bite=-90)
    m = f.said["N34"][1] + 0.1
    q.play(-23, "cl", q.note(m, "G5", 0.95) + q.note(m + 0.95, "E5", max(0.5, b - m - 0.95), "h"), vel=0.34, where=-0.1)
    return q.done(0)


def roused(f):
    turn, pokes, yes = f.hit("S40a", "heads_turn"), f.hits("S40b", "poke"), f.said["I09"][1]
    q = Cue("roused", turn, yes + 0.8, 1.2)
    q.play(-31, "vln", q.note(turn + 0.5, "C6", yes - turn - 0.7), dyn=q.dyn((turn, 0.1), (yes, 0.26)), where=-0.3, bite=-90)
    q.pluck(-25, "vlnpizz", [e for t, n in zip(pokes, ["C5", "D5"]) for e in q.note(t, n, 0.2)], vel=0.5, where=-0.2)
    q.pluck(-24, "vlnpizz", q.note(yes + 0.12, "C5", 0.2) + q.note(yes + 0.42, "F5", 0.3), vel=0.55, where=-0.2)
    q.pluck(-25, "cbpizz", q.note(yes + 0.42, "F2", 0.4), vel=0.5)
    return q.done(0)


def running(f):
    a, b = f.at("S41a"), f.end("S41a")
    q = Cue("running", a, f.end("S41e"), 1.4)
    s = q.sheet([a + (b - a) * i / 3 for i in range(5)])
    q.play(-23, "cl", s.line(bars("-:4 C5':4 F5':4", "G5':4 -:4 E5':4", "-:4 D5':4 E5':4", "F5':4 -:8")), vel=0.5, where=-0.1)
    q.pluck(-23, "cbpizz", s.line(bars("F2:4 -:8", "E2:4 -:8", "C2:4 -:8", "F2:4 -:8")), vel=0.55)
    q.pluck(-26, "vlapizz", s.line(pah("A3+C4", "G3+C4", "A#3+E4")), vel=0.45, where=-0.3)
    sit, ask, pay, oh = f.said["S05"][1], f.said["I11"][1], f.said["S06"][1], f.said["I12"][1]
    q.pluck(-26, "vlnpizz", q.note(ask + 0.08, "C5", 0.15) + q.note(ask + 0.26, "E5", 0.2), vel=0.5, where=-0.2)
    q.pluck(-24, "cbpizz", q.note(sit + 0.05, "C2", 0.3) + q.note(pay + 0.06, "F2", 0.4, "!"), vel=0.6)
    q.pluck(-24, "vlapizz", q.note(pay + 0.06, "A3+C4+F4", 0.3, "!"), vel=0.65, where=-0.25)
    q.strike(-29, [(pay + 0.06, TRI % 2, 0, 0, 1.0)])
    q.pluck(-30, "glock", q.note(oh + 0.05, "A5", 0.2) + q.note(oh + 0.2, "C6", 0.8), vel=0.45, where=0.3)
    return q.done(0, ("yarn", -14.0, 1.6))


def aboard(f):
    lamp, b, eye, jump = f.hit("S42a", "lamp_on"), f.at("S42b"), f.at("S42c"), f.hit("S43b", "waltz_swell")
    q = Cue("aboard", lamp, jump, 0.8)
    warm = q.dyn((lamp, 0.18), (lamp + 1.0, 0.46), (eye, 0.42), (jump, 0.95))
    s = q.sheet([lamp, b, (b + eye) / 2, eye] + [eye + (jump - eye) * i / 4 for i in range(1, 5)])
    q.play(-24, "vc", s.line(bars("F2+C3:12", "A#2:12", "A#2h:12", "A2h+F3:12".replace("h", ""), "C3:12", "C3h:12", "C3h:12")), dyn=warm, players=2, where=0.3, bite=-90)
    q.play(-25, "vla", s.line(bars("A3+C4:12", "A3+D4:12", "G3+C#4:12", "A3+C4:12", "A#3+D4:12", "A#3+E4:12", "A#3+E4:12")), dyn=warm, players=2, where=-0.05, bite=-90)
    q.play(-25, "vln", s.line(bars("F4+A4+C5:12", "F4:12", "F4:12", "F4:12", "F4+A#4:12", "G4+C5:12", "G4+C5+E5:12")), dyn=warm, players=2, where=-0.35, bite=-90)
    q.play(-22, "horn", s.line(bars("D4:8 C4h:4", "C#4h:8 A#3h:4", "C4h:12"), 1), vel=0.42, players=2, where=-0.2)
    q.pluck(-25, "harp", [e for i, n in enumerate(["F3", "C4", "F4", "A4", "C5", "F5"]) for e in q.note(lamp + 0.06 * i, n, 1.5)], vel=0.5, where=-0.3)
    q.pluck(-31, "glock", q.note(lamp + 0.05, "C6+F6", 1.5), vel=0.45, where=0.35)
    pulse = "C4':2 G4':2 C5':2 G4':2 C5':2 G4':2"
    q.play(-25, "vln", s.line(bars(pulse, pulse, "C4':2 G4':2 C5':2 G4':2 D5':2 E5':2"), 4), dyn=warm, players=2, where=-0.4)
    q.play(-24, "tba", s.line(bars("C2:12", "C2h:12", "C2h:12"), 4), dyn=warm, where=0.1)
    roll = np.arange(s.at(4) + q.o, jump - 0.04, 0.072)
    q.strike(-23, [(float(t), TIMP % (1 if i < len(roll) * 0.5 else 3), -16 + 16 * i / len(roll), 0, 0.5) for i, t in enumerate(roll)])
    q.strike(-25, [(jump - 2.9, SWELL % "Median", 0, 0, 3.2)])
    return q.done(0)


def ascent(f):
    a, sky = f.hit("S43b", "waltz_swell"), f.at("S44a")
    q = Cue("ascent", a, a + 7.5, 1.5)
    s = q.steady(a, 6)
    fall = q.dyn((a, 0.92), (a + 3.2, 0.9), (a + 4.6, 0.4), (a + 6.8, 0.1))
    scale = "C4:1 D4:1 E4:1 F4:1 G4:1 A4:1 A#4:1 C5:1 D5:1 E5:1 F5:1 G5:1"
    q.play(-21, "vln", s.line(scale), vel=0.9, players=2, where=-0.35, bite=-14)
    q.play(-23, "fl", s.line(scale, shift=12), vel=0.8, where=0.2)
    q.pluck(-21, "harp", s.line("F3:1 A3:1 C4:1 F4:1 A4:1 C5:1 F5:1 A5:1 C6:1 F6:1 A6:1 C7:1"), vel=0.75, where=-0.3)
    tune = bars("C5:4 -:4 F5:4".replace("C5:4 -:4", "-:4 C5:4"), "G5h:8 E5h:4", "-:4 A4:4 D5:4", "E5h:12")
    q.play(-17.5, "vln", s.line(tune, 1), dyn=fall, players=3, where=-0.35)
    q.play(-20, "solo", s.line(tune, 1, 12), dyn=fall, where=0.1)
    q.play(-22, "fl", s.line(tune, 1, 12), dyn=fall, where=0.25)
    q.play(-20, "horn", s.line(bars("A3+C4!:12", "A#3h+C4:12".replace("h", ""), "A3+C4:12", "A3+C4:12"), 1), dyn=fall, players=3, where=-0.2)
    q.play(-21, "tpt", s.line(bars("F4+A4!:9 -:3", "E4+G4:9 -:3"), 1), dyn=fall, where=0.12)
    q.play(-21, "tbn", s.line(bars("F3+C4!:12", "G3+C4:12"), 1), dyn=fall, where=0.3)
    q.play(-20, "tba", s.line(bars("F2!:12", "E2h:12", "D2h:12"), 1), dyn=fall, where=0.1)
    q.play(-22, "vc", s.line(bars("A2+F3:12", "G2+E3:12", "F3:12", "E3h:12"), 1), dyn=fall, players=2, where=0.3)
    q.play(-23, "vla", s.line(bars("C4+F4:12", "C4+E4:12", "A3+D4:12", "A3+C4:12"), 1), dyn=fall, players=2, where=-0.05)
    q.strike(-17, [(a, BD % 7, 0, 0, 1.4), (s.at(1) + q.o, BD % 7, 1, 0, 1.8), (s.at(1) + q.o, CYM % "fff", -8, 0, 3.0), (s.at(2) + q.o, BD % 5, -2, 0, 1.2)])
    return q.done(0)


def sky(f):
    a, b = f.at("S44c"), f.at("S45a")
    q = Cue("sky", a, b, 3.0)
    s = q.sheet([a + (b - a) * i / 5 for i in range(6)])
    q.pluck(-22, "piano", s.line(bars(LULL[:4], "A#4:12")), vel=0.36, where=0.08, ring=0.8)
    q.pluck(-27, "piano", s.line(bars("A#2:4 F3:4 A3:4", "A#2:4 F3:4 G3:4", "A2:4 F3:4 C4:4", "F#2:4 C3:4 A3:4", "G2:4 D3:4 F3:4")), vel=0.28, where=-0.05, ring=1.2)
    q.pluck(-34, "glock", s.line(bars(LULL[:3]), shift=12), vel=0.3, where=0.3)
    pad = q.dyn((a, 0.12), (a + 4, 0.22), (b, 0.3))
    q.play(-31, "vla", s.line(bars(REST, "F3+C#4:12", "F3+C4:12", "F#3+C4:12", "F3+A#3:12")), dyn=pad, players=2, where=-0.05, bite=-90)
    q.play(-31, "vc", s.line(bars(REST, "A#2:12", "A2h:12", "F#2h:12", "G2h:12")), dyn=pad, players=2, where=0.3, bite=-90)
    return q.done(0)


def memory(f):
    a = f.at("S45c")
    q = Cue("memory", a, a + 4.5, 1.6)
    s = q.steady(a, 3)
    tune = [THEME[0], THEME[2], THEME[4]]
    q.pluck(-22, "cbpizz", s.line(bars("F2:4 -:8", "D2:4 -:8", "A#1:4 -:8")), vel=0.5)
    q.pluck(-26, "vlapizz", s.line(pah(F, DM, BB)), vel=0.4, where=-0.3)
    q.pluck(-23, "harp", s.line(bars(tune)), vel=0.45, where=-0.2)
    q.pluck(-31, "glock", s.line(bars(tune), shift=12), vel=0.4, where=0.3)
    q.play(-23, "cl", s.line(bars(tune[1:]), 1), vel=0.42, where=-0.1)
    q.play(-22, "solo", s.line(tune[2], 2), vel=0.5, where=0.12)
    q.play(-28, "vc", s.line(bars("A2:12", "F3:12", "D3h:12")), vel=0.35, players=2, where=0.3, bite=-90)
    return q.done(0)


def falling(f):
    a, b = f.at("S46a"), f.at("S47a")
    q = Cue("falling", a, b, 0.3)
    s = q.sheet([a + (b - 0.05 - a) * i / 7 for i in range(8)])
    slow = q.dyn((a, 0.42), ((a + b) / 2, 0.3), (b - 0.8, 0.4), (b, 0.3))
    q.play(-23, "vln", s.line(bars("D5:12", "C5h:12", "A#4h:12", "A4h:12", "G4h:12", "F4h:12", "E4h:12")), dyn=slow, players=3, where=-0.35, bite=-90)
    q.play(-25, "vla", s.line(bars("F4:12", "F4h:12", "D4h:12", "C4h:12", "C4h:12", "A3h:12", "A#3h:12")), dyn=slow, players=2, where=-0.05, bite=-90)
    q.play(-24, "vc", s.line(bars("A#3:12", "A3h:12", "G3h:12", "F3h:12", "E3h:12", "D3h:12", "C3h:12")), dyn=slow, players=2, where=0.3, bite=-90)
    q.play(-26, "cb", s.line(bars("C2:12", "C2h:12", "C2:12", "C2h:12", "C2:12", "C2h:12", "C2:12")), dyn=slow, where=0.1, bite=-90)
    q.play(-32, "fl", s.line(bars("C6:12", "C6h:12", "C6:12", "C6h:12", "C6:12", "C6h:12", "C6:12")), vel=0.25, where=0.25)
    q.stop(b - 0.12, 0.12)
    return q.done(0)


def landed(f):
    a, e = f.hit("S47a", "waltz_end"), f.end("S47c")
    q = Cue("landed", a, e, 2.2)
    w = (e - a) / 4.9
    s = q.sheet([a, a + w, a + 2.05 * w, a + 3.2 * w, a + 4.6 * w])
    q.pluck(-22, "cbpizz", s.line(bars("F2:4 -:8", "E2:4 -:8", "F2:4 -:8")), vel=0.42)
    q.pluck(-22, "harp", s.line(bars("F2+C3+A3:4 C5:4 F5:4", "E2+C3+G3:12", "F2+C3+A3+C4:4 F4:4 A4:4", "C5:4 F5:4 C6:4")), vel=0.42, roll=0.04, where=-0.25)
    q.play(-20, "cl", s.line(bars(THEME[:2], "F5h:12", "F5h:8 -:4")), dyn=q.dyn((a, 0.36), (a + 2 * w, 0.42), (e, 0.2)), where=-0.1)
    pad = q.dyn((a, 0.16), (a + w, 0.36), (a + 2.5 * w, 0.42), (e, 0.12))
    q.play(-25, "vc", s.line(bars("A2:12", "G2h:12", "F2h+C3:12".replace("h", ""), "F2+C3:12")), dyn=pad, players=2, where=0.3, bite=-90)
    q.play(-25, "vla", s.line(bars("C4+F4:12", "C4+E4:12", "A3+F4:12", "A3+F4:12")), dyn=pad, players=2, where=-0.05, bite=-90)
    q.play(-26, "vln", s.line(bars(REST, "G4+C5:12", "A4+C5:12", "A4+C5:12")), dyn=pad, players=3, where=-0.35, bite=-90)
    q.play(-23, "solo", s.line("-:4 C6:8", 2), vel=0.32, where=0.12)
    q.pluck(-32, "glock", s.line(bars("-:4 C6:4 F6:4", "G6:12", "-:12", "-:8 F6:4")), vel=0.35, where=0.3)
    return q.done(0)


def closing(f):
    a, till = f.at("S48a"), f.hit("S48b", "till")
    n = max(6, round((till - a) / 1.5))
    q = Cue("closing", a, till, 2.2)
    s = q.sheet([a + (till - a) * i / n for i in range(n + 2)])
    pick = {8: [0, 1, 2, 3, 4, 5, 6, 7], 9: [0, 1, 2, 3, 3, 4, 5, 6, 7], 7: [0, 1, 2, 3, 4, 6, 7], 10: [0, 1, 2, 3, 0, 1, 4, 5, 6, 7], 6: [0, 1, 4, 5, 6, 7]}[n]
    pads = [F, CE, DM, FC, BB, FA, "A#3+D4+G4", C7]
    tune, low, chords, tenth = ([t[i] for i in pick] for t in (THEME, LOW, pads, TENTH))
    if n == 9:
        tune[4], low[4], chords[4], tenth[4] = "D#5h:8 C5h:4", "A1:4 -:8", F7, "D#3h:12"
    q.pluck(-20, "piano", s.line(bars(tune, "F5:12")), vel=0.45, where=0.1, ring=0.5)
    q.play(-23, "cl", s.line(bars(REST, REST, tune[2:], "F5h:6 -:6")), vel=0.42, where=-0.15)
    q.pluck(-22, "cbpizz", s.line(bars(low, "F2:4 -:8")), vel=0.52)
    q.pluck(-26, "vlapizz", s.line(pah(*chords)), vel=0.42, where=-0.3)
    q.play(-27, "vc", s.line(bars(REST, REST, tenth[2:], "A2+F3:8 -:4")), vel=0.36, players=2, where=0.3)
    q.play(-23, "solo", s.line(bars([REST] * (n - 4), tune[-4:], "F5h:6 -:6"), shift=0), dyn=q.dyn((a, 0.4), (till, 0.6)), where=0.15)
    q.pluck(-31, "glock", s.line(bars(tune, "F6:12".replace("F6", "F5")), shift=12), vel=0.38, where=0.3)
    q.strike(-34, [(s.at(i) + q.o, TRI % 1, 0, 0, 1.2) for i in range(0, n, 2)] + [(till, TRI % 2, 3, 0, 1.4)])
    o, x = q.done(0, ("hall", -16.0, 2.4))
    end = f.hits("S48b", "pen")[-1] + 0.75
    k = Cue("tag", end, end + 1.2, 1.2)
    k.pluck(-22, "vlnpizz", k.note(end, "C5", 0.2) + k.note(end + 0.32, "F5", 0.3), vel=0.55, where=-0.2)
    k.pluck(-22, "cbpizz", k.note(end + 0.32, "F2", 0.5), vel=0.6)
    k.pluck(-27, "vlapizz", k.note(end + 0.32, "A3+C4", 0.3), vel=0.5, where=-0.3)
    k.pluck(-30, "glock", k.note(end + 0.32, "F6", 1.0), vel=0.4, where=0.3)
    return [(o, x), k.done(0)]


CUES = [hiring, wreck, skirmish, pasting, title, galop, hold_please, swagger, lost_hand, morning, curt, boarding, fanfare, battle, excuses, first_landing, lecture, waltz, cashier, evening, autumn, teased, parting, limp, stutter, hollow, toppled, recalled, found, roused, running, aboard, ascent, sky, memory, falling, landed, closing]


def perform(score, only=None):
    f = Film(score)
    out = {}
    for c in CUES:
        if only and c.__name__ not in only:
            continue
        got = c(f)
        out[c.__name__] = got if isinstance(got, list) else [got]
    return out
