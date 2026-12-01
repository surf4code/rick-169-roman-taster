"""Shorten every quiet stretch longer than MAX s to MAX s (cut from its middle with a short crossfade).
Usage: python tools/cap_pauses.py in.wav out.wav [max_s=0.35] [quiet_db=-45]"""
import sys, wave, numpy as np
src, dst = sys.argv[1], sys.argv[2]; MAX = float(sys.argv[3]) if len(sys.argv) > 3 else 0.35; DB = float(sys.argv[4]) if len(sys.argv) > 4 else -45
w = wave.open(src); sr = w.getframerate(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, ch).mean(1) / 32768
hop = int(sr * 0.01); n = len(x) // hop
rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, 1) + 1e-12); quiet = 20 * np.log10(rms) < DB
out, pos, i, fade = [], 0, 0, int(sr * 0.01); cut = 0
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]: j += 1
        if (j - i) * hop > MAX * sr:
            keep = int(MAX * sr / 2); a, b = i * hop + keep, j * hop - keep
            seg = x[pos:a].copy(); nxt0 = b
            if out and False: pass
            out.append(seg); cut += b - a; pos = b
        i = j
    else: i += 1
out.append(x[pos:])
y = out[0]
for s in out[1:]:
    if len(y) > fade and len(s) > fade:
        r = np.linspace(0, 1, fade); y[-fade:] = y[-fade:] * (1 - r) + s[:fade] * r; y = np.concatenate([y, s[fade:]])
    else: y = np.concatenate([y, s])
o = wave.open(dst, "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"removed {cut / sr:.1f}s of pauses, {len(y) / sr / 60:.2f} min")
