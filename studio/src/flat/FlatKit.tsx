import React from "react";
import { characterMarkup, CharacterId } from "../components/CutoutCharacter";
import { babyMarkup } from "../components/props/Baby";

/** Pure 2D "Miko look" kit: flat fills + dark ink outlines + soft light. Everything is vector so it stays crisp. */
export const INK = "#1E1424";
export const SW = 5;
export const O = { stroke: INK, strokeWidth: SW, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => { const k = clamp01(x); return k * k * k * (k * (k * 6 - 15) + 10); }; // smootherstep: zero velocity and acceleration at both ends

export const PAL = {
  wallLit: "#8E5F4E", wall: "#5E3F4B", wallDark: "#3F2B3A", dado: "#4C3040", trim: "#D9A441",
  floor: "#4A3340", floorLit: "#8A6048", plank: "#2E1F2C",
  terracotta: "#C0643E", clay: "#B9794A", ochre: "#D9A441", teal: "#2F8F8A", red: "#A8322B", cream: "#F1DFC0",
  stone: "#8C7466", stoneDark: "#5E4C50", wood: "#7A4A34", woodDark: "#4F2E26", glow: "#FFC27A", cool: "#7C6AB8",
};

type G = { children?: React.ReactNode };

/** Parallax layer: moves/zooms less than the character plane when far away, more when in the foreground. */
export const Cam = React.createContext<{ x: number; y: number; z: number; dof?: number }>({ x: 0, y: 0, z: 1, dof: 1 });
export const Layer: React.FC<{ p: number; zk?: number; blur?: number; origin?: [number, number]; opacity?: number } & G> = ({ p, zk, blur = 0, origin = [960, 760], opacity = 1, children }) => {
  const c = React.useContext(Cam);
  const z = 1 + (c.z - 1) * (zk ?? p);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `translate3d(${-c.x * p}px, ${-c.y * p}px, 0) scale(${z})`, transformOrigin: `${origin[0]}px ${origin[1]}px`, filter: blur ? `blur(${blur * (c.dof ?? 1)}px)` : undefined, opacity }}>
      <svg style={{ position: "absolute", left: -600, top: -300, overflow: "visible" }} width={3120} height={1680} viewBox="-600 -300 3120 1680">{children}</svg>
    </div>
  );
};

/* ---------- props (all drawn with base at (x,y)) ---------- */
export const Amphora: React.FC<{ x: number; y: number; s?: number; c?: string; band?: string }> = ({ x, y, s = 1, c = PAL.clay, band = PAL.ochre }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={4} cy={2} rx={40} ry={9} fill="#000" opacity={0.25} />
    <path d="M -22 -214 C -66 -216 -66 -172 -36 -162" fill="none" {...O} strokeWidth={10} />
    <path d="M 22 -214 C 66 -216 66 -172 36 -162" fill="none" {...O} strokeWidth={10} />
    <path d="M -22 -214 C -66 -216 -66 -172 -36 -162" fill="none" stroke={c} strokeWidth={4} />
    <path d="M 22 -214 C 66 -216 66 -172 36 -162" fill="none" stroke={c} strokeWidth={4} />
    <path d="M -36 -64 C -66 -110 -52 -168 -22 -196 L -20 -222 L 20 -222 L 22 -196 C 52 -168 66 -110 36 -64 C 26 -34 20 -12 14 0 L -14 0 C -20 -12 -26 -34 -36 -64 Z" fill={c} {...O} />
    <ellipse cx={0} cy={-224} rx={23} ry={6} fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d="M -50 -118 Q 0 -100 50 -118 L 50 -104 Q 0 -86 -50 -104 Z" fill={band} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    <path d="M -44 -150 C -54 -118 -44 -88 -30 -66" fill="none" stroke="#FFE2B0" strokeOpacity={0.45} strokeWidth={9} strokeLinecap="round" />
    <path d="M 42 -140 C 52 -110 44 -84 32 -66" fill="none" stroke="#2A1A2C" strokeOpacity={0.3} strokeWidth={10} strokeLinecap="round" />
  </g>
);

export const Stool: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={2} rx={66} ry={12} fill="#000" opacity={0.28} />
    <path d="M -46 -96 L -56 0 L -40 0 L -28 -86 Z" fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d="M 46 -96 L 56 0 L 40 0 L 28 -86 Z" fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d="M -6 -92 L 0 -6 L 14 -6 L 12 -90 Z" fill={PAL.wood} {...O} strokeWidth={4} />
    <ellipse cx={0} cy={-100} rx={64} ry={17} fill={PAL.wood} {...O} />
    <path d="M -58 -100 Q 0 -80 58 -100 L 58 -88 Q 0 -66 -58 -88 Z" fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d="M -40 -104 Q 0 -112 36 -106" fill="none" stroke="#FFD9A0" strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" />
  </g>
);

export const Table: React.FC<{ x: number; y: number; w?: number; h?: number; s?: number; children?: React.ReactNode }> = ({ x, y, w = 300, h = 150, s = 1, children }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={w * 0.62} ry={16} fill="#000" opacity={0.3} />
    <path d={`M ${-w / 2 + 14} ${-h + 20} L ${-w / 2 + 6} 0 L ${-w / 2 + 28} 0 L ${-w / 2 + 38} ${-h + 24} Z`} fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d={`M ${w / 2 - 14} ${-h + 20} L ${w / 2 - 6} 0 L ${w / 2 - 28} 0 L ${w / 2 - 38} ${-h + 24} Z`} fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d={`M ${-w / 2 - 20} ${-h + 4} L ${w / 2 + 20} ${-h + 4} L ${w / 2 + 34} ${-h + 40} L ${-w / 2 - 34} ${-h + 40} Z`} fill={PAL.wood} {...O} />
    <path d={`M ${-w / 2 - 34} ${-h + 40} L ${w / 2 + 34} ${-h + 40} L ${w / 2 + 34} ${-h + 58} L ${-w / 2 - 34} ${-h + 58} Z`} fill={PAL.woodDark} {...O} />
    <path d={`M ${-w / 2} ${-h + 12} L ${w / 2 - 40} ${-h + 10}`} fill="none" stroke="#FFD9A0" strokeOpacity={0.4} strokeWidth={5} strokeLinecap="round" />
    <g transform={`translate(0 ${-h + 22})`}>{children}</g>
  </g>
);

export const Goblet: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={1} rx={18} ry={4} fill="#000" opacity={0.3} />
    <path d="M -9 0 L 9 0 L 4 -20 L -4 -20 Z" fill={PAL.ochre} {...O} strokeWidth={3} />
    <path d="M -17 -48 L 17 -48 C 17 -30 8 -20 0 -20 C -8 -20 -17 -30 -17 -48 Z" fill={PAL.ochre} {...O} strokeWidth={3} />
    <ellipse cx={0} cy={-48} rx={17} ry={4} fill="#5A1620" {...O} strokeWidth={3} />
    <path d="M -11 -40 C -12 -32 -8 -27 -4 -25" fill="none" stroke="#FFF1C2" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
  </g>
);

export const Bowl: React.FC<{ x: number; y: number; s?: number; fruit?: boolean }> = ({ x, y, s = 1, fruit }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={2} rx={44} ry={7} fill="#000" opacity={0.3} />
    {fruit && (<><circle cx={-14} cy={-22} r={13} fill={PAL.red} {...O} strokeWidth={3} /><circle cx={10} cy={-26} r={13} fill={PAL.ochre} {...O} strokeWidth={3} /><circle cx={26} cy={-20} r={11} fill="#7C9A3C" {...O} strokeWidth={3} /></>)}
    <path d="M -42 -28 L 42 -28 C 40 -8 22 0 0 0 C -22 0 -40 -8 -42 -28 Z" fill={PAL.terracotta} {...O} />
    <ellipse cx={0} cy={-28} rx={42} ry={7} fill={fruit ? "none" : "#3A1E26"} stroke={INK} strokeWidth={4} />
    <path d="M -30 -20 C -28 -12 -20 -6 -12 -4" fill="none" stroke="#FFD9A0" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" />
  </g>
);

export const Scroll: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={0} cy={2} rx={50} ry={6} fill="#000" opacity={0.25} />
    <path d="M -46 -16 L 46 -16 L 46 0 L -46 0 Z" fill={PAL.cream} {...O} strokeWidth={4} />
    <ellipse cx={-46} cy={-8} rx={7} ry={9} fill="#E8D2A8" {...O} strokeWidth={4} />
    <ellipse cx={46} cy={-8} rx={7} ry={9} fill="#E8D2A8" {...O} strokeWidth={4} />
    <path d="M -34 -9 L 30 -9 M -34 -4 L 18 -4" stroke="#7A5A48" strokeWidth={2} strokeLinecap="round" />
  </g>
);

export const Cushion: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = PAL.red }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={120} ry={16} fill="#000" opacity={0.3} />
    <path d="M -110 -4 C -124 -34 -96 -62 -44 -64 C -10 -70 30 -70 64 -64 C 112 -58 128 -30 110 -4 C 80 12 -76 12 -110 -4 Z" fill={c} {...O} />
    <path d="M -96 -30 C -60 -48 40 -52 96 -32" fill="none" stroke="#FFC9A0" strokeOpacity={0.35} strokeWidth={7} strokeLinecap="round" />
    <path d="M -106 -4 C -110 -12 -112 -16 -108 -22 M 108 -6 C 114 -14 114 -20 110 -26" stroke={PAL.ochre} strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
);

export const Bucket: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={54} ry={10} fill="#000" opacity={0.3} />
    <path d="M -46 -70 Q 0 -112 46 -70" fill="none" {...O} strokeWidth={5} />
    <path d="M -46 -70 L -38 0 L 38 0 L 46 -70 Z" fill={PAL.wood} {...O} />
    <path d="M -43 -48 L 43 -48 M -40 -22 L 40 -22" stroke={PAL.ochre} strokeWidth={5} />
    <ellipse cx={0} cy={-70} rx={46} ry={11} fill="#5C7C9A" {...O} strokeWidth={4} />
    <path d="M -24 -72 Q -4 -78 14 -72" fill="none" stroke="#C9E4F5" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" />
  </g>
);

export const Column: React.FC<{ x: number; y: number; h: number; w?: number; c?: string }> = ({ x, y, h, w = 110, c = PAL.stone }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={w * 0.68} ry={w * 0.1} fill="#000" opacity={0.3} />
    <path d={`M ${-w * 0.62} 0 L ${-w * 0.62} ${-h * 0.05} L ${-w * 0.5} ${-h * 0.09} L ${w * 0.5} ${-h * 0.09} L ${w * 0.62} ${-h * 0.05} L ${w * 0.62} 0 Z`} fill={c} {...O} />
    <path d={`M ${-w * 0.46} ${-h * 0.09} L ${-w * 0.4} ${-h * 0.9} L ${w * 0.4} ${-h * 0.9} L ${w * 0.46} ${-h * 0.09} Z`} fill={c} {...O} />
    <path d={`M ${-w * 0.2} ${-h * 0.1} L ${-w * 0.17} ${-h * 0.88} M ${w * 0.05} ${-h * 0.1} L ${w * 0.04} ${-h * 0.88}`} stroke={INK} strokeOpacity={0.35} strokeWidth={3} />
    <path d={`M ${-w * 0.36} ${-h * 0.14} L ${-w * 0.32} ${-h * 0.86}`} stroke="#FFE2B0" strokeOpacity={0.4} strokeWidth={w * 0.07} strokeLinecap="round" />
    <path d={`M ${w * 0.3} ${-h * 0.14} L ${w * 0.28} ${-h * 0.86}`} stroke="#241626" strokeOpacity={0.3} strokeWidth={w * 0.1} strokeLinecap="round" />
    <path d={`M ${-w * 0.6} ${-h * 0.9} L ${-w * 0.66} ${-h * 0.95} L ${w * 0.66} ${-h * 0.95} L ${w * 0.6} ${-h * 0.9} Z`} fill={c} {...O} />
    <rect x={-w * 0.7} y={-h * 1.0} width={w * 1.4} height={h * 0.05} fill={c} {...O} />
  </g>
);

export const Torch: React.FC<{ x: number; y: number; s?: number; t: number; glow?: number }> = ({ x, y, s = 1, t, glow = 1 }) => {
  const f = 1 + 0.1 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29 + 1);
  const sw = Math.sin(t * 11) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-70} r={170 * f} fill="url(#torchGlow)" opacity={0.85 * glow} />
      <path d="M -12 0 L 12 0 L 8 -46 L -8 -46 Z" fill={PAL.woodDark} {...O} strokeWidth={4} />
      <path d="M -22 -46 L 22 -46 L 28 -66 L -28 -66 Z" fill={PAL.stoneDark} {...O} strokeWidth={4} />
      <path d={`M 0 -112 C ${-28 + sw} -92 -24 -72 0 -66 C 24 -72 ${28 + sw} -92 0 -112 Z`} transform={`scale(1 ${f})`} fill="#FF9A3A" {...O} strokeWidth={4} />
      <path d={`M 0 -94 C -12 -84 -10 -74 0 -70 C 10 -74 12 -84 0 -94 Z`} fill="#FFE9A0" />
    </g>
  );
};

export const Lamp: React.FC<{ x: number; y: number; s?: number; t: number }> = ({ x, y, s = 1, t }) => {
  const f = 1 + 0.08 * Math.sin(t * 15) + 0.05 * Math.sin(t * 27);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-30} r={120 * f} fill="url(#torchGlow)" opacity={0.7} />
      <path d="M -26 0 L 26 0 C 30 -14 20 -22 8 -24 L -8 -24 C -20 -22 -30 -14 -26 0 Z" fill={PAL.ochre} {...O} strokeWidth={4} />
      <path d="M 24 -10 C 44 -12 44 -28 28 -22" fill="none" {...O} strokeWidth={4} />
      <path d={`M 0 -50 C -9 -38 -8 -30 0 -26 C 8 -30 9 -38 0 -50 Z`} transform={`scale(1 ${f})`} fill="#FFB347" {...O} strokeWidth={3} />
    </g>
  );
};

/** Window with warm light, arched top. Pane colour is a muted tan so it never blows out. */
export const ArchWindow: React.FC<{ x: number; y: number; w: number; h: number; night?: boolean }> = ({ x, y, w, h, night }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M ${-w / 2 - 16} 0 L ${-w / 2 - 16} ${-h} A ${w / 2 + 16} ${w / 2 + 16} 0 0 1 ${w / 2 + 16} ${-h} L ${w / 2 + 16} 0 Z`} fill={PAL.stone} {...O} />
    <path d={`M ${-w / 2} 0 L ${-w / 2} ${-h} A ${w / 2} ${w / 2} 0 0 1 ${w / 2} ${-h} L ${w / 2} 0 Z`} fill={night ? "#2A2C52" : "#D2AE72"} {...O} strokeWidth={4} />
    <path d={`M 0 0 L 0 ${-h - w / 2}`} stroke={INK} strokeWidth={5} />
    <path d={`M ${-w / 2} ${-h * 0.55} L ${w / 2} ${-h * 0.55}`} stroke={INK} strokeWidth={5} />
    <path d={`M ${-w / 2 + 14} ${-h * 0.2} L ${-w / 2 + 14} ${-h * 0.8}`} stroke="#FFF1C8" strokeOpacity={night ? 0.15 : 0.5} strokeWidth={9} strokeLinecap="round" />
    <path d={`M ${-w / 2 - 30} 0 L ${w / 2 + 30} 0 L ${w / 2 + 22} 14 L ${-w / 2 - 22} 14 Z`} fill={PAL.stone} {...O} strokeWidth={4} />
  </g>
);

export const Door: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M ${-w / 2 - 14} 0 L ${-w / 2 - 14} ${-h - 14} L ${w / 2 + 14} ${-h - 14} L ${w / 2 + 14} 0 Z`} fill={PAL.stone} {...O} />
    <path d={`M ${-w / 2} 0 L ${-w / 2} ${-h} L ${w / 2} ${-h} L ${w / 2} 0 Z`} fill={PAL.woodDark} {...O} strokeWidth={4} />
    <path d={`M 0 0 L 0 ${-h}`} stroke={INK} strokeWidth={4} />
    <circle cx={-14} cy={-h * 0.45} r={7} fill={PAL.ochre} {...O} strokeWidth={3} />
    <circle cx={14} cy={-h * 0.45} r={7} fill={PAL.ochre} {...O} strokeWidth={3} />
    <path d={`M ${-w / 2 + 10} ${-h * 0.15} L ${-w / 2 + 10} ${-h * 0.85}`} stroke="#FFD9A0" strokeOpacity={0.3} strokeWidth={8} strokeLinecap="round" />
  </g>
);

export const Shelf: React.FC<{ x: number; y: number; w: number; children?: React.ReactNode }> = ({ x, y, w, children }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M ${-w / 2} 0 L ${w / 2} 0 L ${w / 2 + 12} 18 L ${-w / 2 - 12} 18 Z`} fill={PAL.wood} {...O} />
    <path d={`M ${-w / 2 + 40} 18 L ${-w / 2 + 40} 52 M ${w / 2 - 40} 18 L ${w / 2 - 40} 52`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    {children}
  </g>
);

export const Banner: React.FC<{ x: number; y: number; w: number; h: number; c?: string }> = ({ x, y, w, h, c = PAL.red }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2 - 10} y={-6} width={w + 20} height={14} rx={6} fill={PAL.wood} {...O} strokeWidth={4} />
    <path d={`M ${-w / 2} 6 L ${w / 2} 6 L ${w / 2} ${h} L 0 ${h - 40} L ${-w / 2} ${h} Z`} fill={c} {...O} />
    <path d={`M ${-w / 2 + 14} ${h * 0.35} L ${w / 2 - 14} ${h * 0.35}`} stroke={PAL.ochre} strokeWidth={6} />
    <circle cx={0} cy={h * 0.62} r={w * 0.16} fill="none" stroke={PAL.ochre} strokeWidth={5} />
  </g>
);

/** Perspective floor: planks/tiles converging on a vanishing point. */
export const Floor: React.FC<{ horizon: number; vp: number; c1: string; c2: string; kind?: "plank" | "tile" }> = ({ horizon, vp, c1, c2, kind = "plank" }) => {
  const lines: React.ReactNode[] = [];
  for (let i = -14; i <= 14; i++) {
    const bx = vp + i * 340;
    lines.push(<line key={"v" + i} x1={vp + (bx - vp) * 0.04} y1={horizon} x2={bx} y2={1380} stroke={INK} strokeOpacity={0.2} strokeWidth={3} />);
  }
  const rows: React.ReactNode[] = [];
  const n = kind === "tile" ? 6 : 5;
  for (let r = 1; r <= n; r++) {
    const u = (r / n) ** 1.9;
    const y = horizon + u * (1380 - horizon);
    rows.push(<line key={"h" + r} x1={-700} y1={y} x2={2620} y2={y} stroke={INK} strokeOpacity={0.2} strokeWidth={2.5 + u * 3} />);
  }
  return (
    <g>
      <rect x={-700} y={horizon} width={3320} height={1380 - horizon + 100} fill={`url(#floorGrad${c1.slice(1)})`} />
      <defs>
        <linearGradient id={`floorGrad${c1.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c2} /><stop offset="1" stopColor={c1} />
        </linearGradient>
      </defs>
      <g clipPath="url(#floorClip)">{kind === "tile" ? rows : null}{lines}{kind === "plank" ? rows.filter((_, i) => i % 2 === 0) : null}</g>
      <line x1={-700} y1={horizon} x2={2620} y2={horizon} stroke={INK} strokeWidth={6} />
    </g>
  );
};

/* ---------- lighting overlays (full frame, screen/multiply) ---------- */
export const Defs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <radialGradient id="softGlow"><stop offset="0" stopColor="#FFC27A" stopOpacity="0.9" /><stop offset="0.55" stopColor="#FFB36A" stopOpacity="0.25" /><stop offset="1" stopColor="#FFB36A" stopOpacity="0" /></radialGradient>
      <radialGradient id="torchGlow"><stop offset="0" stopColor="#FFB45A" stopOpacity="0.85" /><stop offset="0.45" stopColor="#FF8A3A" stopOpacity="0.25" /><stop offset="1" stopColor="#FF8A3A" stopOpacity="0" /></radialGradient>
      <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD9A0" stopOpacity="0.55" /><stop offset="1" stopColor="#FFD9A0" stopOpacity="0" /></linearGradient>
      <filter id="litR" x="-15%" y="-10%" width="130%" height="125%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="bump" />
        <feDiffuseLighting in="bump" surfaceScale="7" diffuseConstant="1.15" lightingColor="#FFE6C8" result="diff"><feDistantLight azimuth="20" elevation="52" /></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="0.82" k2="0.38" k3="0" k4="-0.06" result="shaded" />
        <feComposite in="shaded" in2="SourceAlpha" operator="in" result="shadedA" />
        <feOffset in="SourceAlpha" dx="-5" dy="0" result="sh" />
        <feComposite in="SourceAlpha" in2="sh" operator="out" result="strip" />
        <feGaussianBlur in="strip" stdDeviation="1.6" result="stripB" />
        <feFlood floodColor="#FFB874" floodOpacity="0.95" result="fl" />
        <feComposite in="fl" in2="stripB" operator="in" result="rim" />
        <feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn" />
        <feMerge><feMergeNode in="shadedA" /><feMergeNode in="rimIn" /></feMerge>
      </filter>
      <filter id="litL" x="-15%" y="-10%" width="130%" height="125%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="bump" />
        <feDiffuseLighting in="bump" surfaceScale="7" diffuseConstant="1.15" lightingColor="#FFE6C8" result="diff"><feDistantLight azimuth="160" elevation="52" /></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="0.82" k2="0.38" k3="0" k4="-0.06" result="shaded" />
        <feComposite in="shaded" in2="SourceAlpha" operator="in" result="shadedA" />
        <feOffset in="SourceAlpha" dx="5" dy="0" result="sh" />
        <feComposite in="SourceAlpha" in2="sh" operator="out" result="strip" />
        <feGaussianBlur in="strip" stdDeviation="1.6" result="stripB" />
        <feFlood floodColor="#FFB874" floodOpacity="0.95" result="fl" />
        <feComposite in="fl" in2="stripB" operator="in" result="rim" />
        <feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn" />
        <feMerge><feMergeNode in="shadedA" /><feMergeNode in="rimIn" /></feMerge>
      </filter>
      <filter id="litMR" x="-15%" y="-10%" width="130%" height="125%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="bump" />
        <feDiffuseLighting in="bump" surfaceScale="9" diffuseConstant="1.25" lightingColor="#EDE6FF" result="diff"><feDistantLight azimuth="15" elevation="40" /></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="0.95" k2="0.22" k3="0" k4="-0.08" result="shaded" />
        <feComposite in="shaded" in2="SourceAlpha" operator="in" result="shadedA" />
        <feOffset in="SourceAlpha" dx="-9" dy="0" result="sh" />
        <feComposite in="SourceAlpha" in2="sh" operator="out" result="strip" />
        <feGaussianBlur in="strip" stdDeviation="2.2" result="stripB" />
        <feFlood floodColor="#FFC98C" floodOpacity="1" result="fl" />
        <feComposite in="fl" in2="stripB" operator="in" result="rim" />
        <feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn" />
        <feMerge><feMergeNode in="shadedA" /><feMergeNode in="rimIn" /></feMerge>
      </filter>
      <filter id="litML" x="-15%" y="-10%" width="130%" height="125%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="bump" />
        <feDiffuseLighting in="bump" surfaceScale="9" diffuseConstant="1.25" lightingColor="#EDE6FF" result="diff"><feDistantLight azimuth="165" elevation="40" /></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="0.95" k2="0.22" k3="0" k4="-0.08" result="shaded" />
        <feComposite in="shaded" in2="SourceAlpha" operator="in" result="shadedA" />
        <feOffset in="SourceAlpha" dx="9" dy="0" result="sh" />
        <feComposite in="SourceAlpha" in2="sh" operator="out" result="strip" />
        <feGaussianBlur in="strip" stdDeviation="2.2" result="stripB" />
        <feFlood floodColor="#FFC98C" floodOpacity="1" result="fl" />
        <feComposite in="fl" in2="stripB" operator="in" result="rim" />
        <feComposite in="rim" in2="SourceAlpha" operator="in" result="rimIn" />
        <feMerge><feMergeNode in="shadedA" /><feMergeNode in="rimIn" /></feMerge>
      </filter>
      {/* Miko gradient map for SETS only: luminance -> indigo/lavender ramp, 25% of the original colour kept */}
      <filter id="mikoMap" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.30 0.55 0.15 0 0  0.30 0.55 0.15 0 0  0.30 0.55 0.15 0 0  0 0 0 1 0" result="lum" />
        <feComponentTransfer in="lum" result="ramp">
          <feFuncR type="table" tableValues="0.07 0.20 0.36 0.62 0.86" />
          <feFuncG type="table" tableValues="0.06 0.17 0.31 0.55 0.80" />
          <feFuncB type="table" tableValues="0.16 0.38 0.62 0.86 0.97" />
        </feComponentTransfer>
        <feComposite in="ramp" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0.75" k3="0.25" k4="0" />
      </filter>
      <clipPath id="floorClip"><rect x={-700} y={0} width={3320} height={1500} /></clipPath>
    </defs>
  </svg>
);

export const Vignette: React.FC<{ strength?: number; tint?: string }> = ({ strength = 0.62, tint = "#1A0F22" }) => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse 70% 72% at 50% 52%, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 38%, ${tint}${Math.round(strength * 255).toString(16).padStart(2, "0")} 100%)` }} />
);

export const Dust: React.FC<{ t: number; n?: number }> = ({ t, n = 12 }) => {
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sx = (i * 389.7) % 1920, sy = (i * 211.3) % 900 + 60;
    const x = (sx + Math.sin(t * 0.21 + i) * 40 + t * (6 + (i % 5))) % 1920;
    const y = sy + Math.sin(t * 0.33 + i * 1.7) * 28 - t * 2;
    const r = 1.4 + (i % 4) * 0.7;
    dots.push(<circle key={i} cx={x} cy={((y % 900) + 900) % 900 + 60} r={r} fill="#FFE6B8" opacity={0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.9 + i))} />);
  }
  return <svg style={{ position: "absolute", inset: 0, pointerEvents: "none" }} width={1920} height={1080}>{dots}</svg>;
};

/* ---------- characters ---------- */
const FEET = 364; // svg y of the soles
const TOP = -22;  // svg y of the head top incl. hair bun (measured from renders)
export const Char: React.FC<{
  id: CharacterId; emotion: string; x: number; foot: number; h: number; frame: number; fps: number; turn?: number; flip?: boolean; lit?: "L" | "R" | "ML" | "MR" | ""; collar?: boolean; talking?: number; tint?: number; swayPhase?: number; body?: string; armOff?: number[];
}> = ({ id, emotion, x, foot, h, frame, fps, turn = 0, flip, lit = "R", collar, talking = 0.05, swayPhase = 0, body, armOff }) => {
  const k = h / (FEET - TOP);
  const t = frame / fps;
  const mk = React.useMemo(
    () => characterMarkup({ characterId: id, emotion: emotion as any, frame, fps, rmsAmplitude: talking, layer: "all", turn: Math.round(turn * 24) / 24, look: "miko", collar: !!collar, stepOnTwos: false, body, armOff }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, emotion, frame, talking, Math.round(turn * 24), collar, fps, body, armOff?.map((v) => v.toFixed(1)).join(",")]
  );
  const inner = mk.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const sway = Math.sin(t * 0.9 + swayPhase) * 0.5;
  const bob = Math.sin(t * 1.7 + swayPhase) * 2.2;
  const breath = 1 + 0.007 * Math.sin(t * 2.2 + swayPhase);
  const sx = flip ? -k : k;
  return (
    <g transform={`translate(${x} ${foot + bob}) rotate(${sway}) scale(${breath}) translate(0 0)`}>
      <ellipse cx={0} cy={4} rx={h * 0.26} ry={h * 0.035} fill="#000" opacity={0.32} />
      <g filter={lit ? `url(#lit${lit})` : undefined}><g transform={`scale(${sx} ${k}) translate(${-140} ${-FEET})`} dangerouslySetInnerHTML={{ __html: inner }} /></g>
    </g>
  );
};

export const BabyImg: React.FC<{ x: number; y: number; s: number; t: number; rock?: number; rot?: number }> = ({ x, y, s, t, rock = 0.6, rot = 0 }) => {
  const blink = t % 3.4 > 3.2;
  const mk = React.useMemo(() => babyMarkup(blink), [blink]);
  const inner = mk.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const sway = Math.sin(t * 1.1) * 2.2 * rock;
  const br = 1 + 0.012 * Math.sin(t * 2.4);
  return <g transform={`translate(${x} ${y}) rotate(${rot + sway}) scale(${s * br} ${s / br}) translate(-140 -230)`} dangerouslySetInnerHTML={{ __html: inner }} />;
};

/* ---------- extra dressing props ---------- */
export const Plant: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={52} ry={9} fill="#000" opacity={0.28} />
    {[[-40, -150, -24], [0, -190, 0], [40, -150, 24], [-20, -110, -12], [22, -112, 12]].map(([lx, ly, r], i) => (
      <path key={i} d={`M 0 -70 C ${lx * 0.5} ${ly * 0.7} ${lx} ${ly + 30} ${lx} ${ly} C ${lx + 26} ${ly + 30} 14 -100 0 -70 Z`} transform={`rotate(${r} 0 -70)`} fill={i % 2 ? "#587A44" : "#6C8C4C"} {...O} strokeWidth={3.5} />
    ))}
    <path d="M -40 -72 L -30 0 L 30 0 L 40 -72 Z" fill={PAL.terracotta} {...O} />
    <path d="M -44 -76 L 44 -76 L 44 -62 L -44 -62 Z" fill={PAL.clay} {...O} strokeWidth={4} />
    <path d="M -26 -54 L -20 -10" stroke="#FFD9A0" strokeOpacity={0.4} strokeWidth={6} strokeLinecap="round" />
  </g>
);

export const Bust: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={64} ry={10} fill="#000" opacity={0.28} />
    <path d="M -46 0 L -40 -150 L 40 -150 L 46 0 Z" fill={PAL.stone} {...O} />
    <path d="M -52 -150 L 52 -150 L 52 -166 L -52 -166 Z" fill={PAL.stone} {...O} strokeWidth={4} />
    <path d="M -46 -166 C -46 -200 -30 -214 0 -214 C 30 -214 46 -200 46 -166 Z" fill="#B7A396" {...O} strokeWidth={4} />
    <circle cx={0} cy={-252} r={34} fill="#C4B2A5" {...O} />
    <path d="M -22 -262 Q -12 -268 -4 -262 M 6 -262 Q 14 -268 22 -262 M -8 -236 Q 0 -230 8 -236" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    <path d="M -30 -262 C -34 -276 -14 -290 6 -286 C 24 -284 34 -272 32 -258" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    <path d="M -34 -20 L -30 -140" stroke="#FFF1D8" strokeOpacity={0.35} strokeWidth={7} strokeLinecap="round" />
  </g>
);

export const Basket: React.FC<{ x: number; y: number; s?: number; bread?: boolean }> = ({ x, y, s = 1, bread = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={64} ry={10} fill="#000" opacity={0.28} />
    {bread && (<><ellipse cx={-18} cy={-52} rx={26} ry={16} fill="#C98A4E" {...O} strokeWidth={3.5} /><ellipse cx={20} cy={-54} rx={24} ry={15} fill="#D9A25E" {...O} strokeWidth={3.5} /></>)}
    <path d="M -58 -56 L -46 0 L 46 0 L 58 -56 Z" fill="#A9743F" {...O} />
    <ellipse cx={0} cy={-56} rx={58} ry={10} fill="#8A5A30" {...O} strokeWidth={4} />
    <path d="M -50 -34 L 50 -34 M -46 -16 L 46 -16 M -20 -50 L -14 -2 M 12 -50 L 14 -2" stroke={INK} strokeOpacity={0.45} strokeWidth={3} />
  </g>
);

export const Couch: React.FC<{ x: number; y: number; w?: number; s?: number; c?: string; stone?: boolean }> = ({ x, y, w = 360, s = 1, c = PAL.teal, stone }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={w * 0.58} ry={14} fill="#000" opacity={0.3} />
    <path d={`M ${-w / 2 + 16} -56 L ${-w / 2 + 8} 0 L ${-w / 2 + 34} 0 L ${-w / 2 + 40} -52 Z M ${w / 2 - 16} -56 L ${w / 2 - 8} 0 L ${w / 2 - 34} 0 L ${w / 2 - 40} -52 Z`} fill={stone ? PAL.stoneDark : PAL.woodDark} {...O} strokeWidth={4} />
    <path d={`M ${-w / 2} -52 L ${w / 2} -52 L ${w / 2 + 6} -100 L ${-w / 2 - 6} -100 Z`} fill={stone ? PAL.stone : PAL.wood} {...O} />
    {!stone && <path d={`M ${-w / 2 + 6} -96 C ${-w / 2 + 30} -140 ${w / 2 - 30} -140 ${w / 2 - 6} -96 Z`} fill={c} {...O} />}
    {!stone && <ellipse cx={-w / 2 + 14} cy={-118} rx={26} ry={30} fill={PAL.red} {...O} strokeWidth={4} />}
    <path d={`M ${-w / 2 + 40} -92 L ${w / 2 - 40} -92`} stroke="#FFE2B0" strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" />
  </g>
);

export const Brazier: React.FC<{ x: number; y: number; s?: number; t: number }> = ({ x, y, s = 1, t }) => {
  const f = 1 + 0.1 * Math.sin(t * 15) + 0.06 * Math.sin(t * 26);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={3} rx={60} ry={10} fill="#000" opacity={0.3} />
      <circle cx={0} cy={-130} r={140 * f} fill="url(#torchGlow)" opacity={0.8} />
      <path d="M -40 -96 L -54 0 M 40 -96 L 54 0 M 0 -96 L 0 -4" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M -52 -100 C -50 -66 50 -66 52 -100 Z" fill={PAL.stoneDark} {...O} />
      <ellipse cx={0} cy={-100} rx={52} ry={11} fill="#3A1E26" {...O} strokeWidth={4} />
      <path d={`M 0 -168 C -26 -142 -22 -112 0 -102 C 22 -112 26 -142 0 -168 Z`} transform={`translate(0 ${(1 - f) * 100}) scale(1 ${f})`} fill="#FF9A3A" {...O} strokeWidth={4} />
      <path d="M 0 -144 C -10 -128 -8 -114 0 -108 C 8 -114 10 -128 0 -144 Z" fill="#FFE29A" />
    </g>
  );
};

export const Fresco: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2 - 12} y={-12} width={w + 24} height={h + 24} fill={PAL.woodDark} {...O} />
    <rect x={-w / 2} y={0} width={w} height={h} fill="#C9A06A" {...O} strokeWidth={3} />
    <path d={`M ${-w / 2} ${h * 0.62} C ${-w * 0.2} ${h * 0.4} ${w * 0.1} ${h * 0.75} ${w / 2} ${h * 0.5} L ${w / 2} ${h} L ${-w / 2} ${h} Z`} fill="#8E6B54" />
    <circle cx={w * 0.22} cy={h * 0.28} r={h * 0.13} fill="#E9C27E" />
    <path d={`M ${-w * 0.3} ${h * 0.62} L ${-w * 0.3} ${h * 0.34} L ${-w * 0.18} ${h * 0.34} L ${-w * 0.18} ${h * 0.62}`} fill="#B2563C" stroke={INK} strokeWidth={3} />
  </g>
);

export const Sacks: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={100} ry={12} fill="#000" opacity={0.28} />
    <path d="M -90 0 C -104 -50 -80 -90 -50 -96 C -34 -108 -20 -100 -14 -92 C 6 -86 16 -50 4 0 Z" fill="#C7A877" {...O} />
    <path d="M -2 0 C -12 -40 10 -80 44 -86 C 60 -98 76 -90 78 -80 C 100 -70 100 -30 84 0 Z" fill="#B99764" {...O} />
    <path d="M -64 -86 Q -40 -80 -22 -88 M 48 -80 Q 64 -74 76 -78" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
  </g>
);

export const Logs: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={3} rx={90} ry={11} fill="#000" opacity={0.28} />
    {[[-52, -24], [-8, -24], [36, -24], [-30, -64], [14, -64], [-8, -102]].map(([lx, ly], i) => (
      <g key={i}><circle cx={lx} cy={ly} r={22} fill={PAL.wood} {...O} strokeWidth={4} /><circle cx={lx} cy={ly} r={12} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={2.5} /></g>
    ))}
  </g>
);
