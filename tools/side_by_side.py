#!/usr/bin/env python3
"""Visual QA: build side-by-side sheets of YOUR frames vs MIKO reference frames + variety/edge metrics.
usage: python3 tools/side_by_side.py --video final.mp4 [--refs docs/miko-ref/frames] [--out qa_out] [--n 12]
The QA agent MUST open every sheet it writes (sbs_*.jpg) and fill docs/QA_VISUAL_CHECKLIST.md per shot. Needs ffmpeg, numpy, pillow."""
import argparse, glob, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

def grab(video, t, w=640):
    p = f"/tmp/_sbs_{abs(hash((video, t)))}.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", "-vf", f"scale={w}:-1", p])
    im = Image.open(p).convert("RGB"); os.remove(p); return im

def duration(video):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], capture_output=True, text=True).stdout
    return float(o)

def edge_density(im):
    g = np.asarray(im.convert("L").resize((640, 360)), dtype=float)[24:336]
    lap = g[1:-1, 1:-1] * 4 - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
    return float((np.abs(lap) > 40).mean() * 100)

def hist(im):
    a = np.asarray(im.resize((64, 36)), dtype=float).reshape(-1, 3)
    h, _ = np.histogramdd(a, bins=(4, 4, 4), range=((0, 256),) * 3); return (h / h.sum()).ravel()

def variety(ims):  # mean distance between consecutive shot frames (higher = more varied). 0 = same picture repeated
    hs = [hist(i) for i in ims]
    d = [0.5 * np.abs(hs[i] - hs[i + 1]).sum() for i in range(len(hs) - 1)]
    return float(np.mean(d)), float(np.min(d))

def shot_mids(video, dur):
    """Find cuts as dips of mean luminance (our black-fade cuts) and return the middle time of each shot. [] if no dips found."""
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", "fps=10,scale=32:18,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    fr = np.frombuffer(out, dtype=np.uint8).reshape(-1, 32 * 18).mean(1)
    if len(fr) < 20: return []
    med = np.median(fr); dips = [i for i in range(1, len(fr) - 1) if fr[i] < med * 0.45 and fr[i] <= fr[i - 1] and fr[i] <= fr[i + 1]]
    cuts = []
    for i in dips:
        if not cuts or i - cuts[-1] > 8: cuts.append(i)
    if len(cuts) < 3: return []
    edges = [0] + cuts + [len(fr) - 1]
    return [((edges[k] + edges[k + 1]) / 2) / 10.0 for k in range(len(edges) - 1) if edges[k + 1] - edges[k] > 8]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True); ap.add_argument("--refs", default=os.path.join(os.path.dirname(__file__), "..", "docs", "miko-ref", "frames"))
    ap.add_argument("--out", default="qa_out"); ap.add_argument("--n", type=int, default=12)
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    dur = duration(a.video); ts = shot_mids(a.video, dur) or [dur * (i + 0.5) / a.n for i in range(a.n)]
    a.n = len(ts)
    mine = [grab(a.video, t) for t in ts]
    refs = sorted(glob.glob(os.path.join(a.refs, "*.jpg")))
    if not refs: print("no refs in", a.refs); sys.exit(2)
    rim = [Image.open(refs[int(i * len(refs) / a.n)]).convert("RGB").resize(mine[0].size) for i in range(a.n)]
    W, H = mine[0].size; per = 4
    sheets = []
    for s in range(0, a.n, per):
        sheet = Image.new("RGB", (W * 2 + 10, (H + 6) * per), (255, 255, 255)); d = ImageDraw.Draw(sheet)
        for k in range(per):
            i = s + k
            if i >= a.n: break
            y = k * (H + 6); sheet.paste(mine[i], (0, y)); sheet.paste(rim[i], (W + 10, y))
            d.rectangle([0, y, 150, y + 20], fill=(0, 0, 0)); d.text((4, y + 4), f"YOURS t={ts[i]:.1f}s", fill=(255, 255, 255))
            d.rectangle([W + 10, y, W + 160, y + 20], fill=(150, 0, 0)); d.text((W + 14, y + 4), "MIKO REF", fill=(255, 255, 255))
        p = os.path.join(a.out, f"sbs_{s // per + 1}.jpg"); sheet.save(p, quality=88); sheets.append(p)
    em = np.mean([edge_density(i) for i in mine]); er = np.mean([edge_density(Image.open(r).convert('RGB').resize((640, 360))) for r in refs])  # Miko baseline = ALL reference frames
    vm, vmin = variety(mine); vr, _ = variety(rim)
    rep = [f"# Side-by-side report for {a.video}", f"- sheets (OPEN ALL OF THEM): {', '.join(sheets)}",
           f"- edge density: yours {em:.2f}% vs Miko {er:.2f}%  -> {'PASS' if er * 0.85 <= em <= er * 1.9 else ('FAIL (too little line detail)' if em < er else 'FAIL (too busy: reduce line clutter)')}",
           f"- shot variety (mean frame-to-frame colour distance): yours {vm:.2f} vs Miko {vr:.2f} -> {'PASS' if vm >= vr * 0.6 else 'FAIL (shots look alike)'}",
           f"- most similar consecutive pair distance: {vmin:.2f} -> {'PASS' if vmin > 0.08 else 'FAIL (a shot repeats the previous one)'}",
           "", "Now fill docs/QA_VISUAL_CHECKLIST.md for every shot while looking at the sheets."]
    open(os.path.join(a.out, "sbs_report.md"), "w").write("\n".join(rep)); print("\n".join(rep))

main()
