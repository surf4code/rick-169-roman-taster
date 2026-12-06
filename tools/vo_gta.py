"""Full voice-over (GTA 6 What If) with ElevenLabs v3, flowing: consecutive lines of one speaker are read as one paragraph (no stitched
single lines), pauses only shortened (never dead digital silence), then the whole track is tempo-matched to TARGET_WPM.
Keys: C:/Users/ansh/Downloads/elevenlabs_keys.local.txt (never in the repo); rotates keys when one runs out. Resumable.
Usage: python tools/vo_eleven3.py projects/kings_mistress/script_simple.md projects/kings_mistress/audio/eleven3"""
import sys, os, re, json, hashlib, subprocess, urllib.request, time
src, outdir = sys.argv[1], sys.argv[2]; os.makedirs(outdir, exist_ok=True)
KEYS = open(os.environ.get("ELEVEN_KEYFILE", "C:/Users/ansh/Downloads/elevenlabs_keys.local.txt")).read().split()
MODEL, TARGET_WPM, MAXC = "eleven_v3", 158, 900
TAGS = json.load(open(os.path.join(os.path.dirname(src), "vo_tags.json"))) if os.path.exists(os.path.join(os.path.dirname(src), "vo_tags.json")) else {}
tag = lambda i: (TAGS.get(str(i), "") + " ") if TAGS.get(str(i)) else ""
VOICE = {"NARRATOR": "TX3LPaxmHKxFdv7VOQHJ",   # Liam - calm smooth narrator (channel voice)
         "DEX": "pqHfZKP75CvOlQylNhV4",        # Bill - older, warm, raspy
         "OFFICER RAY": "nPczCjzI2devNBz1zQrb", # Brian - deep, tired, dry
         "MIA": "cgSgspJ2msm6clMCkdW9",        # Jessica - young, quick, deadpan
         "BIG TONY": "pNInz6obpgDQGcFmaJgB",   # Adam - deep booming baritone
         "THE PLAYER": "SOYHLrjzK2X1ezoPC6cr", # Harry - young, excitable
         "NPC": "IKne3meq5aSn9XLyUdCD",        # Charlie - casual
         "RADIO": "bIHbv24MWmeRgasZH58o"}       # Will - upbeat radio host
lines = [(m.group(1), m.group(2)) for m in (re.match(r"^([A-Z][A-Z ]+): (.+)$", l.strip()) for l in open(src, encoding="utf-8")) if m]
chunks, cur = [], []
for i, (s, t) in enumerate(lines):
    if cur and (lines[cur[0]][0] != s or sum(len(lines[j][1]) for j in cur) + len(t) > MAXC): chunks.append(cur); cur = []
    cur.append(i)
chunks.append(cur)
print(len(lines), "lines ->", len(chunks), "chunks,", sum(len(t) for _, t in lines), "chars")
ki = [0]
def tts(spk, txt, out):
    body = {"text": txt, "model_id": MODEL, "voice_settings": {"stability": 0.0, "similarity_boost": 0.8}}
    while ki[0] < len(KEYS):
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE[spk]}?output_format=mp3_44100_128",
                                     json.dumps(body).encode(), {"xi-api-key": KEYS[ki[0]], "Content-Type": "application/json"})
        try: open(out, "wb").write(urllib.request.urlopen(req, timeout=180).read()); return
        except urllib.error.HTTPError as e:
            msg = e.read()[:200].decode(errors="ignore"); print(f"key {ki[0]+1}: {e.code} {msg}", flush=True)
            if e.code in (401, 402, 429) or "quota" in msg: ki[0] += 1; continue
            raise
        except (urllib.error.URLError, OSError) as e: print("net:", e, flush=True); time.sleep(5)
    sys.exit("all keys used up - add keys and rerun to resume")
parts = []
for ci, idx in enumerate(chunks):
    spk = lines[idx[0]][0]; txt = " ".join(tag(i) + lines[i][1] for i in idx)
    h = hashlib.md5(f"{MODEL}|{spk}|{txt}".encode()).hexdigest()[:8]
    mp3, wav = f"{outdir}/c{ci:03d}_{h}.mp3", f"{outdir}/c{ci:03d}_{h}.wav"
    if not os.path.exists(wav):
        tts(spk, txt, mp3)
        # trim the ends to a short breath; inside, only cap pauses longer than 0.4 s (keeps room tone, no hard cuts)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-af",
            "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,"
            "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,aresample=48000", "-ac", "1", wav + ".t.wav"], check=True)
        subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "cap_pauses.py"), wav + ".t.wav", wav, "0.32", "-45"], check=True)
        print(f"chunk {ci+1}/{len(chunks)} {spk}", flush=True)
    parts.append(wav)
# join with tiny crossfades so there is never a hard silence between chunks
inputs = sum([["-i", p] for p in parts], []); n = len(parts)
fc, last = [], "0:a"
SPK_GAP = 0.28 # breath between narrator and a character (and back); same speaker chunks crossfade straight on
for k in range(1, n):
    if lines[chunks[k][0]][0] != lines[chunks[k - 1][0]][0]:
        fc.append(f"[{last}]apad=pad_dur={SPK_GAP}[p{k}];[p{k}][{k}:a]concat=n=2:v=0:a=1[x{k}]")
    else:
        fc.append(f"[{last}][{k}:a]acrossfade=d=0.08:c1=tri:c2=tri[x{k}]")
    last = f"x{k}"
open(f"{outdir}/_fc.txt", "w").write(";".join(fc) if fc else "[0:a]anull[x0]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-/filter_complex", f"{outdir}/_fc.txt", "-map", f"[{last}]", "-c:a", "pcm_s16le", f"{outdir}/vo_raw.wav"], check=True)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{outdir}/vo_raw.wav"], capture_output=True, text=True).stdout)
words = sum(len(t.split()) for _, t in lines); wpm = words / dur * 60
tempo = max(0.95, min(1.05, TARGET_WPM / wpm))  # barely touch the voice: slowing it down makes it sound sad
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{outdir}/vo_raw.wav", "-af", f"atempo={tempo:.4f}", "-c:a", "pcm_s16le", f"{outdir}/vo_full.wav"], check=True)
json.dump({"lines": [{"speaker": s, "text": t} for s, t in lines], "chunks": chunks}, open(f"{outdir}/plan.json", "w"), indent=1)
print(f"DONE raw {wpm:.0f} wpm -> tempo {tempo:.3f} -> {words / (dur / tempo) * 60:.0f} wpm, {dur / tempo / 60:.1f} min")
