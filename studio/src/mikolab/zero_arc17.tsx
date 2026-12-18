import React from "react";
import { Scene, V3, CAST, CastDef, EXTRA_KINDS } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";
import { RedSky, Moon } from "./zero_arc16";
import { Pic } from "./zero_pic";

/**
 * ZERO arc 17 (1004.65-1069.75 s; public/zero/a17/timeline.json). The dead choose him.
 * The Hollow King's claw comes down over both of them -> and stops: a bony hand has caught it; another; a hundred -> behind them the old
 * cemetery splits open, row one, row two, every row: 999 graves; nobody called them, they come anyway -> the named dead (Agnes Mott with
 * her needles, Sergeant Cade's three medals, Halvard the mason, Tomas Brell, Marta waving at a little girl) -> every one says "Akira" ->
 * ten years, they never left (flashes: the frost, the hand under the stone, the hounds lying down); Osric: "The dead choose him." -> grave
 * 1000 moves: Grandpa: "Somebody had to remember them. You did." -> 998, 999: Mom, Dad -> Dad lights the bent lantern with his hand ->
 * Mom: "You kept saying our names." -> Lyra: "Tonight, at the gate, the hands. That was you too."
 * The dead are friendly cartoon skeletons and pale-blue ghosts; nobody is hurt.
 */
const I = "#151230", RED = "#C8303A";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
const ghost = (c: CastDef): CastDef => ({ ...c, fig: { ...c.fig, color: ["#B8CCE8", "#9AB0D4"], accent: "#EEF4FF", legs: "#8AA0C4", under: "#D8E4F4" } } as CastDef);
if (!CAST.GRANDPA_G && CAST.GRANDPA) CAST.GRANDPA_G = ghost(CAST.GRANDPA);
if (!CAST.MARA_G && CAST.MARA) CAST.MARA_G = ghost(CAST.MARA);
if (!CAST.ROWAN_G && CAST.ROWAN) CAST.ROWAN_G = ghost(CAST.ROWAN);
if (!EXTRA_KINDS.zskel) EXTRA_KINDS.zskel = (k) => ((k % 3 ? CAST.SKEL_STAND : CAST.SKEL_WALK) ?? CAST.SKEL_STAND) as CastDef;
// ------------------------------------------------------------------ 2D inserts
/** the King's claw rises, comes down, stops: a bony hand has caught it */
const Claw: React.FC<{ t: number; down: number; stop: number; catchAt: number }> = ({ t, down, stop, catchAt }) => {
  const d = ss((Math.min(t, stop) - down) / (stop - down)), y = -60 + d * 260, c = ss((t - catchAt) / 0.3), shake = t > stop && t < stop + 0.4 ? Math.sin(t * 80) * 6 : 0;
  return <g><RedSky /><Moon x={1050} y={150} r={90} />
    <rect x={-40} y={560} width={1360} height={240} fill="#1E1418" />
    {/* the two of them, small, below */}
    {[560, 690].map((x, i) => <g key={i} transform={`translate(${x} 560)`}><circle cx={0} cy={-110} r={18} fill="#1A1218" /><path d="M -20 -92 L -26 0 L 26 0 L 20 -92 Z" fill="#1A1218" /></g>)}
    <g transform={`translate(${640 + shake} ${y})`}>
      <path d="M -60 -400 L -50 0 Q 0 30 50 0 L 60 -400 Z" fill="#0E0A12" stroke="#3A1820" strokeWidth={6} />
      {[-48, -16, 16, 48].map((x, i) => <path key={i} d={`M ${x - 12} 0 L ${x * 1.4} ${110 + (i % 2) * 20} L ${x + 12} 0 Z`} fill="#0E0A12" stroke="#5A3A44" strokeWidth={5} />)}
      {Array.from({ length: 4 }, (_, i) => <path key={"c" + i} d={`M -60 ${-80 - i * 80} L 60 ${-60 - i * 80}`} stroke={RED} strokeWidth={8} opacity={0.8} />)}</g>
    {c > 0 && <g transform={`translate(640 ${y + 120}) scale(${c})`}>
      <path d="M -10 280 L -10 40" stroke="#ECE6D6" strokeWidth={22} strokeLinecap="round" />
      {[-40, -14, 12, 38].map((x, i) => <path key={i} d={`M -10 40 Q ${x} ${0} ${x * 0.9} ${-30 - (i % 2) * 10}`} stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" fill="none" />)}
      <circle cx={-10} cy={40} r={24} fill="#ECE6D6" stroke={I} strokeWidth={4} /></g>}
  </g>;
};
/** row after row of graves splitting in waves */
/** the cemetery splits open row by row (Blender: graves_closed -> graves_r1 -> graves_r2 -> graves_open) */
const Rows: React.FC<{ t: number; r1: number; r2: number; all: number }> = ({ t, r1, r2, all }) => {
  const a = ss((t - r1) / 0.35), b = ss((t - r2) / 0.35), c = ss((t - all) / 0.6);
  const jolt = [r1, r2, all].reduce((s, at) => s + (t > at && t < at + 0.45 ? Math.sin(t * 64) * 4 * (1 - (t - at) / 0.45) : 0), 0);
  return <g><RedSky /><Moon x={1080} y={120} r={70} /><g transform={`translate(0 ${jolt}) translate(640 420) scale(${1.05 + t * 0.006}) translate(-640 -420)`}>
    <Pic n="graves_closed" o={1 - a} /><Pic n="graves_r1" o={a * (1 - b)} /><Pic n="graves_r2" o={b * (1 - c)} /><Pic n="graves_open" o={c} /></g></g>;
};
export const Rows2D: React.FC<{ t: number; r1: number; r2: number; all: number }> = ({ t, r1, r2, all }) => <g><RedSky /><Moon x={1080} y={120} r={70} />
  <rect x={-40} y={300} width={1360} height={500} fill="#262028" />
  {Array.from({ length: 7 }, (_, row) => { const at = row === 0 ? r1 : row === 1 ? r2 : all + (row - 2) * 0.25, k = ss((t - at) / 0.4), y = 320 + row * 64, sc = 0.45 + row * 0.12;
    return <g key={row}>{Array.from({ length: 12 }, (_, i) => { const x = 60 + i * 105 + (row % 2) * 50;
      return <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}><path d="M -40 0 L -40 -80 Q 0 -120 40 -80 L 40 0 Z" fill="#7E8898" stroke={I} strokeWidth={5} transform={`rotate(${k * ((i % 2) ? 14 : -12)})`} />
        {k > 0 && <path d="M -60 6 L -20 -4 L 0 10 L 30 -6 L 60 6" stroke="#0A0608" strokeWidth={10 * k} fill="none" />}
        {k > 0.4 && <path d={`M ${-10 + (i % 3) * 10} 0 L ${-10 + (i % 3) * 10} ${-60 * k}`} stroke="#ECE6D6" strokeWidth={8} strokeLinecap="round" />}</g>; })}</g>; })}</g>;
/** a named dead: a friendly skeleton with the thing they kept, their stone as the name card */
const Portrait: React.FC<{ t: number; name: string; sub: string; prop: "needles" | "medals" | "hammer" | "cap" | "wave" }> = ({ t, name, sub, prop }) => {
  const push = 1 + t * 0.04, wave = Math.sin(t * 8) * 0.5;
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}><RedSky />
    <rect x={-40} y={540} width={1360} height={260} fill="#2A2026" />
    <g transform="translate(920 560)"><path d="M -150 0 L -150 -260 Q 0 -340 150 -260 L 150 0 Z" fill="#8E9A92" stroke={I} strokeWidth={8} />
      <text x={0} y={-190} fontFamily="Georgia, serif" fontSize={34} fill="#3A3A34" textAnchor="middle" fontWeight={700}>{name}</text>
      <text x={0} y={-140} fontFamily="Georgia, serif" fontSize={24} fill="#3A3A34" textAnchor="middle">{sub}</text></g>
    <g transform="translate(470 560)">
      <circle cx={0} cy={-330} r={62} fill="#ECE6D6" stroke={I} strokeWidth={6} /><ellipse cx={-22} cy={-336} rx={14} ry={17} fill="#1A1218" /><ellipse cx={22} cy={-336} rx={14} ry={17} fill="#1A1218" />
      <circle cx={-22} cy={-336} r={4} fill="#9AD8FF" /><circle cx={22} cy={-336} r={4} fill="#9AD8FF" /><path d="M -20 -296 Q 0 -286 20 -296" stroke={I} strokeWidth={5} fill="none" />
      <path d="M 0 -268 L 0 -110" stroke="#ECE6D6" strokeWidth={16} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M -46 ${-240 + i * 30} Q 0 ${-226 + i * 30} 46 ${-240 + i * 30}`} stroke="#ECE6D6" strokeWidth={9} fill="none" />)}
      <path d="M 0 -110 L -30 0 M 0 -110 L 30 0" stroke="#ECE6D6" strokeWidth={14} strokeLinecap="round" />
      <path d="M -40 -250 L -100 -160" stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" />
      {prop === "wave" ? <path d={`M 40 -250 L ${100 + wave * 40} -350`} stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" /> :
        prop === "medals" ? <path d="M 40 -250 L 70 -330 L 40 -360" stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" fill="none" /> : <path d="M 40 -250 L 100 -170" stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" />}
      {prop === "needles" && <g transform="translate(-104 -158)"><path d="M 0 0 L 30 -80 M 12 0 L 40 -78" stroke="#C8D0D8" strokeWidth={5} /><circle cx={20} cy={10} r={22} fill="#C86A8A" stroke={I} strokeWidth={4} /></g>}
      {prop === "medals" && [-30, 0, 30].map((x) => <g key={x}><path d={`M ${x} -250 L ${x} -224`} stroke="#A8202C" strokeWidth={8} /><circle cx={x} cy={-214} r={12} fill="#D8AC3C" stroke={I} strokeWidth={4} /></g>)}
      {prop === "hammer" && <g transform="translate(104 -168) rotate(30)"><path d="M 0 0 L 0 -90" stroke="#6A4A30" strokeWidth={10} /><rect x={-26} y={-110} width={52} height={26} fill="#5A5E68" stroke={I} strokeWidth={4} /></g>}
      {prop === "cap" && <path d="M -64 -370 Q 0 -420 64 -370 L 80 -360 L -64 -360 Z" fill="#4A3A2C" stroke={I} strokeWidth={5} />}</g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#9AC8FF" opacity={0.06} /></g>; };
/** ten years in three flashes: the frost melts off the relics, a bony hand under a stone, the hounds lying down */
const Flashes: React.FC<{ t: number; a: number }> = ({ t, a }) => { const k = Math.min(2, Math.max(0, Math.floor((t - a) / 0.85)));
  return <g><rect x={-40} y={-40} width={1360} height={800} fill={["#1C2236", "#1A1E2A", "#22201C"][k]} />
    {k === 0 && <g>{[420, 640, 860].map((x, i) => <g key={i}><rect x={x - 50} y={300} width={100} height={150} fill="#7A8090" stroke={I} strokeWidth={6} /><path d={`M ${x - 50} 300 Q ${x} ${270 + i * 8} ${x + 50} 300`} fill="#E8F4FF" opacity={Math.max(0, 1 - (t - a) * 1.4)} /></g>)}</g>}
    {k === 1 && <g><rect x={-40} y={380} width={1360} height={420} fill="#2A2018" /><path d="M 520 380 L 520 120 Q 640 60 760 120 L 760 380 Z" fill="#8E9A92" stroke={I} strokeWidth={8} />
      <path d="M 560 520 Q 600 430 640 460 Q 660 420 690 450 Q 710 420 730 470" stroke="#ECE6D6" strokeWidth={14} strokeLinecap="round" fill="none" /></g>}
    {k === 2 && <g><rect x={-40} y={420} width={1360} height={380} fill="#3A3428" />{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`translate(${120 + i * 150} ${470 + (i % 2) * 40})`}>
      <ellipse cx={0} cy={0} rx={60} ry={22} fill="#3A3438" stroke={I} strokeWidth={4} /><circle cx={50} cy={-10} r={18} fill="#3A3438" stroke={I} strokeWidth={4} /></g>)}</g>}
    <rect x={-40} y={-40} width={1360} height={800} fill="#D8C8A0" opacity={0.15} /></g>; };
/** 998 and 999: two stones, the earth heaving one per word */
/** grave 998, then grave 999 (Blender: two_closed -> two_a -> two_ab) */
const TwoGraves: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const x = ss((t - a) / 0.3), y = ss((t - b) / 0.3), shk = (at: number) => t > at && t < at + 0.5 ? Math.sin(t * 70) * 5 * (1 - (t - at) / 0.5) : 0;
  return <g><RedSky /><Moon x={1060} y={120} r={64} /><g transform={`translate(${shk(a) + shk(b)} 0) translate(640 400) scale(${1.04 + t * 0.008}) translate(-640 -400)`}>
    <Pic n="two_closed" o={1 - x} /><Pic n="two_a" o={x * (1 - y)} /><Pic n="two_ab" o={y} /></g></g>;
};
export const TwoGraves2D: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => <g><RedSky /><rect x={-40} y={460} width={1360} height={340} fill="#2A2026" />
  {[[440, a, "998"], [840, b, "999"]].map(([x, at, n]) => { const h = ss((t - (at as number)) / 0.3) * (1 + 0.15 * Math.sin(t * 20)) * (t > (at as number) ? 1 : 0);
    return <g key={n as string} transform={`translate(${x} 470)`}><path d="M -110 0 L -110 -200 Q 0 -260 110 -200 L 110 0 Z" fill="#8E9A92" stroke={I} strokeWidth={8} transform={`rotate(${h * 4})`} />
      <text x={0} y={-130} fontFamily="Georgia, serif" fontSize={60} fill="#3A3A34" textAnchor="middle" fontWeight={700}>{n}</text>
      <ellipse cx={0} cy={60 - h * 30} rx={170} ry={44 + h * 10} fill="#3A2C22" stroke={I} strokeWidth={5} />{h > 0.3 && <path d="M -80 50 L -30 30 L 10 60 L 60 30" stroke="#0A0608" strokeWidth={8} fill="none" />}</g>; })}</g>;
/** Dad's hand over the bent lantern: it lights, gold */
const Relight: React.FC<{ t: number; at: number }> = ({ t, at }) => { const l = ss((t - at) / 0.5), f = 1 + 0.07 * Math.sin(t * 10);
  return <g transform={`translate(640 380) scale(${1 + t * 0.05}) translate(-640 -380)`}><rect x={-40} y={-40} width={1360} height={800} fill="#2A1A10" /><RedSky k={1 - 0.5 * l} />
    <circle cx={640} cy={420} r={420 * l * f} fill="#FFC060" opacity={0.3 * l} /><rect x={-40} y={600} width={1360} height={200} fill="#2A2026" />
    <g transform="translate(640 600) rotate(-8)"><rect x={-80} y={-260} width={160} height={30} fill="#3A3A44" stroke={I} strokeWidth={6} /><path d="M -70 -230 L -60 -30 L 60 -40 L 76 -226 Z" fill={l > 0.2 ? "#F4D890" : "#4A4A54"} stroke={I} strokeWidth={6} />
      <path d="M -10 -228 L 0 -40 M 30 -228 L 26 -40" stroke="#3A3A44" strokeWidth={8} /><rect x={-80} y={-40} width={160} height={30} fill="#3A3A44" stroke={I} strokeWidth={6} />
      {l > 0 && <path d={`M 0 ${-190 - 20 * f} Q 26 -120 0 -80 Q -26 -120 0 ${-190 - 20 * f} Z`} fill="#FFB040" opacity={l} stroke="#E07020" strokeWidth={4} />}</g>
    <g transform={`translate(640 ${250 - 20 * l})`}><path d="M -200 -60 L 160 -40 Q 220 -30 230 10 L 140 30 L -200 40 Z" fill="#C8D8F0" stroke={I} strokeWidth={6} opacity={0.85} /><path d="M -200 -60 L -260 -70 L -260 50 L -200 40 Z" fill="#9AB0D4" stroke={I} strokeWidth={6} opacity={0.85} /></g></g>; };
const GlowG: React.FC<{ k?: number }> = ({ k = 1 }) => <g><rect x={0} y={0} width={1280} height={720} fill={RED} opacity={0.1 * k} style={{ mixBlendMode: "multiply" }} />
  <defs><radialGradient id="g17" cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#0A0410" stopOpacity={0} /><stop offset="1" stopColor="#0A0410" stopOpacity={0.5} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#g17)" /></g>;
const Sepia: React.FC = () => <rect x={0} y={0} width={1280} height={720} fill="#B89868" opacity={0.35} style={{ mixBlendMode: "multiply" }} />;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;
const INS = { kind: "cam" as const, cam: cam([0, 6, 9], [0, 0, 3]) };

// ------------------------------------------------------------------ the cemetery stands up
const AKS: V3 = g(3.4, 10.75), LW: V3 = g(4.0, 11.6), G3: V3 = g(2.25, 0.9);
const CLEAR = [0.2, 7.2, 6.4, 13.2];
const SETP = { field: true, fieldClear: CLEAR, fresh: true, third: "ALDRICH HALE", gate: true, redMoon: true, hands: [6.9, 9999] as [number, number] };
const WALKERS = Array.from({ length: 6 }, (_, i) => { const z = 6.9 + (i % 3) * 0.5, x0 = -6 - i * 0.9; return { id: "w" + i, cast: i % 2 ? "SKEL_WALK" : "SKEL_STAND", at: g(x0, z), turn: 1, walk: [g(x0, z), g(x0 + 7.5, z), 18.9, 23.6] as [V3, V3, number, number] }; });
const DEAD: Scene = {
  id: "a17_dead", set: "cemetery", setProps: SETP, wide: cam([3.4, 9, 2], [3.4, 0, 10], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AKS, turn: 0, expr: "shock" },
    { id: "lyra", cast: "LYRA14", at: LW, turn: 0, expr: "shock" },
    ...WALKERS,
    { id: "gp0", cast: "GRANDPA_G", at: G3, turn: 0, expr: "flat" },
    { id: "gp", cast: "GRANDPA_G", at: g(2.4, 9.3), turn: 0.2, expr: "happy" },
    { id: "mom", cast: "MARA_G", at: g(1.9, 9.6), turn: 0.3, expr: "happy" },
    { id: "dad", cast: "ROWAN_G", at: g(4.8, 9.6), turn: -0.3, expr: "flat" },
  ],
  extras: [{ n: 22, area: [-6, 6, 13.6, 18], kind: "zskel", face: [3.4, 10.75], seed: 171 }],
  beats: [
    { line: 0, frame: INS, overlay: (t, _c, ctx) => <><Claw t={t} down={rel(ctx, t, 3.4)} stop={rel(ctx, t, 4.3)} catchAt={rel(ctx, t, 5.3)} />
      <Gold text="ONE CLAW" x={640} y={110} t={t} at={rel(ctx, t, 1.6)} size={48} until={rel(ctx, t, 4.1)} /><Gold text="AND STOPS." x={640} y={110} t={t} at={rel(ctx, t, 4.25)} size={56} until={rel(ctx, t, 5.2)} />
      <Gold text="A BONY HAND" x={640} y={110} t={t} at={rel(ctx, t, 5.35)} size={54} /></> },
    // another hand; a hundred: low wide on the arms bursting up around them
    { line: 4, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([3.6, 0.5, 5.6], [3.4, 1.4, 10.6], 40), cam1: cam([3.6, 2.6, 4.4], [3.4, 1.0, 10.6], 44) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="ANOTHER" x={640} y={110} t={t} at={rel(ctx, t, 7.1)} size={50} until={rel(ctx, t, 8.1)} /><Gold text="A HUNDRED" x={640} y={110} t={t} at={rel(ctx, t, 8.2)} size={58} /></> },
    { line: 6, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([-2, 1.2, 4.0], [0, 0.8, -12], 46), cam1: cam([-2, 2.2, 6.0], [0, 0.6, -14], 48) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="THE OLD CEMETERY SPLITS OPEN" x={640} y={110} t={t} at={rel(ctx, t, 9.3)} size={46} /></> },
    { line: 7, frame: INS, overlay: (t, _c, ctx) => <><Rows t={t} r1={rel(ctx, t, 12.13)} r2={rel(ctx, t, 13.11)} all={rel(ctx, t, 14.21)} />
      <Gold text="ROW ONE" x={640} y={110} t={t} at={rel(ctx, t, 12.15)} size={50} until={rel(ctx, t, 13.0)} /><Gold text="ROW TWO" x={640} y={110} t={t} at={rel(ctx, t, 13.12)} size={50} until={rel(ctx, t, 14.1)} />
      <Gold text="EVERY ROW" x={640} y={110} t={t} at={rel(ctx, t, 14.22)} size={54} until={rel(ctx, t, 15.3)} /><Odometer t={t} at={rel(ctx, t, 15.4)} x={640} y={180} size={110} target={999} sub="GRAVES" /></> },
    // the breath: a crane reveal of the whole field risen, Akira tiny; lock on "nobody called them"
    { line: 11, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([12, 14, 22], [2, 0, 0], 50) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="NOBODY CALLED THEM" x={640} y={640} t={t} at={rel(ctx, t, 18.0)} size={48} white /></> },
    { line: 12, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([-3.2, 1.3, 3.6], [-3.2, 1.1, 7.2], 40), cam1: cam([0.6, 1.3, 3.6], [0.6, 1.1, 7.2], 40) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="THEY COME ANYWAY" x={640} y={640} t={t} at={rel(ctx, t, 19.1)} size={50} /></> },
    { line: 13, frame: INS, overlay: (t) => <Portrait t={t} name="AGNES MOTT" sub="SEAMSTRESS" prop="needles" /> },
    { line: 14, frame: INS, overlay: (t) => <Portrait t={t} name="SGT. CADE" sub="THREE MEDALS" prop="medals" /> },
    { line: 15, frame: INS, overlay: (t) => <Portrait t={t} name="HALVARD" sub="MASON" prop="hammer" /> },
    { line: 16, frame: INS, overlay: (t) => <Portrait t={t} name="TOMAS BRELL" sub="" prop="cap" /> },
    { line: 17, frame: INS, overlay: (t, _c, ctx) => <><Portrait t={t} name="MARTA" sub="ROW SIX" prop="wave" /><Gold text="waving at a little girl in the crowd" x={640} y={660} t={t} at={rel(ctx, t, 29.0)} size={38} white /></> },
    // 999 skulls turn in one ripple; then his eyes on his own name
    { line: 18, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([1.0, 2.6, 15.6], [3.4, 1.4, 10.8], 44), cam1: cam([2.0, 2.2, 14.6], [3.4, 1.5, 10.8], 40) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="THE SAME WORD" x={640} y={110} t={t} at={rel(ctx, t, 32.0)} size={50} /></> },
    { line: 19, act: { akira: "shovel" }, hide: ["gp", "mom", "dad", "gp0"], frame: { kind: "cam", cam: cam([3.4, 1.62, 8.9], [3.4, 1.6, 10.75], 26) },
      overlay: (t, _c, ctx) => <><GlowG k={0.6} /><Gold text="AKIRA" x={640} y={640} t={t} at={rel(ctx, t, 33.95)} size={76} /></> },
    { line: 20, frame: INS, overlay: (t, _c, ctx) => <><Flashes t={t} a={rel(ctx, t, 35.25)} /><Gold text="TEN YEARS" x={640} y={110} t={t} at={rel(ctx, t, 35.3)} size={52} until={rel(ctx, t, 37.0)} /><Gold text="THEY NEVER LEFT" x={640} y={110} t={t} at={rel(ctx, t, 37.05)} size={52} /></> },
  ],
};
// Osric's echo, at the Rite where nobody listened
const RITE: Scene = {
  id: "a17_rite", set: "trials", setProps: {}, wide: cam([0, 3, 2], [0, 1.5, -7], 44),
  actors: [{ id: "osric", cast: "OSRIC", at: [0, 0.5, -7.2], turn: 0, expr: "flat" }],
  beats: [{ line: 22, frame: { kind: "cam", cam: cam([0.2, 1.95, -3.6], [0, 1.85, -7.2], 30), cam1: cam([0.2, 1.95, -4.2], [0, 1.85, -7.2], 26) },
    overlay: (t, _c, ctx) => <><Sepia /><Gold text="THE DEAD CHOOSE HIM." x={640} y={640} t={t} at={rel(ctx, t, 38.4)} size={52} /></> }],
};
const FAMILY: Scene = {
  ...DEAD, id: "a17_family", extras: [{ n: 16, area: [-6, 6, 13.6, 18], kind: "zskel", face: [3.4, 10.75], seed: 172 }],
  beats: [
    // grave 1000 moves: Grandpa rises
    { line: 23, hide: ["gp", "mom", "dad", ...WALKERS.map((w) => w.id)], shake: [[41.0, 0.2]], frame: { kind: "cam", cam: cam(g(2.6, 4.4, 1.0), g(2.25, 0.9, 0.9), 34), cam1: cam(g(2.55, 4.0, 1.1), g(2.25, 0.9, 1.2), 30) },
      overlay: (t, _c, ctx) => <><GlowG /><Gold text="GRAVE 1000" x={640} y={110} t={t} at={rel(ctx, t, 40.8)} size={56} /></> },
    // 85mm push down the aisle: his line, eye level
    { line: 24, hide: ["gp0", "mom", "dad", ...WALKERS.map((w) => w.id)], frame: { kind: "cam", cam: cam(g(2.9, 11.9, 1.5), g(2.4, 9.3, 1.35), 30), cam1: cam(g(2.85, 11.6, 1.5), g(2.4, 9.3, 1.35), 27) },
      overlay: (t, _c, ctx) => <><GlowG k={0.6} /><Gold text="SOMEBODY HAD TO REMEMBER THEM" x={640} y={640} t={t} at={rel(ctx, t, 44.4)} size={44} until={rel(ctx, t, 46.3)} /><Gold text="YOU DID." x={640} y={640} t={t} at={rel(ctx, t, 46.45)} size={58} /></> },
    { line: 26, frame: INS, overlay: (t, _c, ctx) => <TwoGraves t={t} a={rel(ctx, t, 47.4)} b={rel(ctx, t, 49.8)} /> },
    { line: 28, hide: ["gp0", ...WALKERS.map((w) => w.id)], frame: { kind: "cam", cam: cam(g(2.2, 11.9, 1.1), g(1.9, 9.6, 1.4), 32) }, overlay: (t, _c, ctx) => <><GlowG k={0.6} /><Gold text="YOUR MOM" x={640} y={110} t={t} at={rel(ctx, t, 51.1)} size={54} /></> },
    { line: 29, hide: ["gp0", ...WALKERS.map((w) => w.id)], frame: { kind: "cam", cam: cam(g(4.4, 11.9, 1.1), g(4.8, 9.6, 1.45), 32) }, overlay: (t, _c, ctx) => <><GlowG k={0.6} /><Gold text="YOUR DAD" x={640} y={110} t={t} at={rel(ctx, t, 52.2)} size={54} /></> },
    { line: 30, frame: INS, overlay: (t, _c, ctx) => <><Relight t={t} at={rel(ctx, t, 57.3)} /><Gold text="THE BENT LANTERN" x={640} y={110} t={t} at={rel(ctx, t, 54.0)} size={50} until={rel(ctx, t, 57.2)} /><Gold text="IT LIGHTS." x={640} y={110} t={t} at={rel(ctx, t, 57.35)} size={60} /></> },
    { line: 32, hide: ["gp0", "gp", ...WALKERS.map((w) => w.id)], frame: { kind: "cam", cam: cam(g(2.1, 11.7, 1.45), g(1.9, 9.6, 1.4), 26) }, overlay: (t, _c, ctx) => <><GlowG k={0.4} /><Gold text="YOU KEPT SAYING OUR NAMES." x={640} y={640} t={t} at={rel(ctx, t, 58.5)} size={48} /></> },
    // Lyra's realisation: a two-shot lock, ends on her look
    { line: 33, expr: { lyra: "worried", akira: "flat" }, hide: ["gp0", "gp", "mom", "dad", ...WALKERS.map((w) => w.id)], frame: { kind: "cam", cam: cam([2.0, 1.5, 8.4], [3.7, 1.45, 11.2], 32) },
      overlay: (t, _c, ctx) => <><GlowG k={0.5} /><Gold text="TONIGHT, AT THE GATE. THE HANDS." x={640} y={640} t={t} at={rel(ctx, t, 60.7)} size={44} until={rel(ctx, t, 63.5)} /><Gold text="THAT WAS YOU TOO." x={640} y={640} t={t} at={rel(ctx, t, 63.7)} size={52} /></> },
  ],
};

export const ZERO_A17: Scene[] = [DEAD, RITE, FAMILY].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
