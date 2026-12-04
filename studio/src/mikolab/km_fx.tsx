import React from "react";
import { MikoHead, Beard } from "./chars";
import { RomanHair, HairKind } from "./roman";
import { CAST, INK } from "./engine";
import { TudorFigure } from "./tudorchars";

/**
 * 2D detail kit for the King's Mistress video (round 2): a properly tacked horse (side-saddle lady or a man astride),
 * deer, a cow, gulls, and full-frame inserts that SHOW what the narrator says: a parchment map with an animated route,
 * the Boleyn ladder (daughters as rungs), Mary passed like a parcel, the candle, the forbidden-marriage triangle, coins.
 */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const backOut = (x: number) => { const t = clamp(x, 0, 1); return t <= 0 ? 0 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };
type P = [number, number];
const rot = (v: P, a: number): P => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const addP = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const FONT = "MikoNum, Poppins, sans-serif";

// =============================================================================================== horse
export type Gait = "stand" | "walk" | "trot";
/** detailed 2D horse facing +x (dir -1 flips), ground at y = 0 in horse units (s = pixels per unit, body ~ 300 units long).
 *  Saddle cloth with a gold fringe, saddle (+ side-saddle horn), girth, breastplate, crupper, full bridle, reins to the rider's
 *  hands, flowing mane + tail that sway, jointed legs with a real walk/trot cycle (diagonal pairs), hooves, socks, eye with a lash.
 *  rider: a cast id; ladies ride SIDE-SADDLE (both legs on the near side, skirt draped over the flank), men astride. */
export const Horse2: React.FC<{ x: number; y: number; s: number; t: number; gait?: Gait; dir?: 1 | -1; coat?: string; mane?: string; cloth?: string;
  rider?: string; riderExpr?: Record<string, unknown>; riderTurn?: number; laugh?: number; id?: string; lance?: boolean }> = ({ x, y, s, t, gait = "walk", dir = 1, coat = "#8a5a3a", mane = "#2a1a12", cloth = "#7A1E2A", rider, riderExpr, riderTurn = 0.35, laugh = 0, id = "h", lance = false }) => {
  const f = gait === "trot" ? 1.9 : gait === "walk" ? 1.05 : 0, ph = t * f * Math.PI * 2;
  const amp = gait === "trot" ? 0.34 : gait === "walk" ? 0.26 : 0, bob = gait === "stand" ? Math.sin(t * 1.6) * 0.8 : -(gait === "trot" ? 5 : 2.2) * Math.abs(Math.sin(ph)) - laugh * 3 * Math.abs(Math.sin(t * 14));
  const dark = "#00000030", coatHi = "#ffffff22";
  // legs: [attach x, phase offset, front?, near?]
  const legs: [number, number, boolean, boolean][] = gait === "trot"
    ? [[-112, 0, false, false], [96, 0.5, true, false], [-98, 0.5, false, true], [110, 0, true, true]]
    : [[-112, 0, false, false], [96, 0.25, true, false], [-98, 0.5, false, true], [110, 0.75, true, true]];
  const legPath = (ax: number, p: number, front: boolean, near: boolean) => {
    const phi = ph + p * Math.PI * 2, a = amp * Math.sin(phi), lift = gait === "stand" ? 0 : Math.max(0, Math.cos(phi)) * (gait === "trot" ? 1.0 : 0.75);
    const top: P = [ax, front ? -118 : -128], k1 = addP(top, rot([0, front ? 62 : 52], a)), k2 = addP(k1, rot([0, front ? 42 : 52], a + (front ? -lift : lift * 0.8) * 0.9)),
      hoof = addP(k2, rot([0, 14], a + (front ? -lift : lift) * 1.2));
    const lift_y = -lift * (gait === "trot" ? 16 : 10);
    const pts = [top, k1, k2, hoof].map((q, i) => [q[0], q[1] + (i > 0 ? lift_y * (i / 3) : 0) + (i === 3 ? 0 : 0)] as P);
    const col = near ? coat : "#5e3e28";
    return (
      <g key={ax}>
        <path d={`M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]} L ${pts[3][0]} ${pts[3][1]}`} fill="none" stroke={INK} strokeWidth={front ? 27 : 31} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${pts[0][0]} ${pts[0][1] - 10} L ${pts[1][0]} ${pts[1][1]}`} stroke={col} strokeWidth={front ? 21 : 25} strokeLinecap="round" />
        <path d={`M ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]} L ${pts[3][0]} ${pts[3][1] - 6}`} fill="none" stroke={col} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
        {near && <path d={`M ${pts[2][0]} ${pts[2][1] - 6} L ${pts[3][0]} ${pts[3][1] - 6}`} stroke="#F2ECE2" strokeWidth={13} strokeLinecap="round" />}
        <path d={`M ${pts[3][0] - 9} ${pts[3][1] - 7} L ${pts[3][0] + 10} ${pts[3][1] - 7} L ${pts[3][0] + 12} ${pts[3][1] + 4} L ${pts[3][0] - 10} ${pts[3][1] + 4} Z`} fill="#2a1e1a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
    );
  };
  const sw = Math.sin(t * 2.1) * 5, sw2 = Math.sin(t * 2.6 + 1) * 4;
  // silhouette pieces (drawn ink-first then fill, so neck/body/head read as ONE shape)
  const body = "M 128 -178 C 144 -152 142 -122 118 -110 C 60 -97 -20 -95 -92 -105 C -132 -111 -154 -136 -152 -162 C -150 -192 -128 -206 -100 -206 C -50 -199 20 -197 70 -207 C 92 -212 104 -201 110 -190 Z";
  const neck = "M 66 -206 C 98 -240 126 -280 168 -296 L 190 -276 C 172 -248 156 -210 144 -174 L 112 -160 Z";
  const head = "M 164 -302 C 186 -308 202 -294 215 -266 L 238 -226 C 244 -212 236 -202 223 -204 C 210 -207 198 -222 186 -238 C 176 -248 165 -262 160 -280 Z";
  const R = rider && CAST[rider] ? CAST[rider] : null;
  const lady = !!R && R.fig.outfit === "gown";
  const seatY = -222 + bob, rr = 27;
  const hands: P = [44, seatY - 14];
  const tailTip: P = [-182 + sw, -66];
  return (
    <g transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
      <ellipse cx={0} cy={2} rx={170} ry={14} fill="#00000026" />
      {/* far legs */}
      {legs.filter((l) => !l[3]).map((l) => legPath(l[0], l[1], l[2], l[3]))}
      <g transform={`translate(0 ${bob})`}>
        {/* tail */}
        <path d={`M -146 -190 C -178 -176 ${-190 + sw * 0.5} -126 ${tailTip[0]} ${tailTip[1]} C ${-168 + sw} -96 -158 -136 -136 -170 Z`} fill={mane} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M -150 -176 C -168 -150 ${-172 + sw * 0.6} -118 ${-170 + sw} -90`} fill="none" stroke="#ffffff22" strokeWidth={4} strokeLinecap="round" />
        {/* far ear */}
        <path d="M 158 -294 L 158 -322 L 171 -297 Z" fill="#5e3e28" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        {/* one silhouette: ink pass then fill pass */}
        {[neck, body, head].map((d, k) => <path key={"i" + k} d={d} fill={INK} stroke={INK} strokeWidth={11} strokeLinejoin="round" />)}
        {[neck, body, head].map((d, k) => <path key={"f" + k} d={d} fill={coat} />)}
        {/* soft shading: darker underside, light along the back + rump highlight */}
        <path d="M 118 -112 C 60 -100 -20 -98 -92 -108 C -120 -112 -140 -126 -146 -140 C -110 -126 -40 -124 30 -126 C 70 -127 100 -124 118 -112 Z" fill={dark} />
        <path d="M -128 -196 C -90 -202 -40 -195 10 -194 C -30 -186 -80 -186 -120 -180 Z" fill={coatHi} />
        <ellipse cx={-112} cy={-168} rx={22} ry={14} fill={coatHi} />
        <path d="M 150 -190 C 160 -220 170 -250 184 -270" fill="none" stroke={dark} strokeWidth={8} strokeLinecap="round" />
        {/* muzzle, nostril, mouth, eye with lash + brow, near ear, forelock */}
        <path d="M 222 -232 C 238 -226 244 -212 236 -204 C 230 -199 220 -202 214 -208 C 216 -218 218 -226 222 -232 Z" fill="#00000033" />
        <path d="M 226 -218 q 6 -2 7 4" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        <path d="M 213 -207 q 6 3 13 1" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={190} cy={-270} rx={5.5} ry={6.5} fill={INK} /><circle cx={191.5} cy={-272} r={1.8} fill="#fff" />
        <path d="M 182 -276 q 7 -6 15 -2" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d="M 168 -298 L 174 -330 L 186 -299 Z" fill={coat} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M 172 -302 L 175 -322 L 181 -302 Z" fill="#00000033" />
        {/* mane: a crest band + hanging locks that sway */}
        <path d="M 168 -300 C 132 -288 96 -252 64 -210 L 78 -198 C 102 -232 128 -266 164 -284 Z" fill={mane} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        {[0.1, 0.27, 0.44, 0.61, 0.78].map((u, k) => { const bx = lerp(160, 74, u), by = lerp(-290, -206, u), tip: P = [bx - 16 + Math.sin(t * 2.4 + k) * 4, by + 30 + k * 2];
          return <path key={"mn" + k} d={`M ${bx + 8} ${by - 4} Q ${bx - 4} ${by + 14} ${tip[0]} ${tip[1]} Q ${bx - 2} ${by + 6} ${bx - 10} ${by + 2} Z`} fill={mane} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />; })}
        <path d={`M 170 -300 Q 186 -296 ${188 + sw2 * 0.3} -280 Q 180 -288 170 -290 Z`} fill={mane} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        {/* bridle: headstall, browband, noseband, throatlatch, bit ring */}
        <path d="M 176 -300 L 200 -244 L 219 -210" fill="none" stroke="#3a2214" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 168 -294 L 192 -288" stroke="#3a2214" strokeWidth={6} strokeLinecap="round" /><path d="M 168 -294 L 192 -288" stroke="#D8AC3C" strokeWidth={2} strokeLinecap="round" />
        <path d="M 206 -240 Q 222 -246 236 -236" fill="none" stroke="#3a2214" strokeWidth={6} strokeLinecap="round" />
        <path d="M 182 -282 Q 176 -262 184 -244" fill="none" stroke="#3a2214" strokeWidth={4} strokeLinecap="round" />
        <circle cx={219} cy={-210} r={5} fill="none" stroke="#D8AC3C" strokeWidth={3} />
        {[[200, -244], [192, -288]].map(([cx, cy], k) => <circle key={k} cx={cx} cy={cy} r={3.5} fill="#D8AC3C" stroke={INK} strokeWidth={1.5} />)}
        {/* breastplate + crupper */}
        <path d="M 56 -176 Q 100 -150 132 -168" fill="none" stroke="#3a2214" strokeWidth={6} strokeLinecap="round" />
        {[78, 100, 120].map((cx) => <circle key={cx} cx={cx} cy={-160 + Math.abs(cx - 100) * 0.12} r={4} fill="#D8AC3C" stroke={INK} strokeWidth={1.5} />)}
        <path d="M -48 -204 Q -100 -214 -140 -190" fill="none" stroke="#3a2214" strokeWidth={5} strokeLinecap="round" />
        {/* saddle cloth with gold fringe, girth, saddle (+ side-saddle horn) */}
        <path d="M -58 -204 L 58 -206 L 54 -150 Q 0 -138 -54 -150 Z" fill={cloth} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M -50 -156 Q 0 -146 50 -156" fill="none" stroke="#D8AC3C" strokeWidth={3} />
        {Array.from({ length: 13 }, (_, k) => { const fx = -48 + k * 8; return <path key={"fr" + k} d={`M ${fx} ${-150 + Math.abs(fx) * 0.12 + 2} l ${Math.sin(t * 3 + k) * 1.5} 8`} stroke="#D8AC3C" strokeWidth={2.5} strokeLinecap="round" />; })}
        <path d="M 22 -150 L 30 -104" stroke="#3a2214" strokeWidth={9} strokeLinecap="round" />
        <path d="M -46 -206 Q -52 -228 -38 -232 Q 0 -214 36 -230 Q 48 -226 44 -206 Z" fill="#6a3a22" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {lady && <path d="M 30 -228 Q 34 -246 44 -244 Q 46 -232 40 -224 Z" fill="#6a3a22" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
        {!lady && <path d="M 6 -210 L 4 -150 M -4 -150 L 14 -150" stroke="#B8B0A0" strokeWidth={4} strokeLinecap="round" />}
      </g>
      {/* near legs */}
      {legs.filter((l) => l[3]).map((l) => legPath(l[0], l[1], l[2], l[3]))}
      {/* rider */}
      {R && <Rider R={R} lady={lady} seatY={seatY} r={rr} turn={riderTurn} expr={riderExpr} hands={hands} t={t} laugh={laugh} id={id} />}
      {lance && R && <g transform={`translate(${hands[0]} ${hands[1]}) rotate(-8)`}><path d="M -60 0 L 330 0" stroke={INK} strokeWidth={14} strokeLinecap="round" />
        {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M ${-56 + k * 48} 0 L ${-32 + k * 48} 0`} stroke={k % 2 ? "#F2ECE2" : "#2a6a3a"} strokeWidth={8} />)}
        <path d="M 330 0 L 352 0" stroke="#B8B0A0" strokeWidth={6} strokeLinecap="round" /><circle cx={-20} cy={0} r={14} fill="#D8AC3C" stroke={INK} strokeWidth={3} /></g>}
      {/* reins: bit ring -> hands */}
      {R && <path d={`M 219 ${-210 + bob} Q 140 ${-170 + bob} ${hands[0]} ${hands[1]}`} fill="none" stroke="#3a2214" strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
};
const Rider: React.FC<{ R: typeof CAST[string]; lady: boolean; seatY: number; r: number; turn: number; expr?: Record<string, unknown>; hands: P; t: number; laugh: number; id: string }> = ({ R, lady, seatY, r, turn, expr, hands, t, laugh, id }) => {
  const cx = 0, cy = seatY - 2.75 * r - 2 - laugh * 2 * Math.abs(Math.sin(t * 14));
  const sh = 0.62 * r * (R.fig.build ?? 1);
  const armR: P[] = [[cx + sh, cy + 1.3 * r], [cx + 1.1 * r, cy + 2.15 * r], [hands[0], hands[1]]];
  const armL: P[] = [[cx - sh, cy + 1.3 * r], [cx - 0.1 * r, cy + 2.35 * r], [hands[0] - 10, hands[1] + 4]];
  const clipId = `rclip_${id}`;
  const gown = R.fig.color[0], gown2 = R.fig.color[1], acc = R.fig.accent ?? "#E8C878";
  const w0 = 0.62 * r, wy = cy + 2.75 * r;
  return (
    <g>
      <defs><clipPath id={clipId}><rect x={-400} y={-900} width={800} height={wy + 0.25 * r + 900} /></clipPath></defs>
      {!lady && <path d={`M ${cx + 0.25 * r} ${wy} L ${cx + 0.7 * r} ${wy + 1.6 * r} L ${cx + 0.4 * r} ${wy + 2.6 * r}`} fill="none" stroke={R.fig.legs ?? "#2a2a34"} strokeWidth={0.42 * r} strokeLinecap="round" strokeLinejoin="round" />}
      <g clipPath={`url(#${clipId})`}>
        <TudorFigure cx={cx} cy={cy} r={r} turn={turn} {...R.fig} head={{ ...R.fig.head, ...(expr ?? {}) }} armL={armL} armR={armR} handL="fist" handR="fist" />
      </g>
      {lady ? <g>
        {/* the skirt falls over the near flank: wide hem, three folds, an accent band, a shoe tip at the front */}
        <path d={`M ${cx - w0} ${wy} C ${cx - w0 - 12} ${wy + 30} ${-58} ${-150} ${-62} ${-118} Q ${-6} ${-104 + Math.sin(t * 3) * 1.5} ${62} ${-116} C ${58} ${-150} ${cx + w0 + 14} ${wy + 26} ${cx + w0} ${wy} Z`} fill={gown} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        {[-28, 0, 26].map((fx, k) => <path key={k} d={`M ${cx + fx * 0.3} ${wy + 8} Q ${fx * 0.8} ${-150} ${fx * 1.3} ${-110}`} fill="none" stroke={gown2} strokeWidth={4} strokeLinecap="round" />)}
        <path d={`M ${-60} ${-122} Q ${-4} ${-108} ${60} ${-120}`} fill="none" stroke={acc} strokeWidth={5} />
        <path d={`M 58 -118 q 14 2 16 8 q -8 4 -18 0 Z`} fill="#2a1e1a" stroke={INK} strokeWidth={3} />
      </g> : <path d={`M ${cx - w0} ${wy - 4} L ${cx + w0} ${wy - 4} L ${cx + w0 * 0.9} ${wy + 0.4 * r} L ${cx - w0 * 0.9} ${wy + 0.4 * r} Z`} fill={R.fig.color[1]} stroke={INK} strokeWidth={4} />}
    </g>
  );
};

// =============================================================================================== deer, cow, gulls
export const Deer: React.FC<{ x: number; y: number; s: number; t: number; pose?: "graze" | "alert" | "run"; stag?: boolean; dir?: 1 | -1; bow?: boolean }> = ({ x, y, s, t, pose = "alert", stag = true, dir = 1, bow = false }) => {
  const run = pose === "run", graze = pose === "graze", ph = t * (run ? 2.2 : 0) * Math.PI * 2, leap = run ? -Math.abs(Math.sin(ph)) * 26 : 0;
  const hy = graze ? -40 : -150, hx = graze ? 112 : 96, chew = graze ? Math.sin(t * 5) * 2 : 0;
  const coat = "#B87A4A", belly = "#F2E2C8";
  const leg = (ax: number, front: boolean, k: number) => { const a = run ? (front ? 0.9 : -0.9) * (0.5 + 0.5 * Math.sin(ph + k)) : Math.sin(t * 0.7 + k) * 0.02;
    const top: P = [ax, -70], kn = addP(top, rot([0, 34], a)), ft = addP(kn, rot([0, 36], a * (front ? -0.6 : 0.6)));
    return <g key={ax + "" + k}><path d={`M ${top[0]} ${top[1]} L ${kn[0]} ${kn[1]} L ${ft[0]} ${ft[1]}`} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${top[0]} ${top[1]} L ${kn[0]} ${kn[1]} L ${ft[0]} ${ft[1]}`} fill="none" stroke={k > 1 ? coat : "#9a6238"} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></g>; };
  return (
    <g transform={`translate(${x} ${y + leap * s}) scale(${s * dir} ${s})`}>
      {!run && <ellipse cx={0} cy={2} rx={70} ry={7} fill="#00000022" />}
      {leg(-44, false, 0)}{leg(52, true, 1)}
      <path d="M 62 -92 C 76 -110 84 -124 88 -136 L 104 -128 C 96 -112 88 -96 80 -78 Z" fill={coat} stroke={INK} strokeWidth={5} strokeLinejoin="round" transform={graze ? "rotate(62 72 -86)" : undefined} />
      <path d="M -66 -82 C -70 -100 -50 -110 -20 -108 C 20 -110 60 -108 74 -92 C 84 -78 72 -62 50 -60 C 10 -56 -30 -56 -54 -62 C -64 -66 -66 -74 -66 -82 Z" fill={coat} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M -50 -64 C -20 -60 20 -60 50 -64 C 30 -70 -20 -72 -50 -64 Z" fill={belly} />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={-30 + k * 16} cy={-96 + (k % 2) * 6} r={3} fill="#F2E2C8" />)}
      <path d="M -64 -86 q -12 -6 -8 -16 q 8 2 10 10 Z" fill="#F2ECE2" stroke={INK} strokeWidth={3} />
      {leg(-30, false, 2)}{leg(64, true, 3)}
      <g transform={`translate(${hx} ${hy})`}>
        {stag && [-1, 1].map((sd) => <path key={sd} d={`M ${sd * 4} -14 C ${sd * 6} -34 ${sd * 18} -44 ${sd * 22} -60 M ${sd * 9} -30 L ${sd * 22} -34 M ${sd * 14} -44 L ${sd * 4} -54`} fill="none" stroke="#6a4a2e" strokeWidth={5} strokeLinecap="round" transform={sd < 0 ? "translate(-6 0)" : undefined} />)}
        {[-1, 1].map((sd) => <path key={"e" + sd} d={`M ${sd * 8} -12 q ${sd * 14} -12 ${sd * 22} -4 q ${-sd * 8} 8 ${-sd * 18} 6 Z`} fill={coat} stroke={INK} strokeWidth={3} />)}
        <path d={`M -12 -12 C -14 -24 10 -26 16 -14 L 32 ${4 + chew} C 34 ${12 + chew} 24 ${16 + chew} 16 ${12 + chew} L -8 4 C -14 0 -14 -6 -12 -12 Z`} fill={coat} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <circle cx={6} cy={-8} r={3.4} fill={INK} /><circle cx={7} cy={-9} r={1} fill="#fff" />
        <circle cx={30} cy={8 + chew} r={3.2} fill={INK} />
        {bow && <g transform="translate(-8 8)"><path d="M 0 0 l -16 -10 l 0 20 Z M 0 0 l 16 -10 l 0 20 Z" fill="#C8303C" stroke={INK} strokeWidth={2.5} /><circle r={4} fill="#C8303C" stroke={INK} strokeWidth={2} /></g>}
      </g>
    </g>
  );
};
export const Cow: React.FC<{ x: number; y: number; s: number; t: number; tag?: string }> = ({ x, y, s, t, tag }) => {
  const chew = Math.sin(t * 6) * 2.5, tail = Math.sin(t * 2.5) * 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={120} ry={10} fill="#00000022" />
      {[[-70, "#d8d0c4"], [-46, "#efe8dc"], [56, "#d8d0c4"], [80, "#efe8dc"]].map(([lx, c], k) => <g key={k}><path d={`M ${lx} -60 L ${lx} 0`} stroke={INK} strokeWidth={24} strokeLinecap="round" /><path d={`M ${lx} -60 L ${lx} -6`} stroke={c as string} strokeWidth={16} strokeLinecap="round" /><rect x={(lx as number) - 10} y={-8} width={20} height={10} rx={3} fill="#2a1e1a" /></g>)}
      <path d={`M -112 -110 C -130 -90 ${-128 + tail} -50 ${-124 + tail} -30`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" /><circle cx={-124 + tail} cy={-26} r={8} fill="#3a2a22" stroke={INK} strokeWidth={3} />
      <path d="M -116 -120 C -118 -150 -80 -160 0 -156 C 70 -158 110 -146 112 -112 C 114 -70 90 -56 40 -54 C -10 -52 -60 -52 -96 -58 C -114 -64 -116 -92 -116 -120 Z" fill="#F4EEE4" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -70 -150 C -40 -152 -30 -120 -54 -104 C -80 -96 -96 -120 -70 -150 Z M 30 -154 C 60 -150 64 -120 44 -110 C 20 -106 10 -136 30 -154 Z M -10 -84 C 10 -88 20 -70 6 -62 C -12 -58 -24 -76 -10 -84 Z" fill="#2a2228" />
      <path d="M -30 -56 C -20 -44 0 -44 8 -56 Z" fill="#F2B8C8" stroke={INK} strokeWidth={3} />
      <g transform={`translate(126 -120)`}>
        <path d="M -22 -26 q -22 -16 -30 -4 q 10 8 26 10 Z M 22 -26 q 22 -16 30 -4 q -10 8 -26 10 Z" fill="#F4EEE4" stroke={INK} strokeWidth={3.5} />
        <path d="M -14 -34 q -6 -16 -16 -18 M 14 -34 q 6 -16 16 -18" fill="none" stroke="#efe6cc" strokeWidth={6} strokeLinecap="round" />
        <path d={`M -30 -30 C -32 -52 32 -52 30 -30 L 30 ${14 + chew} C 30 ${32 + chew} -30 ${32 + chew} -30 ${14 + chew} Z`} fill="#F4EEE4" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <ellipse cx={0} cy={18 + chew} rx={28} ry={14} fill="#F2B8C8" stroke={INK} strokeWidth={4} />
        {[-1, 1].map((sd) => <circle key={sd} cx={sd * 9} cy={18 + chew} r={3} fill={INK} />)}
        {[-1, 1].map((sd) => <g key={"ey" + sd}><circle cx={sd * 13} cy={-18} r={5} fill={INK} /><circle cx={sd * 13 + 1.5} cy={-19.5} r={1.5} fill="#fff" /></g>)}
        <circle cx={0} cy={40 + chew} r={9} fill="#D8AC3C" stroke={INK} strokeWidth={3} />
      </g>
      {tag && <g transform={`translate(150 ${-60 + chew}) rotate(${Math.sin(t * 2) * 4})`}><path d="M 0 -40 L 0 0" stroke={INK} strokeWidth={2.5} />
        <path d="M -44 0 L 44 0 L 52 24 L 44 48 L -44 48 Z" fill="#F2E6C8" stroke={INK} strokeWidth={4} strokeLinejoin="round" /><circle cx={34} cy={24} r={5} fill="none" stroke={INK} strokeWidth={2.5} />
        <text x={-4} y={34} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={22} fill="#3a2418">{tag}</text></g>}
    </g>
  );
};
export const Gulls: React.FC<{ t: number; n?: number; y?: number }> = ({ t, n = 4, y = 46 }) => (
  // gulls stay in the sky band at the very top of the frame (never across a face)
  <g>{Array.from({ length: n }, (_, k) => { const x = ((t * (40 + k * 9) + k * 330) % 1500) - 110, yy = y + (k % 3) * 18 + Math.sin(t * 1.2 + k) * 6, fl = Math.sin(t * 9 + k * 2) * 7;
    return <path key={k} d={`M ${x - 18} ${yy - fl} Q ${x - 8} ${yy - 8} ${x} ${yy} Q ${x + 8} ${yy - 8} ${x + 18} ${yy - fl}`} fill="none" stroke="#2a2a34" strokeWidth={3.5} strokeLinecap="round" />; })}</g>
);

// =============================================================================================== parchment map with a route
type LL = [number, number];   // [lat, lon]
const CONT: LL[] = [[40.0, 19.5], [42.5, 18.0], [45.5, 13.8], [45.4, 12.3], [44.0, 12.6], [43.6, 13.5], [42.4, 14.2], [41.9, 16.0], [41.0, 17.0], [40.5, 18.0], [40.0, 18.5], [40.4, 17.2], [39.9, 16.5], [39.0, 17.1], [38.0, 15.6], [40.0, 15.6], [40.6, 14.3], [41.2, 13.0], [41.8, 12.2], [42.4, 11.2], [43.6, 10.3], [44.4, 8.9], [43.7, 7.4], [43.1, 6.0], [43.3, 4.5], [43.3, 3.5], [42.4, 3.2], [41.0, 0.9], [39.5, -0.3], [38.3, -0.5], [36.7, -2.5], [36.0, -5.6], [37.0, -8.9], [38.7, -9.4], [42.0, -8.9], [43.2, -9.2], [43.5, -5.0], [43.4, -1.8], [44.5, -1.25], [46.0, -1.1], [47.3, -2.5], [47.7, -3.5], [48.4, -4.8], [48.7, -3.5], [48.6, -2.0], [49.7, -1.9], [49.4, -1.2], [49.4, 0.1], [49.9, 0.7], [50.4, 1.6], [50.95, 1.85], [51.1, 2.6], [51.4, 3.4], [51.9, 4.1], [52.4, 4.6], [53.0, 4.8], [53.4, 6.0], [53.6, 8.0], [54.5, 8.6], [55.5, 8.1], [57.0, 8.6], [57.6, 10.5], [56.5, 10.5], [55.5, 10.0], [54.5, 10.2], [54.2, 12.0], [54.4, 14.0], [54.6, 18.5], [60, 28], [30, 30], [36, 22]];
const GB: LL[] = [[51.5, 1.4], [51.1, 1.4], [50.9, 0.9], [50.75, 0.2], [50.8, -0.8], [50.6, -2.0], [50.6, -3.5], [50.2, -4.2], [50.0, -5.2], [50.1, -5.7], [50.5, -5.0], [51.2, -4.2], [51.2, -3.0], [51.6, -3.9], [51.6, -5.1], [52.0, -5.1], [52.8, -4.6], [53.3, -4.5], [53.3, -3.1], [53.8, -3.0], [54.4, -3.6], [54.9, -3.3], [54.7, -4.9], [55.5, -4.7], [56.0, -5.6], [56.8, -6.2], [57.6, -5.8], [58.5, -5.0], [58.6, -3.0], [57.7, -1.8], [56.5, -2.6], [56.0, -3.2], [55.9, -2.3], [55.0, -1.5], [54.5, -0.6], [53.6, 0.1], [53.0, 0.3], [52.9, 1.5], [52.5, 1.75], [51.9, 1.3], [51.5, 0.7]];
const IRL: LL[] = [[51.6, -9.5], [52.1, -10.4], [53.3, -9.9], [54.3, -10.0], [55.2, -8.0], [55.2, -6.5], [54.0, -6.0], [53.3, -6.1], [52.2, -6.4], [51.8, -8.2]];
export const PLACES: Record<string, LL> = { LONDON: [51.5, -0.12], DOVER: [51.13, 1.31], CALAIS: [50.95, 1.86], PARIS: [48.86, 2.35], MECHELEN: [51.03, 4.48], ROME: [41.9, 12.5], HEVER: [51.19, 0.11],
  NORFOLK: [52.8, 1.23], ABBEVILLE: [50.1, 1.83], GREENWICH: [51.48, 0.0], ESSEX: [51.75, 0.6], TOWER: [51.508, -0.076] };
export type MapView = "channel" | "europe" | "kent" | "east";
const VIEWS: Record<MapView, { c: LL; k: number }> = { channel: { c: [50.6, 1.2], k: 112 }, europe: { c: [47.2, 5.5], k: 46 }, kent: { c: [51.45, 0.6], k: 330 }, east: { c: [52.0, 0.4], k: 210 } };
export const MapInsert: React.FC<{ t: number; dur: number; view?: MapView; route?: string[]; icon?: "ship" | "horse" | "letter" | "none"; places?: string[]; title?: string; t0?: number; mark?: string }> =
  ({ t, dur, view = "channel", route = [], icon = "ship", places, title, t0 = 0.35, mark }) => {
  const V = VIEWS[view], cl = Math.cos((V.c[0] * Math.PI) / 180);
  const zoom = 1 + 0.06 * ss(t / Math.max(1, dur));
  const pr = (p: LL): P => [640 + (p[1] - V.c[1]) * V.k * cl, 360 - (p[0] - V.c[0]) * V.k];
  const poly = (ps: LL[]) => "M " + ps.map((q) => pr(q).map((v) => v.toFixed(1)).join(" ")).join(" L ") + " Z";
  const pts = route.map((n) => pr(PLACES[n]));
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0) || 1;
  const u = ss((t - t0) / Math.max(0.6, dur * 0.62 - t0));
  let acc = 0, ip: P = pts[0] ?? [640, 360], ang = 0;
  for (let i = 0; i < seg.length; i++) { const L = seg[i]; if (u * tot <= acc + L || i === seg.length - 1) { const k = clamp((u * tot - acc) / L, 0, 1); ip = [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); break; } acc += L; }
  // curved route path (slight arc per leg)
  const rp = pts.length > 1 ? "M " + pts.map((q, i) => i === 0 ? `${q[0]} ${q[1]}` : (() => { const a = pts[i - 1], m: P = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2], n: P = [-(q[1] - a[1]) * 0.15, (q[0] - a[0]) * 0.15]; return `Q ${m[0] + n[0]} ${m[1] + n[1]} ${q[0]} ${q[1]}`; })()).join(" ") : "";
  const show = places ?? Array.from(new Set(route));
  // place names are drawn ON TOP of the travelling icon; two places close together put one name above and one below
  const SP = show.map((n) => pr(PLACES[n]));
  const dots = show.map((n, k) => { const q = SP[k], a = backOut((t - 0.1 - k * 0.12) / 0.3); return a <= 0 ? null : <circle key={n} cx={q[0]} cy={q[1]} r={9 * a} fill="#B21E2E" stroke="#3a2418" strokeWidth={3} />; });
  const labels = show.map((n, k) => { const q = SP[k], a = backOut((t - 0.1 - k * 0.12) / 0.3); if (a <= 0) return null;
    let near = -1, nd = 90; SP.forEach((o, j) => { const d = Math.hypot(o[0] - q[0], o[1] - q[1]); if (j !== k && d < nd) { nd = d; near = j; } });
    const dx = near >= 0 ? SP[near][0] - q[0] : 0, dy = near >= 0 ? SP[near][1] - q[1] : 0, side = near >= 0 && Math.abs(dx) > Math.abs(dy) * 1.2;
    // neighbours side by side: the left one's name goes left, the right one's right; one above the other: above / below
    const crowd = SP.filter((o, j) => j !== k && Math.hypot(o[0] - q[0], o[1] - q[1]) < 90).length;
    // a place squeezed between two neighbours puts its name ABOVE; pairs split left/right or above/below
    const right = side ? dx < 0 : q[0] < 980, vert = crowd >= 2 ? -1 : near >= 0 && !side ? (dy >= 0 ? -1 : 1) : 0;
    const x = vert ? 0 : right ? 16 : -16, y = vert < 0 ? -18 : vert > 0 ? 36 : 7, anchor = vert ? "middle" : right ? "start" : "end";
    return <g key={n} transform={`translate(${q[0]} ${q[1]}) scale(${a})`}><text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={700} fontSize={26} fill="#3a2418" stroke="#F2E6C8" strokeWidth={6} paintOrder="stroke">{n}</text></g>; });
  return (
    <g>
    <g transform={`translate(640 360) scale(${zoom}) translate(-640 -360)`}>
      <defs>
        <radialGradient id="mapV" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#2a1a0a" stopOpacity={0.55} /></radialGradient>
        <pattern id="mapSea" width="46" height="18" patternUnits="userSpaceOnUse"><path d="M 2 10 q 10 -8 20 0 q 10 8 20 0" fill="none" stroke="#7aa0a8" strokeWidth={1.6} opacity={0.5} /></pattern>
      </defs>
      <rect x={-60} y={-60} width={1400} height={840} fill="#c9dcd4" />
      <rect x={-60} y={-60} width={1400} height={840} fill="url(#mapSea)" />
      {[CONT, GB, IRL].map((ps, k) => <g key={k}><path d={poly(ps)} fill="#7a6a4a" transform="translate(4 5)" opacity={0.35} /><path d={poly(ps)} fill="#E8D8AE" stroke="#5a4428" strokeWidth={3} strokeLinejoin="round" /></g>)}
      {/* a few hills + trees doodles on land for texture */}
      {Array.from({ length: 26 }, (_, k) => { const q = pr([44 + ((k * 37) % 11) * 0.9, -3 + ((k * 53) % 17) * 1.2]); return <path key={k} d={`M ${q[0] - 8} ${q[1]} q 8 -10 16 0`} fill="none" stroke="#a8946a" strokeWidth={2} />; })}
      {/* compass rose */}
      <g transform="translate(1160 600)"><circle r={44} fill="#F2E6C8" stroke="#5a4428" strokeWidth={3} />{[0, 1, 2, 3].map((k) => <path key={k} d="M 0 -40 L 8 0 L 0 40 L -8 0 Z" fill={k % 2 ? "#5a4428" : "#B21E2E"} transform={`rotate(${k * 45})`} opacity={k % 2 ? 0.5 : 1} />)}<text y={-50} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill="#5a4428">N</text></g>
      {rp && <path d={rp} fill="none" stroke="#B21E2E" strokeWidth={6} strokeDasharray="14 10" strokeLinecap="round" pathLength={1000} strokeDashoffset={0} style={{ strokeDasharray: `${u * 1000} 1000` }} />}
      {rp && <path d={rp} fill="none" stroke="#F2E6C8" strokeWidth={2} strokeDasharray="6 18" opacity={0.6} />}
      {dots}
      {mark && (() => { const q = pr(PLACES[mark]), a = ss((t - 0.4) / 0.4), pul = 1 + 0.15 * Math.sin(t * 6); return <circle cx={q[0]} cy={q[1]} r={34 * pul} fill="none" stroke="#B21E2E" strokeWidth={5} opacity={a} />; })()}
      {pts.length > 1 && icon !== "none" && u > 0.001 && <g transform={`translate(${ip[0]} ${ip[1] - 6}) scale(${Math.cos(ang) < 0 ? -1 : 1} 1)`}>
        {icon === "ship" && <g><path d="M -30 0 L 30 0 L 22 14 L -22 14 Z" fill="#6a3a22" stroke="#2a1a12" strokeWidth={3} /><path d="M 0 0 L 0 -40" stroke="#2a1a12" strokeWidth={3} /><path d="M 2 -38 Q 24 -22 2 -6 Z" fill="#F2ECE2" stroke="#2a1a12" strokeWidth={2.5} /><path d="M -2 -34 Q -20 -20 -2 -8 Z" fill="#F2ECE2" stroke="#2a1a12" strokeWidth={2.5} /><path d="M 0 -40 l 12 4 l -12 4" fill="#B21E2E" /></g>}
        {icon === "horse" && <g><path d="M -22 -10 Q 0 -20 20 -10 L 30 -26 L 38 -20 L 26 -2 L 20 12 M -18 12 L -22 -10" fill="#8a5a3a" stroke="#2a1a12" strokeWidth={3} strokeLinejoin="round" /><circle cx={2} cy={-24} r={7} fill="#F2ECE2" stroke="#2a1a12" strokeWidth={2.5} /></g>}
        {icon === "letter" && <g transform={`rotate(${Math.sin(t * 5) * 8})`}><rect x={-22} y={-15} width={44} height={30} rx={3} fill="#F2E6C8" stroke="#2a1a12" strokeWidth={3} /><path d="M -22 -15 L 0 4 L 22 -15" fill="none" stroke="#2a1a12" strokeWidth={2.5} /><circle cx={0} cy={6} r={6} fill="#B21E2E" /></g>}
      </g>}
      {labels}
      <rect x={-60} y={-60} width={1400} height={840} fill="url(#mapV)" />
    </g>
      {title && <text x={640} y={100} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={54} fill="#3a2418" stroke="#F2E6C8" strokeWidth={10} paintOrder="stroke" opacity={ss(t / 0.25)}>{title}</text>}
    </g>
  );
};

// =============================================================================================== small full-frame inserts
const Bg: React.FC<{ a: string; b: string }> = ({ a, b }) => <g><defs><radialGradient id={`bg${a.slice(1)}${b.slice(1)}`} cx="0.5" cy="0.45" r="0.8"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient></defs><rect x={-40} y={-40} width={1360} height={800} fill={`url(#bg${a.slice(1)}${b.slice(1)})`} /></g>;
const Head: React.FC<{ x: number; y: number; r: number; cast: string; expr?: Record<string, unknown>; turn?: number }> = ({ x, y, r, cast, expr, turn = 0 }) => {
  const C = CAST[cast]; if (!C) return null;
  const h = C.fig.head;
  return <g transform={`translate(${x} ${y})`}><MikoHead cx={0} cy={0} r={r} {...h} {...(expr ?? {})} turn={turn} hair={C.fig.hair ? <RomanHair kind={C.fig.hair as HairKind} color={C.fig.hairColor} /> : undefined} /></g>;
};
/** the Boleyn ladder: Thomas climbs toward a crown; the rungs under his feet are his daughters */
export const LadderInsert: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const climb = ss(t / Math.max(1, dur * 0.9)), camY = -climb * 260;
  const rungs = [{ y: 640, who: "MARY_CHILD", lab: "MARY" }, { y: 500, who: "ANNE_CHILD", lab: "ANNE" }, { y: 360, who: "", lab: "" }, { y: 220, who: "", lab: "" }, { y: 80, who: "", lab: "" }];
  const ty = lerp(560, 300, climb), step = Math.sin(t * 7) * 6;
  return (
    <g>
      <Bg a="#3a4a7a" b="#141830" />
      <g transform={`translate(0 ${-camY})`}>
        <g transform="translate(640 -120)"><circle r={130} fill="#ffe8a0" opacity={0.18} /><path d="M -70 30 L -70 -30 L -35 0 L 0 -45 L 35 0 L 70 -30 L 70 30 Z" fill="#D8AC3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" />{[-35, 0, 35].map((x) => <circle key={x} cx={x} cy={14} r={8} fill="#B21E2E" stroke={INK} strokeWidth={2} />)}</g>
        {[-120, 120].map((x) => <path key={x} d={`M ${640 + x} 860 L ${640 + x * 0.8} -60`} stroke={INK} strokeWidth={26} strokeLinecap="round" />)}
        {[-120, 120].map((x) => <path key={"i" + x} d={`M ${640 + x} 860 L ${640 + x * 0.8} -60`} stroke="#8a5a32" strokeWidth={16} strokeLinecap="round" />)}
        {rungs.map((r, k) => <g key={k}>
          {r.who ? <g><path d={`M ${530 + k * 4} ${r.y} L ${750 - k * 4} ${r.y}`} stroke={INK} strokeWidth={22} strokeLinecap="round" /><path d={`M ${530 + k * 4} ${r.y} L ${750 - k * 4} ${r.y}`} stroke="#F2ECE2" strokeWidth={12} strokeLinecap="round" />
            <Head x={640} y={r.y - 6} r={40} cast={r.who} expr={{ eyes: "squeeze", mouth: "o", brows: "sad" }} />
            <text x={790} y={r.y + 12} fontFamily={FONT} fontWeight={700} fontSize={30} fill="#FFFEFC">{"← " + r.lab}</text></g>
            : <g><path d={`M ${530 + k * 6} ${r.y} L ${750 - k * 6} ${r.y}`} stroke={INK} strokeWidth={18} strokeLinecap="round" /><path d={`M ${530 + k * 6} ${r.y} L ${750 - k * 6} ${r.y}`} stroke="#8a5a32" strokeWidth={9} strokeLinecap="round" /></g>}
        </g>)}
        <g transform={`translate(640 ${ty + step * 0.3})`}><TudorFigure cx={0} cy={-150} r={34} {...CAST.THOMAS.fig} head={{ ...CAST.THOMAS.fig.head, eyes: "sly", mouth: "smirk" }} armL={[[-24, -110], [-50, -150], [-64, -200 + step]]} armR={[[24, -110], [50, -150], [64, -200 - step]]} /></g>
      </g>
    </g>
  );
};
/** Mary handed on like a parcel: Thomas -> Francis -> Carey -> Henry */
export const ParcelInsert: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const who = ["THOMAS", "FRANCIS", "CAREY", "HENRY"], xs = [190, 490, 790, 1090];
  const u = clamp(t / Math.max(1, dur * 0.85), 0, 1) * 3, i = Math.min(2, Math.floor(u)), k = ss(u - i);
  const px = lerp(xs[i], xs[i + 1], k), py = 360 - Math.sin(k * Math.PI) * 170;
  return (
    <g>
      <Bg a="#E8C890" b="#a8743e" />
      {who.map((w, j) => { const holding = Math.abs(px - xs[j]) < 60;
        return <g key={w}><Head x={xs[j]} y={560} r={92} cast={w} expr={holding ? { eyes: "happy", mouth: "grin" } : { eyes: "open", mouth: "flat" }} />
          <text x={xs[j]} y={700} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#3a2418">{["FATHER", "FRANCIS", "HUSBAND", "HENRY"][j]}</text></g>; })}
      <g transform={`translate(${px} ${py}) rotate(${Math.sin(k * Math.PI) * 25})`}>
        <rect x={-70} y={-60} width={140} height={120} rx={8} fill="#C8A070" stroke={INK} strokeWidth={6} />
        <path d="M -70 0 L 70 0 M 0 -60 L 0 60" stroke="#8a3a2a" strokeWidth={8} /><path d="M 0 -60 q -30 -30 -40 -6 q 20 8 40 6 q 30 -30 40 -6 q -20 8 -40 6" fill="#B21E2E" stroke={INK} strokeWidth={3} />
        <g transform="translate(46 30) rotate(-12)"><rect x={-34} y={-16} width={68} height={32} rx={4} fill="#F2E6C8" stroke={INK} strokeWidth={3} /><text x={0} y={9} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill="#3a2418">MARY</text></g>
      </g>
    </g>
  );
};
/** "the King's attention is a candle": a big candle, bright then snuffed */
export const CandleInsert: React.FC<{ t: number; out?: number; warm?: boolean }> = ({ t, out = 1e9, warm = false }) => {
  const o = ss((t - out) / 0.35), fl = 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29), glow = (1 - o) * (warm ? 1.25 : 1);
  return (
    <g>
      <rect x={-40} y={-40} width={1360} height={800} fill="#0c0808" />
      <circle cx={640} cy={250} r={420} fill="#ffb050" opacity={0.10 * glow} /><circle cx={640} cy={250} r={240} fill="#ffc870" opacity={0.18 * glow} /><circle cx={640} cy={250} r={120} fill="#ffe0a0" opacity={0.3 * glow} />
      <path d="M 560 330 L 720 330 L 720 720 L 560 720 Z" fill="#F2E8D4" stroke={INK} strokeWidth={8} />
      <path d="M 560 330 Q 600 350 620 330 Q 640 380 660 330 Q 690 345 720 330" fill="#F2E8D4" stroke={INK} strokeWidth={6} />
      <path d="M 700 330 L 700 470 Q 714 480 716 460 L 716 335" fill="#E8DCC4" />
      <path d="M 640 330 L 640 300" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      {o < 1 && <g transform={`translate(640 298) scale(${(1 - o) * fl} ${(1 - o) * fl * (1 + 0.1 * Math.sin(t * 7))})`}><path d="M 0 0 C -40 -20 -30 -90 0 -150 C 30 -90 40 -20 0 0 Z" fill="#ffa040" /><path d="M 0 -6 C -22 -20 -16 -64 0 -100 C 16 -64 22 -20 0 -6 Z" fill="#ffe48a" /></g>}
      {o > 0 && [0, 1, 2].map((k) => { const v = (t - out) * 60 - k * 30; return v < 0 ? null : <path key={k} d={`M 640 ${300 - v} q ${14 * Math.sin(t * 3 + k)} -30 0 -60 q ${-14 * Math.sin(t * 3 + k)} -30 0 -60`} fill="none" stroke="#8a8a8a" strokeWidth={8} strokeLinecap="round" opacity={Math.max(0, 0.6 - v / 400)} />; })}
    </g>
  );
};
/** the forbidden-marriage triangle: Henry - Mary (heart) - Anne (sisters) -> marrying Anne is FORBIDDEN */
export const TriangleInsert: React.FC<{ t: number; stamp?: number }> = ({ t, stamp = 2.2 }) => {
  const a1 = ss((t - 0.2) / 0.4), a2 = ss((t - 0.9) / 0.4), a3 = ss((t - 1.6) / 0.4), st = backOut((t - stamp) / 0.25);
  const H: P = [640, 230], M: P = [330, 540], A: P = [950, 540];
  const line = (p: P, q: P, a: number, c: string, dash?: string) => <path d={`M ${p[0]} ${p[1]} L ${lerp(p[0], q[0], a)} ${lerp(p[1], q[1], a)}`} stroke={c} strokeWidth={10} strokeLinecap="round" strokeDasharray={dash} />;
  return (
    <g>
      <Bg a="#3a2a4a" b="#140c18" />
      {line(H, M, a1, "#E87A9A")}{line(M, A, a2, "#E8C860")}{line(H, A, a3, "#F2ECE2", "18 14")}
      {a1 > 0.6 && <g transform={`translate(${(H[0] + M[0]) / 2 - 40} ${(H[1] + M[1]) / 2 - 20}) scale(${backOut((t - 0.5) / 0.3)})`}><path d="M 0 12 C -30 -10 -22 -36 0 -22 C 22 -36 30 -10 0 12 Z" fill="#E8506A" stroke={INK} strokeWidth={4} /></g>}
      {a2 > 0.6 && <text x={640} y={600} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill="#E8C860">SISTERS</text>}
      <Head x={H[0]} y={H[1]} r={88} cast="HENRY" expr={{ eyes: "half", mouth: "flat" }} />
      <Head x={M[0]} y={M[1]} r={80} cast="MARY" expr={{ eyes: "open", mouth: "o", brows: "raised" }} />
      <Head x={A[0]} y={A[1]} r={80} cast="ANNE" expr={{ eyes: "sly", mouth: "flat" }} />
      {st > 0 && <g transform={`translate(${(H[0] + A[0]) / 2 + 40} ${(H[1] + A[1]) / 2}) rotate(-14) scale(${st})`}><rect x={-190} y={-46} width={380} height={92} rx={10} fill="none" stroke="#E0303A" strokeWidth={9} /><text x={0} y={22} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill="#E0303A">FORBIDDEN</text></g>}
    </g>
  );
};
/** gold coins pouring into a heap, with a ledger label */
export const CoinsInsert: React.FC<{ t: number; label?: string; small?: string; n?: number; bg?: [string, string] }> = ({ t, label, small, n = 26, bg = ["#5a3a2a", "#1c100c"] }) => (
  <g>
    <Bg a={bg[0]} b={bg[1]} />
    <ellipse cx={640} cy={610} rx={300} ry={40} fill="#00000044" />
    {Array.from({ length: n }, (_, k) => { const land = 0.15 + k * 0.06, fall = clamp((t - land + 0.5) / 0.5, 0, 1);
      let row = 0, rem = k; while (rem >= 7 - row && row < 6) { rem -= 7 - row; row++; }
      const hx = 640 + (rem - (6 - row) / 2) * 62 + ((k * 37) % 9) - 4, hy = 596 - row * 22;
      const y = lerp(-80, hy, fall * fall), spin = Math.cos(t * 12 + k), w = fall < 1 ? Math.abs(spin) * 0.7 + 0.3 : 1;
      return fall <= 0 ? null : <g key={k} transform={`translate(${hx} ${y})`}><ellipse rx={30 * w} ry={12} fill="#D8AC3C" stroke={INK} strokeWidth={4} /><ellipse rx={18 * w} ry={6} fill="none" stroke="#B8902E" strokeWidth={3} /></g>; })}
    {label && <text x={640} y={180} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={76} fill="#F2D878" stroke="#1c100c" strokeWidth={10} paintOrder="stroke" opacity={ss((t - 0.3) / 0.3)}>{label}</text>}
    {small && <text x={640} y={240} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill="#FFFEFC" opacity={ss((t - 0.6) / 0.3)}>{small}</text>}
  </g>
);
/** two tombstones: "he has buried two wives already" */
export const TombsInsert: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Bg a="#8aa0b8" b="#3a4a5a" />
    <path d="M -40 560 Q 640 500 1320 560 L 1320 760 L -40 760 Z" fill="#5a7a5a" stroke={INK} strokeWidth={6} />
    {[420, 860].map((x, k) => { const a = backOut((t - 0.15 - k * 0.35) / 0.3); return a <= 0 ? null : <g key={x} transform={`translate(${x} 560) scale(${a})`}>
      <path d="M -110 0 L -110 -220 Q -110 -300 0 -300 Q 110 -300 110 -220 L 110 0 Z" fill="#b8b4ac" stroke={INK} strokeWidth={7} />
      <path d="M 0 -250 L 0 -170 M -30 -222 L 30 -222" stroke="#6a6660" strokeWidth={10} strokeLinecap="round" />
      <text x={0} y={-90} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill="#4a4640">{k ? "WIFE 2" : "WIFE 1"}</text>
      <ellipse cx={0} cy={4} rx={130} ry={16} fill="#3e5a3e" /></g>; })}
  </g>
);
/** a hair-shirt itch gag / generic close-up of a document held up */
export const DocInsert: React.FC<{ t: number; title: string; lines: string[]; seal?: boolean; bg?: [string, string] }> = ({ t, title, lines, seal = true, bg = ["#6a4a32", "#1c100c"] }) => {
  const a = backOut(t / 0.35);
  return (
    <g>
      <Bg a={bg[0]} b={bg[1]} />
      <g transform={`translate(640 380) rotate(${-3 + Math.sin(t * 0.8) * 0.8}) scale(${0.8 + 0.2 * a})`} opacity={ss(t / 0.2)}>
        <rect x={-330} y={-250} width={660} height={500} rx={10} fill="#F2E6C8" stroke={INK} strokeWidth={7} />
        <path d="M -330 -230 q 20 -30 40 0 M 290 -230 q 20 -30 40 0" fill="none" stroke="#c8b48a" strokeWidth={6} />
        <text x={0} y={-170} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontStyle="italic" fontSize={44} fill="#3a2418">{title}</text>
        {lines.map((l, k) => <text key={k} x={-280} y={-90 + k * 58} fontFamily="Georgia, serif" fontStyle="italic" fontSize={34} fill="#3a2418">{l.slice(0, Math.max(0, Math.floor(t * 26 - k * 16)))}</text>)}
        {seal && <g transform="translate(230 170)" opacity={ss((t - 1.0) / 0.2)}><circle r={46} fill="#B21E2E" stroke={INK} strokeWidth={5} /><circle r={30} fill="none" stroke="#8a1018" strokeWidth={4} /><path d="M -12 -12 L 12 12 M 12 -12 L -12 12" stroke="#8a1018" strokeWidth={5} /></g>}
      </g>
    </g>
  );
};
export { Beard, SKIN, LADY };
