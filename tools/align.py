"""Align a whisper transcript (word timestamps) to the script lines -> timeline.json for the scene engine.
Usage: python tools/align.py plan.json transcript.json vo.wav out_timeline.json
 - each script line gets start/end seconds from the matched whisper words (difflib on normalised words)
 - lines whose words were not found well are reported (TTS skipped / garbled them) -> regenerate those chunks
 - env: mouth-open envelope (0..1) at 30 fps from the voice audio, for lip sync"""
import json, re, sys, difflib, subprocess
import numpy as np
plan, tr, wav, out = sys.argv[1:5]
P = json.load(open(plan)); T = json.load(open(tr))
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
words = [(norm(w["w"]), w["s"], w["e"]) for s in T["segments"] for w in s["words"] if norm(w["w"])]
script = []  # (word, line index)
for i, L in enumerate(P["lines"]):
    for w in L["text"].split():
        n = norm(w)
        if n: script.append((n, i))
sm = difflib.SequenceMatcher(a=[w for w, _ in script], b=[w for w, _, _ in words], autojunk=False)
hit = [None] * len(script)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): hit[a + k] = b + k
lines = []
bad = []
for i, L in enumerate(P["lines"]):
    idx = [k for k, (_, li) in enumerate(script) if li == i]
    got = [hit[k] for k in idx if hit[k] is not None]
    cover = len(got) / max(1, len(idx))
    if got:
        s, e = words[min(got)][1], words[max(got)][2]
    else:
        s = e = None
    lines.append({"i": i, "speaker": L["speaker"], "text": L["text"], "s": s, "e": e, "cover": round(cover, 2)})
    if cover < 0.7: bad.append((i, cover, L["text"][:60]))
# fill gaps (unmatched lines) by interpolation between neighbours
for i, L in enumerate(lines):
    if L["s"] is None:
        prev = next((lines[j]["e"] for j in range(i - 1, -1, -1) if lines[j]["e"] is not None), 0.0)
        nxt = next((lines[j]["s"] for j in range(i + 1, len(lines)) if lines[j]["s"] is not None), prev + 2.0)
        L["s"], L["e"] = prev + 0.05, max(prev + 0.1, nxt - 0.05)
# envelope
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
hop = 16000 // 30
rms = np.array([np.sqrt((a[i:i + hop] ** 2).mean()) for i in range(0, len(a) - hop, hop)])
ref = np.percentile(rms[rms > 1e-4], 95) if (rms > 1e-4).any() else 1
env = np.clip(rms / ref, 0, 1)
env = np.convolve(env, [0.25, 0.5, 0.25], mode="same")
json.dump({"duration": len(a) / 16000, "lines": lines, "env": [round(float(x), 3) for x in env], "envFps": 30}, open(out, "w"))
print(f"lines {len(lines)}, duration {len(a)/16000:.1f}s, weak lines {len(bad)}")
for b in bad: print("  WEAK", b)
