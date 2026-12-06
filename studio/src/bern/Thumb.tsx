import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Stick, P } from "./Stick";
import * as PR from "./Props";

/** YouTube thumbnail, 2 variants: frame 0 = "SHE TRIED.", frame 1 = "HAVE A NICE DAY :)" */
export const NpcThumb: React.FC = () => {
  const v = useCurrentFrame();
  const text = v === 0 ? "SHE TRIED." : "HAVE A NICE DAY";
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: "760px 640px", transform: "scale(1.55)" }}>
        <Img src={staticFile("bern/bg/BG21.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
        {/* the sports car coming in from the right, headlights on */}
        <div style={{ position: "absolute", left: 1380, top: 1000 }}><PR.Car type="sports" c="#C83A3A" w={640} flip /></div>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 1120px 905px, rgba(255,252,225,0.98) 0px, rgba(255,245,200,0.75) 120px, rgba(255,240,200,0) 520px)" }} />
        <Stick f={0} x={700} y={1010} size={330} head="G24" face={-1} expr={3} pose={{ ...P.wave, armF: [110, 60] }} headScale={0.78} holdBack={<PR.Suitcase />} />
      </AbsoluteFill>
      {/* warm/cool split so the eye goes from her face to the light */}
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 45%)" }} />
      <div style={{ position: "absolute", left: 60, top: 70, width: 900, fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: v === 0 ? 190 : 140, lineHeight: 0.95, color: "#FFF", WebkitTextStroke: "8px #111", paintOrder: "stroke fill", textShadow: "10px 10px 0 #111", transform: "rotate(-4deg)" }}>{text}</div>
      {/* red arrow to the headlights */}
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
        <path d="M1180 420 Q1420 360 1530 640" fill="none" stroke="#111" strokeWidth={30} strokeLinecap="round" />
        <path d="M1180 420 Q1420 360 1530 640" fill="none" stroke="#E8303A" strokeWidth={18} strokeLinecap="round" />
        <path d="M1470 600 L1540 690 L1585 580 Z" fill="#E8303A" stroke="#111" strokeWidth={7} strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", right: 40, top: 40, padding: "8px 22px", background: "#FFE04A", border: "6px solid #111", borderRadius: 12, fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: 64, color: "#111", transform: "rotate(5deg)" }}>NPC</div>
    </AbsoluteFill>
  );
};
