import functools
import glob
import json
import os

import numpy as np
import torch
import torch.nn.functional as F
from scipy import signal

from stock import CACHE, HOME, SR

HEADS = {
    "screamer": "Tudor N Ibanez Tube Screamer Mini Tone@10_Level@10_Overdrive@0 ESR_0.0007_standard",
    "grind": "Tudor N Fortin Grind Mini Knob @ 5 ESR_0.0017_standard",
    "precision": "Phillipe P Precision-Drive-Att4-Feather-ESR0,001",
    "lead333cab": "Phillipe P Bug333-Lead-NoDrive-Cab-ESR0,007",
    "lead333": "Phillipe P Bug333-Lead-NoDrive-ESR0,004",
    "crunch333cab": "Phillipe P Bug333-Crunch-NoDrive-Cab-ESR0,005",
    "crunch333": "Phillipe P Bug333-Crunch-NoDrive-ESR0,002",
    "clean333cab": "Phillipe P Bug333-Clean-Cab-ESR0,007",
    "clean333": "Phillipe P Bug333-Clean-ESR0,002",
    "lead1990cab": "Phillipe P Bug1990-Lead-NoDrive-Cab-ESR0,011",
    "lead1990": "Phillipe P Bug1990-Lead-NoDrive-ESR0,004",
    "lead6262cab": "Phillipe P Bugera6262-Lead-NoDrive-Cab-ESR0,009",
    "lead6262": "Phillipe P Bugera6262-Lead-NoDrive-ESR0,009",
    "crunch6262cab": "Phillipe P Bug6262-Crunch-NoDrive-Cab-ESR0,004",
    "crunch6262": "Phillipe P Bugera6262-Crunch-NoDrive-ESR0,002",
    "jvm2cab": "Phillipe P JVM-OD2-RD-NoDrive-Cab-ESR0,006",
    "jvm2": "Phillipe P JVM-OD2-RD-NoDrive-ESR0,003",
    "jvmcleancab": "Phillipe P JVM-CL-GR-NoDrive-Cab-ESR0,007",
    "jvmclean": "Phillipe P JVM-CL-GR-NoDrive-ESR0,005",
    "jvmcrunch": "Phillipe P JVM-CR-OR-SD1-ESR0,018",
    "6505": "Helga B 6505+ Red ch - MXR Drive V2",
    "5150": "Helga B 5150 BlockLetter - Boosted",
    "driftwood": "Tudor N Driftwood Nightmare High Gain",
    "bassdug": "Jason Z Tech21 dUg DP3X bass preamp pedal all dimed no shift",
    "twin": "Tim R Fender TwinVerb Vibrato Bright",
    "vox": "Phillipe P VOXAC15-TopBoost",
}


@functools.lru_cache(maxsize=None)
def head(name):
    want = HEADS[name]
    file = [f for f in glob.glob(os.path.join(HOME, "amps", "*.nam")) if os.path.basename(f).startswith(want)][0]
    doc = json.load(open(file))
    flat = torch.tensor(doc["weights"], dtype=torch.float32)
    at = 0

    def take(*shape):
        nonlocal at
        n = int(np.prod(shape))
        at += n
        return flat[at - n : at].reshape(*shape)

    arrays = []
    reach = 1
    for c in doc["config"]["layers"]:
        n = c["channels"]
        wide = 2 * n if c["gated"] else n
        first = take(n, c["input_size"], 1)
        layers = []
        for d in c["dilations"]:
            reach += d * (c["kernel_size"] - 1)
            layers.append((d, take(wide, n, c["kernel_size"]), take(wide), take(wide, c["condition_size"], 1), take(n, n, 1), take(n)))
        last = take(c["head_size"], n, 1)
        bias = take(c["head_size"]) if c["head_bias"] else None
        arrays.append((first, layers, last, bias, c["gated"], c["activation"], n))
    scale = float(take(1))
    assert at == len(flat), (name, at, len(flat))
    return arrays, scale, reach


def pass_through(net, x):
    arrays, scale, reach = net
    dry = F.pad(x[None, None], (reach - 1, 0))
    size = len(x)
    y = dry
    skip = None
    for first, layers, last, bias, gated, kind, n in arrays:
        act = {"Tanh": torch.tanh, "ReLU": torch.relu}[kind]
        y = F.conv1d(y, first)
        total = skip
        for d, w, b, mix, one, two in layers:
            z = F.conv1d(y, w, b, dilation=d)
            z = z + F.conv1d(dry[..., -z.shape[-1] :], mix)
            z = act(z[:, :n]) * torch.sigmoid(z[:, n:]) if gated else act(z)
            total = z[..., -size:] if total is None else total[..., -size:] + z[..., -size:]
            y = y[..., -z.shape[-1] :] + F.conv1d(z, one, two)
        skip = F.conv1d(total, last, bias)
    return scale * skip[0, 0]


def run(name, x, drive=0.0):
    net = head(name)
    t = torch.from_numpy(np.asarray(x, np.float32) * 10 ** (drive / 20))
    out = []
    size = SR * 10
    back = 8192
    with torch.no_grad():
        for s in range(0, len(t), size):
            a = max(0, s - back)
            out.append(pass_through(net, t[a : s + size])[s - a :].numpy())
    y = np.concatenate(out)
    return signal.sosfilt(signal.butter(2, 20, "highpass", fs=SR, output="sos"), y).astype(np.float32)


def burst(seconds=12.0, seed=3):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    pink = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) / np.maximum(1, np.sqrt(np.fft.rfftfreq(n, 1 / SR) + 20)))
    return (0.02 * pink / np.std(pink)).astype(np.float32)


@functools.lru_cache(maxsize=None)
def cabinet(name, taps=4096):
    file = os.path.join(CACHE, f"cab_{name}.npy")
    if os.path.exists(file):
        return np.load(file)
    x = burst()
    dry = run(name, x)
    wet = run(name + "cab", x)
    f, pxy = signal.csd(dry, wet, SR, nperseg=taps * 2, noverlap=taps)
    _, pxx = signal.welch(dry, SR, nperseg=taps * 2, noverlap=taps)
    h = pxy / (pxx + pxx.max() * 1e-7)
    ir = np.fft.irfft(h)
    peak = int(np.argmax(np.abs(ir)))
    ir = np.roll(ir, 64 - peak)[:taps]
    ir *= np.r_[np.ones(taps - taps // 4), np.hanning(taps // 2)[taps // 4 :]]
    ir = ir / np.sqrt((np.abs(np.fft.rfft(ir, 1 << 15))[200:6000] ** 2).mean())
    np.save(file, ir.astype(np.float32))
    return ir.astype(np.float32)


def through(x, ir):
    return signal.fftconvolve(x, ir)[64 : 64 + len(x)].astype(np.float32)
