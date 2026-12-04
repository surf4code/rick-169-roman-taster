"""King's Mistress cue sheet: ambience beds, one-shot SFX and the music bed, all keyed to the REAL shot list + the word times.

Usage: python tools/km_cues.py studio/public/km/timeline.json projects/kings_mistress/audio/full/cues_full.json shots.txt
  shots.txt = output of studio/scripts/shotlist.tsx (start, dur, line, set, scene id per shot).

Rules (the user's): real SFX only for what is SEEN at that moment; nothing for things only mentioned; the voice always clearly on top.
 - Ambience follows the set / scene on screen (fire in the chamber, murmur in a full hall, birds + wind outdoors, waves at the
   harbour ...). Contiguous shots with the same bed are merged; a short black insert (map / document) between two shots with the
   same bed is bridged so the bed does not pump. Every bed run crossfades in/out (0.3 s), long runs are chained from different
   parts of the file with 1 s crossfades (no loop seams).
 - One-shots are tied to a scene id (and a spoken word or the shot start). A cue whose scene is not on screen at that moment is
   DROPPED (and listed), so shots that disappear take their sounds with them; every one-shot is cut off (with a fade) when the
   picture leaves that set.
 - Levels are written relative to the voice: `rel` = dB of the cue against the median 400 ms speech level of the VO
   (beds: their average level; one-shots: their loudest 400 ms). The mixer then ducks beds/music/SFX under the voice.
"""
import json, sys, os, subprocess, hashlib
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "projects/kings_mistress/sfx_src")
MUS = os.path.join(ROOT, "projects/kings_mistress/music")
VO = os.path.join(ROOT, "projects/kings_mistress/audio/eleven4/vo_full.wav")
SR = 48000

tl = json.load(open(sys.argv[1], encoding="utf8")); L = tl["lines"]; D = round(tl["duration"] + 0.5, 2)
OUT = sys.argv[2]
SHOTS = sys.argv[3] if len(sys.argv) > 3 else None
if not SHOTS: sys.exit("km_cues.py needs the shot list (3rd arg): every cue is keyed to the shots on screen")

# ------------------------------------------------------------------ audio measurement (levels relative to the voice)
_pcm = {}
def pcm(path):
    if path not in _pcm:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
        _pcm[path] = np.frombuffer(r.stdout, dtype=np.float32)
    return _pcm[path]
def rms_blocks(x, blk=int(0.4 * SR)):
    if len(x) < blk: x = np.pad(x, (0, blk - len(x)))
    m = len(x) // blk
    return 10 * np.log10((x[:m * blk].reshape(m, blk) ** 2).mean(1) + 1e-12)
def dur_of(path): return len(pcm(path)) / SR
def level(path, ss=0.0, ln=None, mode="peak"):
    """loudest 400 ms (one-shots) or mean power of the active part (beds), dBFS"""
    x = pcm(path); a = int(ss * SR); b = len(x) if not ln else min(len(x), a + int(ln * SR)); x = x[a:b]
    if mode == "peak":
        hop = int(0.1 * SR); blk = int(0.4 * SR)
        if len(x) <= blk: return float(rms_blocks(x)[0])
        e = np.convolve(x.astype(np.float64) ** 2, np.ones(blk) / blk, mode="valid")[::hop]
        return float(10 * np.log10(e.max() + 1e-12))
    r = rms_blocks(x); act = r[r > r.max() - 30]
    return float(10 * np.log10(np.mean(10 ** (act / 10))))
_vb = rms_blocks(pcm(VO)); REF = float(np.median(_vb[_vb > -45]))       # median speech level of the voice (~ -25 dBFS)

# ------------------------------------------------------------------ synthesized sources (no credits): a church bell
def ensure_bell():
    p = os.path.join(SRC, "gen_bell.wav")
    if os.path.exists(p): return p
    t = np.arange(int(7.0 * SR)) / SR; f0 = 196.0                                  # G3 church bell: hum, prime, tierce, quint, nominal ...
    parts = [(0.5, 0.55, 3.2), (1.0, 0.8, 2.4), (1.183, 0.5, 1.8), (1.506, 0.3, 1.3), (2.0, 0.6, 1.1), (2.514, 0.22, 0.7), (2.662, 0.2, 0.6), (3.011, 0.15, 0.45), (4.166, 0.1, 0.3)]
    y = np.zeros_like(t); rng = np.random.default_rng(7)
    for r, a, tau in parts:
        for d in (-0.4, 0.4):                                                       # slightly split partials -> natural beating
            y += a * 0.5 * np.sin(2 * np.pi * (f0 * r + d) * t + rng.uniform(0, 6.28)) * np.exp(-t / tau)
    strike = rng.normal(0, 1, len(t)) * np.exp(-t / 0.012) * 0.25                  # clapper strike transient
    y = (y + strike) * (1 - np.exp(-t / 0.002)); y *= 0.5 / np.abs(y).max()
    import wave
    w = wave.open(p, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close()
    return p
BELL = ensure_bell()
def ensure_rustle():
    """a soft fabric swish (curtsy / bow / kneel / hug): band-passed noise with a quick swell, no credits"""
    p = os.path.join(SRC, "gen_rustle.wav")
    if os.path.exists(p): return p
    import wave
    rng = np.random.default_rng(11); n = int(0.75 * SR); t = np.arange(n) / SR
    x = rng.normal(0, 1, n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X *= np.exp(-((np.log(f + 1) - np.log(2600)) ** 2) / 0.9); x = np.fft.irfft(X, n)
    env = np.sin(np.pi * np.clip(t / 0.62, 0, 1)) ** 1.6 * (1 + 0.35 * np.sin(2 * np.pi * 7 * t)); y = x * env; y *= 0.5 / np.abs(y).max()
    w = wave.open(p, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close()
    return p
RUSTLE = ensure_rustle()

# ------------------------------------------------------------------ timeline + shot list helpers
def S(i, f=0.0): return L[i]["s"] + f * (L[i]["e"] - L[i]["s"])
def E(i): return L[i]["s"] if i < len(L) else D
missing = []
def W(i, word, nth=1):
    """time of the nth spoken `word` in line i (or the next line); None (and listed) if the word is not there"""
    w = word.lower(); k = 0
    for ln in (L[i], L[i + 1] if i + 1 < len(L) else L[i]):
        for x in ln.get("words", []):
            n = "".join(ch for ch in x["w"].lower() if ch.isalnum())
            if n == w or (len(w) > 3 and n.startswith(w)):
                k += 1
                if k == nth: return x["s"]
    missing.append(f"L{i} '{word}'"); return None

shots = []
for ln in open(SHOTS, encoding="utf8"):
    p = ln.split()
    if len(p) >= 5 and p[0][0].isdigit() and p[-3].startswith("L"):
        shots.append({"s": float(p[0]), "d": float(p[1]), "line": int(p[-3][1:]), "set": p[-2], "id": p[-1]})
shots.sort(key=lambda o: o["s"])
for k, o in enumerate(shots): o["e"] = shots[k + 1]["s"] if k + 1 < len(shots) else D; o["k"] = k
def shot_at(t):
    for o in shots:
        if o["s"] - 1e-6 <= t < o["e"]: return o
    return shots[-1]
def set_end(o):
    """end of the run of consecutive shots on the same set as shot o (one-shots never ring into another place)"""
    k = o["k"]
    while k + 1 < len(shots) and shots[k + 1]["set"] == o["set"]: k += 1
    return shots[k]["e"]
def SH(sid, line=None, k=0):
    c = [o for o in shots if o["id"] == sid and (line is None or o["line"] == line)]
    return c[k] if len(c) > k else None

beds, music, sfx, dropped = [], [], [], []
def _bed(lst, f, a, b, rel, fade=0.3, mode="avg", tag=""):
    a = max(0.0, a); b = min(D, b)
    if b - a < 0.4: return
    fd = dur_of(f); g = round(REF + rel - level(f, mode="avg"), 1)
    seg = max(3.0, fd - 2.5); t = a; n = 0
    while t < b - 0.05:                                     # chain parts of the file (1 s crossfades) instead of looping it
        ln = min(b - t, seg); avail = max(0.0, fd - ln - 1.3)
        ss = round((int(hashlib.md5(f"{f}{a:.2f}{n}".encode()).hexdigest()[:8], 16) % 1000) / 1000 * avail, 2)
        fi = fade if n == 0 else 1.0; fo = fade if t + ln >= b - 0.05 else 1.0
        lst.append({"f": f, "at": round(t, 2), "ss": ss, "len": round(ln + (0 if fo == fade else 1.0), 2), "gain_db": g, "fadein": fi, "fadeout": fo, "tag": tag})
        t += ln; n += 1
def fx(f, t, rel, ids=None, ln=None, ss=0.0, af=None, fadeout=0.25, tag=""):
    """one-shot at time t, only if one of the scene ids `ids` is on screen then; cut (faded) when the picture leaves that set"""
    if t is None: return
    o = shot_at(t + 0.05)
    if ids is not None and o["id"] not in (ids if isinstance(ids, (list, tuple, set)) else [ids]):
        dropped.append(f"{os.path.basename(f)}@{t:.2f} ({tag or ids}: on screen is {o['id']})"); return
    full = dur_of(f) - ss; ln = min(ln or full, full, set_end(o) + 0.2 - t)
    if ln < 0.15: return
    g = round(REF + rel - level(f, ss, ln, "peak"), 1)
    c = {"f": f, "at": round(max(0.0, t), 2), "ss": ss, "len": round(ln, 2), "gain_db": g, "fadein": 0.01, "fadeout": min(fadeout, ln / 2), "tag": tag or (ids if isinstance(ids, str) else "")}
    if af: c["af"] = af
    sfx.append(c)
def at(sid, off, f, rel, line=None, k=0, **kw):
    o = SH(sid, line, k)
    if o is None: dropped.append(f"{os.path.basename(f)} (scene {sid} L{line} not in the shot list)"); return
    fx(f, o["s"] + off, rel, sid, **kw)
def at_len(sid, f, rel, line=None, k=0, off=0.1, **kw):  # a sound that lasts the whole shot (hooves while the horse is on screen)
    o = SH(sid, line, k)
    if o is None: dropped.append(f"{os.path.basename(f)} (scene {sid} L{line} not in the shot list)"); return
    fx(f, o["s"] + off, rel, sid, ln=o["e"] - o["s"] - off + 0.15, **kw)
def atw(line, word, f, rel, ids, off=0.0, nth=1, **kw):
    t = W(line, word, nth); fx(f, None if t is None else t + off, rel, ids, **kw)
P = lambda n: os.path.join(SRC, n)

# ================================================================== AMBIENCE: what the set on screen sounds like
FIRE, FIRE2, CROWD, BIRDS, BIRDS2, WAVES, WIND = P("mx_fire_crackle.mp3"), P("mx_fire_crackle2.mp3"), P("mx_crowd_talk.mp3"), P("mx_birds_morning.mp3"), P("mx_birds_little.mp3"), P("mx_harbor_waves.mp3"), P("gen_wind.wav")
CROWD_IDS = {"hook_kings", "hook_sister", "court", "walkin", "frcourt", "whispers", "francis", "dance", "haquenee", "wedding2", "chateau", "rewards", "p_alone2",
             "henry", "permanent", "counting", "annesno", "matter", "annehelps", "rome", "scandal", "annefalls", "p_rumours", "jury", "jane", "epilogue"}   # halls with a crowd drawn in
DARK_ROOM = {"wake5", "night", "alone", "early", "blanket", "cradles", "sweat", "louisdead", "hisrooms", "sisters", "death"}
DUSK = {"hook_wins", "road", "emptyroad", "riderin", "draughts", "notthere", "ward", "p_ward2", "walksoff", "braggart", "p_secretgf", "nickname", "kind", "tower"}
def amb(o):
    st, i = o["set"], o["id"]
    if st == "room": return [(FIRE, -17 if i in ("p_fireside", "smoke") else -26 if i in DARK_ROOM else -22)]            # the fireplace is part of the room set
    if st in ("hall_en", "hall_fr"): return [(CROWD, -23)] if i in CROWD_IDS else []
    if st == "abbey": return [(CROWD, -27)]                                                                                 # full abbey (wedding, coronation)
    if st == "garden": return [(WIND, -30)] if i == "secretprice" else [(BIRDS2, -28)] if i in DUSK else [(BIRDS, -23)]
    if st == "park": return [(BIRDS2, -28), (WIND, -32)] if i in DUSK else [(BIRDS, -23), (WIND, -34)]
    if st == "manor": return [(BIRDS, -23)]
    if st in ("hever", "rochford"): return [(WIND, -27)] if i in DUSK else [(BIRDS, -25), (WIND, -33)]
    if st == "calais": return [(WIND, -29), (WAVES, -31)] + ([(CROWD, -31)] if i == "calais" else [])
    if st == "tower": return [(WAVES, -25), (WIND, -31)] if i == "tower" else [(CROWD, -25), (WIND, -31)]                  # barge at the water gate / crowd at the scaffold
    if st == "harbor": return [(WAVES, -21)] + ([(CROWD, -29)] if i in ("showoff", "p_fleet", "dover") else [])
    if st == "street": return {"p_shop": [(BIRDS2, -29), (CROWD, -33)], "plague": [(WIND, -27), (CROWD, -33)], "procession": [(CROWD, -29)]}.get(i, [(CROWD, -25)])
    if st == "tiltyard": return [(CROWD, -19)]
    if st == "calais_corridor": return [(FIRE2, -31), (WAVES, -35)]                                                         # wall torch, sea window
    return []                                                                                                               # study, chapel, papal hall, stable, black inserts
lay = [dict(amb(o)) for o in shots]
for k, o in enumerate(shots):                                   # bridge short black inserts between two shots with the same bed
    if o["set"] == "black" and o["d"] <= 3.5 and 0 < k < len(shots) - 1:
        for f, g in lay[k - 1].items():
            if f in lay[k + 1]: lay[k][f] = min(g, lay[k + 1][f])
for f in sorted({f for d in lay for f in d}):
    run = None
    for k, o in enumerate(shots):
        g = lay[k].get(f)
        if run and (g != run[2] or g is None): _bed(beds, f, run[0] - 0.15, run[1] + 0.15, run[2], tag="amb"); run = None
        if g is not None:
            if run is None: run = [o["s"], o["e"], g]
            else: run[1] = o["e"]
    if run: _bed(beds, f, run[0] - 0.15, run[1] + 0.15, run[2], tag="amb")

# ================================================================== MUSIC: gentle score that follows the story (lines are fixed)
def mus(f, a, b, rel=-21, ss=None):
    if b - a > 0.5: _bed(music, os.path.join(MUS, f), a, b, rel, fade=1.5, tag="music")
# score follows the mood line by line (high retention: the music changes with every turn of the story, all 10 cues used)
# emotional arc (user): the audience should feel sorry for Mary almost all the way - melancholy score; only when she is with
# Henry in England and believes she is CHOSEN (L99-108), and with Stafford near the end, does the music turn warm.
M = [(0, "m_sly", -22), (4, "m_confession", -24), (16, "m_settlement", -24), (20, "m_confession", -24), (35, "m_sorrow", -25),
     (41, "m_settlement", -24), (48, "m_confession", -24), (54, "m_sly", -24), (64, "m_sorrow", -25), (76, "m_confession", -24),
     (82, "m_settlement", -24), (89, "m_confession", -24), (99, "m_renaissance", -23), (101, "m_lancelot", -23), (109, "m_confession", -24),
     (116, "m_sorrow", -25), (127, "m_knight", -25), (136, "m_sorrow", -25), (140, "m_confession", -25), (148, "m_sorrow", -26),
     (151, "m_confession", -25), (157, "m_renaissance", -23), (163, "m_lancelot", -23), (170, "m_knight", -25), (173, "m_sorrow", -25),
     (176, "m_renaissance", -23), (182, "m_knight", -25), (191, "m_sorrow", -26), (195, "m_confession", -26), (202, "m_settlement", -24),
     (207, "m_renaissance", -23)]
for k, (ln, f, g) in enumerate(M):
    end = E(M[k + 1][0]) - 0.4 if k + 1 < len(M) else D        # a short breath of silence before the next cue
    mus(f + ".mp3", E(ln) if ln else 0.0, end, g)
# ================================================================== ONE-SHOTS: only what we SEE, on the shot / word that shows it
PG, PEN, POP, STEPS, COINS, COINH, BAG = P("mx_page_turn.mp3"), P("mx_pen_writing.mp3"), P("mx_pop.mp3"), P("mx_steps_stone.mp3"), P("mx_coins_clink.mp3"), P("mx_coins_handling.mp3"), P("mx_coin_bag.mp3")
HOOF, NEIGH, WLAUGH, MLAUGH, CLAUGH, STAMP, SNUFF = P("mx_horse_walk.mp3"), P("mx_horse_neigh.mp3"), P("mx_woman_laugh.mp3"), P("mx_men_laugh.mp3"), P("mx_crowd_laugh.mp3"), P("mx_door_shut.mp3"), P("mx_whoosh_air.mp3")
LP = "lowpass=f=6000"
# hook
at("p_hookson", 0.4, STEPS, -17, ln=1.8, tag="Anne leads the boy away")
at_len("hook_wins", HOOF, -15, tag="Mary on the hackney")
at("hook_wins", 0.3, WLAUGH, -15, ln=2.6, tag="Mary laughing in the saddle")
at("hook_title", 0.02, P("mx_whoosh_cine.mp3"), -16, tag="title card")
# birth, father, ledger
at("birthroom", 0.25, P("px_newborn_cry.mp3"), -11, line=5, ss=5.8, ln=3.4, tag="midwife holds the crying baby")
atw(5, "walks", STEPS, -16, "birthroom", ln=2.0, tag="father walks out")
at("birthroom", 0.2, P("px_baby_cry_short.mp3"), -15, line=6, ln=1.8, tag="close-up on the baby")
at("ledger", 0.3, PEN, -13, ln=2.0, tag="Thomas writes in the ledger")
for sid in ("p_ledger", "promo", "p_loan", "mapNL", "mapFR", "mapparis", "mapHome", "poster", "lands", "dispens", "debtsdoc", "maprome", "mapcalais", "mapessex", "contract", "signed"):
    at(sid, 0.05, PG, -13, tag="document / map slides in")
at("p_scale", 0.6, COINS, -12, line=8, af=LP, tag="gold on the scale")
at("lessons", 0.5, PG, -18, line=10, tag="tutor opens the book")
at("names", 0.6, POP, -20, tag="name tags pop")
at("wedding_parents", 0.2, BELL, -16, tag="parents' wedding")
at("hever", 0.3, P("mx_floor_creak2.mp3"), -13, line=19, k=1, af="asetrate=48000*0.7,aresample=48000", tag="drawbridge comes down")
at("chapel5am", 1.0, P("mx_yawn.mp3"), -15, ln=2.5, tag="Mary yawns in the cold chapel")
at("runs", 0.4, STEPS, -19, ln=2.0, tag="servants scurry")
at("p_inspect", 0.3, STEPS, -19, line=22, ln=1.8, tag="mother walks the line")
atw(24, "loot", P("mx_lute_strum.mp3"), -14, "p_stations", off=0.05, ln=1.4, tag="the lute station")
at("lessons", 0.2, P("mx_lute_pluck.mp3"), -12, line=28, ln=2.0, tag="Mary plucks the upside-down lute")
at("lessons", 0.3, P("mx_lute_pluck.mp3"), -11, line=29, ln=1.6, af="asetrate=48000*0.8,aresample=48000", tag="...and it sounds worse")
atw(31, "whispering", POP, -18, "night", off=0.2, tag="husbands bubble")
at("night", 0.3, POP, -18, line=32, tag="duke bubble")
atw(32, "you", POP, -18, "night", off=0.2, tag="laughing-man bubble")
# Hever, Anne leaves, France
at_len("riderin", HOOF, -13, af="asetrate=48000*1.25,aresample=48000", tag="Thomas trots in")
at("riderin", 1.2, NEIGH, -19, tag="his horse")
at("anneleaves", 0.8, PG, -17, line=34, tag="he hands Anne the letter")
at("anneout", 0.2, STEPS, -18, ln=2.2, tag="trunk dragged out")
at("useyou", 0.5, PG, -17, tag="Thomas holds the letter")
atw(44, "yawn", P("mx_yawn.mp3"), -17, "frcourt", ln=2.0, tag="never, ever yawn")
at("wedding", 0.15, BELL, -14, line=45, tag="the royal wedding")
at("fine", 0.3, COINS, -11, af=LP, tag="the fine: a fortune in coins")
at("fine", 0.7, COINH, -15, af=LP, tag="coins")
at("bignose", 0.4, WLAUGH, -17, ln=2.0, tag="giggles behind his back")
at("secretprice", 0.8, BAG, -14, tag="a purse for a secret")
at("annearrives", 0.3, STEPS, -18, ln=2.0, tag="Anne steps off the boat")
at("invite", 0.6, PG, -17, tag="a page hands her the note")
at("p_secretgf", 0.3, WLAUGH, -19, ln=1.8, tag="stolen moment")
at("braggart", 0.5, MLAUGH, -16, ln=2.2, tag="Francis brags")
atw(70, "laugh", MLAUGH, -14, "haquenee", ln=2.4, tag="he laughs and shouts")
at("haquenee", 0.1, CLAUGH, -12, line=72, ln=3.0, tag="everyone laughs")
at("haquenee", 0.3, MLAUGH, -15, line=72, ln=3.0, tag="everyone laughs")
at("nickname", 0.4, WLAUGH, -20, ln=1.6, tag="whispers and giggles")
# England, Carey, the King
at("home", 0.5, PG, -17, tag="ledger: MARY - FIX?")
at("fastdad", 0.3, PEN, -14, ln=1.8, tag="ledger: MARY -> CAREY")
at("careywed", 0.15, BELL, -16, tag="Mary marries Carey")
at("gift", 0.4, COINS, -10, af=LP, tag="6s 8d")
atw(92, "attacks", CLAUGH, -16, "chateau", ln=2.0, tag="the King pelts the castle")
at("chase", 0.4, WLAUGH, -19, ln=1.6, tag="he chases her")
at("rewards", 0.3, STEPS, -19, line=94, ln=1.6, tag="Carey steps aside")
atw(95, "money", COINS, -14, "lands", af=LP, tag="MONEY ticks off")
at("treasurer", 0.5, BAG, -13, tag="the King's money man")
for n in (1, 2, 3): atw(99, "no", STAMP, -14, "contract", nth=n, off=0.1, ln=0.4, tag="NONE stamped")
at("men", 0.9, BAG, -15, tag="purses and a coin for the men")
at("candle", 2.7, SNUFF, -17, ln=0.9, af="lowpass=f=1500", tag="the candle goes out")
atw(103, "songs", P("mx_lute_strum.mp3"), -13, "henry", ln=1.4, tag="Henry strums the lute")
at_len("joust", HOOF, -11, af="asetrate=48000*1.5,aresample=48000", tag="the joust charge")
at("joust", 0.6, NEIGH, -18, tag="the charger")
at("hlaugh", 0.1, MLAUGH, -12, ln=2.2, tag="he laughs with his whole body")
at_len("ride", HOOF, -15, tag="riding in the deer park")
atw(107, "win", WLAUGH, -16, "cards", ln=2.0, tag="he lets her win")
atw(110, "stay", P("mx_door_creak_close.mp3"), -16, "knows", off=0.8, tag="the doors shut")
at("walksoff", 0.3, STEPS, -20, ln=2.0, tag="he strolls off")
at("annesno", 0.1, P("mx_door_open.mp3"), -16, line=120, tag="Anne sweeps in through the doors")
at("annesno", 0.5, STEPS, -18, line=120, ln=1.8, tag="her steps")
at("gifts", 0.3, PG, -17, tag="letters sent")
atw(123, "back", STEPS, -18, "deergift", ln=2.0, tag="the gift parade marches out")
at("mad", 0.3, SNUFF, -17, line=126, ln=1.2, tag="papers fly")
at("bible", 0.4, PG, -15, line=131, tag="the Bible")
at("triangle", 1.1, STAMP, -12, line=133, ln=0.4, tag="the stamp")
at("p_tiptoe", 0.8, PG, -17, tag="sealed letter to the cardinal")
at("pope", 0.5, PG, -15, tag="the Pope reads")
at("p_official", 0.55, STAMP, -14, ln=0.4, tag="OFFICIAL seal")
# sweat, widow, Anne
at("merry", 0.2, MLAUGH, -18, ln=1.8, tag="merry at lunch")
at("nolookup", 0.2, PEN, -14, line=140, ln=2.4, tag="he keeps writing")
at("pension", 0.4, COINS, -10, af=LP, tag="100 pounds a year")
at("pension", 0.8, COINH, -14, af=LP, tag="coins")
at("coronation", 0.1, BELL, -12, line=152, tag="Anne crowned")
at("coronation", 1.8, BELL, -17, line=152, ss=0.0, tag="second bell")
at("procession", 1.0, P("mx_yawn.mp3"), -17, ln=2.0, tag="one Londoner yawns")
at("elizabethborn", 0.4, P("px_baby_cry_short.mp3"), -17, ln=2.0, tag="baby Elizabeth")
at("p_cancel", 1.6, STAMP, -14, ln=0.4, tag="CANCELLED stamp")
at("p_purse", 0.4, BAG, -16, tag="a little purse")
# Calais, Stafford
at_len("garrison", STEPS, -16, tag="soldiers drilling")
at("p_corr", 0.2, STEPS, -18, line=159, ln=1.9, tag="Stafford walks past the door")
at_len("draughts", WIND, -12, tag="wind through Hever's windows")
at("scandal2", 0.2, P("mx_gasp_female.mp3"), -14, tag="SCANDAL gasp")
at("scandal2", 0.7, WLAUGH, -19, ln=1.6, tag="courtiers giggle")
at("scandal", 0.6, P("mx_door_slam.mp3"), -12, line=171, k=1, tag="the doors slam behind her")
at("georgelaughs", 0.1, MLAUGH, -12, ln=2.0, tag="George laughs")
at("letter", 0.4, PEN, -14, line=173, ln=2.5, tag="Mary writes to Cromwell")
at("letter", 0.3, PEN, -16, line=174, ln=1.8, tag="Mary writes")
at("cromwell", 0.3, PG, -15, tag="Cromwell reads")
at("p_handletter", 0.2, PEN, -12, ln=2.0, tag="her words appear in ink")
at("stable", 0.5, NEIGH, -14, line=176, tag="the hired horse")
at("stable", 0.9, BAG, -14, line=176, tag="Stafford pays the stable boy")
at("stable", 0.2, HOOF, -21, line=176, ln=2.5, tag="horses shuffle in the stalls")
at_len("road", HOOF, -15, line=180, tag="riding home")
at("road", 0.3, WLAUGH, -12, line=180, ln=2.6, tag="she laughs so hard")
at_len("road", HOOF, -17, line=181, tag="holding the reins")
at_len("messenger", HOOF, -12, af="asetrate=48000*1.5,aresample=48000", tag="the messenger gallops")
at("messenger", 0.8, NEIGH, -18, tag="messenger's horse")
at("news", 0.4, PG, -15, tag="she reads the letter")
# the fall
at("arrest", 0.4, P("mx_gasp_female2.mp3"), -12, tag="Anne arrested")
at("arrest", 0.1, STEPS, -18, ln=1.0, tag="the guards step in")
at("signed", 0.4, PEN, -12, ln=1.4, tag="signatures scribbled")
at("nobodywrites", 0.3, PEN, -16, ln=2.0, tag="Mary writes to court")
at("scaffold", 0.6, P("mx_raven.mp3"), -12, line=191, tag="ravens lift off")
at("scaffold", 0.5, P("mx_raven.mp3"), -12, line=194, tag="ravens")
at("janewed", 0.15, BELL, -16, tag="the King marries Jane")
at("p_dadend", 0.3, PEN, -16, ln=1.8, tag="ledger closes")
at("rochford", 0.1, P("mx_chickens.mp3"), -10, line=199, tag="chickens scatter")
for ln, f, g in [(46, "px_sting_dramatic", -16), (68, "px_sting_suspense", -18), (127, "px_sting_suspense", -18), (131, "px_sting_dramatic", -17),
                 (185, "px_sting_dramatic", -15), (191, "px_sting_dramatic", -16), (200, "px_sting_suspense", -19)]:
    fx(P(f + ".mp3"), S(ln) - 0.05, g, None, tag="sting L%d" % ln)
at("p_candle2", 2.1, SNUFF, -18, ln=0.9, af="lowpass=f=1500", tag="the candle goes out")
# epilogue
at("bess", 0.15, BELL, -14, tag="Queen Elizabeth I")
at_len("hunsdon", HOOF, -14, tag="Hunsdon leads riders")
at("players", 0.5, CLAUGH, -14, ln=2.5, tag="the actors' audience")
at("shakes", 0.3, PEN, -14, ln=2.0, tag="Shakespeare writes")
at("coronation", 0.15, BELL, -18, line=210, tag="the crown went to Anne")

# ================================================================== AUTO-FOLEY: every on-screen action gets its sound (denser, still only what we SEE)
# rows from studio/scripts/beatacts.tsx (4th arg). Hand-placed cues above win: an auto cue is skipped within 0.8 s of one,
# autos keep 0.6 s apart and at most 3 per shot, and every auto sits a few dB under the hand-placed level.
ACTS = sys.argv[4] if len(sys.argv) > 4 else None
OUTDOOR = {"garden", "park", "hever", "rochford", "street", "harbor", "tiltyard", "calais", "manor", "tower"}
CHIME, GASP = P("mx_chime.mp3"), P("mx_gasp_female.mp3")
auto_n, auto_skip = 0, 0
if ACTS:
    hand = sorted(c["at"] for c in sfx); placed, per_shot = [], {}
    def near(lst, t, d): return any(abs(x - t) < d for x in lst)
    for r in json.load(open(ACTS, encoding="utf8")):
        d, t, st, g = r["do"], r["t"], r["set"], r["gown"]
        if st == "black": continue
        out = st in OUTDOOR; soft = "lowpass=f=2600" if out else None
        m = None
        if d == "walk": m = (STEPS, -21 - (3 if out else 0), min(r.get("walk") or 2.0, 2.4) , soft)
        elif d == "stomp": m = (STEPS, -16, 0.8, "asetrate=48000*0.8,aresample=48000")
        elif d in ("curtsy", "bow", "kneel", "hug", "sit"): m = (RUSTLE, -25, None, None)
        elif d == "laugh": m = (WLAUGH if g else MLAUGH, -19, 2.0, None)
        elif d == "giggle": m = (WLAUGH if g else MLAUGH, -22, 1.4, None)
        elif d == "cheeks" and g: m = (GASP, -19, None, None)
        elif d == "sparkle": m = (CHIME, -24, None, None)
        elif d == "heart": m = (POP, -22, None, None)
        elif d in ("give", "present", "read", "hold") and r.get("prop") in ("letter", "book"): m = (PG, -20, None, None)
        elif d in ("give", "present", "hold") and r.get("prop") in ("coin", "purse"): m = (BAG, -18, None, LP)
        elif d == "purse": m = (BAG, -18, None, LP)
        elif d == "write": m = (PEN, -18, 1.8, None)
        elif d == "lute": m = (P("mx_lute_strum.mp3"), -16, 1.6, None)
        elif d == "yawn": m = (P("mx_yawn.mp3"), -19, 2.0, None)
        elif d == "drag": m = (P("mx_floor_creak2.mp3"), -19, 1.6, None)
        if not m: continue
        o = shot_at(t + 0.05)
        if o["id"] != r["id"] or near(hand, t, 0.8) or near(placed, t, 0.6) or per_shot.get(o["k"], 0) >= 3: auto_skip += 1; continue
        n0 = len(sfx); kw = {"ln": m[2]} if m[2] else {}
        if m[3]: kw["af"] = m[3]
        fx(m[0], t + 0.05, m[1], r["id"], tag=f"auto {d} {r['actor']}", **kw)
        if len(sfx) > n0: placed.append(t); per_shot[o["k"]] = per_shot.get(o["k"], 0) + 1; auto_n += 1

sfx.sort(key=lambda c: c["at"]); beds.sort(key=lambda c: c["at"]); music.sort(key=lambda c: c["at"])
json.dump({"vo": VO, "dur": D, "ref_speech_dbfs": round(REF, 1), "shots": len(shots), "beds": beds, "music": music, "sfx": sfx,
           "dropped": dropped, "missing_words": missing}, open(OUT, "w", encoding="utf8"), indent=1)
from collections import Counter
print(f"auto-foley {auto_n} added, {auto_skip} skipped")
print(f"shots {len(shots)} | ambience parts {len(beds)} | music parts {len(music)} | one-shots {len(sfx)} | duration {D:.1f}s | VO speech ref {REF:.1f} dBFS")
print("ambience by file:", dict(Counter(os.path.basename(c['f']) for c in beds)))
print("one-shots by file:", dict(Counter(os.path.basename(c['f']) for c in sfx)))
if dropped: print("DROPPED (scene not on screen):", *dropped, sep="\n  ")
if missing: print("MISSING WORDS:", ", ".join(missing))
