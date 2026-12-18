"""ZERO first minute: an automatic SFX layer cut to the picture.
Reads the beats of studio/src/mikolab/zero_scenes.tsx + the word timeline, works out every cut exactly as SceneReel does
(atWord -> word start - 0.1 s, else line start - 0.12 s, shots under minShot merged), then lays procedural foley
(lemo_sfx.py, MIT) on it: a soft whoosh on every cut, a dry text hit on every gold label, thumps on the camera shakes,
odometer ticks + a boom on 1,000,000, a stone clack per HOLLOWMERE letter. Writes studio/public/zero/sfx/auto.wav."""
import json, re, sys, os
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.dirname(__file__))
import lemo_sfx as S

ROOT = os.path.join(os.path.dirname(__file__), "..")
ARC = int(sys.argv[1]) if len(sys.argv) > 1 else 1          # 1 = ZERO-60 (zero_scenes.tsx), n = zero_arcNN.tsx
if ARC == 1:
    src = open(os.path.join(ROOT, "src/mikolab/zero_scenes.tsx"), encoding="utf-8").read()
    tl = json.load(open(os.path.join(ROOT, "public/zero/timeline.json"), encoding="utf-8")); DUR = 59.0
else:
    src = open(os.path.join(ROOT, f"src/mikolab/zero_arc{ARC:02d}.tsx"), encoding="utf-8").read()
    tl = json.load(open(os.path.join(ROOT, f"public/zero/a{ARC:02d}/timeline.json"), encoding="utf-8")); DUR = tl["duration"]
MIN_SHOT = 0.45
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())

def word_time(line, word):
    key = norm(word)
    for L in tl["lines"][line:line + 2]:
        for w in L["words"]:
            n = norm(w["w"])
            if n and (n == key or (len(key) > 3 and n.startswith(key)) or (len(n) > 3 and key.startswith(n))): return w["s"]
    return None

starts, scene_starts = [], []
heads = [m.start() for m in re.finditer(r": Scene = \{", src)]
seen = set()
for m in re.finditer(r'\{ line: (\d+)(?:, atWord: "([^"]+)")?', src):
    line, aw = int(m.group(1)), m.group(2)
    wt = word_time(line, aw) if aw else None
    st = wt - 0.1 if wt is not None else tl["lines"][line]["s"] - 0.12
    starts.append(st)
    h = max([x for x in heads if x < m.start()], default=-1)
    if h not in seen: seen.add(h); scene_starts.append(round(st, 3))
starts = sorted(set(round(s, 3) for s in starts)); starts[0] = 0
items = []
for i, s0 in enumerate(starts):
    e = starts[i + 1] if i + 1 < len(starts) else DUR
    if items and e - s0 < MIN_SHOT: items[-1][1] = e; continue
    items.append([s0, e])
cuts = [s for s, _ in items][1:]
labels = sorted(set(float(x) for x in re.findall(r"(?<!t - )rel\(ctx, t, ([\d.]+)\)", src)))
shakes = [(float(a), float(b)) for blk in re.findall(r"shake: \[((?:\[[\d.]+, [\d.]+\](?:, )?)+)\]", src) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", blk)]
print(f"{len(cuts)} cuts, {len(labels)} labels, {len(shakes)} shakes")

buf = np.zeros((int(DUR * S.SR), 2), np.float32)
skip = [12.1, 16.9, 37.05] if ARC == 1 else []                         # cuts that already carry their own designed whoosh / door
def air_whoosh(d=0.55, seed=0):
    """a pass-by of air (not a broom sweep): low-passed noise whose cutoff and level swell late and fall away fast,
    a soft low 'whump' under it, and a left-to-right pan done by the caller"""
    rng = np.random.default_rng(seed); n = int(d * S.SR); tt = np.arange(n) / S.SR; u = tt / d
    w = rng.standard_normal(n).astype(np.float32)
    env = np.where(u > 0.72, np.exp(-(u - 0.72) * 14) , u ** 2.2 / 0.72 ** 2.2); env /= env.max()
    out = np.zeros(n, np.float32); blk = 256; state = 0.0
    for i in range(0, n, blk):   # one-pole lowpass with a moving cutoff (200 Hz -> 2.4 kHz at the peak -> back down)
        fc = 200 + 2200 * float(env[min(n - 1, i)]); a = np.exp(-2 * np.pi * fc / S.SR)
        seg = w[i:i + blk]; o = np.empty_like(seg)
        for j, x in enumerate(seg): state = a * state + (1 - a) * x; o[j] = state
        out[i:i + blk] = o
    body = np.sin(2 * np.pi * (70 + 40 * u) * tt) * np.exp(-((u - 0.72) / 0.12) ** 2) * 0.35
    y = out / (np.abs(out).max() + 1e-9) * env + body
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)
scene_cuts = [c for c in cuts if any(abs(c - s0) < 0.05 for s0 in scene_starts)]
print("whoosh on scene changes:", scene_cuts)
for i, c in enumerate(scene_cuts):
    if any(abs(c - k) < 0.35 for k in skip): continue
    wv = air_whoosh(0.55, i); st = int((c - 0.42) * S.SR); e = min(len(buf), st + len(wv)); pn = np.linspace(-0.45, 0.45, len(wv))[:e - st]
    buf[st:e, 0] += wv[:e - st] * 0.10 * np.cos((pn + 1) * np.pi / 4) * 1.414; buf[st:e, 1] += wv[:e - st] * 0.10 * np.sin((pn + 1) * np.pi / 4) * 1.414
def text_hit(seed=0):
    """title-in hit (replaces the pitch-up 'bloop' that read as a water drop): a short dry paper-snap transient,
    a soft low thud under it and a faint airy shimmer tail - no pitched sweep"""
    rng = np.random.default_rng(100 + seed); d = 0.45; n = int(d * S.SR); tt = np.arange(n) / S.SR
    snap = S.bp(rng.standard_normal(n).astype(np.float32), 1800, 6000) * np.exp(-tt / 0.012)
    thud = np.sin(2 * np.pi * 95 * tt * (1 - 0.35 * tt)) * np.exp(-tt / 0.06) * 0.6
    air = S.hp(rng.standard_normal(n).astype(np.float32), 6000) * np.exp(-tt / 0.16) * np.minimum(1, tt / 0.02) * 0.18
    y = snap / (np.abs(snap).max() + 1e-9) + thud + air
    return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)
TEXT_SFX = False   # user: no sound on text at all (label hits, title clacks, odometer ticks)
for i, l in enumerate(labels if TEXT_SFX else []):
    S.add(buf, text_hit(i % 4), l - 0.01, 0.06, pan=float(np.sin(l * 2.3)) * 0.15)
for at, k in shakes:
    S.add(buf, S.thump(1.0, 60), at - 0.01, 0.28 * k)
titles = [(float(a), txt) for a, txt in re.findall(r'<(?:ZeroCard|StoneTitle)[^>]*?rel\(ctx, t, ([\d.]+)\)[^>]*?(?:text="([A-Z]+)")?', src)]
if ARC != 1 and TEXT_SFX:
    for at, txt in titles:   # carved title cards: one stone clack per letter + a low boom under the slam
        for i in range(len(txt or "ZERO")): S.add(buf, S.clack(0.55, 1.0), at + i * 0.07 + 0.22, 0.14)
        S.add(buf, S.thump(1.0, 48), at + 0.25, 0.3)
# 1,000,000: odometer ticks while it rolls (beat 0, label at 0.25 s), then a boom + shimmer on the slam
for i in (range(26) if ARC == 1 and TEXT_SFX else []):
    tt = 0.25 + 0.85 * (1 - (1 - i / 26) ** 0.6)
    S.add(buf, S.click(1.4 + i * 0.02, 1.0), tt, 0.05)
if ARC == 1 and TEXT_SFX: S.add(buf, S.ignite(1.0), 1.1, 0.22); S.add(buf, S.ding(1.0), 1.12, 0.05)
# HOLLOWMERE: one stone clack per letter (StoneTitle: at = 18.12 - 0.35, letters every 0.07 s, land after 0.22 s)
if ARC == 1 and TEXT_SFX:
    for i in range(10):
        S.add(buf, S.clack(0.55, 1.0), 18.12 - 0.35 + i * 0.07 + 0.22, 0.12)
    S.add(buf, S.ding(1.0), 18.12 - 0.35 + 0.07 * 10 + 0.35, 0.04)
buf = np.stack([S.limit(buf[:, 0], 0.8), S.limit(buf[:, 1], 0.8)], 1)
out = os.path.join(ROOT, "public/zero/sfx/auto.wav" if ARC == 1 else f"public/zero/a{ARC:02d}/auto.wav")
wavfile.write(out, S.SR, (buf * 32767).astype(np.int16)); print("wrote", out, "peak", float(np.abs(buf).max()))
