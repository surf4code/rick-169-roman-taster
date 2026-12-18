import React from "react";
import { Scene, Actor, V3, SetId } from "./engine";
import { Gold, rel, cam, ss, backOut } from "./zero_scenes";
import { Cue, C } from "./zero_audio";
import { houndCharge } from "./zero_cast_ag";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_acts_ag";
import "./zero_sets_ag";

/**
 * ZERO arc 11 (647.09-683.84 s; dur 36.75 s = 2205 frames; public/zero/a11/timeline.json). Closes SEQ 4 THE NAMES.
 * 200 hounds charge -> crowd jumps up (Thorne box stays seated!) -> Tobin covers eyes -> Akira doesn't swing ->
 * pushes cracked shovel into dirt & stands still -> talks to them like graves (0.7s mossy-stone memory flash!) ->
 * "Easy. Easy now. Nobody's hungry today." (rationed CU #2) -> ONE INCH FROM YOUR BOOTS, THEY STOP (SILENCE BEAT!) ->
 * eye glow fades out -> 200 lie down in a crane wave -> one rolls onto its back ->
 * Lyra stands up and claps alone in silence -> FREEZE FRAME 4th-wall subscribe aside (Akira turns to lens, Squeak + Subscribe button) ->
 * "Okay, back to the arena." (Judges foreground handoff to Arc 12).
 */

// ------------------------------------------------------------------ 2D inserts & overlays
/** Macro insert: cracked shovel blade biting into arena sand, pebbles hopping from paw thunder, Akira's hand releasing calmly */
const ShovelPlant: React.FC<{ t: number }> = ({ t }) => {
  const push = ss((t - 0.15) / 0.55), letGo = ss((t - 1.55) / 0.55);
  const vib = (1 - letGo * 0.5) * Math.sin(t * 58) * 2.5;
  return <g transform={`translate(${vib} 0)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#B89E74" />
    <rect x={-40} y={490} width={1360} height={280} fill="#9C825C" stroke="#151230" strokeWidth={6} />
    {/* Shovel handle + dark crack + iron blade plunging into the sand */}
    <g transform={`translate(640 ${20 + push * 95})`}>
      <rect x={-26} y={-120} width={52} height={500} rx={12} fill="#9A6A3E" stroke="#151230" strokeWidth={8} />
      <path d="M -6 110 L 14 148 L -12 184 L 16 226" fill="none" stroke="#1C1018" strokeWidth={8} strokeLinejoin="round" />
      <path d="M -92 365 L 92 365 L 78 520 Q 0 568 -78 520 Z" fill="#8C94A4" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
      {/* Sand puff where blade bites in */}
      {push > 0.7 && [-1, 1].map((sd) => <ellipse key={sd} cx={sd * 96} cy={475} rx={48} ry={22} fill="#D4BE98" opacity={0.75} />)}
      {/* Akira's hand calmly releasing the wooden shaft */}
      <g transform={`translate(${65 + letGo * 95} ${120 + letGo * 30})`}>
        <ellipse cx={0} cy={0} rx={58} ry={46} fill="#F2D6C0" stroke="#151230" strokeWidth={7} />
        {[-22, 0, 22].map((dy, i) => <rect key={i} x={-68} y={dy - 10} width={54} height={18} rx={9} fill="#FFE6D4" stroke="#151230" strokeWidth={5} />)}
      </g>
    </g>
    {/* Pebbles hopping on the arena sand */}
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={220 + i * 165} cy={555 + (i % 2) * 35 - Math.abs(Math.sin(t * 24 + i * 1.4)) * 22} r={7 + (i % 3) * 3} fill="#6E5A42" stroke="#151230" strokeWidth={3} />)}
  </g>;
};

/** 0.7s warm memory match-cut: Akira's calm open palm resting gently on a sunlit mossy gravestone */
const GraveMemory: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#769262" />
    <path d="M 300 740 L 300 180 C 300 60 980 60 980 180 L 980 740 Z" fill="#A4A69E" stroke="#151230" strokeWidth={9} />
    <ellipse cx={450} cy={220} rx={95} ry={45} fill="#5E8248" opacity={0.7} />
    <ellipse cx={820} cy={520} rx={110} ry={50} fill="#5E8248" opacity={0.65} />
    {/* Warm open hand resting on the stone */}
    <g transform={`translate(640 ${410 - t * 12})`}>
      <path d="M -72 170 L -72 10 C -72 -35 -115 -65 -105 -95 C -92 -120 -60 -90 -48 -42 L -48 -165 C -48 -190 -18 -190 -18 -165 L -18 -55 L -10 -195 C -10 -220 20 -220 20 -195 L 20 -55 L 30 -180 C 30 -205 60 -205 60 -180 L 60 -42 L 74 -145 C 74 -170 102 -170 102 -145 L 88 30 C 84 90 66 125 56 170 Z"
        fill="#F6DAC8" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
    </g>
    <rect x={0} y={0} width={1280} height={720} fill="#FFE2A8" opacity={0.22} style={{ mixBlendMode: "screen" }} />
  </g>
);

/** Ground-level ECU: lead skeleton hound skids in a wave of sand and stops ONE INCH from Akira's boots */
const BootsSkid: React.FC<{ t: number }> = ({ t }) => {
  const skid = ss(t / 0.85);
  const hx = 140 + skid * 435;
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#C6AE84" />
    <rect x={-40} y={480} width={1360} height={280} fill="#A88E66" stroke="#151230" strokeWidth={6} />
    {/* Akira's steady dark boots on the right */}
    <g transform="translate(880 420)">
      <rect x={-38} y={-220} width={76} height={235} fill="#2A2630" stroke="#151230" strokeWidth={8} />
      <path d="M -86 68 L 54 68 L 54 14 L -38 14 C -74 18 -96 42 -86 68 Z" fill="#1C1820" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
    </g>
    {/* Skidding hound skull stopping ONE INCH away from the boot toe */}
    <g transform={`translate(${hx} 428)`}>
      <path d="M -120 -65 C -60 -110 45 -105 110 -58 L 205 -25 C 228 -16 228 18 205 26 L 85 40 C 10 46 -80 35 -120 -10 Z" fill="#ECE6D6" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
      <ellipse cx={45} cy={-38} rx={30} ry={24} fill="#241C30" />
      <circle cx={48} cy={-38} r={13} fill="#D46A22" /><circle cx={48} cy={-38} r={28} fill="#D46A22" opacity={0.35} />
      <ellipse cx={190} cy={-6} rx={12} ry={9} fill="#241C30" />
      {/* Sand skid wave */}
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={160 - i * 45 + (1 - skid) * 40} cy={58 + (i % 2) * 14} r={22 + i * 10} fill="#D8C49E" opacity={0.75 * (1 - skid * 0.4)} />)}
    </g>
  </g>;
};

/** Macro into the lead skeleton hound's eye socket: dull ember glow fades completely out to dark stillness */
const EyeGlowOut: React.FC<{ t: number }> = ({ t }) => {
  const push = 1 + t * 0.04;
  const glow = Math.max(0, 1 - ss((t - 0.55) / 1.45));
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#968468" />
    {/* Giant stylized hound skull in profile */}
    <path d="M 120 260 C 260 110 620 110 820 230 L 1160 340 C 1220 365 1220 465 1150 490 L 760 535 C 520 555 240 520 120 390 Z" fill="#EFE9D8" stroke="#151230" strokeWidth={12} strokeLinejoin="round" />
    <path d="M 280 200 C 440 165 620 185 750 240" fill="none" stroke="#FFFFFF" strokeWidth={12} opacity={0.55} strokeLinecap="round" />
    {/* Deep dark eye socket */}
    <ellipse cx={590} cy={325} rx={108} ry={86} fill="#1E1828" stroke="#151230" strokeWidth={10} />
    {/* Ember-orange glow fading smoothly 1 -> 0 */}
    {glow > 0.01 && <g opacity={glow}>
      <circle cx={602} cy={325} r={92} fill="#D46A22" opacity={0.35 * glow} />
      <circle cx={602} cy={325} r={44 * (0.4 + 0.6 * glow)} fill="#E27A2C" />
      <circle cx={602} cy={325} r={18 * glow} fill="#FFE0A4" />
    </g>}
  </g>;
};

/** 4th-wall Freeze Frame desaturation + crisp Subscribe button card beside Squeak */
const FreezeGrade: React.FC = () => <rect x={0} y={0} width={1280} height={720} fill="#1E283C" opacity={0.22} />;
const SubscribeCard: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const u = t - at; if (u < 0) return null;
  const pop = backOut(u / 0.35);
  return <g transform={`translate(830 330) scale(${pop}) translate(-830 -330)`}>
    <rect x={620} y={266} width={430} height={116} rx={22} fill="#CC2428" stroke="#151230" strokeWidth={9} />
    <polygon points="668,300 668,348 708,324" fill="#FFFFFF" />
    <text x={872} y={341} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={44} fill="#FFFFFF" letterSpacing={2}>SUBSCRIBE</text>
  </g>;
};

// ------------------------------------------------------------------ Scene (one unified Trials Arena with strict 180 line!)
// West Hound Gate on screen-left (x < 0), Akira on screen-right (x = 2.0), camera always on the south (+z) side facing north/west!
/** the rest of the 200: a dense pack filling the west half of the floor behind the 8 leaders (same charge / stop / lie-down) */
const R11 = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BACKPACK: Actor[] = Array.from({ length: 96 }, (_, i) => {
  const col = i % 12, row = Math.floor(i / 12);
  let xe = -3.4 - col * 0.55 - R11(i) * 0.3, ze = -4.2 + row * 1.15 + (R11(i + 50) - 0.5) * 0.45;
  const rr = Math.hypot(xe, ze); if (rr > 9.2) { xe *= 9.2 / rr; ze *= 9.2 / rr; }
  const xs = xe - 3.0 - R11(i + 9) * 1.2;
  return { id: "hb" + i, cast: houndCharge(18.0, 22.9 + R11(i + 3) * 0.9), at: [xs, 0, ze], turn: 1, walk: [[xs, 0, ze], [xe, 0, ze], 0.0, 17.3 + R11(i + 7) * 0.9] } as Actor;
});
const PACK: Actor[] = [
  { id: "h0", cast: houndCharge(18.0, 21.85), at: [-8.2, 0, -0.4], turn: 1, walk: [[-8.2, 0, -0.4], [0.4, 0, -0.2], 0.0, 17.5] },
  { id: "h1", cast: houndCharge(18.0, 22.05), at: [-8.8, 0, 0.9], turn: 1, walk: [[-8.8, 0, 0.9], [-0.4, 0, 0.7], 0.0, 17.6] },
  { id: "h2", cast: houndCharge(18.0, 22.2), at: [-9.2, 0, -1.6], turn: 1, walk: [[-9.2, 0, -1.6], [-0.9, 0, -1.3], 0.0, 17.7] },
  { id: "h3", cast: houndCharge(18.0, 22.35), at: [-9.6, 0, 2.0], turn: 1, walk: [[-9.6, 0, 2.0], [-1.7, 0, 1.8], 0.0, 17.8] },
  { id: "h4", cast: houndCharge(18.0, 22.5), at: [-10.0, 0, 0.2], turn: 1, walk: [[-10.0, 0, 0.2], [-2.5, 0, 0.1], 0.0, 17.9] },
  { id: "h5", cast: houndCharge(18.0, 22.65), at: [-10.4, 0, -1.2], turn: 1, walk: [[-10.4, 0, -1.2], [-3.4, 0, -1.1], 0.0, 18.0] },
  { id: "h6", cast: houndCharge(18.0, 22.8), at: [-10.8, 0, 1.4], turn: 1, walk: [[-10.8, 0, 1.4], [-4.3, 0, 1.3], 0.0, 18.0] },
  { id: "h7", cast: houndCharge(18.0, 22.95), at: [-11.2, 0, -2.2], turn: 1, walk: [[-11.2, 0, -2.2], [-5.2, 0, -2.0], 0.0, 18.1] },
  ...BACKPACK,
];
const PACK_IDS = PACK.map((h) => h.id);

const ARENA_CLIMAX: Scene = {
  id: "a11_arena", set: "trials" as SetId,
  setProps: { gateOpenAt: -10, crowdJumpAt: 2.35, shovelPlanted: 7.65, freezeAt: 28.4 },
  light: [-10, 18, 12],
  wide: cam([0, 7.5, 13.0], [0, 1.0, -1.0], 48),
  actors: [
    // Akira screen-right facing left toward the charging pack
    { id: "akira", cast: "AKIRA14", at: [2.0, 0, 0.15], turn: -0.45, expr: "flat" },
    // Garrick far left near the hound gate
    { id: "garrick", cast: "GARRICK14", at: [-7.2, 0, -3.2], turn: 0.4, expr: "smug" },
    // Belly-up hound (appears only for line 13 comedy beat!)
    { id: "belly", cast: "HOUND_BELLY", at: [0.35, 0, 0.65], turn: 1 },
    // Squeak sitting up on the planted shovel (appears for subscribe gag!)
    { id: "squeak_shov", cast: "SQUEAK_SIT", at: [0.45, 1.56, 0.15], turn: 1 },
    // Stands & Noble Boxes
    { id: "tobin", cast: "TOBIN14", at: [1.6, 2.0, 8.8], turn: -0.1, expr: "worried" },
    { id: "squeak_t", cast: "SQUEAK", at: [2.15, 2.0, 8.8], turn: -1 },
    { id: "sable", cast: "SABLE14", at: [3.2, 2.0, 8.8], turn: -0.2, expr: "shock" },
    { id: "cassius", cast: "CASSIUS", at: [-6.5, 2.2, -6.1], turn: 0.35, expr: "angry" },
    { id: "lyra", cast: "LYRA14", at: [-5.6, 2.2, -5.8], turn: 0.35, expr: "flat" },
    // Judges under north awning
    { id: "odile", cast: "ODILE", at: [-1.45, 0.5, -7.2], turn: 0.1, expr: "flat" },
    { id: "hollis", cast: "HOLLIS", at: [0.0, 0.5, -7.2], turn: 0, expr: "shock" },
    { id: "anselm", cast: "ANSELM", at: [1.45, 0.5, -7.2], turn: -0.1, expr: "shock" },
    ...PACK,
  ],
  beats: [
    // 1. 200 hounds charge (low retreating track ahead of the pack, screen left -> right!)
    { line: 0, hide: ["belly", "squeak_shov"], shake: [[0.45, 0.5], [1.2, 0.45]],
      frame: { kind: "cam", cam: cam([-4.5, 0.75, 2.8], [-7.8, 0.75, 0.0], 48), cam1: cam([-1.8, 0.72, 3.2], [-6.2, 0.75, 0.0], 48) },
      overlay: (t, _c, ctx) => <Gold text="200 HOUNDS CHARGE" x={640} y={160} t={t} at={rel(ctx, t, 0.35)} size={76} /> },
    // 2. Crowd jumps to its feet (Thorne noble box stays seated!)
    { line: 1, act: { sable: "cheeks", lyra: "roof_sit", cassius: "roof_sit" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([2.6, 2.2, 4.5], [3.0, 2.9, 8.8], 42), cam1: cam([2.6, 2.8, 4.6], [3.0, 3.3, 8.8], 42) },
      overlay: (t, _c, ctx) => <Gold text="THE CROWD JUMPS" x={640} y={150} t={t} at={rel(ctx, t, 2.6)} size={60} white /> },
    // 3. Tobin covers his eyes (comic lock)
    { line: 2, act: { tobin: "cover_eyes" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([1.6, 3.0, 6.2], [1.6, 3.0, 8.8], 30) },
      overlay: (t, _c, ctx) => <Gold text="TOBIN COVERS HIS EYES" x={640} y={620} t={t} at={rel(ctx, t, 4.5)} size={48} white /> },
    // 4. You don't swing (deadpan side wide: Akira is the only still thing in frame!)
    { line: 3, act: { akira: "shovel" }, expr: { akira: "flat" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([-1.0, 1.35, 7.6], [-0.5, 0.95, 0.2], 42) },
      overlay: (t, _c, ctx) => <Gold text="YOU DON'T SWING." x={640} y={150} t={t} at={rel(ctx, t, 6.05)} size={64} /> },
    // 5. You push the shovel into the dirt and stand still (macro insert)
    { line: 4, shake: [[7.75, 0.35]], hide: ["belly", "squeak_shov"], frame: { kind: "cam", cam: cam([0, 2, 5], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <><ShovelPlant t={t - rel(ctx, t, 6.89)} /><Gold text="STAND STILL." x={640} y={150} t={t} at={rel(ctx, t, 8.95)} size={66} white /></> },
    // 6. And you talk to them the way you talk to the graves (slow calm push, open palm)
    { line: 5, act: { akira: "calm_open" }, expr: { akira: "flat" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([1.1, 1.25, 3.6], [2.0, 1.15, 0.15], 34), cam1: cam([1.3, 1.22, 2.8], [2.0, 1.15, 0.15], 30) },
      overlay: (t, _c, ctx) => <Gold text="THE WAY YOU TALK TO THE GRAVES" x={640} y={620} t={t} at={rel(ctx, t, 10.2)} size={42} white /> },
    // 7. 0.7s memory match-cut: open palm resting on a sunlit mossy gravestone
    { line: 5, atWord: "graves", hide: ["belly", "squeak_shov"], frame: { kind: "cam", cam: cam([0, 2, 4], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <GraveMemory t={t - rel(ctx, t, 11.7)} /> },
    // 8. RATIONED CU #2: dead-still calm lipsync ("Easy. Easy now.")
    { line: 6, act: { akira: "calm_open" }, expr: { akira: "flat" }, hide: ["belly", "squeak_shov", ...PACK_IDS],
      frame: { kind: "cam", cam: cam([1.35, 1.22, 1.95], [2.0, 1.2, 0.15], 26) },
      overlay: (t, _c, ctx) => <Gold text="EASY NOW." x={640} y={620} t={t} at={rel(ctx, t, 13.41)} size={54} white /> },
    // 9. Low OTS over Akira's shoulder as the pack fills the frame ("Nobody's hungry today.")
    { line: 8, act: { akira: "calm_open" }, shake: [[15.0, 0.3]], hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([3.4, 1.12, 1.55], [-2.5, 0.8, 0.0], 46) },
      overlay: (t, _c, ctx) => <Gold text="NOBODY'S HUNGRY TODAY." x={640} y={150} t={t} at={rel(ctx, t, 14.85)} size={50} white /> },
    // 10. One inch from your boots, they STOP. (SILENCE BEAT!)
    { line: 10, hide: ["belly", "squeak_shov"], frame: { kind: "cam", cam: cam([0, 2, 4], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <><BootsSkid t={t - rel(ctx, t, 16.53)} />
        <Gold text="ONE INCH." x={640} y={150} t={t} at={rel(ctx, t, 16.65)} size={66} white until={rel(ctx, t, 18.2)} />
        <Gold text="STOP." x={640} y={160} t={t} at={rel(ctx, t, 18.45)} size={96} /></> },
    // 11. The light in their eye sockets goes out
    { line: 11, hide: ["belly", "squeak_shov"], frame: { kind: "cam", cam: cam([0, 2, 4], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <EyeGlowOut t={t - rel(ctx, t, 19.15)} /> },
    // 12. High crane reveal: all 200 lie down in a calm ripple wave!
    { line: 12, act: { akira: "calm_open", garrick: "chin_up" }, expr: { garrick: "shock" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([0.8, 2.2, 5.2], [-1.0, 0.7, 0.0], 44), cam1: cam([-0.8, 8.8, 12.2], [-1.8, 0.5, 0.0], 50) },
      overlay: (t, _c, ctx) => <Gold text="ALL 200 LIE DOWN" x={640} y={160} t={t} at={rel(ctx, t, 22.15)} size={78} /> },
    // 13. Deadpan comedy lock: one rolls onto its back! (clean headroom on Akira!)
    { line: 13, expr: { akira: "happy" }, hide: ["squeak_shov", "h0", "h1"],
      frame: { kind: "cam", cam: cam([0.9, 0.85, 4.15], [0.75, 0.72, 0.5], 36) },
      overlay: (t, _c, ctx) => <Gold text="ONTO ITS BACK." x={640} y={115} t={t} at={rel(ctx, t, 24.1)} size={58} white /> },
    // 14. Silence: one person stands up and claps (Thorne box — Cassius stays seated!)
    { line: 14, act: { lyra: "slow_clap", cassius: "roof_sit" }, expr: { lyra: "happy", cassius: "angry" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([-3.2, 2.5, -1.6], [-5.8, 3.25, -5.9], 36), cam1: cam([-3.6, 2.65, -2.5], [-5.7, 3.28, -5.8], 34) },
      overlay: (t, _c, ctx) => <Gold text="ONE PERSON STANDS UP" x={640} y={620} t={t} at={rel(ctx, t, 25.75)} size={50} white /> },
    // 15. Punch-in MCU on "Lyra."
    { line: 15, act: { lyra: "slow_clap", cassius: "roof_sit" }, expr: { lyra: "happy" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([-4.5, 3.15, -3.5], [-5.6, 3.32, -5.8], 26) },
      overlay: (t, _c, ctx) => <Gold text="LYRA." x={640} y={160} t={t} at={rel(ctx, t, 27.81)} size={90} /> },
    // 16. 4th-wall FREEZE FRAME: orbit around Akira as he turns straight into the lens!
    { line: 16, act: { akira: "turn_lens", lyra: "slow_clap" }, expr: { akira: "happy" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([0.2, 1.35, 3.6], [2.0, 1.15, 0.15], 36), cam1: cam([2.6, 1.25, 2.4], [2.0, 1.15, 0.15], 32) },
      overlay: (t, _c, ctx) => <><FreezeGrade />
        <Gold text="QUICK THING." x={640} y={145} t={t} at={rel(ctx, t, 28.4)} size={56} white until={rel(ctx, t, 29.3)} />
        <Gold text="EVER CALLED YOU A ZERO?" x={640} y={620} t={t} at={rel(ctx, t, 29.7)} size={54} /></> },
    // 17. Squeak sitting up on the planted shovel handle + Subscribe button pop!
    { line: 17, atWord: "subscribe", hide: ["belly", "akira"],
      frame: { kind: "cam", cam: cam([0.8, 1.5, 2.8], [0.55, 1.4, 0.15], 30) },
      overlay: (t, _c, ctx) => <><FreezeGrade /><SubscribeCard t={t} at={rel(ctx, t, 31.55)} />
        <Gold text="REMEMBER THIS CHANNEL" x={640} y={625} t={t} at={rel(ctx, t, 33.4)} size={46} white /></> },
    // 18. "Okay, back to the arena." — snap back to full colour behind the Judges' table (handoff to Arc 12!)
    { line: 19, act: { lyra: "slow_clap", hollis: "clasp", odile: "arms_crossed", anselm: "look_shoes" }, hide: ["belly", "squeak_shov"],
      frame: { kind: "cam", cam: cam([0.6, 2.2, -9.2], [0.0, 1.0, 0.2], 42), cam1: cam([0.0, 2.1, -8.8], [0.0, 1.0, 0.2], 40) },
      overlay: (t, _c, ctx) => <Gold text="BACK TO THE ARENA." x={640} y={150} t={t} at={rel(ctx, t, 35.23)} size={54} white /> },
  ],
};

export const ZERO_A11: Scene[] = [ARENA_CLIMAX]
  .map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));

export const A11: Cue[] = [
  C("vo", 0, 36.75, 1), C("auto", 0, 36.75, 1),
  // BGM: charge tension -> warm names motif on "talk to them like graves" ->
  // HARD CUT TO SILENCE on "stop" (18.4..27.7s)! -> warm bloom on "Lyra." -> quirky pizzicato under subscribe aside -> tension back to arena
  C("bgm:tension_suspense", 0, 9.7, 0.92, { from: 102, fin: 0.08, fout: 0.4 }),
  C("bgm:sad_tragic_grief", 9.8, 18.4, 0.78, { from: 34, fin: 0.6, fout: 0.06 }),
  // Scripted SILENCE BEAT: 18.45s to 27.75s (no music at all!)
  C("bgm:sad_tragic_grief", 27.75, 28.45, 0.85, { from: 46, fin: 0.12, fout: 0.06 }),
  C("bgm:quirky_spooky_atmosphere", 28.5, 34.7, 0.75, { from: 6, fin: 0.1, fout: 0.25 }),
  C("bgm:tension_suspense", 34.8, 36.75, 0.82, { from: 112, fin: 0.15, fout: 0.2 }),
  // SFX matched to visuals
  C("hounds", 0.0, 18.3, 0.42, { fout: 0.12 }),
  C("crowd", 2.2, 6.2, 0.28, { fin: 0.2, fout: 0.6 }),
  C("thud", 7.65, 8.2, 0.45),
  C("bones", 21.8, 23.6, 0.34, { fin: 0.2, fout: 0.4 }),
  // Single echoing claps in silence for Lyra
  C("thud", 26.8, 27.05, 0.26, { rate: 1.8 }), C("thud", 27.45, 27.7, 0.26, { rate: 1.8 }),
  C("squeak", 31.4, 32.3, 0.36),
  C("whoosh", 34.7, 35.4, 0.34),
];
