"""Cut Meta expression sheets (3x2 or 2x3) into 6 transparent head PNGs + neck anchors.

usage: python -I scripts/cut_heads.py <sheet_dir> <out_dir>
Each sheet file is named <ID>.webp (FRANK.webp ...). Output: <ID>_1..6.png and heads.json
(1 neutral, 2 talking, 3 happy, 4 sad, 5 shocked, 6 crying - reading order of the sheet).
"""
import sys, os, json, glob
import numpy as np, cv2

H_OUT = 600  # normalised head height (px) for the median expression of a sheet

def bands(p, minlen=30):
    on = p > 0.002; segs = []; st = None
    for i, v in enumerate(on):
        if v and st is None: st = i
        if not v and st is not None: segs.append([st, i]); st = None
    if st is not None: segs.append([st, len(p)])
    return [x for x in segs if x[1] - x[0] > minlen]

def split_eq(lo, hi, n):
    step = (hi - lo) / n
    return [[int(lo + k * step), int(lo + (k + 1) * step)] for k in range(n)]

def cell_alpha(cell, bg):
    h, w = cell.shape[:2]
    near = (np.abs(cell.astype(int) - bg).max(2) <= 30).astype(np.uint8)
    ff = near.copy(); mask = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(0, w, 7):
        for y in (0, h - 1):
            if ff[y, x] == 1: cv2.floodFill(ff, mask, (x, y), 2)
    for y in range(0, h, 7):
        for x in (0, w - 1):
            if ff[y, x] == 1: cv2.floodFill(ff, mask, (x, y), 2)
    fg = (ff != 2).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n > 1:  # drop specks from neighbour panels: keep blobs >= 1.5% of the biggest
        big = st[1:, cv2.CC_STAT_AREA].max()
        keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= big * 0.015]
        fg = np.isin(lab, keep).astype(np.uint8)
    return fg

def cut(path):
    from PIL import Image
    img = cv2.cvtColor(np.array(Image.open(path).convert("RGB")), cv2.COLOR_RGB2BGR)
    img = img[8:-8, 8:-8].copy()
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    dark = gray < 110
    # thin panel border lines only: the line is dark across the sheet but 6 px away it is not
    rm, cm = dark.mean(1), dark.mean(0)
    for y in np.where(rm > 0.8)[0]:
        if rm[max(0, y - 6)] < 0.3 or rm[min(len(rm) - 1, y + 6)] < 0.3: img[max(0, y - 2):y + 3, :] = 255
    for x in np.where(cm > 0.8)[0]:
        if cm[max(0, x - 6)] < 0.3 or cm[min(len(cm) - 1, x + 6)] < 0.3: img[:, max(0, x - 2):x + 3] = 255
    h, w = img.shape[:2]
    bg = np.median(np.array([img[3, 3], img[3, -4], img[-4, 3], img[-4, -4]]), 0)
    fg = np.abs(img.astype(int) - bg).max(2) > 30
    cols = bands(fg.mean(0))
    if len(cols) not in (2, 3): cols = split_eq(0, w, 3)
    nrows = 6 // len(cols)
    cells = []
    for row_i in range(nrows):
        for c in cols:
            pass
    grid = []
    for c in cols:
        rb = bands(fg[:, c[0]:c[1]].mean(1))
        if len(rb) != nrows: rb = split_eq(0, h, nrows)
        grid.append(rb)
    # reading order: row by row, left to right
    for r in range(nrows):
        for ci, c in enumerate(cols):
            y0, y1 = grid[ci][r]
            pad = 12
            cells.append((max(0, c[0] - pad), max(0, y0 - pad), min(w, c[1] + pad), min(h, y1 + pad)))
    out_raw = []
    for (x0, y0, x1, y1) in cells:
        cell = img[y0:y1, x0:x1]
        a = cell_alpha(cell, bg)
        ys, xs = np.where(a > 0)
        cx0, cy0, cx1, cy1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        rgba = cv2.cvtColor(cell[cy0:cy1, cx0:cx1], cv2.COLOR_BGR2BGRA)
        al = (a[cy0:cy1, cx0:cx1] * 255).astype(np.uint8)
        rgba[:, :, 3] = cv2.GaussianBlur(al, (3, 3), 0)
        out_raw.append(rgba)
    med_h = float(np.median([r.shape[0] for r in out_raw]))
    s = H_OUT / med_h
    out = []
    for crop in out_raw:
        crop = cv2.resize(crop, (max(1, round(crop.shape[1] * s)), max(1, round(crop.shape[0] * s))), interpolation=cv2.INTER_AREA)
        crop, neck = cut_neck(crop)
        out.append((crop, neck))
    return out

def cut_neck(crop):
    """Remove the neck stub: keep the head only down to the jaw/chin. The cut edge gets a black jaw line.
    Returns the trimmed crop and the body attach point (centre of the old neck at the cut), normalised."""
    al = crop[:, :, 3] > 128
    hh, ww = al.shape
    rows = [np.where(al[y])[0] for y in range(hh)]
    ys = [y for y in range(hh) if len(rows[y])]
    yb = ys[-1]
    base = [y for y in ys if y >= yb - max(3, int(hh * 0.025))]
    nl = min(rows[y].min() for y in base); nr = max(rows[y].max() for y in base)
    nw = nr - nl + 1
    yc = yb
    if nw < ww * 0.45:  # there is a narrow neck at the bottom -> walk up until the jaw widens past it
        for y in range(yb, ys[0], -1):
            r = rows[y]
            if not len(r): continue
            if r.min() < nl - ww * 0.03 or r.max() > nr + ww * 0.03 or (r.max() - r.min() + 1) > nw * 1.7:
                yc = y; break
        yc = min(yb, yc + max(2, int(hh * 0.01)))  # keep the chin's own outline row
    neck = [round((nl + nr) / 2 / ww, 4), 1.0]
    if yc < yb:
        crop = crop[:yc + 1].copy()
        a = crop[:, :, 3]
        lw = max(3, int(hh * 0.008))
        cut_cols = np.where(a[yc] > 128)[0]
        for x in cut_cols:  # close the open cut with an ink line
            crop[yc - lw + 1:yc + 1, x, :3] = (20, 18, 24); crop[yc - lw + 1:yc + 1, x, 3] = 255
        neck = [round((nl + nr) / 2 / ww, 4), round(yc / crop.shape[0], 4)]
    return crop, neck

def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    meta = {}
    for f in sorted(glob.glob(os.path.join(src, "*.webp")) + glob.glob(os.path.join(src, "*.png"))):
        hid = os.path.splitext(os.path.basename(f))[0]
        try:
            heads = cut(f)
        except Exception as e:
            print("FAIL", hid, e); continue
        meta[hid] = []
        for j, (im, neck) in enumerate(heads, 1):
            cv2.imwrite(os.path.join(dst, f"{hid}_{j}.png"), im)
            meta[hid].append({"w": im.shape[1], "h": im.shape[0], "neck": neck})
        print("ok", hid, [(m["w"], m["h"]) for m in meta[hid]])
    json.dump(meta, open(os.path.join(dst, "heads.json"), "w"), indent=1)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
