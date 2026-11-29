import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Flat30 } from "./Flat30";
import base from "../data/first30_miko.json";
import vt from "../../public/audio/voice_timing.json";

// V1 preview: first 30 s of the real video in the Miko look, with the real voice.
// Cuts follow the measured voice pauses (voice_timing.json first30_miko_alignment), hands beat on stressed words.
const rec: Record<string, any> = Object.fromEntries((vt as any).first30_miko_alignment.map((a: any) => [a.shot_id, a]));
const plan = { ...base, shots: (base as any).shots.map((s: any) => rec[s.id] ? { ...s, startFrame: rec[s.id].recommended_startFrame, durFrames: rec[s.id].recommended_durFrames } : s) };
// fill any gap/overlap so shots tile 0..900 exactly
plan.shots.forEach((s: any, i: number) => { const nx = plan.shots[i + 1]; s.durFrames = (nx ? nx.startFrame : 900) - s.startFrame; });

const words: { word: string; start: number }[] = (vt as any).sentences.flatMap((s: any) => s.words);
const BEATS = words.filter((w) => w.word.replace(/[^A-Za-z0-9]/g, "").length >= 5 || /[.,!?]$/.test(w.word)).map((w) => w.start);

export const Preview30: React.FC = () => (
  <AbsoluteFill>
    <Flat30 planData={plan} beats={BEATS} grade={{ filter: "brightness(1.12) contrast(1.05) saturate(1.0)", light: { ambient: "#D2CBF4", vignette: 0.5, shaft: true, bgMap: true } }} />
    <Audio src={staticFile("audio/voice.wav")} />
  </AbsoluteFill>
);
