"""Mix VO + real SFX + music bed from a cue list. Usage: python tools/sfx_mix.py cues.json out.wav
cues.json: {"vo": path, "dur": seconds, "beds": [{"f","at","gain","ss","len","fadein","fadeout","loop"}], "sfx": [same keys]}
Beds are ducked under the voice (sidechain); one-shot SFX are not.
Mixed in stages (<= 25 inputs per ffmpeg run) so hundreds of cues never exhaust memory; paths are relative to the cue file."""
import json, subprocess, sys, os
cfg = json.load(open(sys.argv[1])); out = os.path.abspath(sys.argv[2]); base = os.path.dirname(os.path.abspath(sys.argv[1]))
DUR = cfg["dur"]
def run(args): subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True, cwd=base)
def chain(c, idx, label):
    f = [f"atrim=start={c.get('ss', 0)}" + (f":duration={c['len']}" if c.get("len") else ""), "asetpts=PTS-STARTPTS", "aresample=48000", "aformat=channel_layouts=stereo"]
    if c.get("af"): f.append(c["af"])
    if c.get("gain_db") is not None: f.append(f"volume={c['gain_db']}dB")
    if c.get("fadein"): f.append(f"afade=t=in:d={c['fadein']}")
    if c.get("fadeout") and c.get("len"): f.append(f"afade=t=out:st={max(0, c['len'] - c['fadeout'])}:d={c['fadeout']}")
    ms = int(c["at"] * 1000); f += [f"adelay={ms}|{ms}", f"apad=whole_dur={DUR}"]
    return f"[{idx}:a]" + ",".join(f) + f"[{label}]"
def stem(cues, name):
    parts = []
    for g in range(0, len(cues), 25):
        grp = cues[g:g + 25]; ins, ch = [], []
        for i, c in enumerate(grp):
            ins += (["-stream_loop", "-1"] if c.get("loop") else []) + ["-i", c["f"]]; ch.append(chain(c, i, f"a{i}"))
        ch.append("".join(f"[a{i}]" for i in range(len(grp))) + f"amix=inputs={len(grp)}:normalize=0,atrim=duration={DUR}[o]")
        fn = f"_{name}{g // 25}.wav"; open(os.path.join(base, "_f.txt"), "w").write(";".join(ch))
        run([*ins, "-/filter_complex", "_f.txt", "-map", "[o]", "-ar", "48000", "-c:a", "pcm_s16le", fn]); parts.append(fn)
    if len(parts) == 1: return parts[0]
    ins = sum([["-i", p] for p in parts], [])
    run([*ins, "-filter_complex", "".join(f"[{i}:a]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0[o]", "-map", "[o]", "-c:a", "pcm_s16le", f"_{name}.wav"])
    return f"_{name}.wav"
beds = stem(cfg["beds"], "beds"); fx = stem(cfg["sfx"], "fx")
fc = (f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={cfg.get('vo_gain_db', 0)}dB,apad=whole_dur={DUR},asplit=2[vo][vosc];"
      f"[1:a]volume={cfg.get('bed_gain_db', 0)}dB[b];[b][vosc]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400[bd];"
      f"[2:a]volume={cfg.get('fx_gain_db', 0)}dB[fx];[vo][bd][fx]amix=inputs=3:normalize=0,atrim=duration={DUR},alimiter=limit=0.89[out]")
run(["-i", cfg["vo"], "-i", beds, "-i", fx, "-filter_complex", fc, "-map", "[out]", "-ar", "48000", "-c:a", "pcm_s16le", out])
print("mixed", out)
