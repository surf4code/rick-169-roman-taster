"""King's Mistress dub, one language (runs on GitHub Actions, never on the T430).

  python3 tools/km_dub.py <lang_code> <out_dir>
  env GEMINI_API_KEY; dub-request.json gives models/voices overrides.

Steps: translate every timeline line with Gemini (length-budgeted to its English slot),
speak each line with Gemini TTS (one voice per character, mood from vo_tags.json),
fit each clip into its slot (trim silence, atempo <= 1.25, else re-translate shorter),
place on a silent track at the English start times -> vo_<lang>.wav (same length as the English VO).
Also writes subs_<lang>.srt, meta_<lang>.json (title, description, thumbnail text) and cta_<lang>.wav.
"""
import base64, json, os, re, subprocess, sys, threading, time, concurrent.futures as cf
import urllib.request, urllib.error
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LANG, OUT = sys.argv[1], os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
REQ = json.load(open(os.path.join(ROOT, "dub-request.json"), encoding="utf8"))
KEYS = [k.strip() for k in (os.environ.get("GEMINI_API_KEYS") or os.environ["GEMINI_API_KEY"]).split(",") if k.strip()]
_KEY_LOCK = threading.Lock()
_KEY_IDX = (sum(ord(c) for c in LANG) * 3) % len(KEYS)


def next_key():
    global _KEY_IDX
    with _KEY_LOCK:
        k = KEYS[_KEY_IDX % len(KEYS)]
        _KEY_IDX += 1
        return k
TEXT_MODELS = REQ.get("text_models", ["gemini-2.5-pro", "gemini-2.5-flash"])
TTS_MODELS = REQ.get("tts_models", ["gemini-2.5-pro-preview-tts", "gemini-2.5-flash-preview-tts"])
NAMES = {"es": "Spanish (Latin American, neutral)", "pt-BR": "Brazilian Portuguese", "hi": "Hindi (natural spoken Hindi, Devanagari script, keep common English loanwords where Hindi speakers use them)",
         "de": "German", "fr": "French", "id": "Indonesian", "ja": "Japanese", "ko": "Korean", "it": "Italian", "ru": "Russian", "ar": "Arabic", "tr": "Turkish"}
LNAME = NAMES.get(LANG, LANG)
VOICES = {"NARRATOR": "Puck", "HENRY": "Algenib", "FRANCIS": "Orus", "THOMAS": "Iapetus", "WILLIAM CAREY": "Achird",
          "WILLIAM STAFFORD": "Umbriel", "MARY": "Leda", "ANNE": "Kore", "CATHERINE": "Gacrux", "ELIZABETH": "Sulafat"}
VOICES.update(REQ.get("voices", {}))
CHAR_RATE = {"de": 1.15, "fr": 1.12, "es": 1.1, "pt-BR": 1.1, "id": 1.15, "hi": 1.05}.get(LANG, 1.1)
SR = 24000

TL = json.load(open(os.path.join(ROOT, "studio/public/km/timeline.json"), encoding="utf8"))
L, DUR = TL["lines"], TL["duration"]
TAGS = json.load(open(os.path.join(ROOT, "projects/kings_mistress/vo_tags.json"), encoding="utf8"))
CTA_TEXT = "Quick favour. Smash like, hit subscribe, and tell me in the comments: are you Team Mary... or Team Anne?"
CTA_LEN = REQ.get("cta_len", 6.8)
PKG = open(os.path.join(ROOT, "projects/kings_mistress/upload_meta.md"), encoding="utf8").read()


def post(model, body, tries=None):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    data = json.dumps(body).encode()
    tries = tries or 3
    last_err = "unknown"
    for k in range(tries):
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "x-goog-api-key": next_key()})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            last_err = f"{e.code} {msg}"
            if e.code in (404, 400) and ("not found" in msg.lower() or "no longer available" in msg.lower()):
                raise LookupError(msg)
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(1.0 * (k + 1)); continue
            if e.code in (401, 403):
                continue
            raise RuntimeError(f"{e.code} {msg}")
        except (urllib.error.URLError, TimeoutError) as e:
            last_err = str(e)
            time.sleep(1.0 * (k + 1))
    raise LookupError(f"gave up after retries ({model}): {last_err}")


def call(models, body):
    last = None
    for m in models:
        try:
            return post(m, body)
        except LookupError as e:
            last = e; print("model not available:", m, flush=True)
    raise RuntimeError(f"no model worked: {last}")


def gen_json(prompt):
    r = call(TEXT_MODELS, {"contents": [{"parts": [{"text": prompt}]}],
                           "generationConfig": {"responseMimeType": "application/json", "temperature": 0.4}})
    txt = "".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"])
    return json.loads(txt)


def slot(i):
    nxt = L[i + 1]["s"] if i + 1 < len(L) else DUR
    return max(0.6, nxt - L[i]["s"] - 0.08)


RULES = f"""You are a professional dubbing translator for a YouTube animated history video (Tudor England, Mary Boleyn).
Translate into {LNAME}. Rules:
- Natural, spoken, witty {LNAME}, as a top native YouTube narrator would say it. Keep the dry, sarcastic humour and the emotion of each line. Not literal.
- Keep the second person ("you") narration. Keep names (Mary, Anne, Henry, Francis, Boleyn, Hever...) in their usual form for this language.
- HARD LENGTH LIMIT: each line must be speakable within its "sec" seconds at a natural pace. Stay under "max_chars" characters. Shorten or drop filler rather than exceed it.
- YouTube advertiser-friendly wording: no explicit sexual words, no profanity; use the polite euphemisms a family TV documentary would use, the meaning must stay clear.
- Return only JSON."""


def translate_all():
    items = [{"i": l["i"], "speaker": l["speaker"], "en": l["text"], "sec": round(slot(k), 2),
              "max_chars": int(len(l["text"]) * min(1.0, slot(k) / max(0.5, l["e"] - l["s"])) * CHAR_RATE + 4)}
             for k, l in enumerate(L)]
    full = "\n".join(f'{l["i"]} {l["speaker"]}: {l["text"]}' for l in L)
    def do_batch(b):
        batch = items[b:b + 40]
        p = (RULES + "\n\nWhole script for context:\n" + full + "\n\nTranslate these lines. Output a JSON array of objects {\"i\": int, \"t\": string}, one per input line, same order:\n"
             + json.dumps(batch, ensure_ascii=False))
        for _ in range(3):
            try:
                res = gen_json(p); got = {int(x["i"]): x["t"].strip() for x in res}
                if all(x["i"] in got for x in batch):
                    return b, got
            except Exception as e:
                print("translate retry:", e, flush=True)
        raise RuntimeError(f"translation failed for batch {b}")

    out = {}
    batches = list(range(0, len(items), 40))
    with cf.ThreadPoolExecutor(min(len(batches), REQ.get("threads", 8))) as ex:
        for b, got in ex.map(do_batch, batches):
            out.update(got)
            print(f"translated {min(b + 40, len(items))}/{len(items)}", flush=True)
    return out, {x["i"]: x for x in items}


def shorten(i, text, sec, ratio):
    p = (RULES + f"\n\nThis {LNAME} line is too long when spoken: it takes {ratio:.2f}x the {sec:.2f} s available.\n"
         f"English original: {L[i]['text']}\nCurrent: {text}\nRewrite it shorter (about {int(100 / ratio * 0.9)}% of the length), same meaning and tone. "
         'Return JSON {"t": string}.')
    return gen_json(p)["t"].strip()


FEMALE_SPEAKERS = {"MARY", "ANNE", "CATHERINE", "ELIZABETH"}
EDGE_VOICES = {
    "es": ("es-MX-JorgeNeural", "es-MX-DaliaNeural"),
    "pt-BR": ("pt-BR-AntonioNeural", "pt-BR-FranciscaNeural"),
    "hi": ("hi-IN-MadhurNeural", "hi-IN-SwaraNeural"),
    "de": ("de-DE-ConradNeural", "de-DE-KatjaNeural"),
    "fr": ("fr-FR-HenriNeural", "fr-FR-DeniseNeural"),
    "id": ("id-ID-ArdiNeural", "id-ID-GadisNeural"),
}


def edge_tts_audio(text, speaker):
    import asyncio, edge_tts
    m_v, f_v = EDGE_VOICES.get(LANG, ("en-US-GuyNeural", "en-US-JennyNeural"))
    ev = f_v if speaker in FEMALE_SPEAKERS else m_v

    async def _run():
        buf = bytearray()
        async for ch in edge_tts.Communicate(text, ev).stream():
            if ch["type"] == "audio":
                buf.extend(ch["data"])
        return bytes(buf)

    mp3 = asyncio.run(_run())
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1"],
        input=mp3, capture_output=True, check=True,
    ).stdout
    return trim(np.frombuffer(raw, dtype=np.float32))


def tts(text, speaker, tag):
    mood = (tag or "").strip("[]")
    voice = VOICES.get(speaker, "Puck" if speaker == "NARRATOR" else "Kore")
    who = "a witty, warm YouTube history storyteller" if speaker == "NARRATOR" else f"{speaker.title()}, a character in a Tudor drama"
    style = f"Speak in {LNAME} as {who}" + (f", {mood}" if mood else "") + ", natural pace, clear and expressive:"
    body = {"contents": [{"parts": [{"text": f"{style}\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    try:
        r = call(TTS_MODELS, body)
        part = r["candidates"][0]["content"]["parts"][0]["inlineData"]
        rate = int(re.search(r"rate=(\d+)", part.get("mimeType", "")).group(1)) if "rate=" in part.get("mimeType", "") else SR
        a = np.frombuffer(base64.b64decode(part["data"]), dtype="<i2").astype(np.float32) / 32768
        if rate != SR:
            a = np.interp(np.arange(0, len(a), rate / SR), np.arange(len(a)), a).astype(np.float32)
        return trim(a)
    except Exception as e:
        print(f"gemini tts fallback to edge-tts ({speaker}): {e}", flush=True)
        return edge_tts_audio(text, speaker)


def trim(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx):
        return a
    return a[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.06 * SR)]


def atempo(a, f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                          "-af", f"atempo={f:.4f}", "-f", "f32le", "-"], input=a.tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def make_line(k, text):
    l = L[k]; sec = slot(k); tag = TAGS.get(str(l["i"]))
    for attempt in range(3):
        a = tts(text, l["speaker"], tag); d = len(a) / SR; ratio = d / sec
        if ratio <= 1.0:
            return a, text, 1.0
        if ratio <= 1.25:
            return atempo(a, ratio)[: int(sec * SR)], text, ratio
        text = shorten(k, text, sec, ratio)
    return atempo(a, min(ratio, 1.35))[: int(sec * SR)], text, ratio


def srt_time(t):
    ms = int(round(t * 1000)); return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def main():
    tr, info = translate_all()
    track = np.zeros(int((DUR + 0.5) * SR), np.float32); final = {}; fits = []
    with cf.ThreadPoolExecutor(REQ.get("threads", 4)) as ex:
        futs = {ex.submit(make_line, k, tr[l["i"]]): k for k, l in enumerate(L)}
        for n, f in enumerate(cf.as_completed(futs)):
            k = futs[f]; a, txt, ratio = f.result(); s = int(L[k]["s"] * SR)
            track[s:s + len(a)] += a[: len(track) - s]; final[L[k]["i"]] = txt; fits.append((L[k]["i"], round(ratio, 2)))
            if n % 20 == 0:
                print(f"tts {n + 1}/{len(L)}", flush=True)
    peak = np.max(np.abs(track)) or 1; track = track / peak * 0.9
    write_wav(os.path.join(OUT, f"vo_{LANG}.wav"), track)
    # CTA end card voice
    cta_t = gen_json(RULES + f'\n\nTranslate this end-card line, max {int(len(CTA_TEXT) * CHAR_RATE)} chars, keep "Team Mary" / "Team Anne" recognisable. JSON {{"t": string}}:\n{CTA_TEXT}')["t"]
    c = tts(cta_t, "NARRATOR", "[playfully]"); cl = CTA_LEN - 0.4
    if len(c) / SR > cl:
        c = atempo(c, min(1.3, len(c) / SR / cl))[: int(cl * SR)]
    cta = np.zeros(int(CTA_LEN * SR), np.float32); cta[int(0.2 * SR): int(0.2 * SR) + len(c)] = c[: len(cta) - int(0.2 * SR)]
    write_wav(os.path.join(OUT, f"cta_{LANG}.wav"), cta / (np.max(np.abs(cta)) or 1) * 0.9)
    # subtitles (main + CTA)
    with open(os.path.join(OUT, f"subs_{LANG}.srt"), "w", encoding="utf8") as fh:
        for n, l in enumerate(L):
            fh.write(f"{n + 1}\n{srt_time(l['s'])} --> {srt_time(min(l['s'] + slot(n) + 0.05, l['e'] + 0.6))}\n{final[l['i']]}\n\n")
        fh.write(f"{len(L) + 1}\n{srt_time(DUR + 0.2)} --> {srt_time(DUR + CTA_LEN - 0.2)}\n{cta_t}\n\n")
    meta = gen_json(f"""Localise this YouTube upload package into {LNAME} for native viewers. Keep the format "Why It Sucks to Be ..." as a natural, catchy equivalent title (under 90 characters, high click-through, advertiser friendly).
Translate the description naturally; keep the hashtags (add 3 popular {LNAME} history hashtags). Also give "thumb_text": the 2-word thumbnail hook "SISTER SWAP" adapted to {LNAME} (short, punchy, ALL CAPS, max 14 characters), and "tags": 20 search tags in {LNAME}.
Return JSON {{"title": str, "description": str, "thumb_text": str, "tags": [str]}}.

{PKG}""")
    meta["language"] = LANG; meta["cta_line"] = cta_t
    json.dump(meta, open(os.path.join(OUT, f"meta_{LANG}.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    json.dump({"lines": final, "fit": sorted(fits)}, open(os.path.join(OUT, f"script_{LANG}.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
    worst = sorted(fits, key=lambda x: -x[1])[:8]
    print("done", LANG, "| tightest fits (line, ratio):", worst)


def write_wav(path, a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "48000", "-c:a", "pcm_s24le", path],
                   input=a.astype(np.float32).tobytes(), check=True)


if __name__ == "__main__":
    main()
