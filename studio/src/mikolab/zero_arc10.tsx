import React from "react";
import { Scene, Actor, V3, SetId } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { Cue, C } from "./zero_audio";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_acts_ag";
import "./zero_sets_ag";

/**
 * ZERO arc 10 (583.35-647.09 s; dur 63.74 s = 3824 frames; public/zero/a10/timeline.json).
 * Golden-hour chapel roof (LEITMOTIF #2): Squeak drops honey cake in Lyra's hair -> Lyra laughs out loud ->
 * little finger touches Akira's on warm roof tile -> Age 16 night at Stone One: 6 years of chalk & scraping ->
 * broken crown + VAELEN (rationed CU) -> PATTERN BREAK: Autumn Trials arena crane reveal ->
 * Trials list (Akira Marrow at bottom) -> Grandpa deadpan -> Three judges (Hollis/Vane eyeline, Odile + eyepatch gag, Anselm shoes) ->
 * Sable taking bets -> Tobin bets his lunch -> Round 1: Vane vs. Marrow, Begin! -> 200 hounds vs. 1 shovel -> Garrick: "Get him."
 */

// ------------------------------------------------------------------ 2D inserts & overlays
const GoldenRoofGrade: React.FC = () => <g>
  <defs><radialGradient id="gr10" cx="0.08" cy="0.12" r="0.92"><stop offset="0" stopColor="#FFD68A" stopOpacity={0.46} /><stop offset="0.55" stopColor="#F2A448" stopOpacity={0.14} /><stop offset="1" stopColor="#F2A448" stopOpacity={0} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#F2A84C" opacity={0.15} style={{ mixBlendMode: "multiply" }} />
  <rect x={0} y={0} width={1280} height={720} fill="url(#gr10)" style={{ mixBlendMode: "screen" }} />
</g>;

/** Macro on warm roof tiles: Lyra's little finger slides gently until it touches Akira's, then holds completely still */
const PinkyTouch: React.FC<{ t: number }> = ({ t }) => {
  const slide = ss((t - 0.5) / 1.45), push = 1 + t * 0.015;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#9C6446" />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-40} y={i * 155} width={1360} height={145} fill={i % 2 ? "#A86C4C" : "#965E40"} stroke="#5E3A28" strokeWidth={5} />)}
    {/* Warm golden sunlight diagonal */}
    <rect x={-40} y={-40} width={1360} height={800} fill="#FFD28A" opacity={0.18} />
    {/* Akira's hand on the left (resting still) */}
    <g transform="translate(470 400)">
      <path d="M -260 120 L -40 40 C 10 20 55 25 85 52 C 110 74 96 105 64 102 L 10 92 L -200 220 Z" fill="#F6DAC8" stroke="#151230" strokeWidth={7} strokeLinejoin="round" />
      <rect x={60} y={54} width={96} height={36} rx={18} fill="#FFE8D8" stroke="#151230" strokeWidth={7} />
    </g>
    {/* Lyra's hand on the right (slides in smoothly until the little fingers touch, then stops!) */}
    <g transform={`translate(${910 - slide * 185} 400)`}>
      <path d="M 260 120 L 40 40 C -10 20 -55 25 -85 52 C -110 74 -96 105 -64 102 L -10 92 L 200 220 Z" fill="#FFF2EE" stroke="#151230" strokeWidth={7} strokeLinejoin="round" />
      <rect x={-100} y={54} width={96} height={36} rx={18} fill="#FFF6F2" stroke="#151230" strokeWidth={7} />
    </g>
    {slide > 0.95 && <circle cx={626} cy={472} r={22} fill="#FFE8A0" opacity={0.35} />}
  </g>;
};

/** 6 years of chalk and scraping on Stone One: chalk rubs across snow/rain/leaves until broken crown + VAELEN appear */
const ChalkScraping: React.FC<{ t: number }> = ({ t }) => {
  const rev = ss((t - 3.0) / 1.4), rubX = Math.sin(t * 11) * 120 * (1 - ss((t - 4.0) / 0.5));
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#121A34" />
    {/* Weathered stone surface */}
    <rect x={160} y={60} width={960} height={620} rx={16} fill="#6E7686" stroke="#151230" strokeWidth={9} />
    {/* Carved broken crown above the name */}
    <path d="M 520 265 L 540 165 L 595 215 L 640 145 L 685 215 L 740 165 L 760 265 Z" fill="none" stroke="#E8E6DC" strokeWidth={9} strokeLinejoin="round" opacity={0.25 + rev * 0.75} />
    {/* Broken crack through the crown */}
    <path d="M 652 150 L 635 208 L 656 245 L 638 278" fill="none" stroke="#151230" strokeWidth={7} opacity={0.4 + rev * 0.6} />
    {/* Chalk-white VAELEN emerging as chalk is rubbed in */}
    <text x={640} y={445} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={136} fill="#FAF8F0" stroke="#1A1826" strokeWidth={8} paintOrder="stroke" letterSpacing={10} opacity={0.12 + rev * 0.88}>VAELEN</text>
    {/* Chalk stick + hand rubbing across the letters */}
    {t < 4.5 && <g transform={`translate(${640 + rubX} ${410 + Math.cos(t * 14) * 18}) rotate(-28)`}>
      <rect x={-16} y={-55} width={32} height={80} rx={8} fill="#FFFFFF" stroke="#151230" strokeWidth={5} />
      <ellipse cx={26} cy={35} rx={58} ry={46} fill="#F2D6C0" stroke="#151230" strokeWidth={7} />
    </g>}
    {/* Chalk dust motes */}
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={380 + i * 34} cy={360 + ((t * 95 + i * 37) % 240)} r={3 + (i % 3)} fill="#FFFFFF" opacity={0.45} />)}
  </g>;
};

/** Parchment Trials list pinned to a post: GARRICK VANE in gold at top -> tilts down to AKIRA MARROW squeezed at bottom */
const TrialsList: React.FC<{ t: number }> = ({ t }) => {
  const scroll = ss((t - 0.35) / 1.55);
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#765638" />
    <g transform={`translate(0 ${-scroll * 260})`}>
      <rect x={280} y={50} width={720} height={880} rx={10} fill="#F4EAD2" stroke="#151230" strokeWidth={9} />
      <text x={640} y={135} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={44} fill="#2A1E16">AUTUMN TRIALS — ROSTER</text>
      <line x1={350} y1={160} x2={930} y2={160} stroke="#8A6E4E" strokeWidth={5} />
      <text x={365} y={245} fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={44} fill="#B8821A">1. GARRICK VANE</text>
      <text x={365} y={335} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#3A2C22">2. LYRA THORNE</text>
      <text x={365} y={425} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#3A2C22">3. SABLE WICK</text>
      <text x={365} y={515} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#3A2C22">4. PELL HARROW</text>
      <text x={365} y={605} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#3A2C22">5. DACE CORBIN</text>
      <text x={365} y={695} fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#3A2C22">6. TOBIN FENN</text>
      {/* Squeezed at the very bottom in fresh dark ink */}
      <rect x={345} y={755} width={590} height={82} rx={8} fill="#FFE9A8" opacity={0.55 * scroll} />
      <text x={365} y={812} fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={46} fill="#121426">7. AKIRA MARROW</text>
    </g>
  </g>;
};

// ------------------------------------------------------------------ Scenes
const ROOF_LAUGH: Scene = {
  id: "a10_roof", set: "cem_ag" as SetId, setProps: { mode: "golden", showRoof: true }, light: [-14, 8, -8],
  wide: cam([0, 6.1, 4.4], [0, 4.9, 0.8], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-0.75, 4.22, 0.9], turn: 0.3, expr: "happy" },
    { id: "lyra", cast: "LYRA14", at: [0.75, 4.22, 0.9], turn: -0.3, expr: "shock" },
    { id: "squeak", cast: "SQUEAK_CAKE", at: [0.8, 5.39, 0.96], turn: -1 },
  ],
  beats: [
    // Squeak climbs out of her hood and drops honey cake in her hair (perched cleanly on top of her hair!)
    { line: 0, act: { lyra: "roof_sit", akira: "roof_sit" },
      frame: { kind: "cam", cam: cam([0.45, 5.55, 2.95], [0.75, 5.38, 0.9], 34), cam1: cam([0.45, 5.32, 2.95], [0.75, 5.22, 0.9], 34) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="HONEY CAKE IN HER HAIR" x={640} y={635} t={t} at={rel(ctx, t, 2.35)} size={46} white /></> },
    // LEITMOTIF #2 locked frame: Lyra Thorne laughs out loud!
    { line: 1, act: { akira: "roof_sit", lyra: "laugh" }, expr: { lyra: "laugh", akira: "grin" }, hide: ["squeak"],
      frame: { kind: "cam", cam: cam([0, 6.1, 4.4], [0, 4.9, 0.8], 38) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="LYRA LAUGHS." x={640} y={130} t={t} at={rel(ctx, t, 4.5)} size={74} sub="OUT LOUD" /></> },
    // Over-shoulder push on her laughing face (clean headroom!)
    { line: 3, act: { lyra: "laugh", akira: "roof_sit" }, expr: { lyra: "laugh" }, hide: ["squeak"],
      frame: { kind: "cam", cam: cam([-0.55, 5.35, 3.0], [0.75, 5.32, 0.9], 34), cam1: cam([-0.4, 5.35, 2.7], [0.75, 5.32, 0.9], 32) },
      overlay: (t, _c, ctx) => <><GoldenRoofGrade /><Gold text="THE FIRST TIME" x={640} y={635} t={t} at={rel(ctx, t, 6.95)} size={50} white /></> },
    // Macro on the roof tiles: her little finger ends up next to yours
    { line: 4, frame: { kind: "cam", cam: cam([0, 6, 4], [0, 4, 0]) },
      overlay: (t, _c, ctx) => <><PinkyTouch t={t - rel(ctx, t, 8.63)} /><Gold text="NEITHER OF YOU MOVES." x={640} y={145} t={t} at={rel(ctx, t, 11.85)} size={48} white /></> },
  ],
};

// Age 16, night at Stone One: 6 years of chalk and scraping -> VAELEN (rationed CU)
const STONE_ONE: Scene = {
  id: "a10_stone_one", set: "cem_ag" as SetId, setProps: { mode: "night", showStoneOne: true, chalkName: true, lanternAt: [-0.9, 0, -0.5] }, light: [-0.9, 1.0, -0.5],
  wide: cam([0, 4.5, 5.5], [0, 0.9, -1.5], 44),
  actors: [{ id: "akira", cast: "AKIRA14", at: [0.0, 0, -0.45], turn: 0.1, expr: "shock" }],
  beats: [
    // Time-lapse chalk rubbing macro -> VAELEN emerges
    { line: 5, atWord: "sixteen", hide: ["akira"], frame: { kind: "cam", cam: cam([0, 2, 2], [0, 1, -1]) },
      overlay: (t, _c, ctx) => <><ChalkScraping t={t - rel(ctx, t, 12.8)} />
        <Gold text="AGE 16" x={280} y={130} t={t} at={rel(ctx, t, 13.05)} size={62} until={rel(ctx, t, 16.5)} />
        <Gold text="STONE ONE" x={640} y={625} t={t} at={rel(ctx, t, 16.75)} size={62} /></> },
    // Kneeling at Stone One, reading it twice
    { line: 7, act: { akira: "kneel" }, expr: { akira: "worried" },
      frame: { kind: "cam", cam: cam([0.75, 1.15, 1.4], [0, 1.05, -1.75], 34), cam1: cam([0.55, 1.15, 0.95], [0, 1.1, -1.75], 30) } },
    // Pull back to the vast empty cemetery, then RATIONED TRUE CU on "Vaelen"
    { line: 8, act: { akira: "kneel" }, expr: { akira: "flat" },
      frame: { kind: "cam", cam: cam([0.1, 1.15, 2.2], [0, 1.0, -0.45], 34), cam1: cam([0.05, 1.1, 1.35], [0, 1.04, -0.45], 28) },
      overlay: (t, _c, ctx) => <Gold text="VAELEN." x={640} y={635} t={t} at={rel(ctx, t, 21.85)} size={86} /> },
  ],
};

// Pattern break: Autumn Trials Arena by day!
const TRIALS_HOUNDS: Actor[] = Array.from({ length: 10 }, (_, i) => ({
  id: `th${i}`, cast: "HOUND", at: [-8.2 + (i % 4) * 1.15, 0, -1.6 + Math.floor(i / 4) * 1.4], turn: 1,
}));
const TRIALS_ARENA: Scene = {
  id: "a10_trials", set: "trials" as SetId, setProps: { gateOpenAt: 58.35 }, light: [-10, 18, 12],
  wide: cam([0, 7.5, 13.0], [0, 1.0, -1.0], 48),
  actors: [
    // Judges under the north awning (z = -7.2)
    { id: "odile", cast: "ODILE", at: [-1.45, 0.5, -7.2], turn: 0.1, expr: "flat" },
    { id: "hollis", cast: "HOLLIS", at: [0.0, 0.5, -7.2], turn: 0, expr: "flat" },
    { id: "anselm", cast: "ANSELM", at: [1.45, 0.5, -7.2], turn: -0.1, expr: "worried" },
    // VIP boxes (Bertram east, Cassius + Lyra west)
    { id: "bertram", cast: "BERTRAM", at: [6.0, 2.2, -6.1], turn: -0.4, expr: "smug" },
    { id: "cassius", cast: "CASSIUS", at: [-6.5, 2.2, -6.1], turn: 0.35, expr: "angry" },
    { id: "lyra", cast: "LYRA14", at: [-5.6, 2.2, -5.8], turn: 0.35, expr: "flat" },
    // Stands (Grandpa, Sable, Tobin + Squeak)
    { id: "grandpa", cast: "GRANDPA", at: [-4.0, 2.0, 8.8], turn: 0.15, expr: "happy" },
    { id: "sable", cast: "SABLE14", at: [3.2, 2.0, 8.8], turn: -0.25, expr: "smug" },
    { id: "tobin", cast: "TOBIN14", at: [1.6, 2.0, 8.8], turn: -0.1, expr: "happy" },
    { id: "squeak", cast: "SQUEAK", at: [2.15, 2.0, 8.8], turn: -1 },
    // Arena floor combatants (180 rule: Akira screen LEFT at x=-2.2, Garrick screen RIGHT at x=+3.8!)
    { id: "akira", cast: "AKIRA14", at: [-2.2, 0, 0.5], turn: 0.45, expr: "flat" },
    { id: "garrick", cast: "GARRICK14", at: [3.8, 0, 0.5], turn: -0.45, expr: "smug" },
    ...TRIALS_HOUNDS,
  ],
  beats: [
    // Pattern break: high 18mm crane reveal of the roaring autumn Trials Arena
    { line: 9, hide: TRIALS_HOUNDS.map((h) => h.id),
      frame: { kind: "cam", cam: cam([0, 2.4, 9.5], [0, 1.4, -3.5], 44), cam1: cam([0, 9.2, 13.8], [0, 1.0, -2.5], 52) },
      overlay: (t, _c, ctx) => <Gold text="THE TRIALS" x={640} y={165} t={t} at={rel(ctx, t, 26.25)} size={96} sub="EVERY AUTUMN IN HOLLOWMERE" /> },
    // Trials list insert: Akira Marrow squeezed at the bottom
    { line: 10, frame: { kind: "cam", cam: cam([0, 4, 8], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <><TrialsList t={t - rel(ctx, t, 26.85)} /><Gold text="ON THE LIST" x={950} y={150} t={t} at={rel(ctx, t, 28.8)} size={54} /></> },
    // Deadpan Grandpa looking innocently away
    { line: 11, act: { grandpa: "wink" }, expr: { grandpa: "happy" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-3.9, 3.05, 5.4], [-4.0, 3.1, 8.8], 32) },
      overlay: (t, _c, ctx) => <Gold text="GRANDPA WON'T SAY" x={640} y={620} t={t} at={rel(ctx, t, 29.6)} size={48} white /> },
    // Symmetric planar push on the three judges under the striped awning
    { line: 12, act: { odile: "arms_crossed", hollis: "clasp", anselm: "look_shoes" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([0, 1.85, -1.8], [0, 1.65, -7.2], 38), cam1: cam([0, 1.82, -2.7], [0, 1.65, -7.2], 36) },
      overlay: (t, _c, ctx) => <Gold text="THREE JUDGES" x={640} y={150} t={t} at={rel(ctx, t, 31.65)} size={66} /> },
    // Magistrate Hollis -> eyeline match to Councilor Vane (Bertram)
    { line: 13, act: { hollis: "clasp" }, expr: { hollis: "worried" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-0.15, 1.78, -4.4], [0, 1.78, -7.2], 30) },
      overlay: (t, _c, ctx) => <Gold text="MAGISTRATE HOLLIS" x={640} y={96} t={t} at={rel(ctx, t, 34.2)} size={56} /> },
    { line: 13, atWord: "Counselor", act: { bertram: "purse" }, expr: { bertram: "smug" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([3.8, 3.1, -3.2], [6.0, 3.4, -6.1], 32), cam1: cam([4.1, 3.15, -3.6], [6.0, 3.4, -6.1], 30) },
      overlay: (t, _c, ctx) => <><Gold text="COUNSELOR VANE" x={640} y={94} t={t} at={rel(ctx, t, 35.8)} size={58} />
        <Gold text="OWES HIM A LOT OF MONEY" x={640} y={635} t={t} at={rel(ctx, t, 36.15)} size={42} white /></> },
    // Dame Odile Varga (respectful slightly-low push + eyepatch punch-in gag!)
    { line: 14, act: { odile: "arms_crossed" }, expr: { odile: "flat" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-1.45, 1.55, -4.3], [-1.45, 1.78, -7.2], 32), cam1: cam([-1.45, 1.58, -4.75], [-1.45, 1.78, -7.2], 30) },
      overlay: (t, _c, ctx) => <><Gold text="DAME ODILE VARGA" x={640} y={94} t={t} at={rel(ctx, t, 37.8)} size={56} />
        <Gold text="FOUGHT IN THE LAST BREACH" x={640} y={635} t={t} at={rel(ctx, t, 38.6)} size={42} white /></> },
    { line: 14, atWord: "one", act: { odile: "arms_crossed" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-1.45, 1.85, -5.55], [-1.45, 1.85, -7.2], 22) },
      overlay: (t, _c, ctx) => <Gold text="ONE EYE" x={950} y={150} t={t} at={rel(ctx, t, 40.95)} size={66} /> },
    // Brother Anselm looking nervously at his shoes
    { line: 15, act: { anselm: "look_shoes" }, expr: { anselm: "worried" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([1.45, 2.35, -4.2], [1.45, 1.78, -7.2], 34), cam1: cam([1.45, 2.15, -4.3], [1.45, 1.0, -7.2], 34) },
      overlay: (t, _c, ctx) => <><Gold text="BROTHER ANSELM" x={640} y={94} t={t} at={rel(ctx, t, 42.6)} size={56} />
        <Gold text="MOSTLY LOOKS AT HIS SHOES" x={640} y={635} t={t} at={rel(ctx, t, 43.4)} size={42} white /></> },
    // Sable taking bets in the stands + lipsync coin flip
    { line: 16, act: { sable: "coin_flip" }, expr: { sable: "smug" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([4.8, 3.1, 5.2], [3.2, 3.05, 8.8], 34), cam1: cam([3.4, 3.0, 5.8], [3.2, 3.05, 8.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="SABLE — TAKING BETS" x={640} y={150} t={t} at={rel(ctx, t, 47.0)} size={56} /> },
    { line: 17, act: { sable: "coin_flip" }, expr: { sable: "smug" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([3.1, 2.95, 6.2], [3.2, 3.08, 8.8], 28), cam1: cam([3.12, 2.95, 6.0], [3.2, 3.08, 8.8], 27) },
      overlay: (t, _c, ctx) => <Gold text="200 HOUNDS vs A SHOVEL" x={640} y={620} t={t} at={rel(ctx, t, 48.55)} size={50} /> },
    // Deadpan Tobin bets his lunch
    { line: 19, act: { tobin: "hold_lunch" }, expr: { tobin: "happy" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([1.6, 3.0, 6.0], [1.6, 3.0, 8.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="TOBIN BETS HIS LUNCH" x={640} y={150} t={t} at={rel(ctx, t, 52.95)} size={56} /> },
    // Western cross-cut: Round 1 -> Vane -> Marrow -> Begin!
    { line: 20, act: { hollis: "bell_ring" }, hide: ["akira", "garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([0, 1.75, -4.3], [0, 1.78, -7.2], 32) },
      overlay: (t, _c, ctx) => <Gold text="ROUND 1" x={640} y={96} t={t} at={rel(ctx, t, 54.25)} size={80} /> },
    { line: 21, act: { garrick: "proud" }, expr: { garrick: "smug" }, hide: ["akira", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([2.6, 0.75, 3.2], [3.8, 1.15, 0.5], 32), cam1: cam([2.8, 0.78, 2.8], [3.8, 1.15, 0.5], 30) },
      overlay: (t, _c, ctx) => <Gold text="VANE" x={920} y={175} t={t} at={rel(ctx, t, 55.85)} size={86} /> },
    { line: 22, atWord: "Marrow", act: { akira: "shovel" }, expr: { akira: "flat" }, hide: ["garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-1.2, 1.15, 3.1], [-2.2, 1.1, 0.5], 30) },
      overlay: (t, _c, ctx) => <Gold text="MARROW" x={360} y={175} t={t} at={rel(ctx, t, 57.6)} size={86} /> },
    // Gate bars lift ("Begin.")
    { line: 23, shake: [[58.5, 0.45]], hide: ["akira", "garrick"],
      frame: { kind: "cam", cam: cam([-4.5, 0.9, 2.5], [-9.4, 1.5, 0.0], 40), cam1: cam([-5.2, 1.2, 2.2], [-9.4, 1.8, 0.0], 38) },
      overlay: (t, _c, ctx) => <Gold text="BEGIN." x={640} y={165} t={t} at={rel(ctx, t, 58.45)} size={90} /> },
    // Scale crane on 200 hounds
    { line: 24, act: { garrick: "proud" }, expr: { garrick: "smug" },
      frame: { kind: "cam", cam: cam([-2.0, 2.2, 6.2], [-5.2, 0.8, 0.0], 46), cam1: cam([-1.0, 6.2, 9.8], [-4.5, 0.6, 0.0], 50) },
      overlay: (t, _c, ctx) => <Gold text="200 HOUNDS" x={640} y={160} t={t} at={rel(ctx, t, 60.1)} size={92} /> },
    // Deadpan eye-level contrast: Akira alone with a shovel
    { line: 25, act: { akira: "shovel" }, expr: { akira: "flat" }, hide: ["garrick", ...TRIALS_HOUNDS.map((h) => h.id)],
      frame: { kind: "cam", cam: cam([-2.2, 1.15, 5.2], [-2.2, 1.0, 0.5], 36) },
      overlay: (t, _c, ctx) => <Gold text="1 SHOVEL" x={640} y={160} t={t} at={rel(ctx, t, 62.1)} size={86} white /> },
    // Garrick pointing: "Get him."
    { line: 26, act: { garrick: "point" }, expr: { garrick: "smug" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([2.6, 0.85, 2.8], [3.8, 1.15, 0.5], 30) },
      overlay: (t, _c, ctx) => <Gold text="GET HIM." x={640} y={620} t={t} at={rel(ctx, t, 62.9)} size={82} /> },
  ],
};

export const ZERO_A10: Scene[] = [ROOF_LAUGH, STONE_ONE, TRIALS_ARENA]
  .map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));

export const A10: Cue[] = [
  C("vo", 0, 63.74, 1), C("auto", 0, 63.74, 1),
  // BGM: warm roof motif -> single thin cello/choir for Stone One & near silence on VAELEN ->
  // hard festive quirky cut into Autumn Trials -> rising tension drum build for Round 1 -> Get him!
  C("bgm:sad_tragic_grief", 0, 12.8, 0.86, { from: 42, fin: 0.3, fout: 0.6 }),
  C("bgm:choir_temple_dark_side", 12.8, 21.4, 0.65, { from: 22, fin: 0.5, fout: 0.8 }),
  C("bgm:quirky_spooky_atmosphere", 23.8, 54.1, 0.82, { from: 0, fin: 0.15, fout: 0.4 }),
  C("bgm:tension_suspense", 54.1, 63.74, 0.92, { from: 92, fin: 0.15, fout: 0.1 }),
  // SFX matched to visuals
  C("squeak", 0.3, 1.2, 0.32),
  C("laugh", 4.3, 6.2, 0.24, { rate: 1.22, fout: 0.4 }),
  C("wind", 13.0, 23.7, 0.16, { fin: 0.4, fout: 0.2 }),
  C("crowd", 23.8, 54.0, 0.22, { fin: 0.2, fout: 0.5 }),
  C("cheer", 23.9, 26.8, 0.3, { fout: 0.6 }),
  C("bell", 54.2, 55.3, 0.45, { fout: 0.3 }),
  C("chains", 58.35, 60.2, 0.48, { fout: 0.3 }),
  C("hounds", 58.6, 63.74, 0.38, { fin: 0.2 }),
];
