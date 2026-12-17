import React from "react";
import { Scene, Actor, V3 } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { FrostGrip } from "./zero_arc02";
import "./zero_cast";

/**
 * ZERO arc 3 (122.25-181.24 s; public/zero/a03/timeline.json, times relative to the arc start). Closes SEQ 1.
 * Akira walks out under the chant -> "But something happens that nobody sees": back at the altar (cool flashback grade),
 * every rattling relic goes still, the frost melts -> Lyra sees it, takes the staff, the wet grip, "Even the relic stops shaking." ->
 * Osric's old saying, nobody listening, "The dead choose him." over Akira -> Garrick laughs -> outside, golden after the rain:
 * Mara and Rowan Marrow, Mom kneels in the mud, "It's who stays." -> Dad's hand on his head the whole way home.
 */
const ALT: V3 = [0, 0, 2.95], QZ = 7.0;
const HALLP = { crack: [-20, 1.1], counts: [[-1, 0]] as [number, number][], laugh: [-1, 3.3] as [number, number], staffOff: [[-1, 99]] as [number, number][] };
const HALLP_FB = { ...HALLP, laugh: [3.0, 16.2] as [number, number] };          // the flashback: the hall still laughing
const WIDE = cam([0, 4.2, 10.8], [0, 1.4, 2], 46);

// ------------------------------------------------------------------ overlays
/** the cold "nobody saw it" grade over the flashback: blue wash + vignette, whip streaks on the way in */
const Flashback: React.FC<{ t: number; at: number; end: number }> = ({ t, at, end }) => {
  const k = ss((t - at) / 0.25) * (1 - ss((t - end) / 0.25)); if (k <= 0) return null;
  const wh = Math.max(0, 1 - (t - at) / 0.22);
  return <g>
    <defs><radialGradient id="fbV" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#0A1430" stopOpacity={0} /><stop offset="1" stopColor="#0A1430" stopOpacity={0.75} /></radialGradient></defs>
    <rect x={0} y={0} width={1280} height={720} fill="#3A6AB8" opacity={0.16 * k} style={{ mixBlendMode: "multiply" }} />
    <rect x={0} y={0} width={1280} height={720} fill="url(#fbV)" opacity={k} />
    {wh > 0 && Array.from({ length: 16 }, (_, i) => <rect key={i} x={-200 + ((i * 173) % 1400) - wh * 600} y={i * 45} width={700} height={12 + (i % 3) * 6} fill="#FFFFFF" opacity={0.35 * wh} />)}
  </g>;
};
/** the relic shelves: skulls, bones, jars rattling on every shelf, then a wave of stillness runs along them toward Akira */
const Relics: React.FC<{ t: number; still: number }> = ({ t, still }) => {
  const pan = t * 34;
  const items = Array.from({ length: 4 * 14 }, (_, i) => ({ row: Math.floor(i / 14), col: i % 14, kind: (i * 7) % 4 }));
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#4A4038" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={"st" + i} x={-40} y={i * 120 - 30} width={1360} height={118} fill={i % 2 ? "#564A40" : "#5C5046"} />)}
    <g transform={`translate(${-pan} 0)`}>
      {[0, 1, 2, 3].map((r) => <g key={r}><rect x={-100} y={150 + r * 150} width={1700} height={22} fill="#7A5A3A" stroke="#151230" strokeWidth={5} />
        <rect x={-100} y={172 + r * 150} width={1700} height={10} fill="#2A2018" opacity={0.5} /></g>)}
      {items.map(({ row, col, kind }, i) => {
        const x = 40 + col * 118 + (row % 2) * 50, y = 150 + row * 150, sx = x - pan;
        const calm = ss((t - still + (sx - 640) / 900) / 0.35);      // stillness arrives from the right, toward the centre (Akira)
        const sh = (1 - calm) * (Math.sin(t * 38 + i * 1.7) * 4), rot = (1 - calm) * Math.sin(t * 31 + i) * 7;
        return <g key={i} transform={`translate(${x + sh} ${y}) rotate(${rot} 0 0)`}>
          {kind === 0 && <g><circle cx={0} cy={-34} r={30} fill="#ECE6D6" stroke="#151230" strokeWidth={5} /><ellipse cx={-11} cy={-36} rx={8} ry={10} fill="#241c30" /><ellipse cx={11} cy={-36} rx={8} ry={10} fill="#241c30" />
            <rect x={-14} y={-12} width={28} height={12} rx={3} fill="#ECE6D6" stroke="#151230" strokeWidth={4} /></g>}
          {kind === 1 && <g><rect x={-14} y={-64} width={28} height={64} rx={8} fill="#8ACAB0" opacity={0.85} stroke="#151230" strokeWidth={5} /><rect x={-18} y={-72} width={36} height={12} rx={3} fill="#7A5A3A" stroke="#151230" strokeWidth={4} />
            <circle cx={-2} cy={-30} r={8} fill="#ECE6D6" opacity={0.8} /></g>}
          {kind === 2 && <g><path d="M -40 -8 L 40 -8" stroke="#151230" strokeWidth={16} strokeLinecap="round" /><path d="M -40 -8 L 40 -8" stroke="#ECE6D6" strokeWidth={9} strokeLinecap="round" />
            {[-1, 1].map((sd) => <g key={sd}><circle cx={sd * 42} cy={-14} r={9} fill="#ECE6D6" stroke="#151230" strokeWidth={4} /><circle cx={sd * 42} cy={-2} r={9} fill="#ECE6D6" stroke="#151230" strokeWidth={4} /></g>)}</g>}
          {kind === 3 && <g><path d="M -24 0 C -30 -40 30 -40 24 0 Z" fill="#B89A6A" stroke="#151230" strokeWidth={5} /><path d="M -10 -32 L 10 -32 L 6 -52 L -6 -52 Z" fill="#9A7A4A" stroke="#151230" strokeWidth={4} /></g>}
          {calm < 0.95 && <path d="M -36 -70 l -8 -8 M 36 -70 l 8 -8" stroke="#FFFFFF" strokeWidth={3} opacity={0.6 * (1 - calm)} />}
        </g>;
      })}
    </g>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#rlFog)" />
    <defs><radialGradient id="rlFog" cx="0.5" cy="0.5" r="0.7"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.55} /></radialGradient></defs>
  </g>;
};
/** Lyra's POV: her hands on the staff, the grip wet, beads of water where Akira held it */
const WetGrip: React.FC<{ t: number }> = ({ t }) => {
  const push = 1 + t * 0.03, th = Math.sin(Math.min(1, t / 1.2) * Math.PI) * 22;
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}>
    <defs><radialGradient id="wgBg" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stopColor="#5A6A84" /><stop offset="1" stopColor="#1A2032" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#wgBg)" />
    <g transform="rotate(-6 640 420)">
      <rect x={100} y={398} width={1080} height={44} rx={22} fill="#F4EEE0" stroke="#151230" strokeWidth={8} />
      {[230, 1050].map((x) => <ellipse key={x} cx={x} cy={420} rx={24} ry={34} fill="#FAF6EA" stroke="#151230" strokeWidth={6} />)}
      <rect x={420} y={396} width={440} height={48} rx={18} fill="#9ACCE8" opacity={0.35} />
      {Array.from({ length: 14 }, (_, i) => { const x = 440 + i * 30, y = 404 + ((i * 13) % 26); return <g key={i}><ellipse cx={x} cy={y} rx={7} ry={9} fill="#CFEFFF" stroke="#151230" strokeWidth={2.5} /><circle cx={x - 2} cy={y - 3} r={2.2} fill="#FFFFFF" /></g>; })}
      {[340, 940].map((x, k) => <g key={x} transform={`translate(${x} 420)`}>
        <path d="M -64 -20 C -66 -66 66 -66 64 -20 L 58 32 C 28 46 -28 46 -58 32 Z" fill="#FFF4EE" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
        {[-36, -12, 12, 36].map((fx) => <path key={fx} d={`M ${fx} -38 L ${fx} 28`} stroke="#EAD4D4" strokeWidth={5} strokeLinecap="round" />)}
        <path d={`M ${k ? 60 : -60} 0 L ${k ? 200 : -200} 70`} stroke="#151230" strokeWidth={46} strokeLinecap="round" /><path d={`M ${k ? 60 : -60} 0 L ${k ? 200 : -200} 70`} stroke="#2A3A6A" strokeWidth={36} strokeLinecap="round" /></g>)}
      {/* her thumb wipes the grip */}
      <g transform={`translate(${470 + th * 6} 400)`}><ellipse rx={30} ry={20} fill="#FFF4EE" stroke="#151230" strokeWidth={6} /></g>
    </g>
  </g>;
};

/** golden late-afternoon light after the rain: warm wash, a low sun leak from the west, soft vignette */
const GoldenHour: React.FC = () => <g>
  <defs><radialGradient id="ghLeak" cx="0.05" cy="0.1" r="0.9"><stop offset="0" stopColor="#FFD08A" stopOpacity={0.55} /><stop offset="0.5" stopColor="#FFB060" stopOpacity={0.12} /><stop offset="1" stopColor="#FFB060" stopOpacity={0} /></radialGradient>
    <radialGradient id="ghVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#2A1408" stopOpacity={0} /><stop offset="1" stopColor="#2A1408" stopOpacity={0.5} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#FFB060" opacity={0.2} style={{ mixBlendMode: "multiply" }} />
  <rect x={0} y={0} width={1280} height={720} fill="url(#ghLeak)" style={{ mixBlendMode: "screen" }} />
  <rect x={0} y={0} width={1280} height={720} fill="url(#ghVig)" /></g>;

// ------------------------------------------------------------------ actors
const KIDS: Actor[] = [
  { id: "akira10", cast: "AKIRA10", at: [0, 0, 3.4], turn: 0, expr: "sad" },
  { id: "garrick", cast: "GARRICK10", at: [-1.2, 0, QZ], turn: 0.3, expr: "laugh" },
  { id: "pell", cast: "PELL10", at: [-2.15, 0, QZ], turn: 0.3, expr: "laugh" }, { id: "dace", cast: "DACE10", at: [-3.1, 0, QZ], turn: 0.3, expr: "laugh" },
  { id: "sable", cast: "SABLE10", at: [-4.05, 0, QZ], turn: 0.35, expr: "smug" },
  { id: "tobin", cast: "TOBIN10", at: [2.15, 0, QZ], turn: -0.3, expr: "worried" }, { id: "lyra", cast: "LYRA10", at: [3.1, 0, QZ], turn: -0.35, expr: "flat" },
  { id: "osric", cast: "OSRIC", at: [-1.95, 0, 2.7], turn: 0.25, expr: "flat" },
];
const WALKOUT: Scene = {
  id: "a3_walkout", set: "bonehall", setProps: HALLP, wide: WIDE, actors: KIDS,
  beats: [
    // the camera walks backward ahead of him down the carpet and stops dead on "is"
    { line: 0, act: { akira10: [{ do: "look_down" }, { do: "walk", to: [0, 0, 8.4], walk: 2.6, at: -0.1 }], garrick: "laugh", pell: "laugh", dace: { do: "laugh", at: 0.2 } }, expr: { akira10: "sad" },
      frame: { kind: "cam", cam: cam([0, 1.55, 6.6], [0, 0.85, 3.4], 40), cam1: cam([0, 1.45, 11.6], [0, 0.8, 8.4], 40) } },
  ],
};
const FB_ACT = { akira10: "ready" };
const FB: Scene = {
  id: "a3_flashback", set: "bonehall", setProps: HALLP_FB, wide: WIDE,
  actors: KIDS.map((a) => a.id === "akira10" ? { ...a, at: [-0.3, 0, 2.95] as V3, expr: "worried" } : a.id === "lyra" ? { ...a, at: [3.1, 0, QZ] as V3 } : a),
  beats: [
    { line: 1, act: { ...FB_ACT, garrick: "laugh", pell: "laugh", dace: "laugh" }, frame: { kind: "cam", cam: cam([2.6, 6.5, 9.5], [-0.2, 0.6, 3.0], 40), cam1: cam([2.0, 5.2, 8.0], [-0.2, 0.7, 3.0], 38) },
      overlay: (t, _c, ctx) => <><Flashback t={t} at={rel(ctx, t, 3.1)} end={99} /><Gold text="nobody sees" x={640} y={600} t={t} at={rel(ctx, t, 5.3)} size={46} white /></> },
    { line: 2, act: FB_ACT, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Relics t={t - rel(ctx, t, 6.05)} still={rel(ctx, t, 9.6) - rel(ctx, t, 6.05)} />
      <Flashback t={t} at={-9} end={99} /><Gold text="STILL" x={640} y={640} t={t} at={rel(ctx, t, 10.55)} size={70} white /></> },
    { line: 3, act: FB_ACT, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><FrostGrip t={t - rel(ctx, t, 11.15)} melt /><Flashback t={t} at={-9} end={99} /></> },
    { line: 4, act: { ...FB_ACT, garrick: "laugh", pell: "laugh", dace: "laugh", tobin: "look_down" }, expr: { lyra: "flat" }, hide: ["akira10"],
      frame: { kind: "cam", cam: cam([3.35, 0.92, 9.0], [3.1, 0.86, QZ], 30), cam1: cam([3.3, 0.91, 8.6], [3.1, 0.86, QZ], 28) },
      overlay: (t, _c, ctx) => <><Flashback t={t} at={-9} end={99} /><Gold text="ONE PERSON SEES IT" x={420} y={160} t={t} at={rel(ctx, t, 14.27)} size={48} white /></> },
  ],
};
const HANDOFF: Scene = {
  id: "a3_handoff", set: "bonehall", setProps: HALLP_FB, wide: WIDE,
  actors: KIDS.map((a) => a.id === "akira10" ? { ...a, at: [-0.35, 0, 2.95] as V3, expr: "worried" } : a.id === "lyra" ? { ...a, at: [0.45, 0, 3.0] as V3, turn: -0.3 } : a),
  beats: [
    { line: 5, act: { akira10: [{ do: "ready" }, { do: "look_down", at: 0.9 }], lyra: { do: "examine", at: 0.9 } }, frame: { kind: "cam", cam: cam([0.05, 0.95, 5.4], [0.05, 0.82, 2.95], 34), cam1: cam([0.05, 0.94, 5.1], [0.05, 0.82, 2.95], 33) },
      overlay: (t) => <Flashback t={t} at={-9} end={99} /> },
    { line: 6, act: { lyra: "examine", akira10: "look_down" }, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><WetGrip t={t - rel(ctx, t, 18.25)} /><Flashback t={t} at={-9} end={99} /></> },
    { line: 7, act: { lyra: "examine", akira10: "look_down" }, expr: { lyra: "flat" }, frame: { kind: "cam", cam: cam([0.6, 0.9, 4.25], [0.45, 0.88, 3.0], 26), cam1: cam([0.58, 0.9, 4.0], [0.45, 0.9, 3.0], 24) },
      overlay: (t) => <Flashback t={t} at={-9} end={99} /> },
    { line: 8, act: { lyra: "examine" }, expr: { lyra: "flat", akira10: "worried" }, frame: { kind: "cam", cam: cam([-0.85, 0.95, 4.3], [0.45, 0.85, 3.0], 32), cam1: cam([-0.8, 0.95, 4.1], [0.45, 0.85, 3.0], 31) },
      overlay: (t) => <Flashback t={t} at={-9} end={99} /> },
    { line: 9, act: { lyra: { do: "walk", to: [3.3, 0, QZ + 0.4], walk: 2.4, at: 0.1 } }, expr: { akira10: "shock" }, frame: { kind: "cam", cam: cam([-0.05, 0.92, 4.9], [-0.35, 0.85, 2.95], 32), cam1: cam([0.2, 0.92, 4.9], [0.3, 0.85, 3.6], 34) },
      overlay: (t, _c, ctx) => <Flashback t={t} at={-9} end={rel(ctx, t, 24.85)} /> },
  ],
};
const OSRIC_S: Scene = {
  id: "a3_osric", set: "bonehall", setProps: { ...HALLP, laugh: [28.8, 31.0] as [number, number] }, wide: WIDE,
  actors: KIDS.map((a) => a.id === "osric" ? { ...a, at: [0, 0, 2.7] as V3 } : a.id === "akira10" ? { ...a, at: [1.3, 0, 4.3] as V3, turn: -0.2, expr: "sad" } : a.id === "lyra" ? { ...a, at: [3.3, 0, QZ + 0.4] as V3 } : a),
  beats: [
    { line: 10, act: { osric: "raise_staff" }, frame: { kind: "cam", cam: cam([0.7, 0.7, 7.6], [0, 1.35, 2.7], 38), cam1: cam([0.6, 0.72, 7.0], [0, 1.4, 2.7], 37) },
      overlay: (t, _c, ctx) => <Gold text="OSRIC" x={900} y={170} t={t} at={rel(ctx, t, 26.7)} size={74} sub="THE BONE WARDEN" /> },
    // nobody's listening: everyone heads for the gate
    { line: 11, act: { osric: "raise_staff", garrick: { do: "walk", to: [-1.0, 0, 10.4], walk: 3 }, pell: { do: "walk", to: [-1.8, 0, 10.6], walk: 3 }, dace: { do: "walk", to: [-2.5, 0, 10.2], walk: 3 },
      sable: { do: "walk", to: [-3.2, 0, 10.5], walk: 3 }, tobin: { do: "walk", to: [1.6, 0, 10.3], walk: 3 }, lyra: { do: "walk", to: [2.4, 0, 10.7], walk: 3 } },
      frame: { kind: "cam", cam: cam([0, 13, 11], [0, 0, 4.8], 44) },
      overlay: (t, _c, ctx) => <Gold text="nobody's listening" x={640} y={620} t={t} at={rel(ctx, t, 29.49)} size={48} white /> },
    { line: 12, act: { osric: "raise_staff" }, expr: { osric: "flat" }, hide: ["garrick", "pell", "dace", "sable", "tobin", "lyra"], frame: { kind: "cam", cam: cam([0.35, 0.55, 4.6], [0, 1.45, 2.7], 34), cam1: cam([0.3, 0.6, 4.1], [0, 1.5, 2.7], 30) },
      overlay: (t, _c, ctx) => <Gold text="the greatest necromancer never calls" x={640} y={620} t={t} at={rel(ctx, t, 31.0)} size={40} white /> },
    { line: 13, expr: { akira10: "worried" }, hide: ["garrick", "pell", "dace", "sable", "tobin", "lyra"], frame: { kind: "cam", cam: cam([1.75, 0.95, 6.3], [1.3, 0.86, 4.3], 34), cam1: cam([1.6, 0.93, 5.3], [1.3, 0.88, 4.3], 29) },
      overlay: (t, _c, ctx) => <Gold text="THE DEAD CHOOSE HIM." x={640} y={160} t={t} at={rel(ctx, t, 34.9)} size={60} /> },
    { line: 14, act: { garrick: "laugh", pell: { do: "laugh", at: 0.2 }, dace: { do: "laugh", at: 0.1 } }, expr: { garrick: "laugh" },
      frame: { kind: "cam", cam: cam([-1.7, 0.95, 7.4], [-1.6, 0.85, 10.4], 38) } },
  ],
};
// ------------------------------------------------------------------ outside: golden light after the rain (Hollowmere square, the hall steps)
const FAM: Actor[] = [
  { id: "akira10", cast: "AKIRA10", at: [0, 0, -20.6], turn: 0, expr: "sad" },
  { id: "mara", cast: "MARA", at: [-0.5, 0, -16.6], turn: 0.15, expr: "worried", walk: [[-0.5, 0, -16.6], [-0.5, -0.46, -16.75], 47.0, 47.9] },
  { id: "rowan", cast: "ROWAN", at: [0.55, 0, -16.5], turn: -0.15, expr: "flat" },
];
const TOWNP = { time: "day", wet: true, doors: [-10, 0.1], clock: 4.2 };
const OUTSIDE: Scene = {
  id: "a3_outside", set: "town", setProps: TOWNP, wide: cam([3.0, 4.6, -13.2], [0, 1.0, -20], 44), actors: FAM,
  extras: [{ n: 10, area: [-4.4, 4.4, -20, -12], kind: "zero", face: [0, -6], seed: 51 }],
  beats: [
    { line: 15, act: { akira10: [{ do: "look_down" }, { do: "walk", to: [0, 0, -17.6], walk: 4.6, at: 0 }] }, frame: { kind: "cam", cam: cam([2.8, 5.0, -12.0], [0, 0.8, -19.0], 44), cam1: cam([1.9, 1.7, -13.2], [0, 1.0, -18.2], 40) },
      overlay: (t, _c, ctx) => <><GoldenHour /><Gold text="OUTSIDE" x={640} y={170} t={t} at={rel(ctx, t, 39.97)} size={60} white /></> },
    { line: 16, act: { akira10: "look_down" }, hide: ["akira10"], frame: { kind: "cam", cam: cam([0.1, 0.72, -18.9], [0, 1.25, -16.5], 40), cam1: cam([0.1, 0.72, -18.6], [0, 1.28, -16.5], 38) },
      overlay: (t, _c, ctx) => <><GoldenHour /><Gold text="MARA" x={950} y={160} t={t} at={rel(ctx, t, 42.15)} size={70} /><Gold text="ROWAN" x={330} y={160} t={t} at={rel(ctx, t, 42.9)} size={70} />
        <Gold text="the two strongest necromancers in Hollowmere" x={640} y={640} t={t} at={rel(ctx, t, 44.0)} size={36} white /></> },
    { line: 18, act: { mara: "kneel" }, expr: { mara: "happy", akira10: "sad" }, frame: { kind: "cam", cam: cam([-2.7, 1.8, -17.0], [-0.25, 0.9, -17.0], 36), cam1: cam([-2.5, 0.95, -17.0], [-0.25, 0.62, -17.0], 36) },
      overlay: (t, _c, ctx) => <><GoldenHour /><Gold text="her good green clothes" x={640} y={620} t={t} at={rel(ctx, t, 48.4)} size={42} white /></> },
    { line: 19, act: { mara: "kneel" }, expr: { mara: "happy", akira10: "worried" }, frame: { kind: "cam", cam: cam([-1.25, 0.62, -18.5], [-0.5, 0.5, -16.6], 30), cam1: cam([-1.1, 0.6, -18.15], [-0.5, 0.5, -16.6], 24) },
      overlay: (t, _c, ctx) => <><GoldenHour /><Gold text="power isn't who comes when you call" x={640} y={160} t={t} at={rel(ctx, t, 50.07)} size={40} white until={rel(ctx, t, 52.1)} />
        <Gold text="IT'S WHO STAYS." x={640} y={160} t={t} at={rel(ctx, t, 52.25)} size={70} /></> },
    { line: 22, act: { rowan: "handhead", mara: "kneel" }, expr: { akira10: "happy", rowan: "flat" }, frame: { kind: "cam", cam: cam([0.35, 1.15, -20.6], [0.25, 0.95, -16.9], 34), cam1: cam([0.3, 1.12, -20.1], [0.25, 0.95, -16.9], 32) }, overlay: () => <GoldenHour /> },
  ],
};
const HOME: Scene = {
  id: "a3_home", set: "town", setProps: TOWNP, wide: cam([2.9, 1.6, 4.5], [-4, 1.5, 4.5], 40),
  actors: [
    { id: "akira10", cast: "AKIRA10", at: [0.05, 0, -9.5], turn: 0, expr: "happy", walk: [[0.05, 0, -9.5], [0.05, 0, -3.5], 55.9, 61.5] },
    { id: "mara", cast: "MARA", at: [-0.62, 0, -9.6], turn: 0.1, expr: "happy", walk: [[-0.62, 0, -9.6], [-0.62, 0, -3.6], 55.9, 61.5] },
    { id: "rowan", cast: "ROWAN", at: [0.62, 0, -9.4], turn: -0.1, expr: "flat", walk: [[0.62, 0, -9.4], [0.62, 0, -3.4], 55.9, 61.5] },
  ],
  extras: [{ n: 6, area: [-3.2, 3.2, -14, 2], kind: "zero", face: [0, -6], seed: 57 }],
  beats: [
    { line: 23, act: { rowan: "handhead" }, frame: { kind: "cam", cam: cam([0, 1.1, -5.6], [0.1, 1.0, -9.0], 40), cam1: cam([0, 7.5, 1.5], [0, 0.4, -6.0], 50) },
      overlay: (t, _c, ctx) => <><GoldenHour /><Gold text="the whole way home" x={640} y={620} t={t} at={rel(ctx, t, 57.4)} size={44} white /></> },
  ],
};

export const ZERO_A03: Scene[] = [WALKOUT, FB, HANDOFF, OSRIC_S, OUTSIDE, HOME].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
