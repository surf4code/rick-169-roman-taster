import React from "react";
import { Flat30, Framing } from "./Flat30";
import { Table, Goblet, Bowl } from "./FlatKit";
import plan from "../data/match10.json";

const FR: Record<string, Framing> = {
  M1: { set: "banquet_hall_day", big: 1, dof: 5.2, cam: { x0: -260, y0: 0, z0: 1.04, x1: 20, y1: 0, z1: 1.1 },
    chars: [{ id: "scribe", x: 700, foot: 1220, s: 0.74 }] },
  M2: { set: "banquet_hall_day", big: 1, dof: 4.2, cam: { x0: 300, y0: 0, z0: 1.0, x1: 240, y1: -6, z1: 1.08 },
    chars: [{ id: "emperor", x: 1020, foot: 1250, s: 0.78 }] },
  M3: { set: "banquet_hall_day", dof: 2.4, cam: { x0: -20, y0: 0, z0: 1.0, x1: 20, y1: 0, z1: 1.08 },
    chars: [{ id: "servant_a", x: 740, foot: 900, s: 0.85 }, { id: "palace_guard", x: 1200, foot: 900, s: 0.85, flip: true }],
    items: () => [{ y: 1000, node: <Table x={960} y={1000} w={760} h={260}><Goblet x={-200} y={0} s={1.5} /><Bowl x={200} y={0} s={1.4} fruit /></Table> }] },
  M4: { set: "banquet_hall_day", big: 1, dof: 5.0, cam: { x0: -120, y0: 0, z0: 1.05, x1: 30, y1: 0, z1: 1.22 },
    chars: [{ id: "servant_a", x: 760, foot: 1300, s: 0.72 }, { id: "palace_guard", x: 1540, foot: 1050, s: 0.62, flip: true }] },
};
export const Match10: React.FC = () => <Flat30 planData={plan} framing={FR} grade={{ filter: "brightness(0.98) contrast(1.08) saturate(0.85)", tintDay: "rgba(70,80,140,0.22)" }} />;
