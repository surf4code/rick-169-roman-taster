import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { SceneReel, DprCtx, Scene } from "./engine";
import { ZERO_A02 } from "./zero_arc02";
import { ZERO_A03 } from "./zero_arc03";
import { ZERO_A04 } from "./zero_arc04";
import { ZERO_A05 } from "./zero_arc05";
import { ZERO_A06 } from "./zero_arc06";
import { ZERO_A12 } from "./zero_arc12";
import { ZERO_A13 } from "./zero_arc13";
import { ZERO_A14 } from "./zero_arc14";
import { ZERO_A15 } from "./zero_arc15";
import { ZERO_A16 } from "./zero_arc16";
import { ZERO_A17 } from "./zero_arc17";
import { ZERO_A18 } from "./zero_arc18";
import { ZERO_A19 } from "./zero_arc19";

/** ZERO arcs 2..19: one composition per arc (times relative to the arc start), same engine + rules as ZERO-60 (arc 1).
 *  Audio lives in the composition: the arc's slice of the v8_2 voice, its auto foley layer (scripts/zero_auto_sfx.py),
 *  Pixabay BGM beds pre-levelled to -29 LUFS (public/zero/bgm, licence in ZERO/audio/bgm/pixabay/LICENSE_NOTE.md) and
 *  Pixabay SFX for what is on screen. Music cuts out on the scripted silence beats. */
import { Cue, C, crowdLaugh } from "./zero_audio";
import { AG_ARCS } from "./zero_arcs_ag";
const SRC = (arc: number, f: string) => f === "vo" ? `zero/a${String(arc).padStart(2, "0")}/vo.m4a` : f === "auto" ? `zero/a${String(arc).padStart(2, "0")}/auto.m4a`
  : f.startsWith("bgm:") ? `zero/bgm/${f.slice(4)}.m4a` : `zero/sfx/${f}.m4a`;

const Track: React.FC<{ arc: number; c: Cue }> = ({ arc, c }) => {
  const { fps } = useVideoConfig();
  const n = Math.max(1, Math.round((c.e - c.s) * fps)), d = c.e - c.s;
  const vol = (fr: number) => { const t = fr / fps; let k = 1; if (c.fin) k *= Math.min(1, t / c.fin); if (c.fout) k *= Math.min(1, Math.max(0, (d - t) / c.fout)); return c.v * k; };
  return <Sequence from={Math.round(c.s * fps)} durationInFrames={n} layout="none">
    <Audio src={staticFile(SRC(arc, c.f))} volume={vol} startFrom={Math.round((c.from ?? 0) * fps)} playbackRate={c.rate ?? 1} loop={c.loop} />
  </Sequence>;
};

const A02: Cue[] = [
  C("vo", 0, 63.25, 1), C("auto", 0, 63.25, 1),
  // music: tension under the crew -> quirky for Tobin + Squeak -> choir for Lyra's 50 -> tension for Akira, cut dead on both "nothing"s -> tension under the laughter
  C("bgm:tension_suspense", 0, 11.0, 0.9, { from: 40, fin: 0.2, fout: 0.9 }), C("bgm:quirky_spooky_atmosphere", 10.5, 24.9, 0.85, { from: 4, fin: 0.6, fout: 0.8 }),
  C("bgm:choir_temple_dark_side", 24.4, 36.0, 1.05, { from: 18, fin: 0.8, fout: 0.8 }),
  C("bgm:tension_suspense", 35.6, 44.42, 0.8, { from: 70, fin: 0.6, fout: 0.06 }), C("bgm:tension_suspense", 45.3, 46.72, 0.8, { from: 80, fin: 0.1, fout: 0.06 }),
  C("bgm:tension_suspense", 47.75, 62.0, 0.95, { from: 120, fin: 0.5, fout: 0.05 }),
  // sound of what we see
  C("cheer", 0, 3.4, 0.32, { fout: 0.6 }), C("crowd", 2.6, 24.5, 0.12, { fin: 0.6, fout: 0.6 }), C("footstep", 10.9, 14.2, 0.22, { fout: 0.3 }),
  C("swing", 14.45, 15.0, 0.55), C("thud", 15.8, 17.0, 0.5), C("bones", 16.9, 18.7, 0.18, { fin: 0.2, fout: 0.3 }), C("squeak", 17.5, 18.4, 0.32, { fout: 0.2 }), C("squeak", 19.2, 19.9, 0.28, { from: 3, fout: 0.2 }),
  C("squeak", 21.3, 21.9, 0.22, { from: 6, fout: 0.2 }), C("footstep", 24.4, 26.7, 0.2, { fout: 0.3 }),
  C("frost", 27.9, 30.0, 0.3), C("swing", 28.2, 28.7, 0.55), C("bones", 28.95, 34.0, 0.42, { fout: 0.8 }), C("bones", 29.8, 33.5, 0.3, { from: 1.5, fout: 0.6 }),
  C("footstep", 33.9, 35.2, 0.35, { from: 2, fout: 0.3 }), C("footstep", 35.7, 37.6, 0.18, { fout: 0.3 }), C("frost", 37.5, 40.3, 0.42, { fin: 0.3, fout: 0.4 }), C("frost", 39.0, 41.0, 0.3, { fout: 0.4 }),
  C("swing", 43.95, 44.4, 0.5), C("swing", 46.0, 46.5, 0.5), C("laugh", 51.5, 53.6, 0.42),
  ...crowdLaugh(52.6, 61.9, 0.5), C("crowd", 52.6, 61.9, 0.2, { fin: 0.4, fout: 0.3 }), C("cheer", 60.8, 62.0, 0.25, { fout: 0.3 }),
  C("boom", 62.0, 63.25, 0.7),
];

const A03: Cue[] = [
  C("vo", 0, 58.99, 1), C("auto", 0, 58.99, 1),
  // tension carries the walk out -> the whip into "nobody sees": the dark choir, low -> Osric's saying under it -> a quirky stab on Garrick ->
  // outside: the warm, sad theme for Mara and Rowan, all the way home
  C("bgm:tension_suspense", 0, 3.25, 0.9, { from: 134, fout: 0.25 }), C("bgm:choir_temple_dark_side", 3.1, 37.7, 0.75, { from: 40, fin: 0.4, fout: 0.5 }),
  C("bgm:quirky_spooky_atmosphere", 37.6, 40.1, 0.8, { from: 30, fin: 0.05, fout: 0.5 }), C("bgm:sad_tragic_grief", 39.8, 58.99, 0.95, { from: 8, fin: 1.4, fout: 1.5 }),
  ...crowdLaugh(0, 3.3, 0.42), C("whoosh", 2.95, 4.2, 0.35),
  C("bones", 6.0, 10.0, 0.42, { fout: 0.2 }), C("bones", 7.2, 10.1, 0.3, { from: 1.2, fout: 0.15 }), C("frost", 11.2, 13.0, 0.25, { fout: 0.6 }), C("drip", 12.95, 13.4, 0.5),
  ...crowdLaugh(14.1, 16.2, 0.2), C("footstep", 23.4, 25.7, 0.22, { fout: 0.3 }),
  C("crowd", 25.0, 37.6, 0.16, { fin: 0.6, fout: 0.6 }), C("footstep", 29.4, 33.0, 0.25, { fout: 0.5 }), C("laugh", 37.8, 39.9, 0.4), C("laugh", 38.2, 40.0, 0.3, { rate: 1.12 }),
  C("town", 39.9, 58.99, 0.13, { fin: 0.8, fout: 1.5 }), C("footstep", 40.0, 44.5, 0.2, { fout: 0.5 }),
  C("drip", 41.3, 41.8, 0.18), C("drip", 44.9, 45.4, 0.14), C("drip", 47.6, 48.1, 0.16), C("drip", 53.4, 53.9, 0.12), C("footstep", 55.9, 58.99, 0.2, { fin: 0.3, fout: 0.8 }),
];

const A04: Cue[] = [
  C("vo", 0, 62.69, 1), C("auto", 0, 62.69, 1),
  // near silence (wind, a clock) -> the bells -> "Breach": boom + tension ostinato -> the family theme warm under the handoff, the door kills it ->
  // the vigil: grief, low, the clock -> dawn swell -> SILENCE from the lantern going out -> rain + grief at the funeral, out under Garrick, a stab on "zero"
  C("wind", 0, 5.2, 0.22, { fin: 0.3, fout: 0.4 }), C("tick", 0, 3.0, 0.16, { fout: 0.3 }),
  C("bell", 3.24, 3.5, 0.55, { fout: 0.08 }), C("bell", 3.5, 3.76, 0.55, { fout: 0.08 }), C("bell", 3.76, 4.1, 0.55, { fout: 0.1 }), C("bell", 4.14, 7.2, 0.6, { fout: 1.8 }),
  C("boom", 5.2, 8.0, 0.5, { fout: 1.0 }), C("crack", 5.3, 7.4, 0.32, { fout: 0.8 }), C("fire", 5.3, 12.4, 0.28, { fin: 0.3, fout: 0.8 }),
  C("bgm:tension_suspense", 5.3, 14.5, 0.95, { from: 150, fin: 0.1, fout: 0.8 }), C("hollow", 8.6, 12.4, 0.4, { fin: 0.3, fout: 0.4 }), C("crowd", 11.25, 12.5, 0.25, { rate: 0.7, fout: 0.4 }),
  C("bell", 12.4, 14.6, 0.14, { from: 2, fout: 0.8 }),
  C("bgm:sad_tragic_grief", 14.3, 26.25, 0.8, { from: 2, fin: 1.2, fout: 0.06 }), C("creak", 15.9, 16.6, 0.4), C("footstep", 16.4, 17.3, 0.18), C("footstep", 19.6, 20.6, 0.16),
  C("footstep", 25.4, 26.3, 0.2), C("door", 26.6, 28.6, 0.5, { from: 0.3, fout: 0.6 }), C("bell", 27.0, 36.6, 0.06, { from: 6, fin: 0.3, fout: 0.8 }),
  C("tick", 27.7, 36.6, 0.14, { fin: 0.4, fout: 0.6 }), C("bgm:sad_tragic_grief", 28.0, 41.7, 0.55, { from: 40, fin: 1.5, fout: 1.0 }),
  C("wind", 38.7, 44.3, 0.14, { fin: 0.6, fout: 0.06 }),
  // silence beat: everything gone 44.34 -> 46.26 (only the voice)
  C("drip", 44.25, 44.7, 0.3),
  C("rain", 46.26, 62.69, 0.45, { fin: 0.4, fout: 0.3 }), C("bgm:sad_tragic_grief", 46.4, 59.3, 0.55, { from: 70, fin: 1.6, fout: 0.8 }),
  C("footstep", 56.9, 58.2, 0.16, { rate: 0.8 }), C("boom", 62.1, 62.69, 0.5),
];

const A05: Cue[] = [
  C("vo", 0, 68.75, 1), C("auto", 0, 68.75, 1),
  // rain all through the funeral + the steps; a tension hit for the fight; music drops to rain only on the steps; grief comes in with Grandpa's
  // lantern; dusk: the choir, wide and old; grief again, low, for the rule
  C("rain", 0, 31.2, 0.42, { fout: 0.6 }), C("bgm:tension_suspense", 0, 9.6, 0.85, { from: 200, fout: 0.5 }),
  C("thud", 0.58, 1.6, 0.55), C("thud", 7.6, 8.6, 0.45), C("crowd", 0.6, 4.0, 0.16, { rate: 1.2, fout: 0.8 }), C("footstep", 5.0, 6.4, 0.25), C("swing", 6.45, 6.9, 0.4),
  C("drip", 9.0, 9.4, 0.5, { rate: 0.6 }), C("thud", 8.9, 9.8, 0.35, { rate: 0.8 }),
  C("squeak", 15.4, 16.1, 0.22), C("bgm:sad_tragic_grief", 18.1, 31.1, 0.6, { from: 100, fin: 2.0, fout: 0.6 }), C("footstep", 18.2, 25.9, 0.14, { rate: 0.85, fin: 1.0 }), C("creak", 19.0, 20.5, 0.1, { rate: 0.7 }),
  C("bgm:choir_temple_dark_side", 31.0, 57.4, 0.7, { from: 60, fin: 1.2, fout: 1.0 }), C("wind", 31.0, 68.75, 0.12, { fin: 1.0, fout: 1.0 }),
  C("creak", 36.7, 38.6, 0.3), C("bgm:sad_tragic_grief", 57.2, 68.75, 0.5, { from: 130, fin: 1.4, fout: 0.8 }),
];

const A06: Cue[] = [
  C("vo", 0, 39.19, 1), C("auto", 0, 39.19, 1),
  // grief tail under Grandpa -> Egypt: torch crackle + a low drone, dry hits on the chisel -> wind on the match cut -> soft grief at the grave,
  // thinning under "Agnes Mott" -> night: tension drone, thuds on the hammer + "rise" -> the roof: grief returns, rings out into SEQ 3
  C("bgm:sad_tragic_grief", 0, 1.4, 0.45, { from: 141, fout: 0.8 }), C("wind", 0, 1.6, 0.12, { fout: 0.6 }),
  C("fire", 1.2, 11.0, 0.3, { fin: 0.4, fout: 0.5 }), C("bgm:tension_suspense", 1.2, 11.0, 0.45, { from: 40, fin: 0.6, fout: 0.5 }),
  C("crack", 8.95, 9.5, 0.5, { rate: 1.6 }), C("crack", 9.75, 10.3, 0.55, { rate: 1.5 }), C("hollow", 10.2, 11.0, 0.15, { rate: 1.4 }),
  C("wind", 11.0, 22.4, 0.16, { fin: 0.4, fout: 0.8 }), C("bgm:sad_tragic_grief", 12.6, 22.6, 0.4, { from: 20, fin: 1.4, fout: 1.0 }),
  C("footstep", 12.9, 14.9, 0.2, { rate: 0.9 }), C("thud", 14.75, 15.3, 0.18, { rate: 0.7 }), C("broom", 16.3, 18.9, 0.28, { rate: 1.4 }),
  C("tick", 22.4, 39.19, 0.05, { fin: 1.0 }), C("bgm:tension_suspense", 22.4, 31.6, 0.55, { from: 90, fin: 0.8, fout: 0.8 }),
  C("thud", 24.55, 25.2, 0.55, { rate: 1.3 }), C("thud", 25.5, 26.1, 0.6, { rate: 1.3 }), C("boom", 30.6, 32.5, 0.3, { rate: 0.8 }),
  C("creak", 31.7, 33.6, 0.3), C("wind", 31.6, 39.19, 0.16, { fin: 0.6 }), C("bgm:sad_tragic_grief", 32.0, 39.19, 0.5, { from: 60, fin: 1.6 }),
];

const A12: Cue[] = [
  C("vo", 0, 91.72, 1), C("auto", 0, 91.72, 1),
  // chapter reset: a low tension bed + arena wind; a hit on "Disqualified"; quiet for Anselm; bell for the time jump; tension under Vane
  // building to "By force"; music ducks for the lantern creak; the cheer; near silence for the whisper; grief from the betrayal; then only
  // the laugh, footsteps and his voice, and a hard silence at the end
  C("wind", 0, 24.4, 0.14, { fin: 0.5, fout: 0.5 }), C("bgm:tension_suspense", 0, 19.9, 0.5, { from: 120, fin: 0.8, fout: 0.6 }), C("hounds", 0, 3.5, 0.08, { rate: 0.7, fout: 1.0 }),
  C("boom", 10.66, 12.2, 0.45), C("crowd", 11.0, 13.0, 0.18, { fout: 0.8 }), C("thud", 17.85, 18.4, 0.35, { rate: 1.2 }),
  C("bell", 24.3, 29.5, 0.4, { fout: 1.5 }), C("thud", 24.7, 25.2, 0.4, { rate: 1.5 }), C("town", 26.5, 62.8, 0.18, { fin: 1.0 }),
  C("bgm:tension_suspense", 29.0, 48.8, 0.6, { from: 30, fin: 1.0, fout: 0.8 }), C("boom", 44.7, 46.4, 0.4), C("whoosh", 46.3, 47.2, 0.3, { rate: 0.8 }), C("whoosh", 46.65, 47.5, 0.3, { rate: 0.75 }),
  C("creak", 51.6, 53.0, 0.55), C("footstep", 53.4, 55.4, 0.25), C("bgm:choir_temple_dark_side", 55.4, 66.8, 0.38, { from: 40, fin: 1.0, fout: 0.6 }),
  C("cheer", 62.9, 66.6, 0.5, { fout: 1.0 }), C("town", 66.6, 91.72, 0.08), C("bgm:sad_tragic_grief", 79.0, 83.4, 0.45, { from: 10, fin: 0.6, fout: 0.4 }),
  C("laugh", 83.7, 86.0, 0.45, { fout: 0.8 }), C("footstep", 85.3, 86.65, 0.3),
];

const A13: Cue[] = [
  C("vo", 0, 67.38, 1), C("auto", 0, 67.38, 1),
  // pattern break: near silence on the lily (wind, then rain, then nothing); the council montage on a slow tick + town; a thud on the shove;
  // winter: the fire low, grief under the deathbed, silence on the candle; the dig in the rain; the gate: wind, torches, the crowd, hounds,
  // tension rising to the end
  C("wind", 0, 3.4, 0.12, { fin: 0.6 }), C("rain", 3.3, 4.6, 0.25, { fin: 0.3, fout: 0.4 }), C("wind", 4.4, 6.3, 0.1, { fout: 0.4 }),
  C("bgm:sad_tragic_grief", 1.8, 21.6, 0.42, { from: 40, fin: 1.5, fout: 1.0 }), C("town", 6.2, 21.6, 0.14, { fin: 0.6, fout: 0.8 }), C("tick", 7.8, 12.2, 0.12),
  C("footstep", 6.3, 9.0, 0.18), C("door", 13.9, 15.0, 0.25), C("thud", 18.15, 18.8, 0.5), C("crowd", 20.2, 21.6, 0.08),
  C("fire", 21.6, 37.8, 0.14, { fin: 1.0, fout: 0.8 }), C("wind", 21.6, 37.8, 0.08), C("bgm:sad_tragic_grief", 23.8, 37.6, 0.5, { from: 120, fin: 1.5, fout: 0.4 }),
  C("rain", 37.4, 52.6, 0.4, { fin: 0.6, fout: 0.6 }), C("bgm:sad_tragic_grief", 39.6, 52.6, 0.45, { from: 10, fin: 1.4, fout: 1.0 }),
  C("thud", 39.9, 40.4, 0.25, { rate: 0.8 }), C("thud", 40.9, 41.4, 0.25, { rate: 0.85 }), C("thud", 41.9, 42.4, 0.22, { rate: 0.8 }), C("squeak", 44.9, 45.6, 0.2),
  C("wind", 52.6, 67.38, 0.16, { fin: 0.6 }), C("fire", 55.8, 67.38, 0.18, { fin: 1.0 }), C("crowd", 56.0, 67.38, 0.16, { fin: 1.0, rate: 0.8 }), C("hounds", 60.8, 63.0, 0.18, { fout: 0.8 }),
  C("bgm:tension_suspense", 52.6, 67.38, 0.6, { from: 60, fin: 1.6 }), C("footstep", 56.0, 62.0, 0.2, { rate: 0.8 }), C("chains", 56.4, 58.4, 0.12),
];

const A14: Cue[] = [
  C("vo", 0, 77.82, 1), C("auto", 0, 77.82, 1),
  // the standoff on tension; a crack + glass on the smash, then near silence while the glass glints; drums for the charge; hounds; grief
  // under the cry; total black silence; the dead: choir + boom + the ground cracking; deadpan beats get one dry hit each; the hands sink to
  // quiet; a sting on "Monster!"; the last line in silence
  C("bgm:tension_suspense", 0, 12.2, 0.6, { from: 150, fout: 0.3 }), C("fire", 0, 77.82, 0.12), C("crowd", 0, 10.5, 0.12, { rate: 0.85, fout: 0.8 }), C("wind", 0, 77.82, 0.1),
  C("footstep", 3.0, 5.2, 0.3), C("creak", 5.6, 6.8, 0.3, { rate: 1.3 }),
  C("crack", 12.25, 13.4, 0.7), C("drip", 12.4, 12.9, 0.4, { rate: 2.0 }), C("boom", 16.85, 18.4, 0.45),
  C("bgm:tension_suspense", 18.2, 24.2, 0.7, { from: 20, fin: 0.2, fout: 0.6 }), C("footstep", 18.4, 20.4, 0.35, { rate: 1.3 }), C("hounds", 21.8, 24.0, 0.4), C("thud", 22.9, 23.6, 0.6),
  C("bgm:sad_tragic_grief", 24.3, 35.3, 0.55, { from: 70, fin: 1.0, fout: 0.3 }), C("bones", 24.6, 26.6, 0.15, { rate: 1.6 }),
  C("hollow", 35.1, 37.6, 0.3, { fout: 0.6 }),
  C("crack", 40.3, 41.6, 0.6, { rate: 0.7 }), C("boom", 40.3, 42.6, 0.5), C("bgm:choir_temple_dark_side", 40.3, 63.6, 0.75, { from: 0, fin: 0.3, fout: 1.4 }),
  C("bones", 42.1, 46.0, 0.5), C("bones", 45.0, 48.8, 0.4, { rate: 0.85 }), C("thud", 49.65, 50.3, 0.6), C("crack", 52.2, 52.9, 0.55, { rate: 1.6 }),
  C("hounds", 53.3, 56.2, 0.45, { rate: 1.2 }), C("footstep", 56.4, 58.8, 0.3, { rate: 1.6 }),
  C("bones", 63.7, 65.8, 0.3, { rate: 0.7, fout: 1.0 }), C("crowd", 68.3, 71.8, 0.12, { rate: 0.7 }), C("boom", 71.9, 73.2, 0.3),
  C("bgm:sad_tragic_grief", 73.9, 77.82, 0.3, { from: 5, fin: 1.0 }),
];

const A15: Cue[] = [
  C("vo", 0, 25.9, 1), C("auto", 0, 25.9, 1),
  // arousal transfer: one noisy shot (running, torches) then stillness; a soft grief line for Lyra; paper on the letter; wind into the moon
  C("footstep", 0.4, 2.2, 0.35, { rate: 1.5, fout: 0.6 }), C("crowd", 0.4, 2.2, 0.2, { fout: 0.6 }), C("fire", 0, 2.4, 0.15, { fout: 0.8 }),
  C("wind", 1.8, 25.9, 0.12, { fin: 0.8 }), C("bgm:sad_tragic_grief", 2.2, 25.9, 0.42, { from: 200, fin: 2.0 }),
  C("footstep", 3.2, 8.4, 0.12, { rate: 0.8 }), C("squeak", 11.0, 11.7, 0.2), C("broom", 13.2, 14.2, 0.12, { rate: 1.8 }),
];

const A16: Cue[] = [
  C("vo", 0, 57.99, 1), C("auto", 0, 57.99, 1),
  // the first clang after the hush; bells that don't stop; the wall falls (boom + crack); the King's steps; the choir for the million;
  // war drums/tension for the charge, a dry stop when the skeletons stop; the stand: wind + low grief under the dialogue
  C("bgm:sad_tragic_grief", 0, 1.3, 0.35, { from: 226, fout: 0.4 }), C("bell", 1.25, 9.0, 0.75, { fout: 1.0 }), C("bell", 4.4, 10.5, 0.5, { fout: 1.0 }),
  C("bgm:tension_suspense", 1.3, 22.9, 0.65, { from: 0, fin: 0.4, fout: 0.6 }), C("crack", 8.4, 9.8, 0.4), C("boom", 10.4, 12.6, 0.8), C("crack", 10.5, 11.8, 0.55, { rate: 0.7 }),
  C("thud", 11.3, 12.0, 0.55, { rate: 0.6 }), C("thud", 12.6, 13.3, 0.55, { rate: 0.6 }), C("thud", 13.9, 14.6, 0.55, { rate: 0.6 }), C("hollow", 17.4, 22.0, 0.45),
  C("bgm:choir_temple_dark_side", 22.8, 42.4, 0.8, { from: 10, fin: 0.5, fout: 0.8 }), C("chains", 23.0, 29.6, 0.5), C("hollow", 23.0, 29.6, 0.3, { rate: 0.8 }),
  C("crowd", 29.5, 33.0, 0.4, { rate: 1.2 }), C("footstep", 29.5, 33.0, 0.4, { rate: 1.8 }), C("bones", 33.0, 34.0, 0.5), C("thud", 33.0, 33.6, 0.5), C("bones", 36.0, 37.2, 0.4),
  C("crowd", 40.3, 42.4, 0.35, { rate: 1.3, fout: 0.6 }),
  C("wind", 42.4, 57.99, 0.16), C("bones", 42.6, 46.6, 0.3, { rate: 0.8 }), C("bgm:sad_tragic_grief", 47.0, 57.99, 0.45, { from: 30, fin: 1.2 }), C("footstep", 48.0, 49.4, 0.35), C("thud", 49.35, 49.9, 0.4),
];

const A17: Cue[] = [
  C("vo", 0, 65.1, 1), C("auto", 0, 65.1, 1),
  // the claw on tension, a dead stop + bone crack on the catch; the choir rises with the hands; the ground splits (boom, crack per row);
  // the roll call is warm (grief, soft); the whisper of the dead; flashes ticked; Osric's echo hollow; the family on grief; the lantern
  // lights with a soft swell; Lyra in near quiet
  C("bgm:tension_suspense", 0, 4.3, 0.6, { from: 90, fin: 0.3, fout: 0.1 }), C("hollow", 0, 4.3, 0.3), C("whoosh", 3.4, 4.2, 0.35, { rate: 0.7 }),
  C("crack", 4.2, 5.0, 0.6), C("bones", 5.3, 6.6, 0.5), C("bones", 7.0, 8.2, 0.45), C("bones", 8.2, 9.2, 0.55, { rate: 0.85 }),
  C("bgm:choir_temple_dark_side", 6.9, 19.0, 0.8, { from: 60, fin: 1.0, fout: 1.0 }), C("boom", 9.1, 11.6, 0.6), C("crack", 9.2, 10.6, 0.5, { rate: 0.7 }),
  C("crack", 12.1, 12.9, 0.45), C("crack", 13.1, 13.9, 0.45, { rate: 0.9 }), C("crack", 14.2, 15.2, 0.5, { rate: 0.8 }), C("bones", 14.2, 18.0, 0.4),
  C("wind", 17.6, 65.1, 0.12), C("bones", 19.0, 23.6, 0.3, { rate: 0.8 }), C("footstep", 19.0, 23.6, 0.2, { rate: 0.9 }),
  C("bgm:sad_tragic_grief", 19.4, 38.2, 0.45, { from: 150, fin: 1.5, fout: 0.6 }), C("crowd", 33.8, 35.4, 0.25, { rate: 0.6 }),
  C("tick", 35.25, 37.9, 0.15), C("hollow", 38.2, 40.8, 0.35),
  C("thud", 40.9, 41.6, 0.5, { rate: 0.6 }), C("bgm:sad_tragic_grief", 41.0, 65.1, 0.55, { from: 20, fin: 1.4 }), C("thud", 47.4, 48.0, 0.45, { rate: 0.6 }), C("thud", 49.8, 50.4, 0.45, { rate: 0.6 }),
  C("fire", 57.2, 65.1, 0.15, { fin: 0.6 }), C("bell", 57.25, 61.0, 0.2, { rate: 1.5, fout: 2.0 }),
];

const A18: Cue[] = [
  C("vo", 0, 47.71, 1), C("auto", 0, 47.71, 1),
  // the standoff on low tension + chains; one snap is a bright crack, then a cascade; the choir swells on "behind you"; grief for the
  // forgotten king; near silence on his name; a soft rise as he comes apart into silver light
  C("bgm:tension_suspense", 0, 14.8, 0.55, { from: 110, fin: 0.8, fout: 0.3 }), C("chains", 0, 14.8, 0.35), C("wind", 0, 47.71, 0.12),
  C("chains", 12.6, 14.8, 0.5, { rate: 0.8 }), C("crack", 14.85, 15.6, 0.65, { rate: 1.4 }), C("crack", 15.95, 16.6, 0.55, { rate: 1.2 }), C("crack", 17.0, 18.6, 0.5, { rate: 1.0 }), C("chains", 17.0, 18.8, 0.45, { rate: 1.3 }),
  C("bones", 18.6, 20.4, 0.4, { rate: 0.8 }), C("bgm:choir_temple_dark_side", 18.6, 29.6, 0.8, { from: 30, fin: 0.4, fout: 1.0 }), C("boom", 19.85, 21.6, 0.4),
  C("hollow", 22.9, 29.6, 0.25), C("bgm:sad_tragic_grief", 29.5, 47.71, 0.5, { from: 90, fin: 1.4 }),
  C("chains", 40.1, 42.6, 0.35, { rate: 0.7 }), C("frost", 42.5, 47.71, 0.3, { fin: 1.0 }),
];
const A19: Cue[] = [
  C("vo", 0, 79.595, 1), C("auto", 0, 79.595, 1),
  // dawn: the grief theme resolves softly; the town is bright and busy (crowd, hounds, a laugh); summer is light (quirky); the roof
  // is warm and quiet, the theme returns for the last lines, fading out on black
  C("frost", 0, 2.0, 0.25, { fout: 0.8 }), C("bgm:sad_tragic_grief", 0.5, 23.8, 0.5, { from: 0, fin: 1.4, fout: 1.0 }), C("wind", 0, 23.8, 0.1),
  C("dough", 11.4, 15.0, 0.15, { rate: 0.6 }), C("bones", 15.0, 18.0, 0.25, { rate: 0.8 }), C("footstep", 19.2, 23.6, 0.2),
  C("town", 23.8, 38.4, 0.2, { fin: 0.8, fout: 0.8 }), C("crowd", 23.8, 28.6, 0.18), C("hounds", 28.6, 34.6, 0.35), C("footstep", 28.9, 34.6, 0.3, { rate: 1.6 }), C("laugh", 37.6, 39.2, 0.25),
  C("bgm:quirky_spooky_atmosphere", 28.6, 54.6, 0.4, { from: 0, fin: 1.0, fout: 1.2 }), C("thud", 40.0, 40.6, 0.3), C("thud", 42.0, 42.6, 0.3), C("broom", 46.8, 49.8, 0.2), C("squeak", 61.2, 62.0, 0.25),
  C("bgm:sad_tragic_grief", 54.6, 79.595, 0.5, { from: 160, fin: 1.6, fout: 2.4 }), C("wind", 54.6, 79.595, 0.08),
];

const ARC: Record<number, { scenes: Scene[]; cues: Cue[] }> = { 2: { scenes: ZERO_A02, cues: A02 }, 3: { scenes: ZERO_A03, cues: A03 }, 4: { scenes: ZERO_A04, cues: A04 }, 5: { scenes: ZERO_A05, cues: A05 }, 6: { scenes: ZERO_A06, cues: A06 }, 12: { scenes: ZERO_A12, cues: A12 }, 13: { scenes: ZERO_A13, cues: A13 }, 14: { scenes: ZERO_A14, cues: A14 }, 15: { scenes: ZERO_A15, cues: A15 }, 16: { scenes: ZERO_A16, cues: A16 }, 17: { scenes: ZERO_A17, cues: A17 }, 18: { scenes: ZERO_A18, cues: A18 }, 19: { scenes: ZERO_A19, cues: A19 }, ...AG_ARCS };
export const zeroArcHas = (arc: number) => !!ARC[arc];
export const ZeroArc: React.FC<{ arc: number }> = ({ arc }) => {
  const a = ARC[arc], id = String(arc).padStart(2, "0");
  return <AbsoluteFill>
    <DprCtx.Provider value={1.5}><SceneReel scenes={a.scenes} timeline={`zero/a${id}/timeline.json`} minShot={0.45} noSplit /></DprCtx.Provider>
    {a.cues.map((c, i) => <Track key={i} arc={arc} c={c} />)}
  </AbsoluteFill>;
};
