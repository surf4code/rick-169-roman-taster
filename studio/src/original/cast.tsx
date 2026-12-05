import React from "react";
import { staticFile, delayRender, continueRender } from "remotion";
import { MikoHead, Mitten, CurlyHair } from "../mikolab/chars";
import type { Brows, Eyes, Mouth, HeadLight } from "../mikolab/chars";
import { talkMouth } from "../bodycount/hoodie";

/**
 * ORIGINAL CAST for "What If You Could See Everyone's Battery?" (plan.md section 6).
 * Every character is SVG in the 1280x720 fg space. (cx, cy) = head centre, r = head radius; every body number is in units of r
 * (Miko construction: shoulders cy+1.1r, half-width 1.15r, ink ~0.05-0.065r #1C1838, mittens 0.2r, arm tubes ~0.42r with a sheen line).
 *
 * Common props (CastProps): t (shot time, s), expr (EXPR key or partial override), talk ([s,e] or list of windows: mouth shape every 0.1 s),
 * blinkAt (1-3-1 frame blinks; auto blinks when omitted), turn / tilt / look / gaze, pose (+ poseAt = time the pose started, for cycles),
 * outfit, full (draw legs + shoes for wides), body=false (head only), light ("day" | "warm" | "cool" | "night" | "dawn" or a HeadLight), dim (0..1 night darkening of the clothes).
 *
 *  You     pose: idle | poke | flex | hold (game box) | controller | wave | whisper | shrug | point | toast | bed | reach | type | peek | zip
 *          outfit: day | pj      phones, tape (blue X on the cup), veins (red-rimmed eyes, s18), pack (school backpack straps, s19)
 *  Dad     pose: stand | door | hardhat | slump | crouch | iron | lunch | tape | doze | wake | controller | offer | basket | rub | write
 *          outfit: work | home   glasses (up | down | none), tapeK
 *  Sister  pose: stand | juice | tantrum | flop | jump | asleep | sit | yawn | hold (hand up to yours, skipping)   outfit: day | onesie  bunny
 *  Friend  pose: idle | wave | laugh | thumbs | lean
 *  Teacher pose: stand | yawn | marker | mug
 *  Cat     (prop) pose: loaf | stretch, eyes, tailAt, twitchAt, rim
 *  Classmate (extras, s14) hair: bun | buzz | braids | cap | curly | bob | spiky, hairColor, shirt, accent, back, pose: idle | hand | doodle
 *  Extra expressions: eager, proud, sheepish, puff (cheek exhale), stare.
 * Dad's head should be 1.08x the kid's r, the sister's 0.82x, at the same framing (the caller picks r).
 */

if (typeof document !== "undefined" && !(document as any).__mikoNum) {
  (document as any).__mikoNum = true;
  const hnd = delayRender("MikoNum font");
  const ff = new FontFace("MikoNum", `url(${staticFile("fonts/Poppins-Bold.ttf")})`, { weight: "700" });
  ff.load().then((f) => { (document as any).fonts.add(f); continueRender(hnd); }).catch(() => continueRender(hnd));
}

export const INK = "#1C1838";
type P2 = [number, number];
type Win = [number, number];
/** stable, render-safe unique SVG id prefix (React 18 useId; colons stripped so url(#id) always resolves) */
const useCid = (p: string) => p + React.useId().replace(/[^A-Za-z0-9_-]/g, "");
const h30 = (t: number, f = 2) => (Math.floor((t * 30) / f) * f) / 30;   // Miko 2-frame holds
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sst = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lp = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix = (a: string, b: string, k: number) => { const A = hx(a), B = hx(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const seg = (a: number, b: number) => ({ strokeDasharray: `${b - a} 400`, strokeDashoffset: -a });

/* ============================================================ EXPRESSIONS
 * Calibrated against miko_refs/heads/heads_00..03: Miko's smug = half lids + flat brows + smirk; happy = upturned arcs + smile (+ blush);
 * surprised = round open eyes + tiny dark 'o'; sad = brows slanting up at the inner end, eyes looking down, small frown. */
export type Expr = {
  brows: Brows; eyes: Eyes; mouth: Mouth;
  lid?: number; tilt?: number; look?: number; gaze?: [number, number];
  mouthScale?: number; eyeScale?: number; blush?: boolean; cross?: boolean;
};
export const EXPR: Record<string, Expr> = {
  neutral: { brows: "flat", eyes: "open", mouth: "flat" },
  smug: { brows: "flat", eyes: "half", mouth: "smirk", lid: 0.35 },
  surprised: { brows: "raised", eyes: "open", mouth: "o", mouthScale: 0.7, eyeScale: 1.1 },
  shocked: { brows: "raised", eyes: "shock", mouth: "o", mouthScale: 0.9 },
  sad: { brows: "sad", eyes: "open", mouth: "frown", gaze: [0, 0.1], lid: 0.2, look: 0.08 },
  happy: { brows: "flat", eyes: "happy", mouth: "smile", blush: true },
  laugh: { brows: "raised", eyes: "happy", mouth: "laugh", blush: true },
  worried: { brows: "sad", eyes: "open", mouth: "flat", mouthScale: 0.7, gaze: [0.06, 0.02] },
  angry: { brows: "angry", eyes: "open", mouth: "frown", lid: 0.25 },
  sleepy: { brows: "sad", eyes: "half", mouth: "flat", lid: 0.6, tilt: -6, mouthScale: 0.7 },
  thinking: { brows: "raised", eyes: "open", mouth: "smirk", gaze: [0.1, -0.12], mouthScale: 0.8 },
  // YOU range
  grin: { brows: "raised", eyes: "happy", mouth: "grin" },
  flex: { brows: "angry", eyes: "happy", mouth: "grin" },
  crosseyed: { brows: "raised", eyes: "open", mouth: "o", mouthScale: 0.55, cross: true },
  eyeroll: { brows: "flat", eyes: "open", mouth: "flat", gaze: [0, -0.12], lid: 0.3 },
  whisper: { brows: "flat", eyes: "half", mouth: "smirk", lid: 0.3, tilt: 8, mouthScale: 0.75, gaze: [0.1, 0] },
  squint: { brows: "angry", eyes: "sly", mouth: "flat", mouthScale: 0.8 },
  o: { brows: "raised", eyes: "open", mouth: "o", mouthScale: 0.6 },
  wince: { brows: "sad", eyes: "squeeze", mouth: "grit" },
  heavy: { brows: "sad", eyes: "half", mouth: "flat", lid: 0.55, tilt: -5, mouthScale: 0.7 },
  softsmile: { brows: "sad", eyes: "happy", mouth: "smile", mouthScale: 0.85 },
  eager: { brows: "raised", eyes: "open", mouth: "grin", mouthScale: 0.85, eyeScale: 1.06 },
  proud: { brows: "flat", eyes: "half", mouth: "smile", lid: 0.4, mouthScale: 0.6 },
  sheepish: { brows: "sad", eyes: "open", mouth: "flat", mouthScale: 0.6, gaze: [-0.08, 0.06], tilt: -4 },
  puff: { brows: "sad", eyes: "closed", mouth: "o", mouthScale: 0.35, blush: true },
  stare: { brows: "flat", eyes: "open", mouth: "flat", mouthScale: 0.6, eyeScale: 1.08 },
  // DAD range
  tired: { brows: "sad", eyes: "open", mouth: "flat", lid: 0.45, tilt: -8, mouthScale: 0.7 },
  tiredsmile: { brows: "sad", eyes: "half", mouth: "smile", lid: 0.4, tilt: -8, mouthScale: 0.85 },
  doze: { brows: "sad", eyes: "closed", mouth: "flat", mouthScale: 0.6 },
  wake: { brows: "raised", eyes: "open", mouth: "smile", lid: 0.15, mouthScale: 0.75 },
  focused: { brows: "angry", eyes: "half", mouth: "flat", lid: 0.4, look: 0.2, mouthScale: 0.6 },
  // SISTER range
  sugar: { brows: "raised", eyes: "happy", mouth: "grin" },
  tantrum: { brows: "angry", eyes: "squeeze", mouth: "grit", mouthScale: 1.35 },
  drowsy: { brows: "sad", eyes: "half", mouth: "o", lid: 0.7, mouthScale: 0.45 },
  asleep: { brows: "flat", eyes: "closed", mouth: "o", mouthScale: 0.3 },
  // FRIEND range
  snort: { brows: "raised", eyes: "squeeze", mouth: "laugh", blush: true },
  sideeye: { brows: "flat", eyes: "half", mouth: "smirk", lid: 0.3, gaze: [-0.12, 0] },
  // TEACHER range
  yawn: { brows: "sad", eyes: "closed", mouth: "o", mouthScale: 1.35, look: -0.15, tilt: -10 },
  droopy: { brows: "sad", eyes: "half", mouth: "flat", lid: 0.55, mouthScale: 0.7 },
  overglasses: { brows: "flat", eyes: "open", mouth: "flat", gaze: [0.1, -0.06], lid: 0.3, look: 0.1 },
};

type FaceIn = { t: number; expr?: string | Partial<Expr>; talk?: Win | Win[]; blinkAt?: number[]; gaze?: [number, number]; look?: number; tilt?: number };
type FaceOut = { brows: Brows; eyes: Eyes; mouth: Mouth; lid: number; gaze: [number, number]; look: number; tilt: number; mouthScale: number; mouthOpen: number; eyeScale: number; blush: boolean; cross: boolean; name: string };
const blinkK = (t: number, at: number, slow: boolean) => {   // 1-3-1 frames (slow = tired: 2-5-2)
  const d = (t - at) / (slow ? 1.7 : 1);
  if (d < 0 || d > 0.167) return 0;
  return d < 0.033 ? 0.5 : d < 0.133 ? 1 : 0.5;
};
const resolveFace = (p: FaceIn, dflt: string, seed: number, slow = false, ov?: Partial<Expr>): FaceOut => {
  const base = EXPR[dflt] ?? EXPR.neutral;
  const name = typeof p.expr === "string" ? p.expr : dflt;
  const e: Expr = typeof p.expr === "string" ? { ...(EXPR[p.expr] ?? base) } : { ...base, ...(p.expr ?? {}) };
  if (ov) Object.assign(e, ov);
  const t = p.t;
  let mouth = e.mouth, ms = e.mouthScale ?? 1, mo = 0;
  const wins: Win[] = !p.talk ? [] : typeof p.talk[0] === "number" ? [p.talk as Win] : (p.talk as Win[]);
  const restOk = mouth === "smile" || mouth === "smirk" || mouth === "frown" || mouth === "flat";
  for (const w of wins) if (t >= w[0] && t <= w[1]) {
    const m = talkMouth(t, w[0], w[1], mouth);
    if (m === "o") { mouth = "o"; ms = Math.min(ms, 1) * 0.62; }
    else if (m === "talk") { mouth = "talk"; mo = 0.5; ms = Math.min(ms, 1); }
    else { mouth = restOk ? e.mouth : "flat"; ms = Math.min(ms, 1) * 0.85; }
  }
  const auto = [0.55, 2.8, 5.2, 7.3, 9.7, 12.2, 14.4].map((b, i) => b + rnd(seed * 7 + i) * 0.7);
  let b = 0; for (const a of p.blinkAt ?? auto) b = Math.max(b, blinkK(t, a, slow));
  let eyes = e.eyes;
  if (b > 0.9 && (eyes === "shock" || eyes === "happy" || eyes === "squeeze")) eyes = eyes === "shock" ? "open" : eyes;
  return {
    brows: e.brows, eyes, mouth, lid: Math.max(e.lid ?? 0, b), gaze: p.gaze ?? e.gaze ?? [0, 0],
    look: (p.look ?? 0) + (e.look ?? 0), tilt: (p.tilt ?? 0) + (e.tilt ?? 0), mouthScale: ms, mouthOpen: mo,
    eyeScale: e.eyeScale ?? 1, blush: !!e.blush, cross: !!e.cross, name,
  };
};

export type LightKey = "day" | "warm" | "cool" | "night" | "dawn";
const headLight = (face: string, l?: LightKey | HeadLight): HeadLight => {
  if (l && typeof l === "object") return l;
  switch (l ?? "day") {
    case "warm": return { fill: [mix(face, "#FFE2C2", 0.22), mix(face, "#8C7890", 0.3)], angle: 25 };
    case "cool": return { fill: [mix(face, "#DDE6FF", 0.22), mix(face, "#7E86B0", 0.32)], angle: 200 };
    case "night": return { fill: [mix(face, "#8E98D0", 0.36), mix(face, "#3E4578", 0.5)], angle: 200 };
    case "dawn": return { fill: [mix(face, "#E8DDF4", 0.2), mix(face, "#8A86B4", 0.34)], angle: 20 };
    default: return { fill: [face, mix(face, "#9A96B4", 0.3)], angle: 20 };
  }
};

/** cross-eyed poke (both pupils inward + up at the battery): white eyes with big inward pupils, unit face space */
const crossEyes = (es: number, ink: string) => (
  <g>{[-1, 1].map((s) => (
    <g key={s}>
      <ellipse cx={s * 0.33} cy={-0.02} rx={0.135 * es} ry={0.175 * es} fill="#FBFAFE" stroke={ink} strokeWidth={0.04} />
      <ellipse cx={s * 0.33 - s * 0.065} cy={-0.085} rx={0.075 * es} ry={0.095 * es} fill={ink} />
      <circle cx={s * 0.33 - s * 0.065 + 0.025} cy={-0.115} r={0.022} fill="#FFFFFF" />
    </g>))}</g>
);

type HeadIn = { cx: number; cy: number; r: number; f: FaceOut; turn: number; light: HeadLight; shape: "round" | "egg" | "box"; hair: React.ReactNode; under?: React.ReactNode; extra?: React.ReactNode; ink: string; eyeScale?: number };
const Head: React.FC<HeadIn> = ({ cx, cy, r, f, turn, light, shape, hair, under, extra, ink, eyeScale = 1 }) => (
  <MikoHead cx={cx} cy={cy} r={r} turn={turn} look={f.look} tilt={f.tilt} brows={f.brows} eyes={f.cross ? "none" : f.eyes} mouth={f.mouth}
    mouthScale={f.mouthScale} mouthOpen={f.mouthOpen} lid={f.lid} gaze={f.gaze} eyeScale={f.eyeScale * eyeScale} blush={f.blush}
    curl={false} hair={hair} under={under} shape={shape} light={light} ink={ink}
    extra={f.cross || extra ? <g>{f.cross && crossEyes(f.eyeScale * eyeScale, ink)}{extra}</g> : undefined} />
);

/* ============================================================ BODY KIT */
export type CastProps = {
  cx: number; cy: number; r: number; t: number;
  expr?: string | Partial<Expr>;
  talk?: Win | Win[];
  blinkAt?: number[];
  turn?: number; tilt?: number; look?: number; gaze?: [number, number];
  pose?: string; poseAt?: number;
  outfit?: string;
  full?: boolean; body?: boolean;
  light?: LightKey | HeadLight;
  dim?: number;
  ink?: string;
  children?: React.ReactNode;
};
type ArmSpec = { s: P2; e: P2; h: P2; layer?: 0 | 1 | 2; arc?: number; hr?: number; hand?: boolean; side?: -1 | 1; prop?: React.ReactNode; propUnder?: React.ReactNode };
type Cloth = { fill: string; shade: string; sheen: string; stripe?: string; cuff?: string; skin: string; patch?: string; pushed?: boolean; w: number };

/** arm tube through shoulder -> elbow -> hand (the curve passes through the elbow), Miko sheen line, optional raglan stripe,
 *  cuff band, pushed-up sleeve (bunched ring + bare forearm), darned elbow patch, mitten hand */
const ArmTube: React.FC<{ a: ArmSpec; c: Cloth; r: number; ink: string }> = ({ a, c, r, ink }) => {
  const { s, e, h } = a, ctrl: P2 = [2 * e[0] - (s[0] + h[0]) / 2, 2 * e[1] - (s[1] + h[1]) / 2];
  const d = `M ${s[0].toFixed(1)} ${s[1].toFixed(1)} Q ${ctrl[0].toFixed(1)} ${ctrl[1].toFixed(1)} ${h[0].toFixed(1)} ${h[1].toFixed(1)}`;
  const w = c.w, sd = a.side ?? (s[0] < h[0] ? 1 : -1);
  const P = { d, fill: "none", pathLength: 100 };
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {a.propUnder}
      {c.pushed ? (<g>
        <path {...P} stroke={ink} strokeWidth={w * 1.3} {...seg(0, 62)} />
        <path {...P} stroke={ink} strokeWidth={w * 1.08} {...seg(60, 100)} />
        <path {...P} stroke={c.fill} strokeWidth={w} {...seg(0, 62)} />
        <path {...P} stroke={c.skin} strokeWidth={w * 0.78} {...seg(63, 100)} />
        <path {...P} stroke={ink} strokeWidth={w * 1.36} strokeLinecap="butt" {...seg(55, 65)} />
        <path {...P} stroke={c.shade} strokeWidth={w * 1.1} strokeLinecap="butt" {...seg(56, 64)} />
        <path {...P} stroke={c.sheen} strokeWidth={w * 0.12} strokeLinecap="butt" opacity={0.6} {...seg(58, 59.5)} />
      </g>) : (<g>
        <path {...P} stroke={ink} strokeWidth={w * 1.3} />
        <path {...P} stroke={c.fill} strokeWidth={w} />
      </g>)}
      {/* shade on the under side + sheen on the lit side (Miko plastic highlight) */}
      <path {...P} transform={`translate(${0.2 * w} ${0.16 * w})`} stroke={c.shade} strokeWidth={0.24 * w} opacity={0.55} {...seg(10, c.pushed ? 54 : 82)} />
      <path {...P} transform={`translate(${-0.22 * w} ${-0.1 * w})`} stroke={c.sheen} strokeWidth={0.14 * w} opacity={0.65} {...seg(12, c.pushed ? 50 : 70)} />
      {c.stripe && <g transform={`translate(${-sd * 0.0 + (sd < 0 ? -1 : 1) * 0.26 * w} 0)`}>
        <path {...P} stroke={ink} strokeWidth={0.3 * w} opacity={0.55} {...seg(4, 84)} />
        <path {...P} stroke={c.stripe} strokeWidth={0.2 * w} {...seg(4, 84)} />
      </g>}
      {c.cuff && !c.pushed && <g>
        <path {...P} stroke={ink} strokeWidth={w * 1.34} strokeLinecap="butt" {...seg(85, 100)} />
        <path {...P} stroke={c.cuff} strokeWidth={w * 1.04} strokeLinecap="butt" {...seg(86, 100)} />
        <path {...P} stroke={ink} strokeWidth={w * 0.06} opacity={0.4} strokeLinecap="butt" {...seg(92.5, 93.2)} />
      </g>}
      {c.patch && <g>
        <ellipse cx={e[0]} cy={e[1]} rx={0.16 * r} ry={0.13 * r} fill={c.patch} stroke={ink} strokeWidth={0.025 * r} />
        {[-0.08, 0, 0.08].map((k) => <path key={k} d={`M ${e[0] + k * r - 0.03 * r} ${e[1] - 0.05 * r} L ${e[0] + k * r + 0.03 * r} ${e[1] + 0.05 * r} M ${e[0] + k * r + 0.03 * r} ${e[1] - 0.05 * r} L ${e[0] + k * r - 0.03 * r} ${e[1] + 0.05 * r}`} stroke="#D8D4E8" strokeWidth={0.014 * r} />)}
      </g>}
      {a.hand !== false && <Mitten x={h[0]} y={h[1]} r={a.hr ?? 0.2 * r} fill={c.skin} ink={ink} arc={a.arc ?? (sd < 0 ? 300 : 240)} />}
      {a.prop}
    </g>
  );
};
/** draw the arms of one layer; c0 (optional) = cloth for the first (screen-left) arm, e.g. Dad's darned elbow patch */
const arms = (list: ArmSpec[], layer: number, c: Cloth, r: number, ink: string, c0?: Cloth) =>
  list.map((a, i) => ((a.layer ?? 0) === layer ? <ArmTube key={layer + "-" + i} a={a} c={i === 0 && c0 ? c0 : c} r={r} ink={ink} /> : null));

/** torso core: rounded shoulders meeting the arm tubes (half-width hw ~0.8r so the arm tubes make the 1.15r silhouette) */
const torsoD = (cx: number, sh: number, hw: number, bot: number, r: number) =>
  `M ${cx - hw} ${bot} L ${cx - hw - 0.03 * r} ${sh + 0.45 * r} C ${cx - hw - 0.02 * r} ${sh + 0.12 * r} ${cx - hw + 0.2 * r} ${sh - 0.01 * r} ${cx - hw + 0.45 * r} ${sh - 0.02 * r} L ${cx + hw - 0.45 * r} ${sh - 0.02 * r} C ${cx + hw - 0.2 * r} ${sh - 0.01 * r} ${cx + hw + 0.02 * r} ${sh + 0.12 * r} ${cx + hw + 0.03 * r} ${sh + 0.45 * r} L ${cx + hw} ${bot} Z`;

const Legs: React.FC<{ hips: [P2, P2]; knees: [P2, P2]; feet: [P2, P2]; w: number; fill: string; shoe: string; sole?: string; ink: string; r: number; seam?: string; stripes?: string; toe?: number }> = ({ hips, knees, feet, w, fill, shoe, sole = "#F4F2F8", ink, r, seam, stripes, toe = 1 }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {[0, 1].map((i) => {
      const s = hips[i], e = knees[i], h = feet[i], c: P2 = [2 * e[0] - (s[0] + h[0]) / 2, 2 * e[1] - (s[1] + h[1]) / 2];
      const d = `M ${s[0]} ${s[1]} Q ${c[0]} ${c[1]} ${h[0]} ${h[1]}`, sx = i ? 1 : -1;
      return (<g key={i}>
        <path d={d} fill="none" stroke={ink} strokeWidth={w * 1.3} />
        <path d={d} fill="none" stroke={fill} strokeWidth={w} />
        {stripes && <path d={d} fill="none" stroke={stripes} strokeWidth={w * 0.98} strokeLinecap="butt" strokeDasharray={`${0.07 * r} ${0.07 * r}`} />}
        {seam && <path d={d} transform={`translate(${-0.22 * w} 0)`} fill="none" stroke={seam} strokeWidth={0.1 * w} opacity={0.6} pathLength={100} {...seg(8, 88)} />}
        <path d={`M ${h[0] - 0.24 * r * toe + sx * 0.05 * r} ${h[1] + 0.02 * r} C ${h[0] - 0.24 * r * toe + sx * 0.05 * r} ${h[1] - 0.16 * r} ${h[0] + 0.2 * r + sx * 0.05 * r} ${h[1] - 0.16 * r} ${h[0] + 0.24 * r + sx * 0.06 * r} ${h[1] + 0.04 * r} L ${h[0] + 0.24 * r + sx * 0.06 * r} ${h[1] + 0.1 * r} L ${h[0] - 0.24 * r * toe + sx * 0.05 * r} ${h[1] + 0.1 * r} Z`} fill={shoe} stroke={ink} strokeWidth={0.05 * r} />
        <path d={`M ${h[0] - 0.22 * r * toe + sx * 0.05 * r} ${h[1] + 0.06 * r} L ${h[0] + 0.22 * r + sx * 0.06 * r} ${h[1] + 0.06 * r}`} stroke={sole} strokeWidth={0.05 * r} />
      </g>);
    })}
  </g>
);

/* ============================================================ PROPS */
export const Sparkle: React.FC<{ x: number; y: number; s: number; color?: string; opacity?: number; rot?: number }> = ({ x, y, s, color = "#FFFFFF", opacity = 1, rot = 0 }) => (
  <path transform={`translate(${x} ${y}) rotate(${rot})`} d={`M 0 ${-s} Q 0 0 ${s} 0 Q 0 0 0 ${s} Q 0 0 ${-s} 0 Q 0 0 0 ${-s} Z`} fill={color} opacity={opacity} />
);

/** big red over-ear headphones round the neck (YOU signature); tape = blue tape X on the right cup (after s25) */
export const Headphones: React.FC<{ nx: number; sh: number; r: number; tape?: boolean; ink?: string; band?: boolean }> = ({ nx, sh, r, tape, ink = INK, band = true }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {band && <path d={`M ${nx - 0.5 * r} ${sh + 0.02 * r} C ${nx - 0.52 * r} ${sh - 0.5 * r} ${nx + 0.52 * r} ${sh - 0.5 * r} ${nx + 0.5 * r} ${sh + 0.02 * r}`} fill="none" stroke={ink} strokeWidth={0.13 * r} />}
    {band && <path d={`M ${nx - 0.5 * r} ${sh + 0.02 * r} C ${nx - 0.52 * r} ${sh - 0.5 * r} ${nx + 0.52 * r} ${sh - 0.5 * r} ${nx + 0.5 * r} ${sh + 0.02 * r}`} fill="none" stroke="#2B2A3A" strokeWidth={0.08 * r} />}
    {[-1, 1].map((s) => {
      const x = nx + s * 0.52 * r, y = sh + 0.14 * r, rot = s * 24;
      return (
        <g key={s} transform={`rotate(${rot} ${x} ${y})`}>
          <rect x={x - 0.05 * r} y={y - 0.36 * r} width={0.1 * r} height={0.14 * r} rx={0.03 * r} fill="#2B2A3A" stroke={ink} strokeWidth={0.025 * r} />
          <ellipse cx={x + s * 0.05 * r} cy={y} rx={0.2 * r} ry={0.27 * r} fill="#9E3A35" stroke={ink} strokeWidth={0.05 * r} />
          <ellipse cx={x - s * 0.02 * r} cy={y} rx={0.17 * r} ry={0.25 * r} fill="#D9534A" stroke={ink} strokeWidth={0.045 * r} />
          <path d={`M ${x - 0.1 * r} ${y - 0.14 * r} Q ${x - 0.06 * r} ${y - 0.2 * r} ${x + 0.02 * r} ${y - 0.2 * r}`} fill="none" stroke="#F49088" strokeWidth={0.035 * r} opacity={0.9} />
          <circle cx={x - s * 0.02 * r} cy={y + 0.04 * r} r={0.05 * r} fill="#B8443D" />
          {tape && s === 1 && <g>
            {[38, -38].map((a) => <rect key={a} x={x - 0.2 * r} y={y - 0.035 * r} width={0.4 * r} height={0.07 * r} fill="#5B8FD9" stroke={ink} strokeWidth={0.015 * r} transform={`rotate(${a} ${x} ${y})`} />)}
            <path d={`M ${x - 0.06 * r} ${y - 0.1 * r} L ${x + 0.02 * r} ${y - 0.04 * r}`} stroke="#A8C8F4" strokeWidth={0.015 * r} />
          </g>}
        </g>
      );
    })}
  </g>
);

/** Mr Ears: the sister's one-eared grey plush bunny. (x, y) = belly centre, s = body radius in px, rot in deg */
export const MrEars: React.FC<{ x: number; y: number; s: number; rot?: number; ink?: string }> = ({ x, y, s, rot = 0, ink = INK }) => {
  const C = "#B8B4C4", D = "#9E9AAE", L = "#D6D2E0";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={-0.42 * s} cy={0.72 * s} rx={0.26 * s} ry={0.18 * s} fill={C} stroke={ink} strokeWidth={0.07 * s} />
      <ellipse cx={0.42 * s} cy={0.72 * s} rx={0.26 * s} ry={0.18 * s} fill={C} stroke={ink} strokeWidth={0.07 * s} />
      <ellipse cx={0} cy={0} rx={0.62 * s} ry={0.78 * s} fill={C} stroke={ink} strokeWidth={0.08 * s} />
      <ellipse cx={0.05 * s} cy={0.12 * s} rx={0.34 * s} ry={0.42 * s} fill={L} />
      <path d={`M ${-0.1 * s} ${0.05 * s} l ${0.12 * s} ${0.08 * s} M ${0.02 * s} ${0.05 * s} l ${-0.12 * s} ${0.08 * s}`} stroke={D} strokeWidth={0.04 * s} />
      {/* the one good ear (tall) + the torn stub with stitches */}
      <path d={`M ${-0.42 * s} ${-1.25 * s} C ${-0.62 * s} ${-1.75 * s} ${-0.48 * s} ${-2.25 * s} ${-0.3 * s} ${-2.2 * s} C ${-0.12 * s} ${-2.15 * s} ${-0.12 * s} ${-1.6 * s} ${-0.2 * s} ${-1.25 * s} Z`} fill={C} stroke={ink} strokeWidth={0.08 * s} />
      <path d={`M ${-0.34 * s} ${-1.35 * s} C ${-0.44 * s} ${-1.7 * s} ${-0.38 * s} ${-2.0 * s} ${-0.3 * s} ${-2.02 * s} C ${-0.22 * s} ${-1.95 * s} ${-0.22 * s} ${-1.6 * s} ${-0.26 * s} ${-1.35 * s} Z`} fill="#E8B8C8" />
      <path d={`M ${0.18 * s} ${-1.3 * s} C ${0.2 * s} ${-1.5 * s} ${0.42 * s} ${-1.52 * s} ${0.42 * s} ${-1.32 * s} Z`} fill={D} stroke={ink} strokeWidth={0.07 * s} />
      {[0.24, 0.31, 0.38].map((k) => <path key={k} d={`M ${k * s} ${-1.46 * s} l ${0.02 * s} ${0.1 * s}`} stroke={ink} strokeWidth={0.03 * s} />)}
      <circle cx={0} cy={-0.95 * s} r={0.52 * s} fill={C} stroke={ink} strokeWidth={0.08 * s} />
      <circle cx={-0.2 * s} cy={-1.0 * s} r={0.08 * s} fill={ink} /><circle cx={0.2 * s} cy={-1.0 * s} r={0.08 * s} fill={ink} />
      <circle cx={-0.18 * s} cy={-1.03 * s} r={0.025 * s} fill="#FFFFFF" /><circle cx={0.22 * s} cy={-1.03 * s} r={0.025 * s} fill="#FFFFFF" />
      <path d={`M ${-0.06 * s} ${-0.86 * s} L ${0.06 * s} ${-0.86 * s} L 0 ${-0.79 * s} Z`} fill="#E8A0B4" />
      <path d={`M ${-0.1 * s} ${-0.72 * s} Q 0 ${-0.66 * s} ${0.1 * s} ${-0.72 * s}`} fill="none" stroke={ink} strokeWidth={0.035 * s} />
      <ellipse cx={-0.62 * s} cy={-0.05 * s} rx={0.16 * s} ry={0.24 * s} fill={C} stroke={ink} strokeWidth={0.07 * s} transform={`rotate(20 ${-0.62 * s} ${-0.05 * s})`} />
      <ellipse cx={0.62 * s} cy={-0.05 * s} rx={0.16 * s} ry={0.24 * s} fill={C} stroke={ink} strokeWidth={0.07 * s} transform={`rotate(-20 ${0.62 * s} ${-0.05 * s})`} />
      <path d={`M ${-0.4 * s} ${-1.32 * s} Q 0 ${-1.5 * s} ${0.3 * s} ${-1.38 * s}`} fill="none" stroke="#FFFFFF" strokeWidth={0.05 * s} opacity={0.4} />
    </g>
  );
};

const GameBox: React.FC<{ x: number; y: number; w: number; h: number; ink: string }> = ({ x, y, w, h, ink }) => (
  <g strokeLinejoin="round">
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={0.04 * w} fill="#2F8A56" stroke={ink} strokeWidth={0.035 * w} />
    <rect x={x - w / 2 + 0.05 * w} y={y - h / 2 + 0.05 * w} width={w * 0.9} height={h * 0.2} rx={0.02 * w} fill="#F2C84B" />
    {[0.2, 0.34, 0.48, 0.62].map((k) => <rect key={k} x={x - w / 2 + k * w} y={y - h / 2 + 0.09 * w} width={0.1 * w} height={h * 0.08} rx={0.01 * w} fill="#7A3A1E" />)}
    {/* the green dragon: head, horn, eye, wing, fire */}
    <path d={`M ${x - 0.3 * w} ${y + 0.3 * h} C ${x - 0.3 * w} ${y} ${x - 0.05 * w} ${y - 0.12 * h} ${x + 0.12 * w} ${y - 0.06 * h} L ${x + 0.3 * w} ${y + 0.02 * h} L ${x + 0.12 * w} ${y + 0.1 * h} C ${x + 0.05 * w} ${y + 0.2 * h} ${x - 0.05 * w} ${y + 0.3 * h} ${x - 0.3 * w} ${y + 0.3 * h} Z`} fill="#7FD36A" stroke={ink} strokeWidth={0.02 * w} />
    <path d={`M ${x - 0.02 * w} ${y - 0.08 * h} L ${x - 0.08 * w} ${y - 0.22 * h} L ${x + 0.06 * w} ${y - 0.1 * h} Z`} fill="#F4F0E0" stroke={ink} strokeWidth={0.015 * w} />
    <circle cx={x + 0.08 * w} cy={y - 0.01 * h} r={0.025 * w} fill="#F2C84B" stroke={ink} strokeWidth={0.01 * w} />
    <path d={`M ${x + 0.3 * w} ${y + 0.02 * h} Q ${x + 0.4 * w} ${y - 0.05 * h} ${x + 0.44 * w} ${y + 0.04 * h} Q ${x + 0.38 * w} ${y + 0.08 * h} ${x + 0.3 * w} ${y + 0.06 * h} Z`} fill="#F28A3A" />
    <rect x={x + 0.28 * w} y={y + 0.34 * h} width={0.14 * w} height={0.11 * h} rx={0.01 * w} fill="#F4F2F8" stroke={ink} strokeWidth={0.01 * w} />
    <path d={`M ${x - w / 2 + 0.06 * w} ${y + h / 2 - 0.06 * h} L ${x - 0.1 * w} ${y + h / 2 - 0.06 * h}`} stroke="#F4F2F8" strokeWidth={0.02 * w} opacity={0.7} />
    <path d={`M ${x - w / 2 + 0.04 * w} ${y - h / 2 + 0.3 * h} L ${x - w / 2 + 0.04 * w} ${y + h / 2 - 0.1 * h}`} stroke="#5ABF80" strokeWidth={0.03 * w} opacity={0.7} />
  </g>
);
const Controller: React.FC<{ x: number; y: number; w: number; ink: string; col?: string }> = ({ x, y, w, ink, col = "#3A3A52" }) => (
  <g strokeLinejoin="round">
    <path d={`M ${x - 0.5 * w} ${y + 0.1 * w} C ${x - 0.56 * w} ${y - 0.2 * w} ${x - 0.35 * w} ${y - 0.26 * w} ${x - 0.15 * w} ${y - 0.2 * w} L ${x + 0.15 * w} ${y - 0.2 * w} C ${x + 0.35 * w} ${y - 0.26 * w} ${x + 0.56 * w} ${y - 0.2 * w} ${x + 0.5 * w} ${y + 0.1 * w} C ${x + 0.46 * w} ${y + 0.3 * w} ${x + 0.3 * w} ${y + 0.3 * w} ${x + 0.22 * w} ${y + 0.12 * w} L ${x - 0.22 * w} ${y + 0.12 * w} C ${x - 0.3 * w} ${y + 0.3 * w} ${x - 0.46 * w} ${y + 0.3 * w} ${x - 0.5 * w} ${y + 0.1 * w} Z`} fill={col} stroke={ink} strokeWidth={0.04 * w} />
    <path d={`M ${x - 0.36 * w} ${y - 0.06 * w} h ${0.12 * w} M ${x - 0.3 * w} ${y - 0.12 * w} v ${0.12 * w}`} stroke="#C8C6D8" strokeWidth={0.035 * w} strokeLinecap="round" />
    {([["#E8605A", 0.34, -0.1], ["#6CC7F0", 0.27, -0.04], ["#F2C84B", 0.41, -0.04], ["#7FD36A", 0.34, 0.02]] as [string, number, number][]).map(([c, dx, dy]) => <circle key={c} cx={x + dx * w} cy={y + dy * w} r={0.03 * w} fill={c} />)}
    <circle cx={x - 0.1 * w} cy={y + 0.04 * w} r={0.06 * w} fill="#2A2A3C" stroke={ink} strokeWidth={0.015 * w} />
    <circle cx={x + 0.1 * w} cy={y + 0.04 * w} r={0.06 * w} fill="#2A2A3C" stroke={ink} strokeWidth={0.015 * w} />
    <rect x={x - 0.04 * w} y={y - 0.14 * w} width={0.08 * w} height={0.03 * w} rx={0.01 * w} fill="#6CF0B0" opacity={0.85} />
  </g>
);
const PlateToast: React.FC<{ x: number; y: number; s: number; ink: string; bites?: number }> = ({ x, y, s, ink, bites = 0 }) => (
  <g strokeLinejoin="round">
    <ellipse cx={x} cy={y + 0.1 * s} rx={0.75 * s} ry={0.2 * s} fill="#F2F0F8" stroke={ink} strokeWidth={0.05 * s} />
    <ellipse cx={x} cy={y + 0.08 * s} rx={0.5 * s} ry={0.11 * s} fill="none" stroke="#C8C6D8" strokeWidth={0.03 * s} />
    <path d={`M ${x - 0.4 * s} ${y + 0.05 * s} L ${x - 0.42 * s} ${y - 0.45 * s} C ${x - 0.5 * s} ${y - 0.75 * s} ${x - 0.1 * s} ${y - 0.82 * s} ${x} ${y - 0.68 * s} C ${x + 0.1 * s} ${y - 0.82 * s} ${x + 0.5 * s} ${y - 0.75 * s} ${x + 0.42 * s} ${y - 0.45 * s} L ${x + 0.4 * s} ${y + 0.05 * s} Z`} fill="#C9843E" stroke={ink} strokeWidth={0.05 * s} />
    <path d={`M ${x - 0.32 * s} ${y - 0.02 * s} L ${x - 0.33 * s} ${y - 0.45 * s} C ${x - 0.38 * s} ${y - 0.65 * s} ${x - 0.08 * s} ${y - 0.7 * s} ${x} ${y - 0.58 * s} C ${x + 0.08 * s} ${y - 0.7 * s} ${x + 0.38 * s} ${y - 0.65 * s} ${x + 0.33 * s} ${y - 0.45 * s} L ${x + 0.32 * s} ${y - 0.02 * s} Z`} fill="#E8B060" />
    <rect x={x - 0.14 * s} y={y - 0.42 * s} width={0.26 * s} height={0.18 * s} rx={0.04 * s} fill="#F6E07A" transform={`rotate(-8 ${x} ${y - 0.33 * s})`} />
    {bites > 0 && <circle cx={x + 0.42 * s} cy={y - 0.5 * s} r={0.16 * s} fill="#F2F0F8" />}
  </g>
);
const Steam: React.FC<{ x: number; y: number; s: number; t: number; n?: number }> = ({ x, y, s, t, n = 3 }) => (
  <g>{Array.from({ length: n }, (_, i) => { const k = ((h30(t) * 0.7 + i / n) % 1); return <circle key={i} cx={x + Math.sin(k * 6 + i) * 0.15 * s} cy={y - k * s} r={(0.12 + 0.25 * k) * s} fill="#FFFFFF" opacity={0.35 * (1 - k)} />; })}</g>
);

/* ============================================================ YOU */
const YOU_FACE = "#ECEAF2";
/** short blue-black swoop fringe from the crown to the right brow + 3 spiky tufts leaning right (unit head space) */
const youHair = (ink: string) => (
  <g>
    {[["-0.48 -0.84", "-0.36 -1.06 -0.2 -1.24 -0.02 -1.32", "-0.1 -1.2 -0.12 -1.08 -0.08 -0.98"],
      ["-0.12 -1.0", "0.0 -1.2 0.14 -1.33 0.34 -1.38", "0.26 -1.26 0.24 -1.12 0.26 -1.0"],
      ["0.22 -0.97", "0.36 -1.1 0.5 -1.18 0.66 -1.2", "0.6 -1.1 0.58 -1.0 0.56 -0.88"]].map(([m, c1, c2], i) => (
      <path key={i} d={`M ${m} C ${c1} C ${c2} Z`} fill="#2B2A3A" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    ))}
    <path d="M -1.0 -0.12 C -1.04 -0.72 -0.62 -1.06 0 -1.06 C 0.62 -1.06 1.04 -0.72 1.0 -0.1 C 0.94 -0.32 0.84 -0.46 0.72 -0.52 C 0.68 -0.44 0.62 -0.38 0.55 -0.33 C 0.42 -0.48 0.0 -0.6 -0.4 -0.63 C -0.7 -0.62 -0.92 -0.42 -1.0 -0.12 Z" fill="#2B2A3A" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    <path d="M -1.0 -0.14 L -0.97 0.06 L -0.9 -0.2 Z" fill="#2B2A3A" />
    <path d="M -0.66 -0.84 Q -0.1 -1.04 0.48 -0.86" fill="none" stroke="#4A4A66" strokeWidth={0.075} strokeLinecap="round" />
    <path d="M -0.1 -0.95 C 0.1 -0.8 0.3 -0.6 0.5 -0.42" fill="none" stroke={ink} strokeWidth={0.022} strokeLinecap="round" opacity={0.55} />
    <path d="M -0.48 -0.9 C -0.3 -0.8 -0.1 -0.7 0.12 -0.58" fill="none" stroke={ink} strokeWidth={0.022} strokeLinecap="round" opacity={0.55} />
    <path d="M 0.3 -0.98 C 0.5 -0.86 0.62 -0.72 0.7 -0.55" fill="none" stroke="#4A4A66" strokeWidth={0.03} strokeLinecap="round" opacity={0.8} />
  </g>
);

/** red-rimmed, over-tired eyes (s18): two raw arcs under the eyes + 2 tiny vein ticks each (unit face space) */
const redEyes = (
  <g strokeLinecap="round" fill="none">
    {[-1, 1].map((s) => <g key={s}>
      <path d={`M ${s * 0.34 - 0.13} 0.17 Q ${s * 0.34} 0.25 ${s * 0.34 + 0.13} 0.17`} stroke="#C86A74" strokeWidth={0.035} opacity={0.75} />
      <path d={`M ${s * 0.34 + s * 0.12} 0.02 l ${-s * 0.05} 0.02 M ${s * 0.34 + s * 0.11} 0.08 l ${-s * 0.04} -0.01`} stroke="#B8505C" strokeWidth={0.014} />
    </g>)}
  </g>
);
/** school backpack #4F6FB0 worn on both shoulders: top of the bag over the shoulders, padded straps, buckle + keychain */
const PackStraps: React.FC<{ cx: number; sh: number; bot: number; r: number; ink: string; under?: boolean }> = ({ cx, sh, bot, r, ink, under }) => under ? (
  <g>
    {[-1, 1].map((s) => <path key={s} d={`M ${cx + s * 0.3 * r} ${sh + 0.1 * r} C ${cx + s * 0.36 * r} ${sh - 0.36 * r} ${cx + s * 0.95 * r} ${sh - 0.38 * r} ${cx + s * 1.0 * r} ${sh + 0.15 * r} Z`} fill="#4F6FB0" stroke={ink} strokeWidth={0.05 * r} />)}
    <path d={`M ${cx - 0.48 * r} ${sh - 0.2 * r} Q ${cx} ${sh - 0.4 * r} ${cx + 0.48 * r} ${sh - 0.2 * r}`} fill="none" stroke="#3A5690" strokeWidth={0.06 * r} />
  </g>
) : (
  <g>
    {[-1, 1].map((s) => <g key={s}>
      <path d={`M ${cx + s * 0.52 * r} ${sh - 0.04 * r} C ${cx + s * 0.48 * r} ${sh + 0.5 * r} ${cx + s * 0.52 * r} ${sh + 1.0 * r} ${cx + s * 0.58 * r} ${bot}`} fill="none" stroke={ink} strokeWidth={0.21 * r} />
      <path d={`M ${cx + s * 0.52 * r} ${sh - 0.04 * r} C ${cx + s * 0.48 * r} ${sh + 0.5 * r} ${cx + s * 0.52 * r} ${sh + 1.0 * r} ${cx + s * 0.58 * r} ${bot}`} fill="none" stroke="#4F6FB0" strokeWidth={0.14 * r} />
      <path d={`M ${cx + s * 0.49 * r} ${sh + 0.1 * r} C ${cx + s * 0.46 * r} ${sh + 0.5 * r} ${cx + s * 0.49 * r} ${sh + 0.9 * r} ${cx + s * 0.53 * r} ${sh + 1.3 * r}`} fill="none" stroke="#7A94CC" strokeWidth={0.025 * r} opacity={0.8} />
      <rect x={cx + s * 0.5 * r - 0.08 * r} y={sh + 0.92 * r} width={0.16 * r} height={0.1 * r} rx={0.02 * r} fill="#2A2A3C" stroke={ink} strokeWidth={0.015 * r} />
    </g>)}
    <path d={`M ${cx + 0.5 * r} ${sh + 1.02 * r} l ${0.02 * r} ${0.16 * r}`} stroke="#C9CDD8" strokeWidth={0.02 * r} />
    <circle cx={cx + 0.52 * r} cy={sh + 1.24 * r} r={0.06 * r} fill="#F2C84B" stroke={ink} strokeWidth={0.02 * r} />
  </g>
);

export const You: React.FC<CastProps & { phones?: boolean; tape?: boolean; veins?: boolean; pack?: boolean }> = (p) => {
  const { cx, cy, r, t, turn = 0, ink = INK } = p;
  const pose = p.pose ?? "idle", pj = p.outfit === "pj", full = !!p.full, pt = t - (p.poseAt ?? 0);
  const ov: Partial<Expr> = {};
  const f = resolveFace(p, "smug", 1, false, ov);
  const bob = Math.sin(h30(t) * 2.4) * 0.012 * r;
  let sh = cy + 1.1 * r + bob, hdy = bob;
  if (pose === "shrug") { sh -= 0.07 * r; }
  if (pose === "flex") hdy += (Math.floor(t * 30 / 3) % 2) * -0.02 * r;
  const nx = cx + turn * 0.12 * r, hw = 0.8 * r, bot = full ? cy + 3.05 * r : Math.max(cy + 3.6 * r, 760);
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 0.9 * r, sh + 0.3 * r], e: [cx + s * 1.03 * r, sh + 1.12 * r], h: [cx + s * 0.98 * r, sh + (full ? 2.15 : 2.1) * r], layer: 0, side: s });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const k = sst(pt / 0.2);   // arm raise blend
  const up = (base: ArmSpec, tgt: Omit<ArmSpec, "s">): ArmSpec => ({ ...base, ...tgt, e: lp(base.e, tgt.e, k), h: lp(base.h, tgt.h, k) });
  switch (pose) {
    case "poke": { const wob = pt > 0.25 && pt < 0.65 ? Math.sin(pt * 40) * 0.03 * r * (1 - (pt - 0.25) / 0.4) : 0;
      A = [L, up(R, { e: [cx + 1.42 * r, cy + 0.3 * r], h: [cx + 0.6 * r + wob, cy - 1.3 * r], layer: 2, arc: 270 })]; break; }
    case "flex": { const pump = (Math.floor(t * 30 / 3) % 2) * 0.05 * r;
      A = [-1, 1].map((s) => up(s < 0 ? L : R, { e: [cx + s * 1.78 * r, sh + 0.05 * r + pump], h: [cx + s * 1.5 * r, cy - 0.2 * r + pump], layer: 1, arc: 270, side: s as -1 | 1 })); break; }
    case "hold": A = [up(L, { e: [cx - 1.25 * r, sh + 1.05 * r], h: [cx - 0.7 * r, sh + 0.62 * r], layer: 2, arc: 0, propUnder: <GameBox x={cx} y={sh + 0.58 * r} w={1.35 * r} h={1.0 * r} ink={ink} /> }),
      up(R, { e: [cx + 1.25 * r, sh + 1.05 * r], h: [cx + 0.7 * r, sh + 0.62 * r], layer: 2, arc: 180 })]; break;
    case "controller": A = [up(L, { e: [cx - 1.15 * r, sh + 1.15 * r], h: [cx - 0.36 * r, sh + 0.98 * r], layer: 2, arc: 330, propUnder: <Controller x={cx} y={sh + 0.95 * r} w={0.95 * r} ink={ink} /> }),
      up(R, { e: [cx + 1.15 * r, sh + 1.15 * r], h: [cx + 0.36 * r, sh + 0.98 * r], layer: 2, arc: 210 })]; break;
    case "wave": { const w = Math.sin(h30(pt, 2) * 11) * 0.16 * r;
      A = [L, up(R, { e: [cx + 1.6 * r, sh - 0.05 * r], h: [cx + 1.42 * r + w, cy - 0.45 * r], layer: 1, arc: 270 })]; break; }
    case "whisper": A = [up(L, { e: [cx - 1.3 * r, sh + 0.85 * r], h: [cx - 0.62 * r, cy + 0.48 * r], layer: 2, arc: 0 }), R]; break;
    case "shrug": A = [-1, 1].map((s) => up(s < 0 ? L : R, { e: [cx + s * 1.45 * r, sh + 0.8 * r], h: [cx + s * 1.78 * r, sh + 0.25 * r], layer: 1, arc: 270, side: s as -1 | 1 })); break;
    case "point": A = [L, up(R, { e: [cx + 1.35 * r, sh + 0.8 * r], h: [cx + 1.78 * r, sh + 0.38 * r], layer: 1, arc: 0, prop: <path d={`M ${cx + 1.9 * r} ${sh + 0.32 * r} l ${0.16 * r} ${-0.06 * r}`} stroke={ink} strokeWidth={0.1 * r} strokeLinecap="round" /> })]; break;
    case "toast": A = [L, up(R, { e: [cx + 1.3 * r, sh + 1.1 * r], h: [cx + 0.45 * r, sh + 0.9 * r], layer: 2, arc: 200, propUnder: <PlateToast x={cx + 0.15 * r} y={sh + 0.78 * r} s={0.55 * r} ink={ink} /> })]; break;
    case "bed": A = [-1, 1].map((s): ArmSpec => ({ ...(s < 0 ? L : R), e: [cx + s * 1.15 * r, sh + 0.95 * r], h: [cx + s * 0.62 * r, sh + 1.3 * r], layer: 1, arc: 90, side: s as -1 | 1 })); break;
    case "reach": A = [L, up(R, { e: [cx + 1.5 * r, sh + 0.55 * r], h: [cx + 2.15 * r, sh + 0.1 * r], layer: 1, arc: 0 })]; break;
    case "type": { const tap = Math.floor(t * 30 / 2) % 2;   // 2-frame alternating key taps
      A = [-1, 1].map((s): ArmSpec => up(s < 0 ? L : R, { e: [cx + s * 1.3 * r, sh + 1.15 * r], h: [cx + s * 0.55 * r, sh + 1.32 * r + ((tap === (s < 0 ? 0 : 1)) ? 0.05 * r : 0)], layer: 2, arc: s < 0 ? 300 : 240, side: s as -1 | 1 })); break; }
    case "peek": A = [up(L, { e: [cx - 1.35 * r, sh + 0.55 * r], h: [cx - 1.08 * r, cy + 0.25 * r], layer: 2, arc: 0 }), R]; break;
    case "zip": { const zz = (Math.floor(pt * 30 / 3) % 2) * 0.06 * r;
      A = [up(L, { e: [cx - 1.2 * r, sh + 1.1 * r], h: [cx - 0.14 * r, sh + 1.45 * r + zz], layer: 2, arc: 330 }), up(R, { e: [cx + 1.2 * r, sh + 1.1 * r], h: [cx + 0.2 * r, sh + 1.5 * r], layer: 2, arc: 210 })]; break; }
  }
  const C: Cloth = pj ? { fill: "#8FA7C9", shade: "#6E86AE", sheen: "#B8CBE6", cuff: "#6E86AE", skin: YOU_FACE, w: 0.42 * r }
    : { fill: "#2F7F7A", shade: "#23605C", sheen: "#5AA8A0", stripe: "#EFE3C8", cuff: "#23605C", skin: YOU_FACE, w: 0.42 * r };
  const id = useCid("you"), phones = p.phones ?? !pj;
  const body = p.body !== false;
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {body && <g>
        <defs>
          <linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={pj ? "#9DB3D3" : "#3A8E88"} /><stop offset="0.55" stopColor={C.fill} /><stop offset="1" stopColor={C.shade} /></linearGradient>
          <clipPath id={`${id}c`}><path d={torsoD(cx, sh, hw, bot, r)} /></clipPath>
        </defs>
        {p.pack && <PackStraps cx={cx} sh={sh} bot={bot} r={r} ink={ink} under />}
        {full && <Legs hips={[[cx - 0.3 * r, cy + 2.9 * r], [cx + 0.3 * r, cy + 2.9 * r]]} knees={[[cx - 0.32 * r, cy + 3.9 * r], [cx + 0.32 * r, cy + 3.9 * r]]} feet={[[cx - 0.34 * r, cy + 4.85 * r], [cx + 0.34 * r, cy + 4.85 * r]]}
          w={0.34 * r} fill={pj ? "#8FA7C9" : "#36426E"} seam={pj ? undefined : "#5A6AA0"} stripes={pj ? "#6E86AE" : undefined} shoe={pj ? "#B8B4C8" : "#F2F0F6"} sole={pj ? "#8E8AA0" : "#D9534A"} ink={ink} r={r} />}
        {arms(A, 0, C, r, ink)}
        <rect x={nx - 0.12 * r} y={cy + 0.9 * r} width={0.24 * r} height={0.26 * r} fill={mix(YOU_FACE, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.05 * r} />
        <path d={torsoD(cx, sh, hw, bot, r)} fill={`url(#${id}j)`} stroke={ink} strokeWidth={0.062 * r} />
        {pj ? (<g>
          {/* striped pyjama top: vertical stripes, notch collar, placket + buttons, chest pocket */}
          <g clipPath={`url(#${id}c)`}>{Array.from({ length: 13 }, (_, i) => <rect key={i} x={cx - 1.2 * r + i * 0.2 * r} y={sh - 0.1 * r} width={0.08 * r} height={bot - sh + 0.2 * r} fill="#6E86AE" opacity={0.75} />)}</g>
          <path d={`M ${nx - 0.36 * r} ${sh - 0.01 * r} L ${nx - 0.02 * r} ${sh + 0.48 * r} L ${nx - 0.16 * r} ${sh + 0.08 * r} Z`} fill="#B8CBE6" stroke={ink} strokeWidth={0.04 * r} />
          <path d={`M ${nx + 0.36 * r} ${sh - 0.01 * r} L ${nx + 0.02 * r} ${sh + 0.48 * r} L ${nx + 0.16 * r} ${sh + 0.08 * r} Z`} fill="#B8CBE6" stroke={ink} strokeWidth={0.04 * r} />
          <path d={`M ${nx + 0.05 * r} ${sh + 0.45 * r} L ${nx + 0.05 * r} ${bot}`} stroke={ink} strokeWidth={0.03 * r} opacity={0.6} />
          {[0.7, 1.15, 1.6, 2.05].map((y) => <circle key={y} cx={nx - 0.04 * r} cy={sh + y * r} r={0.045 * r} fill="#F4F2F8" stroke={ink} strokeWidth={0.018 * r} />)}
          <rect x={cx - 0.62 * r} y={sh + 0.5 * r} width={0.34 * r} height={0.32 * r} rx={0.03 * r} fill="#8FA7C9" stroke={ink} strokeWidth={0.03 * r} />
          <path d={`M ${cx - 0.62 * r} ${sh + 0.56 * r} L ${cx - 0.28 * r} ${sh + 0.56 * r}`} stroke="#F4F2F8" strokeWidth={0.025 * r} />
        </g>) : (<g>
          {/* track jacket: raglan seams with cream piping, chest sheen, zip + silver pull, welt pockets, tiny bolt patch */}
          {[-1, 1].map((s) => <g key={s}>
            <path d={`M ${nx + s * 0.3 * r} ${sh + 0.0 * r} C ${nx + s * 0.45 * r} ${sh + 0.2 * r} ${cx + s * 0.62 * r} ${sh + 0.45 * r} ${cx + s * 0.8 * r} ${sh + 0.66 * r}`} fill="none" stroke="#EFE3C8" strokeWidth={0.06 * r} />
            <path d={`M ${nx + s * 0.3 * r} ${sh + 0.0 * r} C ${nx + s * 0.45 * r} ${sh + 0.2 * r} ${cx + s * 0.62 * r} ${sh + 0.45 * r} ${cx + s * 0.8 * r} ${sh + 0.66 * r}`} fill="none" stroke={ink} strokeWidth={0.02 * r} transform={`translate(${s * 0.03 * r} ${0.03 * r})`} opacity={0.7} />
            <path d={`M ${cx + s * 0.62 * r} ${sh + 1.45 * r} L ${cx + s * 0.4 * r} ${sh + 1.82 * r}`} stroke={ink} strokeWidth={0.05 * r} strokeLinecap="round" />
            <path d={`M ${cx + s * 0.6 * r} ${sh + 1.5 * r} L ${cx + s * 0.42 * r} ${sh + 1.8 * r}`} stroke="#23605C" strokeWidth={0.025 * r} strokeLinecap="round" transform={`translate(${s * 0.03 * r} 0)`} />
          </g>)}
          <path d={`M ${cx - 0.55 * r} ${sh + 0.75 * r} C ${cx - 0.6 * r} ${sh + 1.1 * r} ${cx - 0.6 * r} ${sh + 1.4 * r} ${cx - 0.56 * r} ${sh + 1.7 * r}`} fill="none" stroke="#5AA8A0" strokeWidth={0.07 * r} strokeLinecap="round" opacity={0.6} />
          <path d={`M ${nx + 0.01 * r} ${sh + 0.15 * r} L ${nx + 0.01 * r} ${bot}`} stroke={ink} strokeWidth={0.035 * r} />
          <path d={`M ${nx + 0.01 * r} ${sh + 0.2 * r} L ${nx + 0.01 * r} ${bot}`} stroke="#B8BCC8" strokeWidth={0.05 * r} strokeDasharray={`${0.02 * r} ${0.025 * r}`} opacity={0.9} />
          <rect x={nx - 0.025 * r} y={sh + 0.3 * r} width={0.075 * r} height={0.17 * r} rx={0.025 * r} fill="#CDD1DC" stroke={ink} strokeWidth={0.02 * r} />
          <circle cx={nx + 0.012 * r} cy={sh + 0.3 * r} r={0.03 * r} fill="none" stroke="#CDD1DC" strokeWidth={0.015 * r} />
          <path d={`M ${nx + 0.42 * r} ${sh + 0.42 * r} l ${0.06 * r} ${0.1 * r} l ${-0.04 * r} 0 l ${0.05 * r} ${0.1 * r} l ${-0.1 * r} ${-0.12 * r} l ${0.04 * r} 0 Z`} fill="#EFE3C8" />
          {full && <rect x={cx - hw} y={bot - 0.18 * r} width={2 * hw} height={0.18 * r} fill="#23605C" stroke={ink} strokeWidth={0.04 * r} />}
          {/* stand-up collar + white tee peeking */}
          <path d={`M ${nx - 0.09 * r} ${sh - 0.06 * r} L ${nx + 0.09 * r} ${sh - 0.06 * r} L ${nx} ${sh + 0.2 * r} Z`} fill="#F4F2F8" stroke={ink} strokeWidth={0.03 * r} />
          {[-1, 1].map((s) => <g key={"c" + s}>
            <path d={`M ${nx + s * 0.38 * r} ${sh + 0.06 * r} L ${nx + s * 0.34 * r} ${sh - 0.2 * r} L ${nx + s * 0.07 * r} ${sh - 0.17 * r} L ${nx + s * 0.03 * r} ${sh + 0.16 * r} Z`} fill="#2A746F" stroke={ink} strokeWidth={0.045 * r} />
            <path d={`M ${nx + s * 0.34 * r} ${sh - 0.16 * r} L ${nx + s * 0.08 * r} ${sh - 0.13 * r}`} stroke="#EFE3C8" strokeWidth={0.025 * r} />
          </g>)}
        </g>)}
        {p.pack && <PackStraps cx={cx} sh={sh} bot={bot} r={r} ink={ink} />}
        {phones && <Headphones nx={nx} sh={sh} r={r} tape={p.tape} ink={ink} />}
        {arms(A, 1, C, r, ink)}
      </g>}
      <Head cx={cx} cy={cy + hdy} r={r} f={f} turn={turn} light={headLight(YOU_FACE, p.light)} shape="round" hair={youHair(ink)} under={p.veins ? redEyes : undefined} ink={ink} eyeScale={1.08} />
      {body && arms(A, 2, C, r, ink)}
      {p.children}
    </g>
  );
};

/* ============================================================ DAD */
const DAD_FACE = "#E4E1EA";
const dadHair = (glasses: "up" | "down" | "none", ink: string) => {
  const gy = glasses === "down" ? -0.06 : -0.8;
  return (
    <g>
      {[-1, 1].map((s) => <g key={s}>
        <path d={`M ${s * 1.0} 0.22 C ${s * 1.06} -0.3 ${s * 1.0} -0.64 ${s * 0.8} -0.84 C ${s * 0.78} -0.6 ${s * 0.8} -0.34 ${s * 0.82} -0.1 C ${s * 0.84} 0.04 ${s * 0.9} 0.16 ${s * 1.0} 0.22 Z`} fill="#4A3A30" stroke={ink} strokeWidth={0.045} />
        <path d={`M ${s * 0.92} -0.55 C ${s * 0.94} -0.4 ${s * 0.94} -0.2 ${s * 0.92} 0.0`} fill="none" stroke="#6E5A4C" strokeWidth={0.025} strokeLinecap="round" />
        <path d={`M ${s * 0.86} -0.08 L ${s * 0.9} 0.08 M ${s * 0.88} -0.3 L ${s * 0.92} -0.16`} stroke="#8E8A92" strokeWidth={0.018} strokeLinecap="round" />
      </g>)}
      {["-0.55 -0.9 C -0.3 -1.02 0.05 -1.04 0.32 -0.94", "-0.45 -0.8 C -0.15 -0.95 0.2 -0.97 0.46 -0.84", "-0.3 -0.7 C -0.05 -0.84 0.28 -0.86 0.52 -0.74"].map((d, i) =>
        <path key={i} d={`M ${d}`} fill="none" stroke="#4A3A30" strokeWidth={0.032} strokeLinecap="round" />)}
      {glasses !== "none" && <g>
        {[-1, 1].map((s) => <g key={"g" + s}>
          <rect x={s < 0 ? -0.52 : 0.1} y={gy} width={0.42} height={0.26} rx={0.09} fill="#DDE6F4" fillOpacity={0.3} stroke="#3A3040" strokeWidth={0.055} />
          <path d={`M ${s < 0 ? -0.44 : 0.18} ${gy + 0.18} L ${s < 0 ? -0.34 : 0.28} ${gy + 0.06}`} stroke="#F4F0FF" strokeWidth={0.03} strokeLinecap="round" />
          <path d={`M ${s * 0.52} ${gy + 0.08} L ${s * 0.92} ${gy + 0.14}`} stroke="#3A3040" strokeWidth={0.04} strokeLinecap="round" />
        </g>)}
        <path d={`M -0.1 ${gy + 0.1} Q 0 ${gy + 0.03} 0.1 ${gy + 0.1}`} fill="none" stroke="#3A3040" strokeWidth={0.045} />
      </g>}
    </g>
  );
};
const dadUnder = () => {
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < 44; i++) {
    const x = -0.82 + rnd(i * 3 + 1) * 1.64, y = 0.5 + rnd(i * 3 + 2) * 0.46;
    if (x * x + y * y > 0.94) continue;
    dots.push(<circle key={i} cx={x} cy={y} r={0.013} fill="#7A7086" opacity={0.75} />);
  }
  return (
    <g>
      <path d="M -0.97 0.15 C -0.9 0.6 -0.5 1.02 0 1.06 C 0.5 1.02 0.9 0.6 0.97 0.15 C 0.8 0.42 0.6 0.5 0.4 0.48 C 0.25 0.47 0.15 0.52 0 0.52 C -0.15 0.52 -0.25 0.47 -0.4 0.48 C -0.6 0.5 -0.8 0.42 -0.97 0.15 Z" fill="#A8A0A8" opacity={0.3} />
      {dots}
      {/* eye bags */}
      {[-1, 1].map((s) => <path key={s} d={`M ${s * 0.34 - 0.12} 0.2 Q ${s * 0.34} 0.27 ${s * 0.34 + 0.12} 0.2`} fill="none" stroke="#B9B4C8" strokeWidth={0.03} strokeLinecap="round" />)}
      {[-1, 1].map((s) => <path key={"b" + s} d={`M ${s * 0.34 - 0.08} 0.26 Q ${s * 0.34} 0.31 ${s * 0.34 + 0.08} 0.26`} fill="none" stroke="#B9B4C8" strokeWidth={0.022} strokeLinecap="round" opacity={0.7} />)}
      <path d="M 0.02 0.12 Q 0.07 0.22 0.0 0.26" fill="none" stroke="#B9B4C8" strokeWidth={0.025} strokeLinecap="round" />
    </g>
  );
};
const HardHat: React.FC<{ x: number; y: number; s: number; ink: string; rot?: number }> = ({ x, y, s, ink, rot = 0 }) => (
  <g transform={`rotate(${rot} ${x} ${y})`} strokeLinejoin="round">
    <ellipse cx={x} cy={y + 0.25 * s} rx={0.85 * s} ry={0.18 * s} fill="#D9AE36" stroke={ink} strokeWidth={0.06 * s} />
    <path d={`M ${x - 0.65 * s} ${y + 0.22 * s} C ${x - 0.68 * s} ${y - 0.55 * s} ${x + 0.68 * s} ${y - 0.55 * s} ${x + 0.65 * s} ${y + 0.22 * s} Z`} fill="#F2C84B" stroke={ink} strokeWidth={0.06 * s} />
    <path d={`M ${x - 0.1 * s} ${y + 0.2 * s} C ${x - 0.12 * s} ${y - 0.2 * s} ${x + 0.12 * s} ${y - 0.2 * s} ${x + 0.1 * s} ${y + 0.2 * s}`} fill="#E0B23E" stroke={ink} strokeWidth={0.035 * s} />
    <path d={`M ${x - 0.45 * s} ${y - 0.1 * s} Q ${x - 0.3 * s} ${y - 0.35 * s} ${x - 0.12 * s} ${y - 0.38 * s}`} fill="none" stroke="#FFF0B0" strokeWidth={0.06 * s} strokeLinecap="round" />
    <rect x={x + 0.25 * s} y={y - 0.08 * s} width={0.22 * s} height={0.14 * s} rx={0.03 * s} fill="#5B8FD9" stroke={ink} strokeWidth={0.02 * s} />
  </g>
);
const Keys: React.FC<{ x: number; y: number; s: number; t: number; ink: string }> = ({ x, y, s, t, ink }) => (
  <g transform={`rotate(${Math.sin(h30(t) * 7) * 14} ${x} ${y})`} strokeLinecap="round">
    <circle cx={x} cy={y + 0.15 * s} r={0.14 * s} fill="none" stroke="#C9CDD8" strokeWidth={0.05 * s} />
    {[-0.12, 0.02, 0.15].map((dx, i) => <g key={i} transform={`rotate(${dx * 120} ${x} ${y + 0.28 * s})`}>
      <path d={`M ${x} ${y + 0.28 * s} L ${x} ${y + 0.75 * s}`} stroke={ink} strokeWidth={0.12 * s} />
      <path d={`M ${x} ${y + 0.28 * s} L ${x} ${y + 0.75 * s}`} stroke={i === 1 ? "#E8C66A" : "#D2D6E0"} strokeWidth={0.07 * s} />
      <circle cx={x} cy={y + 0.3 * s} r={0.1 * s} fill={i === 2 ? "#E8893A" : i === 1 ? "#E8C66A" : "#D2D6E0"} stroke={ink} strokeWidth={0.03 * s} />
    </g>)}
  </g>
);
const LunchBox: React.FC<{ x: number; y: number; s: number; ink: string }> = ({ x, y, s, ink }) => (
  <g strokeLinejoin="round">
    <rect x={x - 0.7 * s} y={y - 0.3 * s} width={1.4 * s} height={0.62 * s} rx={0.12 * s} fill="#5B8FD9" stroke={ink} strokeWidth={0.05 * s} />
    <rect x={x - 0.62 * s} y={y - 0.24 * s} width={1.24 * s} height={0.2 * s} rx={0.06 * s} fill="#3E6EB8" />
    <path d={`M ${x - 0.55 * s} ${y - 0.3 * s} L ${x - 0.45 * s} ${y - 0.5 * s} L ${x - 0.05 * s} ${y - 0.5 * s} L ${x} ${y - 0.3 * s}`} fill="#F2E2B8" stroke={ink} strokeWidth={0.04 * s} />
    <circle cx={x + 0.32 * s} cy={y - 0.36 * s} r={0.16 * s} fill="#E8605A" stroke={ink} strokeWidth={0.04 * s} />
    <path d={`M ${x + 0.32 * s} ${y - 0.52 * s} l ${0.04 * s} ${-0.08 * s}`} stroke="#5E8A3A" strokeWidth={0.04 * s} strokeLinecap="round" />
    <rect x={x - 0.18 * s} y={y + 0.06 * s} width={0.36 * s} height={0.14 * s} rx={0.04 * s} fill="#F4F2F8" stroke={ink} strokeWidth={0.025 * s} />
  </g>
);
const Iron: React.FC<{ x: number; y: number; s: number; ink: string }> = ({ x, y, s, ink }) => (
  <g strokeLinejoin="round">
    <path d={`M ${x - 0.6 * s} ${y + 0.2 * s} L ${x + 0.45 * s} ${y + 0.2 * s} C ${x + 0.6 * s} ${y + 0.2 * s} ${x + 0.62 * s} ${y + 0.05 * s} ${x + 0.5 * s} ${y - 0.05 * s} L ${x - 0.1 * s} ${y - 0.25 * s} C ${x - 0.4 * s} ${y - 0.3 * s} ${x - 0.6 * s} ${y - 0.1 * s} ${x - 0.6 * s} ${y + 0.2 * s} Z`} fill="#8FC7E8" stroke={ink} strokeWidth={0.05 * s} />
    <path d={`M ${x - 0.62 * s} ${y + 0.2 * s} L ${x + 0.5 * s} ${y + 0.2 * s}`} stroke="#D2D6E0" strokeWidth={0.1 * s} strokeLinecap="round" />
    <path d={`M ${x - 0.35 * s} ${y - 0.18 * s} C ${x - 0.35 * s} ${y - 0.5 * s} ${x + 0.2 * s} ${y - 0.5 * s} ${x + 0.22 * s} ${y - 0.12 * s}`} fill="none" stroke={ink} strokeWidth={0.13 * s} strokeLinecap="round" />
    <path d={`M ${x - 0.35 * s} ${y - 0.18 * s} C ${x - 0.35 * s} ${y - 0.5 * s} ${x + 0.2 * s} ${y - 0.5 * s} ${x + 0.22 * s} ${y - 0.12 * s}`} fill="none" stroke="#E8E4F0" strokeWidth={0.07 * s} strokeLinecap="round" />
    <circle cx={x + 0.15 * s} cy={y + 0.02 * s} r={0.06 * s} fill="#F0525A" />
  </g>
);

/** wicker laundry basket heaped with clothes (teal hoodie, white shirt, jeans, striped sock). (x, y) = basket rim centre, s = owner's r */
const LaundryBasket: React.FC<{ x: number; y: number; s: number; ink: string }> = ({ x, y, s, ink }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* heap: blobs poking above the rim */}
    <path d={`M ${x - 0.95 * s} ${y + 0.05 * s} C ${x - 0.95 * s} ${y - 0.3 * s} ${x - 0.45 * s} ${y - 0.42 * s} ${x - 0.15 * s} ${y - 0.2 * s} C ${x - 0.05 * s} ${y - 0.1 * s} ${x - 0.3 * s} ${y + 0.05 * s} ${x - 0.95 * s} ${y + 0.05 * s} Z`} fill="#2F7F7A" stroke={ink} strokeWidth={0.04 * s} />
    <path d={`M ${x - 0.3 * s} ${y + 0.05 * s} C ${x - 0.3 * s} ${y - 0.45 * s} ${x + 0.35 * s} ${y - 0.5 * s} ${x + 0.45 * s} ${y - 0.1 * s} C ${x + 0.5 * s} ${y + 0.02 * s} ${x + 0.2 * s} ${y + 0.05 * s} ${x - 0.3 * s} ${y + 0.05 * s} Z`} fill="#F1EDE6" stroke={ink} strokeWidth={0.04 * s} />
    <path d={`M ${x - 0.1 * s} ${y - 0.28 * s} l ${0.08 * s} ${0.05 * s} M ${x + 0.1 * s} ${y - 0.3 * s} l ${0.0 * s} ${0.08 * s}`} stroke="#C8C4D4" strokeWidth={0.025 * s} />
    <path d={`M ${x + 0.3 * s} ${y + 0.05 * s} C ${x + 0.35 * s} ${y - 0.3 * s} ${x + 0.8 * s} ${y - 0.32 * s} ${x + 0.92 * s} ${y + 0.05 * s} Z`} fill="#4A5A9A" stroke={ink} strokeWidth={0.04 * s} />
    <path d={`M ${x + 0.55 * s} ${y - 0.18 * s} q ${0.06 * s} ${0.1 * s} ${0.02 * s} ${0.2 * s}`} fill="none" stroke="#6A7AB8" strokeWidth={0.025 * s} />
    <path d={`M ${x + 0.85 * s} ${y} q ${0.25 * s} ${0.05 * s} ${0.3 * s} ${0.32 * s}`} fill="none" stroke={ink} strokeWidth={0.13 * s} />
    <path d={`M ${x + 0.85 * s} ${y} q ${0.25 * s} ${0.05 * s} ${0.3 * s} ${0.32 * s}`} fill="none" stroke="#F1EDE6" strokeWidth={0.08 * s} strokeDasharray={`${0.05 * s} ${0.05 * s}`} />
    {/* basket body: tapered tub, rim band, weave, handle slots */}
    <path d={`M ${x - 1.05 * s} ${y} L ${x - 0.88 * s} ${y + 0.85 * s} Q ${x} ${y + 0.92 * s} ${x + 0.88 * s} ${y + 0.85 * s} L ${x + 1.05 * s} ${y} Z`} fill="#C9A36B" stroke={ink} strokeWidth={0.05 * s} />
    {[0.22, 0.42, 0.62].map((q) => <path key={q} d={`M ${x - (1.05 - q * 0.2) * s} ${y + q * s} Q ${x} ${y + (q + 0.06) * s} ${x + (1.05 - q * 0.2) * s} ${y + q * s}`} fill="none" stroke="#A8844E" strokeWidth={0.03 * s} />)}
    {Array.from({ length: 9 }, (_, i) => { const u = -0.8 + i * 0.2; return <path key={i} d={`M ${x + u * s} ${y + 0.12 * s} L ${x + u * 0.86 * s} ${y + 0.82 * s}`} stroke="#B48E58" strokeWidth={0.025 * s} />; })}
    <rect x={x - 1.1 * s} y={y - 0.06 * s} width={2.2 * s} height={0.16 * s} rx={0.06 * s} fill="#D9B880" stroke={ink} strokeWidth={0.045 * s} />
    <path d={`M ${x - 1.0 * s} ${y - 0.02 * s} L ${x + 0.9 * s} ${y - 0.02 * s}`} stroke="#EBD2A4" strokeWidth={0.025 * s} opacity={0.8} />
    {[-1, 1].map((sd) => <rect key={sd} x={x + sd * 0.7 * s - 0.12 * s} y={y + 0.18 * s} width={0.24 * s} height={0.08 * s} rx={0.04 * s} fill="#6E5236" />)}
  </g>
);

export const Dad: React.FC<CastProps & { glasses?: "up" | "down" | "none"; tapeK?: number }> = (p) => {
  const { cx, cy, r, t, turn = 0, ink = INK } = p;
  const pose = p.pose ?? "stand", home = p.outfit !== "work", pt = t - (p.poseAt ?? 0), full = !!p.full;
  let hdx = 0, hdy = Math.sin(h30(t) * 1.8) * 0.01 * r, look = 0, tiltAdd = 0, sink = 0;
  let glasses: "up" | "down" | "none" = p.glasses ?? "up";
  const ov: Partial<Expr> = {};
  // head acting per pose
  if (pose === "slump") { sink = 0.2 * r; tiltAdd = -6; }
  if (pose === "iron") { look = 0.22; glasses = p.glasses ?? "down"; }
  if (pose === "lunch") { look = 0.18; }
  if (pose === "tape") { sink = 0.14 * r; look = 0.3; glasses = p.glasses ?? "down"; }
  if (pose === "controller") { hdy += 0.06 * r; look = 0.08; }
  if (pose === "crouch") { tiltAdd = 4; }
  if (pose === "doze") {
    const k = pt < 0.4 ? 0 : pt < 1.0 ? 1 : pt < 1.6 ? 2 : 3;
    hdy += [0, 0.1, 0.2, 0.32][k] * r; tiltAdd = [-6, -12, -18, -25][k] + 8; look = [0, 0.12, 0.22, 0.3][k];
    if (k >= 1) Object.assign(ov, { eyes: "closed" as Eyes, brows: "flat" as Brows });
    if (k >= 3) Object.assign(ov, { mouth: "o" as Mouth, mouthScale: 0.35 + 0.1 * Math.sin(h30(pt) * 2.2) });   // snore breath on 2-frame holds
  }
  if (pose === "basket") { look = 0.14; tiltAdd = -4; }
  if (pose === "write") { look = 0.26; }
  if (pose === "rub") { tiltAdd = -6; if (pt > 0.15) Object.assign(ov, { eyes: "squeeze" as Eyes }); }
  if (pose === "wake") {
    const lift = pt < 0.3 ? 0 : pt < 0.55 ? 1 : pt < 0.8 ? 2 : 3;
    hdy += [0.32, 0.22, 0.1, 0][lift] * r; tiltAdd = [-25, -18, -10, -4][lift] + 8; look = [0.3, 0.2, 0.08, 0][lift];
    if (pt < 0.3) Object.assign(ov, { eyes: "closed" as Eyes, mouth: "flat" as Mouth, brows: "flat" as Brows });
    else if (pt < 0.45) Object.assign(ov, { eyes: "open" as Eyes, lid: 0.8 });
  }
  const f = resolveFace({ ...p, look: (p.look ?? 0) + look, tilt: (p.tilt ?? 0) + tiltAdd }, "tired", 2, true, ov);
  const sh = cy + 1.08 * r - sink, nx = cx + turn * 0.12 * r, hw = 0.9 * r, bot = full || pose === "crouch" ? cy + (pose === "crouch" ? 2.5 : 3.0) * r : Math.max(cy + 3.6 * r, 760);
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 1.0 * r, sh + 0.32 * r], e: [cx + s * 1.13 * r, sh + 1.15 * r], h: [cx + s * 1.08 * r, sh + 2.05 * r], layer: 0, side: s, hr: 0.21 * r });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const k = sst(pt / 0.22);
  const up = (base: ArmSpec, tgt: Omit<ArmSpec, "s">): ArmSpec => ({ ...base, ...tgt, e: lp(base.e, tgt.e, k), h: lp(base.h, tgt.h, k) });
  switch (pose) {
    case "door": A = [L, up(R, { e: [cx + 1.6 * r, sh + 1.0 * r], h: [cx + 1.42 * r, sh - 0.12 * r], layer: 1, arc: 270, prop: <Keys x={cx + 1.42 * r} y={sh - 0.22 * r} s={0.42 * r} t={t} ink={ink} /> })]; break;
    case "hardhat": A = [{ ...L, e: [cx - 1.3 * r, sh + 1.05 * r], h: [cx - 0.82 * r, sh + 1.3 * r], layer: 2, arc: 30, propUnder: <HardHat x={cx - 1.32 * r} y={sh + 1.0 * r} s={0.62 * r} ink={ink} rot={-14} /> }, R]; break;
    case "slump": A = [{ ...L, e: [cx - 1.1 * r, sh + 1.15 * r], h: [cx - 0.3 * r, sh + 1.32 * r], layer: 1, arc: 0 },
      { ...R, e: [cx + 1.02 * r, sh + 1.4 * r], h: [cx + 0.14 * r, cy + hdy + 1.02 * r], layer: 2, arc: 270, hr: 0.22 * r }]; break;
    case "crouch": A = [-1, 1].map((s): ArmSpec => ({ ...(s < 0 ? L : R), e: [cx + s * 1.25 * r, sh + 0.95 * r], h: [cx + s * 0.75 * r, sh + 1.62 * r], layer: 2, arc: 90, side: s as -1 | 1 })); break;
    case "iron": { const key = [-0.35, 0.15, 0.6][Math.floor(((pt % 0.8) / 0.8) * 3)], hx = cx + 0.75 * r + key * r;
      A = [{ ...L, e: [cx - 1.25 * r, sh + 1.05 * r], h: [cx - 0.7 * r, sh + 1.42 * r], layer: 1, arc: 90 },
        { ...R, e: [cx + 1.45 * r, sh + 1.0 * r], h: [hx, sh + 1.3 * r], layer: 2, arc: 90, propUnder: <g><Iron x={hx} y={sh + 1.48 * r} s={0.5 * r} ink={ink} /><Steam x={hx - 0.25 * r} y={sh + 1.3 * r} s={0.7 * r} t={pt} /></g> }]; break; }
    case "lunch": { const dip = (Math.floor(pt / 0.5) % 2) * 0.12 * r;
      A = [{ ...L, e: [cx - 1.2 * r, sh + 1.1 * r], h: [cx - 0.55 * r, sh + 1.32 * r], layer: 2, arc: 0, propUnder: <LunchBox x={cx} y={sh + 1.42 * r} s={0.6 * r} ink={ink} /> },
        { ...R, e: [cx + 1.2 * r, sh + 1.0 * r], h: [cx + 0.35 * r, sh + 1.05 * r + dip], layer: 2, arc: 200, propUnder: <rect x={cx + 0.12 * r} y={sh + 0.98 * r + dip} width={0.42 * r} height={0.26 * r} rx={0.05 * r} fill="#F2E2B8" stroke={ink} strokeWidth={0.03 * r} /> }]; break; }
    case "tape": { const tk = p.tapeK ?? clamp((pt - 0.2) / 1.2);
      A = [{ ...L, e: [cx - 1.1 * r, sh + 1.0 * r], h: [cx - 0.34 * r, sh + 0.78 * r], layer: 2, arc: 330, propUnder: <g transform={`rotate(-8 ${cx} ${sh + 0.7 * r})`}>
          <path d={`M ${cx - 0.42 * r} ${sh + 0.85 * r} C ${cx - 0.45 * r} ${sh + 0.2 * r} ${cx + 0.45 * r} ${sh + 0.2 * r} ${cx + 0.42 * r} ${sh + 0.85 * r}`} fill="none" stroke={ink} strokeWidth={0.12 * r} />
          <path d={`M ${cx - 0.42 * r} ${sh + 0.85 * r} C ${cx - 0.45 * r} ${sh + 0.2 * r} ${cx + 0.45 * r} ${sh + 0.2 * r} ${cx + 0.42 * r} ${sh + 0.85 * r}`} fill="none" stroke="#2B2A3A" strokeWidth={0.075 * r} />
          {[-1, 1].map((s) => <ellipse key={s} cx={cx + s * 0.44 * r} cy={sh + 0.92 * r} rx={0.16 * r} ry={0.22 * r} fill="#D9534A" stroke={ink} strokeWidth={0.04 * r} />)}
          {tk > 0.1 && <rect x={cx - 0.08 * r} y={sh + 0.36 * r} width={0.16 * r} height={0.2 * r * Math.min(1, tk * 2)} fill="#5B8FD9" stroke={ink} strokeWidth={0.015 * r} transform={`rotate(35 ${cx} ${sh + 0.42 * r})`} />}
          {tk > 0.55 && <rect x={cx - 0.08 * r} y={sh + 0.36 * r} width={0.16 * r} height={0.2 * r * Math.min(1, (tk - 0.5) * 2)} fill="#5B8FD9" stroke={ink} strokeWidth={0.015 * r} transform={`rotate(-35 ${cx} ${sh + 0.42 * r})`} />}
        </g> },
        { ...R, e: [cx + 1.1 * r, sh + 1.0 * r], h: [cx + 0.38 * r, sh + 0.72 * r], layer: 2, arc: 200, prop: <g><circle cx={cx + 0.56 * r} cy={sh + 0.62 * r} r={0.15 * r} fill="#5B8FD9" stroke={ink} strokeWidth={0.03 * r} /><circle cx={cx + 0.56 * r} cy={sh + 0.62 * r} r={0.07 * r} fill="#EDE8F4" stroke={ink} strokeWidth={0.02 * r} /></g> }]; break; }
    case "doze": case "wake": A = [-1, 1].map((s): ArmSpec => ({ ...(s < 0 ? L : R), e: [cx + s * 1.2 * r, sh + 1.1 * r], h: [cx + s * 0.55 * r, sh + 1.72 * r], layer: 1, arc: 90, side: s as -1 | 1 })); break;
    case "controller": A = [up(L, { e: [cx - 1.2 * r, sh + 1.2 * r], h: [cx - 0.36 * r, sh + 1.0 * r], layer: 2, arc: 330, propUnder: <Controller x={cx} y={sh + 0.97 * r} w={0.95 * r} ink={ink} col="#4A4A64" /> }),
      up(R, { e: [cx + 1.2 * r, sh + 1.2 * r], h: [cx + 0.36 * r, sh + 1.0 * r], layer: 2, arc: 210 })]; break;
    case "offer": A = [up(L, { e: [cx - 1.5 * r, sh + 0.85 * r], h: [cx - 1.95 * r, sh + 0.55 * r], layer: 1, arc: 0, prop: <PlateToast x={cx - 2.0 * r} y={sh + 0.38 * r} s={0.5 * r} ink={ink} /> }), R]; break;
    case "basket": A = [up(L, { e: [cx - 1.35 * r, sh + 1.05 * r], h: [cx - 0.95 * r, sh + 1.45 * r], layer: 2, arc: 30, propUnder: <LaundryBasket x={cx} y={sh + 1.55 * r} s={r} ink={ink} /> }),
      up(R, { e: [cx + 1.35 * r, sh + 1.05 * r], h: [cx + 0.95 * r, sh + 1.45 * r], layer: 2, arc: 150 })]; break;
    case "rub": A = [L, up(R, { e: [cx + 1.25 * r, sh + 0.6 * r], h: [cx + 0.36 * r + (Math.floor(pt * 30 / 3) % 2) * 0.05 * r, cy + 0.02 * r], layer: 2, arc: 200 })]; break;
    case "write": { const wig = (Math.floor(pt * 30 / 2) % 2) * 0.04 * r;
      A = [{ ...L, e: [cx - 1.2 * r, sh + 1.1 * r], h: [cx - 0.45 * r, sh + 1.38 * r], layer: 2, arc: 0, propUnder: <g>
          <rect x={cx - 0.5 * r} y={sh + 1.3 * r} width={0.62 * r} height={0.42 * r} rx={0.02 * r} fill="#F4EFD8" stroke={ink} strokeWidth={0.025 * r} transform={`rotate(-4 ${cx} ${sh + 1.5 * r})`} />
          {[0.1, 0.18, 0.26].map((q) => <path key={q} d={`M ${cx - 0.4 * r} ${sh + (1.3 + q) * r} h ${(q === 0.26 ? 0.22 : 0.42) * r}`} stroke="#5B6EA0" strokeWidth={0.018 * r} strokeLinecap="round" />)}
          <path d={`M ${cx + 0.0 * r} ${sh + 1.6 * r} c ${0.03 * r} ${-0.05 * r} ${0.08 * r} ${-0.05 * r} ${0.08 * r} 0 c 0 ${0.04 * r} ${-0.08 * r} ${0.08 * r} ${-0.08 * r} ${0.08 * r} c 0 0 ${-0.08 * r} ${-0.04 * r} ${-0.08 * r} ${-0.08 * r} c 0 ${-0.05 * r} ${0.05 * r} ${-0.05 * r} ${0.08 * r} 0 Z`} fill="#E8605A" />
        </g> },
        { ...R, e: [cx + 1.2 * r, sh + 1.05 * r], h: [cx + 0.25 * r + wig, sh + 1.4 * r], layer: 2, arc: 200, prop: <path d={`M ${cx + 0.22 * r + wig} ${sh + 1.48 * r} l ${-0.06 * r} ${0.14 * r}`} stroke={ink} strokeWidth={0.06 * r} strokeLinecap="round" /> }]; break; }
  }
  const C: Cloth = home ? { fill: "#8D8A94", shade: "#74717C", sheen: "#AAA7B2", skin: DAD_FACE, pushed: true, patch: undefined, w: 0.46 * r }
    : { fill: "#8A5A3C", shade: "#6E4630", sheen: "#B07E5A", cuff: "#5E3B28", skin: DAD_FACE, w: 0.46 * r };
  const id = useCid("dad"), body = p.body !== false;
  const heather: React.ReactNode[] = [];
  if (home && body) for (let i = 0; i < 46; i++) heather.push(<circle key={i} cx={cx - hw + rnd(i * 5 + 3) * 2 * hw} cy={sh + 0.1 * r + rnd(i * 5 + 4) * (Math.min(bot, sh + 2.4 * r) - sh)} r={0.016 * r} fill={i % 2 ? "#A3A0AA" : "#76737E"} />);
  // darned elbow patch on the left arm
  const CL: Cloth = home ? { ...C, patch: "#6E7AA0" } : C;
  const legsFull = full || pose === "crouch";
  const crouch = pose === "crouch";
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {body && <g>
        <defs>
          <linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={home ? "#9A97A2" : "#9A6646"} /><stop offset="0.55" stopColor={C.fill} /><stop offset="1" stopColor={C.shade} /></linearGradient>
          <clipPath id={`${id}c`}><path d={torsoD(cx, sh, hw, bot, r)} /></clipPath>
        </defs>
        {legsFull && <Legs hips={[[cx - 0.36 * r, bot - 0.1 * r], [cx + 0.36 * r, bot - 0.1 * r]]}
          knees={crouch ? [[cx - 0.85 * r, sh + 1.7 * r], [cx + 0.85 * r, sh + 1.7 * r]] : [[cx - 0.38 * r, cy + 3.95 * r], [cx + 0.38 * r, cy + 3.95 * r]]}
          feet={crouch ? [[cx - 0.7 * r, sh + 2.95 * r], [cx + 0.7 * r, sh + 2.95 * r]] : [[cx - 0.4 * r, cy + 4.9 * r], [cx + 0.4 * r, cy + 4.9 * r]]}
          w={0.42 * r} fill={home ? "#4A4E66" : "#3E4256"} seam={home ? "#6A6E8A" : "#5A5E78"} shoe={home ? "#8A7A9A" : "#5A4030"} sole={home ? "#B8A8C4" : "#2E2018"} ink={ink} r={r} />}
        {arms(A, 0, C, r, ink, CL)}
        <rect x={nx - 0.14 * r} y={cy + 0.88 * r - sink} width={0.28 * r} height={0.28 * r} fill={mix(DAD_FACE, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.05 * r} />
        <path d={torsoD(cx, sh, hw, bot, r)} fill={`url(#${id}j)`} stroke={ink} strokeWidth={0.062 * r} />
        {home ? (<g>
          {/* heather crewneck: speckle, ribbed crew collar, side seams, ribbed hem when the whole figure shows */}
          <g clipPath={`url(#${id}c)`}>{heather}</g>
          <path d={`M ${nx - 0.38 * r} ${sh - 0.03 * r} Q ${nx} ${sh + 0.38 * r} ${nx + 0.38 * r} ${sh - 0.03 * r}`} fill="none" stroke={ink} strokeWidth={0.16 * r} />
          <path d={`M ${nx - 0.38 * r} ${sh - 0.03 * r} Q ${nx} ${sh + 0.38 * r} ${nx + 0.38 * r} ${sh - 0.03 * r}`} fill="none" stroke="#7E7B86" strokeWidth={0.1 * r} />
          <path d={`M ${nx - 0.38 * r} ${sh - 0.03 * r} Q ${nx} ${sh + 0.38 * r} ${nx + 0.38 * r} ${sh - 0.03 * r}`} fill="none" stroke="#9C99A4" strokeWidth={0.1 * r} strokeDasharray={`${0.012 * r} ${0.04 * r}`} />
          <path d={`M ${cx - 0.6 * r} ${sh + 0.7 * r} C ${cx - 0.64 * r} ${sh + 1.1 * r} ${cx - 0.62 * r} ${sh + 1.5 * r} ${cx - 0.58 * r} ${sh + 1.9 * r}`} fill="none" stroke="#AAA7B2" strokeWidth={0.07 * r} strokeLinecap="round" opacity={0.6} />
          <path d={`M ${cx + 0.2 * r} ${sh + 1.2 * r} q ${0.08 * r} ${0.04 * r} ${0.14 * r} 0`} fill="none" stroke="#6E6B76" strokeWidth={0.025 * r} strokeLinecap="round" />
          {legsFull && <rect x={cx - hw} y={bot - 0.2 * r} width={2 * hw} height={0.2 * r} fill="#7E7B86" stroke={ink} strokeWidth={0.04 * r} />}
        </g>) : (<g>
          {/* rust canvas work jacket: yoke + topstitch, corduroy collar, grey tee, snap placket, two flap pockets, orange lanyard + ID card */}
          <path d={`M ${cx - hw} ${sh + 0.42 * r} Q ${cx} ${sh + 0.5 * r} ${cx + hw} ${sh + 0.42 * r}`} fill="none" stroke={ink} strokeWidth={0.03 * r} opacity={0.7} />
          <path d={`M ${cx - hw} ${sh + 0.48 * r} Q ${cx} ${sh + 0.56 * r} ${cx + hw} ${sh + 0.48 * r}`} fill="none" stroke="#C9A07A" strokeWidth={0.015 * r} strokeDasharray={`${0.03 * r} ${0.025 * r}`} />
          <path d={`M ${nx - 0.2 * r} ${sh - 0.05 * r} L ${nx + 0.2 * r} ${sh - 0.05 * r} L ${nx} ${sh + 0.42 * r} Z`} fill="#8E8C96" stroke={ink} strokeWidth={0.03 * r} />
          {[-1, 1].map((s) => <g key={s}>
            <path d={`M ${nx + s * 0.1 * r} ${sh - 0.12 * r} L ${nx + s * 0.58 * r} ${sh - 0.04 * r} L ${nx + s * 0.46 * r} ${sh + 0.42 * r} L ${nx + s * 0.04 * r} ${sh + 0.36 * r} Z`} fill="#5E3B28" stroke={ink} strokeWidth={0.045 * r} />
            {[0.2, 0.3, 0.4].map((q) => <path key={q} d={`M ${nx + s * q * r} ${sh - 0.06 * r} L ${nx + s * (q - 0.06) * r} ${sh + 0.32 * r}`} stroke="#7A5038" strokeWidth={0.02 * r} />)}
            <rect x={nx + (s < 0 ? -0.66 : 0.22) * r} y={sh + 0.62 * r} width={0.44 * r} height={0.42 * r} rx={0.03 * r} fill="#7E5034" stroke={ink} strokeWidth={0.035 * r} />
            <path d={`M ${nx + (s < 0 ? -0.68 : 0.2) * r} ${sh + 0.6 * r} L ${nx + (s < 0 ? -0.2 : 0.68) * r} ${sh + 0.6 * r} L ${nx + (s < 0 ? -0.22 : 0.66) * r} ${sh + 0.76 * r} Q ${nx + (s < 0 ? -0.44 : 0.44) * r} ${sh + 0.84 * r} ${nx + (s < 0 ? -0.66 : 0.22) * r} ${sh + 0.76 * r} Z`} fill="#6E4630" stroke={ink} strokeWidth={0.035 * r} />
            <circle cx={nx + s * 0.44 * r} cy={sh + 0.75 * r} r={0.03 * r} fill="#C9B8A0" stroke={ink} strokeWidth={0.012 * r} />
            <rect x={nx + (s < 0 ? -0.62 : 0.26) * r} y={sh + 0.82 * r} width={0.36 * r} height={0.18 * r} fill="none" stroke="#C9A07A" strokeWidth={0.012 * r} strokeDasharray={`${0.025 * r} ${0.02 * r}`} />
          </g>)}
          <path d={`M ${nx + 0.03 * r} ${sh + 0.4 * r} L ${nx + 0.03 * r} ${bot}`} stroke={ink} strokeWidth={0.03 * r} />
          {[1.25, 1.65, 2.05].map((y) => <circle key={y} cx={nx + 0.1 * r} cy={sh + y * r} r={0.035 * r} fill="#C9B8A0" stroke={ink} strokeWidth={0.015 * r} />)}
          <path d={`M ${cx - 0.3 * r} ${sh + 1.9 * r} l ${0.12 * r} ${0.02 * r} M ${cx + 0.5 * r} ${sh + 1.5 * r} l ${0.08 * r} ${-0.03 * r}`} stroke="#A87A58" strokeWidth={0.04 * r} strokeLinecap="round" />
          <path d={`M ${nx - 0.24 * r} ${sh - 0.02 * r} L ${nx - 0.02 * r} ${sh + 0.95 * r} L ${nx + 0.06 * r} ${sh + 0.95 * r} L ${nx + 0.26 * r} ${sh - 0.02 * r}`} fill="none" stroke="#E8893A" strokeWidth={0.045 * r} />
          <rect x={nx - 0.03 * r} y={sh + 0.92 * r} width={0.12 * r} height={0.08 * r} rx={0.02 * r} fill="#C9CDD8" stroke={ink} strokeWidth={0.015 * r} />
          <g transform={`rotate(4 ${nx + 0.02 * r} ${sh + 1.2 * r})`}>
            <rect x={nx - 0.14 * r} y={sh + 0.99 * r} width={0.32 * r} height={0.42 * r} rx={0.04 * r} fill="#F4F2F8" stroke={ink} strokeWidth={0.025 * r} />
            <rect x={nx - 0.09 * r} y={sh + 1.05 * r} width={0.12 * r} height={0.14 * r} fill="#8A9AC0" />
            <path d={`M ${nx + 0.06 * r} ${sh + 1.08 * r} h ${0.08 * r} M ${nx + 0.06 * r} ${sh + 1.14 * r} h ${0.06 * r} M ${nx - 0.09 * r} ${sh + 1.26 * r} h ${0.22 * r} M ${nx - 0.09 * r} ${sh + 1.32 * r} h ${0.16 * r}`} stroke="#8E8AA0" strokeWidth={0.018 * r} />
            <rect x={nx - 0.14 * r} y={sh + 0.99 * r} width={0.32 * r} height={0.04 * r} fill="#E8893A" />
          </g>
        </g>)}
        {arms(A, 1, C, r, ink, CL)}
      </g>}
      <Head cx={cx + hdx} cy={cy + hdy} r={r} f={f} turn={turn} light={headLight(DAD_FACE, p.light)} shape="box" hair={dadHair(glasses, ink)} under={dadUnder()} ink={ink} />
      {body && arms(A, 2, C, r, ink, CL)}
      {p.children}
    </g>
  );
};

/* ============================================================ SISTER */
const SIS_FACE = "#EEEAF0";
const sisHair = (ink: string, back = false) => (
  <g>
    {[-1, 1].map((s) => <g key={s}>
      <circle cx={s * 0.88} cy={-0.86} r={0.38} fill="#5A3A2A" stroke={ink} strokeWidth={0.05} />
      <path d={`M ${s * 0.7} -1.04 Q ${s * 0.86} -1.16 ${s * 1.02} -1.04`} fill="none" stroke="#7A5440" strokeWidth={0.07} strokeLinecap="round" />
      <path d={`M ${s * 0.78} -0.78 q ${s * 0.1} -0.08 ${s * 0.2} 0 M ${s * 0.9} -0.64 q ${s * 0.08} -0.06 ${s * 0.16} 0.02`} fill="none" stroke={ink} strokeWidth={0.022} strokeLinecap="round" opacity={0.5} />
      <ellipse cx={s * 0.66} cy={-0.66} rx={0.11} ry={0.09} fill="#F2C84B" stroke={ink} strokeWidth={0.03} />
      <ellipse cx={s * 0.63} cy={-0.69} rx={0.035} ry={0.025} fill="#FFF0B0" />
    </g>)}
    {back
      ? <path d="M -1.0 0.3 C -1.06 -0.7 -0.6 -1.06 0 -1.06 C 0.6 -1.06 1.06 -0.7 1.0 0.3 C 0.7 0.55 -0.7 0.55 -1.0 0.3 Z" fill="#5A3A2A" stroke={ink} strokeWidth={0.05} />
      : <path d="M -1.0 -0.05 C -1.02 -0.72 -0.6 -1.06 0 -1.06 C 0.6 -1.06 1.02 -0.72 1.0 -0.05 C 0.94 -0.3 0.8 -0.48 0.6 -0.52 C 0.3 -0.56 0.05 -0.5 -0.15 -0.4 C -0.28 -0.34 -0.4 -0.38 -0.5 -0.47 C -0.7 -0.5 -0.92 -0.35 -1.0 -0.05 Z" fill="#5A3A2A" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />}
    <path d="M -0.55 -0.88 Q 0 -1.02 0.5 -0.86" fill="none" stroke="#7A5440" strokeWidth={0.06} strokeLinecap="round" />
    {back && <path d="M 0 -1.04 L 0 0.3" stroke={ink} strokeWidth={0.025} opacity={0.5} />}
  </g>
);
const sisUnder = () => <g>{[-1, 1].map((s) => <ellipse key={s} cx={s * 0.42} cy={0.2} rx={0.1} ry={0.065} fill="#F2A6B8" opacity={0.85} />)}</g>;
const JuiceBox: React.FC<{ x: number; y: number; s: number; ink: string; mouth: P2 }> = ({ x, y, s, ink, mouth }) => (
  <g strokeLinejoin="round">
    <path d={`M ${x + 0.12 * s} ${y - 0.5 * s} L ${mouth[0]} ${mouth[1]}`} stroke={ink} strokeWidth={0.1 * s} strokeLinecap="round" />
    <path d={`M ${x + 0.12 * s} ${y - 0.5 * s} L ${mouth[0]} ${mouth[1]}`} stroke="#F2F0F8" strokeWidth={0.05 * s} strokeLinecap="round" />
    <rect x={x - 0.3 * s} y={y - 0.5 * s} width={0.6 * s} height={0.95 * s} rx={0.05 * s} fill="#F2A14A" stroke={ink} strokeWidth={0.06 * s} />
    <circle cx={x} cy={y} r={0.18 * s} fill="#F2C84B" /><path d={`M ${x - 0.05 * s} ${y - 0.17 * s} l ${0.06 * s} ${-0.08 * s}`} stroke="#5E8A3A" strokeWidth={0.05 * s} strokeLinecap="round" />
    <rect x={x - 0.3 * s} y={y + 0.25 * s} width={0.6 * s} height={0.1 * s} fill="#F4F2F8" />
  </g>
);

export const Sister: React.FC<CastProps & { bunny?: boolean }> = (p) => {
  const { cx, cy: cy0, r, t, turn = 0, ink = INK } = p;
  const pose = p.pose ?? "stand", onesie = p.outfit === "onesie", pt = t - (p.poseAt ?? 0);
  const alt = Math.floor(pt / 0.13) % 2;   // tantrum 2-pose cycle
  let cy = cy0, tiltAdd = 0; const ov: Partial<Expr> = {};
  if (pose === "jump") cy -= Math.abs(Math.sin(h30(pt) * Math.PI * 2.2)) * 0.45 * r;
  if (pose === "tantrum") { tiltAdd = alt ? 7 : -7; }
  if (pose === "hold") cy -= Math.abs(Math.sin(h30(pt) * Math.PI * 1.6)) * 0.12 * r;   // skipping beside you
  const dflt = pose === "tantrum" ? "tantrum" : pose === "asleep" ? "asleep" : pose === "yawn" ? "yawn" : pose === "hold" ? "happy" : "sugar";
  const f = resolveFace({ ...p, tilt: (p.tilt ?? 0) + tiltAdd }, dflt, 3, false, ov);
  const sh = cy + 1.0 * r, nx = cx + turn * 0.1 * r, hw = 0.6 * r, hem = sh + 1.62 * r, foot = sh + 2.75 * r;
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 0.66 * r, sh + 0.25 * r], e: [cx + s * 0.8 * r, sh + 0.75 * r], h: [cx + s * 0.78 * r, sh + 1.28 * r], layer: 0, side: s, hr: 0.17 * r });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const bunny = p.bunny ?? (pose !== "tantrum" && pose !== "flop");
  let bunnyEl: React.ReactNode = null;
  switch (pose) {
    case "stand": case "sit": A = [L, { ...R, e: [cx + 0.95 * r, sh + 0.8 * r], h: [cx + 0.45 * r, sh + 1.0 * r], layer: 1, arc: 180 }];
      if (bunny) bunnyEl = <MrEars x={cx + 0.72 * r} y={sh + 0.95 * r} s={0.3 * r} rot={-12} ink={ink} />; break;
    case "juice": A = [{ ...L, e: [cx - 0.95 * r, sh + 0.75 * r], h: [cx - 0.32 * r, cy + 0.82 * r], layer: 2, arc: 0, propUnder: <JuiceBox x={cx - 0.28 * r} y={cy + 0.72 * r} s={0.48 * r} ink={ink} mouth={[cx + 0.0 * r, cy + 0.42 * r]} /> },
      { ...R, e: [cx + 0.95 * r, sh + 0.8 * r], h: [cx + 0.45 * r, sh + 1.0 * r], layer: 1, arc: 180 }];
      if (bunny) bunnyEl = <MrEars x={cx + 0.72 * r} y={sh + 0.95 * r} s={0.3 * r} rot={-12} ink={ink} />; break;
    case "tantrum": { const a: P2 = [cx - 1.15 * r, cy - 0.35 * r], b: P2 = [cx + 1.05 * r, sh + 0.5 * r];
      A = [{ ...L, e: [cx - 1.25 * r, alt ? sh + 0.2 * r : sh - 0.1 * r], h: alt ? [cx - 1.05 * r, sh + 0.55 * r] : a, layer: 1, arc: 270, hr: 0.19 * r },
        { ...R, e: [cx + 1.25 * r, alt ? sh - 0.1 * r : sh + 0.2 * r], h: alt ? [cx + 1.15 * r, cy - 0.35 * r] : b, layer: 1, arc: 270, hr: 0.19 * r }]; break; }
    case "jump": A = [-1, 1].map((s): ArmSpec => ({ ...(s < 0 ? L : R), e: [cx + s * 1.05 * r, sh - 0.05 * r], h: [cx + s * 1.25 * r, cy - 0.6 * r], layer: 1, arc: 270, side: s as -1 | 1 }));
      if (bunny) bunnyEl = <MrEars x={cx + 1.3 * r} y={cy - 0.75 * r} s={0.26 * r} rot={18} ink={ink} />; break;
    case "asleep": if (bunny) bunnyEl = <MrEars x={cx + 0.3 * r} y={sh + 0.85 * r} s={0.3 * r} rot={-30} ink={ink} />;
      A = [{ ...L, e: [cx - 0.85 * r, sh + 0.85 * r], h: [cx + 0.05 * r, sh + 1.0 * r], layer: 2, arc: 0 }, R]; break;
    case "flop": A = [-1, 1].map((s): ArmSpec => ({ ...(s < 0 ? L : R), e: [cx + s * 1.2 * r, sh + 0.5 * r], h: [cx + s * 1.6 * r, sh + 0.75 * r], layer: 0, arc: 90, side: s as -1 | 1 })); break;
    case "yawn": A = [{ ...L, e: [cx - 0.92 * r, sh + 0.7 * r], h: [cx - 0.82 * r, sh + 1.2 * r], layer: 1, arc: 90 },
      { ...R, e: [cx + 0.95 * r, sh + 0.55 * r], h: [cx + 0.12 * r, cy + 0.5 * r], layer: 2, arc: 180 }];
      if (bunny) bunnyEl = <MrEars x={cx - 0.74 * r} y={sh + 1.8 * r} s={0.28 * r} rot={6 + Math.sin(h30(pt) * 3) * 6} ink={ink} />; break;   // dangling by its one ear from her mitten
    case "hold": A = [{ ...L, e: [cx - 0.95 * r, sh + 0.45 * r], h: [cx - 1.2 * r, sh + 0.05 * r], layer: 1, arc: 0 },
      { ...R, e: [cx + 0.95 * r, sh + 0.8 * r], h: [cx + 0.45 * r, sh + 1.0 * r], layer: 1, arc: 180 }];
      if (bunny) bunnyEl = <MrEars x={cx + 0.72 * r} y={sh + 0.95 * r} s={0.3 * r} rot={-12} ink={ink} />; break;
  }
  const C: Cloth = onesie ? { fill: "#F4C6D0", shade: "#E2A6B6", sheen: "#FBE2E8", cuff: "#E8A0B4", skin: SIS_FACE, w: 0.3 * r } : { fill: "#F4F2F8", shade: "#D8D4E4", sheen: "#FFFFFF", skin: SIS_FACE, w: 0.28 * r };
  const id = useCid("sis"), body = p.body !== false;
  const legsAlt = pose === "tantrum";
  const legFeet: [P2, P2] = legsAlt ? (alt ? [[cx - 0.45 * r, hem + 0.55 * r], [cx + 0.38 * r, foot + 0.2 * r]] : [[cx - 0.38 * r, foot + 0.2 * r], [cx + 0.45 * r, hem + 0.55 * r]])
    : pose === "sit" ? [[cx - 0.32 * r, hem + 0.7 * r], [cx + 0.32 * r, hem + 0.7 * r]] : pose === "jump" ? [[cx - 0.36 * r, foot - 0.25 * r], [cx + 0.34 * r, foot - 0.1 * r]] : [[cx - 0.24 * r, foot], [cx + 0.24 * r, foot]];
  const legKnee: [P2, P2] = [[lerp(cx - 0.22 * r, legFeet[0][0], 0.5) - (legsAlt && alt ? 0.25 * r : 0), (hem + legFeet[0][1]) / 2], [lerp(cx + 0.22 * r, legFeet[1][0], 0.5) + (legsAlt && !alt ? 0.25 * r : 0), (hem + legFeet[1][1]) / 2]];
  const led = ["#F48AB4", "#8FDCEC", "#F4DC7A"][Math.floor(h30(t, 3) * 10) % 3];   // shoe LEDs: glows, but kept soft
  const showBody = body && pose !== "flop";
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {pose === "tantrum" && <ellipse cx={cx} cy={foot + 0.25 * r} rx={1.6 * r} ry={0.25 * r} fill="#1A1430" opacity={0.18} />}
      {body && pose === "flop" && <g>
        {/* face-down flop seen from above/behind: back of the pinafore with crossed straps, limp arms, legs off into the cushions */}
        {arms(A, 0, C, r, ink)}
        <path d={torsoD(cx, sh, hw, sh + 1.6 * r, r)} fill="#B48FCB" stroke={ink} strokeWidth={0.06 * r} />
        <path d={`M ${cx - 0.42 * r} ${sh} L ${cx + 0.3 * r} ${sh + 0.95 * r} M ${cx + 0.42 * r} ${sh} L ${cx - 0.3 * r} ${sh + 0.95 * r}`} stroke="#9A72B4" strokeWidth={0.1 * r} strokeLinecap="round" />
        <path d={`M ${cx - hw} ${sh + 0.95 * r} L ${cx + hw} ${sh + 0.95 * r}`} stroke={ink} strokeWidth={0.03 * r} opacity={0.5} />
      </g>}
      {showBody && <g>
        <defs><clipPath id={`${id}leg`}><rect x={cx - 2 * r} y={hem - 0.1 * r} width={4 * r} height={3 * r} /></clipPath></defs>
        <g clipPath={`url(#${id}leg)`}>
          <Legs hips={[[cx - 0.22 * r, hem - 0.05 * r], [cx + 0.22 * r, hem - 0.05 * r]]} knees={legKnee} feet={legFeet} w={0.26 * r}
            fill="#F4C6D0" stripes={onesie ? undefined : "#E8A0B4"} shoe={onesie ? "#F4C6D0" : "#F2A6C8"} sole={onesie ? "#E2A6B6" : "#FFFFFF"} ink={ink} r={r * 0.75} />
          {!onesie && legFeet.map((q, i) => <g key={i}>{[-0.1, 0.0, 0.1].map((dx, j) => <circle key={j} cx={q[0] + dx * r + (i ? 0.05 : -0.05) * r * 0.75} cy={q[1] + 0.06 * r} r={0.018 * r} fill={j === 1 ? led : "#F4DC7A"} opacity={0.6 + 0.4 * ((Math.floor(h30(t, 3) * 10) + j) % 2)} />)}</g>)}
        </g>
        {arms(A, 0, C, r, ink)}
        <rect x={nx - 0.09 * r} y={cy + 0.88 * r} width={0.18 * r} height={0.16 * r} fill={mix(SIS_FACE, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.045 * r} />
        {onesie ? (<g>
          <path d={torsoD(cx, sh, hw, hem + 0.1 * r, r)} fill="#F4C6D0" stroke={ink} strokeWidth={0.055 * r} />
          {([[-0.3, 0.45], [0.32, 0.7], [-0.15, 1.15], [0.25, 1.4], [-0.4, 1.55]] as P2[]).map(([x, y], i) => <path key={i} transform={`translate(${cx + x * r} ${sh + y * r}) scale(${0.08 * r})`} d="M 0 -1 L 0.29 -0.4 L 0.95 -0.31 L 0.47 0.15 L 0.59 0.81 L 0 0.5 L -0.59 0.81 L -0.47 0.15 L -0.95 -0.31 L -0.29 -0.4 Z" fill="#FFFFFF" opacity={0.9} />)}
          <path d={`M ${nx} ${sh + 0.05 * r} L ${nx} ${hem}`} stroke={ink} strokeWidth={0.025 * r} opacity={0.5} />
          <path d={`M ${nx - 0.25 * r} ${sh - 0.02 * r} Q ${nx} ${sh + 0.2 * r} ${nx + 0.25 * r} ${sh - 0.02 * r}`} fill="none" stroke="#E8A0B4" strokeWidth={0.07 * r} />
        </g>) : (<g>
          {/* white puff-sleeve tee under a lilac pinafore: bib with two big buttons, straps, flared skirt with hem stitch + patch pocket */}
          <path d={torsoD(cx, sh, hw, sh + 1.0 * r, r)} fill="#F4F2F8" stroke={ink} strokeWidth={0.055 * r} />
          <path d={`M ${cx - 0.58 * r} ${sh + 0.9 * r} L ${cx - 0.95 * r} ${hem} Q ${cx} ${hem + 0.12 * r} ${cx + 0.95 * r} ${hem} L ${cx + 0.58 * r} ${sh + 0.9 * r} Z`} fill="#B48FCB" stroke={ink} strokeWidth={0.055 * r} />
          <path d={`M ${cx - 0.88 * r} ${hem - 0.1 * r} Q ${cx} ${hem + 0.02 * r} ${cx + 0.88 * r} ${hem - 0.1 * r}`} fill="none" stroke="#E2D2EE" strokeWidth={0.02 * r} strokeDasharray={`${0.04 * r} ${0.03 * r}`} />
          {[-0.4, 0.0, 0.4].map((x) => <path key={x} d={`M ${cx + x * 0.7 * r} ${sh + 0.95 * r} L ${cx + x * r} ${hem}`} stroke="#9A72B4" strokeWidth={0.03 * r} opacity={0.7} />)}
          <rect x={nx - 0.4 * r} y={sh + 0.28 * r} width={0.8 * r} height={0.66 * r} rx={0.06 * r} fill="#B48FCB" stroke={ink} strokeWidth={0.05 * r} />
          {[-1, 1].map((s) => <g key={s}>
            <path d={`M ${nx + s * 0.34 * r} ${sh + 0.3 * r} L ${nx + s * 0.42 * r} ${sh - 0.01 * r}`} stroke={ink} strokeWidth={0.14 * r} strokeLinecap="round" />
            <path d={`M ${nx + s * 0.34 * r} ${sh + 0.3 * r} L ${nx + s * 0.42 * r} ${sh - 0.01 * r}`} stroke="#B48FCB" strokeWidth={0.09 * r} strokeLinecap="round" />
            <circle cx={nx + s * 0.27 * r} cy={sh + 0.38 * r} r={0.075 * r} fill="#F4F0F4" stroke={ink} strokeWidth={0.03 * r} />
            <circle cx={nx + s * 0.27 * r - 0.02 * r} cy={sh + 0.37 * r} r={0.012 * r} fill={ink} /><circle cx={nx + s * 0.27 * r + 0.02 * r} cy={sh + 0.39 * r} r={0.012 * r} fill={ink} />
          </g>)}
          <path d={`M ${cx + 0.2 * r} ${sh + 1.15 * r} h ${0.36 * r} v ${0.26 * r} q ${-0.18 * r} ${0.1 * r} ${-0.36 * r} 0 Z`} fill="#C8A8DA" stroke={ink} strokeWidth={0.03 * r} />
          <path transform={`translate(${cx + 0.38 * r} ${sh + 1.27 * r}) scale(${0.06 * r})`} d="M 0 -1 L 0.29 -0.4 L 0.95 -0.31 L 0.47 0.15 L 0.59 0.81 L 0 0.5 L -0.59 0.81 L -0.47 0.15 L -0.95 -0.31 L -0.29 -0.4 Z" fill="#F2C84B" />
          <path d={`M ${nx - 0.12 * r} ${sh - 0.02 * r} Q ${nx} ${sh + 0.1 * r} ${nx + 0.12 * r} ${sh - 0.02 * r}`} fill="none" stroke={ink} strokeWidth={0.03 * r} />
          {[-1, 1].map((s) => <g key={"p" + s}><circle cx={cx + s * 0.66 * r} cy={sh + 0.16 * r} r={0.24 * r} fill="#F4F2F8" stroke={ink} strokeWidth={0.05 * r} /><path d={`M ${cx + s * 0.56 * r} ${sh + 0.3 * r} q ${s * 0.1 * r} ${-0.12 * r} ${s * 0.2 * r} ${-0.04 * r}`} fill="none" stroke="#D8D4E4" strokeWidth={0.025 * r} /></g>)}
        </g>)}
        {bunnyEl && pose !== "asleep" && pose !== "jump" && bunnyEl}
        {arms(A, 1, C, r, ink)}
      </g>}
      {pose === "flop"
        ? <Head cx={cx} cy={cy} r={r} f={{ ...f, eyes: "none", brows: "none", mouth: "none", blush: false, cross: false }} turn={0} light={headLight(SIS_FACE, p.light)} shape="egg" hair={sisHair(ink, true)} ink={ink} />
        : <Head cx={cx} cy={cy} r={r} f={f} turn={turn} light={headLight(SIS_FACE, p.light)} shape="egg" hair={sisHair(ink)} under={sisUnder()} ink={ink} eyeScale={1.05} />}
      {body && arms(A, 2, C, r, ink)}
      {body && (pose === "asleep" || pose === "jump") && bunnyEl}
      {p.children}
    </g>
  );
};

/* ============================================================ BEST FRIEND */
const FR_FACE = "#ECEAF2";
const friendHair = (ink: string) => (
  <g>
    <CurlyHair color="#3A2A26" ink={ink} />
    <path d="M -1.05 -0.5 C -1.08 -1.02 -0.6 -1.24 0 -1.24 C 0.6 -1.24 1.08 -1.02 1.05 -0.5 Z" fill="#E07A3A" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => <path key={x} d={`M ${x * 0.55} -1.18 Q ${x * 0.95} -0.9 ${x * 1.12} -0.6`} fill="none" stroke="#C4652E" strokeWidth={0.03} strokeLinecap="round" />)}
    <path d="M -0.62 -1.05 Q -0.2 -1.2 0.25 -1.16" fill="none" stroke="#F4A070" strokeWidth={0.05} strokeLinecap="round" opacity={0.8} />
    <path d="M -1.08 -0.74 C -0.6 -0.84 0.6 -0.84 1.08 -0.74 L 1.06 -0.46 C 0.6 -0.56 -0.6 -0.56 -1.06 -0.46 Z" fill="#C4652E" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    {Array.from({ length: 15 }, (_, i) => { const x = -0.91 + i * 0.13; return <path key={i} d={`M ${x} ${-0.77 + Math.abs(x) * 0.04} L ${x} ${-0.51 + Math.abs(x) * 0.04}`} stroke="#A85226" strokeWidth={0.025} strokeLinecap="round" />; })}
    <g data-wrap="pin">
      <circle cx={0.04} cy={-1.36} r={0.2} fill="#E07A3A" stroke={ink} strokeWidth={0.045} />
      {[[-0.1, -1.44], [0.12, -1.48], [0.18, -1.32], [-0.04, -1.28]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.05} fill="#F09A5A" />)}
    </g>
  </g>
);
const friendUnder = () => (
  <g>{[-1, 1].map((s) => <g key={s}>{([[-0.08, -0.02], [0, -0.05], [0.08, -0.01], [-0.04, 0.04], [0.05, 0.04]] as P2[]).map(([dx, dy], i) => <circle key={i} cx={s * 0.42 + dx} cy={0.19 + dy} r={0.022} fill="#C9A0A0" />)}</g>)}</g>
);
export const Friend: React.FC<CastProps> = (p) => {
  const { cx, cy, r, t, turn = 0, ink = INK } = p;
  const pose = p.pose ?? "idle", pt = t - (p.poseAt ?? 0), full = !!p.full;
  const f = resolveFace(p, "happy", 4);
  const laughing = f.name === "laugh" || f.name === "snort" || pose === "laugh";
  const hike = laughing && Math.floor(t * 30) % 12 < 2 ? 0.07 * r : 0;   // shoulders up 2 frames
  const bob = Math.sin(h30(t) * 2.1 + 1) * 0.012 * r;
  const sh = cy + 1.1 * r + bob - hike, nx = cx + turn * 0.12 * r, hw = 0.84 * r, bot = full ? cy + 3.05 * r : Math.max(cy + 3.6 * r, 760);
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 0.94 * r, sh + 0.3 * r], e: [cx + s * 1.08 * r, sh + 1.12 * r], h: [cx + s * 1.02 * r, sh + 2.1 * r], layer: 0, side: s });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const k = sst(pt / 0.2);
  const up = (base: ArmSpec, tgt: Omit<ArmSpec, "s">): ArmSpec => ({ ...base, ...tgt, e: lp(base.e, tgt.e, k), h: lp(base.h, tgt.h, k) });
  switch (pose) {
    case "wave": { const w = Math.sin(h30(pt, 2) * 11) * 0.18 * r; A = [L, up(R, { e: [cx + 1.65 * r, sh - 0.05 * r], h: [cx + 1.45 * r + w, cy - 0.5 * r], layer: 1, arc: 270 })]; break; }
    case "thumbs": A = [L, up(R, { e: [cx + 1.3 * r, sh + 1.0 * r], h: [cx + 0.55 * r, sh + 0.6 * r], layer: 2, arc: 180, prop: <path d={`M ${cx + 0.55 * r} ${sh + 0.45 * r} l 0 ${-0.2 * r}`} stroke={ink} strokeWidth={0.13 * r} strokeLinecap="round" /> })]; break;
    case "laugh": A = [{ ...L, e: [cx - 1.25 * r, sh + 0.95 * r], h: [cx - 0.55 * r, sh + 1.2 * r], layer: 2, arc: 0 }, R]; break;
    case "lean": A = [L, up(R, { e: [cx + 1.3 * r, sh + 0.85 * r], h: [cx + 0.7 * r, cy + 0.55 * r], layer: 2, arc: 180 })]; break;
  }
  const C: Cloth = { fill: "#5B7A4C", shade: "#46603A", sheen: "#7E9C6C", cuff: "#2E3A2A", skin: FR_FACE, w: 0.44 * r };
  const id = useCid("fr"), body = p.body !== false;
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {body && <g>
        <defs><linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#688A58" /><stop offset="0.55" stopColor={C.fill} /><stop offset="1" stopColor={C.shade} /></linearGradient></defs>
        {/* navy backpack peeking over both shoulders */}
        {[-1, 1].map((s) => <path key={s} d={`M ${cx + s * 0.35 * r} ${sh + 0.1 * r} C ${cx + s * 0.4 * r} ${sh - 0.38 * r} ${cx + s * 1.0 * r} ${sh - 0.4 * r} ${cx + s * 1.05 * r} ${sh + 0.15 * r} Z`} fill="#3A5A8A" stroke={ink} strokeWidth={0.05 * r} />)}
        <path d={`M ${cx - 0.5 * r} ${sh - 0.22 * r} Q ${cx} ${sh - 0.42 * r} ${cx + 0.5 * r} ${sh - 0.22 * r}`} fill="none" stroke="#2A4268" strokeWidth={0.06 * r} />
        {full && <Legs hips={[[cx - 0.3 * r, cy + 2.9 * r], [cx + 0.3 * r, cy + 2.9 * r]]} knees={[[cx - 0.32 * r, cy + 3.9 * r], [cx + 0.32 * r, cy + 3.9 * r]]} feet={[[cx - 0.34 * r, cy + 4.85 * r], [cx + 0.34 * r, cy + 4.85 * r]]}
          w={0.34 * r} fill="#4A4A5E" seam="#6A6A80" shoe="#E07A3A" sole="#F4F2F8" ink={ink} r={r} />}
        {arms(A, 0, C, r, ink)}
        <rect x={nx - 0.12 * r} y={cy + 0.9 * r} width={0.24 * r} height={0.26 * r} fill={mix(FR_FACE, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.05 * r} />
        <path d={torsoD(cx, sh, hw, bot, r)} fill={`url(#${id}j)`} stroke={ink} strokeWidth={0.062 * r} />
        {/* bomber: puffy quilting lines, ribbed collar, orange zip, sleeve pocket, hem rib */}
        {[0.75, 1.35, 1.95].map((y) => <path key={y} d={`M ${cx - hw + 0.05 * r} ${sh + y * r} Q ${cx - hw / 2} ${sh + (y + 0.06) * r} ${nx - 0.05 * r} ${sh + y * r}`} fill="none" stroke="#46603A" strokeWidth={0.03 * r} />)}
        <path d={`M ${cx - 0.62 * r} ${sh + 0.5 * r} C ${cx - 0.66 * r} ${sh + 0.9 * r} ${cx - 0.66 * r} ${sh + 1.3 * r} ${cx - 0.62 * r} ${sh + 1.6 * r}`} fill="none" stroke="#7E9C6C" strokeWidth={0.07 * r} strokeLinecap="round" opacity={0.6} />
        <path d={`M ${nx + 0.02 * r} ${sh + 0.15 * r} L ${nx + 0.02 * r} ${bot}`} stroke={ink} strokeWidth={0.06 * r} />
        <path d={`M ${nx + 0.02 * r} ${sh + 0.15 * r} L ${nx + 0.02 * r} ${bot}`} stroke="#F08A3A" strokeWidth={0.035 * r} strokeDasharray={`${0.02 * r} ${0.02 * r}`} />
        <rect x={nx - 0.02 * r} y={sh + 0.25 * r} width={0.08 * r} height={0.16 * r} rx={0.02 * r} fill="#F08A3A" stroke={ink} strokeWidth={0.02 * r} />
        <path d={`M ${cx + 0.36 * r} ${sh + 0.5 * r} L ${cx + 0.62 * r} ${sh + 0.5 * r}`} stroke={ink} strokeWidth={0.04 * r} strokeLinecap="round" />
        <circle cx={cx + 0.64 * r} cy={sh + 0.5 * r} r={0.025 * r} fill="#C9CDD8" />
        {full && <g><rect x={cx - hw} y={bot - 0.2 * r} width={2 * hw} height={0.2 * r} fill="#2E3A2A" stroke={ink} strokeWidth={0.04 * r} />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${cx - hw + (i + 0.5) * (2 * hw / 12)} ${bot - 0.18 * r} v ${0.16 * r}`} stroke="#46503E" strokeWidth={0.02 * r} />)}</g>}
        <path d={`M ${nx - 0.42 * r} ${sh - 0.04 * r} Q ${nx} ${sh + 0.3 * r} ${nx + 0.42 * r} ${sh - 0.04 * r} L ${nx + 0.36 * r} ${sh - 0.16 * r} Q ${nx} ${sh + 0.12 * r} ${nx - 0.36 * r} ${sh - 0.16 * r} Z`} fill="#2E3A2A" stroke={ink} strokeWidth={0.04 * r} />
        {Array.from({ length: 9 }, (_, i) => { const u = (i + 0.5) / 9, x = nx - 0.39 * r + u * 0.78 * r, y = sh - 0.1 * r + Math.sin(u * Math.PI) * 0.26 * r; return <path key={i} d={`M ${x} ${y} l 0 ${0.08 * r}`} stroke="#46503E" strokeWidth={0.02 * r} />; })}
        {/* backpack straps */}
        {[-1, 1].map((s) => <g key={"st" + s}>
          <path d={`M ${cx + s * 0.55 * r} ${sh - 0.04 * r} C ${cx + s * 0.5 * r} ${sh + 0.5 * r} ${cx + s * 0.55 * r} ${sh + 1.0 * r} ${cx + s * 0.6 * r} ${bot}`} fill="none" stroke={ink} strokeWidth={0.22 * r} />
          <path d={`M ${cx + s * 0.55 * r} ${sh - 0.04 * r} C ${cx + s * 0.5 * r} ${sh + 0.5 * r} ${cx + s * 0.55 * r} ${sh + 1.0 * r} ${cx + s * 0.6 * r} ${bot}`} fill="none" stroke="#3A5A8A" strokeWidth={0.15 * r} />
          <rect x={cx + s * 0.53 * r - 0.08 * r} y={sh + 0.95 * r} width={0.16 * r} height={0.1 * r} rx={0.02 * r} fill="#2A2A3C" stroke={ink} strokeWidth={0.015 * r} />
        </g>)}
        {arms(A, 1, C, r, ink)}
      </g>}
      <Head cx={cx} cy={cy + bob - hike * 0.6} r={r} f={f} turn={turn} light={headLight(FR_FACE, p.light)} shape="round" hair={friendHair(ink)} under={friendUnder()} ink={ink} />
      {body && arms(A, 2, C, r, ink)}
      {p.children}
    </g>
  );
};

/* ============================================================ TEACHER */
const TE_FACE = "#E8E4EC";
const teacherHair = (ink: string, gy: number) => (
  <g>
    <path d="M -1.08 0.48 C -1.16 -0.4 -0.8 -1.12 0 -1.12 C 0.8 -1.12 1.16 -0.4 1.08 0.48 C 1.0 0.56 0.88 0.56 0.82 0.48 C 0.86 0.0 0.8 -0.3 0.62 -0.44 C 0.3 -0.42 -0.2 -0.52 -0.6 -0.42 C -0.82 -0.28 -0.86 0.0 -0.82 0.48 C -0.88 0.56 -1.0 0.56 -1.08 0.48 Z" fill="#B9B6C6" stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    <path d="M 0.22 -1.08 C 0.42 -0.9 0.56 -0.7 0.6 -0.46" fill="none" stroke="#9C88C8" strokeWidth={0.1} strokeLinecap="round" />
    {["-0.5 -1.0 C -0.7 -0.7 -0.95 -0.2 -0.96 0.4", "-0.15 -1.08 C -0.3 -0.85 -0.45 -0.65 -0.5 -0.46", "0.7 -0.9 C 0.85 -0.6 0.98 -0.1 0.96 0.4"].map((d, i) => <path key={i} d={`M ${d}`} fill="none" stroke="#8E8AA0" strokeWidth={0.025} strokeLinecap="round" />)}
    <path d="M -0.55 -0.95 Q -0.1 -1.1 0.2 -1.04" fill="none" stroke="#DCDAE6" strokeWidth={0.06} strokeLinecap="round" />
    <g data-wrap="pin" transform="rotate(-28 0.98 -0.18)">
      <rect x={0.62} y={-0.22} width={0.56} height={0.09} fill="#F2C84B" stroke={ink} strokeWidth={0.025} />
      <rect x={1.18} y={-0.22} width={0.1} height={0.09} fill="#F2A6B8" stroke={ink} strokeWidth={0.025} />
      <path d="M 0.62 -0.22 L 0.5 -0.175 L 0.62 -0.13 Z" fill="#F0DCB8" stroke={ink} strokeWidth={0.02} />
    </g>
    {/* big round glasses */}
    {[-1, 1].map((s) => <g key={s}>
      <circle cx={s * 0.34} cy={gy} r={0.23} fill="#DDE6F4" fillOpacity={0.25} stroke="#3A3040" strokeWidth={0.06} />
      <path d={`M ${s * 0.34 - 0.12} ${gy - 0.08} L ${s * 0.34 - 0.04} ${gy - 0.15}`} stroke="#F4F0FF" strokeWidth={0.03} strokeLinecap="round" />
    </g>)}
    <path d={`M -0.11 ${gy - 0.02} Q 0 ${gy - 0.08} 0.11 ${gy - 0.02}`} fill="none" stroke="#3A3040" strokeWidth={0.045} />
  </g>
);
export const Teacher: React.FC<CastProps> = (p) => {
  const { cx, cy, r, t, turn = 0, ink = INK } = p;
  const pose = p.pose ?? "stand", pt = t - (p.poseAt ?? 0);
  const f = resolveFace(p, pose === "yawn" ? "yawn" : "droopy", 5, true);
  const gy = f.name === "overglasses" ? 0.1 : 0.0;
  const sh = cy + 1.0 * r, nx = cx + turn * 0.12 * r, hw = 0.72 * r, bot = p.full ? cy + 3.0 * r : Math.max(cy + 3.6 * r, 760);
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 0.8 * r, sh + 0.3 * r], e: [cx + s * 0.92 * r, sh + 1.1 * r], h: [cx + s * 0.88 * r, sh + 2.0 * r], layer: 0, side: s, hr: 0.18 * r });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const k = sst(pt / 0.25);
  const up = (base: ArmSpec, tgt: Omit<ArmSpec, "s">): ArmSpec => ({ ...base, ...tgt, e: lp(base.e, tgt.e, k), h: lp(base.h, tgt.h, k) });
  const mug = (x: number, y: number) => <g strokeLinejoin="round">
    <path d={`M ${x + 0.22 * r} ${y - 0.12 * r} q ${0.16 * r} 0 ${0.14 * r} ${0.14 * r} q -${0.02 * r} ${0.1 * r} ${-0.14 * r} ${0.08 * r}`} fill="none" stroke={ink} strokeWidth={0.05 * r} />
    <rect x={x - 0.22 * r} y={y - 0.22 * r} width={0.44 * r} height={0.42 * r} rx={0.06 * r} fill="#6FB8B0" stroke={ink} strokeWidth={0.04 * r} />
    <path d={`M ${x - 0.08 * r} ${y - 0.02 * r} q ${0.08 * r} ${-0.1 * r} ${0.16 * r} 0 q ${-0.08 * r} ${0.12 * r} ${-0.16 * r} 0`} fill="#F4F0F4" />
    <Steam x={x} y={y - 0.3 * r} s={0.6 * r} t={t} />
  </g>;
  switch (pose) {
    case "yawn": A = [L, up(R, { e: [cx + 1.2 * r, sh + 0.75 * r], h: [cx + 0.42 * r, cy + 0.5 * r], layer: 2, arc: 180 })]; break;
    case "marker": A = [L, up(R, { e: [cx + 1.4 * r, sh + 0.55 * r], h: [cx + 1.45 * r, cy - 0.25 * r], layer: 1, arc: 270,
      prop: <g transform={`rotate(-20 ${cx + 1.45 * r} ${cy - 0.3 * r})`}><rect x={cx + 1.4 * r} y={cy - 0.72 * r} width={0.11 * r} height={0.42 * r} rx={0.03 * r} fill="#F4F2F8" stroke={ink} strokeWidth={0.025 * r} /><rect x={cx + 1.4 * r} y={cy - 0.72 * r} width={0.11 * r} height={0.12 * r} rx={0.03 * r} fill="#4A6EC8" stroke={ink} strokeWidth={0.025 * r} /></g> })]; break;
    case "mug": A = [{ ...L, e: [cx - 1.1 * r, sh + 1.1 * r], h: [cx - 0.3 * r, sh + 0.95 * r], layer: 2, arc: 0 }, { ...R, e: [cx + 1.1 * r, sh + 1.1 * r], h: [cx + 0.28 * r, sh + 1.0 * r], layer: 2, arc: 180, propUnder: mug(cx, sh + 0.95 * r) }]; break;
  }
  const C: Cloth = { fill: "#7A4E6E", shade: "#5E3A56", sheen: "#9C6E90", cuff: "#6A4260", skin: TE_FACE, w: 0.38 * r };
  const id = useCid("te"), body = p.body !== false;
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {body && <g>
        <defs><linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A5E7E" /><stop offset="0.55" stopColor={C.fill} /><stop offset="1" stopColor={C.shade} /></linearGradient>
          <clipPath id={`${id}c`}><path d={torsoD(cx, sh, hw, bot, r)} /></clipPath></defs>
        {p.full && <g>
          <path d={`M ${cx - 0.72 * r} ${bot - 0.1 * r} L ${cx - 0.8 * r} ${cy + 4.0 * r} L ${cx + 0.8 * r} ${cy + 4.0 * r} L ${cx + 0.72 * r} ${bot - 0.1 * r} Z`} fill="#4A4E66" stroke={ink} strokeWidth={0.05 * r} />
          <Legs hips={[[cx - 0.28 * r, cy + 3.9 * r], [cx + 0.28 * r, cy + 3.9 * r]]} knees={[[cx - 0.28 * r, cy + 4.3 * r], [cx + 0.28 * r, cy + 4.3 * r]]} feet={[[cx - 0.28 * r, cy + 4.85 * r], [cx + 0.28 * r, cy + 4.85 * r]]} w={0.2 * r} fill="#D8D0D8" shoe="#5E3A56" sole="#3A2A3A" ink={ink} r={r * 0.8} />
        </g>}
        {arms(A, 0, C, r, ink)}
        <rect x={nx - 0.1 * r} y={cy + 0.88 * r} width={0.2 * r} height={0.16 * r} fill={mix(TE_FACE, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.045 * r} />
        <path d={torsoD(cx, sh, hw, bot, r)} fill={`url(#${id}j)`} stroke={ink} strokeWidth={0.06 * r} />
        {/* cardigan knit: faint vertical rib columns + a ribbed hem band (clipped to the torso) */}
        <g clipPath={`url(#${id}c)`}>
          {[-0.62, -0.5, 0.42, 0.54, 0.66].map((u) => <path key={u} d={`M ${cx + u * r} ${sh + 0.35 * r} L ${cx + u * r} ${bot}`} stroke="#6A4260" strokeWidth={0.018 * r} strokeDasharray={`${0.05 * r} ${0.03 * r}`} opacity={0.55} />)}
          {p.full && <g><rect x={cx - hw - 0.1 * r} y={bot - 0.22 * r} width={2 * hw + 0.2 * r} height={0.22 * r} fill="#6A4260" />
            {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${cx - hw + (i + 0.5) * (2 * hw / 14)} ${bot - 0.2 * r} v ${0.18 * r}`} stroke="#54344C" strokeWidth={0.02 * r} />)}</g>}
        </g>
        {/* cream blouse V + Peter-Pan collar, cardigan edges with 5 buttons, pocket, teal lanyard + badge, knit hem lines */}
        <path d={`M ${nx - 0.3 * r} ${sh - 0.02 * r} L ${nx + 0.3 * r} ${sh - 0.02 * r} L ${nx + 0.08 * r} ${bot} L ${nx - 0.08 * r} ${bot} Z`} fill="#EFE6D6" stroke={ink} strokeWidth={0.04 * r} />
        {[-1, 1].map((s) => <path key={s} d={`M ${nx} ${sh + 0.02 * r} C ${nx + s * 0.08 * r} ${sh + 0.26 * r} ${nx + s * 0.36 * r} ${sh + 0.26 * r} ${nx + s * 0.34 * r} ${sh - 0.02 * r} Z`} fill="#F8F2E6" stroke={ink} strokeWidth={0.035 * r} />)}
        {[-1, 1].map((s) => <path key={"e" + s} d={`M ${nx + s * 0.3 * r} ${sh - 0.02 * r} L ${nx + s * 0.12 * r} ${bot}`} stroke={ink} strokeWidth={0.04 * r} />)}
        {[0.45, 0.75, 1.05, 1.35, 1.65].map((y) => { const x = nx - 0.3 * r + 0.18 * r * ((y * r) / (bot - sh)) - 0.07 * r; return <circle key={y} cx={x} cy={sh + y * r} r={0.035 * r} fill="#E8D8C8" stroke={ink} strokeWidth={0.015 * r} />; })}
        <rect x={cx + 0.28 * r} y={sh + 1.4 * r} width={0.34 * r} height={0.3 * r} rx={0.04 * r} fill="#6E4462" stroke={ink} strokeWidth={0.03 * r} />
        <path d={`M ${cx + 0.4 * r} ${sh + 1.38 * r} l ${0.02 * r} ${-0.14 * r}`} stroke="#4A6EC8" strokeWidth={0.05 * r} strokeLinecap="round" />
        <path d={`M ${cx - 0.5 * r} ${sh + 0.6 * r} C ${cx - 0.54 * r} ${sh + 1.0 * r} ${cx - 0.54 * r} ${sh + 1.4 * r} ${cx - 0.5 * r} ${sh + 1.8 * r}`} fill="none" stroke="#9C6E90" strokeWidth={0.06 * r} strokeLinecap="round" opacity={0.6} />
        <path d={`M ${nx - 0.22 * r} ${sh} L ${nx - 0.02 * r} ${sh + 0.88 * r} L ${nx + 0.04 * r} ${sh + 0.88 * r} L ${nx + 0.22 * r} ${sh}`} fill="none" stroke="#3E8C8A" strokeWidth={0.04 * r} />
        <rect x={nx - 0.12 * r} y={sh + 0.88 * r} width={0.26 * r} height={0.34 * r} rx={0.04 * r} fill="#F4F2F8" stroke={ink} strokeWidth={0.022 * r} />
        <rect x={nx - 0.08 * r} y={sh + 0.93 * r} width={0.1 * r} height={0.11 * r} fill="#B9B6C6" />
        <path d={`M ${nx - 0.08 * r} ${sh + 1.1 * r} h ${0.18 * r} M ${nx - 0.08 * r} ${sh + 1.15 * r} h ${0.12 * r}`} stroke="#8E8AA0" strokeWidth={0.016 * r} />
        {arms(A, 1, C, r, ink)}
      </g>}
      <Head cx={cx} cy={cy} r={r} f={f} turn={turn} light={headLight(TE_FACE, p.light)} shape="egg" hair={teacherHair(ink, gy)} ink={ink} />
      {body && arms(A, 2, C, r, ink)}
      {p.children}
    </g>
  );
};

/* ============================================================ CAT (prop: ginger loaf, 100% forever) */
/** (cx, cy) = head centre, r = head radius (s10: r ~90 at (640, 430)). pose: loaf (asleep on the radiator / cat bed) | stretch (s45).
 *  tailAt = slow tail-tip curl, twitchAt = one ear twitch (2 flicks on 3/2-frame holds), rim = back-lit warm fur rim. */
export const Cat: React.FC<{ cx: number; cy: number; r: number; t: number; pose?: "loaf" | "stretch"; eyes?: "closed" | "half" | "open"; tailAt?: number; twitchAt?: number; rim?: boolean; dim?: number; ink?: string }> =
  ({ cx, cy, r, t, pose = "loaf", eyes = "closed", tailAt = 1.0, twitchAt = 1.6, rim = true, dim, ink = INK }) => {
  const FUR = "#E09A4E", STR = "#C77A3A", CRM = "#F4E2C8", PNK = "#E8A0A8", RIM = "#FFD9A8";
  const tt = h30(t), breath = 1 + 0.025 * Math.sin(tt * 2.4);
  const st = pose === "stretch";
  const hy = st ? cy + 0.3 * r : cy;
  const tk = sst((t - tailAt) / 0.6) * (1 - sst((t - tailAt - 1.4) / 0.6));   // curl up, hold, relax
  const tw = t - twitchAt, twitch = (tw >= 0 && tw < 0.1) || (tw >= 0.17 && tw < 0.24) ? -20 : 0;
  // body
  const bx = st ? cx + 1.25 * r : cx + 0.95 * r, by = st ? cy + 0.25 * r : cy + 0.45 * r;
  const brx = (st ? 1.85 : 1.55) * r, bry = (st ? 0.72 : 0.95) * r * breath;
  const tail0: P2 = st ? [bx + 1.6 * r, by - 0.35 * r] : [bx + 1.35 * r, by + 0.55 * r];
  const tailD = st
    ? `M ${tail0[0]} ${tail0[1]} C ${tail0[0] + 0.5 * r} ${tail0[1] - 0.6 * r} ${tail0[0] + 0.2 * r} ${tail0[1] - 1.3 * r} ${tail0[0] + 0.55 * r} ${tail0[1] - 1.55 * r}`
    : `M ${tail0[0]} ${tail0[1]} C ${tail0[0] - 0.2 * r} ${by + 1.0 * r} ${cx + 1.0 * r} ${by + 1.05 * r} ${cx + 0.6 * r} ${by + 0.95 * r} C ${cx + 0.4 * r} ${by + 0.9 * r - 0.25 * r * tk} ${cx + 0.45 * r - 0.1 * r * tk} ${by + 0.7 * r - 0.35 * r * tk} ${cx + 0.62 * r} ${by + 0.66 * r - 0.3 * r * tk}`;
  const ear = (s: -1 | 1) => (
    <g key={s} transform={s === 1 && twitch ? `rotate(${twitch} ${cx + 0.55 * r} ${hy - 0.62 * r})` : undefined}>
      <path d={`M ${cx + s * 0.28 * r} ${hy - 0.72 * r} L ${cx + s * 0.78 * r} ${hy - 1.18 * r} L ${cx + s * 0.92 * r} ${hy - 0.42 * r} Z`} fill={FUR} stroke={ink} strokeWidth={0.06 * r} strokeLinejoin="round" />
      <path d={`M ${cx + s * 0.42 * r} ${hy - 0.7 * r} L ${cx + s * 0.74 * r} ${hy - 0.98 * r} L ${cx + s * 0.82 * r} ${hy - 0.52 * r} Z`} fill={PNK} />
      <path d={`M ${cx + s * 0.6 * r} ${hy - 0.66 * r} l ${s * 0.08 * r} ${-0.16 * r} M ${cx + s * 0.68 * r} ${hy - 0.6 * r} l ${s * 0.1 * r} ${-0.1 * r}`} stroke={CRM} strokeWidth={0.025 * r} strokeLinecap="round" />
    </g>
  );
  return (
    <g style={dim ? { filter: `brightness(${1 - 0.45 * dim}) saturate(${1 - 0.3 * dim})` } : undefined} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={bx} cy={by + bry * 0.95} rx={brx * 1.05} ry={0.16 * r} fill="#2A1620" opacity={0.18} />
      {/* tail behind (stretch) */}
      {st && <g><path d={tailD} fill="none" stroke={ink} strokeWidth={0.34 * r} /><path d={tailD} fill="none" stroke={FUR} strokeWidth={0.24 * r} /><path d={tailD} fill="none" stroke={STR} strokeWidth={0.24 * r} pathLength={100} strokeDasharray="6 12" strokeLinecap="butt" /></g>}
      {/* body + back stripes + belly */}
      <g transform={st ? `rotate(-8 ${bx} ${by})` : undefined}>
        <ellipse cx={bx} cy={by} rx={brx} ry={bry} fill={FUR} stroke={ink} strokeWidth={0.065 * r} />
        {[-0.2, 0.15, 0.5, 0.85].map((u, i) => <path key={i} d={`M ${bx + u * brx} ${by - bry * 0.98} Q ${bx + (u + 0.06) * brx} ${by - bry * 0.45} ${bx + (u - 0.02) * brx} ${by - bry * 0.1}`} fill="none" stroke={STR} strokeWidth={0.13 * r} />)}
        <path d={`M ${bx - 0.6 * brx} ${by - bry * 0.55} Q ${bx} ${by - bry * 1.05} ${bx + 0.6 * brx} ${by - bry * 0.7}`} fill="none" stroke={rim ? RIM : "#EDB070"} strokeWidth={0.07 * r} opacity={rim ? 0.85 : 0.5} />
        <ellipse cx={bx - 0.15 * brx} cy={by + bry * 0.55} rx={brx * 0.55} ry={bry * 0.3} fill={CRM} opacity={0.75} />
      </g>
      {/* front paws (tucked) or stretched forelegs */}
      {st ? [-1, 1].map((s) => { const d = `M ${cx + 0.1 * r + s * 0.15 * r} ${hy + 0.7 * r} Q ${cx - 0.6 * r} ${hy + 1.0 * r + s * 0.06 * r} ${cx - 1.45 * r} ${hy + 1.05 * r + s * 0.12 * r}`;
          return <g key={s}><path d={d} fill="none" stroke={ink} strokeWidth={0.36 * r} /><path d={d} fill="none" stroke={FUR} strokeWidth={0.27 * r} /><ellipse cx={cx - 1.5 * r} cy={hy + 1.05 * r + s * 0.12 * r} rx={0.2 * r} ry={0.13 * r} fill={CRM} stroke={ink} strokeWidth={0.04 * r} /></g>; })
        : [-1, 1].map((s) => <g key={s}><ellipse cx={cx + s * 0.32 * r} cy={by + bry * 0.92} rx={0.27 * r} ry={0.15 * r} fill={CRM} stroke={ink} strokeWidth={0.045 * r} />
            {[-0.08, 0, 0.08].map((k) => <path key={k} d={`M ${cx + s * 0.32 * r + k * r} ${by + bry * 0.92 + 0.02 * r} l 0 ${0.08 * r}`} stroke={ink} strokeWidth={0.015 * r} opacity={0.5} />)}</g>)}
      {/* tail wrapped round the front (loaf) */}
      {!st && <g><path d={tailD} fill="none" stroke={ink} strokeWidth={0.32 * r} /><path d={tailD} fill="none" stroke={FUR} strokeWidth={0.22 * r} /><path d={tailD} fill="none" stroke={STR} strokeWidth={0.22 * r} pathLength={100} strokeDasharray="7 11" strokeLinecap="butt" />
        <circle cx={cx + 0.62 * r} cy={by + 0.66 * r - 0.3 * r * tk} r={0.1 * r} fill={CRM} /></g>}
      {/* head */}
      {ear(-1)}{ear(1)}
      <ellipse cx={cx} cy={hy} rx={1.05 * r} ry={0.86 * r} fill={FUR} stroke={ink} strokeWidth={0.065 * r} />
      {[-0.22, 0, 0.22].map((u) => <path key={u} d={`M ${cx + u * r} ${hy - 0.84 * r} L ${cx + u * 0.8 * r} ${hy - 0.5 * r}`} stroke={STR} strokeWidth={0.09 * r} />)}
      {[-1, 1].map((s) => <g key={"ch" + s}>
        <path d={`M ${cx + s * 1.02 * r} ${hy + 0.05 * r} l ${-s * 0.25 * r} ${0.02 * r} M ${cx + s * 0.98 * r} ${hy + 0.25 * r} l ${-s * 0.22 * r} ${-0.02 * r}`} stroke={STR} strokeWidth={0.08 * r} />
        <ellipse cx={cx + s * 0.52 * r} cy={hy + 0.3 * r} rx={0.13 * r} ry={0.08 * r} fill={PNK} opacity={0.6} />
      </g>)}
      <ellipse cx={cx} cy={hy + 0.42 * r} rx={0.42 * r} ry={0.3 * r} fill={CRM} />
      {rim && <path d={`M ${cx - 0.85 * r} ${hy - 0.5 * r} Q ${cx} ${hy - 1.0 * r} ${cx + 0.85 * r} ${hy - 0.5 * r}`} fill="none" stroke={RIM} strokeWidth={0.06 * r} opacity={0.8} />}
      {/* eyes */}
      {[-1, 1].map((s) => eyes === "closed"
        ? <path key={"e" + s} d={`M ${cx + s * 0.38 * r - 0.15 * r} ${hy + 0.02 * r} Q ${cx + s * 0.38 * r} ${hy + 0.13 * r} ${cx + s * 0.38 * r + 0.15 * r} ${hy + 0.02 * r}`} fill="none" stroke={ink} strokeWidth={0.06 * r} />
        : <g key={"e" + s}><ellipse cx={cx + s * 0.38 * r} cy={hy + 0.02 * r} rx={0.13 * r} ry={(eyes === "half" ? 0.08 : 0.15) * r} fill="#C8D86A" stroke={ink} strokeWidth={0.04 * r} />
            <ellipse cx={cx + s * 0.38 * r} cy={hy + 0.02 * r} rx={0.035 * r} ry={(eyes === "half" ? 0.07 : 0.13) * r} fill={ink} /></g>)}
      {/* nose, mouth (yawn when stretching), whiskers */}
      <path d={`M ${cx - 0.08 * r} ${hy + 0.26 * r} L ${cx + 0.08 * r} ${hy + 0.26 * r} L ${cx} ${hy + 0.35 * r} Z`} fill={PNK} stroke={ink} strokeWidth={0.025 * r} />
      {st ? <ellipse cx={cx} cy={hy + 0.5 * r} rx={0.12 * r} ry={0.14 * r} fill="#7A2E3A" stroke={ink} strokeWidth={0.035 * r} />
        : <path d={`M ${cx - 0.14 * r} ${hy + 0.42 * r} Q ${cx - 0.07 * r} ${hy + 0.48 * r} ${cx} ${hy + 0.36 * r} Q ${cx + 0.07 * r} ${hy + 0.48 * r} ${cx + 0.14 * r} ${hy + 0.42 * r}`} fill="none" stroke={ink} strokeWidth={0.03 * r} />}
      {[-1, 1].map((s) => [0, 1, 2].map((i) => <path key={`w${s}${i}`} d={`M ${cx + s * 0.32 * r} ${hy + (0.36 + i * 0.06) * r} Q ${cx + s * 0.7 * r} ${hy + (0.3 + i * 0.1) * r} ${cx + s * 1.15 * r} ${hy + (0.28 + i * 0.14) * r}`} fill="none" stroke="#FBF3E6" strokeWidth={0.018 * r} opacity={0.85} />))}
    </g>
  );
};

/* ============================================================ CLASSMATES / EXTRAS (s14: 8 kids, r 70-95) */
export type ExtraHair = "bun" | "buzz" | "braids" | "cap" | "curly" | "bob" | "spiky";
const extraHair = (kind: ExtraHair, col: string, ink: string, back: boolean, accent: string) => {
  const hl = mix(col, "#FFFFFF", 0.22);
  const cover = back
    ? <path d="M -1.02 0.32 C -1.08 -0.7 -0.6 -1.06 0 -1.06 C 0.6 -1.06 1.08 -0.7 1.02 0.32 C 0.7 0.56 -0.7 0.56 -1.02 0.32 Z" fill={col} stroke={ink} strokeWidth={0.05} />
    : <path d="M -1.0 -0.1 C -1.02 -0.74 -0.6 -1.06 0 -1.06 C 0.6 -1.06 1.02 -0.74 1.0 -0.1 C 0.9 -0.36 0.7 -0.5 0.4 -0.52 C 0.1 -0.54 -0.2 -0.46 -0.45 -0.5 C -0.72 -0.5 -0.92 -0.34 -1.0 -0.1 Z" fill={col} stroke={ink} strokeWidth={0.05} />;
  switch (kind) {
    case "buzz": return <g>
      <path d={back ? "M -1.0 0.1 C -1.04 -0.74 -0.6 -1.04 0 -1.04 C 0.6 -1.04 1.04 -0.74 1.0 0.1 C 0.6 0.3 -0.6 0.3 -1.0 0.1 Z" : "M -0.98 -0.3 C -0.98 -0.82 -0.56 -1.04 0 -1.04 C 0.56 -1.04 0.98 -0.82 0.98 -0.3 C 0.7 -0.6 -0.7 -0.6 -0.98 -0.3 Z"} fill={col} opacity={0.85} stroke={ink} strokeWidth={0.04} />
      {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={-0.75 + rnd(i * 2 + 9) * 1.5} cy={-0.95 + rnd(i * 2 + 10) * (back ? 0.95 : 0.4)} r={0.018} fill={ink} opacity={0.35} />)}
    </g>;
    case "bun": return <g>{cover}
      <circle cx={0.05} cy={-1.18} r={0.32} fill={col} stroke={ink} strokeWidth={0.05} />
      <path d="M -0.12 -1.3 Q 0.05 -1.42 0.24 -1.28" fill="none" stroke={hl} strokeWidth={0.05} />
      <rect x={-0.2} y={-0.98} width={0.5} height={0.09} rx={0.04} fill={accent} stroke={ink} strokeWidth={0.03} />
    </g>;
    case "braids": return <g>
      {[-1, 1].map((s) => <g key={s}>{[0.1, 0.32, 0.54, 0.76].map((y, i) => <ellipse key={i} cx={s * (0.98 - i * 0.02)} cy={y} rx={0.13} ry={0.13} fill={col} stroke={ink} strokeWidth={0.035} />)}
        <circle cx={s * 0.92} cy={0.92} r={0.07} fill={accent} stroke={ink} strokeWidth={0.025} /></g>)}
      {cover}
      {!back && <path d="M 0 -1.04 L 0 -0.52" stroke={ink} strokeWidth={0.025} opacity={0.5} />}
    </g>;
    case "cap": return <g>{cover}
      <path d="M -1.02 -0.42 C -1.06 -1.0 -0.6 -1.18 0 -1.18 C 0.6 -1.18 1.06 -1.0 1.02 -0.42 Z" fill={accent} stroke={ink} strokeWidth={0.05} />
      {back ? <rect x={-0.18} y={-0.5} width={0.36} height={0.12} rx={0.04} fill={mix(accent, "#000000", 0.25)} stroke={ink} strokeWidth={0.03} />
        : <path d="M -0.7 -0.46 Q 0 -0.56 0.95 -0.38 Q 1.2 -0.32 1.25 -0.24 Q 0.5 -0.3 -0.7 -0.4 Z" fill={mix(accent, "#000000", 0.2)} stroke={ink} strokeWidth={0.04} />}
      <circle cx={0} cy={-1.17} r={0.06} fill={mix(accent, "#000000", 0.2)} />
      <path d="M -0.5 -1.0 Q -0.1 -1.12 0.3 -1.08" fill="none" stroke={mix(accent, "#FFFFFF", 0.35)} strokeWidth={0.05} />
    </g>;
    case "curly": return <CurlyHair color={col} ink={ink} />;
    case "bob": return <g>
      <path d="M -1.08 0.42 C -1.16 -0.42 -0.8 -1.1 0 -1.1 C 0.8 -1.1 1.16 -0.42 1.08 0.42 C 0.98 0.5 0.86 0.5 0.8 0.42 C 0.84 -0.05 0.76 -0.32 0.55 -0.46 L -0.55 -0.46 C -0.76 -0.32 -0.84 -0.05 -0.8 0.42 C -0.86 0.5 -0.98 0.5 -1.08 0.42 Z" fill={col} stroke={ink} strokeWidth={0.05} />
      {back && cover}
      <path d="M -0.5 -0.95 Q 0 -1.06 0.4 -0.96" fill="none" stroke={hl} strokeWidth={0.05} />
      <ellipse cx={0.62} cy={-0.62} rx={0.1} ry={0.06} fill={accent} stroke={ink} strokeWidth={0.025} />
    </g>;
    default: return <g>   {/* spiky */}
      {[-0.6, -0.2, 0.2, 0.6].map((x) => <path key={x} d={`M ${x - 0.2} -0.9 L ${x + 0.05} -1.28 L ${x + 0.22} -0.92 Z`} fill={col} stroke={ink} strokeWidth={0.045} />)}
      {cover}
      <path d="M -0.5 -0.9 Q 0 -1.02 0.45 -0.9" fill="none" stroke={hl} strokeWidth={0.05} />
    </g>;
  }
};
/** simple classmate: MikoHead + shirt torso + idle/hand-up/doodle arms. back = seen from behind (no face). seed varies blinks. */
export const Classmate: React.FC<CastProps & { hair?: ExtraHair; hairColor?: string; shirt?: string; accent?: string; back?: boolean; seed?: number; shape?: "round" | "egg" }> = (p) => {
  const { cx, cy, r, t, turn = 0, ink = INK, hair = "buzz", hairColor = "#3A2A26", shirt = "#5D8FC9", accent = "#E86A6A", back = false, seed = 7, shape = "round" } = p;
  const pose = p.pose ?? "idle", pt = t - (p.poseAt ?? 0);
  const f = resolveFace(p, "neutral", seed);
  const face = "#ECEAF2", bob = Math.sin(h30(t) * 2 + seed) * 0.01 * r;
  const sh = cy + 1.08 * r + bob, hw = 0.78 * r, bot = Math.max(cy + 3.4 * r, 760);
  const idle = (s: -1 | 1): ArmSpec => ({ s: [cx + s * 0.88 * r, sh + 0.3 * r], e: [cx + s * 1.0 * r, sh + 1.1 * r], h: [cx + s * 0.95 * r, sh + 2.05 * r], layer: 0, side: s });
  const L = idle(-1), R = idle(1); let A: ArmSpec[] = [L, R];
  const k = sst(pt / 0.2);
  if (pose === "hand") { const wig = (Math.floor(t * 30 / 4) % 2) * 0.05 * r;
    A = [L, { ...R, e: lp(R.e, [cx + 1.35 * r, sh - 0.2 * r], k), h: lp(R.h, [cx + 1.05 * r + wig, cy - 1.35 * r], k), layer: back ? 2 : 1, arc: 270 }]; }
  if (pose === "doodle") { const dd = (Math.floor(t * 30 / 2) % 3) * 0.04 * r;
    A = [L, { ...R, e: [cx + 1.15 * r, sh + 1.0 * r], h: [cx + 0.45 * r + dd, sh + 1.3 * r], layer: back ? 0 : 2, arc: 200 }]; }
  const C: Cloth = { fill: shirt, shade: mix(shirt, "#1C1838", 0.22), sheen: mix(shirt, "#FFFFFF", 0.3), cuff: mix(shirt, "#1C1838", 0.3), skin: face, w: 0.4 * r };
  const id = useCid("cm"), body = p.body !== false;
  const fb = back ? { ...f, eyes: "none" as Eyes, brows: "none" as Brows, mouth: "none" as Mouth, blush: false, cross: false } : f;
  return (
    <g style={p.dim ? { filter: `brightness(${1 - 0.45 * p.dim}) saturate(${1 - 0.3 * p.dim})` } : undefined} strokeLinejoin="round">
      {body && <g>
        <defs><linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={C.sheen} /><stop offset="0.55" stopColor={shirt} /><stop offset="1" stopColor={C.shade} /></linearGradient></defs>
        {arms(A, 0, C, r, ink)}
        <rect x={cx - 0.12 * r} y={cy + 0.9 * r} width={0.24 * r} height={0.24 * r} fill={mix(face, "#9A96B4", 0.3)} stroke={ink} strokeWidth={0.05 * r} />
        <path d={torsoD(cx, sh, hw, bot, r)} fill={`url(#${id}j)`} stroke={ink} strokeWidth={0.06 * r} />
        {back ? <path d={`M ${cx - 0.36 * r} ${sh - 0.02 * r} Q ${cx} ${sh + 0.12 * r} ${cx + 0.36 * r} ${sh - 0.02 * r}`} fill="none" stroke={C.cuff} strokeWidth={0.08 * r} />
          : <g>
            <path d={`M ${cx - 0.34 * r} ${sh - 0.03 * r} Q ${cx} ${sh + 0.32 * r} ${cx + 0.34 * r} ${sh - 0.03 * r}`} fill="none" stroke={C.cuff} strokeWidth={0.09 * r} />
            <rect x={cx + 0.3 * r} y={sh + 0.55 * r} width={0.3 * r} height={0.28 * r} rx={0.03 * r} fill={C.shade} stroke={ink} strokeWidth={0.025 * r} />
            <path d={`M ${cx + 0.36 * r} ${sh + 0.55 * r} l 0 ${-0.1 * r}`} stroke={accent} strokeWidth={0.04 * r} strokeLinecap="round" />
          </g>}
        <path d={`M ${cx - 0.55 * r} ${sh + 0.6 * r} C ${cx - 0.58 * r} ${sh + 1.0 * r} ${cx - 0.58 * r} ${sh + 1.4 * r} ${cx - 0.55 * r} ${sh + 1.8 * r}`} fill="none" stroke={C.sheen} strokeWidth={0.06 * r} strokeLinecap="round" opacity={0.55} />
        {arms(A, 1, C, r, ink)}
      </g>}
      <Head cx={cx} cy={cy + bob} r={r} f={fb} turn={back ? 0 : turn} light={headLight(face, p.light)} shape={shape} hair={extraHair(hair, hairColor, ink, back, accent)} ink={ink} />
      {body && arms(A, 2, C, r, ink)}
      {p.children}
    </g>
  );
};

/* ============================================================ GLOW NUMBER (Miko's floating number) */
/** big rounded warm-white number with a soft bloom, a faint halo and twinkling 4-point sparkles.
 *  at = fade/scale-in time; changeAt = the 2-frame pop overshoot (1.18 -> 0.96 -> 1.0) when the value changes. */
export const GlowNumber: React.FC<{ x: number; y: number; n: string | number; size: number; t: number; at?: number; changeAt?: number; color?: string; glow?: string; sparkles?: number; opacity?: number }> =
  ({ x, y, n, size, t, at = -1, changeAt, color = "#F4F1FF", glow = "#CFC8FF", sparkles = 6, opacity = 1 }) => {
  const id = useCid("gn");
  const a = sst((t - at) / 0.2);
  if (a <= 0) return null;
  let pop = 1;
  if (changeAt !== undefined && t >= changeAt) { const fr = Math.floor((t - changeAt) * 30); pop = fr === 0 ? 1.18 : fr === 1 ? 0.96 : 1; }
  const sc = (1 + 0.12 * (1 - a)) * pop, tt = h30(t);
  const txt = { x: 0, y: 0, textAnchor: "middle" as const, dominantBaseline: "central" as const, fontFamily: "MikoNum, Poppins, 'Arial Rounded MT Bold', 'Arial Black', sans-serif", fontWeight: 700, fontSize: size, transform: "scale(0.92 1.12)", strokeLinejoin: "round" as const };
  return (
    <g opacity={a * opacity} transform={`translate(${x} ${y}) scale(${sc})`}>
      <defs>
        <filter id={`${id}b`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={size * 0.08} /></filter>
        <radialGradient id={`${id}h`}><stop offset="0" stopColor={glow} stopOpacity={0.35} /><stop offset="1" stopColor={glow} stopOpacity={0} /></radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.6" stopColor={color} /><stop offset="1" stopColor={mix(color, "#9C96C8", 0.25)} /></linearGradient>
      </defs>
      <ellipse cx={0} cy={0} rx={size * 0.95} ry={size * 0.7} fill={`url(#${id}h)`} />
      <text {...txt} fill={glow} stroke={glow} strokeWidth={size * 0.08} filter={`url(#${id}b)`} opacity={0.85}>{n}</text>
      <text {...txt} fill={`url(#${id}f)`} stroke={color} strokeWidth={size * 0.035}>{n}</text>
      {Array.from({ length: sparkles }, (_, i) => {
        const ang = i * 2.4 + tt * 0.5, rr = size * (0.62 + 0.14 * Math.sin(tt * 1.3 + i));
        const tw = 0.5 + 0.5 * Math.sin(tt * 4 + i * 1.7);
        return <Sparkle key={i} x={Math.cos(ang) * rr * 1.1} y={Math.sin(ang) * rr * 0.7} s={size * (0.03 + 0.05 * tw)} opacity={0.4 + 0.6 * tw} rot={tt * 20 + i * 15} />;
      })}
    </g>
  );
};

export const CAST = { You, Dad, Sister, Friend, Teacher, Cat, Classmate };
