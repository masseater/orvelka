import functools
import glob
import os
import re

import numpy as np

from band import Lane, cut
from dsp import db, eq, pan, peak, seeded, squeeze, stereo
from players import NOTE, keys
from stock import HOME, SR, load, number, onset


def twang(kind="green"):
    order = ["p", "mp", "mf", "f", "ff"]
    pat = re.compile(r"twang_" + NOTE + r"_(p|mp|mf|f|ff)_rr(\d+)\.wav")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), order.index(m[2]), int(m[3]))

    return keys("hollow_" + kind, f"hollow/Samples/{kind}/ord/*.wav", parse, -12)


def pizz():
    pat = re.compile(NOTE + r"_vl(\d)_rr(\d+)\.wav")

    def parse(n):
        m = pat.fullmatch(n)
        return m and (number(m[1]), int(m[2]), int(m[3]))

    return keys("meat_pizz", "meatbass/Samples/pizz/*.wav", parse)


def strum(events, seconds, key, book, ring=0.6, vel=0.5, loose=0.006, slide=0.0):
    rng = seeded("soft", key)
    lane = Lane(seconds, 1)
    for e in sorted(events, key=lambda e: e["at"]):
        v = float(np.clip(vel * (1.35 if "!" in e["mods"] else 1.0) * rng.uniform(0.88, 1.1), 0, 0.999))
        x, r = book.note(e["note"], v, rng)
        y = cut(stereo(x).mean(axis=1), e["dur"] + ring, min(0.5, ring * 0.8))
        lane.add(y, e["at"] + float(rng.normal(0.0, loose)), db(float(rng.normal(0, 0.7))) * (1.15 if "!" in e["mods"] else 1.0))
    return lane.x[:, 0]


BITS = {
    "k": ("kick", "kick_snoff", ("oh", "room", "kickmic"), (0.7, 0.8, 1.0)),
    "c": ("snare", "snare_crossstick", ("oh", "room", "snaremic"), (0.9, 0.9, 0.8)),
    "s": ("snare", "snare_center", ("oh", "room", "snaremic"), (0.9, 0.9, 0.8)),
    "b": ("snare", "snare_buzz", ("oh", "room", "snaremic"), (0.9, 0.9, 0.8)),
    "r": ("ride", "ride_ride", ("oh", "room"), (1.0, 0.6)),
    "f": ("flatride", "flatride_ride", ("oh", "room"), (1.0, 0.6)),
    "p": ("hh", "hh_pedal", ("oh", "room"), (1.0, 0.7)),
    "h": ("hh", "hh_closed", ("oh", "room"), (1.0, 0.7)),
    "t": ("ltom", "ltom_center", ("oh", "room"), (1.0, 1.0)),
    "u": ("htom", "htom_center", ("oh", "room"), (1.0, 1.0)),
    "z": ("crash", "crash_crash", ("oh", "room"), (1.0, 0.8)),
}


@functools.lru_cache(maxsize=None)
def tier(folder, stem, mic):
    out = {}
    for p in glob.glob(os.path.join(HOME, "virtuosity/Samples", mic, folder, f"{mic}_{stem}_vl*.*")):
        m = re.search(r"_vl(\d+)(?:_rr(\d+))?\.", os.path.basename(p))
        if m:
            out.setdefault(int(m[1]), []).append(p)
    return {k: sorted(v) for k, v in sorted(out.items())}


def kitlight(hits, seconds, key):
    rng = seeded("light", key)
    lane = Lane(seconds, 2)
    last = {}
    for at, name, vel in hits:
        folder, stem, mics, gains = BITS[name]
        layers = sorted(set.intersection(*[set(tier(folder, stem, m)) for m in mics]))
        i = int(np.clip(round(vel * (len(layers) - 1) + float(rng.normal(0, 0.6))), 0, len(layers) - 1))
        if last.get(name) == i:
            i = i - 1 if i else min(1, len(layers) - 1)
        last[name] = i
        when = at + float(rng.normal(0, 0.003))
        lead = tier(folder, stem, mics[-1] if mics[-1].endswith("mic") else mics[0])[layers[i]]
        k = int(rng.integers(len(lead)))
        head = onset(lead[k])
        for m, g in zip(mics, gains):
            x = load(tier(folder, stem, m)[layers[i]][k])
            lane.add(stereo(x)[int(max(0, head - 0.0) * SR) :], when, g)
    return lane.x


def cells(song, bar, rows):
    out = []
    for name, text in rows.items():
        t = text.replace(" ", "")
        if len(t) != 16:
            raise ValueError(f"{name} {len(t)} {text}")
        out += [(song.at(bar, i), name, int(c) / 9) for i, c in enumerate(t) if c != "."]
    return out
