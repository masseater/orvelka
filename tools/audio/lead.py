import numpy as np

import amp
from band import Lane, cut
from dsp import db, eq, seeded, squeeze
from fx import bend
from players import gtx
from stock import SR


def contour(group, base, rng, wide, fast):
    pts = []
    t0 = group[0]["at"]
    first = group[0]["note"] - base
    if group[0]["bend"]:
        rise = min(0.24, 0.45 * group[0]["dur"])
        pts += [(0.0, first - group[0]["bend"]), (0.045, first - group[0]["bend"]), (0.045 + rise * 0.5, first - group[0]["bend"] * 0.42), (0.045 + rise, first)]
    else:
        pts += [(0.0, first + 0.25), (0.018, first + 0.05), (0.06, first)]
    for i, e in enumerate(group):
        a = e["at"] - t0
        now = e["note"] - base
        if i:
            was = group[i - 1]["note"] - base
            if "/" in e["mods"]:
                g = min(0.12, 0.05 + 0.012 * abs(now - was), group[i - 1]["dur"] * 0.6)
                n = max(2, int(abs(now - was)))
                for k in range(1, n + 1):
                    u = k / n
                    pts += [(a - g + g * (u - 0.35 / n), was + (now - was) * (k - 1) / n), (a - g + g * u, was + (now - was) * u)]
            else:
                pts += [(a - 0.004, was), (a + 0.006, now)]
            if e["bend"]:
                pts += [(a + 0.05, now - e["bend"]), (a + 0.05 + min(0.2, 0.4 * e["dur"]), now)]
        pts.append((a + e["dur"] - 0.006, now))
    t = np.arange(int((group[-1]["at"] + group[-1]["dur"] - t0 + 0.08) * SR)) / SR
    pts = sorted(pts)
    y = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
    for e in group:
        if e["dur"] < 0.3 or "'" in e["mods"]:
            continue
        a = e["at"] - t0 + float(rng.uniform(0.13, 0.2))
        b = e["at"] - t0 + e["dur"]
        u = np.clip((t - a) / 0.22, 0, 1) * (t < b)
        depth = wide * (1.0 if "~" in e["mods"] else 0.55)
        y += u * depth * (0.5 - 0.5 * np.cos(2 * np.pi * (fast + 0.5 * u) * np.maximum(0, t - a)))
    if "v" in group[-1]["mods"]:
        b = group[-1]["at"] - t0 + group[-1]["dur"]
        y -= 7 * np.clip((t - b + 0.18) / 0.22, 0, 1) ** 1.6
    return t, y


def phrase(events, seconds, key="lead", take=0, wide=0.42):
    rng = seeded("lead", key, take)
    kit = {k: gtx(k) for k in ("Sus_Down", "Sus_Up", "Picking_Harmonics")}
    lane = Lane(seconds)
    groups = []
    for e in sorted(events, key=lambda e: e["at"]):
        if groups and ("h" in e["mods"] or "/" in e["mods"]) and e["at"] - groups[-1][-1]["at"] - groups[-1][-1]["dur"] < 0.02:
            groups[-1].append(e)
        else:
            groups.append([e])
    down = True
    for i, g in enumerate(groups):
        gap = g[0]["at"] - (groups[i - 1][-1]["at"] if i else -9)
        down = True if gap > 0.17 else not down
        want = g[0]["note"] if len(g) == 1 else int(np.median([e["note"] for e in g] + [g[0]["note"]]))
        x, r = kit["Sus_Down" if down else "Sus_Up"].note(want, 0, rng)
        x = x.mean(axis=1)
        t, y = contour(g, want, rng, wide * float(rng.uniform(0.85, 1.15)), float(rng.uniform(5.2, 5.9)))
        pts = list(zip(t[:: SR // 1000], y[:: SR // 1000]))
        z = bend(x, pts, len(t) / SR)[:, 0]
        level = np.ones(len(z))
        for e in g[1:]:
            a = int((e["at"] - g[0]["at"]) * SR)
            level[a:] *= 1 + 0.35 * np.exp(-np.arange(len(level) - a) / (0.05 * SR))
        z = z * level
        end = g[-1]["at"] - g[0]["at"] + g[-1]["dur"] * (0.55 if "'" in g[-1]["mods"] else 1.0)
        nxt = groups[i + 1][0]["at"] - g[0]["at"] if i + 1 < len(groups) else 99
        end = min(end + 0.012, nxt + 0.004)
        lane.add(cut(z, end, 0.014 if nxt - end < 0.05 else 0.05), g[0]["at"] + float(rng.normal(0, 0.004)), db(float(rng.normal(0, 0.6))) * (1.12 if "!" in g[0]["mods"] else 1.0))
    return lane.x[:, 0]


def tone(di, head="lead333cab", drive=4.0, push="screamer"):
    di = di / max(1e-6, float(np.abs(di).max())) * db(-5)
    x = eq(di, ("hp", 90), ("bell", 800, 2.0, 0.7))
    x = amp.run(push, x, 0.0) if push else x
    y = amp.run(head, x, drive)
    y = eq(y, ("hp", 130), ("bell", 260, -2.0, 1.0), ("bell", 1300, 2.0, 0.8), ("bell", 3300, -1.5, 1.2), ("lp", 8500))
    return squeeze(y / max(1e-6, float(np.abs(y).max())), -16, 2.2, 0.012, 0.16)
