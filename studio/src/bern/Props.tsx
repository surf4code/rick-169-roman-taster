import React from "react";
import { Img, staticFile } from "remotion";

/** Flat outlined props (bold ink, flat fill) for the Bernard pipeline. All draw around (0,0) = their anchor. */
const K = "#16141A";
const sv = (w: number, h: number, l: number, t: number, ch: React.ReactNode, extra: React.CSSProperties = {}) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: l, top: t, overflow: "visible", ...extra }}>{ch}</svg>
);

/** Side-view car, anchor = bottom centre (on the road). Faces right; flip to face left. */
export const Car: React.FC<{ type?: "sedan" | "sports" | "police" | "van" | "bus" | "tow" | "folded"; c?: string; w?: number; flip?: boolean; wheel?: number }> = ({ type = "sedan", c = "#4E7EAE", w = 440, flip, wheel = 0 }) => {
  const H = type === "bus" ? w * 0.42 : type === "van" ? w * 0.5 : type === "sports" ? w * 0.27 : w * 0.34;
  const r = type === "bus" ? w * 0.06 : w * 0.085;
  const wh = (cx: number) => (
    <g key={cx} transform={`translate(${cx} ${H - r * 0.9}) rotate(${wheel})`}>
      <circle r={r} fill="#222" stroke={K} strokeWidth={4} /><circle r={r * 0.45} fill="#9A9AA2" stroke={K} strokeWidth={3} />
      <line x1={-r * 0.4} y1={0} x2={r * 0.4} y2={0} stroke={K} strokeWidth={3} />
    </g>
  );
  let body: React.ReactNode;
  if (type === "folded") {
    body = <>
      <path d={`M${w * 0.05} ${H * 0.95} L${w * 0.18} ${H * 0.35} L${w * 0.34} ${H * 0.7} L${w * 0.47} ${H * 0.1} L${w * 0.6} ${H * 0.62} L${w * 0.75} ${H * 0.2} L${w * 0.92} ${H * 0.95} Z`} fill={c} stroke={K} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M${w * 0.4} ${H * 0.45} L${w * 0.47} ${H * 0.25} L${w * 0.53} ${H * 0.5}`} fill="#BFD8E8" stroke={K} strokeWidth={4} />
      {wh(w * 0.16)}{wh(w * 0.82)}
    </>;
  } else if (type === "bus") {
    body = <>
      <rect x={0} y={0} width={w} height={H * 0.86} rx={18} fill={c} stroke={K} strokeWidth={5} />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={w * 0.05 + i * w * 0.13} y={H * 0.12} width={w * 0.1} height={H * 0.3} rx={5} fill="#BFD8E8" stroke={K} strokeWidth={3} />)}
      <rect x={w * 0.9} y={H * 0.12} width={w * 0.07} height={H * 0.6} rx={4} fill="#BFD8E8" stroke={K} strokeWidth={3} />
      <rect x={0} y={H * 0.55} width={w} height={H * 0.06} fill="#F2F0E8" />
      {wh(w * 0.15)}{wh(w * 0.8)}
    </>;
  } else if (type === "van") {
    body = <>
      <path d={`M0 ${H * 0.86} L0 ${H * 0.06} Q0 0 ${w * 0.05} 0 L${w * 0.72} 0 L${w * 0.92} ${H * 0.38} L${w} ${H * 0.45} L${w} ${H * 0.86} Z`} fill={c} stroke={K} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M${w * 0.74} ${H * 0.08} L${w * 0.88} ${H * 0.38} L${w * 0.74} ${H * 0.38} Z`} fill="#BFD8E8" stroke={K} strokeWidth={4} />
      <line x1={w * 0.7} y1={H * 0.05} x2={w * 0.7} y2={H * 0.82} stroke={K} strokeWidth={3} />
      {wh(w * 0.18)}{wh(w * 0.8)}
    </>;
  } else if (type === "tow") {
    body = <>
      <rect x={w * 0.05} y={H * 0.45} width={w * 0.9} height={H * 0.4} rx={8} fill={c} stroke={K} strokeWidth={5} />
      <path d={`M${w * 0.6} ${H * 0.45} L${w * 0.65} ${H * 0.05} L${w * 0.9} ${H * 0.05} L${w * 0.95} ${H * 0.45} Z`} fill={c} stroke={K} strokeWidth={5} />
      <rect x={w * 0.68} y={H * 0.1} width={w * 0.18} height={H * 0.25} fill="#BFD8E8" stroke={K} strokeWidth={3} />
      <path d={`M${w * 0.15} ${H * 0.45} L${w * 0.02} ${H * 0.05} L${w * -0.08} ${H * 0.4}`} fill="none" stroke={K} strokeWidth={6} />
      {wh(w * 0.2)}{wh(w * 0.8)}
    </>;
  } else {
    const low = type === "sports";
    const roof = low ? `M${w * 0.3} ${H * 0.42} L${w * 0.45} ${H * 0.02} L${w * 0.68} ${H * 0.04} L${w * 0.8} ${H * 0.42} Z`
      : `M${w * 0.22} ${H * 0.45} L${w * 0.32} ${H * 0.02} L${w * 0.68} ${H * 0.02} L${w * 0.8} ${H * 0.45} Z`;
    body = <>
      <path d={roof} fill={type === "police" ? "#F4F2EE" : c} stroke={K} strokeWidth={5} strokeLinejoin="round" />
      <path d={low ? `M${w * 0.35} ${H * 0.4} L${w * 0.47} ${H * 0.1} L${w * 0.66} ${H * 0.12} L${w * 0.74} ${H * 0.4} Z` : `M${w * 0.27} ${H * 0.42} L${w * 0.35} ${H * 0.1} L${w * 0.66} ${H * 0.1} L${w * 0.75} ${H * 0.42} Z`} fill="#BFD8E8" stroke={K} strokeWidth={4} />
      <path d={`M${w * 0.02} ${H * 0.86} L${w * 0.02} ${H * 0.55} Q${w * 0.05} ${H * 0.4} ${w * 0.2} ${H * 0.4} L${w * 0.86} ${H * 0.4} Q${w * 0.99} ${H * 0.45} ${w * 0.99} ${H * 0.62} L${w * 0.99} ${H * 0.86} Z`}
        fill={type === "police" ? "#22283A" : c} stroke={K} strokeWidth={5} strokeLinejoin="round" />
      {type === "police" && <><rect x={w * 0.25} y={H * 0.5} width={w * 0.5} height={H * 0.2} fill="#F4F2EE" stroke={K} strokeWidth={3} />
        <rect x={w * 0.42} y={-H * 0.12} width={w * 0.08} height={H * 0.13} fill="#E23A3A" stroke={K} strokeWidth={3} /><rect x={w * 0.5} y={-H * 0.12} width={w * 0.08} height={H * 0.13} fill="#3A6AE2" stroke={K} strokeWidth={3} /></>}
      <rect x={w * 0.93} y={H * 0.5} width={w * 0.05} height={H * 0.1} fill="#FFF3B0" stroke={K} strokeWidth={3} />
      {wh(w * 0.2)}{wh(w * 0.8)}
    </>;
  }
  return sv(w, H, -w / 2, -H, body, { transform: flip ? "scaleX(-1)" : undefined });
};

export const Can: React.FC<{ s?: number; text?: string }> = ({ s = 1, text }) => sv(70 * s, 90 * s, -35 * s, -60 * s, <g transform={`scale(${s})`}>
  <rect x={6} y={8} width={58} height={76} rx={6} fill="#B7B9BE" stroke={K} strokeWidth={4} /><rect x={6} y={30} width={58} height={26} fill="#C8463C" stroke={K} strokeWidth={3} />
  <ellipse cx={35} cy={9} rx={29} ry={6} fill="#D9DBDF" stroke={K} strokeWidth={4} />
  {text && <text x={35} y={49} textAnchor="middle" fontFamily="'Comic Neue',cursive" fontWeight={700} fontSize={16} fill="#fff">{text}</text>}</g>);
export const Coin: React.FC<{ s?: number }> = ({ s = 1 }) => sv(30 * s, 30 * s, -15 * s, -15 * s, <circle cx={15 * s} cy={15 * s} r={11 * s} fill="#E8C040" stroke={K} strokeWidth={3} />);
export const Ticket: React.FC<{ s?: number }> = ({ s = 1 }) => sv(90 * s, 50 * s, -10 * s, -40 * s, <g transform={`scale(${s})`}><rect x={0} y={0} width={90} height={46} rx={5} fill="#F6F1DE" stroke={K} strokeWidth={4} /><line x1={62} y1={4} x2={62} y2={42} stroke={K} strokeWidth={3} strokeDasharray="5 5" /><rect x={10} y={12} width={40} height={7} fill="#3E6AA8" /><rect x={10} y={26} width={30} height={6} fill="#999" /></g>, { transform: "rotate(-12deg)" });
export const Suitcase: React.FC<{ s?: number }> = ({ s = 1 }) => sv(120 * s, 110 * s, -60 * s, -12 * s, <g transform={`scale(${s})`}><path d="M45 14 L45 2 L75 2 L75 14" fill="none" stroke={K} strokeWidth={6} /><rect x={4} y={14} width={112} height={88} rx={10} fill="#8A5A3C" stroke={K} strokeWidth={5} /><line x1={36} y1={16} x2={36} y2={100} stroke={K} strokeWidth={4} /><line x1={84} y1={16} x2={84} y2={100} stroke={K} strokeWidth={4} /></g>);
export const Baby: React.FC<{ e?: number }> = ({ e = 1 }) => <Img src={staticFile(`bern/heads/G0_${e}.png`)} style={{ position: "absolute", width: 120, height: 120, left: -70, top: -95 }} />;
export const Bottle: React.FC<{ s?: number }> = ({ s = 1 }) => sv(30 * s, 90 * s, -15 * s, -90 * s, <g transform={`scale(${s})`}><path d="M11 2 L19 2 L19 22 Q28 30 28 42 L28 86 L2 86 L2 42 Q2 30 11 22 Z" fill="#6B3A1E" stroke={K} strokeWidth={3.5} /><rect x={4} y={50} width={22} height={18} fill="#E8D9A8" /></g>);
export const BeerCan: React.FC<{ s?: number; c?: string }> = ({ s = 1, c = "#C8463C" }) => sv(30 * s, 50 * s, -15 * s, -50 * s, <g transform={`scale(${s})`}><rect x={2} y={4} width={26} height={44} rx={4} fill={c} stroke={K} strokeWidth={3} /><rect x={2} y={18} width={26} height={10} fill="#EEE" /></g>);
export const Pan: React.FC<{ egg?: boolean }> = ({ egg = true }) => sv(160, 50, -20, -30, <><ellipse cx={60} cy={30} rx={55} ry={14} fill="#2A2A30" stroke={K} strokeWidth={4} /><line x1={115} y1={30} x2={158} y2={24} stroke={K} strokeWidth={9} strokeLinecap="round" />
  {egg && <><ellipse cx={60} cy={26} rx={26} ry={8} fill="#FFF" stroke={K} strokeWidth={2} /><circle cx={60} cy={25} r={7} fill="#F2B21E" /></>}</>);
export const Plate: React.FC<{ burnt?: boolean; n?: number }> = ({ burnt, n = 4 }) => sv(160, 80, -80, -60, <><ellipse cx={80} cy={60} rx={76} ry={16} fill="#F4F2EE" stroke={K} strokeWidth={4} />
  {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={80} cy={52 - i * 9} rx={50} ry={10} fill={burnt ? "#3A2A20" : "#D9A24C"} stroke={K} strokeWidth={3} />)}</>);
export const Wrench: React.FC = () => sv(90, 30, -10, -15, <><rect x={10} y={11} width={60} height={9} rx={4} fill="#9A9AA2" stroke={K} strokeWidth={3} /><path d="M68 4 Q90 2 88 15 Q90 28 68 26 L74 20 L74 10 Z" fill="#9A9AA2" stroke={K} strokeWidth={3} /></>);
export const Cup: React.FC = () => sv(40, 50, -20, -40, <><path d="M4 6 L36 6 L32 46 L8 46 Z" fill="#F4F2EE" stroke={K} strokeWidth={3.5} /><rect x={6} y={18} width={28} height={10} fill="#8A5A3C" /></>);
export const Freshener: React.FC = () => sv(50, 70, -25, -70, <><line x1={25} y1={0} x2={25} y2={14} stroke={K} strokeWidth={3} /><path d="M25 12 L45 40 L35 40 L48 66 L2 66 L15 40 L5 40 Z" fill="#D8404A" stroke={K} strokeWidth={3.5} strokeLinejoin="round" /></>);
export const Pigeon: React.FC<{ s?: number; flip?: boolean }> = ({ s = 1, flip }) => sv(90 * s, 70 * s, -45 * s, -70 * s, <g transform={`scale(${s})`}><ellipse cx={42} cy={40} rx={30} ry={20} fill="#9A9AA6" stroke={K} strokeWidth={3.5} /><circle cx={70} cy={22} r={12} fill="#8A8A98" stroke={K} strokeWidth={3.5} />
  <path d="M80 22 L90 25 L80 28 Z" fill="#E0A040" stroke={K} strokeWidth={2} /><circle cx={73} cy={19} r={2.5} fill={K} /><path d="M14 40 L0 30 L6 48 Z" fill="#7A7A88" stroke={K} strokeWidth={3} />
  <line x1={38} y1={58} x2={36} y2={70} stroke="#C86A4A" strokeWidth={3} /><line x1={48} y1={58} x2={50} y2={70} stroke="#C86A4A" strokeWidth={3} /></g>, { transform: flip ? "scaleX(-1)" : undefined });
export const Blanket: React.FC<{ w?: number }> = ({ w = 260 }) => sv(w, 120, -w / 2, -60, <path d={`M6 20 Q${w / 2} 0 ${w - 6} 22 L${w - 16} 112 Q${w / 2} 96 16 114 Z`} fill="#8E5A9A" stroke={K} strokeWidth={4} strokeLinejoin="round" />);
export const Bills: React.FC = () => sv(70, 40, -10, -30, <><rect x={2} y={8} width={60} height={28} rx={3} fill="#7DB26A" stroke={K} strokeWidth={3} transform="rotate(-8 30 20)" /><rect x={8} y={4} width={60} height={28} rx={3} fill="#8CC47A" stroke={K} strokeWidth={3} /><circle cx={38} cy={18} r={7} fill="none" stroke={K} strokeWidth={2} /></>);
export const Ring: React.FC<{ w?: number; h?: number }> = ({ w = 320, h = 120 }) => sv(w, h, -w / 2, -h / 2, <><ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 6} ry={h / 2 - 6} fill="none" stroke="#fff" strokeWidth={5} strokeDasharray="14 12" /><path d={`M${w - 30} ${h / 2 - 16} L${w - 6} ${h / 2} L${w - 34} ${h / 2 + 8}`} fill="none" stroke="#fff" strokeWidth={5} /></>);
export const Phone: React.FC = () => sv(40, 70, -20, -70, <><rect x={2} y={2} width={36} height={66} rx={7} fill="#2A2A30" stroke={K} strokeWidth={3} /><rect x={6} y={10} width={28} height={48} rx={3} fill="#3A4A5A" /></>);
export const Controller: React.FC = () => sv(80, 50, -40, -25, <path d="M14 8 L66 8 Q80 10 78 34 Q76 48 64 42 L54 34 L26 34 L16 42 Q4 48 2 34 Q0 10 14 8 Z" fill="#2A2A34" stroke="#888" strokeWidth={3} />);
export const Sign: React.FC<{ text: string; w?: number; c?: string }> = ({ text, w = 300, c = "#F4F2EE" }) => sv(w, 120, -w / 2, -120, <><rect x={0} y={0} width={w} height={90} rx={8} fill={c} stroke={K} strokeWidth={5} /><line x1={w / 2} y1={90} x2={w / 2} y2={120} stroke={K} strokeWidth={6} />
  <text x={w / 2} y={56} textAnchor="middle" fontFamily="'Comic Neue',cursive" fontWeight={700} fontSize={w * 0.1} fill="#222">{text}</text></>);
export const Photo: React.FC = () => <div style={{ position: "absolute", left: -55, top: -70, width: 110, height: 130, background: "#F6F1DE", border: `5px solid ${K}`, borderRadius: 4, overflow: "hidden" }}>
  <Img src={staticFile("bern/heads/ROSA_3.png")} style={{ position: "absolute", width: 90, left: 8, top: 10 }} /></div>;
export const Notes: React.FC<{ t: number }> = ({ t }) => <>{[0, 1, 2].map((i) => { const k = (t * 0.6 + i / 3) % 1; return (
  <div key={i} style={{ position: "absolute", left: 20 + i * 26 + Math.sin(k * 6) * 10, top: -k * 140, opacity: 1 - k, fontSize: 44, color: "#222", fontWeight: 700 }}>♪</div>); })}</>;

/** Full-frame insert cards (show-don't-tell objects): flat paper on a warm backdrop. */
export const Card: React.FC<{ what: string; text?: string; t: number }> = ({ what, text, t }) => {
  const pop = Math.min(1, t * 6);
  const paper = (w: number, h: number, ch: React.ReactNode, rot = -2) => (
    <div style={{ position: "absolute", left: 960 - w / 2, top: 540 - h / 2, width: w, height: h, background: "#FBF7EC", border: `6px solid ${K}`, borderRadius: 10, transform: `rotate(${rot}deg) scale(${0.9 + 0.1 * pop})`, boxShadow: "12px 14px 0 rgba(0,0,0,0.25)", fontFamily: "'Comic Neue',cursive", fontWeight: 700, color: "#222" }}>{ch}</div>);
  const stamp = (s: string, c = "#C8303A", x = 0, y = 0) => <div style={{ position: "absolute", left: x, top: y, padding: "8px 20px", border: `7px solid ${c}`, color: c, fontSize: 64, transform: `rotate(-14deg) scale(${t > 0.5 ? 1 : 2 - t * 2})`, opacity: t > 0.35 ? 1 : 0, borderRadius: 10 }}>{s}</div>;
  let body: React.ReactNode = null;
  if (what === "form") body = paper(900, 640, <>
    <div style={{ fontSize: 54, textAlign: "center", marginTop: 30 }}>CLAIM FORM</div>
    {[0, 1, 2, 3].map((i) => <div key={i} style={{ height: 8, background: "#BBB", margin: "34px 70px 0", width: 560 - i * 80 }} />)}
    <div style={{ fontSize: 40, margin: "40px 70px 0" }}>CAUSE: <span style={{ color: "#C8303A" }}>PLAYER-RELATED INCIDENT</span></div>
    {stamp("NOT COVERED", "#C8303A", 380, 420)}</>);
  else if (what === "coin") body = <div style={{ position: "absolute", left: 960 - 230, top: 540 - 230, width: 460, height: 460, borderRadius: "50%", background: "#E8C040", border: `10px solid ${K}`, transform: `scale(${0.9 + 0.1 * pop})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Comic Neue',cursive", fontWeight: 700, fontSize: 92, color: "#3A2A10", textAlign: "center", lineHeight: 1 }}>{text ?? "30\nDAYS"}</div>;
  else if (what === "fridge") body = <div style={{ position: "absolute", left: 960 - 330, top: 80, width: 660, height: 920, background: "#E8F0F2", border: `8px solid ${K}`, borderRadius: 20 }}>
    {[0, 1, 2].map((r) => <div key={r} style={{ position: "absolute", left: 30, top: 240 + r * 250, width: 600, height: 10, background: "#9AA8B0" }}>
      {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: "absolute", left: 20 + i * 64, top: -150 }}><Bottle s={1.6} /></div>)}</div>)}</div>;
  else if (what === "letter") body = paper(820, 600, <><div style={{ fontSize: 46, margin: "40px 60px 0" }}>Dear applicant,</div>
    {[0, 1].map((i) => <div key={i} style={{ height: 8, background: "#BBB", margin: "30px 60px 0", width: 600 - i * 120 }} />)}
    {stamp(text ?? "ACCEPTED", "#2E8A4A", 220, 300)}</>, 2);
  else if (what === "ticket") body = paper(980, 420, <><div style={{ fontSize: 58, margin: "40px 60px 0" }}>BUS TICKET · ONE WAY</div><div style={{ fontSize: 50, margin: "30px 60px 0", color: "#3E6AA8" }}>FRIDAY · 8:00 AM · NORTH</div>
    <div style={{ position: "absolute", right: 140, top: 0, bottom: 0, borderLeft: "6px dashed #222" }} /></>, -3);
  else if (what === "trash") body = <div style={{ position: "absolute", left: 960 - 260, top: 260, width: 520, height: 600 }}>
    <div style={{ position: "absolute", left: 0, top: 120, width: 520, height: 480, background: "#5A6A72", border: `8px solid ${K}`, borderRadius: "0 0 30px 30px" }} />
    {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 120 + i * 120, top: 120, transform: `rotate(${-20 + i * 20}deg)` }}><Bottle s={2} /></div>)}
    <div style={{ position: "absolute", left: 250, top: 60 }}><Coin s={2.5} /></div></div>;
  else if (what === "plate") body = <div style={{ position: "absolute", left: 960, top: 640, transform: "scale(3.2)" }}><Plate burnt={text === "burnt"} n={text === "empty" ? 0 : 5} /></div>;
  else if (what === "radio") body = paper(900, 360, <div style={{ fontSize: 120, textAlign: "center", marginTop: 80, color: "#2E6A9A" }}>88.1 FM ♪</div>, 0);
  else if (what === "photo") body = <div style={{ position: "absolute", left: 960, top: 600, transform: "scale(4) rotate(-4deg)" }}><Photo /></div>;
  else if (what === "can") body = <div style={{ position: "absolute", left: 960, top: 620, transform: "scale(5)" }}><Can text={text} /></div>;
  return <div style={{ position: "absolute", inset: 0, background: "#E9D8B6" }}>{body}</div>;
};
