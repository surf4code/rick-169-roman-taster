"""ZERO first minute: an automatic SFX layer cut to the picture.
Reads the beats of studio/src/mikolab/zero_scenes.tsx + the word timeline, works out every cut exactly as SceneReel does
(atWord -> word start - 0.1 s, else line start - 0.12 s, shots under minShot merged), then lays procedural foley
(lemo_sfx.py, MIT) on it: a soft whoosh on every cut, a pop on every gold label, thumps on the camera shakes,
odometer ticks + a boom on 1,000,000, a stone clack per HOLLOWMERE letter. Writes studio/public/zero/sfx/auto.wav."""
import json, re, sys, os
import numpy as np
from scipy.io import wavfile
sys.path.insert(0, os.path.dirname(__file__))
import lemo_sfx as S

ROOT = os.path.join(os.path.dirname(__file__), "..")
src = open(os.path.join(ROOT, "src/mikolab/zero_scenes.tsx"), encoding="utf-8").read()
tl = json.load(open(os.path.join(ROOT, "public/zero/timeline.json"), encoding="utf-8"))
MIN_SHOT, DUR = 0.45, 59.0
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower())

def word_time(line, word):
    key = norm(word)
    for L in tl["lines"][line:line + 2]:
        for w in L["words"]:
            n = norm(w["w"])
            if n and (n == key or (len(key) > 3 and n.startswith(key)) or (len(n) > 3 and key.startswith(n))): return w["s"]
    return None

starts = []
for m in re.finditer(r'\{ line: (\d+)(?:, atWord: "([^"]+)")?', src):
    line, aw = int(m.group(1)), m.group(2)
    wt = word_time(line, aw) if aw else None
    starts.append(wt - 0.1 if wt is not None else tl["lines"][line]["s"] - 0.12)
starts = sorted(set(round(s, 3) for s in starts)); starts[0] = 0
items = []
for i, s0 in enumerate(starts):
    e = starts[i + 1] if i + 1 < len(starts) else DUR
    if items and e - s0 < MIN_SHOT: items[-1][1] = e; continue
    items.append([s0, e])
cuts = [s for s, _ in items][1:]
labels = sorted(set(float(x) for x in re.findall(r"rel\(ctx, t, ([\d.]+)\)", src)))
shakes = [(float(a), float(b)) for blk in re.findall(r"shake: \[((?:\[[\d.]+, [\d.]+\](?:, )?)+)\]", src) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", blk)]
print(f"{len(cuts)} cuts, {len(labels)} labels, {len(shakes)} shakes")

buf = np.zeros((int(DUR * S.SR), 2), np.float32)
skip = [12.1, 16.9, 37.05]                         # cuts that already carry their own designed whoosh / door
for c in cuts:
    if any(abs(c - k) < 0.35 for k in skip): continue
    S.add(buf, S.whoosh(0.32, 1.0), c - 0.2, 0.11, pan=float(np.sin(c * 3.1)) * 0.4)
for l in labels:
    S.add(buf, S.pop(1.0), l - 0.02, 0.07)
for at, k in shakes:
    S.add(buf, S.thump(1.0, 60), at - 0.01, 0.28 * k)
# 1,000,000: odometer ticks while it rolls (beat 0, label at 0.25 s), then a boom + shimmer on the slam
for i in range(26):
    tt = 0.25 + 0.85 * (1 - (1 - i / 26) ** 0.6)
    S.add(buf, S.click(1.4 + i * 0.02, 1.0), tt, 0.05)
S.add(buf, S.ignite(1.0), 1.1, 0.22); S.add(buf, S.ding(1.0), 1.12, 0.05)
# HOLLOWMERE: one stone clack per letter (StoneTitle: at = 18.12 - 0.35, letters every 0.07 s, land after 0.22 s)
for i in range(10):
    S.add(buf, S.clack(0.55, 1.0), 18.12 - 0.35 + i * 0.07 + 0.22, 0.12)
S.add(buf, S.ding(1.0), 18.12 - 0.35 + 0.07 * 10 + 0.35, 0.04)
buf = np.stack([S.limit(buf[:, 0], 0.8), S.limit(buf[:, 1], 0.8)], 1)
out = os.path.join(ROOT, "public/zero/sfx/auto.wav")
wavfile.write(out, S.SR, (buf * 32767).astype(np.int16)); print("wrote", out, "peak", float(np.abs(buf).max()))
