# Generate an ORIGINAL empty set illustration with Gemini (no characters, no text), 16:9 -> sets/<name>.png
import json, os, sys, base64, urllib.request
req = json.load(open("set-request.json")); os.makedirs("sets", exist_ok=True)
keys = [k.strip() for k in (os.environ.get("GEMINI_API_KEYS", "") + "\n" + os.environ.get("GEMINI_API_KEY", "")).replace(",", "\n").split("\n") if k.strip()]
models = ["gemini-2.5-flash-image", "gemini-2.5-flash-image-preview", "gemini-2.0-flash-preview-image-generation"]
for s in req["sets"]:
    ok = False
    for m in models:
        for k in keys:
            body = {"contents": [{"parts": [{"text": req["style"] + " " + s["prompt"]}]}],
                    "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": "16:9"}}}
            try:
                r = urllib.request.urlopen(urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent",
                    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": k}), timeout=180)
                d = json.load(r)
                for p in d["candidates"][0]["content"]["parts"]:
                    if "inlineData" in p:
                        open(f"sets/{s['name']}.png", "wb").write(base64.b64decode(p["inlineData"]["data"])); ok = True; break
            except Exception as e:
                print(m, "failed:", str(e)[:160])
            if ok: break
        if ok: print(s["name"], "ok via", m); break
    if not ok: sys.exit(f"no image for {s['name']}")
