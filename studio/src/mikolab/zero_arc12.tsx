import React from "react";
import { Scene, Actor, V3, CAST, SetId } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { PODIUM } from "./zero_sets";
import "./zero_cast";
import { houndCharge } from "./zero_cast_ag";

/**
 * ZERO arc 12 (683.84-775.56 s; public/zero/a12/timeline.json). SEQ 5 THE GROUNDSKEEPER'S BOY.
 * The arena after the hounds lay down: Hollis stands, looks at Vane, "Disqualified." Odile objects, "Sit down, Odile." Anselm looks at his
 * shoes, Lyra stops clapping -> one week later, a notice; Vane reads it to the square: the Red Moon is four years away, the 1000 unvisited
 * dead will be raised by force under the banners of Vane and Thorne -> Grandpa's lantern creaks -> Thorne: Lyra will marry Garrick Vane ->
 * the whisper ("defend that boy and I burn his cemetery") -> Garrick: "what is he to you?" -> "He's just the groundskeeper's boy." -> the
 * crowd laughs, Akira walks past her, stops: "Your lily on 412 is dying. Change the water."
 * Colour rule: no red/crimson sky or moon (Red Moon only from 13:30); the HUD is bone white. No fire shown for the burn threat.
 */
// the adults with the speaker names the voice timeline uses
const alias = (id: string, from: string, speaker: string) => { if (!CAST[id] && CAST[from]) CAST[id] = { ...CAST[from], speaker }; return id; };
const VANE = alias("VANE_SPK", "BERTRAM", "COUNCILOR VANE"), ODILE = alias("ODILE_SPK", "ODILE", "DAME ODILE"), THORNE = alias("THORNE_SPK", "CASSIUS", "LORD THORNE");
const INK = "#151230";
// ------------------------------------------------------------------ 2D inserts
/** the judges' scroll: the quill strikes the name out */
const Scroll: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const u = Math.max(0, Math.min(1, (t - at) / 0.35)), push = 1 + t * 0.03;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#5A3A24" />
    <path d="M 220 120 L 1060 110 L 1070 620 L 210 630 Z" fill="#EEE2C6" stroke={INK} strokeWidth={7} />
    <text x={640} y={210} fontFamily="Georgia, serif" fontSize={44} fill="#3A2A1A" textAnchor="middle" fontWeight={700} letterSpacing={6}>THE TRIALS</text>
    {["P. ASHGROVE", "D. FENWICK", "A. MARROW", "G. VANE"].map((n, i) => <text key={n} x={330} y={310 + i * 80} fontFamily="Georgia, serif" fontSize={48} fill="#3A2A1A">{n}</text>)}
    {u > 0 && <path d={`M 316 455 L ${316 + 330 * u} ${448 - 6 * u}`} stroke="#1A1218" strokeWidth={11} strokeLinecap="round" />}
    {u >= 1 && <text x={760} y={470} fontFamily="'Arial Black', Arial, sans-serif" fontSize={46} fill="#1A1218" transform="rotate(-6 760 470)">DISQUALIFIED</text>}
    <g transform={`translate(${330 + 330 * u} ${440 - 6 * u}) rotate(-35)`}><path d="M 0 0 L 16 -40 Q 60 -230 130 -330 Q 40 -180 26 -36 Z" fill="#F4F0E6" stroke={INK} strokeWidth={5} /><path d="M 0 0 L 14 -30" stroke="#1A1218" strokeWidth={6} /></g>
  </g>;
};
/** a new notice on the chapel door: wax seal (Vane gold), hammer tap */
const Notice: React.FC<{ t: number; tap: number }> = ({ t, tap }) => {
  const k = Math.exp(-Math.max(0, t - tap) * 14) * (t > tap ? 1 : 0), push = 1 + t * 0.03;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360) translate(${k * 5 * Math.sin(t * 90)} 0)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#4A3220" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-40 + i * 160} y={-40} width={156} height={800} fill={i % 2 ? "#5A3E28" : "#52382A"} stroke="#2A1A10" strokeWidth={5} />)}
    <g transform="translate(640 360) rotate(1.5)">
      <path d="M -290 -260 L 296 -254 L 290 260 L -296 254 Z" fill="#F0E6CC" stroke={INK} strokeWidth={6} />
      <text x={0} y={-150} fontFamily="Georgia, serif" fontSize={52} fill="#1A1820" textAnchor="middle" fontWeight={700} letterSpacing={5}>BY ORDER OF</text>
      <text x={0} y={-80} fontFamily="Georgia, serif" fontSize={62} fill="#1A1820" textAnchor="middle" fontWeight={700} letterSpacing={6}>THE COUNCIL</text>
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M -220 ${-10 + i * 46} L ${200 - (i % 2) * 60} ${-10 + i * 46}`} stroke="#6A6058" strokeWidth={8} strokeLinecap="round" />)}
      <circle cx={170} cy={190} r={52} fill="#C89A2A" stroke={INK} strokeWidth={5} /><text x={170} y={210} fontFamily="Georgia, serif" fontSize={56} fill="#7A5A10" textAnchor="middle" fontWeight={700}>V</text>
      <circle cx={-270} cy={-236} r={11} fill="#6A6E78" stroke={INK} strokeWidth={4} />
    </g>
    {t < tap + 0.4 && (() => { const d = tap - t, a = d > 0 ? Math.min(1, d / 0.3) * 40 : Math.min(1, -d / 0.25) * 30;
      return <g transform={`translate(380 140) rotate(${-a}) scale(-1 1)`}><rect x={-10} y={0} width={20} height={240} fill="#7A5A3A" stroke={INK} strokeWidth={5} /><rect x={-60} y={-30} width={100} height={46} rx={6} fill="#5A5E68" stroke={INK} strokeWidth={5} /></g>; })()}
  </g>;
};
/** grave 412: a white lily in a water jar, drooping (the setup for the last line) */
const Lily: React.FC<{ t: number; droop?: number }> = ({ t, droop = 1 }) => {
  const push = 1 + t * 0.03, bend = 28 * droop;
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}>
    <defs><linearGradient id="lySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8C8D8" /><stop offset="1" stopColor="#E8E4D4" /></linearGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#lySky)" />
    <path d="M -40 560 Q 640 520 1320 560 L 1320 760 L -40 760 Z" fill="#6A7A4A" />
    <g transform="translate(470 0)"><path d="M -200 600 L -200 230 Q -200 120 0 110 Q 200 120 200 230 L 200 600 Z" fill="#A8A89E" stroke={INK} strokeWidth={8} />
      <text x={0} y={250} fontFamily="Georgia, serif" fontSize={96} fill="#5A5A52" textAnchor="middle" fontWeight={700}>412</text>
      {[0, 1, 2].map((i) => <path key={i} d={`M -120 ${320 + i * 50} L 120 ${320 + i * 50}`} stroke="#8A8A80" strokeWidth={9} strokeLinecap="round" />)}</g>
    <g transform="translate(820 600)">
      <path d="M -60 0 L -70 -130 Q 0 -150 70 -130 L 60 0 Z" fill="#C8D8E0" stroke={INK} strokeWidth={6} opacity={0.9} />
      <rect x={-62} y={-60} width={124} height={56} fill="#9AB0B8" opacity={0.5} />
      <path d={`M 0 -130 Q 10 -260 ${40 + bend} ${-300 + bend * 2}`} stroke="#4E7A34" strokeWidth={9} fill="none" />
      <g transform={`translate(${40 + bend} ${-300 + bend * 2}) rotate(${80 + bend * 2})`}>
        {[-1, 0, 1].map((k) => <path key={k} d={`M 0 0 Q ${k * 34} -40 ${k * 26} -90 Q ${k * 8} -50 0 0 Z`} fill="#F4F0E4" stroke={INK} strokeWidth={4} />)}
        <path d="M -6 0 Q 0 -30 6 0" fill="#E8C860" /></g>
      <path d="M -10 -200 Q -60 -230 -70 -190 Q -40 -190 -10 -200 Z" fill="#6A8A44" stroke={INK} strokeWidth={4} />
      {[0, 1].map((i) => <ellipse key={i} cx={30 - i * 60} cy={-6} rx={18} ry={6} fill="#D8CCA8" stroke={INK} strokeWidth={3} opacity={0.9} />)}</g>
  </g>;
};
/** hats thrown up over the cheering square */
const Hats: React.FC<{ t: number; at: number }> = ({ t, at }) => { const u = t - at; if (u < 0) return null;
  return <g>{Array.from({ length: 14 }, (_, i) => { const x = 80 + i * 86 + Math.sin(i * 2.3) * 30, y = 720 - u * (520 + (i % 4) * 90) + u * u * 420, r = u * (200 + i * 30);
    return y < 760 ? <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M -26 8 L 26 8 L 18 -8 Q 0 -22 -18 -8 Z" fill={["#5A4030", "#3E4A5A", "#6A3A2A", "#4A5A3A"][i % 4]} stroke={INK} strokeWidth={4} /></g> : null; })}</g>; };
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;

// ------------------------------------------------------------------ the arena: the verdict
const AK: V3 = [2.0, 0, 0.15];
const HOUNDS: Actor[] = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2 + 0.1, r = 2.6 + (i % 3) * 1.1;
  return { id: "hd" + i, cast: houndCharge(-5, -4), at: [AK[0] + Math.cos(a) * r, 0, AK[2] + Math.sin(a) * r] as V3, turn: Math.cos(a) > 0 ? -1 : 1 }; });
const ARENA: Scene = {
  id: "a12_arena", set: "trials" as SetId, setProps: { gateOpenAt: -10, shovelPlanted: true }, light: [-10, 18, 12],
  wide: cam([0, 7.5, 13.0], [0, 1.0, -1.0], 48),
  actors: [
    { id: "akira", cast: "AKIRA14", at: AK, turn: -0.2, expr: "flat" },
    { id: "odile", cast: ODILE, at: [-1.45, 0.5, -7.2], turn: 0.1, expr: "angry" },
    { id: "hollis", cast: "HOLLIS", at: [0.0, 0.5, -7.2], turn: 0, expr: "flat" },
    { id: "anselm", cast: "ANSELM", at: [1.45, 0.5, -7.2], turn: -0.1, expr: "worried" },
    { id: "vane", cast: VANE, at: [6.4, 2.2, -6.0], turn: -0.3, expr: "smug" },
    { id: "cassius", cast: THORNE, at: [-6.5, 2.2, -6.1], turn: 0.35, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: [-5.6, 2.2, -5.8], turn: 0.35, expr: "happy" },
    ...HOUNDS,
  ],
  beats: [
    // PATTERN BREAK: god's-eye, Akira tiny in a ring of sleeping hounds, crane down toward the awning
    { line: 0, act: { hollis: "present" }, frame: { kind: "cam", cam: cam([2.0, 30, 0.8], [2.0, 0, 0.1], 40), cam1: cam([1.6, 11, 9], [0.6, 1.2, -5], 48) },
      overlay: (t, _c, ctx) => <Gold text="MAGISTRATE HOLLIS" x={640} y={140} t={t} at={rel(ctx, t, 0.9)} size={60} /> },
    { line: 1, frame: { kind: "cam", cam: cam([2.7, 5.6, 3.8], [2.0, 0.4, 0.15], 34) }, overlay: (t, _c, ctx) => <Gold text="he doesn't look at you" x={640} y={640} t={t} at={rel(ctx, t, 2.3)} size={42} white /> },
    // 135mm tribunal: pan along his eyeline to Vane in his box
    { line: 2, frame: { kind: "cam", cam: cam([1.2, 2.4, 9], [0, 1.95, -7.2], 12), cam1: cam([1.2, 2.4, 9], [6.4, 3.5, -6.0], 12) },
      overlay: (t, _c, ctx) => <Gold text="COUNCILOR VANE" x={640} y={140} t={t} at={rel(ctx, t, 4.0)} size={56} /> },
    { line: 3, act: { hollis: "palm_out" }, frame: { kind: "cam", cam: cam([0, 1.98, -4.4], [0, 1.98, -7.2], 30), cam1: cam([0, 1.98, -4.9], [0, 1.98, -7.2], 30) },
      overlay: (t, _c, ctx) => <><Gold text="NO STAFF SWUNG" x={640} y={140} t={t} at={rel(ctx, t, 4.9)} until={rel(ctx, t, 6.4)} size={52} /><Gold text="NO SPELL CAST" x={640} y={140} t={t} at={rel(ctx, t, 6.5)} size={52} /></> },
    { line: 5, frame: { kind: "cam", cam: cam([0, 1.98, -4.9], [0, 1.98, -7.2], 30), cam1: cam([0, 1.98, -5.4], [0, 1.98, -7.2], 30) },
      overlay: (t, _c, ctx) => <Gold text="A FORBIDDEN CHARM" x={640} y={140} t={t} at={rel(ctx, t, 8.9)} size={56} /> },
    { line: 6, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <Scroll t={t} at={rel(ctx, t, 10.7)} /> },
    // Odile objects: three-shot for geography, then her MCU
    { line: 7, act: { odile: "palm_out" }, frame: { kind: "cam", cam: cam([0, 1.7, -2.2], [0, 1.5, -7.2], 42) },
      overlay: (t, _c, ctx) => <Gold text="DAME ODILE" x={300} y={140} t={t} at={rel(ctx, t, 11.8)} size={52} /> },
    { line: 8, act: { odile: "fist_chest" }, frame: { kind: "cam", cam: cam([-1.45, 1.92, -4.8], [-1.45, 1.92, -7.2], 30), cam1: cam([-1.45, 1.92, -5.2], [-1.45, 1.92, -7.2], 30) },
      overlay: (t, _c, ctx) => <Gold text="30 TRIALS" x={640} y={140} t={t} at={rel(ctx, t, 14.6)} size={58} sub="NEVER SEEN THAT" /> },
    // Hollis doesn't even turn his head
    { line: 10, expr: { hollis: "flat" }, frame: { kind: "cam", cam: cam([0, 1.98, -4.6], [0, 1.98, -7.2], 30) },
      overlay: (t, _c, ctx) => <Gold text="SIT DOWN, ODILE." x={640} y={640} t={t} at={rel(ctx, t, 17.85)} size={54} /> },
    // Anselm looks at his shoes: tilt down
    { line: 11, act: { anselm: "look_shoes" }, frame: { kind: "cam", cam: cam([1.45, 1.75, -5.0], [1.45, 1.6, -7.2], 32), cam1: cam([1.45, 1.6, -5.2], [1.45, 0.7, -7.2], 32) },
      overlay: (t, _c, ctx) => <Gold text="BROTHER ANSELM" x={640} y={640} t={t} at={rel(ctx, t, 20.1)} size={52} /> },
    // the silent stands: land on Lyra lowering her hands
    { line: 12, act: { lyra: "clasp" }, expr: { lyra: "worried" }, frame: { kind: "cam", cam: cam([-1.2, 3.4, 4.2], [-2.5, 2.6, -7.5], 30), cam1: cam([-2.6, 3.3, 2.0], [-5.6, 3.1, -5.8], 26) },
      overlay: (t, _c, ctx) => <Gold text="nobody else argued" x={640} y={640} t={t} at={rel(ctx, t, 22.2)} size={42} white until={rel(ctx, t, 23.3)} /> },
    { line: 13, act: { lyra: "clasp" }, expr: { lyra: "worried" }, frame: { kind: "cam", cam: cam([-4.5, 3.3, -3.2], [-5.6, 3.1, -5.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="not out loud" x={640} y={640} t={t} at={rel(ctx, t, 23.45)} size={42} white /> },
  ],
};
// ------------------------------------------------------------------ one week later: the notice, the square
const PY = PODIUM[1], PZ = PODIUM[2];
const SQ = { time: "day", podium: 46.3 };
const AKS: V3 = [-1.2, 0, -16.6], GPS: V3 = [-2.05, 0, -16.2], AKSTOP: V3 = [1.1, 0, -19.1];
const LYRA: V3 = [3.4, PY, PZ - 0.2], GARR: V3 = [2.6, PY, PZ - 0.3], VANEP: V3 = [1.3, PY, PZ - 0.3], THOR: V3 = [4.3, PY, PZ - 0.3];
const SQUARE: Scene = {
  id: "a12_square", set: "town", setProps: SQ, wide: cam([-0.5, 2.0, -9.5], [2.4, 1.8, -21.6], 44),
  actors: [
    { id: "akira", cast: "AKIRA14", at: AKS, turn: 0.35, expr: "flat", walk: [AKS, AKSTOP, 85.3, 86.65] },
    { id: "grandpa", cast: "GRANDPA", at: GPS, turn: 0.35, expr: "flat" },
    { id: "vane", cast: VANE, at: VANEP, turn: 0.2, expr: "smug" },
    { id: "garrick", cast: "GARRICK14", at: GARR, turn: 0.1, expr: "smug" },
    { id: "lyra", cast: "LYRA14", at: LYRA, turn: -0.1, expr: "flat" },
    { id: "thorne", cast: THORNE, at: [5.0, PY, PZ - 0.6], turn: -0.3, expr: "flat", walk: [[5.0, PY, PZ - 0.6], THOR, 53.4, 55.4] },
    { id: "pell", cast: "PELL14", at: [5.9, 0, -19.4], turn: -0.4, expr: "smug" },
    { id: "dace", cast: "DACE14", at: [6.6, 0, -18.9], turn: -0.4, expr: "smug" },
    { id: "tobin", cast: "TOBIN14", at: [-2.9, 0, -15.6], turn: 0.4, expr: "worried" },
  ],
  extras: [{ n: 26, area: [-5.5, -0.3, -19.4, -17.0], kind: "zero", face: [2.4, -21.6], seed: 120 }, { n: 22, area: [3.7, 7.8, -19.4, -17.2], kind: "zero", face: [2.4, -21.6], seed: 121 }],
  beats: [
    { line: 14, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Notice t={t} tap={rel(ctx, t, 24.7)} /><Gold text="ONE WEEK LATER" x={640} y={110} t={t} at={rel(ctx, t, 24.4)} size={60} /></> },
    // crane down from the clock tower into the square; Vane on the platform with the notice
    { line: 15, act: { vane: "read" }, hide: ["thorne"], frame: { kind: "cam", cam: cam([1.0, 16, -14], [1.5, 6, -26], 48), cam1: cam([-0.5, 3.0, -9.5], [2.0, 1.8, -21.0], 44) },
      overlay: (t, _c, ctx) => <Gold text="COUNCILOR BERTRAM VANE" x={640} y={140} t={t} at={rel(ctx, t, 28.6)} size={52} /> },
    // low creep on Vane
    { line: 16, act: { vane: "read" }, hide: ["thorne"], frame: { kind: "cam", cam: cam([1.0, 1.4, -19.1], [1.3, 2.4, PZ - 0.3], 34), cam1: cam([1.05, 1.5, -19.5], [1.3, 2.45, PZ - 0.3], 32) },
      overlay: (t, _c, ctx) => <HUD t={t} at={rel(ctx, t, 31.0)} text="RED MOON IN: 4 YEARS" /> },
    // Akira + Grandpa, eye level
    { line: 17, hide: ["thorne"], frame: { kind: "cam", cam: cam([-1.0, 1.45, -13.6], [-1.6, 1.3, -16.4], 34) },
      overlay: (t, _c, ctx) => <Gold text="AN ARMY" x={640} y={140} t={t} at={rel(ctx, t, 34.0)} size={60} /> },
    // cutaway: the drooping lily on 412 under "nobody visits"
    { line: 18, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Lily t={t} droop={0.6} /><Gold text="1,000 DEAD" x={640} y={110} t={t} at={rel(ctx, t, 35.6)} size={60} sub="NOBODY VISITS" /></> },
    { line: 19, act: { vane: "point_up" }, hide: ["thorne"], frame: { kind: "cam", cam: cam([1.6, 1.2, -19.1], [1.3, 2.4, PZ - 0.3], 32), cam1: cam([1.5, 1.3, -19.5], [1.3, 2.45, PZ - 0.3], 30) },
      overlay: (t, _c, ctx) => <><Gold text="EVERY GRAVE OPENED" x={640} y={140} t={t} at={rel(ctx, t, 40.2)} size={54} /><Gold text="EVERY ONE RAISED" x={640} y={210} t={t} at={rel(ctx, t, 43.9)} size={46} /></> },
    { line: 21, act: { vane: "fists" }, hide: ["thorne"], shake: [[44.75, 0.3]], frame: { kind: "cam", cam: cam([1.3, 2.1, -19.6], [1.3, 2.2, PZ - 0.3], 30) },
      overlay: (t, _c, ctx) => <Gold text="BY FORCE." x={640} y={640} t={t} at={rel(ctx, t, 44.7)} size={70} /> },
    // tilt up to the banners unrolling
    { line: 22, hide: ["thorne"], frame: { kind: "cam", cam: cam([2.4, 1.6, -15.0], [2.4, 2.0, PZ], 40), cam1: cam([2.4, 1.6, -15.0], [2.4, 4.0, PZ], 40) },
      overlay: (t, _c, ctx) => <><Gold text="VANE" x={300} y={140} t={t} at={rel(ctx, t, 47.3)} size={60} /><Gold text="THORNE" x={980} y={140} t={t} at={rel(ctx, t, 48.0)} size={60} /></> },
    // Grandpa grips the lantern
    { line: 23, act: { grandpa: "hold_lantern" }, hide: ["thorne"], frame: { kind: "cam", cam: cam([-2.3, 1.4, -14.4], [-2.05, 1.3, -16.2], 30), cam1: cam([-2.25, 1.35, -14.9], [-2.05, 1.2, -16.2], 27) },
      overlay: (t, _c, ctx) => <Gold text="the handle creaks" x={640} y={640} t={t} at={rel(ctx, t, 51.9)} size={44} white /> },
    // Thorne steps up beside them: low angle
    { line: 24, frame: { kind: "cam", cam: cam([3.6, 1.1, -19.2], [3.6, 2.2, PZ], 40), cam1: cam([3.8, 1.2, -19.4], [4.2, 2.3, PZ], 36) },
      overlay: (t, _c, ctx) => <Gold text="LORD THORNE" x={640} y={140} t={t} at={rel(ctx, t, 54.2)} size={56} /> },
    { line: 25, act: { thorne: "present" }, frame: { kind: "cam", cam: cam([4.3, 2.3, -19.2], [4.3, 2.4, PZ - 0.3], 30) },
      overlay: (t, _c, ctx) => <Gold text="TO BIND OUR TWO HOUSES" x={640} y={640} t={t} at={rel(ctx, t, 55.9)} size={46} until={rel(ctx, t, 57.4)} /> },
    { line: 25, atWord: "Lyra", expr: { lyra: "shock" }, frame: { kind: "cam", cam: cam([3.4, 2.25, -19.6], [3.4, 2.25, PZ - 0.2], 30) },
      overlay: (t, _c, ctx) => <Gold text="LYRA" x={640} y={140} t={t} at={rel(ctx, t, 57.7)} size={60} /> },
    { line: 25, atWord: "Garrick", act: { garrick: "bow" }, frame: { kind: "cam", cam: cam([2.4, 1.6, -19.2], [2.6, 2.1, PZ - 0.3], 34), cam1: cam([2.8, 1.6, -19.2], [2.6, 2.1, PZ - 0.3], 34) },
      overlay: (t, _c, ctx) => <Gold text="WILL MARRY GARRICK VANE" x={640} y={140} t={t} at={rel(ctx, t, 59.0)} size={50} /> },
    { line: 26, frame: { kind: "cam", cam: cam([4.3, 2.3, -19.4], [4.3, 2.4, PZ - 0.3], 30) }, overlay: (t, _c, ctx) => <Gold text="AFTER THE RED MOON" x={640} y={640} t={t} at={rel(ctx, t, 61.2)} size={50} /> },
    // the cheer: a fast pan over the square, hats up
    { line: 27, act: { pell: "cheer", dace: "cheer", vane: "clap" }, frame: { kind: "cam", cam: cam([-3.0, 2.6, -11.5], [-2.5, 1.2, -18], 44), cam1: cam([3.0, 2.6, -11.5], [3.5, 1.2, -18], 44) },
      overlay: (t, _c, ctx) => <><Hats t={t} at={rel(ctx, t, 63.0)} /><Gold text="THE SQUARE CHEERS" x={640} y={140} t={t} at={rel(ctx, t, 63.1)} size={52} /></> },
    { line: 28, expr: { lyra: "flat" }, act: { garrick: "wave", pell: "cheer", dace: "cheer" }, frame: { kind: "cam", cam: cam([3.2, 1.95, -19.3], [3.4, 2.0, PZ - 0.2], 36) },
      overlay: (t, _c, ctx) => <Gold text="perfectly still" x={640} y={640} t={t} at={rel(ctx, t, 65.4)} size={44} white /> },
    // the whisper: side two-shot, rationed CU #1
    { line: 29, act: { thorne: "whisper" }, expr: { lyra: "worried" }, frame: { kind: "cam", cam: cam([3.85, 2.25, -19.7], [3.85, 2.2, PZ - 0.25], 26), cam1: cam([3.85, 2.25, -20.1], [3.85, 2.2, PZ - 0.25], 24) },
      overlay: (t, _c, ctx) => <Gold text="I burn his cemetery to the ground" x={640} y={640} t={t} at={rel(ctx, t, 69.4)} size={40} white /> },
    // Garrick's arm round her; then he looks into the lens
    { line: 30, act: { garrick: "hug" }, frame: { kind: "cam", cam: cam([3.0, 1.9, -18.6], [3.0, 2.0, PZ - 0.25], 34) }, overlay: () => null },
    { line: 30, atWord: "He", act: { garrick: "hug" }, frame: { kind: "cam", cam: cam([2.6, 2.15, -19.5], [2.6, 2.15, PZ - 0.3], 28) },
      overlay: (t, _c, ctx) => <Gold text="HE LOOKS RIGHT AT YOU" x={640} y={640} t={t} at={rel(ctx, t, 73.8)} size={44} /> },
    { line: 31, act: { garrick: "point_low" }, frame: { kind: "cam", cam: cam([2.6, 2.15, -19.5], [2.6, 2.15, PZ - 0.3], 28), cam1: cam([2.6, 2.15, -19.9], [2.6, 2.15, PZ - 0.3], 26) },
      overlay: (t, _c, ctx) => <Gold text="WHAT IS HE TO YOU?" x={640} y={640} t={t} at={rel(ctx, t, 77.25)} size={54} /> },
    // she looks at him for one second: her POV down into the crowd
    { line: 34, expr: { akira: "flat" }, frame: { kind: "cam", cam: cam([2.9, 2.2, -21.0], [-1.2, 1.2, -16.6], 22) },
      overlay: (t, _c, ctx) => <Gold text="one second" x={640} y={640} t={t} at={rel(ctx, t, 79.9)} size={44} white /> },
    // rationed CU #2: the line
    { line: 35, expr: { lyra: "flat", akira: "sad" }, frame: { kind: "cam", cam: cam([3.4, 2.2, -20.4], [3.4, 2.2, PZ - 0.2], 26), cam1: cam([3.4, 2.2, -20.7], [3.4, 2.2, PZ - 0.2], 24) },
      overlay: (t, _c, ctx) => <Gold text="JUST THE GROUNDSKEEPER'S BOY" x={640} y={640} t={t} at={rel(ctx, t, 81.4)} size={46} /> },
    { line: 36, expr: { akira: "sad" }, act: { akira: { do: "slump", dur: 2.6 }, garrick: "laugh", pell: "laugh", dace: "laugh", vane: "laugh" }, frame: { kind: "cam", cam: cam([4.6, 2.6, -14.6], [4.4, 1.4, -20.6], 42) },
      overlay: (t, _c, ctx) => <Gold text="THE CROWD LAUGHS" x={640} y={140} t={t} at={rel(ctx, t, 83.8)} size={52} /> },
    // side track with Akira that stops dead when he stops
    { line: 37, expr: { akira: "sad" }, frame: { kind: "cam", cam: cam([-0.2, 1.4, -14.6], [-1.0, 1.15, -16.9], 36), cam1: cam([0.4, 1.4, -16.4], [1.1, 1.2, -19.1], 36) },
      overlay: (t, _c, ctx) => <Gold text="you walk past her" x={640} y={640} t={t} at={rel(ctx, t, 85.3)} size={42} white /> },
    // the last line: side two-shot, Akira low-left, Lyra high-right; a lock
    { line: 38, expr: { akira: "sad" }, frame: { kind: "cam", cam: cam([-0.6, 1.5, -15.0], [1.8, 1.5, -19.8], 32) }, overlay: () => null },
    { line: 39, expr: { lyra: "worried", akira: "sad" }, frame: { kind: "cam", cam: cam([-0.6, 1.5, -15.0], [1.8, 1.5, -19.8], 32), cam1: cam([-0.5, 1.5, -15.3], [1.8, 1.52, -19.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="YOUR LILY ON 412 IS DYING" x={640} y={640} t={t} at={rel(ctx, t, 87.5)} until={rel(ctx, t, 90.0)} size={46} /> },
    { line: 41, expr: { lyra: "sad", akira: "sad" }, frame: { kind: "cam", cam: cam([-0.5, 1.5, -15.3], [1.8, 1.52, -19.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="CHANGE THE WATER." x={640} y={640} t={t} at={rel(ctx, t, 90.2)} size={54} /> },
  ],
};

export const ZERO_A12: Scene[] = [ARENA, SQUARE].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
