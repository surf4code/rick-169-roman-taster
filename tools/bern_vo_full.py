"""Full multi-voice VO for a Bernard-pipeline video, laptop-safe (no ffmpeg): one ElevenLabs call per line with
character timestamps; Remotion places each clip on the timeline (no audio stitching needed).
usage: python -I tools/bern_vo_full.py <lines.json> <outdir>
lines.json: [{"spk": "NARRATOR", "text": "..."}, ...]
Writes l000.mp3 ... and timeline.json:
 {"dur": s, "lines": [{"i","spk","text","file","start","dur"}], "sentences": [{"line","text","start","end"}], "words": [...]}
Resumable (existing clips are reused)."""
import sys, os, json, base64, re, time, urllib.request, urllib.error

lines = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
KEYS = open(os.environ.get("ELEVEN_KEYFILE", "C:/Users/ansh/Downloads/elevenlabs_keys.local.txt")).read().split()
VOICE = {"NARRATOR": "TX3LPaxmHKxFdv7VOQHJ",  # Liam
         "KID": "cgSgspJ2msm6clMCkdW9",       # Jessica (you, young)
         "GIRL": "cgSgspJ2msm6clMCkdW9",      # Jessica (you, grown)
         "ROSA": "EXAVITQu4vr4xnSDxMaL",      # Sarah
         "FRANK": "pqHfZKP75CvOlQylNhV4",     # Bill
         "PATEL": "nPczCjzI2devNBz1zQrb"}     # Brian
GAP_SAME, GAP_SPK = 0.45, 0.3
ki = [0]

def call(path, body):
    while ki[0] < len(KEYS):
        req = urllib.request.Request("https://api.elevenlabs.io" + path, json.dumps(body).encode(),
                                     {"xi-api-key": KEYS[ki[0]], "Content-Type": "application/json"})
        try: return json.loads(urllib.request.urlopen(req, timeout=300).read())
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode(errors="ignore"); print(f"key {ki[0] + 1}: {e.code} {msg[:120]}", flush=True)
            if e.code in (401, 402, 429) or "quota" in msg or "credits" in msg: ki[0] += 1; continue
            raise
        except (urllib.error.URLError, OSError) as e: print("net:", e, flush=True); time.sleep(5)
    sys.exit("all keys used up - add keys and rerun to resume")

TL = {"lines": [], "sentences": [], "words": []}
t = 0.0; prev = None
for i, l in enumerate(lines):
    js, mp3 = f"{out}/l{i:03d}.json", f"{out}/l{i:03d}.mp3"
    if not (os.path.exists(js) and os.path.exists(mp3)):
        body = {"text": l["text"], "model_id": "eleven_v3", "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}}
        r = call(f"/v1/text-to-speech/{VOICE[l['spk']]}/with-timestamps?output_format=mp3_44100_128", body)
        open(mp3, "wb").write(base64.b64decode(r["audio_base64"]))
        json.dump(r.get("normalized_alignment") or r["alignment"], open(js, "w"))
        print(f"line {i + 1}/{len(lines)} {l['spk']}", flush=True)
    al = json.load(open(js))
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    text = "".join(ch); dur = en[-1] + 0.12
    if prev is not None: t += GAP_SAME if prev == l["spk"] else GAP_SPK
    TL["lines"].append({"i": i, "spk": l["spk"], "text": l["text"], "file": f"l{i:03d}.mp3", "start": round(t, 3), "dur": round(dur, 3)})
    for m in re.finditer(r"[^.!?]+[.!?\"]*", text):
        s0, e0 = m.start(), m.end() - 1
        while s0 <= e0 and text[s0] in ' "': s0 += 1
        if s0 > e0 or not re.search(r"\w", text[s0:e0 + 1]): continue
        TL["sentences"].append({"line": i, "spk": l["spk"], "text": text[s0:e0 + 1], "start": round(t + st[s0], 3), "end": round(t + en[e0], 3)})
    for m in re.finditer(r"\S+", text):
        TL["words"].append({"line": i, "w": m.group(0), "start": round(t + st[m.start()], 3), "end": round(t + en[m.end() - 1], 3)})
    t += dur; prev = l["spk"]
TL["dur"] = round(t, 3)
json.dump(TL, open(f"{out}/timeline.json", "w"), indent=1, ensure_ascii=False)
print("timeline", round(t, 1), "s,", len(TL["sentences"]), "sentences")
