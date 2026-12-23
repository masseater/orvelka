import functools
import os
import re

import numpy as np

from dsp import db, seeded
from stock import SR, catalog, find, load, number, raw, tuned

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

    def note(self, note, vel, rng, detune=0.0):
        r = self.choose(note, vel, rng)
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


def growly(kind):
    pat = re.compile(NOTE.lower() + r"_(pp|p|mp|mf|f|ff|fff)_rr(\d+)\.wav")
    order = ["pp", "p", "mp", "mf", "f", "ff", "fff"]

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), order.index(m[2]), int(m[3]))

    return keys("growly_" + kind, f"growly/{kind}/*.wav", parse)


def vsco(path, name):
    pat = re.compile(r".*?_?" + NOTE + r"_(?:v(\d+)(?:_(?:RR|rr)?(\d+))?.*|([pf]))\.wav")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), int(m[2]) if m[2] else "pf".index(m[4]), int(m[3] or 1))

    return keys("vsco_" + name, f"vsco/{path}/*.wav", parse, 0 if "Solo Violin" in path else 12)


@functools.lru_cache(maxsize=None)
def take(folder, mics):
    out = {}
    for mic in mics:
        for p in find(f"rusty/Samples/{folder}/{mic}/*.flac"):
            m = re.search(r"_vl(\d+)_rr(\d+)", os.path.basename(p))
            if m:
                out.setdefault(int(m[1]), {}).setdefault(int(m[2]), {})[mic] = p
    return out


class Drums:
    def __init__(self):
        self.last = {}

    def hit(self, folder, mics, vel, rng):
        table = take(folder, mics)
        layers = sorted(table)
        at = np.clip(vel, 0, 1) * (len(layers) - 1)
        vl = layers[int(round(at))]
        rounds = sorted(k for k, v in table[vl].items() if len(v) == len(mics))
        pick = int(rng.integers(len(rounds)))
        if len(rounds) > 1 and self.last.get((folder, vl)) == pick:
            pick = (pick + 1) % len(rounds)
        self.last[(folder, vl)] = pick
        return {mic: load(p) for mic, p in table[vl][rounds[pick]].items()}
