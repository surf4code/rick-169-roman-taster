import React from "react";
import { AbsoluteFill } from "remotion";
import { MikoHead, Eyes, Mouth, Brows } from "./chars";

/** Library check: every expression combo (Miko base + the Rick Clips set) on one sheet. */
const SET: [Eyes, Mouth, Brows, string][] = [
  ["half", "flat", "flat", "deadpan"], ["wink", "smirk", "raised", "wink smirk"], ["sly", "teeth", "angry", "toothy scheme"],
  ["happy", "laugh", "raised", "laugh"], ["squeeze", "grit", "sad", "cringe"], ["shock", "o", "raised", "shock"],
  ["open", "tongue", "raised", "goofy"], ["lash", "smile", "raised", "sweet"], ["closed", "smile", "flat", "content"], ["half", "frown", "sad", "worried"],
];
export const ExpressionSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#6a5a80" }}>
    <svg width={1280} height={720} viewBox="0 0 1280 720">
      {SET.map(([e, m, b, label], i) => {
        const cx = 128 + (i % 5) * 256, cy = 200 + Math.floor(i / 5) * 320;
        return (
          <g key={i}>
            <MikoHead cx={cx} cy={cy} r={95} eyes={e} mouth={m} brows={b} curl="#8b8ea8" light={{ fill: ["#F6F4FA", "#DAD6E6"], angle: 30 }} />
            <text x={cx} y={cy + 140} textAnchor="middle" fontFamily="Arial" fontWeight={700} fontSize={22} fill="#fff">{label}</text>
          </g>
        );
      })}
    </svg>
  </AbsoluteFill>
);
