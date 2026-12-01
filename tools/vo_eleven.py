"""Full voice-over with ElevenLabs, one file per script line (resumable: a line is only regenerated when its text changes).
Keys: C:/Users/ansh/Downloads/elevenlabs_keys.local.txt (never in the repo); rotates to the next key when one runs out.
Usage: python tools/vo_eleven.py projects/kings_mistress/script_simple.md projects/kings_mistress/audio/eleven"""
import sys, os, re, json, hashlib, subprocess, urllib.request
src, outdir = sys.argv[1], sys.argv[2]; os.makedirs(outdir, exist_ok=True)
KEYS = open(os.environ.get("ELEVEN_KEYFILE", "C:/Users/ansh/Downloads/elevenlabs_keys.local.txt")).read().split()
# American voices (ElevenLabs default voices, usable on free keys)
VOICE = {"NARRATOR": "TX3LPaxmHKxFdv7VOQHJ",        # Liam - chosen by the user
         "MARY": "EXAVITQu4vr4xnSDxMaL",            # Sarah - warm, mature
         "ANNE": "FGY2WhTYpPnrIDTdsKH5",            # Laura - sharp, sassy
         "ELIZABETH": "XrExE9yKIg1WjnnlVkGX",       # Matilda - firm mother
         "HENRY": "pNInz6obpgDQGcFmaJgB",           # Adam - dominant, firm king
         "THOMAS": "cjVigY5qzO86Huf0OWal",          # Eric - smooth, cold father
         "FRANCIS": "N2lVS1w4EtoT3dr4eOWO",         # Callum - husky trickster king
         "CATHERINE": "hpp4J3VqNfWAUOO0d1Us",       # Bella - dignified queen
         "WILLIAM CAREY": "bIHbv24MWmeRgasZH58o",   # Will - polite young husband
         "WILLIAM STAFFORD": "iP95p4xoKVk53GoZ742B",# Chris - warm, funny soldier
         "MIDWIFE": "cgSgspJ2msm6clMCkdW9",         # Jessica - cheerful
         "GEORGE": "SOYHLrjzK2X1ezoPC6cr"}          # Harry - cocky young brother
SPEED = {"NARRATOR": 1.06}
lines = [(m.group(1), m.group(2)) for m in (re.match(r"^([A-Z][A-Z ]+): (.+)$", l.strip()) for l in open(src, encoding="utf-8")) if m]
ki = [0]
def tts(i, spk, txt, out):
    prev = " ".join(t for s, t in lines[max(0, i - 2):i] if s == spk)[-300:]
    nxt = " ".join(t for s, t in lines[i + 1:i + 3] if s == spk)[:300]
    body = {"text": txt, "model_id": "eleven_multilingual_v2", "previous_text": prev or None, "next_text": nxt or None,
            "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.15, "speed": SPEED.get(spk, 1.0)}}
    while ki[0] < len(KEYS):
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE[spk]}?output_format=mp3_44100_128",
                                     json.dumps(body).encode(), {"xi-api-key": KEYS[ki[0]], "Content-Type": "application/json"})
        try: open(out, "wb").write(urllib.request.urlopen(req, timeout=120).read()); return
        except urllib.error.HTTPError as e:
            msg = e.read()[:200].decode(errors="ignore"); print(f"key {ki[0]+1}: {e.code} {msg}", flush=True)
            if e.code in (401, 402, 429) or "quota" in msg: ki[0] += 1; continue
            raise
        except (urllib.error.URLError, OSError) as e:  # network blip: wait and retry the same key
            print("net:", e, flush=True); import time; time.sleep(5)
    sys.exit("all keys used up - add keys and rerun to resume")
clips = []
for i, (spk, txt) in enumerate(lines):
    h = hashlib.md5(f"{spk}|{txt}|{VOICE[spk]}|{SPEED.get(spk,1.0)}".encode()).hexdigest()[:8]
    mp3, wav = f"{outdir}/l{i:03d}_{h}.mp3", f"{outdir}/l{i:03d}_{h}.wav"
    if not os.path.exists(wav):
        tts(i, spk, txt, mp3)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-af",
            "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
            "silenceremove=stop_periods=-1:stop_duration=0.5:stop_threshold=-42dB:stop_silence=0.35,aresample=48000", "-ac", "1", wav], check=True)
        print(f"line {i+1}/{len(lines)} {spk}", flush=True)
    gap = 0.45 if i + 1 < len(lines) and lines[i + 1][0] != spk else 0.3
    clips.append((os.path.basename(wav), gap))
for g in {g for _, g in clips}:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(g), f"{outdir}/gap{g}.wav"], check=True)
with open(f"{outdir}/concat.txt", "w") as f:
    for w, g in clips: f.write(f"file '{w}'\nfile 'gap{g}.wav'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{outdir}/concat.txt", "-c:a", "pcm_s16le", f"{outdir}/vo_full.wav"], check=True)
json.dump({"lines": [{"speaker": s, "text": t} for s, t in lines], "chunks": [[i] for i in range(len(lines))]}, open(f"{outdir}/plan.json", "w"), indent=1)
print("DONE vo_full.wav")
