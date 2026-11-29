import React from "react";
import { AbsoluteFill } from "remotion";
import { Letterbox, Grain } from "./kit";
import { MikoHead } from "./chars";

/**
 * T02 recreation (Miko 8.0 s): the "number reveal" — camera tilted up off the top of the head to the glowing
 * number, fogged mirror behind with two bright light columns and sparkle dots around the number.
 * Lesson: the counter gets its own shot; only the curl + crown of the head stay in frame as the anchor.
 */
export const T02: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      <defs>
        <linearGradient id="t02top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a7064" /><stop offset="0.5" stopColor="#6a5054" /><stop offset="1" stopColor="#4a3a44" /></linearGradient>
        <linearGradient id="t02mir" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8b4c0" /><stop offset="0.22" stopColor="#9a909e" /><stop offset="0.4" stopColor="#5e4e58" /><stop offset="0.6" stopColor="#5a4a56" /><stop offset="0.78" stopColor="#968c9a" /><stop offset="1" stopColor="#b4b0bc" />
        </linearGradient>
        <linearGradient id="t02fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#241a26" stopOpacity="0.8" /></linearGradient>
        <filter id="t02b20"><feGaussianBlur stdDeviation="20" /></filter>
        <filter id="t02b3"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id="t02glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id="t02dot" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {/* bathroom wall + light above the mirror, mirror frame band */}
      <rect x={0} y={0} width={1280} height={170} fill="url(#t02top)" />
      <ellipse cx={640} cy={70} rx={420} ry={40} fill="#c8a880" opacity={0.5} filter="url(#t02b20)" />
      <rect x={0} y={160} width={1280} height={62} fill="#6c6870" filter="url(#t02b3)" />
      {/* fogged mirror: two bright light columns, darker middle */}
      <rect x={0} y={222} width={1280} height={460} fill="url(#t02mir)" />
      <g filter="url(#t02b20)">
        <ellipse cx={190} cy={330} rx={190} ry={120} fill="#e0dce6" opacity={0.7} />
        <ellipse cx={1100} cy={290} rx={150} ry={90} fill="#dcd8e4" opacity={0.55} />
      </g>
      <rect x={0} y={222} width={1280} height={460} fill="url(#t02fade)" />
      <path d="M 968 230 L 968 445" stroke="#d8d4e0" strokeWidth={3} opacity={0.7} />
      <circle cx={968} cy={460} r={14} fill="#f2f0f6" filter="url(#t02dot)" />
      {/* sparkles */}
      {[[340, 288], [430, 310], [258, 300], [105, 318], [468, 398], [770, 392], [824, 336], [858, 322], [888, 316], [928, 246], [1022, 254]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 6 : 4} fill="#F4F2FA" filter="url(#t02dot)" opacity={0.9} />)}
      {/* the number */}
      {/* Miko's numerals are wide and round: draw the 0 as a ring (outer 101x119, hole 36x67) */}
      <path d="M 640 256 A 101 119 0 1 1 639.9 256 Z M 640 308 A 36 67 0 1 0 640.1 308 Z" fill="#ECEAF4" fillRule="evenodd" filter="url(#t02glow)" />
      {/* crown of the head + curl at the bottom of frame (slightly soft) */}
      <g filter="url(#t02b3)">
        <MikoHead cx={652} cy={806} r={178} brows="none" eyes="none" mouth="none" curl="#8890b8" light={{ fill: ["#D8D8EA", "#B8BCD8"], angle: 0 }} />
      </g>
      <radialGradient id="t02vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t02vig)" />
      <Grain seed={2} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
