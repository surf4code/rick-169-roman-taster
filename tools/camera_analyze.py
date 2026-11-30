#!/usr/bin/env python3
"""Measure camera grammar of a reference video: cuts, shot lengths and per-shot camera motion.
  python tools/camera_analyze.py VIDEO OUT.json [--fps 8] [--max-min 25]
Per frame pair: dense optical flow (Farneback, 320x180) -> robust similarity fit:
  zoom  = divergence-based scale change per second (+ = push-in)
  pan   = horizontal translation in frame-widths per second (+ = content moves left = camera pans right)
  tilt  = vertical translation in frame-heights per second
Cuts: big jumps in grey-level difference + histogram distance.
Per shot: duration, mean/peak zoom, pan, tilt, motion class, speed profile (ease-in / ease-out / constant / burst).
"""
import json, subprocess, sys
import numpy as np
import cv2

W, H = 320, 180

def frames(path, fps, max_min):
    cmd = ["ffmpeg", "-v", "error", "-t", str(max_min * 60), "-i", path, "-vf", f"fps={fps},scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = W * H
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W)

def fit_motion(flow):
    ys, xs = np.mgrid[0:H:6, 0:W:6]
    f = flow[0:H:6, 0:W:6]
    # ignore letterbox rows
    m = (ys > H * 0.08) & (ys < H * 0.92)
    x = (xs[m] - W / 2) / W; y = (ys[m] - H / 2) / W
    u = f[..., 0][m] / W; v = f[..., 1][m] / W
    # u = tx + s*x - r*y ; v = ty + s*y + r*x  (least squares, then 1 reweight pass)
    A = np.zeros((2 * len(x), 4)); bb = np.zeros(2 * len(x))
    A[0::2] = np.stack([np.ones_like(x), np.zeros_like(x), x, -y], 1); bb[0::2] = u
    A[1::2] = np.stack([np.zeros_like(x), np.ones_like(x), y, x], 1); bb[1::2] = v
    sol, *_ = np.linalg.lstsq(A, bb, rcond=None)
    res = np.abs(A @ sol - bb); w = (res < np.percentile(res, 70)).astype(float)
    sol, *_ = np.linalg.lstsq(A * w[:, None], bb * w, rcond=None)
    return sol  # tx, ty (frame widths), s (scale per frame), r

def main():
    path, out = sys.argv[1], sys.argv[2]
    fps = float(sys.argv[sys.argv.index("--fps") + 1]) if "--fps" in sys.argv else 8.0
    max_min = float(sys.argv[sys.argv.index("--max-min") + 1]) if "--max-min" in sys.argv else 25.0
    prev = None; rows = []; t = 0.0
    for g in frames(path, fps, max_min):
        if prev is not None:
            d = float(np.abs(g.astype(float) - prev.astype(float)).mean())
            h1 = cv2.calcHist([prev], [0], None, [32], [0, 256]); h2 = cv2.calcHist([g], [0], None, [32], [0, 256])
            hd = float(cv2.compareHist(h1, h2, cv2.HISTCMP_BHATTACHARYYA))
            flow = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 21, 3, 5, 1.2, 0)
            tx, ty, s, r = fit_motion(flow)
            rows.append({"t": round(t, 3), "diff": d, "hist": hd, "tx": tx * fps, "ty": ty * fps, "zoom": s * fps, "rot": r * fps})
        prev = g; t += 1.0 / fps
    # cuts
    diffs = np.array([r["diff"] for r in rows]); hists = np.array([r["hist"] for r in rows])
    med = np.median(diffs) + 1e-6
    cut_idx = [i for i, r in enumerate(rows) if (r["diff"] > max(18, 6 * med) and r["hist"] > 0.12) or r["hist"] > 0.35]
    cuts = []
    for i in cut_idx:
        if not cuts or i - cuts[-1] > 2:
            cuts.append(i)
    bounds = [0] + [c + 1 for c in cuts] + [len(rows)]
    shots = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        seg = [r for r in rows[a:b] if r["diff"] < max(18, 6 * med)]
        if b - a < 2 or not seg:
            continue
        z = np.array([r["zoom"] for r in seg]); px = np.array([r["tx"] for r in seg]); py = np.array([r["ty"] for r in seg])
        dur = (b - a) / fps
        mz, mpx, mpy = float(np.median(z)), float(np.median(px)), float(np.median(py))
        sp = np.sqrt(z ** 2 + px ** 2 + py ** 2)
        thirds = [float(np.mean(sp[k * len(sp) // 3:(k + 1) * len(sp) // 3] if len(sp) >= 3 else sp)) for k in range(3)]
        if max(abs(mz), abs(mpx), abs(mpy)) < 0.006:
            cls = "static"
        elif abs(mz) >= max(abs(mpx), abs(mpy)):
            cls = "push_in" if mz > 0 else "pull_out"
        elif abs(mpx) >= abs(mpy):
            cls = "pan"
        else:
            cls = "tilt"
        prof = "constant"
        if thirds[0] > 1.6 * thirds[2]: prof = "ease_out"
        elif thirds[2] > 1.6 * thirds[0]: prof = "ease_in"
        if float(np.max(sp)) > 4 * float(np.median(sp) + 1e-6) and float(np.max(sp)) > 0.08: prof += "+burst"
        shots.append({"start": rows[a]["t"], "dur": round(dur, 2), "class": cls, "zoom_per_s": round(mz, 4), "pan_w_per_s": round(mpx, 4),
                      "tilt_h_per_s": round(mpy * 16 / 9, 4), "peak_speed": round(float(np.max(sp)), 4), "profile": prof})
    durs = np.array([s["dur"] for s in shots])
    classes = {}
    for s in shots:
        classes[s["class"]] = classes.get(s["class"], 0) + 1
    moving = [s for s in shots if s["class"] != "static"]
    summary = {
        "video": path.split("/")[-1], "analysed_s": round(len(rows) / fps, 1), "shots": len(shots),
        "shot_len": {"median": round(float(np.median(durs)), 2), "p25": round(float(np.percentile(durs, 25)), 2), "p75": round(float(np.percentile(durs, 75)), 2), "mean": round(float(durs.mean()), 2)},
        "class_share": {k: round(v / len(shots), 3) for k, v in sorted(classes.items(), key=lambda kv: -kv[1])},
        "push_in_rate_median": round(float(np.median([s["zoom_per_s"] for s in shots if s["class"] == "push_in"] or [0])), 4),
        "pull_out_rate_median": round(float(np.median([s["zoom_per_s"] for s in shots if s["class"] == "pull_out"] or [0])), 4),
        "pan_speed_median": round(float(np.median([abs(s["pan_w_per_s"]) for s in shots if s["class"] == "pan"] or [0])), 4),
        "profiles": {p: sum(1 for s in moving if s["profile"] == p) for p in sorted(set(s["profile"] for s in moving))},
    }
    json.dump({"summary": summary, "shots": shots}, open(out, "w"), indent=1)
    print(json.dumps(summary))

if __name__ == "__main__":
    main()
