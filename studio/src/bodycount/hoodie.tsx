import React from "react";
import { MK } from "../mikolab/kit";

/**
 * Miko's hoodie, traced from full-res crops (akira_study_out/motion1/crops/hoodie_front.png, hoodie_side.png).
 * All numbers in units of the head radius r, head centre (cx, cy). Front:
 *   neck tab   x ±0.12r, y +1.07..1.17r (white)
 *   hood ring  a horseshoe around the neck, outer ±0.62r at y +1.1r, bowl bottom +1.72r; the inside of the hood is a darker ochre
 *   shoulders  top +1.32r, body edge ±1.38r by +2.3r; arm seams at ±0.87r running down
 *   strings    from (-0.16r, +1.66r) and (+0.13r, +1.66r) down 0.36r, white with a dark outline, round tips r 0.065
 *   pocket     top +2.42r, ±0.5r, sides slant outward
 *   sheen      a light vertical band on each arm (the Miko "plastic" highlight)
 * Side (3/4 turned toward screen-left): the hood becomes a lump on the back, the near arm covers the middle, strings on the front edge.
 */
const I = MK.ink;
export const HOOD: [string, string, string, string] = ["#E0AE45", "#BF8E35", "#9A6E22", "#F2D088"];   // base, shade, hood inside, sheen

export const MikoHoodie: React.FC<{ cx: number; cy: number; r: number; side?: boolean; bottom?: number; col?: [string, string, string, string] }> = ({ cx, cy, r, side, bottom, col = HOOD }) => {
  const R = (x: number) => cx + x * r, Y = (y: number) => cy + y * r, B = bottom ?? Y(3.6), lw = 0.06 * r;
  if (side) {
    // body turned to screen-left: front edge at -0.75r, back with the hood lump at +0.95r
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d={`M ${R(-0.9)} ${B} C ${R(-0.95)} ${Y(2.3)} ${R(-0.85)} ${Y(1.55)} ${R(-0.5)} ${Y(1.3)} C ${R(-0.3)} ${Y(1.15)} ${R(0.2)} ${Y(1.1)} ${R(0.55)} ${Y(1.12)}
          C ${R(0.95)} ${Y(1.1)} ${R(1.15)} ${Y(1.4)} ${R(1.12)} ${Y(1.85)} C ${R(1.1)} ${Y(2.4)} ${R(1.05)} ${Y(3)} ${R(1.05)} ${B} Z`} fill={col[0]} stroke={I} strokeWidth={lw} />
        {/* hood lump on the back */}
        <path d={`M ${R(0.2)} ${Y(1.12)} C ${R(0.75)} ${Y(1.0)} ${R(1.1)} ${Y(1.25)} ${R(1.05)} ${Y(1.75)} C ${R(0.9)} ${Y(1.6)} ${R(0.6)} ${Y(1.45)} ${R(0.35)} ${Y(1.42)} Z`} fill={col[1]} stroke={I} strokeWidth={lw} />
        {/* near arm */}
        <path d={`M ${R(0.05)} ${Y(1.3)} C ${R(0.5)} ${Y(1.25)} ${R(0.72)} ${Y(1.6)} ${R(0.72)} ${Y(2.2)} L ${R(0.7)} ${B} L ${R(0.05)} ${B} C ${R(0.0)} ${Y(2.6)} ${R(-0.05)} ${Y(1.8)} ${R(0.05)} ${Y(1.3)} Z`} fill={col[0]} stroke={I} strokeWidth={lw} />
        <path d={`M ${R(0.52)} ${Y(1.5)} C ${R(0.6)} ${Y(1.9)} ${R(0.6)} ${Y(2.5)} ${R(0.58)} ${Y(3.2)}`} stroke={col[3]} strokeWidth={0.07 * r} fill="none" opacity={0.75} />
        {/* front edge: hood opening + strings */}
        <path d={`M ${R(-0.55)} ${Y(1.26)} C ${R(-0.5)} ${Y(1.5)} ${R(-0.35)} ${Y(1.62)} ${R(-0.18)} ${Y(1.6)}`} fill="none" stroke={I} strokeWidth={lw} />
        {[-0.48, -0.3].map((x, i) => <g key={i}><path d={`M ${R(x)} ${Y(1.58)} L ${R(x)} ${Y(1.98)}`} stroke={I} strokeWidth={0.075 * r} /><path d={`M ${R(x)} ${Y(1.58)} L ${R(x)} ${Y(1.98)}`} stroke="#F4F2F8" strokeWidth={0.035 * r} /><circle cx={R(x)} cy={Y(2.02)} r={0.065 * r} fill="#F4F2F8" stroke={I} strokeWidth={0.025 * r} /></g>)}
        <path d={`M ${R(-0.85)} ${Y(2.45)} L ${R(-0.05)} ${Y(2.45)} L ${R(-0.05)} ${B}`} fill="none" stroke={I} strokeWidth={lw} />
        <rect x={R(-0.1)} y={Y(1.04)} width={0.22 * r} height={0.12 * r} fill="#F4F2F8" stroke={I} strokeWidth={0.03 * r} />
      </g>
    );
  }
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* torso + arms silhouette */}
      <path d={`M ${R(-1.4)} ${B} C ${R(-1.42)} ${Y(2.2)} ${R(-1.3)} ${Y(1.5)} ${R(-0.95)} ${Y(1.34)} C ${R(-0.7)} ${Y(1.24)} ${R(-0.45)} ${Y(1.2)} ${R(0)} ${Y(1.2)}
        C ${R(0.45)} ${Y(1.2)} ${R(0.7)} ${Y(1.24)} ${R(0.95)} ${Y(1.34)} C ${R(1.3)} ${Y(1.5)} ${R(1.42)} ${Y(2.2)} ${R(1.4)} ${B} Z`} fill={col[0]} stroke={I} strokeWidth={lw} />
      {/* arm seams + sheen */}
      {[-1, 1].map((s) => <g key={s}>
        <path d={`M ${R(0.9 * s)} ${Y(1.55)} C ${R(0.88 * s)} ${Y(2.1)} ${R(0.87 * s)} ${Y(2.8)} ${R(0.86 * s)} ${B}`} fill="none" stroke={I} strokeWidth={lw * 0.85} />
        <path d={`M ${R(1.18 * s)} ${Y(1.7)} C ${R(1.2 * s)} ${Y(2.2)} ${R(1.2 * s)} ${Y(2.8)} ${R(1.18 * s)} ${Y(3.3)}`} fill="none" stroke={col[3]} strokeWidth={0.06 * r} opacity={0.7} />
      </g>)}
      {/* hood ring (horseshoe) with the dark inside */}
      <path d={`M ${R(-0.66)} ${Y(1.16)} C ${R(-0.72)} ${Y(1.55)} ${R(-0.4)} ${Y(1.82)} ${R(0)} ${Y(1.82)} C ${R(0.4)} ${Y(1.82)} ${R(0.72)} ${Y(1.55)} ${R(0.66)} ${Y(1.16)}
        C ${R(0.5)} ${Y(1.06)} ${R(-0.5)} ${Y(1.06)} ${R(-0.66)} ${Y(1.16)} Z`} fill={col[0]} stroke={I} strokeWidth={lw} />
      <path d={`M ${R(-0.42)} ${Y(1.16)} C ${R(-0.44)} ${Y(1.45)} ${R(-0.24)} ${Y(1.66)} ${R(0)} ${Y(1.66)} C ${R(0.24)} ${Y(1.66)} ${R(0.44)} ${Y(1.45)} ${R(0.42)} ${Y(1.16)} Z`} fill={col[2]} stroke={I} strokeWidth={lw * 0.8} />
      <rect x={R(-0.12)} y={Y(1.05)} width={0.25 * r} height={0.13 * r} fill="#F4F2F8" stroke={I} strokeWidth={0.03 * r} />
      {/* strings */}
      {[-0.16, 0.13].map((x, i) => <g key={i}>
        <path d={`M ${R(x)} ${Y(1.62)} L ${R(x)} ${Y(2.0)}`} stroke={I} strokeWidth={0.075 * r} />
        <path d={`M ${R(x)} ${Y(1.62)} L ${R(x)} ${Y(2.0)}`} stroke="#F4F2F8" strokeWidth={0.035 * r} />
        <circle cx={R(x)} cy={Y(2.04)} r={0.065 * r} fill="#F4F2F8" stroke={I} strokeWidth={0.025 * r} />
      </g>)}
      {/* kangaroo pocket */}
      <path d={`M ${R(-0.62)} ${B} L ${R(-0.5)} ${Y(2.42)} L ${R(0.5)} ${Y(2.42)} L ${R(0.62)} ${B}`} fill={col[0]} stroke={I} strokeWidth={lw} />
    </g>
  );
};

/** Miko talk timing (measured, 30 fps strip mirror_talk): the mouth changes shape every 2-4 frames (~0.1 s):
 *  small line -> small dark 'o' -> line ..., never a smooth open/close. Returns a Mouth for the time inside a spoken window. */
export const talkMouth = (t: number, s: number, e: number, rest: string = "flat"): string => {
  if (t < s || t > e) return rest;
  const k = Math.floor((t - s) / 0.1);
  return ["o", "o", "flat", "o", "talk", "flat", "o"][k % 7];
};
/** Miko blink (measured): 1 frame half-lid, 3 frames shut, 1 frame half-lid at 30 fps -> lid 0.5 / 1 / 0.5 */
export const blinkLid = (t: number, at: number): number => {
  const d = t - at;
  if (d < 0 || d > 0.167) return 0;
  return d < 0.033 ? 0.5 : d < 0.133 ? 1 : 0.5;
};

/** Mom's body (traced from Miko 18.6 s / 36.6 s): SLIM. Shoulders ±0.75r, cardigan to +2.7r, then jeans; white V shirt,
 *  button line, a light sheen down the sleeve. arm: "cook" (spatula raised to the left), "plate" (plate held at the chest), "reach" (plate held out) */
export const MomBody: React.FC<{ cx: number; cy: number; r: number; arm?: "cook" | "plate" | "reach" | "down"; reach?: number }> = ({ cx, cy, r, arm = "down", reach = 0 }) => {
  const R = (x: number) => cx + x * r, Y = (y: number) => cy + y * r, lw = 0.06 * r, P = "#E07A92", PD = "#C25E78";
  const hand: [number, number] = arm === "cook" ? [R(-0.95), Y(1.35)] : arm === "plate" ? [R(0.55), Y(2.05)] : arm === "reach" ? [R(0.6 + 1.5 * reach), Y(2.0 - 0.1 * reach)] : [R(0.7), Y(2.7)];
  const elbow: [number, number] = arm === "cook" ? [R(-0.1), Y(2.1)] : arm === "reach" ? [R(0.35 + 0.9 * reach), Y(2.15)] : [R(0.1), Y(2.3)];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M ${R(-0.28)} ${Y(4.6)} L ${R(-0.3)} ${Y(2.6)} L ${R(0.32)} ${Y(2.6)} L ${R(0.3)} ${Y(4.6)} Z`} fill="#4A5A9A" stroke={I} strokeWidth={lw} />
      <path d={`M ${R(-0.62)} ${Y(2.75)} C ${R(-0.7)} ${Y(2.0)} ${R(-0.7)} ${Y(1.4)} ${R(-0.45)} ${Y(1.2)} C ${R(-0.25)} ${Y(1.08)} ${R(0.25)} ${Y(1.08)} ${R(0.45)} ${Y(1.2)} C ${R(0.7)} ${Y(1.4)} ${R(0.7)} ${Y(2.0)} ${R(0.62)} ${Y(2.75)} Z`} fill={P} stroke={I} strokeWidth={lw} />
      <path d={`M ${R(-0.16)} ${Y(1.12)} L ${R(0.02)} ${Y(1.55)} L ${R(0.18)} ${Y(1.12)} Z`} fill="#FFF8EC" stroke={I} strokeWidth={lw * 0.7} />
      {[1.75, 2.05, 2.35].map((k) => <circle key={k} cx={R(0.06)} cy={Y(k)} r={0.035 * r} fill="#FFFFFF" stroke={I} strokeWidth={0.015 * r} />)}
      <path d={`M ${R(0.42)} ${Y(1.25)} Q ${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`} fill="none" stroke={I} strokeWidth={0.36 * r} />
      <path d={`M ${R(0.42)} ${Y(1.25)} Q ${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`} fill="none" stroke={P} strokeWidth={0.25 * r} />
      <path d={`M ${R(0.5)} ${Y(1.4)} Q ${elbow[0] + 0.06 * r} ${elbow[1] - 0.06 * r} ${hand[0]} ${hand[1] - 0.06 * r}`} fill="none" stroke="#F4A8B8" strokeWidth={0.05 * r} opacity={0.7} />
      <circle cx={hand[0]} cy={hand[1]} r={0.13 * r} fill="#F4F0F4" stroke={I} strokeWidth={0.04 * r} />
      {arm === "cook" && <g><path d={`M ${hand[0]} ${hand[1]} L ${R(-1.25)} ${Y(0.95)}`} stroke={I} strokeWidth={0.06 * r} /><rect x={R(-1.48)} y={Y(0.7)} width={0.3 * r} height={0.24 * r} fill="#D8D6E0" stroke={I} strokeWidth={0.04 * r} transform={`rotate(-30 ${R(-1.33)} ${Y(0.82)})`} /></g>}
      {(arm === "plate" || arm === "reach") && <g transform={`translate(${hand[0] + 0.32 * r} ${hand[1] - 0.04 * r})`}><ellipse rx={0.5 * r} ry={0.13 * r} fill="#F6F4FA" stroke={I} strokeWidth={0.04 * r} /><circle cx={-0.15 * r} cy={-0.02 * r} r={0.1 * r} fill="#FFF" /><circle cx={-0.15 * r} cy={-0.02 * r} r={0.045 * r} fill="#F2B531" /><circle cx={0.15 * r} cy={-0.01 * r} r={0.1 * r} fill="#FFF" /><circle cx={0.15 * r} cy={-0.01 * r} r={0.045 * r} fill="#F2B531" /></g>}
      <path d={`M ${R(-0.4)} ${Y(1.1)} L ${R(-0.06)} ${Y(1.1)}`} stroke={PD} strokeWidth={0.02 * r} opacity={0} />
    </g>
  );
};
