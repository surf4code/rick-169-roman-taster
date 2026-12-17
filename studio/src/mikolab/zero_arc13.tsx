import React from "react";
import { Scene, V3, CAST, CastDef, EXTRA_KINDS } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY } from "./zero_sets";
import { Beard } from "./chars";
import "./zero_cast";
import "./zero_cast_ag";

/**
 * ZERO arc 13 (775.56-842.94 s; public/zero/a13/timeline.json). SEQ 6 THE LAST GRAVE.
 * Lyra stops coming; the lily on 412 browns, greys, goes -> four years of Grandpa taking the list of 1000 names to the council, walked out
 * every week, the last time shoved on the steps (a stumble, a hard sit: no hit), he's 79 -> winter: the deathbed, the hand like twigs,
 * "Honour isn't who comes when you call." "It's who stays." "Good. Put me in 1000. I'd like the end of the row." -> the candle stays lit
 * (the death is off-screen) -> Akira digs grave 1000 himself in the rain, Tobin holds the lantern, Squeak on the stone, Lyra hooded at the
 * gate, "Aldrich Hale. Groundskeeper." -> three days later, the night before the Red Moon (silver moon, NO crimson): 40 diggers with
 * torches, carts and iron bars come up the hill, Foreman Grue in front, Garrick and his hound behind -> Akira in the gate, shovel in hand,
 * his dad's lantern on his belt.
 */
const I = "#151230";
const SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
// Akira at twenty with a voice; Grue the foreman; a council guard as a named actor
if (!CAST.AKIRA20S && CAST.AKIRA20) CAST.AKIRA20S = { ...CAST.AKIRA20, speaker: "AKIRA" };
if (!CAST.GRUE) CAST.GRUE = { h: 1.95, speaker: "GRUE", fig: { outfit: "tunic", build: 1.42, color: ["#5A4632", "#4A3A28"], accent: "#2A2018", apron: "#3A2C20", legs: "#24201c", shoes: "#1a1614",
  hair: "none", hairColor: "#1a1614", head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", light: SKIN, under: <Beard color="#2A221C" seed={9} />,
    extra: <path d="M -0.5 -0.98 Q 0 -1.1 0.5 -0.98" stroke={I} strokeWidth={0.05} fill="none" /> } } } as CastDef;
if (!CAST.GUARD_V && EXTRA_KINDS.zguard) CAST.GUARD_V = EXTRA_KINDS.zguard(0, 0) as CastDef;
if (!CAST.GUARD_T && EXTRA_KINDS.zguard) CAST.GUARD_T = EXTRA_KINDS.zguard(1, 0) as CastDef;
if (EXTRA_KINDS.zero && !EXTRA_KINDS.zdig) EXTRA_KINDS.zdig = (k, seed) => { const b = EXTRA_KINDS.zero(k, seed) as CastDef;
  return { ...b, fig: { ...b.fig, color: k % 2 ? ["#4A3E32", "#3E342A"] : ["#5A5040", "#4A4234"], apron: "#3A3028", outfit: "tunic", head: { ...b.fig.head, brows: "angry", eyes: "half", mouth: "flat" } } } as CastDef; };

// ------------------------------------------------------------------ 2D inserts
/** the lily on 412 across the seasons: autumn leaves -> rain -> snow; white -> brown -> grey -> gone */
const LilyYear: React.FC<{ t: number; brown: number; gray: number; gone: number }> = ({ t, brown, gray, gone }) => {
  const bw = ss((t - brown) / 0.5), gy = ss((t - gray) / 0.5), gn = ss((t - gone) / 0.5);
  const petal = gy > 0 ? `rgb(${Math.round(150 - 30 * gy)},${Math.round(120 - 0 * gy)},${Math.round(90 + 30 * gy)})` : `rgb(${Math.round(244 - 94 * bw)},${Math.round(240 - 120 * bw)},${Math.round(228 - 138 * bw)})`;
  const bend = 20 + 50 * bw + 40 * gy, sky = gy > 0.5 ? "#C8CCD4" : bw > 0.5 ? "#8A96A6" : "#D8B888";
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill={sky} />
    <path d="M -40 560 Q 640 530 1320 560 L 1320 760 L -40 760 Z" fill={gy > 0.5 ? "#E8ECF0" : "#6A6A4A"} />
    <g transform="translate(470 0)"><path d="M -200 600 L -200 230 Q -200 120 0 110 Q 200 120 200 230 L 200 600 Z" fill="#A8A89E" stroke={I} strokeWidth={8} />
      <text x={0} y={250} fontFamily="Georgia, serif" fontSize={96} fill="#5A5A52" textAnchor="middle" fontWeight={700}>412</text>
      {gy > 0.5 && <path d="M -196 196 Q -190 118 0 108 Q 190 118 196 196 Q 100 170 0 180 Q -100 170 -196 196 Z" fill="#F4F6FA" stroke={I} strokeWidth={4} />}</g>
    <g transform="translate(820 600)">
      <path d="M -60 0 L -70 -130 Q 0 -150 70 -130 L 60 0 Z" fill="#C8D8E0" stroke={I} strokeWidth={6} opacity={0.9} />
      {gn < 1 && <g opacity={1 - gn}><path d={`M 0 -130 Q 10 -250 ${30 + bend} ${-280 + bend * 1.6}`} stroke={bw > 0.5 ? "#7A6A3A" : "#4E7A34"} strokeWidth={9} fill="none" />
        <g transform={`translate(${30 + bend} ${-280 + bend * 1.6}) rotate(${70 + bend * 1.4})`}>{[-1, 0, 1].map((k) => <path key={k} d={`M 0 0 Q ${k * 34} -40 ${k * 26} -90 Q ${k * 8} -50 0 0 Z`} fill={petal} stroke={I} strokeWidth={4} />)}</g></g>}
      {gn > 0 && <path d="M 0 -130 L 6 -150" stroke="#6A5A3A" strokeWidth={8} />}</g>
    {/* the season moving past the still flower */}
    {bw < 0.5 && Array.from({ length: 18 }, (_, i) => { const u = ((t * 0.35 + i * 0.13) % 1); return <ellipse key={"lf" + i} cx={(i * 173) % 1300 + Math.sin(t * 2 + i) * 40} cy={-40 + u * 800} rx={16} ry={9} fill={["#C86A2A", "#D8A040", "#A84A2A"][i % 3]} stroke={I} strokeWidth={3} transform={`rotate(${t * 90 + i * 40} ${(i * 173) % 1300} ${-40 + u * 800})`} />; })}
    {bw >= 0.5 && gy < 0.5 && Array.from({ length: 70 }, (_, i) => { const u = ((t * 1.6 + i * 0.0791) % 1), x = ((i * 151) % 1400) - 60 + u * 60; return <path key={"rn" + i} d={`M ${x} ${-80 + u * 900} l -10 40`} stroke="#E4ECF8" strokeWidth={2} opacity={0.5} />; })}
    {gy >= 0.5 && Array.from({ length: 60 }, (_, i) => { const u = ((t * 0.25 + i * 0.0617) % 1); return <circle key={"sn" + i} cx={((i * 197) % 1300) + Math.sin(t * 1.3 + i) * 30} cy={-30 + u * 790} r={3 + (i % 3) * 2} fill="#FFFFFF" opacity={0.85} />; })}
  </g>;
};
/** the list of 1000 names */
const List: React.FC<{ t: number; at: number }> = ({ t, at }) => <g transform={`translate(640 360) scale(${1 + t * 0.03}) translate(-640 -360)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#4A3020" />
  <path d="M 300 -20 L 980 -20 L 990 760 L 290 760 Z" fill="#EEE2C6" stroke={I} strokeWidth={7} />
  {Array.from({ length: 22 }, (_, i) => <text key={i} x={340 + (i % 2) * 320} y={40 + Math.floor(i / 2) * 64} fontFamily="Georgia, serif" fontSize={34} fill="#3A2A1A">
    {["AGNES MOTT", "TOM BRACK", "ELLEN FAIR", "OWEN HALE", "MARY DUNN", "JOHN PIKE", "ANNE COLE", "HUGH WARD", "ROSE ELM", "WILL KEMP", "JANE ROOK"][i % 11]}</text>)}
  <rect x={330} y={230} width={620} height={250} rx={24} fill="#151230" opacity={0.78} /><Odometer t={t} at={at} x={640} y={380} size={140} target={1000} sub="NAMES" />
</g>;
/** an old hand and a young one; "a bundle of twigs" */
const Hands: React.FC<{ t: number }> = ({ t }) => <g transform={`translate(640 380) scale(${1 + t * 0.04}) translate(-640 -380)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#3A4258" />
  <rect x={-40} y={420} width={1360} height={400} fill="#5E6A6A" />
  {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M ${-40} ${450 + i * 60} Q 640 ${430 + i * 60} 1320 ${455 + i * 60}`} stroke="#4E5A5A" strokeWidth={4} fill="none" />)}
  {/* Grandpa's hand: thin, knuckled, spotted, lying open */}
  <g transform="translate(560 430) rotate(-8)"><path d="M -260 30 L -40 0 Q 30 -6 60 -30 L 160 -60 Q 176 -58 170 -44 L 70 -4 L 190 -20 Q 204 -14 194 -2 L 70 20 L 180 30 Q 192 38 180 48 L 60 44 L 150 72 Q 160 82 146 88 L 40 66 Q 0 74 -40 60 L -260 80 Z" fill="#E8D4C4" stroke={I} strokeWidth={6} strokeLinejoin="round" />
    {[[-80, 30], [-20, 40], [-130, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill="#C8A890" />)}{[30, 60, 90].map((x) => <path key={x} d={`M ${x} -10 q 6 10 0 20`} stroke="#A88A78" strokeWidth={3} fill="none" />)}
    <path d="M -260 30 L -260 80 L -340 90 L -340 20 Z" fill="#8A8E98" stroke={I} strokeWidth={6} /></g>
  {/* Akira's hand around it */}
  <g transform="translate(700 470) rotate(170)"><path d="M -260 30 L -40 6 Q 40 0 90 -20 L 170 -40 Q 186 -36 178 -22 L 90 10 L 160 30 Q 170 40 156 46 L 50 50 Q 0 70 -40 62 L -260 80 Z" fill="#F4E0CC" stroke={I} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -260 30 L -260 80 L -340 90 L -340 20 Z" fill="#1E1C26" stroke={I} strokeWidth={6} /></g>
  <rect x={-40} y={-40} width={1360} height={800} fill="#FFB868" opacity={0.1} />
</g>;
/** the candle on the stool: it keeps burning */
const Candle: React.FC<{ t: number }> = ({ t }) => { const f = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 21);
  return <g><rect x={-40} y={-40} width={1360} height={800} fill="#1A1820" />
    <circle cx={640} cy={250} r={300} fill="#FFB060" opacity={0.18} /><circle cx={640} cy={250} r={140} fill="#FFC070" opacity={0.2} />
    <rect x={540} y={560} width={200} height={40} rx={8} fill="#6A4A30" stroke={I} strokeWidth={6} />
    <rect x={600} y={320} width={80} height={250} fill="#F2E6CC" stroke={I} strokeWidth={6} />
    <path d="M 600 330 Q 610 360 604 390" stroke="#E0D0B0" strokeWidth={8} fill="none" />
    <path d="M 640 318 L 640 296" stroke="#2A2020" strokeWidth={5} />
    <path d={`M 640 ${190 - 30 * (f - 1) * 10} Q ${664 * f - 24 * (f - 1)} 260 640 300 Q ${616} 260 640 ${190 - 30 * (f - 1) * 10} Z`} fill="#FFB040" stroke="#E07020" strokeWidth={4} />
    <path d="M 640 236 Q 650 272 640 292 Q 630 272 640 236 Z" fill="#FFF0B0" /></g>; };
/** the lantern on his belt, lit */
const BeltLantern: React.FC<{ t: number }> = ({ t }) => { const f = 1 + 0.07 * Math.sin(t * 10);
  return <g transform={`translate(640 380) scale(${1 + t * 0.05}) translate(-640 -380)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#1A1C2C" /><rect x={-40} y={-40} width={1360} height={360} fill="#16141C" />
    <rect x={-40} y={180} width={1360} height={70} fill="#3A2A1C" stroke={I} strokeWidth={6} /><rect x={560} y={176} width={70} height={78} fill="#9A8A5A" stroke={I} strokeWidth={6} />
    <circle cx={700} cy={470} r={320 * f} fill="#FFB060" opacity={0.18} />
    <path d="M 700 250 L 700 300" stroke="#2A2A30" strokeWidth={12} /><path d="M 650 300 Q 700 250 750 300" fill="none" stroke="#2A2A30" strokeWidth={12} />
    <rect x={610} y={300} width={180} height={40} fill="#3A3A44" stroke={I} strokeWidth={6} /><rect x={620} y={340} width={160} height={250} fill="#F4D890" stroke={I} strokeWidth={6} />
    {[650, 700, 750].map((x) => <path key={x} d={`M ${x} 340 L ${x} 590`} stroke="#3A3A44" strokeWidth={9} />)}
    <path d={`M 700 ${400 - 20 * f} Q ${728} 470 700 520 Q 672 470 700 ${400 - 20 * f} Z`} fill="#FF9A30" stroke="#E06A20" strokeWidth={4} />
    <rect x={600} y={590} width={200} height={40} fill="#3A3A44" stroke={I} strokeWidth={6} /></g>; };
const Snow: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => <g>{Array.from({ length: 70 }, (_, i) => { const u = ((t * 0.22 + i * 0.0617) % 1);
  return <circle key={i} cx={((i * 197) % 1300) + Math.sin(t * 1.3 + i) * 30} cy={-30 + u * 790} r={2.5 + (i % 3) * 1.8} fill="#FFFFFF" opacity={0.8 * k} />; })}</g>;
const Rain: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => <g>
  <rect x={0} y={0} width={1280} height={720} fill="#5A6A80" opacity={0.2 * k} style={{ mixBlendMode: "multiply" }} />
  {Array.from({ length: 90 }, (_, i) => { const u = ((t * 1.7 + i * 0.0791) % 1), x = ((i * 151) % 1400) - 60 + u * 60; return <path key={i} d={`M ${x} ${-80 + u * 900} l -10 ${38 + (i % 3) * 10}`} stroke="#DCE6F4" strokeWidth={i % 4 ? 1.6 : 2.4} opacity={0.45 * k} />; })}</g>;
const Tint: React.FC<{ c: string; o: number }> = ({ c, o }) => <rect x={0} y={0} width={1280} height={720} fill={c} opacity={o} style={{ mixBlendMode: "multiply" }} />;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;
const NightG: React.FC = () => <g><defs><radialGradient id="n13" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#05081A" stopOpacity={0} /><stop offset="1" stopColor="#05081A" stopOpacity={0.55} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#n13)" /></g>;

// ------------------------------------------------------------------ the lily, then four years at the council
const LILY: Scene = { id: "a13_lily", set: "cemetery", setProps: { field: false }, wide: cam([0, 6, 9], [0, 0, 3]), actors: [],
  beats: [{ line: 0, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><LilyYear t={t} brown={rel(ctx, t, 3.3)} gray={rel(ctx, t, 4.4)} gone={rel(ctx, t, 5.8)} />
    <Gold text="LYRA STOPS COMING" x={640} y={660} t={t} at={rel(ctx, t, 0.45)} size={52} until={rel(ctx, t, 2.0)} /></> }] };
const GP: V3 = [0.7, 0, -13.5], STEP: V3 = [0.4, 0.24, -23.95];
const COUNCIL: Scene = {
  id: "a13_council", set: "town", setProps: { time: "day", hallSteps: true }, wide: cam([0, 3, -10], [0, 2, -24], 44),
  actors: [
    { id: "grandpa", cast: "GRANDPA", at: GP, turn: 0, expr: "flat", walk: [GP, [0.5, 0, -22.9], 6.3, 9.0] },
    { id: "g1", cast: "GUARD_V", at: [-1.2, 0.72, -24.6], turn: 0.2, expr: "flat", walk: [[-1.2, 0.72, -24.6], [-0.6, 0.24, -23.95], 14.0, 15.4] },
    { id: "g2", cast: "GUARD_T", at: [1.4, 0.72, -24.6], turn: -0.2, expr: "flat" },
  ],
  extras: [{ n: 9, area: [-7, -2.4, -20.5, -16.5], kind: "zero", face: [0, -18], seed: 131 }, { n: 9, area: [3.8, 7.5, -20.5, -16.5], kind: "zero", face: [0, -18], seed: 132 }],
  beats: [
    // he walks to the hall with the list
    { line: 2, act: { grandpa: "read" }, hide: ["g1", "g2"], frame: { kind: "cam", cam: cam([2.6, 1.5, -10.5], [0.7, 1.3, -13.5], 38), cam1: cam([2.2, 1.6, -14.5], [0.6, 1.4, -19.5], 40) },
      overlay: (t, _c, ctx) => <Gold text="GRANDPA DOESN'T STOP" x={640} y={640} t={t} at={rel(ctx, t, 6.3)} size={46} /> },
    // the same locked frame on the hall steps, four seasons dissolving
    { line: 3, act: { grandpa: "read" }, hide: ["g1", "g2"], frame: { kind: "cam", cam: cam([0, 2.2, -14.5], [0.3, 2.0, -24], 40) },
      overlay: (t, _c, ctx) => { const a = rel(ctx, t, 7.8), u = Math.min(3.999, Math.max(0, (t - a) / 1.1)), k = Math.floor(u);
        return <><Tint c={["#F0D8A0", "#9AB0C8", "#F4F0E8", "#C8E0A0"][k]} o={0.35} />{k === 2 && <Snow t={t} />}<Gold text={["YEAR 1", "YEAR 2", "YEAR 3", "YEAR 4"][k]} x={1080} y={110} t={t} at={a + k * 1.1} size={48} />
          <Gold text="EVERY WEEK" x={640} y={640} t={t} at={a} size={46} white /></>; } },
    { line: 4, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <List t={t} at={rel(ctx, t, 12.4)} /> },
    // guards walk him back out: flat symmetric lock
    { line: 5, act: { grandpa: "slump" }, frame: { kind: "cam", cam: cam([0, 1.6, -17.0], [0, 1.4, -24], 40) },
      overlay: (t, _c, ctx) => <Gold text="EVERY WEEK, WALKED BACK OUT" x={640} y={640} t={t} at={rel(ctx, t, 14.0)} size={44} white /> },
    // the shove: a stumble, a hard sit
    { line: 6, act: { g1: { do: "shove", at: 0.55 }, grandpa: { do: "fall", at: 0.62 } }, shake: [[18.1, 0.25]], frame: { kind: "cam", cam: cam([0, 1.6, -17.6], [0, 1.2, -24], 38) },
      overlay: (t, _c, ctx) => <Gold text="THE LAST TIME" x={640} y={110} t={t} at={rel(ctx, t, 16.3)} size={50} /> },
    { line: 7, act: { grandpa: "fall" }, frame: { kind: "cam", cam: cam([0.6, 0.95, -20.6], [0.5, 0.75, -23.0], 36) }, overlay: (t, _c, ctx) => <Gold text="HE'S 79" x={640} y={100} t={t} at={rel(ctx, t, 19.3)} size={70} /> },
    // very high: the town walks past him
    { line: 8, act: { grandpa: "fall" }, hide: ["g1", "g2"], frame: { kind: "cam", cam: cam([0.5, 16, -15], [0.4, 0, -22.5], 40), cam1: cam([0.5, 18, -14], [0.4, 0, -22.5], 42) },
      overlay: (t, _c, ctx) => <Gold text="he doesn't get up quickly" x={640} y={640} t={t} at={rel(ctx, t, 20.5)} size={42} white /> },
  ],
};
// ------------------------------------------------------------------ winter: the deathbed
const GB: V3 = [-2.25, 0.42, 0.45], AKB: V3 = [-0.95, 0, 1.5];
/** the quilt over him: drawn from his head, so he reads as propped up in the bed */
const Quilt: React.FC<{ ctx: { head: (id: string) => { x: number; y: number; r: number } | null; foot: (id: string) => { x: number; y: number; ppu: number } | null } }> = ({ ctx }) => { const h = ctx.head("grandpa"); if (!h) return null;
  const f = ctx.foot("grandpa"), y = h.y + h.r * 2.7, w = h.r * 3.4, bot = f ? Math.min(760, Math.max(y + h.r * 1.2, f.y + h.r * 0.4)) : 760;
  return <path d={`M ${h.x - w} ${y + h.r * 0.3} Q ${h.x} ${y - h.r * 0.25} ${h.x + w} ${y + h.r * 0.3} L ${h.x + w * 1.05} ${bot} Q ${h.x} ${bot + h.r * 0.3} ${h.x - w * 1.05} ${bot} Z`} fill="#1E3466" stroke={I} strokeWidth={Math.max(3, h.r * 0.06)} />; };
const BED: Scene = {
  id: "a13_bed", set: "marrowhouse", setProps: { dark: true, window: "#3A4870", fireK: [[0, 0.25]] }, wide: cam([0.5, 1.8, 6.5], [-1.8, 0.9, 1.4], 44),
  actors: [
    { id: "grandpa", cast: "GRANDPA", at: GB, turn: 0.35, expr: "sad" },
    { id: "akira", cast: "AKIRA20S", at: AKB, turn: -0.35, expr: "sad" },
  ],
  beats: [
    { line: 9, act: { grandpa: "sit" }, hide: ["akira"], frame: { kind: "cam", cam: cam([1.6, 1.7, 6.4], [-3.4, 1.6, -0.6], 44), cam1: cam([0.4, 1.6, 4.8], [-3.4, 1.5, -0.6], 40) },
      overlay: (t, _c, ctx) => <><Quilt ctx={ctx} /><Snow t={t} k={0.5} /><Gold text="BY WINTER" x={640} y={110} t={t} at={rel(ctx, t, 21.8)} size={56} /></> },
    { line: 10, act: { akira: "sit", grandpa: "sit" }, frame: { kind: "cam", cam: cam([1.4, 1.5, 5.4], [-1.4, 1.0, 1.0], 38), cam1: cam([1.2, 1.45, 5.0], [-1.4, 1.0, 1.0], 36) },
      overlay: (t, _c, ctx) => <><Quilt ctx={ctx} /><Gold text="you sit by his bed" x={640} y={640} t={t} at={rel(ctx, t, 24.0)} size={42} white /></> },
    { line: 11, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Hands t={t} /><Gold text="a bundle of twigs" x={640} y={640} t={t} at={rel(ctx, t, 26.9)} size={44} white /></> },
    // the oner: Grandpa MCU -> rack to Akira on "stays" -> back to the smile
    { line: 12, act: { akira: "sit", grandpa: "sit" }, frame: { kind: "cam", cam: cam([-1.55, 1.45, 2.6], [-2.25, 1.3, 0.45], 30), cam1: cam([-1.6, 1.42, 2.4], [-2.25, 1.3, 0.45], 28) },
      overlay: (t, _c, ctx) => <><Quilt ctx={ctx} /><Gold text="HONOUR ISN'T WHO COMES WHEN YOU CALL" x={640} y={640} t={t} at={rel(ctx, t, 29.0)} size={40} /></> },
    { line: 13, act: { akira: "sit", grandpa: "sit" }, frame: { kind: "cam", cam: cam([-1.9, 1.2, 2.9], [-0.95, 0.95, 1.5], 30) },
      overlay: (t, _c, ctx) => <Gold text="IT'S WHO STAYS." x={640} y={640} t={t} at={rel(ctx, t, 31.7)} size={52} /> },
    { line: 14, act: { akira: "sit", grandpa: "sit" }, expr: { grandpa: "happy" }, frame: { kind: "cam", cam: cam([-1.6, 1.42, 2.4], [-2.25, 1.3, 0.45], 28), cam1: cam([-1.7, 1.4, 2.1], [-2.25, 1.3, 0.45], 25) },
      overlay: (t, _c, ctx) => <><Quilt ctx={ctx} /><Gold text="PUT ME IN 1000" x={640} y={640} t={t} at={rel(ctx, t, 34.1)} until={rel(ctx, t, 35.6)} size={52} /><Gold text="THE END OF THE ROW" x={640} y={640} t={t} at={rel(ctx, t, 35.8)} size={50} /></> },
    { line: 17, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Candle t={t} /><Gold text="he goes before the candle" x={640} y={660} t={t} at={rel(ctx, t, 38.0)} size={42} white /></> },
  ],
};
// ------------------------------------------------------------------ grave 1000 in the rain
const G3: V3 = [2.25, 0, 0.3];
const RAIN = { field: false, rain: true, fresh: true, third: "ALDRICH HALE", gate: true };
const BURIAL: Scene = {
  id: "a13_burial", set: "cemetery", setProps: RAIN, wide: cam([0, 8, 22], [0, 0, 0], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: [G3[0] + 0.55, cemY(G3[0] + 0.55, -0.85), -0.85], turn: -0.3, expr: "flat" },
    { id: "tobin", cast: "TOBIN14", at: [G3[0] - 0.75, cemY(G3[0] - 0.75, -1.3), -1.3], turn: 0.3, expr: "sad" },
    { id: "squeak", cast: "SQUEAK_SIT", at: [G3[0], cemY(G3[0], 0.2) + 1.0, 0.2], turn: 1 },
    { id: "lyra", cast: "LYRA14", at: [0.35, cemY(0.35, 12.4), 12.4], turn: -0.1, expr: "sad" },
  ],
  beats: [
    // the dig: a locked time-lapse, morning -> dusk
    { line: 17, at: 0.45, act: { akira: "shovel_dig" }, hide: ["tobin", "squeak"], frame: { kind: "cam", cam: cam([4.8, 1.6, -4.6], [2.4, 0.6, -0.6], 40) },
      overlay: (t, _c, ctx) => { const a = rel(ctx, t, 39.8), u = Math.max(0, Math.min(1, (t - a) / 3.2));
        return <><Rain t={t} /><Tint c="#F0C890" o={0.25 * u} /><Gold text="GRAVE 1000" x={640} y={110} t={t} at={a} size={56} /><Gold text="IT TAKES ALL DAY" x={640} y={640} t={t} at={rel(ctx, t, 42.0)} size={44} white /></>; } },
    // tilt along the lantern light: Tobin -> Squeak on the headstone
    { line: 19, act: { tobin: "hold_lantern", akira: "shovel_dig" }, frame: { kind: "cam", cam: cam([1.0, 1.3, -4.4], [1.6, 1.0, -0.9], 42), cam1: cam([1.2, 1.3, -3.9], [2.25, 1.1, 0.2], 36) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="TOBIN" x={640} y={110} t={t} at={rel(ctx, t, 43.3)} size={52} /><Gold text="SQUEAK" x={640} y={110} t={t} at={rel(ctx, t, 44.8)} size={52} /></> },
    // 135mm lock on the hooded girl at the gate
    { line: 21, act: { tobin: "hold_lantern" }, frame: { kind: "cam", cam: cam([1.8, 1.5, -3.0], [0.35, 1.4, 12.4], 9) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="she doesn't come in" x={640} y={640} t={t} at={rel(ctx, t, 49.35)} size={42} white /></> },
    // his line, then the crane over 1000 tended stones
    { line: 23, act: { tobin: "hold_lantern" }, frame: { kind: "cam", cam: cam([2.5, 1.75, -3.0], [2.8, 1.6, -0.85], 30) },
      overlay: (t, _c, ctx) => <><Rain t={t} /><Gold text="ALDRICH HALE" x={640} y={110} t={t} at={rel(ctx, t, 50.65)} size={60} /><Gold text="GROUNDSKEEPER." x={640} y={640} t={t} at={rel(ctx, t, 52.15)} size={50} /></> },
  ],
};
// ------------------------------------------------------------------ the night before the Red Moon: the gate
const TORCH: [number, number][] = Array.from({ length: 22 }, (_, i) => [-5 + ((i * 2.37) % 10), 15 + ((i * 1.93) % 11)]);
const GATEP = { field: false, fresh: true, third: "ALDRICH HALE", gate: true, torches: TORCH };
const AKG: V3 = [0, cemY(0, 12.2), 12.2];
const GATE: Scene = {
  id: "a13_gate", set: "cemetery", setProps: GATEP, wide: cam([0, 6, 2], [0, 1, 18], 50),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AKG, turn: 0.2, expr: "flat" },
    { id: "grue", cast: "GRUE", at: [0.6, cemY(0.6, 15.6), 15.6], turn: -0.2, expr: "angry" },
    { id: "garrick", cast: "GARRICK14", at: [1.9, cemY(1.9, 17.2), 17.2], turn: -0.3, expr: "smug" },
    { id: "hound", cast: "HOUND", at: [2.7, cemY(2.7, 17.0), 17.0], turn: -1 },
  ],
  extras: [{ n: 40, area: [-5.5, 5.5, 16.5, 26], kind: "zdig", face: [0, 12], seed: 140 }],
  beats: [
    { line: 25, hide: ["grue", "garrick", "hound"], frame: { kind: "cam", cam: cam([-6, 9, -6], [0, 1, 6], 46), cam1: cam([-3, 5, 2], [0, 1.5, 12], 42) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="THREE DAYS LATER" x={640} y={110} t={t} at={rel(ctx, t, 52.7)} size={52} until={rel(ctx, t, 54.6)} /><Gold text="THE NIGHT BEFORE THE RED MOON" x={640} y={110} t={t} at={rel(ctx, t, 54.7)} size={48} /></> },
    // over his shoulder: the torches coming up the hill
    { line: 26, frame: { kind: "cam", cam: cam([-1.2, 2.0, 9.6], [0.5, 1.4, 20], 44), cam1: cam([-1.0, 1.9, 10.6], [0.5, 1.4, 20], 40) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="40 DIGGERS" x={640} y={110} t={t} at={rel(ctx, t, 56.1)} size={56} sub="CARTS AND IRON BARS" /></> },
    // low pan: Grue -> Garrick and his hound
    { line: 27, frame: { kind: "cam", cam: cam([-0.6, 0.9, 12.8], [0.6, 1.7, 15.6], 34), cam1: cam([-0.2, 0.9, 13.2], [2.2, 1.4, 17.1], 34), mid: 0.4 },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="FOREMAN GRUE" x={640} y={110} t={t} at={rel(ctx, t, 59.4)} size={54} /><Gold text="GARRICK" x={640} y={640} t={t} at={rel(ctx, t, 61.0)} size={50} /></> },
    // Akira alone in the gate: he doesn't move, so the camera doesn't
    { line: 29, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0.3, 1.55, 15.2], [0, 1.3, 12.2], 36) },
      overlay: (t, _c, ctx) => <><NightG /><Gold text="YOU'RE STANDING IN THE GATE" x={640} y={110} t={t} at={rel(ctx, t, 62.9)} size={46} /><Gold text="shovel in one hand" x={640} y={640} t={t} at={rel(ctx, t, 64.2)} size={42} white /></> },
    { line: 31, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><BeltLantern t={t} /><Gold text="YOUR DAD'S LANTERN" x={640} y={110} t={t} at={rel(ctx, t, 65.7)} size={54} /></> },
  ],
};

export const ZERO_A13: Scene[] = [LILY, COUNCIL, BED, BURIAL, GATE].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
