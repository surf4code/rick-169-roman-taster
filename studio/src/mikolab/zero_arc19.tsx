import React from "react";
import { Scene, V3, CAST, CastDef } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { cemY } from "./zero_sets";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_arc13";
import "./zero_arc16";
import "./zero_arc17";

/**
 * ZERO arc 19 (1117.46-1197.06 s; public/zero/a19/timeline.json). Dawn, and after.
 * The moon turns from red to silver -> dawn: Mom, Dad and Grandpa at the end of the last row: "Say our names." "Every day." -> they lie
 * back down, the earth closes over them like a blanket -> Lyra's fifty soldiers kneel to Akira; he shakes his head, walks them back to her
 * and tells her every one of their names -> in front of the whole town Lyra hands Garrick back his ring -> Garrick's 200 hounds trot back
 * up the hill, walk straight past him and sit down around Tobin: "I'm gonna need a lot more crusts." -> Pell, Dace and Sable reset every
 * stone all summer, Dame Odile supervises (she brought a chair); Hollis is not a magistrate any more; Krell sends a new report card, the
 * word at the bottom crossed out -> one year later, the chapel roof, golden hour: Tobin in row four with 200 hounds and one very bossy rat,
 * Pip on the bench with Marta's name in chalk, Lyra beside you reading names, every one right; she kisses you, rests her head on your
 * shoulder: "Will you remember my name?" "Lyra Thorne. Every day."
 */
const I = "#151230";
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
const INS = { kind: "cam" as const, cam: cam([0, 6, 9], [0, 0, 3]) };
if (!CAST.SKEL_SOLDIER_K && CAST.SKEL_KF) CAST.SKEL_SOLDIER_K = CAST.SKEL_KF as CastDef;
// ------------------------------------------------------------------ 2D inserts
/** the moon turns from red to silver */
const MoonTurn: React.FC<{ t: number; a: number }> = ({ t, a }) => { const u = ss((t - a) / 1.6), mix = (r: number[], s: number[]) => `rgb(${r.map((v, i) => Math.round(v + (s[i] - v) * u)).join(",")})`;
  return <g><rect x={-40} y={-40} width={1360} height={800} fill={mix([40, 10, 20], [16, 22, 44])} /><circle cx={640} cy={330} r={400} fill={mix([200, 48, 58], [200, 210, 240])} opacity={0.15} />
    <circle cx={640} cy={330} r={230} fill={mix([216, 52, 62], [232, 238, 255])} /><circle cx={570} cy={290} r={40} fill={mix([168, 40, 48], [200, 208, 228])} opacity={0.6} /><circle cx={720} cy={390} r={28} fill={mix([168, 40, 48], [200, 208, 228])} opacity={0.6} />
    {Array.from({ length: 50 }, (_, i) => <circle key={i} cx={(i * 263) % 1280} cy={(i * 137) % 700 - t * 6} r={2 + (i % 3)} fill="#E8EEFF" opacity={0.5 * u} />)}</g>; };
/** Garrick's ring, handed back */
const Ring: React.FC<{ t: number }> = ({ t }) => { const u = ss(t / 1.4);
  return <g transform={`translate(640 380) scale(${1 + t * 0.05}) translate(-640 -380)`}><rect x={-40} y={-40} width={1360} height={800} fill="#C8B898" />
    <path d={`M ${-40} 520 Q 300 ${460} ${420 + u * 120} 440 L ${420 + u * 120} 600 L -40 640 Z`} fill="#F4E0CC" stroke={I} strokeWidth={7} />
    <path d={`M 1320 500 Q 980 440 ${860 - u * 120} 450 L ${860 - u * 120} 600 L 1320 640 Z`} fill="#F4E0CC" stroke={I} strokeWidth={7} />
    <g transform={`translate(${520 + u * 140} ${400 - Math.sin(u * Math.PI) * 30})`}><circle r={56} fill="none" stroke="#D8AC3C" strokeWidth={18} /><circle cx={0} cy={-62} r={20} fill="#A8202C" stroke={I} strokeWidth={4} /></g></g>; };
/** Odile in her chair, supervising */
const Chair: React.FC<{ t: number }> = ({ t }) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#9AC0E0" /><rect x={-40} y={440} width={1360} height={360} fill="#6A9A4A" />
  {[160, 380, 980, 1160].map((x, i) => <g key={i} transform={`translate(${x} 470)`}><path d="M -40 0 L -40 -90 Q 0 -120 40 -90 L 40 0 Z" fill="#8E9A92" stroke={I} strokeWidth={5} transform={`rotate(${i === 1 ? -6 + Math.min(6, t * 3) : 0})`} /></g>)}
  <g transform="translate(640 520)"><rect x={-90} y={-20} width={180} height={24} fill="#8A5A3A" stroke={I} strokeWidth={6} /><rect x={-90} y={-150} width={24} height={150} fill="#8A5A3A" stroke={I} strokeWidth={6} />
    <path d="M -80 4 L -80 80 M 80 4 L 80 80" stroke="#6A4A2A" strokeWidth={14} />
    <path d="M -70 -20 L -60 -130 Q 0 -150 60 -130 L 70 -20 Z" fill="#5A2A6A" stroke={I} strokeWidth={6} /><circle cx={0} cy={-190} r={52} fill="#F0DCC8" stroke={I} strokeWidth={6} />
    <path d="M -54 -200 Q -50 -270 0 -268 Q 50 -270 54 -200 Q 30 -236 0 -232 Q -30 -236 -54 -200 Z" fill="#E8E4DC" stroke={I} strokeWidth={5} /><path d="M -22 -186 L -8 -190 M 8 -190 L 22 -186" stroke={I} strokeWidth={5} />
    <path d="M -14 -164 L 14 -164" stroke={I} strokeWidth={5} /><path d="M 60 -100 L 130 -150" stroke="#5A2A6A" strokeWidth={26} strokeLinecap="round" /><path d="M 130 -150 L 150 -200" stroke="#3A2A1A" strokeWidth={6} /></g></g>;
/** Krell's report card: the word at the bottom crossed out */
const Card: React.FC<{ t: number; strike: number }> = ({ t, strike }) => { const k = ss((t - strike) / 0.4);
  return <g transform={`translate(640 380) scale(${1 + t * 0.05}) translate(-640 -380)`}><rect x={-40} y={-40} width={1360} height={800} fill="#4A3020" />
    <rect x={340} y={40} width={600} height={680} fill="#F2EAD4" stroke={I} strokeWidth={7} />
    <text x={640} y={120} fontFamily="Georgia, serif" fontSize={44} fill="#2A2020" textAnchor="middle" fontWeight={700}>ACADEMY REPORT</text>
    <text x={400} y={190} fontFamily="Georgia, serif" fontSize={30} fill="#3A3030">Student: Akira Marrow</text>
    {["Necromancy", "History", "Attendance", "Groundskeeping"].map((n, i) => <text key={n} x={400} y={270 + i * 60} fontFamily="Georgia, serif" fontSize={30} fill="#3A3030">{n} ........ {["?", "B", "A", "A+"][i]}</text>)}
    <text x={640} y={600} fontFamily="'Arial Black', Arial, sans-serif" fontSize={110} fill="#A8202C" textAnchor="middle">ZERO</text>
    <path d={`M 440 570 L ${440 + 400 * k} ${570 - 20 * k}`} stroke="#1A1218" strokeWidth={16} strokeLinecap="round" /><path d={`M 450 600 L ${450 + 380 * k} ${600 - 50 * k}`} stroke="#1A1218" strokeWidth={10} strokeLinecap="round" />
    <text x={640} y={680} fontFamily="'Brush Script MT', 'Segoe Script', cursive" fontSize={42} fill="#1A1218" textAnchor="middle" opacity={k}>— Krell</text></g>; };
/** Pip on the bench with Marta's name in chalk */
const Chalk: React.FC<{ t: number }> = ({ t }) => { const n = Math.min(5, Math.floor(t * 3));
  return <g transform={`translate(640 380) scale(${1 + t * 0.03}) translate(-640 -380)`}><rect x={-40} y={-40} width={1360} height={800} fill="#E8B070" /><rect x={-40} y={480} width={1360} height={320} fill="#7A8A4A" />
    <rect x={240} y={150} width={800} height={340} rx={12} fill="#2A3A30" stroke="#6A4A2A" strokeWidth={18} />
    <text x={640} y={370} fontFamily="'Segoe Print', 'Comic Sans MS', cursive" fontSize={130} fill="#F4F4EE" textAnchor="middle">{"MARTA".slice(0, n)}</text>
    <rect x={260} y={520} width={760} height={30} fill="#8A5A3A" stroke={I} strokeWidth={5} /></g>; };
const Gold2: React.FC = () => <rect x={0} y={0} width={1280} height={720} fill="#FFB860" opacity={0.12} style={{ mixBlendMode: "multiply" }} />;
const HUD: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => t < at ? null :
  <text x={60} y={90} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;

// ------------------------------------------------------------------ dawn at the last row
const AKD: V3 = g(1.1, 2.9), MOMD: V3 = g(2.7, 1.5), DADD: V3 = g(3.5, 1.7), GPD: V3 = g(1.9, 1.3);
const SOLD = Array.from({ length: 10 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; return g(-0.9 + c * 0.6, 4.6 + r * 0.7); });
const DAWN: Scene = {
  id: "a19_dawn", set: "cemetery", setProps: { field: false, dusk: true, fresh: true, third: "ALDRICH HALE", gate: true }, wide: cam([1, 4, 10], [2, 1, 1], 44),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: AKD, turn: 0.4, expr: "sad" },
    { id: "mom", cast: "MARA_G", at: MOMD, turn: -0.3, expr: "happy", walk: [MOMD, [MOMD[0], MOMD[1] - 1.9, MOMD[2]], 11.6, 14.6] },
    { id: "dad", cast: "ROWAN_G", at: DADD, turn: -0.3, expr: "happy", walk: [DADD, [DADD[0], DADD[1] - 1.9, DADD[2]], 11.8, 14.8] },
    { id: "gp", cast: "GRANDPA_G", at: GPD, turn: -0.2, expr: "happy", walk: [GPD, [GPD[0], GPD[1] - 1.9, GPD[2]], 12.0, 15.0] },
    { id: "lyra", cast: "LYRA14", at: g(-2.6, 6.2), turn: 0.4, expr: "flat" },
    ...SOLD.map((p, i) => ({ id: "s" + i, cast: "SKEL_SOLDIER", at: p, turn: 0.1 })),
  ],
  beats: [
    { line: 0, frame: INS, overlay: (t, _c, ctx) => <MoonTurn t={t} a={rel(ctx, t, 0.2)} /> },
    // crane down from the sky to the last row, gold
    { line: 1, hide: ["lyra", ...SOLD.map((_, i) => "s" + i)], frame: { kind: "cam", cam: cam([0.5, 6, 9], [2.0, 3, -6], 44), cam1: cam([0.2, 1.7, 6.4], [2.4, 1.3, 1.5], 40) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="DAWN" x={640} y={110} t={t} at={rel(ctx, t, 2.0)} size={60} /><Gold text="MOM. DAD. GRANDPA." x={640} y={640} t={t} at={rel(ctx, t, 4.0)} size={46} white /></> },
    // OTS on Mom
    { line: 3, hide: ["lyra", ...SOLD.map((_, i) => "s" + i)], frame: { kind: "cam", cam: cam([0.6, 1.6, 4.4], [2.7, 1.45, 1.5], 30) }, overlay: (t, _c, ctx) => <><Gold2 /><Gold text="SAY OUR NAMES." x={640} y={640} t={t} at={rel(ctx, t, 7.3)} size={52} /></> },
    // the one true face CU: Akira
    { line: 4, hide: ["lyra", ...SOLD.map((_, i) => "s" + i)], expr: { akira: "happy" }, frame: { kind: "cam", cam: cam([2.2, 1.55, 1.2], [1.1, 1.55, 2.9], 24) }, overlay: (t, _c, ctx) => <><Gold2 /><Gold text="EVERY DAY." x={640} y={640} t={t} at={rel(ctx, t, 9.0)} size={60} /></> },
    // they lie back down: overhead crane up as the earth closes
    { line: 6, hide: ["lyra", ...SOLD.map((_, i) => "s" + i)], expr: { akira: "sad" }, frame: { kind: "cam", cam: cam([2.0, 5, 4.2], [2.4, 0, 1.6], 44), cam1: cam([2.0, 10, 5.0], [2.4, 0, 1.4], 46) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="LIKE A BLANKET" x={640} y={640} t={t} at={rel(ctx, t, 13.6)} size={48} white /></> },
    // Lyra's fifty kneel to him; he shakes his head
    { line: 8, act: Object.fromEntries(SOLD.map((_, i) => ["s" + i, { do: "kneel", at: 0.55 }])) as Record<string, { do: string; at: number }>, hide: ["mom", "dad", "gp"],
      frame: { kind: "cam", cam: cam([0.2, 2.2, 8.6], [0.6, 0.9, 3.8], 40), cam1: cam([0.4, 1.8, 7.6], [0.9, 1.1, 3.2], 38) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="LYRA'S 50 SOLDIERS" x={640} y={110} t={t} at={rel(ctx, t, 15.1)} size={50} /></> },
    { line: 9, act: { akira: "palm_out" }, hide: ["mom", "dad", "gp"], frame: { kind: "cam", cam: cam([0.2, 1.45, 5.4], [1.1, 1.4, 2.9], 30) }, overlay: (t, _c, ctx) => <><Gold2 /><Gold text="you shake your head" x={640} y={640} t={t} at={rel(ctx, t, 18.2)} size={42} white /></> },
    // track: he walks them back to her, one by one, names
    { line: 10, act: { akira: { do: "walk", to: g(-1.9, 5.6), walk: 3.6 } }, hide: ["mom", "dad", "gp"], frame: { kind: "cam", cam: cam([1.6, 1.6, 8.6], [0.4, 1.2, 3.4], 40), cam1: cam([-0.6, 1.6, 9.4], [-2.2, 1.2, 5.8], 40) },
      overlay: (t, _c, ctx) => <><Gold2 /><HUD t={t} at={rel(ctx, t, 19.4)} text="ARMY: 50 - WILLING" /><Gold text="EVERY ONE OF THEIR NAMES" x={640} y={640} t={t} at={rel(ctx, t, 21.0)} size={44} /></> },
  ],
};
// ------------------------------------------------------------------ the town: the ring, the hounds
const HOUNDS = Array.from({ length: 10 }, (_, i) => ({ id: "h" + i, cast: "HOUND", at: [-9 + (i % 5) * 0.8, 0, -12 + Math.floor(i / 5) * 0.9] as V3, turn: 1,
  walk: [[-9 + (i % 5) * 0.8, 0, -12 + Math.floor(i / 5) * 0.9] as V3, [3.4 + Math.cos(i * 0.63) * 1.4, 0, -16.6 + Math.sin(i * 0.63) * 1.2] as V3, 28.9 + i * 0.12, 33.8 + i * 0.12] as [V3, V3, number, number] }));
const TOWN: Scene = {
  id: "a19_town", set: "town", setProps: { time: "day" }, wide: cam([0, 3, -10], [0, 1.6, -20], 44),
  actors: [
    { id: "lyra", cast: "LYRA14", at: [0.2, 0, -17.2], turn: 0.4, expr: "flat" },
    { id: "garrick", cast: "GARRICK14", at: [1.4, 0, -17.6], turn: -0.4, expr: "shock" },
    { id: "akira", cast: "AKIRA20S", at: [-0.9, 0, -16.6], turn: 0.3, expr: "flat" },
    { id: "tobin", cast: "TOBIN14", at: [3.4, 0, -16.6], turn: -0.2, expr: "happy" },
    ...HOUNDS,
  ],
  extras: [{ n: 10, area: [-7, -2.2, -21, -18.6], kind: "zero", face: [0.5, -17], seed: 191 }, { n: 10, area: [4.8, 8, -21, -18.6], kind: "zero", face: [0.5, -17], seed: 192 }],
  beats: [
    { line: 12, act: { lyra: "present" }, frame: { kind: "cam", cam: cam([0.6, 5, -9.6], [0.6, 1, -17.4], 44), cam1: cam([0.6, 2.0, -12.6], [0.7, 1.3, -17.4], 38) },
      overlay: (t, _c, ctx) => <Gold text="IN FRONT OF THE WHOLE TOWN" x={640} y={110} t={t} at={rel(ctx, t, 24.1)} size={46} until={rel(ctx, t, 26.6)} /> },
    { line: 12, at: 0.62, frame: INS, overlay: (t, _c, ctx) => <><Ring t={t - rel(ctx, t, 26.9)} /><Gold text="HIS RING" x={640} y={110} t={t} at={rel(ctx, t, 27.2)} size={54} /></> },
    // low: the hounds rush in past Garrick
    { line: 13, frame: { kind: "cam", cam: cam([1.4, 0.45, -12.8], [-2.0, 0.6, -14.6], 44), cam1: cam([1.6, 0.6, -13.0], [3.0, 0.8, -16.4], 44) },
      overlay: (t, _c, ctx) => <><Gold text="200 HOUNDS" x={640} y={110} t={t} at={rel(ctx, t, 28.9)} size={54} /></> },
    { line: 14, frame: { kind: "cam", cam: cam([1.4, 1.5, -13.4], [1.4, 1.3, -17.6], 32), cam1: cam([2.4, 1.5, -13.2], [3.4, 1.1, -16.6], 34) },
      overlay: (t, _c, ctx) => <><HUD t={t} at={rel(ctx, t, 32.4)} text="GARRICK'S ARMY: 0" /><Gold text="STRAIGHT PAST GARRICK" x={640} y={640} t={t} at={rel(ctx, t, 32.3)} size={46} until={rel(ctx, t, 34.0)} /><Gold text="AROUND TOBIN" x={640} y={640} t={t} at={rel(ctx, t, 34.1)} size={50} /></> },
    { line: 16, frame: { kind: "cam", cam: cam([3.2, 1.25, -13.9], [3.4, 1.15, -16.6], 30) }, overlay: (t, _c, ctx) => <><HUD t={t} at={rel(ctx, t, 35.6)} text="TOBIN'S ARMY: 1 -> 201" /><Gold text="I'M GONNA NEED A LOT MORE CRUSTS." x={640} y={640} t={t} at={rel(ctx, t, 35.6)} size={44} /></> },
  ],
};
// ------------------------------------------------------------------ the summer
const SUMMER: Scene = {
  id: "a19_summer", set: "cemetery", setProps: { field: false, dusk: true, fresh: true, third: "ALDRICH HALE", gate: true }, wide: cam([0, 4, 10], [0, 1, 1], 44),
  actors: [
    { id: "pell", cast: "PELL14", at: g(-4.2, 3.0), turn: 1, walk: [g(-4.2, 3.0), g(2.6, 3.0), 38.4, 44.2] },
    { id: "dace", cast: "DACE14", at: g(-5.0, 3.4), turn: 1, walk: [g(-5.0, 3.4), g(1.8, 3.4), 38.6, 44.3] },
    { id: "sable", cast: "SABLE14", at: g(-5.8, 3.0), turn: 1, walk: [g(-5.8, 3.0), g(1.0, 3.0), 38.8, 44.4] },
    { id: "hollis", cast: "HOLLIS", at: g(0.4, 5.2), turn: 0, expr: "sad" },
  ],
  beats: [
    { line: 17, act: { pell: "carry_stone", dace: "carry_stone", sable: "carry_stone" }, hide: ["hollis"], frame: { kind: "cam", cam: cam([-3.0, 1.4, 7.6], [-3.6, 1.0, 3.2], 40), cam1: cam([2.0, 1.4, 7.6], [2.0, 1.0, 3.2], 40) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="ALL SUMMER" x={640} y={110} t={t} at={rel(ctx, t, 38.6)} size={54} /><Gold text="EVERY STONE THEY EVER KICKED" x={640} y={640} t={t} at={rel(ctx, t, 41.2)} size={44} white /></> },
    { line: 18, frame: INS, overlay: (t, _c, ctx) => <><Chair t={t} /><Gold text="DAME ODILE SUPERVISES" x={640} y={110} t={t} at={rel(ctx, t, 44.3)} size={48} until={rel(ctx, t, 45.8)} /><Gold text="SHE BROUGHT A CHAIR." x={640} y={110} t={t} at={rel(ctx, t, 45.9)} size={50} /></> },
    { line: 20, act: { hollis: "shovel" }, hide: ["pell", "dace", "sable"], frame: { kind: "cam", cam: cam([0.4, 1.6, 9.4], [0.4, 1.3, 5.2], 34) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="NOT A MAGISTRATE ANYMORE" x={640} y={110} t={t} at={rel(ctx, t, 46.9)} size={46} /></> },
    { line: 21, frame: INS, overlay: (t, _c, ctx) => <><Card t={t} strike={rel(ctx, t, 53.4)} /><Gold text="KRELL" x={1125} y={360} t={t} at={rel(ctx, t, 50.6)} size={50} /></> },
  ],
};
// ------------------------------------------------------------------ one year later: the chapel roof, golden hour
const CH: V3 = [-9, 0, 7], CY = cemY(CH[0], CH[2]);
const ROOF: V3 = [CH[0] - 1.3, CY + 4.55, CH[2] - 1.6], ROOF2: V3 = [CH[0] - 1.3, CY + 4.55, CH[2] - 0.85];
const MOON: V3 = [-10, 16, -95];
const LM = (back: number): V3 => [ROOF[0] + (ROOF[0] - MOON[0]) * back, ROOF[1] + 0.5 + (ROOF[1] + 0.5 - MOON[1]) * back, ROOF[2] + (ROOF[2] - MOON[2]) * back];
const ROOFS: Scene = {
  id: "a19_roof", set: "cemetery", setProps: { field: false, dusk: true, fresh: true, third: "ALDRICH HALE", chapelNear: CH, agnes: true, ladder: true }, wide: cam([-9, 4, 20], [-9, 2, 7], 44),
  actors: [
    { id: "akira", cast: "AKIRA20S", at: ROOF, turn: 0.5, expr: "happy" },
    { id: "lyra", cast: "LYRA14", at: ROOF2, turn: 0.5, expr: "happy" },
    { id: "tobin", cast: "TOBIN14", at: g(-4.0, 1.4), turn: 0.3, expr: "happy" },
    { id: "squeak", cast: "SQUEAK", at: g(-3.4, 1.0), turn: -1 },
    ...Array.from({ length: 8 }, (_, i) => ({ id: "rh" + i, cast: "HOUND", at: g(-5.6 + (i % 4) * 0.9, 0.2 + Math.floor(i / 4) * 1.6), turn: i % 2 ? 1 : -1 })),
    { id: "pip", cast: "PIP", at: g(-6.4, 4.4), turn: 0.4, expr: "happy" },
  ],
  beats: [
    { line: 24, act: { akira: "sit", lyra: "sit" }, frame: { kind: "cam", cam: cam([-2, 2.0, 18], [-9, 4, 6], 44), cam1: cam([-4, 7.5, 16], [-9.5, 5.2, 5.5], 40) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="ONE YEAR LATER" x={640} y={110} t={t} at={rel(ctx, t, 54.8)} size={56} until={rel(ctx, t, 56.7)} /><Gold text="THE CHAPEL ROOF" x={640} y={110} t={t} at={rel(ctx, t, 55.9)} size={52} /></> },
    // long-lens POV down to Tobin, the hounds and the bossy rat
    { line: 27, act: { akira: "sit", lyra: "sit", tobin: "laugh" }, frame: { kind: "cam", cam: cam([ROOF[0] + 0.3, ROOF[1] + 1.0, ROOF[2] + 0.4], [-4.4, 0.6, 1.0], 18) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="ROW FOUR" x={640} y={110} t={t} at={rel(ctx, t, 57.9)} size={50} /><Gold text="ONE VERY BOSSY RAT" x={640} y={640} t={t} at={rel(ctx, t, 60.4)} size={46} /></> },
    { line: 28, frame: INS, overlay: (t, _c, ctx) => <><Chalk t={t - rel(ctx, t, 63.0)} /><Gold text="PIP" x={640} y={110} t={t} at={rel(ctx, t, 62.7)} size={54} /></> },
    // the leitmotif frame: the roof against the sky; NAMES SPOKEN
    { line: 29, act: { akira: "sit", lyra: "read" }, frame: { kind: "cam", cam: cam(LM(0.3), [ROOF[0], ROOF[1] + 0.6, ROOF[2] + 0.35], 12) },
      overlay: (t, _c, ctx) => <><Gold2 /><HUD t={t} at={rel(ctx, t, 66.0)} text="NAMES SPOKEN: 4,015" /><Gold text="SHE GETS EVERY ONE RIGHT" x={640} y={640} t={t} at={rel(ctx, t, 69.0)} size={44} /></> },
    { line: 31, act: { akira: "sit", lyra: "whisper" }, frame: { kind: "cam", cam: cam([ROOF[0] + 2.4, ROOF[1] + 0.8, ROOF[2] + 0.4], [ROOF[0], ROOF[1] + 0.75, ROOF[2] + 0.38], 28) }, overlay: () => <Gold2 /> },
    // the final oner: held two-shot, still for the last second
    { line: 33, act: { akira: "sit", lyra: "sit" }, frame: { kind: "cam", cam: cam([ROOF[0] + 2.8, ROOF[1] + 0.9, ROOF[2] + 0.4], [ROOF[0], ROOF[1] + 0.75, ROOF[2] + 0.38], 30), cam1: cam([ROOF[0] + 3.2, ROOF[1] + 1.1, ROOF[2] + 0.4], [ROOF[0], ROOF[1] + 0.8, ROOF[2] + 0.38], 32) },
      overlay: (t, _c, ctx) => <><Gold2 /><Gold text="WILL YOU REMEMBER MY NAME?" x={640} y={640} t={t} at={rel(ctx, t, 73.9)} size={46} until={rel(ctx, t, 75.5)} /><Gold text="LYRA THORNE. EVERY DAY." x={640} y={640} t={t} at={rel(ctx, t, 75.7)} size={50} />
        <rect x={0} y={0} width={1280} height={720} fill="#000000" opacity={ss((t - rel(ctx, t, 78.6)) / 0.9)} /></> },
  ],
};

export const ZERO_A19: Scene[] = [DAWN, TOWN, SUMMER, ROOFS].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
