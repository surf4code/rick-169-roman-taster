import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { CAST } from "./engine";
import { TudorFigure } from "./tudorchars";
import "./km_plan";
/** 7 s end card: Mary clicks SUBSCRIBE, the bell rings, a like pops, and the comment question: TEAM MARY or TEAM ANNE? */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const bo = (x: number) => { const t = Math.min(1, Math.max(0, x)); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };
const F = "MikoNum, Poppins, 'Arial Black', sans-serif", INK = "#1c1424";
export const CtaEnd: React.FC = () => {
  const t = useCurrentFrame() / 60, clicked = t > 2.0;
  const fig = (cast: string, x: number, y: number, r: number, head: Record<string, unknown>, extra: Record<string, unknown>) => { const C = CAST[cast];
    return <TudorFigure cx={x} cy={y} r={r} {...C.fig} head={{ ...C.fig.head, ...head } as typeof C.fig.head} {...extra} />; };
  const bob = Math.sin(t * 5) * 4, cur = ss((t - 1.1) / 0.8);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #8a1e2e, #2a0a12)" }}>
      <Audio src={staticFile("km/cta_vo.mp3")} />
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        {[...Array(18)].map((_, k) => <circle key={k} cx={(k * 211) % 1920} cy={((k * 137 + t * 40) % 1200) - 60} r={6 + (k % 4) * 3} fill="#E8C860" opacity={0.15} />)}
        {/* Mary (left) points at the button; Anne (right) arms crossed, smug */}
        <g transform={`translate(0 ${bob * 0.5})`}>{fig("MARY", 470, 470, 92, { eyes: clicked ? "happy" : "open", mouth: clicked ? "grin" : "smile", brows: "raised" },
          { turn: 0.35, armR: [[530, 590], [640, 560], [750, 520]], handR: "point" })}</g>
        <g>{fig("ANNE_QUEEN", 1500, 470, 92, { eyes: t > 4.6 ? "sly" : "half", mouth: "smirk" }, { turn: -0.35 })}</g>
        {/* SUBSCRIBE button */}
        <g transform={`translate(960 330) scale(${bo(t / 0.5) * (clicked && t < 2.25 ? 0.92 : 1)})`}>
          <rect x={-250} y={-62} width={500} height={124} rx={62} fill={clicked ? "#5a5a62" : "#E02828"} stroke={INK} strokeWidth={8} />
          <text y={22} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={60} fill="#fff">{clicked ? "SUBSCRIBED" : "SUBSCRIBE"}</text>
        </g>
        {/* bell, rings after the click */}
        {t > 2.1 && <g transform={`translate(1300 330) rotate(${Math.sin(t * 30) * 18 * Math.max(0, 1 - (t - 2.1) / 1.2)}) scale(${bo((t - 2.1) / 0.3)})`}>
          <path d="M -40 30 Q -40 -40 0 -50 Q 40 -40 40 30 L 50 40 L -50 40 Z" fill="#F2D060" stroke={INK} strokeWidth={7} strokeLinejoin="round" /><circle cy={52} r={11} fill="#F2D060" stroke={INK} strokeWidth={6} /></g>}
        {/* like pop */}
        {t > 2.7 && <g transform={`translate(620 330) scale(${bo((t - 2.7) / 0.35)})`}><circle r={70} fill="#2a6ae0" stroke={INK} strokeWidth={7} />
          <path d="M -30 10 L -30 40 L -12 40 L -12 10 Z M -8 40 L 26 40 Q 38 38 36 24 L 34 0 Q 32 -8 22 -8 L 4 -8 L 8 -30 Q 6 -42 -4 -38 L -8 8 Z" fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>}
        {/* cursor clicking */}
        <g transform={`translate(${1260 - 300 * cur} ${700 - 330 * cur + (clicked && t < 2.2 ? 8 : 0)})`} opacity={t < 2.6 ? 1 : 1 - ss((t - 2.6) / 0.3)}>
          <path d="M 0 0 L 0 64 L 16 50 L 28 76 L 40 70 L 28 46 L 50 46 Z" fill="#fff" stroke={INK} strokeWidth={5} strokeLinejoin="round" /></g>
        {/* comment question */}
        {t > 3.6 && <g transform={`translate(960 820) scale(${bo((t - 3.6) / 0.4)})`}>
          <rect x={-560} y={-90} width={1120} height={180} rx={36} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
          <path d="M -60 88 L -110 150 L 10 88 Z" fill="#FFFFFF" stroke={INK} strokeWidth={8} strokeLinejoin="round" /><rect x={-70} y={78} width={90} height={14} fill="#FFFFFF" />
          <text y={-12} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={44} fill={INK}>COMMENT BELOW:</text>
          <text y={56} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={64}><tspan fill="#C8364A">TEAM MARY</tspan><tspan fill={INK}> or </tspan><tspan fill="#2E6A3E">TEAM ANNE?</tspan></text></g>}
      </svg>
    </AbsoluteFill>
  );
};
