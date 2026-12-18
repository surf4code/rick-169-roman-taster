import React from "react";
import { Scene, V3 } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";
import "./zero_arc17";
import { RedSky, Moon, King } from "./zero_arc16";
import { Pic } from "./zero_pic";

/**
 * ZERO arc 18 (1069.75-1117.46 s; public/zero/a18/timeline.json). The chains.
 * Across the square the Hollow King's army has stopped: a million chained dead staring at 1,002 free dead beside a living boy. No chains,
 * no leash -> one Hollow pulls at his crimson chain; it snaps; another; ten thousand -> they kneel, behind you (the 0:00 hook frame,
 * bookended) -> the King stands alone, lowers his head: the broken crown on his chest is the one you scraped clean on Stone One for six
 * years -> the Hollows were never monsters, they were the forgotten, and the very first one ever forgotten was a king -> you say his name:
 * "Vaelen." -> he stops; the chains on his wrists fall away; he comes apart into silver light, like ash in the wind -> the moon...
 */
const I = "#151230", RED = "#C8303A";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
/** the sea of Hollows: chained (crimson eyes) or freed (dim eyes, chain stubs); kneel 0..1 */
const Sea: React.FC<{ t: number; snapAt?: number; kneel?: number; still?: boolean; king?: boolean }> = ({ t, snapAt = 1e9, kneel = 0, still, king }) => {
  const sn = ss((t - snapAt) / 1.1), kn = ss(Math.max(0, Math.min(1, kneel))), z = 1.05 + t * (still ? 0.004 : 0.008);
  return <g><RedSky /><Moon x={1060} y={130} r={80} /><g transform={`translate(640 400) scale(${z}) translate(-640 -400)`}>
    {king ? <Pic n="hollows_king" /> : <><Pic n="hollows_sea" o={1 - sn} /><Pic n="hollows_snapped" o={sn * (1 - kn)} /><Pic n="hollows_kneel" o={kn} /></>}</g>
    <rect x={-40} y={-40} width={1360} height={800} fill={RED} opacity={0.06} /></g>;
};
export const Sea2D: React.FC<{ t: number; snapAt?: number; kneel?: number; still?: boolean; king?: boolean }> = ({ t, snapAt = 1e9, kneel = 0, still, king }) => <g><RedSky /><Moon x={1060} y={130} r={80} />
  <rect x={-40} y={400} width={1360} height={400} fill="#1E1418" />
  {king && <g transform="translate(640 60) scale(0.3)"><path d="M -260 1400 L -200 600 Q -260 400 -200 200 Q -120 40 0 30 Q 120 40 200 200 Q 260 400 200 600 L 260 1400 Z" fill="#0E0A12" stroke="#3A1820" strokeWidth={8} />
    {[-120, -60, 0, 60, 120].map((x, i) => <path key={i} d={`M ${x - 22} 40 L ${x} ${-90 - (i % 2) * 60} L ${x + 22} 40 Z`} fill="#1A1218" stroke="#5A4A50" strokeWidth={6} />)}<ellipse cx={-60} cy={140} rx={26} ry={16} fill="#FF8A2A" /><ellipse cx={60} cy={140} rx={26} ry={16} fill="#FF8A2A" /></g>}
  {Array.from({ length: 160 }, (_, i) => { const row = Math.floor(i / 20), col = i % 20, sc = 0.25 + row * 0.12, x = ((col * 70 + row * 23) % 1400) - 60 + (still ? 0 : Math.sin(t + i) * 2), y = 420 + row * 40;
    if (king && Math.abs(x - 640) < 130 && row < 4) return null;
    const free = t > snapAt + ((i * 37) % 40) * 0.03, kn = ss((kneel - ((i * 13) % 20) * 0.02) / 0.4);
    return <g key={i} transform={`translate(${x} ${y}) scale(${sc} ${sc * (1 - 0.4 * kn)})`}><path d="M -40 0 Q -40 -150 0 -170 Q 40 -150 40 0 Z" fill="#0E0A12" />
      <ellipse cx={-12} cy={-130} rx={7} ry={4} fill={free ? "#7A6A70" : "#FF8A2A"} /><ellipse cx={12} cy={-130} rx={7} ry={4} fill={free ? "#7A6A70" : "#FF8A2A"} />
      {free ? <><path d="M -44 -70 L -30 -66" stroke={RED} strokeWidth={8} opacity={0.6} /><path d="M 30 -56 L 44 -50" stroke={RED} strokeWidth={8} opacity={0.6} /></> : <path d="M -44 -70 L 44 -50" stroke={RED} strokeWidth={8} opacity={0.9} />}</g>; })}
  <rect x={-40} y={-40} width={1360} height={800} fill={RED} opacity={0.06} /></g>;
/** one Hollow pulls at his chain: it snaps (a link flies, glints) */
const Snap: React.FC<{ t: number; at: number }> = ({ t, at }) => { const u = t - at, pull = Math.min(1, Math.max(0, (t - at + 2) / 2)), s = u > 0;
  return <g transform={`translate(640 380) scale(${1 + Math.max(0, t) * 0.03}) translate(-640 -380)`}><RedSky />
    <path d="M 340 800 Q 340 300 520 220 Q 640 180 760 220 Q 940 300 940 800 Z" fill="#0E0A12" />
    <ellipse cx={560} cy={330} rx={30} ry={18} fill={s ? "#7A6A70" : "#FF8A2A"} /><ellipse cx={720} cy={330} rx={30} ry={18} fill={s ? "#7A6A70" : "#FF8A2A"} />
    {!s && <g>{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={420 + i * 52 + pull * (i - 4) * 6} cy={560} rx={30} ry={18} fill="none" stroke={RED} strokeWidth={10} />)}</g>}
    {s && <g><g transform={`translate(${-u * 300} ${u * u * 200})`}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={420 + i * 52} cy={560} rx={30} ry={18} fill="none" stroke={RED} strokeWidth={10} opacity={Math.max(0.2, 1 - u)} />)}</g>
      <g transform={`translate(${u * 300} ${u * u * 200})`}>{[5, 6, 7, 8].map((i) => <ellipse key={i} cx={420 + i * 52} cy={560} rx={30} ry={18} fill="none" stroke={RED} strokeWidth={10} opacity={Math.max(0.2, 1 - u)} />)}</g>
      <g transform={`translate(640 ${560 - u * 400}) rotate(${u * 400})`}><ellipse rx={30} ry={18} fill="none" stroke="#FFD0C0" strokeWidth={10} /></g>
      {u < 0.3 && <circle cx={640} cy={560} r={120 * (1 - u / 0.3)} fill="#FFE8E0" opacity={0.7} />}</g>}</g>; };
/** bare skeleton wrists: no chains, no leash */
const Wrists: React.FC<{ t: number }> = ({ t }) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#1A1620" />
  {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${220 + i * 280 - t * 40} 380)`}><path d="M -120 40 L 60 20" stroke="#ECE6D6" strokeWidth={26} strokeLinecap="round" />
    <path d="M -120 70 L 60 50" stroke="#DCD4C4" strokeWidth={18} strokeLinecap="round" />{[-20, 0, 20, 40].map((y, j) => <path key={j} d={`M 60 30 Q 110 ${y - 10} 150 ${y - 20}`} stroke="#ECE6D6" strokeWidth={12} strokeLinecap="round" fill="none" />)}</g>)}
  <rect x={-40} y={-40} width={1360} height={800} fill="#FFC880" opacity={0.08} /></g>;
/** the crown on his chest = the carving on Stone One: child hands scrape moss, then teen hands rub chalk (six years, one frame) */
const StoneMatch: React.FC<{ t: number; a: number }> = ({ t, a }) => { const u = ss((t - a) / 0.6), v = ss((t - a - 1.8) / 0.6);
  return <g><rect x={-40} y={-40} width={1360} height={800} fill={u < 0.5 ? "#0E0A12" : "#8A90A4"} />
    {u >= 0.5 && <g>{[0, 1, 2, 3, 4].map((j) => <path key={j} d={`M -40 ${120 + j * 130} L 1320 ${120 + j * 130}`} stroke="#6E7484" strokeWidth={5} />)}
      <path d={`M 80 120 L ${80 + (1 - v) * 1100} 120 L ${80 + (1 - v) * 1100} 660 L 80 660 Z`} fill="#5E7A4A" opacity={0.6 * (1 - v)} /></g>}
    <g transform="translate(640 400) scale(2.4)"><path d="M -90 60 L -90 -40 L -50 10 L -20 -70 L 0 -10 M 20 -30 L 40 -70 L 60 10 L 90 -40 L 90 60 Z" fill="none" stroke={u < 0.5 ? RED : "#3A3A44"} strokeWidth={10} strokeLinejoin="round" />
      <path d="M -10 -60 L 6 -20 L -4 10 L 12 60" stroke={u < 0.5 ? RED : "#3A3A44"} strokeWidth={8} fill="none" /></g>
    {u >= 0.5 && <g transform={`translate(${300 + Math.sin(t * 6) * 120} 560) scale(${v > 0.5 ? 1.25 : 0.9})`}><path d="M -80 60 L -60 -20 Q 0 -50 60 -20 L 80 60 Z" fill="#F4E0CC" stroke={I} strokeWidth={6} />
      {v > 0.5 && <rect x={40} y={-60} width={50} height={28} fill="#F4F4EE" stroke={I} strokeWidth={4} transform="rotate(-20)" />}</g>}
    {u >= 0.5 && <Gold text={v > 0.5 ? "AGE 16" : "AGE 10"} x={1120} y={660} t={t} at={a} size={40} white />}</g>; };
/** he comes apart into silver light, like ash in the wind, rising to the moon */
const Ash: React.FC<{ t: number; a: number }> = ({ t, a }) => { const u = Math.max(0, t - a);
  return <g><King t={t} part="crown" ash={Math.min(1, u / 2.6)} />
    {Array.from({ length: 140 }, (_, i) => { const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1, d = u * (0.6 + r(1));
      return <circle key={i} cx={420 + r(2) * 440 + d * 120 * (r(3) - 0.3)} cy={720 - r(4) * 520 - d * 160} r={2 + r(5) * 4} fill="#E8EEFF" opacity={Math.min(1, u * 2) * Math.max(0, 1 - d / 5)} />; })}</g>; };
const RedG: React.FC<{ k?: number }> = ({ k = 1 }) => <g><rect x={0} y={0} width={1280} height={720} fill={RED} opacity={0.12 * k} style={{ mixBlendMode: "multiply" }} />
  <defs><radialGradient id="r18" cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#1A0408" stopOpacity={0} /><stop offset="1" stopColor="#1A0408" stopOpacity={0.5} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#r18)" /></g>;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;
const INS = { kind: "cam" as const, cam: cam([0, 6, 9], [0, 0, 3]) };

// ------------------------------------------------------------------ the hook frame again: Akira, the free dead around him
const AK20: V3 = g(0, -1, -0.02);
const KN: [number, number][] = [[-2.6, -2.4], [-1.5, -3.1], [-0.4, -3.4], [0.8, -3.3], [1.9, -2.9], [2.9, -2.2], [-3.4, -0.6], [3.5, -0.8], [-2.2, -4.4], [0.2, -4.6], [2.4, -4.3]];
const STANDOFF: Scene = {
  id: "a18_standoff", set: "cemetery", setProps: { redMoon: true }, wide: cam([0, 3.2, 12], [0, 1.2, -1], 40), light: [-10, 16, -95],
  actors: [{ id: "akira", cast: "AKIRA20S", at: AK20, turn: 0, expr: "flat", gaze: [0, 0.02] },
    ...KN.map(([x, z], i) => ({ id: "k" + i, cast: "SKEL_STAND", at: g(x, z), turn: -x * 0.12 }))],
  beats: [
    { line: 0, frame: INS, overlay: (t, _c, ctx) => <><Sea t={t} still={t > rel(ctx, t, 3.2)} /><Gold text="THE ARMY HAS STOPPED" x={640} y={110} t={t} at={rel(ctx, t, 3.0)} size={50} /></> },
    // scale crane over the free dead; warm-lit Akira at the centre
    { line: 1, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0, 3.4, 11.5], [0, 1.2, -1], 38), cam1: cam([0, 7.5, 16], [0, 0.6, -2], 44) },
      overlay: (t, _c, ctx) => <><RedG /><HUD t={t} at={rel(ctx, t, 5.0)} text="1,000,000 CHAINED  vs  1,002 FREE + 1 BOY" /><Gold text="A LIVING BOY" x={640} y={640} t={t} at={rel(ctx, t, 9.0)} size={48} /></> },
    { line: 2, frame: INS, overlay: (t, _c, ctx) => <><Wrists t={t} /><Gold text="NO CHAINS" x={640} y={110} t={t} at={rel(ctx, t, 10.6)} size={56} until={rel(ctx, t, 11.6)} /><Gold text="NO LEASH" x={640} y={110} t={t} at={rel(ctx, t, 11.7)} size={56} /></> },
    { line: 4, frame: INS, overlay: (t, _c, ctx) => <><Snap t={t} at={rel(ctx, t, 14.9)} /><Gold text="IT SNAPS." x={640} y={110} t={t} at={rel(ctx, t, 14.9)} size={60} /></> },
    { line: 6, frame: INS, overlay: (t, _c, ctx) => <><Sea t={t} snapAt={rel(ctx, t, 16.0)} kneel={(t - rel(ctx, t, 18.6)) / 1.2} still />
      <Gold text="ANOTHER" x={640} y={110} t={t} at={rel(ctx, t, 16.0)} size={50} until={rel(ctx, t, 17.0)} /><Odometer t={t} at={rel(ctx, t, 17.1)} x={640} y={200} size={110} target={10000} sub="CHAINS SNAPPED" />
      <Gold text="THEY KNEEL" x={640} y={640} t={t} at={rel(ctx, t, 18.7)} size={56} /></> },
    // the peak: the 0:00 hook frame, exactly
    { line: 9, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0, 14, 28], [0, 0.4, -8], 48) },
      overlay: (t, _c, ctx) => <><RedG k={0.7} /><Odometer t={t} at={rel(ctx, t, 19.95)} x={640} y={190} size={104} target={1000000} sub="KNEELING BEHIND YOU" /><Gold text="BEHIND YOU" x={640} y={640} t={t} at={rel(ctx, t, 19.9)} size={58} /></> },
    { line: 10, frame: INS, overlay: (t, _c, ctx) => <><Sea t={t} snapAt={-99} kneel={1} still king /><Gold text="THE HOLLOW KING STANDS ALONE" x={640} y={660} t={t} at={rel(ctx, t, 20.8)} size={44} /></> },
    { line: 11, frame: INS, overlay: (t, _c, ctx) => <><King t={t - rel(ctx, t, 22.95)} part="crown" /><Gold text="HE LOWERS HIS HEAD" x={640} y={660} t={t} at={rel(ctx, t, 23.0)} size={44} white /></> },
    { line: 12, frame: INS, overlay: (t, _c, ctx) => <><StoneMatch t={t} a={rel(ctx, t, 26.6)} /><Gold text="THE SAME CROWN" x={640} y={110} t={t} at={rel(ctx, t, 25.0)} size={52} until={rel(ctx, t, 26.5)} /><Gold text="STONE ONE" x={640} y={110} t={t} at={rel(ctx, t, 26.7)} size={56} /></> },
    { line: 13, frame: INS, overlay: (t, _c, ctx) => <><Sea t={t} snapAt={-99} kneel={1} still /><Gold text="NEVER MONSTERS" x={640} y={110} t={t} at={rel(ctx, t, 29.7)} size={52} until={rel(ctx, t, 31.4)} /><Gold text="THE FORGOTTEN" x={640} y={110} t={t} at={rel(ctx, t, 31.5)} size={56} /></> },
    { line: 15, frame: INS, overlay: (t, _c, ctx) => <><King t={2.2 + (t - rel(ctx, t, 32.63)) * 0.1} part="tall" /><Gold text="THE FIRST ONE EVER FORGOTTEN" x={640} y={110} t={t} at={rel(ctx, t, 33.0)} size={44} until={rel(ctx, t, 35.0)} /><Gold text="A KING" x={640} y={110} t={t} at={rel(ctx, t, 35.1)} size={64} /></> },
    // you say his name: creep, then his lips on the name
    { line: 16, act: { akira: "shovel" }, expr: { akira: "sad" }, frame: { kind: "cam", cam: cam(g(0.2, 1.6, 1.25), g(0, -1, 1.5), 30), cam1: cam(g(0.18, 1.2, 1.3), g(0, -1, 1.52), 28) },
      overlay: (t, _c, ctx) => <><RedG k={0.6} /><Gold text="you say his name" x={640} y={640} t={t} at={rel(ctx, t, 36.1)} size={42} white /></> },
    { line: 17, act: { akira: "shovel" }, expr: { akira: "flat" }, frame: { kind: "cam", cam: cam(g(0.05, 0.85, 1.55), g(0, -1, 1.55), 26) }, overlay: (t, _c, ctx) => <><RedG k={0.5} /><Gold text="VAELEN." x={640} y={640} t={t} at={rel(ctx, t, 37.4)} size={74} /></> },
    { line: 18, frame: INS, overlay: (t, _c, ctx) => <><King t={0} part="chest" chainFall={ss((t - rel(ctx, t, 40.3)) / 1.6)} /><Gold text="HE STOPS" x={640} y={110} t={t} at={rel(ctx, t, 38.6)} size={56} until={rel(ctx, t, 40.1)} /><Gold text="THE CHAINS FALL AWAY" x={640} y={110} t={t} at={rel(ctx, t, 40.3)} size={50} /></> },
    { line: 20, frame: INS, overlay: (t, _c, ctx) => <><Ash t={t} a={rel(ctx, t, 43.4)} /><Gold text="SILVER LIGHT" x={640} y={110} t={t} at={rel(ctx, t, 43.6)} size={54} until={rel(ctx, t, 46.9)} /><Gold text="THE MOON" x={640} y={110} t={t} at={rel(ctx, t, 47.1)} size={54} /></> },
  ],
};

export const ZERO_A18: Scene[] = [STANDOFF].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
