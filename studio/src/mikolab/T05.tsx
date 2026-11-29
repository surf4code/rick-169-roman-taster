import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { MikoHead, MomHair, CardiganBody, Mitten, Sleeve } from "./chars";
import { Kitchen } from "./T06";

/**
 * T05 recreation (Miko 21 s): mom close-up in the SAME kitchen set as T06 (reused 3D set, closer camera, heavy DOF)
 * and the SAME library mom (front view instead of 3/4).
 */
const I = MK.ink;
export const T05: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", inset: 0, filter: "blur(7px) saturate(0.85) brightness(1.05)" }}>
      <ThreeCanvas width={1280} height={720} gl={{ antialias: true }} camera={{ fov: 32, near: 0.1, far: 60 }}>
        <Kitchen cam={{ pos: [-2.86, 2.3, 4.55], look: [-2.86, 2.15, 0] }} />
      </ThreeCanvas>
    </div>
    <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <RimDefs id="rimT05" dx={-4} dy={-3} color="#F8C766" strength={0.95} halo={4} edge={2.2} />
        <filter id="t05glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id="t05soft"><feGaussianBlur stdDeviation="0.6" /></filter>
        <filter id="t05pan"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>
      <g filter="url(#t05soft)">
        <g filter="url(#rimT05)">
          <CardiganBody cx={601} cy={461} r={120} color={["#E48A9E", "#F99AA9"]} />
          <MikoHead cx={601} cy={461} r={120} look={-0.23} brows="raised" eyes="lash" mouth="smile" mouthDy={0.1} mouthScale={2.0} eyeScale={1.15} blush curl={false} shape="egg"
            light={{ fill: ["#FFFFFF", "#F4EEF2"], angle: 30 }} hair={<MomHair color="#B57C50" light="#E0A878" />} />
        </g>
        {/* pan with eggs, spatula with a yellow handle, arm reaching left */}
        <g filter="url(#t05pan)">
          <ellipse cx={410} cy={660} rx={92} ry={24} fill="#1e1a22" />
          <ellipse cx={372} cy={660} rx={22} ry={10} fill="#fff" /><circle cx={372} cy={659} r={7} fill="#f2b632" />
          <ellipse cx={432} cy={656} rx={22} ry={10} fill="#fff" /><circle cx={432} cy={655} r={7} fill="#f2b632" />
        </g>
        <path d="M 466 602 L 384 618" stroke={I} strokeWidth={14} strokeLinecap="round" />
        <path d="M 466 602 L 384 618" stroke="#EAB576" strokeWidth={8} strokeLinecap="round" />
        <rect x={322} y={598} width={56} height={42} rx={4} fill="#E6E2EA" stroke={I} strokeWidth={4} transform="rotate(-12 350 619)" />
        <path d="M 334 610 l 34 -6 M 336 620 l 34 -6 M 338 630 l 34 -6" stroke="#9a96a2" strokeWidth={3} />
        <Mitten x={462} y={603} r={15} fill="#FFFFFF" arc={230} />
        <Sleeve pts={[[600, 700], [505, 585], [472, 602]]} w={50} fill="#F59AAA" />
        <path d="M 560 650 L 520 600" stroke="#FFC2CE" strokeWidth={10} strokeLinecap="round" opacity={0.7} />
      </g>
      <text x={597} y={205} textAnchor="middle" fontFamily="Poppins, Arial Black, sans-serif" fontWeight={900} fontSize={170} fill="#FFFEFC" filter="url(#t05glow)">1</text>
      <radialGradient id="t05vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t05vig)" />
      <Grain seed={5} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
