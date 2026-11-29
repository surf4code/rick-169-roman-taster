import React from "react";
import { AbsoluteFill } from "remotion";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { MikoHead, HoodieBody, CapHair, Beard, CurlyHair, Sleeve } from "./chars";

/**
 * T08 recreation (Miko 41.7 s): three passengers on a bus, rack focus.
 * Lesson: characters live at different depths, so each gets its OWN blur (foreground lead soft, the two talkers sharp),
 * seat backs sit between them as a mid layer, the bus interior is a mush of shapes.
 */
const I = MK.ink;
export const T08: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      <defs>
        <RimDefs id="t08rim" dx={-3} dy={-2} color="#E8DCF4" strength={0.6} halo={3} edge={1.6} />
        <filter id="t08bg"><feGaussianBlur stdDeviation="16" /></filter>
        <filter id="t08b5"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="t08b1"><feGaussianBlur stdDeviation="1.1" /></filter>
        <filter id="t08b05"><feGaussianBlur stdDeviation="0.6" /></filter>
        <linearGradient id="t08bgG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4e4254" /><stop offset="0.5" stopColor="#5a5260" /><stop offset="1" stopColor="#6e6070" /></linearGradient>
      </defs>
      {/* bus interior, defocused */}
      <rect x={0} y={0} width={1280} height={720} fill="url(#t08bgG)" />
      <g filter="url(#t08bg)">
        <rect x={0} y={45} width={1280} height={70} fill="#5a5064" />
        <rect x={140} y={40} width={22} height={600} fill="#b89a3a" opacity={0.7} />
        <ellipse cx={60} cy={205} rx={70} ry={70} fill="#4a3c48" /><ellipse cx={62} cy={250} rx={60} ry={45} fill="#9a90a0" />
        <rect x={0} y={320} width={140} height={150} fill="#8e5a3c" />
        <rect x={0} y={480} width={170} height={200} fill="#7a6a5e" />
        <ellipse cx={230} cy={220} rx={60} ry={70} fill="#8e8496" />
        <rect x={180} y={360} width={150} height={320} fill="#4a5488" />
        <rect x={560} y={60} width={250} height={140} fill="#9aa0a0" opacity={0.5} />
        <rect x={1150} y={100} width={130} height={500} fill="#7a6a84" />
      </g>
      {/* left talker: cap + stubble, red top, sharp */}
      <g filter="url(#t08b05)">
        <g filter="url(#t08rim)">
          <Sleeve pts={[[300, 690], [270, 560], [282, 470]]} w={82} fill="#A94C5B" />
          <path d="M 300 470 C 330 430 380 416 430 414 L 500 414 C 540 418 570 430 590 450 L 600 520 L 300 520 Z" fill="#A94C5B" stroke={I} strokeWidth={9} strokeLinejoin="round" />
          <MikoHead cx={417} cy={255} r={142} shape="box" turn={0.32} look={-0.02} brows="angry" eyes="half" mouth="smile" mouthScale={0.8} curl={false}
            light={{ fill: ["#DCD4E0", "#C4BACA"], angle: 0 }} hair={<CapHair color="#4E5A8E" band="#6a4a2a" />} under={<Beard color="#B4A4A6" seed={5} />} />
        </g>
      </g>
      {/* middle talker: curly hair, dark top, slightly soft */}
      <g filter="url(#t08b1)">
        <g filter="url(#t08rim)">
          <path d="M 610 470 C 630 430 680 420 722 420 C 770 420 820 432 840 470 L 850 520 L 600 520 Z" fill="#4A3A48" stroke={I} strokeWidth={8} strokeLinejoin="round" />
          <rect x={704} y={392} width={36} height={34} fill="#C8BED0" stroke={I} strokeWidth={6} />
          <MikoHead cx={722} cy={275} r={124} turn={-0.12} look={-0.05} brows="flat" eyes="half" mouth="smile" mouthScale={0.7} curl={false}
            light={{ fill: ["#C9BECC", "#B2A6BA"], angle: 0 }} hair={<CurlyHair color="#2E1C28" />} />
        </g>
      </g>
      {/* seat backs between the rows */}
      <g filter="url(#t08b1)">
        <path d="M 320 470 C 320 452 336 444 356 444 L 726 444 C 746 444 760 452 760 470 L 760 680 L 320 680 Z" fill="#4C5783" stroke={I} strokeWidth={8} />
        <path d="M 320 470 C 320 452 336 444 356 444 L 726 444 C 746 444 760 452 760 470 L 760 520 L 320 520 Z" fill="#7F6784" />
        <path d="M 760 470 C 760 452 776 444 796 444 L 1000 444 L 1000 680 L 760 680 Z" fill="#495480" stroke={I} strokeWidth={8} />
        <path d="M 760 470 C 760 452 776 444 796 444 L 1000 444 L 1000 520 L 760 520 Z" fill="#7A6684" />
      </g>
      {/* foreground lead: big, defocused */}
      <g filter="url(#t08b5)">
        <HoodieBody cx={1058} cy={272} r={194} color={["#B07A22", "#8E5C1C"]} collar="#8A5A18" neck="#D6D0DC" />
        <MikoHead cx={1058} cy={272} r={194} turn={-0.02} look={-0.02} brows="flat" eyes="half" mouth="flat" curl="#6a6a7a"
          light={{ fill: ["#CAC2CE", "#BDB4C4"], angle: 0 }} />
      </g>
      <radialGradient id="t08vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.6" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t08vig)" />
      <Grain seed={8} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
