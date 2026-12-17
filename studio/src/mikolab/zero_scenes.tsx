import React from "react";
import { Scene, Actor, Beat, OverlayCtx, V3 } from "./engine";
import { SetCam } from "./sets";
import { cemY, AZ, AR, APH } from "./zero_sets";
import { OX_SEAT, houndRise } from "./zero_cast";
import "./zero_cast";

/**
 * ZERO - the first minute (v8_2 voice, public/zero/timeline.json, lines 0-24), built exactly like King's Mistress:
 * engine scenes (set + 2D actors in 3D + word-timed beats), Miko camera grammar, gold floating labels, inserts.
 * Line map: 0 million | 1 kneeling | 2 same boy | 3 staff | 4 sword | 5 shovel | 6 ten years ago / dead mouse | 7 that boy is you |
 * 8 Hollowmere | 9 the dead have jobs | 10 sweep | 11 knead / bakery | 12 ox + mayor's cart | 13 forty years, never late | 14 every child |
 * 15 the Bone Rite | 16 300 people | 17 one staff one swing | 18 you're 10 | 19 since you were 4 | 20 Garrick goes first |
 * 21 counselor's son | 22 new boots | 23 he swings, floor splits | 24 200 skeleton hounds.
 * No red sky / red moon anywhere (rule: none before 13:30). Hound eyes are dull ember-orange (locked pre-Red-Moon look).
 */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const backOut = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t <= 0 ? 0 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };
const cam = (pos: V3, look: V3, fov = 38): SetCam => ({ pos, look, fov });

// ------------------------------------------------------------------ gold floating label (Miko: heavy round type, warm gold, soft glow, no box)
let gid = 0;
export const Gold: React.FC<{ text: string; x: number; y: number; t: number; at: number; size?: number; strike?: boolean; until?: number; anchor?: "middle" | "start" | "end"; sub?: string; white?: boolean }> = ({ text, x, y, t, at, size = 64, strike, until, anchor = "middle", sub, white }) => {
  const id = React.useMemo(() => `zg${gid++}`, []);
  const a = ss((t - at) / 0.14) * (until !== undefined ? 1 - ss((t - until) / 0.2) : 1); if (a <= 0) return null;
  const pop = 0.82 + 0.18 * backOut((t - at) / 0.3), w = text.length * size * 0.62;
  const sx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const k = ss((t - at - 0.25) / 0.22);
  return (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${pop}) translate(${-x} ${-y})`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF2B8" /><stop offset="0.5" stopColor="#F2C450" /><stop offset="1" stopColor="#C88A1E" /></linearGradient>
        <filter id={id + "f"} x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation={size * 0.09} result="b" /><feFlood floodColor="#FFB030" floodOpacity={0.5} /><feComposite in2="b" operator="in" result="g" /><feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <text x={x + size * 0.03} y={y + size * 0.05} textAnchor={anchor} fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={size} fill="#1a0e04" stroke="#1a0e04" strokeWidth={size * 0.12} strokeLinejoin="round" opacity={0.55} letterSpacing={size * 0.02}>{text}</text>
      <text x={x} y={y} textAnchor={anchor} fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={size} fill={white ? "#FFF8EA" : `url(#${id})`} stroke={white ? "#1a1208" : "#2a1404"} strokeWidth={size * (white ? 0.09 : 0.085)} strokeLinejoin="round" paintOrder="stroke" filter={`url(#${id}f)`} letterSpacing={size * 0.02}>{text}</text>
      {(() => { const sw = ss((t - at - 0.35) / 0.45); return sw > 0 && sw < 1 ? <><defs><linearGradient id={id + "s"} gradientUnits="userSpaceOnUse" x1={sx - 160 + sw * (w + 320)} y1="0" x2={sx - 40 + sw * (w + 320)} y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
        <text x={x} y={y} textAnchor={anchor} fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={size} fill={`url(#${id}s)`} letterSpacing={size * 0.02}>{text}</text></> : null; })()}
      {sub && <text x={x} y={y + size * 0.62} textAnchor={anchor} fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={size * 0.36} fill="#FFF8E8" stroke="#1a0e04" strokeWidth={size * 0.07} strokeLinejoin="round" paintOrder="stroke">{sub}</text>}
      {strike && k > 0 && <path d={`M ${sx - 10} ${y - size * 0.3} L ${sx - 10 + (w + 20) * k} ${y - size * 0.36}`} stroke="#FFFFFF" strokeWidth={size * 0.09} strokeLinecap="round" />}
    </g>
  );
};
// ------------------------------------------------------------------ hero titles (text-effect pass: odometer slam, carved-stone drop-in, shine sweeps)
/** "1,000,000": a frost-bone odometer that rolls up and slams, with a ring burst, sparkles and a shine sweep (moonlit palette, no red) */
const Odometer: React.FC<{ t: number; at: number; x: number; y: number; size: number; target: number; sub?: string }> = ({ t, at, x, y, size, target, sub }) => {
  const id = React.useMemo(() => `odo${gid++}`, []);
  const u = t - at; if (u < 0) return null;
  const roll = 1 - Math.pow(1 - Math.min(1, u / 0.85), 3), value = target * roll, done = u > 0.85;
  const slam = done ? 1 + 0.22 * Math.exp(-(u - 0.85) * 12) * Math.cos((u - 0.85) * 26) : 0.9 + 0.1 * ss(u / 0.2);
  const str = target.toLocaleString("en-US"), cw = size * 0.62, W = str.length * cw, x0 = x - W / 2;
  let k = 0; const cols: React.ReactNode[] = [];
  const digits = str.replace(/,/g, "").length;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], cx = x0 + i * cw + cw / 2;
    if (ch === ",") { cols.push(<text key={i} x={cx} y={y} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily="Poppins, sans-serif" fill={`url(#${id}g)`} stroke="#0e1636" strokeWidth={size * 0.09} paintOrder="stroke" strokeLinejoin="round">,</text>); continue; }
    const pow = digits - 1 - k++, v = value / Math.pow(10, pow), d = Math.floor(v) % 10, fr = done ? 0 : v - Math.floor(v), lit = value >= Math.pow(10, pow) - 0.5 || pow === 0;
    cols.push(<g key={i} clipPath={`url(#${id}c)`} opacity={lit ? 1 : 0.25}>
      {[0, 1].map((j) => <text key={j} x={cx} y={y - fr * size * 1.0 + j * size * 1.0} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily="Poppins, sans-serif" fill={`url(#${id}g)`} stroke="#0e1636" strokeWidth={size * 0.09} paintOrder="stroke" strokeLinejoin="round">{(d + j) % 10}</text>)}
    </g>);
  }
  const sw = done ? ss((u - 1.0) / 0.5) : 0;
  return (
    <g transform={`translate(${x} ${y - size * 0.35}) scale(${slam}) translate(${-x} ${-(y - size * 0.35)})`}>
      <defs>
        <linearGradient id={id + "g"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.55" stopColor="#E4F2FF" /><stop offset="1" stopColor="#8EC4F2" /></linearGradient>
        <clipPath id={id + "c"}><rect x={x0 - 20} y={y - size * 0.92} width={W + 40} height={size * 1.12} /></clipPath>
        <linearGradient id={id + "s"} gradientUnits="userSpaceOnUse" x1={x0 - 200 + sw * (W + 400)} y1="0" x2={x0 - 60 + sw * (W + 400)} y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <filter id={id + "f"} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur in="SourceAlpha" stdDeviation={size * 0.12} result="b" /><feFlood floodColor="#7EC8FF" floodOpacity={0.75} /><feComposite in2="b" operator="in" result="gl" /><feMerge><feMergeNode in="gl" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g filter={`url(#${id}f)`}>{cols}</g>
      {sw > 0 && sw < 1 && <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily="Poppins, sans-serif" fill={`url(#${id}s)`} letterSpacing={0}>{str.split("").join("")}</text>}
      {done && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * 0.785 + 0.3, r = W * 0.55 * (0.6 + 0.6 * ss((u - 0.85) / 0.4)), o = 1 - ss((u - 1.1) / 0.5);
        return o > 0 ? <path key={i} transform={`translate(${x + Math.cos(a) * r} ${y - size * 0.35 + Math.sin(a) * r * 0.35}) scale(${0.6 + 0.4 * Math.sin(u * 9 + i)})`} d="M 0 -16 Q 2 -2 16 0 Q 2 2 0 16 Q -2 2 -16 0 Q -2 -2 0 -16 Z" fill="#FFFFFF" opacity={o} /> : null; })}
      {sub && <text x={x} y={y + size * 0.55} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={size * 0.34} letterSpacing={size * 0.18 * ss((u - 0.6) / 0.5)} fill="#F2F8FF" stroke="#0e1636" strokeWidth={size * 0.06} paintOrder="stroke" opacity={ss((u - 0.5) / 0.3)}>{sub}</text>}
    </g>
  );
};
/** "HOLLOWMERE": carved bone-stone letters that drop in one by one, land with a squash + dust puff, stand on a 3D extrusion, then a gold shine sweeps across */
const StoneTitle: React.FC<{ t: number; at: number; text: string; x: number; y: number; size: number }> = ({ t, at, text, x, y, size }) => {
  const id = React.useMemo(() => `stn${gid++}`, []);
  const u = t - at; if (u < 0) return null;
  const ADV: Record<string, number> = { W: 1.02, M: 0.94, O: 0.84, H: 0.8, E: 0.64, R: 0.7, L: 0.6 }, adv = text.split("").map((c) => (ADV[c] ?? 0.74) * size + size * 0.04);
  const W = adv.reduce((a, b) => a + b, 0), xs = adv.map((a, i) => x - W / 2 + adv.slice(0, i).reduce((p, q) => p + q, 0) + a / 2), D = Math.round(size * 0.09), cw = size * 0.74;
  const end = 0.07 * text.length + 0.35, sw = ss((u - end) / 0.55);
  return (
    <g>
      <defs>
        <linearGradient id={id + "g"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFBF2" /><stop offset="0.5" stopColor="#EADFC8" /><stop offset="1" stopColor="#C2B092" /></linearGradient>
        <linearGradient id={id + "s"} gradientUnits="userSpaceOnUse" x1={x - W / 2 - 300 + sw * (W + 600)} y1="0" x2={x - W / 2 - 120 + sw * (W + 600)} y2="0"><stop offset="0" stopColor="#FFE8A0" stopOpacity="0" /><stop offset="0.5" stopColor="#FFF4C8" stopOpacity="1" /><stop offset="1" stopColor="#FFE8A0" stopOpacity="0" /></linearGradient>
      </defs>
      {text.split("").map((ch, i) => {
        const li = u - i * 0.07; if (li < 0) return null;
        const fall = Math.min(1, li / 0.22), land = li - 0.22, yy = y - (1 - fall * fall) * size * 2.2;
        const sq = land > 0 ? 1 + 0.18 * Math.exp(-land * 14) * Math.cos(land * 30) : 1, cx = xs[i];
        const puff = land > 0 && land < 0.5 ? land / 0.5 : -1;
        return <g key={i} opacity={ss(li / 0.06)} transform={`translate(${cx} ${yy}) scale(${2 - sq} ${sq}) translate(${-cx} ${-yy})`}>
          {puff >= 0 && [-1, 1].map((sd) => <circle key={sd} cx={cx + sd * size * 0.35 * (0.4 + puff)} cy={y + 6} r={size * 0.12 * (0.5 + puff)} fill="#E8DCC8" opacity={0.7 * (1 - puff)} />)}
          {Array.from({ length: D }, (_, k) => <text key={k} x={cx} y={yy + D - k} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={size} fill="#5A4632" stroke="#24160c" strokeWidth={k === 0 ? size * 0.1 : 0} strokeLinejoin="round" paintOrder="stroke">{ch}</text>)}
          <text x={cx} y={yy} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={size} fill={`url(#${id}g)`} stroke="#24160c" strokeWidth={size * 0.05} strokeLinejoin="round" paintOrder="stroke">{ch}</text>
          <text x={cx} y={yy} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={size} fill="none" stroke="#C99A2E" strokeWidth={size * 0.022} strokeLinejoin="round">{ch}</text>
          {sw > 0 && sw < 1 && <text x={cx} y={yy} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={900} fontSize={size} fill={`url(#${id}s)`}>{ch}</text>}
        </g>;
      })}
    </g>
  );
};
/** time (shot-relative) a word is spoken: absolute word time minus the shot start (ctx.T - t) */
const rel = (ctx: OverlayCtx, t: number, abs: number) => abs - (ctx.T - t);
const headR = (ctx: OverlayCtx, id: string) => ctx.head(id); void headR;

// ------------------------------------------------------------------ inserts
/** ECU: Akira's hand on the shovel handle, the crack running up the wood (moonlit, cold) */
const ShovelECU = (t: number, _c: SetCam, ctx: OverlayCtx) => {
  const s = 1 + 0.05 * ss(t / ctx.dur), crackAt = rel(ctx, t, 11.44), glow = ss((t - crackAt + 0.2) / 0.4);
  return (
    <g transform={`translate(640 360) scale(${s}) translate(-640 -360)`}>
      <defs><radialGradient id="zecuBg" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#3A4A7A" /><stop offset="0.55" stopColor="#1A2246" /><stop offset="1" stopColor="#0A0E22" /></radialGradient></defs>
      <rect x={-40} y={-40} width={1360} height={800} fill="url(#zecuBg)" />
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 337) % 1280} cy={120 + ((i * 211) % 420)} r={18 + (i % 4) * 10} fill="#9AB0E8" opacity={0.08 + (i % 3) * 0.03} />)}
      {/* shaft */}
      <g transform="rotate(-62 640 360)">
        <rect x={-200} y={318} width={1700} height={84} rx={20} fill="#151230" />
        <rect x={-196} y={324} width={1692} height={72} rx={16} fill="#9A6A3E" />
        <rect x={-196} y={330} width={1692} height={14} fill="#C8A07A" opacity={0.5} />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${-150 + i * 260} ${344 + (i % 3) * 12} q 60 6 140 2`} stroke="#7A5230" strokeWidth={4} fill="none" />)}
        <path d="M 760 324 L 800 344 L 770 358 L 830 372 L 796 384 L 850 396" fill="none" stroke="#151230" strokeWidth={9} strokeLinejoin="round" />
        <path d="M 760 324 L 800 344 L 770 358 L 830 372 L 796 384 L 850 396" fill="none" stroke="#BFE0FF" strokeWidth={3} strokeLinejoin="round" opacity={0.35 + 0.5 * glow} />
        <rect x={-196} y={324} width={1692} height={6} fill="#C8DCFF" opacity={0.55} />
      </g>
      {/* the hand + black coat sleeve with red lining */}
      <g transform="translate(100 40)"><path d="M 60 760 L 300 520 C 340 480 400 470 430 500 L 470 560 L 260 790 Z" fill="#1E1C26" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
      <path d="M 300 520 C 340 480 400 470 430 500 L 420 516 C 392 494 346 500 316 534 Z" fill="#A8202C" /></g>
      {/* fist wrapped round the shaft: palm behind, four finger pads across the wood, thumb over the top */}
      <g transform="translate(591 452) rotate(-62)">
        <ellipse cx={0} cy={-62} rx={70} ry={34} fill="#F2E2DA" stroke="#151230" strokeWidth={8} />
        {[-54, -18, 18, 54].map((x, k) => <rect key={x} x={x - 17} y={-28 - (k % 2) * 3} width={34} height={64} rx={16} fill="#FFF0E6" stroke="#151230" strokeWidth={7} />)}
        <path d="M 66 -40 C 104 -30 108 6 82 18 C 70 22 62 10 66 -2 Z" fill="#FFF0E6" stroke="#151230" strokeWidth={7} strokeLinejoin="round" />
        {[-54, -18, 18, 54].map((x) => <path key={"n" + x} d={`M ${x - 9} 20 q 9 8 18 0`} fill="none" stroke="#E2C8C0" strokeWidth={4} />)}
      </g>
      <Gold text="CRACKED" x={980} y={250} t={t} at={crackAt - 0.05} size={70} />
    </g>
  );
};
/** sparkle stars on Garrick's polished boots */
const BootShine = (t: number) => <g>{[[560, 470, 0], [700, 500, 0.15], [760, 430, 0.3], [610, 400, 0.45]].map(([x, y, d], k) => { const u = ss((t - d) / 0.15) * (1 - ss((t - d - 0.45) / 0.2)), sc = 0.4 + u;
  return u > 0 ? <path key={k} transform={`translate(${x} ${y}) scale(${sc})`} d="M 0 -26 Q 4 -4 26 0 Q 4 4 0 26 Q -4 4 -26 0 Q -4 -4 0 -26 Z" fill="#FFF6D0" stroke="#3a2208" strokeWidth={2} opacity={u} /> : null; })}</g>;
/** the frost staff, crisp, lying across frame (Miko insert: hero sharp, set behind it soft) */
const StaffInsert: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const s = 1 + 0.06 * ss(t / dur), I = "#151230";
  return (
    <g transform={`translate(640 420) scale(${s}) rotate(-8) translate(-640 -420)`}>
      <ellipse cx={640} cy={520} rx={560} ry={36} fill="#000" opacity={0.18} />
      <rect x={150} y={398} width={980} height={44} rx={22} fill={I} />
      <rect x={156} y={404} width={968} height={32} rx={16} fill="#F4EEE0" />
      <rect x={170} y={408} width={940} height={8} rx={4} fill="#FFFFFF" opacity={0.7} />
      <rect x={170} y={426} width={940} height={7} rx={3} fill="#D8CEBC" />
      {[330, 560, 790, 1000].map((x) => <g key={x}><ellipse cx={x} cy={420} rx={26} ry={34} fill={I} /><ellipse cx={x} cy={420} rx={20} ry={28} fill="#FAF6EA" /><path d={`M ${x - 10} 398 Q ${x} 392 ${x + 10} 398`} stroke="#FFFFFF" strokeWidth={4} fill="none" /></g>)}
      <ellipse cx={1135} cy={420} rx={22} ry={26} fill={I} /><ellipse cx={1135} cy={420} rx={16} ry={20} fill="#EAE2D0" />
      {/* frost crystal at the tip */}
      <g transform="translate(150 420)">
        <circle r={110 + 8 * Math.sin(t * 3)} fill="#BEE8FF" opacity={0.16} />
        <path d="M -60 0 L 0 -78 L 44 0 L 0 78 Z" fill="#9AD4F2" stroke={I} strokeWidth={7} strokeLinejoin="round" />
        <path d="M -60 0 L 0 -78 L 0 78 Z" fill="#D8F2FF" />
        <path d="M -30 -10 L 0 -60" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
      </g>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = t * 1.6 + i * 0.9, r = 90 + (i % 3) * 30; return <path key={i} transform={`translate(${150 + Math.cos(a) * r} ${420 + Math.sin(a * 1.2) * r * 0.7}) scale(${0.5 + 0.3 * Math.sin(t * 4 + i)})`} d="M 0 -14 Q 2 -2 14 0 Q 2 2 0 14 Q -2 2 -14 0 Q -2 -2 0 -14 Z" fill="#FFFFFF" />; })}
    </g>
  );
};
/** "He isn't holding a staff / a sword": the thing, crisp on a dark moonlit card, crossed out by a big white X */
const NotInsert: React.FC<{ t: number; kind: "staff" | "sword"; word: string; at: number }> = ({ t, kind, word, at }) => {
  const I = "#151230", x = ss((t - 0.12) / 0.18), s = 1 + 0.04 * ss(t / 0.9);
  return (
    <g>
      <defs><radialGradient id={"zni" + kind} cx="0.5" cy="0.45" r="0.8"><stop offset="0" stopColor="#34446E" /><stop offset="0.6" stopColor="#1A2246" /><stop offset="1" stopColor="#0A0E22" /></radialGradient></defs>
      <rect x={-40} y={-40} width={1360} height={800} fill={`url(#zni${kind})`} />
      <g transform={`translate(640 380) scale(${s}) rotate(-28) translate(-640 -380)`} opacity={0.92}>
        {kind === "staff" ? <g>
          <rect x={250} y={362} width={760} height={36} rx={18} fill={I} /><rect x={256} y={368} width={748} height={24} rx={12} fill="#F4EEE0" />
          {[400, 560, 720, 880].map((xx) => <g key={xx}><ellipse cx={xx} cy={380} rx={22} ry={28} fill={I} /><ellipse cx={xx} cy={380} rx={16} ry={22} fill="#FAF6EA" /></g>)}
          <path d="M 190 380 L 250 318 L 290 380 L 250 442 Z" fill="#9AD4F2" stroke={I} strokeWidth={7} strokeLinejoin="round" />
        </g> : <g>
          <path d="M 330 366 L 960 366 L 1010 380 L 960 394 L 330 394 Z" fill="#D8DEE8" stroke={I} strokeWidth={7} strokeLinejoin="round" /><path d="M 340 380 L 990 380" stroke="#FFFFFF" strokeWidth={4} />
          <rect x={300} y={300} width={34} height={160} rx={12} fill="#C9A24A" stroke={I} strokeWidth={7} />
          <rect x={200} y={364} width={100} height={32} rx={10} fill="#6A3A24" stroke={I} strokeWidth={7} /><circle cx={190} cy={380} r={24} fill="#C9A24A" stroke={I} strokeWidth={7} />
        </g>}
      </g>
      {x > 0 && <g strokeLinecap="round">
        <path d={`M 470 180 L ${470 + 340 * x} ${180 + 400 * x}`} stroke="#151230" strokeWidth={62} /><path d={`M 810 180 L ${810 - 340 * x} ${180 + 400 * x}`} stroke="#151230" strokeWidth={62} />
        <path d={`M 470 180 L ${470 + 340 * x} ${180 + 400 * x}`} stroke="#FFFFFF" strokeWidth={44} /><path d={`M 810 180 L ${810 - 340 * x} ${180 + 400 * x}`} stroke="#FFFFFF" strokeWidth={44} /></g>}
      <Gold text={word} x={640} y={660} t={t} at={at} size={72} strike />
    </g>
  );
};
/** the hound counter: 0 -> 200 */
const Counter = (t: number, at: number) => { const v = Math.round(200 * ss((t - at) / 1.3)); return t < at ? null : <Gold text={String(v)} x={640} y={150} t={t} at={at} size={92} sub="SKELETON HOUNDS" />; };

// ------------------------------------------------------------------ actors
const yC = (x: number, z: number) => cemY(x, z);
const kneelers = (): Actor[] => {
  const out: Actor[] = []; let n = 0;
  for (const z of [1.7, 2.7, 3.8]) for (let x = -4.6; x <= 4.6; x += 1.05) {
    const jx = x + ((n * 37) % 10) / 30 - 0.15, jz = z + ((n * 53) % 10) / 40;
    if (Math.abs(jx) < 0.75) { n++; continue; }
    out.push({ id: `xk${n++}`, cast: "SKEL_KB", at: [jx, yC(jx, jz), jz], turn: 0 });
  }
  for (const [x, z] of [[-2.6, -2.4], [-1.5, -3.1], [-0.4, -3.4], [0.8, -3.3], [1.9, -2.9], [2.9, -2.2], [-3.4, -0.6], [3.5, -0.8], [-2.2, -4.4], [0.2, -4.6], [2.4, -4.3]] as [number, number][])
    out.push({ id: `xf${n++}`, cast: "SKEL_KF", at: [x, yC(x, z), z], turn: -x * 0.12 });
  return out;
};
const AK20: V3 = [0, yC(0, -1) - 0.02, -1];

// ------------------------------------------------------------------ scenes
const FLASH: Scene = {
  id: "z_flash", set: "cemetery", wide: cam([0, 3.2, 12], [0, 1.2, -1], 40), light: [-10, 16, -95],
  actors: [{ id: "akira", cast: "AKIRA20", at: AK20, turn: 0, expr: "flat", gaze: [0, 0.02] }, ...kneelers()],
  beats: [
    { line: 0, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0, 10, 24], [0, 0.4, -8], 46), cam1: cam([0, 5.2, 14.5], [0, 1.0, -2], 40) },
      overlay: (t) => <Odometer t={t} at={0.25} x={640} y={190} size={104} target={1000000} sub="SKELETONS" /> },
    { line: 1, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([-2.8, 1.7, 7.6], [-1.0, 0.9, 0], 36), cam1: cam([1.2, 1.7, 7.5], [0.4, 0.9, 0], 36) } },
    { line: 1, atWord: "kneeling", act: { akira: "shovel" }, kick: 0.08, frame: { kind: "cam", cam: cam([-2.0, 0.6, 6.4], [-2.4, 0.5, 2.6], 36), cam1: cam([-1.7, 0.58, 5.9], [-2.3, 0.5, 2.6], 34) },
      overlay: (t, _c, ctx) => <Gold text="KNEELING" x={980} y={170} t={t} at={rel(ctx, t, 3.3)} size={64} /> },
    { line: 2, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([0, 1.45, 10.5], [0, 1.6, -1], 32), cam1: cam([0, 1.5, 7.6], [0, 1.65, -1], 31) } },
    { line: 2, atWord: "boy.", act: { akira: "shovel" }, kick: 0.07, frame: { kind: "close", a: "akira", side: 0 }, move: "push",
      overlay: (t, _c, ctx) => <Gold text="THE SAME BOY" x={330} y={170} t={t} at={rel(ctx, t, 5.8)} size={58} /> },
    { line: 3, act: { akira: "shovel" }, frame: { kind: "close", a: "akira", side: 0.25 }, move: "push",
    },
    { line: 3, atWord: "staff.", act: { akira: "shovel" }, kick: 0.06, shake: [[7.58, 0.7]], frame: { kind: "cam", cam: cam([0.6, 1.5, 3.4], [0, 1.4, -1], 34) }, overlay: (t, _c, ctx) => <NotInsert t={t} kind="staff" word="STAFF" at={rel(ctx, t, 7.36) + 0.1} /> },
    { line: 4, act: { akira: "shovel" }, frame: { kind: "cam", cam: cam([-1.25, 2.05, 2.2], [0.1, 1.95, -1], 34), cam1: cam([-1.1, 2.0, 1.75], [0.1, 1.95, -1], 33) },
    },
    { line: 4, atWord: "sword.", act: { akira: "shovel" }, kick: 0.06, shake: [[9.36, 0.7]], frame: { kind: "cam", cam: cam([-0.6, 1.5, 3.4], [0, 1.4, -1], 34) }, overlay: (t, _c, ctx) => <NotInsert t={t} kind="sword" word="SWORD" at={rel(ctx, t, 9.14) + 0.1} /> },
    { line: 5, act: { akira: "shovel" }, kick: 0.05, frame: { kind: "cam", cam: cam([0.62, 0.9, 0.75], [0.38, 0.72, -1], 30), cam1: cam([0.28, 1.95, 1.35], [0.1, 2.05, -1], 34) },
      overlay: (t, _c, ctx) => <Gold text="A SHOVEL" x={960} y={600} t={t} at={rel(ctx, t, 10.44) - 0.05} size={66} /> },
    { line: 5, atWord: "with", act: { akira: "shovel" }, kick: 0.07, shake: [[11.46, 0.45]], frame: { kind: "cam", cam: cam([0.7, 0.75, 1.4], [0.3, 0.75, -1], 32), cam1: cam([0.65, 0.75, 1.0], [0.3, 0.75, -1], 32) }, blur: 9, overlay: ShovelECU },
  ],
};
const GARDEN: Scene = {
  id: "z_garden", set: "marrow", wide: cam([0.7, 1.35, 5.1], [-0.45, 0.62, 2.45], 38),
  actors: [{ id: "akira10", cast: "AKIRA10", at: [-0.55, 0, 2.35], turn: 0.15, expr: "worried" }, { id: "xmouse", cast: "MOUSE", at: [-0.42, 0, 2.95], turn: 0 }],
  beats: [
    { line: 6, act: { akira10: "strain" }, frame: { kind: "wide" }, move: "push", label: "10 YEARS AGO" },
    { line: 6, atWord: "boy", act: { akira10: "strain" }, kick: 0.05, expr: { akira10: "worried" }, frame: { kind: "close", a: "akira10", side: 0.25 }, move: "push" },
    { line: 6, atWord: "raise", act: { akira10: "strain" }, kick: 0.06, hide: ["akira10"], frame: { kind: "cam", cam: cam([-0.3, 0.72, 3.72], [-0.42, 0.04, 2.95], 34), cam1: cam([-0.32, 0.66, 3.58], [-0.42, 0.04, 2.95], 33) },
      overlay: (t, _c, ctx) => <Gold text="0" x={1060} y={200} t={t} at={rel(ctx, t, 14.88)} size={110} sub="MICE RAISED" /> },
    { line: 7, act: { akira10: "look_down" }, expr: { akira10: "sad" }, frame: { kind: "close", a: "akira10", side: 0 }, move: "push" },
  ],
};
const TOWN_FOLK = [{ n: 9, area: [-3.0, 3.0, -9, 4] as [number, number, number, number], kind: "zero", face: [0, -6] as [number, number], seed: 7 }];
const HOLLOW: Scene = {
  id: "z_hollow", set: "town", wide: cam([0, 1.7, 12], [0, 2.0, -6], 44), extras: TOWN_FOLK,
  actors: [{ id: "sk1", cast: "SKEL_CARRY", at: [-1.6, 0, 6], walk: [[-1.6, 0, 6], [-1.6, 0, -2], 17.0, 26.0] }, { id: "sk2", cast: "SKEL_WALK", at: [1.4, 0, -1], walk: [[1.4, 0, -1], [1.4, 0, 6], 17.0, 25.0] }],
  beats: [
    { line: 8, act: { sk1: "nod" }, frame: { kind: "cam", cam: cam([0, 1.0, 20.5], [0, 1.6, 8], 44), cam1: cam([0, 30, 44], [0, 2, -22], 50) },
      overlay: (t, _c, ctx) => <StoneTitle t={t} at={rel(ctx, t, 18.12) - 0.35} text="HOLLOWMERE" x={640} y={260} size={110} /> },
    { line: 8, atWord: "town", act: { sk1: "nod" }, frame: { kind: "cam", cam: cam([-52, 30, 8], [-4, 2, -30], 46), cam1: cam([-44, 29, 16], [0, 2, -28], 46) },
      overlay: (t, _c, ctx) => <Gold text="a whole town..." x={640} y={170} t={t} at={rel(ctx, t, 18.96)} size={54} white /> },
    { line: 8, atWord: "graveyard", act: { sk1: "nod" }, kick: 0.06, frame: { kind: "cam", cam: cam([3.6, 1.15, 19.2], [-0.4, 2.4, 2], 42), cam1: cam([3.0, 1.1, 18.6], [-0.4, 2.5, 2], 41) },
      overlay: (t, _c, ctx) => <Gold text="...built on its own graveyard" x={640} y={170} t={t} at={rel(ctx, t, 20.64)} size={52} white /> },
  ],
};
const STREET: Scene = {
  id: "z_street", set: "town", wide: cam([2.9, 1.6, 4.5], [-4, 1.5, 4.5], 40), extras: [{ n: 3, area: [-3.3, -2.6, -9, -4], kind: "zero", face: [0, 0], seed: 11 }],
  actors: [
    { id: "carrier", cast: "SKEL_CARRY", at: [-1.4, 0, 6.6], walk: [[-1.4, 0, 6.6], [-1.4, 0, -0.6], 21.2, 25.2], turn: 0.5 },
    { id: "sweeper", cast: "SKEL_SWEEP", at: [-2.0, 0, -2.4], turn: 0.4 },
    { id: "sweep2", cast: "SKEL_SWEEP", at: [2.2, 0, -7.6], turn: -0.4 },
    { id: "carry2", cast: "SKEL_CARRY", at: [1.6, 0, -11], walk: [[1.6, 0, -11], [1.6, 0, -4.5], 21.0, 26.0], turn: 0 },
    { id: "baker", cast: "SKEL_BAKER", at: [-2.75, 0, 1.6], turn: 0.25 },
    { id: "nell", cast: "NELL", at: [-3.25, 0, -0.55], turn: 0.45, expr: "happy" },
  ],
  beats: [
    { line: 9, act: { carrier: "nod" }, frame: { kind: "cam", cam: cam([1.2, 6.6, 11.5], [-1.2, 0.8, -1], 46), cam1: cam([1.0, 6.0, 10.0], [-1.2, 0.8, -1.5], 45) } },
    { line: 9, atWord: "jobs", act: { carrier: "nod" }, kick: 0.05, frame: { kind: "cam", cam: cam([2.6, 1.5, 4.8], [-3, 1.3, 4.0], 40), cam1: cam([2.6, 1.5, 3.7], [-3, 1.3, 2.9], 40) },
      overlay: (t, _c, ctx) => <Gold text="THE DEAD HAVE JOBS" x={640} y={150} t={t} at={rel(ctx, t, 22.7) - 0.05} size={58} /> },
    { line: 10, act: { sweeper: "nod" }, frame: { kind: "cam", cam: cam([2.9, 1.5, 1.4], [-4, 1.2, 1.0], 40), cam1: cam([2.9, 1.5, -1.0], [-4, 1.2, -1.4], 40) },
    },
    { line: 10, atWord: "sweep", act: { sweeper: "nod" }, kick: 0.07, frame: { kind: "cam", cam: cam([-0.7, 0.55, -0.9], [-2.0, 0.35, -2.5], 36), cam1: cam([-0.8, 0.5, -1.2], [-2.0, 0.35, -2.5], 35) },
      overlay: (t, _c, ctx) => <Gold text="SWEEP" x={1000} y={170} t={t} at={rel(ctx, t, 24.18)} size={70} /> },
    { line: 11, act: { baker: "nod" }, kick: 0.06, hide: ["nell", "carrier"], frame: { kind: "cam", cam: cam([-0.7, 1.3, 2.9], [-2.75, 1.0, 1.6], 30), cam1: cam([-0.85, 1.28, 2.7], [-2.75, 1.0, 1.6], 29) },
      overlay: (t, _c, ctx) => <Gold text="KNEAD" x={1000} y={170} t={t} at={rel(ctx, t, 26.26)} size={70} /> },
    { line: 11, atWord: "Nell's", act: { baker: "nod", nell: { do: "wave", at: 0.1 } }, frame: { kind: "cam", cam: cam([1.9, 1.55, 3.9], [-3.6, 1.45, 0.7], 36), cam1: cam([1.75, 1.55, 3.75], [-3.6, 1.45, 0.7], 35) },
      overlay: (t, _c, ctx) => <Gold text="NELL'S BAKERY" x={1000} y={170} t={t} at={rel(ctx, t, 27.08)} size={56} /> },
  ],
};
const OXZ0 = 4.5, OXZ1 = -6.5;
const OXRIDE: Scene = {
  id: "z_ox", set: "town", wide: cam([3.6, 1.5, 0], [-1.2, 1.1, 0], 42), extras: [{ n: 4, area: [1.8, 3.0, -8, 6], kind: "zero", face: [-1, 0], seed: 21 }],
  actors: [
    { id: "ox", cast: "OXCART", at: [-1.3, 0, OXZ0], turn: 0.5, walk: [[-1.3, 0, OXZ0], [-1.3, 0, OXZ1], 27.7, 32.0] },
    { id: "mayor", cast: "MAYOR", at: [-1.36, 0.82, OXZ0 + OX_SEAT], turn: 0.4, expr: "flat", walk: [[-1.36, 0.82, OXZ0 + OX_SEAT], [-1.36, 0.82, OXZ1 + OX_SEAT], 27.7, 32.0] },
  ],
  beats: [
    { line: 12, act: { mayor: "sit", ox: "nod" }, kick: 0.06, frame: { kind: "cam", cam: cam([0.4, 0.45, -1.6], [-1.3, 0.85, 3.2], 40), cam1: cam([0.3, 0.42, -2.4], [-1.3, 0.85, 1.8], 40) },
      overlay: (t, _c, ctx) => <Gold text="A SKELETON OX" x={980} y={170} t={t} at={rel(ctx, t, 28.62)} size={58} /> },
    { line: 12, atWord: "pulls", act: { mayor: "sit", ox: "nod" }, frame: { kind: "cam", cam: cam([3.8, 1.45, 3.4], [-1.3, 1.1, 2.4], 40), cam1: cam([3.8, 1.45, 0.4], [-1.3, 1.1, -0.6], 40) },
      overlay: (t, _c, ctx) => <Gold text="THE MAYOR'S CART" x={640} y={150} t={t} at={rel(ctx, t, 29.68) - 0.1} size={56} /> },
  ],
};
const SQUARE: Scene = {
  id: "z_square", set: "town", setProps: { clockAt: [11.93, 12.0, 30.4, 33.5] }, wide: cam([2.6, 2.0, -11.8], [-1.2, 5.6, -24.5], 52),
  extras: [{ n: 4, area: [-4.4, -2.6, -21, -15], kind: "zero", face: [-1, -21], seed: 31 }, { n: 4, area: [3.4, 7.5, -20, -15], kind: "zero", face: [-1, -21], seed: 33 }],
  actors: [
    { id: "ox", cast: "OXCART", at: [-5.0, 0, -21.2], turn: 0.5, walk: [[-5.0, 0, -21.2], [0.2, 0, -21.2], 30.2, 32.6] },
    { id: "mayor", cast: "MAYOR", at: [-5.0 - OX_SEAT, 0.82, -21.26], turn: 0.4, expr: "flat", walk: [[-5.0 - OX_SEAT, 0.82, -21.26], [0.2 - OX_SEAT, 0.82, -21.26], 30.2, 32.6] },
  ],
  beats: [
    { line: 13, act: { mayor: "sit", ox: "nod" }, frame: { kind: "cam", cam: cam([1.8, 1.6, -14.2], [-1.4, 3.3, -23], 54), cam1: cam([1.6, 1.6, -14.8], [-1.4, 3.4, -23], 53) },
      overlay: (t, _c, ctx) => <Gold text="40 YEARS" x={1000} y={170} t={t} at={rel(ctx, t, 31.0)} size={78} /> },
    { line: 13, atWord: "never", act: { mayor: { do: "nod", at: 1.0 } }, kick: 0.06, shake: [[33.5, 0.35]], frame: { kind: "cam", cam: cam([0.6, 11.4, -18.4], [0, 11.6, -24.6], 28), cam1: cam([0.4, 11.5, -19.4], [0, 11.6, -24.6], 26) },
      overlay: (t, _c, ctx) => <Gold text="NEVER LATE" x={1030} y={600} t={t} at={rel(ctx, t, 33.5)} size={66} /> },
  ],
};
const QUEUE_KIDS: Actor[] = [
  { id: "qa", cast: "AKIRA10", at: [0.2, 0, -19.2], turn: -0.1, expr: "worried" },
  { id: "q1", cast: "TOBIN10", at: [0.25, 0, -18.3], turn: -0.15, expr: "neutral" },
  { id: "q2", cast: "KID0", at: [0.15, 0, -20.1], turn: -0.1 }, { id: "q3", cast: "KID1", at: [0.3, 0, -21.0], turn: -0.1 },
  { id: "q4", cast: "LYRA10", at: [0.2, 0, -17.4], turn: -0.1 }, { id: "q5", cast: "KID2", at: [0.25, 0, -21.9], turn: 0 },
  { id: "q6", cast: "KID3", at: [0.3, 0, -22.8], turn: -0.1 }, { id: "q7", cast: "KID4", at: [0.2, 0, -23.6], turn: -0.1 },
];
const HALLFRONT: Scene = {
  id: "z_hallfront", set: "town", setProps: { doors: [37.1, 0.75], clock: 12.02 }, wide: cam([3.0, 4.6, -13.2], [0, 1.0, -20], 44),
  extras: [{ n: 8, area: [-4.4, -1.6, -23, -16.5], kind: "zero", face: [0.3, -19], seed: 41 }, { n: 1, area: [-2.95, -2.95, -24.3, -24.3], kind: "zguard", face: [0, -10], seed: 45 }, { n: 1, area: [2.95, 2.95, -24.3, -24.3], kind: "zguard", face: [0, -10], seed: 46 }, { n: 6, area: [1.6, 5, -23, -16.5], kind: "zero", face: [0.3, -19], seed: 43 }],
  actors: QUEUE_KIDS,
  beats: [
    { line: 14, act: { qa: "clasp", q1: "hips" }, frame: { kind: "cam", cam: cam([3.1, 4.8, -13.0], [0, 1.0, -19.8], 44), cam1: cam([2.7, 4.3, -13.8], [0, 1.1, -19.8], 42) },
      overlay: (t, _c, ctx) => <Gold text="ONE DAY" x={1040} y={160} t={t} at={rel(ctx, t, 35.06)} size={72} sub="TO PROVE YOU BELONG" /> },
    { line: 15, act: { qa: "look_down" }, hide: ["qa", "q1", "q2", "q3", "q4", "q5", "q6", "q7"], frame: { kind: "cam", cam: cam([1.4, 0.75, -20.6], [0, 2.6, -25], 44), cam1: cam([1.2, 0.7, -21.0], [0, 2.7, -25], 42) },
      overlay: (t, _c, ctx) => <Gold text="THE BONE RITE" x={640} y={170} t={t} at={rel(ctx, t, 37.46) - 0.05} size={92} /> },
  ],
};
// ---- inside the hall
// nobody stands on the arena floor but the children taking the Rite (+ Garrick); the spectators sit on the tiers (instanced, in the set)
const HALL_CROWD: { n: number; area: [number, number, number, number]; kind: string; face?: [number, number]; seed?: number; y?: number }[] = [];
const HR = (i: number) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const HOUNDS: Actor[] = Array.from({ length: 30 }, (_, k) => { let x = (HR(k * 3) - 0.5) * 6.4, z = 2.4 + HR(k * 7 + 1) * 3.8;
    if (z > 4.4 && z < 5.6 && Math.abs(Math.abs(x) - 2.0) < 1.0) z = z < 5 ? 4.2 : 6.0;   // keep clear of the kids' row
    return { id: `xh${k}`, cast: houndRise(54.0 + (k / 30) * 2.6 + HR(k) * 0.2), at: [x, 0, z] as V3, turn: HR(k * 5) < 0.5 ? 0.5 : -0.5 }; });
const KIDS_ROW: Actor[] = [
  { id: "akira10", cast: "AKIRA10", at: [1.25, 0, 5.0], turn: -0.15, expr: "worried" },
  { id: "tobin", cast: "TOBIN10", at: [1.95, 0, 5.15], turn: -0.2 }, { id: "lyra", cast: "LYRA10", at: [2.6, 0, 5.05], turn: -0.25, expr: "flat" },
  { id: "pell", cast: "PELL10", at: [-1.55, 0, 5.05], turn: 0.2, expr: "grin" }, { id: "dace", cast: "DACE10", at: [-2.15, 0, 5.2], turn: 0.25, expr: "grin" },
  { id: "sable", cast: "SABLE10", at: [-2.75, 0, 5.1], turn: 0.25, expr: "smug" },
  // Bertram Vane watches from the council box over the north gate (platform top y 3.725)
  { id: "bertram", cast: "BERTRAM", at: [0.55, 3.725, -4.85], turn: 0, expr: "smug" },
];
const HOUND_IDS = HOUNDS.map((h) => h.id);
const CROWD_IDS: string[] = [];
const GARRICK_START: V3 = [-0.85, 0, 5.0], GARRICK_ALTAR: V3 = [0, 0, 2.95];
const HALL: Scene = {
  id: "z_hall", set: "bonehall", setProps: { crack: [52.3, 1.1], count: [54.0, 55.3], staffOff: [41.0, 43.7] }, wide: cam([0, 4.2, 10.8], [0, 1.4, 2], 46), extras: HALL_CROWD,
  actors: [{ id: "garrick", cast: "GARRICK10", at: GARRICK_START, turn: 0.1, expr: "smug" }, ...KIDS_ROW, ...HOUNDS],
  beats: [
    { line: 16, act: { garrick: "hips" }, hide: HOUND_IDS, frame: { kind: "cam", cam: cam([-3.2, 1.5, 6.4], [6, 4.8, 5.5], 46), cam1: cam([-3.2, 1.5, 6.0], [5.2, 4.8, 0.5], 46) },
      overlay: (t, _c, ctx) => <Gold text="300" x={640} y={180} t={t} at={rel(ctx, t, 38.26)} size={110} sub="PEOPLE" /> },
    { line: 16, atWord: "one", act: { garrick: "hips" }, hide: HOUND_IDS, frame: { kind: "cam", cam: cam([0, 19, 22], [0, 0, 2.5], 50), cam1: cam([0, 10.5, 17.5], [0, 0.8, 2.5], 48) },
      overlay: (t, _c, ctx) => <Gold text="ONE STONE ARENA" x={640} y={160} t={t} at={rel(ctx, t, 40.2) - 0.05} size={62} /> },
    { line: 17, act: { garrick: "hips" }, hide: [...HOUND_IDS, ...CROWD_IDS], frame: { kind: "cam", cam: cam([0.6, 1.9, 4.2], [0, 1.4, 0.8], 40), cam1: cam([0.45, 1.85, 3.8], [0, 1.4, 0.8], 38) }, blur: 6,
      overlay: (t, _c, ctx) => <><StaffInsert t={t} dur={ctx.dur} /><Gold text="ONE STAFF" x={330} y={170} t={t} at={rel(ctx, t, 41.64) - 0.05} size={64} /><Gold text="ONE SWING" x={950} y={170} t={t} at={rel(ctx, t, 42.88) - 0.05} size={64} /></> },
    { line: 18, act: { akira10: "clasp" }, hide: HOUND_IDS, frame: { kind: "close", a: "akira10", side: -0.2 }, move: "push", label: "AGE 10" },
  ],
};
const GARDEN4: Scene = {
  id: "z_garden4", set: "marrow", wide: cam([1.2, 1.1, 5.0], [0.3, 0.65, 2.6], 36),
  actors: [{ id: "akira4", cast: "AKIRA4", at: [0.4, 0, 2.6], turn: 0.3, expr: "grin" }],
  beats: [{ line: 19, act: { akira4: "swing4" }, frame: { kind: "wide" }, move: "push", label: "AGE 4",
    overlay: (t, _c, ctx) => <Gold text="EVERY DAY" x={300} y={170} t={t} at={rel(ctx, t, 45.68)} size={60} sub="SINCE YOU WERE 4" /> }],
};
const KID_IDS = ["akira10", "tobin", "lyra", "pell", "dace", "sable"];
// Garrick's Rite: only the boy taking the test is on the floor (the other children are not in this scene). The camera never rests:
// low side tracks, a top-down crane over the crack, a ground-level shot across it, an orbit as the hounds rise, a crane-up, a hero push-in.
const HALL2: Scene = {
  ...HALL, id: "z_hall2", actors: HALL.actors.filter((a) => !KID_IDS.includes(a.id)).map((a) => ({ ...a })), setProps: { ...HALL.setProps, staffOff: [51.0, 99] },   // Garrick takes the staff off the altar when he swings
  beats: [
    { line: 20, act: { garrick: { do: "walk", to: GARRICK_ALTAR, walk: 1.5 } }, hide: ["bertram", ...HOUND_IDS], frame: { kind: "cam", cam: cam([-2.6, 0.6, 6.6], [-0.3, 1.2, 3.6], 40), cam1: cam([-1.2, 0.9, 5.2], [0, 1.2, 2.9], 38) },
      overlay: (t, _c, ctx) => <Gold text="GARRICK VANE" x={960} y={170} t={t} at={rel(ctx, t, 46.84)} size={64} /> },
    { line: 21, act: { bertram: "proud", garrick: "hips" }, expr: { bertram: "smug" }, hide: HOUND_IDS, kick: 0.04, frame: { kind: "cam", cam: cam([-0.9, 5.3, 0.6], [0.45, 4.55, -4.85], 34), cam1: cam([-0.75, 5.25, 0.2], [0.45, 4.6, -4.85], 32) },
      overlay: (t, _c, ctx) => <Gold text="THE COUNCILOR'S SON" x={760} y={150} t={t} at={rel(ctx, t, 49.1)} size={52} /> },
    { line: 22, act: { garrick: "hips" }, hide: HOUND_IDS, kick: 0.05, frame: { kind: "cam", cam: cam([0.3, 0.2, 4.05], [0, 0.14, 2.95], 30), cam1: cam([0.26, 0.2, 3.85], [0, 0.14, 2.95], 29) },
      overlay: (t, _c, ctx) => <><BootShineG t={t} /><Gold text="NEW BOOTS" x={980} y={170} t={t} at={rel(ctx, t, 50.34)} size={62} /></> },
    { line: 23, act: { garrick: "swing" }, hide: HOUND_IDS, kick: 0.05, shake: [[51.6, 0.6]], frame: { kind: "cam", cam: cam([1.8, 0.4, 4.6], [0, 1.1, 2.9], 38), cam1: cam([1.4, 0.7, 4.2], [0, 1.1, 2.9], 36) } },
    { line: 23, atWord: "floor", kick: 0.07, shake: [[52.3, 1.0], [52.75, 0.6]], act: { garrick: "staffhold" }, expr: { garrick: "smug" }, hide: HOUND_IDS,
      frame: { kind: "cam", cam: cam([0.2, 7.5, 5.2], [0, 0, 2.9], 46), cam1: cam([0.1, 5.2, 4.6], [0, 0, 2.8], 44) } },
    { line: 23, atWord: "open", kick: 0.05, shake: [[53.12, 0.8]], act: { garrick: "staffhold" }, expr: { garrick: "smug" }, hide: HOUND_IDS,
      frame: { kind: "cam", cam: cam([2.4, 0.25, 5.0], [0, 0.5, 2.6], 40), cam1: cam([1.8, 0.25, 4.6], [0, 0.6, 2.6], 38) } },
    { line: 24, act: { garrick: "staffhold" }, shake: [[54.1, 0.5], [54.9, 0.4]], expr: { garrick: "smug" }, frame: { kind: "cam", cam: cam([-5.0, 2.0, 7.6], [0, 0.5, 3.8], 46), cam1: cam([5.0, 2.0, 7.6], [0, 0.5, 3.8], 46) },
      overlay: (t, _c, ctx) => Counter(t, rel(ctx, t, 54.0)) },
    { line: 24, atWord: "hounds", act: { garrick: "staffhold" }, expr: { garrick: "smug" }, kick: 0.06, shake: [[55.3, 0.5]],
      frame: { kind: "cam", cam: cam([1.9, 0.35, 4.6], [0.9, 0.45, 3.1], 36), cam1: cam([1.7, 0.38, 4.3], [0.9, 0.45, 3.1], 35) } },
    { line: 24, atWord: "climb", act: { garrick: "staffhold" }, expr: { garrick: "smug" }, shake: [[55.8, 0.4]],
      frame: { kind: "cam", cam: cam([0, 0.5, 9.0], [0, 0.8, 3.6], 44), cam1: cam([0, 7.8, 10.5], [0, 0, 3.4], 50) } },
    { line: 24, atWord: "stone", act: { garrick: "staffhold" }, expr: { garrick: "smug" }, kick: 0.05, shake: [[56.62, 0.5]],
      frame: { kind: "cam", cam: cam([0.4, 0.45, 6.4], [0, 1.3, 2.9], 40), cam1: cam([0.3, 0.6, 5.0], [0, 1.3, 2.9], 36) } },
  ],
};
const BootShineG: React.FC<{ t: number }> = ({ t }) => BootShine(t);
void (null as unknown as Beat);

// ZERO keeps its sets crisp: no blur on wide shots, only a soft background blur on close shots (the hero stays sharp)
export const ZERO_SCENES: Scene[] = [FLASH, GARDEN, HOLLOW, STREET, OXRIDE, SQUARE, HALLFRONT, HALL, GARDEN4, HALL2].map((sc) => ({ ...sc, soft: sc.soft ?? [0, 0] }));   // no depth of field here: clean sharp plates (DOF + detail pass comes later in antigravity)
