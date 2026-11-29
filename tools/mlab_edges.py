#!/usr/bin/env python3
"""Edge overlay: target ink edges in RED, mine in CYAN, overlap WHITE. usage: mlab_edges.py T.png M.png out.jpg [x y w h]"""
import sys
import numpy as np
from PIL import Image
def ink(p):
    a = np.asarray(Image.open(p).convert("L").resize((1280, 720)), dtype=float)
    return a < 34  # dark ink lines / eyes / outline
t, m, out = sys.argv[1:4]
A, B = ink(t), ink(m)
img = np.zeros((720, 1280, 3), np.uint8) + 30
img[A & ~B] = (255, 60, 60); img[B & ~A] = (60, 220, 255); img[A & B] = (255, 255, 255)
im = Image.fromarray(img)
if len(sys.argv) > 4:
    x, y, w, h = map(int, sys.argv[4:8]); im = im.crop((x, y, x + w, y + h))
im.save(out, quality=90)
print("ink overlap IoU:", round(float((A & B).sum() / max(1, (A | B).sum())), 3))
