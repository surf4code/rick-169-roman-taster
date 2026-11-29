#!/usr/bin/env python3
"""MikoLab compare: target frame vs my recreation.
usage: python tools/mlab_compare.py TARGET.png MINE.png OUT_PREFIX
Writes OUT_PREFIX_sbs.jpg (target | mine | diff heatmap) and prints scores:
  mad   = mean abs RGB difference after a 3px blur (0 = identical, lower is better)
  ssim  = structural similarity on luminance, 8x8 windows (1 = identical)
  hist  = colour histogram overlap (1 = identical palette)
  grid  = 4x4 grid of per-cell mad so I know WHERE it differs.
"""
import sys, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

W, H = 1280, 720

def load(p):
    return Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS)

def ssim(a, b):
    a = a.astype(np.float64); b = b.astype(np.float64)
    k = 8; hh, ww = (a.shape[0] // k) * k, (a.shape[1] // k) * k
    a = a[:hh, :ww].reshape(hh // k, k, ww // k, k); b = b[:hh, :ww].reshape(hh // k, k, ww // k, k)
    ma, mb = a.mean((1, 3)), b.mean((1, 3)); va, vb = a.var((1, 3)), b.var((1, 3))
    cov = ((a - ma[:, None, :, None]) * (b - mb[:, None, :, None])).mean((1, 3))
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    s = ((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma ** 2 + mb ** 2 + c1) * (va + vb + c2))
    return float(s.mean())

def hist(im):
    a = np.asarray(im.resize((160, 90)), dtype=float).reshape(-1, 3)
    h, _ = np.histogramdd(a, bins=(6, 6, 6), range=((0, 256),) * 3)
    return h.ravel() / h.sum()

def main():
    t, m, out = sys.argv[1], sys.argv[2], sys.argv[3]
    A, B = load(t), load(m)
    a = np.asarray(A.filter(ImageFilter.GaussianBlur(3)), dtype=float)
    b = np.asarray(B.filter(ImageFilter.GaussianBlur(3)), dtype=float)
    d = np.abs(a - b).mean(2)
    mad = float(d.mean())
    la = np.asarray(A.convert("L"), dtype=float); lb = np.asarray(B.convert("L"), dtype=float)
    s = ssim(la, lb)
    ho = float(np.minimum(hist(A), hist(B)).sum())
    grid = [[round(float(d[r * H // 4:(r + 1) * H // 4, c * W // 4:(c + 1) * W // 4].mean()), 1) for c in range(4)] for r in range(4)]
    heat = Image.fromarray(np.clip(d * 3, 0, 255).astype(np.uint8)).convert("RGB")
    sbs = Image.new("RGB", (W * 3 // 2, H // 2 * 1 + 0), (0, 0, 0))
    sbs = Image.new("RGB", (W // 2 * 3, H // 2))
    for i, im in enumerate([A, B, heat]):
        sbs.paste(im.resize((W // 2, H // 2)), (i * W // 2, 0))
    dr = ImageDraw.Draw(sbs)
    dr.text((8, 8), "MIKO", fill=(255, 255, 0)); dr.text((W // 2 + 8, 8), "MINE", fill=(255, 255, 0)); dr.text((W + 8, 8), f"diff mad={mad:.1f} ssim={s:.3f}", fill=(255, 255, 0))
    sbs.save(out + "_sbs.jpg", quality=88)
    res = {"mad": round(mad, 2), "ssim": round(s, 4), "hist": round(ho, 4), "grid": grid}
    print(json.dumps(res))
    json.dump(res, open(out + "_score.json", "w"))

if __name__ == "__main__":
    main()
