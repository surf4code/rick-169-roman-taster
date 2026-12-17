"""ZERO full video: cut the v8_2 voiceover into arcs (the arcNN_notes.md ranges, snapped into the gaps between voice blocks)
and write, per arc, everything the mikolab SceneReel needs, with times RELATIVE to the arc start:
  studio/public/zero/aNN/timeline.json  (sentence lines, speaker per voice block, word times, mouth envelope 30 fps)
  studio/public/zero/aNN/vo.m4a         (the voice for that arc)
and studio/src/mikolab/zero_arcs_meta.ts  (start / duration / frames of every arc, for Root.tsx and the arc comps).
Arc 1 is the existing ZERO-60 render (0-59.0 s); arc 2 therefore starts at 59.0 s exactly so the two join seamlessly.

usage: python studio/scripts/zero_arcs.py "<path to '3d niko styled blender eevee'>"
"""
import json, os, re, subprocess, sys
import numpy as np

PROJ = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\ansh\Downloads\3d niko styled blender eevee"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
V = os.path.join(PROJ, "voice", "full_script", "v8_2")
MP3 = os.path.join(PROJ, "voice", "full_script", "ZERO_full_voiceover_v8_2.mp3")
words = json.load(open(os.path.join(V, "words_v8_2_final.json"), encoding="utf-8"))
blocks = json.load(open(os.path.join(V, "manifest_v8_2.json"), encoding="utf-8"))
END = 1196.755

def hms(s):
    m = re.match(r"(\d+):(\d+(?:\.\d+)?)", s.strip()); return int(m.group(1)) * 60 + float(m.group(2))

# arc ranges from the notes
heads = {}
for n in range(1, 20):
    p = os.path.join(PROJ, "story", "shots", f"arc{n:02d}_notes.md")
    h = open(p, encoding="utf-8").readline()
    m = re.search(r"\(([^)]*?)(\d+:\d+(?:\.\d+)?)\s*[–-]\s*(\d+:\d+(?:\.\d+)?)\)", h)
    heads[n] = (hms(m.group(2)), hms(m.group(3)))
# align the whisper words to the script blocks (difflib on normalised tokens): every word gets its block (speaker)
# and the script's own punctuation, so lines split on real sentence ends even where whisper dropped them
import difflib
nz = lambda w: re.sub(r"[^a-z0-9]", "", w.lower().replace("-", ""))
NUM = {"200": "twohundred", "50": "fifty", "300": "threehundred", "10": "ten", "4": "four", "40": "forty"}
stoks = []   # (norm, raw, block_index)
for bi, bl in enumerate(blocks):
    for raw in bl["text"].split():
        stoks.append((nz(raw), raw, bi))
wn = [NUM.get(nz(w["w"]), nz(w["w"])) for w in words]
sm = difflib.SequenceMatcher(None, wn, [t[0] for t in stoks], autojunk=False)
wb, wpunct = [None] * len(words), [None] * len(words)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
        for k in range(i2 - i1): wb[i1 + k] = stoks[j1 + k][2]; wpunct[i1 + k] = stoks[j1 + k][1]
    elif tag == "replace":
        for k in range(i1, i2): wb[k] = stoks[min(j2 - 1, j1 + (k - i1) * (j2 - j1) // max(1, i2 - i1))][2]
last = 0
for k in range(len(words)):
    if wb[k] is None: wb[k] = last
    last = wb[k]
def gap_cut(t, win=3.0):   # the middle of the longest silence between words within +-win s of t
    best = None
    for k in range(1, len(words)):
        g0, g1 = words[k - 1]["end"], words[k]["start"]
        if abs((g0 + g1) / 2 - t) <= win and (best is None or g1 - g0 > best[1] - best[0]): best = (g0, g1)
    return round((best[0] + best[1]) / 2, 3) if best else t
starts = {1: 0.0, 2: 59.0}
for n in range(3, 20): starts[n] = gap_cut(heads[n][0])
arcs = []
for n in range(2, 20):
    s = starts[n]; e = starts[n + 1] if n < 19 else END + 0.3
    arcs.append((n, s, e))

# full-length mouth envelope at 30 fps (rms of the voice, gated + normalised)
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", MP3, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
hop = 16000 // 30; nfr = len(x) // hop
rms = np.sqrt(np.mean(x[:nfr * hop].reshape(nfr, hop) ** 2, axis=1))
ref = np.percentile(rms[rms > 0.01], 95) if np.any(rms > 0.01) else 1
envf = np.clip((rms / ref - 0.08) / 0.92, 0, 1)

meta = []
for n, s, e in arcs:
    idx = [k for k, w in enumerate(words) if s <= w["start"] < e]
    lines, cur = [], []
    for j, k in enumerate(idx):
        w = words[k]
        if cur and (wb[k] != wb[cur[-1]] or w["start"] - words[cur[-1]]["end"] > 0.7 or len(cur) >= 16): lines.append(cur); cur = []
        cur.append(k)
        p = wpunct[k] or w["raw"]
        if re.search(r"[.!?…]['\"”’)]*$", p): lines.append(cur); cur = []
    if cur: lines.append(cur)
    lines = [(blocks[wb[L[0]]], [words[k] for k in L]) for L in lines]
    out = []
    for i, (b, L) in enumerate(lines):
        out.append({"i": i, "speaker": b["speaker"], "block": b["index"], "text": " ".join(w["raw"] for w in L),
                    "s": round(L[0]["start"] - s, 3), "e": round(L[-1]["end"] - s, 3),
                    "words": [{"w": w["raw"], "s": round(w["start"] - s, 3), "e": round(w["end"] - s, 3)} for w in L]})
    dur = round(e - s, 3)
    env = [round(float(v), 3) for v in envf[int(s * 30): int(s * 30) + int(dur * 30) + 2]]
    d = os.path.join(ROOT, "public", "zero", f"a{n:02d}"); os.makedirs(d, exist_ok=True)
    json.dump({"duration": dur, "arcStart": s, "lines": out, "env": env, "envFps": 30}, open(os.path.join(d, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s), "-t", str(dur), "-i", MP3, "-c:a", "aac", "-b:a", "192k",
                    "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", os.path.join(d, "vo.m4a")], check=True)
    meta.append({"arc": n, "start": s, "dur": dur, "frames": int(round(dur * 60)), "lines": len(out)})
    print(f"arc {n:2d}  {s:8.2f} -> {e:8.2f}  ({dur:6.2f} s, {len(out)} lines)")
ts = "/** generated by scripts/zero_arcs.py: every arc's place in the v8_2 voiceover (seconds) and its frame count at 60 fps */\n"
ts += "export const ZERO_ARCS: { arc: number; start: number; dur: number; frames: number }[] = " + json.dumps([{k: m[k] for k in ("arc", "start", "dur", "frames")} for m in meta]) + ";\n"
open(os.path.join(ROOT, "src", "mikolab", "zero_arcs_meta.ts"), "w", encoding="utf-8").write(ts)
