import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender } from "remotion";
import { MikoHead, HoodieBody, CardiganBody, MomHair, Mitten, Sleeve, Eyes, Brows, Mouth } from "../mikolab/chars";
import { MK, Grain, RimDefs } from "../mikolab/kit";
import { RECIPE } from "./recipe";
import { MikoHoodie, MomBody, talkMouth, blinkLid } from "./hoodie";
import { Passenger, PassengerSpec, BusInterior, Dashboard, OdoDrum, NightStreetCar, KettleMirror } from "./bus";

/**
 * STUDY (private, never uploaded): shot-for-shot recreation of Miko "What If You Could See Everyone's Body Count"
 * 0:00-0:38.8 (shots 1-17 of cuts.json). Painted 2D sets + library characters, 2D camera per shot.
 * Every number here is read off the reference sheets (akira_study_out/cuts/sheets). Learnings -> km_research/MIKO_PLAYBOOK.md
 */
const I = MK.ink;
if (typeof document !== "undefined" && !(document as any).__mikoNum) {
  (document as any).__mikoNum = true;
  const h = delayRender("MikoNum font");
  const ff = new FontFace("MikoNum", `url(${staticFile("fonts/Poppins-Bold.ttf")})`, { weight: "700" });
  ff.load().then((f) => { (document as any).fonts.add(f); continueRender(h); }).catch(() => continueRender(h));
}
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const blink = (t: number, seed: number, base: Eyes): Eyes => ((t + seed * 1.37) % 3.3 > 3.18 ? "closed" : base);
/** pick a value by time keys: [[t0, v0], [t1, v1], ...] -> last key with t >= key */
function at<T>(t: number, keys: [number, T][]): T { let v = keys[0][1]; for (const [k, x] of keys) if (t >= k) v = x; return v; }

type Face = { eyes?: Eyes; brows?: Brows; mouth?: Mouth; look?: number; turn?: number; mouthOpen?: number };
const KID_LIGHT = { fill: ["#F6F4FC", "#D2D0E2"] as [string, string], angle: 20 };
const MOM_LIGHT = { fill: ["#FFF6F2", "#E9DDE6"] as [string, string], angle: 20 };
const DAD_LIGHT = { fill: ["#E6E8F8", "#B8BCDA"] as [string, string], angle: 200 };
const YELLOW: [string, string] = ["#E0AE45", "#BF8E35"], PINK: [string, string] = ["#F07C96", "#D9607C"];

/** the kid: yellow hoodie, antenna curl. (cx, cy) = head centre, r = head radius. */
const Kid: React.FC<{ cx: number; cy: number; r: number; f: Face; t: number; brush?: number; armUp?: boolean; bodyTurn?: number }> = ({ cx, cy, r, f, t, brush, armUp, bodyTurn = 0 }) => {
  const wob = brush !== undefined ? Math.sin(t * 22) * 0.06 * r : 0;
  const hand: [number, number] = [cx + 0.55 * r + wob, cy + 0.62 * r];
  return (
    <g>
      <MikoHoodie cx={cx} cy={cy} r={r} side={bodyTurn < -0.4} />
      <MikoHead cx={cx} cy={cy} r={r} light={KID_LIGHT} curl="#9A9CB8" eyes={blink(t, 1, f.eyes ?? "open")} brows={f.brows ?? "flat"} mouth={brush !== undefined ? "o" : f.mouth ?? "flat"}
        look={f.look ?? 0} turn={f.turn ?? 0} mouthScale={brush !== undefined ? 0.8 : 1} mouthOpen={f.mouthOpen ?? 0} />
      {brush !== undefined && (
        <g>
          <path d={`M ${cx + 0.05 * r} ${cy + 0.42 * r} L ${hand[0]} ${hand[1]}`} stroke={I} strokeWidth={0.2 * r} strokeLinecap="round" />
          <path d={`M ${cx + 0.05 * r} ${cy + 0.42 * r} L ${hand[0]} ${hand[1]}`} stroke="#7FD6E6" strokeWidth={0.12 * r} strokeLinecap="round" />
          <circle cx={cx - 0.02 * r} cy={cy + 0.42 * r} r={0.06 * r} fill="#FFFFFF" stroke={I} strokeWidth={0.02 * r} />
          {armUp !== false && <Sleeve pts={[[cx + 1.0 * r, cy + 1.6 * r], [cx + 1.05 * r, cy + 1.0 * r], [hand[0] + 0.1 * r, hand[1] + 0.12 * r]]} w={0.42 * r} fill={YELLOW[0]} />}
          <Mitten x={hand[0] + 0.05 * r} y={hand[1] + 0.05 * r} r={0.2 * r} fill="#E8E6F2" arc={200} />
        </g>
      )}
    </g>
  );
};

/** mom: pink cardigan, brown bun. */
const Mom: React.FC<{ cx: number; cy: number; r: number; f: Face; t: number; turn?: number; arm?: "cook" | "plate" | "reach" | "down"; reach?: number; children?: React.ReactNode }> = ({ cx, cy, r, f, t, turn = 0, arm, reach, children }) => (
  <g>
    <MomBody cx={cx} cy={cy} r={r} arm={arm} reach={reach} />
    {children}
    <MikoHead cx={cx} cy={cy} r={r} shape="egg" light={MOM_LIGHT} curl={false} hair={<MomHair color="#B5784A" light="#E0A878" />} turn={f.turn ?? turn}
      eyes={blink(t, 2, f.eyes ?? "lash")} brows={f.brows ?? "flat"} mouth={f.mouth ?? "smile"} look={f.look ?? 0} mouthOpen={f.mouthOpen ?? 0} />
  </g>
);

/** dad asleep on the couch (traced from Miko 35.3 s, head r = 136 there; every number below is in head radii):
 *  head upright, face turned to screen-right (features in the right half), dark grey hair on the back-left of the head;
 *  vest torso +0.88r..+3.8r wide, top -0.6r, bottom +0.73r; arm folded: shoulder (+1.0, +0.1) -> elbow (+1.76, +0.44) -> fist (+2.79, -0.22) r 0.37;
 *  blanket from +3.5r, top 0, bottom +0.75r, running off to the right. snore 0..1 opens the mouth to a small dark dot. */
export const DadLying: React.FC<{ hx: number; hy: number; r: number; snore: number; drop?: number; mound?: boolean }> = ({ hx, hy, r, snore, drop = 0, mound = false }) => {
  const X = (k: number) => hx + k * r, Y = (k: number) => hy + k * r, lw = 0.06 * r;
  return (
    <g strokeLinejoin="round" strokeLinecap="round"><g transform={`translate(0 ${drop * r})`}>
      {/* blanket (wide shot: a mound over the legs, Miko 22.5 s) */}
      <path d={mound ? `M ${X(3.3)} ${Y(0.78)} C ${X(3.3)} ${Y(-0.2)} ${X(4.2)} ${Y(-0.5)} ${X(5.3)} ${Y(-0.42)} C ${X(6.4)} ${Y(-0.36)} ${X(7.3)} ${Y(-0.1)} ${X(7.4)} ${Y(0.78)} Z`
        : `M ${X(3.45)} ${Y(0.78)} C ${X(3.4)} ${Y(0.2)} ${X(3.6)} ${Y(-0.02)} ${X(4.2)} ${Y(-0.04)} L ${X(7.5)} ${Y(-0.1)} L ${X(7.6)} ${Y(0.78)} Z`} fill="#8C4E86" stroke={I} strokeWidth={lw} />
      {[4.6, 5.6, 6.6].map((k) => <path key={k} d={`M ${X(k)} ${Y(-0.05)} C ${X(k + 0.05)} ${Y(0.25)} ${X(k + 0.05)} ${Y(0.5)} ${X(k)} ${Y(0.75)}`} stroke={I} strokeWidth={0.025 * r} fill="none" opacity={0.5} />)}
      <path d={`M ${X(3.6)} ${Y(0.62)} L ${X(7.5)} ${Y(0.62)}`} stroke="#E8D6EA" strokeWidth={0.06 * r} />
      {/* vest torso: a rounded lump */}
      <path d={`M ${X(0.7)} ${Y(0.75)} C ${X(0.9)} ${Y(0.0)} ${X(1.3)} ${Y(-0.55)} ${X(2.2)} ${Y(-0.62)} C ${X(3.1)} ${Y(-0.68)} ${X(3.75)} ${Y(-0.3)} ${X(3.8)} ${Y(0.3)} L ${X(3.75)} ${Y(0.76)} Z`} fill="#ECEEFA" stroke={I} strokeWidth={lw} />
      {/* folded arm: upper arm down to the elbow, forearm up to the fist on the chest */}
      <path d={`M ${X(1.0)} ${Y(0.1)} L ${X(1.76)} ${Y(0.48)} L ${X(2.65)} ${Y(-0.12)}`} fill="none" stroke={I} strokeWidth={0.34 * r} />
      <path d={`M ${X(1.0)} ${Y(0.1)} L ${X(1.76)} ${Y(0.48)} L ${X(2.65)} ${Y(-0.12)}`} fill="none" stroke="#E6E8F8" strokeWidth={0.22 * r} />
      <circle cx={X(2.79)} cy={Y(-0.22)} r={0.3 * r} fill="#E6E8F8" stroke={I} strokeWidth={lw} />
      <path d={`M ${X(2.62)} ${Y(-0.36)} C ${X(2.72)} ${Y(-0.46)} ${X(2.9)} ${Y(-0.44)} ${X(2.98)} ${Y(-0.32)}`} fill="none" stroke={I} strokeWidth={0.04 * r} /></g>
      {/* head */}
      <MikoHead cx={hx} cy={hy} r={r} light={DAD_LIGHT} curl={false} turn={0.55} eyes="closed" brows="sad" mouth={snore > 0.5 ? "o" : "flat"} mouthScale={0.5 + 0.4 * snore}
        hair={<path d="M -1.03 0.25 C -1.12 -0.55 -0.75 -1.0 -0.25 -1.08 C -0.55 -0.85 -0.8 -0.45 -0.78 0.05 C -0.8 0.3 -0.9 0.45 -1.03 0.25 Z" fill="#4A4A5A" stroke={I} strokeWidth={0.05} />} />
    </g>
  );
};

/** Miko's floating number: heavy round white glyph, soft glow, the little curl/tail toward the head, drifting sparkles */
const Num: React.FC<{ x: number; y: number; n: string; size: number; t: number; at?: number }> = ({ x, y, n, size, t, at: a0 = -1 }) => {
  const a = ss((t - a0) / 0.2);
  if (a <= 0) return null;
  return (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${1 + 0.12 * (1 - a)})`}>
      <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontFamily="MikoNum, Poppins, 'Arial Black', sans-serif" fontWeight={700} fontSize={size} fill="#E4E2EE" filter="url(#bcGlowSoft)" transform="scale(0.92 1.12)">{n}</text>
      {Array.from({ length: 6 }, (_, i) => {
        const ang = i * 1.05 + t * 0.4, rr = size * (0.55 + 0.15 * Math.sin(t * 1.3 + i));
        return <circle key={i} cx={Math.cos(ang) * rr} cy={Math.sin(ang) * rr * 0.6} r={size * 0.018} fill="#FFFFFF" opacity={0.5 + 0.5 * Math.sin(t * 3 + i * 2)} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ painted sets (1280x720 canonical)
const Bathroom: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#46404F" />
    <rect x={-400} y={560} width={2080} height={400} fill="#2E2536" />
    {/* light bar over the mirror */}
    <rect x={420} y={70} width={440} height={12} rx={6} fill="#FFE8C0" />
    <ellipse cx={640} cy={90} rx={330} ry={60} fill="#FFD8A8" opacity={0.18} filter="url(#bcPool)" />
    {/* mirror */}
    <rect x={370} y={110} width={540} height={300} rx={28} fill="#4A4352" stroke="#686775" strokeWidth={14} />
    <rect x={384} y={124} width={512} height={272} rx={18} fill="#312638" />
    {/* shelf + cup + brushes */}
    <rect x={480} y={440} width={240} height={10} rx={4} fill="#5E9A9A" />
    <rect x={498} y={392} width={44} height={48} rx={6} fill="#C8C8D0" opacity={0.85} />
    <path d="M 508 392 L 500 360 M 524 392 L 534 356" stroke="#3A3A4A" strokeWidth={5} strokeLinecap="round" />
    {/* tap and basin edge */}
    <path d="M 640 520 L 640 488 C 640 470 672 470 672 488" stroke="#9EA0AE" strokeWidth={10} fill="none" strokeLinecap="round" />
    <rect x={460} y={520} width={360} height={26} rx={8} fill="#D8D6E0" />
    {/* towel on the right */}
    <path d="M 1040 300 L 1080 300 L 1086 520 L 1034 520 Z" fill="#8A8AA0" />
  </g>
);
/** close shots inside the bathroom mirror (measured from Miko 4.4-10.6 s): warm light bar band at the top, the pale mirror
 *  frame edge, a cool dark interior with the blurred door/wall shapes, a soft fog band, the dark counter edge in the foreground */
const MirrorBg: React.FC<{ t: number; frameY: number; fogY: number; counterY?: number; brushes?: boolean }> = ({ t, frameY, fogY, counterY, brushes }) => (
  <g>
    <defs><linearGradient id="bcBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6A5560" /><stop offset="0.6" stopColor="#B49A8E" /><stop offset="1" stopColor="#8C7C84" /></linearGradient>
      <linearGradient id="bcMir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A5262" /><stop offset="1" stopColor="#3A3242" /></linearGradient></defs>
    <rect x={-400} y={-400} width={2080} height={frameY + 400} fill="url(#bcBar)" />
    <rect x={-400} y={frameY} width={2080} height={900} fill="url(#bcMir)" />
    <rect x={-400} y={frameY} width={2080} height={16} fill="#C6C6D3" opacity={0.9} />
    {/* blurred reflections: the door frame and a dark wall panel */}
    <rect x={60} y={frameY + 60} width={420} height={500} fill="#2C2434" opacity={0.75} />
    <rect x={860} y={frameY + 40} width={300} height={520} fill="#2E2636" opacity={0.7} />
    <rect x={1080} y={frameY + 20} width={34} height={700} fill="#8A8896" opacity={0.6} />
    {/* condensation haze in the upper left */}
    <ellipse cx={200} cy={frameY + 120} rx={360} ry={170} fill="#C8C6D4" opacity={0.28} />
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={(i * 173) % 1280} cy={frameY + 30 + ((i * 89) % 380)} r={2 + (i % 3)} fill="#E6E4F0" opacity={0.5} />)}
    {/* fog band */}
    {Array.from({ length: 7 }, (_, i) => <ellipse key={"f" + i} cx={-80 + i * 230 + Math.sin(t * 0.5 + i) * 16} cy={fogY + (i % 2) * 26} rx={200} ry={56} fill="#D6D4E0" opacity={0.5} />)}
    {brushes && <g><rect x={60} y={fogY - 40} width={70} height={140} rx={10} fill="#9EA0B0" opacity={0.7} /><path d="M 80 560 L 60 470 M 110 560 L 130 460" stroke="#B83A3A" strokeWidth={10} strokeLinecap="round" /></g>}
    {counterY !== undefined && <rect x={-400} y={counterY} width={2080} height={400} fill="#241C2C" />}
  </g>
);
/** the bathroom seen FROM the mirror (Miko shot 5/6 background, measured from cmp4): dark mauve door on the left over a
 *  teal-grey tile band, a hanging towel, a frosted shower screen on the right with diagonal light, a pale frame bar */
const BathroomReverse: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#5E5462" />
    <rect x={-400} y={-200} width={640} height={660} fill="#3E2C3E" />
    <rect x={-400} y={444} width={1060} height={80} fill="#4A5E5C" />
    <rect x={-400} y={524} width={1060} height={400} fill="#4A4250" />
    <rect x={240} y={-200} width={90} height={1120} fill="#6E6270" />
    <path d="M 392 120 L 498 120 L 504 580 C 470 560 420 590 386 572 Z" fill="#82828C" />
    <path d="M 430 130 L 432 560 M 466 130 L 470 560" stroke="#8A8A96" strokeWidth={6} />
    <rect x={650} y={-200} width={700} height={1120} fill="#6C6874" />
    <g opacity={0.14}>{[0, 1, 2, 3].map((k) => <path key={k} d={`M ${760 + k * 140} -100 L ${830 + k * 140} -100 L ${640 + k * 140} 800 L ${600 + k * 140} 800 Z`} fill="#D8D6E0" />)}</g>
    <rect x={1136} y={-200} width={16} height={1120} fill="#C6C6D0" />
    {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={700 + ((i * 97) % 560)} cy={80 + ((i * 131) % 520) + Math.sin(t + i) * 4} r={2.2} fill="#F0F0F6" opacity={0.6} />)}
  </g>
);
/** shot 6 split: left = the bathroom (grey door frame, teal band), right = the dark mirror interior */
const MirrorSplit: React.FC<{ t: number }> = () => (
  <g>
    <rect x={-400} y={-200} width={1100} height={1120} fill="#4A3E4C" />
    <rect x={500} y={-200} width={110} height={1120} fill="#8C8A94" />
    <rect x={-400} y={440} width={1100} height={84} fill="#4C6260" />
    <rect x={-400} y={524} width={1100} height={400} fill="#3E3846" />
    <rect x={700} y={-200} width={900} height={1120} fill="#352835" />
    <rect x={700} y={460} width={900} height={460} fill="#3C3E44" />
  </g>
);
/** the inside of the mirror: steam band along the bottom, specks */
const Steam: React.FC<{ t: number; y: number }> = ({ t, y }) => (
  <g filter="url(#bcSteam)" opacity={0.9}>
    {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={-60 + i * 200 + Math.sin(t * 0.6 + i) * 20} cy={y + (i % 2) * 22} rx={150} ry={40} fill="#E8E2EE" opacity={0.55} />)}
  </g>
);
const Kitchen: React.FC<{ t: number; door?: boolean }> = ({ t, door = true }) => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#715651" />
    <rect x={-400} y={560} width={2080} height={400} fill="#4E3436" />
    {/* window on the left with sun */}
    <rect x={20} y={110} width={150} height={260} fill="#B8A0A0" stroke="#5E4444" strokeWidth={10} />
    {/* wall cabinets */}
    <rect x={190} y={70} width={110} height={150} rx={6} fill="#B07A38" stroke="#7A5226" strokeWidth={4} />
    <rect x={310} y={70} width={120} height={150} rx={6} fill="#6E2E2E" stroke="#4A1E22" strokeWidth={4} />
    {/* clock */}
    <circle cx={640} cy={160} r={46} fill="#8C7070" stroke="#4A3034" strokeWidth={6} />
    <path d="M 640 160 L 640 128 M 640 160 L 662 172" stroke="#3A2A2A" strokeWidth={4} strokeLinecap="round" />
    {/* hanging lamp */}
    <path d="M 900 -10 L 900 90" stroke="#5A3A3A" strokeWidth={3} />
    <path d="M 860 140 L 940 140 L 920 90 L 880 90 Z" fill="#9A3A3A" />
    {/* stove left */}
    <rect x={20} y={400} width={200} height={200} fill="#A8A2B0" stroke="#5A5664" strokeWidth={4} />
    <rect x={20} y={392} width={200} height={14} fill="#8A8696" />
    {/* table + chairs */}
    <rect x={430} y={430} width={420} height={22} fill="#8A4A2E" />
    <rect x={450} y={452} width={14} height={140} fill="#6A3420" /><rect x={816} y={452} width={14} height={140} fill="#6A3420" />
    {[380, 560, 760].map((x, i) => <g key={i}><rect x={x} y={360} width={70} height={14} rx={4} fill="#8A4E32" /><rect x={x} y={360} width={10} height={230} fill="#6E3C26" /><rect x={x + 60} y={360} width={10} height={230} fill="#6E3C26" /><rect x={x - 6} y={470} width={82} height={12} fill="#8A4E32" /></g>)}
    {/* kettle */}
    <g transform="translate(720 380)"><path d="M -30 46 C -36 10 -20 -6 0 -6 C 20 -6 36 10 30 46 Z" fill="#A8A2B2" stroke="#3A3646" strokeWidth={4} /><path d="M -16 -6 C -14 -26 14 -26 16 -6" stroke="#4A4858" strokeWidth={5} fill="none" /></g>
    {/* doorway to the dark living room on the right */}
    {door && <><rect x={1030} y={140} width={180} height={440} fill="#2A2848" stroke="#8A6A5A" strokeWidth={10} /><rect x={1040} y={150} width={160} height={430} fill="#343460" /></>}
    {/* sun shafts from the window */}
    <g style={{ mixBlendMode: "screen" }} filter="url(#bcShaft)">
      <path d="M 60 110 L 170 110 L 700 640 L 420 640 Z" fill="#F2C4B0" opacity={0.22} />
      <path d="M 120 200 L 170 230 L 900 560 L 760 600 Z" fill="#FFE8C8" opacity={0.16} />
    </g>
    {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={160 + ((i * 97 + t * 14) % 600)} cy={180 + ((i * 53) % 360) + Math.sin(t + i) * 6} r={1.8} fill="#FFF4E0" opacity={0.7} />)}
  </g>
);
const Living: React.FC<{ t: number }> = () => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#3B345C" />
    {Array.from({ length: 14 }, (_, i) => <rect key={i} x={260 + i * 34} y={-200} width={16} height={460} fill="#4A3A5E" opacity={0.6} />)}
    <rect x={-400} y={560} width={2080} height={400} fill="#2B244A" />
    {/* sofa back + seat */}
    <rect x={120} y={250} width={1060} height={170} rx={40} fill="#262250" stroke="#15122E" strokeWidth={6} />
    <rect x={90} y={372} width={1120} height={140} rx={30} fill="#1D193D" stroke="#15122E" strokeWidth={6} />
    <rect x={120} y={300} width={100} height={230} rx={40} fill="#24204A" stroke="#15122E" strokeWidth={6} />
    <rect x={1130} y={300} width={110} height={230} rx={40} fill="#2A2C54" stroke="#1E2040" strokeWidth={6} />
    {/* coffee table + mug */}
    <rect x={300} y={540} width={700} height={22} fill="#5A3E3A" /><rect x={330} y={562} width={14} height={110} fill="#4A302C" /><rect x={956} y={562} width={14} height={110} fill="#4A302C" />
    <rect x={330} y={505} width={36} height={36} rx={5} fill="#6A6274" /><path d="M 366 512 C 384 512 384 534 366 534" stroke="#6A6274" strokeWidth={5} fill="none" />
  </g>
);
/** Living room WIDE as Miko frames it (measured on frame 22.5 s, 1280x720): the sofa fills the frame, back cushions touch the
 *  top letterbox, coffee table + mug across the front, the blanket hangs off the right end, lighter purple floor. */
const LivingWide: React.FC = () => (
  <g strokeLinejoin="round">
    <rect x={-200} y={-100} width={1680} height={920} fill="#463E6C" />
    <rect x={-200} y={455} width={1680} height={400} fill="#5C5282" />
    <path d="M -40 300 L -40 90 C -40 50 0 44 60 44 L 400 44 C 440 44 450 60 455 80 C 460 56 480 44 520 44 L 790 44 C 830 44 840 60 845 80 C 850 56 870 44 910 44 L 1120 44 C 1160 44 1170 70 1170 110 L 1170 300 Z" fill="#3A3466" stroke="#1C1838" strokeWidth={6} />
    <rect x={-60} y={180} width={160} height={290} rx={50} fill="#332E5E" stroke="#1C1838" strokeWidth={6} />
    <rect x={1125} y={170} width={190} height={300} rx={55} fill="#332E5E" stroke="#1C1838" strokeWidth={6} />
    <rect x={60} y={250} width={540} height={84} rx={22} fill="#2E2A56" stroke="#1C1838" strokeWidth={6} />
    <rect x={590} y={250} width={545} height={84} rx={22} fill="#2E2A56" stroke="#1C1838" strokeWidth={6} />
    <rect x={40} y={330} width={1110} height={130} rx={14} fill="#28244E" stroke="#1C1838" strokeWidth={6} />
    {[70, 1100].map((x) => <rect key={x} x={x} y={458} width={26} height={22} fill="#1C1838" />)}
    {/* coffee table */}
    <rect x={270} y={398} width={30} height={200} fill="#4A3552" stroke="#221830" strokeWidth={5} />
    <rect x={950} y={398} width={34} height={200} fill="#4A3552" stroke="#221830" strokeWidth={5} />
    <rect x={285} y={448} width={690} height={20} fill="#4A3552" stroke="#221830" strokeWidth={5} />
    <rect x={240} y={372} width={812} height={30} rx={6} fill="#5A4262" stroke="#221830" strokeWidth={5} />
    {/* mug */}
    <path d="M 370 322 L 372 372 L 424 372 L 426 322 Z" fill="#6C5E72" stroke="#221830" strokeWidth={5} />
    <path d="M 426 332 C 450 332 450 360 425 362" fill="none" stroke="#221830" strokeWidth={6} />
    {/* blanket hanging off the right end */}
    <path d="M 1040 290 L 1150 290 L 1160 500 L 1060 505 Z" fill="#8A5A88" stroke="#221830" strokeWidth={5} />
    <path d="M 1082 300 L 1088 495" stroke="#E8D6EA" strokeWidth={7} strokeLinecap="round" />
    <ellipse cx={1240} cy={610} rx={34} ry={16} fill="#2A2040" />
  </g>
);
const Night: React.FC = () => (
  <g>
    <rect x={-400} y={-200} width={2080} height={1120} fill="#3C3470" />
    {/* street: buildings both sides converging, lamps, bus on the right */}
    <path d="M -100 0 L 520 260 L 520 520 L -100 760 Z" fill="#5A4E8A" />
    <path d="M 1380 0 L 760 260 L 760 520 L 1380 760 Z" fill="#4E4480" />
    {[[60, 140], [200, 240], [1100, 160], [1000, 250]].map(([x, y], i) => <rect key={i} x={x} y={y} width={70} height={90} fill="#E8B060" opacity={0.85} />)}
    <path d="M 520 520 L 760 520 L 1380 760 L -100 760 Z" fill="#4A4470" />
    {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={540 + k * 44} y={590} width={28} height={10} fill="#E8E6F2" />)}
    <rect x={860} y={300} width={360} height={260} rx={20} fill="#3E4CA0" stroke="#22285A" strokeWidth={6} />
    {[0, 1, 2].map((k) => <rect key={k} x={890 + k * 108} y={330} width={90} height={90} fill="#F0C470" />)}
    <circle cx={900} cy={520} r={16} fill="#FFF8E0" /><circle cx={1180} cy={520} r={16} fill="#FFF8E0" />
    <path d="M 270 180 L 270 560" stroke="#2A2448" strokeWidth={8} /><circle cx={270} cy={176} r={16} fill="#FFE0A0" />
  </g>
);
const Suburb: React.FC = () => (
  <g>
    <defs><linearGradient id="bcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A5A9A" /><stop offset="0.5" stopColor="#C48AA0" /><stop offset="1" stopColor="#5A4A7E" /></linearGradient></defs>
    <rect x={-400} y={-200} width={2080} height={1120} fill="url(#bcSky)" />
    {Array.from({ length: 22 }, (_, i) => { const x = (i * 131) % 1400 - 60, y = 300 + ((i * 47) % 260); return <g key={i}><path d={`M ${x} ${y} L ${x + 50} ${y - 34} L ${x + 100} ${y} Z`} fill="#4A3A6A" /><rect x={x + 8} y={y} width={84} height={50} fill="#6A5A8A" /><rect x={x + 40} y={y + 14} width={16} height={16} fill="#F0C470" /></g>; })}
    {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={120 + i * 130} cy={470 + (i % 3) * 40} r={42} fill={i % 2 ? "#5A7A4A" : "#C07A3A"} />)}
  </g>
);

// ------------------------------------------------------------------ shots
type Cam = { x: number; y: number; s: number };
type Shot = { n: number; s: number; e: number; bg: (t: number) => React.ReactNode; blur: number; cam: [Cam, Cam]; fg: (t: number, u: number) => React.ReactNode; tint?: string; rim?: "warm" | "cool" };
const C = (x: number, y: number, s: number): Cam => ({ x, y, s });
const SHOTS: Shot[] = [
  // 1: drone shot - night street, rise to the suburb with the title, dissolve into the bathroom (0-4.4)
  { n: 1, s: 0.0, e: 4.4, blur: 0, cam: [C(640, 400, 1.0), C(640, 360, 1.15)], bg: (t) => (
      <g>
        <g opacity={1 - ss((t - 1.4) / 0.5)}><Night /></g>
        <g opacity={ss((t - 1.4) / 0.5) * (1 - ss((t - 3.6) / 0.5))}><Suburb /></g>
      </g>),
    fg: (t) => <g opacity={ss((t - 1.6) / 0.4) * (1 - ss((t - 3.5) / 0.4))}><text x={640} y={150} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={74} fill="#F4F0F8" filter="url(#bcGlow)" letterSpacing={3}>BODY COUNT</text></g> },
  // 2: mirror, close: reflection brushing; camera tilts up from the face to the 0 above it (4.4-5.8)
  //    measured (compare cmp2): head r~137 at x 637; y 325 -> 531 across the shot; the 0 at (637, 249) by 5.5 s (glyph r~63)
  { n: 2, s: 4.4, e: 5.8, blur: 2.5, rim: "cool", cam: [C(640, 360, 1.0), C(640, 154, 1.0)], bg: (t) => <MirrorBg t={t} frameY={-60} fogY={640} brushes />,
    fg: (t) => <g><Kid cx={637} cy={330} r={137} f={{ eyes: "open", brows: "flat" }} t={t} brush={1} /><Num x={637} y={66} n="0" size={175} t={t} /></g> },
  // 3: insert: the 0 fills the frame, the top of the head + curl at the bottom (5.8-8.2)
  { n: 3, s: 5.8, e: 8.2, blur: 6, rim: "cool", cam: [C(640, 360, 1.0), C(640, 360, 1.04)], bg: (t) => <MirrorBg t={t} frameY={220} fogY={1200} />,
    fg: (t) => <g><Kid cx={640} cy={790} r={190} f={{}} t={t} /><Num x={640} y={380} n="0" size={275} t={t} /></g> },
  // 4: mirror close-up, brushing, the brows settle into a smug look (8.2-10.6); measured head (628, 300) r 183
  { n: 4, s: 8.2, e: 10.6, blur: 3, rim: "cool", cam: [C(640, 360, 1.0), C(640, 360, 1.0)], bg: (t) => <MirrorBg t={t} frameY={-60} fogY={560} />,
    fg: (t) => <g><Kid cx={628} cy={300} r={183} f={{ brows: at(t, [[0, "flat" as Brows], [1.3, "raised" as Brows]]), eyes: at(t, [[0, "open" as Eyes], [1.3, "half" as Eyes]]) }} t={t} brush={1} /><rect x={-100} y={640} width={1480} height={200} fill="#241C2C" /><rect x={-100} y={632} width={1480} height={10} fill="#5A5462" /></g> },
  // 5: the real kid at the sink, brushing then a little smile (10.6-14.2); measured head (643, 312) r 122 -> 127
  { n: 5, s: 10.6, e: 14.2, blur: 7, rim: "cool", cam: [C(640, 360, 1.0), C(640, 360, 1.04)], bg: (t) => <BathroomReverse t={t} />,
    fg: (t) => t < 1.4 ? <Kid cx={643} cy={312} r={122} f={{}} t={t} brush={1} /> : <Kid cx={643} cy={312} r={122} f={{ eyes: "half", brows: "raised", mouth: "smirk" }} t={t} /> },
  // 6: two-shot split by the mirror edge: kid left r 90 at (375, 334) with the 0 at (393, 135); reflection right r 120 at (1000, 312)
  { n: 6, s: 14.2, e: 16.6, blur: 4, rim: "cool", cam: [C(640, 360, 1.0), C(640, 360, 1.0)], bg: (t) => <MirrorSplit t={t} />,
    fg: (t) => (
      <g>
        <rect x={672} y={0} width={18} height={720} fill="#D6D6E0" />
        <g filter="url(#bcFar)"><Kid cx={375} cy={334} r={90} f={{ eyes: "half", brows: "flat", mouth: at(t, [[0, "talk" as Mouth], [1.4, "smile" as Mouth]]) }} t={t} /></g>
        <Num x={393} y={135} n="0" size={130} t={t} />
        <Kid cx={lerp(1023, 983, ss(t / 1.2))} cy={312} r={120} f={{ eyes: "half", brows: "raised", mouth: (t > 2.06 ? "smirk" : talkMouth(t, 0.34, 2.06)) as Mouth, turn: -0.8 }} t={t} bodyTurn={-0.7} />
      </g>) },
  // 7: kitchen, tilt down from the ceiling to mom at the stove making eggs (16.6-19.2)
  { n: 7, s: 16.6, e: 19.2, blur: 0.8, cam: [C(640, 100, 1.0), C(640, 360, 1.0)], bg: (t) => <g transform="translate(97 -143) scale(1.45)"><Kitchen t={t} door={false} /></g>,
    fg: (t) => <g><Mom cx={410} cy={300} r={95} f={{ mouth: "smile", turn: 0.6 }} t={t} arm="cook"><Pan x={250} y={470} t={t} big /></Mom></g> },
  // 8: mom close side (19.2-21.3), then the father on the couch, wide (21.3-24.3)
  { n: 8, s: 19.2, e: 24.3, blur: 1, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => t < 2.1 ? <Kitchen t={t} door={false} /> : <LivingWide />,
    fg: (t) => t < 2.1 ? <Mom cx={565} cy={440} r={132} f={{ mouth: "smile", turn: 0.6 }} t={t} arm="cook" />
      : <g><path d="M 990 210 C 985 170 1000 140 1015 150 C 1025 160 1012 200 1010 215 Z" fill="#E6E8F8" stroke={I} strokeWidth={6} /><DadLying hx={180} hy={156} r={118} drop={0.42} mound snore={0.5 + 0.5 * Math.sin(t * 2.2)} /></g> },
  // 9: the vest (head + shoulder close-up) (24.3-25.2)
  { n: 9, s: 24.3, e: 25.2, blur: 3, cam: [C(372, 362, 3.47), C(380, 362, 3.47)], bg: (t) => <Living t={t} />, fg: (t) => <DadLying hx={250} hy={330} r={62} snore={0} /> },
  // 10: the belly (25.2-25.9)
  { n: 10, s: 25.2, e: 25.9, blur: 3, cam: [C(560, 340, 2.1), C(600, 340, 2.1)], bg: (t) => <Living t={t} />, fg: () => <DadLying hx={250} hy={330} r={62} snore={0} /> },
  // 11: the snoring head (25.9-28.1)
  { n: 11, s: 25.9, e: 28.1, blur: 5, cam: [C(260, 356, 3.9), C(258, 356, 4.0)], bg: (t) => <Living t={t} />, fg: (t) => <DadLying hx={250} hy={330} r={62} snore={0.5 + 0.5 * Math.sin(t * 3.2)} /> },
  // 12: kitchen wide: mom (1) cooking left, the father seen through the doorway (47) (28.1-29.4)
  { n: 12, s: 28.1, e: 29.4, blur: 0.6, cam: [C(640, 360, 1.0), C(640, 360, 1.02)], bg: (t) => <Kitchen t={t} />,
    fg: (t) => <g><Mom cx={210} cy={346} r={78} f={{ eyes: "half", mouth: "flat", turn: 0.5 }} t={t}><Pan x={150} y={470} t={t} /></Mom><Num x={210} y={176} n="1" size={90} t={t} />
      <g transform="translate(1062 480) scale(0.32)"><DadLying hx={0} hy={0} r={62} snore={0.5} /></g><Num x={1010} y={322} n="47" size={52} t={t} /></g> },
  // 13: kid at the table, foreground; mom blurred behind with her 1 (29.4-31.4)
  { n: 13, s: 29.4, e: 31.4, blur: 2.5, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => (
      <g><Kitchen t={t} door={false} /><g filter="url(#bcFar)"><Mom cx={300} cy={260} r={44} f={{ mouth: "flat" }} t={t} /></g><Num x={300} y={160} n="1" size={40} t={t} /></g>),
    fg: (t) => <g><Kid cx={789} cy={329} r={108} f={{ eyes: "open", brows: at(t, [[0, "flat" as Brows], [1.0, "sad" as Brows]]), mouth: at(t, [[0, "flat" as Mouth], [1.0, "smile" as Mouth]]), turn: 0.6 }} t={t} />
      <rect x={560} y={560} width={720} height={60} fill="#A65A32" /><g transform="translate(1040 520) scale(1.4)"><path d="M -30 46 C -36 10 -20 -6 0 -6 C 20 -6 36 10 30 46 Z" fill="#C8C6D4" stroke="#6A6878" strokeWidth={4} /></g></g> },
  // 14: mom MCU with the 1, push in (31.4-34.8)
  { n: 14, s: 31.4, e: 34.8, blur: 3, cam: [C(640, 380, 1.0), C(640, 320, 1.35)], bg: (t) => <Kitchen t={t} door={false} />,
    fg: (t) => <g><Mom cx={680} cy={420} r={70} f={{ eyes: "lash", mouth: "smile", turn: -0.3 }} t={t} /><rect x={300} y={560} width={420} height={20} fill="#A65A32" /><ellipse cx={420} cy={552} rx={50} ry={10} fill="#F2F0F6" stroke="#8A8898" strokeWidth={3} /><Num x={700} y={250} n="1" size={56} t={t} /></g> },
  // 15: back to the father's 47 (34.8-35.8)
  { n: 15, s: 34.8, e: 35.8, blur: 2, cam: [C(268, 284, 2.19), C(268, 284, 2.15)], bg: (t) => <Living t={t} />,
    fg: (t) => <g><DadLying hx={250} hy={330} r={62} snore={0.4} /><Num x={250} y={220} n="47" size={80} t={t} /></g> },
  // 16: mom says "Don't wake your father", holding the plate (35.8-37.5)
  { n: 16, s: 35.8, e: 37.5, blur: 4, cam: [C(640, 380, 1.0), C(640, 370, 1.04)], bg: (t) => <Kitchen t={t} door={false} />,
    fg: (t) => <g><Mom cx={502} cy={393} r={108} f={{ eyes: at(t, [[0, "half" as Eyes], [1.1, "closed" as Eyes]]), brows: "raised", mouth: (t < 1.1 ? talkMouth(t, 0.0, 1.1) : "smile") as Mouth, turn: 0.7 }} t={t} arm={t < 1.2 ? "plate" : "reach"} reach={ss((t - 1.2) / 0.17)}>
      </Mom><Num x={496} y={152} n="1" size={100} t={t} /></g> },
  // 17: over mom's shoulder, she hands the plate to the kid at the table (37.5-38.8)
  { n: 17, s: 37.5, e: 38.8, blur: 2, cam: [C(640, 360, 1.0), C(640, 360, 1.02)], bg: (t) => <Kitchen t={t} door={false} />,
    fg: (t) => {
      const k = ss(t / 0.8);
      return (
        <g>
          <Kid cx={766} cy={303} r={95} f={{ eyes: at(t, [[0, "open" as Eyes], [0.6, "half" as Eyes]]), brows: "sad", mouth: "flat" }} t={t} />
          <rect x={0} y={520} width={1280} height={60} fill="#A65A32" />
          <Plate x={lerp(500, 640, k)} y={514} />
          <g transform="translate(280 380) scale(1.25)"><CardiganBody cx={0} cy={0} r={70} color={PINK} bottom={300} /><circle cx={0} cy={0} r={70} fill="#B5784A" stroke={I} strokeWidth={4.5} /><circle cx={6} cy={-86} r={17} fill="#B5784A" stroke={I} strokeWidth={4} /><path d="M 52 -10 C 70 6 66 34 50 46" fill="#F6F2F8" stroke={I} strokeWidth={4} /></g>
          <Num x={300} y={180} n="1" size={56} t={t} />
        </g>);
    } },
  // ---- 18-30 (38.8-70.4): the bus, "only you", the tease, the title over the kettle, the odometer
  // 18: bus interior wide down the aisle, passengers with numbers (38.8-41.4)
  { n: 18, s: 38.8, e: 41.4, blur: 0.8, cam: [C(640, 380, 1.0), C(640, 360, 1.06)], bg: (t) => <BusInterior t={t} sun={t > 1.6} />,
    fg: (t) => <g>
      {([[470, 300, 22, { hair: "cap", coat: "#C83A44", beard: "#B8A8A0" }], [560, 300, 22, { hair: "curly", coat: "#8A8AA0" }], [760, 300, 22, { hair: "none", coat: "#3A7A5A" }], [700, 270, 16, { hair: "long", coat: "#C85A3A" }]] as [number, number, number, PassengerSpec][]).map(([x, y, r, p], i) => <Passenger key={i} cx={x} cy={y} r={r} p={p} />)}
      <Passenger cx={300} cy={470} r={44} p={{ hair: "none", coat: "#3E5AA0", glasses: true, brows: "angry" }} />
      <Passenger cx={420} cy={460} r={44} p={{ hair: "long", hairColor: "#7A3A2A", coat: "#D8503A", eyes: "open" }} />
      <Passenger cx={700} cy={470} r={46} p={{ hair: "curly", hairColor: "#8A8A9A", beard: "#9A9AA8", coat: "#5A8A4A" }} />
      <g filter="url(#bcFar)"><Passenger cx={960} cy={500} r={70} p={{ hair: "beanie", coat: "#C87A2A" }} /></g>
    </g> },
  // 19: the cap guy brags to his curly friend; the kid in the blurred foreground right (41.4-44.3)
  { n: 19, s: 41.4, e: 44.3, blur: 3, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => <BusInterior t={t} />,
    fg: (t) => <g>
      <Passenger cx={470} cy={300} r={88} p={{ hair: "cap", coat: "#C83A44", beard: "#B8A8A0", eyes: "half", brows: "raised", mouth: at(t, [[0, "talk" as Mouth], [1.6, "smirk" as Mouth]]), turn: 0.25 }}>
        {t > 0.8 && <><Sleeve pts={[[380, 470], [340, 420], [400, 330]]} w={34} fill="#C83A44" /><Mitten x={402} y={322} r={20} fill="#EAE8F2" arc={270} /></>}
      </Passenger>
      <Passenger cx={700} cy={300} r={82} p={{ hair: "curly", coat: "#8A8AA0", eyes: at(t, [[0, "half" as Eyes], [1.8, "squeeze" as Eyes]]), mouth: at(t, [[0, "smile" as Mouth], [1.8, "laugh" as Mouth]]), turn: -0.3 }} />
      <g filter="url(#bcFar)"><Kid cx={1000} cy={300} r={110} f={{ eyes: "half", brows: "flat" }} t={t} /></g>
    </g> },
  // 20: he points up, the friend laughs; his real number 4 lands above him (44.3-46.1)
  { n: 20, s: 44.3, e: 46.1, blur: 3, cam: [C(640, 380, 1.0), C(660, 360, 1.12)], bg: (t) => <BusInterior t={t} sun />,
    fg: (t) => <g>
      <Passenger cx={200} cy={330} r={70} p={{ hair: "curly", hairColor: "#7A4A2A", beard: "#7A4A2A", glasses: true, coat: "#8A8A9A" }} />
      <Passenger cx={560} cy={340} r={96} p={{ hair: "cap", coat: "#C83A44", beard: "#B8A8A0", eyes: "half", brows: "raised", mouth: "smirk", turn: 0.15 }}>
        <Sleeve pts={[[470, 520], [430, 450], [440, 300]]} w={36} fill="#C83A44" /><Mitten x={440} y={288} r={22} fill="#EAE8F2" arc={270} /><path d="M 440 268 L 440 236" stroke={I} strokeWidth={10} strokeLinecap="round" />
      </Passenger>
      <Passenger cx={940} cy={400} r={130} p={{ hair: "curly", coat: "#8A8AA0", eyes: "squeeze", mouth: "laugh", turn: -0.2 }} />
      <Num x={600} y={130} n="4" size={70} t={t} at={0.6} />
    </g> },
  // 21: the kid, deadpan, watching it happen (46.1-49.6)
  { n: 21, s: 46.1, e: 49.6, blur: 3, cam: [C(640, 380, 1.0), C(640, 370, 1.04)], bg: (t) => <BusInterior t={t} />,
    fg: (t) => <g>
      <g filter="url(#bcFar)"><Passenger cx={280} cy={260} r={80} p={{ hair: "curly", coat: "#8A8AA0", eyes: "squeeze", mouth: "smile" }} /></g>
      <Kid cx={640} cy={300} r={96} f={{ eyes: "half", brows: at(t, [[0, "flat" as Brows], [1.8, "raised" as Brows]]), mouth: at(t, [[0, "flat" as Mouth], [2.2, "smirk" as Mouth]]), turn: at(t, [[0, -0.15], [1.2, 0.1]]) }} t={t} />
    </g> },
  // 22: from the back of the bus: rows of heads, nobody looks up (49.6-51.2)
  { n: 22, s: 49.6, e: 51.2, blur: 1, cam: [C(640, 360, 1.0), C(640, 360, 1.05)], bg: (t) => <BusInterior t={t} sun />,
    fg: () => <g>
      {[[420, 330, 30, "#5A3A2A"], [560, 320, 26, "#3E5AA0"], [700, 330, 28, "#7A6A5A"], [820, 330, 30, "#2A1E1A"]].map(([x, y, r, c], i) => <g key={i}><circle cx={x as number} cy={y as number} r={r as number} fill={c as string} stroke={I} strokeWidth={4} /></g>)}
      <g filter="url(#bcFar)"><circle cx={180} cy={560} r={150} fill="#8A7A6A" /><circle cx={1100} cy={560} r={160} fill="#3A2A2A" /></g>
    </g> },
  // 23: the bearded man with glasses, eyes half shut (51.2-52.9)
  { n: 23, s: 51.2, e: 52.9, blur: 4, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => <BusInterior t={t} />,
    fg: (t) => <Passenger cx={640} cy={400} r={90} p={{ hair: "curly", hairColor: "#8A4A22", beard: "#8A4A22", glasses: true, coat: "#5A5A72", eyes: blink(t, 4, "half") }} /> },
  // 24: the kid again, eyes open: only you (52.9-54.0)
  { n: 24, s: 52.9, e: 54.0, blur: 3, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => <BusInterior t={t} />,
    fg: (t) => <g>
      <g filter="url(#bcFar)"><Passenger cx={330} cy={250} r={60} p={{ hair: "cap", coat: "#C83A44", beard: "#B8A8A0" }} /></g>
      <Kid cx={700} cy={300} r={84} f={{ eyes: at(t, [[0, "half" as Eyes], [0.4, "open" as Eyes]]), brows: "flat" }} t={t} />
      <g filter="url(#bcFar)"><Passenger cx={330} cy={640} r={120} p={{ hair: "curly", hairColor: "#8A8A9A", beard: "#9A9AA8", coat: "#5A8A4A" }} /></g>
    </g> },
  // 25: the father's 47 again, wide, slow push (54.0-57.6)
  { n: 25, s: 54.0, e: 57.6, blur: 1, cam: [C(640, 360, 1.0), C(560, 340, 1.25)], bg: (t) => <Living t={t} />,
    fg: (t) => <g><DadLying hx={250} hy={330} r={62} snore={0.5 + 0.5 * Math.sin(t * 2.4)} /><Num x={300} y={190} n="47" size={64} t={t} /></g> },
  // 26: the kid at the table, worried (57.6-59.6)
  { n: 26, s: 57.6, e: 59.6, blur: 4, cam: [C(640, 360, 1.0), C(640, 360, 1.03)], bg: (t) => <Kitchen t={t} door={false} />,
    fg: (t) => <Kid cx={640} cy={330} r={110} f={{ eyes: "open", brows: "sad", mouth: "flat", look: at(t, [[0, 0], [1.2, -0.06]]) }} t={t} /> },
  // 27: extreme close-up, worried (59.6-60.2)
  { n: 27, s: 59.6, e: 60.2, blur: 5, cam: [C(640, 360, 1.0), C(640, 360, 1.04)], bg: (t) => <Kitchen t={t} door={false} />,
    fg: (t) => <Kid cx={640} cy={360} r={190} f={{ eyes: "open", brows: "sad", mouth: "flat" }} t={t} /> },
  // 28: the title: the kid's reflection in the chrome kettle, mom (1) and the doorway dad (47) behind (60.2-63.7)
  { n: 28, s: 60.2, e: 63.7, blur: 3, cam: [C(640, 360, 1.0), C(640, 360, 1.04)], bg: (t) => (
      <g><Kitchen t={t} />
        <Mom cx={200} cy={420} r={50} f={{ mouth: at(t, [[0, "flat" as Mouth], [2.2, "smile" as Mouth]]) }} t={t} /><Num x={200} y={320} n="1" size={44} t={t} />
        <g transform="translate(1080 520) scale(0.34)"><DadLying hx={0} hy={0} r={62} snore={0.5} /></g><Num x={1120} y={440} n="47" size={40} t={t} /></g>),
    fg: (t) => <g>
      <rect x={-100} y={560} width={1480} height={200} fill="#C0583A" />
      <KettleMirror cx={640} cy={430} s={1.05}><rect x={-200} y={-100} width={400} height={300} fill="#9A7AA0" opacity={0.4} /><Kid cx={0} cy={90} r={30} f={{ eyes: "open", brows: "sad" }} t={t} /><Num x={0} y={30} n="0" size={30} t={t} /></KettleMirror>
      <g opacity={ss((t - 0.8) / 0.3)}><text x={960} y={110} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={22} fill="#FFFFFF" letterSpacing={2}>WHAT IF YOU COULD SEE</text></g>
      <g opacity={ss((t - 1.6) / 0.3)}><text x={960} y={148} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={32} fill="#FFFFFF" letterSpacing={2}>EVERYONE'S <tspan fill="#F2B531">BODY COUNT?</tspan></text></g>
    </g> },
  // 29: night drive: the dashboard, the odometer lights up, then the drum close-up (63.7-68.8)
  { n: 29, s: 63.7, e: 68.8, blur: 0, cam: [C(640, 360, 1.0), C(640, 420, 1.3)], bg: (t) => t < 3.2 ? <Dashboard t={t} glow={ss((t - 1.2) / 0.4)} odo="028316" /> : <OdoDrum t={t} digits="028316" />, fg: () => null },
  // 30: the little car on the night street under a lamp (68.8-70.4)
  { n: 30, s: 68.8, e: 70.4, blur: 0, cam: [C(640, 360, 1.0), C(640, 360, 1.0)], bg: (t) => <NightStreetCar t={t} x={lerp(300, 420, t / 1.6)} />, fg: () => null },
];
const Pan: React.FC<{ x: number; y: number; t: number; big?: boolean }> = ({ x, y, big }) => {
  const k = big ? 2 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx={0} cy={0} rx={40} ry={11} fill="#2A2A36" stroke={I} strokeWidth={3} />
      <circle cx={-12} cy={-2} r={8} fill="#FFFFFF" /><circle cx={-12} cy={-2} r={3.5} fill="#F2B531" />
      <circle cx={12} cy={-1} r={8} fill="#FFFFFF" /><circle cx={12} cy={-1} r={3.5} fill="#F2B531" />
      <path d="M 38 0 L 70 -6" stroke={I} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
const Plate: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={0} rx={48} ry={13} fill="#F6F4FA" stroke={I} strokeWidth={3.5} />
    <circle cx={-14} cy={-2} r={9} fill="#FFFFFF" /><circle cx={-14} cy={-2} r={4} fill="#F2B531" />
    <circle cx={14} cy={-1} r={9} fill="#FFFFFF" /><circle cx={14} cy={-1} r={4} fill="#F2B531" />
  </g>
);

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps, dur = shot.e - shot.s, u = ss(Math.min(1, t / dur));
  const c = { x: lerp(shot.cam[0].x, shot.cam[1].x, u), y: lerp(shot.cam[0].y, shot.cam[1].y, u), s: lerp(shot.cam[0].s, shot.cam[1].s, u) };
  const tf = `translate(640 360) scale(${c.s}) translate(${-c.x} ${-c.y})`;
  const camS = c.s;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={W} height={H} viewBox="0 0 1280 720">
        <defs>
          <RimDefs id="bcRim" dx={-4} dy={-2} color="#FFF0D0" strength={0.9} halo={5} edge={2} />
          <RimDefs id="bcRimCool" dx={-4} dy={-1} color="#C8D8FF" strength={0.85} halo={4} edge={1.8} />
          <filter id="bcGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="bcGlowSoft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="bcPool" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30" /></filter>
          <filter id="bcShaft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16" /></filter>
          <filter id="bcSteam" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="18" /></filter>
          <filter id="bcFar" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
          <filter id="bcBg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={(RECIPE[shot.n]?.bg ?? shot.blur * 2) / camS} /></filter>
          <radialGradient id="bcVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0A0612" stopOpacity={RECIPE[shot.n]?.vig ?? 0.55} /></radialGradient>
        </defs>
        <g transform={tf}>
          <g filter={(RECIPE[shot.n]?.bg ?? shot.blur) > 0.8 ? "url(#bcBg)" : undefined}>{shot.bg(t)}</g>
          <g filter={shot.rim === "cool" ? "url(#bcRimCool)" : "url(#bcRim)"}>{shot.fg(t, u)}</g>
        </g>
        <rect x={0} y={0} width={1280} height={720} fill="url(#bcVig)" />
        <Grain seed={(frame % 6) + 1} amount={RECIPE[shot.n]?.grain ?? 0.05} />
        <rect x={0} y={0} width={1280} height={MK.lbTop + 1} fill="#000" />
        <rect x={0} y={MK.lbBot} width={1280} height={720 - MK.lbBot} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};

export const BC_END = SHOTS[SHOTS.length - 1].e;
export const BodyCount: React.FC = () => {
  const { fps } = useVideoConfig();
  const f = (x: number) => Math.round(x * fps);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SHOTS.map((s) => <Sequence key={s.n} from={f(s.s)} durationInFrames={f(s.e) - f(s.s)}><ShotView shot={s} /></Sequence>)}
    </AbsoluteFill>
  );
};
