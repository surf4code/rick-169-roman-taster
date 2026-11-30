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
# music: gentle lute for the light half, the second lute (more wistful) from Anne's rise; dips out for the execution
bed("px_lute.mp3", 0.0, E(117), -17, ss=2.0, fade=1.5, loop=8)
bed("px_lute2.mp3", E(117), S(189), -18, fade=1.5, loop=8)
bed("px_lute2.mp3", E(191), D, -18, ss=20, fade=2.0, loop=8)
# room tone: fire in the chamber scenes
for a, b in [(S(0, .55), E(8)), (E(10), E(15)), (E(20), E(37)), (E(71), E(72)), (E(77), E(78)), (E(112), E(114)), (E(132), E(138)), (E(141), E(147)),
             (E(150), E(151)), (E(152), E(154)), (E(169), E(172)), (E(186), E(187)), (E(196), E(198)), (E(206), D)]:
    bed("mx_fire_crackle.mp3", a, b, -4, loop=6)
# outdoors
for a, b in [(0.0, S(0, .55)), (E(15), E(16)), (E(103), E(105)), (E(172), E(178)), (E(178), E(179)), (E(194), E(196))]:
    bed("mx_birds_morning.mp3", a, b, 2, ss=3.0)
bed("mx_harbor_waves.mp3", E(154), E(164), -8)
# court chatter in the great halls / abbey (very low)
for a, b in [(E(8), E(10)), (E(37), E(41)), (E(52), E(56)), (E(66), E(70)), (E(78), E(85)), (E(85), E(90)), (E(99), E(103)), (E(114), E(116)), (E(148), E(150)), (E(166), E(169))]:
    bed("mx_crowd_talk.mp3", a, b, -16, ss=5.0)
# one-shots: only what we SEE happen
fx("mx_whoosh_air.mp3", 0.0, -10)
fx("mx_whoosh_cine.mp3", S(0, .55) - 0.5, -12)
fx("px_newborn_cry.mp3", S(1), 5, ss=5.8, len=min(4.3, S(1, .5) - S(1) + 0.2), fadeout=0.3)   # midwife holds the crying baby
fx("mx_coin_bag.mp3", S(4) + 0.1, -5, af="asetrate=48000*0.84,aresample=48000,lowpass=f=5000")      # INVESTMENT price tag drops in
fx("px_baby_cry_short.mp3", S(5) + 0.4, -11, len=2.2, fadeout=0.5)                                    # baby Anne cries
fx("mx_men_laugh.mp3", S(68), -8, len=3.5, fadeout=0.8)                                              # the court laughs at "ma haquenee"
fx("mx_coins_clink.mp3", S(83, .6), -3, af="lowpass=f=6000")                                          # 6s 8d wedding gift
fx("mx_coins_handling.mp3", S(91) + 0.3, -5, af="lowpass=f=6000")                                    # land, money, offices
fx("mx_horse_neigh.mp3", S(172) + 0.3, -9)                                                           # the hired horse
fx("mx_woman_laugh.mp3", S(176), -10, len=3.0, fadeout=0.8)                                          # Mary laughs on the horse
fx("mx_raven.mp3", S(181) + 0.8, -8)                                                                 # ravens of the Tower
fx("mx_chickens.mp3", S(195) + 0.3, -8)                                                              # Rochford chickens
json.dump({"vo": "vo_full.wav", "dur": round(D, 2), "vo_gain_db": 3, "fx_gain_db": -8.5, "bed_gain_db": -5, "beds": beds, "sfx": sfx}, open(sys.argv[2], "w"), indent=1)
print(f"beds {len(beds)}, one-shots {len(sfx)}, duration {D:.1f}s")
