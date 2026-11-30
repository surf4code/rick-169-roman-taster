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
export type TudorOutfit = "doublet" | "gown" | "robe";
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
  /** long hair falling behind the shoulders (colour) for grown-up beauties */
  backHair?: string;
  /** pendant on a pearl necklace (e.g. Anne's famous "B") */
  pendant?: string;
};

/** where the default arm joints are (exported so shots can animate arms consistently) */
export const tudorArm = (sd: -1 | 1, cx: number, cy: number, r: number, build = 1, turn = 0): Pt[] => {
  const bx = cx + turn * r * 0.1, sW = 0.78 * r * (0.86 + 0.14 * build), top = cy + 1.12 * r;
  return [[bx + sd * (sW - 0.13 * r), top + 0.2 * r], [bx + sd * (sW + 0.06 * r + (build - 1) * 0.3 * r), top + 0.95 * r], [bx + sd * (sW - 0.04 * r + (build - 1) * 0.32 * r), top + 1.72 * r]];
};

const Arm: React.FC<{ pts: Pt[]; r: number; sleeve: string; sleeve2: string; cuff: string; skin: string; puff: boolean; wide: boolean; sd: number; ink: string }> = ({ pts, r, sleeve, sleeve2, cuff, skin, puff, wide, sd, ink }) => {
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
      <Mitten x={h[0]} y={h[1]} r={0.17 * r} fill={skin} ink={ink} arc={sd < 0 ? 300 : 240} />
    </g>
  );
};

export const TudorFigure: React.FC<TudorFigureProps> = ({ cx, cy, r, turn = 0, outfit, color, accent = "#C9A24A", under = "#E8DCCC", legs = "#3a3040", shoes = "#2a1e1a", skin = "#FFF0E6", head, hair = "none", hairColor, build = 1, armL, armR, holding, stride = 0, ink = I, royal, backHair, pendant }) => {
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
    const sw = stride * sd * 0.35 * r, x0 = bx + sd * legX, x1 = x0 + sw;
    return (
      <g key={"leg" + sd}>
        <path d={`M ${x0} ${hipY} L ${x1} ${foot - 0.12 * r}`} stroke={ink} strokeWidth={0.3 * r} strokeLinecap="round" />
        <path d={`M ${x0} ${hipY} L ${x1} ${foot - 0.12 * r}`} stroke={legs} strokeWidth={0.18 * r} strokeLinecap="round" />
        <ellipse cx={x1 + sd * 0.06 * r} cy={foot - 0.06 * r} rx={0.2 * r} ry={0.1 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.8} />
      </g>
    );
  };
  const aL = armL ?? tudorArm(-1, cx, cy, r, k, turn), aR = armR ?? tudorArm(1, cx, cy, r, k, turn);
  const wide = outfit !== "doublet";
  const sleeve = fill1, sleeve2 = outfit === "gown" ? fill0 : fill1;
  const cuff = outfit === "robe" ? accent : "#F2ECE2";
  const armProps = { r, sleeve, sleeve2, cuff, skin, puff: outfit !== "robe", wide, ink };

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
      {hairBack}
      {lower}
      <path d={torso} fill={fill0} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      {/* side shading of the torso (Miko: darker flank) */}
      <path d={`M ${bx + sW - 0.12 * r} ${top + 0.35 * r} C ${bx + sW - 0.1 * r + belly * 0.1} ${top + 0.9 * r} ${bx + wW + belly * 0.8 - 0.1 * r} ${waist - 0.5 * r} ${bx + wW - 0.06 * r} ${waist - 0.05 * r}`} fill="none" stroke={fill1} strokeWidth={0.16 * r} strokeLinecap="round" opacity={0.8} />
      {torsoDetail}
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
      <Arm pts={aL} sd={-1} {...armProps} />
      <Arm pts={aR} sd={1} {...armProps} />
      {royal && (() => { const gW = sW + 0.28 * r; return (<g>
          {/* big fur collar over the shoulders */}
          <path d={`M ${bx - gW - 0.06 * r} ${top + 0.22 * r} Q ${bx - gW} ${top - 0.2 * r} ${bx - 0.3 * r} ${top - 0.12 * r} Q ${bx} ${top + 0.12 * r} ${bx + 0.3 * r} ${top - 0.12 * r} Q ${bx + gW} ${top - 0.2 * r} ${bx + gW + 0.06 * r} ${top + 0.22 * r} Q ${bx + gW - 0.2 * r} ${top + 0.42 * r} ${bx + 0.42 * r} ${top + 0.3 * r} Q ${bx} ${top + 0.42 * r} ${bx - 0.42 * r} ${top + 0.3 * r} Q ${bx - gW + 0.2 * r} ${top + 0.42 * r} ${bx - gW - 0.06 * r} ${top + 0.22 * r} Z`} fill={royal.fur} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
          {/* gold collar chain with a pendant */}
          <path d={`M ${bx - 0.55 * r} ${top + 0.3 * r} Q ${bx} ${top + 0.95 * r} ${bx + 0.55 * r} ${top + 0.3 * r}`} fill="none" stroke={accent} strokeWidth={0.07 * r} strokeDasharray={`${0.09 * r} ${0.04 * r}`} />
          <circle cx={bx} cy={top + 0.68 * r} r={0.1 * r} fill={accent} stroke={ink} strokeWidth={lw * 0.5} />
      </g>); })()}
      {holding}
      <MikoHead cx={cx} cy={cy} r={r} turn={turn} ink={ink} {...head} hair={hair !== "none" ? <RomanHair kind={hair} color={hairColor} turn={turn} /> : head.hair} />
    </g>
  );
};
