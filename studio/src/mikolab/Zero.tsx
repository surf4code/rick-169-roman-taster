import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { SceneReel, DprCtx } from "./engine";
import { ZERO_SCENES } from "./zero_scenes";

/** ZERO - the first minute (0:00-0:59), King's Mistress pipeline: SceneReel + zero scenes + v8_2 word timeline.
 *  Soundtrack lives in the composition (render-request comp_audio): v8_2 voice on top, a quiet BGM bed per place,
 *  real SFX only for what is on screen (Pixabay licence, ZERO/audio/sfx/pixabay/LICENSE_NOTE.md), all well under the voice. */
type Cue = [file: string, s: number, e: number, vol: number, fin?: number, fout?: number];
const CUES: Cue[] = [
  ["vo60", 0, 59, 1, 0, 0.3],
  // auto foley cut to the picture (scripts/zero_auto_sfx.py, procedural, lemo_sfx MIT): cut whooshes, label pops, impact thumps, title sounds
  ["auto", 0, 59, 1.0, 0, 0.3],
  // BGM bed: cemetery choir -> sad garden -> quirky town -> tension in the hall
  ["bgm_cemetery", 0, 12.35, 0.0705, 0.6, 0.35], ["bgm_garden", 12.2, 17.15, 0.0517, 0.3, 0.35], ["bgm_town", 17.0, 37.25, 0.0338, 0.4, 0.4], ["bgm_hall", 37.1, 59, 0.0658, 0.4, 0.6],
  // places
  ["wind", 0, 12.3, 0.16, 0.5, 0.3], ["town", 17.0, 37.2, 0.17, 0.6, 0.4], ["crowd", 38.1, 52.4, 0.16, 0.5, 0.4],
  // what we see
  ["bones", 2.0, 5.0, 0.3, 0.1, 0.5], ["creak", 11.35, 13.0, 0.35, 0, 0.3], ["whoosh", 12.1, 14.0, 0.32, 0, 0.3], ["whoosh", 16.9, 18.8, 0.28, 0, 0.3],
  ["broom", 23.5, 25.6, 0.42, 0.1, 0.3], ["dough", 25.6, 27.9, 0.42, 0.1, 0.3], ["hooves", 27.8, 32.7, 0.38, 0.2, 0.4], ["bell", 33.45, 37.0, 0.45, 0, 0.8],
  ["door", 37.05, 39.0, 0.5, 0, 0.4], ["frost", 41.4, 43.0, 0.3, 0, 0.3], ["swing", 51.3, 52.0, 0.6, 0, 0.1], ["thud", 51.55, 52.6, 0.45, 0, 0.2],
  ["crack", 52.3, 55.5, 0.55, 0, 0.6], ["boom", 52.35, 55.0, 0.4, 0, 0.6], ["hounds", 54.0, 57.5, 0.48, 0.1, 0.4], ["bones", 55.8, 58.8, 0.3, 0.1, 0.5],
  ["hounds", 56.2, 59, 0.36, 0.2, 0.5], ["cheer", 56.4, 59, 0.3, 0.1, 0.6],
];
const Track: React.FC<{ c: Cue }> = ({ c }) => {
  const { fps } = useVideoConfig();
  const [f, s, e, v, fin = 0, fout = 0] = c, n = Math.max(1, Math.round((e - s) * fps));
  const vol = (fr: number) => { const t = fr / fps, d = e - s; let k = 1; if (fin > 0) k *= Math.min(1, t / fin); if (fout > 0) k *= Math.min(1, Math.max(0, (d - t) / fout)); return v * k; };
  return <Sequence from={Math.round(s * fps)} durationInFrames={n} layout="none"><Audio src={staticFile(f === "vo60" ? "zero/vo60.m4a" : `zero/sfx/${f}.m4a`)} volume={vol} /></Sequence>;
};
export const Zero60: React.FC = () => (
  <AbsoluteFill>
    <DprCtx.Provider value={1.5}><SceneReel scenes={ZERO_SCENES} timeline="zero/timeline.json" minShot={0.45} noSplit /></DprCtx.Provider>
    {CUES.map((c, i) => <Track key={i} c={c} />)}
  </AbsoluteFill>
);
