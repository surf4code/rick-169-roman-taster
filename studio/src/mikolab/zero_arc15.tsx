import React from "react";
import { Scene, V3 } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";

/**
 * ZERO arc 15 (920.76-946.66 s; public/zero/a15/timeline.json). The quiet after the dead.
 * The diggers run -> for the first time in four years the hooded girl walks through the gate -> Lyra kneels beside him, says nothing ->
 * Squeak climbs into his lap and drops a half-burned letter stolen from Lord Thorne's desk: "Defend the boy and I burn his cemetery." ->
 * he reads it twice, looks at Lyra; she's looking at the sky -> a dead-still extreme wide, the moon huge (still silver here: it turns red
 * on the first words of arc 16).
 */
const I = "#151230";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
/** the half-burned letter with Thorne's black seal; the line in his hand */
const Letter: React.FC<{ t: number; line: number }> = ({ t, line }) => { const push = 1 + t * 0.05, w = ss((t - line) / 0.6);
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#2A2018" />
    <path d="M 250 80 L 1030 70 L 1040 420 Q 980 470 940 440 Q 900 520 840 480 Q 780 560 700 500 Q 640 580 560 520 Q 480 590 420 520 Q 340 560 300 500 Q 250 520 240 460 Z" fill="#E8DCBC" stroke={I} strokeWidth={7} />
    <path d="M 240 460 Q 300 500 340 560 Q 420 520 480 590 Q 560 520 640 580 Q 700 500 780 560 Q 840 480 900 520 Q 940 440 1040 420" fill="none" stroke="#3A2A1A" strokeWidth={22} opacity={0.6} />
    <circle cx={900} cy={150} r={52} fill="#1A1820" stroke={I} strokeWidth={5} /><text x={900} y={170} fontFamily="Georgia, serif" fontSize={54} fill="#5A5A66" textAnchor="middle" fontWeight={700}>T</text>
    <text x={300} y={180} fontFamily="'Brush Script MT', 'Segoe Script', cursive" fontSize={46} fill="#2A2020" opacity={0.5}>Lord Thorne, private</text>
    <text x={640} y={320} fontFamily="'Brush Script MT', 'Segoe Script', cursive" fontSize={66} fill="#1A1218" textAnchor="middle" opacity={w}>Defend the boy and I</text>
    <text x={640} y={400} fontFamily="'Brush Script MT', 'Segoe Script', cursive" fontSize={66} fill="#1A1218" textAnchor="middle" opacity={w}>burn his cemetery.</text>
  </g>; };
const NightG: React.FC = () => <g><defs><radialGradient id="n15" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#05081A" stopOpacity={0} /><stop offset="1" stopColor="#05081A" stopOpacity={0.5} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#n15)" /></g>;

const TORCH_Y: [number, number][] = Array.from({ length: 24 }, (_, i) => [-6 + ((i * 2.61) % 12), 7.2 + ((i * 1.37) % 3.6)]);
const AK: V3 = g(0.1, 4.0), LYP: V3 = g(0.95, 4.25);
const YARD_BASE = {
  id: "a15_yard", set: "cemetery" as const, setProps: { field: false, fresh: true, third: "ALDRICH HALE", gate: true }, wide: cam([0, 4, -3], [0, 1, 6], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AK, turn: 0.2, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: g(0.3, 12.6), turn: -0.1, expr: "sad", walk: [g(0.3, 12.6), LYP, 3.2, 8.4] },
    { id: "squeak", cast: "SQUEAK", at: g(-0.9, 4.3), turn: 1, walk: [g(-0.9, 4.3), g(-0.05, 4.25, 0.45), 10.8, 12.4] },
    { id: "garrick", cast: "GARRICK14", at: g(-1.0, 3.4, -0.85), turn: 0.3, expr: "shock", walk: [g(-1.0, 3.4, -0.85), g(-4.5, 9.5), 0.6, 2.0] },
  ],
};
const YARD: Scene = { ...YARD_BASE, beats: [
    // callback: the empty gate, the hooded girl steps through
    { line: 1, act: { akira: "kneel" }, hide: ["squeak", "garrick"], frame: { kind: "cam", cam: cam([1.8, 1.5, -3.0], [0.35, 1.4, 12.4], 12), cam1: cam([1.8, 1.5, -3.0], [0.6, 1.3, 8.0], 16) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="FOR THE FIRST TIME IN FOUR YEARS" x={640} y={110} t={t} at={rel(ctx, t, 2.2)} size={44} white /></> },
    // the oner: kneeling eye level, Akira left, Lyra right; Squeak climbs in
    { line: 2, at: 0.3, act: { akira: "kneel", lyra: { do: "kneel", at: 0.6 } }, hide: ["garrick"], frame: { kind: "cam", cam: cam([0.5, 0.95, 1.6], [0.5, 0.8, 4.1], 34), cam1: cam([0.5, 0.92, 1.9], [0.5, 0.8, 4.1], 32) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="LYRA" x={640} y={110} t={t} at={rel(ctx, t, 7.8)} size={54} /><Gold text="she doesn't say anything" x={640} y={640} t={t} at={rel(ctx, t, 9.7)} size={42} white /></> },
    { line: 4, act: { akira: "kneel", lyra: "kneel" }, hide: ["garrick"], frame: { kind: "cam", cam: cam([0.5, 1.2, 1.6], [0.5, 1.2, 4.1], 34), cam1: cam([0.4, 1.15, 1.9], [0.4, 1.1, 4.1], 32) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="SQUEAK" x={640} y={110} t={t} at={rel(ctx, t, 11.0)} size={52} /></> },
    { line: 5, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Letter t={t} line={rel(ctx, t, 17.0)} /><Gold text="LORD THORNE'S DESK" x={640} y={660} t={t} at={rel(ctx, t, 14.8)} size={44} white until={rel(ctx, t, 18.9)} /></> },
    // he reads it twice: push; the camera stops when his head turns
    { line: 8, act: { akira: "kneel", lyra: "kneel" }, expr: { akira: "worried" }, hide: ["garrick"], frame: { kind: "cam", cam: cam([-0.6, 1.15, 2.0], [0.1, 1.05, 4.0], 30), cam1: cam([-0.5, 1.12, 2.25], [0.1, 1.05, 4.0], 26) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="you read it twice" x={640} y={640} t={t} at={rel(ctx, t, 21.8)} size={42} white /></> },
    { line: 10, act: { akira: "kneel", lyra: "kneel" }, expr: { lyra: "worried" }, hide: ["garrick"], frame: { kind: "cam", cam: cam([1.5, 1.05, 2.3], [0.95, 1.12, 4.25], 28) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="she's looking at the sky" x={640} y={640} t={t} at={rel(ctx, t, 24.1)} size={42} white /></> },
    // chapter end: a dead-still extreme wide, the pair tiny, the moon huge
    { line: 11, act: { akira: "kneel", lyra: "kneel" }, hide: ["garrick", "squeak"], frame: { kind: "cam", cam: cam([8, 0.8, 14], [-10, 3.5, -36], 46) }, overlay: () => <NightG /> },
  ] };
const RUN: Scene = { ...YARD_BASE, id: "a15_run", setProps: { field: false, fresh: true, third: "ALDRICH HALE", gate: true, torches: TORCH_Y },
  extras: [{ n: 24, area: [-5.5, 5.5, 8.0, 13.5], kind: "zdig", face: [0, 20], seed: 151 }], beats: [
    // the last chaos: torches stream out of the gate
    { line: 0, act: { akira: "kneel", garrick: "strain" }, hide: ["lyra", "squeak", "akira"], frame: { kind: "cam", cam: cam([-3.5, 1.6, 2.0], [-1.0, 1.2, 8.0], 44), cam1: cam([-2.5, 1.6, 2.6], [1.5, 1.2, 12.0], 44) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THE DIGGERS RUN" x={640} y={110} t={t} at={rel(ctx, t, 0.6)} size={52} /></> },
  ] };


export const ZERO_A15: Scene[] = [RUN, YARD].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
