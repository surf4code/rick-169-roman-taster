"""Build the King's Mistress full SFX/music cue sheet from the whisper timeline (every cue tied to a script line).
Usage: python tools/km_cues.py studio/public/km/timeline.json projects/kings_mistress/audio/full/cues_full.json"""
import json, sys
tl = json.load(open(sys.argv[1])); L = tl["lines"]; D = tl["duration"] + 0.5
S = lambda i, f=0.0: L[i]["s"] + f * (L[i]["e"] - L[i]["s"])   # time at fraction f of line i
E = lambda i: L[i]["s"] if i < len(L) else D                   # start of line i (end of range)
src = "../../sfx_src/"
beds, sfx = [], []
def bed(f, a, b, gain, ss=0.0, fade=0.4, loop=0):
    if b - a > 0.3: beds.append({"f": src + f, "at": round(a, 2), "ss": ss, "len": round(b - a, 2), "gain_db": gain, "fadein": fade, "fadeout": fade, **({"loop": loop} if loop else {})})
def fx(f, at, gain, **k): sfx.append({"f": src + f, "at": round(at, 2), "gain_db": gain, **k})
# music score: changes with the story (Pixabay, Tudor-appropriate; picked and rated with Gemini)
M = "../music/"
def mus(f, a, b, gain=-16, ss=0.0): bed(M + f, a, b, gain, ss=ss, fade=1.2, loop=6)
mus("m_sly.mp3", 0.0, E(4), -14)                    # cold open: intrigue
mus("m_playful.mp3", E(4), E(41))                    # childhood: playful recorder + lute
mus("m_sly.mp3", E(41), E(70), ss=30)                # France: court intrigue
mus("m_funny.mp3", E(70), E(76))                     # ma haquenee: comic
mus("m_quartet.mp3", E(76), E(103))                  # English court, the wedding, Chateau Vert
mus("m_renaissance.mp3", E(103), E(121))             # Henry, warm
mus("m_sly.mp3", E(121), E(136), ss=60)              # Anne + the Great Matter
mus("m_knight.mp3", E(136), E(149), -17)             # the sweat, widowhood
mus("m_quartet.mp3", E(149), E(156), ss=40)          # Queen Anne
mus("m_renaissance.mp3", E(156), E(176), ss=5)       # William Stafford: love
mus("m_funny.mp3", E(176), E(182), ss=40)            # the hackney
mus("m_knight.mp3", E(182), S(193), -17, ss=60)      # the fall
mus("m_knight.mp3", E(195), E(202), -18, ss=120)     # quiet end
mus("m_renaissance.mp3", E(202), D, -15, ss=20)      # epilogue
# room tone: fire in the chamber scenes
for a, b in [(S(4, .55), E(12)), (E(14), E(19)), (E(24), E(41)), (E(75), E(76)), (E(81), E(82)), (E(116), E(118)), (E(136), E(142)), (E(145), E(151)),
             (E(154), E(155)), (E(156), E(158)), (E(173), E(176)), (E(190), E(191)), (E(200), E(202)), (E(210), D)]:
    bed("mx_fire_crackle.mp3", a, b, 3, loop=6)
# outdoors
for a, b in [(0.0, S(4, .55)), (E(19), E(20)), (E(107), E(109)), (E(176), E(182)), (E(182), E(183)), (E(198), E(200))]:
    bed("mx_birds_morning.mp3", a, b, 2, ss=3.0)
bed("mx_harbor_waves.mp3", E(158), E(168), -8)
# court chatter in the great halls / abbey (very low)
for a, b in [(E(12), E(14)), (E(41), E(45)), (E(56), E(60)), (E(70), E(74)), (E(82), E(89)), (E(89), E(94)), (E(103), E(107)), (E(118), E(120)), (E(152), E(154)), (E(170), E(173))]:
    bed("mx_crowd_talk.mp3", a, b, -16, ss=5.0)
# one-shots: only what we SEE happen
fx("mx_whoosh_air.mp3", 0.0, -10)
fx("mx_whoosh_cine.mp3", S(4, .55) - 0.5, -12)
fx("px_newborn_cry.mp3", S(5), 5, ss=5.8, len=min(4.3, S(5, .5) - S(5) + 0.2), fadeout=0.3)   # midwife holds the crying baby
fx("mx_coin_bag.mp3", S(8) + 0.1, -5, af="asetrate=48000*0.84,aresample=48000,lowpass=f=5000")      # INVESTMENT price tag drops in
fx("px_baby_cry_short.mp3", S(9) + 0.4, -11, len=2.2, fadeout=0.5)                                    # baby Anne cries
fx("mx_men_laugh.mp3", S(72), -8, len=3.5, fadeout=0.8)                                              # the court laughs at "ma haquenee"
fx("mx_coins_clink.mp3", S(87, .6), -3, af="lowpass=f=6000")                                          # 6s 8d wedding gift
fx("mx_coins_handling.mp3", S(95) + 0.3, -5, af="lowpass=f=6000")                                    # land, money, offices
fx("mx_horse_neigh.mp3", S(176) + 0.3, -9)                                                           # the hired horse
fx("mx_woman_laugh.mp3", S(180), -10, len=3.0, fadeout=0.8)                                          # Mary laughs on the horse
fx("mx_raven.mp3", S(185) + 0.8, -8)                                                                 # ravens of the Tower
fx("mx_chickens.mp3", S(199) + 0.3, -8)                                                              # Rochford chickens
# more one-shots for what we SEE (from the review): walk-outs, doors, the lute, the yawn, the chapel, the trunk
fx("mx_floor_creak2.mp3", S(5, .55), -6)                                                            # father turns to leave
fx("mx_steps_stone.mp3", S(5, .6), -10, len=2.2, fadeout=0.5)
fx("mx_yawn.mp3", S(20) + 1.6, -8, len=2.5, fadeout=0.4)                                             # George yawns in the chapel
fx("mx_lute_strum.mp3", S(24, .65) + 0.2, -10, len=1.6, fadeout=0.5)                                # "The lute." cut: Mary strums
fx("mx_lute_pluck.mp3", S(28) + 0.2, -6, len=2.0, fadeout=0.4)                                      # "holding the lute upside down"
fx("mx_lute_pluck.mp3", S(29) + 0.3, -4, len=1.6, fadeout=0.3, af="asetrate=48000*0.8,aresample=48000")   # it sounds worse
fx("mx_steps_stone.mp3", S(38) + 0.2, -9, len=3.2, fadeout=0.6)                                     # Anne leaves with her trunk
fx("mx_door_open.mp3", S(38) + 2.6, -9)
fx("mx_door_slam.mp3", S(38) + 3.6, -12)
fx("mx_chime.mp3", S(0) + 0.2, -14)                                                                 # hook title beats
fx("mx_whoosh_cine.mp3", S(3) - 0.2, -10)
# --- extra one-shots for things we SEE (review pass 22) ---
def W(i, word, after=0.0):
    w = word.lower()
    for ln in (L[i], L[i + 1] if i + 1 < len(L) else L[i]):
        for x in ln.get("words", []):
            n = "".join(ch for ch in x["w"].lower() if ch.isalnum())
            if x["s"] >= after and (n == w or (len(w) > 3 and n.startswith(w))): return x["s"]
    return L[i]["s"]
fx("mx_chime.mp3", S(15) - 0.12 + 2.85, -10)                                                        # dad winks at the wedding
fx("mx_floor_creak2.mp3", 93.95, -5, af="asetrate=48000*0.7,aresample=48000")                         # the drawbridge lowers (heavy wood)
fx("mx_pop.mp3", W(31, "whispering") + 0.2, -14)                                                     # husbands bubble
fx("mx_pop.mp3", S(32) + 0.2, -14)                                                                   # duke bubble
fx("mx_pop.mp3", W(32, "you", L[32]["s"] + 0.6) + 0.2, -14)                                          # laughing-man bubble
fx("mx_page_turn.mp3", S(135) + 0.3, -9)                                                             # the letter to the Pope
fx("mx_pen_writing.mp3", S(173) + 0.4, -10, len=4.0, fadeout=0.6)                                    # Mary writes to Cromwell
fx("mx_page_turn.mp3", S(175) + 0.1, -9)                                                             # her letter on screen
bed("mx_horse_walk.mp3", S(176) + 0.5, E(182), -12, loop=6)                                          # the hackney walking
json.dump({"vo": "vo_full.wav", "dur": round(D, 2), "vo_gain_db": 3, "fx_gain_db": -6, "bed_gain_db": -3, "beds": beds, "sfx": sfx}, open(sys.argv[2], "w"), indent=1)
print(f"beds {len(beds)}, one-shots {len(sfx)}, duration {D:.1f}s")
