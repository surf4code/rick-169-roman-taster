import React from "react";
import { MK } from "./kit";
import { MikoHead, HeadProps, Mitten, Sleeve, MomHair } from "./chars";

/**
 * Roman cast for the preview, built on the Miko library (same head, same proportions, same ink and light rules).
 * Outfits: tunic (belted), toga (white + purple sash), stola (long dress), cuirass (guard).
 * Hair: short cap (father), side tufts (scribe/bald), laurel (emperor), mom bun, helmet (guard).
 */
const I = MK.ink;
let _u = 0;

export type Outfit = "tunic" | "toga" | "stola" | "cuirass" | "doublet" | "gown" | "robe";
export type HairKind = "short" | "tufts" | "laurel" | "bun" | "helmet" | "none" | "frenchhood" | "coif" | "flatcap" | "crown" | "girl" | "gable" | "feathercap" | "soldiercap" | "parted" | "mitre" | "zucchetto";

/** hair in unit head space (r = 1, centre 0,0) */
export const RomanHair: React.FC<{ kind: HairKind; color?: string; turn?: number }> = ({ kind, color = "#3a2a2a", turn = 0 }) => {
  const t = turn * 0.8;
  switch (kind) {
    case "short":
      return <path d={`M -1.02 -0.05 C -1.08 -0.8 -0.55 -1.18 0.05 -1.16 C 0.62 -1.14 1.08 -0.78 1.02 -0.05 C 0.9 -0.35 ${0.62 + t * 0.3} -0.58 ${0.25 + t} -0.6 C ${0.0 + t} -0.5 ${-0.35 + t} -0.62 ${-0.6 + t * 0.4} -0.5 C -0.85 -0.4 -0.98 -0.25 -1.02 -0.05 Z`} fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
    case "tufts":
      return (
        <g>
          <path d="M -1.03 -0.05 C -1.12 -0.32 -0.98 -0.55 -0.78 -0.6 C -0.84 -0.36 -0.82 -0.18 -0.86 0.08 Z" fill={color} stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M 1.03 -0.05 C 1.12 -0.32 0.98 -0.55 0.78 -0.6 C 0.84 -0.36 0.82 -0.18 0.86 0.08 Z" fill={color} stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -0.4 -0.86 Q -0.1 -0.95 0.2 -0.9" fill="none" stroke="#FFFFFF" strokeWidth={0.05} opacity={0.5} strokeLinecap="round" />
        </g>
      );
    case "laurel":
      return (
        <g>
          <path d={`M -1.02 -0.1 C -1.06 -0.75 -0.55 -1.12 0.02 -1.1 C 0.6 -1.08 1.06 -0.75 1.02 -0.1 C 0.88 -0.4 0.5 -0.62 0.02 -0.62 C -0.48 -0.62 -0.86 -0.42 -1.02 -0.1 Z`} fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -0.98 -0.38 Q 0 -0.82 0.98 -0.38" fill="none" stroke="#6BA83F" strokeWidth={0.1} strokeLinecap="round" />
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={k * 0.21} cy={-0.62 + Math.abs(k) * 0.06 + (Math.abs(k) > 3 ? 0.05 : 0)} rx={0.11} ry={0.05} fill="#7FBF4A" stroke={I} strokeWidth={0.02} transform={`rotate(${k * 11} ${k * 0.21} ${-0.62 + Math.abs(k) * 0.06})`} />)}
        </g>
      );
    case "bun":
      return <MomHair color={color} light="#8a5a4a" turn={turn} />;
    case "frenchhood": // Tudor lady: dark hair parted, crescent hood with a pearl band, black veil behind
      return (
        <g>
          <path d="M -1.12 0.95 L -1.1 0.0 C -1.25 -0.85 -0.7 -1.34 0 -1.34 C 0.7 -1.34 1.25 -0.85 1.1 0.0 L 1.12 0.95 L 0.9 0.95 L 0.93 0.0 C 1.0 -0.72 0.6 -1.1 0 -1.1 C -0.6 -1.1 -1.0 -0.72 -0.93 0.0 L -0.9 0.95 Z" fill="#1E1626" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d={`M -0.98 -0.05 C -1.0 -0.75 -0.5 -1.08 0 -1.08 C 0.5 -1.08 1.0 -0.75 0.98 -0.05 C 0.8 -0.45 0.42 -0.62 ${t} -0.6 C -0.42 -0.62 -0.8 -0.45 -0.98 -0.05 Z`} fill={color} stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -1.06 -0.2 C -0.9 -1.18 0.9 -1.18 1.06 -0.2" fill="none" stroke="#C9A24A" strokeWidth={0.12} strokeLinecap="round" />
          {[-0.85, -0.55, -0.2, 0.2, 0.55, 0.85].map((x, i) => <circle key={i} cx={x} cy={-0.98 + Math.abs(x) * 0.62 + (Math.abs(x) > 0.7 ? 0.1 : 0)} r={0.045} fill="#F4EEE4" stroke={I} strokeWidth={0.012} />)}
        </g>
      );
    case "coif": // plain white linen cap (midwife, servants, little girls)
      return (
        <g>
          <path d="M -1.06 0.15 C -1.18 -0.75 -0.6 -1.2 0 -1.2 C 0.6 -1.2 1.18 -0.75 1.06 0.15 C 0.98 0.3 0.9 0.32 0.86 0.2 C 0.84 -0.35 0.5 -0.66 0 -0.66 C -0.5 -0.66 -0.84 -0.35 -0.86 0.2 C -0.9 0.32 -0.98 0.3 -1.06 0.15 Z" fill="#F2EEE6" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -0.7 -0.9 C -0.3 -1.05 0.3 -1.05 0.7 -0.9" fill="none" stroke="#CFC6BA" strokeWidth={0.04} />
        </g>
      );
    case "flatcap": // Tudor bonnet: black flat cap, slight tilt, short dark hair under
      return (
        <g>
          <path d="M -1.02 -0.05 C -1.1 -0.78 -0.62 -1.04 0 -1.04 C 0.62 -1.04 1.1 -0.78 1.02 -0.05 C 0.85 -0.35 0.45 -0.5 0 -0.5 C -0.45 -0.5 -0.85 -0.35 -1.02 -0.05 Z" fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          {/* the cap itself replaces the top of the head: a soft crown down to the hair, so no bare head shows under the brim */}
          <path d="M -1.05 -0.5 C -1.12 -0.98 -0.62 -1.12 0 -1.12 C 0.62 -1.12 1.12 -0.98 1.05 -0.5 Q 0.55 -0.7 0 -0.72 Q -0.55 -0.7 -1.05 -0.5 Z" fill="#15121C" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <ellipse cx={0.05} cy={-0.92} rx={1.08} ry={0.2} fill="#15121C" stroke={I} strokeWidth={0.04} transform="rotate(-6 0 -0.92)" />
          <path d="M -0.55 -1.02 C -0.2 -1.22 0.35 -1.22 0.7 -1.02 L 0.6 -0.96 C 0.25 -1.1 -0.2 -1.1 -0.48 -0.98 Z" fill="#15121C" stroke={I} strokeWidth={0.035} transform="rotate(-6 0 -0.92)" />
          <circle cx={0.62} cy={-1.0} r={0.06} fill="#C9A24A" />
        </g>
      );
    case "mitre": // the Pope: tall white mitre with gold bands over short white hair
      return (
        <g>
          <path d="M -1.02 -0.05 C -1.1 -0.7 -0.62 -0.95 0 -0.95 C 0.62 -0.95 1.1 -0.7 1.02 -0.05 C 0.85 -0.35 0.45 -0.5 0 -0.5 C -0.45 -0.5 -0.85 -0.35 -1.02 -0.05 Z" fill="#E8E4DC" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -1.04 -0.48 C -1.1 -0.95 -0.6 -1.1 0 -1.1 C 0.6 -1.1 1.1 -0.95 1.04 -0.48 Q 0.55 -0.66 0 -0.68 Q -0.55 -0.66 -1.04 -0.48 Z" fill="#F4F0E6" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -0.82 -0.72 C -0.9 -1.4 -0.5 -1.95 0 -2.3 C 0.5 -1.95 0.9 -1.4 0.82 -0.72 Q 0 -0.86 -0.82 -0.72 Z" fill="#F4F0E6" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -0.8 -0.9 Q 0 -1.04 0.8 -0.9" fill="none" stroke="#D8AC3C" strokeWidth={0.12} />
          <path d="M 0 -0.95 L 0 -2.2" stroke="#D8AC3C" strokeWidth={0.12} />
          <path d="M -0.18 -1.55 L 0.18 -1.55 M 0 -1.75 L 0 -1.35" stroke="#B21E2E" strokeWidth={0.07} />
        </g>
      );
    case "zucchetto": // cardinal / cleric: small red skullcap over short grey hair
      return (
        <g>
          <path d="M -1.02 -0.05 C -1.1 -0.78 -0.62 -1.04 0 -1.04 C 0.62 -1.04 1.1 -0.78 1.02 -0.05 C 0.85 -0.35 0.45 -0.5 0 -0.5 C -0.45 -0.5 -0.85 -0.35 -1.02 -0.05 Z" fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -1.04 -0.5 C -1.1 -0.98 -0.6 -1.12 0 -1.12 C 0.6 -1.12 1.1 -0.98 1.04 -0.5 Q 0.55 -0.7 0 -0.72 Q -0.55 -0.7 -1.04 -0.5 Z" fill={color} stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -0.6 -0.95 C -0.4 -1.2 0.4 -1.2 0.6 -0.95 Q 0 -1.02 -0.6 -0.95 Z" fill="#B21E2E" stroke={I} strokeWidth={0.04} />
        </g>
      );
    case "crown":
      return (
        <g>
          {/* real hair under the crown, not a wig: a centre parting, two soft swoops over the temples, a few strand lines */}
          <path d="M -1.0 -0.1 C -1.04 -0.7 -0.6 -0.98 0 -0.98 C 0.6 -0.98 1.04 -0.7 1.0 -0.1 C 0.9 -0.32 0.62 -0.48 0.16 -0.5 Q 0.05 -0.54 0 -0.64 Q -0.05 -0.54 -0.16 -0.5 C -0.62 -0.48 -0.9 -0.32 -1.0 -0.1 Z" fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M 0.02 -0.62 C 0.3 -0.6 0.66 -0.5 0.86 -0.22 M -0.02 -0.62 C -0.3 -0.6 -0.66 -0.5 -0.86 -0.22 M 0.5 -0.56 Q 0.8 -0.42 0.93 -0.12 M -0.5 -0.56 Q -0.8 -0.42 -0.93 -0.12" fill="none" stroke={I} strokeWidth={0.022} opacity={0.35} strokeLinecap="round" />
          {/* the crown sits on a gold cap that covers the whole top of the head (no bare skull under the crown) */}
          <path d="M -1.06 -0.42 C -1.13 -1.0 -0.62 -1.16 0 -1.16 C 0.62 -1.16 1.13 -1.0 1.06 -0.42 Q 0.55 -0.62 0 -0.64 Q -0.55 -0.62 -1.06 -0.42 Z" fill="#E2B848" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -0.98 -0.5 Q 0 -0.74 0.98 -0.5" fill="none" stroke="#B8902E" strokeWidth={0.07} />
          <path d="M -0.72 -0.82 L -0.72 -1.32 L -0.38 -1.08 L 0 -1.42 L 0.38 -1.08 L 0.72 -1.32 L 0.72 -0.82 Z" fill="#D8AC3C" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          {[-0.36, 0, 0.36].map((x) => <circle key={x} cx={x} cy={-0.92} r={0.07} fill="#B21E2E" stroke={I} strokeWidth={0.02} />)}
        </g>
      );
    case "girl": // little girl: hair parted, two short side locks
      return <path d={`M -1.04 0.2 C -1.12 -0.8 -0.6 -1.2 0 -1.2 C 0.6 -1.2 1.12 -0.8 1.04 0.2 C 0.96 0.32 0.9 0.3 0.88 0.15 C 0.86 -0.3 0.55 -0.6 ${0.05 + t} -0.66 C -0.5 -0.6 -0.86 -0.3 -0.88 0.15 C -0.9 0.3 -0.96 0.32 -1.04 0.2 Z`} fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
    case "gable": // English gable hood (Queen Catherine): pointed pentagon frame, jewelled lappets, dark veil
      return (
        <g>
          <path d="M -1.17 0.9 L -1.17 -0.4 L 0 -1.52 L 1.17 -0.4 L 1.17 0.9 L 0.92 0.9 L 0.9 -0.24 L 0 -1.1 L -0.9 -0.24 L -0.92 0.9 Z" fill="#1E1626" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -1.05 0.55 L -1.04 -0.33 L 0 -1.31 L 1.04 -0.33 L 1.05 0.55" fill="none" stroke="#C9A24A" strokeWidth={0.1} strokeLinejoin="round" />
          {[-0.7, -0.35, 0.35, 0.7].map((x, i) => <circle key={i} cx={x} cy={-0.33 - (1.04 - Math.abs(x)) * 0.94} r={0.05} fill="#F4EEE4" stroke={I} strokeWidth={0.012} />)}
          <path d="M -0.94 0.1 L -0.92 -0.24 L 0 -1.12 L 0.92 -0.24 L 0.94 0.1 C 0.7 -0.2 0.4 -0.4 0 -0.42 C -0.4 -0.4 -0.7 -0.2 -0.9 0.1 Z" fill="#1E1626" stroke={I} strokeWidth={0.035} strokeLinejoin="round" />
          <path d={`M -0.86 0.02 L -0.82 -0.2 L 0 -0.84 L 0.82 -0.2 L 0.86 0.02 C 0.62 -0.3 0.32 -0.5 ${t} -0.54 C -0.32 -0.5 -0.62 -0.3 -0.86 0.02 Z`} fill={color} stroke={I} strokeWidth={0.04} strokeLinejoin="round" />
        </g>
      );
    case "feathercap": // Francis I: black velvet cap, white plume, jewel
      return (
        <g>
          <path d="M -1.02 -0.05 C -1.1 -0.78 -0.62 -1.04 0 -1.04 C 0.62 -1.04 1.1 -0.78 1.02 -0.05 C 0.85 -0.35 0.45 -0.5 0 -0.5 C -0.45 -0.5 -0.85 -0.35 -1.02 -0.05 Z" fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          {/* the cap itself replaces the top of the head: a soft crown down to the hair, so no bare head shows under the brim */}
          <path d="M -1.05 -0.5 C -1.12 -0.98 -0.62 -1.12 0 -1.12 C 0.62 -1.12 1.12 -0.98 1.05 -0.5 Q 0.55 -0.7 0 -0.72 Q -0.55 -0.7 -1.05 -0.5 Z" fill="#15121C" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <ellipse cx={0.05} cy={-0.95} rx={1.12} ry={0.22} fill="#15121C" stroke={I} strokeWidth={0.04} transform="rotate(-8 0 -0.92)" />
          <path d="M 0.45 -1.05 C 0.9 -1.5 1.4 -1.45 1.55 -1.1 C 1.25 -1.25 0.95 -1.2 0.7 -0.98 Z" fill="#F4F0E8" stroke={I} strokeWidth={0.035} strokeLinejoin="round" />
          <circle cx={0.5} cy={-1.02} r={0.08} fill="#C9A24A" stroke={I} strokeWidth={0.02} />
        </g>
      );
    case "soldiercap": // William Stafford: plain brown felt cap over short hair
      return (
        <g>
          <path d="M -1.02 -0.05 C -1.1 -0.78 -0.62 -1.04 0 -1.04 C 0.62 -1.04 1.1 -0.78 1.02 -0.05 C 0.85 -0.35 0.45 -0.5 0 -0.5 C -0.45 -0.5 -0.85 -0.35 -1.02 -0.05 Z" fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          {/* the cap itself replaces the top of the head: a soft crown down to the hair, so no bare head shows under the brim */}
          <path d="M -1.05 -0.5 C -1.12 -0.98 -0.62 -1.12 0 -1.12 C 0.62 -1.12 1.12 -0.98 1.05 -0.5 Q 0.55 -0.7 0 -0.72 Q -0.55 -0.7 -1.05 -0.5 Z" fill="#6A4A32" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
          <path d="M -0.92 -0.62 C -0.7 -1.18 0.7 -1.18 0.92 -0.62 C 0.6 -0.78 -0.6 -0.78 -0.92 -0.62 Z" fill="#6A4A32" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />
        </g>
      );
    case "parted": // grown-up lady, bare head: hair parted in the middle, smooth crown, soft waves at the temples
      return (
        <g>
          <path d={`M -1.08 0.35 C -1.22 -0.75 -0.62 -1.24 0 -1.24 C 0.62 -1.24 1.22 -0.75 1.08 0.35 C 1.0 0.5 0.9 0.45 0.9 0.2 C 0.88 -0.3 0.6 -0.62 ${0.04 + t} -0.68 C -0.6 -0.62 -0.88 -0.3 -0.9 0.2 C -0.9 0.45 -1.0 0.5 -1.08 0.35 Z`} fill={color} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d={`M ${0.04 + t} -0.68 L ${0.02 + t * 0.5} -1.2`} stroke={I} strokeWidth={0.035} opacity={0.55} />
          <path d="M -0.95 -0.2 Q -0.75 -0.5 -0.55 -0.62 M 0.95 -0.2 Q 0.75 -0.5 0.55 -0.62" fill="none" stroke="#FFFFFF" strokeWidth={0.05} strokeLinecap="round" opacity={0.25} />
        </g>
      );
    case "helmet":
      return (
        <g>
          <path d="M -1.06 0.0 C -1.1 -0.82 -0.58 -1.16 0 -1.16 C 0.58 -1.16 1.1 -0.82 1.06 0.0 C 0.9 -0.3 0.5 -0.48 0 -0.48 C -0.5 -0.48 -0.9 -0.3 -1.06 0.0 Z" fill="#C9963E" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
          <path d="M -0.9 -0.42 Q 0 -0.72 0.9 -0.42" fill="none" stroke="#8a5f22" strokeWidth={0.06} />
          <path d="M -0.25 -1.15 C -0.2 -1.5 0.25 -1.5 0.3 -1.15 Z" fill="#B21E2E" stroke={I} strokeWidth={0.04} />
        </g>
      );
    default:
      return null;
  }
};

/** Baby swaddled in a cream blanket: small round head, closed happy eyes. Base at (x, y), size = head radius. */
export const Baby: React.FC<{ x: number; y: number; r: number; light?: [string, string]; eyes?: "closed" | "open"; lid?: number; gaze?: [number, number]; cry?: number; t?: number }> = ({ x, y, r, light = ["#FFF8F4", "#EEE4EE"], eyes = "closed", lid = 0, gaze, cry = 0, t = 0 }) => (
  <g>
    {/* swaddled bundle: a rounded body wrapped in linen, a folded hood edge, a ribbon, two little hands */}
    <path d={`M ${x - 1.05 * r} ${y - 0.2 * r} C ${x - 1.35 * r} ${y + 0.6 * r} ${x - 0.9 * r} ${y + 1.9 * r} ${x} ${y + 1.95 * r} C ${x + 0.9 * r} ${y + 1.9 * r} ${x + 1.35 * r} ${y + 0.6 * r} ${x + 1.05 * r} ${y - 0.2 * r} C ${x + 1.2 * r} ${y - 1.6 * r} ${x - 1.2 * r} ${y - 1.6 * r} ${x - 1.05 * r} ${y - 0.2 * r} Z`} fill="#F2EADC" stroke={I} strokeWidth={0.08 * r} strokeLinejoin="round" />
    <path d={`M ${x - 0.95 * r} ${y + 0.55 * r} Q ${x} ${y + 0.95 * r} ${x + 0.95 * r} ${y + 0.45 * r} M ${x - 0.7 * r} ${y + 1.25 * r} Q ${x} ${y + 1.55 * r} ${x + 0.7 * r} ${y + 1.2 * r}`} fill="none" stroke="#C7B39A" strokeWidth={0.07 * r} strokeLinecap="round" />
    <path d={`M ${x - 0.9 * r} ${y + 0.85 * r} Q ${x} ${y + 1.1 * r} ${x + 0.9 * r} ${y + 0.8 * r}`} fill="none" stroke="#D8A0B0" strokeWidth={0.14 * r} strokeLinecap="round" />
    {[-1, 1].map((sd) => <circle key={"bh" + sd} cx={x + sd * 0.42 * r + (cry > 0.5 ? sd * 0.08 * r * Math.sin(t * 14) : 0)} cy={y + 0.42 * r - (cry > 0.5 ? 0.12 * r : 0)} r={0.2 * r} fill={light[0]} stroke={I} strokeWidth={0.06 * r} />)}
    <MikoHead cx={x} cy={y - 0.62 * r} r={r * 0.78} brows={cry > 0.5 ? "sad" : "none"} eyes={cry > 0.5 ? "squeeze" : eyes} lid={lid} gaze={gaze} mouth={cry > 0.5 ? "o" : "smile"} mouthScale={cry > 0.5 ? 1.5 + 0.35 * Math.abs(Math.sin(t * 9)) : 0.7} blush curl="#c9a36a" light={{ fill: light }} />
    {cry > 0.5 && [-1, 1].map((sd) => <path key={"stream" + sd} d={`M ${x + sd * 0.28 * r} ${y - 0.55 * r} q ${sd * 0.12 * r} ${0.3 * r} ${sd * 0.06 * r} ${0.62 * r}`} fill="none" stroke="#9FD4FF" strokeWidth={0.1 * r} strokeLinecap="round" />)}
    {cry > 0.5 && [-1, 1].map((sd) => { const k = ((t * 1.6 + (sd > 0 ? 0.5 : 0)) % 1); return <path key={"tear" + sd} d={`M ${x + sd * (0.38 + k * 0.5) * r} ${y - 0.3 * r + k * 0.4 * r} q ${sd * 0.07 * r} ${0.12 * r} 0 ${0.19 * r} q ${-sd * 0.07 * r} ${-0.07 * r} 0 ${-0.19 * r} Z`} fill="#9FD4FF" stroke={I} strokeWidth={0.03 * r} opacity={1 - k} />; })}
    {cry > 0.5 && [0, 1, 2].map((k) => <path key={"wail" + k} d={`M ${x + 0.95 * r + k * 0.12 * r} ${y - 1.25 * r + k * 0.18 * r} l ${0.28 * r} ${-0.2 * r}`} stroke="#FFFFFF" strokeWidth={0.08 * r} strokeLinecap="round" opacity={0.6 + 0.4 * Math.sin(t * 12 + k)} />)}
  </g>
);

/** Upper body for medium/close shots (head + shoulders), any outfit. Same layout rules as HoodieBody. */
export const RomanBust: React.FC<{
  cx: number; cy: number; r: number; turn?: number; outfit: Outfit; color: [string, string]; accent?: string;
  head: Omit<HeadProps, "cx" | "cy" | "r">; hair?: HairKind; hairColor?: string; bottom?: number;
  arms?: React.ReactNode; holding?: React.ReactNode; build?: number;
}> = ({ cx, cy, r, turn = 0, outfit, color, accent = "#7A3B9A", head, hair = "none", hairColor, bottom = 720, arms, holding, build = 1 }) => {
  const id = React.useMemo(() => `rb${_u++}`, []);
  const lw = 0.065 * r, sh = cy + 1.05 * r, nx = cx + turn * r * 0.4;
  const L = cx - 1.12 * r * build, R = cx + 1.12 * r * build;
  return (
    <g>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color[0]} /><stop offset="1" stopColor={color[1]} /></linearGradient></defs>
      <path d={`M ${L} ${bottom} C ${L - 0.02 * r} ${sh + 0.5 * r} ${L + 0.08 * r} ${sh + 0.18 * r} ${L + 0.32 * r} ${sh + 0.1 * r} C ${L + 0.5 * r} ${sh + 0.04 * r} ${nx - 0.6 * r} ${sh} ${nx - 0.42 * r} ${sh} L ${nx + 0.42 * r} ${sh} C ${nx + 0.6 * r} ${sh} ${R - 0.5 * r} ${sh + 0.04 * r} ${R - 0.32 * r} ${sh + 0.1 * r} C ${R - 0.08 * r} ${sh + 0.18 * r} ${R + 0.02 * r} ${sh + 0.5 * r} ${R} ${bottom} Z`} fill={`url(#${id}g)`} stroke={I} strokeWidth={lw} strokeLinejoin="round" />
      {[-1, 1].map((sd) => { const x = sd < 0 ? L + 0.42 * r * build : R - 0.42 * r * build; return <path key={"seam" + sd} d={`M ${x + sd * 0.02 * r} ${sh + 0.1 * r} C ${x - sd * 0.08 * r} ${sh + 0.45 * r} ${x - sd * 0.06 * r} ${sh + 0.8 * r} ${x - sd * 0.02 * r} ${bottom}`} fill="none" stroke={I} strokeWidth={lw * 0.75} strokeLinecap="round" />; })}
      {outfit === "toga" && <path d={`M ${nx - 0.55 * r} ${sh + 0.02 * r} L ${R - 0.2 * r} ${bottom}`} stroke={accent} strokeWidth={0.16 * r} />}
      {outfit === "toga" && <path d={`M ${nx - 0.7 * r} ${sh + 0.1 * r} C ${nx - 0.2 * r} ${sh + 0.5 * r} ${nx + 0.3 * r} ${sh + 0.9 * r} ${R - 0.35 * r} ${bottom}`} fill="none" stroke={I} strokeWidth={lw * 0.5} opacity={0.5} />}
      {outfit === "gown" && <path d={`M ${nx - 0.42 * r} ${sh + 0.02 * r} L ${nx - 0.38 * r} ${sh + 0.36 * r} L ${nx + 0.38 * r} ${sh + 0.36 * r} L ${nx + 0.42 * r} ${sh + 0.02 * r}`} fill={head.light.fill[0]} stroke={accent} strokeWidth={0.07 * r} strokeLinejoin="round" />}
      {outfit === "doublet" && <><path d={`M ${nx} ${sh + 0.05 * r} L ${nx} ${bottom}`} stroke={accent} strokeWidth={0.06 * r} /><path d={`M ${nx - 0.18 * r} ${sh - 0.02 * r} L ${nx + 0.18 * r} ${sh - 0.02 * r} L ${nx + 0.12 * r} ${sh + 0.1 * r} L ${nx - 0.12 * r} ${sh + 0.1 * r} Z`} fill="#F2EEE6" stroke={I} strokeWidth={0.02 * r} />{[0.35, 0.6, 0.85].map((k) => <circle key={k} cx={nx} cy={sh + k * r} r={0.04 * r} fill={accent} />)}</>}
      {outfit === "robe" && <path d={`M ${nx - 0.25 * r} ${sh} L ${nx - 0.08 * r} ${bottom} M ${nx + 0.25 * r} ${sh} L ${nx + 0.08 * r} ${bottom}`} stroke={I} strokeWidth={0.04 * r} opacity={0.5} />}
      {outfit === "cuirass" && <path d={`M ${nx - 0.55 * r} ${sh + 0.15 * r} Q ${nx} ${sh + 0.35 * r} ${nx + 0.55 * r} ${sh + 0.15 * r} M ${nx - 0.5 * r} ${sh + 0.5 * r} Q ${nx} ${sh + 0.7 * r} ${nx + 0.5 * r} ${sh + 0.5 * r}`} fill="none" stroke="#8a5f22" strokeWidth={lw * 0.8} />}
      {(outfit === "tunic" || outfit === "stola") && <path d={`M ${nx - 0.3 * r} ${sh + 0.01 * r} Q ${nx} ${sh + 0.28 * r} ${nx + 0.3 * r} ${sh + 0.01 * r}`} fill="none" stroke={I} strokeWidth={lw * 0.8} strokeLinecap="round" />}
      {outfit === "stola" && <path d={`M ${L + 0.25 * r} ${sh + 0.14 * r} C ${L + 0.5 * r} ${sh + 0.6 * r} ${nx - 0.2 * r} ${sh + 0.5 * r} ${nx - 0.05 * r} ${sh + 0.3 * r}`} fill="none" stroke={accent} strokeWidth={0.09 * r} strokeLinecap="round" opacity={0.85} />}
      <rect x={nx - 0.11 * r} y={cy + 0.93 * r} width={0.22 * r} height={0.16 * r} fill={head.light.fill[1]} stroke={I} strokeWidth={lw * 0.7} />
      {arms}
      <MikoHead cx={cx} cy={cy} r={r} turn={turn} {...head} hair={hair !== "none" ? <RomanHair kind={hair} color={hairColor} turn={turn} /> : head.hair} />
      {holding}
    </g>
  );
};

/** Full body (wide shots) for Roman outfits: same skeleton numbers as StandingGuy. */
export const RomanFigure: React.FC<{
  cx: number; cy: number; r: number; turn?: number; outfit: Outfit; color: [string, string]; accent?: string;
  head: Omit<HeadProps, "cx" | "cy" | "r">; hair?: HairKind; hairColor?: string; legs?: string;
  armL?: [number, number][]; armR?: [number, number][]; holding?: React.ReactNode; cloak?: string; build?: number;
}> = ({ cx, cy, r, turn = 0, outfit, color, accent = "#7A3B9A", head, hair = "none", hairColor, legs = "#F0E6EE", armL, armR, holding, cloak, build = 1 }) => {
  const id = React.useMemo(() => `rf${_u++}`, []);
  const lw = 0.075 * r, t = turn * r;
  const top = cy + 1.12 * r, hem = outfit === "stola" || outfit === "toga" || outfit === "gown" || outfit === "robe" ? cy + 4.95 * r : cy + 3.5 * r, hw = 0.78 * r * build, foot = cy + 5.15 * r;
  const L = cx - hw + t * 0.12, R = cx + hw + t * 0.12;
  const flare = (outfit === "gown" ? 0.55 * r : outfit === "stola" || outfit === "toga" || outfit === "robe" ? 0.3 * r : 0.12 * r) * build + (build > 1.1 ? (build - 1) * 0.6 * r : 0);
  const handY = cy + 3.55 * r;
  const aL = armL ?? [[L + 0.12 * r, top + 0.25 * r], [L - 0.05 * r, top + 1.2 * r], [L + 0.02 * r, handY - 0.15 * r]];
  const aR = armR ?? [[R - 0.12 * r, top + 0.25 * r], [R + 0.05 * r, top + 1.2 * r], [R + 0.02 * r, handY - 0.15 * r]];
  const sleeve = outfit === "cuirass" ? "#E6D2C2" : color[1];
  return (
    <g>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color[0]} /><stop offset="1" stopColor={color[1]} /></linearGradient></defs>
      {cloak && <path d={`M ${L + 0.1 * r} ${top + 0.1 * r} L ${R - 0.1 * r} ${top + 0.1 * r} L ${R + 0.25 * r} ${foot - 0.25 * r} L ${L - 0.25 * r} ${foot - 0.25 * r} Z`} fill={cloak} stroke={I} strokeWidth={lw} strokeLinejoin="round" />}
      <Sleeve pts={aR} w={0.34 * r} fill={sleeve} />
      <Mitten x={aR[aR.length - 1][0]} y={aR[aR.length - 1][1] + 0.12 * r} r={0.19 * r} fill={head.light.fill[0]} arc={240} />
      {/* legs + sandals (hidden by long robes) */}
      {[-0.2, 0.14].map((dx, i) => (
        <g key={i}>
          <path d={`M ${cx + dx * r + t * 0.12} ${hem - 0.2 * r} L ${cx + dx * r + t * 0.12} ${foot - 0.12 * r}`} stroke={I} strokeWidth={0.26 * r} strokeLinecap="round" />
          <path d={`M ${cx + dx * r + t * 0.12} ${hem - 0.2 * r} L ${cx + dx * r + t * 0.12} ${foot - 0.12 * r}`} stroke={legs} strokeWidth={0.17 * r} strokeLinecap="round" />
          <ellipse cx={cx + dx * r + t * 0.12 + (turn < 0 ? -0.07 : 0.07) * r} cy={foot - 0.04 * r} rx={0.19 * r} ry={0.09 * r} fill="#7A4A2E" stroke={I} strokeWidth={lw * 0.7} />
        </g>
      ))}
      <path d={`M ${L - flare} ${hem} L ${L + 0.02 * r} ${top + 0.35 * r} C ${L + 0.04 * r} ${top + 0.05 * r} ${L + 0.25 * r} ${top} ${L + 0.45 * r} ${top} L ${R - 0.45 * r} ${top} C ${R - 0.25 * r} ${top} ${R - 0.04 * r} ${top + 0.05 * r} ${R - 0.02 * r} ${top + 0.35 * r} L ${R + flare} ${hem} Z`} fill={`url(#${id}g)`} stroke={I} strokeWidth={lw} strokeLinejoin="round" />
      {build > 1.12 && <path d={`M ${L + 0.15 * r} ${cy + 2.2 * r} Q ${cx + t * 0.12} ${cy + 3.05 * r + (build - 1) * 0.8 * r} ${R - 0.15 * r} ${cy + 2.2 * r}`} fill="none" stroke={I} strokeWidth={lw * 0.55} strokeLinecap="round" opacity={0.55} />}
      {(outfit === "tunic" || outfit === "cuirass") && <rect x={L} y={cy + 2.55 * r} width={R - L} height={0.18 * r} fill={outfit === "cuirass" ? "#6A3A1A" : "#7A4A2E"} stroke={I} strokeWidth={lw * 0.6} />}
      {outfit === "toga" && <path d={`M ${L + 0.2 * r} ${top + 0.05 * r} L ${R + flare * 0.6} ${hem - 0.1 * r}`} stroke={accent} strokeWidth={0.18 * r} />}
      {outfit === "gown" && <><path d={`M ${cx - 0.42 * r + t * 0.25} ${top + 0.02 * r} L ${cx - 0.38 * r + t * 0.25} ${top + 0.38 * r} L ${cx + 0.38 * r + t * 0.25} ${top + 0.38 * r} L ${cx + 0.42 * r + t * 0.25} ${top + 0.02 * r}`} fill={head.light.fill[0]} stroke={accent} strokeWidth={0.07 * r} strokeLinejoin="round" /><path d={`M ${L + 0.05 * r} ${cy + 2.6 * r} Q ${cx} ${cy + 2.75 * r} ${R - 0.05 * r} ${cy + 2.6 * r}`} fill="none" stroke={accent} strokeWidth={0.08 * r} /><path d={`M ${cx + t * 0.2} ${cy + 2.7 * r} L ${cx - 0.3 * r} ${hem} L ${cx + 0.3 * r} ${hem} Z`} fill={accent} opacity={0.55} /></>}
      {outfit === "doublet" && <><path d={`M ${cx + t * 0.2} ${top + 0.1 * r} L ${cx + t * 0.2} ${cy + 3.4 * r}`} stroke={accent} strokeWidth={0.06 * r} />{[0.5, 0.9, 1.3, 1.7].map((k) => <circle key={k} cx={cx + t * 0.2} cy={top + k * r} r={0.045 * r} fill={accent} />)}<ellipse cx={L + 0.1 * r} cy={top + 0.25 * r} rx={0.28 * r} ry={0.22 * r} fill={color[1]} stroke={I} strokeWidth={0.05 * r} /><ellipse cx={R - 0.1 * r} cy={top + 0.25 * r} rx={0.28 * r} ry={0.22 * r} fill={color[1]} stroke={I} strokeWidth={0.05 * r} /></>}
      {outfit === "cuirass" && <path d={`M ${cx - 0.5 * r + t * 0.2} ${top + 0.5 * r} Q ${cx + t * 0.2} ${top + 0.75 * r} ${cx + 0.5 * r + t * 0.2} ${top + 0.5 * r} M ${cx - 0.5 * r + t * 0.2} ${top + 0.95 * r} Q ${cx + t * 0.2} ${top + 1.2 * r} ${cx + 0.5 * r + t * 0.2} ${top + 0.95 * r}`} fill="none" stroke="#8a5f22" strokeWidth={lw * 0.8} />}
      {outfit === "stola" && <path d={`M ${L + 0.15 * r} ${top + 0.2 * r} C ${L + 0.4 * r} ${top + 1.0 * r} ${cx} ${top + 0.8 * r} ${cx + 0.1 * r} ${top + 0.3 * r}`} fill="none" stroke={accent} strokeWidth={0.1 * r} strokeLinecap="round" opacity={0.85} />}
      <path d={`M ${cx - 0.3 * r + t * 0.25} ${top + 0.01 * r} Q ${cx + t * 0.25} ${top + 0.25 * r} ${cx + 0.3 * r + t * 0.25} ${top + 0.01 * r}`} fill="none" stroke={I} strokeWidth={lw * 0.7} strokeLinecap="round" />
      <rect x={cx - 0.1 * r + t * 0.2} y={cy + 0.93 * r} width={0.2 * r} height={0.22 * r} fill={head.light.fill[1]} stroke={I} strokeWidth={lw * 0.6} />
      {holding}
      <Sleeve pts={aL} w={0.34 * r} fill={outfit === "cuirass" ? "#E6D2C2" : color[0]} />
      <Mitten x={aL[aL.length - 1][0]} y={aL[aL.length - 1][1] + 0.12 * r} r={0.19 * r} fill={head.light.fill[0]} arc={300} />
      <MikoHead cx={cx} cy={cy} r={r} turn={turn} {...head} hair={hair !== "none" ? <RomanHair kind={hair} color={hairColor} turn={turn} /> : head.hair} />
    </g>
  );
};

(RomanHair as unknown as { warpable: boolean }).warpable = true;
