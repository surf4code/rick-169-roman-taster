import React from "react";
import { AbsoluteFill } from "remotion";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { MikoHead, HoodieBody, Mitten } from "./chars";

/**
 * T03 recreation (Miko 10.5 s): close-up in a foggy bathroom mirror, brushing teeth.
 * Numbers are measured from the reference frame (1280x720).
 */
const I = MK.ink;
export const T03: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      <defs>
        <RimDefs id="rimT03" dx={-5} dy={-1.5} color="#C9CFEA" strength={0.95} halo={5} edge={2.8} />
        <linearGradient id="t03wall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3c3446" /><stop offset="0.45" stopColor="#3a3044" /><stop offset="0.62" stopColor="#2c2033" /><stop offset="1" stopColor="#241a2b" />
        </linearGradient>
        <radialGradient id="t03top" cx="0.47" cy="0" r="0.32"><stop offset="0" stopColor="#9a9ab0" stopOpacity="0.9" /><stop offset="1" stopColor="#9a9ab0" stopOpacity="0" /></radialGradient>
        <linearGradient id="t03head" x1="0.15" y1="0.1" x2="0.9" y2="0.95">
          <stop offset="0" stopColor="#D2D0DA" /><stop offset="0.6" stopColor="#CBC9D4" /><stop offset="1" stopColor="#C0BDCC" />
        </linearGradient>
        <linearGradient id="t03hood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#BBA27F" /><stop offset="1" stopColor="#CBB792" /></linearGradient>
        <filter id="b14"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="b6"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="b3"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id="soft"><feGaussianBlur stdDeviation="0.5" /></filter>
      </defs>

      {/* ---- background: mirror reflection of a dim bathroom, heavily defocused ---- */}
      <rect x={0} y={0} width={1280} height={720} fill="url(#t03wall)" />
      <rect x={0} y={0} width={1280} height={320} fill="url(#t03top)" />
      <g filter="url(#b14)">
        <rect x={180} y={90} width={300} height={160} fill="#57505f" opacity={0.6} />
        <rect x={1190} y={40} width={60} height={640} fill="#4a4752" opacity={0.8} />
        <rect x={0} y={40} width={30} height={640} fill="#3c3448" />
      </g>
      {/* pull cord + bead (soft) */}
      <g filter="url(#b3)">
        <rect x={850} y={95} width={6} height={285} fill="#6a6176" />
        <circle cx={853} cy={382} r={11} fill="#b8b8c8" />
      </g>
      {/* steam: cool grey-teal puffs behind the character, brightest just left of the head */}
      <g filter="url(#b14)">
        <ellipse cx={70} cy={470} rx={130} ry={38} fill="#8c949b" />
        <ellipse cx={285} cy={495} rx={160} ry={72} fill="#a9b1b6" />
        <ellipse cx={420} cy={520} rx={110} ry={55} fill="#9aa2a8" />
        <ellipse cx={900} cy={505} rx={300} ry={70} fill="#7f838d" />
        <ellipse cx={780} cy={540} rx={160} ry={40} fill="#9a9ea8" />
        <ellipse cx={1180} cy={505} rx={170} ry={65} fill="#6e727d" />
        <rect x={0} y={540} width={1280} height={40} fill="#8a9099" opacity={0.55} />
      </g>
      {/* ---- character (library) ---- */}
      <g filter="url(#soft)">
        <g filter="url(#rimT03)">
          <HoodieBody cx={632} cy={299} r={191} color={["#BBA27F", "#CBB792"]} collar="#B8A07E" neck="#D6D6E2" />
          <Mitten x={492} y={566} r={24} />
          {/* raised arm: wide sleeve from below frame up to the hand, cuff line near the wrist */}
          <path d="M 742 448 L 800 405 L 945 600 L 828 600 Z" fill="#D9B77A" stroke={I} strokeWidth={11} strokeLinejoin="round" />
          <path d="M 812 440 L 900 560" stroke="#F0E2C2" strokeWidth={22} strokeLinecap="round" opacity={0.6} />
          <path d="M 735 470 L 760 462 L 800 560 L 760 575 Z" fill="#8f9aa4" opacity={0.9} />
          <path d="M 760 462 L 818 425" stroke={I} strokeWidth={8} strokeLinecap="round" />
          <MikoHead cx={632} cy={299} r={191} turn={-0.016} look={-0.158} brows="flat" eyes="half" mouth="o" curl="#8b8ea8"
            light={{ fill: ["#D2D0DA", "#C0BDCC"], angle: 50 }} />
        </g>
        {/* toothbrush + foam (in face space) */}
        <path d="M 640 364 L 752 414" stroke={I} strokeWidth={22} strokeLinecap="round" />
        <path d="M 648 367 L 748 412" stroke="#58B0C0" strokeWidth={10} strokeLinecap="round" />
        <circle cx={657} cy={372} r={8} fill="#E6E6EE" stroke={I} strokeWidth={4} />
        <circle cx={592} cy={370} r={7} fill="none" stroke={I} strokeWidth={4} />
        <circle cx={604} cy={379} r={8} fill="#E6E6EE" stroke={I} strokeWidth={4} />
        <circle cx={637} cy={381} r={6} fill="#E6E6EE" stroke={I} strokeWidth={4} />
        <Mitten x={769} y={423} r={37} arc={200} />
      </g>

      {/* ---- foreground: steam drifting over the lower frame + counter edge ---- */}
      <g filter="url(#b14)" opacity={0.4}>
        <ellipse cx={260} cy={560} rx={300} ry={30} fill="#b0b3bd" />
        <ellipse cx={1000} cy={555} rx={200} ry={26} fill="#9da0ab" />
      </g>
      <g filter="url(#b6)">
        <rect x={0} y={578} width={1280} height={48} fill="#4c4b55" />
        <rect x={0} y={576} width={1280} height={5} fill="#77767f" />
        <rect x={0} y={626} width={1280} height={60} fill="#1f1426" />
      </g>

      {/* ---- finish ---- */}
      <rect x={0} y={0} width={1280} height={720} fill="#2a1a3a" opacity={0.08} style={{ mixBlendMode: "multiply" }} />
      <radialGradient id="t03vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t03vig)" />
      <Grain seed={3} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
