import React from "react";
import { Scene, Actor, V3 } from "./engine";
import { Gold, rel, cam, ss, StoneTitle, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";

/**
 * ZERO arc 5 (243.93-312.68 s; public/zero/a05/timeline.json). End of SEQ 2 THE LANTERN.
 * Tobin's punch at the funeral, Pell + Dace shove him into the mud (twice: only a splash) -> the boys soaked on the chapel steps, Squeak on
 * Akira's knee, Dad's dead lantern in his lap, nobody talks -> Grandpa Aldrich Hale walks up the path with a lit lantern of his own: "Bring a
 * shovel." -> golden dusk: THE OLD CEMETERY, 1000 graves nobody visits, the moss -> graves 998, 999 (Mom, Dad), 1000 still empty -> Stone One,
 * the broken crown, the worn-smooth name -> "Keep the moss off anyway." -> the rule: one grave a day, clean it, read the name out loud.
 * Safety: cartoon punch, the second fall is only a splash, split lip = a bruise tone, no red anywhere.
 */
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
const INK = "#151230";
// ------------------------------------------------------------------ 2D inserts
/** puddle-level: a mud splash (the second shove) */
const Splash: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const u = t - at;
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#2A2E3A" />
    <rect x={-40} y={430} width={1360} height={400} fill="#3A3024" />
    <ellipse cx={640} cy={470} rx={560} ry={70} fill="#4A4660" opacity={0.7} />
    {Array.from({ length: 50 }, (_, i) => { const k = ((t * 1.7 + i * 0.07) % 1); return <path key={"r" + i} d={`M ${(i * 131) % 1300} ${-60 + k * 560} l -8 34`} stroke="#DCE6F4" strokeWidth={2} opacity={0.4} />; })}
    {u > 0 && Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (0.1 + 0.8 * (i / 21)), sp = 260 + (i % 5) * 70, x = 640 + Math.cos(a) * sp * u * 1.6, y = 470 - Math.sin(a) * sp * u * 2.2 + 900 * u * u;
      return y < 760 ? <ellipse key={i} cx={x} cy={y} rx={14 + (i % 3) * 6} ry={10 + (i % 4) * 4} fill="#5A4632" stroke={INK} strokeWidth={3} /> : null; })}
    {u > 0 && <ellipse cx={640} cy={470} rx={80 + u * 700} ry={14 + u * 90} fill="none" stroke="#C8D0E0" strokeWidth={5} opacity={Math.max(0, 0.8 - u * 1.4)} />}
  </g>;
};
/** macro over a leaning stone: moss slowly reveals the carved letters under it */
const Moss: React.FC<{ t: number; name?: string; worn?: boolean; drop?: boolean }> = ({ t, name = "AGNES", worn, drop }) => {
  const push = 1 + t * 0.03, sweep = worn ? 0 : 0;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <defs><radialGradient id={worn ? "mWv" : "mMv"} cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#1A1008" stopOpacity={0.6} /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill={worn ? "#A8A49A" : "#8E9088"} />
    {Array.from({ length: 30 }, (_, i) => <circle key={"p" + i} cx={(i * 211) % 1300} cy={(i * 97) % 760} r={4 + (i % 5) * 3} fill="#6E7068" opacity={0.5} />)}
    {worn ? <g>{/* the name, worn almost smooth: faint shallow ghosts of letters */}
      {["M", "?", "R", "?", "N"].map((c, i) => <text key={i} x={380 + i * 130} y={420} fontFamily="Georgia, serif" fontSize={170} fill="#8E8A80" opacity={0.25} textAnchor="middle">{c}</text>)}
      <path d="M 300 300 Q 640 250 980 300" stroke="#C8C4B8" strokeWidth={8} fill="none" opacity={0.5} />
    </g> : <g><text x={640} y={430} fontFamily="Georgia, serif" fontSize={190} fill="#4A4C46" textAnchor="middle" letterSpacing={20}>{name}</text>
      {/* moss over the letters */}
      {Array.from({ length: 26 }, (_, i) => <ellipse key={"m" + i} cx={330 + (i * 47) % 640} cy={330 + ((i * 61) % 160)} rx={60 + (i % 4) * 22} ry={40 + (i % 3) * 16} fill={i % 2 ? "#4E6A34" : "#5E7A3E"} stroke="#2E4220" strokeWidth={3} opacity={0.95 - sweep} />)}</g>}
    {drop && <g><ellipse cx={720} cy={370} rx={16} ry={20} fill="#D8ECFF" stroke={INK} strokeWidth={3} opacity={0.9} /><circle cx={714} cy={362} r={4} fill="#FFFFFF" /></g>}
    <rect x={-40} y={-40} width={1360} height={800} fill={`url(#${worn ? "mWv" : "mMv"})`} />
  </g>;
};
/** the rusted gate of the Old Cemetery, low, weeds, a slow creep through the bars */
const Gate: React.FC<{ t: number }> = ({ t }) => {
  const push = 1 + t * 0.05;
  return <g transform={`translate(640 420) scale(${push}) translate(-640 -420)`}>
    <defs><linearGradient id="gtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8A88B0" /><stop offset="0.6" stopColor="#F0B870" /><stop offset="1" stopColor="#FFD89A" /></linearGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#gtSky)" />
    <path d="M -40 520 Q 300 470 640 500 Q 980 530 1320 480 L 1320 760 L -40 760 Z" fill="#5A6A3A" />
    {Array.from({ length: 14 }, (_, i) => <path key={"gs" + i} d={`M ${80 + i * 90} 520 l 0 -${50 + (i % 4) * 22} l 30 0 l 0 ${50 + (i % 4) * 22}`} fill="#7A7A80" stroke={INK} strokeWidth={4} opacity={0.6} transform={`rotate(${(i % 3 - 1) * 6} ${95 + i * 90} 520)`} />)}
    {/* the gate: two leaves of iron bars, rust, an arch with a scroll */}
    {[-1, 1].map((sd) => <g key={sd} transform={`translate(${640 + sd * 6} 0) scale(${sd} 1)`}>
      {Array.from({ length: 6 }, (_, i) => <g key={i}><path d={`M ${40 + i * 70} 760 L ${40 + i * 70} ${200 + i * 8}`} stroke={INK} strokeWidth={16} /><path d={`M ${40 + i * 70} 760 L ${40 + i * 70} ${200 + i * 8}`} stroke="#6A4A3A" strokeWidth={9} />
        <path d={`M ${30 + i * 70} ${200 + i * 8} L ${40 + i * 70} ${170 + i * 8} L ${50 + i * 70} ${200 + i * 8} Z`} fill="#6A4A3A" stroke={INK} strokeWidth={4} /></g>)}
      <path d="M 20 300 L 420 330 M 20 600 L 420 610" stroke={INK} strokeWidth={14} /><path d="M 20 300 L 420 330 M 20 600 L 420 610" stroke="#7A5A44" strokeWidth={7} />
      {Array.from({ length: 8 }, (_, i) => <circle key={"rs" + i} cx={60 + i * 50} cy={305 + i * 4} r={7} fill="#A8643A" opacity={0.7} />)}</g>)}
    <path d="M 220 210 Q 640 20 1060 210" fill="none" stroke={INK} strokeWidth={18} /><path d="M 220 210 Q 640 20 1060 210" fill="none" stroke="#6A4A3A" strokeWidth={10} />
    {Array.from({ length: 30 }, (_, i) => <path key={"w" + i} d={`M ${(i * 47) % 1300} 760 q ${6 + (i % 3) * 4} -${60 + (i % 5) * 20} ${(i % 2 ? 1 : -1) * 18} -${110 + (i % 4) * 30}`} stroke="#3E5A2A" strokeWidth={7} fill="none" />)}
  </g>;
};
/** steady rain on the frame (same as arc 4) */
const Rain: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => <g>
  <rect x={0} y={0} width={1280} height={720} fill="#5A6A80" opacity={0.18 * k} style={{ mixBlendMode: "multiply" }} />
  {Array.from({ length: 90 }, (_, i) => { const u = ((t * 1.7 + i * 0.0791) % 1), x = ((i * 151) % 1400) - 60 + u * 60, y = -80 + u * 900;
    return <path key={i} d={`M ${x} ${y} l -10 ${38 + (i % 3) * 10}`} stroke="#DCE6F4" strokeWidth={i % 4 ? 1.6 : 2.4} opacity={0.45 * k} />; })}
</g>;
/** warm late light: gold wash + low sun leak + vignette */
const Dusk: React.FC<{ o?: number }> = ({ o = 1 }) => <g opacity={o}>
  <defs><radialGradient id="dkLeak" cx="0.05" cy="0.2" r="0.9"><stop offset="0" stopColor="#FFD08A" stopOpacity={0.5} /><stop offset="1" stopColor="#FFB060" stopOpacity={0} /></radialGradient>
    <radialGradient id="dkVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#2A1408" stopOpacity={0} /><stop offset="1" stopColor="#2A1408" stopOpacity={0.45} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#FFB868" opacity={0.16} style={{ mixBlendMode: "multiply" }} />
  <rect x={0} y={0} width={1280} height={720} fill="url(#dkLeak)" style={{ mixBlendMode: "screen" }} /><rect x={0} y={0} width={1280} height={720} fill="url(#dkVig)" /></g>;

// ------------------------------------------------------------------ the funeral, rain: the punch, the shove
const RAIN = { field: false, rain: true, fresh: true };
const FIGHT: Scene = {
  id: "a5_fight", set: "cemetery", setProps: RAIN, wide: cam([0, 2.0, -2.2], [0, 1.0, 3], 46),
  actors: [
    { id: "tobin", cast: "TOBIN10", at: g(-0.3, 3.0), turn: 0.45, expr: "angry" },
    { id: "garrick", cast: "GARRICK10", at: g(0.45, 3.05), turn: -0.4, expr: "smug" },
    { id: "pell", cast: "PELL10", at: g(1.6, 3.9), turn: -0.3, expr: "angry", walk: [g(1.6, 3.9), g(0.55, 3.45), 4.9, 6.3] },
    { id: "dace", cast: "DACE10", at: g(2.1, 3.4), turn: -0.3, expr: "angry", walk: [g(2.1, 3.4), g(0.75, 2.75), 5.0, 6.4] },
    { id: "akira10", cast: "AKIRA10", at: g(-0.9, 2.2), turn: 0.3, expr: "shock" },
    { id: "bertram", cast: "BERTRAM", at: g(1.2, 4.5), turn: -0.2, expr: "angry" },
    { id: "hetta", cast: "HETTA", at: g(-1.8, 3.4), turn: 0.3, expr: "shock" }, { id: "bram", cast: "BRAM", at: g(-2.6, 4.0), turn: 0.25, expr: "shock" },
  ],
  extras: [{ n: 16, area: [-4.2, 4.2, 4.6, 8], kind: "zmourn", face: [0, 3], seed: 78 }],
  beats: [
    { line: 0, act: { tobin: "punch_L", garrick: { do: "fall", at: 0.35 } }, expr: { garrick: "shock" }, shake: [[0.62, 0.55]],
      frame: { kind: "cam", cam: cam([0.1, 1.0, 1.3], [0.08, 0.85, 3.0], 36) }, overlay: (t) => <Rain t={t} /> },
    // deadpan lock: Tobin staring at his own fist
    { line: 1, act: { tobin: "stare_fist", garrick: "fall" }, expr: { tobin: "shock" }, frame: { kind: "cam", cam: cam([-0.32, 0.92, 1.85], [-0.3, 0.88, 3.0], 30) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="NEVER HIT ANYONE IN HIS LIFE" x={640} y={160} t={t} at={rel(ctx, t, 2.4)} size={46} /></> },
    // low track as Pell + Dace step in (looming)
    { line: 2, act: { garrick: "fall", tobin: "stare_fist" }, expr: { pell: "angry", dace: "angry" }, hide: ["hetta", "bram"],
      frame: { kind: "cam", cam: cam([1.9, 0.45, 1.2], [0.8, 0.95, 3.4], 40), cam1: cam([1.2, 0.5, 1.0], [0.5, 1.0, 3.3], 38) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="PELL" x={1000} y={170} t={t} at={rel(ctx, t, 5.49)} size={60} /><Gold text="DACE" x={760} y={170} t={t} at={rel(ctx, t, 5.99)} size={60} /></> },
    // high lock for the shove (bullying = high angle)
    { line: 2, at: 0.52, act: { pell: { do: "shove", at: 0.0 }, dace: { do: "shove", at: 0.05 }, tobin: { do: "fall", at: 0.18 } }, expr: { tobin: "shock" }, hide: ["hetta", "bram"],
      frame: { kind: "cam", cam: cam([0.25, 3.0, 1.4], [0.1, 0.3, 3.0], 40) }, overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="FACE FIRST INTO THE MUD" x={640} y={630} t={t} at={rel(ctx, t, 7.3)} size={42} white /></> },
    { line: 3, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Splash t={t} at={rel(ctx, t, 8.95)} /><Gold text="TWICE." x={640} y={180} t={t} at={rel(ctx, t, 8.9)} size={80} /></> },
  ],
};
// ------------------------------------------------------------------ the chapel steps, still raining
const CH: V3 = [-9, 0, 7];
const STEP_Y = cemY(-9, 7) - 0.06, STEP_Z = 7 + 3.63, HY = STEP_Y + 0.82;
const STEPS: Scene = {
  id: "a5_steps", set: "cemetery", setProps: { ...RAIN, chapelNear: CH }, wide: cam([-9, 3, 18], [-9, 1, 10], 44),
  actors: [
    { id: "akira10", cast: "AKIRA10", at: [-9.42, STEP_Y, STEP_Z], turn: 0.15, expr: "flat" },
    { id: "tobin", cast: "TOBIN10", at: [-8.62, STEP_Y, STEP_Z], turn: -0.15, expr: "sad" },
    { id: "squeak", cast: "SQUEAK", at: [-9.3, STEP_Y + 0.42, STEP_Z + 0.3], turn: 0.4 },
    { id: "grandpa", cast: "GRANDPA", at: g(-8.0, 21.5), turn: 0, expr: "flat", walk: [g(-8.0, 21.5), g(-8.3, 13.1), 18.2, 25.9] },
  ],
  beats: [
    // high wide creep down to two small boys
    { line: 4, act: { akira10: "sit_lantern_out", tobin: "sit" }, hide: ["squeak"], frame: { kind: "cam", cam: cam([-9.0, 6.5, 19.5], [-9.0, 0.8, 10.3], 42), cam1: cam([-9.0, 4.2, 16.2], [-9.0, 0.7, 10.5], 40) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="the chapel steps" x={640} y={630} t={t} at={rel(ctx, t, 11.31)} size={44} white /></> },
    // the long hold: Akira left, Tobin right, Squeak climbs onto the knee, the dark lantern in his lap
    { line: 5, act: { akira10: "sit_lantern_out", tobin: "sit" }, expr: { tobin: "sad" }, hide: ["squeak"], frame: { kind: "cam", cam: cam([-9.02, HY + 0.15, 13.3], [-9.02, HY, STEP_Z], 30), cam1: cam([-9.02, HY + 0.14, 13.0], [-9.02, HY, STEP_Z], 29) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="a split lip" x={900} y={630} t={t} at={rel(ctx, t, 13.9)} size={40} white /></> },
    { line: 6, act: { akira10: "sit_lantern_out", tobin: "sit" }, frame: { kind: "cam", cam: cam([-9.25, HY, 12.0], [-9.3, HY - 0.15, STEP_Z], 28), cam1: cam([-9.25, HY, 11.8], [-9.3, HY - 0.15, STEP_Z], 27) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="SQUEAK" x={900} y={170} t={t} at={rel(ctx, t, 15.5)} size={56} /></> },
    { line: 7, act: { akira10: "sit_lantern_out", tobin: "sit" }, frame: { kind: "cam", cam: cam([-9.02, HY + 0.15, 13.3], [-9.02, HY, STEP_Z], 30) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="nobody talks" x={640} y={630} t={t} at={rel(ctx, t, 17.0)} size={44} white /></> },
    // over the boys' shoulders: one warm lantern grows down the blue path
    { line: 8, act: { akira10: "sit_lantern_out", tobin: "slump", grandpa: "carry_lantern" }, frame: { kind: "cam", cam: cam([-9.0, 1.05, 9.9], [-8.2, 1.0, 18.0], 40), cam1: cam([-9.0, 1.05, 9.9], [-8.25, 1.0, 16.0], 38) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="a lantern of his own" x={640} y={630} t={t} at={rel(ctx, t, 19.7)} size={42} white /></> },
    // eye-level track with the name card; the camera stops dead when he stops
    { line: 9, act: { grandpa: "carry_lantern" }, frame: { kind: "cam", cam: cam([-6.5, 1.35, 15.2], [-8.05, 1.3, 18.2], 36), cam1: cam([-6.7, 1.35, 13.6], [-8.15, 1.3, 16.0], 36) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="ALDRICH HALE" x={640} y={170} t={t} at={rel(ctx, t, 21.55)} size={70} sub="YOUR MOM'S FATHER" /></> },
    { line: 11, act: { grandpa: "carry_lantern" }, frame: { kind: "cam", cam: cam([-6.8, 1.3, 11.6], [-8.2, 1.25, 14.4], 36) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="GROUNDSKEEPER OF THE OLD CEMETERY" x={640} y={170} t={t} at={rel(ctx, t, 24.1)} size={44} /></> },
    // Akira waits for "sorry"
    { line: 12, act: { akira10: "sit_lantern_out", grandpa: "carry_lantern" }, expr: { akira10: "worried" }, frame: { kind: "cam", cam: cam([-9.15, HY + 0.05, 12.2], [-9.42, HY, STEP_Z], 28), cam1: cam([-9.2, HY + 0.05, 11.85], [-9.42, HY, STEP_Z], 25) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="he doesn't say sorry" x={640} y={630} t={t} at={rel(ctx, t, 26.4)} size={42} white /></> },
    // Grandpa MCU lipsync, from the boys' seated eyeline
    { line: 14, act: { grandpa: "lantern_up" }, expr: { grandpa: "flat" }, frame: { kind: "cam", cam: cam([-8.9, 0.95, 11.6], [-8.3, 1.38, 13.1], 30), cam1: cam([-8.88, 0.95, 11.75], [-8.3, 1.4, 13.1], 28) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="BRING A SHOVEL." x={640} y={630} t={t} at={rel(ctx, t, 28.85)} size={64} /></> },
  ],
};
// ------------------------------------------------------------------ the Old Cemetery at golden dusk
const AY = cemY(0.55, 2.1);
const DUSK = { field: false, dusk: true, fresh: true, blank: true, chapelNear: CH };
const YARD: Actor[] = [
  { id: "grandpa", cast: "GRANDPA", at: g(-1.15, 1.9), turn: 0.3, expr: "flat" },
  { id: "akira10", cast: "AKIRA10", at: g(0.55, 2.1), turn: -0.25, expr: "flat" },
];
const OLD: Scene = {
  id: "a5_old", set: "cemetery", setProps: DUSK, wide: cam([0, 8, 22], [0, 0, 0], 50), actors: YARD,
  beats: [
    // pattern break: blue rain -> gold dusk, 20mm crane over the chapel ridge, the card
    { line: 16, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([-9.0, 9.5, 14.5], [-6, 2, -4], 56), cam1: cam([-6.0, 7.5, 10.0], [-2, 0.5, -8], 56) },
      overlay: (t, _c, ctx) => <><Dusk /><StoneTitle t={t} at={rel(ctx, t, 31.4)} text="THE OLD CEMETERY" x={640} y={170} size={74} /></> },
    { line: 17, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([6, 11, 16], [0, 0, -10], 56), cam1: cam([3, 13, 12], [0, 0, -12], 56) },
      overlay: (t, _c, ctx) => <><Dusk /><Odometer t={t} at={rel(ctx, t, 33.97)} x={640} y={330} size={130} target={1000} sub="GRAVES NOBODY VISITS" /></> },
    { line: 18, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Gate t={t - rel(ctx, t, 36.6)} /><Dusk o={0.6} />
      <Gold text="the stones lean like tired" x={640} y={630} t={t} at={rel(ctx, t, 37.35)} size={42} white until={rel(ctx, t, 38.9)} /></> },
    { line: 18, at: 0.55, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Moss t={t} /><Dusk o={0.5} /><Gold text="THE NAMES ARE UNDER THE MOSS" x={640} y={630} t={t} at={rel(ctx, t, 39.5)} size={46} /></> },
    // the last row: one slow pan Mom -> Dad -> the empty plot
    { line: 19, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([-1.6, 1.0, -2.3], [-0.6, 0.5, 0.4], 36), cam1: cam([-1.2, 1.0, -2.2], [-0.6, 0.5, 0.4], 36) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="the last row" x={640} y={630} t={t} at={rel(ctx, t, 41.0)} size={44} white /></> },
    { line: 20, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([-0.75, 1.0, -2.0], [-0.75, 0.55, 0.3], 34), cam1: cam([0.75, 1.0, -2.0], [0.75, 0.55, 0.3], 34), cam2: cam([2.25, 0.95, -1.8], [2.25, 0.4, 0.3], 34), mid: 0.36 },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="998" x={640} y={170} t={t} at={rel(ctx, t, 43.31)} until={rel(ctx, t, 44.25)} size={80} />
        <Gold text="999" x={640} y={170} t={t} at={rel(ctx, t, 44.71)} until={rel(ctx, t, 46.2)} size={80} /><Gold text="1000" x={640} y={170} t={t} at={rel(ctx, t, 46.25)} size={80} />
        <Gold text="still empty" x={640} y={630} t={t} at={rel(ctx, t, 47.2)} size={44} white /></> },
    // Stone One: push, tilt to the broken crown, macro on the worn name
    { line: 23, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([0.9, 2.3, 2.4], [0, 1.5, -4.5], 36), cam1: cam([0.45, 2.1, -0.4], [0, 1.7, -4.5], 32) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="the oldest stone of all" x={640} y={630} t={t} at={rel(ctx, t, 48.4)} size={42} white /></> },
    { line: 24, hide: ["grandpa", "akira10"], frame: { kind: "cam", cam: cam([0.3, 1.5, -1.6], [0, 1.4, -4.5], 34), cam1: cam([0.25, 2.2, -2.6], [0, 2.45, -4.5], 30) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="STONE ONE" x={640} y={600} t={t} at={rel(ctx, t, 50.7)} until={rel(ctx, t, 51.85)} size={70} /><Gold text="a broken crown" x={640} y={600} t={t} at={rel(ctx, t, 51.93)} size={46} white /></> },
    { line: 26, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Moss t={t} worn drop /><Dusk o={0.5} />
      <Gold text="worn smooth by a thousand years" x={640} y={630} t={t} at={rel(ctx, t, 54.5)} size={44} white /></> },
    // Grandpa: frame-left, Akira frame-right
    { line: 27, act: { grandpa: "lantern_up" }, expr: { grandpa: "flat", akira10: "flat" }, frame: { kind: "cam", cam: cam([-0.55, 1.25, 4.4], [-0.6, 1.2, 1.9], 34), cam1: cam([-0.85, 1.32, 3.6], [-1.15, 1.35, 1.9], 28) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="nobody remembers" x={640} y={630} t={t} at={rel(ctx, t, 57.6)} size={42} white /></> },
    { line: 28, act: { grandpa: "lantern_up" }, frame: { kind: "cam", cam: cam([-0.95, 1.3, 3.35], [-1.15, 1.35, 1.9], 27), cam1: cam([-1.0, 1.32, 3.2], [-1.15, 1.37, 1.9], 25) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="KEEP THE MOSS OFF ANYWAY." x={640} y={630} t={t} at={rel(ctx, t, 60.35)} size={50} /></> },
    // the rule: pan along his pointing arm down row one
    { line: 29, act: { grandpa: "point_low" }, frame: { kind: "cam", cam: cam([-0.3, 1.6, 5.0], [-0.4, 0.9, 1.6], 40), cam1: cam([-2.4, 1.4, 4.4], [-4.5, 0.6, 1.0], 40) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="THE RULE" x={640} y={170} t={t} at={rel(ctx, t, 62.6)} until={rel(ctx, t, 64.2)} size={60} />
        <Gold text="ONE GRAVE A DAY" x={640} y={170} t={t} at={rel(ctx, t, 64.31)} until={rel(ctx, t, 65.6)} size={56} /><Gold text="CLEAN IT" x={640} y={250} t={t} at={rel(ctx, t, 65.71)} size={50} /></> },
    // the arc's one CU: Akira on "name" (echo of Mom's "say our names")
    { line: 32, expr: { akira10: "worried" }, frame: { kind: "cam", cam: cam([0.62, AY + 1.0, 3.4], [0.55, AY + 0.98, 2.1], 30), cam1: cam([0.6, AY + 1.0, 3.05], [0.55, AY + 1.0, 2.1], 24) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="READ THE NAME OUT LOUD" x={640} y={170} t={t} at={rel(ctx, t, 66.5)} size={54} /></> },
    { line: 33, act: { grandpa: "lantern_up" }, frame: { kind: "cam", cam: cam([-0.95, 1.3, 3.35], [-1.15, 1.35, 1.9], 27) }, overlay: () => <Dusk /> },
  ],
};

export const ZERO_A05: Scene[] = [FIGHT, STEPS, OLD].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
