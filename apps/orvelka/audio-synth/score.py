import re

from stock import number

TOKEN = re.compile(r"(-|[A-G](?:#|b)?\d)((?:[!~/h'vp]|\^\d|@[aeiou])*):(\d+(?:\.\d+)?)")


class Song:
    def __init__(self, bpm):
        self.bpm = bpm
        self.step = 60 / bpm / 4
        self.bar = 16 * self.step

    def at(self, bar, step=0.0):
        return bar * self.bar + step * self.step


def line(song, text, bar=0, shift=0, vowel="o"):
    out = []
    for i, cell in enumerate(c for c in text.split("|") if c.strip()):
        pos = 0.0
        for word in cell.split():
            m = TOKEN.fullmatch(word)
            if not m:
                raise ValueError(f"{word} in {cell}")
            n = float(m[3])
            if m[1] != "-":
                mods = m[2]
                bend = mods[mods.index("^") + 1] if "^" in mods else "0"
                sung = mods[mods.index("@") + 1] if "@" in mods else vowel
                plain = re.sub(r"\^\d|@[aeiou]", "", mods)
                out.append(dict(at=song.at(bar + i, pos), dur=n * song.step, note=number(m[1]) + shift, mods=plain, bend=int(bend), vowel=sung))
            pos += n
        if abs(pos - 16) > 1e-6:
            raise ValueError(f"小節 {i} の長さ {pos}: {cell}")
    return out


def bars(text):
    return len([c for c in text.split("|") if c.strip()])


def third(events, scale, steps=2):
    pcs = sorted(scale)
    out = []
    for e in events:
        n = e["note"]
        full = [12 * o + p for o in range(0, 11) for p in pcs]
        k = min(range(len(full)), key=lambda i: abs(full[i] - n))
        out.append(dict(e, note=full[k + steps]))
    return out
