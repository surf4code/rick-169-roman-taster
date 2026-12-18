import React from "react";
import { Pic } from "./zero_pic";
import { Scene, V3 } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";

/**
 * ZERO arc 14 (842.94-920.76 s; public/zero/a14/timeline.json). SEQ 6 -> the night the dead stand up.
 * "Move, son." "You don't." Pell + Dace drag him out of the gate; Garrick unhooks the lantern, holds it to the torch: "This was your
 * daddy's?" -> throws it against Stone One (slow motion, glass, the flame goes out) -> ten years he never shouted; now he does: bare hands,
 * no magic, no plan; the hounds knock him flat -> he crawls, scoops the glass (it bites, no blood shown) -> "You said you'd come back!" x2
 * -> his eyes roll white, black -> what you don't see: the ground splits, 50 bony hands, Garrick pulled in to the waist, carts flipped,
 * bars snapped like breadsticks, hounds bolt, Pell + Dace halfway to town, Sable's empty boots -> 30 seconds -> the hands sink, quiet, he
 * opens his eyes: 40 men staring, torches shaking; Garrick: "Monster! He's a monster!" -> his palm: "What did I do?"
 * Comedy beats are deadpan locks. YouTube-safe: no blood (glass glints only), nobody is hurt on screen.
 */
const I = "#151230";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
const INS = { kind: "cam" as const, cam: cam([0, 6, 9], [0, 0, 3]) };
// ------------------------------------------------------------------ 2D inserts
/** the lantern hits Stone One in slow motion: glass, the flame goes out */
const Smash: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const u = t - at, fly = Math.min(1, Math.max(0, (u + 0.9) / 0.9)), sc = 0.4 + fly * 1.2, hit = u > 0, k = Math.max(0, u) * 0.35;
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#14162A" />
    <rect x={380} y={60} width={520} height={680} fill="#8A90A4" stroke={I} strokeWidth={10} />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={400 + i * 125} y={0} width={90} height={110} fill="#6E7484" stroke={I} strokeWidth={8} />)}
    {[0, 1, 2, 3, 4].map((j) => <path key={j} d={`M 380 ${160 + j * 120} L 900 ${160 + j * 120}`} stroke="#6E7484" strokeWidth={5} />)}
    {!hit && <g transform={`translate(640 380) scale(${sc}) rotate(${fly * 30})`}>
      <circle r={180} fill="#FFB060" opacity={0.2} /><rect x={-60} y={-90} width={120} height={150} fill="#F4D890" stroke={I} strokeWidth={8} />
      <path d="M 0 -60 Q 22 -10 0 30 Q -22 -10 0 -60 Z" fill="#FF9A30" /><rect x={-70} y={-110} width={140} height={24} fill="#3A3A44" stroke={I} strokeWidth={6} /><rect x={-70} y={60} width={140} height={24} fill="#3A3A44" stroke={I} strokeWidth={6} /></g>}
    {hit && <g>{Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + 0.3, d = 60 + k * (280 + (i % 5) * 60), x = 640 + Math.cos(a) * d, y = 380 + Math.sin(a) * d * 0.7 + k * k * 200;
        return <path key={i} d={`M ${x} ${y} l ${8 + (i % 3) * 6} ${-10 - (i % 4) * 4} l ${6} ${14} Z`} fill="#E8F4FF" stroke="#9AB0C8" strokeWidth={2} opacity={0.9} />; })}
      <g transform={`translate(${640 - k * 120} ${430 + k * 300}) rotate(${k * 200})`}><rect x={-70} y={-12} width={140} height={24} fill="#3A3A44" stroke={I} strokeWidth={6} /></g>
      <circle cx={640} cy={380} r={160 * Math.max(0, 1 - u * 2)} fill="#FFB060" opacity={0.5 * Math.max(0, 1 - u * 2)} />
      {u < 0.6 && <path d={`M 640 ${330 - 40 * (1 - u)} Q 664 370 640 400 Q 616 370 640 ${330 - 40 * (1 - u)} Z`} fill="#FF9A30" opacity={1 - u / 0.6} />}
      {u > 0.5 && <path d={`M 640 380 q 10 -60 -10 -120 q 20 -40 0 -90`} stroke="#8A8E9A" strokeWidth={6} fill="none" opacity={Math.min(0.6, (u - 0.5))} />}</g>}
  </g>;
};
/** palms full of glass: glints, fingers close (no blood) */
const Palms2D: React.FC<{ t: number; close: number }> = ({ t, close }) => { const c = ss((t - close) / 0.6);
  const hand = (sd: number) => <g transform={`translate(${640 + sd * 200} 470) scale(${sd} 1)`}>
    <path d="M -150 120 L -80 40 Q -70 -40 0 -50 Q 80 -50 90 20 L 120 120 Z" fill="#F4E0CC" stroke={I} strokeWidth={7} strokeLinejoin="round" />
    {[-55, -10, 35, 78].map((x, i) => { const L = (120 - Math.abs(i - 1.5) * 18) * (1 - 0.75 * c);
      return <path key={i} d={`M ${x} -40 L ${x + i * 4 - 6} ${-40 - L}`} stroke={I} strokeWidth={36} strokeLinecap="round" />; })}
    {[-55, -10, 35, 78].map((x, i) => { const L = (120 - Math.abs(i - 1.5) * 18) * (1 - 0.75 * c);
      return <path key={"f" + i} d={`M ${x} -40 L ${x + i * 4 - 6} ${-40 - L}`} stroke="#F4E0CC" strokeWidth={24} strokeLinecap="round" />; })}
    <path d={`M -80 40 Q ${-140 + 50 * c} ${-20 + 30 * c} ${-150 + 70 * c} ${-80 + 70 * c}`} stroke={I} strokeWidth={36} strokeLinecap="round" fill="none" />
    <path d={`M -80 40 Q ${-140 + 50 * c} ${-20 + 30 * c} ${-150 + 70 * c} ${-80 + 70 * c}`} stroke="#F4E0CC" strokeWidth={24} strokeLinecap="round" fill="none" />
    <path d="M -60 60 Q 0 20 60 50" stroke="#D8BCA8" strokeWidth={5} fill="none" />
    {c < 0.8 && [[-40, 10], [10, 30], [50, -10], [-10, 70], [40, 80]].map(([x, y], i) => <path key={"g" + i} d={`M ${x} ${y} l 14 -18 l 9 22 Z`} fill="#E8F4FF" stroke="#7A90B0" strokeWidth={3} opacity={1 - c} />)}
    {c < 0.8 && [[-34, 2], [56, -16], [16, 24]].map(([x, y], i) => <circle key={"s" + i} cx={x} cy={y} r={4 + 4 * Math.abs(Math.sin(t * 5 + i * 2))} fill="#FFFFFF" opacity={1 - c} />)}
    <path d="M -150 120 L -190 260 L 150 260 L 120 120 Z" fill="#1E1C26" stroke={I} strokeWidth={6} /></g>;
  return <g transform={`translate(640 420) scale(${1 + t * 0.03}) translate(-640 -420)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#1C1E2C" /><rect x={-40} y={560} width={1360} height={240} fill="#2E2A24" />
    {hand(-1)}{hand(1)}<rect x={-40} y={-40} width={1360} height={800} fill="#FF9A40" opacity={0.08} /></g>; };
/** Garrick, pulled into the ground to the waist, bony hands at his belt; talk animates the mouth */
const GarrickPit: React.FC<{ t: number; talk?: boolean; point?: boolean; high?: boolean }> = ({ t, talk, point, high }) => { const m = talk ? Math.abs(Math.sin(t * 11)) : 0.3, wob = Math.sin(t * 7) * 4;
  return <g transform={high ? "translate(640 360) scale(0.9) translate(-640 -330)" : ""}><rect x={-40} y={-40} width={1360} height={800} fill="#141A2A" />
    <path d="M -40 480 Q 640 440 1320 480 L 1320 760 L -40 760 Z" fill="#1E2A1E" />
    <g transform={`translate(${640 + wob} 0)`}>
      <path d="M -150 500 L -130 300 Q 0 270 130 300 L 150 500 Z" fill="#B02030" stroke={I} strokeWidth={8} />
      {[330, 370, 410, 450].map((y) => <circle key={y} cx={0} cy={y} r={7} fill="#E8C040" />)}<path d="M 0 300 L 0 500" stroke="#7A1018" strokeWidth={4} />
      <path d="M -130 320 Q -220 260 -250 170" stroke="#B02030" strokeWidth={46} strokeLinecap="round" fill="none" /><circle cx={-252} cy={160} r={26} fill="#FFFFFF" stroke={I} strokeWidth={5} />
      {point ? <><path d="M 130 320 L 330 300" stroke="#B02030" strokeWidth={46} strokeLinecap="round" /><circle cx={345} cy={298} r={26} fill="#FFFFFF" stroke={I} strokeWidth={5} /><path d="M 360 296 L 400 290" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" /></> :
        <><path d="M 130 320 Q 220 260 250 170" stroke="#B02030" strokeWidth={46} strokeLinecap="round" fill="none" /><circle cx={252} cy={160} r={26} fill="#FFFFFF" stroke={I} strokeWidth={5} /></>}
      <circle cx={0} cy={190} r={110} fill="#F4F0EC" stroke={I} strokeWidth={8} /><path d="M -110 170 Q -100 70 0 70 Q 100 70 110 170 Q 60 120 0 125 Q -60 120 -110 170 Z" fill="#E06A2A" stroke={I} strokeWidth={6} />
      <circle cx={-38} cy={190} r={22} fill="#FFFFFF" stroke={I} strokeWidth={5} /><circle cx={38} cy={190} r={22} fill="#FFFFFF" stroke={I} strokeWidth={5} /><circle cx={-38} cy={192} r={7} fill={I} /><circle cx={38} cy={192} r={7} fill={I} />
      <ellipse cx={0} cy={250} rx={18} ry={6 + 16 * m} fill="#3A1418" stroke={I} strokeWidth={4} /></g>
    <ellipse cx={640} cy={505} rx={250} ry={46} fill="#3A2C20" stroke={I} strokeWidth={6} />
    {[-170, -90, 80, 160].map((x, i) => <g key={i} transform={`translate(${640 + x + wob} 505) rotate(${(i - 1.5) * 14})`}><path d="M 0 30 L 0 -26" stroke="#ECE6D6" strokeWidth={14} strokeLinecap="round" />
      {[-12, -4, 4, 12].map((f, j) => <path key={j} d={`M 0 -26 Q ${f * 1.6} -44 ${f * 2.2} -40`} stroke="#ECE6D6" strokeWidth={7} strokeLinecap="round" fill="none" />)}</g>)}
    <path d="M -40 520 Q 640 500 1320 520 L 1320 760 L -40 760 Z" fill="#1E2A1E" opacity={0.85} /></g>; };
/** Pell and Dace, two small figures running down the hill toward the town lights */
const RunToTown: React.FC<{ t: number }> = ({ t }) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#121628" />
  <path d="M -40 300 Q 400 360 1320 620 L 1320 760 L -40 760 Z" fill="#1E2A1E" />
  {Array.from({ length: 14 }, (_, i) => <rect key={i} x={1000 + (i % 7) * 34} y={560 + Math.floor(i / 7) * 26} width={16} height={12} fill="#F4C870" opacity={0.85} />)}
  {[0, 1].map((i) => { const u = Math.min(1, t * 0.22 + i * 0.04), x = 260 + u * 620 + i * 40, y = 370 + u * 170 + i * 10, b = Math.abs(Math.sin(t * 14 + i)) * 8;
    return <g key={i} transform={`translate(${x} ${y - b}) scale(0.8)`}><circle cx={0} cy={-62} r={16} fill="#F4E0CC" stroke={I} strokeWidth={3} /><rect x={-12} y={-46} width={24} height={34} fill={i ? "#4E6A3A" : "#C8B488"} stroke={I} strokeWidth={3} />
      <path d={`M -6 -12 L ${-14 + Math.sin(t * 14) * 10} 14 M 6 -12 L ${14 - Math.sin(t * 14) * 10} 14`} stroke={I} strokeWidth={6} strokeLinecap="round" /></g>; })}
  {Array.from({ length: 8 }, (_, i) => <circle key={"d" + i} cx={240 + ((t * 120 + i * 30) % 640)} cy={380 + ((t * 30 + i * 9) % 160)} r={10 + i} fill="#6A6A6A" opacity={0.15} />)}</g>;
/** his eyes roll white: the glasses fill with a white glow */
const WhiteEyes: React.FC<{ t: number; at: number; fade?: number }> = ({ t, at, fade = 99 }) => { const w = ss((t - at) / 0.6) * (1 - ss((t - fade) / 0.8)), push = 1 + t * 0.05;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#F4E2CC" />
    <path d="M -40 -40 L 1320 -40 L 1320 120 Q 640 40 -40 120 Z" fill="#16141C" />
    {[-1, 1].map((sd) => <g key={sd}><circle cx={640 + sd * 230} cy={330} r={170} fill="#FFFFFF" stroke="#2A2440" strokeWidth={22} />
      <circle cx={640 + sd * 230 + 10} cy={330 - 70 * w} r={60} fill="#1A1820" opacity={1 - w} />
      <circle cx={640 + sd * 230} cy={330} r={150 * w} fill="#FFFFFF" opacity={w} /><circle cx={640 + sd * 230} cy={330} r={260 * w} fill="#E8F0FF" opacity={0.5 * w} /></g>)}
    <path d="M 640 260 Q 640 330 600 380" stroke="#2A2440" strokeWidth={22} fill="none" />
    <rect x={-40} y={-40} width={1360} height={800} fill="#FFFFFF" opacity={0.35 * w} /></g>; };
/** a cart flips (deadpan lock) */
const Cart2D: React.FC<{ t: number; at: number }> = ({ t, at }) => { const f = ss((t - at) / 0.5);
  return <g><rect x={-40} y={-40} width={1360} height={800} fill="#121628" /><rect x={-40} y={520} width={1360} height={280} fill="#2A2E24" />
    <g transform={`translate(640 520) rotate(${-180 * f}) translate(0 ${-60})`}><rect x={-240} y={-90} width={480} height={150} fill="#7A5A3A" stroke={I} strokeWidth={8} />
      {[-150, 150].map((x) => <g key={x}><circle cx={x} cy={80} r={70} fill="#5A4030" stroke={I} strokeWidth={8} /><circle cx={x} cy={80} r={14} fill="#2A2020" /></g>)}
      {[-160, -80, 0, 80, 160].map((x) => <rect key={x} x={x - 6} y={-150} width={12} height={70} fill="#5A5E68" stroke={I} strokeWidth={4} />)}</g>
    {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`translate(${520 + (i % 3) * 60} ${560 + Math.floor(i / 3) * 40}) rotate(${-20 + i * 10})`} opacity={f}><rect x={-8} y={-50} width={16} height={100} fill="#ECE6D6" stroke={I} strokeWidth={4} /></g>)}
  </g>; };
/** iron bars snapped like breadsticks */
const Bars2D: React.FC<{ t: number; at: number }> = ({ t, at }) => { const f = ss((t - at) / 0.25);
  return <g><rect x={-40} y={-40} width={1360} height={800} fill="#121628" />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${360 + i * 280} 380)`}>
      <g transform={`rotate(${-20 * f})`}><rect x={-14} y={-260} width={28} height={250} fill="#5A5E68" stroke={I} strokeWidth={6} /></g>
      <g transform={`rotate(${25 * f})`}><rect x={-14} y={10} width={28} height={250} fill="#5A5E68" stroke={I} strokeWidth={6} /></g>
      <g transform={`translate(-40 -10)`}><path d="M 0 0 L -20 -30 L -10 -40 L 10 -20 Z" fill="#ECE6D6" stroke={I} strokeWidth={4} /></g>
      <g transform={`translate(40 10)`}><path d="M 0 0 L 20 30 L 10 40 L -10 20 Z" fill="#ECE6D6" stroke={I} strokeWidth={4} /></g>
      {f > 0.5 && <path d="M -30 0 L 30 0" stroke="#FFE8A0" strokeWidth={4} opacity={2 - 2 * f} />}</g>)}</g>; };
/** Sable's boots, still stuck in the mud */
const Boots2D: React.FC<{ t: number }> = ({ t }) => <g transform={`translate(640 420) scale(${1 + t * 0.02}) translate(-640 -420)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#121628" /><path d="M -40 470 Q 640 440 1320 470 L 1320 760 L -40 760 Z" fill="#3A2E22" />
  {[-1, 1].map((sd) => <g key={sd} transform={`translate(${640 + sd * 150} 470) scale(1.4)`}><path d="M -55 -170 L 55 -170 L 60 10 L -60 10 Z" fill="#24243A" stroke={I} strokeWidth={8} />
    <path d="M -55 -170 L 55 -170 L 50 -150 L -50 -150 Z" fill="#D8AC3C" stroke={I} strokeWidth={5} /><ellipse cx={0} cy={-170} rx={55} ry={12} fill="#0E0E18" /></g>)}
  <ellipse cx={640} cy={480} rx={260} ry={26} fill="#2A2018" opacity={0.8} /></g>;
const Palms: React.FC<{ t: number; close: number }> = ({ t, close }) => { const c = ss((t - close) / 0.6);
  return <g transform={`translate(640 420) scale(${1 + t * 0.03}) translate(-640 -420)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#1C1E2C" /><rect x={-40} y={560} width={1360} height={240} fill="#2E2A24" />
    <Pic n="palms_open" o={1 - c} dy={Math.sin(t * 2.2) * 3} /><Pic n="palms_fist" o={c} dy={-6 * c} />
    {c < 0.8 && [[470, 400], [800, 380], [530, 470], [760, 450]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3 + 3 * Math.abs(Math.sin(t * 5 + i * 2))} fill="#FFFFFF" opacity={(1 - c) * 0.8} />)}
    <rect x={-40} y={-40} width={1360} height={800} fill="#FF9A40" opacity={0.06} /></g>; };
const Cart: React.FC<{ t: number; at: number }> = ({ t, at }) => { const f = ss((t - at) / 0.35), k = t > at && t < at + 0.6 ? Math.sin((t - at) * 60) * 10 * (1 - (t - at) / 0.6) : 0;
  return <g transform={`translate(640 380) scale(${1 + t * 0.025}) translate(-640 -380)`}><rect x={-40} y={-40} width={1360} height={800} fill="#121628" />
    <g transform={`translate(${k} ${k * 0.6})`}><Pic n="cart_up" o={1 - f} /><Pic n="cart_flipped" o={f} /></g>
    {f > 0 && f < 1 && <rect x={-40} y={-40} width={1360} height={800} fill="#FFF2D0" opacity={0.25 * (1 - f)} />}</g>; };
/** iron bars snapped like breadsticks */
const Bars: React.FC<{ t: number; at: number }> = ({ t, at }) => { const f = ss((t - at) / 0.12), fl = t > at ? Math.max(0, 1 - (t - at) / 0.35) : 0;
  return <g transform={`translate(640 360) scale(${1 + t * 0.03}) translate(-640 -360)`}><rect x={-40} y={-40} width={1360} height={800} fill="#121628" />
    <Pic n="bars_whole" o={1 - f} /><Pic n="bars_snapped" o={f} dx={fl * 8} />
    <rect x={-40} y={-40} width={1360} height={800} fill="#FFE8A0" opacity={0.3 * fl} /></g>; };
/** Sable's boots, still stuck in the mud */
const Boots: React.FC<{ t: number }> = ({ t }) => <g transform={`translate(640 420) scale(${1 + t * 0.02}) translate(-640 -420)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#121628" /><Pic n="boots" /></g>;
const Black: React.FC = () => <rect x={-40} y={-40} width={1360} height={800} fill="#000000" />;
const NightG: React.FC = () => <g><defs><radialGradient id="n14" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#05081A" stopOpacity={0} /><stop offset="1" stopColor="#05081A" stopOpacity={0.55} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#n14)" /></g>;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;

// ------------------------------------------------------------------ the gate: "Move, son."
const TORCH_G: [number, number][] = Array.from({ length: 22 }, (_, i) => [-5 + ((i * 2.37) % 10), 15 + ((i * 1.93) % 11)]);
const AKG: V3 = g(0, 12.2);
const GATE: Scene = {
  id: "a14_gate", set: "cemetery", setProps: { field: false, fresh: true, third: "ALDRICH HALE", gate: true, torches: TORCH_G }, wide: cam([0, 6, 2], [0, 1, 18], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AKG, turn: 0.2, expr: "flat", walk: [AKG, g(-1.6, 14.0), 3.0, 5.2] },
    { id: "grue", cast: "GRUE", at: g(0.1, 14.2), turn: -0.2, expr: "angry" },
    { id: "pell", cast: "PELL14", at: g(-1.0, 13.6), turn: 0.3, expr: "smug", walk: [g(-1.0, 13.6), g(-2.4, 14.6), 3.0, 5.2] },
    { id: "dace", cast: "DACE14", at: g(-0.6, 14.4), turn: 0.3, expr: "smug", walk: [g(-0.6, 14.4), g(-2.0, 15.4), 3.0, 5.2] },
    { id: "garrick", cast: "GARRICK14", at: g(1.5, 14.8), turn: -0.3, expr: "smug" },
    { id: "hound", cast: "HOUND", at: g(2.4, 15.2), turn: -1 },
  ],
  extras: [{ n: 36, area: [-5.5, 5.5, 16.5, 26], kind: "zdig", face: [0, 12], seed: 141 }],
  beats: [
    { line: 0, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0.8, 1.7, 16.6], [0.1, 1.7, 14.2], 34) }, overlay: (t, _c, ctx) => <><NightG /><Gold text="MOVE, SON." x={640} y={640} t={t} at={rel(ctx, t, 0.1)} size={56} /></> },
    // the camera refuses with him: a lock
    { line: 2, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([-0.3, 1.6, 9.8], [0, 1.45, 12.2], 30) }, overlay: (t, _c, ctx) => <><NightG /><Gold text="YOU DON'T." x={640} y={640} t={t} at={rel(ctx, t, 1.85)} size={60} /></> },
    { line: 3, act: { pell: "shove", dace: "shove_L", akira: "strain" }, shake: [[3.1, 0.2]], frame: { kind: "cam", cam: cam([2.6, 1.6, 11.2], [-0.8, 1.2, 13.6], 40), cam1: cam([2.4, 1.6, 12.0], [-1.6, 1.2, 14.4], 40) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="PELL" x={420} y={110} t={t} at={rel(ctx, t, 2.8)} size={50} /><Gold text="DACE" x={640} y={110} t={t} at={rel(ctx, t, 3.4)} size={50} /></> },
    // the lantern rises into the torchlight: tilt + push
    { line: 4, act: { garrick: "lantern_up" }, hide: ["grue"], frame: { kind: "cam", cam: cam(g(-0.4, 12.2, 1.4), g(1.5, 14.8, 1.35), 34), cam1: cam(g(-0.2, 12.4, 1.5), g(1.5, 14.8, 1.5), 32) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="DAD'S LANTERN" x={640} y={110} t={t} at={rel(ctx, t, 6.5)} size={52} /></> },
    { line: 5, act: { garrick: "lantern_up" }, hide: ["grue"], frame: { kind: "cam", cam: cam(g(0.2, 12.7, 1.5), g(1.5, 14.8, 1.45), 28) }, overlay: (t, _c, ctx) => <><NightG /><Gold text="THIS WAS YOUR DADDY'S?" x={640} y={640} t={t} at={rel(ctx, t, 9.2)} size={50} /></> },
  ],
};
// ------------------------------------------------------------------ the yard by Stone One: the smash, the charge, the crawl, the cry
const TORCH_Y: [number, number][] = Array.from({ length: 24 }, (_, i) => [-6 + ((i * 2.61) % 12), 7.2 + ((i * 1.37) % 3.6)]);
const AKY: V3 = g(1.8, 4.6), GAY: V3 = g(-1.0, 3.4);
const YARD = { field: false, fresh: true, third: "ALDRICH HALE", torches: TORCH_Y, hands: [42.2, 63.8] as [number, number] };
const FIGHT: Scene = {
  id: "a14_yard", set: "cemetery", setProps: YARD, wide: cam([0, 4, -3], [0, 1, 6], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AKY, turn: -0.3, expr: "angry", walk: [AKY, g(0.1, 4.0), 18.4, 20.4] },
    { id: "garrick", cast: "GARRICK14", at: GAY, turn: 0.3, expr: "smug" },
    { id: "h1", cast: "HOUND", at: g(-2.8, 5.0), turn: 1, walk: [g(-2.8, 5.0), g(-0.4, 4.3), 21.9, 22.9] },
    { id: "h2", cast: "HOUND", at: g(-3.2, 3.2), turn: 1, walk: [g(-3.2, 3.2), g(-0.6, 3.6), 22.0, 23.0] },
    { id: "grue", cast: "GRUE", at: g(-3.6, 6.4), turn: 0.3, expr: "flat" },
    { id: "pell", cast: "PELL14", at: g(3.4, 6.6), turn: -0.3, expr: "smug", walk: [g(3.4, 6.6), g(9.0, 16.0), 56.4, 58.6] },
    { id: "dace", cast: "DACE14", at: g(4.0, 6.0), turn: -0.3, expr: "smug", walk: [g(4.0, 6.0), g(9.6, 15.4), 56.5, 58.7] },
  ],
  extras: [{ n: 34, area: [-6.5, 6.5, 7.0, 10.8], kind: "zdig", face: [0, 4], seed: 142 }],
  beats: [
    { line: 6, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <Smash t={t} at={rel(ctx, t, 12.3)} /> },
    // creep on his frozen face; glass glints
    { line: 7, expr: { akira: "shock" }, frame: { kind: "cam", cam: cam([2.0, 1.75, 2.6], [1.8, 1.7, 4.6], 30), cam1: cam([1.95, 1.75, 3.0], [1.8, 1.72, 4.6], 26) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="TEN YEARS YOU NEVER SHOUTED" x={640} y={640} t={t} at={rel(ctx, t, 13.6)} size={44} white until={rel(ctx, t, 15.7)} /><Gold text="NOT ONCE." x={640} y={640} t={t} at={rel(ctx, t, 15.75)} size={50} white /></> },
    { line: 9, act: { akira: "fists" }, expr: { akira: "angry" }, shake: [[17.4, 0.35]], frame: { kind: "cam", cam: cam([1.9, 1.75, 2.6], [1.8, 1.72, 4.6], 26) },
      overlay: (t, _c, ctx) => <Gold text="YOU SHOUT NOW." x={640} y={640} t={t} at={rel(ctx, t, 16.9)} size={64} /> },
    // lateral track with the clumsy charge
    { line: 10, act: { akira: "fists" }, frame: { kind: "cam", cam: cam([2.4, 1.3, 1.0], [1.6, 1.1, 4.4], 40), cam1: cam([0.4, 1.3, 0.6], [0.0, 1.1, 3.8], 40) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="BARE HANDS" x={640} y={110} t={t} at={rel(ctx, t, 19.6)} size={52} /><Gold text="NO MAGIC" x={640} y={640} t={t} at={rel(ctx, t, 20.7)} size={46} white until={rel(ctx, t, 21.7)} /><Gold text="NO PLAN" x={640} y={640} t={t} at={rel(ctx, t, 21.75)} size={46} white /></> },
    // very low: the hounds come at the lens, he goes down
    { line: 13, act: { akira: { do: "fall", at: 0.2 } }, shake: [[22.9, 0.45]], frame: { kind: "cam", cam: cam([0.8, 0.35, 1.8], [-0.2, 0.6, 4.0], 46) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THE HOUNDS KNOCK YOU FLAT" x={640} y={110} t={t} at={rel(ctx, t, 22.8)} size={46} /></> },
    { line: 14, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Palms t={t} close={rel(ctx, t, 29.6)} /><Gold text="IT BITES" x={640} y={110} t={t} at={rel(ctx, t, 28.35)} size={56} />
      <Gold text="you don't let go" x={640} y={640} t={t} at={rel(ctx, t, 29.5)} size={42} white /></> },
    // the cry: the one true face CU, then pull + crane up into a ring of torches
    { line: 17, act: { akira: "kneel" }, expr: { akira: "sad" }, hide: ["h1", "h2"], frame: { kind: "cam", cam: cam([0.1, 1.15, 2.3], [0.1, 1.1, 4.0], 24) },
      overlay: (t, _c, ctx) => <Gold text="YOU SAID YOU'D COME BACK." x={640} y={640} t={t} at={rel(ctx, t, 30.9)} size={50} /> },
    { line: 18, act: { akira: "kneel" }, expr: { akira: "sad" }, hide: ["h1", "h2"], frame: { kind: "cam", cam: cam([0.1, 1.2, 2.4], [0.1, 1.1, 4.0], 26), cam1: cam([0.1, 14, -2], [0.1, 0, 5.0], 46) },
      overlay: (t, _c, ctx) => <Gold text="YOU SAID YOU'D COME BACK!" x={640} y={640} t={t} at={rel(ctx, t, 32.7)} size={54} /> },
    { line: 19, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <WhiteEyes t={t} at={rel(ctx, t, 35.4)} /> },
    { line: 20, at: 0.5, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Black /><Gold text="HERE'S WHAT YOU DON'T SEE" x={640} y={360} t={t} at={rel(ctx, t, 39.0)} size={46} white /></> },
    // the dead: god's-eye on the splitting ground, then a low crane on the hands
    { line: 22, act: { akira: "kneel" }, hide: ["h1", "h2"], frame: { kind: "cam", cam: cam([0, 18, 4.2], [0, 0, 4.4], 44) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THE GROUND SPLITS" x={640} y={640} t={t} at={rel(ctx, t, 40.4)} size={50} /></> },
    { line: 23, act: { akira: "kneel" }, hide: ["h1", "h2"], frame: { kind: "cam", cam: cam([2.6, 0.4, 0.4], [1.4, 1.0, 5.0], 46), cam1: cam([3.0, 2.6, -0.6], [1.0, 0.8, 5.0], 46) },
      overlay: (t, _c, ctx) => <><NightG /><HUD t={t} at={rel(ctx, t, 42.3)} text="THE DEAD: 50" /><Odometer t={t} at={rel(ctx, t, 42.4)} x={640} y={330} size={120} target={50} sub="BONY HANDS" /></> },
    // the first high angle ever on Garrick: pulled in to the waist
    { line: 24, frame: INS, overlay: (t, _c, ctx) => <><GarrickPit t={t} high /><Gold text="BY THE ANKLES" x={640} y={110} t={t} at={rel(ctx, t, 45.0)} size={50} until={rel(ctx, t, 47.5)} /><Gold text="UP TO HIS WAIST" x={640} y={110} t={t} at={rel(ctx, t, 47.6)} size={50} /></> },
    { line: 25, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Cart t={t} at={rel(ctx, t, 49.6)} /><Gold text="THEY FLIP THE CARTS" x={640} y={110} t={t} at={rel(ctx, t, 49.4)} size={50} /></> },
    { line: 26, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Bars t={t} at={rel(ctx, t, 52.2)} /><Gold text="LIKE BREADSTICKS" x={640} y={640} t={t} at={rel(ctx, t, 52.1)} size={50} /></> },
    // the hounds bolt (they run off the yard)
    { line: 27, act: { h1: { do: "walk", to: g(7.0, 15.0), walk: 2.6 }, h2: { do: "walk", to: g(6.4, 16.0), walk: 2.8 } }, hide: ["garrick"], frame: { kind: "cam", cam: cam([-2.6, 1.0, 1.0], [-0.4, 0.7, 4.0], 44), cam1: cam([-2.6, 1.3, 2.0], [5.0, 0.8, 13.0], 44) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THE HOUNDS BOLT" x={640} y={110} t={t} at={rel(ctx, t, 53.5)} size={50} /></> },
    // deadpan: Pell + Dace already halfway to town
    { line: 28, frame: INS, overlay: (t, _c, ctx) => <><RunToTown t={t} /><Gold text="PELL AND DACE" x={640} y={110} t={t} at={rel(ctx, t, 56.4)} size={50} /><Gold text="HALFWAY TO TOWN" x={640} y={640} t={t} at={rel(ctx, t, 58.0)} size={50} /></> },
    { line: 29, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Boots t={t} /><Gold text="SABLE'S BOOTS" x={640} y={110} t={t} at={rel(ctx, t, 59.9)} size={52} /><Gold text="SHE ISN'T IN THEM." x={640} y={640} t={t} at={rel(ctx, t, 61.85)} size={48} /></> },
    // 30 seconds; the breath: crane settles as the hands sink
    { line: 31, act: { akira: "kneel" }, hide: ["h1", "h2", "pell", "dace", "garrick"], frame: { kind: "cam", cam: cam([0.2, 7.5, -3.6], [0.2, 0.4, 5.0], 46), cam1: cam([0.2, 5.0, -2.4], [0.2, 0.6, 5.0], 44) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THIRTY SECONDS" x={640} y={110} t={t} at={rel(ctx, t, 62.8)} size={52} /><Gold text="quiet" x={640} y={640} t={t} at={rel(ctx, t, 66.3)} size={42} white /></> },
    // POV: he opens his eyes on the ring of terrified men
    { line: 33, at: 0.75, hide: ["h1", "h2", "pell", "dace", "akira", "garrick"], frame: { kind: "cam", cam: cam([0.1, 0.9, 4.0], [0.4, 1.6, 9.0], 50) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="40 GROWN MEN" x={640} y={110} t={t} at={rel(ctx, t, 68.5)} size={52} sub="TORCHES SHAKING" /></> },
    { line: 35, frame: INS, overlay: (t, _c, ctx) => <><GarrickPit t={t} talk point /><Gold text="MONSTER!" x={640} y={110} t={t} at={rel(ctx, t, 72.0)} size={64} until={rel(ctx, t, 72.8)} /><Gold text="HE'S A MONSTER!" x={640} y={110} t={t} at={rel(ctx, t, 72.9)} size={56} /></> },
    { line: 37, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Palms t={t} close={999} /><Gold text="WHAT DID I DO?" x={640} y={640} t={t} at={rel(ctx, t, 76.1)} size={54} /></> },
  ],
};

export const ZERO_A14: Scene[] = [GATE, FIGHT].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
