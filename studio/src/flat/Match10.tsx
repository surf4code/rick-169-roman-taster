import React from "react";
import { Flat30, Framing } from "./Flat30";
import { Table, Goblet, Bowl, Amphora, INK } from "./FlatKit";
import plan from "../data/match10.json";

// Miko-matched framing: cool indigo hall, one warm doorway (key), a different shot size + side per cut,
// blurred foreground objects for depth, light vignette.
const SET = "banquet_miko";
const DOOR = { x: 1500, y: 380, r: 760, color: "rgba(255,196,130,0.40)" };

/** cloth hanging off the front of the table so legs behind it are hidden (no floating stick legs) */
const DrapedTable: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode }> = ({ x, y, w, h, children }) => (
  <g>
    <Table x={x} y={y} w={w} h={h}>{children}</Table>
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-w / 2 - 30} ${-h + 52} L ${w / 2 + 30} ${-h + 52} L ${w / 2 + 24} -8 Q ${w / 4} 6 0 -4 Q ${-w / 4} 6 ${-w / 2 - 24} -8 Z`} fill="#A79DD2" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {[-0.3, 0, 0.28].map((k, i) => <path key={i} d={`M ${k * w} ${-h + 70} Q ${k * w + 10} ${-h / 2} ${k * w - 6} -14`} fill="none" stroke="#8379B6" strokeWidth={5} strokeLinecap="round" />)}
      <ellipse cx={0} cy={6} rx={w * 0.6} ry={18} fill="#000" opacity={0.35} />
    </g>
  </g>
);

const FR: Record<string, Framing> = {
  // wide-ish medium, subject on the left third, warm doorway right, blurred amphora foreground
  M1: { set: SET, big: 1, dof: 4.6, cam: { x0: -200, y0: 0, z0: 1.02, x1: -40, y1: 0, z1: 1.1 }, key: DOOR,
    chars: [{ id: "scribe", x: 640, foot: 1220, s: 0.74, body: [[0, "relaxed"], [0.6, "arms_crossed"]] }],
    fg: () => <Amphora x={1537} y={1095} s={2.6} c="#1A1636" band="#2A2450" /> },
  // tight close-up, right third, column edge in the foreground
  M2: { set: SET, big: 1, dof: 5.4, cam: { x0: 260, y0: -10, z0: 1.18, x1: 220, y1: -20, z1: 1.26 }, key: { ...DOOR, x: 1700, y: 300 },
    chars: [{ id: "emperor", x: 1180, foot: 1280, s: 0.8, body: [[0, "hand_on_hip"], [0.5, "point"], [1.5, "arms_crossed"]] }],
    fg: () => <g><rect x={420} y={-300} width={190} height={1700} fill="#17132E" /><path d="M 600 -300 L 600 1400" stroke="#F2B978" strokeOpacity={0.35} strokeWidth={8} /></g> },
  // two-shot behind a draped table, slow push + drift so it never reads as a repeat
  M3: { set: SET, dof: 2.6, cam: { x0: -90, y0: 0, z0: 1.0, x1: 170, y1: -14, z1: 1.32 }, key: { x: 960, y: 640, r: 600, color: "rgba(255,178,100,0.46)", flicker: true },
    chars: [{ id: "servant_a", x: 720, foot: 900, s: 0.85, body: [[0, "hold_front"], [1.4, "pocket_one"], [2.4, "relaxed"]] }, { id: "palace_guard", x: 1220, foot: 905, s: 0.85, flip: true, body: [[0, "hands_on_hips"], [0.9, "arms_crossed"]] }],
    items: () => [{ y: 1000, node: <DrapedTable x={960} y={1000} w={760} h={260}><Goblet x={-200} y={0} s={1.5} /><Bowl x={200} y={0} s={1.4} fruit /></DrapedTable> }],
    fg: () => <Goblet x={348} y={1027} s={4} /> },
  // medium close-up left third, guard small on the right in the doorway light
  M4: { set: SET, big: 1, dof: 5.0, cam: { x0: -140, y0: 0, z0: 1.06, x1: 10, y1: 0, z1: 1.2 }, key: DOOR,
    chars: [{ id: "servant_a", x: 720, foot: 1300, s: 0.72, body: [[0, "pocket_one"], [1.2, "head_scratch"], [2.6, "pockets"]] }, { id: "palace_guard", x: 1540, foot: 1040, s: 0.6, flip: true, body: [[0, "hands_on_hips"], [1.5, "arms_crossed"]] }] },
};

export const Match10: React.FC = () => (
  <Flat30 planData={plan} framing={FR}
    grade={{ filter: "brightness(1.12) contrast(1.05) saturate(1.0)", light: { ambient: "#C9C2F2", vignette: 0.5, shaft: true } }} />
);
