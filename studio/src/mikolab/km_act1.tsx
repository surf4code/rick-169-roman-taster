import React from "react";
import { MikoHead, Beard } from "./chars";
import { Baby, RomanHair } from "./roman";
import { Scene, project, INK, CAST } from "./engine";
import { Horse } from "./km_act3";
import { SetCam } from "./sets";

/** King's Mistress - Act 1 (script lines 0-36): birth, the family, Hever, lessons, the shared bed, Anne leaves. */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const backOutS = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t <= 0 ? 0 : 1 + 2.9 * Math.pow(t - 1, 3) + 1.9 * Math.pow(t - 1, 2); };
const ROOM_WIDE: SetCam = { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 };
const LADY: [string, string] = ["#FFF4EE", "#EEDCE0"];

/** people lying in the four-poster, drawn Miko-style (like Miko's sofa shots) and anchored to the 3D bed through the camera:
 *  puffy pillows, shoulders in a white nightshift wider than the head, head sunk in the pillow with a linen coif tied under the chin
 *  (hair colour at the temples), a quilt with a body mound per sleeper and a turned-down sheet, one arm resting on top. */
export const QUILTS: Record<string, [string, string]> = { red: ["#9E2C36", "#B23A44"], french: ["#24448A", "#3A5AA8"], teal: ["#2E6262", "#3E7676"], olive: ["#5E6A30", "#727E3E"] };
export type Sleeper2 = { x: number; hair: string; eyes?: "open" | "half" | "sly" | "closed"; mouth?: "flat" | "smirk" | "smile" | "o" | "frown"; talk?: number; whisper?: boolean;
  gaze?: [number, number]; roll?: number; brows?: "flat" | "sad" | "raised" | "angry"; len?: number; bubble?: "duke" | "husbands" | "laugh";
  /** a man in bed: short hair + a man's nightcap (no lady's coif), optional beard colour and a crown (a king stays recognisable) */
  man?: { beard?: string; crown?: boolean } };
/** lighten (k>0) / darken (k<0) a hex colour - the body mound under the quilt is shaded from the quilt's own colour */
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
  return "#" + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };
const QUILT_RED = "#9E2C36", QUILT_RED2 = "#B23A44", SHEET = "#F4EFE6", LINEN = "#F7F2EA", INKB = "#1c1424";
export const bedScene = (cam: SetCam, t: number, who: Sleeper2[], quilt: [string, string] = [QUILT_RED, QUILT_RED2]) => {
  const QUILT = quilt[0], QUILT2 = quilt[1];
  const P = (x: number, y: number, z: number) => project(cam, [x, y, z]);
  const pt = (q: { x: number; y: number }) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  const X0 = -3.46, X1 = -1.14, Ztop = 0.8, Zfoot = 2.72, Y = 1.02;
  const A = P(X0, Y, Ztop), Bq = P(X1, Y, Ztop), C = P(X1, Y, Zfoot), Dq = P(X0, Y, Zfoot), E = P(X1, 0.55, Zfoot + 0.03), F = P(X0, 0.55, Zfoot + 0.03);
  const lw = Math.max(2.5, A.ppu * 0.012);
  const items = who.map((w, k) => {
    const H = P(w.x, 1.2, 0.56), r = H.ppu * 0.2, len = w.len ?? 1.25;
    const roll = (who.length > 1 ? (k ? 12 : -12) : 6) + (w.roll ?? 0);
    const breathe = Math.sin(t * 2.2 + k * 1.3) * 0.012;
    // body mound under the quilt: left/right edges along the body, peak along the spine
    const zs = [0.84, 1.02, 1.25, 1.48, 1.7, 1.9, 0.8 + len], hw = [0.36, 0.34, 0.3, 0.31, 0.25, 0.2, 0.2];
    const hgt = [0.2, 0.26, 0.22, 0.24, 0.17, 0.13, 0.19];          // shoulders, chest, waist, hips, knees, shins, toes up
    const Lp = zs.map((z, i) => P(w.x - hw[i], Y + 0.01, z)), Rp = zs.map((z, i) => P(w.x + hw[i], Y + 0.01, z)), Sp = zs.map((z, i) => P(w.x, Y + hgt[i] + (i < 3 ? breathe * 2 : 0), z));
    const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => `${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
    const smooth = (ps: { x: number; y: number }[]) => ps.slice(1, -1).map((q, i) => `Q ${pt(q)} ${mid(q, ps[i + 2])}`).join(" ");
    const Rr = [...Rp].reverse();
    const n = zs.length - 1, Sr = [...Sp].reverse(), toe = P(w.x, Y + 0.1, zs[n] + 0.14);
    const mound = `M ${pt(Lp[0])} ${smooth(Lp)} L ${pt(Lp[n])} Q ${pt(toe)} ${pt(Rp[n])} ${smooth(Rr)} L ${pt(Rp[0])} Z`;
    const leftHalf = `M ${pt(Lp[0])} ${smooth(Lp)} L ${pt(Lp[n])} Q ${pt(toe)} ${pt(Sp[n])} ${smooth(Sr)} L ${pt(Sp[0])} Z`;
    const rightHalf = `M ${pt(Sp[0])} ${smooth(Sp)} L ${pt(Sp[n])} Q ${pt(toe)} ${pt(Rp[n])} ${smooth(Rr)} L ${pt(Rp[0])} Z`;
    const ridge = `M ${pt(Sp[0])} ${smooth(Sp)} L ${pt(Sp[n])}`;
    const pil = P(w.x, 1.14, 0.42);
    const sh = P(w.x, 1.08, 0.74);
    const armA = P(w.x + 0.22, Y + 0.1, 0.98), armE = P(w.x + 0.3, Y + 0.12, 1.2), armH = P(w.x + 0.12, Y + 0.14, 1.36);
    return { w, k, H, r, roll, mound, leftHalf, rightHalf, ridge, pil, sh, armA, armE, armH };
  });
  const bubble = (it: typeof items[number]) => {
    if (!it.w.bubble) return null;
    const R = Math.min(105, it.r * 1.45), wide = it.w.bubble === "husbands" ? 1.9 : 1.15, bx = Math.max(R * wide + 14, Math.min(1266 - R * wide, it.H.x + (it.k ? 1 : -1) * it.r * 2.4)), by = Math.max(R + 58, it.H.y - it.r * 3.0), a = ss((t - 0.3) / 0.3);
    if (a <= 0) return null;
    const head = (dx: number, kind: "duke" | "old" | "fat" | "hand", sc = 0.42) => (
      <g transform={`translate(${bx + dx * R} ${by + R * 0.08})`}>
        <MikoHead cx={0} cy={0} r={R * sc} eyes={kind === "old" ? "half" : kind === "hand" ? "lash" : "sly"} brows={kind === "old" ? "sad" : "flat"} mouth={kind === "hand" ? "smile" : "smirk"} curl={false} shape={kind === "fat" ? "round" : "box"}
          light={{ fill: ["#FFF2E8", "#E6D6D6"] }} under={kind === "old" ? <Beard color="#D8D4CC" seed={2} /> : kind === "fat" ? <Beard color="#5a3a2a" seed={4} /> : undefined}
          hair={kind === "duke" ? <RomanHair kind="crown" color="#D8AC3C" /> : kind === "hand" ? <RomanHair kind="feathercap" color="#3a2418" /> : <RomanHair kind="flatcap" color="#2a1a14" />} />
      </g>
    );
    return (
      <g opacity={a} transform={`translate(${bx} ${by}) scale(${0.85 + 0.15 * a}) translate(${-bx} ${-by})`}>
        {[0.55, 0.32].map((f, i) => <circle key={i} cx={it.H.x + (bx - it.H.x) * f} cy={it.H.y - it.r * 1.1 + (by - it.H.y + it.r * 1.1) * f * 0.8} r={R * (0.08 + i * 0.05)} fill="#FFFFFF" stroke={INKB} strokeWidth={3} />)}
        <ellipse cx={bx} cy={by} rx={R * (it.w.bubble === "husbands" ? 1.9 : 1.15)} ry={R * 0.95} fill="#FFFFFF" stroke={INKB} strokeWidth={4} />
        {it.w.bubble === "duke" ? head(0, "duke", 0.55) : it.w.bubble === "laugh" ? <g>{head(0, "hand", 0.55)}<text x={bx - R * 1.15 - 130 > 20 ? bx - R * 1.2 : bx + R * 1.2} y={by + R * 0.12} textAnchor={bx - R * 1.15 - 130 > 20 ? "end" : "start"} fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={R * 0.36} fill="#FFFEFC" stroke={INKB} strokeWidth={R * 0.07} paintOrder="stroke" strokeLinejoin="round">HA HA</text></g> : <>{head(-1.15, "old")}{head(0, "fat")}{head(1.15, "hand")}</>}
      </g>
    );
  };
  return (
    <g>
      {/* pillows (behind the heads) */}
      {items.map((it) => <g key={"pl" + it.k}><path d={`M ${it.pil.x - it.r * 1.9} ${it.pil.y + it.r * 0.35} Q ${it.pil.x - it.r * 2.1} ${it.pil.y - it.r * 0.9} ${it.pil.x} ${it.pil.y - it.r * 0.95} Q ${it.pil.x + it.r * 2.1} ${it.pil.y - it.r * 0.9} ${it.pil.x + it.r * 1.9} ${it.pil.y + it.r * 0.35} Q ${it.pil.x} ${it.pil.y + it.r * 0.7} ${it.pil.x - it.r * 1.9} ${it.pil.y + it.r * 0.35} Z`} fill={LINEN} stroke={INKB} strokeWidth={lw} strokeLinejoin="round" />
        <path d={`M ${it.pil.x - it.r * 1.1} ${it.pil.y - it.r * 0.1} Q ${it.pil.x} ${it.pil.y + it.r * 0.25} ${it.pil.x + it.r * 1.1} ${it.pil.y - it.r * 0.1}`} fill="none" stroke="#D8CFC2" strokeWidth={lw * 1.4} strokeLinecap="round" /></g>)}
      {/* shoulders in a white nightshift, wider than the head */}
      {items.map((it) => <g key={"sh" + it.k}><ellipse cx={it.sh.x} cy={it.sh.y} rx={it.r * 1.45} ry={it.r * 0.62} fill={LINEN} stroke={INKB} strokeWidth={lw} />
        <path d={`M ${it.sh.x - it.r * 0.35} ${it.sh.y - it.r * 0.5} Q ${it.sh.x} ${it.sh.y - it.r * 0.18} ${it.sh.x + it.r * 0.35} ${it.sh.y - it.r * 0.5}`} fill="none" stroke="#C8BEB0" strokeWidth={lw} /></g>)}
      {/* quilt: top + front drape, one mound per sleeper */}
      <path d={`M ${pt(A)} L ${pt(Bq)} L ${pt(C)} L ${pt(E)} L ${pt(F)} L ${pt(Dq)} Z`} fill={QUILT} stroke={INKB} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${pt(Dq)} L ${pt(C)}`} stroke={shade(QUILT, -0.25)} strokeWidth={lw * 1.4} />
      {items.map((it) => <g key={"m" + it.k}>
        <path d={it.mound} fill={shade(QUILT, -0.22)} opacity={0.55} transform={`translate(${lw * 1.6} ${lw * 1.2})`} />{/* soft shadow beside the body */}
        <path d={it.leftHalf} fill={shade(QUILT, -0.03)} />
        <path d={it.rightHalf} fill={shade(QUILT2, 0.08)} />
        <path d={it.ridge} fill="none" stroke={shade(QUILT2, 0.28)} strokeWidth={lw * 1.4} strokeLinecap="round" opacity={0.8} />
        <path d={it.mound} fill="none" stroke={INKB} strokeWidth={lw * 0.8} strokeLinejoin="round" opacity={0.85} /></g>)}
      {/* turned-down sheet across the shoulders */}
      {(() => { const s0 = P(X0, Y + 0.05, Ztop + 0.02), s1 = P(X1, Y + 0.05, Ztop + 0.02), s2 = P(X1, Y + 0.045, Ztop + 0.1), s3 = P(X0, Y + 0.045, Ztop + 0.1);
        const bumps = items.map((it) => { const q = P(it.w.x, Y + 0.13, Ztop + 0.04); return `Q ${pt(q)} `; });
        return <path d={`M ${pt(s0)} ${items.map((it, i) => { const q0 = P(it.w.x - 0.3, Y + 0.05, Ztop - 0.02), q1 = P(it.w.x + 0.3, Y + 0.05, Ztop - 0.02); return `L ${pt(q0)} ${bumps[i]}${pt(q1)}`; }).join(" ")} L ${pt(s1)} L ${pt(s2)} L ${pt(s3)} Z`} fill={SHEET} stroke={INKB} strokeWidth={lw} strokeLinejoin="round" />; })()}
      {/* heads sunk into the pillows: coif tied under the chin, hair at the temples */}
      {items.map((it) => (
        <g key={"hd" + it.k} transform={`translate(${it.H.x} ${it.H.y}) rotate(${it.roll})`}>
          {!it.w.man && <path d={`M ${-it.r * 1.0} ${-it.r * 0.3} C ${-it.r * 1.5} ${it.r * 0.3} ${-it.r * 1.35} ${it.r * 0.95} ${-it.r * 0.85} ${it.r * 1.0} L ${it.r * 0.85} ${it.r * 1.0} C ${it.r * 1.35} ${it.r * 0.95} ${it.r * 1.5} ${it.r * 0.3} ${it.r * 1.0} ${-it.r * 0.3} Z`} fill={it.w.hair} stroke={INKB} strokeWidth={lw * 0.9} strokeLinejoin="round" />}
          <MikoHead cx={0} cy={0} r={it.r} gaze={it.w.gaze ?? [who.length > 1 ? (it.k ? -0.09 : 0.09) : 0, 0.01]} eyes={it.w.eyes ?? "open"} mouth={it.w.talk && it.w.talk > 0.15 ? "o" : it.w.mouth ?? "flat"} curl={false} shape="egg"
            light={{ fill: LADY }} brows={it.w.brows ?? "flat"} lid={(t + it.k * 1.7) % 3.3 > 3.18 ? 1 : 0}
            under={it.w.man?.beard ? <Beard color={it.w.man.beard} seed={11} /> : undefined}
            hair={it.w.man ? <g>{/* a man in bed: short hair at the temples, a pointed linen nightcap or his crown */}
              <path d="M -0.95 -0.25 Q -1.0 0.2 -0.88 0.38 L -0.74 0.05 Q -0.76 -0.25 -0.55 -0.45 Z M 0.95 -0.25 Q 1.0 0.2 0.88 0.38 L 0.74 0.05 Q 0.76 -0.25 0.55 -0.45 Z" fill={it.w.hair} stroke={INKB} strokeWidth={0.04} strokeLinejoin="round" />
              {it.w.man.crown
                ? <g><path d="M -0.78 -0.55 L -0.78 -1.02 L -0.48 -0.8 L -0.24 -1.12 L 0 -0.84 L 0.24 -1.12 L 0.48 -0.8 L 0.78 -1.02 L 0.78 -0.55 Q 0 -0.72 -0.78 -0.55 Z" fill="#D8AC3C" stroke={INKB} strokeWidth={0.05} strokeLinejoin="round" />{[-0.4, 0, 0.4].map((x) => <circle key={x} cx={x} cy={-0.72} r={0.07} fill="#B21E2E" />)}</g>
                : <path d="M -0.95 -0.42 Q -0.6 -0.7 0 -0.72 Q 0.6 -0.7 0.95 -0.42 C 0.9 -1.0 0.5 -1.25 0.1 -1.55 Q 0.4 -1.7 0.55 -1.5 C 0.2 -1.3 -0.6 -1.15 -0.95 -0.42 Z" fill={LINEN} stroke={INKB} strokeWidth={0.05} strokeLinejoin="round" />}
            </g> : <g>{/* open linen nightcap on the crown only: hair shows at the forehead and temples, face fully clear */}
              <path d="M -0.96 -0.18 Q -1.0 0.35 -0.8 0.62 L -0.66 0.2 Q -0.7 -0.25 -0.5 -0.5 Z M 0.96 -0.18 Q 1.0 0.35 0.8 0.62 L 0.66 0.2 Q 0.7 -0.25 0.5 -0.5 Z" fill={it.w.hair} stroke={INKB} strokeWidth={0.04} strokeLinejoin="round" />
              <path d="M -0.9 -0.42 Q -0.55 -0.62 -0.15 -0.56 Q 0.05 -0.72 0.35 -0.6 Q 0.7 -0.62 0.9 -0.42 Q 0.8 -0.85 0 -0.92 Q -0.8 -0.85 -0.9 -0.42 Z" fill={it.w.hair} stroke={INKB} strokeWidth={0.04} strokeLinejoin="round" />
              <path d="M -0.98 -0.5 C -1.05 -1.05 -0.5 -1.3 0 -1.3 C 0.5 -1.3 1.05 -1.05 0.98 -0.5 Q 0.5 -0.78 0 -0.8 Q -0.5 -0.78 -0.98 -0.5 Z" fill={LINEN} stroke={INKB} strokeWidth={0.05} strokeLinejoin="round" />
              <path d="M -0.98 -0.5 Q -0.5 -0.78 0 -0.8 Q 0.5 -0.78 0.98 -0.5" fill="none" stroke="#D8CFC2" strokeWidth={0.09} strokeDasharray="0.09 0.06" />
            </g>} />
          {it.w.whisper && <g transform={`translate(${(it.k ? -1 : 1) * it.r * 0.55} ${it.r * 0.45})`}><circle r={it.r * 0.26} fill="#FFF0E6" stroke={INKB} strokeWidth={3} /><path d={`M ${(it.k ? -1 : 1) * it.r * 0.05} ${-it.r * 0.18} q ${(it.k ? -1 : 1) * it.r * 0.12} ${it.r * 0.18} 0 ${it.r * 0.34}`} fill="none" stroke={INKB} strokeWidth={2.5} /></g>}
        </g>
      ))}
      {/* one arm resting on the quilt */}
      {false && items.map((it) => <g key={"arm" + it.k}><path d={`M ${pt(it.armA)} Q ${pt(it.armE)} ${pt(it.armH)}`} fill="none" stroke={INKB} strokeWidth={it.r * 0.5} strokeLinecap="round" /><path d={`M ${pt(it.armA)} Q ${pt(it.armE)} ${pt(it.armH)}`} fill="none" stroke={LINEN} strokeWidth={it.r * 0.36} strokeLinecap="round" />
        <circle cx={it.armH.x} cy={it.armH.y} r={it.r * 0.2} fill="#FFF0E6" stroke={INKB} strokeWidth={2.5} /></g>)}
      {items.map((it) => <g key={"bb" + it.k}>{bubble(it)}</g>)}
    </g>
  );
};
/** the warship 'Mary Boleyn' on a painted sea (full-frame) */
export const shipSea = (t: number) => { const x = 560 + t * 40, y = 440 + Math.sin(t * 2) * 5;
        return <g>
          <defs><linearGradient id="hsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a9ad8" /><stop offset="1" stopColor="#d8e6f2" /></linearGradient>
            <linearGradient id="hsSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a6a9a" /><stop offset="1" stopColor="#1e3e66" /></linearGradient></defs>
          <rect x={0} y={0} width={1280} height={720} fill="url(#hsSky)" />
          {[[150, 215, 1], [1090, 235, 1.2], [1180, 95, 0.7]].map(([cx, cy, k], n) => <g key={"cl" + n} transform={`translate(${cx + t * 6} ${cy}) scale(${k})`}><path d="M -90 20 Q -100 -15 -60 -18 Q -50 -50 -5 -42 Q 25 -65 55 -35 Q 95 -35 92 20 Z" fill="#F6F4F2" stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>)}
          <path d="M 0 395 L 160 380 L 260 392 L 330 372 L 420 395 Z" fill="#7a8a6a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <rect x={0} y={392} width={1280} height={330} fill="url(#hsSea)" />
          {Array.from({ length: 14 }, (_, k) => { const wy = 420 + k * 22, ph = t * 1.4 + k; return <path key={"wv" + k} d={`M ${-60 + ((k * 97 + ph * 30) % 180)} ${wy} q 22 -10 44 0 q 22 -10 44 0 M ${520 + ((k * 61 + ph * 25) % 200)} ${wy + 8} q 22 -10 44 0 M ${980 + ((k * 43 + ph * 20) % 160)} ${wy} q 22 -10 44 0 q 22 -10 44 0`} fill="none" stroke="#9ec0e0" strokeWidth={3} strokeLinecap="round" opacity={0.7} />; })}
          {[0, 1].map((k) => <path key={"gl" + k} d={`M ${300 + k * 520 + t * 25} ${190 + k * 40 + Math.sin(t * 5 + k) * 6} q 14 -12 28 0 q 14 -12 28 0`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />)}
          <g transform={`translate(${x} ${y}) scale(1.15) rotate(${Math.sin(t * 1.6) * 2})`}>
            <path d="M -170 0 L 170 0 L 130 70 L -140 70 Z" fill="#7A4A2A" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d="M -165 22 L 160 22" stroke="#D8AC3C" strokeWidth={6} />
            <path d="M -170 0 L -190 -40 L -120 -30 L -120 0 Z M 170 0 L 200 -50 L 120 -30 L 120 0 Z" fill="#8A5A32" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            {[-80, 30, 110].map((mx, i) => <g key={i}><path d={`M ${mx} 0 L ${mx} ${-200 + i * 25}`} stroke={INK} strokeWidth={7} /><path d={`M ${mx - 60} ${-170 + i * 25} Q ${mx} ${-140 + i * 25} ${mx + 60} ${-170 + i * 25} L ${mx + 55} ${-60} Q ${mx} ${-35} ${mx - 55} ${-60} Z`} fill="#F2ECE0" stroke={INK} strokeWidth={5} /><path d={`M ${mx - 20} ${-130 + i * 25} L ${mx + 20} ${-130 + i * 25} M ${mx} ${-150 + i * 25} L ${mx} ${-110 + i * 25}`} stroke="#C0202A" strokeWidth={8} /></g>)}
            <path d={`M 30 -175 L 110 ${-168 + Math.sin(t * 6) * 6} L 30 -158 Z`} fill="#C0202A" stroke={INK} strokeWidth={3} />
            {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={-120 + k * 45} cy={42} r={7} fill="#1c100c" />)}
            <path d="M -150 70 Q -60 82 30 70 Q 100 60 140 70" fill="none" stroke="#E8F2FA" strokeWidth={5} strokeLinecap="round" />
          </g>
        </g>; };
const listWords = (items: string[], t: number, dur: number, x = 900) => (
  <g>{items.map((w, k) => { const at = (k / items.length) * dur * 0.85, a = ss((t - at) / 0.15); return a > 0 ? <text key={w} x={x > 640 ? 1230 : 60} textAnchor={x > 640 ? "end" : "start"} y={100 + k * 46} fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={36} fill="#FFFEFC" stroke="#1a1014" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round" opacity={a}>- {w}</text> : null; })}</g>
);

Object.assign(CAST, {
  TODDLER_MARY: { h: 0.78, speaker: "MARY", fig: { outfit: "gown", build: 0.95, color: ["#6E8FB8", "#5C7AA6"], accent: "#E8DCCC", under: "#C8D6EA", hair: "girl", hairColor: "#8A4A2A", head: { eyes: "open", brows: "raised", mouth: "o", curl: false, shape: "round", light: { fill: LADY } } } },
  PRIEST: { h: 1.72, speaker: "PRIEST", fig: { outfit: "robe", build: 1.1, color: ["#F2ECE2", "#E2DACE"], accent: "#C9A24A", legs: "#2a2a34", hair: "short", hairColor: "#9A8A7A", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: { fill: ["#FFF2E8", "#E6D6D6"] } } } },
  TUTOR: { h: 1.72, speaker: "TUTOR", fig: { outfit: "robe", build: 0.9, color: ["#2A2430", "#221E28"], accent: "#C9A24A", legs: "#1e1a22", hair: "flatcap", hairColor: "#15121C", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "box", light: { fill: ["#FFF2E8", "#E6D6D6"] } } } },
});
export const ACT1: Scene[] = [
  // ---------------------------------------------------------------- cold open (hook, lines 0-3)
  { id: "hook_kings", set: "hall_fr", wide: { pos: [0, 1.7, 6.2], look: [0, 1.45, 2.4], fov: 40 }, setProps: { candles: 1.3 },
    actors: [{ id: "mary", cast: "MARY", at: [0, 0, 3.0], expr: "love" }, { id: "henry", cast: "HENRY", at: [-1.3, 0, 2.6], turn: 0.45, expr: "love" }, { id: "fr", cast: "FRANCIS", at: [1.3, 0, 2.6], turn: -0.45, expr: "love" }],
    extras: [{ n: 8, area: [-5, 5, 0.8, 1.8], kind: "court", face: [0, 3], seed: 401 }],
    beats: [{ line: 0, frame: { kind: "wide" }, act: { henry: "sparkle", fr: { do: "sparkle", at: 0.4 }, mary: "giggle" }, move: "push", word: { text: "TWO KINGS", y: 140, size: 64, at: 0.3 } }] },
  { id: "hook_ship", set: "black", wide: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, actors: [],
    beats: [{ line: 0, at: 0.55, frame: { kind: "wide" }, move: "push",
      overlay: (t) => shipSea(t), word: { text: "THE MARY BOLEYN", small: "A WARSHIP", y: 130, size: 56, at: 0.2 } }] },
  { id: "hook_sister", set: "hall_en", wide: { pos: [0.1, 1.55, 6.3], look: [0.1, 1.2, 2.6], fov: 40 },
    actors: [{ id: "anne", cast: "ANNE_QUEEN", at: [-1.15, 0, 2.9], turn: 0.4, expr: "smug" }, { id: "henry", cast: "HENRY", at: [0.45, 0, 2.7], turn: 0.3, expr: "love" }, { id: "mary", cast: "MARY", at: [1.45, 0, 2.95], turn: -0.35, expr: "love" }],
    extras: [{ n: 6, area: [-5, 5, 0.8, 1.8], kind: "court", face: [0, 3], seed: 411 }],
    beats: [
      { line: 1, frame: { kind: "wide" }, move: "push", act: { anne: [{ do: "present" }, { do: "hand_hip", at: 1.5 }], henry: [{ do: "walk", to: [-0.4, 0, 2.75], walk: 1.0, at: 0.45 }, { do: "sparkle", at: 1.5 }], mary: [{ do: "present", at: 0.2 }, { do: "cheeks", at: 1.3 }] },
        expr: { mary: "shock" }, word: { text: "YOUR SISTER", y: 140, size: 60, at: 0.25 } },
    ] },
  { id: "hook_son", set: "hall_en", wide: { pos: [-0.45, 1.25, 5.3], look: [-0.45, 1.0, 2.9], fov: 38 },
    actors: [{ id: "anne", cast: "ANNE_QUEEN", at: [-0.45, 0, 2.9], turn: 0.1, expr: "smug", hold: "baby" }],
    beats: [{ line: 1, at: 0.5, frame: { kind: "wide" }, move: "push", word: { text: "YOUR SON. YOUR PLACE IN HISTORY.", y: 140, size: 40, at: 0.15 } }] },
  { id: "hook_wins", set: "hever", wide: { pos: [0, 1.7, 12.5], look: [0, 1.3, 6.4], fov: 42 }, setProps: { time: "dusk" }, actors: [],
    beats: [{ line: 2, frame: { kind: "wide" }, move: "push", overlay: (t, cam) => { const p = project(cam, [0, 0, 8.5]); return <Horse x={p.x - t * 25} y={p.y - p.ppu * 0.65} s={p.ppu / 260} t={t} rider="MARY_WIDOW" riderExpr={{ eyes: "squeeze", mouth: "laugh" }} />; }, word: { text: "YOU WIN", y: 140, size: 70, at: 0.6 } }] },
  { id: "hook_title", set: "black", wide: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, actors: [],
    beats: [{ line: 3, frame: { kind: "wide" }, overlay: (t) => { const a = backOutS(t / 0.5), b = backOutS((t - 0.5) / 0.4); return <g>
      <text x={640} y={330} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={64} fill="#FFFEFC" transform={`translate(640 330) scale(${a}) translate(-640 -330)`}>WHY IT SUCKS TO BE</text>
      <text x={640} y={420} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={86} fill="#E8C860" transform={`translate(640 420) scale(${b}) translate(-640 -420)`}>THE KING'S MISTRESS</text>
      <text x={640} y={475} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={30} fill="#D8D0C8" opacity={ss((t - 1.0) / 0.3)}>(IN TUDOR ENGLAND)</text></g>; } }] },
  // ---------------------------------------------------------------- the birth (lines 0-2)
  { id: "drone", set: "manor", wide: { pos: [0, 3.2, 30], look: [0, 4.0, -30], fov: 55 }, actors: [],
    beats: [{ line: 4, frame: { kind: "cam", cam: { pos: [0, 3.4, 30], look: [0, 4.2, -30], fov: 55 }, cam1: { pos: [0, 5.4, -24.5], look: [0, 5.4, -28], fov: 40 } }, blur: 0.5,
      word: { text: "NORFOLK, ENGLAND", small: "AROUND 1500", y: 250, size: 64, at: 0.5, until: 2.6 } }] },
  { id: "birthroom", set: "room", wide: ROOM_WIDE, sleepers: [{ x: 0, len: 1.8, belly: 0.11, w: 1.15, gown: "#E8DCCC" }],
    door: (T) => 0,
    actors: [
      { id: "mw", cast: "MIDWIFE", at: [-0.7, 0, 2.2], turn: -0.18, hold: "babycry" },
      { id: "dad", cast: "THOMAS", at: [5.6, 0, 1.6], turn: -0.5 },
    ],
    beats: [
      { line: 4, at: 0.55, frame: { kind: "wide" }, overlay: (t, cam) => { const m = project(cam, [-2.3, 1.19, 0.66]); return <g transform={`translate(${m.x} ${m.y}) rotate(-8)`}><MikoHead cx={0} cy={0} r={m.ppu * 0.2} eyes="half" brows="sad" mouth="flat" curl={false} shape="egg" light={{ fill: LADY }} hair={<RomanHair kind="coif" />} /></g>; } },
      { line: 5, frame: { kind: "cam", cam: { pos: [-0.55, 1.2, 4.3], look: [-0.65, 1.02, 2.2], fov: 34 } }, expr: { mw: "happy" }, move: "push",
        overlay: (t, cam, ctx) => { const h = ctx.head("mw"); return h && t > 0.1 ? <g>{[0, 1, 2].map((k) => <path key={k} d={`M ${h.x + h.r * 1.1 + k * 12} ${h.y + h.r * 1.4 - k * 8} l ${14 + k * 4} ${-12 - k * 4}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.8 * (0.6 + 0.4 * Math.sin(t * 14 + k))} />)}</g> : null; } },
      { line: 5, at: 0.5, act: { dad: { do: "walk", to: [7.2, 0, 0.4], at: 0.9, walk: 1.8 } },  frame: { kind: "close", a: "dad" }, expr: { dad: "shock" }, move: "static" },
      { line: 6, frame: { kind: "cam", cam: { pos: [0.3, 1.2, 4.0], look: [0.6, 1.0, 1.0], fov: 38 }, cam1: { pos: [0.3, 1.2, 3.8], look: [0.6, 1.0, 1.0], fov: 38 } }, move: "punch", blur: 9,
        overlay: (t) => <g filter="url(#eRim)"><Baby x={640} y={470} r={150} eyes="open" /></g>, word: { text: "GIRL", y: 175, size: 120, at: 0.12 } },
    ] },
  // ---------------------------------------------------------------- the investment (3-7)
  { id: "investment", set: "room", wide: { pos: [3.6, 1.5, 4.8], look: [4.9, 1.1, 1.4], fov: 38 },
    actors: [{ id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "smug" }, { id: "baby", cast: "BABY", at: [1.12, 0.5, 2.1] }, { id: "anne", cast: "BABY", at: [1.97, 0.5, 2.55], hide: true }],
    beats: [
      { line: 7, act: { dad: "hand_hip" },  frame: { kind: "close", a: "dad", side: -0.3 }, word: { text: "THOMAS BOLEYN", x: 420, y: 160, size: 46, at: 0.25 } },
      { line: 8, frame: { kind: "cam", cam: { pos: [1.55, 1.3, 3.75], look: [1.12, 0.66, 2.1], fov: 34 }, cam1: { pos: [1.5, 1.25, 3.5], look: [1.12, 0.66, 2.1], fov: 34 } }, blur: 1,
        word: { text: "INVESTMENT", y: 140, size: 96, at: 0.1 },
        overlay: (t, cam) => { const p = project(cam, [1.12, 0.66, 2.1]); const tg = ss(t / 0.3), sw = Math.sin(t * 5) * 10 * Math.exp(-t * 1.5);
          return tg > 0 ? <g transform={`translate(${p.x + 250} 45) rotate(${sw}) scale(${tg})`}><path d="M 0 0 L 0 180" stroke="#E8DCC0" strokeWidth={4} /><g transform="translate(0 130)"><path d="M -60 50 L 60 50 L 80 90 L 60 130 L -60 130 Z" fill="#E8D4A8" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><circle cx={62} cy={90} r={7} fill={INK} /><text x={-5} y={102} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={34} fill="#3A2418">£ ?</text></g></g> : null; } },
    ] },
  { id: "anneborn", set: "room", wide: { pos: [2.55, 1.45, 4.25], look: [1.75, 0.7, 2.6], fov: 36 },
    actors: [{ id: "mary", cast: "TODDLER_MARY", at: [1.35, 0, 3.15], turn: 0.5, expr: "worried", gaze: [0.07, 0.05] }, { id: "anne", cast: "BABY", at: [1.97, 0.5, 2.55], expr: "cry" }],
    beats: [{ line: 9, frame: { kind: "wide" }, blur: 0.4, move: "push", word: { text: "ANNE", anchor: "anne", size: 56, at: 0.4 } }] },
  { id: "sharebed", set: "room", wide: { pos: [-2.3, 2.85, 3.55], look: [-2.3, 0.95, 1.4], fov: 44 }, actors: [],
    beats: [{ line: 10, frame: { kind: "cam", cam: { pos: [-2.3, 2.85, 3.55], look: [-2.3, 0.95, 1.4], fov: 44 }, cam1: { pos: [-2.3, 2.45, 3.35], look: [-2.3, 1.0, 1.1], fov: 42 } }, word: { text: "SHARE A BED", y: 150, size: 44, at: 0.3 },
      overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk" }]) }] },
  { id: "nobody", set: "room", wide: ROOM_WIDE, actors: [{ id: "mary", cast: "MARY_CHILD", at: [-1.4, 0, 2.6], expr: "flat" }],
    beats: [{ line: 11, frame: { kind: "close", a: "mary", side: 0 }, move: "static", blur: 8 }] },
  // ---------------------------------------------------------------- the family (8-14)
  { id: "court", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 11 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 12 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 13 }], set: "hall_en", wide: { pos: [0, 2.2, 10], look: [0, 1.6, 0], fov: 42 },
    actors: [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "grin" }, { id: "dad", cast: "THOMAS", at: [1.05, 0, 1.95], turn: -0.6, expr: "happy" },
      { id: "c1", cast: "COURTIER_A", at: [-2.2, 0, 3.2], turn: 0.4 }, { id: "c2", cast: "COURTIER_B", at: [-3.2, 0, 3.6], turn: 0.4 }],
    beats: [
      { line: 12, act: { dad: "bow", king: "hips" },  frame: { kind: "wide" }, word: { text: "COURTIER", y: 150, size: 60, at: 0.4 } },
      { line: 12, at: 0.55, frame: { kind: "cam", cam: { pos: [0.6, 1.6, 4.6], look: [0.55, 1.45, 1.4], fov: 38 } }, act: { dad: [{ do: "nod" }, { do: "nod", at: 0.7 }, { do: "nod", at: 1.4 }], king: "present" }, expr: { dad: "grin" } },
      { line: 13, act: { dad: "present" },  frame: { kind: "close", a: "dad" }, expr: { dad: "smug" }, overlay: (t, cam, c) => listWords(["FRENCH", "NAMES", "PROMOTIONS"], t, c.dur) },
    ] },
  // "that's why your father married her": the wedding, 5 s; in the last 2 s he winks at us
  { id: "wedding_parents", set: "chapel", wide: { pos: [0, 1.45, 7.4], look: [0, 1.15, 2.0], fov: 34 },
    extras: [{ n: 8, area: [-3.2, 3.2, 3.4, 5.2], kind: "court", face: [0, 1.5], seed: 151 }],
    actors: [{ id: "mum", cast: "ELIZABETH", at: [-0.5, 0, 2.3], turn: 0.4, expr: "love" }, { id: "dad", cast: "THOMAS", at: [0.5, 0, 2.3], turn: -0.35, expr: "smug" },
      { id: "priest", cast: "PRIEST", at: [0, 0, 1.45], expr: "flat" }],
    beats: [
      { line: 15, frame: { kind: "cam", cam: { pos: [0, 1.45, 7.4], look: [0, 1.15, 2.0], fov: 34 }, cam1: { pos: [0.12, 1.42, 6.0], look: [0.15, 1.18, 2.0], fov: 34 } },
        act: { priest: [{ do: "present", at: 0.3 }, { do: "pray", at: 1.6 }], mum: [{ do: "clasp" }], dad: [{ do: "give", prop: "ring", at: 0.6 }, { do: "wink", at: 2.75 }] },
        overlay: (t, cam, c) => { const m = c.head("mum"), d = c.head("dad"); if (!m || !d) return null; const k = ss((t - 1.1) / 0.4);
          return k > 0 ? <g opacity={k}>{[0, 1, 2].map((i) => <path key={i} transform={`translate(${(m.x + d.x) / 2 + (i - 1) * m.r * 0.7} ${Math.min(m.y, d.y) - m.r * (1.7 + i % 2 * 0.3) - t * 8}) scale(${m.r / 60})`} d="M 0 8 C -14 -4 -8 -16 0 -8 C 8 -16 14 -4 0 8 Z" fill="#E8506A" stroke={INK} strokeWidth={3} />)}</g> : null; } },
    ] },
  { id: "parents", set: "room", wide: ROOM_WIDE,
    actors: [{ id: "mum", cast: "ELIZABETH", at: [-0.6, 0, 2.4], turn: 0.3, expr: "flat" }, { id: "dad", cast: "THOMAS", at: [0.9, 0, 2.4], turn: -0.3, expr: "smug" }, { id: "baby", cast: "BABY", at: [1.97, 0.5, 2.55], hide: true }],
    beats: [
      { line: 14, frame: { kind: "close", a: "mum" }, word: { text: "THE HOWARDS", y: 150, size: 54, at: 0.3 } },
      { line: 15, atWord: "shopkeepers", act: { dad: { do: "purse" } }, frame: { kind: "close", a: "dad", side: -0.2 }, expr: { dad: "smug" }, word: { text: "MERCHANTS", y: 150, size: 60 } },
      { line: 15, atWord: "Howards", act: { mum: { do: "chin_up", at: 0.6 } }, frame: { kind: "close", a: "mum", side: 0.2 }, expr: { mum: "smug" }, word: { text: "LORDS", y: 150, size: 70 }, overlay: (t, cam, c) => { const b = c.head("mum"); if (!b) return null; const kb = ss((t - 0.35) / 0.35), land = backOutS((t - 0.35) / 0.35);
        return kb > 0 ? <g transform={`translate(${b.x} ${b.y - b.r * 1.12 - (1 - land) * b.r * 1.4})`} opacity={kb}>{/* the Howards' ducal coronet, set on her hood */}
            <path d={`M ${-b.r * 0.62} 0 L ${-b.r * 0.62} ${-b.r * 0.3} L ${-b.r * 0.32} ${-b.r * 0.1} L 0 ${-b.r * 0.42} L ${b.r * 0.32} ${-b.r * 0.1} L ${b.r * 0.62} ${-b.r * 0.3} L ${b.r * 0.62} 0 Q 0 ${b.r * 0.12} ${-b.r * 0.62} 0 Z`} fill="#D8AC3C" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            {[-0.32, 0, 0.32].map((x) => <circle key={x} cx={x * b.r} cy={-b.r * 0.02} r={b.r * 0.06} fill="#B21E2E" />)}</g> : null; } },
      { line: 16, act: { dad: "point_up" },  frame: { kind: "close", a: "dad", side: 0.3 }, word: { text: "RUNG", y: 170, size: 80, at: 0.6 }, move: "push" },
    ] },
  { id: "georgeborn", set: "room", wide: { pos: [2.3, 2.05, 4.75], look: [2.35, 0.85, 2.4], fov: 38 },
    actors: [{ id: "dad", cast: "THOMAS", at: [2.95, 0, 2.3], turn: -0.6, expr: "love", gaze: [-0.08, 0.07] }, { id: "george", cast: "BABY", at: [1.97, 0.5, 2.55], expr: "neutral" }, { id: "mary", cast: "MARY_CHILD", at: [0.85, 0, 3.35], turn: 0.5, expr: "worried", gaze: [0.08, 0] }],
    beats: [
      { line: 17, frame: { kind: "wide" }, act: { dad: "lean_over" }, expr: { dad: "love" }, word: { text: "GEORGE", anchor: "george", size: 56, at: 0.6 } },
      { line: 18, act: { dad: "cheer" }, frame: { kind: "close", a: "dad", side: -0.2 }, expr: { dad: "grin" }, move: "punch" },
    ] },
  // ---------------------------------------------------------------- Hever (15-19)
  // "a small stone castle with a moat, a drawbridge, and a mortgage": one cut per item, each one SHOWN
  { id: "hever", set: "hever", wide: { pos: [0, 2.2, 14], look: [0, 4, -24], fov: 44 },
    door: (T) => (T < 93.75 ? 1 : ss((T - 93.95) / 0.9)),
    actors: [{ id: "dad", cast: "THOMAS", at: [1.2, 0, 4.2], turn: -0.2, expr: "worried" }],
    beats: [
      { line: 19, frame: { kind: "cam", cam: { pos: [-3, 2.4, 16], look: [0, 4, -24], fov: 46 }, cam1: { pos: [-1, 2.6, 8], look: [0, 4.2, -24], fov: 42 } }, hide: ["dad"], word: { text: "HEVER CASTLE", small: "KENT", y: 160, size: 60 } },
      { line: 19, atWord: "moat", frame: { kind: "cam", cam: { pos: [7.5, 1.4, -9.5], look: [3.5, 0.2, -19], fov: 42 }, cam1: { pos: [6.8, 1.3, -10.2], look: [3.0, 0.2, -19], fov: 42 } }, hide: ["dad"], word: { text: "MOAT", y: 150, size: 70 } },
      { line: 19, atWord: "drawbridge", frame: { kind: "cam", cam: { pos: [3.2, 2.2, -8.5], look: [0, 1.6, -19.5], fov: 40 } }, move: "static", hide: ["dad"], word: { text: "DRAWBRIDGE", y: 150, size: 66 } },
      { line: 19, atWord: "loan", frame: { kind: "cam", cam: { pos: [1.5, 1.55, 7.6], look: [0.9, 1.35, 3.0], fov: 40 } }, act: { dad: [{ do: "read", prop: "letter" }, { do: "sweat", at: 0.9 }] }, expr: { dad: "worried" }, word: { text: "MORTGAGE", y: 150, size: 70 } },
    ] },
  // the family prays in the aisle (mother at the altar step facing them); the camera looks down the aisle, so no pew blocks anyone
  { id: "chapel5am", set: "chapel", setProps: { dark: true }, wide: { pos: [0.15, 2.95, 7.3], look: [0.0, 0.85, 1.9], fov: 36 },   // high enough to see the family over the pews
    actors: [{ id: "mum", cast: "ELIZABETH", at: [-1.1, 0, 1.75], turn: 0.35, expr: "flat" }, { id: "mary", cast: "MARY_CHILD", at: [-0.3, 0, 1.9], turn: -0.2, expr: "sleep" }, { id: "anne", cast: "ANNE_CHILD", at: [0.45, 0, 1.95], turn: -0.2, expr: "flat" }, { id: "george", cast: "GEORGE_CHILD", at: [1.2, 0, 2.0], turn: -0.3, expr: "sleep" }],
    beats: [
      { line: 20, act: { mum: "kneel", mary: "doze", anne: "pray", george: [{ do: "pray" }, { do: "yawn", at: 1.6 }] },  frame: { kind: "wide" }, label: "5 AM" },
      { line: 22, frame: { kind: "close", a: "mum", side: 0.2 }, word: { text: "RUNS THE HOUSE", y: 150, size: 46, at: 0.3 } },
      { line: 23, act: { mum: "point" },  frame: { kind: "ots", a: "mum", over: "mary" }, expr: { mum: "angry", mary: "worried" } },
      { line: 23, at: 0.6, frame: { kind: "two", a: "mum", b: "mary" }, expr: { mary: "shock", mum: "flat" }, act: { mum: { do: "present", at: 0.1, dur: 1.4 }, mary: { do: "chin_up", at: 0.35 } }, move: "push" },
    ] },
  { id: "breakfast", set: "room", setProps: { breakfast: true }, wide: { pos: [0.3, 1.25, 5.2], look: [0.3, 0.95, 1.8], fov: 40 },
    actors: [{ id: "mary", cast: "MARY_CHILD", at: [-0.35, 0, 2.35], turn: 0.25, expr: "neutral" }, { id: "anne", cast: "ANNE_CHILD", at: [0.55, 0, 2.3], turn: -0.2, expr: "flat" }, { id: "george", cast: "GEORGE_CHILD", at: [1.35, 0, 2.45], turn: -0.35, expr: "sleep" }],
    beats: [
      { line: 21, frame: { kind: "wide" }, act: { mary: [{ do: "hold", prop: "bread" }, { do: "drink", prop: "cup", at: 1.5 }], anne: { do: "drink", prop: "cup", at: 0.5 }, george: [{ do: "drink", prop: "cup", at: 0.9 }, { do: "laugh", at: 2.6 }] }, word: { text: "ALE", small: "FOR CHILDREN", y: 150, size: 70, at: 0.2 } },
      { line: 21, at: 0.55, frame: { kind: "close", a: "george", side: -0.2 }, act: { george: [{ do: "hold", prop: "cup" }, { do: "drink", prop: "cup", at: 0.4 }, { do: "toast", prop: "cup", at: 1.5 }] }, expr: { george: "grin" } },
    ] },
  // ---------------------------------------------------------------- lessons (20-26)
  { id: "lessons", set: "room", wide: { pos: [-0.4, 1.35, 5.6], look: [-0.4, 0.95, 2.6], fov: 40 },
    actors: [{ id: "mary", cast: "MARY_CHILD", at: [-1.1, 0, 2.8], turn: 0.3 }, { id: "anne", cast: "ANNE_CHILD", at: [0.3, 0, 2.8], turn: -0.3, expr: "smug" }, { id: "tutor", cast: "TUTOR", at: [-2.6, 0, 2.3], turn: 0.5, expr: "flat" }],
    beats: [
      { line: 24, act: { tutor: "point", mary: "clasp", anne: "clasp" },  frame: { kind: "wide" }, label: "5 YEARS OLD" },
      { line: 24, atWord: "French", act: { mary: { do: "read", prop: "book" }, tutor: "nod" },  frame: { kind: "two", a: "mary", b: "tutor" }, expr: { mary: "worried" }, word: { text: "FRENCH", y: 150, size: 64, at: 0.05 } },
      { line: 24, atWord: "dancing", act: { mary: "dance", anne: "dance" },  frame: { kind: "two", a: "mary", b: "anne" }, expr: { mary: "happy", anne: "happy" }, word: { text: "DANCING", y: 150, size: 64, at: 0.05 } },
      { line: 24, atWord: "needlework", act: { anne: { do: "hold", prop: "hoop" } },  frame: { kind: "close", a: "anne", side: -0.2 }, expr: { anne: "smug" }, word: { text: "NEEDLEWORK", y: 150, size: 60, at: 0.05 } },
      { line: 24, atWord: "the", act: { mary: "lute", tutor: "clap" },  frame: { kind: "two", a: "mary", b: "tutor" }, expr: { mary: "grin" }, word: { text: "THE LUTE", y: 150, size: 64, at: 0.05 } },
      { line: 24, atWord: "curtsy", act: { mary: [{ do: "curtsy", dur: 0.8 }, { do: "sweat", at: 0.9 }], anne: { do: "curtsy", dur: 1.4 } },  frame: { kind: "two", a: "mary", b: "anne" }, expr: { mary: "worried", anne: "smug" }, word: { text: "CURTSYING", small: "WITHOUT WOBBLING", y: 150, size: 60, at: 0.05 } },
      { line: 26, act: { anne: "hips" },  frame: { kind: "close", a: "anne", side: -0.3 }, move: "punch" },
      { line: 27, frame: { kind: "close", a: "anne" }, expr: { anne: "smug" }, overlay: (t, cam, c) => listWords(["THINNER", "QUICKER", "JUDGING YOU"], t, c.dur, 120) },
      { line: 28, act: { anne: "point", mary: "lute_up" },  frame: { kind: "ots", a: "anne", over: "mary" } },
      { line: 29, act: { mary: "lute_up" },  frame: { kind: "close", a: "mary" }, expr: { mary: "grin" }, },
      { line: 30, act: { anne: "facepalm" },  frame: { kind: "close", a: "anne" }, expr: { anne: "flat" }, move: "punch" },
    ] },
  { id: "walkin", set: "hall_en", wide: { pos: [-0.5, 1.5, 7.0], look: [-0.5, 1.15, 2.8], fov: 42 },
    extras: [{ n: 6, area: [-5, 5, 0.8, 1.8], kind: "court", face: [0, 3], seed: 431 }],
    actors: [{ id: "mary", cast: "MARY_CHILD", at: [-3.4, 0, 3.1], expr: "smug" }, { id: "lord", cast: "COURTIER_A", at: [0.8, 0, 2.7], turn: -0.35, expr: "neutral" },
      { id: "wife", cast: "COURTIER_B", at: [1.9, 0, 2.85], turn: 0.45, expr: "flat", gaze: [0.1, -0.02], loop: "fan" }],
    beats: [
      { line: 25, frame: { kind: "wide" }, act: { mary: [{ do: "walk", to: [-0.6, 0, 3.1], walk: 1.7, at: 0.05 }, { do: "chin_up", at: 0.1 }, { do: "curtsy", at: 1.9 }] }, word: { text: "WALK", small: "INTO A ROOM", y: 140, size: 60 } },
      { line: 25, atWord: "notices", frame: { kind: "two", a: "lord", b: "mary" }, act: { lord: [{ do: "sparkle" }, { do: "bow", at: 0.6 }] }, expr: { lord: "love", mary: "smug" } },
      { line: 25, atWord: "wife", frame: { kind: "close", a: "wife", side: 0.25 }, act: { wife: [{ do: "yawn", at: 0.1 }] }, expr: { wife: "flat" }, word: { text: "HIS WIFE", small: "DOESN'T", y: 150, size: 54 } },
    ] },
  // ---------------------------------------------------------------- night whispers (27-29)
  { id: "night", set: "room", setProps: { window: "#2a3260", dark: true }, wide: { pos: [-1.15, 1.78, 3.35], look: [-2.42, 1.05, 0.95], fov: 38 }, actors: [],
    beats: [
      // wide from the foot of the bed, sliding left -> right
      { line: 31, frame: { kind: "cam", cam: { pos: [-1.6, 1.8, 3.4], look: [-2.8, 1.05, 0.95], fov: 38 }, cam1: { pos: [-1.0, 1.8, 3.4], look: [-2.15, 1.05, 0.95], fov: 38 } }, label: "NIGHT",
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "smile" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk" }]) },
      // "a heavy wool blanket": top-down, tilting down the bed over both bodies
      { line: 31, atWord: "blanket", frame: { kind: "cam", cam: { pos: [-2.3, 2.85, 3.55], look: [-2.3, 0.95, 1.45], fov: 44 }, cam1: { pos: [-2.3, 2.7, 3.25], look: [-2.3, 0.95, 1.2], fov: 44 } },
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "flat" }, { x: -1.85, hair: "#1A1218", eyes: "half", mouth: "flat" }]) },
      // "whispering about the husbands": side angle, right -> left
      { line: 31, atWord: "whispering", frame: { kind: "cam", cam: { pos: [-0.35, 1.6, 1.75], look: [-2.2, 1.1, 0.75], fov: 38 }, cam1: { pos: [-0.5, 1.6, 2.15], look: [-2.45, 1.1, 0.75], fov: 38 } },
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "smile", gaze: [0.1, 0] }, { x: -1.85, hair: "#1A1218", eyes: "sly", whisper: true, talk: Math.abs(Math.sin(t * 9)) * 0.5, bubble: "husbands", gaze: [-0.1, 0] }]) },
      // "Anne wants a duke": close on Anne, push in
      { line: 32, frame: { kind: "cam", cam: { pos: [-1.7, 1.62, 3.4], look: [-1.95, 1.22, 0.6], fov: 21 }, cam1: { pos: [-1.75, 1.6, 3.25], look: [-1.95, 1.22, 0.6], fov: 19 } },
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "flat", gaze: [0.1, 0] }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", bubble: "duke" }]) },
      // "You want someone who laughs at your jokes": close on Mary, tilt down
      { line: 32, atWord: "You", frame: { kind: "cam", cam: { pos: [-2.75, 1.75, 3.4], look: [-2.72, 1.3, 0.6], fov: 21 }, cam1: { pos: [-2.75, 1.62, 3.4], look: [-2.72, 1.18, 0.6], fov: 21 } },
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", mouth: "smile", eyes: "happy" as never, bubble: "laugh" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", gaze: [-0.1, 0] }]) },
      // "Then you'll marry a fool": two-shot from the other side, left -> right
      { line: 33, frame: { kind: "cam", cam: { pos: [-3.9, 1.6, 2.0], look: [-2.1, 1.1, 0.75], fov: 36 }, cam1: { pos: [-3.7, 1.6, 2.35], look: [-1.9, 1.1, 0.75], fov: 36 } },
        overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", brows: "angry", mouth: "frown", eyes: "open", gaze: [0.1, 0] }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", talk: Math.abs(Math.sin(t * 11)), gaze: [-0.1, 0] }]) },
    ] },
  // ---------------------------------------------------------------- Anne goes first (30-36)
  { id: "anneleaves", set: "room", wide: { pos: [0.2, 1.5, 6.4], look: [0.2, 1.1, 2.6], fov: 40 }, door: () => 0.95,
    actors: [{ id: "dad", cast: "THOMAS", at: [0.45, 0, 2.55], turn: -0.5 }, { id: "anne", cast: "ANNE_CHILD", at: [-1.55, 0, 3.0], turn: 0.4, expr: "happy", exit: { x0: 6.72, x1: 7.68, y1: 2.28, z: 0.08 } }, { id: "mary", cast: "MARY_CHILD", at: [-0.6, 0, 2.95], turn: 0.4 }],
    beats: [
      { line: 34, frame: { kind: "wide" }, label: "12 YEARS OLD" },
      { line: 35, act: { anne: "cheer" },  frame: { kind: "close", a: "anne", side: -0.3 }, expr: { anne: "grin" }, word: { text: "MARGARET OF AUSTRIA", small: "THE NETHERLANDS", y: 150, size: 46, at: 0.3 } },
      { line: 36, act: { mary: "slump" },  frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "sad" }, move: "static" },
      { line: 37, act: { dad: "point" },  frame: { kind: "cam", cam: { pos: [-0.5, 1.45, 5.2], look: [-0.55, 1.15, 2.7], fov: 40 } }, expr: { dad: "flat", anne: "smug" } },
      { line: 37, at: 0.55, frame: { kind: "close", a: "dad" } },
      { line: 38, act: { anne: [{ do: "walk", to: [6.6, 0, 2.8], walk: 2.4, at: 0.2 }, { do: "drag", at: 0.21 }, { do: "walk", to: [7.2, 0, 0.6], walk: 1.0, at: 2.62 }, { do: "drag", at: 2.63 }, { do: "walk", to: [7.2, 0, -1.1], walk: 0.9, at: 3.64 }, { do: "drag", at: 3.65 }], mary: "wave" },  frame: { kind: "cam", cam: { pos: [-0.7, 1.3, 4.9], look: [-1.0, 1.0, 2.6], fov: 40 } }, move: "static", expr: { mary: "sad", anne: "grin" } },
      { line: 38, at: 0.4, frame: { kind: "cam", cam: { pos: [2.2, 1.3, 5.0], look: [2.8, 1.0, 2.0], fov: 38 }, cam1: { pos: [5.0, 1.35, 4.6], look: [6.6, 1.05, 1.0], fov: 38 } } },
    ] },
  { id: "alone", set: "room", setProps: { window: "#2a3260", dark: true }, wide: { pos: [-1.35, 1.95, 3.55], look: [-2.45, 1.02, 1.0], fov: 40 }, actors: [],
    beats: [{ line: 39, frame: { kind: "cam", cam: { pos: [-2.6, 2.4, 2.4], look: [-2.5, 1.0, 1.0], fov: 38 }, cam1: { pos: [-2.6, 2.8, 3.45], look: [-2.4, 1.0, 1.2], fov: 44 } }, overlay: (t, cam) => bedScene(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "frown", brows: "sad", gaze: [0.1, 0.02], roll: 10 }]) }] },
  { id: "use", set: "room", wide: ROOM_WIDE, actors: [{ id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "smug" }],
    beats: [{ line: 40, frame: { kind: "close", a: "dad", side: -0.3 }, label: "13 YEARS OLD", move: "punch" }] },
];
