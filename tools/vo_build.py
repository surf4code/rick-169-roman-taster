#!/usr/bin/env python3
"""Build a voice-over line by line with Gemini TTS so every sentence has an exact start/end time.
  python tools/vo_build.py lines.txt out_dir [--tempo 1.12] [--gap 0.32] [--voice Charon]
Writes out_dir/vo.wav (48 kHz) + out_dir/vo_timing.json [{i, text, start, end}].
Each line: optional "pause_after|text" (pause in seconds) else default gap.
"""
import json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from gemini import tts

src, out = sys.argv[1], sys.argv[2]
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
tempo, gap, voice = arg("--tempo", 1.12), arg("--gap", 0.32), arg("--voice", "Charon")
STYLE = ("Narrate as a calm, dry, deadpan documentary storyteller with a faint wry smile in the voice, "
         "natural brisk pace, clear American English, no long pauses")
os.makedirs(out, exist_ok=True)
lines = [l.strip() for l in open(src, encoding="utf-8") if l.strip()]
parts, timing, t = [], [], 0.0
for i, l in enumerate(lines):
    pause, text = (float(l.split("|")[0]), l.split("|", 1)[1]) if "|" in l[:6] else (gap, l)
    raw = f"{out}/l{i:02d}_raw.wav"; proc = f"{out}/l{i:02d}.wav"
    if not os.path.exists(raw):
        for attempt in range(4):
            try:
                tts(text, raw, voice, STYLE, model="gemini-2.5-flash-preview-tts"); break
            except Exception as e:
                print("retry", i, str(e)[:120]); time.sleep(20)
    # trim edge silence, speed up, 48 kHz
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
                    f"silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo={tempo},aresample=48000",
                    proc], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", proc], capture_output=True, text=True).stdout)
    timing.append({"i": i, "text": text, "start": round(t, 3), "end": round(t + d, 3)})
    parts.append(proc); t += d
    sil = f"{out}/gap{i:02d}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(pause), sil], check=True)
    parts.append(sil); t += pause
with open(f"{out}/concat.txt", "w") as fh:
    for p in parts:
        fh.write(f"file '{os.path.abspath(p)}'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{out}/concat.txt", "-ac", "1", "-ar", "48000", f"{out}/vo.wav"], check=True)
json.dump(timing, open(f"{out}/vo_timing.json", "w"), indent=1)
for r in timing:
    print(f"{r['start']:6.2f}-{r['end']:6.2f}  {r['text']}")
print("total", round(t, 2), "s")
