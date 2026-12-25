import numpy as np

import check
from score import Song
from stock import SR, hz


def ping(seconds, rows):
    x = np.zeros(int(seconds * SR), np.float32)
    for at, f, dur, amp in rows:
        t = np.arange(int(dur * SR)) / SR
        y = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 7)) * np.exp(-t * 3) * np.minimum(1, t / 0.002)
        s = int(round(at * SR))
        x[s : s + len(y)] += (y * amp).astype(np.float32)
    return x


def click(seconds, ats, rng):
    x = np.zeros(int(seconds * SR), np.float32)
    for at in ats:
        n = int(0.25 * SR)
        y = rng.normal(0, 1, n) * np.exp(-np.arange(n) / (0.05 * SR))
        s = int(round(at * SR))
        x[s : s + n] += y[: len(x) - s].astype(np.float32) * 0.3
    return x


def main():
    rng = np.random.default_rng(5)
    song = Song(140)
    notes = [dict(at=song.at(b, s), dur=song.step * 4, note=n, bent=False) for b in range(8) for s, n in ((0, 45), (4, 52), (8, 57), (12, 60))]
    for off in (0, 7, -12, 25):
        got = check.tuning(ping(16, [(e["at"], hz(e["note"]) * 2 ** (off / 1200), e["dur"], 0.3) for e in notes]), notes)
        v = np.array([g[2] for g in got])
        print("音程", off, "読み", round(float(np.median(v)), 2), "幅", round(float(np.abs(v - np.median(v)).max()), 2), len(v), len(notes))
    chord = [dict(at=song.at(b), dur=song.bar * 0.9, note=n, bent=False) for b in range(8) for n in (45, 52, 57, 61)]
    got = check.tuning(ping(16, [(e["at"], hz(e["note"]) * 2 ** (6 / 1200), e["dur"], 0.2) for e in chord]), chord)
    print("和音 6", round(float(np.median([g[2] for g in got])), 2), len(got), len(chord))
    ats = [song.at(b, s) for b in range(1, 8) for s in range(0, 16, 2)]
    for off in (0.0, 0.002, -0.003, 0.006):
        x = click(16, [a + off for a in ats], rng)
        env, hop = check.shape(x)
        v = np.array([check.arrival(env, hop, a) for a in ats], float)
        print("立ち上がり ms", off * 1000, "読み", round(float(np.nanmedian(v)) * 1000, 2), "幅", round(float(np.nanmax(np.abs(v - np.nanmedian(v)))) * 1000, 2), int(np.isnan(v).sum()))
    beats = check.Beats()
    for late in (0.0, 0.03):
        x = click(40, [song.at(b, s) + late for b in range(20) for s in (4, 12)], rng) + ping(40, [(song.at(b, s) + late, 55 if s == 0 else 82, 0.3, 0.6 if s == 0 else 0.35) for b in range(20) for s in (0, 8)]) + ping(40, [(song.at(b) + late, f, song.bar * 0.95, 0.15) for b in range(20) for f in ((220, 277, 330) if b % 2 == 0 else (196, 247, 294))])
        b, d = beats.hear(np.stack([x, x], axis=1))
        print("拍", late, check.grid(b, d, song, 0.0, 20))


if __name__ == "__main__":
    main()
