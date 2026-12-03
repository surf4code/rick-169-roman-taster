import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST } from "./engine";
import { TudorFigure } from "./tudorchars";
import "./km_plan";   // registers the plan's extra cast (FRANCIS_NOSE, MARY_PREG, ...)

/** check sheet for the 2.5D ball head: every page = 4 casts x 7 head turns (frame 2 / 5: nodding up / down).
 *  frame 0-1: turns, flat look | 2: look up | 3: look down | 4: talking + expressions | 5: crowns / hoods close up */
const PAGES: string[][] = [["MARY", "ANNE_QUEEN", "HENRY", "FRANCIS_NOSE"], ["ELIZABETH", "STAFFORD", "TUTOR", "MARY_CHILD"], ["MARY", "HENRY", "ELIZABETH", "STAFFORD"], ["MARY", "HENRY", "ELIZABETH", "STAFFORD"], ["ANNE", "MARY_WIDOW", "THOMAS", "CATHERINE"], ["MARY_PREG", "LOUIS", "CLAUDE", "GEORGE"]];
const TURNS = [-1.2, -0.65, -0.3, 0, 0.3, 0.65, 1.2];
export const FaceGrid: React.FC = () => {
  const f = useCurrentFrame(), page = PAGES[Math.min(PAGES.length - 1, f)], look = f === 2 ? -0.35 : f === 3 ? 0.35 : 0;
  return (
    <AbsoluteFill style={{ background: "#E8E2D8" }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        {page.map((id, row) => { const C = CAST[id]; if (!C) return <text key={id} x={20} y={row * 270 + 140} fontSize={30}>missing {id}</text>;
          return <g key={id}>
            <text x={12} y={row * 270 + 30} fontFamily="sans-serif" fontSize={22} fill="#333">{id}{look ? ` look ${look}` : ""}</text>
            {TURNS.map((tn, k) => { const s = 0.9, cx = 150 + k * 265, cy = row * 270 + 62;
              const head = { ...C.fig.head, look, ...(f === 4 ? { mouth: k % 2 ? "talk" : "smile", mouthOpen: 0.6, eyes: k % 3 === 0 ? "squeeze" : k % 3 === 1 ? "open" : "half" } : {}) };
              return <g key={k}><g transform={`translate(${cx} ${cy}) scale(${s}) translate(-640 -340)`}><TudorFigure cx={640} cy={340} r={42} turn={tn} {...C.fig} head={head as typeof C.fig.head} /></g>
                <text x={cx} y={row * 270 + 262} textAnchor="middle" fontFamily="sans-serif" fontSize={16} fill="#666">turn {tn}</text></g>; })}
          </g>; })}
      </svg>
    </AbsoluteFill>
  );
};
