# Vectorise a set illustration Miko-style: palette (general + bright + saturated slots) -> stacked potrace layers,
# depth-of-field from the measured defocus map (re-blur ratio), reused <use> at blur levels. Output sets/<name>.svg
import os, re, sys, subprocess, cv2, numpy as np
K, TURD, PD = 32, 2, 48; LEVELS = ((12, None), (7, 9.5), (4, 5.5), (2, 3.0), (0, 1.0))
def potr(m, turd, col):
    cv2.imwrite("_m.pbm", (1 - m) * 255)
    subprocess.run(["potrace", "-s", "--flat", "-t", str(turd), "-a", "0.9", "-O", "0.2", "-u", "4", "_m.pbm", "-o", "_m.svg"], check=True)
    g = re.search(r'<g transform="([^"]+)"[^>]*>(.*?)</g>', open("_m.svg").read(), re.S)
    return f'<g transform="{g.group(1)}" fill="{col}">' + re.sub(r'fill="[^"]*"', "", g.group(2)) + "</g>" if g else ""
def palette(im):
    px = im.reshape(-1, 3).astype(np.float32)[::5].copy(); km = lambda x, k: cv2.kmeans(x.copy(), k, None, (3, 30, 0.5), 2, cv2.KMEANS_PP_CENTERS)[2]
    lum = px.mean(1); sat = px.max(1) - px.min(1)
    return np.vstack([km(px, K - 8), km(px[lum >= np.percentile(lum, 97)], 4), km(px[sat >= np.percentile(sat, 97)], 4)])
def blurmap(g):
    g = g.astype(np.float32); s0 = 1.5
    m1 = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)); g2 = cv2.GaussianBlur(g, (0, 0), s0)
    m2 = cv2.magnitude(cv2.Sobel(g2, cv2.CV_32F, 1, 0), cv2.Sobel(g2, cv2.CV_32F, 0, 1)); R = m1 / (m2 + 1e-3)
    sg = np.clip(s0 / np.sqrt(np.maximum(R * R - 1, 1e-3)), 0, 15); w = (m1 > 10).astype(np.float32) * m1
    return cv2.GaussianBlur(sg * w, (0, 0), 10) / (cv2.GaussianBlur(w, (0, 0), 10) + 1e-3) + (cv2.GaussianBlur(w, (0, 0), 10) < 0.5) * 6
def trace(src, dst, extra_blur=0.0):
    im0 = cv2.resize(cv2.imread(src), (1280, 720), interpolation=cv2.INTER_AREA); cen = palette(im0)
    im = cv2.copyMakeBorder(im0, PD, PD, PD, PD, cv2.BORDER_REPLICATE); H, W = im.shape[:2]
    sig = blurmap(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)) + extra_blur
    px = cv2.bilateralFilter(im, 5, 20, 5).reshape(-1, 3).astype(np.float32)
    lab = np.concatenate([((px[i:i+150000, None, :] - cen[None]) ** 2).sum(2).argmin(1) for i in range(0, len(px), 150000)]).reshape(H, W)
    lab = cv2.medianBlur(lab.astype(np.uint8), 3); order = np.bincount(lab.ravel(), minlength=K).argsort()[::-1]
    L = ['<rect width="%d" height="%d" fill="#%02x%02x%02x"/>' % (W, H, *cen[order[0]][::-1].astype(int))]
    for i in range(1, K):
        m = np.isin(lab, order[i:]).astype(np.uint8)
        if m.sum() >= 30: L.append(potr(m, TURD, "#%02x%02x%02x" % tuple(cen[order[i]][::-1].astype(int))))
    defs, body = [], []
    for j, (bl, th) in enumerate(LEVELS):
        if bl > 0: defs.append(f'<filter id="b{j}" x="-2%" y="-2%" width="104%" height="104%"><feGaussianBlur stdDeviation="{bl}"/></filter>')
        flt = f' filter="url(#b{j})"' if bl > 0 else ""
        if th is None: body.append(f'<g{flt}><use href="#L"/></g>'); continue
        m = cv2.morphologyEx((sig < th).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        if m.mean() < 0.001: continue
        defs.append(f'<filter id="f{j}"><feGaussianBlur stdDeviation="{max(bl, 2.5) * 1.2}"/></filter><mask id="m{j}" maskUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"><g filter="url(#f{j})">{potr(m, 4, "#fff")}</g></mask>')
        body.append(f'<g mask="url(#m{j})"><g{flt}><use href="#L"/></g></g>')
    open(dst, "w").write("\n".join([f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="{PD} {PD} 1280 720" width="1280" height="720">',
        "<defs>" + f'<g id="L">{"".join(L)}</g>' + "".join(defs) + "</defs>"] + body + ["</svg>"]))
if __name__ == "__main__":
    for f in sys.argv[1:]: trace(f, f[:-4] + ".svg", float(os.environ.get("EXTRA_BLUR", "0"))); print("traced", f)
