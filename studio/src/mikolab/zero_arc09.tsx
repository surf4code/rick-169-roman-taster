import React from "react";
import { Scene, Actor, V3, SetId } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { Cue, C } from "./zero_audio";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_acts_ag";
import "./zero_sets_ag";

/**
 * ZERO arc 9 (511.82-583.35 s; dur 71.53 s = 4292 frames; public/zero/a09/timeline.json).
 * SEQ 4 THE NAMES opens: Age 14 midday stones getting lighter -> bone fingertips under stone -> shrug (NAMES SPOKEN: 1,460) ->
 * Lyra every week (seasons cycle) -> "Teach me the names" -> 6 named gravestones (Agnes, Tomas, Kade + 3 medals, Halvard, Ida, Marta) ->
 * Pip on Sundays -> Lyra learns 10 names ("like it's made of glass") ->
 * Kutna Hora real-world aside (parchment map pin, Sedlec Ossuary 40,000 bones, bone chandelier, tourists with camera flashes, nameless skull wall) ->
 * Age 15 golden-hour chapel roof (LEITMOTIF #2): "The dead obey fear." / "Mine just... stay."
 */

// ------------------------------------------------------------------ 2D inserts & overlays
/** Macro ground-level insert: two clean bone fingertips slipping quietly back into the soil under a stone */
const SoilFingers: React.FC<{ t: number }> = ({ t }) => {
  const ret = ss((t - 0.35) / 0.55);
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#5C7444" />
    <rect x={-40} y={420} width={1360} height={340} fill="#4E3B2C" />
    {/* Heavy stone block edge */}
    <rect x={180} y={60} width={920} height={370} rx={12} fill="#ACA69C" stroke="#151230" strokeWidth={8} />
    <path d="M 180 430 L 1100 430" stroke="#151230" strokeWidth={10} />
    {/* Clean white skeleton fingertips retracting into the dark soil under the stone */}
    <g clipPath="url(#sfClip)">
      <defs><clipPath id="sfClip"><rect x={300} y={428} width={680} height={110} /></clipPath></defs>
      <g transform={`translate(0 ${ret * 105})`}>
        {[-52, -16, 20, 56].map((dx, i) => <g key={i}>
          <rect x={640 + dx - 11} y={430} width={22} height={74 - (i % 2) * 10} rx={10} fill="#F2ECE0" stroke="#151230" strokeWidth={5} />
          <line x1={640 + dx - 7} y1={460} x2={640 + dx + 7} y2={460} stroke="#B8B0A0" strokeWidth={3} />
        </g>)}
      </g>
    </g>
    {/* Grass blades in foreground */}
    {[-360, -240, -110, 140, 260, 390].map((dx, i) => <path key={i} d={`M ${640 + dx} 720 Q ${640 + dx + (i % 2 ? 14 : -14)} 590 ${640 + dx + (i % 2 ? 22 : -22)} 500`} stroke="#3A582C" strokeWidth={10} fill="none" strokeLinecap="round" />)}
  </g>;
};

/** Styled readable gravestone macro for the six named stones (Agnes, Tomas, Kade, Ida) */
const NamedStone: React.FC<{ t: number; name: string; sub: string; motif: "needles" | "hammer" | "medals" | "tiny" }> = ({ t, name, sub, motif }) => {
  const push = 1 + t * 0.025, moss = 1 - ss(t / 0.85);
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <defs><radialGradient id="nsBg" cx="0.5" cy="0.4" r="0.8">
      <stop offset="0" stopColor="#263458" /><stop offset="1" stopColor="#0C1224" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#nsBg)" />
    {/* Stone tablet */}
    <path d={motif === "tiny"
      ? "M 420 740 L 420 380 C 420 270 860 270 860 380 L 860 740 Z"
      : "M 280 740 L 280 220 C 280 80 1000 80 1000 220 L 1000 740 Z"}
      fill="#8E9298" stroke="#151230" strokeWidth={9} />
    <path d={motif === "tiny"
      ? "M 448 720 L 448 390 C 448 308 832 308 832 390 L 832 720"
      : "M 314 720 L 314 235 C 314 125 966 125 966 235 L 966 720"}
      fill="none" stroke="#6E727A" strokeWidth={5} />
    {/* Engraved text */}
    <text x={640} y={motif === "tiny" ? 450 : 345} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={motif === "tiny" ? 84 : 68} fill="#EFECE2" stroke="#1A1822" strokeWidth={6} paintOrder="stroke">{name}</text>
    <text x={640} y={motif === "tiny" ? 515 : 415} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={36} fill="#D8D4CA">{sub}</text>
    {/* Motifs */}
    {motif === "needles" && <g>
      <line x1={520} y1={520} x2={760} y2={470} stroke="#363842" strokeWidth={8} strokeLinecap="round" />
      <line x1={520} y1={470} x2={760} y2={520} stroke="#363842" strokeWidth={8} strokeLinecap="round" />
      {moss > 0.05 && <ellipse cx={640} cy={340} rx={210 * moss} ry={44 * moss} fill="#4A6C3C" opacity={0.85 * moss} />}
    </g>}
    {motif === "hammer" && <g transform="translate(640 520)">
      <rect x={-10} y={-40} width={20} height={110} rx={5} fill="#363842" />
      <rect x={-62} y={-52} width={124} height={28} rx={6} fill="#363842" />
    </g>}
    {motif === "medals" && <g>
      {[-130, 0, 130].map((dx, i) => {
        const gl = ss((t - 0.9 - i * 0.45) / 0.25) * (1 - ss((t - 1.35 - i * 0.45) / 0.25));
        return <g key={i} transform={`translate(${640 + dx} 535)`}>
          <rect x={-16} y={-68} width={32} height={52} fill={i === 1 ? "#2E467A" : "#8E3438"} stroke="#151230" strokeWidth={4} />
          <circle cx={0} cy={8} r={34} fill="#E4B84A" stroke="#151230" strokeWidth={5} />
          <circle cx={0} cy={8} r={20} fill="#F8DC7C" />
          {gl > 0.05 && <path transform={`scale(${0.7 + gl * 0.9})`} d="M 0 -46 Q 5 -5 46 0 Q 5 5 0 46 Q -5 5 -46 0 Q -5 -5 0 -46 Z" fill="#FFFFFF" opacity={gl} />}
        </g>;
      })}
    </g>}
    {motif === "tiny" && <g>
      {/* Single white lily petal drifting softly down */}
      <ellipse cx={690 + Math.sin(t * 2.4) * 28} cy={180 + t * 110} rx={20} ry={10} fill="#FFFDF6" stroke="#151230" strokeWidth={3} transform={`rotate(${t * 35} ${690 + Math.sin(t * 2.4) * 28} ${180 + t * 110})`} />
    </g>}
  </g>;
};

/** Real-world pattern break: vintage parchment map of Central Europe + pin drop on Kutna Hora, Czechia */
const KutnaMap: React.FC<{ t: number }> = ({ t }) => {
  const pin = ss((t - 1.9) / 0.24), push = 1 + t * 0.03;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#E8D8B8" />
    {/* Subtle cartography grid + stylized landmass & rivers */}
    {Array.from({ length: 14 }, (_, i) => <line key={"v" + i} x1={i * 100} y1={0} x2={i * 100} y2={720} stroke="#C8B48E" strokeWidth={2} />)}
    {Array.from({ length: 8 }, (_, i) => <line key={"h" + i} x1={0} y1={i * 100} x2={1280} y2={i * 100} stroke="#C8B48E" strokeWidth={2} />)}
    <path d="M 140 520 Q 340 420 560 440 T 980 340 T 1240 420" fill="none" stroke="#88A4BE" strokeWidth={12} opacity={0.6} />
    <path d="M 220 180 Q 480 260 660 350 T 1060 540" fill="none" stroke="#B69C72" strokeWidth={6} strokeDasharray="16 12" />
    {/* Compass rose */}
    <g transform="translate(180 560)" opacity={0.65}>
      <circle r={62} fill="none" stroke="#5A4632" strokeWidth={4} />
      <path d="M 0 -54 L 12 0 L 0 54 L -12 0 Z M -54 0 L 0 -12 L 54 0 L 0 12 Z" fill="#5A4632" />
    </g>
    {/* Pin drop on Kutna Hora */}
    {pin > 0 && <g transform={`translate(660 ${350 - (1 - pin) * 180})`}>
      <ellipse cx={0} cy={8 + (1 - pin) * 180} rx={28 * pin} ry={10 * pin} fill="#2A1E14" opacity={0.35} />
      <path d="M 0 0 C -36 -52 -46 -98 0 -120 C 46 -98 36 -52 0 0 Z" fill="#C83A3A" stroke="#151230" strokeWidth={6} />
      <circle cx={0} cy={-74} r={16} fill="#FFF4DC" stroke="#151230" strokeWidth={4} />
    </g>}
  </g>;
};

/** Camera flashes for tourists in the Sedlec Ossuary */
const TouristFlashes: React.FC<{ t: number }> = ({ t }) => {
  const flashes = [
    { at: 0.35, x: 340, y: 270 }, { at: 0.72, x: 780, y: 240 }, { at: 1.08, x: 540, y: 290 }, { at: 1.42, x: 960, y: 260 },
  ];
  return <g>
    {flashes.map((fl, i) => {
      const u = t - fl.at; if (u < 0 || u > 0.22) return null;
      const a = 1 - u / 0.22;
      return <g key={i} opacity={a}>
        <rect x={0} y={0} width={1280} height={720} fill="#FFFFFF" opacity={a * 0.35} />
        <path transform={`translate(${fl.x} ${fl.y}) scale(${1 + u * 2.5})`} d="M 0 -55 Q 7 -7 55 0 Q 7 7 0 55 Q -7 7 -55 0 Q -7 -7 0 -55 Z" fill="#FFFFFF" />
      </g>;
    })}
  </g>;
};

/** Wall of anonymous skulls pulling back from one skull to dozens (no names) */
const SkullWall: React.FC<{ t: number }> = ({ t }) => {
  const sc = 2.6 - ss(t / 2.0) * 1.6;
  const cols = 11, rows = 6;
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#2A262A" />
    <g transform={`translate(640 360) scale(${sc}) translate(-640 -360)`}>
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = 80 + (i % cols) * 112 + (Math.floor(i / cols) % 2) * 36, cy = 85 + Math.floor(i / cols) * 112;
        return <g key={i} transform={`translate(${cx} ${cy})`}>
          <circle cx={0} cy={-6} r={42} fill="#E6DFCE" stroke="#151230" strokeWidth={5} />
          <rect x={-22} y={24} width={44} height={22} rx={6} fill="#DDD5C2" stroke="#151230" strokeWidth={4} />
          <ellipse cx={-14} cy={-4} rx={10} ry={12} fill="#221C2A" /><ellipse cx={14} cy={-4} rx={10} ry={12} fill="#221C2A" />
          <path d="M 0 10 L -5 18 L 5 18 Z" fill="#221C2A" />
        </g>;
      })}
    </g>
    <defs><radialGradient id="swV" cx="0.5" cy="0.5" r="0.72"><stop offset="0.45" stopColor="#0C0A12" stopOpacity={0} /><stop offset="1" stopColor="#0C0A12" stopOpacity={0.78} /></radialGradient></defs>
    <rect x={0} y={0} width={1280} height={720} fill="url(#swV)" />
  </g>;
};

/** Warm golden-hour wash (amber/orange only, NEVER red/crimson) */
const GoldenRoofGrade: React.FC = () => <g>
  <defs><radialGradient id="gr9" cx="0.08" cy="0.12" r="0.92"><stop offset="0" stopColor="#FFD68A" stopOpacity={0.48} /><stop offset="0.55" stopColor="#F2A448" stopOpacity={0.14} /><stop offset="1" stopColor="#F2A448" stopOpacity={0} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#F2A84C" opacity={0.16} style={{ mixBlendMode: "multiply" }} />
  <rect x={0} y={0} width={1280} height={720} fill="url(#gr9)" style={{ mixBlendMode: "screen" }} />
</g>;

/** Top-left HUD badge: NAMES SPOKEN: 1,460 */
const NamesHUD: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const a = ss((t - at) / 0.2); if (a <= 0) return null;
  return <g opacity={a} transform="translate(56 84)">
    <rect x={0} y={0} width={330} height={54} rx={10} fill="#181624" opacity={0.82} stroke="#E8C258" strokeWidth={3} />
    <text x={165} y={36} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={24} fill="#F8E29A" letterSpacing={1.5}>NAMES SPOKEN: 1,460</text>
  </g>;
};

// ------------------------------------------------------------------ Scenes
const CAKE_HANDOFF: Scene = {
  id: "a9_cake", set: "cem_ag" as SetId, setProps: { mode: "winter", showBench: true, showLily: true, lanternAt: [-1.05, 0.52, 0.8] }, light: [-1.2, 1.2, 1.2],
  wide: cam([-0.25, 1.15, 4.15], [-0.25, 0.92, 0.95], 37),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.1, 0, 1.0], turn: 0.4, expr: "happy" },
    { id: "lyra", cast: "LYRA14", at: [0.55, 0, 0.95], turn: -0.35, expr: "happy" },
    { id: "squeak", cast: "SQUEAK_SIT", at: [0.0, 0.48, 0.92], turn: -1 },
  ],
  beats: [
    { line: 0, act: { lyra: "roof_sit", akira: "lantern_hold" },
      frame: { kind: "cam", cam: cam([-0.25, 1.12, 4.05], [-0.25, 0.92, 0.95], 36) },
      overlay: (t, _c, ctx) => <Gold text="TWO CAKES" x={640} y={130} t={t} at={rel(ctx, t, 0.55)} size={66} /> },
  ],
};

const STONES_LIGHT: Scene = {
  id: "a9_stones", set: "cem_ag" as SetId, setProps: { mode: "day", stoneStack: true }, light: [-8, 16, 10],
  wide: cam([0, 8.2, 3.4], [0, 0.4, 0.6], 42),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-0.9, 0, 1.2], turn: 0.4, expr: "flat" },
    { id: "grandpa", cast: "GRANDPA", at: [2.95, 0, 0.55], turn: -0.4, expr: "happy" },
  ],
  beats: [
    // Hard pattern break: bright midday overhead -> lateral track carrying stones easily
    { line: 1, act: { akira: [{ do: "carry_stone" }, { do: "walk", to: [1.35, 0, 1.3], walk: 3.1, at: 0.1 }], grandpa: "point" },
      frame: { kind: "cam", cam: cam([-0.4, 7.6, 3.6], [0.2, 0.5, 1.1], 40), cam1: cam([0.4, 1.35, 4.6], [0.8, 0.95, 1.2], 36) },
      overlay: (t, _c, ctx) => <><Gold text="CHAPTER IV — THE NAMES" x={640} y={135} t={t} at={rel(ctx, t, 1.35)} size={42} white until={rel(ctx, t, 2.75)} />
        <Gold text="GETTING LIGHTER" x={640} y={620} t={t} at={rel(ctx, t, 4.35)} size={54} /></> },
    { line: 2, act: { akira: "carry_stone" }, expr: { akira: "worried" }, hide: ["grandpa"],
      frame: { kind: "cam", cam: cam([1.35, 1.25, 4.1], [1.35, 0.95, 1.3], 34), cam1: cam([1.35, 1.25, 3.85], [1.35, 0.95, 1.3], 33) },
      overlay: (t, _c, ctx) => <Gold text="STRONGER" x={640} y={96} t={t} at={rel(ctx, t, 5.94)} size={58} white /> },
    { line: 2, atWord: "or", frame: { kind: "cam", cam: cam([0, 2, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <><SoilFingers t={t - rel(ctx, t, 6.45)} /><Gold text="OR THE STONES ARE" x={640} y={150} t={t} at={rel(ctx, t, 6.88)} size={54} /></> },
    { line: 3, act: { akira: "shrug" }, expr: { akira: "flat" }, hide: ["grandpa"],
      frame: { kind: "cam", cam: cam([1.35, 1.25, 3.3], [1.35, 1.1, 1.3], 30) },
      overlay: (t, _c, ctx) => <><NamesHUD t={t} at={rel(ctx, t, 7.65)} /><Gold text="YOU DON'T ASK." x={640} y={620} t={t} at={rel(ctx, t, 7.95)} size={50} white /></> },
  ],
};

const LYRA_NAMES: Scene = {
  id: "a9_lyra_names", set: "cem_ag" as SetId, setProps: { mode: "night", showBench: true, showLily: true, lanternAt: [-1.05, 0.52, 0.8] }, light: [-0.9, 1.2, 1.2],
  wide: cam([0, 1.5, 4.6], [0, 0.9, 0.5], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.0, 0, 1.05], turn: 0.4, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: [0.55, 0, 0.95], turn: -0.35, expr: "flat" },
    { id: "squeak", cast: "SQUEAK_CAKE", at: [0.05, 0.48, 0.95], turn: -1 },
  ],
  beats: [
    { line: 4, act: { lyra: "roof_sit", akira: "lantern_hold" },
      frame: { kind: "cam", cam: cam([-0.1, 1.28, 4.4], [-0.1, 0.95, 0.85], 36), cam1: cam([-0.1, 1.22, 3.8], [-0.1, 0.95, 0.85], 34) },
      overlay: (t, _c, ctx) => <Gold text="EVERY WEEK NOW" x={640} y={150} t={t} at={rel(ctx, t, 9.5)} size={52} white /> },
    { line: 6, act: { lyra: "roof_sit" }, expr: { lyra: "worried" }, hide: ["squeak"],
      frame: { kind: "cam", cam: cam([-1.25, 1.14, 2.75], [0.55, 0.98, 0.95], 32), cam1: cam([-1.2, 1.12, 2.5], [0.55, 0.98, 0.95], 30) },
      overlay: (t, _c, ctx) => <Gold text="TEACH ME THE NAMES." x={640} y={620} t={t} at={rel(ctx, t, 12.6)} size={54} /> },
  ],
};

const SIX_NAMES: Scene = {
  id: "a9_six_names", set: "cem_ag" as SetId, setProps: { mode: "night" }, light: [-0.6, 1.4, 2.2],
  wide: cam([0, 1.5, 5.0], [0, 0.9, 0.5], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.5, 0, 1.15], turn: 0.42, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: [-0.25, 0, 1.0], turn: 0.2, expr: "worried" },
  ],
  beats: [
    { line: 7, act: { akira: [{ do: "lantern_hold" }, { do: "walk", to: [0.15, 0, 1.15], walk: 2.5, at: 0 }], lyra: { do: "walk", to: [1.35, 0, 1.0], walk: 2.5, at: 0.05 } },
      frame: { kind: "cam", cam: cam([-0.9, 1.35, 4.5], [-0.85, 0.95, 1.05], 38), cam1: cam([0.75, 1.35, 4.5], [0.75, 0.95, 1.05], 38) },
      overlay: (t, _c, ctx) => <Gold text="DOWN THE ROWS" x={640} y={115} t={t} at={rel(ctx, t, 15.8)} size={50} white /> },
    // 1. Agnes Mott — seamstress
    { line: 8, frame: { kind: "cam", cam: cam([0, 2, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <NamedStone t={t - rel(ctx, t, 16.45)} name="AGNES MOTT" sub="SEAMSTRESS" motif="needles" /> },
    // 2. Tomas Brell — chapel roof
    { line: 9, frame: { kind: "cam", cam: cam([0, 2, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <><NamedStone t={t - rel(ctx, t, 18.5)} name="TOMAS BRELL" sub="FELL OFF THE CHAPEL ROOF" motif="hammer" />
        <Gold text="THE CHAPEL ROOF" x={640} y={130} t={t} at={rel(ctx, t, 20.48)} size={48} white /></> },
    // 3. Sergeant Kade — three medals
    { line: 10, frame: { kind: "cam", cam: cam([0, 2, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <><NamedStone t={t - rel(ctx, t, 21.9)} name="SERGEANT KADE" sub="BURIED WITH ALL THREE MEDALS" motif="medals" />
        <Gold text="3 MEDALS" x={640} y={130} t={t} at={rel(ctx, t, 23.78)} size={58} /></> },
    // 4. Halvard — the mason who built that roof (quiet comedy beat!)
    { line: 11, act: { akira: "nod", lyra: "think" }, expr: { lyra: "happy", akira: "flat" },
      frame: { kind: "cam", cam: cam([0.55, 1.25, 3.8], [0.55, 1.0, 1.05], 34) },
      overlay: (t, _c, ctx) => <Gold text="HALVARD" x={640} y={155} t={t} at={rel(ctx, t, 24.94)} size={64} sub="THE MASON WHO BUILT THAT ROOF" /> },
    // 5. Ida — nine days old (name on tiny stone ONLY, YouTube-safe, one white lily petal)
    { line: 12, frame: { kind: "cam", cam: cam([0, 2, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <NamedStone t={t - rel(ctx, t, 28.1)} name="IDA" sub="NINE DAYS OLD" motif="tiny" /> },
    // 6. Marta in Row Six
    { line: 14, act: { akira: "point", lyra: "nod" }, expr: { akira: "happy", lyra: "flat" },
      frame: { kind: "cam", cam: cam([0.4, 1.25, 3.7], [0.7, 1.0, 1.05], 34), cam1: cam([0.85, 1.25, 3.5], [1.1, 1.0, 1.05], 33) },
      overlay: (t, _c, ctx) => <Gold text="MARTA — ROW VI" x={640} y={155} t={t} at={rel(ctx, t, 30.36)} size={58} /> },
  ],
};

// Sunday flash-insert: Pip skipping up from Baker's Lane
const PIP_SUNDAY: Scene = {
  id: "a9_pip", set: "cem_ag" as SetId, setProps: { mode: "day", showGate: true }, light: [-8, 16, 12],
  wide: cam([0, 1.3, 8.2], [0, 0.85, 5.2], 38),
  actors: [
    { id: "pip", cast: "PIP", at: [-1.4, 0, 6.2], turn: 0.45, expr: "happy" },
    { id: "akira", cast: "AKIRA14", at: [1.3, 0, 5.8], turn: -0.4, expr: "happy" },
  ],
  beats: [
    { line: 15, act: { pip: { do: "walk", to: [0.45, 0, 5.95], walk: 3.4, at: 0 }, akira: "kneel" },
      frame: { kind: "cam", cam: cam([-0.9, 1.05, 8.6], [-0.9, 0.72, 6.1], 36), cam1: cam([0.65, 1.02, 8.3], [0.65, 0.72, 5.95], 34) },
      overlay: (t, _c, ctx) => <><Gold text="PIP" x={640} y={100} t={t} at={rel(ctx, t, 34.0)} size={74} />
        <Gold text="EVERY SUNDAY FROM BAKER'S LANE" x={640} y={635} t={t} at={rel(ctx, t, 34.3)} size={40} white /></> },
    { line: 16, act: { akira: "kneel", pip: "sparkle" }, expr: { pip: "grin" },
      frame: { kind: "cam", cam: cam([0.7, 0.92, 7.6], [0.45, 0.72, 5.95], 30), cam1: cam([0.65, 0.9, 7.25], [0.45, 0.72, 5.95], 28) },
      overlay: (t, _c, ctx) => <Gold text="HER GRANDMOTHER'S NAME" x={640} y={620} t={t} at={rel(ctx, t, 36.9)} size={46} white /> },
  ],
};

// Lyra learns ten names ("like it's made of glass")
const TEN_NAMES: Scene = {
  id: "a9_ten_names", set: "cem_ag" as SetId, setProps: { mode: "night" }, light: [-0.9, 1.4, 2.2],
  wide: cam([0, 3.6, 5.6], [0, 0.9, 0.6], 40),
  actors: [
    { id: "lyra", cast: "LYRA14", at: [-0.3, 0, 0.8], turn: 0.25, expr: "worried" },
    { id: "akira", cast: "AKIRA14", at: [-1.45, 0, 1.1], turn: 0.4, expr: "flat" },
  ],
  beats: [
    { line: 17, act: { lyra: { do: "walk", to: [0.85, 0, 0.8], walk: 2.3, at: 0 }, akira: [{ do: "lantern_hold" }, { do: "walk", to: [-0.3, 0, 1.1], walk: 2.3, at: 0.1 }] },
      frame: { kind: "cam", cam: cam([0.2, 4.2, 5.2], [0.1, 0.85, 0.9], 40), cam1: cam([0.35, 2.2, 4.0], [0.45, 0.9, 0.85], 36) },
      overlay: (t, _c, ctx) => <Gold text="10 NAMES" x={640} y={160} t={t} at={rel(ctx, t, 39.04)} size={78} sub="IN ONE NIGHT" /> },
    // Rationed CU on Lyra whispering carefully ("like it's made of glass")
    { line: 18, act: { lyra: "heart" }, expr: { lyra: "happy" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.85, 1.18, 2.6], [0.85, 1.15, 0.8], 28), cam1: cam([0.85, 1.18, 2.15], [0.85, 1.15, 0.8], 25) },
      overlay: (t, _c, ctx) => <Gold text="LIKE IT'S MADE OF GLASS" x={640} y={620} t={t} at={rel(ctx, t, 42.9)} size={46} white /> },
  ],
};

// Pattern break 2: Real-world aside — Kutna Hora, Sedlec Ossuary (40,000 bones, chandelier, tourists, no names)
const TOURISTS: Actor[] = [
  { id: "t0", cast: "TOURIST0", at: [-2.4, 0, 2.2], turn: 0.2, expr: "happy" },
  { id: "t1", cast: "TOURIST1", at: [-1.4, 0, 2.5], turn: 0.1, expr: "shock" },
  { id: "t2", cast: "TOURIST2", at: [-0.4, 0, 2.1], turn: 0.0, expr: "grin" },
  { id: "t3", cast: "TOURIST3", at: [0.6, 0, 2.4], turn: -0.1, expr: "happy" },
  { id: "t4", cast: "TOURIST4", at: [1.6, 0, 2.2], turn: -0.2, expr: "yawn" },
  { id: "t5", cast: "TOURIST5", at: [2.5, 0, 2.5], turn: -0.25, expr: "shock" },
];
const KUTNA_HORA: Scene = {
  id: "a9_kutna", set: "ossuary" as SetId, light: [3, 9, 5],
  wide: cam([0, 2.4, 6.2], [0, 2.0, -3.0], 42),
  actors: TOURISTS,
  beats: [
    // Parchment map + pin drop on Kutna Hora, Czechia
    { line: 20, hide: TOURISTS.map((x) => x.id), frame: { kind: "cam", cam: cam([0, 2.5, 6], [0, 2, -2]) },
      overlay: (t, _c, ctx) => <><KutnaMap t={t - rel(ctx, t, 44.38)} />
        <Gold text="IN THE REAL WORLD" x={640} y={135} t={t} at={rel(ctx, t, 44.65)} size={48} white until={rel(ctx, t, 46.8)} />
        <Gold text="KUTNÁ HORA, CZECHIA" x={640} y={620} t={t} at={rel(ctx, t, 47.02)} size={56} /></> },
    // Symmetric creep into the 3D Sedlec Ossuary interior
    { line: 20, atWord: "chapel", hide: TOURISTS.map((x) => x.id),
      frame: { kind: "cam", cam: cam([0, 2.3, 6.5], [0, 2.2, -5.0], 44), cam1: cam([0, 2.1, 2.6], [0, 2.2, -6.5], 42) },
      overlay: (t, _c, ctx) => <Gold text="40,000 PEOPLE" x={640} y={165} t={t} at={rel(ctx, t, 51.18)} size={82} /> },
    // Very-low orbit under the hanging bone chandelier
    { line: 22, hide: TOURISTS.map((x) => x.id),
      frame: { kind: "cam", cam: cam([-2.2, 0.8, 2.2], [0, 3.6, -0.5], 50), cam1: cam([2.2, 0.9, 2.2], [0, 3.6, -0.5], 48) },
      overlay: (t, _c, ctx) => <Gold text="EVERY BONE IN THE HUMAN BODY" x={640} y={620} t={t} at={rel(ctx, t, 54.4)} size={42} white /> },
    // Deadpan contrast: modern tourists snapping photos with flashes
    { line: 23, act: { t0: "phone_snap", t1: "phone_snap", t2: "phone_snap", t3: "phone_snap", t4: "yawn", t5: "phone_snap" },
      frame: { kind: "cam", cam: cam([0, 1.4, 5.8], [0, 1.15, 2.3], 38) },
      overlay: (t, _c, ctx) => <><TouristFlashes t={t - rel(ctx, t, 56.44)} /><Gold text="TOURISTS" x={640} y={145} t={t} at={rel(ctx, t, 56.5)} size={60} white /></> },
    // Pull back on wall of anonymous skulls ("Almost none of those bones come with a name.")
    { line: 23, atWord: "Almost", hide: TOURISTS.map((x) => x.id), frame: { kind: "cam", cam: cam([0, 2, 5], [0, 2, -2]) },
      overlay: (t, _c, ctx) => <><SkullWall t={t - rel(ctx, t, 58.36)} /><Gold text="NO NAME." x={640} y={620} t={t} at={rel(ctx, t, 60.0)} size={72} /></> },
  ],
};

// Age 15: LEITMOTIF #2 — golden-hour chapel roof overlooking orange-lit Hollowmere!
const CHAPEL_ROOF_15: Scene = {
  id: "a9_roof15", set: "cem_ag" as SetId, setProps: { mode: "golden", showRoof: true }, light: [-14, 8, -8],
  wide: cam([0, 6.1, 4.4], [0, 4.9, 0.8], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-0.75, 4.22, 0.9], turn: 0.3, expr: "happy" },
    { id: "lyra", cast: "LYRA14", at: [0.75, 4.22, 0.9], turn: -0.3, expr: "flat" },
  ],
  beats: [
    // Exact locked roof leitmotif frame
    { line: 24, act: { akira: "roof_sit", lyra: "roof_sit" },
      frame: { kind: "cam", cam: cam([0, 6.1, 4.4], [0, 4.9, 0.8], 38) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade />
        <Gold text="AGE 15" x={300} y={150} t={t} at={rel(ctx, t, 60.88)} size={66} />
        <Gold text="GOLDEN HOUR" x={920} y={150} t={t} at={rel(ctx, t, 63.6)} size={54} /></> },
    // POV out over Hollowmere turning warm orange
    { line: 26, hide: ["akira", "lyra"],
      frame: { kind: "cam", cam: cam([0, 5.4, -1.6], [0, 2.2, -26], 44), cam1: cam([0, 5.4, -2.2], [0, 2.0, -26], 42) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="ORANGE" x={640} y={620} t={t} at={rel(ctx, t, 65.5)} size={64} /></> },
    // LYRA: "My father says the dead obey fear."
    { line: 27, act: { lyra: "roof_sit", akira: "roof_sit" }, expr: { lyra: "sad" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.4, 5.2, 2.85], [0.75, 5.12, 0.9], 30), cam1: cam([0.45, 5.2, 2.65], [0.75, 5.12, 0.9], 29) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="THE DEAD OBEY FEAR." x={640} y={620} t={t} at={rel(ctx, t, 67.35)} size={48} white /></> },
    // AKIRA: "Mine just... stay." (clean headroom!)
    { line: 28, act: { akira: "roof_sit", lyra: "roof_sit" }, expr: { akira: "happy" }, hide: ["lyra"],
      frame: { kind: "cam", cam: cam([-0.4, 5.28, 3.05], [-0.75, 5.18, 0.9], 32), cam1: cam([-0.45, 5.26, 2.75], [-0.75, 5.18, 0.9], 30) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="MINE JUST... STAY." x={640} y={625} t={t} at={rel(ctx, t, 70.05)} size={58} /></> },
  ],
};

export const ZERO_A09: Scene[] = [CAKE_HANDOFF, STONES_LIGHT, LYRA_NAMES, SIX_NAMES, PIP_SUNDAY, TEN_NAMES, KUTNA_HORA, CHAPEL_ROOF_15]
  .map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));

export const A09: Cue[] = [
  C("vo", 0, 71.53, 1), C("auto", 0, 71.53, 1),
  // BGM: light rhythmic theme on stones -> gentle emotional strings for names & Pip & glass ->
  // stark dark organ/choir for Kutna Hora aside -> drops near-silent on "with a name" -> warm bloom on Golden Hour roof!
  C("bgm:quirky_spooky_atmosphere", 0, 8.5, 0.72, { from: 4, fin: 0.2, fout: 0.5 }),
  C("bgm:sad_tragic_grief", 8.5, 44.2, 0.78, { from: 12, fin: 0.8, fout: 0.6 }),
  C("bgm:choir_temple_dark_side", 44.3, 59.3, 0.72, { from: 16, fin: 0.5, fout: 0.8 }),
  C("bgm:sad_tragic_grief", 60.6, 71.53, 0.92, { from: 38, fin: 0.8, fout: 1.0 }),
  // SFX matched to visuals
  C("footstep", 1.5, 4.6, 0.18, { fout: 0.3 }),
  C("thud", 5.85, 6.25, 0.35),
  C("bones", 6.5, 7.2, 0.22, { fout: 0.2 }),
  C("footstep", 14.0, 16.4, 0.16, { fout: 0.3 }),
  C("bell", 32.1, 34.5, 0.22, { fout: 0.6 }),
  C("footstep", 38.4, 40.7, 0.16, { fout: 0.3 }),
  C("whoosh", 44.2, 45.1, 0.28),
  C("drip", 49.0, 52.5, 0.16, { fout: 0.4 }),
  C("wind", 60.7, 71.5, 0.14, { fin: 0.5, fout: 0.8 }),
];
