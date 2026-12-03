import React from "react";
/**
 * Hens (Rochford yard): a 2D hen drawn like the cast - ink outline, flat colour + one shade, little highlights - that WALKS
 * (two jointed legs stepping in turn, head thrusting with each step, body bobbing), PECKS (body tips forward, beak to the
 * ground, back up) or RUNS (fast steps, wings half open). Facing right in local units, feet on y = 0, about 80 units tall.
 */
const INK = "#1c100c";
type Look = { body: string; shade: string; wing: string; tail: string; speck?: string };
const LOOKS: Look[] = [
  { body: "#F6F2EA", shade: "#DCD2C2", wing: "#E6DED0", tail: "#EDE6DA" },                                  // white
  { body: "#B4642E", shade: "#8E4A22", wing: "#9A5426", tail: "#3A2A1E" },                                  // brown, dark tail
  { body: "#E8E2D6", shade: "#C8BEAE", wing: "#D4CBBB", tail: "#2A2420", speck: "#2A2420" },                // speckled
  { body: "#D8A050", shade: "#B4803A", wing: "#C48C40", tail: "#6A4220" },                                  // buff
];
export type HenState = "walk" | "peck" | "run" | "stand";
export const Hen: React.FC<{ x: number; y: number; s: number; t: number; dir?: 1 | -1; look?: number; state?: HenState; seed?: number }> = ({ x, y, s, t, dir = 1, look = 0, state = "walk", seed = 0 }) => {
  const L = LOOKS[((look % LOOKS.length) + LOOKS.length) % LOOKS.length];
  const run = state === "run", moving = state === "walk" || run;
  const ph = t * (run ? 22 : 9) + seed * 1.7;                                       // step phase
  // pecking: every ~2.2 s a 0.6 s peck (tip forward, beak down, up)
  const pc = state === "peck" ? (t * 0.45 + seed * 0.31) % 1 : 1, pk = pc < 0.27 ? Math.sin((pc / 0.27) * Math.PI) : 0;
  const bob = moving ? Math.abs(Math.sin(ph)) * (run ? 4 : 2.5) : 0;
  const tilt = pk * 28 + (run ? 12 : 0);
  // head: thrusts forward on each step (chickens keep the head still, then jab it forward), drops to the ground to peck
  const thrust = moving ? Math.sin(2 * ph) * (run ? 2 : 4) : 0;
  const hx = 32 + thrust + pk * 6, hy = -64 + pk * 46;
  const leg = (sd: number) => {                                                      // two-segment leg: hip -> hock -> foot, toes
    const p = ph + (sd > 0 ? Math.PI : 0), step = moving ? Math.sin(p) * (run ? 13 : 8) : 0, lift = moving ? Math.max(0, Math.cos(p)) * (run ? 7 : 4) : 0;
    const hip = [sd * 5, -18], foot = [sd * 5 + step, -lift], hock = [(hip[0] + foot[0]) / 2 - 5, (hip[1] + foot[1]) / 2 - 1];
    const toes = `M ${foot[0]} ${foot[1]} l 9 1 M ${foot[0]} ${foot[1]} l 6 -2 M ${foot[0]} ${foot[1]} l 5 3 M ${foot[0]} ${foot[1]} l -5 0`;
    return <g key={sd}><path d={`M ${hip[0]} ${hip[1]} L ${hock[0]} ${hock[1]} L ${foot[0]} ${foot[1]}`} fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${hip[0]} ${hip[1]} L ${hock[0]} ${hock[1]} L ${foot[0]} ${foot[1]}`} fill="none" stroke="#E8A030" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={toes} stroke={INK} strokeWidth={4.5} strokeLinecap="round" /><path d={toes} stroke="#E8A030" strokeWidth={2.2} strokeLinecap="round" /></g>;
  };
  const wingOpen = run ? 0.6 + 0.4 * Math.sin(ph * 1.3) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${dir * s} ${s})`}>
      <ellipse cx={2} cy={1} rx={30} ry={5} fill="#000" opacity={0.16} />
      {leg(-1)}
      <g transform={`translate(0 ${-bob}) rotate(${tilt} 0 -28)`}>
        {/* tail feathers, fanned up and back */}
        {[-0.35, 0, 0.35].map((a, i) => <path key={i} transform={`rotate(${a * 40} -30 -38)`} d="M -28 -34 C -40 -48 -46 -64 -40 -76 C -30 -66 -24 -52 -20 -38 Z" fill={i === 1 ? L.tail : L.shade} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />)}
        {/* plump body */}
        <path d="M -34 -40 C -36 -58 -12 -64 8 -56 C 26 -50 38 -36 34 -20 C 30 -4 6 4 -14 0 C -30 -4 -38 -22 -34 -40 Z" fill={L.body} stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
        <path d="M -30 -14 C -18 -2 10 0 28 -12 C 22 0 4 4 -14 0 C -22 -2 -28 -8 -30 -14 Z" fill={L.shade} />
        {L.speck && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={-24 + (i * 37) % 50} cy={-44 + ((i * 23) % 34)} r={1.8} fill={L.speck} opacity={0.75} />)}
        {/* wing with three feather scallops (opens when running) */}
        <g transform={`rotate(${-wingOpen * 35} -8 -40)`}><path d="M -22 -40 C -8 -50 14 -46 20 -34 C 14 -26 8 -22 4 -26 C 0 -20 -6 -18 -10 -24 C -14 -18 -20 -20 -22 -26 C -26 -30 -26 -36 -22 -40 Z" fill={L.wing} stroke={INK} strokeWidth={2.8} strokeLinejoin="round" /></g>
        {/* neck + head (thrust / peck), comb, wattle, beak, eye */}
        <path d={`M 14 -50 C 22 -54 ${hx - 8} ${hy + 4} ${hx - 6} ${hy + 8} L ${hx + 6} ${hy + 10} C ${hx + 2} ${hy + 18} 30 -34 24 -30 Z`} fill={L.body} stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
        <circle cx={hx} cy={hy} r={12} fill={L.body} stroke={INK} strokeWidth={3.4} />
        <path d={`M ${hx - 9} ${hy - 9} q 1 -9 6 -3 q 2 -9 7 -2 q 4 -7 7 2 q -9 5 -20 3 Z`} fill="#D8303A" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <path d={`M ${hx + 6} ${hy + 6} q 6 2 4 10 q -6 -1 -6 -8 Z`} fill="#D8303A" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d={`M ${hx + 10} ${hy - 3} L ${hx + 21} ${hy + 1} L ${hx + 10} ${hy + 5} Z`} fill="#E8B030" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <circle cx={hx + 3} cy={hy - 2} r={2.6} fill={INK} /><circle cx={hx + 3.8} cy={hy - 2.8} r={0.9} fill="#fff" />
      </g>
      {leg(1)}
    </g>
  );
};
type Proj = (P: [number, number, number]) => { x: number; y: number; z: number; ppu: number };
/** a few hens pottering about the yard behind the people: walk a little, stop, peck (drawn BEFORE the actors) */
export const henYard = (project: Proj, t: number, spots: [number, number][]) => <g>{spots.map(([x0, z], k) => {
  const cyc = (t * 0.18 + k * 0.37) % 1, walking = cyc < 0.45, dx = Math.sin((t * 0.18 + k * 0.37) * Math.PI * 2) * 0.5;
  const dir = Math.cos((t * 0.18 + k * 0.37) * Math.PI * 2) >= 0 ? 1 : -1;
  const q = project([x0 + dx, 0, z]); if (q.z < 0.3) return null;
  return <Hen key={k} x={q.x} y={q.y} s={q.ppu * 0.0052} t={t} dir={dir as 1 | -1} look={k} seed={k} state={walking ? "walk" : "peck"} />; })}</g>;
