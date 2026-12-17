import React from "react";
import { Scene, Actor, V3 } from "./engine";
import { SetCam } from "./sets";
import { Gold, StoneTitle, rel, cam, ss, backOut, GARRICK_START } from "./zero_scenes";
import { soldierRise } from "./zero_cast";
import { SkelFig } from "./zero_cast";
import "./zero_cast";

/**
 * ZERO arc 2 (59.0-122.25 s of the v8_2 voice; public/zero/a02/timeline.json, times below are relative to the arc start).
 * The crew (Pell / Dace / Sable name cards) -> Tobin falls, Squeak the skeleton rat ("1") -> Lyra, one swing, 50 skeleton soldiers ->
 * Akira's turn: frost on the grip, feet planted, two swings, two silences, the counter reads 0 -> the hall laughs -> Garrick: "Zero!" ->
 * Pell & Dace chant -> title card ZERO. Same arena as the Bone Rite (arc 1): only the children taking the test are on the floor.
 */
void GARRICK_START;
const ALT: V3 = [0, 0, 2.95];                 // where a child stands to swing (in front of the altar)
const QZ = 7.0;                                // the waiting row, south of the soldiers' ground, both sides of the carpet
const Q = { garrick: -1.2, pell: -2.15, dace: -3.1, sable: -4.05, akira: 1.2, tobin: 2.15, lyra: 3.1 } as const;
const q = (k: keyof typeof Q): V3 => [Q[k], 0, QZ];

// Lyra's 50: five rows of ten between the altar and the waiting row; each row climbs out 0.4 s after the one in front, all sink at 35.0
const SOLDIERS: Actor[] = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
  const x = -3.6 + c * 0.8 + (r % 2) * 0.12, z = 4.15 + r * 0.52, at = 29.0 + r * 0.42 + ((c * 7 + r * 3) % 5) * 0.05;
  SOLDIERS.push({ id: `so${r}_${c}`, cast: soldierRise(Math.round(at * 100) / 100, 35.0 + c * 0.03), at: [x, 0, z], turn: x < 0 ? 0.12 : -0.12 });
}
const SOLDIER_IDS = SOLDIERS.map((a) => a.id);

// ------------------------------------------------------------------ inserts (full frame, drawn in the 1280x720 overlay space)
/** the crack in the arena floor: a tiny skull peeks out, then Squeak climbs out onto the tiles */
const CrackRat: React.FC<{ t: number }> = ({ t }) => {
  const up = ss((t - 0.35) / 0.9), walk = ss((t - 1.35) / 0.8) * 90, push = 1 + t * 0.03;
  const o = { t, T: t, turn: 1, seed: 3, stride: 0 } as unknown as Parameters<typeof SkelFig>[0]["o"];
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#CFC9BE" />
    {/* tiles in perspective */}
    {Array.from({ length: 9 }, (_, i) => <path key={"h" + i} d={`M -40 ${300 + i * i * 7 + i * 18} L 1320 ${300 + i * i * 7 + i * 18}`} stroke="#B0A99C" strokeWidth={3 + i * 0.6} />)}
    {Array.from({ length: 15 }, (_, i) => <path key={"v" + i} d={`M ${640 + (i - 7) * 60} 300 L ${640 + (i - 7) * 260} 760`} stroke="#B0A99C" strokeWidth={4} />)}
    <rect x={-40} y={-40} width={1360} height={360} fill="#2a2430" opacity={0.85} />
    <rect x={-40} y={240} width={1360} height={120} fill="url(#craFog)" />
    <defs><linearGradient id="craFog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2430" stopOpacity={0.85} /><stop offset="1" stopColor="#2a2430" stopOpacity={0} /></linearGradient>
      <clipPath id="craClip"><rect x={-40} y={-40} width={1360} height={535} /></clipPath></defs>
    {/* the crack with a cold glow */}
    <path d="M 160 520 L 330 488 L 420 506 L 560 470 L 700 492 L 820 466 L 980 500 L 1140 478" fill="none" stroke="#8FD8FF" strokeWidth={22} opacity={0.25} />
    <path d="M 160 520 L 330 488 L 420 506 L 560 470 L 700 492 L 820 466 L 980 500 L 1140 478" fill="none" stroke="#151230" strokeWidth={9} strokeLinejoin="round" />
    <path d="M 420 506 L 400 560 M 700 492 L 730 560 M 820 466 L 860 420" fill="none" stroke="#151230" strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((i) => { const u = (t * 0.8 + i * 0.2) % 1; return <circle key={i} cx={600 + i * 30 + u * (i - 2) * 30} cy={480 - u * 60} r={4 + u * 10} fill="#D8D0C4" opacity={0.6 * (1 - u) * (t > 0.3 ? 1 : 0)} />; })}
    {/* phase 1: clipped at the crack line (y 495) and rising out of it; phase 2: unclipped, trotting toward the lens */}
    {walk <= 0 ? <g clipPath="url(#craClip)"><g transform={`translate(-384 ${-394.6 + (1 - up) * 150}) scale(1.6)`}><SquiekProxy o={o} /></g></g>
      : <g transform={`translate(${-384 - walk * 0.3} ${-394.6 + walk * 0.55}) scale(${1.6 + walk * 0.004})`}><SquiekProxy o={o} /></g>}
  </g>;
};
// draws Squeak through the cast's draw function (registered in zero_cast) so the insert and the 3D shots match
import { CAST } from "./engine";
const SquiekProxy: React.FC<{ o: Parameters<typeof SkelFig>[0]["o"] }> = ({ o }) => <>{CAST.SQUEAK.draw!(o)}</>;

/** Akira's hands closing on the frost staff: frost crawls over the grip, breath fog, a slow push */
export const FrostGrip: React.FC<{ t: number; melt?: boolean }> = ({ t, melt }) => {
  const g = melt ? 1 : ss((t - 0.2) / 0.5), fr = melt ? 1 - ss((t - 0.3) / 1.6) : ss((t - 0.6) / 2.2), push = 1 + t * 0.035, wet = melt ? ss((t - 0.5) / 1.2) : 0;
  const spikes = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + Math.sin(i * 7.3) * 0.3, d = 40 + ((i * 37) % 60); return { a, d }; });
  return <g transform={`translate(640 380) scale(${push}) translate(-640 -380)`}>
    <defs><radialGradient id="fgBg" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stopColor="#3A4A62" /><stop offset="1" stopColor="#0E1220" /></radialGradient>
      <radialGradient id="fgFrost" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#E8F8FF" stopOpacity={0.9} /><stop offset="1" stopColor="#9AD8FF" stopOpacity={0} /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#fgBg)" />
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={140 + i * 210} cy={150 + (i % 2) * 90} r={70 + (i % 3) * 30} fill="#FFB060" opacity={0.08} />)}
    {/* the staff */}
    <g transform="rotate(-14 640 400)">
      <rect x={120} y={378} width={1040} height={46} rx={23} fill="#F4EEE0" stroke="#151230" strokeWidth={8} />
      {[260, 470, 810, 1020].map((x) => <ellipse key={x} cx={x} cy={401} rx={24} ry={34} fill="#FAF6EA" stroke="#151230" strokeWidth={6} />)}
      <ellipse cx={640} cy={401} rx={260 * fr + 10} ry={110 * fr + 6} fill="url(#fgFrost)" opacity={0.85} />
      {spikes.map(({ a, d }, i) => { const L = d * fr; return <path key={i} d={`M ${640 + Math.cos(a) * 120 * fr} ${401 + Math.sin(a) * 30} l ${Math.cos(a) * L} ${Math.sin(a) * L * 0.6}`} stroke="#E8F8FF" strokeWidth={4} strokeLinecap="round" opacity={0.9} />; })}
      {/* two small hands, knuckles up */}
      {[560, 720].map((x, k) => <g key={x} transform={`translate(${x} ${401 - (1 - g) * 140}) rotate(${k ? 6 : -6})`}>
        <path d="M -70 -20 C -72 -70 72 -70 70 -20 L 64 34 C 30 50 -30 50 -64 34 Z" fill="#FFF0E4" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
        {[-42, -14, 14, 42].map((fx) => <path key={fx} d={`M ${fx} -40 L ${fx} 30`} stroke="#E2C8C0" strokeWidth={6} strokeLinecap="round" />)}
        <path d="M -70 -10 L -110 -60 L -150 -70" fill="none" stroke="#151230" strokeWidth={34} strokeLinecap="round" /><path d="M -70 -10 L -110 -60 L -150 -70" fill="none" stroke="#8E7656" strokeWidth={24} strokeLinecap="round" />
        {fr > 0.3 && [-50, -10, 30].map((fx, j) => <path key={j} d={`M ${fx} -30 l 6 -10 l 6 10`} stroke="#E8F8FF" strokeWidth={3} fill="none" opacity={fr} />)}</g>)}
    </g>
    {/* melting: beads of water on the grip, one drop gathers under the staff and falls */}
    {wet > 0 && <g transform="rotate(-14 640 400)">{[[520, 430], [600, 438], [690, 436], [760, 430], [470, 426], [820, 428]].map(([x, y], i) => <g key={i} opacity={wet}><ellipse cx={x} cy={y + 4} rx={9} ry={11} fill="#BFE6FF" stroke="#151230" strokeWidth={3} /><circle cx={x - 3} cy={y} r={3} fill="#FFFFFF" /></g>)}
      {(() => { const u = Math.max(0, t - 1.5), y = 446 + Math.min(u, 0.5) * 30 + Math.max(0, u - 0.5) ** 2 * 1400; return y < 900 ? <g><path d={`M 640 ${y - 22} Q 652 ${y} 640 ${y + 6} Q 628 ${y} 640 ${y - 22} Z`} fill="#BFE6FF" stroke="#151230" strokeWidth={3} /><circle cx={636} cy={y - 4} r={2.5} fill="#FFFFFF" /></g> : null; })()}</g>}
    {/* breath fog */}
    {[0, 1, 2].map((i) => { const u = ((t + i * 0.9) % 2.7) / 2.7; return <ellipse key={i} cx={980 - u * 160} cy={180 - u * 40} rx={60 + u * 120} ry={30 + u * 50} fill="#E8F0FF" opacity={0.18 * Math.sin(u * Math.PI)} />; })}
    {Array.from({ length: 14 }, (_, i) => { const u = ((t * 0.3 + i / 14) % 1); return <circle key={"s" + i} cx={(i * 97) % 1280} cy={720 - u * 760} r={2 + (i % 3)} fill="#E8F8FF" opacity={0.6} />; })}
  </g>;
};

/** comedic freeze-frame name card: a white flash, the name slammed in big, the jab under it */
const NameCard: React.FC<{ t: number; at: number; name: string; jab: string; x: number }> = ({ t, at, name, jab, x }) => {
  const u = t - at; if (u < 0) return null;
  const fl = Math.max(0, 1 - u / 0.12);
  return <g>{fl > 0 && <rect x={0} y={0} width={1280} height={720} fill="#FFFFFF" opacity={fl * 0.7} />}
    <Gold text={name} x={x} y={150} t={t} at={at} size={86} />
    <Gold text={jab} x={x} y={205} t={t} at={at + 0.25} size={30} white /></g>;
};

/** the title card: hard cut to black, ZERO carved in bone, a slam of dust */
const ZeroCard: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  if (t < at) return null;
  return <g><rect x={-40} y={-40} width={1360} height={800} fill="#0B0910" />
    <defs><radialGradient id="zcG" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#3A2E44" stopOpacity={0.7} /><stop offset="1" stopColor="#0B0910" stopOpacity={0} /></radialGradient></defs>
    <ellipse cx={640} cy={360} rx={520} ry={260} fill="url(#zcG)" />
    <StoneTitle t={t} at={at} text="ZERO" x={640} y={400} size={220} /></g>;
};

// ------------------------------------------------------------------ the scenes
const KIDS: Actor[] = [
  { id: "garrick", cast: "GARRICK10", at: ALT, turn: 0, expr: "smug" },
  { id: "pell", cast: "PELL10", at: q("pell"), turn: 0.3, expr: "grin" }, { id: "dace", cast: "DACE10", at: q("dace"), turn: 0.3, expr: "grin" },
  { id: "sable", cast: "SABLE10", at: q("sable"), turn: 0.35, expr: "smug" },
  { id: "akira10", cast: "AKIRA10", at: q("akira"), turn: -0.3, expr: "worried" }, { id: "tobin", cast: "TOBIN10", at: q("tobin"), turn: -0.3 },
  { id: "lyra", cast: "LYRA10", at: q("lyra"), turn: -0.35, expr: "flat" },
  { id: "osric", cast: "OSRIC", at: [-1.5, 0, 3.35], turn: 0.25, expr: "flat" },
];
const SQ: Actor[] = [{ id: "squeak", cast: "SQUEAK", at: [0.5, 0, 3.4], turn: -1 }, { id: "squeakH", cast: "SQUEAK_HELD", at: [0.05, 0.24, 3.12], turn: 1 }];
const HALLP = { crack: [-20, 1.1], counts: [[-1, 200], [18.95, 1], [29.6, 50], [50.3, 0]] as [number, number][], laugh: [52.4, 63.5] as [number, number],
  staffOff: [[-1, 4.0], [14.2, 16.2], [27.8, 29.6], [37.4, 99]] as [number, number][] };
const WIDE = cam([0, 4.2, 10.8], [0, 1.4, 2], 46);

const CREW: Scene = {
  id: "a2_crew", set: "bonehall", setProps: HALLP, wide: WIDE, actors: [...KIDS, ...SQ],
  beats: [
    // Garrick finishes his line at the altar, then walks back to the row; the camera pans to the whooping crew
    { line: 0, act: { garrick: [{ do: "staffhold" }, { do: "walk", to: q("garrick"), walk: 2.6, at: 0.6 }], pell: "cheer", dace: { do: "cheer", at: 0.15 }, sable: "clap" }, hide: ["squeak", "squeakH"],
      frame: { kind: "cam", cam: cam([-0.6, 1.2, 9.4], [-0.2, 0.9, 3.4], 40), cam1: cam([-1.6, 1.05, 10.2], [-2.9, 0.85, QZ], 40) } },
    { line: 1, act: { pell: "proud" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([-2.0, 0.72, 9.0], [-2.15, 1.0, QZ], 30), cam1: cam([-2.02, 0.7, 8.85], [-2.15, 1.0, QZ], 29) },
      overlay: (t, _c, ctx) => <NameCard t={t} at={rel(ctx, t, 3.22)} name="PELL" jab="tall as a broom" x={880} /> },
    { line: 2, act: { dace: "laugh" }, expr: { dace: "laugh" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([-2.95, 0.85, 8.9], [-3.1, 0.85, QZ], 30), cam1: cam([-2.97, 0.85, 8.78], [-3.1, 0.85, QZ], 29) },
      overlay: (t, _c, ctx) => <NameCard t={t} at={rel(ctx, t, 5.0)} name="DACE" jab="laughs like a goose" x={880} /> },
    { line: 3, act: { sable: "arms_crossed" }, expr: { sable: "smug" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([-3.6, 0.95, 9.0], [-4.05, 0.86, QZ], 30), cam1: cam([-3.75, 0.93, 8.5], [-4.05, 0.88, QZ], 29) },
      overlay: (t, _c, ctx) => <NameCard t={t} at={rel(ctx, t, 7.44)} name="SABLE WICK" jab="never said a nice thing in her life" x={420} /> },
    // Tobin walks up; Akira watches his only friend go; the swing, the fall
    { line: 4, act: { tobin: { do: "walk", to: ALT, walk: 3.2, at: 0.1 } }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([3.6, 1.1, 9.6], [2.15, 0.8, QZ], 38), cam1: cam([3.0, 1.1, 8.0], [1.4, 0.8, 5.4], 38) },
      overlay: (t, _c, ctx) => <Gold text="TOBIN FENN" x={900} y={160} t={t} at={rel(ctx, t, 10.82)} size={64} /> },
    { line: 5, expr: { akira10: "happy" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([2.0, 1.0, 8.7], [0.6, 0.9, 4.8], 40), cam1: cam([1.92, 1.0, 8.45], [0.5, 0.9, 4.6], 39) },
      overlay: (t, _c, ctx) => <><Gold text="your best friend" x={420} y={160} t={t} at={rel(ctx, t, 12.3)} size={50} white until={rel(ctx, t, 13.2)} /><Gold text="your ONLY friend" x={420} y={160} t={t} at={rel(ctx, t, 13.34)} size={50} white /></> },
    { line: 7, act: { tobin: "swing" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([0.5, 1.25, 7.0], [0, 0.75, 2.95], 38), cam1: cam([0.45, 1.2, 6.6], [0, 0.7, 2.95], 37) } },
    { line: 7, atWord: "falls", act: { tobin: "fall" }, expr: { tobin: "shock" }, shake: [[15.9, 0.6]], hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([-1.2, 0.5, 5.2], [0, 0.4, 2.95], 34), cam1: cam([-1.1, 0.48, 5.0], [0, 0.4, 2.95], 34) } },
    // Squeak: out of the crack, on the floor ("1"), then in Tobin's hands
    { line: 8, act: { tobin: "fall" }, hide: ["squeak", "squeakH"], frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <CrackRat t={t - rel(ctx, t, 16.6)} /> },
    { line: 9, act: { tobin: "fall" }, expr: { tobin: "love" }, hide: ["squeakH"], frame: { kind: "cam", cam: cam([1.05, 0.2, 4.25], [0.45, 0.12, 3.4], 30), cam1: cam([0.95, 0.19, 4.05], [0.45, 0.12, 3.4], 29) },
      overlay: (t, _c, ctx) => <Gold text="1" x={900} y={190} t={t} at={rel(ctx, t, 18.86)} size={110} sub="SKELETON RAT" /> },
    { line: 10, act: { tobin: "cradle" }, expr: { tobin: "happy" }, hide: ["squeak"], frame: { kind: "cam", cam: cam([0.3, 0.85, 4.7], [0, 0.72, 2.95], 32), cam1: cam([0.28, 0.84, 4.45], [0, 0.72, 2.95], 31) },
      overlay: (t, _c, ctx) => <Gold text="SQUEAK" x={900} y={170} t={t} at={rel(ctx, t, 21.3)} size={70} /> },
  ],
};
const LYRA_S: Scene = {
  id: "a2_lyra", set: "bonehall", setProps: HALLP, wide: WIDE, actors: [...KIDS.map((a) => a.id === "garrick" ? { ...a, at: q("garrick") } : a.id === "tobin" ? { ...a, at: ALT } : a), ...SOLDIERS],
  beats: [
    { line: 13, act: { lyra: { do: "walk", to: [0.0, 0, 2.95], walk: 2.2, at: -0.15 }, tobin: { do: "walk", to: q("tobin"), walk: 2.8, at: -0.3 } }, expr: { lyra: "flat" }, hide: SOLDIER_IDS,
      frame: { kind: "cam", cam: cam([4.1, 1.0, 8.4], [3.1, 0.85, QZ], 34), cam1: cam([2.9, 1.0, 6.3], [1.6, 0.85, 4.9], 34) },
      overlay: (t, _c, ctx) => <Gold text="LYRA THORNE" x={420} y={160} t={t} at={rel(ctx, t, 25.1)} size={64} /> },
    { line: 14, hide: [...SOLDIER_IDS, "tobin"], frame: { kind: "cam", cam: cam([0.35, 0.95, 5.2], [0, 0.85, 2.95], 32), cam1: cam([0.3, 0.92, 4.7], [0, 0.85, 2.95], 30) } },
    { line: 15, act: { lyra: "swing" }, hide: [...SOLDIER_IDS, "tobin"], frame: { kind: "cam", cam: cam([1.4, 0.9, 5.6], [0, 0.8, 2.95], 36) }, shake: [[28.3, 0.5]] },
    // the 50: rows climb out while the camera cranes up and back to the full parade
    { line: 16, act: { lyra: "staffhold" }, expr: { lyra: "flat" }, hide: ["tobin"], frame: { kind: "cam", cam: cam([0, 1.5, 8.6], [0, 0.9, 4.6], 44), cam1: cam([0, 5.5, 12.8], [0, 0.4, 4.8], 48), cam2: cam([0, 10.5, 16.5], [0, 0, 4.6], 50), mid: 0.45 },
      overlay: (t, _c, ctx) => <Gold text="50" x={640} y={170} t={t} at={rel(ctx, t, 29.4)} size={120} sub="SKELETON SOLDIERS" /> },
    { line: 17, act: { osric: { do: "walk", to: [-1.95, 0, 2.7], walk: 1.0, at: 0.6 } }, expr: { osric: "shock" }, hide: ["tobin", ...SOLDIER_IDS],
      frame: { kind: "cam", cam: cam([-0.4, 1.25, 5.8], [-1.6, 1.15, 3.1], 34), cam1: cam([-0.5, 1.2, 5.5], [-1.75, 1.15, 2.9], 33) },
      overlay: (t, _c, ctx) => <Gold text="THE BONE WARDEN" x={880} y={160} t={t} at={rel(ctx, t, 34.12)} size={56} /> },
  ],
};
const AKIRA_S: Scene = {
  id: "a2_akira", set: "bonehall", setProps: HALLP, wide: WIDE,
  actors: KIDS.map((a) => a.id === "garrick" ? { ...a, at: q("garrick") } : a.id === "lyra" ? { ...a, at: ALT } : a.id === "osric" ? { ...a, at: [-1.95, 0, 2.7] as V3 } : a),
  beats: [
    // pattern break: straight down from the roof, Akira tiny, walking to the altar
    { line: 18, act: { akira10: { do: "walk", to: ALT, walk: 2.0, at: -0.2 }, lyra: { do: "walk", to: q("lyra"), walk: 2.6, at: -0.9 } }, expr: { akira10: "worried" },
      frame: { kind: "cam", cam: cam([0, 13, 8.2], [0, 0, 4.6], 40), cam1: cam([0, 12, 7.2], [0, 0, 4.0], 38) },
      overlay: (t, _c, ctx) => <Gold text="YOUR TURN" x={640} y={170} t={t} at={rel(ctx, t, 36.5)} size={64} /> },
    { line: 19, act: { akira10: "ready" }, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><FrostGrip t={t - rel(ctx, t, 37.4)} />
      <Gold text="FREEZING" x={1000} y={620} t={t} at={rel(ctx, t, 38.6)} size={58} white /></> },
    { line: 21, act: { akira10: "ready" }, expr: { akira10: "flat" }, frame: { kind: "cam", cam: cam([0.2, 0.22, 4.5], [0, 0.08, 2.95], 30), cam1: cam([0.2, 0.92, 4.6], [0, 0.95, 2.95], 32) },
      overlay: (t, _c, ctx) => <Gold text="the way your dad showed you" x={640} y={160} t={t} at={rel(ctx, t, 42.62)} size={44} white /> },
    { line: 22, act: { akira10: "swing" }, expr: { akira10: "angry" }, frame: { kind: "cam", cam: cam([3.3, 0.95, 4.2], [0, 0.8, 2.95], 38) } },
    { line: 23, expr: { akira10: "worried" }, frame: { kind: "cam", cam: cam([3.8, 1.35, 5.0], [0, 0.75, 2.95], 40), cam1: cam([3.85, 1.38, 5.1], [0, 0.75, 2.95], 40) },
      overlay: (t, _c, ctx) => <Gold text="nothing." x={640} y={600} t={t} at={rel(ctx, t, 44.5)} size={48} white /> },
    { line: 24, act: { akira10: "swing" }, expr: { akira10: "angry" }, frame: { kind: "cam", cam: cam([0.45, 0.95, 4.65], [0, 0.88, 2.95], 32) } },
    { line: 25, expr: { akira10: "sad" }, frame: { kind: "cam", cam: cam([0.42, 0.94, 4.55], [0, 0.88, 2.95], 31), cam1: cam([0.4, 0.94, 4.5], [0, 0.88, 2.95], 31) },
      overlay: (t, _c, ctx) => <Gold text="nothing." x={640} y={600} t={t} at={rel(ctx, t, 46.8)} size={48} white /> },
    // the counter over the council box: 0
    { line: 26, expr: { akira10: "sad" }, frame: { kind: "cam", cam: cam([0, 8.3, -1.5], [0, 8.8, -11.7], 30), cam1: cam([0, 8.5, -3.2], [0, 8.8, -11.7], 26) },
      overlay: (t, _c, ctx) => <Gold text="ZERO" x={640} y={640} t={t} at={rel(ctx, t, 50.54)} size={70} /> },
    { line: 28, act: { dace: "laugh", pell: { do: "laugh", at: 0.4 } }, expr: { dace: "laugh" }, frame: { kind: "cam", cam: cam([-3.0, 0.9, 8.8], [-3.1, 0.85, QZ], 32) } },
    // the whole hall laughs: Akira alone at the altar, the camera pulls back and up and leaves him there
    { line: 29, act: { akira10: "look_down", pell: "laugh", dace: "laugh", sable: { do: "laugh", at: 0.3 }, garrick: { do: "laugh", at: 0.1 } }, expr: { akira10: "sad" },
      frame: { kind: "cam", cam: cam([0, 1.25, 5.4], [0, 0.85, 2.95], 34), cam1: cam([0, 9.5, 15.5], [0, 0.4, 3.4], 50) },
      overlay: (t, _c, ctx) => <Gold text="300 PEOPLE" x={640} y={160} t={t} at={rel(ctx, t, 54.56)} size={60} sub="LAUGHING" /> },
    { line: 31, act: { garrick: "point" }, expr: { garrick: "smug" }, frame: { kind: "cam", cam: cam([-0.95, 0.42, 8.6], [-1.2, 1.02, QZ], 34), cam1: cam([-1.0, 0.44, 8.4], [-1.2, 1.02, QZ], 33) } },
    { line: 32, act: { garrick: "point" }, expr: { garrick: "smug" }, frame: { kind: "cam", cam: cam([-1.1, 0.5, 8.45], [-1.2, 1.05, QZ], 31) } },
    { line: 33, act: { pell: "chant", dace: { do: "chant", at: 0.12 } }, frame: { kind: "cam", cam: cam([-2.62, 0.9, 9.4], [-2.62, 0.85, QZ], 36), cam1: cam([-2.62, 0.88, 9.1], [-2.62, 0.85, QZ], 35) },
      overlay: (t, _c, ctx) => <ZeroCard t={t} at={rel(ctx, t, 62.0)} /> },
  ],
};

export const ZERO_A02: Scene[] = [CREW, LYRA_S, AKIRA_S].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
void backOut; void ([] as SetCam[]);
