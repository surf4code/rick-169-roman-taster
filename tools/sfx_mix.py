"""Mix VO + real SFX + music bed from a cue list. Usage: python tools/sfx_mix.py cues.json out.wav
cues.json: {"vo": path, "dur": seconds, "beds": [{"f","at","gain","ss","len","fadein","fadeout","loop"}], "sfx": [same keys]}
Beds are ducked under the voice (sidechain); one-shot SFX are not."""
import json, subprocess, sys, os
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; base = os.path.dirname(os.path.abspath(sys.argv[1]))
P = lambda f: f if os.path.isabs(f) else os.path.join(base, f)
ins, chains = ["-i", P(cfg["vo"])], []
def chain(c, idx, label):
    f = []
    if c.get("loop"): f.append(f"aloop=loop={c['loop']}:size=2e9")
    f.append(f"atrim=start={c.get('ss', 0)}" + (f":duration={c['len']}" if c.get("len") else "")); f.append("asetpts=PTS-STARTPTS")
    f += ["aresample=48000", "aformat=channel_layouts=stereo"]
    if c.get("af"): f.append(c["af"])
    if c.get("gain_db") is not None: f.append(f"volume={c['gain_db']}dB")
    if c.get("fadein"): f.append(f"afade=t=in:d={c['fadein']}")
    if c.get("fadeout") and c.get("len"): f.append(f"afade=t=out:st={max(0, c['len'] - c['fadeout'])}:d={c['fadeout']}")
    ms = int(c["at"] * 1000); f.append(f"adelay={ms}|{ms}"); f.append(f"apad=whole_dur={cfg['dur']}")
    chains.append(f"[{idx}:a]" + ",".join(f) + f"[{label}]")
n = 1
for kind in ("beds", "sfx"):
    for i, c in enumerate(cfg[kind]):
        ins += ["-i", P(c["f"])]; chain(c, n, f"{kind[0]}{i}"); n += 1
nb, ns = len(cfg["beds"]), len(cfg["sfx"])
chains.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={cfg.get('vo_gain_db', 0)}dB,apad=whole_dur={cfg['dur']},asplit=2[vo][vosc]")
chains.append("".join(f"[b{i}]" for i in range(nb)) + f"amix=inputs={nb}:normalize=0,volume={cfg.get('bed_gain_db', 0)}dB[beds]")
chains.append("[beds][vosc]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400[bedsd]")
chains.append("".join(f"[s{i}]" for i in range(ns)) + f"amix=inputs={ns}:normalize=0,volume={cfg.get('fx_gain_db', 0)}dB[fx]")
chains.append(f"[vo][bedsd][fx]amix=inputs=3:normalize=0,atrim=duration={cfg['dur']},alimiter=limit=0.89[out]")
cmd = ["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(chains), "-map", "[out]", "-ar", "48000", "-c:a", "pcm_s16le", out]
subprocess.run(cmd, check=True); print("mixed", out)
