#!/usr/bin/env python3
"""Tiny Gemini REST helper (no SDK). Keys are read from C:/Users/ansh/Downloads/gemini_keys.local.txt (never from the repo)
and rotated when one hits a quota/permission error.
  python tools/gemini.py test                      -> which keys work + model list
  python tools/gemini.py text "prompt" [model]     -> text answer
  python tools/gemini.py tts in.txt out.wav [voice] [style]  -> speech (24 kHz mono wav)
"""
import base64, json, os, sys, time, urllib.request, urllib.error, wave

KEYFILE = os.environ.get("GEMINI_KEYFILE", "C:/Users/ansh/Downloads/gemini_keys.local.txt")
BASE = "https://generativelanguage.googleapis.com/v1beta"

def keys():
    return [k.strip() for k in open(KEYFILE, encoding="utf-8") if k.strip()]

def call(path, body=None, key=None, method=None, timeout=1800):
    url = f"{BASE}/{path}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method or ("POST" if data else "GET"),
                                 headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())

def with_keys(fn):
    last = None
    for k in keys():
        try:
            return fn(k)
        except urllib.error.HTTPError as e:
            last = f"{e.code} {e.read().decode()[:300]}"
            if e.code in (400,) and "API key" not in last:
                raise RuntimeError(last)
            continue
    raise RuntimeError(f"all keys failed: {last}")

def text(prompt, model="gemini-3.5-flash", parts_extra=None, temperature=0.8):
    parts = [{"text": prompt}] + (parts_extra or [])
    body = {"contents": [{"parts": parts}], "generationConfig": {"temperature": temperature}}
    r = with_keys(lambda k: call(f"models/{model}:generateContent", body, k))
    return "".join(p.get("text", "") for p in r["candidates"][0]["content"]["parts"])

def tts(txt, out, voice="Charon", style=None, model="gemini-2.5-flash-preview-tts"):
    prompt = (style + ": " if style else "") + txt
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    r = with_keys(lambda k: call(f"models/{model}:generateContent", body, k))
    pcm = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    return len(pcm) / 48000.0

def tts_multi(txt, out, speakers, style=None, model="gemini-2.5-flash-preview-tts"):
    """two-speaker TTS: txt has lines 'Name: words'; speakers = {Name: voice} (max 2)"""
    prompt = (style + chr(10) * 2 if style else "") + txt
    cfg = {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [
        {"speaker": n, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v}}} for n, v in speakers.items()]}}
    body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": cfg}}
    r = with_keys(lambda k: call(f"models/{model}:generateContent", body, k))
    pcm = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    return len(pcm) / 48000.0

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "test":
        for i, k in enumerate(keys(), 1):
            try:
                d = call("models?pageSize=200", key=k)
                names = [m["name"].split("/")[1] for m in d.get("models", [])]
                print(f"key{i}: OK ({len(names)} models)")
                if i == 1 or "--models" in sys.argv:
                    print("  ", [n for n in names if any(x in n for x in ("tts", "pro", "flash"))])
            except urllib.error.HTTPError as e:
                print(f"key{i}: {e.code} {e.read().decode()[:120]}")
            except Exception as e:
                print(f"key{i}: ERR {e}")
    elif cmd == "text":
        print(text(sys.argv[2], *(sys.argv[3:4] or [])))
    elif cmd == "tts":
        src, out = sys.argv[2], sys.argv[3]
        voice = sys.argv[4] if len(sys.argv) > 4 else "Charon"
        style = sys.argv[5] if len(sys.argv) > 5 else None
        print(f"{tts(open(src, encoding='utf-8').read(), out, voice, style):.2f} s")
