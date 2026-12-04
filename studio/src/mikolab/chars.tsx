import React from "react";
import { MK } from "./kit";

/**
 * Miko character library. Everything is measured from the reference frames and expressed as a fraction of the
 * head radius r, so one set of numbers draws the character at any size:
 *   ink width 0.065r | eyes +-0.34r apart, rx 0.11r, ry 0.15r | lid line 0.13r above the eye, half-width 0.155r
 *   brows 0.33r above the eyes, half-length 0.18r, width 0.06r | mouth 0.39r below the eyes
 *   neck top 0.94r below the centre, width 0.27r | shoulders 1.1r below the centre, +-1.15r wide
 * `turn` rotates the head on the neck (yaw = 0.85*turn rad: 1 = 49 deg, 1.85 = profile) and `look` nods it (face centre
 * at look*r, + = down); everything on the face is a decal on the ball - see the 2.5D block below.
 */
const I = MK.ink;
let _uid = 0;

export type Brows = "flat" | "sad" | "raised" | "angry" | "none";
export type Eyes = "half" | "open" | "closed" | "happy" | "lash" | "none" | "wink" | "squeeze" | "shock" | "sly";
export type Mouth = "flat" | "o" | "smile" | "frown" | "grin" | "none" | "teeth" | "laugh" | "smirk" | "tongue" | "grit" | "talk";
export type HeadLight = {
  fill: [string, string];        // head colour on the lit side -> shadow side (scene-tinted)
  angle?: number;                // gradient direction in degrees (0 = left->right)
  streak?: { x: number; color: string; width?: number; opacity?: number }; // inner light band, x relative to r (-1..1)
};

export type HeadProps = {
  cx: number; cy: number; r: number;
  turn?: number; look?: number; tilt?: number;
  brows?: Brows; eyes?: Eyes; mouth?: Mouth; blush?: boolean;
  light: HeadLight;
  curl?: string | false;         // the little hair curl on top (colour) or false
  hair?: React.ReactNode;        // extra hair drawn over the head (for mom etc.), in head-local coords (0,0 = centre, r = 1)
  ink?: string;
  /** drawn on the face before the features (beard / stubble), unit space */
  under?: React.ReactNode;
  /** extra stuff in face space after the face (e.g. toothbrush), local coords in units of r */
  extra?: React.ReactNode;
  /** mouth offset (units of r) and size multiplier */
  mouthDy?: number; mouthScale?: number; mouthOpen?: number; eyeScale?: number;
  /** round = the lead's circle head; egg = Miko's female head (wide cheeks, softly pointed chin) */
  shape?: "round" | "egg" | "box";
  /** smooth eyelid closure 0..1 (blink) and pupil offset in units of r */
  lid?: number; gaze?: [number, number];
  /** screen direction TOWARD the key light (unit-ish); the soft warm-grey shade falls on the far side and under the chin */
  shade?: [number, number];
  /** draw ears on the side of the ball (they only show once the head turns; Miko's bald heads have none) */
  ears?: boolean;
};

/** turn a quadratic brow stroke "M a Q c b" into a filled wedge: heavy at the inner end, tapering to a point outside */
const browWedge = (d: string, bw: number) => {
  const n = d.replace(/[MQ]/g, " ").trim().split(/\s+/).map(Number);
  if (n.length < 6) return d;
  const [ax, ay, cx, cy, bx, by] = n, pts: [number, number][] = [], back: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by;
    const dx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx), dy = 2 * (1 - t) * (cy - ay) + 2 * t * (by - cy), L = Math.hypot(dx, dy) || 1;
    const w = bw * (0.12 + 1.15 * Math.pow(t, 0.8)) / 2;   // outer end (t=0) is the sharp tip, inner end (t=1) the heavy root
    pts.push([x - (dy / L) * w, y + (dx / L) * w]); back.push([x + (dy / L) * w, y - (dx / L) * w]);
  }
  return "M " + [...pts, ...back.reverse()].map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L ") + " Z";
};

/* ---------- 3/4 view: everything drawn on the head is wrapped around a ball ----------
 * A point at x (unit head space) sits at angle th = asin(x) on the sphere. Turning the head by phi moves it to
 * th + phi*cos(th): the centre of the face moves the most, the silhouette (th = +-90deg) stays put. So the near
 * side gets squeezed (near eye narrow, near hair lock thin) and the back of the head opens up (more hair shows). */
export const warpX = (x: number, phi: number, y = 0) => {
  if (!phi) return x;
  // the head turns about its vertical axis: at height y the ball's slice has radius rho, so the crown barely moves
  const rho = Math.sqrt(Math.max(0.03, 1.0816 - y * y));
  const q = Math.max(-1, Math.min(1, x / rho)), th = Math.asin(q), ex = x - rho * q;
  return rho * Math.sin(th + phi * Math.cos(th)) + ex;
};
export const warpS = (x: number, phi: number) => {
  if (!phi) return 1;
  const th = Math.asin(Math.max(-0.999, Math.min(0.999, x))), t2 = th + phi * Math.cos(th);
  return Math.max(0.3, Math.min(1, (Math.cos(t2) / Math.max(0.2, Math.cos(th))) * (1 - phi * Math.sin(th))));
};
const NUM = /[MLCQSTHVZAmlcqsthvza]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g;
export const warpPath = (d: string, phi: number) => {
  if (!phi) return d;
  const tk = d.match(NUM) ?? []; const out: string[] = []; let cmd = "M", buf: number[] = [], lastY = 0;
  const per: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, S: 4, T: 2, H: 1, V: 1, A: 7 };
  const flush = () => {
    const n = per[cmd];
    if (n === 2 || n === 4 || n === 6) { for (let i = 0; i + 1 < buf.length; i += 2) { buf[i] = warpX(buf[i], phi, buf[i + 1]); lastY = buf[i + 1]; } }
    else if (cmd === "A" && buf.length === 7) { buf[5] = warpX(buf[5], phi, buf[6]); lastY = buf[6]; }
    else if (cmd === "H") buf[0] = warpX(buf[0], phi, lastY);
    out.push(...buf.map((v) => +v.toFixed(3) + "")); buf = [];
  };
  for (const t of tk) {
    if (/^[A-Za-z]$/.test(t)) { out.push(t); cmd = t; buf = []; if (t === "Z" || t === "z") continue; continue; }
    buf.push(parseFloat(t));
    const n = /[A-Z]/.test(cmd) ? per[cmd] : 0;
    if (n && buf.length === n) { flush(); if (cmd === "M") cmd = "L"; }
    else if (!n) { out.push(t); buf = []; }
  }
    return out.join(" ");
};
/** recursively wrap an SVG element tree (unit head space) around the ball; components marked `warpable` are expanded */
export const warpNode = (node: React.ReactNode, phi: number): React.ReactNode => {
  if (!phi || node === null || node === undefined || typeof node === "boolean" || typeof node === "string" || typeof node === "number") return node;
  if (Array.isArray(node)) return node.map((n) => warpNode(n, phi));
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (typeof el.type === "function") {
    const fn = el.type as ((p: unknown) => React.ReactNode) & { warpable?: boolean };
    return fn.warpable ? warpNode(fn(el.props), phi) : <g transform={`translate(${warpX(0, phi)} 0)`}>{el}</g>;
  }
  if ((el.type as unknown) === React.Fragment) return <>{warpNode(el.props.children as React.ReactNode, phi)}</>;
  const p = el.props, np: Record<string, unknown> = {};
  if (typeof p.d === "string") np.d = warpPath(p.d, phi);
  if (typeof p.cx === "number") { const cx = p.cx as number, hw = typeof p.rx === "number" ? (p.rx as number) : typeof p.r === "number" ? (p.r as number) : 0; const cyy = typeof p.cy === "number" ? (p.cy as number) : 0, x1 = warpX(cx - hw, phi, cyy), x2 = warpX(cx + hw, phi, cyy); np.cx = (x1 + x2) / 2; if (typeof p.rx === "number") np.rx = Math.max(0.01, (x2 - x1) / 2); }
  if (typeof p.x === "number" && typeof p.width === "number") { const x0 = p.x as number, w = p.width as number, ry = typeof p.y === "number" ? (p.y as number) : 0, a = warpX(x0, phi, ry), b = warpX(x0 + w, phi, ry); np.x = Math.min(a, b); np.width = Math.abs(b - a); }
  if (typeof p.transform === "string") np.transform = (p.transform as string).replace(/rotate\(([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)\)/g, (_m, a, x, y) => `rotate(${a} ${warpX(parseFloat(x), phi, parseFloat(y))} ${y})`);
  const kids = p.children as React.ReactNode;
  return React.cloneElement(el, np, ...(kids === undefined ? [] : [warpNode(kids, phi)]).flat());
};

/* ---------- 2.5D ball head (measured on Miko, see km_research/face_perspective.md) ----------
 * The head outline is a fixed ball (radius 1 in unit head space). Everything drawn ON the head (eyes, brows, mouth,
 * blush, hairline, beard, cap edges) is a decal on that ball: a front-view point (x, y) sits at z = sqrt(1 - x^2 - y^2)
 * and is rotated rigidly, first by the nod (pitch about the head's own left-right axis), then by the turn (yaw about
 * the neck). turn -> yaw = 0.85 * turn rad (turn 1 = 49 deg, 1.85 = profile); look -> pitch = asin(look) so the face
 * centre still lands at look * r like before. Small features are mapped with the local Jacobian of that rotation
 * (foreshortening + shear), anything whose anchor goes behind the ball (Z < 0.04) is culled, and the rest is clipped by
 * the outline so the far eye/brow/blush becomes a sliver under the rim exactly like Miko's. Points ON the silhouette
 * (hair volume, cap crowns, veils: radius >= 1) never move - the hair shell keeps the ball outline and the back hair
 * fills the trailing side, while the hairline / fringe / parting ride with the face. */
export type BallPose = { flat: boolean; yaw: number; pitch: number; cP: number; sP: number; cT: number; sT: number };
export const ballOf = (turn = 0, look = 0): BallPose => {
  const yaw = Math.max(-3.1, Math.min(3.1, turn * 0.85)), pitch = Math.asin(Math.max(-0.9, Math.min(0.9, look)));
  return { flat: !yaw && !pitch, yaw, pitch, cP: Math.cos(yaw), sP: Math.sin(yaw), cT: Math.cos(pitch), sT: Math.sin(pitch) };
};
/** rotate a point of the unit ball: nod first (head frame), then turn */
export const ballRot = (B: BallPose, x: number, y: number, z: number): [number, number, number] => {
  const y1 = y * B.cT + z * B.sT, z1 = -y * B.sT + z * B.cT;
  return [x * B.cP + z1 * B.sP, y1, -x * B.sP + z1 * B.cP];
};
const sstep = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export type WrapMode = "ball" | "ring" | "disc" | "pin";
/** map a unit-space point drawn on (or around) the head. ball: decal on the sphere, silhouette points pinned;
 *  ring(R): point on a vertical band of radius R around the head (crowns, mitres); pin: never moves */
export const ballPt = (B: BallPose, x: number, y: number, mode: WrapMode = "ball", R = 1): [number, number] => {
  if (B.flat || mode === "pin" || mode === "disc") return [x, y];
  let w: number, xs = x, ys = y, z: number;
  if (mode === "ring") { w = sstep(0.9 * R, 1.0 * R, Math.abs(x)); z = Math.sqrt(Math.max(0, R * R - x * x)); }
  else {
    const rho = Math.hypot(x, y); w = sstep(0.96, 1.01, rho);
    if (w >= 1) return [x, y];
    if (rho > 0.999) { xs = (x * 0.999) / rho; ys = (y * 0.999) / rho; }
    z = Math.sqrt(Math.max(0, 1 - xs * xs - ys * ys));
  }
  if (w >= 1) return [x, y];
  let [X, Y, Z] = ballRot(B, xs, ys, z);
  if (Z < 0) {   // went round the back: it can only be seen at the silhouette
    if (mode === "ring") X = Math.sign(X) * Math.min(R, Math.hypot(X, Z));
    else { const L = Math.hypot(X, Y) || 1; X /= L; Y /= L; }
  }
  return [X + (x - X) * w, Y + (y - Y) * w];
};
/** local x / y scale of the map at a point (for circles / ellipses) */
const ballScale = (B: BallPose, x: number, y: number, mode: WrapMode, R: number): [number, number] => {
  const h = 0.02, a = ballPt(B, x - h, y, mode, R), b = ballPt(B, x + h, y, mode, R), c = ballPt(B, x, y - h, mode, R), d = ballPt(B, x, y + h, mode, R);
  const k = (v: number) => Math.max(0.05, Math.min(1.5, v));
  return [k(Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * h)), k(Math.hypot(d[0] - c[0], d[1] - c[1]) / (2 * h))];
};
/** map every absolute coordinate pair of an SVG path (M L C Q S T H V A Z; relative commands pass through) */
export const mapPath = (d: string, fn: (x: number, y: number) => [number, number]) => {
  const tk = d.match(NUM) ?? []; const out: string[] = []; let cmd = "M", buf: number[] = [], lx = 0, ly = 0;
  const per: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, S: 4, T: 2, H: 1, V: 1, A: 7 };
  const f = (v: number) => +v.toFixed(3) + "";
  for (const t of tk) {
    if (/^[A-Za-z]$/.test(t)) { cmd = t; buf = []; if (t !== "H" && t !== "V") out.push(t); continue; }
    const n = /[A-Z]/.test(cmd) ? per[cmd] : 0;
    if (!n) { out.push(t); continue; }
    buf.push(parseFloat(t));
    if (buf.length < n) continue;
    if (cmd === "H" || cmd === "V") { const x = cmd === "H" ? buf[0] : lx, y = cmd === "V" ? buf[0] : ly, p = fn(x, y); out.push("L", f(p[0]), f(p[1])); lx = x; ly = y; }
    else if (cmd === "A") { const p = fn(buf[5], buf[6]); out.push(...buf.slice(0, 5).map(f), f(p[0]), f(p[1])); lx = buf[5]; ly = buf[6]; }
    else { for (let i = 0; i + 1 < buf.length; i += 2) { const p = fn(buf[i], buf[i + 1]); out.push(f(p[0]), f(p[1])); } lx = buf[n - 2]; ly = buf[n - 1]; }
    buf = []; if (cmd === "M") cmd = "L";
  }
  return out.join(" ");
};
/** wrap an element tree drawn in unit head space around the ball. Elements may set data-wrap="ball|ring|disc|pin"
 *  (inherited by children) and data-ring={R}. Components marked `warpable` are expanded. */
export const ballNode = (node: React.ReactNode, B: BallPose, mode: WrapMode = "ball", R = 1): React.ReactNode => {
  if (B.flat || node === null || node === undefined || typeof node === "boolean" || typeof node === "string" || typeof node === "number") return node;
  if (Array.isArray(node)) return node.map((n) => ballNode(n, B, mode, R));
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<Record<string, unknown>>;
  if (typeof el.type === "function") {
    const fn = el.type as ((p: unknown) => React.ReactNode) & { warpable?: boolean };
    if (fn.warpable) return ballNode(fn(el.props), B, mode, R);
    const c = ballRot(B, 0, 0, 1); return <g transform={`translate(${c[0]} ${c[1]})`}>{el}</g>;
  }
  if ((el.type as unknown) === React.Fragment) return <>{ballNode(el.props.children as React.ReactNode, B, mode, R)}</>;
  const p = el.props, np: Record<string, unknown> = {};
  const m = (typeof p["data-wrap"] === "string" ? p["data-wrap"] : mode) as WrapMode, rr = typeof p["data-ring"] === "number" ? (p["data-ring"] as number) : R;
  const P = (x: number, y: number) => ballPt(B, x, y, m, rr);
  if (typeof p.d === "string") np.d = mapPath(p.d, P);
  if (typeof p.cx === "number") {
    const cx = p.cx as number, cy = typeof p.cy === "number" ? (p.cy as number) : 0;
    if (m === "disc") {   // a flat brim around the head: stays put on a turn, opens / closes on a nod
      np.cy = cy * B.cT;
      if (typeof p.ry === "number" && typeof p.rx === "number") np.ry = Math.max(0.03, Math.abs((p.ry as number) * B.cT + (p.rx as number) * B.sT));
    } else {
      const q = P(cx, cy), s = ballScale(B, cx, cy, m, rr);
      np.cx = q[0]; if (typeof p.cy === "number") np.cy = q[1];
      if (typeof p.rx === "number") np.rx = (p.rx as number) * s[0];
      if (typeof p.ry === "number") np.ry = (p.ry as number) * s[1];
      if (typeof p.r === "number") np.r = (p.r as number) * Math.sqrt(s[0] * s[1]);
    }
  }
  if (typeof p.x === "number" && typeof p.width === "number") {
    const x0 = p.x as number, y0 = typeof p.y === "number" ? (p.y as number) : 0, w = p.width as number, h = typeof p.height === "number" ? (p.height as number) : 0;
    const a = P(x0, y0), b = P(x0 + w, y0 + h); np.x = Math.min(a[0], b[0]); np.width = Math.abs(b[0] - a[0]);
    if (typeof p.y === "number") { np.y = Math.min(a[1], b[1]); np.height = Math.abs(b[1] - a[1]); }
  }
  if (typeof p.transform === "string") np.transform = (p.transform as string).replace(/rotate\(([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)\)/g, (_m, a, x, y) => {
    const q = m === "disc" ? [parseFloat(x), parseFloat(y) * B.cT] : P(parseFloat(x), parseFloat(y)); return `rotate(${a} ${q[0]} ${q[1]})`; });
  const kids = p.children as React.ReactNode;
  return React.cloneElement(el, np, ...(kids === undefined ? [] : [ballNode(kids, B, m, rr)]).flat());
};
/** affine map of a small feature anchored at unit point (ux, uy): the local Jacobian of the ball rotation.
 *  Returns null when the anchor has gone round the back (cull), or the SVG matrix (pixel space, head radius r). */
export const featureMatrix = (B: BallPose, ux: number, uy: number, r: number): { t: string; Z: number; X: number; Y: number } | null => {
  const z = Math.sqrt(Math.max(0.04, 1 - ux * ux - uy * uy));
  const [X, Y, Z] = ballRot(B, ux, uy, z);
  if (Z < 0.04) return null;
  const dzx = -ux / z, dzy = -uy / z;
  const dz1x = B.cT * dzx, dz1y = -B.sT + B.cT * dzy;
  const a = Math.max(0.04, B.cP + B.sP * dz1x), c = B.sP * dz1y;     // dX/dx, dX/dy
  const b = B.sT * dzx, d = Math.max(0.04, B.cT + B.sT * dzy);       // dY/dx, dY/dy
  const e = X * r - (a * ux + c * uy) * r, f = Y * r - (b * ux + d * uy) * r;
  return { t: `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${e.toFixed(3)} ${f.toFixed(3)})`, Z, X, Y };
};

export const MikoHead: React.FC<HeadProps> = ({ cx, cy, r, turn = 0, look = 0, tilt = 0, brows = "flat", eyes = "half", mouth = "flat", blush, light, curl = "#8b8ea8", hair, ink = I, extra, mouthDy = 0, mouthScale = 1, mouthOpen = 0, eyeScale = 1, shape = "round", under, lid = 0, gaze = [0, 0], shade = [-0.55, -0.75], ears = false }) => {
  const id = React.useMemo(() => `mh${_uid++}`, []);
  const lw = 0.07 * r;
  const B = ballOf(turn, look), flat = B.flat;
  const ex = 0.34 * r, ey = -0.01 * r;          // eye centres, front view (the ball rotation moves them)
  const erx = 0.115 * r * eyeScale, ery = 0.16 * r * eyeScale;
  const browY = ey - 0.33 * r, bh = 0.18 * r, bw = 0.068 * r;
  const mouthY = ey + (0.39 + mouthDy) * r;
  const a = ((light.angle ?? 0) * Math.PI) / 180;
  // egg / box heads: the chin and jaw belong to the face, so their lower outline leans toward where the face turned
  const jawK = shape === "egg" ? 0.2 : 0.1, jawShift = flat ? 0 : B.sP * B.cT * jawK;
  const jaw = (d: string) => (jawShift ? mapPath(d, (x, y) => [x + jawShift * r * sstep(0.25, 1.05, y / r), y]) : d);
  const boxD = jaw(`M ${-0.98 * r} ${-0.2 * r} C ${-1.0 * r} ${-0.95 * r} ${-0.6 * r} ${-1.08 * r} 0 ${-1.08 * r} C ${0.6 * r} ${-1.08 * r} ${1.0 * r} ${-0.95 * r} ${0.98 * r} ${-0.2 * r} L ${0.95 * r} ${0.55 * r} C ${0.92 * r} ${0.98 * r} ${0.6 * r} ${1.08 * r} 0 ${1.08 * r} C ${-0.6 * r} ${1.08 * r} ${-0.92 * r} ${0.98 * r} ${-0.95 * r} ${0.55 * r} Z`);
  const eggD = jaw(`M ${-1.0 * r} ${-0.1 * r} C ${-1.0 * r} ${0.35 * r} ${-0.55 * r} ${0.95 * r} ${-0.05 * r} ${1.0 * r} C ${0.55 * r} ${1.0 * r} ${1.02 * r} ${0.5 * r} ${1.0 * r} ${-0.1 * r} A ${r} ${r} 0 0 0 ${-1.0 * r} ${-0.1 * r} Z`);
  const browPath = (side: -1 | 1) => {
    const bc = side * ex, x0 = bc - bh, x1 = bc + bh;
    const inner = side < 0 ? x1 : x0, outer = side < 0 ? x0 : x1;
    switch (brows) {
      case "sad": return `M ${outer} ${browY + 0.12 * r} Q ${outer + (inner - outer) * 0.78} ${browY - 0.09 * r} ${inner} ${browY - 0.07 * r}`;
      case "raised": return `M ${outer} ${browY - 0.02 * r} Q ${(x0 + x1) / 2} ${browY - 0.1 * r} ${inner} ${browY - 0.04 * r}`;
      case "angry": return `M ${outer} ${browY - 0.05 * r} Q ${(x0 + x1) / 2} ${browY} ${inner} ${browY + 0.07 * r}`;
      default: return `M ${x0} ${browY} Q ${(x0 + x1) / 2} ${browY - 0.025 * r} ${x1} ${browY}`;
    }
  };
  const gzx = Math.max(-0.16, Math.min(0.16, gaze[0])), gzy = Math.max(-0.16, Math.min(0.16, gaze[1]));
  const eye = (side: -1 | 1) => {
    const x = side * ex;
    if (eyes === "none") return null;
    // Rick Clips expression set: wink (right eye shut arc), squeeze (>< shut tight), shock (tiny pupils in white eyes), sly (narrow lids)
    if (eyes === "wink" && side === 1) return <path key={side} d={`M ${x - erx} ${ey + 0.01 * r} Q ${x} ${ey - 0.07 * r} ${x + erx} ${ey + 0.01 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.8} strokeLinecap="round" />;
    if (eyes === "squeeze") return <path key={side} d={`M ${x - side * erx} ${ey - 0.06 * r} L ${x + side * erx * 0.6} ${ey} L ${x - side * erx} ${ey + 0.06 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.75} strokeLinecap="round" strokeLinejoin="round" />;
    if (eyes === "shock") return (<g key={side}><ellipse cx={x} cy={ey} rx={erx * 1.25} ry={ery * 1.2} fill="#FFFFFF" stroke={ink} strokeWidth={lw * 0.6} /><circle cx={x} cy={ey} r={0.03 * r} fill={ink} /></g>);
    const k = 1 - Math.min(1, Math.max(0, lid)), gx = gzx * r, gy = gzy * r;
    if (k < 0.14 && (eyes === "open" || eyes === "half" || eyes === "lash" || eyes === "sly")) return <path key={side} d={`M ${x - erx} ${ey + 0.03 * r} Q ${x} ${ey + 0.08 * r} ${x + erx} ${ey + 0.03 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.75} strokeLinecap="round" />;
    if (eyes === "sly") return (<g key={side}><ellipse cx={x + gx} cy={ey + 0.03 * r + gy * 0.5} rx={erx} ry={ery * 0.55 * k} fill={ink} /><path d={`M ${x - 0.16 * r} ${ey - 0.02 * r} L ${x + 0.16 * r} ${ey - 0.02 * r}`} stroke={ink} strokeWidth={lw * 0.9} strokeLinecap="round" /></g>);
    if (eyes === "closed") return <path key={side} d={`M ${x - erx} ${ey} Q ${x} ${ey + 0.06 * r} ${x + erx} ${ey}`} fill="none" stroke={ink} strokeWidth={lw * 0.75} strokeLinecap="round" />;
    if (eyes === "happy") return <path key={side} d={`M ${x - erx} ${ey + 0.03 * r} Q ${x} ${ey - 0.08 * r} ${x + erx} ${ey + 0.03 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.8} strokeLinecap="round" />;
    return (
      <g key={side}>
        <ellipse cx={x + gx} cy={ey + gy + ery * (1 - k) * 0.55} rx={erx} ry={ery * k} fill={ink} />
        {k > 0.55 && <circle cx={x + gx + 0.03 * r} cy={ey + gy - 0.055 * r * k} r={0.04 * r * eyeScale} fill="#FFFFFF" />}
        {eyes === "half" && <path d={`M ${x - 0.155 * r} ${ey - 0.13 * r + (1 - k) * 0.2 * r} L ${x + 0.155 * r} ${ey - 0.13 * r + (1 - k) * 0.2 * r}`} stroke={ink} strokeWidth={lw * 0.85} strokeLinecap="round" />}
        {eyes === "lash" && <path d={`M ${x - erx * 0.9} ${ey - ery * 0.6} l ${-0.05 * r} ${-0.05 * r} M ${x + erx * 0.2} ${ey - ery * 0.95} l ${0.01 * r} ${-0.07 * r} M ${x + erx * 0.9} ${ey - ery * 0.6} l ${0.05 * r} ${-0.05 * r}`} stroke={ink} strokeWidth={lw * 0.35} strokeLinecap="round" />}
      </g>
    );
  };
  const mouthEl = (() => {
    const x = 0.03 * r;
    switch (mouth) {
      case "o": return <ellipse cx={x} cy={mouthY - 0.02 * r} rx={0.1 * r} ry={0.115 * r} fill="#3C0B24" stroke={ink} strokeWidth={lw * 0.5} />;
      case "talk": { // speech: the opening follows the voice (0..1): closed line -> small oval -> wide open with tongue
        const o = Math.max(0, Math.min(1, mouthOpen)), w = (0.1 + 0.07 * o) * r, h = (0.025 + 0.17 * o) * r;
        if (o < 0.12) return <path d={`M ${x - 0.11 * r} ${mouthY} Q ${x} ${mouthY + 0.03 * r} ${x + 0.11 * r} ${mouthY}`} fill="none" stroke={ink} strokeWidth={lw * 0.6} strokeLinecap="round" />;
        return (<g><path d={`M ${x - w} ${mouthY - 0.02 * r} Q ${x} ${mouthY - 0.02 * r - h * 0.25} ${x + w} ${mouthY - 0.02 * r} Q ${x + w * 0.9} ${mouthY - 0.02 * r + h} ${x} ${mouthY - 0.02 * r + h} Q ${x - w * 0.9} ${mouthY - 0.02 * r + h} ${x - w} ${mouthY - 0.02 * r} Z`} fill="#3C0B24" stroke={ink} strokeWidth={lw * 0.5} strokeLinejoin="round" />
          {o > 0.4 && <ellipse cx={x} cy={mouthY - 0.02 * r + h * 0.75} rx={w * 0.5} ry={h * 0.22} fill="#E86A7A" />}</g>); }
      case "smile": return <path d={`M ${x - 0.12 * r} ${mouthY - 0.03 * r} Q ${x} ${mouthY + 0.08 * r} ${x + 0.12 * r} ${mouthY - 0.03 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.6} strokeLinecap="round" />;
      case "grin": return <path d={`M ${x - 0.14 * r} ${mouthY - 0.04 * r} Q ${x} ${mouthY + 0.16 * r} ${x + 0.14 * r} ${mouthY - 0.04 * r} Z`} fill="#3C0B24" stroke={ink} strokeWidth={lw * 0.55} strokeLinejoin="round" />;
      case "frown": return <path d={`M ${x - 0.1 * r} ${mouthY + 0.03 * r} Q ${x} ${mouthY - 0.05 * r} ${x + 0.1 * r} ${mouthY + 0.03 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.6} strokeLinecap="round" />;
      case "none": return null;
      case "teeth": return (<g><path d={`M ${x - 0.22 * r} ${mouthY - 0.06 * r} Q ${x} ${mouthY + 0.02 * r} ${x + 0.22 * r} ${mouthY - 0.06 * r} Q ${x + 0.2 * r} ${mouthY + 0.16 * r} ${x} ${mouthY + 0.17 * r} Q ${x - 0.2 * r} ${mouthY + 0.16 * r} ${x - 0.22 * r} ${mouthY - 0.06 * r} Z`} fill="#FFFFFF" stroke={ink} strokeWidth={lw * 0.55} strokeLinejoin="round" />{[-0.12, -0.04, 0.04, 0.12].map((dx) => <path key={dx} d={`M ${x + dx * r} ${mouthY - 0.03 * r} L ${x + dx * r} ${mouthY + 0.14 * r}`} stroke={ink} strokeWidth={lw * 0.25} />)}<path d={`M ${x - 0.2 * r} ${mouthY + 0.06 * r} Q ${x} ${mouthY + 0.1 * r} ${x + 0.2 * r} ${mouthY + 0.06 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.25} /></g>);
      case "laugh": return (<g><path d={`M ${x - 0.2 * r} ${mouthY - 0.05 * r} Q ${x} ${mouthY - 0.02 * r} ${x + 0.2 * r} ${mouthY - 0.05 * r} Q ${x + 0.16 * r} ${mouthY + 0.24 * r} ${x} ${mouthY + 0.25 * r} Q ${x - 0.16 * r} ${mouthY + 0.24 * r} ${x - 0.2 * r} ${mouthY - 0.05 * r} Z`} fill="#3C0B24" stroke={ink} strokeWidth={lw * 0.55} strokeLinejoin="round" /><ellipse cx={x} cy={mouthY + 0.17 * r} rx={0.09 * r} ry={0.05 * r} fill="#E86A7A" /></g>);
      case "smirk": return <path d={`M ${x - 0.1 * r} ${mouthY + 0.01 * r} Q ${x + 0.06 * r} ${mouthY + 0.04 * r} ${x + 0.15 * r} ${mouthY - 0.05 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.6} strokeLinecap="round" />;
      case "tongue": return (<g><path d={`M ${x - 0.12 * r} ${mouthY - 0.02 * r} Q ${x} ${mouthY + 0.07 * r} ${x + 0.12 * r} ${mouthY - 0.02 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.6} strokeLinecap="round" /><path d={`M ${x - 0.02 * r} ${mouthY + 0.03 * r} Q ${x + 0.02 * r} ${mouthY + 0.2 * r} ${x + 0.09 * r} ${mouthY + 0.03 * r} Z`} fill="#E86A7A" stroke={ink} strokeWidth={lw * 0.4} /></g>);
      case "grit": return (<g><rect x={x - 0.17 * r} y={mouthY - 0.06 * r} width={0.34 * r} height={0.12 * r} rx={0.04 * r} fill="#FFFFFF" stroke={ink} strokeWidth={lw * 0.5} />{[-0.085, 0, 0.085].map((dx) => <path key={dx} d={`M ${x + dx * r} ${mouthY - 0.06 * r} L ${x + dx * r} ${mouthY + 0.06 * r}`} stroke={ink} strokeWidth={lw * 0.25} />)}<path d={`M ${x - 0.17 * r} ${mouthY} L ${x + 0.17 * r} ${mouthY}`} stroke={ink} strokeWidth={lw * 0.25} /></g>);
      default: return <path d={`M ${x - 0.13 * r} ${mouthY} L ${x + 0.13 * r} ${mouthY}`} stroke={ink} strokeWidth={lw * 0.65} strokeLinecap="round" />;
    }
  })();
  // feature placement on the ball (null = gone round the back)
  const FM = (ux: number, uy: number) => (flat ? { t: undefined as string | undefined, Z: 1, X: ux, Y: uy } : featureMatrix(B, ux, uy, r));
  const mouthM = FM(0.03, (mouthY) / r);
  const faceC = flat ? [0, 0, 1] : ballRot(B, 0, 0, 1);
  const outlineD = shape === "egg" ? eggD : boxD;
  // near-side ear (optional; Miko's bald heads have none): sits on the side of the ball, slides in from the rim as the head turns
  const earEl = (() => {
    if (!ears || flat) return null;
    return ([-1, 1] as const).map((sd) => {
      const [X, Y, Z] = ballRot(B, sd, 0.12, 0);
      if (Z < 0.15) return null;
      const k = sstep(0.15, 0.35, Z), w = 0.09 * Math.min(1, Z * 1.25) * k, lit = X * shade[0] > 0;
      const ex0 = X * 0.94 * r, ey0 = Y * r, er = 0.15 * r;
      return (<g key={"ear" + sd} opacity={k}>
        <ellipse cx={ex0} cy={ey0} rx={w * r} ry={er} fill={lit ? light.fill[0] : light.fill[1]} stroke={ink} strokeWidth={lw * 0.55} />
        <path d={`M ${ex0 + sd * 0.25 * w * r} ${ey0 - er * 0.55} Q ${ex0 - sd * 0.45 * w * r} ${ey0} ${ex0 + sd * 0.2 * w * r} ${ey0 + er * 0.5}`} fill="none" stroke={ink} strokeWidth={lw * 0.35} strokeLinecap="round" opacity={0.6} />
      </g>);
    });
  })();
  // looking up: a soft jaw line + under-chin shade appear below the mouth (the chin rotates up, the throat side shows)
  const upK = flat ? 0 : sstep(0.1, 0.45, -look);
  const jawEl = upK > 0.01 ? (() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 12; i++) { const x = -0.62 + (1.24 * i) / 12, y = 0.76 - 0.12 * Math.pow(Math.abs(x) / 0.62, 2); pts.push(ballPt(B, x, y)); }
    const d = "M " + pts.map((q) => `${(q[0] * r).toFixed(2)} ${(q[1] * r).toFixed(2)}`).join(" L ");
    return (<g>
      <path d={`${d} L ${(pts[12][0] * r).toFixed(2)} ${1.1 * r} L ${(pts[0][0] * r).toFixed(2)} ${1.1 * r} Z`} fill="#A8938A" opacity={0.2 * upK} />
      <path d={d} fill="none" stroke="#8E7A74" strokeWidth={lw * 0.5} strokeLinecap="round" opacity={0.5 * upK} />
    </g>);
  })() : null;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${tilt})`}>
      <defs>
        <linearGradient id={`${id}f`} x1={0.5 - Math.cos(a) / 2} y1={0.5 - Math.sin(a) / 2} x2={0.5 + Math.cos(a) / 2} y2={0.5 + Math.sin(a) / 2}>
          <stop offset="0" stopColor={light.fill[0]} /><stop offset="1" stopColor={light.fill[1]} />
        </linearGradient>
        <clipPath id={`${id}c`}>{shape === "egg" ? <path d={eggD} /> : shape === "box" ? <path d={boxD} /> : <circle cx={0} cy={0} r={r - lw / 2} />}</clipPath>
        {!flat && <clipPath id={`${id}k`}>{shape !== "round" ? <path d={outlineD} /> : <circle cx={0} cy={0} r={r - lw * 0.375} />}</clipPath>}
        <filter id={`${id}b`}><feGaussianBlur stdDeviation={0.012 * r} /></filter>
        <radialGradient id={`${id}s`} cx={0.5 + shade[0] * 0.16} cy={0.5 + shade[1] * 0.16 - 0.05} r={0.62}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} /><stop offset="0.58" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="0.86" stopColor="#B9A79F" stopOpacity={0.32} /><stop offset="1" stopColor="#A8938A" stopOpacity={0.5} />
        </radialGradient>
        <linearGradient id={`${id}chin`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.6" stopColor="#A8938A" stopOpacity={0} /><stop offset="1" stopColor="#A8938A" stopOpacity={0.38} /></linearGradient>
      </defs>
      {/* brush line: ink copy offset to the bottom-right makes the outline thick there, thin top-left */}
      {(() => { const o = 0.045 * r; return shape !== "round" ? <path d={outlineD} transform={`translate(${o} ${o * 1.1})`} fill={ink} stroke={ink} strokeWidth={lw * 0.8} strokeLinejoin="round" /> : <circle cx={o} cy={o * 1.1} r={r + lw * 0.4} fill={ink} />; })()}
      {shape !== "round" ? <path d={outlineD} fill={`url(#${id}f)`} stroke={ink} strokeWidth={lw * 0.75} strokeLinejoin="round" /> : <circle cx={0} cy={0} r={r} fill={`url(#${id}f)`} stroke={ink} strokeWidth={lw * 0.75} />}
      {/* ball shading: white core, soft warm-grey falloff toward the rim away from the light, darker under the chin.
          It belongs to the light, not to the face, so it never moves when the head turns or nods. */}
      <g clipPath={`url(#${id}c)`}><rect x={-1.1 * r} y={-1.1 * r} width={2.2 * r} height={2.2 * r} fill={`url(#${id}s)`} /><rect x={-1.1 * r} y={-1.1 * r} width={2.2 * r} height={2.2 * r} fill={`url(#${id}chin)`} /></g>
      {light.streak && (
        <g clipPath={`url(#${id}c)`}>
          <rect x={light.streak.x * r - ((light.streak.width ?? 0.19) * r) / 2} y={-r} width={(light.streak.width ?? 0.19) * r} height={2 * r} fill={light.streak.color} opacity={light.streak.opacity ?? 0.85} filter={`url(#${id}b)`} />
        </g>
      )}
      {(jawEl || earEl) && <g clipPath={`url(#${id}k)`}>{jawEl}{earEl}</g>}
      {under && <g clipPath={`url(#${id}c)`}><g transform={`scale(${r})`}>{ballNode(under, B)}</g></g>}
      {hair && <g transform={`scale(${r})`}>{ballNode(hair, B)}</g>}
      {curl && <path transform={`translate(${0.02 * r} ${-r}) scale(0.92) translate(0 ${r})`} d={`M 0 ${-r} C ${-0.09 * r} ${-1.07 * r} ${-0.13 * r} ${-1.14 * r} ${-0.08 * r} ${-1.22 * r} C ${-0.03 * r} ${-1.32 * r} ${0.16 * r} ${-1.3 * r} ${0.18 * r} ${-1.19 * r} C ${0.19 * r} ${-1.11 * r} ${0.06 * r} ${-1.08 * r} ${0.02 * r} ${-1.15 * r} C 0 ${-1.2 * r} ${0.07 * r} ${-1.24 * r} ${0.11 * r} ${-1.2 * r}`} fill="none" stroke={curl} strokeWidth={0.05 * r + 1.5} strokeLinecap="round" />}
      <g clipPath={flat ? undefined : `url(#${id}k)`}>
        {brows !== "none" && [-1, 1].map((sd) => { const m = FM(sd * 0.34, browY / r); return m && <path key={"b" + sd} transform={m.t} d={browWedge(browPath(sd as -1 | 1), bw)} fill={ink} />; })}
        {([-1, 1] as const).map((sd) => { if (flat) return <g key={"e" + sd} transform={`translate(${sd * ex} 0) scale(1 1) translate(${-(sd * ex)} 0)`}>{eye(sd)}</g>; const m = FM(sd * 0.34, ey / r); return m && <g key={"e" + sd} transform={m.t}>{eye(sd)}</g>; })}
        {blush && [-1, 1].map((sd) => { const m = FM(sd * 0.36, (ey + 0.175 * r) / r); return m && <ellipse key={"c" + sd} transform={m.t} cx={sd * 0.36 * r} cy={ey + 0.175 * r} rx={0.11 * r} ry={0.045 * r} fill="#F4A0B4" opacity={0.7} />; })}
        {mouthM && <g transform={mouthM.t}>
          {under && mouth !== "none" && mouth !== "flat" && <ellipse cx={0.03 * r} cy={mouthY} rx={0.2 * r * Math.min(1.4, mouthScale)} ry={0.13 * r * Math.min(1.4, mouthScale)} fill={light.fill[0]} />}
          <g transform={`translate(0 ${mouthY}) scale(${mouthScale} ${mouthScale}) translate(0 ${-mouthY})`}>{mouthEl}</g>
        </g>}
      </g>
      {extra && <g transform={`translate(${faceC[0] * r} ${faceC[1] * r}) scale(${r})`}>{extra}</g>}
    </g>
  );
};

/** Hoodie torso (the Miko lead): shoulders, hood collar, neck stub, drawstrings, optional backpack straps.
 *  Same r as the head it hangs under; `turn` shifts the collar like the face. */
export const HoodieBody: React.FC<{
  cx: number; cy: number; r: number; turn?: number; color: [string, string]; collar?: string; neck?: string;
  straps?: string | false; strings?: string; bottom?: number; ink?: string;
}> = ({ cx, cy, r, turn = 0, color, collar, neck = "#C8C8DA", straps = false, strings = "#A7AAD0", bottom = 720, ink = I }) => {
  const id = React.useMemo(() => `hb${_uid++}`, []);
  const lw = 0.065 * r * 0.95;
  const t = turn * r * 0.5;
  const sh = cy + 1.1 * r, L = cx - 1.15 * r - t * 0.4, R = cx + 1.15 * r - t * 0.4;
  const nx = cx + t * 0.15;
  return (
    <g>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color[0]} /><stop offset="1" stopColor={color[1]} /></linearGradient></defs>
      <path d={`M ${L} ${bottom} C ${L - 0.02 * r} ${sh + 0.5 * r} ${L + 0.08 * r} ${sh + 0.2 * r} ${L + 0.32 * r} ${sh + 0.12 * r} C ${L + 0.5 * r} ${sh + 0.05 * r} ${nx - 0.62 * r} ${sh} ${nx - 0.45 * r} ${sh} L ${nx + 0.45 * r} ${sh} C ${nx + 0.62 * r} ${sh} ${R - 0.5 * r} ${sh + 0.05 * r} ${R - 0.32 * r} ${sh + 0.12 * r} C ${R - 0.08 * r} ${sh + 0.2 * r} ${R + 0.02 * r} ${sh + 0.5 * r} ${R} ${bottom} Z`} fill={`url(#${id}g)`} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      {[-1, 1].map((sd) => { const x = sd < 0 ? L + 0.42 * r : R - 0.42 * r; return <path key={"sl" + sd} d={`M ${x + sd * 0.02 * r} ${sh + 0.1 * r} C ${x - sd * 0.08 * r} ${sh + 0.45 * r} ${x - sd * 0.06 * r} ${sh + 0.8 * r} ${x - sd * 0.02 * r} ${bottom}`} fill="none" stroke={ink} strokeWidth={lw * 0.75} strokeLinecap="round" />; })}
      <path d={`M ${nx - 0.57 * r} ${sh + 0.05 * r} C ${nx - 0.52 * r} ${sh + 0.42 * r} ${nx - 0.25 * r} ${sh + 0.56 * r} ${nx} ${sh + 0.56 * r} C ${nx + 0.25 * r} ${sh + 0.56 * r} ${nx + 0.52 * r} ${sh + 0.42 * r} ${nx + 0.57 * r} ${sh + 0.05 * r}`} fill={collar ?? color[0]} stroke={ink} strokeWidth={lw * 0.9} strokeLinejoin="round" />
      {straps && [-1, 1].map((sd) => {
        const x0 = nx + sd * 0.69 * r;
        return <path key={sd} d={`M ${x0 - 0.08 * r} ${sh + 0.02 * r} C ${x0 - 0.13 * r * sd} ${sh + 0.4 * r} ${x0 - 0.15 * r * sd} ${sh + 0.8 * r} ${x0 - 0.17 * r * sd} ${bottom} L ${x0 - 0.17 * r * sd + 0.16 * r} ${bottom} C ${x0 - 0.15 * r * sd + 0.16 * r} ${sh + 0.8 * r} ${x0 - 0.13 * r * sd + 0.16 * r} ${sh + 0.4 * r} ${x0 + 0.08 * r} ${sh + 0.02 * r} Z`} fill={straps} stroke={ink} strokeWidth={lw * 0.7} strokeLinejoin="round" />;
      })}
      <rect x={nx - 0.12 * r} y={cy + 0.94 * r} width={0.24 * r} height={0.2 * r} fill={neck} stroke={ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
      {[-1, 1].map((sd) => {
        const x0 = nx + sd * 0.18 * r - 0.08 * r, y0 = sh + 0.5 * r;
        return (
          <g key={"s" + sd}>
            <path d={`M ${x0} ${y0} L ${x0 - 0.05 * r} ${y0 + 0.26 * r}`} stroke={ink} strokeWidth={0.065 * r} strokeLinecap="round" />
            <path d={`M ${x0} ${y0} L ${x0 - 0.05 * r} ${y0 + 0.26 * r}`} stroke={strings} strokeWidth={0.028 * r} strokeLinecap="round" />
            <circle cx={x0 - 0.05 * r} cy={y0 + 0.29 * r} r={0.042 * r} fill={strings} stroke={ink} strokeWidth={0.02 * r} />
          </g>
        );
      })}
    </g>
  );
};

/** Mitten hand: circle + finger arc (Miko hand). angle = where the finger arc sits (deg). */
export const Mitten: React.FC<{ x: number; y: number; r: number; fill?: string; ink?: string; arc?: number }> = ({ x, y, r, fill = "#D4D3DF", ink = I, arc = 210 }) => {
  const a0 = ((arc - 50) * Math.PI) / 180, a1 = ((arc + 50) * Math.PI) / 180, k = 0.62 * r;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={ink} strokeWidth={0.27 * r} />
      <path d={`M ${x + Math.cos(a0) * k} ${y + Math.sin(a0) * k} A ${k} ${k} 0 0 1 ${x + Math.cos(a1) * k} ${y + Math.sin(a1) * k}`} fill="none" stroke={ink} strokeWidth={0.17 * r} strokeLinecap="round" />
    </g>
  );
};

/** Sleeve/arm as a thick tube with an ink outline through points (shoulder -> elbow -> wrist). */
export const Sleeve: React.FC<{ pts: [number, number][]; w: number; fill: string; ink?: string }> = ({ pts, w, fill, ink = I }) => {
  const d = pts.length === 3 ? `M ${pts[0][0]} ${pts[0][1]} Q ${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]}` : pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
  return (
    <g>
      <path d={d} fill="none" stroke={ink} strokeWidth={w + 0.3 * w} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};


/** Mom's hair (Miko): voluminous cap with strand lines + bun, hairline arch shows the face. Unit space (r = 1).
 *  turn slides the hairline/bun for a 3/4 view. Pass as <MikoHead hair={<MomHair .../>} />. */
export const MomHair: React.FC<{ color: string; light?: string; turn?: number; ink?: string }> = ({ color, light = "#D9A07A", ink = I }) => {
  // `turn` is kept for old call sites but ignored: MikoHead wraps the hair around the ball now (the 2D slide would double it)
  const t = 0;
  return (
    <g>
      <circle cx={0.03 + t * 0.3} cy={-1.28} r={0.22} fill={color} stroke={ink} strokeWidth={0.05} />
      <path d={`M -1.04 0.02 C -1.1 -0.75 -0.62 -1.27 0 -1.27 C 0.62 -1.27 1.1 -0.75 1.04 0.12 C 1.02 0.2 0.98 0.24 0.94 0.24
        C 0.95 -0.25 ${0.75 + t * 0.3} -0.62 ${t} -0.66 C ${-0.6 + t * 0.6} -0.66 -0.92 -0.4 -0.96 -0.06 Z`} fill={color} stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
      {[-0.62, -0.3, 0.02, 0.34, 0.64].map((x, i) => (
        <path key={i} d={`M ${x * 0.55 + t * 0.2} -1.2 C ${x * 0.85 + t * 0.3} -1.05 ${x * 1.05 + t * 0.6} -0.9 ${x * 1.08 + t * 0.8} ${-0.72 + Math.abs(x) * 0.35}`} fill="none" stroke={ink} strokeWidth={0.022} strokeLinecap="round" opacity={0.55} />
      ))}
      <path d="M -0.7 -1.0 C -0.45 -1.18 -0.1 -1.22 0.2 -1.18" fill="none" stroke={light} strokeWidth={0.05} strokeLinecap="round" opacity={0.6} />
      <path d="M 0.95 0.02 C 1.1 0.0 1.12 0.22 0.97 0.24" fill="#FFFFFF" stroke={ink} strokeWidth={0.04} />
      <circle cx={1.06} cy={0.3} r={0.04} fill={ink} />
    </g>
  );
};

/** Cardigan torso (mom): shoulders, white V-neck, button line. */
export const CardiganBody: React.FC<{ cx: number; cy: number; r: number; turn?: number; color: [string, string]; bottom?: number; ink?: string }> = ({ cx, cy, r, turn = 0, color, bottom = 720, ink = I }) => {
  const id = React.useMemo(() => `cb${_uid++}`, []);
  const lw = 0.06 * r, sh = cy + 1.0 * r, nx = cx + turn * r * 0.3, L = cx - 0.95 * r, R = cx + 0.95 * r;
  return (
    <g>
      <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color[0]} /><stop offset="1" stopColor={color[1]} /></linearGradient></defs>
      <path d={`M ${L} ${bottom} C ${L} ${sh + 0.4 * r} ${L + 0.1 * r} ${sh + 0.12 * r} ${L + 0.4 * r} ${sh + 0.04 * r} L ${R - 0.4 * r} ${sh + 0.04 * r} C ${R - 0.1 * r} ${sh + 0.12 * r} ${R} ${sh + 0.4 * r} ${R} ${bottom} Z`} fill={`url(#${id}g)`} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${nx - 0.22 * r} ${sh + 0.02 * r} L ${nx} ${sh + 0.38 * r} L ${nx + 0.22 * r} ${sh + 0.02 * r} Z`} fill="#FFFBEA" stroke={ink} strokeWidth={lw * 0.7} strokeLinejoin="round" />
      <rect x={nx - 0.09 * r} y={cy + 0.92 * r} width={0.18 * r} height={0.12 * r} fill="#FFFFFF" stroke={ink} strokeWidth={lw * 0.7} />
      <path d={`M ${nx + 0.04 * r} ${sh + 0.38 * r} L ${nx + 0.04 * r} ${bottom}`} stroke={ink} strokeWidth={lw * 0.5} opacity={0.4} />
      {[0.55, 0.85, 1.15].map((k) => <circle key={k} cx={nx + 0.13 * r} cy={sh + k * r} r={0.035 * r} fill="#fff" stroke={ink} strokeWidth={0.015 * r} />)}
    </g>
  );
};


/**
 * Full-body lead (hoodie + jeans) for wide shots, measured from Miko's garage frame (head r = 42):
 *   neck 0.95r, torso 1.12r..3.17r, half-width 0.75r, kangaroo pocket, arms hang to hands at 3.6r,
 *   legs to 5.15r (width 0.2r), white shoes. `turn` < 0 = body turned to screen-left (3/4).
 */
export const StandingGuy: React.FC<{
  cx: number; cy: number; r: number; turn?: number; head: Omit<HeadProps, "cx" | "cy" | "r">;
  hoodie?: [string, string]; jeans?: string; shoes?: string; ink?: string; step?: number;
}> = ({ cx, cy, r, turn = 0, head, hoodie = ["#E9A835", "#D99A2E"], jeans = "#2E2E5E", shoes = "#C8C2D2", ink = I, step = 0 }) => {
  const id = React.useMemo(() => `sg${_uid++}`, []);
  const lw = 0.075 * r;
  const t = turn * r;
  const top = cy + 1.12 * r, bot = cy + 3.17 * r, hw = 0.75 * r, foot = cy + 5.15 * r;
  const L = cx - hw + t * 0.12, R = cx + hw + t * 0.12;
  const handY = cy + 3.6 * r;
  const legX = [cx - 0.2 * r + t * 0.15 - step * r * 0.15, cx + 0.12 * r + t * 0.1 + step * r * 0.15];
  return (
    <g>
      <defs><linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={hoodie[0]} /><stop offset="1" stopColor={hoodie[1]} /></linearGradient></defs>
      {/* back arm (screen right) */}
      <Sleeve pts={[[R - 0.12 * r, top + 0.25 * r], [R + 0.06 * r, top + 1.2 * r], [R + 0.02 * r, handY - 0.15 * r]]} w={0.36 * r} fill={hoodie[1]} ink={ink} />
      {/* legs + shoes */}
      {legX.map((x, i) => (
        <g key={i}>
          <path d={`M ${x} ${bot - 0.1 * r} L ${x + (i ? 0.02 : -0.02) * r} ${foot - 0.12 * r}`} stroke={ink} strokeWidth={0.29 * r} strokeLinecap="round" />
          <path d={`M ${x} ${bot - 0.1 * r} L ${x + (i ? 0.02 : -0.02) * r} ${foot - 0.12 * r}`} stroke={jeans} strokeWidth={0.2 * r} strokeLinecap="round" />
          <path d={`M ${x - 0.02 * r} ${bot} L ${x - 0.02 * r} ${foot - 0.2 * r}`} stroke="#8a90c8" strokeWidth={0.04 * r} strokeLinecap="round" opacity={0.5} />
          <ellipse cx={x + (turn < 0 ? -0.08 : 0.08) * r} cy={foot - 0.04 * r} rx={0.2 * r} ry={0.1 * r} fill={shoes} stroke={ink} strokeWidth={lw * 0.7} />
        </g>
      ))}
      {/* torso */}
      <path d={`M ${L} ${bot} L ${L + 0.02 * r} ${top + 0.35 * r} C ${L + 0.04 * r} ${top + 0.05 * r} ${L + 0.25 * r} ${top} ${L + 0.45 * r} ${top} L ${R - 0.45 * r} ${top} C ${R - 0.25 * r} ${top} ${R - 0.04 * r} ${top + 0.05 * r} ${R - 0.02 * r} ${top + 0.35 * r} L ${R} ${bot} Z`} fill={`url(#${id}h)`} stroke={ink} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${L} ${bot - 0.22 * r} L ${R} ${bot - 0.22 * r}`} stroke={ink} strokeWidth={lw * 0.6} opacity={0.7} />
      {/* hood collar + drawstrings */}
      <path d={`M ${cx - 0.42 * r + t * 0.25} ${top + 0.02 * r} C ${cx - 0.4 * r + t * 0.25} ${top + 0.42 * r} ${cx + 0.3 * r + t * 0.25} ${top + 0.42 * r} ${cx + 0.36 * r + t * 0.25} ${top + 0.02 * r}`} fill={hoodie[0]} stroke={ink} strokeWidth={lw * 0.8} />
      {[-0.12, 0.08].map((dx, i) => <g key={i}><path d={`M ${cx + dx * r + t * 0.25} ${top + 0.32 * r} L ${cx + dx * r + t * 0.25} ${top + 0.72 * r}`} stroke={ink} strokeWidth={0.07 * r} strokeLinecap="round" /><path d={`M ${cx + dx * r + t * 0.25} ${top + 0.32 * r} L ${cx + dx * r + t * 0.25} ${top + 0.72 * r}`} stroke="#F2EEF4" strokeWidth={0.035 * r} strokeLinecap="round" /></g>)}
      {/* kangaroo pocket */}
      <path d={`M ${cx - 0.66 * r + t * 0.3} ${bot - 0.3 * r} L ${cx - 0.62 * r + t * 0.3} ${top + 1.18 * r} L ${cx + 0.2 * r + t * 0.3} ${top + 1.18 * r} L ${cx + 0.26 * r + t * 0.3} ${bot - 0.3 * r}`} fill="none" stroke={ink} strokeWidth={lw * 0.7} strokeLinejoin="round" />
      {/* neck */}
      <rect x={cx - 0.11 * r + t * 0.2} y={cy + 0.92 * r} width={0.22 * r} height={0.24 * r} fill="#F2F0F6" stroke={ink} strokeWidth={lw * 0.6} />
      {/* front arm (screen left) */}
      <Sleeve pts={[[L + 0.12 * r, top + 0.25 * r], [L - 0.04 * r, top + 1.2 * r], [L + 0.02 * r, handY - 0.15 * r]]} w={0.36 * r} fill={hoodie[0]} ink={ink} />
      <Mitten x={L + 0.02 * r} y={handY} r={0.19 * r} fill="#F2F0F6" ink={ink} arc={300} />
      <Mitten x={R + 0.02 * r} y={handY} r={0.19 * r} fill="#F2F0F6" ink={ink} arc={240} />
      <MikoHead cx={cx} cy={cy} r={r} turn={turn} {...head} />
    </g>
  );
};


/** Beanie/cap with a top button, worn low (Miko bus guy). Unit head space. */
export const CapHair: React.FC<{ color: string; band?: string; ink?: string }> = ({ color, band = "#6a4a2a", ink = I }) => (
  <g>
    <path d="M -0.99 -0.3 C -1.0 -0.98 -0.55 -1.12 0 -1.12 C 0.55 -1.12 1.0 -0.98 0.99 -0.3 Z" fill={color} stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
    <path d="M -0.6 -0.95 C -0.3 -1.05 0.2 -1.05 0.5 -0.95" fill="none" stroke="#FFFFFF" strokeWidth={0.05} opacity={0.35} strokeLinecap="round" />
    <path d="M -0.99 -0.3 L 0.99 -0.3" stroke={ink} strokeWidth={0.06} />
    <path d="M -0.95 -0.28 L -0.5 -0.28 L -0.62 0.06 Z" fill={band} stroke={ink} strokeWidth={0.035} strokeLinejoin="round" />
    <circle cx={0.02} cy={-1.13} r={0.07} fill={color} stroke={ink} strokeWidth={0.035} />
  </g>
);

/** Stubble beard (lower face), with seeded dots. Use as MikoHead `under`. */
export const Beard: React.FC<{ color?: string; seed?: number }> = ({ color = "#A89090", seed = 3 }) => {
  const dots: React.ReactNode[] = [];
  let a = seed * 9301 + 49297;
  for (let i = 0; i < 46; i++) {
    a = (a * 9301 + 49297) % 233280; const x = -0.85 + (a / 233280) * 1.7;
    a = (a * 9301 + 49297) % 233280; const y = 0.5 + (a / 233280) * 0.48;
    dots.push(<circle key={i} cx={x} cy={y} r={0.012} fill="#3a2a2a" opacity={0.7} />);
  }
  return (
    <g>
      {/* a real beard, not a mask: sideburns from the ears, along the jaw, a moustache over the mouth, the chin below it -
          the cheeks between the eyes and the jaw stay skin */}
      <path d="M -1.0 -0.02 C -0.93 0.24 -0.8 0.42 -0.56 0.47 C -0.36 0.51 -0.26 0.37 -0.12 0.33 C -0.05 0.31 0.05 0.31 0.12 0.33 C 0.26 0.37 0.36 0.51 0.56 0.47 C 0.8 0.42 0.93 0.24 1.0 -0.02 L 1.0 1.2 L -1.0 1.2 Z" fill={color} />
      {dots}
    </g>
  );
};

/** Curly mop (Miko bus kid): bumpy cap of overlapping circles. Unit head space. */
export const CurlyHair: React.FC<{ color: string; ink?: string }> = ({ color, ink = I }) => {
  const bumps = [[-0.92, -0.2, 0.26], [-0.8, -0.62, 0.3], [-0.45, -0.95, 0.32], [0, -1.05, 0.34], [0.45, -0.95, 0.32], [0.8, -0.62, 0.3], [0.92, -0.2, 0.26]];
  return (
    <g>
      <path d="M -1.06 0.05 C -1.12 -0.9 -0.55 -1.32 0 -1.32 C 0.55 -1.32 1.12 -0.9 1.06 0.05 C 0.98 -0.15 0.85 -0.32 0.7 -0.42 C 0.4 -0.5 0.15 -0.38 0 -0.48 C -0.2 -0.36 -0.5 -0.5 -0.72 -0.4 C -0.88 -0.3 -1.0 -0.12 -1.06 0.05 Z" fill={color} stroke={ink} strokeWidth={0.05} strokeLinejoin="round" />
      {bumps.map(([x, y, rr], i) => <path key={i} d={`M ${x - rr * 0.6} ${y + 0.05} A ${rr * 0.6} ${rr * 0.6} 0 0 1 ${x + rr * 0.6} ${y + 0.05}`} fill="none" stroke={ink} strokeWidth={0.025} opacity={0.45} />)}
    </g>
  );
};

(Beard as unknown as { warpable: boolean }).warpable = true;
(MomHair as unknown as { warpable: boolean }).warpable = true;
(CurlyHair as unknown as { warpable: boolean }).warpable = true;
