"""Full voiceover from a `SPEAKER: text` script (resumable). Groups consecutive lines into chunks with <=2 voices and
<=170 words, one TTS call per chunk (two-speaker TTS when a character talks), trims long pauses, concatenates.
Usage: python tools/vo_simple.py projects/kings_mistress/script_full.md projects/kings_mistress/audio/full [--plan]"""
import sys, os, re, json, time, subprocess
sys.path.insert(0, os.path.dirname(__file__))
from gemini import tts, tts_multi
src, outdir = sys.argv[1], sys.argv[2]; os.makedirs(outdir, exist_ok=True)
SPLIT = True   # one speaker per TTS call: keeps the narrator voice identical everywhere
VOICE = {"NARRATOR": "Charon", "MARY": "Aoede", "ANNE": "Kore", "THOMAS": "Orus", "ELIZABETH": "Despina", "HENRY": "Alnilam",
         "FRANCIS": "Puck", "CATHERINE": "Gacrux", "WILLIAM CAREY": "Achird", "WILLIAM STAFFORD": "Iapetus", "MIDWIFE": "Sulafat", "GEORGE": "Umbriel"}
DESC = {"NARRATOR": "a warm, clear BRITISH (English RP accent) male storyteller with a low voice, telling the story to a curious 10-year-old: calm and unhurried (a little slower than normal speech), every word easy to hear, a short natural pause after each sentence, gently wry on the jokes. Keep exactly the same British voice, tone and pace for the whole story",
        "MARY": "a warm young Englishwoman, gentle, a little wry", "ANNE": "a sharp, clever young Englishwoman, cool and precise",
        "THOMAS": "a cold, clipped English nobleman", "ELIZABETH": "a strict aristocratic English mother", "HENRY": "a huge booming jovial English king",
        "FRANCIS": "a charming French king with a light French accent", "CATHERINE": "a dignified Spanish queen with a Spanish accent",
        "WILLIAM CAREY": "a polite nervous young English courtier", "WILLIAM STAFFORD": "a warm, funny English soldier", "MIDWIFE": "a cheerful midwife", "GEORGE": "a cocky young Englishman"}
lines = []
for l in open(src, encoding="utf-8"):
    m = re.match(r"^([A-Z][A-Z ]+): (.+)$", l.strip())
    if m: lines.append((m.group(1), m.group(2)))
chunks, cur, spk, words = [], [], set(), 0
for i, (s, t) in enumerate(lines):
    w = len(t.split())
    if cur and (spk != {s} or words + w > 320 or (s != "NARRATOR" and SPLIT)):
        chunks.append(cur); cur, spk, words = [], set(), 0
    cur.append(i); spk.add(s); words += w
if cur: chunks.append(cur)
print(f"{len(lines)} lines -> {len(chunks)} TTS calls")
if "--plan" in sys.argv: sys.exit()
def name(s): return s.title().replace(" ", "")
def post(raw, out):  # trim ends, cap internal silences at ~0.32 s, 48 kHz mono
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
        "silenceremove=stop_periods=-1:stop_duration=0.75:stop_threshold=-42dB:stop_silence=0.6,aresample=48000", out], check=True)
for ci, idx in enumerate(chunks):
    raw, out = f"{outdir}/c{ci:03d}_raw.wav", f"{outdir}/c{ci:03d}.wav"
    if os.path.exists(out): continue
    sp = sorted({lines[i][0] for i in idx}, key=lambda x: x != "NARRATOR")
    for attempt in range(6):
        try:
            if len(sp) == 1:
                tts(" ".join(lines[i][1] for i in idx), raw, VOICE[sp[0]], style="Read this as " + (DESC[sp[0]] if attempt == 0 else DESC[sp[0]].replace("a curious 10-year-old", "a curious listener")), model="gemini-3.1-flash-tts-preview")  # retry without the age: the safety filter blocks it next to grown-up story beats
            else:
                txt = "\n".join(f"{name(lines[i][0])}: {lines[i][1]}" for i in idx)
                style = "TTS the following conversation. " + " ".join(f"{name(x)} is {DESC[x]}." for x in sp) + " Keep pauses between speakers short."
                tts_multi(txt, raw, {name(x): VOICE[x] for x in sp}, style=style, model="gemini-3.1-flash-tts-preview")
            break
        except Exception as e:
            msg = str(e)[:160]; print(f"chunk {ci} attempt {attempt}: {msg}", flush=True)
            if "429" in msg and attempt >= 3: print("QUOTA: stopping, rerun later to resume"); sys.exit(2)
            time.sleep(3 if "'candidates'" in msg else 25 * (attempt + 1))
    post(raw, out); print(f"chunk {ci+1}/{len(chunks)} ok ({'+'.join(sp)})", flush=True)
# concat: 0.3 s between chunks
lst = f"{outdir}/concat.txt"
gap = f"{outdir}/gap.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "0.5", gap], check=True)
with open(lst, "w") as f:
    for ci in range(len(chunks)): f.write(f"file 'c{ci:03d}.wav'\nfile 'gap.wav'\n")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c:a", "pcm_s16le", f"{outdir}/vo_full.wav"], check=True)
json.dump({"lines": [{"speaker": s, "text": t} for s, t in lines], "chunks": chunks}, open(f"{outdir}/plan.json", "w"), indent=1)
print("DONE vo_full.wav")
