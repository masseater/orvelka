import re


from stock import SR, catalog, find, load, number, tuned

NOTE = r"([a-gA-G](?:#|b)?-?\d)"


class Keys:
    def __init__(self, rows, near=4):
        self.rows = [r for r in rows if r["dur"] > 0.05]
        self.near = near
        self.table = {}
        for r in self.rows:
            self.table.setdefault(r["vel"], {}).setdefault(r["note"], []).append(r)
        self.layers = sorted(self.table)
        self.last = {}

    def choose(self, note, vel, rng):
        layer = self.table[self.layers[min(len(self.layers) - 1, int(vel * len(self.layers)))]]
        key = min(layer, key=lambda k: (abs(k - note), k))
        rows = layer[key]
        pick = int(rng.integers(len(rows)))
        if len(rows) > 1 and self.last.get(key) == pick:
            pick = (pick + 1) % len(rows)
        self.last[key] = pick
        return rows[pick]

    def note(self, note, vel, rng, detune=0.0, hop=0):
        r = self.choose(note + hop, vel, rng)
        cents = r["cents"] if r["cents"] is not None and abs(r["cents"]) < 70 else 0.0
        semi = round(note - r["note"] - cents / 100 + detune, 3)
        x = load(r["path"], semi)
        return x[int(r["onset"] / 2 ** (semi / 12) * SR) :], r


def keys(name, pattern, parse, shift=0, keep=lambda p: True):
    return Keys(catalog(name, lambda: tuned([p for p in find(pattern) if keep(p)], parse, shift)))


def gtx(kind):
    pat = re.compile(NOTE.lower() + "_" + re.escape(kind) + r"(\d+)\.flac")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), 0, int(m[2]))

    return keys("gtx_" + kind, "gtx/Samples/**/*.flac", parse)


def bass(kind):
    pat = re.compile(NOTE + "_" + re.escape(kind) + r"(\d+)\.flac")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), 0, int(m[2]))

    return keys("bass_" + kind, "bass/**/*.flac", parse, -12)


def vsco(path, name):
    pat = re.compile(r".*?_?" + NOTE + r"_(?:v(\d+)(?:_(?:RR|rr)?(\d+))?.*|([pf]))\.wav")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), int(m[2]) if m[2] else "pf".index(m[4]), int(m[3] or 1))

    return keys("vsco_" + name, f"vsco/{path}/*.wav", parse, 0 if "Solo Violin" in path else 12)
