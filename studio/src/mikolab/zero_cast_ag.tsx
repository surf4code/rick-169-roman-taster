import React from "react";
import { CAST, CastDef, DrawArgs } from "./engine";
import { Beard } from "./chars";
import { SkelFig } from "./zero_cast";

/**
 * Antigravity cast additions for ZERO arcs 7-11 (matching world/previews/cast_sheet_v8.png):
 *  - Teen versions of the kids (age 13-16): AKIRA14, TOBIN14, LYRA14, GARRICK14, PELL14, DACE14, SABLE14
 *  - New named characters: GRANDPA (fallback if not yet merged from zero-first60), KRELL, CASSIUS, PIP, HOLLIS, ODILE, ANSELM
 *  - Modern tourists for Arc 9 Kutna Hora: TOURIST0..TOURIST5
 *  - Creature/prop-figure variants: houndCalm (kennels head-lower & ember-dim), houndPack (charge/skid/lie-down wave),
 *    HOUND_BELLY (rolls onto its back), skelShiver (rattle -> still wave), SQUEAK_CAKE, SQUEAK_SHOVEL, SQUEAK_PEEK
 */
const I = "#151230", BONE = "#ECE6D6", BONE2 = "#CFC8B6", HOLE = "#241c30";
const SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] };
const DARK = { fill: ["#A87A58", "#8A6044"] as [string, string] };
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

const Glasses = (col = "#2a2440") => <g><circle cx={-0.34} cy={-0.01} r={0.22} fill="#FFFFFF" opacity={0.14} /><circle cx={0.34} cy={-0.01} r={0.22} fill="#FFFFFF" opacity={0.14} />
  <g fill="none" stroke={col} strokeWidth={0.055}><circle cx={-0.34} cy={-0.01} r={0.22} /><circle cx={0.34} cy={-0.01} r={0.22} /><path d="M -0.12 -0.04 Q 0 -0.1 0.12 -0.04" /><path d="M -0.56 -0.04 L -0.86 -0.1 M 0.56 -0.04 L 0.86 -0.1" /></g></g>;
const MessyTufts = (c: string) => <g fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round">
  <path d="M -0.55 -0.86 L -0.42 -1.24 L -0.22 -0.98 L -0.05 -1.3 L 0.14 -1.0 L 0.36 -1.22 L 0.48 -0.9 Z" />
  <path d="M -0.9 -0.42 Q -0.7 -0.62 -0.5 -0.5 Q -0.42 -0.36 -0.26 -0.5 Q -0.1 -0.32 0.06 -0.5 Q 0.2 -0.34 0.36 -0.52 Q 0.5 -0.38 0.62 -0.5 Q 0.8 -0.6 0.92 -0.4 L 0.9 -0.7 Q 0 -1.05 -0.9 -0.7 Z" /></g>;
const BobFringe = (c: string) => <path d="M -1.04 0.25 L -1.06 -0.4 Q -0.9 -1.12 0 -1.14 Q 0.9 -1.12 1.06 -0.4 L 1.04 0.25 L 0.86 0.25 L 0.84 -0.36 Q 0.4 -0.46 0.1 -0.36 Q -0.3 -0.5 -0.84 -0.36 L -0.86 0.25 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
const Scarf = (c: string) => <g><path d="M -0.62 0.96 Q 0 1.2 0.62 0.96 L 0.6 1.18 Q 0 1.4 -0.6 1.18 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
  <path d="M 0.18 1.22 L 0.34 1.85 L 0.1 1.8 L 0.02 1.28 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" /></g>;
const BunHair = (c: string) => <g><path d="M -1.02 0.0 C -1.08 -0.8 -0.5 -1.14 0 -1.14 C 0.5 -1.14 1.08 -0.8 1.02 0.0 C 0.9 -0.36 0.5 -0.56 0 -0.56 C -0.5 -0.56 -0.9 -0.36 -1.02 0.0 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" /><circle cx={0} cy={-1.24} r={0.32} fill={c} stroke={I} strokeWidth={0.05} /></g>;
const SweptSilver = (c: string) => <path d="M -1.06 0.18 C -1.12 -0.76 -0.58 -1.16 0 -1.16 C 0.58 -1.16 1.12 -0.76 1.06 0.18 L 0.9 0.18 C 0.88 -0.38 0.5 -0.62 0.15 -0.64 L 0.02 -0.82 C -0.3 -0.56 -0.82 -0.44 -0.9 0.18 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
const EyePatch = <g><path d="M -0.95 -0.32 L 0.95 0.18" stroke={I} strokeWidth={0.07} strokeLinecap="round" /><ellipse cx={-0.34} cy={-0.02} rx={0.27} ry={0.22} fill="#1C1A24" stroke={I} strokeWidth={0.05} /></g>;

const fig = (o: Partial<CastDef["fig"]> & Pick<CastDef["fig"], "outfit" | "color" | "head">): CastDef["fig"] => o as CastDef["fig"];
const NOFIG = { outfit: "doublet", color: ["#000", "#000"], head: { light: SKIN, eyes: "none", mouth: "none" } } as CastDef["fig"];
const Bone: React.FC<{ d: string; w?: number; c?: string }> = ({ d, w = 9, c = BONE }) => <><path d={d} fill="none" stroke={I} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></>;

const AG_CAST: Record<string, CastDef> = {
  // ---- Teen versions (age 13-16): same locked outfits & hair as kids, taller proportions
  AKIRA14: { h: 1.48, speaker: "AKIRA", fig: fig({ outfit: "tunic", build: 0.88, color: ["#8E7656", "#7A644A"], accent: "#B89A6A", legs: "#2E2A34", shoes: "#1e1a1a", hair: "short", hairColor: "#16141c",
    head: { eyes: "open", brows: "flat", mouth: "flat", curl: false, shape: "round", light: SKIN, hair: MessyTufts("#16141c"), extra: <g>{Glasses()}{Scarf("#C8303C")}</g> } }) },
  TOBIN14: { h: 1.42, speaker: "TOBIN", fig: fig({ outfit: "tunic", build: 1.0, color: ["#F0E8D8", "#DCD2C0"], accent: "#8A5A3A", apron: "#C8B08A", legs: "#3a2a20", shoes: "#2a1e1a", skin: "#A87A58", hair: "short", hairColor: "#1e1612",
    head: { eyes: "open", brows: "raised", mouth: "smile", curl: false, shape: "round", light: DARK } }) },
  LYRA14: { h: 1.45, speaker: "LYRA", fig: fig({ outfit: "dress", build: 0.84, color: ["#2A3A6A", "#22305A"], accent: "#D8DCE6", under: "#F2F2F6", hair: "parted", hairColor: "#16141c", backHair: "#16141c",
    head: { eyes: "lash", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } }) },
  GARRICK14: { h: 1.52, speaker: "GARRICK", fig: fig({ outfit: "doublet", build: 0.94, color: ["#B42030", "#961A28"], accent: "#E0B040", legs: "#16141c", shoes: "#0e0c10", hair: "short", hairColor: "#E0662A",
    head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "round", light: SKIN, hair: BobFringe("#E0662A") } }) },
  PELL14: { h: 1.62, speaker: "PELL", fig: fig({ outfit: "tunic", build: 0.8, color: ["#6E7E4E", "#5E6E42"], accent: "#C8B070", legs: "#3a3428", shoes: "#2a1e1a", hair: "short", hairColor: "#D8C080",
    head: { eyes: "half", brows: "flat", mouth: "grin", curl: false, shape: "round", light: SKIN } }) },
  DACE14: { h: 1.44, speaker: "DACE", fig: fig({ outfit: "tunic", build: 0.92, color: ["#C8B08A", "#B49C78"], accent: "#8A6A44", legs: "#2a2630", shoes: "#2a1e1a", hair: "short", hairColor: "#6A4A30",
    head: { eyes: "open", brows: "raised", mouth: "grin", curl: false, shape: "round", light: SKIN } }) },
  SABLE14: { h: 1.43, speaker: "SABLE", fig: fig({ outfit: "dress", build: 0.85, color: ["#24243A", "#1C1C30"], accent: "#D8AC3C", under: "#E8E0D0", hair: "girl", hairColor: "#B42A2A",
    head: { eyes: "sly", brows: "angry", mouth: "smirk", curl: false, shape: "egg", light: LADY } }) },

  // ---- New named adults + Pip (matching cast_sheet_v8.png)
  KRELL: { h: 1.63, speaker: "KRELL", fig: fig({ outfit: "doublet", build: 0.94, color: ["#4A4668", "#3B3856"], accent: "#D8C080", under: "#ECE6D8", legs: "#201E28", shoes: "#141218", hair: "none", hairColor: "#C8C0A8",
    head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "egg", light: LADY, hair: BunHair("#C8C0A8"), extra: Glasses("#3a3248") } }) },
  CASSIUS: { h: 1.77, speaker: "CASSIUS", fig: fig({ outfit: "robe", build: 1.08, color: ["#1C1E2A", "#141620"], accent: "#D8DCE4", under: "#2A2E3E", legs: "#141620", shoes: "#101018", hair: "none", hairColor: "#DCE0E8",
    head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: SweptSilver("#DCE0E8") } }) },
  PIP: { h: 1.06, speaker: "PIP", fig: fig({ outfit: "dress", build: 0.84, color: ["#4A7AAA", "#3B6692"], accent: "#F2EEE4", under: "#F2EEE4", hair: "short", hairColor: "#E05A2A",
    head: { eyes: "open", brows: "raised", mouth: "smile", curl: false, shape: "round", light: LADY, hair: BobFringe("#E05A2A") } }) },
  HOLLIS: { h: 1.70, speaker: "HOLLIS", fig: fig({ outfit: "robe", build: 1.06, color: ["#24242E", "#1A1A22"], accent: "#C8C2B0", under: "#D8D4C8", legs: "#1a1a22", shoes: "#141216", hair: "none", hairColor: "#9A968E",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: BobFringe("#9A968E") } }) },
  ODILE: { h: 1.67, speaker: "ODILE", fig: fig({ outfit: "doublet", build: 0.96, color: ["#3A4A60", "#2E3C4E"], accent: "#D8DCE4", under: "#ECE8DC", legs: "#1C1E26", shoes: "#141216", hair: "none", hairColor: "#D8DCE2",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY, hair: SweptSilver("#D8DCE2"), extra: EyePatch } }) },
  ANSELM: { h: 1.64, speaker: "ANSELM", fig: fig({ outfit: "doublet", build: 0.92, color: ["#7A5A3E", "#664A32"], accent: "#EEE6D6", under: "#EEE6D6", legs: "#282224", shoes: "#1C1618", hair: "none", hairColor: "#8A603E",
    head: { eyes: "open", brows: "sad", mouth: "flat", curl: false, shape: "round", light: SKIN, hair: BobFringe("#8A603E") } }) },
};

// Grandpa fallback (exact cast_sheet_v8 look: h 1.59, grey coat/robe, white tufts + beard)
if (!CAST.GRANDPA) {
  AG_CAST.GRANDPA = { h: 1.59, speaker: "GRANDPA", fig: fig({ outfit: "robe", build: 1.02, color: ["#868C94", "#70767E"], accent: "#50545C", under: "#3A3C44", legs: "#2A2A30", shoes: "#1c1a1c", hair: "none", hairColor: "#ECEAE4",
    lean: -3, pitch: 0.08, head: { eyes: "half", brows: "flat", mouth: "smile", curl: false, shape: "round", light: SKIN,
      hair: <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 0.84} -0.34 Q ${sd * 1.18} -0.05 ${sd * 0.98} 0.34 Q ${sd * 1.06} 0.04 ${sd * 0.9} -0.02 Z`} fill="#ECEAE4" stroke={I} strokeWidth={0.045} />)}<path d="M -0.58 -0.82 Q 0 -1.04 0.58 -0.82" fill="none" stroke="#ECEAE4" strokeWidth={0.14} strokeLinecap="round" /></g>,
      under: <Beard color="#ECEAE4" seed={17} /> } }) };
}

// Modern tourists for Arc 9 Kutna Hora (colorful puffer jackets + glasses/beanies)
const TCOLS: [string, string][] = [["#D84848", "#B83838"], ["#3878C8", "#2B62A6"], ["#E0A030", "#C08420"], ["#3C9A6A", "#2E7E54"], ["#8A50B8", "#703E9A"], ["#D86E34", "#B85826"]];
const THAIR = ["#2A1C16", "#6A482A", "#D8B060", "#1A1418", "#9A4A2A", "#4A3A2E"];
TCOLS.forEach((c, i) => {
  AG_CAST[`TOURIST${i}`] = { h: 1.6 + (i % 3) * 0.07, fig: fig({ outfit: "tunic", build: 1.04 + (i % 2) * 0.1, color: c, accent: "#22242C", legs: "#2A344A", shoes: "#ECEAE4", hair: i % 2 ? "parted" : "short", hairColor: THAIR[i],
    head: { eyes: "open", brows: "raised", mouth: "o", curl: false, shape: i % 2 ? "egg" : "round", light: i === 2 ? DARK : i % 2 ? LADY : SKIN } }) };
});

// ------------------------------------------------------------------ custom skeleton hound variants (ember-orange eyes, dim to dark; never crimson!)
/** Flexible hound drawer: supports calm/head-lower (kennels), charge gallop, skid stop, lie-down wave, and belly-up roll-over */
const HoundEx: React.FC<{ o: DrawArgs; mode: "kennel" | "charge" | "lie" | "belly"; calmAt?: number; stopAt?: number; lieAt?: number }> = ({ o, mode, calmAt = 1e9, stopAt = 1e9, lieAt = 1e9 }) => {
  const { t, T, seed } = o, sd = o.turn < -0.05 ? -1 : 1;
  if (mode === "belly") {
    // belly-up skeleton hound: lying on its spine, 4 legs paddling happily, tail wagging, eyes dark
    const pad = Math.sin(t * 14 + seed), wag = Math.sin(t * 18 + seed) * 14;
    return <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
      <ellipse cx={640} cy={554} rx={120} ry={14} fill="#1a1020" opacity={0.28} />
      {/* tail wagging */}
      <path d={`M 556 534 Q 528 ${520 + wag} 510 ${500 + wag * 1.3}`} fill="none" stroke={I} strokeWidth={8} strokeLinecap="round" />
      <path d={`M 556 534 Q 528 ${520 + wag} 510 ${500 + wag * 1.3}`} fill="none" stroke={BONE} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="6 3" />
      {/* spine on the ground + upside-down ribcage */}
      <path d="M 558 538 C 600 546 660 546 706 536" fill="none" stroke={I} strokeWidth={13} strokeLinecap="round" />
      <path d="M 558 538 C 600 546 660 546 706 536" fill="none" stroke={BONE} strokeWidth={8} strokeLinecap="round" />
      <path d="M 612 540 C 608 504 636 488 668 492 C 692 496 700 520 694 538 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${622 + i * 17} 536 Q ${618 + i * 17} 514 ${628 + i * 16} 498`} fill="none" stroke={HOLE} strokeWidth={5} strokeLinecap="round" />)}
      {/* 4 legs paddling in the air */}
      {[[586, 0], [608, 1.5], [672, 0.7], [694, 2.2]].map(([x, ph], i) => {
        const sw = Math.sin(t * 13 + ph + seed) * 14;
        return <g key={i}><Bone d={`M ${x} 522 L ${x + sw * 0.5} 482 L ${x + sw} 454`} w={7.5} /><ellipse cx={x + sw + 4} cy={450} rx={8} ry={4.5} fill={BONE} stroke={I} strokeWidth={3} /></g>;
      })}
      {/* skull tilted back happily, dark eye socket */}
      <g transform={`translate(734 522) rotate(${-22 + pad * 5})`}>
        <path d="M -8 10 C -20 24 -12 36 -2 38 L 2 18 Z" fill={BONE} stroke={I} strokeWidth={3.5} />
        <path d="M -18 4 C -14 -14 10 -14 24 -8 L 62 -2 C 68 0 68 8 62 10 L 20 12 C 4 14 -16 12 -18 4 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <ellipse cx={8} cy={-2} rx={7} ry={5.5} fill={HOLE} />
        <path d="M -10 12 L 50 14 C 52 22 46 26 38 24 L 4 22 Z" fill={BONE2} stroke={I} strokeWidth={3.5} />
      </g>
    </g>;
  }

  const calm = ss((T - calmAt) / 0.9);
  const stopped = ss((T - stopAt) / 0.25);
  const lying = ss((T - lieAt) / 0.65);
  const speed = mode === "charge" ? 16 * (1 - stopped) : 6 * (1 - calm * 0.85);
  const ph = t * speed + seed;
  const runAmp = mode === "charge" ? (1 - stopped) * 24 : (1 - calm) * 8;
  const bob = Math.abs(Math.sin(ph)) * (mode === "charge" ? 9 * (1 - stopped) : 2 * (1 - calm));
  const dropY = lying * 62;
  const headDrop = calm * 34 + lying * 48;
  const headRot = calm * 24 + lying * 12 + Math.sin(ph) * (mode === "charge" ? 6 * (1 - stopped) : 2);
  const glowOp = Math.max(0, 1 - Math.max(calm, ss((T - stopAt - 0.5) / 0.6)));
  const jaw = (1 - Math.max(calm, lying)) * (mode === "charge" ? 10 : Math.max(0, Math.sin(ph * 0.6 + seed)) * 6);
  const lg = (k: number) => Math.sin(ph + k) * runAmp;
  const leg = (x: number, k: number, back: boolean) => {
    const sw = lg(k);
    if (lying > 0.5) {
      const fx = x + (back ? -34 : 38) * lying;
      return <g key={x}><Bone d={`M ${x} ${468 + dropY} L ${(x + fx) / 2} 546 L ${fx} 550`} w={8} /><ellipse cx={fx + 5} cy={552} rx={9} ry={4} fill={BONE} stroke={I} strokeWidth={3} /></g>;
    }
    const kx = x + sw * 0.45 + (back ? -9 : 7);
    return <g key={x}><Bone d={`M ${x} ${468 + dropY} L ${kx} ${510 + dropY * 0.5} L ${x + sw} 550`} w={8} /><ellipse cx={x + sw + 5} cy={552} rx={9} ry={4} fill={BONE} stroke={I} strokeWidth={3} /></g>;
  };

  return <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
    <g transform={`translate(0 ${-bob})`}>
      {leg(586, 0, true)}{leg(676, 0.6, false)}
      <path d={`M 568 ${452 + dropY} C 540 ${440 + dropY} 536 ${414 + dropY} ${552 + Math.sin(t * (lying > 0.5 ? 5 : 9) + seed) * 7} ${396 + dropY}`} fill="none" stroke={I} strokeWidth={7} strokeLinecap="round" />
      <path d={`M 568 ${452 + dropY} C 540 ${440 + dropY} 536 ${414 + dropY} ${552 + Math.sin(t * (lying > 0.5 ? 5 : 9) + seed) * 7} ${396 + dropY}`} fill="none" stroke={BONE} strokeWidth={4} strokeLinecap="round" strokeDasharray="6 3" />
      <path d={`M 562 ${456 + dropY} C 562 ${440 + dropY} 596 ${438 + dropY} 600 ${452 + dropY} C 600 ${466 + dropY} 584 ${470 + dropY} 572 ${468 + dropY} Z`} fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M 572 ${452 + dropY} C 610 ${436 + dropY} 660 ${434 + dropY} 706 ${442 + dropY}`} fill="none" stroke={I} strokeWidth={12} strokeLinecap="round" />
      <path d={`M 572 ${452 + dropY} C 610 ${436 + dropY} 660 ${434 + dropY} 706 ${442 + dropY}`} fill="none" stroke={BONE} strokeWidth={8} strokeLinecap="round" />
      <path d={`M 622 ${446 + dropY} C 618 ${476 + dropY} 640 ${494 + dropY} 666 ${492 + dropY} C 690 ${488 + dropY} 700 ${466 + dropY} 694 ${446 + dropY} Z`} fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${630 + i * 17} ${450 + dropY} Q ${626 + i * 17} ${470 + dropY} ${636 + i * 16} ${486 + dropY}`} fill="none" stroke={HOLE} strokeWidth={5} strokeLinecap="round" />)}
      {leg(606, Math.PI, true)}{leg(694, Math.PI + 0.6, false)}
      {[0, 1].map((i) => <circle key={"nv" + i} cx={712 + i * 11} cy={438 + dropY + i * (headDrop * 0.28 - 6)} r={7} fill={BONE} stroke={I} strokeWidth={3} />)}
      <g transform={`translate(736 ${418 + headDrop}) rotate(${headRot - 4})`}>
        <path d="M -8 -10 C -20 -26 -12 -40 -2 -44 L 2 -22 Z M 8 -14 C 6 -32 16 -44 26 -44 L 18 -16 Z" fill={BONE} stroke={I} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M -18 -8 C -14 -24 10 -24 24 -16 L 62 -6 C 68 -4 68 4 62 6 L 20 8 C 4 10 -16 8 -18 -8 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <ellipse cx={8} cy={-8} rx={7} ry={5.5} fill={HOLE} />
        {glowOp > 0.02 && <g opacity={glowOp}><circle cx={9} cy={-8} r={3.4} fill="#D46A22" /><circle cx={9} cy={-8} r={8.5} fill="#D46A22" opacity={0.32} /></g>}
        <ellipse cx={60} cy={-2} rx={3} ry={2.4} fill={HOLE} />
        {[24, 34, 44, 54].map((x) => <path key={x} d={`M ${x} 6 L ${x + 2} 12 L ${x + 4} 6`} fill="#FFFFFF" stroke={I} strokeWidth={1.8} strokeLinejoin="round" />)}
        <g transform={`rotate(${jaw} 0 6)`}><path d="M -10 8 L 56 8 C 58 16 52 20 44 20 L 4 18 C -6 16 -10 12 -10 8 Z" fill={BONE2} stroke={I} strokeWidth={3.5} strokeLinejoin="round" /></g>
      </g>
    </g>
  </g>;
};

export const houndKennel = (calmAt: number) => {
  const id = `HOUND_KEN_${Math.round(calmAt * 100)}`;
  if (!CAST[id]) CAST[id] = { h: 1.45, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <HoundEx o={o} mode="kennel" calmAt={calmAt} /> };
  return id;
};
export const houndCharge = (stopAt: number, lieAt: number) => {
  const id = `HOUND_CHG_${Math.round(stopAt * 100)}_${Math.round(lieAt * 100)}`;
  if (!CAST[id]) CAST[id] = { h: 1.45, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <HoundEx o={o} mode="charge" stopAt={stopAt} lieAt={lieAt} /> };
  return id;
};

/** Skeleton soldier that shivers/rattles until `stillAt`, then stands completely calm (Arc 8) */
export const skelShiver = (stillAt: number, flinchAt = -99) => {
  const id = `SKEL_SHIV_${Math.round(stillAt * 100)}_${Math.round(flinchAt * 100)}`;
  if (!CAST[id]) CAST[id] = {
    h: 1.62, headK: 0.6, fig: NOFIG,
    draw: (o: DrawArgs) => {
      const calm = ss((o.T - stillAt) / 0.35);
      const jit = (1 - calm) * Math.sin(o.t * 42 + o.seed * 3.1) * 5;
      const fl = flinchAt > -50 && o.T >= flinchAt && o.T < flinchAt + 0.45 ? Math.sin(((o.T - flinchAt) / 0.45) * Math.PI) : 0;
      return <g transform={`translate(${jit - fl * 12} ${fl * 8})`}><SkelFig o={o} pose="stand" soldier /></g>;
    },
  };
  return id;
};

/** Squeak sitting up on hind legs, optionally holding honey cake in mouth */
const SqueakEx: React.FC<{ o: DrawArgs; cake?: boolean; sitUp?: boolean }> = ({ o, cake, sitUp }) => {
  const { t } = o, sd = o.turn < -0.05 ? -1 : 1, bob = Math.sin(t * 7) * 3;
  return <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
    {sitUp ? <g transform={`translate(0 ${bob * 0.4})`}>
      <path d="M 604 548 C 566 552 544 532 522 526" fill="none" stroke={I} strokeWidth={10} strokeLinecap="round" />
      <path d="M 604 548 C 566 552 544 532 522 526" fill="none" stroke={BONE} strokeWidth={5} strokeLinecap="round" />
      <path d="M 632 548 L 636 456" fill="none" stroke={I} strokeWidth={12} strokeLinecap="round" />
      <path d="M 632 548 L 636 456" fill="none" stroke={BONE} strokeWidth={6} strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M 612 ${472 + i * 16} Q 636 ${480 + i * 16} 660 ${472 + i * 16}`} fill="none" stroke={I} strokeWidth={8} strokeLinecap="round" />)}
      {[0, 1, 2, 3].map((i) => <path key={"b" + i} d={`M 612 ${472 + i * 16} Q 636 ${480 + i * 16} 660 ${472 + i * 16}`} fill="none" stroke={BONE} strokeWidth={4} strokeLinecap="round" />)}
      <Bone d="M 622 478 L 664 492" w={5} /><Bone d="M 652 478 L 680 488" w={5} />
      <g transform={`translate(636 432) rotate(${Math.sin(t * 6) * 4})`}>
        <path d="M -30 -18 C 6 -28 54 -14 78 10 C 54 28 8 30 -24 22 C -40 12 -42 -10 -30 -18 Z" fill={BONE} stroke={I} strokeWidth={5.5} strokeLinejoin="round" />
        <circle cx={-12} cy={-22} r={18} fill={BONE} stroke={I} strokeWidth={5} /><circle cx={-12} cy={-22} r={8} fill={HOLE} />
        <circle cx={26} cy={-2} r={10} fill={HOLE} /><circle cx={23} cy={-5} r={3} fill="#FFFFFF" />
        <circle cx={74} cy={10} r={5} fill={HOLE} />
      </g>
    </g> : <g>
      {CAST.SQUEAK.draw!(o)}
      {cake && <g transform="translate(828 474) rotate(-8)">
        <path d="M -18 -14 L 22 -10 L 16 14 L -22 10 Z" fill="#E8B858" stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <path d="M -18 -14 L 22 -10 L 18 -3 L -20 -6 Z" fill="#F8D87A" />
      </g>}
    </g>}
  </g>;
};

Object.assign(AG_CAST, {
  HOUND_BELLY: { h: 1.45, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <HoundEx o={o} mode="belly" /> },
  SQUEAK_CAKE: { h: 0.16, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <SqueakEx o={o} cake /> },
  SQUEAK_SIT: { h: 0.22, headK: 0.5, fig: NOFIG, draw: (o: DrawArgs) => <SqueakEx o={o} sitUp /> },
});

Object.assign(CAST, AG_CAST);
export { AG_CAST };
