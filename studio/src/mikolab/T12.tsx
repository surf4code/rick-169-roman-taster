import React from "react";
import { AbsoluteFill } from "remotion";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { MikoHead, HoodieBody } from "./chars";

/**
 * T12 recreation (Miko 303 s): worried close-up in front of an open doorway, cool purple night light.
 * Characters take the scene light: the head goes pink-white on the left (warm light from the doorway) and
 * blue-lavender on the right; the yellow hoodie is pushed toward brown-olive.
 */
const I = MK.ink;
export const T12: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      <defs>
        <RimDefs id="rimT12" dx={4} dy={0} color="#BFD2FF" strength={0.8} halo={5} edge={1.6} />
        <linearGradient id="t12wall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#36305a" /><stop offset="0.3" stopColor="#433c6a" /><stop offset="0.75" stopColor="#62588a" /><stop offset="1" stopColor="#4a446c" />
        </linearGradient>
        <radialGradient id="t12glow" cx="0.78" cy="0.42" r="0.5"><stop offset="0" stopColor="#7a70a8" stopOpacity="0.55" /><stop offset="1" stopColor="#7a70a8" stopOpacity="0" /></radialGradient>
        <linearGradient id="t12head" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#C2C8EC" /><stop offset="0.5" stopColor="#B4BBE6" /><stop offset="1" stopColor="#A0A9DC" />
        </linearGradient>
        <linearGradient id="t12hood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8E7150" /><stop offset="0.5" stopColor="#9A7C55" /><stop offset="1" stopColor="#8F7A62" /></linearGradient>
        <filter id="t12b10"><feGaussianBlur stdDeviation="10" /></filter>
        <filter id="t12b4"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id="t12b2"><feGaussianBlur stdDeviation="1.6" /></filter>
        <filter id="t12soft"><feGaussianBlur stdDeviation="0.6" /></filter>
      </defs>

      {/* wall: dark on the left, soft lavender light on the right */}
      <rect x={0} y={0} width={1280} height={720} fill="url(#t12wall)" />
      <rect x={0} y={0} width={1280} height={720} fill="url(#t12glow)" />
      <rect x={0} y={40} width={1280} height={30} fill="#8f86ba" opacity={0.5} filter="url(#t12b10)" />

      {/* the room through the doorway: dark, defocused, a red door leaf, a clock, a warm vertical light */}
      <g filter="url(#t12b4)">
        <rect x={372} y={110} width={410} height={580} fill="#3b3a5a" />
        <path d="M 378 140 L 462 205 L 462 690 L 378 690 Z" fill="#5e4570" />
        <circle cx={540} cy={255} r={34} fill="#35385a" stroke="#4a4c70" strokeWidth={5} />
        <rect x={470} y={470} width={120} height={200} fill="#4a2e44" opacity={0.6} />
        <rect x={372} y={560} width={410} height={130} fill="#2b2846" />
      </g>
      

      {/* door frame: light lavender, outer + inner step */}
      <g filter="url(#t12b2)">
        <rect x={318} y={52} width={468} height={44} fill="#a79dcc" />
        <rect x={318} y={52} width={40} height={640} fill="#a79dcc" />
        <rect x={358} y={92} width={428} height={18} fill="#8076a5" />
        <rect x={358} y={92} width={16} height={600} fill="#8a80b0" />
        <rect x={776} y={52} width={10} height={640} fill="#9a90c2" />
      </g>

      {/* ---- character (library) ---- */}
      <g filter="url(#t12soft)">
        <g filter="url(#rimT12)">
          <HoodieBody cx={703} cy={375} r={142} turn={0.145} color={["#8E7150", "#8F7A62"]} collar="#715d40" straps="#B23E56" neck="#A6A8D8" />
          <MikoHead cx={703} cy={375} r={142} turn={0.145} brows="sad" eyes="half" mouth="flat" curl="#5c6ea8"
            light={{ fill: ["#C2C8EC", "#A0A9DC"], streak: { x: -0.65, color: "#EBB9DE", width: 0.2 } }} />
        </g>
      </g>

      {/* finish */}
      <radialGradient id="t12vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0a0618" stopOpacity="0.5" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t12vig)" />
      <Grain seed={12} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
