import React from "react";
import { INK, O, PAL, Layer, Floor, ArchWindow, Door, Shelf, Banner, Amphora, Stool, Table, Goblet, Bowl, Scroll, Column, Torch, Lamp, Cushion, Bucket, Plant, Bust, Basket, Couch, Brazier, Fresco, Sacks, Logs } from "./FlatKit";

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
  return <g opacity={0.4}>{els}</g>;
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
      <Layer p={0.35} zk={0.4} blur={3.6}>
        <Wall y1={-300} y2={H} top={wallTop} bottom={wallBot} id="qWall" />
        <WallMarks y1={-300} y2={H - 140} />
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
      <Layer p={1} blur={1.2}>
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
    { y: 700, node: <Couch x={1010} y={706} w={380} c={PAL.teal} /> },
    { y: 740, node: <Plant x={1800} y={800} s={1.05} /> },
    { y: 745, node: <Bust x={720} y={712} s={0.75} /> },
    { y: 790, node: <Basket x={330} y={830} s={0.9} /> },
    { y: 690, node: <Brazier x={1330} y={712} s={0.7} t={t} /> },
  ];
  const light = (
    <>
      <g style={{ mixBlendMode: "screen" }} opacity={night ? 0.2 : 0.55}>
        <ellipse cx={500} cy={330} rx={240} ry={270} fill="url(#softGlow)" opacity={0.7} />
        <ellipse cx={1320} cy={330} rx={240} ry={270} fill="url(#softGlow)" opacity={0.7} />
      </g>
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
      <Layer p={0.22} zk={0.35} blur={3.6}>
        <Wall y1={-300} y2={H + 20} top={night ? "#2D2038" : "#5C4258"} bottom={night ? "#3A2538" : "#7A5260"} id="cFar" />
        {/* far arch with warm light */}
        <path d="M 820 560 L 820 380 A 140 140 0 0 1 1100 380 L 1100 560 Z" fill={PAL.stone} {...O} />
        <path d="M 850 560 L 850 384 A 110 110 0 0 1 1070 384 L 1070 560 Z" fill={night ? "#3A2E5A" : "#E8C78A"} {...O} strokeWidth={4} />
        <path d="M 850 560 L 1070 560 L 1070 470 L 850 470 Z" fill="#FFE2A8" opacity={0.65} />
        <Door x={960} y={560} w={90} h={130} />
      </Layer>
      <Layer p={0.8} zk={0.85} blur={1.1}>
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
    { y: 660, node: <Bust x={VP - 640} y={700} s={0.9} /> },
    { y: 700, node: <Plant x={VP - 760} y={880} s={1.15} /> },
    { y: 640, node: <Couch x={VP + 560} y={690} w={300} stone s={0.9} /> },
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
      <Layer p={0.3} zk={0.4} blur={3.6}>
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
      <Layer p={1} blur={1.2}>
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

    { y: 680, node: <Amphora x={470} y={730} s={1.1} c={PAL.terracotta} /> },
    { y: 860, node: <Brazier x={650} y={870} s={0.85} t={t} /> },
    { y: 860, node: <Brazier x={1270} y={870} s={0.85} t={t} /> },
    { y: 700, node: <Plant x={160} y={880} s={1.1} /> },
    { y: 700, node: <Couch x={1480} y={690} w={300} c={PAL.red} s={0.8} /> },
    { y: 680, node: <Bust x={1760} y={710} s={0.85} /> },
  ];
  const light = (
    <g style={{ mixBlendMode: "screen" }} opacity={0.7}>
      <ellipse cx={260} cy={420} rx={260} ry={300} fill="url(#softGlow)" opacity={0.6} /><ellipse cx={960} cy={420} rx={260} ry={300} fill="url(#softGlow)" opacity={0.6} /><ellipse cx={1660} cy={420} rx={260} ry={300} fill="url(#softGlow)" opacity={0.6} />
      <path d="M 90 300 L 430 300 L 760 1010 L 300 1010 Z" fill="url(#shaft)" opacity={0.35} />
      <path d="M 1500 300 L 1830 300 L 1660 1010 L 1210 1010 Z" fill="url(#shaft)" opacity={0.28} />
    </g>
  );
  return { bg, items, light, horizon: H };
}


/* ============ PALACE KITCHEN (stone, oven glow, hanging pots, work table) ============ */
const Barrel: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={72} ry={12} fill="#000" opacity={0.3} />
    <path d="M -58 -120 C -76 -80 -76 -40 -58 0 L 58 0 C 76 -40 76 -80 58 -120 Z" fill={PAL.wood} {...O} />
    <path d="M -70 -88 Q 0 -74 70 -88 M -72 -40 Q 0 -26 72 -40" fill="none" stroke={PAL.ochre} strokeWidth={7} />
    <ellipse cx={0} cy={-120} rx={58} ry={14} fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d="M -44 -100 C -52 -70 -50 -40 -42 -14" fill="none" stroke="#FFD9A0" strokeOpacity={0.35} strokeWidth={8} strokeLinecap="round" />
  </g>
);
const Pot: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 -80 L 0 -44" stroke={INK} strokeWidth={5} />
    <path d="M -34 -40 C -40 0 -28 30 0 30 C 28 30 40 0 34 -40 Z" fill="#8A6A5A" {...O} />
    <ellipse cx={0} cy={-40} rx={34} ry={8} fill="#2A1A24" {...O} strokeWidth={4} />
    <path d="M -24 -26 C -28 -6 -22 12 -12 20" fill="none" stroke="#FFE2B0" strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" />
  </g>
);
const Herbs: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 0 L 0 -40" stroke={INK} strokeWidth={4} />
    {[-16, 0, 16].map((d, i) => (<path key={i} d={`M ${d * 0.3} -40 C ${d * 2} -20 ${d * 2.2} 40 ${d} 70 C ${d * 0.2} 40 ${d * 0.2} -10 ${d * 0.3} -40 Z`} fill={i === 1 ? "#7C9A4C" : "#5E7C3C"} {...O} strokeWidth={3.5} />))}
  </g>
);
export function kitchen(t: number, night: boolean): SetOut {
  const H = 640;
  const f = 1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 23);
  const bricks: React.ReactNode[] = [];
  for (let r = 0; r < 12; r++) for (let c = -4; c < 18; c++) {
    const x = c * 190 + (r % 2) * 95, y = -280 + r * 80;
    bricks.push(<rect key={r + "-" + c} x={x} y={y} width={190} height={80} fill={((r * 7 + c * 3) % 5 === 0) ? "#5A3C44" : "#4E343E"} stroke={INK} strokeOpacity={0.28} strokeWidth={3} />);
  }
  const bg = (
    <>
      <Layer p={0.35} zk={0.4} blur={2.2}>
        <Wall y1={-300} y2={H} top={night ? "#2E1F2C" : "#4B3340"} bottom={night ? "#3A2530" : "#5C3C44"} id="kWall" />
        <g opacity={night ? 0.55 : 0.8}>{bricks}</g>
        <rect x={-700} y={-60} width={3320} height={44} fill={PAL.woodDark} stroke={INK} strokeWidth={5} />
        {/* big oven arch with fire */}
        <path d="M 700 640 L 700 330 A 260 260 0 0 1 1220 330 L 1220 640 Z" fill={PAL.stoneDark} {...O} />
        <path d="M 740 640 L 740 340 A 220 220 0 0 1 1180 340 L 1180 640 Z" fill="#2A1620" {...O} strokeWidth={4} />
        <circle cx={960} cy={560} r={260 * f} fill="url(#torchGlow)" />
        <path d={`M 880 640 C 860 580 900 560 920 520 C 930 560 960 540 960 490 C 990 540 1010 560 1040 520 C 1050 570 1080 590 1040 640 Z`} fill="#FF8A2A" {...O} strokeWidth={4} transform={`scale(1 ${f}) translate(0 ${(1 - f) * 640})`} />
        <path d="M 920 640 C 910 600 940 590 960 560 C 980 590 1010 600 1000 640 Z" fill="#FFD36A" />
        {/* hanging pots & herbs on a rail */}
        <path d="M 140 130 L 560 130" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <Pot x={210} y={150} s={1} /><Pot x={330} y={150} s={0.8} /><Pot x={450} y={150} s={1.1} />
        <Herbs x={1420} y={20} s={1.1} /><Herbs x={1530} y={20} s={0.95} /><Herbs x={1640} y={20} s={1.15} />
        <Shelf x={1560} y={360} w={420}><Amphora x={-130} y={0} s={0.5} c={PAL.terracotta} /><Amphora x={-50} y={0} s={0.42} c={PAL.clay} /><Bowl x={40} y={0} s={0.7} /><Bowl x={120} y={0} s={0.6} fruit /></Shelf>
        <Shelf x={300} y={420} w={420}><Bowl x={-100} y={0} s={0.7} /><Amphora x={0} y={0} s={0.46} c={PAL.clay} /><Goblet x={90} y={0} s={0.9} /></Shelf>
      </Layer>
      <Layer p={1} blur={1.4}>
        <Floor horizon={H} vp={960} c1={night ? "#251A26" : "#3F2E3C"} c2={night ? "#352230" : "#5A4048"} kind="tile" />
        <path d="M 740 700 L 1180 700 L 1360 1010 L 560 1010 Z" fill="#E9A34A" opacity={night ? 0.22 : 0.12} />
      </Layer>
    </>
  );
  const items: Item[] = [
    { y: 740, node: <Table x={1500} y={800} w={430} h={190}><Bowl x={-120} y={0} s={0.9} fruit /><Scroll x={30} y={0} s={0.7} /><Goblet x={140} y={0} s={1.1} /></Table> },
    { y: 720, node: <Barrel x={230} y={790} s={1.1} /> },
    { y: 780, node: <Stool x={1190} y={800} s={0.8} /> },
    { y: 860, node: <Sacks x={1760} y={880} s={1.0} /> },
    { y: 700, node: <Logs x={540} y={720} s={0.9} /> },
    { y: 700, node: <Basket x={960} y={724} s={0.8} /> },
    { y: 700, node: <Plant x={90} y={760} s={0.9} /> },
  ];
  const light = (<g style={{ mixBlendMode: "screen" }} opacity={night ? 0.8 : 0.5}><ellipse cx={960} cy={760} rx={520} ry={120} fill="#FF9A3A" opacity={0.18 * f} /></g>);
  return { bg, items, light, horizon: H };
}

/* ============ COURTYARD (Rome, dusk sky, aqueduct, portico, fountain) ============ */
const Cypress: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 -260 C 40 -200 46 -90 26 0 L -26 0 C -46 -90 -40 -200 0 -260 Z" fill="#3E4A44" {...O} strokeWidth={4} />
    <path d="M -10 -200 C -20 -140 -18 -70 -12 -20" stroke="#6C8272" strokeOpacity={0.5} strokeWidth={8} fill="none" strokeLinecap="round" />
  </g>
);
export function courtyard(t: number, night: boolean): SetOut {
  const H = 600;
  const arches: React.ReactNode[] = [];
  for (let i = -2; i < 10; i++) {
    const x = i * 260;
    arches.push(<g key={i}><path d={`M ${x} 540 L ${x} 420 A 90 90 0 0 1 ${x + 180} 420 L ${x + 180} 540 Z`} fill="#7B5C74" stroke={INK} strokeOpacity={0.5} strokeWidth={4} /><path d={`M ${x + 30} 540 L ${x + 30} 428 A 60 60 0 0 1 ${x + 150} 428 L ${x + 150} 540 Z`} fill="#A47C96" /></g>);
  }
  const bg = (
    <>
      <Layer p={0.12} zk={0.2} blur={4.5}>
        <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E6FA8" /><stop offset="0.55" stopColor="#E7A178" /><stop offset="1" stopColor="#F3C48A" /></linearGradient></defs>
        <rect x={-700} y={-300} width={3320} height={H + 300} fill="url(#sky)" />
        <circle cx={1280} cy={420} r={150} fill="#FFD9A0" opacity={0.55} />
        <circle cx={1280} cy={420} r={70} fill="#FFF1C8" opacity={0.9} />
        <path d="M -700 470 L -400 400 L -200 450 L 120 380 L 420 460 L 800 400 L 1200 470 L 1600 390 L 2000 460 L 2620 410 L 2620 600 L -700 600 Z" fill="#7A5A7C" opacity={0.7} />
      </Layer>
      <Layer p={0.3} zk={0.4} blur={2.6}>
        <g>{arches}</g>
        <rect x={-700} y={540} width={3320} height={60} fill="#6E5068" stroke={INK} strokeWidth={4} />
        <Cypress x={300} y={600} s={1.2} /><Cypress x={1560} y={600} s={1.4} /><Cypress x={1760} y={600} s={1.0} />
      </Layer>
      <Layer p={0.8} zk={0.85} blur={1.6}>
        <Column x={180} y={H + 40} h={520} w={130} c="#A88B7C" />
        <Column x={1760} y={H + 40} h={520} w={130} c="#A88B7C" />
        <rect x={-100} y={H - 520} width={560} height={40} fill="#A88B7C" stroke={INK} strokeWidth={5} />
      </Layer>
      <Layer p={1} blur={1.2}>
        <Floor horizon={H} vp={960} c1="#8A6A62" c2="#B48A72" kind="tile" />
        <path d="M 760 700 L 1160 700 L 1400 1010 L 520 1010 Z" fill="#D9A06A" opacity={0.18} />
      </Layer>
    </>
  );
  const jet = (i: number) => `M 0 -170 C ${30 + i * 18} -230 ${70 + i * 30} -170 ${64 + i * 34} -110`;
  const fountain = (
    <g transform="translate(1720 820)">
      <ellipse cx={0} cy={4} rx={190} ry={30} fill="#000" opacity={0.3} />
      <path d="M -170 -50 L -150 0 L 150 0 L 170 -50 Z" fill="#A88B7C" {...O} />
      <ellipse cx={0} cy={-50} rx={170} ry={34} fill="#A88B7C" {...O} />
      <ellipse cx={0} cy={-52} rx={150} ry={26} fill="#6FA0B8" {...O} strokeWidth={4} />
      <path d="M -22 -50 L -16 -170 L 16 -170 L 22 -50 Z" fill="#A88B7C" {...O} />
      {[-1, 0, 1].map((k) => (<path key={k} d={jet(k).replace(/ /g, " ")} transform={`scale(${k === 0 ? 1 : k} 1)`} fill="none" stroke="#CFE8F5" strokeWidth={6} strokeLinecap="round" opacity={0.85} strokeDasharray="10 8" strokeDashoffset={-t * 70} />))}
    </g>
  );
  const items: Item[] = [{ y: 760, node: fountain }, { y: 700, node: <Amphora x={230} y={780} s={1.2} c={PAL.terracotta} /> },
    { y: 650, node: <Couch x={900} y={650} w={420} stone s={0.9} /> },
    { y: 650, node: <Bust x={520} y={660} s={0.8} /> },
    { y: 700, node: <Plant x={1420} y={690} s={1.0} /> },
    { y: 860, node: <Plant x={110} y={900} s={1.2} /> }];
  const light = (<g style={{ mixBlendMode: "screen" }} opacity={0.5}><path d="M 1280 420 L 900 1010 L 1500 1010 Z" fill="url(#shaft)" opacity={0.25} /></g>);
  return { bg, items, light, horizon: H };
}

/** Miko-matched banquet hall: cool indigo walls, ONE warm doorway as the motivated light, asymmetric sparse dressing. */
export function banquetMiko(t: number, night: boolean): SetOut {
  const H = 600, DX = 1430; // the lit archway sits right of centre (asymmetry)
  const bg = (
    <>
      <Layer p={0.3} zk={0.4} blur={0.9}>
        <Wall y1={-300} y2={H} top="#2E2A5C" bottom="#4B4386" id="bmWall" />
        <rect x={-700} y={470} width={3320} height={H - 470} fill="#3A346E" />
        <rect x={-700} y={466} width={3320} height={8} fill="#7E76C4" stroke={INK} strokeWidth={3} />
        {/* the one lit archway: warm room beyond */}
        <path d={`M ${DX - 180} ${H} L ${DX - 180} 290 A 180 180 0 0 1 ${DX + 180} 290 L ${DX + 180} ${H} Z`} fill="#8C84CC" {...O} />
        <path d={`M ${DX - 148} ${H} L ${DX - 148} 296 A 148 148 0 0 1 ${DX + 148} 296 L ${DX + 148} ${H} Z`} fill="#F2B978" {...O} strokeWidth={4} />
        <path d={`M ${DX - 148} ${H} L ${DX - 148} 470 L ${DX + 148} 470 L ${DX + 148} ${H} Z`} fill="#C9774E" opacity={0.55} />
        <circle cx={DX - 60} cy={410} r={16} fill="#FFE2A8" />
        {/* a dim second arch far left, in shadow */}
        <path d={`M 120 ${H} L 120 330 A 130 130 0 0 1 380 330 L 380 ${H} Z`} fill="#3E3874" {...O} />
        <path d={`M 146 ${H} L 146 336 A 104 104 0 0 1 354 336 L 354 ${H} Z`} fill="#28234E" {...O} strokeWidth={4} />
        <Banner x={620} y={130} w={100} h={260} c="#8E3A4E" />
      </Layer>
      <Layer p={0.7} zk={0.8} blur={0.4}>
        <Column x={-10} y={H + 80} h={620} w={160} c="#5C5598" />
      </Layer>
      <Layer p={1} blur={0.3}>
        <Floor horizon={H} vp={960} c1="#2B2752" c2="#4A4384" kind="tile" />
        <path d={`M ${DX - 150} ${H} L ${DX + 150} ${H} L ${DX + 520} 1010 L ${DX - 330} 1010 Z`} fill="#F2B978" opacity={0.18} />
      </Layer>
    </>
  );
  const longTable = (
    <Table x={820} y={700} w={700} h={100}>
      <Bowl x={-200} y={0} s={0.75} fruit /><Goblet x={-60} y={0} s={0.95} /><Bowl x={110} y={0} s={0.65} />
    </Table>
  );
  const items: Item[] = [
    { y: 700, node: longTable },
    { y: 690, node: <Amphora x={320} y={735} s={1.05} c="#B86A4A" /> },
    { y: 870, node: <Brazier x={1700} y={880} s={0.8} t={t} /> },
  ];
  const light = (
    <g style={{ mixBlendMode: "screen" }} opacity={0.75}>
      <ellipse cx={DX} cy={420} rx={300} ry={320} fill="url(#softGlow)" opacity={0.55} />
      <path d={`M ${DX - 150} 300 L ${DX + 150} 300 L ${DX + 380} 1010 L ${DX - 420} 1010 Z`} fill="url(#shaft)" opacity={0.22} />
    </g>
  );
  return { bg, items, light, horizon: H };
}

export const SETS: Record<string, (t: number, night: boolean) => SetOut> = {
  palace_quarters_day: quarters,
  palace_corridor_day: corridor,
  banquet_hall_day: banquet,
  banquet_miko: banquetMiko,
  palace_kitchen_day: kitchen,
  courtyard_day: courtyard,
};
export { Cushion, Bucket };
