#!/usr/bin/env python3
"""Turn the Bernard .srt files into one clean corpus (title + plain text) and ask Gemini Pro to analyse it."""
import glob, os, re, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from gemini import text

SRC = "C:/Users/ansh/Downloads/yt-dlp"
OUT = sys.argv[1] if len(sys.argv) > 1 else "qa_out/bernard"
os.makedirs(OUT, exist_ok=True)

def srt_to_text(p):
    lines, last = [], None
    for ln in open(p, encoding="utf-8", errors="ignore"):
        ln = ln.strip()
        if not ln or ln.isdigit() or "-->" in ln:
            continue
        ln = re.sub(r"<[^>]+>", "", ln).replace("[music]", "").replace("[Music]", "").strip()
        if ln and ln != last:
            lines.append(ln); last = ln
    t = " ".join(lines)
    return re.sub(r"\s+", " ", t)

docs = []
for p in sorted(glob.glob(f"{SRC}/*.en.srt")):
    title = os.path.basename(p).replace(".en.srt", "")
    body = srt_to_text(p)
    docs.append({"title": title, "words": len(body.split()), "text": body})
json.dump(docs, open(f"{OUT}/corpus.json", "w", encoding="utf-8"), ensure_ascii=False)
print(len(docs), "transcripts,", sum(d["words"] for d in docs), "words")

corpus = "\n\n".join(f"=== {d['title']} ({d['words']} words) ===\n{d['text']}" for d in docs)
prompt = """You are a senior YouTube story analyst. Below are the auto-captions of 50 videos from one animated-history channel
(format: "Why It Sucks to Be X (in Y)", second-person life stories). Study ALL of them and answer in English, as Markdown:

1. FORMULA: the exact repeatable structure (beats with typical minute marks and word share), how hooks are built in the first 30 s,
   how each act turns, how endings land. Quote 1-3 short example lines per beat (under 15 words each).
2. VOICE: sentence length habits, recurring phrases/transitions with rough counts, humour mechanics, how dark/sexual/violent
   material is worded (euphemism patterns), how often "you" opens a sentence.
3. TOPIC MAP: a table of all 50 videos -> place, era, fate/role, core system/trap, ending type. Then which places/eras/themes repeat.
4. WHAT PERFORMS (infer from topic patterns and titles): which fate types and settings feel strongest and why.
5. TEN NEW VIDEO IDEAS this channel has NOT made (check against the 50 titles), each: title in the exact pattern, one-line hook,
   the system that traps the protagonist, 3 authentic real-history facts it can use, why it would get clicks, risk level of the
   subject for advertisers. Rank them best first. Prefer real, documented practices; no idea may duplicate a listed video.
6. For the #1 idea: a beat outline (birth hook -> epilogue) with ages and the real historical fact for the epilogue.

TRANSCRIPTS:
""" + corpus
ans = text(prompt, model=os.environ.get("BMODEL","gemini-3.5-flash"), temperature=0.6)
open(f"{OUT}/analysis.md", "w", encoding="utf-8").write(ans)
print("analysis written:", len(ans), "chars")
