import React from "react";
import { Scene, Beat, Frame, Actor, OverlayCtx, CAST, project, INK } from "./engine";
import { SetCam } from "./sets";
import { MikoHead, Beard, Mitten } from "./chars";
import { Baby, RomanHair, HairKind } from "./roman";
import { TudorFigure } from "./tudorchars";
import { bedScene, QUILTS } from "./km_act1";
import { S, W, ins, tag, horseAt, BLACK, GARDEN, HARBOR, STUDY, PARK, HEVER, ROOM } from "./km_more";
import { horseHead } from "./km_more2";
import { Hen } from "./hens";
import { MapInsert, DocInsert, LadderInsert, CandleInsert, TriangleInsert, Gulls, Deer } from "./km_fx";

/**
 * The Creative Director's shot plan (km_research/shot_plan.json, 374 shots), implemented.
 *  - PLAN: one row per planned shot -> [plan #, script line, cut (spoken word | fraction of the line), scene id, source beat, overrides].
 *    A row re-uses a beat of an existing scene (its actors, acts, overlay, camera) and re-times / re-frames it, or a beat of a
 *    new scene below (ids "p_*").  buildPlan() turns the rows into the final scene list: scenes / beats the plan does not use
 *    are gone (nothing stale), and every on-screen word / label comes from the plan.
 *  - Cut times follow the spoken words; where two planned cuts were closer than the engine's 2.0 s minimum shot, the cut was
 *    nudged (median 0.04 s, max 0.43 s) so every planned shot survives instead of being merged away.
 */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const backOut = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t <= 0 ? 0 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const FONT = "MikoNum, Poppins, sans-serif";
type V3 = [number, number, number];
type Ov = (t: number, cam: SetCam, ctx: OverlayCtx) => React.ReactNode;
const WIDE: Frame = { kind: "wide" };

// ================================================================================================ extra cast
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const NOSE_UNUSED = <path d="M 0.02 -0.06 C 0.36 -0.02 0.78 0.12 0.86 0.24 C 0.7 0.33 0.32 0.31 0.04 0.26 Z" fill="#FFE8DC" stroke={INK} strokeWidth={0.05} strokeLinejoin="round" />;
Object.assign(CAST, {
  ENVOY: { h: 1.74, fig: { outfit: "doublet", build: 1.0, color: ["#2A4A8A", "#1E3A72"], accent: "#E8C860", legs: "#E8DCCC", hair: "feathercap", hairColor: "#3a2418", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "box", under: <Beard color="#3a2418" seed={51} />, light: SKIN } } },
  LADY_D: { h: 1.56, fig: { outfit: "gown", build: 0.95, color: ["#4A6A4A", "#3C5A3C"], accent: "#E8C878", under: "#F2E6D0", hair: "frenchhood", hairColor: "#6a4a2a", head: { eyes: "half", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  LADY_E: { h: 1.58, fig: { outfit: "gown", build: 1.0, color: ["#8A4A6A", "#743C5A"], accent: "#E8DCCC", under: "#F2E6D0", hair: "gable", hairColor: "#3a2a20", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  TOWN_KID: { h: 1.0, fig: { outfit: "doublet", build: 0.85, color: ["#7A6A4A", "#62553a"], accent: "#B89060", legs: "#4A4A3A", hair: "short", hairColor: "#6a4a2a", head: { eyes: "happy", brows: "raised", mouth: "smile", curl: false, shape: "round", light: SKIN } } },
  MUSICIAN: { h: 1.7, fig: { outfit: "robe", build: 1.05, color: ["#3A5A3A", "#2E4A2E"], accent: "#D8AC3C", legs: "#2a2a34", hair: "feathercap", hairColor: "#5a3a2a", head: { eyes: "happy", brows: "raised", mouth: "smile", curl: false, shape: "egg", under: <Beard color="#5a3a2a" seed={53} />, light: SKIN } } },
  GRANDPA_BOLEYN: { h: 1.7, fig: { outfit: "doublet", build: 1.2, color: ["#2E3A30", "#243028"], accent: "#C9A24A", legs: "#2a2a34", hair: "flatcap", hairColor: "#C8C4BC", head: { eyes: "happy", brows: "flat", mouth: "smile", curl: false, shape: "box", under: <Beard color="#D8D4CC" seed={7} />, light: SKIN } } },
  FRANCIS_NOSE: CAST.FRANCIS,   // user: no stuck-on nose prop, ever - Francis looks like himself
  CATHERINE_CHILD: { h: 0.95, fig: { outfit: "gown", build: 0.85, color: ["#C8506A", "#A83E58"], accent: "#E8DCCC", under: "#F2D8C8", hair: "girl", hairColor: "#9A4E2A", head: { eyes: "open", brows: "sad", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  KID_A: { h: 0.92, fig: { outfit: "gown", build: 0.85, color: ["#9A6A3A", "#7E5630"], accent: "#E8DCCC", under: "#F2E6D0", hair: "girl", hairColor: "#6a3a1e", head: { eyes: "happy", brows: "raised", mouth: "grin", curl: false, shape: "egg", light: LADY } } },
  KID_B: { h: 0.86, fig: { outfit: "doublet", build: 0.85, color: ["#7A5232", "#62422A"], accent: "#B89060", legs: "#4A4A3A", hair: "short", hairColor: "#4A3020", head: { eyes: "happy", brows: "raised", mouth: "laugh", curl: false, shape: "round", light: SKIN } } },
  MARY_PREG: { ...CAST.MARY_WIDOW, fig: { ...CAST.MARY_WIDOW.fig, build: 1.05, preg: 1.4 } },
});

// ================================================================================================ small drawing helpers
const Head2: React.FC<{ x: number; y: number; r: number; cast: string; expr?: Record<string, unknown>; turn?: number }> = ({ x, y, r, cast, expr, turn = 0 }) => {
  const C = CAST[cast]; if (!C) return null;
  return <g transform={`translate(${x} ${y})`}><MikoHead cx={0} cy={0} r={r} {...C.fig.head} {...(expr ?? {})} turn={turn} hair={C.fig.hair && C.fig.hair !== "none" ? <RomanHair kind={C.fig.hair as HairKind} color={C.fig.hairColor} /> : undefined} /></g>;
};
const Bg: React.FC<{ a: string; b: string; id: string }> = ({ a, b, id }) => <g><defs><radialGradient id={id} cx="0.5" cy="0.45" r="0.8"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient></defs><rect x={-40} y={-40} width={1360} height={800} fill={`url(#${id})`} /></g>;
const Txt: React.FC<{ x: number; y: number; s: string; size: number; a?: number; fill?: string; anchor?: "start" | "middle" | "end" }> = ({ x, y, s, size, a = 1, fill = "#FFFEFC", anchor = "middle" }) =>
  a > 0 ? <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={700} fontSize={size} fill={fill} opacity={a} stroke="#1a1014" strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">{s}</text> : null;
const quad = (pts: { x: number; y: number }[]) => "M " + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ") + " Z";
/** a world-space rectangle (vertical, facing +z) projected to the screen */
const wallRect = (cam: SetCam, x0: number, x1: number, y0: number, y1: number, z: number) => [project(cam, [x0, y1, z]), project(cam, [x1, y1, z]), project(cam, [x1, y0, z]), project(cam, [x0, y0, z])];

/** price / name tags BESIDE a person (shoulder level), never over a head */
const tagsBeside = (items: [string, string][], delays: number[]): Ov => (t, _c, ctx) => <g>{items.map(([id, s], k) => {
  const h = ctx.head(id); if (!h) return null;
  const w = Math.max(46, s.length * 9.5 + 14), right = h.x + h.r * 1.3 + 2 * w + 12 < 1260;
  return <g key={id}>{tag(right ? h.x + h.r * 1.3 + w : h.x - h.r * 1.3 - w - 12, h.y + h.r * 2.6, s, ss((t - delays[k]) / 0.2))}</g>;
})}</g>;

/** the name painted on the stern castle of the warship in the harbour set */
const shipName = (cam: SetCam) => {
  const q = wallRect(cam, -4.85, -2.15, 1.62, 2.38, -3.47); if (q.some((p) => p.z < 0.3)) return null;
  const cx = (q[0].x + q[1].x) / 2, cy = (q[0].y + q[3].y) / 2, w = q[1].x - q[0].x, h = q[3].y - q[0].y;
  return <g><path d={quad(q)} fill="#F2E6C8" stroke={INK} strokeWidth={Math.max(2, h * 0.06)} strokeLinejoin="round" />
    <text x={cx} y={cy + h * 0.2} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={h * 0.55} textLength={w * 0.86} lengthAdjust="spacingAndGlyphs" fill="#7A1E2A">MARY BOLEYN</text></g>;
};

// ================================================================================================ full-frame inserts
/** a merchant's balance: baby Mary vs gold (L8 "an investment"), or bread + William vs a crown (L175) */
const ScaleInsert: React.FC<{ t: number; kind: "baby" | "bread" }> = ({ t, kind }) => {
  const th = kind === "baby" ? Math.sin(t * 2.6) * 5 * Math.exp(-t * 0.7) : -16 * ss((t - 0.35) / 0.9) + Math.sin(t * 3) * 1.2 * ss(t);
  const a = (th * Math.PI) / 180, Lb = 300, P = [640, 262];
  const end = (sd: number) => [P[0] + sd * Lb * Math.cos(a), P[1] + sd * Lb * Math.sin(a)];
  const pan = (sd: number, content: React.ReactNode, label: string) => { const [ex, ey] = end(sd), py = ey + 170;
    return <g><path d={`M ${ex} ${ey} L ${ex - 95} ${py} M ${ex} ${ey} L ${ex + 95} ${py}`} stroke="#8a7a5a" strokeWidth={4} />
      <g transform={`translate(${ex} ${py})`}>{content}</g>
      <path d={`M ${ex - 120} ${py} Q ${ex} ${py + 50} ${ex + 120} ${py} Z`} fill="#D8AC3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <text x={ex} y={py + 92} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#FFFEFC" stroke="#1a1014" strokeWidth={6} paintOrder="stroke">{label}</text></g>; };
  const coins = <g>{Array.from({ length: 9 }, (_, k) => { const row = k < 4 ? 0 : k < 7 ? 1 : 2, i = k < 4 ? k : k < 7 ? k - 4 : k - 7, n = [4, 3, 2][row];
    return <ellipse key={k} cx={(i - (n - 1) / 2) * 44} cy={-8 - row * 16} rx={22} ry={9} fill="#E8C04A" stroke={INK} strokeWidth={3} />; })}</g>;
  const left = kind === "baby"
    ? <g><path d="M -70 -6 Q -76 -52 -60 -58 L 60 -58 Q 76 -52 70 -6 Z" fill="#a8743e" stroke={INK} strokeWidth={5} /><Baby x={0} y={-104} r={30} eyes={t > 1.2 ? "open" : "closed"} /></g>
    : <g><path d="M -96 -6 Q -100 -46 -60 -50 Q -20 -56 -14 -6 Z" fill="#C8904A" stroke={INK} strokeWidth={5} /><path d="M -80 -30 q 10 -8 20 0 M -60 -36 q 10 -8 20 0" stroke="#8a5a2a" strokeWidth={4} fill="none" /><Head2 x={48} y={-58} r={44} cast="STAFFORD" expr={{ eyes: "happy", mouth: "smile" }} /></g>;
  const right = kind === "baby" ? coins
    : <g><path d="M -54 -6 L -54 -58 L -27 -32 L 0 -70 L 27 -32 L 54 -58 L 54 -6 Z" fill="#D8AC3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" />{[-27, 0, 27].map((x) => <circle key={x} cx={x} cy={-20} r={7} fill="#B21E2E" />)}</g>;
  return (
    <g>
      <Bg a={kind === "baby" ? "#6a4a32" : "#4a3a5a"} b="#140c0c" id={`scaleBg${kind}`} />
      <path d={`M 640 262 L 640 640 M 540 640 L 740 640`} stroke={INK} strokeWidth={22} strokeLinecap="round" /><path d={`M 640 262 L 640 640 M 540 640 L 740 640`} stroke="#8a5a32" strokeWidth={12} strokeLinecap="round" />
      <g transform={`rotate(${th} 640 262)`}><rect x={640 - Lb - 10} y={252} width={2 * Lb + 20} height={20} rx={10} fill="#8a5a32" stroke={INK} strokeWidth={5} /></g>
      <circle cx={640} cy={262} r={16} fill="#D8AC3C" stroke={INK} strokeWidth={5} />
      {pan(-1, left, kind === "baby" ? "MARY" : "BREAD + WILLIAM")}
      {pan(1, right, kind === "baby" ? "GOLD" : "A CROWN")}
    </g>
  );
};
/** the Green Castle pageant poster: title only (the roles are spoken next) */
const Playbill: React.FC<{ t: number }> = ({ t }) => {
  const a = backOut(t / 0.35);
  return (
    <g>
      <Bg a="#2e4a36" b="#0c140e" id="pbBg" />
      <g transform={`translate(640 384) rotate(-2) scale(${0.85 + 0.15 * a})`} opacity={ss(t / 0.2)}>
        <rect x={-300} y={-280} width={600} height={560} rx={10} fill="#2e5a3a" stroke={INK} strokeWidth={8} />
        <rect x={-276} y={-256} width={552} height={512} rx={6} fill="none" stroke="#D8AC3C" strokeWidth={5} />
        <text x={0} y={-176} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={58} fill="#F2D878">THE GREEN CASTLE</text>
        <text x={0} y={-124} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize={32} fill="#F2ECE2">Le Château Vert</text>
        <g transform="translate(0 70)">
          <path d="M -150 120 L -150 -10 L 150 -10 L 150 120 Z" fill="#5aa05a" stroke={INK} strokeWidth={6} />
          {[-150, -50, 50].map((x) => <rect key={x} x={x} y={-34} width={44} height={26} fill="#5aa05a" stroke={INK} strokeWidth={5} />)}
          {[-170, 130].map((x) => <g key={x}><rect x={x} y={-90} width={60} height={210} fill="#4a904a" stroke={INK} strokeWidth={6} /><path d={`M ${x - 8} -90 L ${x + 30} -140 L ${x + 68} -90 Z`} fill="#B21E2E" stroke={INK} strokeWidth={5} strokeLinejoin="round" /></g>)}
          <path d="M -36 120 L -36 60 Q 0 24 36 60 L 36 120 Z" fill="#2a1a12" stroke={INK} strokeWidth={5} />
        </g>
        <text x={0} y={244} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={28} fill="#F2ECE2">A PAGEANT · 1522</text>
      </g>
    </g>
  );
};
/** "a little money and a lot of past": a tiny purse beside an overflowing trunk of keepsakes */
const PurseTrunk: React.FC<{ t: number }> = ({ t }) => {
  const pop = (k: number) => backOut((t - 0.5 - k * 0.22) / 0.3);
  return (
    <g>
      <Bg a="#6a5040" b="#1c120c" id="ptBg" />
      <g transform={`translate(330 470) scale(${backOut(t / 0.3)})`}><path d="M -26 -10 Q -34 34 0 36 Q 34 34 26 -10 Q 12 -20 0 -16 Q -12 -20 -26 -10 Z" fill="#8a5a32" stroke={INK} strokeWidth={5} /><path d="M -14 -18 Q 0 -34 14 -18" fill="none" stroke={INK} strokeWidth={4} /></g>
      <Txt x={330} y={600} s="A LITTLE MONEY" size={34} a={ss((t - 0.2) / 0.2)} />
      <g transform="translate(860 470)">
        <path d="M -190 -60 L 190 -60 L 190 90 L -190 90 Z" fill="#7a4a2a" stroke={INK} strokeWidth={7} />
        <path d="M -190 -60 L -170 -200 L 170 -200 L 190 -60" fill="#8a5a32" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {[-150, 150].map((x) => <rect key={x} x={x - 12} y={-60} width={24} height={150} fill="#D8AC3C" stroke={INK} strokeWidth={4} />)}
        <g transform={`translate(-90 ${-80 - 40 * pop(0)}) rotate(-20) scale(${pop(0)})`}><path d="M 0 0 L -70 -60 A 92 92 0 0 1 70 -60 Z" fill="#E8D0E8" stroke={INK} strokeWidth={4} />{[-40, -14, 14, 40].map((x) => <path key={x} d={`M 0 0 L ${x} -78`} stroke="#9a7aa0" strokeWidth={3} />)}</g>
        <g transform={`translate(20 ${-90 - 60 * pop(1)}) scale(${pop(1)})`}><path d="M 0 0 L 0 60" stroke="#3e6a3a" strokeWidth={6} /><path d="M 0 30 q 22 -10 30 6" fill="#4a8a4a" stroke={INK} strokeWidth={3} /><circle r={22} fill="#C8303C" stroke={INK} strokeWidth={4} /><path d="M -10 -4 q 10 -14 20 0" fill="none" stroke="#8a1018" strokeWidth={3} /></g>
        <g transform={`translate(110 ${-80 - 50 * pop(2)}) rotate(14) scale(${pop(2)})`}><path d="M -46 0 L 46 0 L 34 22 L -34 22 Z" fill="#7A4A2A" stroke={INK} strokeWidth={4} /><path d="M 0 0 L 0 -60" stroke={INK} strokeWidth={4} /><path d="M 2 -58 Q 30 -36 2 -12 Z" fill="#F2ECE0" stroke={INK} strokeWidth={3} /><path d="M 0 -60 l 16 5 l -16 5" fill="#B21E2E" /></g>
        <g transform={`translate(-20 ${-70 - 30 * pop(3)}) rotate(-8) scale(${pop(3)})`}><rect x={-40} y={-28} width={80} height={56} rx={4} fill="#F2E6C8" stroke={INK} strokeWidth={4} /><circle cx={0} cy={6} r={9} fill="#B21E2E" /></g>
      </g>
      <Txt x={860} y={640} s="A LOT OF PAST" size={34} a={ss((t - 0.9) / 0.2)} />
    </g>
  );
};
/** "a younger son": big brother gets the castle, William gets a pat on the head */
const HeirInsert: React.FC<{ t: number }> = ({ t }) => {
  const a = ss((t - 0.15) / 0.3), b = ss((t - 0.9) / 0.3), pat = Math.max(0, Math.sin((t - 1.2) * 9)) * 14 * b;
  const fig = (cast: string, x: number, y: number, r: number, head: Record<string, unknown>, turn: number) => { const C = CAST[cast]; return <TudorFigure cx={x} cy={y} r={r} turn={turn} {...C.fig} head={{ ...C.fig.head, ...head } as typeof C.fig.head} />; };
  return (
    <g>
      <Bg a="#5a6a7a" b="#141a20" id="heirBg" />
      <ellipse cx={640} cy={640} rx={640} ry={60} fill="#2a3440" opacity={0.6} />
      <Txt x={640} y={110} s="YOUNGER SON" size={58} a={ss(t / 0.25)} />
      <g opacity={a}>
        {/* the castle the eldest inherits: towers, battlements, gate, banner */}
        <g transform="translate(250 560)"><path d="M -110 60 L -110 -70 L 110 -70 L 110 60 Z" fill="#c8bca4" stroke={INK} strokeWidth={5} />
          {[-110, 70].map((x) => <g key={x}><rect x={x} y={-150} width={40} height={210} fill="#b8ac94" stroke={INK} strokeWidth={5} /><path d={`M ${x - 4} -150 L ${x + 20} -186 L ${x + 44} -150 Z`} fill="#7a3a2e" stroke={INK} strokeWidth={4} /></g>)}
          {[-70, -30, 10, 50].map((x) => <rect key={x} x={x} y={-88} width={24} height={18} fill="#c8bca4" stroke={INK} strokeWidth={4} />)}
          <path d="M -26 60 L -26 0 Q 0 -26 26 0 L 26 60 Z" fill="#4a3020" stroke={INK} strokeWidth={4} />
          <path d="M 90 -186 L 90 -230 L 124 -220 L 90 -210" fill="#B21E2E" stroke={INK} strokeWidth={3} /></g>
        {fig("SUITOR_B", 420, 330, 46, { eyes: "happy", mouth: "grin" }, -0.2)}
        <Txt x={360} y={665} s="BIG BROTHER: THE CASTLE" size={28} /></g>
      <g opacity={b}>
        {fig("STAFFORD", 900, 360, 46, { eyes: "happy", mouth: "smile" }, 0.1)}
        {/* a big brother's arm reaching in from above: sleeve with a cuff, an open palm patting the top of William's cap */}
        <g transform={`translate(0 ${-pat})`}>
          <path d="M 930 40 L 922 196" stroke={INK} strokeWidth={46} strokeLinecap="round" /><path d="M 930 40 L 922 196" stroke="#6A4A72" strokeWidth={36} strokeLinecap="round" />
          <rect x={898} y={188} width={50} height={18} rx={6} fill="#F2ECE2" stroke={INK} strokeWidth={4} />
          <path d="M 892 206 Q 888 236 900 246 L 952 246 Q 962 236 956 206 Z" fill="#FFF0E6" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {[0, 1, 2].map((k) => <path key={k} d={`M ${906 + k * 14} 244 L ${906 + k * 14} 252`} stroke={INK} strokeWidth={3} strokeLinecap="round" />)}
        </g>
        <Txt x={900} y={665} s="WILLIAM: A PAT ON THE HEAD" size={28} /></g>
    </g>
  );
};

/** Mary's own letter, written on as she thinks it */
const HandLetter: React.FC<{ t: number }> = ({ t }) => {
  const lines = ["Master Cromwell,", "love overcame reason;", "I saw so much honesty in him", "that I loved him as he did me."];
  let rem = Math.max(0, (t - 0.25) * 21), qx = -250, qy = -86;
  const shown = lines.map((l, k) => { const n = Math.min(l.length, Math.floor(rem)); rem = Math.max(0, rem - l.length - 4); if (n > 0 && n < l.length + 1) { qx = -260 + n * 15.5; qy = -96 + k * 62; } return l.slice(0, n); });
  return (
    <g>
      <Bg a="#6a4a32" b="#1c100c" id="hlBg" />
      <g transform="translate(640 390) rotate(-2)">
        <rect x={-330} y={-230} width={660} height={460} rx={10} fill="#F2E6C8" stroke={INK} strokeWidth={7} />
        {shown.map((l, k) => <text key={k} x={-280} y={-90 + k * 62} fontFamily="Georgia, serif" fontStyle="italic" fontSize={34} fill="#2a1a40">{l}</text>)}
        <g transform={`translate(${qx} ${qy}) rotate(-35)`}><path d="M 0 0 L 0 -130" stroke="#6a4a2a" strokeWidth={4} /><path d="M 0 -30 C 30 -60 24 -110 0 -140 C -14 -110 -16 -60 0 -30 Z" fill="#EDE6D8" stroke={INK} strokeWidth={3} /></g>
      </g>
    </g>
  );
};
/** Anne's "In France, and here": two sepia memory panels (Francis laughing | Henry walking away) */
const MemorySplit: React.FC<{ t: number }> = ({ t }) => {
  const a = ss(t / 0.25), b = ss((t - 0.9) / 0.25), walk = Math.min(1, Math.max(0, (t - 0.9) / 1.6));
  return (
    <g>
      <rect x={-40} y={-40} width={1360} height={800} fill="#1c140c" />
      <g opacity={a} transform="translate(340 370)"><rect x={-270} y={-230} width={540} height={460} rx={8} fill="#c8a878" stroke="#3a2a18" strokeWidth={10} />
        <Head2 x={0} y={-10} r={130} cast="FRANCIS" expr={{ eyes: "squeeze", mouth: "laugh" }} turn={0.2} />
        <rect x={-270} y={-230} width={540} height={460} fill="#a87a3a" opacity={0.35} /><Txt x={0} y={200} s="FRANCE" size={38} /></g>
      <g opacity={b} transform="translate(940 370)"><rect x={-270} y={-230} width={540} height={460} rx={8} fill="#c8b088" stroke="#3a2a18" strokeWidth={10} />
        <g transform={`translate(${lerp(-60, 150, walk)} 0) scale(0.9)`}><TudorFigure cx={0} cy={-120} r={38} {...CAST.HENRY.fig} turn={0.62} head={{ ...CAST.HENRY.fig.head, eyes: "half", mouth: "flat" }} stride={Math.sin(t * 9)} /></g>
        <rect x={-270} y={-230} width={540} height={460} fill="#a87a3a" opacity={0.35} /><Txt x={0} y={200} s="HERE" size={38} /></g>
    </g>
  );
};
/** the family tree: Anne's branch stops; yours runs down to the royal family of today */
const FamilyTree: React.FC<{ t: number; stage: 0 | 1 | 2; dur: number }> = ({ t, stage, dur }) => {
  const pan = stage === 2 ? -480 * ss((t - 0.3) / Math.max(1, dur - 0.8)) : 0;
  const lit = (on: boolean) => (on ? "#E8C860" : "#8a7a6a");
  const anneOn = stage === 0, maryOn = stage > 0;
  const gens = ["CATHERINE CAREY", "THE KNOLLYS", "...", "THE BOWES-LYONS", "THE ROYAL FAMILY TODAY"];
  return (
    <g>
      <Bg a="#3a3050" b="#100c18" id="ftBg" />
      <g transform={`translate(0 ${pan})`}>
        <Txt x={640} y={110} s="THE BOLEYNS" size={40} />
        <path d="M 640 125 L 640 165 M 380 165 L 900 165 M 380 165 L 380 200 M 900 165 L 900 200" stroke="#8a7a6a" strokeWidth={6} fill="none" />
        <g opacity={anneOn ? 1 : 0.45}><Head2 x={380} y={260} r={56} cast="ANNE_QUEEN" /><Txt x={380} y={350} s="ANNE" size={30} fill={lit(anneOn)} />
          <path d="M 380 360 L 380 410" stroke={lit(anneOn)} strokeWidth={6} /><Head2 x={380} y={470} r={50} cast="ELIZABETH_I" /><Txt x={380} y={552} s="ELIZABETH I" size={28} fill={lit(anneOn)} />
          <path d="M 380 562 L 380 600" stroke={lit(anneOn)} strokeWidth={6} />
          <circle cx={380} cy={624} r={22 * backOut((t - 0.6) / 0.3) * (stage === 0 ? 1 : 1)} fill="#B21E2E" stroke={INK} strokeWidth={4} /></g>
        <g opacity={maryOn ? 1 : 0.45}><Head2 x={900} y={260} r={56} cast="MARY" /><Txt x={900} y={350} s="MARY" size={30} fill={lit(maryOn)} />
          {gens.map((g, k) => { const Y = [470, 660, 770, 880, 1010], y = Y[k], a = stage === 2 ? ss((t - 0.4 - k * (dur - 1) / gens.length) / 0.3) : k === 0 && stage === 1 ? ss((t - 0.4) / 0.3) : 0;
            const y0 = k === 0 ? 362 : k === 1 ? 572 : Y[k - 1] + 24, y1 = k === 0 ? 418 : k === gens.length - 1 ? y - 42 : y - 30;
            return <g key={g} opacity={a}><path d={`M 900 ${y0} L 900 ${y1}`} stroke={lit(true)} strokeWidth={6} />
              {k === 0 ? <Head2 x={900} y={y} r={46} cast="CATHERINE_CAREY" /> : k === gens.length - 1 ? <path d={`M 860 ${y + 20} L 860 ${y - 20} L 880 ${y} L 900 ${y - 34} L 920 ${y} L 940 ${y - 20} L 940 ${y + 20} Z`} fill="#D8AC3C" stroke={INK} strokeWidth={5} /> : null}
              <Txt x={900} y={y + (k === 0 ? 76 : k === gens.length - 1 ? 74 : 12)} s={g} size={k === gens.length - 1 ? 36 : 28} fill={k === gens.length - 1 ? "#E8C860" : "#FFFEFC"} /></g>; })}
        </g>
        {stage === 1 && <Txt x={700} y={652} s="YOURS DOESN'T." size={56} a={ss((t - 0.1) / 0.2)} />}
      </g>
    </g>
  );
};

// ================================================================================================ overlays for re-used / new shots
/** L32: both dreams at once - Anne's duke, then (on "You") your laughing man */
const twoBubbles: Ov = (t, cam, ctx) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: ctx.T > 139.7 ? "smile" : "flat", gaze: [0.1, 0], bubble: ctx.T > 139.62 ? "laugh" : undefined },
  { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", bubble: "duke" }]);
/** L41: 18 beside her, 52 beside him (outside the pair, never over a face) */
const ageGap: Ov = (t, _c, ctx) => { const m = ctx.head("mt"), l = ctx.head("louis"); if (!m || !l) return null; const mR = m.x > l.x;
  const put = (h: { x: number; y: number; r: number }, s: string, right: boolean, d: number) => { void right; return <Txt x={Math.max(70, Math.min(1210, h.x))} y={Math.max(118, h.y - h.r * 2.7)} s={s} size={84} a={ss((t - d) / 0.2)} />; };
  return <g>{put(m, "18", mR, 0.25)}{put(l, "52", !mR, 0.9)}</g>; };
/** L62: four suitors, four no's - a counter top-right */
const count4: Ov = (t) => <g>{[0, 1, 2, 3].map((k) => <Txt key={k} x={1000 + k * 64} y={124} s={String(k + 1)} size={58} a={ss((t - 0.4 - k * 0.48) / 0.12)} />)}</g>;
/** L74: STORM crossed out, beside her (not over her) */
const storm: Ov = (t, _c, ctx) => { const h = ctx.head("mary"); if (!h) return null; const right = h.x < 820, x = right ? h.x + h.r * 1.8 + 120 : h.x - h.r * 1.8 - 120, y = h.y - h.r * 0.2, k = ss((t - 0.7) / 0.3);
  return <g><Txt x={x} y={y} s="STORM" size={60} a={ss((t - 0.15) / 0.2)} /><path d={`M ${x - 110} ${y - 20} L ${x - 110 + 220 * k} ${y - 20 - 14 * k}`} stroke="#E0303A" strokeWidth={10} strokeLinecap="round" opacity={k > 0 ? 1 : 0} /></g>; };
/** L83: a little family-tree line joining the King and his cousin (above the heads) */
const familyLine: Ov = (t, _c, ctx) => { const a = ctx.head("henry"), b = ctx.head("carey"); if (!a || !b) return null; const top = Math.min(a.y - a.r * 2.4, b.y - b.r * 2.4), k = ss((t - 0.4) / 0.6);
  const d = `M ${a.x} ${a.y - a.r * 1.5} L ${a.x} ${top} L ${b.x} ${top} L ${b.x} ${b.y - b.r * 1.5}`;
  return <g opacity={k > 0 ? 1 : 0}><path d={d} fill="none" stroke="#1a1014" strokeWidth={10} pathLength={100} strokeDasharray={`${k * 100} 100`} /><path d={d} fill="none" stroke="#E8C860" strokeWidth={5} pathLength={100} strokeDasharray={`${k * 100} 100`} /></g>; };
/** L92: the King pelts the wooden castle with flowers and sweets */
const pelt: Ov = (t, cam, ctx) => { const h = ctx.head("king"); if (!h || t < 0.5) return null; const tg = project(cam, [0, 2.6, 2.4]); if (tg.z < 0.3) return null;
  const sx = h.x - h.r * 1.4, sy = h.y + h.r * 1.6;
  return <g>{Array.from({ length: 6 }, (_, k) => { const u = (t * 1.1 + k * 0.17) % 1, x = lerp(sx, tg.x, u), y = lerp(sy, tg.y, u) - Math.sin(u * Math.PI) * 120, r = 9;
    return k % 2 ? <g key={k} transform={`translate(${x} ${y})`}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos(i * 1.26) * r} cy={Math.sin(i * 1.26) * r} r={r * 0.7} fill="#F2A0B8" stroke={INK} strokeWidth={2} />)}<circle r={r * 0.6} fill="#F2D060" /></g>
      : <g key={k} transform={`translate(${x} ${y}) rotate(${u * 400})`}><rect x={-10} y={-6} width={20} height={12} rx={5} fill="#E0503A" stroke={INK} strokeWidth={2.5} /><path d="M -10 0 l -8 -6 l 0 12 Z M 10 0 l 8 -6 l 0 12 Z" fill="#F2ECE2" stroke={INK} strokeWidth={2} /></g>; })}</g>; };
/** L100: HUSBAND / FATHER / BROTHER above each man as the word is said (top band, never over faces) */
const menWords: Ov = (_t, _c, ctx) => <g>{([["carey", "HUSBAND", 458.62], ["dad", "FATHER", 459.58], ["george", "BROTHER", 460.62]] as [string, string, number][]).map(([id, s, at]) => {
  const h = ctx.head(id); return h ? <Txt key={id} x={Math.max(130, Math.min(1150, h.x))} y={118} s={s} size={46} a={ss((ctx.T - at + 0.05) / 0.15)} /> : null; })}</g>;
/** L122-123: the deer arrives ... and at "back" the whole gift parade turns round */
const deerBack: Ov = (t, cam) => { const tb = 3.52, out = t > tb; const x = out ? 1.7 + Math.min(1, (t - tb) / 1.3) * 2.6 : 2.6 - Math.min(1, t / 1.6) * 0.9;
  const q = project(cam, [x, 0, 3.3]); return q.z > 0.3 ? <Deer x={q.x} y={q.y} s={q.ppu * 0.01} t={t} pose={out ? "run" : "alert"} dir={out ? 1 : -1} bow={!out} /> : null; };
/** beds (audit: never a bare head between pillows): the quilt with a body mound per sleeper (km_act1 bedScene), seen from the
 *  foot of the bed at ~20-25 deg elevation, >= 1.2 m from the quilt */
type Sleeper2 = Parameters<typeof bedScene>[2][number];
const BEDCAM: Frame = { kind: "cam", cam: { pos: [-1.6, 2.45, 4.0], look: [-2.3, 1.0, 1.25], fov: 40 }, cam1: { pos: [-1.75, 2.35, 3.75], look: [-2.3, 1.0, 1.2], fov: 39 } };
const BEDCAM2: Frame = { kind: "cam", cam: { pos: [-1.3, 2.4, 4.0], look: [-2.3, 1.0, 1.2], fov: 42 }, cam1: { pos: [-1.5, 2.3, 3.8], look: [-2.3, 1.0, 1.15], fov: 41 } };
const bedOne = (w: Sleeper2, sweat = false, quilt?: [string, string]): Ov => (t, cam) => { const H = project(cam, [w.x, 1.2, 0.56]), r = H.ppu * 0.2;
  return <g>{bedScene(cam, t, [w], quilt)}{sweat && [0, 1].map((k) => { const u = (t * 0.8 + k * 0.5) % 1; return <path key={k} d={`M ${H.x + r * 1.15} ${H.y - r * 0.5 + u * r * 0.6} q ${r * 0.12} ${r * 0.2} 0 ${r * 0.3} q ${-r * 0.12} ${-r * 0.1} 0 ${-r * 0.3} Z`} fill="#BFE6FF" stroke={INK} strokeWidth={2} opacity={1 - u} />; })}</g>; };
const bedTwo = (e1: Sleeper2["eyes"], e2: Sleeper2["eyes"]): Ov => (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: e1, mouth: "flat" }, { x: -1.85, hair: "#1A1218", eyes: e2, mouth: "flat" }]);
/** L153: you carry her robe behind her (the train callback) */
const robeTrain: Ov = (_t, _c, ctx) => { const a = ctx.foot("anne"), b = ctx.foot("mary"); if (!a || !b) return null; const w = a.ppu * 0.3;
  return <path d={`M ${a.x - w} ${a.y - a.ppu * 0.6} Q ${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 8} ${b.x - b.ppu * 0.25} ${b.y - b.ppu * 0.72} L ${b.x - b.ppu * 0.12} ${b.y - b.ppu * 0.58} Q ${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 22} ${a.x + w} ${a.y - a.ppu * 0.45} Z`} fill="#6A1A3A" stroke={INK} strokeWidth={4} strokeLinejoin="round" />; };
/** a horse looking over the middle stall door (stable) */
const oneHorse: Ov = (t, cam) => { const q = project(cam, [0, 1.6, 0.9]); if (q.z < 0.3) return null; const s = q.ppu * 0.0095;
  return <g>{horseHead(q.x, q.y, s, t, "#9a7a5a")}<g transform={`translate(${q.x} ${q.y}) scale(${s}) translate(-10 70)`}><rect x={-70} y={-22} width={140} height={44} rx={4} fill="#F2E6C8" stroke={INK} strokeWidth={5} /><text x={0} y={10} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill="#3a2418">FOR HIRE</text></g></g>; };
/** L189: the camera drops down the ladder */
const ladderDrop = ins((t, d) => <g transform={`translate(0 ${-ss(t / d) * 420})`}><LadderInsert t={9} dur={8} /></g>);
/** chickens scattering ahead of the children (Rochford): running hens, wings half open */
const chickens: Ov = (t, cam) => <g>{([[0.4, 9.3, -1.5], [-0.2, 8.9, -1.2], [1.0, 9.6, -1.7], [-0.8, 9.4, -1.3], [0.7, 8.7, -1.1]] as V3[]).map(([x0, z, vx], k) => {
  const q = project(cam, [x0 + vx * Math.min(t, 2.2), 0, z]); if (q.z < 0.3) return null;
  return <Hen key={k} x={q.x} y={q.y} s={q.ppu * 0.0055} t={t} dir={vx < 0 ? -1 : 1} look={k} seed={k} state={t < 2.2 ? "run" : "peck"} />; })}</g>;
/** a royal cradle with nobody in it (chapel) */
const emptyCradle = (cam: SetCam, x: number, z: number) => { const q = project(cam, [x, 0, z]); if (q.z < 0.3) return null; const s = q.ppu;
  return <g transform={`translate(${q.x} ${q.y})`}><path d={`M ${-0.55 * s} 0 Q 0 ${0.12 * s} ${0.55 * s} 0`} fill="none" stroke={INK} strokeWidth={Math.max(3, s * 0.05)} strokeLinecap="round" /><path d={`M ${-0.55 * s} 0 Q 0 ${0.12 * s} ${0.55 * s} 0`} fill="none" stroke="#8a5a32" strokeWidth={Math.max(2, s * 0.03)} strokeLinecap="round" />
    <path d={`M ${-0.46 * s} ${-0.08 * s} L ${-0.5 * s} ${-0.55 * s} L ${0.5 * s} ${-0.55 * s} L ${0.46 * s} ${-0.08 * s} Z`} fill="#9a6a3a" stroke={INK} strokeWidth={Math.max(3, s * 0.02)} strokeLinejoin="round" />
    <path d={`M ${-0.5 * s} ${-0.55 * s} Q ${-0.5 * s} ${-0.95 * s} ${-0.1 * s} ${-0.92 * s} L ${-0.1 * s} ${-0.55 * s} Z`} fill="#7A1E2A" stroke={INK} strokeWidth={Math.max(3, s * 0.02)} />
    <path d={`M ${-0.12 * s} ${-0.42 * s} L ${-0.12 * s} ${-0.26 * s} L ${0.18 * s} ${-0.26 * s} L ${0.18 * s} ${-0.42 * s} L ${0.11 * s} ${-0.34 * s} L ${0.03 * s} ${-0.46 * s} L ${-0.05 * s} ${-0.34 * s} Z`} fill="#D8AC3C" stroke={INK} strokeWidth={Math.max(2, s * 0.012)} />
    <path d={`M ${-0.4 * s} ${-0.56 * s} Q 0 ${-0.66 * s} ${0.4 * s} ${-0.56 * s}`} fill="#F2ECE2" stroke={INK} strokeWidth={Math.max(2, s * 0.012)} /></g>; };
/** a little model of the Mary Boleyn on Thomas's desk; he flicks it over */
const modelShip: Ov = (t, cam) => { const q = project(cam, [0.02, 0.9, 1.9]); if (q.z < 0.3) return null; const s = q.ppu * 0.0024 * backOut(t / 0.35), tip = Math.sin(t * 2.2) * 3;
  if (s <= 0) return null;
  return <g transform={`translate(${q.x} ${q.y}) scale(${s}) rotate(${tip} 0 0)`}><ellipse cx={0} cy={4} rx={120} ry={10} fill="#1a0e0a" opacity={0.35} /><path d="M -110 -30 L 110 -30 L 84 0 L -90 0 Z" fill="#7A4A2A" stroke={INK} strokeWidth={8} strokeLinejoin="round" /><path d="M -104 -18 L 100 -18" stroke="#D8AC3C" strokeWidth={6} />
    {[-40, 40].map((mx, i) => <g key={mx}><path d={`M ${mx} -30 L ${mx} ${-170 + i * 20}`} stroke={INK} strokeWidth={7} /><path d={`M ${mx - 44} ${-150 + i * 20} Q ${mx} ${-128 + i * 20} ${mx + 44} ${-150 + i * 20} L ${mx + 40} -54 Q ${mx} -40 ${mx - 40} -54 Z`} fill="#F2ECE0" stroke={INK} strokeWidth={6} /></g>)}
    <path d="M 40 -150 l 40 8 l -40 8 Z" fill="#B21E2E" stroke={INK} strokeWidth={4} /></g>; };
/** L135: a gold OFFICIAL seal stamped beside her */
const officialSeal: Ov = (t, _c, ctx) => { const h = ctx.head("mary"); if (!h) return null; const a = backOut((t - 0.45) / 0.3); if (a <= 0) return null; const right = h.x < 900, x = h.x + (right ? 1 : -1) * h.r * 2.7, y = h.y + h.r * 0.6, R = h.r * 0.95;
  return <g transform={`translate(${x} ${y}) rotate(-12) scale(${a})`}><path d={`M ${-R * 0.5} ${R * 0.6} L ${-R * 0.75} ${R * 1.6} L ${-R * 0.35} ${R * 1.35} L ${-R * 0.1} ${R * 1.7} L 0 ${R * 0.6} Z`} fill="#B21E2E" stroke={INK} strokeWidth={4} />
    <circle r={R} fill="#E8C04A" stroke={INK} strokeWidth={6} /><circle r={R * 0.78} fill="none" stroke="#B8902E" strokeWidth={4} />
    <text y={R * 0.12} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={R * 0.36} fill="#5a3a12">OFFICIAL</text></g>; };
/** L155: the "IT'S A PRINCE!" banner, stamped CANCELLED, one end falling */
const prinzBanner: Ov = (t, cam) => { const q = wallRect(cam, -0.8, 1.6, 2.45, 2.95, 0.08); if (q.some((p) => p.z < 0.3)) return null; const st = backOut((t - 1.55) / 0.25), drop = ss((t - 2.0) / 0.5) * 22;
  const cx = (q[0].x + q[1].x) / 2, cy = (q[0].y + q[3].y) / 2, w = q[1].x - q[0].x, h = q[3].y - q[0].y;
  return <g><g transform={`rotate(${drop} ${q[0].x} ${q[0].y})`}><path d={quad(q)} fill="#F2E6C8" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <text x={cx} y={cy + h * 0.2} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={h * 0.55} textLength={w * 0.86} lengthAdjust="spacingAndGlyphs" fill="#2A4A8A">IT'S A PRINCE!</text>
    {/* the CANCELLED stamp lands ON the banner (and falls with it) - never over the King's face */}
    {st > 0 && <g transform={`translate(${cx} ${cy}) rotate(-8) scale(${st})`}><rect x={-w * 0.4} y={-h * 0.52} width={w * 0.8} height={h * 1.04} rx={8} fill="none" stroke="#E0303A" strokeWidth={7} /><text y={h * 0.26} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={h * 0.72} textLength={w * 0.7} lengthAdjust="spacingAndGlyphs" fill="#E0303A" opacity={0.92}>CANCELLED</text></g>}</g></g>; };
/** L34: years pass at Hever - blossom, snow, blossom */
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const seasons: Ov = (t, _c, ctx) => { const u = t / Math.max(1, ctx.dur), winter = ss((u - 0.3) / 0.08) * (1 - ss((u - 0.66) / 0.08));
  return <g><rect x={-40} y={-40} width={1360} height={800} fill="#E8F0FF" opacity={0.28 * winter} />
    {Array.from({ length: 46 }, (_, k) => {
      // scattered, not lined up: each petal / flake has its own hashed column, start height, fall speed, size and sway
      const h1 = hsh(k * 3 + 1), h2 = hsh(k * 7 + 2), h3 = hsh(k * 11 + 5), sp = (winter > 0.5 ? 70 : 45) * (0.7 + 0.6 * h3);
      const x = -20 + h1 * 1320 + Math.sin(t * (0.9 + h2) + k) * (24 + 20 * h3), y = ((h2 * 800 + t * sp) % 800) - 40;
      return winter > 0.5 ? <circle key={k} cx={x} cy={y} r={4 + (k % 3)} fill="#FFFFFF" opacity={0.9} /> : <ellipse key={k} cx={x} cy={y} rx={7} ry={4} transform={`rotate(${t * 90 + k * 40} ${x} ${y})`} fill="#F6B8CC" stroke="#c87890" strokeWidth={1.5} opacity={0.9} />; })}</g>; };
/** L160: 1... 2... 3... 4 beside the door (top right, never over his head) */
const doorCount: Ov = (t) => <g>{["1...", "2...", "3...", "4!"].map((s, k) => <Txt key={k} x={900 + k * 100} y={122} s={s} size={50} a={ss((t - 0.2 - k * 0.42) / 0.12)} />)}</g>;
/** warm fireside light */
const fireGlow: Ov = () => <g><defs><radialGradient id="fgW" cx="0.35" cy="0.55" r="0.7"><stop offset="0" stopColor="#FFB050" stopOpacity={0.2} /><stop offset="1" stopColor="#FFB050" stopOpacity={0} /></radialGradient></defs><rect x={0} y={0} width={1280} height={720} fill="url(#fgW)" /></g>;
/** L1: Anne leads your son away, past a huge portrait of herself; you stand in the dark foreground */
const hookSonOv: Ov = (t, cam) => { const q = wallRect(cam, -2.35, -0.85, 2.75, 4.55, 0.12); if (q.some((p) => p.z < 0.3)) return null;
  const cx = (q[0].x + q[1].x) / 2, cy = (q[0].y + q[3].y) / 2, w = q[1].x - q[0].x;
  return <g><path d={quad(q)} fill="#D8AC3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><rect x={q[0].x + w * 0.09} y={q[0].y + w * 0.09} width={w * 0.82} height={q[3].y - q[0].y - w * 0.18} fill="#3a2a4a" />
    <Head2 x={cx} y={cy - w * 0.08} r={w * 0.3} cast="ANNE_QUEEN" expr={{ eyes: "sly", mouth: "smirk" }} />
    <defs><linearGradient id="hsDark" x1="1" y1="0" x2="0.55" y2="0"><stop offset="0" stopColor="#0a0610" stopOpacity={0.55} /><stop offset="1" stopColor="#0a0610" stopOpacity={0} /></linearGradient></defs>
    <rect x={0} y={0} width={1280} height={720} fill="url(#hsDark)" /></g>; };
/** Henry imagines Anne in a wedding veil (thought bubble beside his head), until his actual wife walks in */
const veilBubble: Ov = (t, _c, ctx) => { const h = ctx.head("henry"); if (!h) return null; const a = ss((t - 0.3) / 0.3) * (1 - ss((t - 2.3) / 0.3)); if (a <= 0) return null;
  const R = h.r * 1.5, bx = Math.max(R * 1.3 + 20, h.x - h.r * 3.1), by = Math.max(R + 60, h.y - h.r * 2.5);
  return <g opacity={a}>{[0.35, 0.65].map((f, i) => <circle key={i} cx={lerp(h.x - h.r * 0.9, bx, f)} cy={lerp(h.y - h.r * 1.2, by, f)} r={R * (0.08 + i * 0.06)} fill="#FFFFFF" stroke={INK} strokeWidth={3} />)}
    <ellipse cx={bx} cy={by} rx={R * 1.3} ry={R} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
    <path d={`M ${bx - R * 0.62} ${by - R * 0.2} Q ${bx} ${by - R * 0.95} ${bx + R * 0.62} ${by - R * 0.2} L ${bx + R * 0.8} ${by + R * 0.7} L ${bx - R * 0.8} ${by + R * 0.7} Z`} fill="#F4F2FA" stroke="#B8B4C8" strokeWidth={3} />
    <Head2 x={bx} y={by + R * 0.05} r={R * 0.5} cast="ANNE" expr={{ eyes: "lash", mouth: "smile" }} />
    <path d={`M ${bx - R * 0.6} ${by - R * 0.3} Q ${bx} ${by - R * 0.9} ${bx + R * 0.6} ${by - R * 0.3}`} fill="none" stroke="#E8E4F2" strokeWidth={R * 0.12} strokeLinecap="round" opacity={0.9} /></g>; };
/** the great-grandfather's cloth stall and shop sign */
const clothStall: Ov = (t, cam) => { const f = wallRect(cam, 0.1, 1.9, 0, 0.85, 3.2), tp = [project(cam, [0.1, 0.85, 3.2]), project(cam, [1.9, 0.85, 3.2]), project(cam, [1.9, 0.85, 2.6]), project(cam, [0.1, 0.85, 2.6])];
  const sg = wallRect(cam, 0.3, 1.7, 2.25, 2.7, 2.3), hook = [project(cam, [0.45, 2.95, 2.3]), project(cam, [1.55, 2.95, 2.3])];
  if ([...f, ...sg].some((p) => p.z < 0.3)) return null; const sw = Math.max(2.5, f[0].ppu * 0.012);
  const bolt = (k: number, c: string) => { const a = project(cam, [0.35 + k * 0.38, 0.97, 2.85]); return <ellipse key={k} cx={a.x} cy={a.y} rx={a.ppu * 0.17} ry={a.ppu * 0.11} fill={c} stroke={INK} strokeWidth={sw} />; };
  const sx = (sg[0].x + sg[1].x) / 2, sy = (sg[0].y + sg[3].y) / 2, w = sg[1].x - sg[0].x, h = sg[3].y - sg[0].y;
  return <g><path d={quad(tp)} fill="#9a6a3a" stroke={INK} strokeWidth={sw} strokeLinejoin="round" /><path d={quad(f)} fill="#7a4a2a" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
    {["#B23A44", "#3a5a9a", "#D8AC3C", "#3e6a4a"].map((c, k) => bolt(k, c))}
    {hook.map((p, k) => <path key={k} d={`M ${p.x} ${p.y} L ${k ? sg[1].x - w * 0.1 : sg[0].x + w * 0.1} ${sg[0].y}`} stroke={INK} strokeWidth={sw} />)}
    <path d={quad(sg)} fill="#F2E6C8" stroke={INK} strokeWidth={sw * 1.3} strokeLinejoin="round" />
    <text x={sx} y={sy + h * 0.2} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={h * 0.55} textLength={w * 0.84} lengthAdjust="spacingAndGlyphs" fill="#2E3A30">BOLEYN · CLOTH</text></g>; };

// ================================================================================================ new scenes
const HALLX: SetCam = { pos: [0, 1.85, 8.4], look: [0, 1.45, 2.6], fov: 40 };
const CORR: SetCam = { pos: [0.6, 1.7, 8.4], look: [0.6, 1.4, 1.0], fov: 42 };
const NEW: Scene[] = [
  // L0 the SAME warship as L96: Dover quay, the name on the stern
  S("p_hookship", "harbor", { pos: [-1.2, 2.3, 7.8], look: [-2.6, 2.5, -4.6], fov: 38 }, [], [{ line: 0, frame: { kind: "cam", cam: { pos: [-1.2, 2.3, 7.8], look: [-2.6, 2.5, -4.6], fov: 38 }, cam1: { pos: [-1.9, 2.35, 5.4], look: [-3.0, 2.3, -4.6], fov: 34 } },
    overlay: (t, cam) => <g>{shipName(cam)}<Gulls t={t} n={3} /></g> }], { setProps: { kind: "dover" } }),
  // L1 "your son, and your place in history"
  S("p_hookson", "hall_en", { pos: [0.8, 1.6, 7.6], look: [0.2, 1.45, 2.2], fov: 40 },
    [{ id: "anne", cast: "ANNE_QUEEN", at: [1.4, 0, 2.5], turn: -0.3, expr: "smug" }, { id: "boy", cast: "HENRY_CHILD", at: [2.0, 0, 2.65], turn: -0.3, expr: "sad" }, { id: "mary", cast: "MARY", at: [2.45, 0, 4.45], turn: -0.45, expr: "sad" }],
    [{ line: 1, frame: WIDE, act: { anne: { do: "walk", to: [-1.4, 0, 1.75], walk: 2.4 }, boy: { do: "walk", to: [-0.8, 0, 1.9], walk: 2.4 }, mary: { do: "slump", at: 0.8 } }, overlay: hookSonOv }], { setProps: { throne: false, candles: 1.2 } }),
  // L2 the hook shot of L181: laughing side-saddle on the hackney, reins in hand, golden dusk (detailed Horse2)
  S("hook_wins", "park", PARK, [], [{ line: 2, frame: { kind: "cam", cam: { pos: [1.4, 2.1, 8.4], look: [0.0, 1.95, 3.6], fov: 36 }, cam1: { pos: [0.9, 2.1, 7.8], look: [0.2, 2.0, 3.6], fov: 34 } },
    overlay: (t, cam) => horseAt(cam, -0.6, 3.6, t, { vx: 0.45, rider: "MARY_WIDOW", gait: "walk", coat: "#9a7a5a", cloth: "#5A4A62", laugh: 1, riderExpr: { eyes: "squeeze", mouth: "laugh" }, id: "hw" }) }], { setProps: { time: "dusk" } }),
  // L7 the father's ledger
  S("p_ledger", "black", BLACK, [], [{ line: 7, frame: WIDE, overlay: ins((t) => <DocInsert t={t} title="The Boleyn Accounts" lines={["House ............. £300", "Sheep .............. £40", "Daughter (Mary) ..... ?"]} seal={false} bg={["#5a4a32", "#1c100c"]} />) }]),
  // L8 baby vs gold / L175 bread + William vs a crown
  S("p_scale", "black", BLACK, [], [{ line: 8, frame: WIDE, overlay: ins((t) => <ScaleInsert t={t} kind="baby" />) }, { line: 175, frame: WIDE, overlay: ins((t) => <ScaleInsert t={t} kind="bread" />) }]),
  // L15 the Boleyns used to be shopkeepers
  S("p_shop", "street", { pos: [0.6, 1.6, 7.6], look: [0.6, 1.35, 2.6], fov: 38 },
    [{ id: "gp", cast: "GRANDPA_BOLEYN", at: [1.0, 0, 2.3], turn: -0.15, expr: "happy" }, { id: "cust", cast: "TOWNWOMAN", at: [-0.6, 0, 3.2], turn: 0.4 }],
    [{ line: 15, frame: WIDE, act: { gp: "present", cust: { do: "nod", at: 0.7 } }, overlay: clothStall }]),
  // L19 "a big loan"
  S("p_loan", "black", BLACK, [], [{ line: 19, frame: WIDE, overlay: ins((t) => <DocInsert t={t} title="A BIG LOAN" lines={["Hever Castle, Kent", "Owed ............ a lot", "Pay back by .... never?"]} />) }]),
  // L22-23 she runs everyone in it: the line-up, then "Chin up" face to face
  S("p_inspect", "room", { pos: [0.2, 1.65, 8.8], look: [0.1, 1.15, 3.4], fov: 40 },
    [{ id: "s1", cast: "SERVANT", at: [-2.8, 0, 3.4], turn: 0.1 }, { id: "s2", cast: "TOWNSMAN", at: [-1.8, 0, 3.45], turn: 0.1 }, { id: "george", cast: "GEORGE_CHILD", at: [-0.6, 0, 3.4], expr: "worried" },
     { id: "anne", cast: "ANNE_CHILD", at: [0.2, 0, 3.4], expr: "flat" }, { id: "mary", cast: "MARY_CHILD", at: [1.0, 0, 3.4], turn: 0.5, expr: "worried" }, { id: "mum", cast: "ELIZABETH", at: [-1.6, 0, 4.4], turn: -0.55, expr: "angry" }],
    [{ line: 22, frame: WIDE, act: { mum: { do: "walk", to: [1.85, 0, 4.15], walk: 2.3 }, s1: { do: "curtsy", at: 0.2 }, s2: { do: "bow", at: 0.6 }, george: { do: "chin_up", at: 1.3 }, anne: { do: "chin_up", at: 1.6 } } },
     { line: 23, frame: { kind: "two", a: "mum", b: "mary" }, act: { mum: "point_up", mary: { do: "chin_up", at: 0.6 } }, expr: { mum: "flat", mary: "worried" } }], { setProps: { fire: 1 } }),
  // L24 one smooth pan across four lesson stations; each word pops as it is said
  S("p_stations", "room", { pos: [-2.6, 1.45, 7.4], look: [-2.6, 1.05, 3.6], fov: 40 },
    [{ id: "tutor", cast: "TUTOR", at: [-3.0, 0, 3.6], turn: 0.3 }, { id: "mary", cast: "MARY_CHILD", at: [-2.2, 0, 3.7], turn: -0.3, expr: "worried" }, { id: "anne", cast: "ANNE_CHILD", at: [-0.4, 0, 3.6], expr: "happy" },
     { id: "maid", cast: "SERVANT", at: [1.4, 0, 3.7], turn: -0.1, expr: "flat" }, { id: "music", cast: "MUSICIAN", at: [3.4, 0, 3.4], turn: -0.2 }],
    [{ line: 24, frame: { kind: "cam", cam: { pos: [-2.6, 1.45, 7.4], look: [-2.6, 1.05, 3.6], fov: 40 }, cam1: { pos: [3.0, 1.45, 7.4], look: [3.0, 1.05, 3.6], fov: 40 } },
      act: { tutor: { do: "read", prop: "book" }, mary: { do: "nod", at: 0.3 }, anne: "dance", maid: { do: "hold", prop: "hoop" }, music: "lute" },
      overlay: (_t, _c, ctx) => <g>{([["FRENCH.", 111.64, 250], ["DANCING.", 112.28, 500], ["NEEDLEWORK.", 113.12, 800], ["THE LUTE.", 113.86, 1090]] as [string, number, number][]).map(([s, at, x]) => <Txt key={s} x={x} y={112} s={s} size={42} a={ss((ctx.T - at + 0.05) / 0.15)} />)}</g> }], { setProps: { fire: 1 } }),
  // L34 years pass at Hever
  S("p_seasons", "hever", { pos: [-3, 2.4, 16], look: [0, 4, -24], fov: 46 }, [], [{ line: 34, frame: { kind: "cam", cam: { pos: [-3, 2.4, 16], look: [0, 4, -24], fov: 46 }, cam1: { pos: [-2.2, 2.6, 13.5], look: [0, 4.1, -24], fov: 44 } }, overlay: seasons }]),
  // L43 your father presents you to the princess
  S("p_dovergift", "harbor", HARBOR,
    [{ id: "dad", cast: "THOMAS", at: [-1.5, 0, 3.3], turn: 0.35, expr: "smug" }, { id: "mary", cast: "MARY_TEEN", at: [-0.5, 0, 3.45], turn: 0.35, expr: "happy" }, { id: "mt", cast: "MARY_TUDOR", at: [0.9, 0, 3.1], turn: -0.35, expr: "happy" }, { id: "l1", cast: "COURTIER_C", at: [1.9, 0, 2.8], turn: -0.3 }],
    [{ line: 43, frame: { kind: "two", a: "dad", b: "mary" }, act: { dad: "present", mary: { do: "curtsy", at: 0.6 }, mt: { do: "nod", at: 1.0 } }, overlay: ins((t) => <Gulls t={t} n={2} />) }], { setProps: { kind: "dover" } }),
  // L52-53 you think you can too ... and you're a Boleyn (same spring garden)
  S("p_gardenmary", "garden", { pos: [0.2, 1.7, 6.4], look: [0, 1.45, 2.6], fov: 36 }, [{ id: "mary", cast: "MARY_TEEN", at: [0, 0, 2.6], expr: "love" }],
    [{ line: 52, frame: { kind: "close", a: "mary", side: 0.2 }, act: { mary: "heart" }, expr: { mary: "love" } },
     { line: 53, frame: { kind: "close", a: "mary", side: -0.25 }, act: { mary: "slump" }, expr: { mary: "flat" } }], { setProps: { spring: true } }),
  // L57 his nose is SO long (profile)
  S("p_nose", "hall_fr", { pos: [0, 1.8, 6.6], look: [0, 1.6, 2.6], fov: 38 }, [{ id: "fr", cast: "FRANCIS_NOSE", at: [0, 0, 2.7], turn: 0.45, expr: "smug" }],
    [{ line: 57, frame: { kind: "close", a: "fr", side: -0.3 }, act: { fr: "chin_up" } }], { setProps: { throne: false, candles: 1.3 } }),
  // L62 Anne already knows how to read people
  S("p_annereads", "hall_fr", HALLX, [{ id: "c1", cast: "COURTIER_B", at: [0.5, 0, 2.4], turn: 0.45, expr: "smug" }, { id: "c2", cast: "COURTIER_C", at: [1.3, 0, 2.4], turn: -0.45, expr: "shock" }, { id: "anne", cast: "ANNE_TEEN", at: [-1.1, 0, 3.0], turn: 0.4, expr: "smug" }],
    [{ line: 62, frame: { kind: "two", a: "anne", b: "c1" }, act: { c1: "whisper", c2: { do: "cheeks", at: 0.6 }, anne: { do: "hand_hip", at: 0.4 } } }], { setProps: { throne: false, candles: 1.2 } }),
  // L63 you learn something else (a rose, a blush)
  S("p_rose", "hall_fr", { pos: [0.2, 1.75, 6.4], look: [0, 1.5, 2.6], fov: 36 }, [{ id: "mary", cast: "MARY_TEEN", at: [0, 0, 2.7], expr: "love" }],
    [{ line: 63, frame: { kind: "close", a: "mary", side: 0.25 }, act: { mary: [{ do: "hold", prop: "rose" }, { do: "sparkle", at: 1.1 }] } }], { setProps: { throne: false, candles: 1.4 } }),
  // L69 his secret girlfriend: a stolen moment in the dusk garden
  S("p_secretgf", "garden", { pos: [0.3, 1.75, 7.0], look: [0, 1.45, 2.6], fov: 38 }, [{ id: "fr", cast: "FRANCIS", at: [0.55, 0, 2.6], turn: -0.35, expr: "love" }, { id: "mary", cast: "MARY", at: [-0.55, 0, 2.6], turn: 0.35, expr: "love" }],
    [{ line: 69, frame: { kind: "two", a: "mary", b: "fr" }, act: { fr: { do: "heart", at: 0.5 }, mary: "giggle" } }], { setProps: { time: "dusk" } }),
  // L93 / L168 the running gag, same framing as L11
  S("p_gag2", "garden", { pos: [0.2, 1.7, 6.4], look: [0, 1.45, 2.6], fov: 36 }, [{ id: "mary", cast: "MARY", at: [0, 0, 2.6], expr: "flat" }],
    [{ line: 93, frame: { kind: "close", a: "mary", side: 0 }, blur: 8 }], { setProps: { spring: true } }),
  S("p_gag3", "chapel", { pos: [0, 1.7, 5.4], look: [0, 1.45, 2.0], fov: 36 }, [{ id: "mary", cast: "MARY_WIDOW", at: [0, 0, 2.2], expr: "happy" }],
    [{ line: 168, frame: { kind: "close", a: "mary", side: 0 }, blur: 8, act: { mary: { do: "giggle", at: 0.6 } } }], { setProps: { dark: true } }),
  // L99 the King's girlfriend: alone in the middle while the court walks past
  S("p_alone2", "hall_en", { pos: [0, 1.8, 8.6], look: [0, 1.4, 2.8], fov: 40 },
    [{ id: "mary", cast: "MARY", at: [0, 0, 3.0], expr: "sad" }, { id: "c1", cast: "COURTIER_A", at: [-3.6, 0, 2.0], turn: 0.5 }, { id: "c2", cast: "COURTIER_B", at: [3.6, 0, 1.8], turn: -0.5 }],
    [{ line: 99, frame: WIDE, act: { c1: { do: "walk", to: [3.8, 0, 2.1], walk: 2.4 }, c2: { do: "walk", to: [-3.8, 0, 1.8], walk: 2.4 } } }],
    { setProps: { throne: false }, extras: [{ n: 4, area: [-5.5, -3.2, 3.6, 5.6], kind: "court", face: [0, 3], seed: 1201 }, { n: 4, area: [3.2, 5.5, 3.6, 5.6], kind: "court", face: [0, 3], seed: 1202 }] }),
  // L101-102 the King's attention ... still, for a while, it's warm
  S("p_warm1", "hall_en", { pos: [0, 1.8, 7.0], look: [0, 1.5, 2.6], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0.55, 0, 2.6], turn: -0.35, expr: "love" }, { id: "mary", cast: "MARY", at: [-0.55, 0, 2.6], turn: 0.35, expr: "love" }],
    [{ line: 101, frame: { kind: "two", a: "mary", b: "henry" }, act: { henry: "sparkle", mary: { do: "giggle", at: 0.6 } } }], { setProps: { throne: false, candles: 1.4 } }),
  S("p_fireside", "room", ROOM, [{ id: "mary", cast: "MARY", at: [2.35, 0, 1.45], turn: 0.4, expr: "love" }, { id: "henry", cast: "HENRY", at: [3.45, 0, 1.45], turn: -0.4, expr: "love" }],
    [{ line: 102, frame: { kind: "cam", cam: { pos: [4.6, 1.5, 4.2], look: [2.85, 1.2, 1.2], fov: 38 }, cam1: { pos: [4.4, 1.5, 3.9], look: [2.85, 1.22, 1.2], fov: 36 } }, act: { henry: { do: "laugh", at: 0.4 }, mary: "giggle" }, overlay: fireGlow }],
    { setProps: { fire: 1.4 }, light: [2.6, 1.0, 0.6] }),
  // L127 his wife? He already has one
  S("p_hiswife", "hall_en", { pos: [0.4, 1.8, 8.2], look: [0.4, 1.5, 2.6], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [-0.3, 0, 2.7], turn: 0.3, expr: "love" }, { id: "cat", cast: "CATHERINE", at: [3.8, 0, 3.0], turn: -0.5, expr: "flat" }],
    [{ line: 127, frame: WIDE, act: { henry: [{ do: "think" }, { do: "cheeks", at: 2.4 }], cat: { do: "walk", to: [1.3, 0, 2.9], walk: 1.6, at: 1.0 } }, overlay: veilBubble }], { setProps: { throne: false } }),
  // L131 no son: Henry kneels by an empty royal cradle
  S("p_emptycradle", "chapel", { pos: [-0.2, 2.0, 6.2], look: [0.1, 0.9, 2.0], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0.6, 0, 2.0], turn: -0.45, expr: "sad" }],
    [{ line: 131, frame: { kind: "cam", cam: { pos: [-0.2, 2.0, 6.2], look: [0.1, 0.9, 2.0], fov: 38 } }, act: { henry: [{ do: "kneel" }, { do: "pray", at: 1.2 }] }, overlay: (_t, cam) => emptyCradle(cam, -0.5, 1.95) }]),
  // L134 very quietly, a letter for a cardinal
  S("p_tiptoe", "hall_en", { pos: [0, 1.8, 7.0], look: [0, 1.5, 2.6], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [-0.55, 0, 2.6], turn: 0.35, expr: "smug" }, { id: "card", cast: "CARDINAL", at: [0.6, 0, 2.6], turn: -0.35, expr: "worried" }],
    [{ line: 134, frame: { kind: "two", a: "henry", b: "card" }, act: { henry: [{ do: "whisper" }, { do: "give", prop: "letter", at: 0.9 }], card: { do: "nod", at: 1.3 } } }], { setProps: { throne: false } }),
  // L135 the most official thing that's ever happened to you
  S("p_official", "room", ROOM, [{ id: "mary", cast: "MARY", at: [0.3, 0, 2.8], expr: "smug" }], [{ line: 135, frame: { kind: "close", a: "mary", side: -0.2 }, act: { mary: { do: "chin_up", at: 0.4 } }, overlay: officialSeal }]),
  // L141 "A ship." - the model on his desk
  S("p_modelship", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "flat" }],
    [{ line: 141, frame: { kind: "cam", cam: { pos: [0.5, 1.45, 3.7], look: [0.0, 1.0, 1.5], fov: 34 } }, act: { dad: { do: "point", at: 0.6 } }, overlay: modelShip }], { setProps: { theme: "boleyn", papers: 1 } }),
  // L144 your boy walks off between Anne and the King
  S("p_ward2", "garden", GARDEN, [{ id: "mary", cast: "MARY_WIDOW", at: [-1.2, 0, 4.4], turn: 0.35, expr: "sad" }, { id: "anne", cast: "ANNE", at: [0.2, 0, 2.9], turn: 0.3 }, { id: "boy", cast: "HENRY_CHILD", at: [0.9, 0, 3.0], turn: 0.3, expr: "sad" }, { id: "henry", cast: "HENRY", at: [1.6, 0, 2.9], turn: 0.3 }],
    [{ line: 144, frame: { kind: "ots", a: "boy", over: "mary" }, act: { anne: { do: "walk", to: [1.8, 0, 1.95], walk: 2.4 }, boy: { do: "walk", to: [2.5, 0, 2.0], walk: 2.4 }, henry: { do: "walk", to: [3.2, 0, 1.95], walk: 2.4 } } }], { setProps: { time: "dusk" } }),
  // L148 "In France, and here."
  S("p_memory", "black", BLACK, [], [{ line: 148, frame: WIDE, overlay: ins((t) => <MemorySplit t={t} />) }]),
  // L155 he cancels the party
  S("p_cancel", "room", ROOM, [{ id: "henry", cast: "HENRY", at: [0.4, 0, 2.8], expr: "angry" }],
    [{ line: 155, frame: { kind: "cam", cam: { pos: [0.4, 1.75, 6.4], look: [0.4, 1.65, 1.0], fov: 40 } }, act: { henry: { do: "stomp", at: 1.5 } }, overlay: prinzBanner }]),
  // L156 a little money and a lot of past
  S("p_purse", "black", BLACK, [], [{ line: 156, frame: WIDE, overlay: ins((t) => <PurseTrunk t={t} />) }]),
  // L159-164 the soldier who keeps getting lost outside your door (new set: a stone corridor in Calais)
  S("p_corr", "calais_corridor", CORR, [{ id: "st", cast: "STAFFORD", at: [3.6, 0, 2.6], turn: -0.3, expr: "smug" }, { id: "mary", cast: "MARY_WIDOW", at: [1.25, 0, 0.8], turn: 0.45, expr: "smug" }],
    [{ line: 159, frame: WIDE, hide: ["mary"], act: { st: { do: "walk", to: [-1.8, 0, 2.6], walk: 2.3 } } },
     { line: 160, frame: WIDE, hide: ["mary"], act: { st: { do: "walk", to: [2.5, 0, 1.9], walk: 1.9 } }, overlay: doorCount },
     { line: 161, frame: { kind: "close", a: "st", side: 0.2 }, hide: ["mary"], act: { st: "hips" }, expr: { st: "happy" } },
     { line: 162, frame: { kind: "ots", a: "st", over: "mary" }, act: { st: "bow" }, expr: { st: "grin" } },
     { line: 163, frame: { kind: "ots", a: "mary", over: "st" }, act: { mary: "hand_hip" }, expr: { mary: "smug" } },
     { line: 164, frame: { kind: "close", a: "st", side: -0.2 }, act: { st: "shrug" }, expr: { st: "grin" } }], { light: [-2.8, 2.1, 0.4] }),
  // L161 younger son
  S("p_heir", "black", BLACK, [], [{ line: 161, frame: WIDE, overlay: ins((t) => <HeirInsert t={t} />) }]),
  // L169 a few months later, you can't hide it
  S("p_belly", "room", ROOM, [{ id: "mary", cast: "MARY_PREG", at: [0.2, 0, 3.0], turn: 0.5, expr: "worried" }],
    [{ line: 169, frame: { kind: "cam", cam: { pos: [0.0, 1.5, 6.6], look: [0.1, 1.05, 2.9], fov: 38 } }, act: { mary: [{ do: "cheeks" }, { do: "sweat", at: 1.1 }] } }]),
  // L174 she writes down what she thinks
  S("p_handletter", "black", BLACK, [], [{ line: 174, frame: WIDE, overlay: ins((t) => <HandLetter t={t} />) }]),
  // L186 they say she cheated on the King, and worse
  S("p_rumours", "hall_en", HALLX, [{ id: "c1", cast: "COURTIER_A", at: [-1.5, 0, 2.7], turn: 0.45, expr: "smug" }, { id: "c2", cast: "COURTIER_B", at: [-0.7, 0, 2.7], turn: -0.45, expr: "shock" },
     { id: "c3", cast: "COURTIER_C", at: [0.8, 0, 2.8], turn: 0.45, expr: "smug" }, { id: "c4", cast: "SUITOR_A", at: [1.6, 0, 2.8], turn: -0.45, expr: "shock" }],
    [{ line: 186, frame: WIDE, act: { c1: "whisper", c2: { do: "cheeks", at: 0.7 }, c3: { do: "whisper", at: 0.3 }, c4: { do: "cheeks", at: 1.0 } } }],
    { setProps: { throne: false }, extras: [{ n: 5, area: [-5.5, 5.5, 4.2, 6.0], kind: "court", face: [0, 2.7], seed: 1301, expr: ["shock", "worried", "smug"] }] }),
  // L193 the only kindness he shows her
  S("p_coldhenry", "hall_en", { pos: [0, 1.8, 6.4], look: [0, 1.6, 2.6], fov: 36 }, [{ id: "henry", cast: "HENRY", at: [0, 0, 2.7], expr: "flat" }],
    [{ line: 193, frame: { kind: "close", a: "henry", side: 0.2 }, act: { henry: "arms_crossed" } }], { setProps: { throne: false } }),
  // L197 your father follows. Still a lord. Still alone.
  S("p_dadend", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "sad" }],
    [{ line: 197, frame: { kind: "cam", cam: { pos: [-1.4, 1.7, 6.4], look: [0, 1.15, 1.2], fov: 38 } }, act: { dad: [{ do: "write" }, { do: "slump", at: 1.6 }] } }], { setProps: { theme: "boleyn", papers: 0.5 } }),
  // L200 the windowsill candle goes out gently
  S("p_candle2", "black", BLACK, [], [{ line: 200, frame: WIDE, overlay: ins((t) => <CandleInsert t={t} out={2.2} warm />) }]),
  // L201 nobody even wrote down where you're buried
  S("p_burial", "black", BLACK, [], [{ line: 201, frame: WIDE, overlay: ins((t) => <DocInsert t={t} title="Burials, 1543" lines={["July ... W. Smyth, farmer", "July ... ________________", "July ... J. Cole, baker"]} seal={false} bg={["#5a5a5a", "#141414"]} />) }]),
  // L203 one of the greatest rulers England ever had: waving at her fleet
  S("p_fleet", "harbor", HARBOR, [{ id: "bess", cast: "ELIZABETH_I", at: [-1.2, 0, 3.2], turn: -0.25, expr: "happy" }],
    [{ line: 203, frame: WIDE, act: { bess: "wave" }, overlay: ins((t) => <Gulls t={t} n={4} />) }], { setProps: { kind: "dover" }, extras: [{ n: 6, area: [-6, 6, 4.6, 6.2], kind: "court", face: [0, 2.8], seed: 1401, expr: ["happy", "grin"] }] }),
  // L207-209 the family tree
  S("p_tree", "black", BLACK, [], [{ line: 207, frame: WIDE, overlay: ins((t, d) => <FamilyTree t={t} dur={d} stage={0} />) }, { line: 208, frame: WIDE, overlay: ins((t, d) => <FamilyTree t={t} dur={d} stage={1} />) },
    { line: 209, frame: WIDE, overlay: ins((t, d) => <FamilyTree t={t} dur={d} stage={2} />) }]),
];

// ================================================================================================ fixes to existing scenes the plan asks for
const recast = (sc: Scene, m: Record<string, string>): Scene => ({ ...sc, actors: sc.actors.map((a) => (m[a.id] ? { ...a, cast: m[a.id] } : a)) });
const moveA = (sc: Scene, m: Record<string, Partial<Actor>>): Scene => ({ ...sc, actors: sc.actors.map((a) => (m[a.id] ? { ...a, ...m[a.id] } : a)) });
const addA = (sc: Scene, ...actors: Actor[]): Scene => ({ ...sc, actors: [...sc.actors, ...actors] });
const beat0 = (sc: Scene, p: Partial<Beat>): Scene => ({ ...sc, beats: sc.beats.map((b, i) => (i === 0 ? { ...b, ...p } : b)) });
const FIX: Record<string, (s: Scene) => Scene> = {
  // Thomas at Henry's elbow, beside the throne (audit 50.2 s: not stacked behind him); the courtiers on the other side
  court: (s) => moveA(s, { dad: { at: [-2.35, 0, 2.2], turn: 0.5 }, c1: { at: [2.2, 0, 3.2], turn: -0.4 }, c2: { at: [3.2, 0, 3.6], turn: -0.4 } }),
  wedding_parents: (s) => moveA(s, { mum: { at: [-0.75, 0, 2.4] }, dad: { at: [0.75, 0, 2.4] }, priest: { at: [0, 0, 1.62] } }),   // priest no longer wedged between them
  french: (s) => ({ ...recast(s, { lord: "ENVOY" }), set: "hall_en", setProps: { throne: false } }),   // Louis must first appear as the French king at L41
  names: (s) => beat0(s, { overlay: tagsBeside([["c1", "SIR JOHN"], ["c2", "LADY ANN"], ["c3", "LORD HAL"]], [0.2, 0.6, 1.0]) }),
  worth: (s) => beat0(moveA(s, { anne: { at: [-0.3, 0, 3.6] }, c1: { at: [-1.6, 0, 2.2] }, c2: { at: [0.85, 0, 1.9] }, c3: { at: [2.1, 0, 2.2] } }),
    { overlay: tagsBeside([["c1", "2 SHILLINGS"], ["c2", "WORTHLESS"], ["c3", "A DUKE?"]], [0.3, 0.65, 1.0]) }),
  nosale: (s) => beat0(s, { act: { s1: [{ do: "shake" }, { do: "facepalm", at: 0.9 }], s2: { do: "shake", at: 0.5 }, s3: { do: "facepalm", at: 0.8 } } }),   // no walk-through merge
  // the family in the chapel aisle (audit 99-122 s: nobody on / inside a pew); mother kneels at the front, clear of the pews
  chapel5am: (s) => moveA(s, { mum: { at: [0.24, 0, 1.35], turn: -0.1 },   /* behind her children in the aisle, never inside a pew */ mary: { at: [-0.45, 0, 3.0], turn: 0.1 }, anne: { at: [0, 0, 3.05], turn: 0 }, george: { at: [0.45, 0, 3.0], turn: -0.1 } }),
  catherine: (s) => ({ ...s, set: "abbey" }), knows: (s) => ({ ...s, set: "abbey" }),          // the Queen's own (pew-less) chapel: nobody cut by a pew
  drone: (s) => beat0(s, { frame: { kind: "cam", cam: { pos: [0, 3.4, 30], look: [0, 4.2, -30], fov: 55 }, cam1: { pos: [0, 4.6, -17], look: [0, 4.6, -30], fov: 44 } } }),   // stop at the gatehouse
  scaffold: (s) => moveA(s, { george: { hide: false } }),                                       // 17 May shows George (each beat hides the other)
  elizabethborn: (s) => ({ ...s, actors: [{ id: "anne", cast: "ANNE_QUEEN", at: [-0.45, 0, 2.9], turn: 0.3, hold: "baby", expr: "happy" }, { id: "henry", cast: "HENRY", at: [0.75, 0, 2.85], turn: -0.35, expr: "angry" }] }),
  // every bedroom is its own room: Louis's French chamber, the Careys' house, Mary's last room at Rochford
  louisdead: (s) => ({ ...s, sleepers: undefined, setProps: { ...(s.setProps ?? {}), window: "#2a3260", theme: "french" } }),
  sweat: (s) => ({ ...s, sleepers: undefined, setProps: { ...(s.setProps ?? {}), theme: "widow" } }),
  death: (s) => ({ ...s, sleepers: undefined, setProps: { ...(s.setProps ?? {}), theme: "royal", window: "#E8B070" } }),
  wake5: (s) => ({ ...s, sleepers: undefined }), early: (s) => ({ ...s, sleepers: undefined }), blanket: (s) => ({ ...s, sleepers: undefined }),
  count: (s) => ({ ...moveA(s, { carey: { at: [0.2, 0, 2.6] } }), set: "room", setProps: {} }),     // the plan keeps the babies' room
  walkin: (s) => addA(s, { id: "anne", cast: "ANNE_CHILD", at: [-2.6, 0, 2.4], turn: 0.4, expr: "smug" }),
  annehelps: (s) => ({ ...s, extras: s.extras?.slice(1) }),                                     // no extras glued behind the sisters
  calais: (s) => ({ ...s, extras: s.extras?.map((e) => ({ ...e, area: [-12, -8.5, -20, -12] as [number, number, number, number] })) }),
  arrest: (s) => beat0(s, { act: { ...(s.beats[0]?.act ?? {}), g1: { do: "walk", to: [-0.9, 0, 3.1], walk: 0.6 }, g2: { do: "walk", to: [0.9, 0, 3.1], walk: 0.6 } } }),
  bff: (s) => ({ ...s, setProps: { ...(s.setProps ?? {}), throne: false } }), aman: (s) => ({ ...s, setProps: { ...(s.setProps ?? {}), throne: false } }),
  hlaugh: (s) => ({ ...s, setProps: { ...(s.setProps ?? {}), throne: false } }), georgelaughs: (s) => ({ ...s, setProps: { ...(s.setProps ?? {}), throne: false } }),
  water: (s) => ({ ...addA(s, { id: "kid", cast: "TOWN_KID", at: [0.9, 0, 3.7], turn: -0.3, expr: "happy" }), wide: { pos: [-0.3, 1.6, 8.2], look: [-0.4, 1.3, 3.0], fov: 40 } }),
  margaret: (s) => recast(s, { g4: "LADY_D" }), maids: (s) => recast(s, { m4: "LADY_D" }), catcourt: (s) => recast(s, { l2: "LADY_D" }), senthome: (s) => recast(s, { l3: "LADY_E" }),
  anneleaves: (s) => recast(s, { mary: "MARY_TEEN", anne: "ANNE_TEEN" }),
  anneout: (s) => addA(s, { id: "mary", cast: "MARY_TEEN", at: [-2.2, 0, 8.4], turn: 0.45, expr: "sad" }),
  henryangry: (s) => addA(s, { id: "br", cast: "BRANDON", at: [-2.5, 0, 2.3], turn: 0.4, expr: "worried" }),
  dance: (s) => recast(s, { mary: "MARY" }), hisrooms: (s) => recast(s, { mary: "MARY" }), haquenee: (s) => recast(s, { mary: "MARY" }),
  home: (s) => ({ ...s, set: "study", wide: STUDY, setProps: { theme: "boleyn", papers: 1 }, actors: [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "flat" }, { id: "mary", cast: "MARY", at: [-1.3, 0, 2.7], turn: 0.4, expr: "sad" }] }),
  rewards: (s) => addA(s, { id: "king", cast: "HENRY", at: [2.0, 0, 3.2], turn: -0.3, expr: "smug" }),
  counting: (s) => addA(s, { id: "mary", cast: "MARY", at: [1.6, 0, 3.8], turn: 0.4, expr: "sad" }),
  annesno: (s) => ({ ...moveA(s, { anne: { at: [-4.4, 0, 2.2] } }), extras: s.extras?.map((e, k) => ({ ...e, seed: (e.seed ?? 1) + 40 + k })) }),   // she sweeps in; re-seeded extras (no ghost pair)
  coronation: (s) => moveA(s, { anne: { at: [-0.4, 0, 4.4] }, mary: { at: [0.6, 0, 5.4], turn: -0.2 } }),   // you walk behind her with the robe
  debts: (s) => ({ ...s, actors: [{ id: "mary", cast: "MARY_WIDOW", at: [-0.4, 0, 2.8], expr: "sad" }, { id: "kc", cast: "CATHERINE_CHILD", at: [-1.05, 0, 3.05], turn: 0.4 }, { id: "kh", cast: "HENRY_CHILD", at: [0.3, 0, 3.1], turn: -0.4 }] }),
  afraid: (s) => addA(s, { id: "henry", cast: "HENRY", at: [1.5, 0, 5.2], turn: -0.5, expr: "laugh" }),   // L104: the speaker is in the shot
  jury: (s) => ({ ...s, setProps: { throne: false, table: true, feast: false }, extras: s.extras?.slice(1) }),  // the judges' bench masks their bodies; nobody glued behind Thomas
  scandal: (s) => addA(s, { id: "king", cast: "HENRY", at: [1.3, 0.4, 1.2], turn: -0.3, expr: "angry" }),
  cutoff: (s) => addA(s, { id: "mum", cast: "ELIZABETH", at: [1.75, 0, 1.6], turn: -0.45, expr: "flat" }),
  rochford: (s) => ({ ...recast(s, { k1: "KID_A", k2: "KID_B" }), extras: undefined }),       // no servant behind Mary
  hever: (s) => ({ ...s, door: (T: number) => ss((T - 84.7) / 1.3) }),                         // the drawbridge comes down on "moat, a drawbridge"
};

/** audit P1 #8 (tiny principals in far wides): a medium shot that frames everyone the shot is about (start + walk targets),
 *  as a fixed camera so desks / pews / tables still mask the bodies behind them */
const midFrame = (sc: Scene, b: Beat): Frame => {
  const hide = new Set(b.hide ?? []), pts: V3[] = [];
  for (const a of sc.actors) {
    if (a.hide || hide.has(a.id)) continue;
    const hy = (CAST[a.cast]?.h ?? 1.6) * 0.837;
    pts.push([a.at[0], a.at[1] + hy, a.at[2]]);
    const spec = b.act?.[a.id];
    for (const o of Array.isArray(spec) ? spec : spec ? [spec] : []) if (typeof o !== "string" && o.do === "walk" && o.to) pts.push([o.to[0], o.to[1] + hy, o.to[2]]);
  }
  if (!pts.length) return b.frame;
  const xs = pts.map((p) => p[0]), n = pts.length, x0 = Math.min(...xs), x1 = Math.max(...xs);
  const my = pts.reduce((u, p) => u + p[1], 0) / n, mz = pts.reduce((u, p) => u + p[2], 0) / n, zmax = Math.max(...pts.map((p) => p[2]));
  const mx = (x0 + x1) / 2, d = Math.min(7.5, Math.max(3.2, (x1 - x0) * 1.15 + 2.4)), cz = Math.max(mz + d, zmax + 2.2);
  return { kind: "cam", cam: { pos: [mx, my + 0.2, cz], look: [mx, my - 0.3, mz], fov: 38 } };
};

// ================================================================================================ the plan
type Row = [number, number, string | number, string, number, Partial<Beat> & { ov?: false; mid?: true }];
const PLAN: Row[] = [
  // <PLAN> generated from km_research/shot_plan.json (cut times nudged so no shot is under 2.0 s)
  [0, 0, 0.0273, "hook_kings", 0, { move: "push", word: W("TWO KINGS", undefined, 64, 0.3, 140), expr: { mary: "love", henry: "love", fr: "love" } }],
  [1, 0, "warship", "p_hookship", 0, { move: "push", word: W("THE MARY BOLEYN", undefined, 56, 0.2) }],
  [2, 1, 0.1159, "hook_sister", 0, { move: "pull", word: W("YOUR SISTER", undefined, 60, 0.25, 140), expr: { anne: "smug", henry: "love", mary: "shock" } }],   // "sister"
  [3, 1, 0.5638, "p_hookson", 0, { move: "panL", word: W("YOUR SON. YOUR PLACE IN HISTORY.", undefined, 40, 0.2), expr: { anne: "smug", boy: "neutral", mary: "sad" } }],   // "son,"
  [4, 2, "And", "hook_wins", 0, { move: "push", word: { ...W("YOU WIN", undefined, 70, 0.6, 175), x: 290 } }],
  [5, 3, "This", "hook_title", 0, { move: "push" }],
  [6, 4, "You're", "drone", 0, { move: "push", label: "c. 1500", word: { ...W("NORFOLK, ENGLAND", undefined, 64, 0.5, 250), until: 2.6 } }],
  [7, 4, 0.6591, "smoke", 0, { move: "panR" }],   // "The"
  [8, 5, -0.0265, "birthroom", 1, { move: "push", expr: { mw: "happy" } }],
  [9, 5, 0.5185, "birthroom", 2, { move: "pull", expr: { dad: "flat" } }],   // "takes"
  [10, 6, -0.2222, "birthroom", 3, { move: "push", word: W("GIRL", undefined, 120, 0.12, 175) }],
  [11, 7, 0.1349, "ledger", 0, { mid: true, move: "push", word: W("THOMAS BOLEYN", undefined, 56, 0.2), expr: { dad: "smug" } }],   // "Thomas"
  [12, 7, "In", "p_ledger", 0, { move: "pull" }],
  [13, 8, -0.0541, "p_scale", 0, { move: "push", word: W("INVESTMENT", undefined, 60, 0.2) }],
  [14, 9, "your", "anneborn", 0, { move: "push", word: W("ANNE", undefined, 56, 0.4, 140), label: "1501", expr: { mary: "worried" } }],
  [15, 10, 0.0102, "lessons", 0, { move: "panR", frame: { kind: "cam", cam: { pos: [-1.1, 1.65, 6.7], look: [-1.5, 1.0, 1.9], fov: 40 } }, act: { tutor: { do: "read", prop: "book" }, mary: { do: "yawn", at: 0.6 }, anne: "nod" } }],
  [16, 10, 0.5888, "aman", 0, { move: "pull", word: W("A MAN", undefined, 64, 0.1, 140), expr: { henry: "love" } }],   // "and"
  [17, 11, -0.0294, "nobody", 0, { move: "push", word: W("NOBODY ASKS", undefined, 60, 0.2), expr: { mary: "shock" } }],
  [18, 12, 0.0366, "court", 0, { mid: true, move: "panL", expr: { king: "grin", dad: "smug" } }],
  [19, 12, "stand", "court", 1, { frame: { kind: "two", a: "dad", b: "king" }, move: "arc", expr: { dad: "grin", king: "laugh" } }],
  [20, 13, -0.01, "french", 0, { move: "push", expr: { dad: "smug", lord: "laugh" }, word: W("PARFAIT!", undefined, 60) }],
  [21, 13, 0.3333, "names", 0, { mid: true, move: "panR", expr: { dad: "grin" } }],   // "forgets"
  [22, 13, "promotion", "promo", 0, { move: "push" }],
  [23, 14, "Your", "parents", 0, { move: "pull", word: W("ELIZABETH HOWARD", undefined, 56, 0.2), expr: { mum: "smug" } }],
  [24, 14, "The", "howards", 0, { move: "push", word: W("THE HOWARDS", undefined, 56, 0.2, 140), expr: { duke: "flat" } }],
  [25, 15, -0.02, "wedding_parents", 0, { move: "arc", expr: { dad: "smug", mum: "happy" } }],
  [26, 15, 0.3545, "p_shop", 0, { move: "panR", word: { ...W("SHOPKEEPERS", undefined, 60, 0.2, 150), x: 292 }, expr: { gp: "happy" }, act: { gp: "present" } }],   // "The"
  [27, 15, "Howards", "howards", 0, { frame: { kind: "close", a: "duke", side: 0.2 }, move: "push", word: W("LORDS", undefined, 64, 0.2), expr: { duke: "smug" }, act: { duke: "chin_up", l1: "bow", l2: "bow" } }],
  [28, 16, 0, "ladder", 0, { move: "push" }],
  [29, 16, "and", "ladder", 0, { move: "pull", overlay: ins((t, d) => <g transform="translate(640 420) scale(1.25) translate(-640 -420)"><LadderInsert t={t + 2.4} dur={d + 2.4} /></g>), word: W("RUNG", undefined, 64, 0.2, 110) }],
  [30, 17, -0.0201, "georgeborn", 0, { move: "push", word: W("GEORGE", undefined, 56, 0.6, 140), label: "c. 1504", expr: { mary: "happy" } }],
  [31, 17, "the", "dadsmile", 0, { move: "pull", expr: { dad: "grin" } }],
  [32, 18, -0.0217, "georgeborn", 1, { frame: { kind: "two", a: "dad", b: "mary" }, move: "push", expr: { dad: "grin", mary: "sad" } }],
  [33, 19, "The", "hever", 0, { move: "push", word: W("HEVER CASTLE", undefined, 60, 0.2, 160) }],
  [34, 19, 0.5689, "hever", 1, { move: "arc", word: W("MOAT + DRAWBRIDGE", undefined, 50, 0.2) }],   // "moat,"
  [35, 19, 0.9122, "p_loan", 0, { move: "push" }],   // "big"
  [36, 20, 0.1292, "wake5", 0, { move: "push", label: "5 AM", frame: BEDCAM2, overlay: bedTwo("closed", "closed") }],   // "five"
  [37, 20, 0.4417, "chapel5am", 0, { mid: true, move: "pull", expr: { mary: "yawn", anne: "flat" } }],   // "Prayers"
  [38, 20, "Then", "breakfast", 0, { move: "panR", expr: { mary: "happy" } }],
  [39, 20, "ale", "breakfast", 1, { move: "push", word: W("ALE", undefined, 64, 0.2), expr: { george: "happy", mary: "laugh" }, act: { mary: "laugh" } }],
  [40, 21, "Water", "water", 0, { frame: WIDE, move: "panL", word: W("WATER = SICK", undefined, 56, 0.2, 140), act: { kid: [{ do: "drink", prop: "cup" }, { do: "giggle", at: 1.4 }] } }],
  [41, 22, 0, "runs", 0, { mid: true, move: "panR", expr: { mum: "angry" } }],
  [42, 22, "everyone", "p_inspect", 0, { move: "push", expr: { mum: "flat", mary: "worried" } }],
  [43, 23, "Chin", "p_inspect", 1, { move: "arc", expr: { mum: "flat", mary: "worried" }, act: { mary: "chin_up" } }],
  [44, 24, 0, "lessons", 0, { move: "push", label: "AGE 5", expr: { mary: "happy", anne: "smug" } }],
  [45, 24, "French", "p_stations", 0, { move: "panR", expr: { mary: "worried", anne: "smug" } }],
  [46, 24, 0.7605, "lessons", 2, { move: "pull", expr: { mary: "shock", anne: "smug" } }],   // "How"
  [47, 25, 0.0179, "walkin", 0, { move: "panL", expr: { mary: "happy" } }],
  [48, 25, "man", "walkin", 1, { frame: { kind: "two", a: "lord", b: "wife" }, move: "arc", expr: { lord: "love", wife: "flat" }, act: { wife: { do: "hold", prop: "hoop" } } }],
  [49, 26, 0, "walkin", 0, { frame: { kind: "close", a: "anne", side: -0.2 }, move: "push", act: { anne: [{ do: "chin_up" }, { do: "curtsy", at: 0.9 }] } }],
  [50, 27, "quicker", "worth", 0, { mid: true, move: "panR", expr: { anne: "smug" } }],
  [51, 28, -0.015, "lessons", 5, { move: "push", expr: { anne: "smug" } }],
  [52, 29, "I", "lessons", 6, { move: "pull", expr: { mary: "happy" } }],
  [53, 29, 0.8427, "lessons", 7, { frame: WIDE, move: "push", expr: { anne: "angry", mary: "happy" }, act: { tutor: "facepalm", anne: { do: "facepalm", at: 0.3 } } }],   // "way."
  [54, 31, 0.0105, "night", 0, { move: "panR" }],
  [55, 31, "whispering", "night", 2, { move: "pull" }],
  [56, 32, 0, "night", 3, { move: "arc", frame: { kind: "cam", cam: { pos: [-1.35, 1.85, 3.45], look: [-2.4, 1.05, 0.95], fov: 40 }, cam1: { pos: [-1.15, 1.8, 3.3], look: [-2.3, 1.05, 0.95], fov: 39 } }, overlay: twoBubbles }],
  [57, 33, 0, "night", 5, { move: "push" }],
  [58, 34, 0, "p_seasons", 0, { move: "push", label: "AGE 12" }],
  [59, 34, "Your", "riderin", 0, { move: "panL" }],
  [60, 34, "It", "anneleaves", 1, { frame: { kind: "two", a: "dad", b: "anne" }, move: "push", act: { dad: [{ do: "walk", to: [-1.0, 0, 2.3], walk: 1.1 }, { do: "give", prop: "letter", at: 1.2 }], anne: { do: "cheer", at: 1.7 } } }],
  [61, 35, "royal", "mapNL", 0, { move: "pull" }],
  [62, 35, "best", "margaret", 0, { mid: true, move: "panR", word: W("FINISHING SCHOOL", undefined, 50, 0.2, 140), expr: { g1: "smug" } }],
  [63, 36, 0, "anneleaves", 2, { move: "push", expr: { mary: "sad" } }],
  [64, 37, -0.014, "anneleaves", 3, { frame: { kind: "close", a: "dad" }, move: "pull", expr: { dad: "flat" }, act: { dad: "point" } }],
  [65, 37, 0.4651, "anneleaves", 4, { frame: { kind: "two", a: "dad", b: "mary" }, move: "arc", expr: { dad: "flat", mary: "worried" } }],   // "better"
  [66, 38, 0, "anneout", 0, { move: "panL", act: { mary: "wave" }, expr: { mary: "sad" } }],
  [67, 38, "You", "alone", 0, { move: "push" }],
  [68, 39, 0.5685, "alone", 0, { move: "pull", frame: { kind: "cam", cam: { pos: [-2.55, 1.72, 3.1], look: [-2.6, 1.2, 0.6], fov: 26 } } }],   // "You"
  [69, 40, "A", "useyou", 0, { move: "push", expr: { dad: "smug" } }],
  [70, 41, 0, "dover", 0, { move: "push", label: "1514" }],
  [71, 41, "Princess", "dover", 0, { frame: { kind: "close", a: "mt" }, move: "pull", word: W("PRINCESS MARY TUDOR", undefined, 50, 0.2), expr: { mt: "happy" }, act: { mt: "clasp", mary: "clasp", l1: "clasp", l2: "clasp" } }],
  [72, 41, "France", "mapFR", 0, { move: "push" }],
  [73, 41, "Louis", "frcourt", 2, { frame: { kind: "two", a: "louis", b: "mt" }, move: "arc", overlay: ageGap, expr: { louis: "sad", mt: "worried" } }],
  [74, 42, "and", "tombs", 0, { move: "push" }],
  [75, 43, 0, "p_dovergift", 0, { move: "pull", expr: { dad: "smug", mary: "happy" }, act: { dad: "present", mary: "curtsy" } }],
  [76, 43, "It's", "maids", 0, { mid: true, move: "panR", word: W("BEST JOB IN EUROPE", undefined, 50, 0.5, 140), expr: { mary: "happy" } }],
  [77, 44, -0.0146, "train", 0, { move: "panL", expr: { mary: "worried" } }],
  [78, 44, "in", "frcourt", 6, { move: "push", expr: { mary: "happy" }, act: { mary: [{ do: "giggle" }, { do: "yawn", at: 1.5 }] } }],
  [79, 45, -0.0216, "wedding", 0, { move: "push", label: "OCT 1514" }],
  [80, 45, 0.4736, "wedding", 1, { move: "panR", act: { helper: "present", louis: "sweat" } }],   // "The"
  [81, 46, 0, "louisdead", 0, { move: "push", label: "3 MONTHS LATER", frame: BEDCAM, overlay: bedOne({ x: -2.3, hair: "#D8D8D8", eyes: "closed", mouth: "flat", brows: "flat", man: { beard: "#E8E4DC", crown: true } }, false, QUILTS.french) }],
  [82, 47, 0, "whispers", 0, { move: "push", word: W("WORE HIM OUT", undefined, 54, 0.6, 140), expr: { c1: "smug", c2: "shock" } }],
  [83, 47, "out", "whispers", 0, { mid: true, move: "panL", act: { mt: { do: "walk", to: [-3.2, 0, 2.4], walk: 2.2 }, c1: { do: "curtsy", at: 0.8 }, c2: { do: "curtsy", at: 0.9 } }, expr: { c1: "happy", c2: "happy" } }],
  [84, 48, 0, "whispers", 1, { move: "push", expr: { mary: "worried" } }],
  [85, 49, 0, "secretwed", 0, { move: "pull", word: W("SECRETLY", undefined, 60, 0.2, 140), label: "2 MONTHS LATER", expr: { mt: "worried" } }],
  [86, 49, "marries", "secretwed", 0, { frame: { kind: "two", a: "mt", b: "br" }, move: "push", act: { mt: "clasp", br: "clasp", pr: "pray" } }],
  [87, 49, "Charles", "bff", 0, { move: "arc", word: W("CHARLES BRANDON", undefined, 56, 0.2), expr: { henry: "laugh", br: "grin" }, act: { henry: "hug" } }],
  [88, 50, 0, "unaware", 0, { move: "push", expr: { henry: "happy" } }],
  [89, 51, -0.0187, "henryangry", 0, { move: "pull", act: { king: [{ do: "stomp" }, { do: "stomp", at: 1.1 }] }, expr: { king: "angry" } }],
  [90, 51, 0.3657, "fine", 0, { move: "push" }],   // "pay"
  [91, 51, 0.8601, "henryangry", 1, { frame: { kind: "two", a: "king", b: "br" }, move: "arc", expr: { king: "laugh", br: "happy" }, act: { king: "laugh", br: "bow" } }],   // "forgives"
  [92, 52, 0.2569, "lovers", 0, { mid: true, move: "panR", expr: { mt: "love", mary: "love" } }],   // "princess"
  [93, 52, 0.702, "p_gardenmary", 0, { move: "push", expr: { mary: "love" }, act: { mary: "heart" } }],   // "so"
  [94, 53, 0.0167, "princess", 0, { move: "pull", word: W("A PRINCESS", undefined, 56, 0.05, 140), expr: { mt: "smug" } }],
  [95, 53, 0.7167, "p_gardenmary", 1, { move: "push", word: W("A BOLEYN", undefined, 64, 0.2), expr: { mary: "flat" } }],   // "and"
  [96, 54, 0.033, "senthome", 0, { mid: true, move: "panL" }],
  [97, 54, 0.6044, "senthome", 1, { move: "push", expr: { dad: "flat", mary: "shock" } }],   // "father"
  [98, 55, 0.0476, "senthome", 2, { move: "pull", expr: { dad: "flat" } }],
  [99, 56, 0, "mapparis", 0, { move: "push", label: "1515" }],
  [100, 56, "new", "francis", 0, { move: "panR", word: W("FRANCIS I", undefined, 60, 0.4, 150), expr: { fr: "smug" } }],
  [101, 57, 0, "francis", 1, { move: "push", ov: false, expr: { fr: "wink" } }],
  [102, 57, 0.2718, "p_nose", 0, { move: "arc", expr: { fr: "smug" } }],   // "and"
  [103, 57, "call", "bignose", 0, { mid: true, move: "panL", word: W("THE BIG NOSE KING", undefined, 50, 0.2), expr: { c1: "laugh" } }],
  [104, 58, "His", "fashion", 0, { mid: true, move: "panR" }],
  [105, 58, "That", "fashion", 1, { move: "push", word: W("DANGEROUS", undefined, 60, 0.2, 140), expr: { d3: "smug" } }],
  [106, 59, "Here", "francis", 3, { mid: true, move: "panL", act: { c1: { do: "hold", prop: "fan" }, c2: "whisper", c3: { do: "hold", prop: "fan" } }, expr: { c1: "smug", c2: "smug", c3: "smug" } }],
  [107, 59, "and", "secretprice", 0, { move: "push", word: W("EVERY SECRET HAS A PRICE", undefined, 44, 0.3, 140), expr: { b: "smug" } }],
  [108, 60, "Soon", "annearrives", 0, { mid: true, move: "panR", expr: { anne: "smug" } }],
  [109, 60, "wife", "claude", 0, { move: "push", word: W("QUEEN CLAUDE", undefined, 56, 0.2, 140), expr: { cl: "happy" } }],
  [110, 61, "She", "claude", 0, { frame: { kind: "close", a: "cl" }, move: "pull", act: { cl: "pray" } }],
  [111, 61, 0.4496, "claude", 1, { move: "push", word: W("PREGNANT. AGAIN.", undefined, 52, 0.2, 140), expr: { cl: "happy" } }],   // "she's"
  [112, 61, 0.7158, "claude", 2, { frame: { kind: "two", a: "l1", b: "l2" }, move: "pull", act: { l1: "clasp", l2: "clasp" } }],   // "Her"
  [113, 62, "Anne", "p_annereads", 0, { move: "push", expr: { anne: "smug" } }],
  [114, 62, 0.4365, "fourno", 0, { move: "pull", expr: { anne: "smug" } }],   // "to"
  [115, 62, 0.7034, "fourno", 1, { mid: true, move: "panR", expr: { anne: "smug" }, overlay: count4 }],   // "to"
  [116, 63, -0.0583, "p_rose", 0, { move: "push", expr: { mary: "love" } }],
  [117, 64, 0.1376, "dance", 0, { mid: true, move: "panL", label: "AGE 18", expr: { mary: "happy", fr: "smug" } }],   // "18"
  [118, 65, "Miss", "dance", 1, { move: "push", expr: { fr: "smug" } }],
  [119, 66, "Is", "dance", 2, { move: "pull", expr: { mary: "love" } }],
  [120, 67, "Tonight", "dance", 3, { move: "push", expr: { fr: "wink" } }],
  [121, 68, -0.0196, "invite", 0, { move: "arc", expr: { mary: "worried", page: "flat" } }],
  [122, 68, "don't", "hisrooms", 0, { move: "push", word: W("NOBODY SAYS NO", undefined, 54, 0.6, 150), expr: { mary: "worried" } }],
  [123, 69, "For", "p_secretgf", 0, { move: "pull", label: "A FEW MONTHS", expr: { fr: "love" }, act: { mary: "giggle" } }],
  [124, 69, "Then", "braggart", 0, { mid: true, move: "panR", expr: { fr: "grin", c1: "laugh" } }],
  [125, 70, -0.0088, "haquenee", 0, { move: "push" }],
  [126, 70, 0.4469, "haquenee", 1, { frame: { kind: "close", a: "fr", side: 0.3 }, move: "pull", act: { fr: "laugh" } }],   // "laugh"
  [127, 71, -4.7778, "haquenee", 1, { move: "push", expr: { fr: "laugh" }, word: W("MA HAQUENÉE!", undefined, 70, 0.2) }],
  [128, 72, "Everyone", "haquenee", 2, { mid: true, move: "panL", expr: { c1: "laugh", c2: "laugh" } }],
  [129, 72, 0.3537, "haquenee", 3, { frame: { kind: "two", a: "mary", b: "c2" }, move: "push", act: { mary: "laugh" }, expr: { mary: "laugh" } }],   // "because"
  [130, 72, 0.6677, "haquenee", 3, { move: "pull", expr: { mary: "worried" } }],   // "You"
  [131, 73, "Anne", "haquenee", 4, { move: "push" }],
  [132, 74, "By", "nickname", 0, { mid: true, move: "panR", label: "AGE 19", expr: { c1: "smug", mary: "sad" } }],
  [133, 74, 0.6379, "nickname", 0, { frame: { kind: "close", a: "mary" }, move: "pull", overlay: storm, act: { mary: "shrug" }, expr: { mary: "worried" } }],   // "and"
  [134, 75, -0.0026, "mapHome", 0, { move: "push" }],
  [135, 75, 0.3951, "home", 0, { move: "pull", word: W("CAN IT BE FIXED?", undefined, 56, 0.2), expr: { dad: "flat", mary: "sad" }, frame: { kind: "cam", cam: { pos: [-0.7, 1.6, 5.4], look: [-0.6, 1.25, 1.6], fov: 38 } } }],   // "ask"
  [136, 76, "Back", "catcourt", 0, { move: "push", word: W("ENGLAND", undefined, 60, 0.2, 140), label: "1519" }],
  [137, 76, "Queen", "catcourt", 0, { frame: { kind: "close", a: "cat" }, move: "pull", word: W("QUEEN CATHERINE", undefined, 56, 0.2), expr: { cat: "flat" } }],
  [138, 77, "Catherine", "catherine", 1, { mid: true, move: "push", ov: false, act: { cat: "pray", mary: "pray", l1: "pray" } }],
  [139, 77, "and", "hairshirt", 0, { move: "pull" }],
  [140, 78, "You", "catherine", 2, { move: "push", expr: { cat: "flat" } }],
  [141, 79, "Yes", "catherine", 3, { move: "pull", expr: { mary: "worried" }, act: { mary: "curtsy" } }],
  [142, 80, "you", "catherine", 4, { move: "push", expr: { cat: "flat" } }],
  [143, 80, 0.7582, "early", 0, { move: "pull", label: "4 AM", frame: { kind: "cam", cam: { pos: [-2.0, 1.8, 4.9], look: [-1.7, 1.15, 1.2], fov: 46 } }, overlay: (t, cam) => bedScene(cam, t, [{ x: -2.3, hair: "#9A4E2A", eyes: t > 0.8 ? "half" : "closed", mouth: t > 0.8 ? "o" : "flat", brows: "sad" }]) }],   // "very"
  [144, 81, 0.1637, "nosale", 0, { mid: true, move: "panL", word: W("HARD TO MARRY OFF", undefined, 50, 0.2), expr: { s1: "shock", mary: "worried" } }],   // "French"
  [145, 81, 0.6906, "fastdad", 0, { move: "push", expr: { dad: "flat" } }],   // "So,"
  [146, 82, 0.0304, "careywed", 0, { move: "push", word: W("WILLIAM CAREY", undefined, 56, 0.2), label: "1520", expr: { mary: "flat", carey: "happy" } }],
  [147, 82, "a", "cousin", 0, { move: "pull", act: { carey: "bow", henry: "nod" } }],
  [148, 83, -0.0179, "wedding2", 1, { frame: { kind: "two", a: "mary", b: "carey" }, move: "push", ov: false, expr: { carey: "happy" }, act: { carey: "wave" } }],
  [149, 83, 0.3513, "cousin", 0, { move: "arc", word: W("THE KING'S COUSIN", undefined, 50, 0.2), expr: { henry: "grin", carey: "happy" }, overlay: familyLine }],   // "he's"
  [150, 83, 0.7204, "wedding2", 1, { move: "push", ov: false, expr: { carey: "flat" } }],   // "court,"
  [151, 84, "I", "wedding2", 2, { frame: { kind: "two", a: "carey", b: "mary" }, move: "arc", expr: { carey: "happy", mary: "smug" } }],
  [152, 86, "Every", "wedding2", 4, { frame: { kind: "ots", a: "carey", over: "mary" }, move: "pull", expr: { carey: "happy" }, act: { carey: "hold" } }],
  [153, 87, "The", "wedding2", 5, { mid: true, move: "push", act: { mary: "curtsy", carey: "bow", dad: "bow", king: "hips" } }],
  [154, 87, "His", "gift", 0, { move: "pull" }],
  [155, 88, "That's", "cow", 0, { move: "push", word: W("= ONE GOOD COW", undefined, 56, 0.2, 140) }],
  [156, 88, "And", "wedding2", 7, { move: "panR", expr: { king: "love", mary: "happy" }, act: { mary: "dance" } }],
  [157, 88, 0.7424, "wedding2", 6, { move: "push", word: W("THE WHOLE FARM", undefined, 56, 0.2), act: { king: "toast" }, expr: { king: "smug" } }],   // "wants"
  [158, 89, -0.0094, "chateau", 0, { move: "panR", label: "1522" }],
  [159, 89, 0.5725, "poster", 0, { move: "pull", overlay: ins((t) => <Playbill t={t} />) }],   // "play"
  [160, 90, "ladies", "chateau", 1, { frame: WIDE, move: "panR", act: { anne: "hand_hip", mary: "wave" } }],
  [161, 90, 0.763, "chateau", 1, { move: "push", word: W("PERSEVERANCE", undefined, 56, 0.6, 160), expr: { anne: "smug" } }],   // "and"
  [162, 91, "You", "chateau", 2, { move: "pull", word: W("KINDNESS", undefined, 60, 0.2, 160), expr: { mary: "happy" } }],
  [163, 91, 0.5389, "chateau", 3, { move: "panL", frame: { kind: "cam", cam: { pos: [4.9, 1.75, 8.6], look: [3.2, 1.35, 3.8], fov: 40 } }, act: { king: "hips" } }],   // "plays"
  [164, 92, "attacks", "chateau", 4, { frame: WIDE, move: "push", act: { king: [{ do: "cheer" }, { do: "point", at: 0.6 }] }, overlay: pelt }],
  [165, 92, "That", "chase", 0, { mid: true, move: "panR", label: "SPRING 1522", expr: { henry: "love" } }],
  [166, 93, -0.0647, "p_gag2", 0, { move: "push", word: W("NOBODY ASKS", undefined, 60, 0.2), expr: { mary: "shock" } }],
  [167, 93, 0.6763, "husbandshrug", 0, { move: "pull", expr: { carey: "flat" } }],   // "of"
  [168, 94, 0.1935, "rewards", 0, { frame: { kind: "two", a: "carey", b: "king" }, move: "panL", act: { carey: [{ do: "bow" }, { do: "walk", to: [-2.3, 0, 3.6], walk: 1.3, at: 0.5 }], king: { do: "walk", to: [2.2, 0, 3.8], walk: 1.4, at: 0.3 } } }],   // "steps"
  [169, 94, 0.8581, "rehearse", 0, { mid: true, move: "push", word: W("PRACTISED", undefined, 60, 0.2), expr: { carey: "flat" } }],   // "it's"
  [170, 95, "land", "lands", 0, { move: "pull" }],
  [171, 95, "Your", "treasurer", 0, { mid: true, move: "push", word: W("THE KING'S MONEY MAN", undefined, 56, 0.2, 140), expr: { dad: "smug" } }],
  [172, 96, "The", "warship", 0, { move: "push", word: W("THE MARY BOLEYN", undefined, 60, 0.2, 140), expr: { mary: "shock" }, overlay: (t, cam) => <g>{shipName(cam)}<Gulls t={t} n={3} /></g> }],
  [173, 97, "A", "warship", 1, { move: "pull", expr: { mary: "shock" } }],
  [174, 98, "It's", "warship", 2, { move: "arc", expr: { anne: "smug", mary: "happy" } }],
  [175, 99, "Here's", "p_alone2", 0, { move: "push", expr: { mary: "worried" } }],
  [176, 99, "no", "contract", 0, { move: "pull" }],
  [177, 100, "Every", "rewards", 4, { mid: true, move: "push", ov: false, expr: { king: "grin", mary: "flat" }, act: { king: "give" } }],
  [178, 100, 0.5221, "men", 2, { move: "push", frame: { kind: "cam", cam: { pos: [0, 1.75, 7.6], look: [0, 1.4, 2.5], fov: 40 }, cam1: { pos: [0, 1.72, 7.1], look: [0, 1.42, 2.5], fov: 40 } }, overlay: menWords, act: { carey: [{ do: "purse" }, { do: "cheer", at: 2.1 }], dad: { do: "hold", prop: "coin", at: 0.9 }, george: { do: "toast", prop: "goblet", at: 1.9 } } }],   // "Her"
  [179, 101, "She", "p_warm1", 0, { move: "push", expr: { henry: "love", mary: "love" } }],
  [180, 101, "like", "candle", 0, { move: "push", overlay: ins((t) => <CandleInsert t={t} out={2.78} warm />) }],
  [181, 102, "Still", "p_fireside", 0, { move: "pull", expr: { henry: "laugh", mary: "laugh" }, act: { henry: "laugh", mary: "laugh" } }],
  [182, 103, "Henry", "henry", 0, { mid: true, move: "arc", word: W("BIG. GOLDEN. LOUD.", undefined, 50, 0.2), ov: false, act: { king: [{ do: "laugh" }, { do: "lute", at: 3.32 }] } }],
  [183, 103, 0.5541, "joust", 0, { move: "panR" }],   // "he"
  [184, 103, "whole", "hlaugh", 0, { move: "push", expr: { henry: "laugh" } }],
  [185, 104, "Mistress", "henry", 1, { move: "pull", expr: { king: "grin" } }],
  [186, 104, "You're", "afraid", 0, { move: "push", frame: { kind: "ots", a: "c2", over: "henry" }, expr: { c1: "worried", c2: "worried", henry: "laugh" } }],
  [187, 105, "I'm", "henry", 2, { move: "push", expr: { mary: "worried" }, act: { mary: "sweat" } }],
  [188, 106, "Then", "henry", 3, { move: "pull", expr: { king: "laugh" } }],
  [189, 107, "He", "ride", 0, { move: "panR", word: W("GREENWICH", undefined, 56, 0.4, 140) }],
  [190, 107, 0.3811, "cards", 0, { move: "push", expr: { henry: "smug" }, word: W("CHEATS", undefined, 56, 0.1) }],   // "He"
  [191, 107, 0.7541, "cards", 2, { move: "pull", word: W("ONCE.", undefined, 60, 0.1, 140), expr: { mary: "laugh" } }],   // "He"
  [192, 108, 0.0207, "parcel", 0, { move: "push" }],
  [193, 108, 0.6129, "deerpark", 0, { frame: { kind: "two", a: "king", b: "mary" }, move: "pull", word: W("CHOSEN", undefined, 70, 0.6, 160), expr: { king: "love", mary: "love" } }],   // "This"
  [194, 109, -0.05, "watching", 0, { mid: true, move: "panL", expr: { cat: "flat" } }],
  [195, 109, 0.5937, "knows", 0, { move: "push", expr: { cat: "flat" } }],   // "The"
  [196, 110, 0.057, "knows", 1, { mid: true, move: "pull" }],
  [197, 110, "stay", "knows", 1, { frame: { kind: "two", a: "cat", b: "mary" }, move: "push", act: { cat: "clasp" } }],
  [198, 111, "My", "knows", 2, { move: "pull", expr: { cat: "flat" } }],
  [199, 111, "He", "knows", 2, { frame: { kind: "close", a: "cat" }, move: "push", expr: { cat: "sad" } }],
  [200, 112, "I", "knows", 3, { move: "pull", expr: { mary: "worried" } }],
  [201, 113, "You", "knows", 4, { move: "push", expr: { cat: "sad" } }],
  [202, 114, "That's", "knows", 5, { frame: { kind: "two", a: "cat", b: "mary" }, move: "pull", expr: { cat: "sad", mary: "sad" } }],
  [203, 115, "He's", "permanent", 0, { move: "push", expr: { king: "happy" } }],
  [204, 115, "and", "walksoff", 0, { mid: true, move: "panL", word: W("NOT FOREVER", undefined, 60, 0.2), expr: { mary: "sad" } }],
  [205, 116, "In", "babies", 0, { move: "push", label: "1524", ov: false, expr: { mary: "happy", carey: "happy" }, act: { mary: "cradle" }, word: W("A GIRL: CATHERINE", undefined, 50, 0.2) }],
  [206, 116, "Two", "babies", 0, { frame: { kind: "close", a: "mary" }, move: "pull", label: "1526", ov: false, expr: { carey: "worried" }, word: W("A BOY: HENRY", undefined, 52, 0.2) }],
  [207, 117, -0.088, "count", 0, { move: "push", expr: { carey: "worried" } }],
  [208, 117, 0.5006, "count", 0, { move: "pull", ov: false, act: { carey: "shrug" }, expr: { carey: "flat" } }],   // "then"
  [209, 118, -0.021, "counting", 0, { mid: true, move: "panR", act: { c1: "think", c2: "think" } }],
  [210, 118, 0.6148, "counting", 0, { move: "push", expr: { c2: "shock", c1: "shock" } }],   // "Nobody"
  [211, 119, 0.1846, "counting", 1, { frame: { kind: "ots", a: "mary", over: "king" }, move: "pull", expr: { mary: "love", king: "flat" } }],
  [212, 120, "He's", "annesno", 0, { mid: true, move: "push", ov: false, act: { anne: { do: "walk", to: [-0.6, 0, 3.4], walk: 2.0 } } }],
  [213, 121, "and", "annesno", 0, { frame: { kind: "two", a: "mary", b: "anne" }, move: "arc", ov: false, expr: { mary: "flat", anne: "smug" } }],
  [214, 121, "Sharp", "annesno", 0, { frame: { kind: "close", a: "anne", side: 0.2 }, move: "pull", word: W("SHARP. CAREFUL. UNCATCHABLE.", undefined, 46, 0.2), ov: false, expr: { anne: "smug" } }],
  [215, 122, "Henry", "gifts", 0, { frame: WIDE, move: "panR", act: { page: [{ do: "give", prop: "letter" }, { do: "give", prop: "ring", at: 1.82 }] } }],
  [216, 122, 0.5931, "deergift", 0, { mid: true, move: "push", word: W("A DEER", undefined, 56, 0.1, 140), act: { man: [{ do: "walk", to: [0.9, 0, 2.9], walk: 1.6 }, { do: "walk", to: [3.8, 0, 3.0], walk: 1.3, at: 3.4 }], anne: { do: "shake", at: 3.1 } }, overlay: deerBack }],   // "He"
  [217, 124, "I", "annesno", 2, { move: "pull", expr: { anne: "flat" } }],
  [218, 124, 0.6416, "annesno", 2, { frame: { kind: "close", a: "anne" }, move: "push", expr: { anne: "flat" } }],   // "I"
  [219, 125, "She's", "annesno", 3, { move: "pull", expr: { mary: "shock" } }],
  [220, 126, "Nobody", "annesno", 4, { move: "push", expr: { king: "shock" } }],
  [221, 126, "It", "mad", 0, { mid: true, move: "panR", expr: { henry: "angry" } }],
  [222, 127, "girlfriend", "mad", 0, { frame: { kind: "close", a: "henry" }, move: "push", ov: false }],
  [223, 127, 0.8714, "p_hiswife", 0, { move: "pull", expr: { henry: "love", cat: "angry" }, word: { ...W("HIS WIFE?", undefined, 56, 0.2, 110), x: 920 } }],   // "His"
  [224, 129, "So", "matter", 0, { move: "push", word: W("THE KING'S GREAT MATTER", undefined, 54, 0.3, 150), label: "1527" }],
  [225, 130, "Henry", "matter", 1, { frame: { kind: "two", a: "king", b: "cat" }, move: "arc", word: W("NEVER REAL", undefined, 60, 0.2), expr: { king: "angry", cat: "shock" } }],
  [226, 130, "because", "arthur", 0, { move: "push" }],
  [227, 131, "The", "bible", 0, { move: "pull", word: W("THE BIBLE SAYS: NO", undefined, 50, 0.2), expr: { henry: "angry" } }],
  [228, 131, 0.6272, "p_emptycradle", 0, { move: "push", word: W("NO SON", undefined, 64, 0.2), expr: { henry: "sad" }, act: { henry: "cradle" } }],   // "That's"
  [229, 132, "But", "bible", 2, { move: "pull", expr: { pr: "shock" } }],
  [230, 132, "man", "triangle", 0, { move: "push", overlay: ins((t) => <TriangleInsert t={t} stamp={99} />) }],
  [231, 133, "So", "triangle", 0, { move: "pull", overlay: ins((t) => <TriangleInsert t={t + 3.2} stamp={4.3} />) }],
  [232, 133, 0.7837, "matter", 2, { move: "push", word: W("BECAUSE OF YOU", undefined, 60, 0.5, 160), expr: { mary: "shock" } }],   // "because"
  [233, 134, 0.1771, "p_tiptoe", 0, { move: "panL", expr: { henry: "smug" }, act: { henry: "whisper" } }],   // "very"
  [234, 134, "pope", "pope", 0, { mid: true, move: "push", word: W("THE POPE", undefined, 56, 0.2, 140), expr: { pope: "shock" } }],
  [235, 135, "You're", "dispens", 0, { move: "pull", word: W("THAT'S YOU", undefined, 50, 0.4, 96) }],
  [236, 135, "It's", "p_official", 0, { move: "push", expr: { mary: "happy" } }],
  [237, 136, "Then", "plague", 0, { move: "push", word: W("LONDON", undefined, 60, 0.4, 140), label: "SUMMER 1528" }],
  [238, 136, "fever", "plague", 1, { move: "panL", word: W("THE SWEATING SICKNESS", undefined, 50, 0.2), frame: { kind: "cam", cam: { pos: [-1.9, 1.6, 7.6], look: [-0.6, 1.2, 3.2], fov: 40 } }, act: { a: [{ do: "sweat" }, { do: "slump", at: 1.2 }] } }],
  [239, 137, "You", "merry", 0, { move: "push", word: W("HAPPY AT LUNCH... DEAD BY DINNER", undefined, 40, 0.2), expr: { g3: "laugh" } }],
  [240, 138, -0.0605, "sweat", 1, { move: "pull", label: "MONDAY", frame: BEDCAM, overlay: bedOne({ x: -2.3, hair: "#3A2A20", eyes: "half", mouth: "o", brows: "sad", man: {} }, true, QUILTS.teal) }],
  [241, 138, 0.5384, "widow", 0, { move: "push", label: "TUESDAY", expr: { mary: "cry" } }],   // "By"
  [242, 139, 0.0146, "debts", 0, { move: "pull", ov: false, frame: { kind: "cam", cam: { pos: [-0.5, 1.45, 6.6], look: [-0.45, 1.0, 2.8], fov: 40 } }, act: { kc: "hug", kh: "hug", mary: "slump" } }],
  [243, 139, 0.5933, "debtsdoc", 0, { move: "push" }],   // "debts,"
  [244, 140, 0.2054, "nolookup", 0, { mid: true, move: "pull", expr: { dad: "flat", mary: "worried" } }],   // "go"
  [245, 141, "You", "nolookup", 1, { move: "push", expr: { dad: "flat" } }],
  [246, 141, 0.4892, "nolookup", 3, { move: "pull", expr: { dad: "angry" } }],   // "And"
  [247, 141, "A", "p_modelship", 0, { move: "push", word: W("A SHIP.", undefined, 64, 0.2) }],
  [248, 142, 0.249, "annehelps", 0, { frame: { kind: "two", a: "anne", b: "mary" }, move: "arc", expr: { anne: "flat", mary: "sad" } }],   // "Anne"
  [249, 142, 0.7854, "pension", 0, { move: "pull" }],   // "100"
  [250, 143, 0.1708, "ward", 0, { mid: true, move: "panR", expr: { anne: "smug", mary: "sad" } }],   // "takes"
  [251, 143, 0.6481, "ward", 0, { frame: { kind: "close", a: "anne" }, move: "push", act: { anne: "present" } }],   // "To"
  [252, 144, "You", "ward", 0, { frame: { kind: "close", a: "mary" }, move: "pull", expr: { mary: "sad" } }],
  [253, 144, "belongs", "p_ward2", 0, { move: "push", expr: { mary: "cry" }, act: { mary: "cry" } }],
  [254, 145, "That", "sisters", 0, { move: "pull" }],
  [255, 145, "For", "sisters", 1, { move: "push" }],
  [256, 146, -0.0556, "sisters", 2, { move: "pull" }],
  [257, 147, 0.1071, "sisters", 3, { move: "push" }],
  [258, 148, "him", "sisters", 4, { move: "pull" }],
  [259, 148, 0.3857, "p_memory", 0, { move: "push" }],   // "France"
  [260, 148, 0.6694, "sisters", 5, { move: "push" }],   // "swore"
  [261, 149, "For", "sisters", 6, { move: "push" }],
  [262, 149, 0.5959, "blanket", 0, { move: "pull", word: W("THE BLANKET THIEF", undefined, 52, 0.1, 140), frame: BEDCAM2, overlay: (t, cam) => <g>{bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: t > 0.6 ? "open" : "closed", mouth: "frown", brows: "sad", len: 0.9 }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", len: 1.45, roll: 6 }])}<rect x={-40} y={-40} width={1360} height={800} fill="#a87a3a" opacity={0.24} /></g> }],   // "The"
  [263, 150, 0.0202, "sisters", 7, { move: "pull" }],
  [264, 150, "and", "powerful", 0, { mid: true, move: "panR", word: W("THE MOST POWERFUL WOMAN", undefined, 46, 0.2), expr: { anne: "smug" } }],
  [265, 151, "Years", "rome", 0, { frame: WIDE, move: "push", label: "1533", expr: { king: "angry" } }],
  [266, 151, 0.4, "rome", 0, { move: "pull", expr: { king: "angry" } }],   // "breaks"
  [267, 151, 0.727, "maprome", 0, { move: "push", overlay: ins((t, d) => <MapInsert t={t} dur={d} view="europe" route={["LONDON", "ROME"]} icon="letter" title="THE CHURCH OF ENGLAND" t0={0.1} />) }],   // "Rome,"
  [268, 152, "Anne", "coronation", 0, { move: "push", word: W("QUEEN ANNE", undefined, 60, 0.4, 150), label: "JUNE 1533", expr: { anne: "smug" } }],
  [269, 152, 0.5833, "coronation", 0, { frame: { kind: "close", a: "anne" }, move: "pull", expr: { anne: "smug" } }],   // "She's"
  [270, 153, "You", "coronation", 1, { frame: { kind: "two", a: "anne", b: "mary" }, move: "panR", expr: { mary: "flat" }, act: { mary: "hold" }, overlay: robeTrain }],
  [271, 153, 0.6435, "procession", 0, { move: "panL", word: W("SILENCE", undefined, 56, 0.4, 140) }],   // "The"
  [272, 154, 0.0159, "elizabethborn", 0, { frame: { kind: "two", a: "anne", b: "henry" }, move: "push", word: W("ELIZABETH", undefined, 64, 0.6, 180), label: "SEPT 1533", ov: false, expr: { anne: "happy" }, act: { henry: "arms_crossed" } }],
  [273, 155, "Henry", "p_cancel", 0, { move: "pull", expr: { henry: "angry" } }],
  [274, 156, "You're", "widow34", 0, { move: "push", label: "AGE 34", expr: { mary: "flat" } }],
  [275, 156, "little", "p_purse", 0, { move: "pull" }],
  [276, 157, "And", "widow34", 1, { move: "push", expr: { mary: "flat" } }],
  [277, 157, 0.6258, "choose", 0, { move: "pull", word: W("YOUR CHOICE", undefined, 56, 0.3, 140), expr: { mary: "happy" } }],   // "you"
  [278, 158, "happens", "calais", 0, { move: "push", word: W("CALAIS", undefined, 64, 0.3, 150) }],
  [279, 158, 0.3166, "mapcalais", 0, { move: "pull", overlay: ins((t, d) => <MapInsert t={t} dur={d} view="kent" route={["LONDON", "DOVER", "CALAIS"]} icon="ship" mark="CALAIS" title="THE LAST PIECE OF FRANCE" t0={0.1} />) }],   // "little"
  [280, 158, 0.6295, "showoff", 0, { move: "panR", expr: { henry: "grin" } }],   // "The"
  [281, 159, -0.0297, "garrison", 0, { mid: true, move: "push", expr: { st: "happy" } }],
  [282, 159, 0.4802, "p_corr", 0, { move: "panL", expr: { st: "happy" } }],   // "reasons"
  [283, 160, -0.0265, "p_corr", 1, { move: "push", expr: { st: "grin" } }],
  [284, 160, 0.5794, "strategy", 0, { frame: { kind: "close", a: "st" }, move: "pull", word: W("A PLAN", undefined, 64, 0.2), ov: false, act: { st: "point_up" }, expr: { st: "smug" } }],   // "a"
  [285, 161, "name", "p_corr", 2, { move: "push", word: W("WILLIAM STAFFORD", undefined, 56, 0.2), expr: { st: "happy" } }],
  [286, 161, 0.378, "p_heir", 0, { move: "pull" }],   // "soldier,"
  [287, 161, "no", "broke", 0, { move: "push", expr: { st: "happy" } }],
  [288, 162, "Sorry", "p_corr", 3, { move: "pull", expr: { st: "worried" }, act: { st: "bow" } }],
  [289, 163, "You've", "p_corr", 4, { move: "push", expr: { mary: "smug" } }],
  [290, 164, "It's", "p_corr", 5, { move: "pull", expr: { st: "flat" } }],
  [291, 165, "I", "calais", 7, { move: "arc", expr: { staff: "worried" } }],
  [292, 166, "Good", "calais", 8, { move: "push", expr: { mary: "happy" } }],
  [293, 166, "It's", "draughts", 0, { move: "pull" }],
  [294, 167, "to", "kind", 0, { move: "push", expr: { st: "happy", mary: "happy" } }],
  [295, 167, 0.5524, "kind", 0, { frame: { kind: "close", a: "st" }, move: "pull", expr: { st: "happy" } }],   // "He"
  [296, 168, -0.0281, "secret", 0, { mid: true, move: "push", word: W("MARRIED. IN SECRET.", undefined, 54, 0.4, 150), expr: { mary: "happy", staff: "happy" } }],
  [297, 168, 0.3187, "p_gag3", 0, { move: "pull", word: W("NOBODY ASKS", undefined, 60, 0.2), expr: { mary: "smug" } }],   // "asks"
  [298, 168, 0.6655, "secret", 2, { frame: { kind: "two", a: "mary", b: "staff" }, move: "push", expr: { mary: "laugh", staff: "love" }, act: { mary: "laugh" } }],   // "time,"
  [299, 169, "A", "p_belly", 0, { move: "pull", label: "A FEW MONTHS LATER", expr: { mary: "worried" } }],
  [300, 169, 0.8207, "p_belly", 0, { frame: { kind: "close", a: "mary" }, move: "push", word: W("PREGNANT", undefined, 64, 0.2), act: { mary: { do: "cheeks", at: 0.3 } }, expr: { mary: "shock" } }],   // "You're"
  [301, 170, 0.2105, "scandal2", 0, { mid: true, move: "panR", word: W("SCANDAL!", undefined, 66, 0.05, 140), expr: { a: "shock", b: "shock" } }],   // "scandal."
  [302, 170, "nobody", "scandal", 0, { frame: { kind: "two", a: "anne", b: "king" }, move: "push", expr: { anne: "angry", king: "angry" } }],
  [303, 171, "Get", "scandal", 1, { move: "pull", expr: { anne: "angry" }, hide: ["king"] }],   // she speaks: show HER
  [304, 171, 0.6889, "scandal", 1, { mid: true, move: "push", act: { mary: { do: "walk", to: [-5.2, 0, 4.8], walk: 1.8 }, c1: "arms_crossed", c2: "arms_crossed" } }],   // "Out"
  [305, 172, 0.1709, "cutoff", 0, { move: "pull", word: W("CUT OFF", undefined, 60, 0.15, 140), expr: { dad: "flat", mum: "flat" }, frame: { kind: "cam", cam: { pos: [0.9, 1.6, 5.0], look: [0.75, 1.3, 1.3], fov: 40 } }, act: { mum: "arms_crossed" } }],   // "cuts"
  [306, 172, 0.72, "georgelaughs", 0, { move: "push", expr: { george: "laugh" } }],   // "Your"
  [307, 173, "So", "letter", 0, { move: "pull", expr: { mary: "flat" } }],
  [308, 173, "king's", "cromwell", 0, { move: "push", word: W("THOMAS CROMWELL", undefined, 52, 0.1, 140), expr: { crom: "flat" }, frame: { kind: "cam", cam: { pos: [0.3, 1.6, 4.6], look: [0, 1.3, 1.0], fov: 38 } } }],
  [309, 174, "It's", "letter", 1, { move: "pull", expr: { mary: "flat" } }],
  [310, 174, "writes", "p_handletter", 0, { move: "push" }],
  [311, 175, "I", "letter", 1, { frame: { kind: "close", a: "mary", side: 0.3 }, move: "pull", ov: false, act: { mary: "write" }, expr: { mary: "love" } }],
  [312, 175, 0.5957, "p_scale", 1, { move: "push" }],   // "greatest"
  [313, 176, "You", "stable", 0, { mid: true, move: "panR", word: W("A RENTED HORSE", undefined, 56, 0.2, 648), expr: { mary: "happy" } }],
  [314, 176, 0.5479, "stable", 0, { frame: { kind: "close", a: "mary" }, move: "push", ov: false, expr: { mary: "worried" }, act: { mary: "purse" } }],   // "because"
  [315, 177, "The", "stable", 1, { move: "pull", expr: { boy: "happy" } }],
  [316, 178, "A", "stable", 2, { move: "push", word: W("A HACKNEY", undefined, 60, 0.05, 140), frame: { kind: "cam", cam: { pos: [-0.4, 1.6, 6.2], look: [0.4, 1.3, 1.8], fov: 40 } }, overlay: oneHorse, act: { boy: "present" }, hide: ["mary", "st"] }],
  [317, 178, 0.3845, "flashfr", 0, { move: "pull", expr: { fr: "laugh" } }],   // "a"
  [318, 178, "can", "stable", 4, { move: "push", word: W("ANYONE CAN RIDE IT. FOR A PRICE.", undefined, 40, 0.2), expr: { mary: "shock" } }],
  [319, 179, "That", "stable", 3, { move: "pull", expr: { mary: "flat" } }],
  [320, 180, "You", "road", 0, { move: "panR", expr: { st: "worried" } }],
  [321, 180, 0.6289, "road", 1, { move: "push", expr: { st: "worried" } }],   // "William"
  [322, 181, 0.0458, "road", 2, { move: "pull", word: W("HOLDING THE REINS", undefined, 50, 0.3, 140), frame: { kind: "cam", cam: { pos: [1.4, 2.1, 8.4], look: [0.0, 1.95, 3.6], fov: 36 }, cam1: { pos: [0.9, 2.1, 7.8], look: [0.2, 2.0, 3.6], fov: 34 } } }],
  [323, 182, -0.0147, "messenger", 0, { move: "panL", label: "1536" }],
  [324, 182, 0.7426, "news", 0, { frame: { kind: "two", a: "mary", b: "staff" }, move: "push", act: { mary: { do: "read", prop: "letter" } } }],   // "in"
  [325, 183, 0.266, "annefalls", 0, { frame: { kind: "two", a: "anne", b: "king" }, move: "pull", word: W("NO SON", undefined, 70, 0.4, 160), expr: { king: "angry", anne: "worried" } }],   // "no"
  [326, 183, 0.7997, "cradles", 0, { move: "push", word: W("TWICE", undefined, 60, 0.1, 140) }],   // "lost"
  [327, 184, 0.2681, "annefalls", 1, { move: "arc", expr: { king: "love", jane: "flat" } }],   // "looking"
  [328, 184, 0.7167, "janeseen", 0, { frame: { kind: "close", a: "jane" }, move: "pull", word: W("JANE SEYMOUR", undefined, 56, 0.1, 140), expr: { jane: "flat" } }],   // "called"
  [329, 185, 0.0249, "arrest", 0, { mid: true, move: "push", word: W("ARRESTED", undefined, 64, 0.2, 140), label: "MAY 1536", expr: { anne: "shock" } }],
  [330, 185, 0.6343, "tower", 0, { move: "pull", word: W("THE TOWER OF LONDON", undefined, 54, 0.5, 150) }],   // "taken"
  [331, 186, 0.019, "p_rumours", 0, { move: "panR", expr: { c2: "shock" }, act: { c1: "whisper", c2: "point" } }],
  [332, 186, "Your", "georgearrest", 0, { move: "push", expr: { george: "shock" } }],
  [333, 187, -0.0219, "jury", 0, { mid: true, move: "pull", expr: { c1: "flat" }, act: { c1: "shake" } }],
  [334, 187, 0.8224, "signed", 0, { move: "push" }],   // "it"
  [335, 188, 0.1983, "jury", 1, { mid: true, move: "panL", expr: { dad: "flat" } }],   // "judges"
  [336, 188, 0.6667, "jury", 3, { move: "push", expr: { dad: "flat" }, frame: { kind: "cam", cam: { pos: [0.25, 1.6, 6.2], look: [0, 1.35, 3.0], fov: 24 } } }],   // "He"
  [337, 189, -0.0063, "jury", 2, { move: "pull", act: { dad: "sweat" }, frame: { kind: "cam", cam: { pos: [-0.3, 1.55, 6.0], look: [0, 1.38, 3.0], fov: 24 } } }],
  [338, 189, 0.3186, "ladder2", 0, { move: "push" }],   // "spent"
  [339, 189, 0.6435, "ladder2", 0, { move: "pull", overlay: ladderDrop }],   // "He"
  [340, 190, "You", "nobodywrites", 0, { frame: WIDE, move: "push", expr: { mary: "worried" } }],
  [341, 191, "George", "scaffold", 0, { move: "push", label: "17 MAY", hide: ["anne"] }],
  [342, 192, -0.0251, "scaffold", 1, { mid: true, move: "pull", label: "19 MAY", expr: { anne: "flat" }, hide: ["george"] }],
  [343, 192, 0.5503, "scaffold", 2, { move: "push", expr: { anne: "sleep" }, hide: ["george"] }],   // "a"
  [344, 193, "Henry", "swordsman", 0, { move: "pull" }],
  [345, 193, "It's", "p_coldhenry", 0, { move: "push", expr: { henry: "flat" } }],
  [346, 194, -0.0516, "scaffold", 3, { move: "push", hide: ["george"], overlay: ins((t) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#000" opacity={0.3 + 0.25 * ss(t / 1.6)} /><Gulls t={t + 2} n={6} y={130} /></g>) }],
  [347, 195, 0.1031, "notthere", 0, { move: "pull", expr: { mary: "sad" } }],   // "not"
  [348, 196, "Eleven", "janewed", 0, { frame: { kind: "two", a: "jane", b: "henry" }, move: "push", label: "11 DAYS LATER", expr: { henry: "grin", jane: "flat" } }],
  [349, 197, "Your", "parents2", 0, { move: "pull", label: "1538", expr: { mum: "dead" } }],
  [350, 197, 0.4078, "p_dadend", 0, { move: "push", label: "1539", expr: { dad: "sad" } }],   // "Your"
  [351, 198, -0.0747, "mapessex", 0, { move: "pull" }],
  [352, 198, "called", "rochford", 0, { move: "push", word: W("ROCHFORD HALL", undefined, 56, 0.4, 150) }],
  [353, 199, 0.1348, "rochford", 1, { mid: true, move: "panR", act: { k1: { do: "walk", to: [-1.4, 0, 8.9], walk: 1.8 }, k2: { do: "walk", to: [-0.6, 0, 9.2], walk: 1.8, at: 0.2 }, mary: "laugh", staff: "laugh" }, overlay: chickens }],   // "chickens."
  [354, 199, 0.6276, "emptyroad", 0, { move: "pull", word: W("NO VISITORS", undefined, 56, 0.3, 140) }],   // "Nobody"
  [355, 200, -0.0038, "death", 0, { move: "push", label: "JULY 1543", frame: BEDCAM, overlay: bedOne({ x: -2.3, hair: "#9A4E2A", eyes: "closed", mouth: "smile", brows: "flat" }, false, QUILTS.olive) }],
  [356, 200, 0.4644, "p_candle2", 0, { move: "pull", label: "c. 43" }],   // "you"
  [357, 201, -0.0084, "portraits", 0, { move: "push" }],
  [358, 201, 0.5092, "p_burial", 0, { move: "pull", word: W("BURIED: ???", undefined, 50, 0.4, 96) }],   // "Nobody"
  [359, 202, 0.0346, "grownkids", 0, { move: "push", word: W("YOUR CHILDREN", undefined, 54, 0.1, 140), expr: { cath: "happy" } }],
  [360, 203, "Anne's", "bess", 0, { move: "push", word: W("ELIZABETH I", undefined, 60, 0.2, 140), label: "1558", expr: { bess: "smug" } }],
  [361, 203, "one", "p_fleet", 0, { move: "panR", expr: { bess: "happy" }, act: { bess: "wave" } }],
  [362, 204, "And", "epilogue", 0, { mid: true, move: "push" }],
  [363, 204, 0.5184, "trusted", 0, { move: "arc", word: W("CATHERINE CAREY", undefined, 50, 0.2, 140), expr: { cath: "happy" } }],   // "Your"
  [364, 205, "Your", "epilogue", 3, { move: "pull", word: W("LORD HUNSDON", undefined, 56, 0.4, 150), expr: { hc: "smug" } }],
  [365, 205, "her", "hunsdon", 0, { move: "panR" }],
  [366, 205, "the", "players", 0, { mid: true, move: "push", word: W("HIS ACTORS", undefined, 60, 0.2), expr: { p1: "laugh" } }],
  [367, 206, "a", "shakes", 0, { mid: true, move: "pull", word: W("WILLIAM SHAKESPEARE", undefined, 54, 0.4, 140), expr: { w: "smug" } }],
  [368, 207, "Elizabeth", "bessno", 0, { mid: true, move: "panL", word: W("NEVER MARRIES", undefined, 54, 0.1, 140), expr: { bess: "smug" } }],
  [369, 207, "Anne's", "p_tree", 0, { move: "push" }],
  [370, 208, "Yours", "p_tree", 1, { move: "pull" }],
  [371, 209, 0.1942, "p_tree", 2, { move: "push" }],   // "your"
  [372, 210, "The", "coronation", 0, { frame: { kind: "close", a: "anne" }, move: "push", expr: { anne: "smug" } }],
  [373, 210, "In", "crown", 0, { move: "pull", expr: { mary: "smug" } }],
  // </PLAN>
];

/** base = every scene of the older passes (patched); returns the scene list the plan asks for, in plan order */
export const buildPlan = (base: Scene[]): Scene[] => {
  const pool = new Map<string, Scene>();
  for (const s of base) { let id = s.id; while (pool.has(id)) id += "2"; pool.set(id, { ...s, id }); }
  for (const s of NEW) pool.set(s.id, s);
  for (const [id, f] of Object.entries(FIX)) { const s = pool.get(id); if (s) pool.set(id, f(s)); }
  const beats = new Map<string, Beat[]>(), order: string[] = [];
  for (const [n, line, cut, id, bi, o] of PLAN) {
    const sc = pool.get(id); if (!sc) throw new Error(`plan #${n}: no scene ${id}`);
    const src = sc.beats[bi]; if (!src) throw new Error(`plan #${n}: ${id} has no beat ${bi}`);
    const { ov, act, expr, mid, ...rest } = o;
    const b: Beat = { ...src };
    delete b.at; delete b.atWord; delete b.word; delete b.label;
    if (ov === false) delete b.overlay;
    Object.assign(b, rest, { line });
    if (typeof cut === "string") b.atWord = cut; else b.at = cut;
    if (act) b.act = { ...(src.act ?? {}), ...act };
    if (expr) b.expr = { ...(src.expr ?? {}), ...expr };
    if (mid) b.frame = midFrame(sc, b);
    if (!beats.has(id)) { beats.set(id, []); order.push(id); }
    beats.get(id)!.push(b);
  }
  // the scene monitor's INSIDE_PROP list: people who were standing inside a bed / desk / cradle / table get a clear spot
  // (the engine used to shove them out, so they jumped or their walks detoured around things and other people)
  const CLEAR: Record<string, Record<string, V3>> = {
    birthroom: { dad: [5.35, 0, 0.78] }, lessons: { tutor: [-2.4, 0, 3.25] }, nobody: { mary: [-1.2, 0, 3.2] }, parents: { dad: [0.3, 0, 3.05] },
    runs: { s1: [-1.3, 0, 3.25], s2: [2.6, 0, 3.35] }, haquenee: { mary: [-1.2, 0, 5.3], anne: [-3.0, 0, 5.2] },
  };
  return order.map((id) => { const sc = { ...pool.get(id)!, beats: beats.get(id)! }; const c = CLEAR[id];
    return c ? { ...sc, actors: sc.actors.map((a) => (c[a.id] ? { ...a, at: c[a.id] } : a)) } : sc; });
};
