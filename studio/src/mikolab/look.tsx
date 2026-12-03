import React from "react";
import type { Rig } from "./lightrig";
import { hex3 } from "./lightrig";

/**
 * 2D half of the King's Mistress look (km_research/lighting.md R1, R2, R9, R11), used by engine.tsx where the cast is composited:
 *  - per-set grade (CSS filter string), violet vignette pulled toward the key light, violet shadow lift, a faint light leak;
 *  - characters take the scene light: one feColorMatrix per figure (scene tint + warm light-probe offset),
 *    plus a rim on the lit side of every main actor (glow outside the silhouette + bright edge eating into the ink line);
 *  - a perspective-correct two-layer contact shadow (+ a sun streak on day exteriors).
 * With no rig (black inserts, `dbg: nolight`) the engine keeps the old look exactly.
 */
type V3 = [number, number, number];
export const OLD_GRADE = "saturate(0.72) contrast(0.92) brightness(1.13)";
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const tintValues = (m: V3, add: V3 = [0, 0, 0]) => `${m[0]} 0 0 0 ${add[0].toFixed(4)} 0 ${m[1]} 0 0 ${add[1].toFixed(4)} 0 0 ${m[2]} 0 ${add[2].toFixed(4)} 0 0 0 1 0`;
export const mixHex = (a: string, b: string, u: number) => {
  const A = hex3(a), B = hex3(b), k = Math.min(1, Math.max(0, u));
  return "#" + [0, 1, 2].map((i) => Math.round(255 * (A[i] + (B[i] - A[i]) * k)).toString(16).padStart(2, "0")).join("");
};

/** cool skin albedo (warmth comes from the lights, not the paint); keyed on the engine's two shared skin objects */
export const COOL = { SKIN: ["#FCF6F2", "#E8DADC"] as [string, string], LADY: ["#FDF7F4", "#ECDEE2"] as [string, string] };   // neutral-warm: lilac faces read as dead
/** character tint, kept readable: half-way to neutral, then scaled so its brightness never drops under `floor`
 *  (faces stay >= ~80 % of the old look after the darker grade), no channel above 1 */
export const clampTint = (m: V3, floor = 0.95): V3 => {
  const h: V3 = [0.5 + m[0] * 0.5, 0.5 + m[1] * 0.5, 0.5 + m[2] * 0.5], L = 0.2126 * h[0] + 0.7152 * h[1] + 0.0722 * h[2], k = L < floor ? floor / L : 1;
  return [Math.min(1, h[0] * k), Math.min(1, h[1] * k), Math.min(1, h[2] * k)];
};

/** shared SVG defs of the 2D look (placed inside the frame's <defs>) */
export const LookDefs: React.FC<{ rig: Rig | null; vc: [number, number] }> = ({ rig, vc }) => {
  if (!rig) return <radialGradient id="eVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.66" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0a0408" stopOpacity="0.28" /></radialGradient>;
  const tint = clampTint(rig.tint);
  return (<>
    <radialGradient id="eCS"><stop offset="0" stopColor="#140a1e" stopOpacity={0.55} /><stop offset="0.6" stopColor="#140a1e" stopOpacity={0.22} /><stop offset="1" stopColor="#140a1e" stopOpacity={0} /></radialGradient>
    <filter id="eTintX" x="-12%" y="-8%" width="124%" height="116%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={tintValues(tint, rig.tintAdd)} /></filter>
    <filter id="eTintO" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={tintValues(tint)} /></filter>
    <radialGradient id="eVig" cx={vc[0]} cy={vc[1]} r="0.75"><stop offset="0.42" stopColor="#120a1e" stopOpacity="0" /><stop offset="1" stopColor="#120a1e" stopOpacity={rig.grade.vig} /></radialGradient>
  </>);
};

/** one main actor's light: scene tint + probe warmth on the figure, and a THIN crisp rim only on the side facing the light:
 *  the inner band of the silhouette whose neighbour toward the light is outside (w user units wide, ~1-2 px at 1080p),
 *  barely softened, never outside the outline, nothing on the shadow side. Screen-space offsets (group outside the scale). */
export const ActorLightFilter: React.FC<{ id: string; m: V3; add: V3; lx: number; ly: number; w: number; color: string; strength: number; region: [number, number, number, number] }> = ({ id, m, add, lx, ly, w, color, strength, region }) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={region[0]} y={region[1]} width={region[2]} height={region[3]} colorInterpolationFilters="sRGB">
    <feColorMatrix in="SourceGraphic" type="matrix" values={tintValues(m, add)} result="lit" />
    {strength > 0.02 && <>
      <feOffset in="SourceAlpha" dx={-lx * w} dy={-ly * w} result="sh" />
      <feComposite in="SourceAlpha" in2="sh" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation={0.3} result="edgeB" />
      <feComposite in="edgeB" in2="SourceAlpha" operator="in" result="edgeIn" />
      <feFlood floodColor={color} floodOpacity={strength} />
      <feComposite in2="edgeIn" operator="in" result="rim" />
    </>}
    <feMerge><feMergeNode in="lit" />{strength > 0.02 && <feMergeNode in="rim" />}</feMerge>
  </filter>
);

/** screen-space filter region for a figure standing at (x, y) with scale k, clipped to the frame (close-ups never allocate
 *  a buffer bigger than the picture) */
export const figureRegion = (x: number, y: number, k: number): [number, number, number, number] => {
  const x0 = Math.max(-20, x - 270 * k), x1 = Math.min(1300, x + 270 * k), y0 = Math.max(-20, y - 430 * k), y1 = Math.min(740, y + 90 * k);
  return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
};

/** contact shadow in figure units (feet at 640,553): penumbra + core foreshortened by the view elevation, optional sun streak */
export const ContactShadow: React.FC<{ ratio: number; sb: number; lift: number; shrink: number; sun?: { dx: number; dy: number; k: number } }> = ({ ratio, sb, lift, shrink, sun }) => {
  const L = Math.min(1, Math.max(0, lift));
  let streak: React.ReactNode = null;
  if (sun && Math.hypot(sun.dx, sun.dy) > 4) {
    const cx = 640 + sun.dx / 2, cy = 553 + sun.dy / 2, ang = (Math.atan2(sun.dy, sun.dx) * 180) / Math.PI;
    streak = <ellipse cx={cx} cy={cy} rx={Math.hypot(sun.dx, sun.dy) / 2 + 22 * sb} ry={Math.min(26, 20 * sb * Math.max(0.45, ratio * 2))} transform={`rotate(${ang.toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})`} fill="url(#eCS)" opacity={sun.k * L} />;
  }
  return (<g>
    {streak}
    <ellipse cx={640} cy={553} rx={80 * sb * shrink} ry={80 * sb * shrink * ratio} fill="url(#eCS)" opacity={0.55 * L} />
    <ellipse cx={640} cy={553} rx={40 * sb * shrink} ry={40 * sb * shrink * ratio} fill="url(#eCS)" opacity={0.7 * L} />
  </g>);
};

/** HTML layers above the frame's SVG (inside the graded fill): violet shadow lift + a faint warm leak from the key light */
export const LookOverlay: React.FC<{ rig: Rig | null; leakAt: [number, number] | null }> = ({ rig, leakAt }) => {
  if (!rig) return null;
  return (<>
    <div style={{ position: "absolute", inset: 0, background: "#2a2040", mixBlendMode: "lighten", opacity: rig.night ? 0.22 : 0.18, pointerEvents: "none" }} />
    {leakAt && rig.grade.leak > 0 && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen", opacity: rig.grade.leak,
      background: `radial-gradient(circle at ${(leakAt[0] * 100).toFixed(2)}% ${(leakAt[1] * 100).toFixed(2)}%, rgba(255,216,160,1) 0%, rgba(255,216,160,0.4) 14%, rgba(255,216,160,0) 35%)` }} />}
  </>);
};

/** vignette centre (objectBoundingBox units) pulled up to 9 % toward the key light's screen position, and the leak point.
 *  Decided once per shot from the opening camera. */
export const vignetteFor = (lp: { x: number; y: number; z: number } | null): { vc: [number, number]; leak: [number, number] | null } => {
  if (!lp || lp.z < 0.05) return { vc: [0.5, 0.5], leak: null };
  const dx = lp.x / 1280 - 0.5, dy = lp.y / 720 - 0.5, L = Math.hypot(dx, dy) || 1, m = Math.min(0.09, L * 0.25);
  const leak: [number, number] | null = lp.x > -300 && lp.x < 1580 && lp.y > -250 && lp.y < 900 ? [Math.min(1.05, Math.max(-0.05, lp.x / 1280)), Math.min(1.05, Math.max(-0.05, lp.y / 720))] : null;
  return { vc: [0.5 + (dx / L) * m, 0.5 + (dy / L) * m], leak };
};
/** continuous 0..1 weight: how much a light sits behind the subject (rim x1.4 when backlit, never a hard switch) */
export const backlit = (depthDiff: number) => ss(depthDiff / 0.8 + 0.5);
