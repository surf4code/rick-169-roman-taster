"""Attach whisper word timestamps to each timeline line (so on-screen words and cuts land on the spoken word).
Usage: python tools/add_words.py studio/public/km/timeline.json qa_out/km_whisper2/transcript.json"""
import json, sys
tl = json.load(open(sys.argv[1])); tr = json.load(open(sys.argv[2]))
ws = [w for s in tr["segments"] for w in s.get("words", [])]
for L in tl["lines"]:
    L["words"] = [{"w": w["w"].strip(), "s": round(w["s"], 3), "e": round(w["e"], 3)} for w in ws if w["s"] >= L["s"] - 0.25 and w["s"] < L["e"] - 0.02]
json.dump(tl, open(sys.argv[1], "w"))
print(sum(len(L["words"]) for L in tl["lines"]), "words on", len(tl["lines"]), "lines")
