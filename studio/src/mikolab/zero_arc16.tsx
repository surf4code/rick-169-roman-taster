import React from "react";
import { Pic } from "./zero_pic";
import { Scene, V3, CAST, CastDef } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import { SkelFig } from "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";

/**
 * ZERO arc 16 (946.66-1004.65 s; public/zero/a16/timeline.json). SEQ 7 THE RED MOON (crimson is allowed from 13:30 on).
 * The moon turns red -> the bells don't ring three short and one long, they ring and don't stop -> the east wall falls -> something walks
 * through the gap, taller than the chapel, a crown of black bone, a broken lantern carved in its chest: THE HOLLOW KING, the thing that
 * took your parents -> behind him a million Hollows in glowing crimson chain -> the Vane and Thorne armies charge; halfway across the square
 * their skeletons stop, turn around (ten years of being forced, done) and go for their masters -> Lyra's fifty soldiers circle her, she backs
 * against the cemetery wall -> Akira walks in front of her: shovel, no lantern, no magic -> "Why? I called you nothing." "To save my
 * graves. I read your father's letter."  YouTube-safe: nobody is hurt on screen; the masters flee.
 */
const I = "#151230", RED = "#C8303A";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
if (!CAST.SKEL_SOLDIER && CAST.SKEL_STAND) CAST.SKEL_SOLDIER = { h: 1.75, fig: CAST.SKEL_STAND.fig, draw: (o) => <SkelFig o={o} pose="stand" soldier /> } as CastDef;
// ------------------------------------------------------------------ 2D inserts
export const RedSky: React.FC<{ k?: number }> = ({ k = 1 }) => <g><defs><linearGradient id="rs16" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1A0A14" /><stop offset="0.6" stopColor="#4A1420" /><stop offset="1" stopColor="#7A2028" /></linearGradient></defs>
  <rect x={-40} y={-40} width={1360} height={800} fill="url(#rs16)" opacity={k} /></g>;
export const Moon: React.FC<{ x: number; y: number; r: number; red?: number }> = ({ x, y, r, red = 1 }) => <g><circle cx={x} cy={y} r={r * 1.8} fill={RED} opacity={0.18 * red} />
  <circle cx={x} cy={y} r={r} fill={red > 0.5 ? "#D8343E" : "#E8EEFF"} /><circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.18} fill="#A82830" opacity={0.6} /><circle cx={x + r * 0.35} cy={y + r * 0.25} r={r * 0.12} fill="#A82830" opacity={0.6} /></g>;
/** the alarm bell swinging across the red moon */
const Bell: React.FC<{ t: number; hits: number }> = ({ t, hits }) => { const sw = Math.sin((t - hits) * 7) * 0.45 * ss((t - hits) / 0.2);
  return <g><RedSky /><Moon x={640} y={330} r={250} />
    <path d="M 340 760 L 340 140 L 940 140 L 940 760" fill="none" stroke="#120810" strokeWidth={60} /><path d="M 300 160 L 640 20 L 980 160 Z" fill="#120810" />
    <g transform={`translate(640 170) rotate(${sw * 57})`}><path d="M -150 340 Q -140 80 0 70 Q 140 80 150 340 L 180 370 L -180 370 Z" fill="#1A1014" stroke="#3A2028" strokeWidth={6} />
      <circle cx={Math.sin(t * 9) * 40} cy={380} r={34} fill="#1A1014" /><path d="M 0 0 L 0 70" stroke="#1A1014" strokeWidth={22} /></g>
    {Array.from({ length: 4 }, (_, i) => { const u = ((t * 1.3 + i * 0.25) % 1); return <circle key={i} cx={640} cy={420} r={200 + u * 500} fill="none" stroke="#F0C8C0" strokeWidth={4} opacity={0.4 * (1 - u)} />; })}</g>; };
/** the east wall: shudders, then falls, dust at the lens */
const Wall: React.FC<{ t: number; fall: number }> = ({ t, fall }) => { const f = ss((t - fall) / 0.7), sh = t < fall ? Math.sin(t * 60) * 3 : 0;
  return <g><RedSky /><Moon x={1000} y={160} r={90} />
    <rect x={-40} y={560} width={1360} height={240} fill="#2A1A1C" />
    {Array.from({ length: 6 }, (_, c) => Array.from({ length: 5 }, (_, r) => { const x = 280 + c * 120, y = 160 + r * 80, drop = f * (300 + ((c * 7 + r * 3) % 5) * 80), rot = f * ((c + r) % 2 ? 40 : -50);
      return <g key={c + "_" + r} transform={`translate(${x + sh + f * (c - 2.5) * 30} ${y + drop}) rotate(${rot})`}><rect x={-58} y={-38} width={116} height={76} fill="#5A4A4E" stroke={I} strokeWidth={5} /></g>; }))}
    {f > 0 && Array.from({ length: 18 }, (_, i) => <circle key={"d" + i} cx={200 + i * 60} cy={560 - f * 120} r={60 + f * 140 + (i % 3) * 30} fill="#8A7A7A" opacity={0.35 * f} />)}</g>; };
/** the Hollow King: feet; tilt past the chapel; crown; chest carving */
/** the Hollow King: Blender toon renders (public/zero/assets3d/king_*.png) over the red sky */
export const King: React.FC<{ t: number; part: "feet" | "tall" | "crown" | "chest"; chainFall?: number; ash?: number }> = ({ t, part, chainFall = 0, ash = 0 }) => {
  const Z = (k: number, kids: React.ReactNode, cy = 360) => <g transform={`translate(640 ${cy}) scale(${k}) translate(-640 ${-cy})`}>{kids}</g>;
  if (part === "feet") return <g><RedSky />{Z(1.04 + t * 0.012, <Pic n="king_feet" dy={-Math.abs(Math.sin(t * 1.6)) * 4} />, 520)}</g>;
  if (part === "tall") { const u = ss(Math.min(1, t / 2.2)); return <g><RedSky /><Moon x={1010} y={150 + 30 * (1 - u)} r={96} />{Z(1.09 + 0.02 * u, <Pic n="king_tall" dy={-26 + 52 * u} />)}</g>; }
  if (part === "crown") return <g><RedSky /><Moon x={300} y={170} r={88} />{Z(1.03 + t * 0.015, <Pic n="king_crown" o={1 - ash} />)}</g>;
  return <g><RedSky />{Z(1.03 + t * 0.01, <><Pic n="king_chest" dy={60} /><Pic n="king_chains" o={1 - chainFall} dy={60 + chainFall * chainFall * 420} /></>)}</g>;
};
/** the old flat-2D King (kept for reference) */
export const King2D: React.FC<{ t: number; part: "feet" | "tall" | "crown" | "chest"; chainFall?: number; ash?: number }> = ({ t, part, chainFall = 0, ash = 0 }) => {
  const body = <g opacity={1 - ash}>
    <path d="M -260 1400 L -200 600 Q -260 400 -200 200 Q -120 40 0 30 Q 120 40 200 200 Q 260 400 200 600 L 260 1400 Z" fill="#0E0A12" stroke="#3A1820" strokeWidth={8} />
    <ellipse cx={-60} cy={140} rx={26} ry={16} fill="#FF8A2A" /><ellipse cx={60} cy={140} rx={26} ry={16} fill="#FF8A2A" />
    {[-120, -60, 0, 60, 120].map((x, i) => <path key={i} d={`M ${x - 22} 40 L ${x} ${-90 - (i % 2) * 60} L ${x + 22} 40 Z`} fill="#1A1218" stroke="#5A4A50" strokeWidth={6} />)}
    {/* the carving on his chest: a broken crown */}
    <g transform="translate(0 420)"><path d="M -90 60 L -90 -40 L -50 10 L -20 -70 L 0 -10 M 20 -30 L 40 -70 L 60 10 L 90 -40 L 90 60 Z" fill="none" stroke={RED} strokeWidth={10} strokeLinejoin="round" />
      <path d="M -10 -60 L 6 -20 L -4 10 L 12 60" stroke={RED} strokeWidth={8} fill="none" /></g>
    <g transform={`translate(0 ${chainFall * 900})`} opacity={1 - chainFall}>{Array.from({ length: 6 }, (_, i) => <path key={"ch" + i} d={`M -220 ${300 + i * 140} Q 0 ${360 + i * 140} 220 ${300 + i * 140}`} stroke={RED} strokeWidth={8} fill="none" opacity={0.7} />)}</g></g>;
  if (part === "feet") return <g><RedSky /><rect x={-40} y={520} width={1360} height={280} fill="#2A1A1C" />
    <g transform={`translate(640 ${-560 + Math.sin(t * 2) * 4}) scale(1)`}>{body}</g>{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={300 + i * 70} cy={640} r={50} fill="#6A5A5A" opacity={0.3} />)}</g>;
  if (part === "tall") { const u = Math.min(1, t / 2.2);
    return <g><RedSky /><Moon x={980} y={200 - u * 100} r={110} /><g transform={`translate(0 ${-u * 380})`}>
      <g transform="translate(380 760)"><rect x={-90} y={-300} width={180} height={300} fill="#3A2A2E" /><path d="M -110 -300 L 0 -440 L 110 -300 Z" fill="#2A1A1E" /><path d="M 0 -440 L 0 -520" stroke="#2A1A1E" strokeWidth={12} /></g>
      <g transform="translate(760 -60) scale(0.9)">{body}</g></g><rect x={-40} y={700 - u * 380} width={1360} height={400} fill="#2A1A1C" /></g>; }
  if (part === "crown") return <g><RedSky /><Moon x={300} y={180} r={90} /><g transform={`translate(640 ${300 + t * 10}) scale(${1.3 + t * 0.04})`}>{body}</g></g>;
  return <g><RedSky /><g transform={`translate(640 ${-220}) scale(${1.9 + t * 0.06})`}>{body}</g></g>;
};
/** a river of Hollows in glowing crimson chain, to the horizon */
const Million: React.FC<{ t: number }> = ({ t }) => <g><RedSky /><Moon x={1050} y={140} r={80} />
  <g transform={`translate(640 380) scale(${1.07 + t * 0.006}) translate(-640 -380)`}><Pic n="hollows_sea" dx={-14 + Math.min(t, 8) * 5} dy={Math.sin(t * 5) * 1.5} /></g>
  <rect x={-40} y={-40} width={1360} height={800} fill={RED} opacity={0.08} /></g>;
export const Million2D: React.FC<{ t: number }> = ({ t }) => <g><RedSky /><Moon x={1050} y={140} r={80} />
  <rect x={-40} y={420} width={1360} height={380} fill="#1E1418" />
  {Array.from({ length: 160 }, (_, i) => { const row = Math.floor(i / 20), col = i % 20, sc = 0.25 + row * 0.12, x = ((col * 70 + row * 23 + t * 40 * sc) % 1400) - 60, y = 430 + row * 38;
    return <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}><path d="M -40 0 Q -40 -150 0 -170 Q 40 -150 40 0 Z" fill="#0E0A12" /><ellipse cx={-12} cy={-130} rx={7} ry={4} fill="#FF8A2A" /><ellipse cx={12} cy={-130} rx={7} ry={4} fill="#FF8A2A" />
      <path d="M -44 -70 L 44 -50" stroke={RED} strokeWidth={8} opacity={0.9} /></g>; })}
  <rect x={-40} y={-40} width={1360} height={800} fill={RED} opacity={0.08} /></g>;
/** both house armies charge left to right; skeletons stop; turn; go for their masters (the masters flee, nobody is hurt) */
const Armies: React.FC<{ t: number; stop: number; turn: number; chase: number }> = ({ t, stop, turn, chase }) => {
  const runX = ss(Math.min(t, stop) / stop) * 60, tn = ss((t - turn) / 0.4), ch = Math.min(110, Math.max(0, t - chase) * 45), bob = t < stop ? Math.abs(Math.sin(t * 9)) * 5 : 0;
  return <g><RedSky /><Moon x={1080} y={120} r={70} />
    <g transform={`translate(640 380) scale(${1.16 + t * 0.004}) translate(-640 -380)`}>
      <Pic n="army_charge" o={1 - tn} dx={-30 + runX} dy={-bob} /><Pic n="army_turned" o={tn} dx={-30 + runX - ch} /></g>
    {ch > 0 && [0, 1, 2].map((i) => <g key={"m" + i} transform={`translate(${1180 - ch * 5 - i * 80} ${560 + i * 30})`}><circle cx={0} cy={-80} r={20} fill="#F4D8C0" stroke={I} strokeWidth={4} /><rect x={-22} y={-60} width={44} height={60} fill={i % 2 ? "#22305A" : "#A8202C"} stroke={I} strokeWidth={4} /></g>)}
  </g>; };
const EmptyHook: React.FC<{ t: number }> = ({ t }) => <g transform={`translate(640 360) scale(${1 + t * 0.04}) translate(-640 -360)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#1E1C26" /><rect x={-40} y={300} width={1360} height={90} fill="#3A2A1C" stroke={I} strokeWidth={6} />
  <rect x={600} y={296} width={80} height={98} fill="#9A8A5A" stroke={I} strokeWidth={6} /><path d="M 760 390 L 760 470 Q 760 520 810 520 Q 850 520 850 480" fill="none" stroke="#5A5E68" strokeWidth={14} strokeLinecap="round" />
  <rect x={-40} y={-40} width={1360} height={800} fill={RED} opacity={0.12} /></g>;
const RedG: React.FC = () => <g><defs><radialGradient id="r16" cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#1A0408" stopOpacity={0} /><stop offset="1" stopColor="#1A0408" stopOpacity={0.55} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill={RED} opacity={0.14} style={{ mixBlendMode: "multiply" }} /><rect x={0} y={0} width={1280} height={720} fill="url(#r16)" /></g>;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;
const INS = { kind: "cam" as const, cam: cam([0, 6, 9], [0, 0, 3]) };

// ------------------------------------------------------------------ the red moon over the cemetery, the epic in inserts
const AK: V3 = g(0.1, 4.0), LYP: V3 = g(0.95, 4.25);
const MOON: Scene = {
  id: "a16_moon", set: "cemetery", setProps: { field: false, fresh: true, third: "ALDRICH HALE", gate: true, redMoon: true }, wide: cam([8, 0.8, 14], [-10, 3.5, -36], 46),
  actors: [{ id: "akira", cast: "AKIRA20S", at: AK, turn: 0.2, expr: "shock" }, { id: "lyra", cast: "LYRA14", at: LYP, turn: -0.2, expr: "shock" }],
  beats: [
    { line: 0, act: { akira: "kneel", lyra: "kneel" }, frame: { kind: "cam", cam: cam([8, 0.8, 14], [-10, 3.5, -36], 46) },
      overlay: (t, _c, ctx) => <><RedG /><HUD t={t} at={rel(ctx, t, 0.2)} text="RED MOON IN: 0 DAYS" /></> },
    { line: 1, frame: INS, overlay: (t, _c, ctx) => <><Bell t={t} hits={rel(ctx, t, 1.3)} /><Gold text="THE RED MOON" x={640} y={110} t={t} at={rel(ctx, t, 1.4)} size={64} />
      <Gold text="NOT THREE SHORT AND ONE LONG" x={640} y={640} t={t} at={rel(ctx, t, 2.6)} size={42} white until={rel(ctx, t, 5.0)} /><Gold text="THEY DON'T STOP" x={640} y={640} t={t} at={rel(ctx, t, 6.2)} size={52} /></> },
    { line: 3, frame: INS, overlay: (t, _c, ctx) => <><Wall t={t} fall={rel(ctx, t, 10.5)} /><Gold text="THE EAST WALL" x={640} y={110} t={t} at={rel(ctx, t, 8.2)} size={56} /><Gold text="IT FALLS" x={640} y={640} t={t} at={rel(ctx, t, 10.5)} size={64} /></> },
    { line: 5, frame: INS, overlay: (t, _c, ctx) => <><King t={t - rel(ctx, t, 11.18)} part="feet" /><rect x={0} y={600} width={1280} height={120} fill="#0A0608" opacity={0.45} /><Gold text="something walks through the gap" x={640} y={660} t={t} at={rel(ctx, t, 11.3)} size={42} white /></> },
    { line: 6, frame: INS, overlay: (t, _c, ctx) => <><King t={t - rel(ctx, t, 13.1)} part="tall" /><Gold text="TALLER THAN THE CHAPEL" x={640} y={660} t={t} at={rel(ctx, t, 13.3)} size={46} /></> },
    { line: 7, frame: INS, overlay: (t, _c, ctx) => <><King t={t - rel(ctx, t, 14.72)} part="crown" /><Gold text="A CROWN OF BLACK BONE" x={640} y={660} t={t} at={rel(ctx, t, 15.2)} size={46} /></> },
    { line: 8, frame: INS, overlay: (t, _c, ctx) => <><King t={t - rel(ctx, t, 17.36)} part="chest" /><Gold text="A BROKEN CROWN" x={640} y={110} t={t} at={rel(ctx, t, 18.0)} size={50} until={rel(ctx, t, 19.8)} />
      <Gold text="THE HOLLOW KING" x={640} y={110} t={t} at={rel(ctx, t, 19.9)} size={66} /></> },
    { line: 9, act: { akira: "kneel", lyra: "kneel" }, expr: { akira: "angry" }, frame: { kind: "cam", cam: cam([-0.3, 1.18, 2.1], [0.1, 1.12, 4.0], 24) },
      overlay: (t, _c, ctx) => <><RedG /><Gold text="THE THING THAT TOOK YOUR PARENTS" x={640} y={640} t={t} at={rel(ctx, t, 21.3)} size={44} /></> },
    { line: 10, frame: INS, overlay: (t, _c, ctx) => <><Million t={t} /><Gold text="THE HOLLOWS" x={640} y={110} t={t} at={rel(ctx, t, 23.6)} size={60} /><Odometer t={t} at={rel(ctx, t, 25.2)} x={640} y={300} size={110} target={1000000} sub="IN CRIMSON CHAIN" /></> },
    { line: 12, frame: INS, overlay: (t, _c, ctx) => <><Armies t={t - rel(ctx, t, 29.52)} stop={3.5} turn={6.4} chase={10.6} />
      <Gold text="THE VANE ARMY CHARGES" x={640} y={110} t={t} at={rel(ctx, t, 29.6)} size={46} until={rel(ctx, t, 31.1)} /><Gold text="THE THORNE ARMY CHARGES" x={640} y={110} t={t} at={rel(ctx, t, 31.15)} size={46} until={rel(ctx, t, 33.0)} />
      <Gold text="THEIR SKELETONS STOP" x={640} y={110} t={t} at={rel(ctx, t, 34.5)} size={50} until={rel(ctx, t, 36.0)} /><Gold text="THEY TURN AROUND" x={640} y={110} t={t} at={rel(ctx, t, 36.05)} size={50} until={rel(ctx, t, 37.0)} />
      <Gold text="TEN YEARS OF BEING FORCED" x={640} y={640} t={t} at={rel(ctx, t, 37.1)} size={44} white until={rel(ctx, t, 40.0)} /><Gold text="DONE." x={640} y={110} t={t} at={rel(ctx, t, 39.6)} size={64} until={rel(ctx, t, 40.3)} />
      <Gold text="THEY GO FOR THEIR MASTERS" x={640} y={110} t={t} at={rel(ctx, t, 40.35)} size={48} /></> },
  ],
};
// ------------------------------------------------------------------ the stand at the cemetery wall
const LW: V3 = g(4.0, 11.6), AKS: V3 = g(3.4, 10.75);
const RING: V3[] = Array.from({ length: 12 }, (_, i) => { const a = Math.PI * (0.08 + 0.84 * (i / 11)), r = 2.8 + (i % 2) * 0.5; return g(3.4 + Math.cos(a) * r, 11.55 - Math.sin(a) * r); });
const STAND: Scene = {
  id: "a16_stand", set: "cemetery", setProps: { field: false, fresh: true, third: "ALDRICH HALE", gate: true, redMoon: true }, wide: cam([3.4, 9, 2], [3.4, 0, 10], 50),
  actors: [
    { id: "lyra", cast: "LYRA14", at: g(3.4, 9.6), turn: 0, expr: "shock", walk: [g(3.4, 9.6), LW, 45.9, 47.8] },
    { id: "akira", cast: "AKIRA20S", at: g(-1.5, 7.2), turn: 0.4, expr: "flat", walk: [g(-1.5, 7.2), AKS, 48.0, 49.4] },
    ...RING.map((p, i) => ({ id: "sk" + i, cast: "SKEL_SOLDIER", at: [p[0] + (p[0] - 3.4) * 0.25, p[1], p[2] - 0.6] as V3, turn: p[0] > 3.4 ? -0.4 : 0.4, walk: [[p[0] + (p[0] - 3.4) * 0.25, p[1], p[2] - 0.6] as V3, p, 42.6, 46.6] as [V3, V3, number, number] })),
  ],
  beats: [
    // overhead orbit of the closing ring: Lyra small for the first time
    { line: 19, hide: ["akira"], frame: { kind: "cam", cam: cam([1.0, 9.0, 6.0], [3.4, 0, 10.4], 46), cam1: cam([6.0, 8.5, 6.4], [3.4, 0, 10.4], 46) },
      overlay: (t, _c, ctx) => <><RedG /><Gold text="LYRA'S FIFTY SOLDIERS" x={640} y={110} t={t} at={rel(ctx, t, 42.7)} size={50} /><Gold text="HER OWN" x={640} y={640} t={t} at={rel(ctx, t, 44.85)} size={50} /></> },
    { line: 21, hide: ["akira"], frame: { kind: "cam", cam: cam([3.4, 3.2, 6.8], [3.6, 1.0, 11.3], 30), cam1: cam([3.4, 3.0, 7.4], [3.7, 1.0, 11.4], 28) },
      overlay: (t, _c, ctx) => <><RedG /><Gold text="SHE BACKS UP AGAINST THE WALL" x={640} y={640} t={t} at={rel(ctx, t, 46.0)} size={44} white /></> },
    // track with Akira walking in; stops when he stops; shovel planted
    { line: 22, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([-0.5, 1.5, 9.0], [-1.0, 1.2, 7.4], 40), cam1: cam([2.0, 1.5, 8.2], [3.3, 1.2, 10.6], 40) },
      overlay: (t, _c, ctx) => <><RedG /><Gold text="YOU WALK IN FRONT OF HER" x={640} y={640} t={t} at={rel(ctx, t, 48.2)} size={44} white /></> },
    { line: 23, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([3.3, 1.3, 8.6], [3.4, 1.0, 10.75], 34) }, overlay: (t, _c, ctx) => <><RedG /><Gold text="SHOVEL." x={640} y={110} t={t} at={rel(ctx, t, 49.4)} size={60} /></> },
    { line: 24, frame: INS, overlay: (t, _c, ctx) => <><EmptyHook t={t} /><Gold text="NO LANTERN." x={640} y={110} t={t} at={rel(ctx, t, 50.0)} size={60} /></> },
    { line: 25, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([3.6, 0.35, 8.9], [3.4, 1.7, 10.75], 44) }, overlay: (t, _c, ctx) => <><RedG /><Gold text="NO MAGIC." x={640} y={110} t={t} at={rel(ctx, t, 51.1)} size={60} /></> },
    // the breath oner: Akira foreground left, Lyra behind his shoulder right; slight low angle
    { line: 26, act: { akira: "shovel" }, expr: { lyra: "sad" }, frame: { kind: "cam", cam: cam([2.5, 1.35, 8.9], [3.5, 1.55, 11.0], 28), cam1: cam([2.55, 1.35, 9.1], [3.5, 1.55, 11.0], 26) },
      overlay: (t, _c, ctx) => <><RedG /><Gold text="WHY?" x={640} y={110} t={t} at={rel(ctx, t, 52.15)} size={56} until={rel(ctx, t, 52.8)} /><Gold text="I CALLED YOU NOTHING." x={640} y={110} t={t} at={rel(ctx, t, 52.9)} size={48} until={rel(ctx, t, 54.4)} />
        <Gold text="TO SAVE MY GRAVES." x={640} y={640} t={t} at={rel(ctx, t, 54.55)} size={50} until={rel(ctx, t, 56.2)} /><Gold text="I READ YOUR FATHER'S LETTER." x={640} y={640} t={t} at={rel(ctx, t, 56.35)} size={46} /></> },
  ],
};

export const ZERO_A16: Scene[] = [MOON, STAND].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
