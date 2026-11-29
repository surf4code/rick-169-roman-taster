#!/usr/bin/env python3
"""Per-cell mean colour, target vs mine (8x6 grid over the picture area), to steer background/grade fixes."""
import sys
import numpy as np
from PIL import Image, ImageFilter
t, m = sys.argv[1], sys.argv[2]
A = np.asarray(Image.open(t).convert("RGB").resize((1280, 720)).filter(ImageFilter.GaussianBlur(4)), dtype=float)
B = np.asarray(Image.open(m).convert("RGB").resize((1280, 720)).filter(ImageFilter.GaussianBlur(4)), dtype=float)
ys = np.linspace(45, 675, 7).astype(int); xs = np.linspace(0, 1280, 9).astype(int)
for r in range(6):
    row = []
    for c in range(8):
        a = A[ys[r]:ys[r+1], xs[c]:xs[c+1]].reshape(-1, 3).mean(0); b = B[ys[r]:ys[r+1], xs[c]:xs[c+1]].reshape(-1, 3).mean(0)
        row.append("%02x%02x%02x/%02x%02x%02x" % (*a.astype(int), *b.astype(int)))
    print(f"y{ys[r]:3d}", " ".join(row))
