import React from "react";
import { Scene, Actor, V3 } from "./engine";
import { Gold, rel, cam, ss, StoneTitle } from "./zero_scenes";
import "./zero_cast";

/**
 * ZERO arc 4 (181.24-243.93 s; public/zero/a04/timeline.json, times relative to the arc). SEQ 2 THE LANTERN.
 * Two weeks later: the alarm bells at midnight (3 short, 1 long) -> the east wall torn open, faceless Hollows with amber eyes pour in ->
 * Dad takes the iron lantern off its hook and gives it to Akira, "Keep it lit", Mom: "Say our names" -> the door shuts -> the vigil on the
 * bottom stair (only the light changes: moon square, the fire dying, the hours) -> dawn, the bells stop, Hollowmere is safe -> the lantern
 * flickers once, twice, out; nobody comes through the door -> the funeral in the rain: two fresh graves, Hetta's shawl, Bram's cap, Garrick.
 * YouTube-safe: no bodies, no coffins; Hollows are faceless black shapes; no crimson anywhere (amber/white eyes).
 */
// ------------------------------------------------------------------ 2D inserts (1280 x 720)
const INK = "#151230";
/** the alarm bell in its tower against the night: 3 short strikes + 1 long, rings expand on each strike */
const BellTower: React.FC<{ t: number; hits: number[] }> = ({ t, hits }) => {
  const last = hits.filter((h) => h <= t).pop(), u = last === undefined ? 9 : t - last, long = last === hits[hits.length - 1];
  const sw = last === undefined ? 0 : Math.sin(u * (long ? 7 : 16)) * Math.exp(-u * (long ? 0.9 : 3.2)) * 24, push = 1 + t * 0.03;
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}>
    <defs><linearGradient id="btSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0A1030" /><stop offset="1" stopColor="#2A2E58" /></linearGradient></defs>
    <rect x={-60} y={-60} width={1400} height={840} fill="url(#btSky)" />
    {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 197) % 1280} cy={(i * 89) % 380} r={1.5 + (i % 3)} fill="#E8ECFF" opacity={0.6} />)}
    <path d="M -60 760 L -60 600 L 200 560 L 260 600 L 420 540 L 520 580 L 700 520 L 1340 560 L 1340 760 Z" fill="#141838" />
    {/* the tower */}
    <path d="M 470 760 L 480 330 L 800 330 L 810 760 Z" fill="#3A3E58" stroke={INK} strokeWidth={6} />
    <path d="M 450 336 L 640 170 L 830 336 Z" fill="#2A2E48" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M 530 600 L 530 380 Q 640 330 750 380 L 750 600 Z" fill="#141630" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M 480 ${420 + i * 45} L 800 ${420 + i * 45}`} stroke="#2E3250" strokeWidth={3} />)}
    {/* bell + clapper, swinging from the beam */}
    <path d="M 520 392 L 760 392" stroke="#5A3E2A" strokeWidth={16} />
    <g transform={`rotate(${sw} 640 395)`}>
      <path d="M 640 395 L 640 420" stroke={INK} strokeWidth={8} />
      <path d="M 568 540 C 580 470 590 420 640 418 C 690 420 700 470 712 540 L 724 556 L 556 556 Z" fill="#C89A3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M 596 470 Q 606 440 630 434" fill="none" stroke="#FFE7A0" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
      <g transform={`rotate(${-sw * 1.6} 640 420)`}><path d="M 640 420 L 640 548" stroke={INK} strokeWidth={6} /><circle cx={640} cy={556} r={13} fill="#4A3A2A" stroke={INK} strokeWidth={5} /></g>
    </g>
    {hits.map((h, i) => { const k = t - h; if (k < 0 || k > (i === hits.length - 1 ? 2.2 : 0.7)) return null; const L = i === hits.length - 1 ? 2.2 : 0.7;
      return [0, 1].map((j) => <ellipse key={i + "-" + j} cx={640} cy={490} rx={120 + (k + j * 0.12) * 520} ry={60 + (k + j * 0.12) * 260} fill="none" stroke="#FFE8B0" strokeWidth={6 - j * 2} opacity={0.55 * (1 - k / L)} />); })}
  </g>;
};
/** the east wall at night, torn open: a jagged gap, rubble, orange fire glow behind, smoke; the frame tilts up the tear */
const Breach: React.FC<{ t: number; out: number }> = ({ t, out }) => {
  const tilt = ss(t / 2.6) * 160, k = ss((t - out) / 0.6);
  return <g transform={`translate(0 ${-tilt * 0.6 + 60}) scale(1.08)`}>
    <defs><radialGradient id="brGlow" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stopColor="#FFD070" /><stop offset="0.45" stopColor="#FF8A30" /><stop offset="1" stopColor="#2A1830" /></radialGradient></defs>
    <rect x={-80} y={-200} width={1440} height={1100} fill="#0C1030" />
    <rect x={380} y={-40} width={520} height={760} fill="url(#brGlow)" />
    {/* the wall: big stone courses, with the tear cut out of it */}
    <path d="M -80 -200 L 1360 -200 L 1360 900 L -80 900 Z M 470 760 L 440 600 L 500 470 L 455 330 L 540 220 L 520 90 L 610 20 L 700 70 L 760 -10 L 800 150 L 860 260 L 820 400 L 880 520 L 840 640 L 880 760 Z" fill="#4A4E66" fillRule="evenodd" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    {Array.from({ length: 22 }, (_, i) => <path key={"c" + i} d={`M -80 ${-180 + i * 50} L 1360 ${-180 + i * 50}`} stroke="#3A3E56" strokeWidth={4} />)}
    {Array.from({ length: 70 }, (_, i) => { const x = -60 + (i % 10) * 150 + (Math.floor(i / 10) % 2) * 75, y = -180 + Math.floor(i / 10) * 50; return x > 420 && x < 900 && y > -20 ? null : <path key={"v" + i} d={`M ${x} ${y} L ${x} ${y + 50}`} stroke="#3A3E56" strokeWidth={4} />; })}
    {/* rubble at the foot of the tear */}
    {Array.from({ length: 16 }, (_, i) => <path key={"r" + i} d={`M ${380 + i * 34} ${760 - (i % 3) * 18} l 30 -26 l 26 18 l -8 28 Z`} fill="#5A5E76" stroke={INK} strokeWidth={4} />)}
    {/* smoke rolling out of the gap */}
    {Array.from({ length: 9 }, (_, i) => { const u = ((t * 0.25 + i * 0.11) % 1); return <circle key={"s" + i} cx={640 + Math.sin(i * 2.1) * 120 + u * 60} cy={500 - u * 600} r={60 + u * 120} fill="#2A2638" opacity={0.6 * (1 - u)} />; })}
    {/* embers */}
    {Array.from({ length: 24 }, (_, i) => { const u = ((t * 0.5 + i * 0.137) % 1); return <circle key={"e" + i} cx={480 + ((i * 53) % 360) + Math.sin(t * 3 + i) * 20} cy={720 - u * 760} r={3} fill="#FFC060" opacity={1 - u} />; })}
    {/* the first Hollows step out of the smoke */}
    {[[600, 520, 1], [700, 560, 0.85], [530, 600, 0.75]].map(([x, y, s], i) => <g key={"h" + i} opacity={k} transform={`translate(${x} ${y}) scale(${s})`}><HollowShape eyes={ss((t - out - 0.3 - i * 0.2) / 0.3)} /></g>)}
  </g>;
};
/** a Hollow: a tall faceless black shape, ragged edges, two amber eyes (never crimson) */
const HollowShape: React.FC<{ eyes: number; tt?: number }> = ({ eyes, tt = 0 }) => <g>
  <path d={`M -70 120 C -80 40 -60 -60 -50 -120 C -46 -170 -20 -200 0 -200 C 20 -200 46 -170 50 -120 C 60 -60 80 40 70 120 L 54 100 L 40 130 L 22 104 L 0 136 L -22 104 L -40 130 L -54 100 Z`}
    fill="#0A0812" stroke="#2A2438" strokeWidth={4} strokeLinejoin="round" transform={`skewX(${Math.sin(tt * 2) * 3})`} />
  <path d="M -50 -60 C -90 -20 -100 30 -96 70 M 50 -60 C 90 -20 100 30 96 70" stroke="#0A0812" strokeWidth={22} strokeLinecap="round" fill="none" />
  {eyes > 0 && <g opacity={eyes}>{[-18, 18].map((x) => <g key={x}><ellipse cx={x} cy={-150} rx={20 * eyes} ry={12 * eyes} fill="#FF9A20" opacity={0.35} /><ellipse cx={x} cy={-150} rx={9} ry={6} fill="#FFC44A" /><ellipse cx={x} cy={-150} rx={4} ry={3} fill="#FFF4D0" /></g>)}</g>}
</g>;
/** one Hollow, slow creep in: eyes ignite on "burning" */
const HollowCU: React.FC<{ t: number; ign: number }> = ({ t, ign }) => {
  const push = 1 + t * 0.05;
  return <g transform={`translate(640 400) scale(${push}) translate(-640 -400)`}>
    <defs><radialGradient id="hcBg" cx="0.5" cy="0.65" r="0.7"><stop offset="0" stopColor="#5A3020" /><stop offset="0.6" stopColor="#1A1428" /><stop offset="1" stopColor="#080814" /></radialGradient></defs>
    <rect x={-60} y={-60} width={1400} height={840} fill="url(#hcBg)" />
    {Array.from({ length: 10 }, (_, i) => { const u = ((t * 0.18 + i * 0.1) % 1); return <circle key={i} cx={200 + i * 100 + Math.sin(i) * 40} cy={700 - u * 300} r={80 + u * 140} fill="#1E1A2C" opacity={0.5 * (1 - u)} />; })}
    <g transform="translate(640 520) scale(2.2)"><HollowShape eyes={ss((t - ign) / 0.35)} tt={t} /></g>
    {t > ign && <rect x={0} y={0} width={1280} height={720} fill="#FFB040" opacity={0.18 * Math.max(0, 1 - (t - ign) / 0.3)} />}
  </g>;
};
/** dozens of Hollows pouring at the lens */
const HollowPour: React.FC<{ t: number }> = ({ t }) => <g>
  <rect x={-60} y={-60} width={1400} height={840} fill="#120E1E" />
  <rect x={340} y={-40} width={600} height={800} fill="#5A3020" opacity={0.6} />
  {Array.from({ length: 38 }, (_, i) => { const d = ((i * 0.083 + t * 0.55) % 1), s = 0.25 + d * d * 2.6, x = 640 + ((i * 137) % 900 - 450) * (0.3 + d * 1.2), y = 460 + d * 220;
    return { d, el: <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, d * 4)}><HollowShape eyes={1} tt={t + i} /></g> }; }).sort((a, b) => a.d - b.d).map((o) => o.el)}
</g>;
/** ECU of the lantern on Akira's knees: the flame dips on `dips`, goes out at `out` with a smoke curl; optional small shaking hands */
const LanternECU: React.FC<{ t: number; dips?: number[]; out?: number; shake?: number; hands?: boolean; dawn?: boolean }> = ({ t, dips = [], out = 1e9, shake = 0, hands = true, dawn }) => {
  const dip = dips.reduce((m, d) => Math.min(m, t < d ? 1 : 1 - 0.75 * Math.exp(-Math.pow((t - d) / 0.12, 2)) - (t - d < 0.1 ? 0.15 : 0)), 1);
  const f = t >= out ? 0 : dip * (1 + 0.08 * Math.sin(t * 19) + 0.05 * Math.sin(t * 31)), sx = shake * Math.sin(t * 41) * 4, sy = shake * Math.sin(t * 37 + 1) * 3;
  return <g transform={`translate(${sx} ${sy})`}>
    <rect x={-60} y={-60} width={1400} height={840} fill={dawn ? "#3A4A68" : "#140E1C"} />
    {f > 0 && <circle cx={640} cy={330} r={520 * f} fill="#FF9A40" opacity={0.22 * f} />}
    {f > 0 && <circle cx={640} cy={330} r={260 * f} fill="#FFC870" opacity={0.25 * f} />}
    {/* the iron lantern */}
    <path d="M 560 150 Q 640 60 720 150" fill="none" stroke={INK} strokeWidth={14} />
    <path d="M 540 150 L 740 150 L 780 190 L 500 190 Z" fill="#2A2630" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <rect x={510} y={190} width={260} height={290} fill={f > 0 ? "#FFE6A8" : "#4A5268"} opacity={f > 0 ? 0.55 + 0.4 * f : 0.85} stroke={INK} strokeWidth={8} />
    {f > 0 && <g transform={`translate(640 400) scale(${0.6 + 0.4 * f} ${f})`}><path d="M 0 -150 Q 50 -60 30 -10 Q 0 20 -30 -10 Q -50 -60 0 -150 Z" fill="#FF8A20" /><path d="M 0 -100 Q 24 -40 14 -10 Q 0 6 -14 -10 Q -24 -40 0 -100 Z" fill="#FFE08A" /></g>}
    <rect x={630} y={390} width={20} height={40} fill="#F2ECDE" stroke={INK} strokeWidth={4} />
    {t >= out && Array.from({ length: 6 }, (_, i) => { const u = t - out - i * 0.15; if (u < 0) return null; return <path key={i} d={`M 640 ${380 - u * 120} q ${20 + Math.sin(u * 4 + i) * 20} -30 0 -60 q -20 -30 0 -60`} fill="none" stroke="#B8B8C8" strokeWidth={6} opacity={Math.max(0, 0.6 - u * 0.4)} strokeLinecap="round" />; })}
    {[575, 705].map((x) => <path key={x} d={`M ${x} 190 L ${x} 480`} stroke="#2A2630" strokeWidth={10} />)}
    <rect x={495} y={470} width={290} height={34} rx={6} fill="#2A2630" stroke={INK} strokeWidth={8} />
    {hands && [-1, 1].map((sd) => <g key={sd} transform={`translate(${640 + sd * 190} 500)`}>
      <path d="M -70 -10 C -76 -60 76 -60 70 -10 L 64 60 C 30 80 -30 80 -64 60 Z" fill="#FFF2E8" stroke={INK} strokeWidth={8} strokeLinejoin="round" transform={`scale(${sd} 1)`} />
      <path d={`M ${sd * 60} 40 L ${sd * 260} 260`} stroke={INK} strokeWidth={90} strokeLinecap="round" /><path d={`M ${sd * 60} 40 L ${sd * 260} 260`} stroke="#8E7656" strokeWidth={78} strokeLinecap="round" /></g>)}
  </g>;
};
/** rain over the frame: slanted streaks + a cold desaturated wash */
const Rain: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => <g>
  <rect x={0} y={0} width={1280} height={720} fill="#5A6A80" opacity={0.18 * k} style={{ mixBlendMode: "multiply" }} />
  {Array.from({ length: 90 }, (_, i) => { const u = ((t * 1.7 + i * 0.0113 * 7) % 1), x = ((i * 151) % 1400) - 60 + u * 60, y = -80 + u * 900;
    return <path key={i} d={`M ${x} ${y} l -10 ${38 + (i % 3) * 10}`} stroke="#DCE6F4" strokeWidth={i % 4 ? 1.6 : 2.4} opacity={0.45 * k} />; })}
  <rect x={0} y={0} width={1280} height={720} fill="url(#rnV)" />
  <defs><radialGradient id="rnV" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#101826" stopOpacity={0} /><stop offset="1" stopColor="#101826" stopOpacity={0.55} /></radialGradient></defs>
</g>;
/** cold night grade (the vigil) / pale dawn grade */
const Grade: React.FC<{ c: string; o: number }> = ({ c, o }) => <rect x={0} y={0} width={1280} height={720} fill={c} opacity={o} style={{ mixBlendMode: "multiply" }} />;

// ------------------------------------------------------------------ the house at night
const NIGHT = { window: "#3A3E78", dark: true, hook: [[-1, 1], [16.1, 1], [16.15, 0]] as [number, number][], door: [[-1, 0], [25.7, 0], [26.2, 1], [26.75, 1], [27.0, 0]] as [number, number][], moon: [[-1, -3.6]] as [number, number][] };
const BREACH_WIN = "#C86A3A";
const FAMILY: Actor[] = [
  { id: "akira10", cast: "AKIRA10", at: [4.3, 0, 1.25], turn: 0.35, expr: "worried" },
  { id: "rowan", cast: "ROWAN", at: [6.0, 0, 0.75], turn: -0.25, expr: "flat", walk: [[6.0, 0, 0.75], [5.55, 0, 1.1], 16.4, 17.2] },
  { id: "mara", cast: "MARA", at: [6.65, 0, 1.6], turn: -0.35, expr: "worried", walk: [[6.65, 0, 1.6], [5.0, 0, 1.55], 19.6, 20.6] },
];
const BED: Scene = {
  id: "a4_bed", set: "marrowhouse", setProps: { ...NIGHT, window: "#2A3060" }, wide: cam([0.8, 2.2, 7.6], [-1.6, 0.9, 1.0], 50),
  sleepers: [{ x: 0, len: 1.15, gown: "#8E7656", w: 0.9 }], actors: [],
  beats: [
    // dead still, cold, a 24mm lock on the sleeping boy; the card; the bells arrive before anything moves
    { line: 0, frame: { kind: "cam", cam: cam([0.6, 2.4, 6.2], [-2.0, 0.8, 1.2], 50) },
      overlay: (t, _c, ctx) => <><Grade c="#4A5AA0" o={0.25} /><rect x={0} y={0} width={1280} height={720} fill="#000" opacity={0.35 * (1 - ss((t - rel(ctx, t, 2.4)) / 0.5))} />
        <StoneTitle t={t} at={rel(ctx, t, 0.35)} text="THE LANTERN" x={640} y={330} size={96} /><Gold text="TWO WEEKS LATER" x={640} y={420} t={t} at={rel(ctx, t, 0.95)} size={40} white /></> },
  ],
};
const BREACH: Scene = {
  id: "a4_breach", set: "marrowhouse", setProps: { ...NIGHT, window: BREACH_WIN }, wide: cam([0, 2, 7], [0, 1, 0]),
  actors: [{ id: "akira10", cast: "AKIRA10", at: [-4.2, 0, 1.35], turn: 0, expr: "shock" }],
  beats: [
    { line: 1, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <BellTower t={t - rel(ctx, t, 3.05)} hits={[0.19, 0.45, 0.71, 1.09]} /> },
    // "Breach." - whip to the wall, tilt up the tear; the first Hollows step out
    { line: 3, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, shake: [[5.25, 0.5]], overlay: (t, _c, ctx) => <><Breach t={t - rel(ctx, t, 5.1)} out={2.6} />
      <Gold text="BREACH" x={640} y={600} t={t} at={rel(ctx, t, 5.22)} size={84} /></> },
    { line: 5, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><HollowCU t={t - rel(ctx, t, 8.6)} ign={10.42 - 8.6} />
      <Gold text="no faces" x={640} y={620} t={t} at={rel(ctx, t, 9.6)} size={44} white until={rel(ctx, t, 10.4)} /><Gold text="BURNING EYES" x={640} y={620} t={t} at={rel(ctx, t, 10.45)} size={56} /></> },
    { line: 5, at: 0.73, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, shake: [[11.3, 0.35]], overlay: (t) => <HollowPour t={t} /> },
    // back inside: Akira at the window, the orange glow on the horizon
    { line: 6, act: { akira10: "look_down" }, frame: { kind: "cam", cam: cam([-4.05, 1.25, 3.9], [-4.2, 1.6, 0.3], 34), cam1: cam([-4.1, 1.3, 3.1], [-4.2, 1.7, 0.3], 32) },
      overlay: (t, _c, ctx) => <><Grade c="#5A60A8" o={0.18} /><Gold text="HOLLOWS" x={640} y={160} t={t} at={rel(ctx, t, 13.76)} size={80} /></> },
  ],
};
const HANDOFF: Scene = {
  id: "a4_handoff", set: "marrowhouse", setProps: { ...NIGHT, window: BREACH_WIN }, wide: cam([5.2, 1.8, 6.0], [5.3, 1.0, 0.8], 42), actors: FAMILY,
  beats: [
    { line: 7, act: { rowan: [{ do: "lift_hook", at: 0.3 }, { do: "carry_lantern", at: 1.55 }] }, expr: { akira10: "worried" },
      frame: { kind: "cam", cam: cam([5.2, 1.0, 3.6], [5.9, 1.55, 0.6], 38), cam1: cam([5.35, 1.05, 3.2], [5.9, 1.6, 0.6], 36) },
      overlay: (t, _c, ctx) => <><Grade c="#5A60A8" o={0.12} /><Gold text="THE IRON LANTERN" x={380} y={160} t={t} at={rel(ctx, t, 15.6)} size={52} /></> },
    { line: 8, act: { rowan: [{ do: "give_lantern" }, { do: "look_down", at: 0.8 }], akira10: { do: "hold_lantern", at: 0.75 } }, expr: { akira10: "worried" },
      frame: { kind: "cam", cam: cam([4.95, 1.65, 3.7], [4.95, 0.85, 1.1], 38) }, overlay: () => <Grade c="#5A60A8" o={0.12} /> },
    { line: 9, act: { akira10: "hold_lantern" }, expr: { rowan: "flat" },
      frame: { kind: "cam", cam: cam([4.55, 0.95, 2.6], [5.55, 1.45, 1.1], 30), cam1: cam([4.6, 0.95, 2.45], [5.55, 1.45, 1.1], 29) }, overlay: () => <Grade c="#5A60A8" o={0.12} /> },
    // Mom kneels; one slow push MCU -> CU on "Say our names"
    { line: 10, act: { mara: { do: "kneel", at: 0.0 }, akira10: "hold_lantern" }, hide: ["rowan"], expr: { mara: "sad" },
      frame: { kind: "cam", cam: cam([4.0, 0.78, 3.3], [4.95, 0.62, 1.55], 30), cam1: cam([4.4, 0.74, 2.55], [4.95, 0.62, 1.55], 21) },
      overlay: (t, _c, ctx) => <><Grade c="#5A60A8" o={0.12} /><Gold text="SAY OUR NAMES." x={640} y={160} t={t} at={rel(ctx, t, 21.68)} size={66} />
        <Gold text="as long as somebody says them, we're not gone" x={640} y={630} t={t} at={rel(ctx, t, 23.0)} size={36} white /></> },
    // the door shuts: Akira's back, the parents go out through the door, it closes, the bells muffle
    { line: 13, act: { mara: { do: "walk", to: [7.2, 0, 0.6], walk: 0.9, at: -0.6 }, rowan: { do: "walk", to: [7.25, 0, 0.5], walk: 0.9, at: -0.75 }, akira10: "hold_lantern" },
      frame: { kind: "cam", cam: cam([3.2, 1.25, 4.6], [6.6, 1.15, 0.3], 40) }, overlay: () => <Grade c="#4A50A0" o={0.18} /> },
  ],
};
// exits: the parents are drawn only inside the door opening once past it
HANDOFF.actors = FAMILY.map((a) => a.id === "akira10" ? a : { ...a, exit: { x0: 6.72, x1: 7.68, y1: 2.28, z: 0.08 } });
const STAIR: V3 = [-5.55, 0.12, 0.95];
const VIGIL: Scene = {
  id: "a4_vigil", set: "marrowhouse", wide: cam([-1.2, 1.6, 5.6], [-5.0, 0.8, 0.8], 46),
  setProps: { ...NIGHT, window: "#3A3E78", hook: [[-1, 0]], door: [[-1, 0]], fireK: [[-1, 0.9], [31.06, 0.9], [31.2, 0.55], [32.08, 0.55], [32.2, 0.3], [32.88, 0.3], [33.0, 0.08]] as [number, number][],
    moon: [[-1, -3.4], [31.06, -3.4], [31.12, -1.8], [32.08, -1.8], [32.14, -0.2], [32.88, -0.2], [32.94, 1.6]] as [number, number][] },
  actors: [{ id: "akira10", cast: "AKIRA10", at: STAIR, turn: 0.45, expr: "flat" }],
  beats: [
    // the 6 s lock: the boy never changes, only the light (moon square jumps, the fire steps down), the hours on the wall
    { line: 14, act: { akira10: "sit_lantern" }, frame: { kind: "cam", cam: cam([-1.0, 1.55, 5.4], [-4.9, 0.75, 0.8], 46) },
      overlay: (t, _c, ctx) => <><Grade c="#4A50A0" o={0.22} />{[["1:00", 31.06, 32.0], ["2:00", 32.08, 32.8], ["4:00", 32.88, 33.6]].map(([s, a, b]) =>
        <Gold key={s as string} text={s as string} x={1000} y={170} t={t} at={rel(ctx, t, a as number)} until={rel(ctx, t, b as number)} size={72} white />)}</> },
    { line: 19, act: { akira10: "sit_lantern_shake" }, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t) => <><LanternECU t={t} shake={1} /><Grade c="#4A50A0" o={0.1} /></> },
    { line: 20, act: { akira10: "sit_lantern" }, expr: { akira10: "worried" }, frame: { kind: "cam", cam: cam([-4.35, 0.78, 2.7], [-5.5, 0.62, 0.95], 32), cam1: cam([-4.45, 0.76, 2.45], [-5.5, 0.62, 0.95], 30) },
      overlay: (t, _c, ctx) => <><Grade c="#4A50A0" o={0.2} /><Gold text="you don't put it down" x={640} y={630} t={t} at={rel(ctx, t, 35.4)} size={40} white /></> },
  ],
};
const DAWN_P = { window: "#B8CCEE", dark: true, hook: [[-1, 0]] as [number, number][], door: [[-1, 0]] as [number, number][], fireK: [[-1, 0.0]] as [number, number][], moon: [[-1, -99]] as [number, number][] };
const DAWN: Scene = {
  id: "a4_dawn", set: "marrowhouse", setProps: DAWN_P, wide: cam([-1.2, 1.6, 5.6], [-5.0, 0.8, 0.8], 46),
  actors: [{ id: "akira10", cast: "AKIRA10", at: STAIR, turn: 0.45, expr: "flat" }],
  beats: [
    { line: 21, act: { akira10: "sit_lantern" }, frame: { kind: "cam", cam: cam([-3.4, 3.7, 3.4], [-5.4, 0.5, 0.95], 40) },
      overlay: (t, _c, ctx) => <><Grade c="#8AA0D8" o={0.22} /><Gold text="DAWN" x={640} y={160} t={t} at={rel(ctx, t, 36.64)} size={60} white /></> },
  ],
};
const TOWN_DAWN: Scene = {
  id: "a4_town", set: "town", setProps: { time: "day", clock: 6.0 }, wide: cam([0, 14, 16], [0, 1.5, -20], 50), actors: [],
  extras: [{ n: 4, area: [-3, 3, -22, -14], kind: "zguard", face: [0, -6], seed: 41 }],
  beats: [
    { line: 22, frame: { kind: "cam", cam: cam([2, 16, 20], [0, 1.0, -18], 48), cam1: cam([1.4, 13.5, 15.5], [0, 1.0, -19], 46) },
      overlay: (t, _c, ctx) => <><Grade c="#9AB0E0" o={0.35} /><Gold text="the breach is sealed" x={640} y={620} t={t} at={rel(ctx, t, 38.66)} size={44} white until={rel(ctx, t, 40.2)} />
        <Gold text="HOLLOWMERE IS SAFE." x={640} y={160} t={t} at={rel(ctx, t, 40.4)} size={64} /></> },
  ],
};
const OUT: Scene = {
  id: "a4_out", set: "marrowhouse", setProps: DAWN_P, wide: cam([-1.2, 1.6, 5.6], [-5.0, 0.8, 0.8], 46),
  actors: [{ id: "akira10", cast: "AKIRA10", at: STAIR, turn: 0.45, expr: "flat" }],
  beats: [
    // ECU flame lock: dips on "Once", dips on "Twice", dark. Then silence.
    { line: 24, act: { akira10: "sit_lantern" }, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <LanternECU t={t - rel(ctx, t, 41.8)} dips={[1.45, 2.08]} out={2.5} dawn /> },
    // the same blank face, LOCK; the door behind never opens
    { line: 27, act: { akira10: "sit_lantern_out" }, expr: { akira10: "flat" }, frame: { kind: "cam", cam: cam([-4.6, 0.82, 2.25], [-5.5, 0.66, 0.95], 26) },
      overlay: (t, _c, ctx) => <><Grade c="#8AA0D8" o={0.25} /><Gold text="nobody comes through the door" x={640} y={630} t={t} at={rel(ctx, t, 44.9)} size={40} white /></> },
  ],
};
// ------------------------------------------------------------------ the funeral in the rain
const MOURN: Actor[] = [
  { id: "akira10", cast: "AKIRA10", at: [0, 0, 1.75], turn: 0, expr: "flat" },
  { id: "hetta", cast: "HETTA", at: [-0.55, 0, 2.15], turn: 0.25, expr: "sad" },
  { id: "bram", cast: "BRAM", at: [1.25, 0, 2.45], turn: -0.15, expr: "sad" },
  { id: "tobin", cast: "TOBIN10", at: [-1.35, 0, 2.6], turn: 0.2, expr: "sad" },
  { id: "garrick", cast: "GARRICK10", at: [0.55, 0, 3.05], turn: -0.1, expr: "smug" },
  { id: "bertram", cast: "BERTRAM", at: [0.95, 0, 3.65], turn: -0.15, expr: "flat" },
];
const FUNERAL: Scene = {
  id: "a4_funeral", set: "cemetery", setProps: { field: false, rain: true, fresh: true }, wide: cam([0, 2.0, -2.2], [0, 1.0, 3], 46), actors: MOURN,
  extras: [{ n: 22, area: [-4.2, 4.2, 3.2, 7.5], kind: "zmourn", face: [0, 0.3], seed: 77 }],
  beats: [
    // match on the dark lantern: from rain on its glass, crane up to the overhead of the two fresh graves
    { line: 28, act: { akira10: "hold_lantern_out" }, frame: { kind: "cam", cam: cam([0.15, 0.85, 0.85], [0.05, 0.62, 1.75], 40), cam1: cam([0, 4.5, 0.6], [0, 0, 1.2], 50), cam2: cam([0, 10.5, 1.8], [0, 0, 1.0], 50), mid: 0.4 },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="11 MINUTES" x={640} y={160} t={t} at={rel(ctx, t, 47.4)} size={68} white /></> },
    { line: 29, act: { akira10: "hold_lantern_out" }, frame: { kind: "cam", cam: cam([2.6, 1.6, -1.2], [0, 1.0, 3.5], 44), cam1: cam([2.2, 1.55, -0.9], [0, 1.0, 3.5], 42) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="it rains for all of them" x={640} y={630} t={t} at={rel(ctx, t, 48.8)} size={40} white /></> },
    { line: 30, act: { akira10: "hold_lantern_out", hetta: { do: "shawl", at: 0.9 } }, frame: { kind: "cam", cam: cam([-0.15, 1.15, -0.4], [-0.25, 1.0, 2.0], 34), cam1: cam([-0.2, 1.1, 0.1], [-0.25, 1.0, 2.0], 31) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="WIDOW HETTA" x={360} y={160} t={t} at={rel(ctx, t, 50.6)} size={60} /></> },
    { line: 31, act: { hetta: "shawl", bram: [{ do: "look_down" }, { do: "wring", at: 0.55 }] }, frame: { kind: "cam", cam: cam([1.4, 1.9, 0.6], [1.25, 1.7, 2.45], 34), cam1: cam([1.35, 1.45, 0.75], [1.25, 1.25, 2.45], 34) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="BRAM THE BLACKSMITH" x={640} y={160} t={t} at={rel(ctx, t, 53.2)} size={56} /></> },
    { line: 32, act: { hetta: "shawl", bram: "wring", akira10: "hold_lantern_out" }, frame: { kind: "cam", cam: cam([0.2, 1.0, 0.3], [0.5, 1.0, 3.3], 36), cam1: cam([0.25, 1.0, 0.6], [0.6, 1.1, 3.3], 34) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="GARRICK + HIS FATHER" x={640} y={160} t={t} at={rel(ctx, t, 57.4)} size={50} /></> },
    // Garrick leans in over Akira's shoulder: low angle, smug
    { line: 33, act: { garrick: "sneer", bertram: "arms_crossed", hetta: "shawl" }, expr: { garrick: "smug" }, hide: ["bram", "tobin", "akira10", "hetta"], frame: { kind: "cam", cam: cam([0.35, 0.55, 1.6], [0.55, 1.05, 3.05], 32), cam1: cam([0.38, 0.55, 1.85], [0.55, 1.05, 3.05], 30) },
      overlay: (t) => <Rain t={t} /> },
    // 0.5 s: Tobin's head snaps up, fists - the handoff into arc 5
    { line: 33, at: 0.86, act: { tobin: "fists" }, expr: { tobin: "angry" }, frame: { kind: "cam", cam: cam([-1.2, 0.85, 1.3], [-1.35, 0.85, 2.6], 28) }, overlay: (t) => <Rain t={t} /> },
  ],
};

export const ZERO_A04: Scene[] = [BED, BREACH, HANDOFF, VIGIL, DAWN, TOWN_DAWN, OUT, FUNERAL].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
