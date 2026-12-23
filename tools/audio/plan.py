import numpy as np

import kit
import studio
from score import Song
from stock import number


def hush():
    return np.zeros((1, 2), np.float32)


class Plan:
    merge = staticmethod(studio.merge)
    riffs = staticmethod(studio.riffs)
    low = staticmethod(studio.low)
    number = staticmethod(number)
    kit = kit

    def __init__(self):
        self.parts = {}
        self.hits = []

    def put(self, name, events, shift=0):
        self.parts.setdefault(name, []).extend(dict(at=e["at"], dur=e["dur"], note=n + shift, bent=bool(e.get("bend")) or any(c in e.get("mods", "") for c in "/^~v")) for e in events for n in (e["notes"] if "notes" in e else [e["note"]]))

    def stereo(self, x):
        return hush()

    def rhythm(self, events, seconds, side, name):
        if side == 0:
            self.put("guitars", events)
        return np.zeros(1, np.float32)

    def lows(self, events, seconds, name):
        self.put("bass", events)
        return np.zeros(1, np.float32)

    def solo(self, events, seconds, name, side, song, **_):
        self.put("lead-" + name[-1], events)
        return hush()

    def crew(self, events, seconds, name, style="forte", lift=()):
        self.put("choir", events)
        self.put("choir-low", events, -12)
        return hush()

    def yell(self, events, seconds, name):
        return hush()

    def brass(self, parts, seconds, name):
        for i, (kind, events, *_) in enumerate(parts):
            self.put(f"{kind}{i}", events)
        return hush()

    strings = brass

    def front(self, rows, seconds, name):
        for events, _ in rows:
            self.put("front", events)
        return hush()

    def pluck(self, rows, song: Song, seconds, name):
        self.put("pluck", [dict(at=song.at(b, i * 2), dur=song.step * 4, note=number(n)) for b, r in rows for i, n in enumerate(r.split()) if n != "-"])
        return hush()

    def hollow(self, events, seconds, name, kind="green", *_):
        self.put(kind, events)
        return hush()

    def upright(self, events, seconds, name, *_):
        self.put("upright", events)
        return hush()

    def iron(self, song, seconds, timpani=(), **_):
        return hush()

    def kitchen(self, hits, seconds, name):
        self.hits = hits
        self.kitkey = (hits, seconds, name)
        return hush()

    def close(self):
        hits, seconds, name = self.kitkey
        return studio.unpack(studio.keep(f"{name}-kit", ["kit"], lambda: studio.pack(kit.perform(hits, seconds, name)), hits, seconds))

    def light(self, hits, seconds, name):
        self.hits = hits
        return hush()

    def quay(self, *_):
        return hush()


def read(song):
    p = Plan()
    song.stems(p)
    return p


TUNES = ("lead", "front", "choir", "horn", "vc0", "vln0")
LOWEST = ("bass", "upright", "tba")


def clashes(plan, song, least=0.12):
    out = []
    names = list(plan.parts)
    for a in names:
        if not a.startswith(TUNES) or a == "choir-low":
            continue
        for b in names:
            if a == b or b.startswith(LOWEST):
                continue
            for m in plan.parts[a]:
                for n in plan.parts[b]:
                    both = min(m["at"] + m["dur"], n["at"] + n["dur"]) - max(m["at"], n["at"])
                    if both < least:
                        continue
                    if any(n["note"] - (m["note"] + k) in (1, 13) for k in (-12, 0, 12)):
                        out.append((round(max(m["at"], n["at"]) / song.bar, 2), a, m["note"], b, n["note"], round(both, 2)))
    return sorted(set(out))
