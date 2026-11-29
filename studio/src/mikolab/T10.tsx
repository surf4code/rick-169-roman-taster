import React from "react";
import { AbsoluteFill } from "remotion";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { MikoHead, HoodieBody, StandingGuy } from "./chars";

/**
 * T10 recreation (Miko 337 s): night hallway, over-the-shoulder.
 * Lessons: a dark, heavily blurred foreground character (back of head, no face) frames the shot;
 * one warm wall sconce makes a soft pool on the wall; the staircase is drawn as clean outlined steps.
 */
const I = MK.ink;
export const T10: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      <defs>
        <RimDefs id="t10rim" dx={-3} dy={-1} color="#F4E6C8" strength={0.75} halo={4} edge={1.8} />
        <radialGradient id="t10lamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#a68a98" stopOpacity="0.7" /><stop offset="1" stopColor="#a68a98" stopOpacity="0" /></radialGradient>
        <linearGradient id="t10wallL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5e4c62" /><stop offset="1" stopColor="#66526a" /></linearGradient>
        <filter id="t10b1"><feGaussianBlur stdDeviation="1" /></filter>
        <filter id="t10b2"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="t10b6"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="t10glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>

      {/* ---- left wall + sconce ---- */}
      <rect x={0} y={0} width={460} height={720} fill="url(#t10wallL)" />
      <ellipse cx={330} cy={360} rx={260} ry={300} fill="url(#t10lamp)" />
      <g filter="url(#t10b1)">
        <circle cx={-48} cy={455} r={72} fill="#DCD8E2" stroke={I} strokeWidth={6} />
        {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M ${4 + k * 0} ${400 + k * 28} l 10 0`} stroke={I} strokeWidth={3} />)}
        <rect x={334} y={408} width={38} height={28} fill="#8a7880" stroke={I} strokeWidth={2} />
        <path d="M 330 347 L 388 347 L 398 410 L 320 410 Z" fill="#F4F0DA" filter="url(#t10glow)" />
      </g>

      {/* ---- right wall, pictures, stairs ---- */}
      <path d="M 800 45 L 1280 45 L 1280 675 L 800 675 Z" fill="#584561" />
      <path d="M 820 45 L 1280 45 L 1280 160 L 820 140 Z" fill="#4b4361" />
      <g filter="url(#t10b1)">
        <path d="M 876 247 L 944 258 L 944 328 L 876 318 Z" fill="#3c4a6e" stroke={I} strokeWidth={5} />
        <path d="M 969 163 L 1018 170 L 1018 258 L 969 252 Z" fill="#3c4a6e" stroke={I} strokeWidth={5} />
        <path d="M 1086 208 L 1086 300" stroke={I} strokeWidth={3} />
        {/* stairs: treads + risers going up to the right */}
        {Array.from({ length: 9 }, (_, i) => {
          const x0 = 935 + i * 38, y0 = 668 - i * 62;
          return (
            <g key={i}>
              <path d={`M ${x0} ${y0} L 1280 ${y0} L 1280 ${y0 - 22} L ${x0 + 20} ${y0 - 22} Z`} fill="#5a4048" stroke={I} strokeWidth={3} />
              <path d={`M ${x0 + 20} ${y0 - 22} L 1280 ${y0 - 22} L 1280 ${y0 - 62} L ${x0 + 38} ${y0 - 62} L ${x0 + 38} ${y0 - 22} Z`} fill="#8E8AA2" stroke={I} strokeWidth={3} />
            </g>
          );
        })}
        {/* balusters + handrail */}
        {Array.from({ length: 10 }, (_, i) => <path key={"b" + i} d={`M ${955 + i * 40} ${670 - i * 60} L ${955 + i * 40} ${560 - i * 60}`} stroke="#A8A4BA" strokeWidth={5} />)}
        {Array.from({ length: 10 }, (_, i) => <path key={"bo" + i} d={`M ${955 + i * 40} ${670 - i * 60} L ${955 + i * 40} ${560 - i * 60}`} stroke={I} strokeWidth={1.5} opacity={0.6} />)}
        <path d="M 880 676 L 1280 88" stroke="#2a2040" strokeWidth={11} strokeLinecap="round" />
        <path d="M 900 672 L 1280 112" stroke="#8a7a92" strokeWidth={4} />
        <path d="M 1160 675 L 1280 430" stroke="#B8B4C8" strokeWidth={16} />
      </g>
      <rect x={800} y={640} width={480} height={40} fill="#615566" />

      {/* ---- doorway: wooden frame in perspective, the dark room beyond ---- */}
      <path d="M 470 72 L 800 158 L 800 668 L 470 668 Z" fill="#524258" />
      <path d="M 470 72 L 800 158 L 800 245 L 470 245 Z" fill="#17172C" />
      <path d="M 470 245 L 800 245 L 800 340 L 470 338 Z" fill="#62546a" />
      <path d="M 470 338 L 800 340 L 800 408 L 470 410 Z" fill="#6a4e4a" stroke={I} strokeWidth={3} />
      <path d="M 470 410 L 800 408 L 800 668 L 470 668 Z" fill="#4a3c52" />
      <path d="M 470 600 L 800 600 L 800 668 L 470 668 Z" fill="#383354" />
      <g filter="url(#t10b1)">
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${478 + k * 14} 420 L ${478 + k * 14} 540`} stroke="#3a3048" strokeWidth={8} />)}
        {/* couch + sleeper with "47" */}
        <path d="M 460 575 C 460 548 480 540 500 540 L 548 540 L 552 640 L 460 640 Z" fill="#2E2C48" stroke={I} strokeWidth={4} />
        <circle cx={505} cy={573} r={30} fill="#E8E6F2" stroke={I} strokeWidth={4} />
        <path d="M 480 566 C 482 540 518 532 534 556 C 520 552 500 556 488 572 Z" fill="#6a5a62" stroke={I} strokeWidth={3} />
        <path d="M 500 575 q 6 3 11 0 M 516 570 q 5 3 9 0" fill="none" stroke={I} strokeWidth={2.5} />
        <path d="M 455 590 C 470 580 484 586 488 600" fill="#E8E6F2" stroke={I} strokeWidth={3} />
      </g>
      <text x={507} y={536} textAnchor="middle" fontFamily="Poppins, Arial Black, sans-serif" fontWeight={900} fontSize={40} fill="#F2F0F6" filter="url(#t10glow)">47</text>
      {/* frame */}
      <path d="M 425 45 L 470 45 L 470 675 L 425 675 Z" fill="#7d615f" stroke={I} strokeWidth={3} />
      <path d="M 425 45 L 815 140 L 815 162 L 470 72 L 470 45 Z" fill="#6a4e4c" stroke={I} strokeWidth={3} />
      <path d="M 795 150 L 815 155 L 815 640 L 795 640 Z" fill="#6a4e4c" stroke={I} strokeWidth={3} />

      {/* ---- the guy in the doorway (library) with the box ---- */}
      <g filter="url(#t10rim)">
        <StandingGuy cx={658} cy={355} r={62} turn={0.08} hoodie={["#D8A43A", "#C08C2E"]} jeans="#4a5a90" shoes="#C8C2D2"
          head={{ brows: "flat", eyes: "half", mouth: "flat", curl: "#9a8a6a", light: { fill: ["#F4F2F8", "#E6E2EE"], angle: 0 } }} />
        <path d="M 642 520 L 712 518 L 716 556 L 638 558 Z" fill="#C89A5A" stroke={I} strokeWidth={5} strokeLinejoin="round" />
      </g>
      <text x={656} y={246} textAnchor="middle" fontFamily="Poppins, Arial Black, sans-serif" fontWeight={900} fontSize={86} fill="#ECEAF6" filter="url(#t10glow)">0</text>

      {/* ---- foreground: back of a guy, dark and defocused ---- */}
      <g filter="url(#t10b6)">
        <HoodieBody cx={812} cy={320} r={88} color={["#5a4a22", "#4a3a1a"]} collar="#4a3a1a" neck="#5a6090" bottom={720} />
        <MikoHead cx={805} cy={318} r={86} brows="none" eyes="none" mouth="none" curl="#6a6a80" light={{ fill: ["#6a70a0", "#525888"], angle: 0 }} />
      </g>

      <radialGradient id="t10vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t10vig)" />
      <Grain seed={10} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
