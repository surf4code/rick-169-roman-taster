"""Mix the King's Mistress soundtrack from a cue list into STEMS + a loudness-normalised master.
Usage: python tools/sfx_mix.py cues.json out_dir [mix_levels.json]
  cues.json  (tools/km_cues.py): {"vo", "dur", "beds": [...], "sfx": [...], "music": [...]}, each cue {f, at, ss, len, gain_db, fadein, fadeout, af}
  writes out_dir/stem_vo.wav, stem_ambience.wav, stem_sfx.wav, stem_music.wav, mix.wav (48 kHz stereo) and mix.m4a (AAC 256k)
Rules: the voice is always on top - ambience and music are sidechain-ducked under it; one-shot SFX are not ducked (they are
placed between / under words by km_cues.py). Master: two-pass loudnorm to target_lufs, true peak <= true_peak.
Each stem is mixed in groups of <= 25 inputs per ffmpeg run so hundreds of cues never exhaust memory."""
import json, subprocess, sys, os, re
cfg = json.load(open(sys.argv[1], encoding="utf8")); OUT = os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
LV = json.load(open(sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), "..", "projects/kings_mistress/mix_levels.json"), encoding="utf8"))
DUR = cfg["dur"]
def run(args, cap=False): return subprocess.run(["ffmpeg", "-hide_banner", "-v", "info" if cap else "error", "-y", *args], check=True, cwd=OUT, capture_output=cap, text=cap)
def chain(c, idx, label):
    f = [f"atrim=start={c.get('ss', 0)}" + (f":duration={c['len']}" if c.get("len") else ""), "asetpts=PTS-STARTPTS", "aresample=48000", "aformat=channel_layouts=stereo"]
    if c.get("af"): f.append(c["af"])
    if c.get("gain_db") is not None: f.append(f"volume={c['gain_db']}dB")
    if c.get("fadein"): f.append(f"afade=t=in:d={c['fadein']}")
    if c.get("fadeout") and c.get("len"): f.append(f"afade=t=out:st={max(0, c['len'] - c['fadeout'])}:d={c['fadeout']}")
    ms = int(c["at"] * 1000); f += [f"adelay={ms}|{ms}", f"apad=whole_dur={DUR}"]
    return f"[{idx}:a]" + ",".join(f) + f"[{label}]"
def stem(cues, name):
    target = os.path.join(OUT, f"stem_{name}.wav")
    if not cues: run(["-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo", "-t", str(DUR), "-c:a", "pcm_s24le", target]); return target
    parts = []
    for g in range(0, len(cues), 25):
        grp = cues[g:g + 25]; ins, ch = [], []
        for i, c in enumerate(grp): ins += ["-i", c["f"]]; ch.append(chain(c, i, f"a{i}"))
        ch.append("".join(f"[a{i}]" for i in range(len(grp))) + f"amix=inputs={len(grp)}:normalize=0,atrim=duration={DUR}[o]")
        fc = os.path.join(OUT, "_f.txt"); open(fc, "w").write(";".join(ch)); fn = f"_{name}{g // 25}.wav"
        run([*ins, "-/filter_complex", fc, "-map", "[o]", "-ar", "48000", "-c:a", "pcm_f32le", fn]); parts.append(fn)
    ins = sum([["-i", p] for p in parts], [])
    run([*ins, "-filter_complex", "".join(f"[{i}:a]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0,atrim=duration={DUR}[o]", "-map", "[o]", "-c:a", "pcm_s24le", target])
    for p in parts: os.remove(os.path.join(OUT, p))
    return target
vo = os.path.join(OUT, "stem_vo.wav")
run(["-i", os.path.abspath(cfg["vo"]), "-af", f"aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={DUR},atrim=duration={DUR}", "-c:a", "pcm_s24le", vo])
amb, fx, mus = stem(cfg["beds"], "ambience"), stem(cfg["sfx"], "sfx"), stem(cfg.get("music", []), "music")
d, md = LV["duck"], LV["music_duck"]
sc = lambda k: f"threshold={k['threshold']}:ratio={k['ratio']}:attack={k['attack_ms']}:release={k['release_ms']}"
fc = (f"[0:a]volume={LV['vo_gain_db']}dB,asplit=3[vo][s1][s2];"
      f"[1:a]volume={LV['ambience_gain_db']}dB[a];[a][s1]sidechaincompress={sc(d)}[ad];"
      f"[3:a]volume={LV['music_gain_db']}dB[m];[m][s2]sidechaincompress={sc(md)}[md];"
      f"[2:a]volume={LV['sfx_gain_db']}dB[fx];[vo][ad][fx][md]amix=inputs=4:normalize=0,atrim=duration={DUR}[out]")
pre = os.path.join(OUT, "_premaster.wav")
run(["-i", vo, "-i", amb, "-i", fx, "-i", mus, "-filter_complex", fc, "-map", "[out]", "-c:a", "pcm_f32le", pre])
# two-pass loudnorm: measure, then apply linear normalisation to the target
I, TP, LRA = LV["target_lufs"], LV["true_peak"], LV["lra"]
r = run(["-i", pre, "-af", f"loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json", "-f", "null", "-"], cap=True)
m = json.loads(re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr)[-1])
ln = (f"loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")
run(["-i", pre, "-af", ln, "-ar", "48000", "-c:a", "pcm_s24le", "mix.wav"])
run(["-i", "mix.wav", "-c:a", "aac", "-b:a", "256k", "mix.m4a"])
os.remove(pre)
r = run(["-i", "mix.wav", "-af", "ebur128=peak=true", "-f", "null", "-"], cap=True)
summ = r.stderr[r.stderr.rfind("Summary:"):]
print("measured before:", {k: m[k] for k in ("input_i", "input_tp", "input_lra")})
print("final:", " ".join(summ.split()))
