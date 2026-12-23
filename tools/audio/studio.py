import glob
import hashlib
import json
import os

import numpy as np
from scipy import signal

import amp
import band
import kit
import lead
import orch
import soft
import voice
from band import Lane
from dsp import ceiling, db, eq, follow, pan, peak, rms, room, seeded, squeeze, stereo, warm, wet
from fx import clip, loop, take
from stock import HOME, SR, number

TAKES = os.path.join(HOME, "takes")
os.makedirs(TAKES, exist_ok=True)
SOURCE = {m.__name__: hashlib.sha1(open(m.__file__, "rb").read()).hexdigest()[:10] for m in (amp, band, kit, lead, orch, soft, voice)}


def keep(name, needs, make, *what):
    key = hashlib.sha1(json.dumps([name, [SOURCE[n] for n in needs], repr(what)]).encode()).hexdigest()[:16]
    path = os.path.join(TAKES, f"{name}-{key}.npy")
    if os.path.exists(path):
        os.utime(path)
        return np.load(path)
    x = np.asarray(make(), np.float32)
    np.save(path, x)
    return x


def riffs(table, song):
    out = []
    for bar, rows in sorted(table.items()):
        for i, text in enumerate(rows):
            events, _ = band.riff(text, song.bpm, song.at(bar + i))
            out += [dict(e, bar=bar + i) for e in events]
    return out


def merge(base, over):
    bars = {b + i for b, rows in over.items() for i in range(len(rows))}
    out = {}
    for b, rows in base.items():
        for i, r in enumerate(rows):
            if b + i not in bars:
                out[b + i] = [r]
    for b, rows in over.items():
        for i, r in enumerate(rows):
            out[b + i] = [r]
    return out


def low(events, floor=26):
    out = []
    for e in events:
        if not e["notes"]:
            continue
        n = e["notes"][0]
        while n - 12 >= floor:
            n -= 12
        while n < floor:
            n += 12
        out.append(dict(e, notes=[n], art="s" if e["art"] != "m" else "m"))
    return out


RIGS = [("precision", -12.0, "jvm2cab", None, 0.0), (None, -14.0, "jvmcrunch", "lead1990", -4.0)]


def rhythm(events, seconds, side, name):
    outs = []
    for layer, (pedal, push, head, cab, gain) in enumerate(RIGS):
        di = keep(f"{name}-di{side}{layer}", ["band"], lambda: band.guitar(events, seconds, side, layer), events, seconds)
        di = di / np.percentile(peak(di)[:: 48], 99.9) * db(-6)
        x = keep(f"{name}-amp{side}{layer}", ["band", "amp"], lambda: play(di, pedal, push, head, cab), events, seconds, pedal, push, head, cab)
        x = eq(x, ("hp", 82, 4), ("bell", 123, -2.0, 2.0), ("bell", 250, -1.5, 1.0), ("bell", 420, -2.0, 1.0), ("bell", 1750, 1.0, 0.8), ("bell", 3000, -3.0, 0.8), ("bell", 3400, -2.5, 1.4), ("bell", 5200, -1.0, 1.5), ("lp", 9800))
        outs.append(x / rms_live(x) * db(gain))
    return sum(outs)


def play(di, pedal, push, head, cab):
    y = amp.run(head, amp.run(pedal, di, push)) if pedal else amp.run(head, di, push)
    return amp.through(y, amp.cabinet(cab)) if cab else y


def rms_live(x):
    p = peak(x)
    w = SR // 20
    m = np.sqrt((p[: len(p) // w * w].reshape(-1, w) ** 2).mean(axis=1))
    live = m[m > m.max() * 0.08]
    return float(np.sqrt((live**2).mean())) if len(live) else 1.0


def lows(events, seconds, name):
    di = keep(f"{name}-bassdi", ["band"], lambda: band.bassline(events, seconds), events, seconds)
    di = di / np.percentile(peak(di)[:: 48], 99.9) * db(-6)
    dirt = keep(f"{name}-bassamp", ["band", "amp"], lambda: amp.run("bassdug", di, 0.0), events, seconds)
    deep = squeeze(eq(di, ("hp", 46, 4), ("bell", 78, 2.5, 1.0), ("lp", 260, 4)), -22, 5, 0.01, 0.12)
    grit = squeeze(eq(dirt, ("hp", 210, 4), ("bell", 420, -2.5, 1.0), ("bell", 1500, 2.5, 0.9), ("bell", 3000, 1.5, 1.2), ("lp", 5600)), -20, 4, 0.006, 0.1)
    return deep / rms_live(deep) + eq(grit, ("lp", 2400)) / rms_live(grit) * db(-9.0)


def ride(x, spans, song, floor=0.0):
    n = len(x)
    t = np.arange(0, n, 480) / SR
    g = np.full(len(t), floor)
    for a, b, v in spans:
        g[(t >= song.at(a) - 0.01) & (t < song.at(b) - 0.01)] = v
    k = np.hanning(9)
    g = np.convolve(np.pad(g, 4, "edge"), k / k.sum(), "valid")
    full = np.interp(np.arange(n), np.arange(len(t)) * 480, g)
    return x * db(full).astype(np.float32)[:, None] if x.ndim == 2 else x * db(full).astype(np.float32)


def duck(x, key, lo=700, hi=3600, depth=3.5):
    e = peak(key).astype(np.float64)
    top = np.percentile(e, 99) + 1e-6
    env = band_follow(np.clip(e / top, 0, 1))
    sos = signal.butter(2, [lo, hi], "bp", fs=SR, output="sos")
    mid = signal.sosfiltfilt(sos, x, axis=0).astype(np.float32)
    g = db(-depth * np.clip(env * 1.8, 0, 1)) - 1
    return x + mid * g.astype(np.float32)[:, None]


def band_follow(e):
    return follow(e, np.exp(-1 / (0.012 * SR)), np.exp(-1 / (0.18 * SR)))


def echo(x, song, steps=6, feed=0.34, low=350, high=4200, taps=5):
    x = stereo(x)
    src = eq(x, ("hp", low), ("lp", high))
    out = np.zeros_like(x)
    d = int(steps * song.step * SR)
    for k in range(1, taps + 1):
        n = d * k
        if n >= len(x):
            break
        s = src[: len(x) - n] * feed**k
        out[n:] += s if k % 2 else s[:, ::-1]
    return out


HALLS = {"slip": "03b-#3Ground-ST450*Stereo-BURST.wav", "mezz": "03a-#3Mezz-DPA4061-BURST.wav", "yarn": "02-TYS-DPA4061*BURST.wav", "cellar": "06a_CHouse-Cellar_DPA4061-Stereo-48K-BURST.wav"}


def space(x, name, gain, seconds=0.0, pre=0.012, low=200, high=8000):
    path = glob.glob(os.path.join(glob.escape(os.path.join(HOME, "rooms")), "**", HALLS[name]), recursive=True)[0]
    ir = room(os.path.basename(path), seconds, pre, low, high)
    return wet(x, ir) * db(gain)


def loud(x):
    b1 = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], stereo(x), axis=0)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], b1, axis=0)
    n, h = 19200, 9600
    p = np.array([(y[i : i + n] ** 2).mean(axis=0).sum() for i in range(0, max(1, len(y) - n), h)])
    l = -0.691 + 10 * np.log10(p + 1e-12)
    g = p[l > -60]
    if not len(g):
        return -99.0
    t = -0.691 + 10 * np.log10(g.mean()) - 10
    return float(-0.691 + 10 * np.log10(p[l > t].mean()))


def seat(x, want):
    l = loud(x)
    return x * db(want - l) if l > -90 else x


CENTERS = np.array([31.5 * 2 ** (k / 3) for k in range(28)])
TARGET = np.array([-27, -20.5, -15.5, -11.5, -9.5, -9.8, -10.3, -11.8, -12.8, -14.3, -15.4, -16.4, -17, -17.2, -17.4, -18.2, -19.4, -19.4, -18.6, -17.9, -18.0, -18.6, -20.4, -22, -23.8, -26.4, -29.5, -34])


def balance(x):
    m = stereo(x).mean(axis=1)
    f, p = signal.welch(m, SR, nperseg=16384)
    v = np.array([p[(f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6))].sum() for c in CENTERS])
    return 10 * np.log10(v / v.sum() + 1e-12)


def match(x, most=3.5, amount=0.75, lo=30, hi=14000):
    d = TARGET - balance(x)
    inside = (CENTERS > lo) & (CENTERS < hi)
    d = d - np.average(d[inside], weights=None)
    d = np.convolve(np.pad(np.where(inside, d, 0), 1, "edge"), [0.25, 0.5, 0.25], "valid")
    d = np.clip(d * amount, np.where(CENTERS < 56, -7.0, -most), np.where(CENTERS < 56, 1.0, most))
    n = 8192
    f = np.fft.rfftfreq(n, 1 / SR)
    g = db(np.interp(np.log2(np.maximum(f, 20)), np.log2(CENTERS), d))
    ir = np.fft.irfft(g)
    ir = np.roll(ir, n // 2) * np.hanning(n)
    ir = np.fft.irfft(np.abs(np.fft.rfft(ir)))
    return minimum(x, g), d


def minimum(x, g):
    n = (len(g) - 1) * 2
    c = np.fft.irfft(np.log(np.maximum(g, 1e-6)))
    w = np.zeros(n)
    w[0] = 1
    w[1 : n // 2] = 2
    w[n // 2] = 1
    h = np.fft.irfft(np.exp(np.fft.rfft(c * w)))[: n // 2]
    return np.stack([signal.oaconvolve(x[:, k], h)[: len(x)] for k in range(x.shape[1])], axis=1).astype(np.float32)


def master(x, want=-12.5, top=-1.2, amount=0.75):
    x = eq(x, ("hp", 38, 4))
    x, curve = match(x, amount=amount) if amount else (x, np.zeros(len(CENTERS)))
    if amount:
        x = eq(x, ("bell", 310, -2.0, 1.0))
    x = seat(x, want)
    x = squeeze(x, -14, 1.7, 0.025, 0.16)
    x = warm(seat(x, want), 2.0)
    for _ in range(3):
        x = ceiling(seat(x, want), top)
    return x, curve


def kitchen(hits, seconds, name):
    raw = keep(f"{name}-kit", ["kit"], lambda: pack(kit.perform(hits, seconds, name)), hits, seconds)
    parts = kit.mix(unpack(raw), None)
    parts["plate"] = space(eq(parts["snare"] * 0.55 + parts["toms"] * 0.4, ("hp", 240), ("lp", 7000)), "yarn", -21.5, 0.9, 0.006, 260, 7000)
    return squeeze(seat(eq(kit.bus(parts), ("bell", 400, -2.5, 0.8)), -14.5), -18, 3.0, 0.01, 0.12)


ORDER = ["oh", "amb", "ohc", "kin", "kout", "top", "wire", "hat", "ride", "tom1", "tom2", "tom3", "tom4"]


def pack(d):
    n = len(d["oh"])
    return np.concatenate([stereo(d.get(k, np.zeros(n, np.float32))) for k in ORDER], axis=1)


def unpack(x):
    return {k: (x[:, i * 2 : i * 2 + 2] if k in ("oh", "amb") else x[:, i * 2]) for i, k in enumerate(ORDER) if np.abs(x[:, i * 2]).max() > 0}


def solo(events, seconds, name, side, song, head="lead333cab", drive=2.0):
    a = keep(f"{name}-lead0", ["lead", "amp", "band"], lambda: lead.tone(lead.phrase(events, seconds, name, 0), head, drive), events, seconds, head, drive)
    b = keep(f"{name}-lead1", ["lead", "amp", "band"], lambda: lead.tone(lead.phrase(events, seconds, name, 1), "jvm2cab", drive), events, seconds, drive)
    x = pan(a / rms_live(a), side - 0.12) + pan(b / rms_live(b), side + 0.22) * db(-4)
    x = eq(x, ("hp", 160), ("bell", 700, 1.0, 0.8), ("bell", 2300, 1.5, 1.0))
    return x + echo(x, song, 6, 0.33) * db(-3) + space(x, "mezz", -21, 1.8, 0.02, 300, 6500)


CAST = dict(
    forte=(("T", 0, 0.0, -0.2, "mf"), ("B", -12, -1.0, 0.2, "mf"), ("A", 0, -3.0, 0.35, "mf")),
    lift=(("S", 12, -4.0, -0.35, "mf"), ("A", 12, -5.0, 0.35, "mf")),
    pp=(("T", 0, 0.0, -0.25, "p"), ("B", -12, -1.0, 0.25, "p"), ("A", 0, -4.0, 0.35, "p")),
    straight=(("T", 0, 0.0, -0.25, "mf"), ("B", -12, -1.0, 0.25, "mf"), ("A", 0, -3.0, 0.35, "mf")),
)


def crew(events, seconds, name, style="forte", lift=()):
    x = keep(f"{name}-choir", ["voice"], lambda: voice.choir(events, seconds, CAST[style], name), events, seconds, CAST[style])
    if lift:
        x = x + keep(f"{name}-lift", ["voice"], lambda: voice.choir(lift, seconds, CAST["lift"], name), lift, seconds, CAST["lift"])
    x = eq(x, ("hp", 100), ("bell", 300, -1.5, 0.9), ("bell", 2800, 1.5, 0.8), ("high", 7000, 2.0))
    x = squeeze(x, -20, 2.0, 0.02, 0.2)
    return x + space(x, "slip", -14.0, 2.8, 0.028, 180, 7500)


def yell(events, seconds, name):
    x = keep(f"{name}-hail", ["voice"], lambda: voice.hail(events, seconds, name), events, seconds)
    x = eq(x, ("hp", 130), ("bell", 420, 1.5, 0.8), ("bell", 3200, 2.0, 0.8))
    return x + space(x, "slip", -13.0, 2.4, 0.018, 200, 7000)


def brass(parts, seconds, name):
    x = 0
    for i, (kind, events, players, vel, side) in enumerate(parts):
        x = x + keep(f"{name}-{kind}{i}", ["orch"], lambda: orch.section(events, seconds, kind, f"{name}{i}", players, vel, -5.0, side, 0.4), events, seconds, kind, players, vel, side)
    x = eq(x, ("hp", 60), ("bell", 320, -1.5, 1.0), ("bell", 620, -3.0, 0.9), ("bell", 1800, 2.5, 0.8), ("high", 5000, 3.0))
    return x + space(x, "slip", -17.5, 2.4, 0.025, 150, 6500)


def strings(parts, seconds, name):
    x = 0
    for i, (kind, events, players, vel, side) in enumerate(parts):
        x = x + keep(f"{name}-{kind}{i}", ["orch"], lambda: orch.section(events, seconds, kind, f"{name}{i}", players, vel, -6.0, side, 0.45), events, seconds, kind, players, vel, side)
    x = eq(x, ("hp", 150), ("bell", 450, -1.5, 1.0), ("bell", 3000, 2.0, 0.8), ("high", 8000, 2.0))
    return x + space(x, "slip", -15.5, 2.6, 0.028, 220, 8000)


FRONT = dict(
    fiddle=lambda e, low: (strings, [("solo", e, 1, 0.95, -0.1)]),
    strings=lambda e, low: (strings, [("vln", e, 3, 0.95, -0.4), ("vla", low, 2, 0.95, 0.3)]),
    brass=lambda e, low: (brass, [("tpt", low, 2, 0.95, 0.15), ("horn", low, 3, 0.98, -0.2)]),
    cellos=lambda e, low: (strings, [("vc", low, 3, 0.95, 0.2), ("vla", e, 2, 0.95, -0.3)]),
    bones=lambda e, low: (brass, [("tbn", low, 2, 0.95, 0.3), ("horn", e, 3, 0.95, -0.3)]),
)


def front(rows, seconds, name):
    x = np.zeros((int(seconds * SR), 2), np.float32)
    for i, (events, mix) in enumerate(rows):
        low = [dict(e, note=e["note"] - 12) for e in events]
        for kind, level in mix.items():
            play_as, parts = FRONT[kind](events, low)
            y = seat(play_as(parts, seconds, f"{name}-front{i}{kind}"), level)
            x[: len(y)] += y[: len(x)]
    return x


def pluck(rows, song, seconds, name):
    text = [(b, i, n) for b, r in rows for i, n in enumerate(r.split()) if n != "-"]
    events = [dict(at=song.at(b, i * 2), dur=song.step * 6, notes=[number(n)], art="s", hard=i % 4 == 0) for b, i, n in text]
    def make(side):
        di = band.guitar([dict(e, dur=song.step * 2.2) for e in events], seconds, side, 2)
        di = di / max(1e-6, float(np.abs(di).max())) * db(-14)
        return amp.run("clean333cab", di, 0.0)
    a, b = (keep(f"{name}-pluck{s}", ["band", "amp"], lambda: make(s), events, seconds, s) for s in (0, 1))
    x = np.stack([a / rms_live(a), b / rms_live(b)], axis=1)
    x = squeeze(eq(x, ("hp", 120), ("bell", 350, -2, 1.0), ("high", 5000, 4.0)), -16, 2.5, 0.01, 0.15)
    return x + echo(x, song, 6, 0.3) * db(-4) + space(x, "mezz", -17, 2.0, 0.02, 250, 8000)


def hollow(events, seconds, name, kind="green", side=0.0, vel=0.45, ring=0.75):
    make = lambda take: soft.strum(events, seconds, f"{name}{kind}{take}", soft.twang(kind), ring, vel)
    x = keep(f"{name}-{kind}", ["soft"], lambda: make(0), events, seconds, vel, ring)
    x = eq(x, ("hp", 85), ("bell", 220, -2.0, 0.9), ("bell", 2400, 2.0, 0.8), ("high", 6500, 3.0))
    x = pan(squeeze(x, -24, 2.2, 0.012, 0.2), side)
    return x + space(x, "mezz", -15.0, 2.6, 0.03, 220, 7000)


def upright(events, seconds, name, vel=0.62):
    x = keep(f"{name}-upright", ["soft"], lambda: soft.strum(events, seconds, name, soft.pizz(), 0.1, vel, 0.004), events, seconds, vel)
    x = squeeze(eq(x, ("hp", 42, 4), ("bell", 95, 2.0, 1.0), ("bell", 330, -3.0, 0.9), ("bell", 900, 2.0, 0.8), ("lp", 7000)), -22, 3.0, 0.012, 0.18)
    return stereo(x) + space(x, "mezz", -24.0, 1.2, 0.01, 150, 4000)


def light(hits, seconds, name):
    x = keep(f"{name}-light", ["soft"], lambda: soft.kitlight(hits, seconds, name), hits, seconds)
    x = squeeze(eq(x, ("hp", 45), ("bell", 380, -2.5, 0.9), ("high", 8000, 2.0)), -18, 2.0, 0.015, 0.15)
    return x + space(x, "mezz", -20.0, 1.8, 0.012, 250, 8000)


def quay(seconds, beds, calls=()):
    lane = Lane(seconds, 2)
    for spec, at, semi, cut, gain in beds:
        x = loop(eq(take(spec, 14.0, at=at, semi=semi, tail=0.01), *cut), 12.0, 1.4)
        x = x / 10 ** (rms(x) / 20) * db(gain)
        t = 0.0
        while t < seconds:
            lane.add(x, t)
            t += 12.0
    for spec, at, start, length, semi, cut, gain, side in calls:
        x = eq(take(spec, length, at=start, semi=semi, tail=length * 0.4), *cut)
        lane.add(pan(stereo(x).mean(axis=1) / 10 ** (rms(x) / 20) * db(gain), side), at)
    x = lane.x
    f = int(1.5 * SR)
    x[:f] *= np.linspace(0, 1, f, dtype=np.float32)[:, None]
    return x + space(x, "slip", -14, 2.6, 0.03, 200, 6000)


def iron(song, seconds, chain={}, swell=(), boom=(), bell=(), anvil={}, brake={}, timpani=(), key="iron"):
    lane = Lane(seconds, 2)
    rng = seeded("iron", key)
    links = [take("f:386213", 0.7, semi=s, tail=0.3) for s in (-3, -1, 1)]
    for b, steps in sorted(chain.items()):
        for s in steps:
            lane.add(eq(links[int(rng.integers(3))], ("hp", 300), ("bell", 2600, 3, 0.8)), song.at(b, s), 0.5)
    for b in swell:
        x = clip("v:Percussion/susCymb1-cresc-Median*.wav")
        top = int(np.argmax(np.convolve(peak(x), np.ones(2400) / 2400, "same")))
        n = int(min(top, song.at(2) * SR))
        y = x[top - n : top + 960] * (np.linspace(0, 1, n + 960) ** 1.5).astype(np.float32)[:, None]
        lane.add(eq(y, ("hp", 500)), song.at(b) - n / SR, 0.42)
    for b in boom:
        x = clip(f"v:Percussion/BDrumNewhit_v7_rr{1 + int(rng.integers(2))}_Sum.wav")[: int(2.4 * SR)]
        lane.add(eq(x, ("lp", 1200)) * np.linspace(1, 0, len(x), dtype=np.float32)[:, None], song.at(b), 0.75)
    for b in bell:
        lane.add(take("f:353233", 3.2, tail=1.4), song.at(b), 0.5)
    for table, spec, semis in ((anvil, "v:Percussion/Anvil_Hit1_v3_Sum.wav", (-2, 0, 1)), (brake, "v:Percussion/BrakeDrum1_Hammer_v3_Sum.wav", (-3, -1, 0))):
        for b, steps in sorted(table.items()):
            for s, v in steps:
                lane.add(eq(take(spec, 0.9, semi=semis[int(rng.integers(3))] + float(rng.normal(0, 0.1)), tail=0.5), ("hp", 180)), song.at(b, s) + float(rng.normal(0, 0.002)), v * 0.6)
    for b, s, n, v in timpani:
        lane.add(drumhead(n, v), song.at(b, s), v)
    x = lane.x
    return x + space(x, "slip", -14, 2.4, 0.01, 200, 9000)


HEADS = {}


def drumhead(note, vel):
    if not HEADS:
        for k in range(1, 6):
            files = orch.rack(f"vsco/Percussion/Timpani/Timpani{k}_Hit_v*_Sum.wav")
            x = clip("v:" + files[-1].split("/stock/vsco/")[1])
            m = x[4800:52800].mean(axis=1)
            f = np.abs(np.fft.rfft(m * np.hanning(len(m)), 1 << 18))
            lo, hi = int(60 / SR * (1 << 18)), int(260 / SR * (1 << 18))
            HEADS[k] = (69 + 12 * np.log2((lo + np.argmax(f[lo:hi])) * SR / (1 << 18) / 440), ["v:" + p.split("/stock/vsco/")[1] for p in files])
    base, files = min(HEADS.values(), key=lambda r: abs(r[0] - note))
    return take(files[min(len(files) - 1, int(vel * len(files)))], 1.8, semi=note - base, tail=0.9)