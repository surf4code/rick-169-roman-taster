import React from "react";
import { MikoHead, CapHair, Beard, CurlyHair, Sleeve, Mitten, Eyes, Brows, Mouth } from "../mikolab/chars";
import { MK } from "../mikolab/kit";

/** BC-Study: bus interior, passengers, the car dashboard + odometer, the car on the night street, the kettle. */
const I = MK.ink;
const LIGHT = { fill: ["#F2F0FA", "#CFCDE0"] as [string, string], angle: 20 };

export type PassengerSpec = { hair?: "cap" | "curly" | "beanie" | "none" | "long"; hairColor?: string; beard?: string; glasses?: boolean; coat: string; eyes?: Eyes; brows?: Brows; mouth?: Mouth; turn?: number };
/** seated/standing passenger bust: (cx, cy) head centre, r head radius */
export const Passenger: React.FC<{ cx: number; cy: number; r: number; p: PassengerSpec; children?: React.ReactNode }> = ({ cx, cy, r, p, children }) => {
  const hair = p.hair === "cap" ? <CapHair color="#3E5AA0" band="#2A3A70" />
    : p.hair === "curly" ? <CurlyHair color={p.hairColor ?? "#5A3A2A"} />
    : p.hair === "beanie" ? <g><path d="M -1.02 -0.2 C -1.05 -1.05 -0.5 -1.25 0 -1.25 C 0.5 -1.25 1.05 -1.05 1.02 -0.2 Z" fill="#6A8A3A" stroke={I} strokeWidth={0.05} /><rect x={-1.06} y={-0.35} width={2.12} height={0.22} rx={0.08} fill="#7A9A44" stroke={I} strokeWidth={0.04} /><circle cx={0} cy={-1.3} r={0.16} fill="#7A9A44" stroke={I} strokeWidth={0.04} /></g>
    : p.hair === "long" ? <path d="M -1.06 0.9 C -1.2 -0.6 -0.7 -1.22 0 -1.22 C 0.7 -1.22 1.2 -0.6 1.06 0.9 L 0.86 0.9 C 0.9 0.1 0.7 -0.5 0 -0.6 C -0.7 -0.5 -0.9 0.1 -0.86 0.9 Z" fill={p.hairColor ?? "#6A3A2A"} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
    : undefined;
  return (
    <g>
      <path d={`M ${cx - 1.25 * r} ${cy + 3.2 * r} C ${cx - 1.25 * r} ${cy + 1.6 * r} ${cx - 0.9 * r} ${cy + 1.15 * r} ${cx} ${cy + 1.1 * r} C ${cx + 0.9 * r} ${cy + 1.15 * r} ${cx + 1.25 * r} ${cy + 1.6 * r} ${cx + 1.25 * r} ${cy + 3.2 * r} Z`}
        fill={p.coat} stroke={I} strokeWidth={0.06 * r} strokeLinejoin="round" />
      <rect x={cx - 0.12 * r} y={cy + 0.94 * r} width={0.24 * r} height={0.2 * r} fill="#C8C8DA" stroke={I} strokeWidth={0.05 * r} />
      <MikoHead cx={cx} cy={cy} r={r} light={LIGHT} curl={false} hair={hair} turn={p.turn ?? 0}
        under={p.beard ? <Beard color={p.beard} seed={Math.round(cx)} /> : undefined}
        extra={p.glasses ? <g fill="none" stroke={I} strokeWidth={0.05}><circle cx={-0.3} cy={0.02} r={0.2} /><circle cx={0.3} cy={0.02} r={0.2} /><path d="M -0.1 0 L 0.1 0" /></g> : undefined}
        eyes={p.eyes ?? "half"} brows={p.brows ?? "flat"} mouth={p.mouth ?? "flat"} />
      {children}
    </g>
  );
};

export const BusInterior: React.FC<{ t: number; sun?: boolean }> = ({ t, sun }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#4C4A80" />
    {/* ceiling with the light strip, converging */}
    <path d="M -200 -100 L 1480 -100 L 760 200 L 520 200 Z" fill="#3E3C70" />
    <path d="M 600 -100 L 680 -100 L 660 190 L 620 190 Z" fill="#E8E6FA" opacity={0.85} />
    {/* windows both sides */}
    {[0, 1, 2, 3].map((k) => <path key={"l" + k} d={`M ${-120 + k * 150} ${120 + k * 26} L ${10 + k * 140} ${150 + k * 22} L ${10 + k * 140} ${400 - k * 12} L ${-120 + k * 150} ${430 - k * 12} Z`} fill={sun ? "#F2D8A0" : "#5A7A6A"} opacity={0.9} />)}
    {[0, 1, 2, 3].map((k) => <path key={"r" + k} d={`M ${1400 - k * 150} ${120 + k * 26} L ${1270 - k * 140} ${150 + k * 22} L ${1270 - k * 140} ${400 - k * 12} L ${1400 - k * 150} ${430 - k * 12} Z`} fill={sun ? "#F2D8A0" : "#6A6A8A"} opacity={0.9} />)}
    {/* yellow poles */}
    {[[560, 2], [720, 2], [400, 4], [880, 4]].map(([x, w], i) => <rect key={i} x={x} y={-100} width={w * 2} height={900} fill="#E8C040" />)}
    <path d="M 300 40 L 980 40" stroke="#E8C040" strokeWidth={4} />
    {/* seat backs, rows */}
    {[0, 1, 2, 3].map((k) => [-1, 1].map((sd) => (
      <rect key={k + "" + sd} x={640 + sd * (120 + k * -18) - (sd < 0 ? 200 - k * 30 : 0)} y={360 + k * -36} width={200 - k * 30} height={140 - k * 20} rx={18} fill={k % 2 ? "#4A6AB0" : "#3E5AA0"} stroke="#2A3A70" strokeWidth={4} />
    )))}
    <rect x={-400} y={600} width={2080} height={300} fill="#3A3866" />
    <path d="M 560 600 L 720 600 L 760 300 L 520 300 Z" fill="#2E2C58" opacity={0.6} />
    {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={(i * 137 + t * 20) % 1280} cy={100 + (i * 61) % 400} r={1.6} fill="#FFFFFF" opacity={0.5} />)}
  </g>
);

/** car dashboard at night: road through the windscreen, two dials, the odometer window */
export const Dashboard: React.FC<{ t: number; glow: number; odo: string }> = ({ t, glow, odo }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#2A2650" />
    <path d="M 0 60 L 1280 60 L 1280 330 L 0 330 Z" fill="#3A3672" />
    <path d="M 560 330 L 720 330 L 1000 120 L 280 120 Z" fill="#4A4688" opacity={0.6} />
    {Array.from({ length: 6 }, (_, i) => { const z = ((i * 0.18 + t * 0.35) % 1); return <rect key={i} x={636 - 4 * (1 - z)} y={140 + z * 190} width={8 * (1 - z) + 2} height={14 * z + 2} fill="#E8E6F2" opacity={0.6} />; })}
    <path d="M -100 330 C 300 280 980 280 1380 330 L 1380 900 L -100 900 Z" fill="#221E44" />
    {[[440, 460], [840, 460]].map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={120} fill="#1A1636" stroke={glow > 0.5 ? "#E8A050" : "#5A5688"} strokeWidth={6} />
        {Array.from({ length: 24 }, (_, k) => { const a = (-210 + k * 10) * Math.PI / 180; return <path key={k} d={`M ${x + Math.cos(a) * 100} ${y + Math.sin(a) * 100} L ${x + Math.cos(a) * 112} ${y + Math.sin(a) * 112}`} stroke={glow > 0.5 ? "#F0B060" : "#6A6698"} strokeWidth={3} />; })}
        <path d={`M ${x} ${y} L ${x + Math.cos((-150 + i * 40 + Math.sin(t) * 3) * Math.PI / 180) * 92} ${y + Math.sin((-150 + i * 40) * Math.PI / 180) * 92}`} stroke="#FF8A70" strokeWidth={5} strokeLinecap="round" />
      </g>
    ))}
    <rect x={560} y={400} width={160} height={50} rx={8} fill="#100C24" stroke={glow > 0.5 ? "#E8A050" : "#5A5688"} strokeWidth={4} />
    <text x={640} y={436} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={30} fill="#FFFFFF" opacity={0.5 + 0.5 * glow} letterSpacing={3}>{odo}</text>
    <rect x={-100} y={0} width={1480} height={720} fill="#FFFFFF" opacity={0.0} />
  </g>
);

/** odometer drum close-up: three rows of digits, middle row glowing */
export const OdoDrum: React.FC<{ t: number; digits: string }> = ({ t, digits }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#2E2A66" />
    {[-1, 0, 1].map((row) => digits.split("").map((d, i) => {
      const v = (Number(d) + row + 10) % 10, roll = row === 0 ? 0 : Math.sin(t * 2 + i) * 2;
      return <text key={row + "-" + i} x={330 + i * 124} y={380 + row * 120 + roll} textAnchor="middle" dominantBaseline="central" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={row === 0 ? 120 : 96}
        fill={row === 0 ? "#FFFFFF" : "#8A86C8"} opacity={row === 0 ? 1 : 0.55} filter={row === 0 ? "url(#bcGlow)" : undefined}>{v}</text>;
    }))}
    <rect x={250} y={318} width={780} height={124} rx={18} fill="none" stroke="#B8B4E8" strokeWidth={4} opacity={0.7} />
    <circle cx={1100} cy={420} r={40} fill="none" stroke="#B8B4E8" strokeWidth={6} strokeDasharray="8 6" transform={`rotate(${t * 40} 1100 420)`} />
  </g>
);

/** small cream hatchback on the night street with a street lamp cone; x = car centre */
export const NightStreetCar: React.FC<{ t: number; x: number }> = ({ x }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#2E2C6A" />
    {[[60, 380, 200, 160], [330, 400, 220, 140], [700, 380, 240, 160], [1020, 400, 220, 140]].map(([hx, y, w, h], i) => (
      <g key={i}><rect x={hx} y={y} width={w} height={h} fill="#262458" /><path d={`M ${hx - 10} ${y} L ${hx + w / 2} ${y - 60} L ${hx + w + 10} ${y} Z`} fill="#262458" /><rect x={hx + 30} y={y + 40} width={22} height={22} fill="#5A58A0" /></g>
    ))}
    <circle cx={60} cy={470} r={70} fill="#222050" />
    <rect x={-400} y={540} width={2080} height={400} fill="#3A3874" />
    <path d="M 1040 150 L 1040 540" stroke="#1E1C44" strokeWidth={8} /><path d="M 1000 150 L 1040 150" stroke="#1E1C44" strokeWidth={6} />
    <path d="M 1000 156 L 900 560 L 1120 560 Z" fill="#E8E6FF" opacity={0.18} filter="url(#bcShaft)" />
    <ellipse cx={1000} cy={154} rx={18} ry={6} fill="#FFFFFF" filter="url(#bcGlow)" />
    <g transform={`translate(${x} 0)`}>
      <path d="M -190 520 L -190 440 C -190 418 -176 412 -150 410 L -100 360 L 60 360 C 90 360 110 380 130 410 L 170 414 C 190 416 196 430 196 446 L 196 520 Z" fill="#F2EBD8" stroke={I} strokeWidth={5} strokeLinejoin="round" />
      <path d="M -92 372 L -60 372 L -60 410 L -128 410 Z" fill="#3A3670" /><path d="M -50 372 L 52 372 C 74 372 90 388 104 410 L -50 410 Z" fill="#3A3670" />
      <path d="M -54 372 L -54 520" stroke={I} strokeWidth={3} />
      {[-120, 120].map((wx) => <g key={wx}><circle cx={wx} cy={520} r={34} fill="#2A2850" stroke={I} strokeWidth={5} /><circle cx={wx} cy={520} r={14} fill="#B8B6D6" /></g>)}
      <rect x={184} y={440} width={14} height={14} rx={3} fill="#FFF6D0" />
      <path d="M 198 446 L 520 500 L 520 560 L 198 456 Z" fill="#FFF6D8" opacity={0.25} filter="url(#bcShaft)" />
      <rect x={-196} y={446} width={10} height={14} fill="#E84040" />
    </g>
  </g>
);

/** chrome kettle in the foreground: a convex mirror with the kid's reflection (and his 0) */
export const KettleMirror: React.FC<{ cx: number; cy: number; s: number; children?: React.ReactNode }> = ({ cx, cy, s, children }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <defs>
      <radialGradient id="bcKettle" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stopColor="#F4E8F2" /><stop offset="0.6" stopColor="#B8A0C0" /><stop offset="1" stopColor="#6A5878" /></radialGradient>
      <clipPath id="bcKettleClip"><path d="M -150 170 C -170 30 -110 -60 0 -60 C 110 -60 170 30 150 170 Z" /></clipPath>
    </defs>
    <path d="M -150 170 C -170 30 -110 -60 0 -60 C 110 -60 170 30 150 170 Z" fill="url(#bcKettle)" stroke="#4A3A58" strokeWidth={6} />
    <g clipPath="url(#bcKettleClip)">{children}</g>
    <path d="M -110 -40 C -100 -160 100 -160 110 -40" stroke="#1E1A2E" strokeWidth={22} fill="none" strokeLinecap="round" />
    <path d="M -150 60 C -230 40 -250 -10 -260 -40" stroke="#B8A0C0" strokeWidth={26} fill="none" strokeLinecap="round" />
    <path d="M -100 10 C -90 -30 -60 -46 -30 -48" stroke="#FFFFFF" strokeWidth={10} fill="none" opacity={0.7} strokeLinecap="round" />
    <path d="M -10 -70 C -30 -110 20 -130 0 -170" stroke="#FFFFFF" strokeWidth={14} fill="none" opacity={0.25} filter="url(#bcSteam)" />
  </g>
);

export { Sleeve, Mitten };
