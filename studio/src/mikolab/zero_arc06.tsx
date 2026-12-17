import React from "react";
import { Scene, V3 } from "./engine";
import { Gold, rel, cam, ss, Odometer } from "./zero_scenes";
import { cemY, AGNES } from "./zero_sets";
import "./zero_cast";

/**
 * ZERO arc 6 (312.68-351.87 s; public/zero/a06/timeline.json). End of SEQ 2 THE LANTERN.
 * "...has to remember them" -> fact beat: ancient Egypt, a name is part of the soul, to erase someone you chisel the name off -> match cut to
 * Stone One's worn face -> "you said it": Akira kneels at grave 1, row one, scrapes the moss with his thumbnail: AGNES MOTT, SEAMSTRESS, he says
 * it (NAMES SPOKEN: 1) -> that night Osric nails a notice to the chapel door: the breach was only the first sign, in ten years the Red Moon will
 * rise (the moon stays SILVER: no crimson before 13:30) -> Akira climbs onto the chapel roof alone and counts the graves: 1000, then again.
 */
const g = (x: number, z: number, dy = 0): V3 => [x, cemY(x, z) + dy, z];
const INK = "#151230";
// ------------------------------------------------------------------ 2D inserts
/** torch-lit sandstone tomb wall: carved figures + oval name cartouches; strikes chip one blank, `row` slides past a wall of blank ones */
const Egypt: React.FC<{ t: number; strikes?: number[]; blankAll?: boolean; pan?: number }> = ({ t, strikes = [], blankAll, pan = 0 }) => {
  const hit = strikes.filter((s) => t > s).length, last = strikes.filter((s) => t > s).pop() ?? -9, flash = Math.exp(-(t - last) * 10);
  const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
  const glyph = (i: number) => ["M 0 -30 L 0 30 M -14 -10 L 14 -10", "M -16 -20 Q 0 -40 16 -20 Q 0 0 -16 -20 M 0 0 L 0 30", "M -18 20 L 18 20 L 0 -24 Z", "M -16 -20 L 16 -20 M -16 0 L 16 0 M -16 20 L 16 20", "M 0 -28 A 14 14 0 1 1 -0.1 -28 M 0 0 L 0 30"][i % 5];
  return <g transform={`translate(${-pan} 0)`}>
    <defs><radialGradient id="egT" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFC870" stopOpacity={0.55 * fl} /><stop offset="1" stopColor="#FF9A40" stopOpacity={0} /></radialGradient></defs>
    <rect x={-60} y={-40} width={2600} height={800} fill="#C89A62" />
    {Array.from({ length: 14 }, (_, r) => <path key={"c" + r} d={`M -60 ${r * 56} L 2600 ${r * 56}`} stroke="#A87A48" strokeWidth={3} opacity={0.6} />)}
    {/* carved figures in profile between the cartouches */}
    {Array.from({ length: 7 }, (_, i) => <g key={"f" + i} transform={`translate(${60 + i * 360} 380)`} stroke="#6A4626" strokeWidth={6} fill="#B88452" strokeLinejoin="round">
      <circle cx={0} cy={-150} r={30} /><path d="M -24 -118 L 24 -118 L 30 20 L -30 20 Z" /><path d="M -26 20 L -34 150 M 26 20 L 34 150" fill="none" /><path d="M 24 -100 L 80 -60 M -24 -100 L -60 -40" fill="none" /></g>)}
    {Array.from({ length: 6 }, (_, i) => { const cx = 240 + i * 360, isHero = i === 1, blank = blankAll ? true : isHero ? hit >= 2 : i > 1;
      return <g key={"k" + i} transform={`translate(${cx} 330)`}>
        <ellipse cx={0} cy={0} rx={70} ry={150} fill="#D8AA70" stroke="#6A4626" strokeWidth={9} />
        {blank ? <g>{[0, 1, 2, 3, 4].map((j) => <path key={j} d={`M ${-40 + j * 18} ${-110 + j * 40} l ${30 - j * 4} ${22} l -18 14`} stroke="#8A5E34" strokeWidth={5} fill="none" />)}
          <ellipse cx={0} cy={0} rx={56} ry={134} fill="#B8875A" opacity={0.55} /></g>
          : [0, 1, 2].map((j) => <path key={j} d={glyph(i + j)} transform={`translate(0 ${-80 + j * 80})`} stroke="#5A3A1E" strokeWidth={7} fill="none" strokeLinecap="round" />)}
        {isHero && hit === 1 && <path d="M -20 -60 l 18 30 l -10 24 l 22 30" stroke="#5A3A1E" strokeWidth={5} fill="none" />}
      </g>; })}
    {/* two wall torches */}
    {[60, 1180].map((x) => <g key={"t" + x}><circle cx={x + pan * 0} cy={250} r={260} fill="url(#egT)" /><rect x={x - 10} y={260} width={20} height={90} fill="#4A2E1A" stroke={INK} strokeWidth={4} />
      <path d={`M ${x} ${190 - 18 * fl} Q ${x + 22} 230 ${x} 262 Q ${x - 22} 230 ${x} ${190 - 18 * fl} Z`} fill="#FFB040" stroke="#E06A20" strokeWidth={4} /></g>)}
    {/* chisel + mallet: rise, strike (flash + chips) */}
    {strikes.length > 0 && (() => { const u = t - (strikes.find((s) => s > t - 0.35) ?? strikes[strikes.length - 1]), up = u < 0 ? Math.min(1, (t - strikes[0] + 0.6) / 0.6) : 1 - Math.min(1, u / 0.08);
      return <g transform={`translate(${600 - 30} ${270 - 40 * up}) rotate(-28)`}>
        <rect x={-8} y={-10} width={16} height={130} fill="#9AA0A8" stroke={INK} strokeWidth={4} /><rect x={-14} y={100} width={28} height={70} fill="#E8DCC8" stroke={INK} strokeWidth={4} />
        <g transform={`translate(0 ${200 + 60 * up})`}><rect x={-40} y={0} width={80} height={44} rx={8} fill="#6A4626" stroke={INK} strokeWidth={4} /><rect x={-7} y={44} width={14} height={110} fill="#8A6040" stroke={INK} strokeWidth={4} /></g></g>; })()}
    {flash > 0.05 && Array.from({ length: 10 }, (_, i) => <circle key={"ch" + i} cx={600 + Math.cos(i) * 140 * (1 - flash)} cy={260 + Math.sin(i * 1.7) * 90 * (1 - flash) + 120 * (1 - flash) * (1 - flash)} r={5 + (i % 3) * 3} fill="#E8C890" stroke={INK} strokeWidth={2} opacity={flash} />)}
    <rect x={-60} y={-40} width={2600} height={800} fill="#FFFFFF" opacity={flash * 0.18} />
  </g>;
};
/** Stone One macro: the worn-smooth face (from arc 5), match-cut target */
const Worn: React.FC<{ t: number }> = ({ t }) => <g transform={`translate(640 360) scale(${1 + t * 0.03}) translate(-640 -360)`}>
  <rect x={-40} y={-40} width={1360} height={800} fill="#A8A49A" />
  {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 211) % 1300} cy={(i * 97) % 760} r={4 + (i % 5) * 3} fill="#8E8A80" opacity={0.5} />)}
  <ellipse cx={640} cy={330} rx={70} ry={150} fill="none" stroke="#8E8A80" strokeWidth={8} opacity={0.6} />
  <rect x={-40} y={-40} width={1360} height={800} fill="#2A1408" opacity={0.12} />
</g>;
/** thumbnail scraping moss off the letters of grave 1 */
const Scrape: React.FC<{ t: number; at: number; dur: number }> = ({ t, at, dur }) => {
  const w = Math.max(0, Math.min(1, (t - at) / dur)), tx = 280 + w * 760, push = 1 + t * 0.02;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <defs><clipPath id="scrC"><rect x={tx} y={0} width={1400} height={800} /></clipPath>
      <radialGradient id="scrV" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#1A1008" stopOpacity={0.55} /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="#8E968A" />
    {Array.from({ length: 26 }, (_, i) => <circle key={"p" + i} cx={(i * 211) % 1300} cy={(i * 97) % 760} r={4 + (i % 5) * 3} fill="#6E766A" opacity={0.5} />)}
    <text x={640} y={330} fontFamily="Georgia, serif" fontSize={150} fill="#3E4438" textAnchor="middle" letterSpacing={14}>AGNES MOTT</text>
    <text x={640} y={470} fontFamily="Georgia, serif" fontSize={74} fill="#4A5044" textAnchor="middle" letterSpacing={10}>SEAMSTRESS</text>
    <g transform="translate(640 540)"><path d="M -90 0 L 90 0" stroke="#3E4438" strokeWidth={7} /><ellipse cx={-80} cy={0} rx={12} ry={6} fill="none" stroke="#3E4438" strokeWidth={5} /></g>
    <g clipPath="url(#scrC)">{Array.from({ length: 34 }, (_, i) => <ellipse key={"m" + i} cx={200 + (i * 53) % 900} cy={230 + ((i * 67) % 340)} rx={70 + (i % 4) * 22} ry={46 + (i % 3) * 16} fill={i % 2 ? "#4E6A34" : "#5E7A3E"} stroke="#2E4220" strokeWidth={3} />)}</g>
    {w > 0 && w < 1 && <g transform={`translate(${tx} 390) rotate(-12)`}>{/* the thumb */}
      <path d="M -40 40 Q -60 -40 -10 -70 Q 40 -80 50 -20 L 70 160 L -30 160 Z" fill="#E8C8A0" stroke={INK} strokeWidth={6} />
      <path d="M -20 -50 Q 10 -66 34 -40 Q 20 -20 -14 -24 Z" fill="#F4E4D0" stroke={INK} strokeWidth={4} />
      {[0, 1, 2].map((i) => <circle key={i} cx={-30 - i * 22} cy={-30 + i * 26} r={7} fill="#4E6A34" opacity={0.8} />)}</g>}
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#scrV)" />
  </g>;
};
/** the notice on the chapel door: hammer blows, then the words */
const Notice: React.FC<{ t: number; blows: number[]; words?: number; moon?: number }> = ({ t, blows, words = 99, moon = 99 }) => {
  const last = blows.filter((b) => t > b).pop() ?? -9, k = Math.exp(-(t - last) * 14), push = 1 + t * 0.025;
  const nails = blows.filter((b) => t > b).length;
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360) translate(${k * 4 * Math.sin(t * 90)} 0)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#3A2818" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-40 + i * 160} y={-40} width={156} height={800} fill={i % 2 ? "#4A3220" : "#44301E"} stroke="#24160C" strokeWidth={5} />)}
    <g transform="translate(640 360) rotate(-2)">
      <path d="M -300 -250 L 300 -256 L 296 250 L -304 256 Z" fill="#E8DCC0" stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-150} r={58} fill="none" stroke="#1A1820" strokeWidth={9} /><circle cx={0} cy={-150} r={42} fill="#1A1820" opacity={0.85} />
      {t > words && <text x={0} y={-30} fontFamily="Georgia, serif" fontSize={40} fill="#1A1820" textAnchor="middle" fontWeight={700} opacity={ss((t - words) / 0.3)}>THE BREACH WAS ONLY</text>}
      {t > words + 0.6 && <text x={0} y={22} fontFamily="Georgia, serif" fontSize={40} fill="#1A1820" textAnchor="middle" fontWeight={700} opacity={ss((t - words - 0.6) / 0.3)}>THE FIRST SIGN.</text>}
      {t > moon && <text x={0} y={140} fontFamily="Georgia, serif" fontSize={58} fill="#1A1820" textAnchor="middle" fontWeight={700} letterSpacing={6} opacity={ss((t - moon) / 0.3)}>TEN YEARS</text>}
      {[[-270, -226], [270, -230]].slice(0, Math.max(1, nails)).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill="#6A6E78" stroke={INK} strokeWidth={4} />)}
    </g>
    {/* the hammer swinging in from the right */}
    {blows.length > 0 && t < blows[blows.length - 1] + 0.5 && (() => { const nb = blows.find((b) => b > t - 0.12) ?? blows[blows.length - 1], d = nb - t, a = d > 0 ? Math.min(1, d / 0.3) * 40 : Math.min(1, -d / 0.25) * 30;
      return <g transform={`translate(940 140) rotate(${a})`}><rect x={-10} y={0} width={20} height={240} fill="#7A5A3A" stroke={INK} strokeWidth={5} /><rect x={-60} y={-30} width={100} height={46} rx={6} fill="#5A5E68" stroke={INK} strokeWidth={5} /></g>; })()}
  </g>;
};
const HUD: React.FC<{ t: number; at: number; text: string; x?: number; y?: number; anchor?: "start" | "middle" }> = ({ t, at, text, x = 60, y = 90, anchor = "start" }) => t < at ? null :
  <text x={x} y={y} fontFamily="'Arial Black', Arial, sans-serif" fontSize={34} fill="#F2EEE4" textAnchor={anchor} letterSpacing={4} opacity={ss((t - at) / 0.25)} style={{ paintOrder: "stroke" }} stroke="#151230" strokeWidth={6}>{text}</text>;
const Dusk: React.FC<{ o?: number }> = ({ o = 1 }) => <g opacity={o}>
  <defs><radialGradient id="d6Vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#2A1408" stopOpacity={0} /><stop offset="1" stopColor="#2A1408" stopOpacity={0.45} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#FFB868" opacity={0.14} style={{ mixBlendMode: "multiply" }} /><rect x={0} y={0} width={1280} height={720} fill="url(#d6Vig)" /></g>;
const Night: React.FC = () => <g>
  <defs><radialGradient id="n6Vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#05081A" stopOpacity={0} /><stop offset="1" stopColor="#05081A" stopOpacity={0.55} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="#4A5A9A" opacity={0.18} style={{ mixBlendMode: "multiply" }} /><rect x={0} y={0} width={1280} height={720} fill="url(#n6Vig)" /></g>;

// ------------------------------------------------------------------ dusk: Grandpa's last words, Egypt, the first grave
const CH: V3 = [-9, 0, 7];
const DUSK = { field: false, dusk: true, fresh: true, blank: true, chapelNear: CH, agnes: true };
const AK: V3 = g(AGNES[0] - 0.75, AGNES[2] + 0.25);
const DAY: Scene = {
  id: "a6_dusk", set: "cemetery", setProps: DUSK, wide: cam([0, 8, 22], [0, 0, 0], 50),
  actors: [
    { id: "grandpa", cast: "GRANDPA", at: g(-1.15, 1.9), turn: 0.3, expr: "flat" },
    { id: "akira10", cast: "AKIRA10", at: g(0.6, 4.2), turn: 0.3, expr: "flat", walk: [g(0.6, 4.2), AK, 12.9, 14.9] },
  ],
  beats: [
    { line: 0, act: { grandpa: "lantern_up" }, frame: { kind: "cam", cam: cam([-0.95, 1.3, 3.35], [-1.15, 1.37, 1.9], 26), cam1: cam([-0.97, 1.31, 3.25], [-1.15, 1.37, 1.9], 25) }, overlay: () => <Dusk /> },
    // fact beat: torch-lit tomb wall, lateral track to the hero cartouche
    { line: 1, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Egypt t={t} pan={360 + (t - rel(ctx, t, 1.26)) * 30} />
      <Gold text="ANCIENT EGYPT" x={640} y={110} t={t} at={rel(ctx, t, 1.5)} size={64} /><Gold text="a name was part of the soul" x={640} y={640} t={t} at={rel(ctx, t, 3.4)} size={42} white /></> },
    { line: 2, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Egypt t={t} pan={-80 + (t - rel(ctx, t, 4.68)) * 26} />
      <Gold text="GONE FOREVER" x={640} y={110} t={t} at={rel(ctx, t, 5.9)} size={60} /><Gold text="burying them wasn't enough" x={640} y={640} t={t} at={rel(ctx, t, 6.9)} size={42} white /></> },
    // the chisel: two strikes on "chiseled" + "name", then a fast track past a wall of blank names
    { line: 3, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => { const a = rel(ctx, t, 8.44), s1 = rel(ctx, t, 8.95), s2 = rel(ctx, t, 9.75), b = rel(ctx, t, 10.2);
      return t < b ? <Egypt t={t} pan={-0} strikes={[s1, s2]} /> : <><Egypt t={t} blankAll pan={200 + (t - b) * 900} /><Gold text="EVERY WALL" x={640} y={640} t={t} at={b + 0.05} size={56} /></>; } },
    // match cut: blank cartouche -> Stone One's worn face
    { line: 4, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Worn t={t} /><Dusk o={0.5} /><Gold text="and if you wanted to keep them?" x={640} y={640} t={t} at={rel(ctx, t, 11.1)} size={44} white /></> },
    // pull + rise: the 1000 graves, Akira walks into row one
    { line: 5, frame: { kind: "cam", cam: cam([4.2, 2.2, 8.0], [3.4, 0.6, 2.8], 40), cam1: cam([5.5, 5.0, 11.5], [2.5, 0.3, 0.0], 48) },
      hide: ["grandpa"], overlay: (t, _c, ctx) => <><Dusk /><Gold text="YOU SAID IT." x={640} y={150} t={t} at={rel(ctx, t, 12.75)} size={66} /></> },
    // side track that stops dead when he kneels
    { line: 6, act: { akira10: { do: "kneel", at: 0.55 } }, hide: ["grandpa"], frame: { kind: "cam", cam: cam([AK[0] + 0.1, AK[1] + 0.9, AK[2] + 3.4], [AK[0] + 0.35, AK[1] + 0.6, AK[2]], 34), cam1: cam([AK[0] + 0.25, AK[1] + 0.85, AK[2] + 2.9], [AK[0] + 0.4, AK[1] + 0.5, AK[2]], 34) },
      overlay: (t, _c, ctx) => <><Dusk /><Gold text="THE FIRST GRAVE" x={640} y={150} t={t} at={rel(ctx, t, 14.4)} size={54} sub="ROW ONE" /></> },
    { line: 7, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Scrape t={t} at={rel(ctx, t, 16.3)} dur={2.6} /><Dusk o={0.4} /></> },
    { line: 8, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Scrape t={t} at={rel(ctx, t, 16.3)} dur={2.6} /><Dusk o={0.4} />
      <Gold text="AGNES MOTT" x={640} y={110} t={t} at={rel(ctx, t, 18.3)} size={64} /><Gold text="SEAMSTRESS" x={640} y={640} t={t} at={rel(ctx, t, 19.65)} size={48} /></> },
    // the arc's one CU: Akira says her name
    { line: 10, act: { akira10: "kneel" }, expr: { akira10: "flat" }, hide: ["grandpa"], frame: { kind: "cam", cam: cam([AK[0] + 0.75, AK[1] + 0.75, AK[2] + 1.6], [AK[0], AK[1] + 0.78, AK[2]], 30), cam1: cam([AK[0] + 0.6, AK[1] + 0.76, AK[2] + 1.2], [AK[0], AK[1] + 0.8, AK[2]], 24) },
      overlay: (t, _c, ctx) => <><Dusk /><HUD t={t} at={rel(ctx, t, 21.6)} text="NAMES SPOKEN: 1" x={1220} y={90} anchor="middle" /></> },
  ],
};
// ------------------------------------------------------------------ night: the notice, the moon, the roof
const NIGHT = { field: false, fresh: true, blank: true, chapelNear: CH, agnes: true, ladder: true };
const CY = cemY(CH[0], CH[2]);
const DOOR: V3 = [CH[0], CY, CH[2] + 3.6];
const ROOF: V3 = [CH[0] - 1.3, CY + 4.55, CH[2] - 1.6];
const LAD: V3 = [CH[0] - 2.75, CY, CH[2] - 1.2];
const MOON: V3 = [-10, 16, -95];
// the leitmotif camera: far behind the roof on the line moon -> Akira, long lens, so he sits against the moon
const LM = (back: number): V3 => [ROOF[0] + (ROOF[0] - MOON[0]) * back, ROOF[1] + 0.5 + (ROOF[1] + 0.5 - MOON[1]) * back, ROOF[2] + (ROOF[2] - MOON[2]) * back];
const NT: Scene = {
  id: "a6_night", set: "cemetery", setProps: NIGHT, wide: cam([-9, 4, 20], [-9, 2, 7], 44),
  actors: [
    { id: "osric", cast: "OSRIC", at: [DOOR[0] + 0.35, CY + 0.68, CH[2] + 3.35], turn: -0.25, expr: "flat",
      walk: [[DOOR[0] + 0.35, CY + 0.68, CH[2] + 3.35], [DOOR[0] + 3.2, DOOR[1], DOOR[2] + 1.6], 24.7, 26.0] },
    { id: "akira10", cast: "AKIRA10", at: [LAD[0], LAD[1], LAD[2] + 0.4], turn: 0.2, expr: "flat",
      walk: [[LAD[0] - 0.1, LAD[1], LAD[2] + 0.45], [ROOF[0], ROOF[1], ROOF[2]], 31.7, 33.6] },
  ],
  beats: [
    // locked MS: Osric at the chapel door, two blows ("nails", "door")
    { line: 11, act: { osric: "knock" }, hide: ["akira10"], frame: { kind: "cam", cam: cam([DOOR[0] + 1.6, CY + 1.6, DOOR[2] + 4.6], [DOOR[0] + 0.2, CY + 1.5, DOOR[2]], 40) },
      overlay: (t, _c, ctx) => <><Night /><Gold text="THAT NIGHT" x={640} y={120} t={t} at={rel(ctx, t, 22.5)} size={56} /><Gold text="OSRIC" x={640} y={640} t={t} at={rel(ctx, t, 23.3)} size={46} white /></> },
    { line: 11, at: 0.55, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Notice t={t} blows={[rel(ctx, t, 24.55), rel(ctx, t, 25.5)]} words={rel(ctx, t, 26.1)} moon={rel(ctx, t, 29.4)} /><Night /></> },
    { line: 12, frame: { kind: "cam", cam: cam([0, 6, 9], [0, 0, 3]) }, overlay: (t, _c, ctx) => <><Notice t={t} blows={[]} words={rel(ctx, t, 26.1)} moon={rel(ctx, t, 29.4)} /><Night /></> },
    // long-lens tilt from the chapel up to a huge pale moon
    { line: 13, hide: ["akira10", "osric"], frame: { kind: "cam", cam: cam([-9.6, CY + 2.0, 26], [-9.4, CY + 3.2, 6], 16), cam1: cam([-9.6, CY + 2.0, 26], MOON, 9) },
      overlay: (t, _c, ctx) => <><Night /><Gold text="THE RED MOON WILL RISE" x={640} y={640} t={t} at={rel(ctx, t, 30.1)} size={48} white /><HUD t={t} at={rel(ctx, t, 29.0)} text="RED MOON IN: 10 YEARS" /></> },
    // low angle up the back wall: he climbs the ladder alone
    { line: 14, act: { akira10: "point_up" }, hide: ["osric"], frame: { kind: "cam", cam: cam([LAD[0] - 3.4, CY + 0.5, LAD[2] + 3.6], [LAD[0] + 0.2, CY + 1.4, LAD[2]], 40), cam1: cam([LAD[0] - 3.6, CY + 0.6, LAD[2] + 4.2], [ROOF[0], ROOF[1] + 0.6, ROOF[2]], 40) },
      overlay: (t, _c, ctx) => <><Night /><Gold text="alone" x={640} y={640} t={t} at={rel(ctx, t, 33.2)} size={46} white /></> },
    // on the roof: his finger sweeps the rows
    { line: 15, act: { akira10: { do: "sit", at: 0 } }, hide: ["osric"], frame: { kind: "cam", cam: cam([ROOF[0] + 1.6, ROOF[1] + 1.4, ROOF[2] + 3.0], [ROOF[0], ROOF[1] + 0.5, ROOF[2]], 38) },
      overlay: (t, _c, ctx) => <><Night /><Gold text="you can count the graves" x={640} y={640} t={t} at={rel(ctx, t, 34.6)} size={44} white /></> },
    { line: 16, hide: ["osric", "akira10"], frame: { kind: "cam", cam: cam([ROOF[0], ROOF[1] + 1.0, ROOF[2]], [-14, 0, -12], 58), cam1: cam([ROOF[0], ROOF[1] + 1.0, ROOF[2]], [8, 0, -14], 58) },
      overlay: (t, _c, ctx) => <><Night /><Odometer t={t} at={rel(ctx, t, 36.3)} x={640} y={330} size={130} target={1000} /></> },
    // LEITMOTIF #1: locked, Akira alone on the roof against the moon
    { line: 17, act: { akira10: "sit" }, hide: ["osric"], frame: { kind: "cam", cam: cam(LM(0.3), MOON, 10) },
      overlay: (t, _c, ctx) => <><Night /><Gold text="then you start again" x={640} y={640} t={t} at={rel(ctx, t, 37.7)} size={44} white /><Gold text="1" x={1180} y={110} t={t} at={rel(ctx, t, 38.1)} size={60} /></> },
  ],
};

export const ZERO_A06: Scene[] = [DAY, NT].map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));
