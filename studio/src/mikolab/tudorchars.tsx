import React from "react";
import { MK } from "./kit";
import { MikoHead, HeadProps, Mitten } from "./chars";
import { RomanHair, HairKind } from "./roman";

/**
 * TudorFigure: full-body Miko-style character built from SEPARATE parts (like Miko's cast):
 *   head  ->  short neck  ->  torso (rounded; build = body type)  ->  lower body (skirt / peplum + trunk hose)  ->  tube legs + shoes
 *   arms = upper-arm sleeve + forearm sleeve (two segments with an elbow), puffed shoulder, white cuff, mitten hand.
 * Proportions match the canon used by Anchored: head centre cy, head radius r, feet at cy + 5.15 r.
 * build: 1 = normal, 1.3 = stout (round belly, wider), 0.85 = slim.
 */
const I = MK.ink;
type Pt = [number, number];
export type TudorOutfit = "doublet" | "gown" | "robe" | "tunic" | "dress";
export type TudorFigureProps = {
  cx: number; cy: number; r: number; turn?: number;
  outfit: TudorOutfit; color: [string, string]; accent?: string; under?: string; legs?: string; shoes?: string; skin?: string;
  head: Omit<HeadProps, "cx" | "cy" | "r">; hair?: HairKind; hairColor?: string;
  build?: number;
  /** [shoulder, elbow, hand] in the same space; omitted = arms hang relaxed */
  armL?: Pt[]; armR?: Pt[];
  holding?: React.ReactNode;
  /** walking: -1..1 leg swing */
  stride?: number;
  ink?: string;
  /** king: open overgown with fur collar over the doublet */
  royal?: { gown: string; fur: string };
  /** ZERO villagers: a work apron (colour) over the tunic / dress */
  apron?: string;
  /** long hair falling behind the shoulders (colour) for grown-up beauties */
  backHair?: string;
  /** pendant on a pearl necklace (e.g. Anne's famous "B") */
  pendant?: string;
  /** acting rig: upper-body lean (deg, about the hip), forward bow 0..1, head tilt/offset (r), bent legs [knee, foot] relative to hip (r),
   *  lower-body vertical squash about the waist (sit / kneel in a gown), hand shapes and props in the hands */
  lean?: number; pitch?: number; headTilt?: number; headDx?: number; headDy?: number;
  legL?: Pt[]; legR?: Pt[]; lowerSq?: number;
  handL?: HandKind; handR?: HandKind; propL?: PropKind; propR?: PropKind; propAngle?: number;
  /** pregnancy: 0..1 size of the round belly under the bodice (pushed toward the side the figure faces) */
  preg?: number;
  /** the engine's whole-figure squash (y) - the head is counter-scaled so it keeps its shape (Miko: heads never squash) */
  bodySq?: number;
};
export type HandKind = "mitten" | "point" | "fist" | "open" | "palmUp";
export type PropKind = "goblet" | "cup" | "letter" | "quill" | "rose" | "book" | "crown" | "fan" | "ring" | "coin" | "candle" | "sword" | "reins" | "handkerchief" | "hoop" | "lute" | "bread" | "purse" | "trunk" | "luteup" | "luteN" | "shovel" | "staff" | "staffup" | "broom" | "stick" | "lantern" | "lanternup" | "lanternout";

/** where the default arm joints are (exported so shots can animate arms consistently) */
export const tudorArm = (sd: -1 | 1, cx: number, cy: number, r: number, build = 1, turn = 0): Pt[] => {
  const bx = cx + turn * r * 0.1, sW = 0.78 * r * (0.86 + 0.14 * build), top = cy + 1.12 * r;
  return [[bx + sd * (sW - 0.13 * r), top + 0.2 * r], [bx + sd * (sW + 0.06 * r + (build - 1) * 0.3 * r), top + 0.95 * r], [bx + sd * (sW - 0.04 * r + (build - 1) * 0.32 * r), top + 1.72 * r]];
};

/** props drawn in hand space: origin at the hand, +x along the forearm direction (rotated by the caller) */
/** these props keep their own world orientation (they hang or rest), the rest follow the forearm */
export const WORLD_PROPS: PropKind[] = ["lute", "purse", "trunk", "luteup", "luteN"];
export const Prop: React.FC<{ kind: PropKind; r: number; ink?: string; sd?: number }> = ({ kind, r, ink = I, sd = 1 }) => {
  const lw = 0.06 * r;
  switch (kind) {
    case "goblet": case "cup": return (<g transform="rotate(-90)">
      <path d={`M ${-0.22 * r} ${-0.55 * r} L ${0.22 * r} ${-0.55 * r} Q ${0.2 * r} ${-0.18 * r} 0 ${-0.12 * r} Q ${-0.2 * r} ${-0.18 * r} ${-0.22 * r} ${-0.55 * r} Z`} fill={kind === "cup" ? "#E8E0D0" : "#D8AC3C"} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      {kind === "goblet" && <><path d={`M 0 ${-0.12 * r} L 0 ${0.12 * r}`} stroke={ink} strokeWidth={0.09 * r} /><ellipse cx={0} cy={0.14 * r} rx={0.15 * r} ry={0.05 * r} fill="#D8AC3C" stroke={ink} strokeWidth={lw * 0.8} /></>}
      <ellipse cx={0} cy={-0.55 * r} rx={0.22 * r} ry={0.06 * r} fill="#7A1E2A" stroke={ink} strokeWidth={lw * 0.7} /></g>);
    case "letter": return <g transform="rotate(-80)"><rect x={-0.32 * r} y={-0.7 * r} width={0.64 * r} height={0.8 * r} rx={0.04 * r} fill="#F2E6C8" stroke={ink} strokeWidth={lw} />{[0.25, 0.4, 0.55].map((f) => <path key={f} d={`M ${-0.22 * r} ${(-0.7 + f) * r} L ${0.2 * r} ${(-0.7 + f) * r}`} stroke="#8a6a4a" strokeWidth={lw * 0.6} />)}</g>;
    case "quill": return <g transform="rotate(-60)"><path d={`M 0 ${0.12 * r} L 0 ${-1.0 * r}`} stroke="#6a4a2a" strokeWidth={lw * 0.8} />
      <path d={`M 0 ${-0.2 * r} C ${0.32 * r} ${-0.45 * r} ${0.26 * r} ${-0.85 * r} 0 ${-1.08 * r} C ${-0.16 * r} ${-0.8 * r} ${-0.18 * r} ${-0.45 * r} 0 ${-0.2 * r} Z`} fill="#EDE6D8" stroke={ink} strokeWidth={lw * 0.7} strokeLinejoin="round" />
      {[0.35, 0.5, 0.65, 0.8].map((f) => <path key={f} d={`M 0 ${-f * r} l ${0.18 * r} ${-0.1 * r} M 0 ${-f * r} l ${-0.1 * r} ${-0.08 * r}`} stroke="#B8AE9C" strokeWidth={lw * 0.4} />)}
      <path d={`M 0 ${0.12 * r} L ${-0.03 * r} ${0.2 * r} L ${0.03 * r} ${0.2 * r} Z`} fill="#2a1a14" /></g>;
    case "rose": return <g transform="rotate(-70)"><path d={`M 0 ${0.15 * r} L 0 ${-0.6 * r}`} stroke="#3a6a3a" strokeWidth={lw * 1.2} /><circle cx={0} cy={-0.7 * r} r={0.16 * r} fill="#C0303A" stroke={ink} strokeWidth={lw} /></g>;
    case "book": return <g transform="rotate(-90)"><rect x={-0.4 * r} y={-0.55 * r} width={0.8 * r} height={0.55 * r} rx={0.04 * r} fill="#7A3A2A" stroke={ink} strokeWidth={lw} /><rect x={-0.34 * r} y={-0.5 * r} width={0.68 * r} height={0.45 * r} fill="#E8DCC0" /></g>;
    case "crown": return <g transform="rotate(-90)"><path d={`M ${-0.4 * r} 0 L ${-0.4 * r} ${-0.35 * r} L ${-0.2 * r} ${-0.2 * r} L 0 ${-0.45 * r} L ${0.2 * r} ${-0.2 * r} L ${0.4 * r} ${-0.35 * r} L ${0.4 * r} 0 Z`} fill="#D8AC3C" stroke={ink} strokeWidth={lw} strokeLinejoin="round" /></g>;
    case "fan": return <g transform="rotate(-70)"><path d={`M 0 0 L ${-0.45 * r} ${-0.6 * r} A ${0.75 * r} ${0.75 * r} 0 0 1 ${0.45 * r} ${-0.6 * r} Z`} fill="#F2D8E0" stroke={ink} strokeWidth={lw} strokeLinejoin="round" /></g>;
    case "ring": return <circle cx={0} cy={-0.18 * r} r={0.1 * r} fill="none" stroke="#D8AC3C" strokeWidth={0.06 * r} />;
    case "coin": return <circle cx={0} cy={-0.15 * r} r={0.13 * r} fill="#D8AC3C" stroke={ink} strokeWidth={lw} />;
    case "candle": return <g transform="rotate(-90)"><rect x={-0.08 * r} y={-0.7 * r} width={0.16 * r} height={0.7 * r} fill="#F2ECE0" stroke={ink} strokeWidth={lw} /><path d={`M 0 ${-0.95 * r} Q ${0.1 * r} ${-0.8 * r} 0 ${-0.72 * r} Q ${-0.1 * r} ${-0.8 * r} 0 ${-0.95 * r} Z`} fill="#FFC060" /></g>;
    case "sword": return <g transform="rotate(-90)"><rect x={-0.05 * r} y={-1.9 * r} width={0.1 * r} height={1.7 * r} fill="#D8DCE4" stroke={ink} strokeWidth={lw} /><rect x={-0.25 * r} y={-0.22 * r} width={0.5 * r} height={0.08 * r} fill="#C9A24A" stroke={ink} strokeWidth={lw * 0.7} /></g>;
    case "shovel": return <g transform="rotate(90)">{/* ZERO: Akira's shovel - wooden shaft with a dark crack, iron blade, T grip */}
      <rect x={-0.07 * r} y={-2.6 * r} width={0.14 * r} height={2.9 * r} rx={0.05 * r} fill="#9A6A3E" stroke={ink} strokeWidth={lw} />
      <path d={`M ${-0.02 * r} ${-1.05 * r} l ${0.06 * r} ${0.16 * r} l ${-0.07 * r} ${0.14 * r} l ${0.07 * r} ${0.18 * r}`} fill="none" stroke="#2a160c" strokeWidth={lw * 0.9} strokeLinejoin="round" />
      <rect x={-0.26 * r} y={0.24 * r} width={0.52 * r} height={0.1 * r} rx={0.04 * r} fill="#9A6A3E" stroke={ink} strokeWidth={lw} />
      <path d={`M ${-0.32 * r} ${-2.55 * r} L ${0.32 * r} ${-2.55 * r} L ${0.28 * r} ${-3.25 * r} Q 0 ${-3.5 * r} ${-0.28 * r} ${-3.25 * r} Z`} fill="#8E96A6" stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${-0.16 * r} ${-2.7 * r} L ${-0.14 * r} ${-3.15 * r}`} stroke="#C8D0DC" strokeWidth={lw * 0.8} /></g>;
    case "staff": return <g transform="rotate(90)">{/* the Bone Rite staff: white bone shaft, knuckle joints, frost-blue crystal tip */}
      <rect x={-0.07 * r} y={-2.9 * r} width={0.14 * r} height={3.3 * r} rx={0.06 * r} fill="#EEE6D4" stroke={ink} strokeWidth={lw} />
      {[-0.6, -1.4, -2.2].map((y) => <ellipse key={y} cx={0} cy={y * r} rx={0.13 * r} ry={0.08 * r} fill="#F6F0E2" stroke={ink} strokeWidth={lw * 0.8} />)}
      <path d={`M 0 ${-3.6 * r} L ${0.2 * r} ${-3.05 * r} L 0 ${-2.85 * r} L ${-0.2 * r} ${-3.05 * r} Z`} fill="#BEE8FF" stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      <circle cx={0} cy={-3.2 * r} r={0.42 * r} fill="#BEE8FF" opacity={0.25} /></g>;
    case "lantern": case "lanternup": case "lanternout": {   /* ZERO: Dad's iron lantern - black iron cage, glass panes, a flame + warm glow (hangs from the bail, or held up by its base) */
      const lit = kind !== "lanternout", up = kind !== "lantern", y0 = up ? -1.25 * r : 0.28 * r, hh = 0.95 * r, w = 0.28 * r;
      return <g transform="rotate(-90)">
        {lit && <circle cx={0} cy={y0 + hh / 2} r={1.9 * r} fill="#FFB050" opacity={0.18} />}
        {lit && <circle cx={0} cy={y0 + hh / 2} r={1.0 * r} fill="#FFC870" opacity={0.22} />}
        {!up && <path d={`M ${-0.2 * r} ${y0} Q 0 ${-0.25 * r} ${0.2 * r} ${y0}`} fill="none" stroke={ink} strokeWidth={lw * 1.3} />}
        <path d={`M ${-w * 0.7} ${y0} L ${w * 0.7} ${y0} L ${w * 0.95} ${y0 + 0.12 * r} L ${-w * 0.95} ${y0 + 0.12 * r} Z`} fill="#2A2630" stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        <rect x={-w} y={y0 + 0.12 * r} width={2 * w} height={hh - 0.26 * r} fill={lit ? "#FFE2A0" : "#5A6070"} opacity={lit ? 0.9 : 0.7} stroke={ink} strokeWidth={lw} />
        {lit && <path d={`M 0 ${y0 + 0.28 * r} Q ${0.13 * r} ${y0 + 0.5 * r} 0 ${y0 + 0.62 * r} Q ${-0.13 * r} ${y0 + 0.5 * r} 0 ${y0 + 0.28 * r} Z`} fill="#FF9A30" />}
        {lit && <ellipse cx={0} cy={y0 + 0.52 * r} rx={0.05 * r} ry={0.08 * r} fill="#FFF6D0" />}
        {[-w, 0, w].map((x) => <path key={x} d={`M ${x} ${y0 + 0.12 * r} L ${x} ${y0 + hh - 0.14 * r}`} stroke="#2A2630" strokeWidth={lw * 1.1} />)}
        <rect x={-w * 1.1} y={y0 + hh - 0.16 * r} width={2.2 * w} height={0.16 * r} rx={0.03 * r} fill="#2A2630" stroke={ink} strokeWidth={lw} />
        {up && <path d={`M ${-0.2 * r} ${y0} Q 0 ${y0 - 0.45 * r} ${0.2 * r} ${y0}`} fill="none" stroke={ink} strokeWidth={lw * 1.3} />}
      </g>; }
    case "staffup": return <g transform="rotate(180)"><Prop kind="staff" r={r} ink={ink} sd={sd} /></g>;
    case "stick": return <g transform="rotate(90)"><rect x={-0.06 * r} y={-0.3 * r} width={0.12 * r} height={2.6 * r} rx={0.05 * r} fill="#9A7448" stroke={ink} strokeWidth={lw} /></g>;
    case "broom": return <g transform="rotate(90)"><rect x={-0.05 * r} y={-2.4 * r} width={0.1 * r} height={2.8 * r} fill="#8A6A44" stroke={ink} strokeWidth={lw} />
      <path d={`M ${-0.12 * r} ${-2.4 * r} L ${0.12 * r} ${-2.4 * r} L ${0.4 * r} ${-3.2 * r} L ${-0.4 * r} ${-3.2 * r} Z`} fill="#D8B868" stroke={ink} strokeWidth={lw} strokeLinejoin="round" /></g>;
    case "handkerchief": return <path d={`M 0 0 q ${0.3 * r} ${0.1 * r} ${0.2 * r} ${0.5 * r} q ${-0.2 * r} ${-0.05 * r} ${-0.35 * r} ${0.1 * r} Z`} fill="#F4F0E8" stroke={ink} strokeWidth={lw} />;
    case "hoop": return <g transform="rotate(-80)"><circle cx={0} cy={-0.45 * r} r={0.42 * r} fill="#F2ECE0" stroke="#8a5a2a" strokeWidth={0.09 * r} /><path d={`M ${-0.15 * r} ${-0.5 * r} q ${0.1 * r} ${-0.15 * r} ${0.25 * r} ${0.05 * r}`} fill="none" stroke="#C0303A" strokeWidth={0.06 * r} /><circle cx={0} cy={-0.45 * r} r={0.42 * r} fill="none" stroke={ink} strokeWidth={lw * 0.6} /></g>;
    case "lute": { // pear-shaped bowl at the strumming hand, neck up and across the body to the other hand, pegbox bent back
      const pear = `M ${0.62 * r} 0 C ${0.62 * r} ${0.5 * r} ${0.15 * r} ${0.62 * r} ${-0.2 * r} ${0.42 * r} C ${-0.42 * r} ${0.3 * r} ${-0.5 * r} ${0.12 * r} ${-0.5 * r} 0 C ${-0.5 * r} ${-0.12 * r} ${-0.42 * r} ${-0.3 * r} ${-0.2 * r} ${-0.42 * r} C ${0.15 * r} ${-0.62 * r} ${0.62 * r} ${-0.5 * r} ${0.62 * r} 0 Z`;
      return <g transform={`scale(${sd} 1) rotate(24) translate(${0.1 * r} ${0.05 * r})`}>
        <rect x={-2.05 * r} y={-0.09 * r} width={1.65 * r} height={0.18 * r} rx={0.04 * r} fill="#6a3e1e" stroke={ink} strokeWidth={lw * 0.8} />
        {[-1.95, -1.75, -1.55].map((x) => <path key={x} d={`M ${x * r} ${-0.09 * r} l 0 ${0.18 * r}`} stroke="#C8B48A" strokeWidth={0.02 * r} />)}
        <path d={`M ${-2.05 * r} ${-0.08 * r} L ${-2.45 * r} ${0.22 * r} L ${-2.36 * r} ${0.3 * r} L ${-2.0 * r} ${0.08 * r} Z`} fill="#5a3218" stroke={ink} strokeWidth={lw * 0.7} strokeLinejoin="round" />
        {[0.32, 0.6, 0.88].map((k) => <circle key={k} cx={(-2.05 - k * 0.38) * r} cy={(-0.06 + k * 0.3) * r} r={0.035 * r} fill="#F2E6C8" />)}
        <path d={pear} fill="#C88A44" stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        {[-0.25, 0, 0.25].map((y) => <path key={y} d={`M ${0.55 * r} ${y * 0.9 * r} Q ${0.1 * r} ${y * 1.6 * r} ${-0.45 * r} ${y * 0.7 * r}`} fill="none" stroke="#A86A30" strokeWidth={0.02 * r} />)}
        <circle cx={-0.05 * r} cy={0} r={0.17 * r} fill="#3a2418" stroke="#8a5a2a" strokeWidth={0.03 * r} />
        <circle cx={-0.05 * r} cy={0} r={0.09 * r} fill="none" stroke="#C8904A" strokeWidth={0.02 * r} strokeDasharray={`${0.03 * r} ${0.025 * r}`} />
        <rect x={0.3 * r} y={-0.16 * r} width={0.08 * r} height={0.32 * r} fill="#4a2a14" />
        {[-0.05, 0, 0.05].map((y) => <path key={y} d={`M ${0.34 * r} ${y * r} L ${-2.05 * r} ${y * r}`} stroke="#F4ECD8" strokeWidth={0.014 * r} />)}
      </g>; }
    case "luteN": return <g transform={`rotate(24) translate(${1.95 * r} 0)`}><Prop kind="lute" r={r} ink={ink} sd={1} /></g>;
    case "luteup": return <g transform="rotate(200)"><Prop kind="lute" r={r} ink={ink} sd={sd} /></g>;
    case "purse": return <g>{/* leather money purse sitting in the hand, drawstring + a coin peeking out */}
      <path d={`M ${-0.34 * r} ${-0.12 * r} Q ${-0.48 * r} ${-0.62 * r} 0 ${-0.68 * r} Q ${0.48 * r} ${-0.62 * r} ${0.34 * r} ${-0.12 * r} Q 0 ${0.02 * r} ${-0.34 * r} ${-0.12 * r} Z`} fill="#A8784A" stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${-0.16 * r} ${-0.66 * r} L ${-0.2 * r} ${-0.84 * r} L ${0.2 * r} ${-0.84 * r} L ${0.16 * r} ${-0.66 * r}`} fill="#9A6A3E" stroke={ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
      <path d={`M ${-0.2 * r} ${-0.7 * r} Q 0 ${-0.6 * r} ${0.2 * r} ${-0.7 * r}`} fill="none" stroke="#5a3218" strokeWidth={0.04 * r} />
      <ellipse cx={0.1 * r} cy={-0.88 * r} rx={0.12 * r} ry={0.05 * r} fill="#E8C050" stroke={ink} strokeWidth={lw * 0.6} />
      <path d={`M ${-0.22 * r} ${-0.4 * r} q ${0.06 * r} ${-0.12 * r} ${0.14 * r} ${-0.16 * r}`} fill="none" stroke="#C8986A" strokeWidth={0.04 * r} strokeLinecap="round" /></g>;
    case "trunk": { // travelling chest dragged by its end handle, trailing away from the body, one end lifted
      const w = 2.7 * r, h = 1.45 * r;
      return <g transform={`scale(${sd} 1) rotate(14)`}>
        <path d={`M 0 0 L ${0.12 * r} ${0.22 * r}`} stroke="#3a2418" strokeWidth={0.08 * r} strokeLinecap="round" />
        <g transform={`translate(${0.12 * r} ${0.22 * r})`}>
          <rect x={0} y={-0.1 * r} width={w} height={h} rx={0.08 * r} fill="#8A3A2A" stroke={ink} strokeWidth={lw} />
          <path d={`M 0 ${0.08 * r} Q ${w / 2} ${-0.42 * r} ${w} ${0.08 * r} L ${w} ${-0.04 * r} Q ${w / 2} ${-0.52 * r} 0 ${-0.04 * r} Z`} fill="#9A4A32" stroke={ink} strokeWidth={lw * 0.8} />
          <path d={`M 0 ${0.12 * r} L ${w} ${0.12 * r}`} stroke={ink} strokeWidth={lw * 0.7} />
          {[0.28, 0.72].map((k) => <rect key={k} x={k * w - 0.07 * r} y={-0.28 * r} width={0.14 * r} height={h + 0.18 * r} fill="#D8AC3C" stroke={ink} strokeWidth={lw * 0.5} />)}
          <rect x={w / 2 - 0.1 * r} y={0.02 * r} width={0.2 * r} height={0.22 * r} rx={0.03 * r} fill="#E8C050" stroke={ink} strokeWidth={lw * 0.5} />
        </g></g>; }
    case "bread": return <g><ellipse cx={0} cy={-0.18 * r} rx={0.32 * r} ry={0.2 * r} fill="#C8904A" stroke={ink} strokeWidth={lw} /><path d={`M ${-0.15 * r} ${-0.26 * r} l ${0.1 * r} ${0.1 * r} M ${0.02 * r} ${-0.3 * r} l ${0.1 * r} ${0.1 * r}`} stroke="#8a5a2a" strokeWidth={lw * 0.6} /></g>;
    case "reins": return <path d={`M ${-0.1 * r} 0 Q ${0.6 * r} ${0.3 * r} ${1.2 * r} 0`} fill="none" stroke="#3a2418" strokeWidth={0.06 * r} />;
    default: return null;
  }
};
const Arm: React.FC<{ pts: Pt[]; r: number; sleeve: string; sleeve2: string; cuff: string; skin: string; puff: boolean; wide: boolean; sd: number; ink: string; hand?: HandKind; prop?: PropKind; propAngle?: number }> = ({ pts, r, sleeve, sleeve2, cuff, skin, puff, wide, sd, ink, hand = "mitten", prop, propAngle = 0 }) => {
  const [s, e, h] = pts;
  const w1 = 0.31 * r, w2 = wide ? 0.36 * r : 0.26 * r, lw = 0.075 * r;
  const seg = (a: Pt, b: Pt, w: number, fill: string) => (
    <g>
      <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={ink} strokeWidth={w + 2 * lw} strokeLinecap="round" />
      <path d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} stroke={fill} strokeWidth={w} strokeLinecap="round" />
    </g>
  );
  // wrist: a little short of the hand centre so the mitten sits at the end of the sleeve
  const dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1, wr: Pt = [h[0] - (dx / L) * 0.16 * r, h[1] - (dy / L) * 0.16 * r];
  return (
    <g>
      {seg(e, wr, w2, sleeve2)}
      {seg(s, e, w1, sleeve)}
      {/* elbow crease */}
      <path d={`M ${e[0] - sd * 0.1 * r} ${e[1] - 0.02 * r} q ${sd * 0.08 * r} ${0.05 * r} ${sd * 0.16 * r} ${0.02 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.5} strokeLinecap="round" opacity={0.6} />
      {puff && <ellipse cx={s[0] + sd * 0.02 * r} cy={s[1] + 0.04 * r} rx={0.27 * r} ry={0.24 * r} fill={sleeve} stroke={ink} strokeWidth={lw} />}
      {puff && <path d={`M ${s[0] - 0.12 * r} ${s[1] - 0.12 * r} L ${s[0] - 0.08 * r} ${s[1] + 0.2 * r} M ${s[0] + 0.08 * r} ${s[1] - 0.14 * r} L ${s[0] + 0.1 * r} ${s[1] + 0.2 * r}`} stroke={cuff} strokeWidth={lw * 0.8} strokeLinecap="round" opacity={0.9} />}
      <circle cx={wr[0]} cy={wr[1]} r={(wide ? 0.2 : 0.15) * r} fill={cuff} stroke={ink} strokeWidth={lw * 0.8} />
      {prop && <g transform={`translate(${h[0]} ${h[1]}) rotate(${WORLD_PROPS.includes(prop) ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI + propAngle})`}><Prop kind={prop} r={r} ink={ink} sd={sd} /></g>}
      {hand === "point" && (() => { const a = Math.atan2(dy, dx), fx = h[0] + Math.cos(a) * 0.3 * r, fy = h[1] + Math.sin(a) * 0.3 * r; return <g><path d={`M ${h[0]} ${h[1]} L ${fx} ${fy}`} stroke={ink} strokeWidth={0.17 * r} strokeLinecap="round" /><path d={`M ${h[0]} ${h[1]} L ${fx} ${fy}`} stroke={skin} strokeWidth={0.08 * r} strokeLinecap="round" /></g>; })()}
      {hand === "fist" ? <circle cx={h[0]} cy={h[1]} r={0.16 * r} fill={skin} stroke={ink} strokeWidth={0.045 * r} />
        : <Mitten x={h[0]} y={h[1]} r={(hand === "open" || hand === "palmUp" ? 0.2 : 0.17) * r} fill={skin} ink={ink} arc={hand === "palmUp" ? 90 : sd < 0 ? 300 : 240} />}
    </g>
  );
};

export const TudorFigure: React.FC<TudorFigureProps> = ({ cx, cy, r, turn = 0, outfit, color, accent = "#C9A24A", under = "#E8DCCC", legs = "#3a3040", shoes = "#2a1e1a", skin = "#FFF0E6", head, hair = "none", hairColor, build = 1, armL, armR, holding, stride = 0, ink = I, royal, backHair, pendant, lean = 0, pitch = 0, headTilt = 0, headDx = 0, headDy = 0, legL, legR, lowerSq = 1, handL, handR, propL, propR, propAngle = 0, preg = 0, bodySq = 1, apron }) => {
  const k = build, lw = 0.075 * r, bx = cx + turn * r * 0.1;
  const sW = 0.78 * r * (0.86 + 0.14 * k);                 // half shoulder width
  const wW = 0.58 * r * k;                                  // half waist width
  const belly = Math.max(0, k - 1) * 0.75 * r;              // stout: torso bulges out at the belly
  const top = cy + 1.12 * r, waist = cy + 2.75 * r, foot = cy + 5.15 * r;
  const fill0 = color[0], fill1 = color[1];
  const neck = <rect x={bx - 0.11 * r} y={cy + 0.92 * r} width={0.22 * r} height={0.26 * r} fill={head.light.fill[1]} stroke={ink} strokeWidth={lw * 0.7} />;
  // torso: rounded shoulders, belly curve, flat-ish waist
  const torso = `M ${bx - sW + 0.22 * r} ${top} Q ${bx - sW} ${top} ${bx - sW} ${top + 0.3 * r} C ${bx - sW - belly * 0.2} ${top + 0.9 * r} ${bx - wW - belly} ${waist - 0.55 * r} ${bx - wW} ${waist} L ${bx + wW} ${waist} C ${bx + wW + belly} ${waist - 0.55 * r} ${bx + sW + belly * 0.2} ${top + 0.9 * r} ${bx + sW} ${top + 0.3 * r} Q ${bx + sW} ${top} ${bx + sW - 0.22 * r} ${top} Z`;
  // legs (tubes) with optional stride
  const legX = 0.2 * r * Math.sqrt(k), hipY = waist + 0.45 * r;
  const leg = (sd: number) => {
    const custom = sd < 0 ? legL : legR;
    if (custom) {
      const h0: Pt = [bx + sd * legX, hipY], kn: Pt = [h0[0] + sd * custom[0][0] * r, h0[1] + custom[0][1] * r], ft: Pt = [h0[0] + sd * custom[1][0] * r, h0[1] + custom[1][1] * r];
      const d = `M ${h0[0]} ${h0[1]} L ${kn[0]} ${kn[1]} L ${ft[0]} ${ft[1]}`;
      return (<g key={"leg" + sd}><path d={d} fill="none" stroke={ink} strokeWidth={0.3 * r} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={legs} strokeWidth={0.18 * r} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={ft[0] + sd * 0.06 * r} cy={ft[1] + 0.06 * r} rx={0.2 * r} ry={0.1 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.8} /></g>);
    }
    const sw = stride * sd * 0.35 * r, x0 = bx + sd * legX, x1 = x0 + sw;
    return (
      <g key={"leg" + sd}>
        <path d={`M ${x0} ${hipY} L ${x1} ${foot - 0.12 * r}`} stroke={ink} strokeWidth={0.3 * r * Math.sqrt(k)} strokeLinecap="round" />
        <path d={`M ${x0} ${hipY} L ${x1} ${foot - 0.12 * r}`} stroke={legs} strokeWidth={0.18 * r * Math.sqrt(k) * (k > 1.2 ? 1.25 : 1)} strokeLinecap="round" />
        <ellipse cx={x1 + sd * 0.06 * r} cy={foot - 0.06 * r} rx={0.2 * r} ry={0.1 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.8} />
      </g>
    );
  };
  const aL = armL ?? tudorArm(-1, cx, cy, r, k, turn), aR = armR ?? tudorArm(1, cx, cy, r, k, turn);
  const wide = outfit !== "doublet" && outfit !== "tunic";
  const sleeve = fill1, sleeve2 = outfit === "gown" ? fill0 : fill1;
  const cuff = outfit === "robe" ? accent : outfit === "tunic" || outfit === "dress" ? fill1 : "#F2ECE2";
  const armProps = { r, sleeve, sleeve2, cuff, skin, puff: outfit === "doublet" || outfit === "gown", wide, ink, propAngle };
  const far = Math.abs(turn) > 0.3 ? (turn > 0 ? -1 : 1) : 0;   // far arm goes behind the torso in 3/4 view
  // a hand raised to the face (drinking, cheeks, giggling) goes IN FRONT of the head so the cup / hand reads
  const atFace = (sd: -1 | 1) => { const h = (sd < 0 ? aL : aR)[2]; return h[1] < cy + 0.95 * r && Math.abs(h[0] - cx) < 1.3 * r; };
  const armEl = (sd: -1 | 1) => <Arm key={"arm" + sd} pts={sd < 0 ? aL : aR} sd={sd} {...armProps} hand={sd < 0 ? handL : handR} prop={sd < 0 ? propL : propR} />;
  const hipPivot = cy + 3.2 * r;
  const upperT = `rotate(${lean} ${bx} ${hipPivot}) translate(0 ${waist * pitch * 0.22}) scale(1 ${1 - 0.22 * pitch})`;

  // lower body per outfit
  let lower: React.ReactNode = null, torsoDetail: React.ReactNode = null;
  if (outfit === "doublet") {
    const pep = wW + belly * 0.5;
    lower = (
      <g>
        {leg(-1)}{leg(1)}
        {/* trunk hose: puffed panes */}
        <path d={`M ${bx - pep * 0.92} ${waist + 0.15 * r} C ${bx - pep * 1.25} ${waist + 0.55 * r} ${bx - pep * 1.05} ${hipY + 0.35 * r} ${bx - pep * 0.55} ${hipY + 0.32 * r} L ${bx + pep * 0.55} ${hipY + 0.32 * r} C ${bx + pep * 1.05} ${hipY + 0.35 * r} ${bx + pep * 1.25} ${waist + 0.55 * r} ${bx + pep * 0.92} ${waist + 0.15 * r} Z`} fill={fill1} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        {[-0.5, 0, 0.5].map((f) => <path key={f} d={`M ${bx + f * pep} ${waist + 0.3 * r} L ${bx + f * pep * 1.05} ${hipY + 0.25 * r}`} stroke={accent} strokeWidth={lw * 0.9} strokeLinecap="round" opacity={0.8} />)}
        {/* peplum skirt of the doublet */}
        <path d={`M ${bx - wW} ${waist - 0.02 * r} L ${bx - pep - 0.14 * r} ${waist + 0.42 * r} L ${bx + pep + 0.14 * r} ${waist + 0.42 * r} L ${bx + wW} ${waist - 0.02 * r} Z`} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        {[-0.45, 0.45].map((f) => <path key={"pt" + f} d={`M ${bx + f * wW} ${waist + 0.02 * r} L ${bx + f * (pep + 0.1 * r)} ${waist + 0.4 * r}`} stroke={ink} strokeWidth={lw * 0.55} opacity={0.7} />)}
      </g>
    );
    torsoDetail = (
      <g>
        <path d={`M ${bx} ${top + 0.12 * r} L ${bx} ${waist}`} stroke={accent} strokeWidth={lw * 0.9} />
        {[0.38, 0.72, 1.06, 1.4].map((f) => <circle key={f} cx={bx} cy={top + f * r} r={0.055 * r} fill={accent} stroke={ink} strokeWidth={lw * 0.35} />)}
        {/* belt + buckle */}
        <rect x={bx - wW - belly * 0.15} y={waist - 0.16 * r} width={2 * (wW + belly * 0.15)} height={0.16 * r} fill="#2a1a14" stroke={ink} strokeWidth={lw * 0.6} />
        <rect x={bx - 0.09 * r} y={waist - 0.18 * r} width={0.18 * r} height={0.2 * r} rx={0.03 * r} fill={accent} stroke={ink} strokeWidth={lw * 0.5} />
        {/* small white ruff at the neck */}
        <path d={`M ${bx - 0.3 * r} ${top + 0.02 * r} ${[...Array(6)].map((_, i) => `Q ${bx - 0.25 * r + i * 0.1 * r} ${top + 0.14 * r} ${bx - 0.2 * r + i * 0.1 * r} ${top + 0.02 * r}`).join(" ")} L ${bx + 0.3 * r} ${top - 0.04 * r} L ${bx - 0.3 * r} ${top - 0.04 * r} Z`} fill="#F4F0E8" stroke={ink} strokeWidth={lw * 0.55} strokeLinejoin="round" />
      </g>
    );
  } else if (outfit === "gown") {
    const hemW = wW + 0.72 * r * Math.sqrt(k) + belly * 0.4, hem = foot - 0.02 * r;
    lower = (
      <g>
        {/* shoe tips under the hem */}
        {[-1, 1].map((sd) => <ellipse key={sd} cx={bx + sd * 0.22 * r} cy={foot - 0.04 * r} rx={0.17 * r} ry={0.09 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.8} />)}
        {/* bell skirt */}
        <path d={`M ${bx - wW} ${waist - 0.05 * r} C ${bx - wW - 0.25 * r - belly * 0.5} ${waist + 0.6 * r} ${bx - hemW + 0.05 * r} ${hem - 0.9 * r} ${bx - hemW} ${hem - 0.08 * r} Q ${bx} ${hem + 0.14 * r} ${bx + hemW} ${hem - 0.08 * r} C ${bx + hemW - 0.05 * r} ${hem - 0.9 * r} ${bx + wW + 0.25 * r + belly * 0.5} ${waist + 0.6 * r} ${bx + wW} ${waist - 0.05 * r} Z`} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        {/* front panel (kirtle) */}
        <path d={`M ${bx - 0.08 * r} ${waist} L ${bx - 0.42 * r * Math.sqrt(k)} ${hem + 0.02 * r} Q ${bx} ${hem + 0.1 * r} ${bx + 0.42 * r * Math.sqrt(k)} ${hem + 0.02 * r} L ${bx + 0.08 * r} ${waist} Z`} fill={under} stroke={ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
        {/* hem trim + soft folds */}
        <path d={`M ${bx - hemW + 0.04 * r} ${hem - 0.26 * r} Q ${bx} ${hem - 0.06 * r} ${bx + hemW - 0.04 * r} ${hem - 0.26 * r}`} fill="none" stroke={accent} strokeWidth={0.1 * r} strokeLinecap="round" />
        {[-1, 1].map((sd) => <path key={"fo" + sd} d={`M ${bx + sd * (wW + 0.02 * r)} ${waist + 0.4 * r} Q ${bx + sd * (wW + 0.35 * r)} ${waist + 1.2 * r} ${bx + sd * (hemW * 0.72)} ${hem - 0.35 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.5} strokeLinecap="round" opacity={0.45} />)}
      </g>
    );
    torsoDetail = (
      <g>
        {/* square neckline: white chemise edge + trim */}
        <path d={`M ${bx - 0.42 * r} ${top + 0.02 * r} L ${bx - 0.38 * r} ${top + 0.36 * r} L ${bx + 0.38 * r} ${top + 0.36 * r} L ${bx + 0.42 * r} ${top + 0.02 * r} Z`} fill={head.light.fill[0]} stroke={accent} strokeWidth={0.07 * r} strokeLinejoin="round" />
        {/* laced bodice front */}
        {[0.6, 0.85, 1.1].map((f) => <path key={f} d={`M ${bx - 0.1 * r} ${top + f * r} L ${bx + 0.1 * r} ${top + (f + 0.12) * r} M ${bx + 0.1 * r} ${top + f * r} L ${bx - 0.1 * r} ${top + (f + 0.12) * r}`} stroke={accent} strokeWidth={lw * 0.5} strokeLinecap="round" />)}
        {/* girdle at the waist with a hanging chain */}
        <path d={`M ${bx - wW - belly * 0.1} ${waist - 0.06 * r} Q ${bx} ${waist + 0.1 * r} ${bx + wW + belly * 0.1} ${waist - 0.06 * r}`} fill="none" stroke={accent} strokeWidth={0.08 * r} strokeLinecap="round" />
        {[...Array(5)].map((_, i) => <circle key={"ch" + i} cx={bx + 0.02 * r} cy={waist + 0.12 * r + i * 0.2 * r} r={0.045 * r} fill={accent} />)}
      </g>
    );
  } else if (outfit === "tunic") {
    // ZERO villager: plain hip-length tunic over trousers + boots, rope/leather belt, no Tudor trim
    const hemW = wW + 0.22 * r + belly * 0.4, hem = waist + 0.78 * r;
    lower = (
      <g>
        {leg(-1)}{leg(1)}
        <path d={`M ${bx - wW} ${waist - 0.05 * r} L ${bx - hemW} ${hem} Q ${bx} ${hem + 0.08 * r} ${bx + hemW} ${hem} L ${bx + wW} ${waist - 0.05 * r} Z`} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        <path d={`M ${bx + hemW * 0.55} ${waist + 0.1 * r} L ${bx + hemW * 0.8} ${hem - 0.04 * r}`} stroke={fill1} strokeWidth={0.14 * r} strokeLinecap="round" opacity={0.8} />
      </g>
    );
    torsoDetail = (
      <g>
        <path d={`M ${bx - 0.24 * r} ${top + 0.02 * r} Q ${bx} ${top + 0.3 * r} ${bx + 0.24 * r} ${top + 0.02 * r}`} fill="none" stroke={fill1} strokeWidth={0.09 * r} strokeLinecap="round" />
        <rect x={bx - wW - belly * 0.15} y={waist - 0.15 * r} width={2 * (wW + belly * 0.15)} height={0.15 * r} fill={accent} stroke={ink} strokeWidth={lw * 0.55} />
      </g>
    );
  } else if (outfit === "dress") {
    // ZERO villager woman / girl: plain long A-line dress, round neck, soft fold
    const hemW = wW + 0.55 * r * Math.sqrt(k) + belly * 0.4, hem = foot - 0.06 * r;
    lower = (
      <g>
        {[-1, 1].map((sd) => <ellipse key={sd} cx={bx + sd * 0.2 * r} cy={foot - 0.04 * r} rx={0.16 * r} ry={0.09 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.8} />)}
        <path d={`M ${bx - wW} ${waist - 0.05 * r} L ${bx - hemW} ${hem} Q ${bx} ${hem + 0.12 * r} ${bx + hemW} ${hem} L ${bx + wW} ${waist - 0.05 * r} Z`} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        <path d={`M ${bx + wW * 0.7} ${waist + 0.3 * r} L ${bx + hemW * 0.62} ${hem - 0.1 * r}`} stroke={fill1} strokeWidth={0.16 * r} strokeLinecap="round" opacity={0.75} />
        <path d={`M ${bx - wW * 0.3} ${waist + 0.6 * r} L ${bx - hemW * 0.35} ${hem - 0.2 * r}`} stroke={ink} strokeWidth={lw * 0.45} strokeLinecap="round" opacity={0.35} />
      </g>
    );
    torsoDetail = <g><path d={`M ${bx - 0.26 * r} ${top + 0.02 * r} Q ${bx} ${top + 0.32 * r} ${bx + 0.26 * r} ${top + 0.02 * r}`} fill={head.light.fill[0]} stroke={ink} strokeWidth={lw * 0.6} />
      <path d={`M ${bx - wW} ${waist - 0.06 * r} L ${bx + wW} ${waist - 0.06 * r}`} stroke={accent} strokeWidth={0.1 * r} strokeLinecap="round" /></g>;
  } else {
    // robe (scholar / tutor): long gown to the shins, contrasting facings
    const hemW = wW + 0.4 * r, hem = foot - 0.55 * r;
    lower = (
      <g>
        {leg(-1)}{leg(1)}
        <path d={`M ${bx - wW} ${waist - 0.05 * r} L ${bx - hemW} ${hem} Q ${bx} ${hem + 0.1 * r} ${bx + hemW} ${hem} L ${bx + wW} ${waist - 0.05 * r} Z`} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
        {[-1, 1].map((sd) => <path key={sd} d={`M ${bx + sd * 0.14 * r} ${waist} L ${bx + sd * 0.2 * r} ${hem + 0.04 * r}`} stroke={accent} strokeWidth={0.12 * r} />)}
      </g>
    );
    torsoDetail = <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${bx + sd * 0.3 * r} ${top + 0.02 * r} L ${bx + sd * 0.14 * r} ${waist}`} stroke={accent} strokeWidth={0.12 * r} />)}</g>;
  }

  const hairBack = backHair && (
    <path d={`M ${cx - 0.98 * r + turn * r * 0.3} ${cy - 0.1 * r} C ${cx - 1.25 * r} ${cy + 1.2 * r} ${cx - 1.15 * r} ${cy + 2.0 * r} ${cx - 0.95 * r} ${cy + 2.5 * r} Q ${cx - 0.82 * r} ${cy + 2.38 * r} ${cx - 0.72 * r} ${cy + 2.55 * r} Q ${cx - 0.6 * r} ${cy + 2.35 * r} ${cx - 0.45 * r} ${cy + 2.2 * r} L ${cx + 0.45 * r} ${cy + 2.2 * r} Q ${cx + 0.6 * r} ${cy + 2.35 * r} ${cx + 0.72 * r} ${cy + 2.55 * r} Q ${cx + 0.82 * r} ${cy + 2.38 * r} ${cx + 0.95 * r} ${cy + 2.5 * r} C ${cx + 1.15 * r} ${cy + 2.0 * r} ${cx + 1.25 * r} ${cy + 1.2 * r} ${cx + 0.98 * r + turn * r * 0.3} ${cy - 0.1 * r} Z`} fill={backHair} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
  );
  return (
    <g>
      <g transform={lowerSq !== 1 ? `translate(0 ${waist * (1 - lowerSq)}) scale(1 ${lowerSq})` : undefined}>{lower}</g>
      <g transform={upperT}>
      <g transform={`translate(${headDx * r} ${(headDy + pitch * 0.55) * r})`}><g transform={`translate(${cx} ${cy}) scale(1 ${1 / (1 - 0.22 * pitch)}) translate(${-cx} ${-cy})`}>{hairBack}</g></g>
      {far !== 0 && armEl(far as -1 | 1)}
      <path d={torso} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      {/* side shading of the torso (Miko: darker flank) */}
      <path d={`M ${bx + sW - 0.12 * r} ${top + 0.35 * r} C ${bx + sW - 0.1 * r + belly * 0.1} ${top + 0.9 * r} ${bx + wW + belly * 0.8 - 0.1 * r} ${waist - 0.5 * r} ${bx + wW - 0.06 * r} ${waist - 0.05 * r}`} fill="none" stroke={fill1} strokeWidth={0.16 * r} strokeLinecap="round" opacity={0.8} />
      {torsoDetail}
      {apron && (() => { const ah = outfit === "dress" ? foot - 1.1 * r : waist + 1.05 * r, aw = wW * 0.78;
        return <g><path d={`M ${bx - aw * 0.62} ${top + 0.55 * r} L ${bx + aw * 0.62} ${top + 0.55 * r} L ${bx + aw * 0.7} ${waist - 0.1 * r} L ${bx + aw * 1.05} ${ah} L ${bx - aw * 1.05} ${ah} L ${bx - aw * 0.7} ${waist - 0.1 * r} Z`} fill={apron} stroke={ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
          <path d={`M ${bx - aw * 0.62} ${top + 0.55 * r} L ${bx - sW * 0.6} ${top + 0.05 * r} M ${bx + aw * 0.62} ${top + 0.55 * r} L ${bx + sW * 0.6} ${top + 0.05 * r}`} stroke={apron} strokeWidth={0.08 * r} />
          <path d={`M ${bx - aw * 0.75} ${waist - 0.08 * r} L ${bx + aw * 0.75} ${waist - 0.08 * r}`} stroke="#C8BCA4" strokeWidth={0.07 * r} />
          <path d={`M ${bx + aw * 0.4} ${waist + 0.2 * r} L ${bx + aw * 0.55} ${ah - 0.1 * r}`} stroke="#D8CCB4" strokeWidth={0.06 * r} opacity={0.8} />
          <rect x={bx - 0.13 * r} y={waist + 0.15 * r} width={0.26 * r} height={0.24 * r} rx={0.03 * r} fill="#B89A70" stroke={ink} strokeWidth={lw * 0.5} /></g>; })()}
      {preg > 0 && (() => {
        // a pregnant belly is part of the dress: it bulges out past the torso on the side she faces (3/4 view), a little on
        // both sides from the front; only the outer curve gets an ink line, the front gets a soft highlight (no disc)
        const yT = top + 1.05 * r, yB = waist + 0.75 * r, sides: number[] = [-1, 1];
        return <g>{sides.map((sd) => { const k = preg * (0.22 + 0.78 * Math.max(0, Math.min(1, (sd * turn) / 0.6))), xo = bx + sd * (wW + belly + 0.55 * r * k), xi = bx + sd * wW * 0.6;
            const d = `M ${xi} ${yT} L ${bx + sd * sW * 0.92} ${yT} C ${xo} ${yT + 0.25 * r} ${xo + sd * 0.05 * r} ${yB - 0.45 * r} ${bx + sd * (wW + 0.28 * r)} ${yB} L ${xi} ${yB} Z`;
            const edge = `M ${bx + sd * sW * 0.92} ${yT} C ${xo} ${yT + 0.25 * r} ${xo + sd * 0.05 * r} ${yB - 0.45 * r} ${bx + sd * (wW + 0.28 * r)} ${yB}`;
            return <g key={sd}><path d={d} fill={fill0} /><path d={edge} fill="none" stroke={ink} strokeWidth={lw} strokeLinecap="round" /></g>; })}
          <ellipse cx={bx + turn * 0.45 * r} cy={waist - 0.05 * r} rx={0.42 * r * preg} ry={0.34 * r * preg} fill="#FFFFFF" opacity={0.14} />
          <path d={`M ${bx + turn * 0.3 * r - 0.5 * r * preg} ${waist + 0.32 * r} Q ${bx + turn * 0.4 * r} ${waist + 0.5 * r} ${bx + turn * 0.3 * r + 0.5 * r * preg} ${waist + 0.32 * r}`} fill="none" stroke={fill1} strokeWidth={0.1 * r} strokeLinecap="round" opacity={0.6} /></g>; })()}
      {royal && (() => {
        const gW = sW + 0.28 * r, gHem = cy + 4.25 * r, oW = wW + belly + 0.42 * r;
        return (<g>
          {/* two open front panels of the overgown, hanging from the shoulders to the knees */}
          {[-1, 1].map((sd) => <path key={"og" + sd} d={`M ${bx + sd * 0.3 * r} ${top - 0.02 * r} L ${bx + sd * gW} ${top + 0.12 * r} C ${bx + sd * (gW + 0.12 * r)} ${top + 1.2 * r} ${bx + sd * (oW + 0.1 * r)} ${gHem - 0.8 * r} ${bx + sd * (oW + 0.12 * r)} ${gHem} L ${bx + sd * (oW - 0.38 * r)} ${gHem + 0.04 * r} C ${bx + sd * (oW - 0.5 * r)} ${gHem - 1.0 * r} ${bx + sd * 0.5 * r} ${top + 1.0 * r} ${bx + sd * 0.3 * r} ${top - 0.02 * r} Z`} fill={royal.gown} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />)}
          {/* fur facings down the front edges */}
          {[-1, 1].map((sd) => <path key={"ff" + sd} d={`M ${bx + sd * 0.32 * r} ${top + 0.02 * r} C ${bx + sd * 0.5 * r} ${top + 1.0 * r} ${bx + sd * (oW - 0.48 * r)} ${gHem - 1.0 * r} ${bx + sd * (oW - 0.36 * r)} ${gHem}`} fill="none" stroke={royal.fur} strokeWidth={0.2 * r} strokeLinecap="round" />)}
        </g>);
      })()}
      {neck}
      {pendant && (<g>
        <path d={`M ${bx - 0.3 * r} ${top + 0.02 * r} Q ${bx} ${top + 0.34 * r} ${bx + 0.3 * r} ${top + 0.02 * r}`} fill="none" stroke="#F4EEE4" strokeWidth={0.05 * r} strokeDasharray={`${0.05 * r} ${0.03 * r}`} strokeLinecap="round" />
        <text x={bx} y={top + 0.36 * r} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={0.3 * r} fill="#D8AC3C" stroke={ink} strokeWidth={0.015 * r}>{pendant}</text>
      </g>)}
      {far !== -1 && !atFace(-1) && armEl(-1)}
      {far !== 1 && !atFace(1) && armEl(1)}
      {royal && (() => { const gW = sW + 0.28 * r; return (<g>
          {/* big fur collar over the shoulders */}
          <path d={`M ${bx - gW - 0.06 * r} ${top + 0.22 * r} Q ${bx - gW} ${top - 0.2 * r} ${bx - 0.3 * r} ${top - 0.12 * r} Q ${bx} ${top + 0.12 * r} ${bx + 0.3 * r} ${top - 0.12 * r} Q ${bx + gW} ${top - 0.2 * r} ${bx + gW + 0.06 * r} ${top + 0.22 * r} Q ${bx + gW - 0.2 * r} ${top + 0.42 * r} ${bx + 0.42 * r} ${top + 0.3 * r} Q ${bx} ${top + 0.42 * r} ${bx - 0.42 * r} ${top + 0.3 * r} Q ${bx - gW + 0.2 * r} ${top + 0.42 * r} ${bx - gW - 0.06 * r} ${top + 0.22 * r} Z`} fill={royal.fur} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
          {/* gold collar chain with a pendant */}
          <path d={`M ${bx - 0.55 * r} ${top + 0.3 * r} Q ${bx} ${top + 0.95 * r} ${bx + 0.55 * r} ${top + 0.3 * r}`} fill="none" stroke={accent} strokeWidth={0.07 * r} strokeDasharray={`${0.09 * r} ${0.04 * r}`} />
          <circle cx={bx} cy={top + 0.68 * r} r={0.1 * r} fill={accent} stroke={ink} strokeWidth={lw * 0.5} />
      </g>); })()}
      {holding}
      {(() => { const hx = cx + headDx * r, hc = cy + (headDy + pitch * 0.55) * r, ys = (1 - 0.22 * pitch) * bodySq;
        return <g transform={`translate(${hx} ${hc}) scale(${Math.sqrt(bodySq)} ${1 / ys}) translate(${-hx} ${-hc})`}>
          <MikoHead cx={hx} cy={hc} r={r} turn={turn} ink={ink} {...head} tilt={(head.tilt ?? 0) + headTilt + 15 * pitch * (turn >= 0 ? 1 : -1)} hair={hair !== "none" ? <RomanHair kind={hair} color={hairColor} /> : head.hair} /></g>; })()}
      {far !== -1 && atFace(-1) && armEl(-1)}
      {far !== 1 && atFace(1) && armEl(1)}
      </g>
    </g>
  );
};
