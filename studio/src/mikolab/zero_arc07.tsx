import React from "react";
import { Scene, Actor, V3, SetId } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { Cue, C, crowdLaugh } from "./zero_audio";
import { houndKennel } from "./zero_cast_ag";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_acts_ag";
import "./zero_sets_ag";

/**
 * ZERO arc 7 (351.87-424.52 s; dur 72.65 s = 4359 frames; public/zero/a07/timeline.json).
 * SEQ 3 THE PIT opens: Grandpa gives Akira a shovel ("Work.") -> stones, drains, night rows, candle drowns ->
 * hands blister -> split -> leather (10 -> teen) -> Academy fails, Master Krell stamps ZERO ->
 * Tobin every day at noon (gate weather cycle, lunchbox, cheese + Nell deadpan bakery gag) ->
 * Vane kennels (200 hounds in chains, empty bowls, Tobin's crusts, heads lower / eyes dim, "best thing about him") ->
 * Age 13 golden-hour pit: Garrick pulls up the ladder ("Sleep in one."), Pell kicks dirt, Dace laughs, Sable drops lunchbox.
 */

// ------------------------------------------------------------------ 2D full-screen inserts & overlays
/** Candle drowning in its own wax: flame shrinks and dies out in a curl of smoke */
const CandleDrown: React.FC<{ t: number }> = ({ t }) => {
  const melt = ss(t / 1.45), die = ss((t - 1.25) / 0.55), flick = Math.sin(t * 28) * 3 * (1 - die);
  const topY = 420 + melt * 95;
  return <g>
    <defs><radialGradient id="cdBg" cx="0.5" cy="0.52" r="0.72">
      <stop offset="0" stopColor="#5C4426" stopOpacity={1 - die * 0.85} /><stop offset="1" stopColor="#090A14" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="#090A14" />
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#cdBg)" />
    {/* Iron lantern bars framing the candle */}
    <rect x={420} y={80} width={440} height={580} rx={24} fill="none" stroke="#181622" strokeWidth={24} />
    <rect x={440} y={560} width={400} height={70} rx={8} fill="#262430" stroke="#12101A" strokeWidth={7} />
    {/* Melting wax pool & candle stub */}
    <ellipse cx={640} cy={562} rx={115 + melt * 48} ry={22 + melt * 8} fill="#EFE6CE" stroke="#151230" strokeWidth={6} />
    <rect x={582} y={topY} width={116} height={562 - topY} rx={14} fill="#F5EED8" stroke="#151230" strokeWidth={6} />
    <ellipse cx={640} cy={topY} rx={58} ry={16} fill="#FFF8E8" stroke="#151230" strokeWidth={5} />
    {/* Wick */}
    <path d={`M 640 ${topY} L ${640 + flick * 0.2} ${topY - 24}`} stroke="#1E1820" strokeWidth={6} strokeLinecap="round" />
    {/* Shrinking flame */}
    {die < 0.96 && <g transform={`translate(${640 + flick} ${topY - 26}) scale(${(1 - die) * 1.15})`}>
      <ellipse cx={0} cy={-38} rx={48} ry={66} fill="#FFB040" opacity={0.28} />
      <path d="M 0 -92 C 34 -42 32 0 0 8 C -32 0 -34 -42 0 -92 Z" fill="#FF9228" stroke="#151230" strokeWidth={5} />
      <path d="M 0 -64 C 16 -32 16 -4 0 2 C -16 -4 -16 -32 0 -64 Z" fill="#FFF0A8" />
    </g>}
    {/* Smoke curl rising once drowned */}
    {die > 0.35 && <path d={`M 640 ${topY - 24} Q ${660 + Math.sin(t * 5) * 20} ${topY - 90 - die * 60} ${625 - Math.sin(t * 4) * 24} ${topY - 190 - die * 80}`}
      fill="none" stroke="#B8C2D8" strokeWidth={9} strokeLinecap="round" opacity={0.55 * die} />}
  </g>;
};

/** Locked hands aging on shovel shaft: blisters -> dry split/cloth wrap -> calloused leather (NO blood/red!) */
const HandsAging: React.FC<{ t: number }> = ({ t }) => {
  const s1 = ss((t - 0.5) / 0.4), s2 = ss((t - 1.65) / 0.45), s3 = ss((t - 2.95) / 0.5);
  const grow = 0.88 + s3 * 0.22;
  const skin = s3 > 0.5 ? "#E4C0A2" : s2 > 0.5 ? "#F0D4BC" : "#FFEBE0";
  return <g>
    <defs><radialGradient id="haBg" cx="0.5" cy="0.45" r="0.8">
      <stop offset="0" stopColor={s3 > 0.5 ? "#4C4034" : "#3E4A5A"} /><stop offset="1" stopColor="#141420" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#haBg)" />
    <g transform={`translate(640 380) rotate(-10) scale(${grow}) translate(-640 -380)`}>
      {/* Wooden shovel handle */}
      <rect x={40} y={346} width={1200} height={68} rx={20} fill="#96663C" stroke="#151230" strokeWidth={8} />
      <rect x={46} y={354} width={1188} height={14} fill="#BC8E64" opacity={0.55} />
      {/* Two hands gripping the handle */}
      {[500, 780].map((x, k) => <g key={x} transform={`translate(${x} 380) rotate(${k ? 5 : -5})`}>
        <path d="M -82 -24 C -84 -78 84 -78 82 -24 L 74 40 C 34 56 -34 56 -74 40 Z" fill={skin} stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
        {[-48, -16, 16, 48].map((fx) => <path key={fx} d={`M ${fx} -44 L ${fx} 34`} stroke="#C8A896" strokeWidth={5.5} strokeLinecap="round" />)}
        {/* Phase 1: pale dry blisters */}
        {s1 > 0.05 && s2 < 0.9 && <g opacity={s1 * (1 - s2)}>
          {[[-30, -14], [14, -18], [40, -6]].map(([bx, by], i) => <ellipse key={i} cx={bx} cy={by} rx={11} ry={8} fill="#FFF6EA" stroke="#C8A48A" strokeWidth={3} />)}
        </g>}
        {/* Phase 2: dry split lines + clean cloth wrap (no red) */}
        {s2 > 0.05 && s3 < 0.9 && <g opacity={s2 * (1 - s3)}>
          <rect x={-72} y={-22} width={144} height={36} rx={6} fill="#EFE6D2" stroke="#151230" strokeWidth={5} />
          <path d="M -52 -4 L 54 -4 M -34 6 L 40 6" stroke="#B8AA92" strokeWidth={3} />
          <path d="M -42 -36 l 10 8 l -8 6 M 24 -34 l 12 6 l -6 8" fill="none" stroke="#8A6A56" strokeWidth={3.5} strokeLinecap="round" />
        </g>}
        {/* Phase 3: tough leather callouses */}
        {s3 > 0.05 && <g opacity={s3}>
          {[[-42, -16], [-12, -20], [18, -18], [46, -12]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx={14} ry={9} fill="#C69C76" stroke="#7A583E" strokeWidth={3} />)}
          <path d="M -55 12 Q 0 22 55 12" fill="none" stroke="#8A6448" strokeWidth={4} strokeLinecap="round" />
        </g>}
      </g>)}
    </g>
  </g>;
};

/** Overhead parchment report cards slapping down one per term, every one inked ZERO */
const ReportCards: React.FC<{ t: number }> = ({ t }) => {
  const cards = [
    { at: -0.25, rot: -7, dx: -26, dy: 14, term: "TERM I" },
    { at: 0.5, rot: 5, dx: 24, dy: -8, term: "TERM II" },
    { at: 1.0, rot: -4, dx: -10, dy: 6, term: "TERM III" },
    { at: 1.5, rot: 1.5, dx: 0, dy: 0, term: "FINAL REPORT" },
  ];
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#4A3222" />
    {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-40} y={i * 140} width={1360} height={134} fill={i % 2 ? "#5A3E2A" : "#523826"} />)}
    {cards.map((c, idx) => {
      const u = t - c.at; if (u < 0) return null;
      const drop = 1 - ss(u / 0.14);
      const sc = 1 + drop * 0.25;
      return <g key={idx} transform={`translate(${640 + c.dx} ${365 + c.dy - drop * 180}) rotate(${c.rot}) scale(${sc})`}>
        <rect x={-230} y={-270} width={460} height={540} rx={8} fill="#F4EAD2" stroke="#151230" strokeWidth={8} />
        <rect x={-205} y={-245} width={410} height={490} fill="none" stroke="#C8B89A" strokeWidth={3} />
        <text x={0} y={-188} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={32} fill="#3A2C22">ACADEMY OF HOLLOWMERE</text>
        <text x={0} y={-144} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={26} fill="#6E5A4A">{c.term} — AKIRA MARROW</text>
        {[-95, -55, -15, 25].map((y) => <line key={y} x1={-165} y1={y} x2={165} y2={y} stroke="#C8B89A" strokeWidth={4} />)}
        <text x={-160} y={-68} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={24} fill="#4A3C32">RAISING PRACTICAL:</text>
        <text x={0} y={155} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={114} fill="#1A1624" letterSpacing={6}>ZERO</text>
        <line x1={-155} y1={174} x2={155} y2={174} stroke="#1A1624" strokeWidth={7} strokeLinecap="round" />
      </g>;
    })}
  </g>;
};

/** Overhead lunchbox insert on a flat grave slab: bread + two crisp apples landing on the beats */
const LunchboxInsert: React.FC<{ t: number }> = ({ t }) => {
  const bread = ss((t + 0.22) / 0.22), a1 = ss((t - 0.55) / 0.2), a2 = ss((t - 0.9) / 0.2);
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#7E867E" />
    <rect x={140} y={70} width={1000} height={580} rx={16} fill="#ACA69C" stroke="#151230" strokeWidth={8} />
    {/* Open wooden lunchbox */}
    <rect x={280} y={170} width={720} height={390} rx={18} fill="#8E5E36" stroke="#151230" strokeWidth={8} />
    <rect x={306} y={196} width={668} height={338} rx={12} fill="#EFE6D2" stroke="#151230" strokeWidth={5} />
    {/* Bread loaf */}
    {bread > 0 && <g transform={`translate(495 365) scale(${0.6 + 0.4 * bread})`} opacity={bread}>
      <ellipse cx={0} cy={0} rx={135} ry={88} fill="#D89A4E" stroke="#151230" strokeWidth={7} />
      <path d="M -70 -35 L -30 25 M -10 -42 L 30 18 M 50 -35 L 85 15" stroke="#9A6228" strokeWidth={8} strokeLinecap="round" />
    </g>}
    {/* Two apples */}
    {a1 > 0 && <g transform={`translate(760 295) scale(${0.5 + 0.5 * a1})`} opacity={a1}>
      <circle cx={0} cy={0} r={62} fill="#C8363E" stroke="#151230" strokeWidth={7} />
      <path d="M 0 -58 Q 6 -82 18 -88" fill="none" stroke="#4A3020" strokeWidth={7} strokeLinecap="round" />
      <ellipse cx={-20} cy={-20} rx={12} ry={20} fill="#F28488" opacity={0.45} transform="rotate(-25 -20 -20)" />
    </g>}
    {a2 > 0 && <g transform={`translate(830 435) scale(${0.5 + 0.5 * a2})`} opacity={a2}>
      <circle cx={0} cy={0} r={60} fill="#76A844" stroke="#151230" strokeWidth={7} />
      <path d="M 0 -56 Q -6 -80 -16 -86" fill="none" stroke="#4A3020" strokeWidth={7} strokeLinecap="round" />
      <ellipse cx={-18} cy={-18} rx={12} ry={18} fill="#C4E690" opacity={0.45} transform="rotate(-25 -18 -18)" />
    </g>}
  </g>;
};

/** Weather match-cut tint over the locked cemetery gate: sun -> rain -> snow -> sun ("every day") */
const WeatherCycle: React.FC<{ t: number }> = ({ t }) => {
  const phase = t < 1.1 ? 0 : t < 2.0 ? 1 : t < 2.85 ? 2 : 0;
  return <g>
    {phase === 1 && <g>
      <rect x={0} y={0} width={1280} height={720} fill="#3A5478" opacity={0.28} />
      {Array.from({ length: 42 }, (_, i) => {
        const x = ((i * 83 + t * 180) % 1340) - 30, y = ((i * 137 + t * 920) % 780) - 30;
        return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 42} stroke="#D4E8FF" strokeWidth={3} opacity={0.65} />;
      })}
    </g>}
    {phase === 2 && <g>
      <rect x={0} y={0} width={1280} height={720} fill="#CFE0F6" opacity={0.22} />
      {Array.from({ length: 46 }, (_, i) => {
        const x = ((i * 97 + Math.sin(t * 2 + i) * 35) % 1280), y = ((i * 113 + t * 210) % 720);
        return <circle key={i} cx={x} cy={y} r={4 + (i % 4)} fill="#FFFFFF" opacity={0.85} />;
      })}
    </g>}
  </g>;
};

/** Late-afternoon golden wash + optional dirt puff on Pell's kick */
const GoldenWash: React.FC<{ dirtAt?: number; t?: number }> = ({ dirtAt, t = 0 }) => {
  const du = dirtAt !== undefined ? t - dirtAt : -1;
  return <g>
    <defs><radialGradient id="gw7" cx="0.1" cy="0.12" r="0.9"><stop offset="0" stopColor="#FFD28A" stopOpacity={0.42} /><stop offset="1" stopColor="#FFB060" stopOpacity={0} /></radialGradient></defs>
    <rect x={0} y={0} width={1280} height={720} fill="#FFB060" opacity={0.14} style={{ mixBlendMode: "multiply" }} />
    <rect x={0} y={0} width={1280} height={720} fill="url(#gw7)" style={{ mixBlendMode: "screen" }} />
    {du > 0 && du < 0.8 && <g opacity={1 - du / 0.8}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={640 + (i - 3) * 28 * (0.4 + du * 2.2)} cy={410 - Math.sin((du / 0.8) * Math.PI) * 35 + (i % 3) * 14} r={14 + du * 30} fill="#8A6A4E" />)}
    </g>}
  </g>;
};

// ------------------------------------------------------------------ Scenes
const WORK_DAY: Scene = {
  id: "a7_work_day", set: "cem_ag" as SetId, setProps: { mode: "day", stoneStack: true }, light: [-8, 16, 10],
  wide: cam([0, 9.5, 5.2], [0, 0.4, 0.8], 44),
  actors: [
    { id: "akira", cast: "AKIRA10", at: [0.35, 0, 1.0], turn: -0.15, expr: "sad" },
    { id: "grandpa", cast: "GRANDPA", at: [-0.75, 0, 0.9], turn: 0.35, expr: "flat" },
  ],
  beats: [
    // Pattern break: god's-eye overhead on Akira10 between graves; Grandpa walks in on "Grandpa"
    { line: 0, act: { akira: "hug_knees" }, hide: ["grandpa"],
      frame: { kind: "cam", cam: cam([0.35, 8.2, 2.4], [0.35, 0.2, 1.0], 38), cam1: cam([0.35, 7.3, 2.1], [0.35, 0.2, 1.0], 36) },
      overlay: (t, _c, ctx) => <><Gold text="CHAPTER III — THE PIT" x={640} y={130} t={t} at={rel(ctx, t, 0.35)} size={42} white until={rel(ctx, t, 1.65)} />
        <Gold text="NO MAGIC" x={640} y={620} t={t} at={rel(ctx, t, 1.15)} size={64} /></> },
    { line: 1, act: { akira: "look_down", grandpa: [{ do: "shovel" }, { do: "walk", to: [-0.65, 0, 1.0], walk: 1.4, at: 0 }] }, expr: { akira: "worried" },
      frame: { kind: "cam", cam: cam([0.0, 1.15, 4.4], [-0.15, 0.95, 1.0], 36), cam1: cam([-0.05, 1.12, 3.85], [-0.15, 0.95, 1.0], 34) },
      overlay: (t, _c, ctx) => <Gold text="GRANDPA" x={880} y={165} t={t} at={rel(ctx, t, 2.27)} size={60} /> },
    { line: 2, act: { grandpa: "shovel", akira: "shovel" }, expr: { grandpa: "flat", akira: "flat" }, shake: [[4.35, 0.35]],
      frame: { kind: "cam", cam: cam([0.0, 1.05, 3.6], [-0.1, 0.9, 1.0], 34), cam1: cam([0.0, 1.05, 3.35], [-0.1, 0.9, 1.0], 32) },
      overlay: (t, _c, ctx) => <Gold text="WORK." x={880} y={165} t={t} at={rel(ctx, t, 4.31)} size={86} /> },
    { line: 3, act: { akira: [{ do: "carry_stone" }, { do: "walk", to: [1.45, 0, 1.3], walk: 1.25, at: -0.05 }] }, expr: { akira: "worried" }, hide: ["grandpa"],
      frame: { kind: "cam", cam: cam([0.3, 1.05, 4.1], [0.55, 0.72, 1.1], 36), cam1: cam([1.35, 1.05, 4.0], [1.4, 0.72, 1.2], 36) },
      overlay: (t, _c, ctx) => <Gold text="CARRY THE STONES" x={640} y={620} t={t} at={rel(ctx, t, 5.15)} size={48} white /> },
    { line: 4, act: { akira: "shovel_dig" }, expr: { akira: "angry" }, hide: ["grandpa"],
      frame: { kind: "cam", cam: cam([1.95, 0.65, 3.2], [1.45, 0.7, 1.3], 34), cam1: cam([1.85, 0.62, 2.9], [1.45, 0.7, 1.3], 33) },
      overlay: (t, _c, ctx) => <Gold text="DIG THE DRAINS" x={640} y={620} t={t} at={rel(ctx, t, 6.35)} size={48} white /> },
  ],
};

const WORK_NIGHT: Scene = {
  id: "a7_work_night", set: "cem_ag" as SetId, setProps: { mode: "night" }, light: [0.3, 1.4, 2.2],
  wide: cam([0, 3.6, 6.5], [0, 0.8, 0], 40),
  actors: [{ id: "akira", cast: "AKIRA10", at: [-1.4, 0, 1.2], turn: 0.4, expr: "flat" }],
  beats: [
    { line: 5, act: { akira: [{ do: "lantern_hold" }, { do: "walk", to: [1.2, 0, 1.2], walk: 2.3, at: 0 }] },
      frame: { kind: "cam", cam: cam([-1.1, 2.3, 5.2], [-1.0, 0.75, 1.2], 38), cam1: cam([0.9, 2.1, 5.0], [1.0, 0.75, 1.2], 38) },
      overlay: (t, _c, ctx) => <Gold text="EVERY NIGHT" x={640} y={160} t={t} at={rel(ctx, t, 8.45)} size={54} white /> },
    { line: 5, atWord: "candle", frame: { kind: "cam", cam: cam([0, 3, 6], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <CandleDrown t={t - rel(ctx, t, 9.65)} /> },
    // 4-second locked hands aging (10 -> teen: blister -> split -> leather)
    { line: 6, frame: { kind: "cam", cam: cam([0, 3, 6], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <>
        <HandsAging t={t - rel(ctx, t, 11.75)} />
        <Gold text="BLISTER" x={640} y={155} t={t} at={rel(ctx, t, 12.45)} size={62} white until={rel(ctx, t, 13.45)} />
        <Gold text="SPLIT" x={640} y={155} t={t} at={rel(ctx, t, 13.65)} size={62} white until={rel(ctx, t, 14.95)} />
        <Gold text="LEATHER" x={640} y={155} t={t} at={rel(ctx, t, 15.2)} size={72} />
      </> },
  ],
};

const ACADEMY: Scene = {
  id: "a7_academy", set: "academy" as SetId, light: [-8, 16, 10],
  wide: cam([0, 4.6, 8.2], [0, 0.9, 0.2], 42),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-0.2, 0, 0.8], turn: 0.1, expr: "worried" },
    { id: "lyra", cast: "LYRA14", at: [-2.8, 0, -1.2], turn: 0.3, expr: "flat" },
    { id: "skel", cast: "SKEL_STAND", at: [-2.1, 0, -0.9], turn: 0.2 },
    { id: "garrick", cast: "GARRICK14", at: [2.4, 0, 1.4], turn: -0.4, expr: "smug" },
    { id: "pell", cast: "PELL14", at: [3.2, 0, 1.6], turn: -0.4, expr: "grin" },
    { id: "dace", cast: "DACE14", at: [3.9, 0, 1.8], turn: -0.4, expr: "laugh" },
    { id: "krell", cast: "KRELL", at: [2.6, 0, -2.65], turn: -0.25, expr: "flat" },
  ],
  beats: [
    { line: 10, act: { akira: "swing", garrick: "arms_crossed", dace: "laugh", pell: "giggle" }, expr: { akira: "sad" },
      frame: { kind: "cam", cam: cam([-0.4, 4.8, 7.6], [-0.2, 0.8, 0.5], 40), cam1: cam([-0.3, 3.6, 5.8], [-0.2, 0.8, 0.5], 38) },
      overlay: (t, _c, ctx) => <><Gold text="THE ACADEMY" x={640} y={145} t={t} at={rel(ctx, t, 16.4)} size={56} white until={rel(ctx, t, 17.5)} />
        <Gold text="FAIL EVERY TERM" x={640} y={620} t={t} at={rel(ctx, t, 17.21)} size={52} /></> },
    { line: 11, act: { krell: "write" }, expr: { krell: "flat" }, hide: ["akira", "garrick", "pell", "dace"],
      frame: { kind: "cam", cam: cam([2.4, 1.35, 0.6], [2.6, 1.25, -2.5], 32), cam1: cam([2.45, 1.32, 0.1], [2.6, 1.25, -2.5], 30) },
      overlay: (t, _c, ctx) => <Gold text="MASTER KRELL" x={860} y={165} t={t} at={rel(ctx, t, 19.75)} size={62} /> },
    { line: 11, atWord: "bottom", frame: { kind: "cam", cam: cam([0, 4, 6], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <ReportCards t={t - rel(ctx, t, 21.75)} /> },
  ],
};

const TOBIN_NOON: Scene = {
  id: "a7_tobin_noon", set: "cem_ag" as SetId, setProps: { mode: "day", showGate: true }, light: [-8, 16, 12],
  wide: cam([0, 1.6, 9.6], [0, 1.1, 4.8], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-0.7, 0, 6.4], turn: 0.35, expr: "happy" },
    { id: "tobin", cast: "TOBIN14", at: [0.55, 0, 6.3], turn: -0.35, expr: "happy" },
    { id: "squeak", cast: "SQUEAK", at: [1.15, 0, 6.6], turn: -1 },
  ],
  beats: [
    { line: 13, act: { tobin: "hold_lunch" }, hide: ["akira", "squeak"],
      frame: { kind: "cam", cam: cam([0.4, 1.05, 9.8], [0.45, 1.15, 6.2], 36), cam1: cam([0.4, 1.05, 9.3], [0.45, 1.15, 6.2], 35) },
      overlay: (t, _c, ctx) => <><WeatherCycle t={t - rel(ctx, t, 24.2)} />
        <Gold text="EVERY DAY AT NOON" x={640} y={130} t={t} at={rel(ctx, t, 24.55)} size={48} white until={rel(ctx, t, 25.55)} />
        <Gold text="TOBIN" x={920} y={170} t={t} at={rel(ctx, t, 25.67)} size={74} /></> },
    { line: 14, frame: { kind: "cam", cam: cam([0, 4, 8], [0, 0, 4]) },
      overlay: (t, _c, ctx) => <><LunchboxInsert t={t - rel(ctx, t, 28.2)} />
        <Gold text="BREAD" x={450} y={135} t={t} at={rel(ctx, t, 28.25)} size={54} white />
        <Gold text="TWO APPLES" x={850} y={135} t={t} at={rel(ctx, t, 28.95)} size={54} /></> },
    // Friendship two-shot: Akira left, Tobin right (180 rule)
    { line: 16, act: { tobin: "tobin_present", akira: "nod" }, expr: { tobin: "grin", akira: "happy" },
      frame: { kind: "cam", cam: cam([-0.05, 1.18, 9.2], [-0.05, 1.05, 6.35], 34), cam1: cam([-0.05, 1.16, 8.75], [-0.05, 1.05, 6.35], 33) },
      overlay: (t, _c, ctx) => <Gold text="WEDGE OF CHEESE" x={640} y={150} t={t} at={rel(ctx, t, 30.65)} size={56} /> },
  ],
};

const NELL_GAG: Scene = {
  id: "a7_nell_gag", set: "town", setProps: { time: "day" }, wide: cam([-0.5, 1.5, 1.0], [-3.8, 1.2, 0.8], 38),
  actors: [{ id: "nell", cast: "NELL", at: [-2.8, 0, 0.6], turn: 0.45, expr: "angry" }],
  beats: [
    { line: 16, atWord: "bakery", act: { nell: "hips" }, expr: { nell: "angry" },
      frame: { kind: "cam", cam: cam([0.1, 1.25, 1.8], [-2.8, 1.15, 0.6], 34) },
      overlay: (t, _c, ctx) => <Gold text="DEFINITELY DIDN'T GIVE HIM" x={640} y={620} t={t} at={rel(ctx, t, 32.85)} size={42} white /> },
  ],
};

// Kennels hounds (left and right stalls, calming in a wave from 43.5s)
const KENNEL_HOUNDS: Actor[] = [
  { id: "h0", cast: houndKennel(43.6), at: [-3.1, 0, 1.4], turn: 1 },
  { id: "h1", cast: houndKennel(43.9), at: [3.1, 0, 0.8], turn: -1 },
  { id: "h2", cast: houndKennel(44.2), at: [-3.1, 0, -2.4], turn: 1 },
  { id: "h3", cast: houndKennel(44.5), at: [3.1, 0, -3.0], turn: -1 },
  { id: "h4", cast: houndKennel(44.8), at: [-3.1, 0, -6.2], turn: 1 },
  { id: "h5", cast: houndKennel(45.1), at: [3.1, 0, -6.8], turn: -1 },
  { id: "h6", cast: houndKennel(45.4), at: [-3.1, 0, -10.2], turn: 1 },
  { id: "h7", cast: houndKennel(45.7), at: [3.1, 0, -10.8], turn: -1 },
];

const KENNELS: Scene = {
  id: "a7_kennels", set: "kennels" as SetId, light: [0, 6, 4],
  wide: cam([0, 2.2, 7.0], [0, 1.0, -4.0], 44),
  actors: [
    { id: "tobin", cast: "TOBIN14", at: [-0.7, 0, 5.2], turn: -0.35, expr: "worried" },
    ...KENNEL_HOUNDS,
  ],
  beats: [
    { line: 17, act: { tobin: { do: "walk", to: [-1.2, 0, 1.6], walk: 2.1, at: 0 } },
      frame: { kind: "cam", cam: cam([1.4, 1.35, 6.4], [-0.9, 1.05, 4.4], 38), cam1: cam([1.3, 1.3, 3.8], [-1.1, 1.0, 1.6], 38) },
      overlay: (t, _c, ctx) => <Gold text="THE VANE KENNELS" x={640} y={150} t={t} at={rel(ctx, t, 35.9)} size={58} /> },
    // Scale crane down the kennel corridor (stays cleanly under ceiling)
    { line: 18, frame: { kind: "cam", cam: cam([0, 1.45, 4.6], [0, 1.0, -4.5], 44), cam1: cam([0, 2.85, 6.6], [0, 0.85, -6.5], 48) },
      overlay: (t, _c, ctx) => <Gold text="200 HOUNDS" x={640} y={155} t={t} at={rel(ctx, t, 37.0)} size={86} sub="IN CHAINS" /> },
    // Floor creep over the empty metal bowls (Tobin hidden so legs don't block macro)
    { line: 19, hide: ["tobin"], frame: { kind: "cam", cam: cam([-1.0, 0.42, 3.2], [-2.1, 0.25, 0.4], 36), cam1: cam([-1.05, 0.4, 1.6], [-2.1, 0.25, -1.6], 34) },
      overlay: (t, _c, ctx) => <Gold text="NOBODY FEEDS THEM" x={640} y={620} t={t} at={rel(ctx, t, 39.95)} size={48} white /> },
    // Tobin crouches to push crusts through the bars
    { line: 20, act: { tobin: "feed_crouch" }, expr: { tobin: "happy" },
      frame: { kind: "cam", cam: cam([0.75, 1.25, 3.3], [-1.5, 0.85, 1.5], 34), cam1: cam([0.65, 0.82, 3.0], [-1.6, 0.65, 1.5], 32) },
      overlay: (t, _c, ctx) => <Gold text="CRUSTS THROUGH THE BARS" x={640} y={102} t={t} at={rel(ctx, t, 42.0)} size={44} white /> },
    // The plant: hounds stop growling, eyes dim, heads lower in a wave!
    { line: 21, act: { tobin: "feed_crouch" },
      frame: { kind: "cam", cam: cam([0.3, 0.95, 3.6], [-1.6, 0.75, -1.4], 38), cam1: cam([0.1, 0.85, 1.4], [-1.7, 0.65, -4.4], 36) },
      overlay: (t, _c, ctx) => <Gold text="THEY LOWER THEIR HEADS" x={640} y={620} t={t} at={rel(ctx, t, 45.2)} size={48} white /> },
    // Tobin lipsync: "Don't tell anyone. They'll say I'm soft." (empty hands!)
    { line: 23, act: { tobin: "tobin_whisper" }, expr: { tobin: "worried" },
      frame: { kind: "cam", cam: cam([-0.1, 1.15, 3.7], [-1.15, 1.05, 1.6], 30), cam1: cam([-0.15, 1.14, 3.55], [-1.15, 1.05, 1.6], 29) },
      overlay: (t, _c, ctx) => <Gold text="soft." x={920} y={615} t={t} at={rel(ctx, t, 48.41)} size={54} white /> },
    // Warm pull-back as Tobin pets the hound (empty hands!)
    { line: 25, act: { tobin: "tobin_pat" }, expr: { tobin: "happy" },
      frame: { kind: "cam", cam: cam([0.4, 1.12, 3.9], [-1.4, 0.9, 1.5], 34), cam1: cam([0.9, 1.35, 5.6], [-1.2, 0.95, 1.0], 38) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="THE BEST THING ABOUT HIM" x={640} y={135} t={t} at={rel(ctx, t, 50.9)} size={52} /></> },
  ],
};

// ------------------------------------------------------------------ Age 13 golden-hour grave pit
const RIM = 1.95;
const PIT_SCENE: Scene = {
  id: "a7_pit", set: "pit" as SetId, setProps: { mode: "golden", ladderOutAt: 60.45, lunchboxInPit: 71.15 }, light: [-8, 12, -6],
  wide: cam([0, 6.5, 4.2], [0, 0.8, 0], 42),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [0.0, 0, 0.2], turn: 0.1, expr: "flat" },
    { id: "garrick", cast: "GARRICK14", at: [0.0, RIM, -1.95], turn: 0.0, expr: "smug" },
    { id: "pell", cast: "PELL14", at: [-1.15, RIM, -2.1], turn: 0.35, expr: "grin" },
    { id: "dace", cast: "DACE14", at: [1.15, RIM, -2.1], turn: -0.35, expr: "laugh" },
    { id: "sable", cast: "SABLE14", at: [-0.55, RIM, -2.25], turn: 0.2, expr: "smug" },
  ],
  beats: [
    // Overhead golden-hour pattern break: Akira alone in the pit, 4 bullies arrive on the rim
    { line: 27, act: { akira: "shovel_dig" },
      frame: { kind: "cam", cam: cam([0, 7.6, 2.5], [0, 0.4, -0.3], 42), cam1: cam([0, 6.4, 2.0], [0, 0.5, -0.5], 40) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="AGE 13" x={300} y={150} t={t} at={rel(ctx, t, 52.45)} size={66} />
        <Gold text="GARRICK" x={960} y={150} t={t} at={rel(ctx, t, 53.25)} size={66} /></> },
    // Very-low 18mm POV from pit floor looking straight up 6 ft of clay to Garrick on the rim (full heads visible!)
    { line: 28, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0, 0.6, 1.15], [0, 2.35, -1.85], 54), cam1: cam([0, 0.65, 1.1], [0, 2.85, -1.95], 50) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="6 FEET DOWN" x={640} y={625} t={t} at={rel(ctx, t, 57.69)} size={64} /></> },
    // Garrick pulls the ladder up out of the pit
    { line: 30, act: { garrick: "pull_ladder", pell: "giggle", dace: "laugh" }, hide: ["akira"], shake: [[60.75, 0.35]],
      frame: { kind: "cam", cam: cam([0.1, 1.0, 1.1], [0.15, 2.55, -1.85], 46), cam1: cam([0.1, 1.45, 1.0], [0.1, 3.05, -1.95], 42) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="NO LADDER" x={640} y={120} t={t} at={rel(ctx, t, 61.25)} size={58} white /></> },
    // Very-low POV lipsync on smug Garrick: "You love graves so much? Sleep in one."
    { line: 31, act: { garrick: "point", pell: "arms_crossed", dace: "grin" }, expr: { garrick: "smug" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.05, 1.3, 1.05], [0.0, 3.05, -1.95], 36), cam1: cam([0.02, 1.32, 0.85], [0.0, 3.08, -1.95], 34) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="SLEEP IN ONE." x={640} y={625} t={t} at={rel(ctx, t, 63.67)} size={68} /></> },
    // High over-shoulder on Pell kicking dirt onto Akira below (with clean headroom!)
    { line: 33, act: { pell: "kick_dirt", akira: "look_down" }, expr: { akira: "sad" }, shake: [[66.85, 0.4]],
      frame: { kind: "cam", cam: cam([-1.95, 4.15, -3.5], [-0.45, 1.75, -0.8], 44), cam1: cam([-1.75, 3.95, -3.2], [-0.35, 1.5, -0.6], 42) },
      overlay: (t, _c, ctx) => <GoldenWash dirtAt={rel(ctx, t, 66.8)} t={t} /> },
    // Low MCU on Dace's goose laugh
    { line: 34, act: { dace: "laugh" }, expr: { dace: "laugh" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.75, 1.95, 0.45], [1.15, 3.05, -2.1], 32) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="GOOSE LAUGH" x={310} y={145} t={t} at={rel(ctx, t, 68.65)} size={50} white /></> },
    // Sable dangles & drops Tobin's lunchbox into the pit (clean headroom + text at bottom)
    { line: 35, act: { sable: "dangle_drop" }, expr: { sable: "smug" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([-0.35, 1.55, 1.1], [-0.35, 3.12, -2.15], 40), cam1: cam([-0.35, 1.5, 0.85], [-0.35, 3.12, -2.15], 38) },
      overlay: (t, _c, ctx) => <><GoldenWash /><Gold text="TOBIN'S LUNCHBOX" x={640} y={635} t={t} at={rel(ctx, t, 70.2)} size={54} white /></> },
    // Quick overhead punch as lunchbox lands in clay beside Akira, then Sable's framed smirk
    { line: 35, atWord: "after", act: { akira: "look_down" }, expr: { akira: "sad" }, shake: [[71.45, 0.55]],
      frame: { kind: "cam", cam: cam([0, 6.2, 1.8], [-0.1, 0.2, 0.2], 36) },
      overlay: () => <GoldenWash /> },
    { line: 36, act: { sable: "wave" }, expr: { sable: "smug" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([-0.35, 1.85, 1.05], [-0.35, 3.15, -2.2], 38) },
      overlay: () => <GoldenWash /> },
  ],
};

export const ZERO_A07: Scene[] = [WORK_DAY, WORK_NIGHT, ACADEMY, TOBIN_NOON, NELL_GAG, KENNELS, PIT_SCENE]
  .map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));

export const A07: Cue[] = [
  C("vo", 0, 72.65, 1), C("auto", 0, 72.65, 1),
  // BGM: light work rhythm -> soft sad motif under hands & ZERO -> warm friendly theme for Tobin/Nell -> tension at kennels -> warm relief when hounds bow -> tense underscore for age 13 pit
  C("bgm:quirky_spooky_atmosphere", 0, 11.4, 0.72, { from: 8, fin: 0.2, fout: 0.8 }),
  C("bgm:sad_tragic_grief", 11.4, 24.1, 0.82, { from: 4, fin: 0.7, fout: 0.6 }),
  C("bgm:quirky_spooky_atmosphere", 24.1, 34.8, 0.78, { from: 26, fin: 0.4, fout: 0.6 }),
  C("bgm:tension_suspense", 34.8, 43.4, 0.75, { from: 20, fin: 0.5, fout: 0.35 }),
  C("bgm:sad_tragic_grief", 43.5, 52.0, 0.9, { from: 18, fin: 0.8, fout: 0.3 }),
  C("bgm:tension_suspense", 52.1, 72.65, 0.88, { from: 60, fin: 0.15, fout: 0.4 }),
  // SFX matched to visuals
  C("wind", 0, 4.6, 0.14, { fout: 0.5 }),
  C("thud", 4.3, 4.9, 0.48),
  C("footstep", 4.95, 9.6, 0.18, { fout: 0.3 }),
  C("fire", 9.65, 11.3, 0.22, { fout: 0.4 }),
  C("swing", 16.5, 17.1, 0.42),
  C("thud", 21.8, 22.15, 0.32), C("thud", 22.35, 22.7, 0.34), C("thud", 22.85, 23.2, 0.36), C("thud", 23.3, 23.85, 0.52),
  C("door", 24.3, 25.0, 0.26, { fout: 0.2 }),
  C("town", 31.9, 34.6, 0.14, { fin: 0.2, fout: 0.3 }),
  C("footstep", 34.7, 36.8, 0.2, { fout: 0.2 }),
  C("chains", 36.8, 43.3, 0.28, { fin: 0.3, fout: 0.5 }),
  C("hounds", 37.0, 43.4, 0.26, { fin: 0.3, fout: 0.4 }),
  C("footstep", 52.3, 55.2, 0.18, { fout: 0.3 }),
  C("creak", 60.2, 61.7, 0.38, { fout: 0.3 }),
  C("thud", 66.75, 67.35, 0.42),
  ...crowdLaugh(67.7, 69.5, 0.42),
  C("thud", 71.35, 72.1, 0.52),
];
