import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { SceneReel, DprCtx, Scene } from "./engine";
import { ZERO_A02 } from "./zero_arc02";
import { ZERO_A03 } from "./zero_arc03";

/** ZERO arcs 2..19: one composition per arc (times relative to the arc start), same engine + rules as ZERO-60 (arc 1).
 *  Audio lives in the composition: the arc's slice of the v8_2 voice, its auto foley layer (scripts/zero_auto_sfx.py),
 *  Pixabay BGM beds pre-levelled to -29 LUFS (public/zero/bgm, licence in ZERO/audio/bgm/pixabay/LICENSE_NOTE.md) and
 *  Pixabay SFX for what is on screen. Music cuts out on the scripted silence beats. */
type Cue = { f: string; s: number; e: number; v: number; fin?: number; fout?: number; from?: number; rate?: number; loop?: boolean };
const C = (f: string, s: number, e: number, v: number, o: Partial<Cue> = {}): Cue => ({ f, s, e, v, ...o });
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

// a crowd laughing = one laugh recording layered at different speeds / offsets
const crowdLaugh = (s: number, e: number, v: number): Cue[] => [0, 0.35, 0.8, 1.2, 1.7, 2.1, 2.6, 3.3, 4.0, 4.6, 5.3, 6.1, 6.8, 7.5, 8.3].filter((o) => s + o < e - 0.5)
  .map((o, i) => C("laugh", s + o, Math.min(e, s + o + 2.4 / (0.82 + (i % 5) * 0.09)), v * (0.55 + (i % 3) * 0.2), { rate: 0.82 + (i % 5) * 0.09, fout: 0.4 }));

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

const ARC: Record<number, { scenes: Scene[]; cues: Cue[] }> = { 2: { scenes: ZERO_A02, cues: A02 }, 3: { scenes: ZERO_A03, cues: A03 } };
export const zeroArcHas = (arc: number) => !!ARC[arc];
export const ZeroArc: React.FC<{ arc: number }> = ({ arc }) => {
  const a = ARC[arc], id = String(arc).padStart(2, "0");
  return <AbsoluteFill>
    <DprCtx.Provider value={1.5}><SceneReel scenes={a.scenes} timeline={`zero/a${id}/timeline.json`} minShot={0.45} noSplit /></DprCtx.Provider>
    {a.cues.map((c, i) => <Track key={i} arc={arc} c={c} />)}
  </AbsoluteFill>;
};
