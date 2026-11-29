import React from "react";
import { INK, O, PAL, Layer, Floor, ArchWindow, Door, Shelf, Banner, Amphora, Stool, Table, Goblet, Bowl, Scroll, Column, Torch, Lamp, Cushion, Bucket } from "./FlatKit";

export type Item = { y: number; node: React.ReactNode };
export interface SetOut { bg: React.ReactNode; items: Item[]; fg?: React.ReactNode; light: React.ReactNode; horizon: number }

const Wall: React.FC<{ y1: number; y2: number; top: string; bottom: string; id: string }> = ({ y1, y2, top, bottom, id }) => (
  <g>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
    <rect x={-700} y={y1} width={3320} height={y2 - y1} fill={`url(#${id})`} />
  </g>
);

const GreekKey: React.FC<{ y: number; c?: string }> = ({ y, c = PAL.ochre }) => {
  const els: React.ReactNode[] = [];
  for (let x = -700; x < 2620; x += 44) els.push(<path key={x} d={`M ${x} ${y + 18} L ${x} ${y} L ${x + 28} ${y} L ${x + 28} ${y + 12} L ${x + 12} ${y + 12} L ${x + 12} ${y + 6}`} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />);
  return <g opacity={0.8}>{els}</g>;
};

/** Plaster wall brush marks + cracks so walls are not empty (Miko keeps walls quiet but never blank). */
const WallMarks: React.FC<{ y1: number; y2: number }> = ({ y1, y2 }) => {
  const els: React.ReactNode[] = [];
  for (let i = 0; i < 18; i++) {
    const x = (i * 337) % 2600 - 500, y = y1 + ((i * 151) % (y2 - y1 - 60)) + 20, w = 90 + (i * 53) % 180;
    els.push(<path key={i} d={`M ${x} ${y} q ${w / 2} ${-10 - (i % 4) * 3} ${w} ${(i % 3) * 3}`} fill="none" stroke="#1E1424" strokeOpacity={0.10} strokeWidth={5} strokeLinecap="round" />);
  }
  return <g>{els}</g>;
};

/* ============ PALACE QUARTERS (warm room, window left, door right) ============ */
export function quarters(t: number, night: boolean): SetOut {
  const H = 650;
  const wallTop = night ? "#35243A" : "#5A3B4A", wallBot = night ? "#2A1C2F" : "#4A3040";
  const bg = (
    <>
      <Layer p={0.35} zk={0.4} blur={1.4}>
        <Wall y1={-300} y2={H} top={wallTop} bottom={wallBot} id="qWall" />
        <WallMarks y1={-300} y2={H - 140} />
        <GreekKey y={140} />
        <rect x={-700} y={118} width={3320} height={10} fill={PAL.trim} stroke={INK} strokeWidth={4} />
        <rect x={-700} y={166} width={3320} height={10} fill={PAL.trim} stroke={INK} strokeWidth={4} />
        <rect x={-700} y={470} width={3320} height={H - 470} fill={night ? "#2C1D31" : "#3E2A39"} stroke={INK} strokeWidth={5} />
        <rect x={-700} y={462} width={3320} height={12} fill={PAL.trim} stroke={INK} strokeWidth={4} />
        <ArchWindow x={500} y={470} w={190} h={250} night={night} />
        <ArchWindow x={1320} y={470} w={190} h={250} night={night} />
        <Door x={920} y={H} w={170} h={330} />
        <Banner x={1700} y={190} w={120} h={250} c={PAL.red} />
        <Banner x={140} y={190} w={120} h={250} c={PAL.teal} />
        <Torch x={760} y={400} t={t} s={0.9} glow={night ? 1.1 : 0.55} />
        <Torch x={1090} y={400} t={t} s={0.9} glow={night ? 1.1 : 0.55} />
      </Layer>
      <Layer p={1}>
        <Floor horizon={H} vp={960} c1={night ? "#2A1B2A" : "#4C3340"} c2={night ? "#3B2433" : "#6A4A48"} />
        {/* rug */}
        <path d="M 560 760 L 1360 760 L 1560 1010 L 360 1010 Z" fill={PAL.red} {...O} />
        <path d="M 600 780 L 1320 780 L 1490 988 L 430 988 Z" fill="none" stroke={PAL.ochre} strokeWidth={9} />
        <path d="M 640 800 L 1280 800 L 1420 968 L 500 968 Z" fill="#7C2A28" stroke={INK} strokeWidth={3} />
        <path d="M 960 810 L 1090 880 L 960 950 L 830 880 Z" fill={PAL.ochre} stroke={INK} strokeWidth={4} />
      </Layer>
    </>
  );
  const items: Item[] = [
    { y: 700, node: <Shelf x={1640} y={380} w={300}><Amphora x={-90} y={0} s={0.5} c={PAL.terracotta} /><Amphora x={-20} y={0} s={0.42} c={PAL.clay} /><Bowl x={70} y={0} s={0.7} /><Goblet x={120} y={0} s={0.9} /></Shelf> },
    { y: 720, node: <Amphora x={190} y={760} s={1.05} /> },
    { y: 760, node: <Table x={1570} y={790} w={340} h={170}><Scroll x={-60} y={0} s={0.9} rot={-4} /><Goblet x={70} y={0} s={1.1} /><Bowl x={150} y={0} s={0.6} fruit /></Table> },
    { y: 770, node: <Stool x={1330} y={790} s={0.9} /> },
  ];
  const light = (
    <>
      {/* window light shafts onto floor + glow pools */}
      <g style={{ mixBlendMode: "screen" }} opacity={night ? 0.5 : 0.85}>
        <path d="M 440 470 L 570 470 L 900 1010 L 560 1010 Z" fill="url(#shaft)" opacity={0.55} />
        <path d="M 1260 470 L 1390 470 L 1560 1010 L 1210 1010 Z" fill="url(#shaft)" opacity={0.4} />
      </g>
    </>
  );
  return { bg, items, light, horizon: H };
}

/* ============ PALACE CORRIDOR (one-point perspective, columns, red carpet) ============ */
export function corridor(t: number, night: boolean): SetOut {
  const H = 560, VP = 960;
  const persp = (s: number) => ({ // s: 1 near ... 0.14 far
    xl: VP + (-940 - VP) * s, xr: VP + (2860 - VP) * s, yb: H + (1180 - H) * s, yt: H + (-560 - H) * s,
  });
  const cols: React.ReactNode[] = [];
  const ss = [1.05, 0.66, 0.42, 0.27, 0.18];
  ss.forEach((s, i) => {
    const p = persp(s);
    const w = 150 * s;
    const hgt = (p.yb - p.yt) * 0.92;
    cols.push(<Column key={"l" + i} x={VP + (-720 - VP) * s} y={p.yb - 14 * s} h={hgt} w={w} c={night ? "#6D5660" : PAL.stone} />);
    cols.push(<Column key={"r" + i} x={VP + (2640 - VP) * s} y={p.yb - 14 * s} h={hgt} w={w} c={night ? "#6D5660" : PAL.stone} />);
  });
  const bg = (
    <>
      <Layer p={0.22} zk={0.35} blur={1.2}>
        <Wall y1={-300} y2={H + 20} top={night ? "#2D2038" : "#5C4258"} bottom={night ? "#3A2538" : "#7A5260"} id="cFar" />
        {/* far arch with warm light */}
        <path d="M 820 560 L 820 380 A 140 140 0 0 1 1100 380 L 1100 560 Z" fill={PAL.stone} {...O} />
        <path d="M 850 560 L 850 384 A 110 110 0 0 1 1070 384 L 1070 560 Z" fill={night ? "#3A2E5A" : "#E8C78A"} {...O} strokeWidth={4} />
        <path d="M 850 560 L 1070 560 L 1070 470 L 850 470 Z" fill="#FFE2A8" opacity={0.65} />
        <Door x={960} y={560} w={90} h={130} />
      </Layer>
      <Layer p={0.8} zk={0.85}>
        {/* side walls receding */}
        <path d={`M -940 -560 L ${VP + (-940 - VP) * 0.14} ${persp(0.14).yt} L ${VP + (-940 - VP) * 0.14} ${persp(0.14).yb} L -940 1180 Z`} fill={night ? "#3A2740" : "#5E4252"} {...O} />
        <path d={`M 2860 -560 L ${VP + (2860 - VP) * 0.14} ${persp(0.14).yt} L ${VP + (2860 - VP) * 0.14} ${persp(0.14).yb} L 2860 1180 Z`} fill={night ? "#2F2036" : "#4F3647"} {...O} />
        <path d={`M -940 -200 L ${VP + (-940 - VP) * 0.14} ${H - 190 * 0.14 - 20} L ${VP + (-940 - VP) * 0.14} ${H + 170 * 0.14} L -940 560 Z`} fill={PAL.trim} opacity={0.14} />
      </Layer>
      <Layer p={1}>
        {/* floor + carpet */}
        <Floor horizon={H} vp={VP} c1={night ? "#2A1B2A" : "#4B3340"} c2={night ? "#3B2433" : "#6C4C4C"} kind="tile" />
        <path d={`M ${VP - 60} ${H} L ${VP + 60} ${H} L ${VP + 520} 1200 L ${VP - 520} 1200 Z`} fill={PAL.red} {...O} />
        <path d={`M ${VP - 46} ${H} L ${VP - 428} 1200 M ${VP + 46} ${H} L ${VP + 428} 1200`} stroke={PAL.ochre} strokeWidth={8} />
        {cols}
      </Layer>
    </>
  );
  const items: Item[] = [
    { y: 640, node: <Torch x={VP - 420} y={400} t={t} s={1.1} glow={night ? 1.3 : 0.5} /> },
    { y: 640, node: <Torch x={VP + 420} y={400} t={t} s={1.1} glow={night ? 1.3 : 0.5} /> },
    { y: 700, node: <Amphora x={VP + 640} y={820} s={1.3} c={PAL.terracotta} /> },
  ];
  const light = (
    <g style={{ mixBlendMode: "screen" }} opacity={night ? 0.9 : 0.5}>
      <ellipse cx={VP - 420} cy={880} rx={260} ry={52} fill="#FF9A3A" opacity={0.28} />
      <ellipse cx={VP + 420} cy={880} rx={260} ry={52} fill="#FF9A3A" opacity={0.28} />
    </g>
  );
  return { bg, items, light, horizon: H };
}

/* ============ BANQUET HALL (emperor's hall: columns, curtains, long table) ============ */
export function banquet(t: number, night: boolean): SetOut {
  const H = 600;
  const bg = (
    <>
      <Layer p={0.3} zk={0.4} blur={1.4}>
        <Wall y1={-300} y2={H} top="#3B2641" bottom="#5C3A4C" id="bWall" />
        <WallMarks y1={-300} y2={H - 120} />
        <GreekKey y={150} />
        <rect x={-700} y={126} width={3320} height={10} fill={PAL.trim} stroke={INK} strokeWidth={4} />
        {/* big arched openings with sky */}
        {[260, 960, 1660].map((x) => (
          <g key={x}>
            <path d={`M ${x - 170} ${H} L ${x - 170} 300 A 170 170 0 0 1 ${x + 170} 300 L ${x + 170} ${H} Z`} fill={PAL.stone} {...O} />
            <path d={`M ${x - 140} ${H} L ${x - 140} 304 A 140 140 0 0 1 ${x + 140} 304 L ${x + 140} ${H} Z`} fill="#CFA86C" {...O} strokeWidth={4} />
            <path d={`M ${x - 140} ${H} L ${x - 140} 450 L ${x + 140} 450 L ${x + 140} ${H} Z`} fill="#B9573E" opacity={0.35} />
          </g>
        ))}
        <Banner x={610} y={150} w={110} h={300} c={PAL.red} />
        <Banner x={1310} y={150} w={110} h={300} c={PAL.red} />
        <Banner x={-40} y={150} w={110} h={300} c={PAL.teal} />
        <Banner x={1960} y={150} w={110} h={300} c={PAL.teal} />
      </Layer>
      <Layer p={0.7} zk={0.8}>
        <Column x={110} y={H + 60} h={560} w={150} />
        <Column x={1810} y={H + 60} h={560} w={150} />
      </Layer>
      <Layer p={1}>
        <Floor horizon={H} vp={960} c1="#4A3440" c2="#7A5848" kind="tile" />
        <path d="M 760 700 L 1160 700 L 1360 1010 L 560 1010 Z" fill={PAL.red} {...O} />
        <path d="M 800 720 L 1120 720 L 1280 990 L 640 990 Z" fill="none" stroke={PAL.ochre} strokeWidth={7} />
      </Layer>
    </>
  );
  const longTable = (
    <Table x={960} y={720} w={820} h={110}>
      <Bowl x={-250} y={0} s={0.8} fruit /><Goblet x={-110} y={0} s={1} /><Bowl x={30} y={0} s={0.7} /><Goblet x={150} y={0} s={1} /><Bowl x={290} y={0} s={0.8} fruit />
    </Table>
  );
  const items: Item[] = [
    { y: 700, node: longTable },

    { y: 680, node: <Amphora x={420} y={720} s={1.2} c={PAL.terracotta} /> },
  ];
  const light = (
    <g style={{ mixBlendMode: "screen" }} opacity={0.7}>
      <path d="M 90 300 L 430 300 L 760 1010 L 300 1010 Z" fill="url(#shaft)" opacity={0.35} />
      <path d="M 1500 300 L 1830 300 L 1660 1010 L 1210 1010 Z" fill="url(#shaft)" opacity={0.28} />
    </g>
  );
  return { bg, items, light, horizon: H };
}

export const SETS: Record<string, (t: number, night: boolean) => SetOut> = {
  palace_quarters_day: quarters,
  palace_corridor_day: corridor,
  banquet_hall_day: banquet,
};
export { Cushion, Bucket };
