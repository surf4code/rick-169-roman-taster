"""Bernard pipeline audio (no ffmpeg, laptop-safe): ElevenLabs VO with character timestamps -> sentence timings,
plus sound effects and a music bed. Keys are read from the local key file only (never printed, never committed).

usage: python -I tools/bern_audio.py <job.json> <outdir>
job.json: {"vo": {"voice": "...", "text": "..."}, "sfx": {"name": "prompt", ...}, "sfx_len": {"name": secs},
           "music": {"prompt": "...", "seconds": 30}}
Writes: vo.mp3, vo_timing.json ({sentences:[{text,start,end}], words:[{w,start,end}], dur}), sfx_<name>.mp3, music.mp3
Resumable: existing files are skipped.
"""
import sys, os, json, base64, re, time, urllib.request, urllib.error

job = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
KEYS = open(os.environ.get("ELEVEN_KEYFILE", "C:/Users/ansh/Downloads/elevenlabs_keys.local.txt")).read().split()
ki = [0]

def call(path, body, binary=True):
    while ki[0] < len(KEYS):
        req = urllib.request.Request("https://api.elevenlabs.io" + path, json.dumps(body).encode(),
                                     {"xi-api-key": KEYS[ki[0]], "Content-Type": "application/json"})
        try:
            r = urllib.request.urlopen(req, timeout=300).read()
            return r if binary else json.loads(r)
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode(errors="ignore"); print(f"key {ki[0] + 1}: {e.code} {msg}", flush=True)
            if e.code in (401, 402, 429) or "quota" in msg or "credits" in msg: ki[0] += 1; continue
            raise
        except (urllib.error.URLError, OSError) as e:
            print("net:", e, flush=True); time.sleep(5)
    sys.exit("all keys used up")

# ---- VO with timestamps
vo = job.get("vo")
if vo and not os.path.exists(f"{out}/vo_timing.json"):
    body = {"text": vo["text"], "model_id": vo.get("model", "eleven_v3"),
            "voice_settings": {"stability": vo.get("stability", 0.5), "similarity_boost": 0.8}}
    try:
        r = call(f"/v1/text-to-speech/{vo['voice']}/with-timestamps?output_format=mp3_44100_128", body, binary=False)
    except urllib.error.HTTPError:
        body["model_id"] = "eleven_multilingual_v2"
        r = call(f"/v1/text-to-speech/{vo['voice']}/with-timestamps?output_format=mp3_44100_128", body, binary=False)
    open(f"{out}/vo.mp3", "wb").write(base64.b64decode(r["audio_base64"]))
    al = r.get("normalized_alignment") or r["alignment"]
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    text = "".join(chars)
    words = [{"w": m.group(0), "start": st[m.start()], "end": en[m.end() - 1]} for m in re.finditer(r"\S+", text)]
    sents = []
    for m in re.finditer(r"[^.!?]+[.!?]+", text):
        s, e = m.start(), m.end() - 1
        while text[s] == " ": s += 1
        sents.append({"text": text[s:e + 1], "start": st[s], "end": en[e]})
    json.dump({"model": body["model_id"], "dur": en[-1], "sentences": sents, "words": words},
              open(f"{out}/vo_timing.json", "w"), indent=1)
    print("vo ok", body["model_id"], round(en[-1], 2), "s,", len(sents), "sentences", flush=True)

# ---- SFX
for name, prompt in job.get("sfx", {}).items():
    p = f"{out}/sfx_{name}.mp3"
    if os.path.exists(p): continue
    body = {"text": prompt, "prompt_influence": 0.5}
    if name in job.get("sfx_len", {}): body["duration_seconds"] = job["sfx_len"][name]
    open(p, "wb").write(call("/v1/sound-generation", body)); print("sfx", name, flush=True)

# ---- music bed
mu = job.get("music")
if mu and not os.path.exists(f"{out}/music.mp3"):
    body = {"prompt": mu["prompt"], "music_length_ms": int(mu.get("seconds", 30) * 1000)}
    try:
        open(f"{out}/music.mp3", "wb").write(call("/v1/music", body)); print("music ok", flush=True)
    except urllib.error.HTTPError as e:
        print("music failed:", e.code, "(no music plan on this key?)", flush=True)
