import React from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { LightDecal } from "../../mikolab/sets";

/**
 * LIVING ROOM set (ORIGINAL film, "What if you could see everyone's battery?") - the emotional heart.
 * Room 6.0 w (x -3..3) x 2.7 h x 6.0 d (z 0..6). World metres, floor y=0, back wall z=0.
 *  - back wall z=0: sagging sofa (centre x 0, z 0.05..0.95), gallery wall above it (Mum's gold frame centre), arc floor lamp
 *    (shade at 1.5, 1.6, 0.5) over the side table, monstera in the back-left corner, magazine rack by the left arm.
 *  - left wall x=-3: TV console z 1.6..3.2 (TV, sticky note, game console, shelf w/ candles + trophy, kid drawings), bookshelf z 3.8..5.4.
 *  - right wall x=3: window z 0.9..2.5 (curtains, radiator + shelf with the ginger cat, sill plants), photo string,
 *    DOOR z 4.0..4.9 (hinge at z 4.9, swings INTO the room by doorAngle, default 35 deg), wall clock above it.
 *    The right wall is double-sided (hallway face #2A2740) with a 1.5 m hallway stub behind it (x 3.12..4.62, z 3.0..6.0)
 *    for the doorway POV cameras at x 3.3..4.0.
 *  - centre: rug (0, 0.005, 2.1), coffee table (0, 0.42, 2.0), ironing board (-1.05, 0.85, 2.2) angled 20 deg, laundry basket.
 *
 * Rules (MIKO_PLAYBOOK): unity ambient light (albedo = screen colour), boxes get painted 3-tone face shading, thin navy/brown
 * outlines (Edges / inverted hulls), painted light only (LightDecal cones + pools, Glow planes), AO strips + soft contact shadows,
 * DENSE dressing (~900 drawn parts). Variants via `light`: 'night' | 'morning' | 'evening' + story-state options (see LivingRoomOpts).
 * Everything that moves is driven by `t` only (clock second hand, steam, TV game scroll + flicker, fairy twinkle, motes, cat).
 * Clutter uses a seeded PRNG, never Math.random().
 */

type V3 = [number, number, number];
type RGB = [number, number, number];
const PI = Math.PI;
const INK = "#1C1838";
const INKB = "#2a1620";

/* ------------------------------------------------------------------ options */
export type LRLight = "night" | "morning" | "evening";
export type LivingRoomOpts = {
  light?: LRLight;                               // default 'night'
  clock?: [number, number];                      // wall clock h:m (night 11:48, morning 7:10, evening 7:30)
  lamp?: boolean;                                // arc floor lamp on (cones + pools + halo)
  tv?: "off" | "game";                           // TV screen state (game = teal glow + floor spill)
  board?: "up" | "folded";                       // ironing board set up in the room, or folded against the left wall
  shirt?: boolean;                               // your white school shirt (navy collar) draped on the board
  iron?: "hot" | "cooling" | "cold";             // steam amount from the iron (board 'up' only)
  table?: "clue" | "everyday" | "cleared" | "payoff"; // coffee-table dressing
  lunch?: "open" | "closed";                     // lunchbox lid (table 'clue')
  headphones?: "broken" | "taped" | "none";      // your red headphones on the coffee table
  cat?: "radiator" | "bed" | "none";             // where the ginger loaf cat sleeps
  catTailAt?: number;                            // seconds: slow tail curl (-1 = none)
  catEarAt?: number;                             // seconds: one ear twitch (-1 = none)
  catStretchAt?: number;                         // seconds: stretches long (-1 = none)
  doorAngle?: number;                            // degrees the hallway door is open into the room
  blanket?: boolean;                             // sister's pink star blanket bunched at the left end of the sofa
  bunny?: "rug" | "sofa" | "none";               // Mr Ears (one-eared bunny)
  lanyard?: boolean;                             // Dad's lanyard on the hook by the door
  fairy?: number;                                // lit fairy-light strands on the bookshelf (0..3)
  sideMugs?: number;                             // 1 = Dad's cold blue mug, 2 = two cocoa mugs
  moon?: boolean;
  motes?: boolean;                               // dust motes in the lamp light / sun
  hangerShirt?: boolean;                         // second shirt on a hanger hooked on the door
  picLight?: boolean;                            // picture light above Mum's photo
};
type R = Required<LivingRoomOpts>;
const DEF: Record<LRLight, R> = {
  night: { light: "night", clock: [11, 48], lamp: true, tv: "off", board: "up", shirt: true, iron: "hot", table: "clue", lunch: "open", headphones: "broken", cat: "radiator", catTailAt: -1, catEarAt: -1, catStretchAt: -1, doorAngle: 35, blanket: true, bunny: "sofa", lanyard: false, fairy: 1, sideMugs: 1, moon: true, motes: true, hangerShirt: true, picLight: true },
  morning: { light: "morning", clock: [7, 10], lamp: false, tv: "off", board: "folded", shirt: false, iron: "cold", table: "everyday", lunch: "closed", headphones: "none", cat: "radiator", catTailAt: -1, catEarAt: -1, catStretchAt: -1, doorAngle: 35, blanket: true, bunny: "none", lanyard: true, fairy: 0, sideMugs: 1, moon: false, motes: true, hangerShirt: false, picLight: false },
  evening: { light: "evening", clock: [7, 30], lamp: true, tv: "game", board: "folded", shirt: false, iron: "cold", table: "everyday", lunch: "closed", headphones: "broken", cat: "radiator", catTailAt: -1, catEarAt: -1, catStretchAt: -1, doorAngle: 35, blanket: false, bunny: "rug", lanyard: false, fairy: 3, sideMugs: 1, moon: false, motes: true, hangerShirt: true, picLight: true },
};
const resolve = (o: LivingRoomOpts): R => ({ ...DEF[o.light ?? "night"], ...o } as R);

const PAL: Record<LRLight, { wall: string; floor: string; ceil: string; hall: string; hallFloor: string; ext: string; tint: [string, number] }> = {
  night: { wall: "#3E3A63", floor: "#4A3E44", ceil: "#2E2A4A", hall: "#2A2740", hallFloor: "#2E2838", ext: "#2A2846", tint: ["#2C2856", 0.3] },
  morning: { wall: "#8E8AA8", floor: "#6E5A48", ceil: "#7C7898", hall: "#4A4562", hallFloor: "#4E4448", ext: "#B8A8A0", tint: ["#A8B0D0", 0.08] },
  evening: { wall: "#4E4470", floor: "#5A4844", ceil: "#3A3252", hall: "#2E2944", hallFloor: "#332C3A", ext: "#2E2A48", tint: ["#4A2F4E", 0.16] },
};

/* ------------------------------------------------------------------ helpers */
const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const step = (t: number, fps = 15) => Math.floor(t * fps) / fps;   // Miko-style 2-frame holds on secondary motion
const sm = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const toRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mixHex = (a: string, b: string, k: number) => { const A = toRGB(a), B2 = toRGB(b); return toHex(A[0] + (B2[0] - A[0]) * k, A[1] + (B2[1] - A[1]) * k, A[2] + (B2[2] - A[2]) * k); };
const mulHex = (a: string, f: number) => { const A = toRGB(a); return toHex(A[0] * f, A[1] * f, A[2] * f); };

const makeTint = (light: LRLight) => {
  const cache = new Map<string, string>();
  const [to, k] = PAL[light].tint;
  return (c: string) => { let v = cache.get(c); if (!v) { v = mixHex(c, to, k); cache.set(c, v); } return v; };
};
const TintCtx = React.createContext<(c: string) => string>((c) => c);
const useT = () => React.useContext(TintCtx);
/** tinted lambert material as a component, so the tint hook is never called inside a .map() callback */
const Lam: React.FC<{ c: string }> = ({ c }) => <meshLambertMaterial color={useT()(c)} />;

/* ------------------------------------------------------------------ canvas textures (module cache, deterministic painters) */
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const TEX = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, paint: Paint, rep?: [number, number]): THREE.Texture => {
  const k = rep ? `${key}@${rep[0].toFixed(3)}x${rep[1].toFixed(3)}` : key;
  const hit = TEX.get(k); if (hit) return hit;
  let base = TEX.get(key);
  if (!base) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    paint(cv.getContext("2d")!, w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    base = t; TEX.set(key, base);
  }
  if (!rep) return base;
  const t = base.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.needsUpdate = true;
  TEX.set(k, t); return t;
};
const circ = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill?: string, stroke?: string, lw = 3) => {
  g.beginPath(); g.arc(x, y, Math.max(0.5, r), 0, PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const line = (g: CanvasRenderingContext2D, pts: number[], col: string, lw = 4) => {
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
};
const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill();
};
const paper = (g: CanvasRenderingContext2D, w: number, h: number, c = "#FBF8F0") => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "#D8D0C0"; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); };
const SANS = "bold 22px 'Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif";
const HAND = "bold 26px 'Comic Sans MS','Segoe Print','Chalkboard SE',cursive";
/** Miko-style round white head for the painted photos */
type FaceO = { hair?: string; long?: boolean; tufts?: boolean; happy?: boolean; glasses?: boolean; veil?: boolean; bald?: boolean };
const face = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, o: FaceO = {}) => {
  const lw = Math.max(2, r * 0.08);
  if (o.hair && o.long) {
    for (let i = 0; i < 6; i++) { const y = cy - r * 0.1 + i * r * 0.32, off = Math.sin(i * 1.5) * r * 0.1; circ(g, cx - r * 0.92 + off, y, r * 0.42, o.hair); circ(g, cx + r * 0.92 - off, y, r * 0.42, o.hair); }
    circ(g, cx, cy - r * 0.1, r * 1.16, o.hair);
  }
  if (o.veil) { g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(cx, cy + r * 0.6, r * 1.45, r * 1.9, 0, 0, PI * 2); g.fill(); }
  circ(g, cx, cy, r, "#FBF8F4", INKB, lw);
  if (o.hair && !o.long) { g.fillStyle = o.hair; g.beginPath(); g.arc(cx, cy, r * 1.03, PI * 1.05, PI * 1.95); g.quadraticCurveTo(cx + r * 0.1, cy - r * 0.35, cx - r * 1.0, cy - r * 0.2); g.closePath(); g.fill(); }
  if (o.hair && o.long) { g.fillStyle = o.hair; g.beginPath(); g.moveTo(cx - r * 1.0, cy - r * 0.05); g.quadraticCurveTo(cx - r * 0.5, cy - r * 1.4, cx + r * 1.0, cy - r * 0.25); g.quadraticCurveTo(cx + r * 0.1, cy - r * 0.62, cx - r * 1.0, cy - r * 0.05); g.fill(); }
  if (o.bald) { line(g, [cx - r * 0.95, cy - r * 0.1, cx - r * 0.98, cy + r * 0.2], "#4A3A30", lw * 2.2); line(g, [cx + r * 0.95, cy - r * 0.1, cx + r * 0.98, cy + r * 0.2], "#4A3A30", lw * 2.2); }
  if (o.tufts) { line(g, [cx - r * 0.25, cy - r * 0.96, cx - r * 0.1, cy - r * 1.32, cx + r * 0.02, cy - r * 0.98], INKB, lw); line(g, [cx + r * 0.05, cy - r * 0.99, cx + r * 0.25, cy - r * 1.28, cx + r * 0.3, cy - r * 0.94], INKB, lw); }
  const ey = cy + r * 0.02, ex = r * 0.32;
  g.strokeStyle = INKB; g.lineWidth = lw; g.lineCap = "round";
  if (o.happy) { for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey + r * 0.06, r * 0.13, PI * 1.15, PI * 1.85); g.stroke(); } }
  else { circ(g, cx - ex, ey, r * 0.09, INKB); circ(g, cx + ex, ey, r * 0.09, INKB); }
  if (o.glasses) { g.lineWidth = lw * 0.6; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, r * 0.19, 0, PI * 2); g.stroke(); } line(g, [cx - ex + r * 0.19, ey, cx + ex - r * 0.19, ey], INKB, lw * 0.6); }
  circ(g, cx - r * 0.56, cy + r * 0.3, r * 0.14, "rgba(240,140,150,0.45)"); circ(g, cx + r * 0.56, cy + r * 0.3, r * 0.14, "rgba(240,140,150,0.45)");
  g.strokeStyle = INKB; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy + r * 0.22, r * 0.22, PI * 0.15, PI * 0.85); g.stroke();
};
const grad = (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
const magP = (bg: string, acc: string, title: string, seed: number): Paint => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = acc; g.fillRect(0, 0, w, h * 0.18);
  g.fillStyle = "#FFFFFF"; g.font = "bold 20px Arial,sans-serif"; g.fillText(title, 8, h * 0.14);
  const r = rng(seed); circ(g, w * (0.3 + r() * 0.4), h * 0.55, w * 0.22, mixHex(bg, "#FFFFFF", 0.4));
  for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(8, h * 0.8 + i * 9, w * (0.4 + r() * 0.4), 5); }
};
const polaroidP = (seed: number): Paint => (g, w, h) => {
  g.fillStyle = "#FBF8F0"; g.fillRect(0, 0, w, h); const r = rng(seed);
  const bg = ["#9FC4E0", "#F2C9A0", "#B8D8A8", "#E8B7A0"][seed % 4];
  g.fillStyle = bg; g.fillRect(8, 8, w - 16, h * 0.7);
  const n = 1 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) face(g, 8 + (w - 16) * (i + 0.5) / n, h * 0.42, Math.min(22, (w - 16) / n * 0.32), { hair: i % 2 ? "#4A3A30" : undefined, tufts: !(i % 2), happy: r() < 0.5 });
};
/** wall calendar month grid: red header bar, 5x7 day boxes, a few red X days + one circled */
const CAL: Paint = (g, w, h) => {
  paper(g, w, h, "#FBF8F0"); g.fillStyle = "#C95A4E"; g.fillRect(0, 0, w, 14);
  const cw = (w - 8) / 7, ch = (h - 20) / 5;
  g.strokeStyle = "#C9C0B0"; g.lineWidth = 1;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.strokeRect(4 + c * cw, 17 + r * ch, cw, ch);
  for (let i = 0; i < 11; i++) { const r = Math.floor(i / 7), c = i % 7, x = 4 + c * cw, y = 17 + r * ch; line(g, [x + 3, y + 3, x + cw - 3, y + ch - 3], "#C95A4E", 2); line(g, [x + cw - 3, y + 3, x + 3, y + ch - 3], "#C95A4E", 2); }
  circ(g, 4 + 4.5 * cw, 17 + 2.5 * ch, Math.min(cw, ch) * 0.45, undefined, "#2E4A8A", 2);
};

const P: Record<string, Paint> = {
  radial: (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); },
  lin: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); },
  shaft: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0.05)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.2, "rgba(0,0,0,0)"); gx.addColorStop(0.8, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; },
  planks: (g, w, h) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
    const r = rng(21), n = 6, pw = w / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 220;
      while (y < h) {
        const len = 170 + r() * 230, v = 214 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v},${v - 3},${v - 6})`; g.fillRect(i * pw, y, pw, len);
        g.strokeStyle = "rgba(110,90,80,0.13)"; g.lineWidth = 2;
        for (let k = 0; k < 3; k++) { const gx = i * pw + 8 + r() * (pw - 16); g.beginPath(); g.moveTo(gx, y + 6); g.bezierCurveTo(gx + 7, y + len * 0.3, gx - 7, y + len * 0.6, gx + 2, y + len - 6); g.stroke(); }
        if (r() < 0.35) { g.fillStyle = "rgba(90,70,60,0.18)"; g.beginPath(); g.ellipse(i * pw + pw / 2, y + len * r(), 5, 9, 0, 0, PI * 2); g.fill(); }
        g.fillStyle = "rgba(50,38,40,0.6)"; g.fillRect(i * pw, y + len - 2, pw, 3);
        y += len;
      }
      g.fillStyle = "rgba(50,38,40,0.62)"; g.fillRect(i * pw, 0, 3, h);
    }
  },
  rug: (g, w, h) => {
    g.fillStyle = "#B2685A"; g.fillRect(0, 0, w, h);
    const b = 34; g.fillStyle = "#E2B07A"; g.fillRect(10, 10, w - 20, b); g.fillRect(10, h - 10 - b, w - 20, b); g.fillRect(10, 10, b, h - 20); g.fillRect(w - 10 - b, 10, b, h - 20);
    g.fillStyle = "#8E4A44";
    for (let x = 16; x < w - 34; x += 22) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 9, 18); g.lineTo(x + 18, 40); g.fill(); g.beginPath(); g.moveTo(x, h - 40); g.lineTo(x + 9, h - 18); g.lineTo(x + 18, h - 40); g.fill(); }
    for (let y = 48; y < h - 60; y += 22) { g.beginPath(); g.moveTo(40, y); g.lineTo(18, y + 9); g.lineTo(40, y + 18); g.fill(); g.beginPath(); g.moveTo(w - 40, y); g.lineTo(w - 18, y + 9); g.lineTo(w - 40, y + 18); g.fill(); }
    g.strokeStyle = "#E2B07A"; g.lineWidth = 5; g.strokeRect(58, 58, w - 116, h - 116); g.lineWidth = 2; g.strokeRect(66, 66, w - 132, h - 132);
    const dia = (cx: number, cy: number, rx: number, ry: number, c: string) => { g.beginPath(); g.moveTo(cx, cy - ry); g.lineTo(cx + rx, cy); g.lineTo(cx, cy + ry); g.lineTo(cx - rx, cy); g.closePath(); g.fillStyle = c; g.fill(); };
    for (const cx of [w * 0.32, w * 0.68]) { dia(cx, h / 2, 66, 88, "#E2B07A"); dia(cx, h / 2, 48, 64, "#8E4A44"); dia(cx, h / 2, 28, 38, "#E7D3A0"); dia(cx, h / 2, 10, 14, "#B2685A"); }
    for (const cx of [w * 0.5]) { circ(g, cx, h / 2, 10, "#E2B07A"); }
    const r = rng(3); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,30,30" : "255,230,200"},${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 3, 3); }
  },
  knit: (g, w, h) => { g.fillStyle = "#5C7BA6"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) line(g, [x + 2, y + 3, x + 8, y + 13, x + 14, y + 3], (y / 16) % 2 ? "#7A97C0" : "#4A6690", 3); },
  knitTop: (g, w, h) => { g.fillStyle = "#E7C79A"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) line(g, [x + 2, y + 3, x + 8, y + 13, x + 14, y + 3], (y / 16) % 2 ? "#F4DDB8" : "#C9A36B", 3); },
  floral: (g, w, h) => {
    g.fillStyle = "#E7D3A0"; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h; for (let k = 0; k < 5; k++) { const a = k * PI * 2 / 5; circ(g, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, "#D9894E"); } circ(g, x, y, 4, "#B65A6A"); g.fillStyle = "#8FA77A"; g.beginPath(); g.ellipse(x + 10, y + 8, 6, 3, 0.6, 0, PI * 2); g.fill(); }
    for (let i = 0; i < 40; i++) circ(g, r() * w, r() * h, 2, "#C9785A");
  },
  stars: (g, w, h) => { g.fillStyle = "#F4C6D0"; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 16; i++) star(g, r() * w, r() * h, 5 + r() * 5, i % 3 ? "#FFFFFF" : "#F2D45C"); },
  cover: (g, w, h) => { g.fillStyle = "#CFC8BC"; g.fillRect(0, 0, w, h); g.fillStyle = "#8FA7C9"; for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 12, 0); g.lineTo(i + 12 - h, h); g.lineTo(i - h, h); g.closePath(); g.fill(); } },
  weave: (g, w, h) => { g.fillStyle = "#C9A36B"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const o = ((x + y) / 16) % 2; g.fillStyle = o ? "#A8844A" : "#DDBB86"; if (o) g.fillRect(x + 1, y + 5, 14, 6); else g.fillRect(x + 5, y + 1, 6, 14); } },
  weaveDark: (g, w, h) => { g.fillStyle = "#8E6A4E"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const o = ((x + y) / 16) % 2; g.fillStyle = o ? "#6E5038" : "#A8845E"; if (o) g.fillRect(x + 1, y + 5, 14, 6); else g.fillRect(x + 5, y + 1, 6, 14); } },
  wood: (g, w, h) => { g.fillStyle = "#A97C56"; g.fillRect(0, 0, w, h); const r = rng(13); g.strokeStyle = "rgba(110,75,45,0.35)"; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 10 - 5, w * 0.6, y + r() * 10 - 5, w, y + r() * 6 - 3); g.stroke(); } g.fillStyle = "rgba(80,55,35,0.5)"; g.fillRect(0, h / 3, w, 2); g.fillRect(0, 2 * h / 3, w, 2); },
  mum: (g, w, h) => { grad(g, w, h, "#F0C8A8", "#C98A8A"); g.fillStyle = "#6F93C4"; g.beginPath(); g.ellipse(w / 2, h * 1.04, w * 0.42, h * 0.3, 0, 0, PI * 2); g.fill(); face(g, w / 2, h * 0.44, w * 0.24, { hair: "#3A2A2A", long: true, happy: true }); },
  baby: (g, w, h) => { grad(g, w, h, "#CFE3F2", "#9FC4E0"); g.fillStyle = "#FBF8F0"; g.beginPath(); g.ellipse(w / 2, h * 0.85, w * 0.45, h * 0.25, 0, 0, PI * 2); g.fill(); face(g, w / 2, h * 0.5, w * 0.27, { happy: true }); line(g, [w / 2 - 4, h * 0.5 - w * 0.27, w / 2 + 2, h * 0.5 - w * 0.33, w / 2 + 6, h * 0.5 - w * 0.27], INKB, 3); },
  beach: (g, w, h) => {
    grad(g, w, h * 0.5, "#9FD0F0", "#CFE8F6"); g.fillStyle = "#5BA6E0"; g.fillRect(0, h * 0.45, w, h * 0.17); g.fillStyle = "#F2D9A0"; g.fillRect(0, h * 0.6, w, h * 0.4);
    circ(g, w * 0.85, h * 0.14, 14, "#FFE38A");
    face(g, w * 0.3, h * 0.5, 30, { bald: true, happy: true }); face(g, w * 0.55, h * 0.58, 22, { tufts: true, happy: true }); face(g, w * 0.75, h * 0.64, 17, { hair: "#4A3A30", happy: true });
    g.fillStyle = "#E86A6A"; g.fillRect(w * 0.08, h * 0.82, 26, 16);
  },
  kidHouse: (g, w, h) => {
    paper(g, w, h, "#FFFFFF"); g.strokeStyle = "#2B2A3A"; g.lineWidth = 3; g.strokeRect(40, 120, 110, 90);
    g.fillStyle = "rgba(232,106,106,0.8)"; g.beginPath(); g.moveTo(30, 122); g.lineTo(95, 62); g.lineTo(160, 122); g.closePath(); g.fill();
    g.fillStyle = "rgba(91,166,224,0.8)"; g.fillRect(56, 140, 26, 24); g.fillRect(108, 140, 26, 24);
    circ(g, 210, 60, 24, "rgba(242,193,78,0.9)"); for (let i = 0; i < 8; i++) { const a = i * PI / 4; line(g, [210 + Math.cos(a) * 30, 60 + Math.sin(a) * 30, 210 + Math.cos(a) * 42, 60 + Math.sin(a) * 42], "#F2C14E", 4); }
    line(g, [0, 214, w, 210], "#6FBF5A", 10);
    for (const [x, s] of [[190, 1], [222, 0.8], [244, 0.6]] as [number, number][]) { circ(g, x, 168 - 20 * s, 9 * s + 4, undefined, "#2B2A3A", 3); line(g, [x, 180 - 20 * s, x, 205, x - 8, 214], "#2B2A3A", 3); line(g, [x, 205, x + 8, 214], "#2B2A3A", 3); }
  },
  kidBattery: (g, w, h) => {
    paper(g, w, h, "#FFFFFF"); g.strokeStyle = "#2B2A3A"; g.lineWidth = 6; g.strokeRect(40, 70, 150, 80); g.fillStyle = "#2B2A3A"; g.fillRect(190, 95, 14, 30);
    g.fillStyle = "rgba(108,240,176,0.9)"; g.fillRect(48, 78, 40, 64); g.fillRect(92, 78, 40, 64); g.fillRect(136, 78, 40, 64);
    g.fillStyle = "#E86A6A"; g.font = HAND; g.fillText("DAD", 80, 196); line(g, [40, 40, 64, 52, 90, 36], "#5BA6E0", 4); star(g, 220, 40, 14, "#F2C14E");
  },
  kidCat: (g, w, h) => { paper(g, w, h, "#FFFFFF"); g.fillStyle = "rgba(224,154,78,0.9)"; g.beginPath(); g.ellipse(120, 140, 80, 46, 0, 0, PI * 2); g.fill(); circ(g, 190, 110, 32, "rgba(224,154,78,0.95)"); line(g, [170, 86, 176, 62, 190, 82], "#C77A3A", 5); line(g, [196, 82, 210, 62, 214, 90], "#C77A3A", 5); for (let i = 0; i < 4; i++) line(g, [80 + i * 24, 100, 90 + i * 24, 120], "#C77A3A", 5); g.fillStyle = "#2B2A3A"; g.font = HAND; g.fillText("100%", 70, 50); },
  wedding: (g, w, h) => { grad(g, w, h, "#E8E2F0", "#C9C0D8"); g.fillStyle = "#2B2A3A"; g.fillRect(w * 0.08, h * 0.7, w * 0.42, h * 0.3); g.fillStyle = "#FBF8F0"; g.fillRect(w * 0.5, h * 0.7, w * 0.42, h * 0.3); face(g, w * 0.32, h * 0.48, w * 0.17, { hair: "#4A3A30", happy: true }); face(g, w * 0.66, h * 0.5, w * 0.16, { hair: "#3A2A2A", long: true, veil: true, happy: true }); for (let i = 0; i < 4; i++) circ(g, w * 0.6 + i * 6, h * 0.82, 5, ["#E86A6A", "#F2C14E", "#F4F0E6", "#E8B7A0"][i]); },
  school: (g, w, h) => {
    grad(g, w, h, "#8FA7C9", "#6E86AE"); g.fillStyle = "#2E3A6A"; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * 0.4, h * 0.26, 0, 0, PI * 2); g.fill(); g.fillStyle = "#F4F2EE"; g.beginPath(); g.moveTo(w / 2 - 18, h * 0.8); g.lineTo(w / 2, h * 0.9); g.lineTo(w / 2 + 18, h * 0.8); g.fill();
    face(g, w / 2, h * 0.46, w * 0.27, { tufts: true });
    g.fillStyle = "#E7E0D0"; g.beginPath(); g.moveTo(w - 46, 0); g.lineTo(w, 0); g.lineTo(w, 46); g.closePath(); g.fill(); g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.moveTo(w - 46, 0); g.lineTo(w, 46); g.lineTo(w - 40, 40); g.closePath(); g.fill();
  },
  family: (g, w, h) => { grad(g, w, h, "#F2C9A0", "#E8B7A0"); face(g, w * 0.3, h * 0.45, w * 0.17, { hair: "#3A2A2A", long: true, happy: true }); face(g, w * 0.58, h * 0.58, w * 0.12, { tufts: true, happy: true }); face(g, w * 0.78, h * 0.64, w * 0.1, { hair: "#4A3A30", happy: true }); },
  print: (g, w, h) => { grad(g, w, h, "#F4D9C0", "#E8B7A0"); circ(g, w * 0.7, h * 0.3, 30, "#F2C14E"); g.fillStyle = "#8E86A8"; g.beginPath(); g.moveTo(0, h * 0.75); g.lineTo(w * 0.3, h * 0.38); g.lineTo(w * 0.55, h * 0.7); g.lineTo(w * 0.75, h * 0.5); g.lineTo(w, h * 0.78); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = "#6F8E7A"; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = "#2B2A3A"; g.font = SANS; g.fillText("HILLS", 12, h - 12); },
  sticky: (g, w, h) => { g.fillStyle = "#F7E27A"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, 0, w, 8); for (let i = 0; i < 3; i++) line(g, [8, 22 + i * 14, 20, 18 + i * 14, 34, 24 + i * 14, 50 - i * 6, 20 + i * 14], "#2E4A8A", 3); },
  note: (g, w, h) => { paper(g, w, h, "#FDFDF8"); g.strokeStyle = "#9FC4E0"; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, 22 + r * 20); g.lineTo(w, 22 + r * 20); g.stroke(); } g.fillStyle = "#E0403A"; g.beginPath(); g.moveTo(w / 2, h * 0.72); g.bezierCurveTo(w / 2 - 34, h * 0.45, w / 2 - 16, h * 0.18, w / 2, h * 0.36); g.bezierCurveTo(w / 2 + 16, h * 0.18, w / 2 + 34, h * 0.45, w / 2, h * 0.72); g.fill(); },
  envelope: (g, w, h) => { g.fillStyle = "#F0EBDD"; g.fillRect(0, 0, w, h); g.fillStyle = "#FFFFFF"; g.fillRect(14, h * 0.45, w * 0.55, h * 0.32); g.strokeStyle = "#8E8676"; g.lineWidth = 2; g.strokeRect(14, h * 0.45, w * 0.55, h * 0.32); g.fillStyle = "#D9483E"; g.fillRect(0, 0, w, 12); g.font = "bold 16px Arial,sans-serif"; g.fillText("BILL", w - 52, 34); },
  dino: (g, w, h) => { g.fillStyle = "#7DB4E0"; g.fillRect(0, 0, w, h); circ(g, w / 2, h / 2, 26, "#F4F0E6"); g.fillStyle = "#6FBF5A"; g.beginPath(); g.ellipse(w / 2, h / 2 + 4, 16, 10, 0, 0, PI * 2); g.fill(); g.fillRect(w / 2 + 8, h / 2 - 14, 8, 16); circ(g, w / 2 + 14, h / 2 - 16, 6, "#6FBF5A"); },
  crisps: (g, w, h) => { g.fillStyle = "#D9483E"; g.fillRect(0, 0, w, h); circ(g, w / 2, h / 2, h * 0.3, "#F2C14E"); g.fillStyle = "#FFFFFF"; g.font = "bold 18px Arial,sans-serif"; g.fillText("CRISPS", 8, 20); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(w * 0.7, 0, 8, h); },
  board: (g, w, h) => { g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h); const c = ["#E86A6A", "#F2C14E", "#5BA6E0", "#6FBF5A"]; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.fillStyle = c[(x + y) % 4]; g.fillRect(10 + x * 20, 30 + y * 18, 18, 16); } g.fillStyle = "#2B2A3A"; g.font = "bold 18px Arial,sans-serif"; g.fillText("LADDERS!", 12, 22); line(g, [30, 110, 100, 40], "#8E4A2A", 5); line(g, [40, 112, 110, 42], "#8E4A2A", 5); },
  clock: (g, w, h) => { circ(g, w / 2, h / 2, w / 2 - 2, "#F4F0E6"); g.strokeStyle = "#2B2A3A"; for (let i = 0; i < 12; i++) { const a = i * PI / 6, r1 = w * 0.42, r2 = i % 3 ? w * 0.38 : w * 0.34; g.lineWidth = i % 3 ? 3 : 6; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1); g.lineTo(w / 2 + Math.cos(a) * r2, h / 2 + Math.sin(a) * r2); g.stroke(); } },
  globe: (g, w, h) => { g.fillStyle = "#5BA6E0"; g.fillRect(0, 0, w, h); const r = rng(17); g.fillStyle = "#8FC77A"; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(r() * w, 20 + r() * (h - 40), 14 + r() * 20, 8 + r() * 14, r() * 3, 0, PI * 2); g.fill(); } },
  yarn: (g, w, h) => { g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3; for (let i = -h; i < w; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h * 0.6, h); g.stroke(); } },
  tvOff: (g, w, h) => { g.fillStyle = "#232038"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.05)"; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.42, 0); g.lineTo(w * 0.22, h); g.lineTo(0, h); g.fill(); g.fillStyle = "rgba(180,190,255,0.05)"; g.fillRect(w * 0.7, h * 0.15, w * 0.12, h * 0.4); },
  tvGame: (g, w, h) => {
    grad(g, w, h, "#2E6F86", "#6FD0C0"); g.fillStyle = "#3E8A6A"; g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = "#BFF2E0"; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(30 + i * 70, 30 + (i % 2) * 14, 20, 8, 0, 0, PI * 2); g.fill(); }
    g.fillStyle = "#F2C14E"; for (const [x, y, ww] of [[40, 90, 50], [130, 70, 40], [200, 96, 46]]) { g.fillRect(x, y, ww, 10); }
    for (let i = 0; i < 6; i++) circ(g, 50 + i * 30, 56, 5, "#FFE38A");
    face(g, 70, h * 0.73, 10, { tufts: true }); circ(g, 190, h * 0.76, 9, "#E86A6A");
    for (let i = 0; i < 3; i++) { g.fillStyle = "#E86A6A"; star(g, 14 + i * 16, 12, 6, "#F0525A"); }
  },
};

/* ------------------------------------------------------------------ primitives */
const FACE = [0.9, 0.86, 1.07, 0.72, 1.0, 0.8];            // +x, -x, +y, -y, +z, -z painted face shading
type BP = { p?: V3; s: V3; c: string; e?: string | false; rot?: V3; flat?: boolean; raw?: boolean; th?: number; map?: THREE.Texture };
const B: React.FC<BP> = ({ p, s, c, e = INK, rot, flat, raw, th = 20, map }) => {
  const T = useT(); const col = raw ? c : T(c);
  return (
    <mesh position={p} rotation={rot}>
      <boxGeometry args={s} />
      {flat || map ? <meshLambertMaterial color={map ? (raw ? "#FFFFFF" : T("#FFFFFF")) : col} map={map} /> : FACE.map((f, i) => <meshLambertMaterial key={i} attach={`material-${i}`} color={mulHex(col, f)} />)}
      {e && <Edges color={e} threshold={th} />}
    </mesh>
  );
};
/** rounded box with an optional inverted-hull outline (sofa, cushions, plastic props) */
const RB: React.FC<{ p?: V3; s: V3; r?: number; c: string; rot?: V3; map?: THREE.Texture; raw?: boolean; hull?: boolean }> = ({ p, s, r = 0.02, c, rot, map, raw, hull }) => {
  const T = useT(); const rr = Math.min(r, Math.min(...s) * 0.49);
  return (
    <group position={p} rotation={rot}>
      <RoundedBox args={s} radius={rr} smoothness={3}><meshLambertMaterial color={map ? T("#FFFFFF") : raw ? c : T(c)} map={map} /></RoundedBox>
      {hull && <RoundedBox args={[s[0] + 0.014, s[1] + 0.014, s[2] + 0.014]} radius={rr + 0.007} smoothness={3}><meshBasicMaterial color={INK} side={THREE.BackSide} /></RoundedBox>}
    </group>
  );
};
const Cy: React.FC<{ p?: V3; r: number; r2?: number; h: number; c: string; e?: string | false; rot?: V3; seg?: number; raw?: boolean; open?: boolean; map?: THREE.Texture }> = ({ p, r, r2, h, c, e = INK, rot, seg = 24, raw, open, map }) => {
  const T = useT(); const col = raw ? c : T(c);
  return (
    <mesh position={p} rotation={rot}>
      <cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} />
      <meshLambertMaterial attach="material-0" color={map ? T("#FFFFFF") : mulHex(col, 0.94)} map={map} side={open ? THREE.DoubleSide : THREE.FrontSide} />
      <meshLambertMaterial attach="material-1" color={mulHex(col, 1.06)} />
      <meshLambertMaterial attach="material-2" color={mulHex(col, 0.75)} />
      {e && <Edges color={e} threshold={30} />}
    </mesh>
  );
};
const Sph: React.FC<{ p?: V3; r: number; c: string; s?: V3; hull?: number; raw?: boolean; rot?: V3; map?: THREE.Texture; seg?: number }> = ({ p, r, c, s, hull, raw, rot, map, seg = 18 }) => {
  const T = useT();
  return (
    <mesh position={p} scale={s} rotation={rot}>
      <sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.66))]} /><meshLambertMaterial color={map ? T("#FFFFFF") : raw ? c : T(c)} map={map} />
      {hull ? <mesh scale={1 + hull}><sphereGeometry args={[r, seg, Math.max(8, Math.round(seg * 0.66))]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh> : null}
    </mesh>
  );
};
const Lathe: React.FC<{ p?: V3; pts: [number, number][]; c: string; rot?: V3; s?: number | V3; e?: string | false; hull?: number; seg?: number; dbl?: boolean; raw?: boolean; map?: THREE.Texture }> = ({ p, pts, c, rot, s, e = INK, hull, seg = 28, dbl, raw, map }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), [JSON.stringify(pts), seg]);
  return (
    <mesh position={p} rotation={rot} scale={s as any} geometry={g}>
      <meshLambertMaterial color={map ? T("#FFFFFF") : raw ? c : T(c)} map={map} side={dbl ? THREE.DoubleSide : THREE.FrontSide} />
      {hull ? <mesh geometry={g} scale={[1 + hull, 1 + hull * 0.4, 1 + hull]} position={[0, -0.002, 0]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh> : null}
      {e && <Edges color={e} threshold={40} />}
    </mesh>
  );
};
const Pl: React.FC<{ p: V3; s: [number, number]; c?: string; rot?: V3; map?: THREE.Texture; raw?: boolean; e?: string | false; dbl?: boolean; round?: boolean }> = ({ p, s, c = "#FFFFFF", rot, map, raw, e = false, dbl, round }) => {
  const T = useT();
  return (
    <mesh position={p} rotation={rot}>
      {round ? <circleGeometry args={[s[0] / 2, 32]} /> : <planeGeometry args={s} />}
      <meshLambertMaterial color={raw ? c : T(c)} map={map} side={dbl ? THREE.DoubleSide : THREE.FrontSide} />
      {e && <Edges color={e} threshold={10} />}
    </mesh>
  );
};
/** emissive / unlit plane (screens, sky, bulbs) - never tinted */
const Glow: React.FC<{ p: V3; s: [number, number]; c?: string; rot?: V3; o?: number; add?: boolean; map?: THREE.Texture; round?: boolean }> = ({ p, s, c = "#FFFFFF", rot, o = 1, add, map, round }) => (
  <mesh position={p} rotation={rot}>
    {round ? <circleGeometry args={[s[0] / 2, 32]} /> : <planeGeometry args={s} />}
    <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={o < 1 || add} opacity={o} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={!add && o >= 1} />
  </mesh>
);
/** soft additive halo (radial) */
const Halo: React.FC<{ p: V3; s: number; c: string; o: number; rot?: V3 }> = ({ p, s, c, o, rot }) => <Glow p={p} s={[s, s]} c={c} o={o} add rot={rot} map={tex("radial", 128, 128, P.radial)} />;
/** painted round light pool (additive) */
const Pool: React.FC<{ p: V3; s: [number, number]; color: RGB; k: number; rot?: V3 }> = ({ p, s, color, k, rot = [-PI / 2, 0, 0] }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial map={tex("radial", 128, 128, P.radial)} color={toHex(color[0], color[1], color[2])} transparent opacity={Math.min(1, k)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
  </mesh>
);
/** painted shadow / AO (normal blend, dark): 'lin' = dark at the plane's local top edge, 'rad' = soft blob */
const Shade: React.FC<{ p: V3; s: [number, number]; k?: number; rot?: V3; kind?: "lin" | "rad"; c?: string }> = ({ p, s, k = 0.3, rot, kind = "lin", c = "#120E24" }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial map={kind === "lin" ? tex("lin", 8, 64, P.lin) : tex("radial", 128, 128, P.radial)} color={c} transparent opacity={k} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
  </mesh>
);
const FLOOR_ROT: V3 = [-PI / 2, 0, 0];
const Blob: React.FC<{ p: [number, number]; s: [number, number]; k?: number; y?: number; ry?: number }> = ({ p, s, k = 0.4, y = 0.004, ry = 0 }) => <Shade p={[p[0], y, p[1]]} s={s} k={k} kind="rad" rot={[-PI / 2, 0, ry]} />;
const Tube: React.FC<{ pts: V3[]; r: number; c: string; seg?: number; raw?: boolean; basic?: boolean; o?: number }> = ({ pts, r, c, seg = 32, raw, basic, o = 1 }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 6), [JSON.stringify(pts), r, seg]);
  return <mesh geometry={g}>{basic ? <meshBasicMaterial color={c} toneMapped={false} transparent={o < 1} opacity={o} /> : <meshLambertMaterial color={raw ? c : T(c)} />}</mesh>;
};
const Flat: React.FC<{ p?: V3; shape: THREE.Shape; c: string; rot?: V3; s?: number | V3; depth?: number; e?: string | false; side?: string }> = ({ p, shape, c, rot, s = 1, depth = 0.006, e = INK, side }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }), [shape, depth]);
  return <mesh geometry={g} position={p} rotation={rot} scale={s as any}><meshLambertMaterial attach="material-0" color={T(c)} side={THREE.DoubleSide} /><meshLambertMaterial attach="material-1" color={T(side ?? mulHex(c, 0.78))} />{e && <Edges color={e} threshold={30} />}</mesh>;
};
/** groups glued to the side walls: local +x runs along the wall (viewer's right), local +z points into the room */
const OnLeft: React.FC<{ z: number; x?: number; children?: React.ReactNode }> = ({ z, x = -3, children }) => <group position={[x, 0, z]} rotation={[0, PI / 2, 0]}>{children}</group>;
const OnRight: React.FC<{ z: number; x?: number; children?: React.ReactNode }> = ({ z, x = 3, children }) => <group position={[x, 0, z]} rotation={[0, -PI / 2, 0]}>{children}</group>;
/** wall box with its own per-face colours (+x face = cx) - used for the double-sided right wall */
const WallBox: React.FC<{ p: V3; s: V3; c: string; cx?: string }> = ({ p, s, c, cx }) => (
  <mesh position={p}><boxGeometry args={s} />{[cx ?? c, c, mulHex(c, 0.9), c, c, c].map((col, i) => <meshLambertMaterial key={i} attach={`material-${i}`} color={col} />)}</mesh>
);

/* ---- shapes (module level, built once) ---- */
const BOARD = (() => { const s = new THREE.Shape(); s.moveTo(-0.62, -0.17); s.lineTo(0.15, -0.17); s.bezierCurveTo(0.45, -0.17, 0.62, -0.06, 0.64, 0); s.bezierCurveTo(0.62, 0.06, 0.45, 0.17, 0.15, 0.17); s.lineTo(-0.62, 0.17); s.quadraticCurveTo(-0.66, 0.17, -0.66, 0.13); s.lineTo(-0.66, -0.13); s.quadraticCurveTo(-0.66, -0.17, -0.62, -0.17); return s; })();
const ironShape = (k: number) => { const s = new THREE.Shape(); s.moveTo(-0.07 * k, -0.05 * k); s.lineTo(0.03 * k, -0.05 * k); s.quadraticCurveTo(0.1 * k, -0.035 * k, 0.125 * k, 0); s.quadraticCurveTo(0.1 * k, 0.035 * k, 0.03 * k, 0.05 * k); s.lineTo(-0.07 * k, 0.05 * k); s.quadraticCurveTo(-0.08 * k, 0.05 * k, -0.08 * k, 0.04 * k); s.lineTo(-0.08 * k, -0.04 * k); s.quadraticCurveTo(-0.08 * k, -0.05 * k, -0.07 * k, -0.05 * k); return s; };
const SOLE = ironShape(1), SOLE_BODY = ironShape(0.86);
/** monstera leaf: heart-ish blade with 3 slits per side (base at origin, tip at +y = 1) */
const leafShape = (seed: number) => {
  const r = rng(seed); const s = new THREE.Shape(); const N = 44;
  const cutsR = [0.3 + r() * 0.05, 0.5 + r() * 0.05, 0.7 + r() * 0.04], cutsL = [0.26 + r() * 0.05, 0.46 + r() * 0.05, 0.66 + r() * 0.05];
  const wb = (t: number) => 0.5 * Math.pow(Math.sin(PI * Math.min(1, t * 0.93 + 0.07)), 0.7) * (t < 0.12 ? 0.6 + t * 3.3 : 1);
  const cut = (t: number, cuts: number[]) => (cuts.some((c) => Math.abs(t - c) < 0.022) ? 0.22 : 1);
  s.moveTo(0, 0);
  for (let i = 1; i <= N; i++) { const t = i / N; s.lineTo(wb(t) * cut(t, cutsR), t); }
  for (let i = N - 1; i >= 1; i--) { const t = i / N; s.lineTo(-wb(t) * cut(t, cutsL), t); }
  s.closePath(); return s;
};
const LEAVES = Array.from({ length: 4 }, (_, i) => leafShape(40 + i));
const snakeShape = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.55, 0.6, 0, 1); s.quadraticCurveTo(0.55, 0.6, 0.5, 0); s.closePath(); return s; })();

/* ---- animated bits ---- */
const Puffs: React.FC<{ p: V3; t: number; n?: number; h?: number; r?: number; seed?: number; op?: number; c?: string }> = ({ p, t, n = 7, h = 0.4, r = 0.03, seed = 1, op = 0.5, c = "#F4F0FF" }) => {
  const tt = step(t, 15);
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const ph = (tt * 0.55 + i / n + seed * 0.13) % 1;
        return (
          <mesh key={i} position={[Math.sin(ph * 7 + i * 1.7) * 0.035 + ph * 0.05, ph * h, Math.cos(i * 2.1) * 0.015]} scale={r * (0.6 + ph * 1.6)}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={c} transparent opacity={op * Math.sin(ph * PI)} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ================================================================== reusable props (exported) */
export const Mug: React.FC<{ p: V3; c: string; ry?: number; fill?: string; marsh?: boolean }> = ({ p, c, ry = 0, fill, marsh }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Lathe pts={[[0, 0], [0.038, 0], [0.041, 0.095], [0.036, 0.095], [0.034, 0.01], [0, 0.01]]} c={c} hull={0.06} dbl />
    <Cy p={[0.046, 0.048, 0]} r={0.024} h={0.012} c={c} rot={[PI / 2, 0, 0]} e={INK} />
    {fill && <Cy p={[0, 0.08, 0]} r={0.034} h={0.004} c={fill} e={false} />}
    {marsh && [0, 1, 2].map((i) => <B key={i} p={[Math.cos(i * 2.1) * 0.014, 0.085, Math.sin(i * 2.1) * 0.014]} s={[0.012, 0.01, 0.012]} c="#FBF4F0" e={false} rot={[0, i, 0]} />)}
  </group>
);
const MugRing: React.FC<{ p: V3; r?: number }> = ({ p, r = 0.038 }) => (
  <mesh position={p} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[r - 0.004, r, 28]} /><meshBasicMaterial color="#3A2418" transparent opacity={0.35} depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} /></mesh>
);
export const GamePad: React.FC<{ p: V3; ry?: number; c?: string }> = ({ p, ry = 0, c = "#2B2A3A" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.016, 0]} s={[0.12, 0.03, 0.06]} r={0.012} c={c} hull />
    <Sph p={[-0.052, 0.014, 0.026]} r={0.026} s={[1, 0.62, 1.1]} c={c} hull={0.08} />
    <Sph p={[0.052, 0.014, 0.026]} r={0.026} s={[1, 0.62, 1.1]} c={c} hull={0.08} />
    <Cy p={[-0.024, 0.036, 0.008]} r={0.009} h={0.012} c="#4A4A5A" e={false} />
    <Cy p={[0.02, 0.036, 0.018]} r={0.009} h={0.012} c="#4A4A5A" e={false} />
    {(["#E86A6A", "#5BA6E0", "#6FBF5A", "#F2C14E"] as string[]).map((bc, i) => <Sph key={i} p={[0.042 + [0, 0.009, 0, -0.009][i], 0.033, -0.006 + [-0.009, 0, 0.009, 0][i]]} r={0.0045} c={bc} />)}
    <B p={[-0.045, 0.032, -0.006]} s={[0.022, 0.004, 0.007]} c="#4A4A5A" e={false} />
    <B p={[-0.045, 0.032, -0.006]} s={[0.007, 0.004, 0.022]} c="#4A4A5A" e={false} />
  </group>
);
export const RedHeadphones: React.FC<{ p: V3; ry?: number; state?: "broken" | "taped" }> = ({ p, ry = 0, state = "broken" }) => {
  const arc = (a0: number, a1: number, dx = 0, dy = 0): V3[] => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return [Math.cos(a) * 0.085 + dx, Math.sin(a) * 0.085 + dy, 0]; });
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <group position={[0, 0.03, 0]} rotation={[-PI / 2 + 0.12, 0, 0]}>
        {state === "taped" ? <Tube pts={arc(0, PI)} r={0.008} c="#D9483E" /> : <><Tube pts={arc(0, PI * 0.47)} r={0.008} c="#D9483E" /><Tube pts={arc(PI * 0.55, PI, -0.006, -0.008)} r={0.008} c="#D9483E" /></>}
        {state === "taped" && <><B p={[0, 0.085, 0]} s={[0.04, 0.012, 0.02]} c="#5B8FD9" rot={[0, 0, 0.6]} e={false} /><B p={[0, 0.085, 0]} s={[0.04, 0.012, 0.02]} c="#5B8FD9" rot={[0, 0, -0.6]} e={false} /></>}
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.085, -0.012, 0]}>
            <Cy r={0.042} h={0.03} c="#D9483E" rot={[0, 0, PI / 2]} />
            <Cy p={[-sd * 0.02, 0, 0]} r={0.036} h={0.012} c="#2B2A3A" rot={[0, 0, PI / 2]} e={false} />
            <Sph p={[sd * 0.016, 0.012, 0]} r={0.008} c="#FFD9D0" />
          </group>
        ))}
      </group>
    </group>
  );
};
export const LunchBox: React.FC<{ p: V3; ry?: number; open?: boolean }> = ({ p, ry = 0, open = true }) => {
  const C = "#7DB4E0", In = mulHex(C, 0.68);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0.004, 0]} s={[0.24, 0.008, 0.16]} c={C} />
      <B p={[0, 0.045, 0.077]} s={[0.24, 0.09, 0.006]} c={C} />
      <B p={[0, 0.045, -0.077]} s={[0.24, 0.09, 0.006]} c={C} />
      <B p={[0.117, 0.045, 0]} s={[0.006, 0.09, 0.148]} c={C} />
      <B p={[-0.117, 0.045, 0]} s={[0.006, 0.09, 0.148]} c={C} />
      <Pl p={[0, 0.0085, 0]} s={[0.228, 0.148]} c={In} rot={FLOOR_ROT} />
      <Pl p={[0, 0.05, 0.0805]} s={[0.07, 0.05]} map={tex("dino", 96, 96, P.dino)} />
      <B p={[0, 0.07, 0.083]} s={[0.04, 0.02, 0.008]} c="#F4F0E6" />
      {open && <B p={[-0.05, 0.014, 0.01]} s={[0.1, 0.01, 0.1]} c="#F4F0E6" e={false} rot={[0, 0.2, 0]} />}
      <group position={[0, 0.09, -0.08]} rotation={[open ? -1.95 : 0, 0, 0]}>
        <B p={[0, 0.01, 0.08]} s={[0.246, 0.02, 0.166]} c={C} />
        <Pl p={[0, 0.0205, 0.08]} s={[0.09, 0.09]} rot={FLOOR_ROT} map={tex("dino", 96, 96, P.dino)} />
        <Tube pts={[[-0.05, 0.02, 0.08], [-0.04, 0.045, 0.08], [0.04, 0.045, 0.08], [0.05, 0.02, 0.08]]} r={0.006} c="#5B8FD9" seg={12} />
      </group>
    </group>
  );
};
export const Apple: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Sph p={[0, 0.038, 0]} r={0.04} s={[1, 0.92, 1]} c="#D9483E" hull={0.06} />
    <Cy p={[0, 0.082, 0]} r={0.003} h={0.022} c="#5A3A2A" e={false} rot={[0, 0, 0.2]} />
    <Sph p={[0.012, 0.086, 0]} r={0.012} s={[1, 0.35, 0.6]} c="#6FBF5A" rot={[0, 0, 0.5]} />
  </group>
);
export const Scissors: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0.05, 0.004, 0.006]} s={[0.1, 0.004, 0.012]} c="#C9CDD6" rot={[0, 0.12, 0]} e={INK} />
    <B p={[0.05, 0.008, -0.006]} s={[0.1, 0.004, 0.012]} c="#B8BCC8" rot={[0, -0.12, 0]} e={INK} />
    <mesh position={[-0.022, 0.005, 0.02]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.018, 0.006, 6, 16]} /><Lam c={"#E8823A"} /></mesh>
    <mesh position={[-0.022, 0.005, -0.02]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.018, 0.006, 6, 16]} /><Lam c={"#E8823A"} /></mesh>
  </group>
);
export const TapeRoll: React.FC<{ p: V3; c?: string }> = ({ p, c = "#5B8FD9" }) => (
  <group position={p}>
    <mesh position={[0, 0.013, 0]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.036, 0.013, 8, 24]} /><Lam c={c} /></mesh>
    <Cy p={[0, 0.013, 0]} r={0.024} h={0.024} c="#C9A36B" open e={false} />
    <B p={[0.05, 0.002, 0.012]} s={[0.04, 0.002, 0.018]} c={c} e={false} rot={[0, 0.3, 0]} />
  </group>
);
export const FoldedNote: React.FC<{ p: V3; ry?: number; pen?: boolean }> = ({ p, ry = 0, pen = true }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.003, 0]} s={[0.09, 0.006, 0.065]} c="#FDFDF8" e={INK} />
    <Pl p={[0, 0.0065, 0]} s={[0.086, 0.061]} rot={FLOOR_ROT} map={tex("note", 128, 96, P.note)} />
    {pen && <group position={[0.09, 0.006, 0.01]} rotation={[0, 0.5, PI / 2]}><Cy r={0.0045} h={0.13} c="#2E4A8A" /><Cy p={[0, 0.07, 0]} r={0.0045} r2={0.001} h={0.012} c="#C9CDD6" e={false} /></group>}
  </group>
);
export const SandwichBag: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.016, 0]} s={[0.1, 0.03, 0.1]} r={0.012} c="#E8C38A" />
    <RB p={[0, 0.018, 0]} s={[0.092, 0.02, 0.092]} r={0.008} c="#F2D9A0" />
    <mesh position={[0, 0.018, 0]}><boxGeometry args={[0.13, 0.036, 0.12]} /><meshBasicMaterial color="#EAF2F8" transparent opacity={0.28} depthWrite={false} /></mesh>
    <B p={[0, 0.018, 0.06]} s={[0.13, 0.036, 0.004]} c="#5B8FD9" e={false} />
  </group>
);
export const SteamIron: React.FC<{ p: V3; ry?: number; up?: boolean }> = ({ p, ry = 0, up }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <group position={[0, up ? 0.08 : 0, 0]} rotation={[0, 0, up ? PI / 2 : 0]}>
      <Flat shape={SOLE} depth={0.012} c="#D8DCE4" rot={[-PI / 2, 0, 0]} />
      <Flat p={[0.006, 0.012, 0]} shape={SOLE_BODY} depth={0.042} c="#7FC2D8" rot={[-PI / 2, 0, 0]} />
      <Tube pts={[[-0.06, 0.05, 0], [-0.052, 0.1, 0], [0.015, 0.104, 0], [0.06, 0.055, 0]]} r={0.011} c="#F4F2EE" seg={16} />
      <Cy p={[-0.02, 0.06, 0]} r={0.014} h={0.01} c="#F4F2EE" />
      <Sph p={[0.035, 0.06, 0.03]} r={0.006} c="#5BA6E0" />
      <Cy p={[-0.085, 0.03, 0]} r={0.008} h={0.02} c="#2B2A3A" rot={[0, 0, PI / 2]} e={false} />
    </group>
  </group>
);
/** your white school shirt laid on the board (navy collar), children of the board top */
const BoardShirt: React.FC = () => (
  <group position={[0.06, 0.031, 0]}>
    <B p={[0, 0.004, 0]} s={[0.56, 0.008, 0.3]} c="#F4F2EE" e={INK} />
    <B p={[-0.06, -0.06, 0.176]} s={[0.17, 0.17, 0.008]} c="#E9E7E2" rot={[0.14, 0, 0]} e={INK} />
    <B p={[-0.06, -0.06, -0.176]} s={[0.17, 0.17, 0.008]} c="#E9E7E2" rot={[-0.14, 0, 0]} e={INK} />
    <B p={[0.25, 0.012, 0.05]} s={[0.07, 0.008, 0.09]} c="#2E3A6A" rot={[0, 0.5, 0]} />
    <B p={[0.25, 0.012, -0.05]} s={[0.07, 0.008, 0.09]} c="#2E3A6A" rot={[0, -0.5, 0]} />
    <B p={[0.29, 0.011, 0]} s={[0.025, 0.01, 0.14]} c="#2E3A6A" />
    <B p={[0.0, 0.009, 0]} s={[0.46, 0.002, 0.012]} c="#DCD8D0" e={false} />
    {[-0.16, -0.06, 0.04, 0.14].map((x) => <Cy key={x} p={[x, 0.0105, 0]} r={0.006} h={0.003} c="#C9C6D6" e={false} />)}
    <B p={[0.12, 0.009, 0.08]} s={[0.07, 0.002, 0.07]} c="#E4E1DA" e={INKB} />
  </group>
);
export const IroningBoard: React.FC<{ p: V3; ry?: number; folded?: boolean; children?: React.ReactNode }> = ({ p, ry = 0, folded, children }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.ExtrudeGeometry(BOARD, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }), []);
  const cover = tex("cover", 128, 128, P.cover, [6, 6]);
  const M = "#6E6A7A";
  const top = (
    <mesh geometry={g} rotation={[-PI / 2, 0, 0]}>
      <meshLambertMaterial attach="material-0" color={T("#FFFFFF")} map={cover} />
      <meshLambertMaterial attach="material-1" color={T("#A89F92")} />
      <Edges color={INK} threshold={30} />
    </mesh>
  );
  if (folded) {
    const a = PI / 2 - 0.12;
    return (
      <group position={p} rotation={[0, ry, 0]}>
        <group position={[0, 0.66 * Math.sin(a) + 0.02, 0]} rotation={[0, 0, a]}>
          {top}
          {[-0.11, 0.11].map((z) => <B key={z} p={[-0.05, -0.03, z]} s={[1.0, 0.016, 0.016]} c={M} />)}
          {[-0.08, 0.08].map((z) => <B key={"b" + z} p={[0.02, -0.05, z]} s={[0.95, 0.016, 0.016]} c={mulHex(M, 0.9)} />)}
          <B p={[-0.72, 0.015, 0]} s={[0.12, 0.01, 0.2]} c="#B8BCC8" />
        </group>
      </group>
    );
  }
  const leg = (sg: number, z: number) => <B key={`${sg}${z}`} p={[-0.08, 0.4, z]} s={[0.022, 1.0, 0.022]} c={sg > 0 ? M : mulHex(M, 0.88)} rot={[0, 0, sg * 0.6435]} />;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <group position={[0, 0.82, 0]}>{top}{children}</group>
      <B p={[-0.05, 0.81, 0]} s={[1.05, 0.012, 0.28]} c="#8E8A9A" e={false} />
      {leg(-1, 0.13)}{leg(-1, -0.13)}{leg(1, 0.1)}{leg(1, -0.1)}
      <Cy p={[-0.08, 0.4, 0]} r={0.012} h={0.3} c="#C9CDD6" rot={[PI / 2, 0, 0]} />
      {[-0.38, 0.22].map((x, i) => <B key={x} p={[x, 0.012, 0]} s={[0.025, 0.022, i ? 0.24 : 0.3]} c={M} />)}
      {[-0.38, 0.22].flatMap((x, i) => [-1, 1].map((sd) => <Cy key={`${x}${sd}`} p={[x, 0.012, sd * (i ? 0.12 : 0.15)]} r={0.016} h={0.024} c="#2B2A3A" rot={[PI / 2, 0, 0]} e={false} />))}
      <B p={[-0.74, 0.845, 0]} s={[0.13, 0.008, 0.2]} c="#B8BCC8" />
      {[-0.06, 0.06].map((z) => <B key={z} p={[-0.7, 0.835, z]} s={[0.012, 0.02, 0.012]} c="#B8BCC8" e={false} />)}
    </group>
  );
};
export const LaundryBasket: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Cy p={[0, 0.16, 0]} r={0.23} r2={0.27} h={0.32} c="#C9A36B" open seg={28} map={tex("weave", 128, 128, P.weave, [6, 2])} />
    <Cy p={[0, 0.01, 0]} r={0.23} h={0.02} c="#A8844A" e={false} />
    <mesh position={[0, 0.322, 0]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.272, 0.014, 6, 32]} /><Lam c={"#A8844A"} /></mesh>
    {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.26, 0.27, 0]} s={[0.02, 0.04, 0.1]} c="#2a1620" e={false} />)}
    <RB p={[-0.04, 0.3, 0.02]} s={[0.3, 0.06, 0.22]} r={0.025} c="#F4F0E6" hull rot={[0, 0.2, 0.04]} />
    <RB p={[0.05, 0.35, -0.03]} s={[0.26, 0.05, 0.2]} r={0.022} c="#9CC3D5" hull rot={[0, -0.3, -0.05]} />
    <RB p={[0.0, 0.39, 0.0]} s={[0.22, 0.045, 0.17]} r={0.02} c="#E8B7A0" hull rot={[0, 0.5, 0.03]} />
    <Sph p={[0.14, 0.42, 0.08]} r={0.03} s={[1.6, 0.6, 0.8]} c="#F2C14E" rot={[0, 0.6, 0]} />
    <Sph p={[0.12, 0.43, 0.13]} r={0.028} s={[1.5, 0.6, 0.8]} c="#5BA6E0" rot={[0, 1.1, 0]} />
    <B p={[-0.2, 0.33, -0.18]} s={[0.12, 0.16, 0.012]} c="#F4F0E6" rot={[0.3, 0.6, 0.2]} />
  </group>
);
/** the ginger loaf cat (asleep): breathing, optional tail curl / ear twitch / stretch, all driven by t */
export const GingerCat: React.FC<{ p: V3; ry?: number; t?: number; tailAt?: number; earAt?: number; stretchAt?: number; s?: number }> = ({ p, ry = 0, t = 0, tailAt = -1, earAt = -1, stretchAt = -1, s = 1 }) => {
  const O = "#E09A4E", S = "#C77A3A", Cr = "#F4E2C8", T = useT();
  const tt = step(t, 15);
  const br = 1 + 0.025 * Math.sin(tt * 2.4);
  const st = stretchAt >= 0 ? sm((tt - stretchAt) / 0.6) : 0;
  const curl = tailAt >= 0 ? sm((tt - tailAt) / 0.5) : 0;
  const tw = earAt >= 0 && tt >= earAt && tt < earAt + 0.2 ? 0.55 : 0;
  const tail: V3[] = [[-0.15 - 0.04 * st, 0.05, 0.06], [-0.12 - 0.04 * st, 0.02, 0.12], [0.0, 0.016, 0.14], [0.1, 0.02, 0.125 - 0.03 * curl], [0.15 + 0.02 * curl, 0.03 + 0.035 * curl, 0.085 - 0.045 * curl]];
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Sph p={[0, 0.1, 0]} r={1} s={[0.17 * (1 + 0.25 * st), 0.1 * br * (1 - 0.2 * st), 0.11]} c={O} hull={0.05} seg={22} />
      {[-0.1, -0.045, 0.01, 0.065].map((x, i) => { const k = Math.sqrt(Math.max(0.05, 1 - (x / 0.17) ** 2)); return <mesh key={i} position={[x * (1 + 0.25 * st), 0.1, 0]} rotation={[0, PI / 2, 0]} scale={[0.11 * k * 1.02, 0.1 * br * k * 1.02 * (1 - 0.2 * st), 1]}><torusGeometry args={[1, 0.08, 4, 18, PI]} /><meshLambertMaterial color={T(S)} /></mesh>; })}
      <Tube pts={tail} r={0.02} c={O} seg={20} />
      <Sph p={tail[4]} r={0.021} c={S} />
      {[-1, 1].map((sd) => <Sph key={sd} p={[0.15 + 0.04 * st, 0.022, sd * 0.045]} r={0.026} s={[1.4, 0.7, 1]} c={Cr} hull={0.06} />)}
      <group position={[0.15 + 0.07 * st, 0.15 + 0.05 * st, 0]}>
        <Sph r={0.072} s={[1, 0.92, 1.06]} c={O} hull={0.05} seg={20} />
        <Sph p={[0.05, -0.022, 0]} r={0.032} s={[0.9, 0.8, 1.2]} c={Cr} />
        <Sph p={[0.074, -0.006, 0]} r={0.008} c="#E58A8A" />
        {[-1, 1].map((sd) => <mesh key={sd} position={[0.06, 0.012, sd * 0.03]} rotation={[0, PI / 2, PI]}><torusGeometry args={[0.013, 0.0028, 4, 10, PI]} /><meshBasicMaterial color={INK} /></mesh>)}
        {[-1, 1].map((sd) => (
          <group key={sd} position={[-0.005, 0.058, sd * 0.04]} rotation={[sd * (0.35 + (sd > 0 ? tw : 0)), 0, 0]}>
            <mesh><coneGeometry args={[0.028, 0.05, 4]} /><meshLambertMaterial color={T(O)} /></mesh>
            <mesh position={[0.008, -0.004, 0]}><coneGeometry args={[0.016, 0.034, 4]} /><meshLambertMaterial color={T("#E8A0A0")} /></mesh>
          </group>
        ))}
        {[-0.016, 0, 0.016].map((z) => <B key={z} p={[0.02, 0.066, z]} s={[0.03, 0.004, 0.006]} c={S} e={false} rot={[0, 0, -0.5]} />)}
        {[-1, 1].map((sd) => <B key={"w" + sd} p={[0.07, -0.018, sd * 0.045]} s={[0.002, 0.002, 0.05]} c="#FBF4EC" e={false} rot={[0, sd * 0.3, 0]} />)}
      </group>
    </group>
  );
};
export const CatBed: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.055, 0]} rotation={[-PI / 2, 0, 0]} scale={[1, 0.85, 1]}><torusGeometry args={[0.2, 0.06, 10, 28]} /><Lam c={"#B65A6A"} /></mesh>
    <Cy p={[0, 0.03, 0]} r={0.2} h={0.05} c="#E8B7A0" e={INK} />
    <Shade p={[0, 0.056, 0]} s={[0.3, 0.26]} k={0.25} kind="rad" rot={FLOOR_ROT} />
  </group>
);
export const MrEars: React.FC<{ p: V3; ry?: number; lying?: boolean }> = ({ p, ry = 0, lying }) => {
  const C = "#B8B4C4";
  return (
    <group position={p} rotation={[0, ry, lying ? 1.3 : 0]}>
      <Sph p={[0, 0.06, 0]} r={0.06} s={[1, 1.05, 0.9]} c={C} hull={0.06} />
      <Sph p={[0, 0.15, 0.01]} r={0.048} c={C} hull={0.06} />
      <Sph p={[-0.02, 0.235, 0]} r={0.016} s={[1, 3.4, 0.7]} c={C} hull={0.08} rot={[0, 0, 0.18]} />
      <Sph p={[-0.02, 0.24, 0.006]} r={0.008} s={[1, 3.0, 0.5]} c="#F2B6C4" rot={[0, 0, 0.18]} />
      <Cy p={[0.024, 0.192, 0]} r={0.012} h={0.02} c={C} rot={[0, 0, -0.4]} />
      {[-1, 1].map((sd) => <Sph key={sd} p={[sd * 0.017, 0.158, 0.045]} r={0.006} c="#2B2A3A" />)}
      <Sph p={[0, 0.142, 0.054]} r={0.007} c="#E58A9A" />
      {[-1, 1].map((sd) => <Sph key={"a" + sd} p={[sd * 0.058, 0.07, 0.02]} r={0.02} s={[0.8, 1.4, 0.8]} c={C} />)}
      {[-1, 1].map((sd) => <Sph key={"f" + sd} p={[sd * 0.03, 0.012, 0.04]} r={0.022} s={[1, 0.6, 1.3]} c={C} />)}
      <B p={[0.03, 0.08, 0.052]} s={[0.025, 0.02, 0.004]} c="#E86A6A" e={false} rot={[0, 0, 0.3]} />
    </group>
  );
};
export const ToyBlock: React.FC<{ p: V3; c: string; ry?: number; rz?: number }> = ({ p, c, ry = 0, rz = 0 }) => (
  <group position={p} rotation={[0, ry, rz]}>
    <B s={[0.08, 0.08, 0.08]} c={c} />
    <B p={[0, 0, 0.041]} s={[0.04, 0.04, 0.002]} c={mulHex(c, 0.75)} e={false} />
    <B p={[0, 0.041, 0]} s={[0.04, 0.002, 0.04]} c="#FBF8F0" e={false} />
  </group>
);
export const Slipper: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.012, 0]} s={[0.1, 0.024, 0.26]} r={0.01} c="#5E5A66" hull />
    <Sph p={[0, 0.026, 0.05]} r={0.05} s={[1.05, 0.7, 1.5]} c="#8D8A94" hull={0.05} />
    <Pl p={[0, 0.0245, -0.06]} s={[0.07, 0.11]} c="#C9C6D0" rot={FLOOR_ROT} />
  </group>
);
export const Pillow: React.FC<{ p: V3; c: string; rot?: V3; map?: THREE.Texture; s?: number }> = ({ p, c, rot, map, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Sph r={1} s={[0.2, 0.19, 0.07]} c={c} map={map} hull={0.06} seg={20} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Sph key={i} p={[a * 0.17, b * 0.16, 0]} r={0.025} s={[1, 1, 0.5]} c={c} map={map} />)}
    <mesh position={[0, 0, 0.069]} rotation={[0, 0, 0]}><circleGeometry args={[0.012, 10]} /><meshBasicMaterial color={mulHex(c, 0.6)} /></mesh>
  </group>
);
export const Monstera: React.FC<{ p: V3 }> = ({ p }) => {
  const r = rng(55);
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const yaw = -0.25 + (i / 7) * (PI / 2 + 0.5) + (r() - 0.5) * 0.2, d = 0.12 + r() * 0.18, h = 0.55 + r() * 0.85, el = 0.25 + r() * 0.6, sc = 0.32 + r() * 0.16;
    return { yaw, d, h, el, sc, shape: LEAVES[i % 4], col: ["#3F7A4E", "#4E8A5A", "#35694A", "#5A9A62"][i % 4] };
  });
  return (
    <group position={p}>
      <Cy p={[0, 0.19, 0]} r={0.2} r2={0.24} h={0.38} c="#C9A36B" map={tex("weaveDark", 128, 128, P.weaveDark, [6, 2])} />
      <mesh position={[0, 0.38, 0]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.24, 0.016, 6, 28]} /><Lam c={"#6E5038"} /></mesh>
      <Cy p={[0, 0.37, 0]} r={0.225} h={0.012} c="#3A2A22" e={false} />
      {leaves.map((L, i) => {
        const bx = Math.sin(L.yaw) * L.d, bz = Math.cos(L.yaw) * L.d;
        return (
          <group key={i}>
            <Tube pts={[[0, 0.37, 0], [bx * 0.3, 0.37 + (L.h - 0.37) * 0.55, bz * 0.3], [bx, L.h, bz]]} r={0.008} c="#4E7A44" seg={12} />
            <group position={[bx, L.h, bz]} rotation={[0, L.yaw, 0]}>
              <Flat shape={L.shape} c={L.col} side="#2E5A3A" rot={[PI / 2 - L.el, 0, 0]} s={L.sc} depth={0.01} />
            </group>
          </group>
        );
      })}
    </group>
  );
};
export const Pouffe: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cy p={[0, 0.16, 0]} r={0.26} r2={0.25} h={0.3} c="#D9A07A" seg={32} />
    <Cy p={[0, 0.33, 0]} r={0.25} r2={0.23} h={0.05} c="#E7C79A" seg={32} map={tex("knitTop", 128, 128, P.knitTop, [4, 1])} />
    <Pl p={[0, 0.3555, 0]} s={[0.46, 0.46]} round rot={FLOOR_ROT} map={tex("knitTop", 128, 128, P.knitTop, [3, 3])} />
    {[0.02, 0.31].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.258, 0.01, 6, 32]} /><Lam c={"#B67A56"} /></mesh>)}
    <Sph p={[0, 0.36, 0]} r={0.02} s={[1, 0.5, 1]} c="#B67A56" />
  </group>
);
export const WallSocket: React.FC<{ p: V3; rot?: V3; plugs?: number }> = ({ p, rot, plugs = 1 }) => (
  <group position={p} rotation={rot}>
    <B p={[0, 0, 0.005]} s={[0.14, 0.08, 0.01]} c="#E8E4DC" />
    {[-0.034, 0.034].map((x, i) => (
      <group key={x}>
        <Cy p={[x, 0, 0.011]} r={0.016} h={0.002} c="#D2CDC2" e={false} rot={[PI / 2, 0, 0]} />
        {i < plugs ? <B p={[x, -0.004, 0.026]} s={[0.026, 0.034, 0.03]} c="#F4F2EE" /> : null}
      </group>
    ))}
  </group>
);
export const LightSwitch: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => (
  <group position={p} rotation={rot}>
    <B p={[0, 0, 0.005]} s={[0.08, 0.08, 0.01]} c="#E8E4DC" />
    <B p={[0, 0.008, 0.012]} s={[0.022, 0.034, 0.008]} c="#F4F2EE" rot={[-0.2, 0, 0]} />
  </group>
);
/** framed picture: frame box + mat + painted photo + glass sheen */
export const PictureFrame: React.FC<{ p: V3; w: number; h: number; frame: string; map: THREE.Texture; b?: number; mat?: number; rz?: number; d?: number; rot?: V3 }> = ({ p, w, h, frame, map, b = 0.03, mat = 0.02, rz = 0, d = 0.025, rot }) => (
  <group position={p} rotation={rot}>
    <group rotation={[0, 0, rz]}>
      <B p={[0, 0, d / 2]} s={[w, h, d]} c={frame} />
      <B p={[0, 0, d + 0.002]} s={[w - b * 1.2, h - b * 1.2, 0.004]} c={mulHex(frame, 1.12)} e={false} />
      <Pl p={[0, 0, d + 0.0045]} s={[w - 2 * b, h - 2 * b]} c="#F4F0E6" />
      <Pl p={[0, 0, d + 0.005]} s={[w - 2 * b - 2 * mat, h - 2 * b - 2 * mat]} map={map} />
      <Glow p={[w * 0.12, h * 0.05, d + 0.006]} s={[w * 0.16, h * 0.95]} rot={[0, 0, -0.45]} o={0.06} add />
    </group>
  </group>
);
export const WallClock: React.FC<{ p: V3; rot?: V3; h: number; m: number; t: number; r?: number }> = ({ p, rot, h, m, t, r = 0.13 }) => {
  const ha = ((h % 12) + m / 60) * PI / 6, ma = m * PI / 30, sa = Math.floor(t) * PI / 30;
  const hand = (a: number, len: number, wd: number, c: string, z: number) => <group rotation={[0, 0, -a]} position={[0, 0, z]}><B p={[0, len / 2 - 0.01, 0]} s={[wd, len, 0.003]} c={c} e={false} raw /></group>;
  return (
    <group position={p} rotation={rot}>
      <Cy p={[0, 0, 0.018]} r={r + 0.012} h={0.036} c="#3E3A50" rot={[PI / 2, 0, 0]} />
      <Pl p={[0, 0, 0.0365]} s={[r * 2, r * 2]} round map={tex("clock", 128, 128, P.clock)} />
      {hand(ha, r * 0.55, 0.012, "#2B2A3A", 0.04)}
      {hand(ma, r * 0.82, 0.008, "#2B2A3A", 0.042)}
      {hand(sa, r * 0.86, 0.003, "#D9483E", 0.044)}
      <Cy p={[0, 0, 0.046]} r={0.008} h={0.004} c="#2B2A3A" rot={[PI / 2, 0, 0]} e={false} />
      <Glow p={[-r * 0.3, r * 0.35, 0.047]} s={[r * 0.5, r * 0.18]} rot={[0, 0, 0.5]} o={0.12} add />
    </group>
  );
};

/* ================================================================== static set pieces */
const BOOK_COLS = ["#E86A6A", "#F2C14E", "#5BA6E0", "#6FA39A", "#B65A6A", "#7E6A8C", "#E7D3A0", "#D9894E"];
type Book = { x: number; y: number; w: number; h: number; d: number; c: string; lean: number; band: string };
const SHELF_Y = [0.08, 0.48, 0.88, 1.28, 1.68];
const BOOKS: Book[] = (() => {
  const r = rng(31); const out: Book[] = [];
  const reserve: [number, number][][] = [[[0.18, 0.76]], [[-0.76, -0.47]], [[0.42, 0.76]], [[-0.22, 0.14]], [[0.28, 0.76]]];
  SHELF_Y.forEach((y0, si) => {
    const y = y0 + 0.0125; let x = -0.75, n = 0;
    while (x < 0.74 && n < 14) {
      const res = reserve[si].find(([a, b]) => x + 0.055 > a && x < b);
      if (res) { x = res[1] + 0.01; continue; }
      const w = 0.024 + r() * 0.028, h = 0.2 + r() * 0.13, d = 0.19 + r() * 0.06;
      if (x + w > 0.75) break;
      const lean = r() < 0.09 ? 0.2 : 0;
      out.push({ x: x + w / 2 + (lean ? 0.035 : 0), y, w, h, d, c: BOOK_COLS[Math.floor(r() * 8)], lean, band: r() < 0.5 ? "#F4F0E6" : "#2B2A3A" });
      x += w + 0.002 + (lean ? 0.07 : 0) + (r() < 0.1 ? 0.035 : 0);
      n++;
    }
  });
  return out;
})();

const Bookshelf: React.FC<{ fairyWire: number }> = ({ fairyWire }) => {
  const W = "#8E6A4E", Dk = mulHex(W, 0.7);
  return (
    <OnLeft z={4.6}>
      {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.785, 1.025, 0.16]} s={[0.03, 2.05, 0.32]} c={W} />)}
      <B p={[0, 2.04, 0.17]} s={[1.62, 0.03, 0.34]} c={W} />
      <B p={[0, 1.02, 0.008]} s={[1.54, 2.0, 0.012]} c={Dk} e={false} />
      <B p={[0, 0.04, 0.3]} s={[1.54, 0.08, 0.02]} c={W} />
      {SHELF_Y.map((y) => <B key={y} p={[0, y, 0.16]} s={[1.54, 0.025, 0.3]} c={W} />)}
      {SHELF_Y.slice(1).map((y) => <Shade key={"s" + y} p={[0, y - 0.09, 0.016]} s={[1.54, 0.16]} k={0.35} />)}
      {BOOKS.map((b, i) => (
        <group key={i} position={[b.x, b.y, 0.03 + b.d / 2]} rotation={[0, 0, -b.lean]}>
          <B p={[0, b.h / 2, 0]} s={[b.w, b.h, b.d]} c={b.c} e={INKB} />
          <B p={[0, b.h * 0.78, b.d / 2 + 0.001]} s={[b.w * 0.9, 0.012, 0.002]} c={b.band} e={false} />
          <B p={[0, b.h * 0.22, b.d / 2 + 0.001]} s={[b.w * 0.9, 0.008, 0.002]} c={b.band} e={false} />
        </group>
      ))}
      {/* bottom shelf: stacked board games */}
      {(["#E86A6A", "#5BA6E0", "#F2C14E"] as string[]).map((c, i) => <group key={c} position={[0.47 + (i - 1) * 0.015, 0.0925 + 0.03 + i * 0.062, 0.17]} rotation={[0, (i - 1) * 0.05, 0]}><B s={[0.5, 0.06, 0.26]} c={c} /><B p={[0, 0, 0.131]} s={[0.3, 0.03, 0.002]} c="#F4F0E6" e={false} /></group>)}
      {/* piggy bank */}
      <group position={[-0.62, 0.4925 + 0.075, 0.17]}>
        <Sph r={0.07} s={[1.25, 1, 1]} c="#F2A6C8" hull={0.05} />
        <Cy p={[0.088, 0, 0]} r={0.025} h={0.02} c="#F2A6C8" rot={[0, 0, PI / 2]} />
        {[-1, 1].map((sd) => <mesh key={sd} position={[0.04, 0.065, sd * 0.03]}><coneGeometry args={[0.018, 0.03, 4]} /><Lam c={"#F2A6C8"} /></mesh>)}
        {[[-0.04, -1], [0.04, -1], [-0.04, 1], [0.04, 1]].map(([x, sd], i) => <Cy key={i} p={[x, -0.06, sd * 0.035]} r={0.012} h={0.03} c="#F2A6C8" e={false} />)}
        <B p={[0, 0.07, 0]} s={[0.04, 0.004, 0.006]} c="#2B2A3A" e={false} />
        <Sph p={[0.06, 0.02, 0.04]} r={0.006} c="#2B2A3A" />
      </group>
      {/* standing photo frame */}
      <PictureFrame p={[0.58, 0.8925 + 0.11, 0.2]} w={0.16} h={0.2} frame="#F4F0E6" map={tex("family", 128, 160, P.family)} rot={[-0.12, 0, 0]} />
      {/* small globe */}
      <group position={[-0.04, 1.2925, 0.17]}>
        <Cy p={[0, 0.01, 0]} r={0.05} r2={0.035} h={0.02} c="#2B2A3A" />
        <Cy p={[0, 0.05, 0]} r={0.006} h={0.06} c="#C9A26B" e={false} />
        <Sph p={[0, 0.15, 0]} r={0.08} c="#5BA6E0" map={tex("globe", 128, 64, P.globe)} hull={0.04} rot={[0, 0, 0.4]} />
        <Tube pts={[[0.03, 0.06, 0], [0.085, 0.1, 0], [0.09, 0.17, 0], [0.04, 0.235, 0]]} r={0.004} c="#C9A26B" seg={12} />
      </group>
      {/* vase + dried stems, succulent */}
      <group position={[0.42, 1.6925, 0.17]}>
        <Lathe pts={[[0, 0], [0.05, 0], [0.065, 0.06], [0.05, 0.14], [0.028, 0.18], [0.034, 0.2], [0, 0.2]]} c="#6FA39A" hull={0.05} />
        {[0, 1, 2].map((i) => <Tube key={i} pts={[[0, 0.18, 0], [(i - 1) * 0.03, 0.3, 0.01], [(i - 1) * 0.07, 0.42 - i * 0.03, 0.02]]} r={0.003} c="#B89A6A" seg={8} />)}
        {[0, 1, 2].map((i) => <Sph key={"h" + i} p={[(i - 1) * 0.07, 0.42 - i * 0.03, 0.02]} r={0.016} c={["#E2B07A", "#C98A9A", "#E7D3A0"][i]} />)}
      </group>
      <group position={[0.64, 1.6925, 0.17]}>
        <Cy p={[0, 0.035, 0]} r={0.04} r2={0.045} h={0.07} c="#E86A6A" />
        {[0, 1, 2, 3, 4].map((i) => <Sph key={i} p={[Math.cos(i * 1.26) * 0.02, 0.085, Math.sin(i * 1.26) * 0.02]} r={0.022} s={[0.7, 1.2, 0.7]} c="#8FC77A" rot={[Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5]} />)}
      </group>
      {/* on top: storage basket + poster tube */}
      <Cy p={[-0.42, 2.055 + 0.08, 0.17]} r={0.13} r2={0.14} h={0.16} c="#C9A36B" map={tex("weave", 128, 128, P.weave, [4, 1])} />
      <Cy p={[0.25, 2.055 + 0.04, 0.17]} r={0.035} h={0.55} c="#E2B07A" rot={[0, 0, PI / 2 - 0.05]} />
      {/* fairy-light wires (bulbs are animated) */}
      {fairyWire >= 1 && <Tube pts={fairyPts(0)} r={0.0025} c="#3A3A4A" seg={48} />}
      {fairyWire >= 2 && <Tube pts={fairyPts(1)} r={0.0025} c="#3A3A4A" seg={48} />}
      {fairyWire >= 3 && <Tube pts={fairyPts(2)} r={0.0025} c="#3A3A4A" seg={48} />}
    </OnLeft>
  );
};
/** fairy strand points in the bookshelf's OnLeft local frame (12 bulbs each) */
const fairyPts = (k: number): V3[] => Array.from({ length: 12 }, (_, i) => {
  const s = i / 11;
  if (k === 0) return [-0.8 + s * 1.6, 2.0 - 0.12 * 4 * s * (1 - s), 0.34];
  if (k === 1) return [-0.78 + s * 1.56, 1.62 - 0.1 * 4 * s * (1 - s), 0.33];
  return [-0.8 + Math.sin(s * PI) * 0.05, 1.98 - s * 1.2, 0.33];
});

const TvConsole: React.FC<{ tv: "off" | "game" }> = ({ tv }) => {
  const W = "#6E5A48", L = mulHex(W, 1.12);
  return (
    <OnLeft z={2.4}>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[sd * 0.535, 0.29, 0.21]} s={[0.53, 0.46, 0.42]} c={W} />
          <B p={[sd * 0.535, 0.29, 0.424]} s={[0.48, 0.4, 0.012]} c={L} />
          <B p={[sd * 0.535, 0.29, 0.432]} s={[0.4, 0.32, 0.004]} c={mulHex(L, 0.94)} e={false} />
          <Sph p={[sd * 0.32, 0.29, 0.44]} r={0.014} c="#C9A26B" />
        </group>
      ))}
      <B p={[0, 0.29, 0.012]} s={[0.54, 0.46, 0.02]} c={mulHex(W, 0.55)} e={false} />
      <B p={[0, 0.075, 0.21]} s={[0.54, 0.03, 0.42]} c={W} />
      <B p={[0, 0.3, 0.21]} s={[0.54, 0.02, 0.42]} c={W} />
      <B p={[0, 0.535, 0.215]} s={[1.64, 0.03, 0.44]} c={L} />
      {[[-0.74, 0.06], [0.74, 0.06], [-0.74, 0.36], [0.74, 0.36]].map(([x, z], i) => <Cy key={i} p={[x, 0.03, z]} r={0.02} r2={0.025} h={0.06} c="#3A2E28" e={false} />)}
      {/* game console in the low cubby + upper cubby games */}
      <B p={[0, 0.12, 0.2]} s={[0.36, 0.06, 0.28]} c="#EDEDF2" />
      <B p={[0, 0.12, 0.341]} s={[0.36, 0.012, 0.002]} c="#2B2A3A" e={false} />
      <B p={[-0.1, 0.12, 0.342]} s={[0.05, 0.008, 0.002]} c="#9A9AA8" e={false} />
      {[0, 1, 2].map((i) => <B key={i} p={[-0.18 + i * 0.02, 0.4, 0.22]} s={[0.014, 0.17, 0.13]} c={["#E86A6A", "#5BA6E0", "#2B2A3A"][i]} rot={[0, 0, i === 2 ? 0.25 : 0]} />)}
      <B p={[0.12, 0.33, 0.22]} s={[0.17, 0.04, 0.13]} c="#F4F0E6" />
      {/* TV */}
      <B p={[0, 0.56, 0.2]} s={[0.34, 0.02, 0.2]} c="#1E1C28" />
      <B p={[0, 0.61, 0.16]} s={[0.06, 0.09, 0.04]} c="#1E1C28" e={false} />
      <B p={[0, 0.98, 0.16]} s={[1.1, 0.65, 0.05]} c="#1E1C28" />
      <B p={[0, 0.98, 0.13]} s={[0.5, 0.35, 0.04]} c="#1E1C28" e={false} />
      {tv === "off" && <Pl p={[0, 0.99, 0.1855]} s={[1.04, 0.585]} map={tex("tvOff", 256, 144, P.tvOff)} />}
      <Pl p={[0.47, 1.255, 0.187]} s={[0.075, 0.075]} rot={[0, 0, 0.14]} map={tex("sticky", 64, 64, P.sticky)} />
      <Sph p={[0.5, 0.67, 0.19]} r={0.005} c="#E86A6A" raw />
      {/* on top: game cases, small plant, two controllers */}
      {(["#2B6FC0", "#E86A6A", "#6FBF5A", "#2B2A3A"] as string[]).map((c, i) => <B key={c} p={[0.66, 0.557 + i * 0.016, 0.24]} s={[0.135, 0.014, 0.17]} c={c} rot={[0, (i % 2 ? 1 : -1) * 0.06 * i, 0]} />)}
      <group position={[-0.66, 0.55, 0.24]}>
        <Cy p={[0, 0.045, 0]} r={0.05} r2={0.058} h={0.09} c="#E2B07A" />
        {[0, 1, 2, 3, 4, 5].map((i) => <Sph key={i} p={[Math.cos(i * 1.05) * 0.03, 0.13, Math.sin(i * 1.05) * 0.03]} r={0.03} s={[0.6, 1.4, 0.6]} c={i % 2 ? "#4E8A5A" : "#6FA36A"} rot={[Math.sin(i * 1.05) * 0.5, 0, -Math.cos(i * 1.05) * 0.5]} />)}
      </group>
      <GamePad p={[-0.33, 0.55, 0.34]} ry={0.3} />
      <GamePad p={[0.33, 0.55, 0.35]} ry={-0.25} c="#EDEDF2" />
      {/* shelf above the TV: 3 candles + trophy */}
      <B p={[0, 1.6, 0.09]} s={[1.0, 0.03, 0.18]} c={W} />
      {[-0.4, 0.4].map((x) => <B key={x} p={[x, 1.55, 0.03]} s={[0.02, 0.08, 0.06]} c="#3A2E28" e={false} />)}
      {[[-0.38, 0.12], [-0.3, 0.09], [-0.22, 0.15]].map(([x, h], i) => <group key={i} position={[x, 1.615, 0.09]}><Cy p={[0, h / 2, 0]} r={0.03} h={h} c="#F4E8D8" /><Cy p={[0, h + 0.008, 0]} r={0.002} h={0.016} c="#2B2A3A" e={false} /></group>)}
      <group position={[0.3, 1.615, 0.09]}>
        <B p={[0, 0.02, 0]} s={[0.08, 0.04, 0.06]} c="#2B2A3A" />
        <Cy p={[0, 0.07, 0]} r={0.008} h={0.06} c="#E2B04A" e={false} />
        <Lathe p={[0, 0.1, 0]} pts={[[0, 0], [0.012, 0], [0.04, 0.05], [0.045, 0.09], [0, 0.09]]} c="#E2B04A" hull={0.06} />
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.048, 0.165, 0]} rotation={[0, 0, sd * PI / 2]}><torusGeometry args={[0.018, 0.004, 5, 10, PI]} /><Lam c={"#E2B04A"} /></mesh>)}
      </group>
      <B p={[0.05, 1.68, 0.09]} s={[0.12, 0.13, 0.015]} c="#F4F0E6" rot={[-0.08, 0, 0]} />
      {/* socket + plugs + TV cable, kid drawings taped low */}
      <WallSocket p={[1.0, 0.3, 0]} plugs={2} />
      <Tube pts={[[0.966, 0.29, 0.04], [0.85, 0.1, 0.05], [0.4, 0.06, 0.05], [0.1, 0.5, 0.05], [0, 0.75, 0.12]]} r={0.005} c="#1E1C28" seg={24} />
      <Tube pts={[[1.034, 0.29, 0.04], [1.0, 0.05, 0.06], [0.84, 0.01, 0.1]]} r={0.005} c="#1E1C28" seg={12} />
      {([[1.02, 0.98, 0.05, "kidHouse"], [-1.0, 0.8, -0.06, "kidBattery"], [-1.24, 0.6, 0.08, "kidCat"]] as [number, number, number, string][]).map(([x, y, rz, k]) => (
        <group key={k} position={[x, y, 0.004]} rotation={[0, 0, rz]}>
          <Pl p={[0, 0, 0]} s={[0.21, 0.16]} map={tex(k, 256, 220, P[k])} />
          <Pl p={[-0.07, 0.08, 0.001]} s={[0.05, 0.016]} c="#F4F0E6" rot={[0, 0, 0.3]} />
          <Pl p={[0.07, 0.08, 0.001]} s={[0.05, 0.016]} c="#F4F0E6" rot={[0, 0, -0.3]} />
        </group>
      ))}
    </OnLeft>
  );
};

/** window on the right wall (z 0.9..2.5, y 0.9..2.2): frame, 6 panes, sill + plants + photo, radiator + shelf, curtains */
const WindowWall: React.FC<{ night: boolean }> = ({ night }) => {
  const F = "#E9E2D6", Cu = "#8A5A7A";
  return (
    <OnRight z={1.7}>
      {/* reveal lining */}
      <B p={[0, 2.21, -0.06]} s={[1.6, 0.02, 0.12]} c={F} e={false} />
      {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.81, 1.55, -0.06]} s={[0.02, 1.3, 0.12]} c={F} e={false} />)}
      {/* frame + mullions (3 cols x 2 rows) */}
      <B p={[0, 2.23, 0.01]} s={[1.72, 0.06, 0.03]} c={F} />
      <B p={[0, 0.94, 0.01]} s={[1.72, 0.04, 0.03]} c={F} />
      {[-1, 1].map((sd) => <B key={"f" + sd} p={[sd * 0.83, 1.58, 0.01]} s={[0.06, 1.34, 0.03]} c={F} />)}
      {[-0.267, 0.267].map((x) => <B key={x} p={[x, 1.55, -0.05]} s={[0.04, 1.3, 0.04]} c={F} />)}
      <B p={[0, 1.6, -0.05]} s={[1.6, 0.04, 0.04]} c={F} />
      <mesh position={[0, 1.55, -0.07]}><planeGeometry args={[1.6, 1.3]} /><meshBasicMaterial color={night ? "#5A6AB0" : "#E8F0FF"} transparent opacity={night ? 0.08 : 0.12} depthWrite={false} /></mesh>
      <Glow p={[-0.3, 1.7, -0.068]} s={[0.12, 0.9]} rot={[0, 0, -0.5]} o={0.06} add />
      <Glow p={[0.4, 1.3, -0.068]} s={[0.06, 0.7]} rot={[0, 0, -0.5]} o={0.05} add />
      {[-0.55, 0, 0.55].map((x) => <Sph key={x} p={[x, 1.63, -0.02]} r={0.008} c="#C9A26B" />)}
      {/* deep sill */}
      <B p={[0, 0.9, 0.09]} s={[1.76, 0.04, 0.2]} c={F} />
      {/* snake plant, cactus, tiny photo of Mum + kids */}
      <group position={[0.6, 0.92, 0.09]}>
        <Cy p={[0, 0.055, 0]} r={0.055} r2={0.065} h={0.11} c="#F4F0E6" />
        <Cy p={[0, 0.112, 0]} r={0.058} h={0.006} c="#3A2A22" e={false} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <Flat key={i} p={[Math.cos(i * 0.9) * 0.025, 0.11, Math.sin(i * 0.9) * 0.025]} shape={snakeShape} c={i % 2 ? "#4E7A44" : "#5E8E50"} side="#C9C26A" rot={[Math.sin(i * 0.9) * 0.15, i * 0.9, -Math.cos(i * 0.9) * 0.12]} s={[0.045, 0.24 + (i % 3) * 0.06, 1]} depth={0.006} />)}
      </group>
      <group position={[-0.62, 0.92, 0.1]}>
        <Cy p={[0, 0.03, 0]} r={0.035} r2={0.04} h={0.06} c="#E86A6A" />
        <Cy p={[0, 0.11, 0]} r={0.022} h={0.1} c="#6FA36A" />
        <Sph p={[0, 0.16, 0]} r={0.022} c="#6FA36A" />
        <Cy p={[0.03, 0.12, 0]} r={0.01} h={0.04} c="#6FA36A" e={false} />
        <Sph p={[0, 0.185, 0]} r={0.008} c="#F2A6C8" />
      </group>
      <PictureFrame p={[0.36, 0.995, 0.08]} w={0.1} h={0.13} frame="#C9A26B" map={tex("family", 128, 160, P.family)} b={0.012} mat={0.008} d={0.012} rot={[-0.12, 0, 0]} />
      {/* radiator (10 fins) + valve + pipe, wooden shelf on top */}
      <B p={[0, 0.42, 0.06]} s={[1.3, 0.56, 0.04]} c="#E6E1DA" />
      {Array.from({ length: 10 }, (_, i) => <RB key={i} p={[-0.585 + i * 0.13, 0.42, 0.1]} s={[0.1, 0.58, 0.05]} r={0.02} c="#E6E1DA" hull />)}
      <Cy p={[-0.7, 0.16, 0.1]} r={0.018} h={0.08} c="#C9CDD6" rot={[0, 0, PI / 2]} />
      <Cy p={[-0.75, 0.2, 0.1]} r={0.022} h={0.05} c="#F4F2EE" />
      <Cy p={[-0.75, 0.075, 0.1]} r={0.012} h={0.15} c="#C9CDD6" e={false} />
      <B p={[0, 0.74, 0.22]} s={[1.4, 0.04, 0.42]} c="#A97C56" />
      <B p={[0, 0.7, 0.42]} s={[1.4, 0.05, 0.02]} c="#8E6644" e={false} />
      <RB p={[0.02, 0.78, 0.25]} s={[0.4, 0.04, 0.32]} r={0.015} c="#8FA7C9" hull />
      {/* curtains half drawn: fold ridges, heading, tie-back + tassel; rod with rings */}
      <Cy p={[0, 2.36, 0.1]} r={0.014} h={2.36} c="#3A3248" rot={[0, 0, PI / 2]} />
      {[-1, 1].map((sd) => <Sph key={"fin" + sd} p={[sd * 1.19, 2.36, 0.1]} r={0.03} c="#C9A26B" />)}
      {[-1, 1].map((sd) => (
        <group key={"cu" + sd} position={[sd * 0.95, 0, 0.1]}>
          {Array.from({ length: 6 }, (_, i) => <Cy key={i} p={[(i - 2.5) * 0.05, 1.23, (i % 2) * 0.02]} r={0.03} r2={0.026} h={2.2} c={i % 2 ? Cu : mulHex(Cu, 0.84)} e={i % 2 ? INK : false} />)}
          {Array.from({ length: 6 }, (_, i) => <mesh key={"r" + i} position={[(i - 2.5) * 0.05, 2.36, 0.0]} rotation={[0, 0, 0]}><torusGeometry args={[0.02, 0.004, 5, 10]} /><Lam c={"#C9A26B"} /></mesh>)}
          <B p={[0, 2.29, 0.01]} s={[0.32, 0.06, 0.05]} c={mulHex(Cu, 1.08)} />
          <RB p={[0, 1.1, 0.03]} s={[0.34, 0.05, 0.08]} r={0.02} c="#E2B07A" hull />
          <Cy p={[sd * -0.15, 0.98, 0.07]} r={0.005} r2={0.028} h={0.12} c="#E2B07A" e={INK} />
          <Sph p={[sd * -0.15, 1.05, 0.07]} r={0.016} c="#C9A26B" />
          <B p={[0, 0.14, 0.03]} s={[0.36, 0.04, 0.06]} c={mulHex(Cu, 0.9)} e={false} />
        </group>
      ))}
    </OnRight>
  );
};

/** outside the window: navy night street (or daylight) - houses with warm windows, streetlight + cone, parked car, hedge, moon */
const Exterior: React.FC<{ day: boolean; moon: boolean }> = ({ day, moon }) => {
  const sky = day ? "#C9D8EE" : "#1E2246";
  const houses = day ? ["#D8C8B8", "#C8B8C8", "#D9C2A8", "#BFC4D4"] : ["#3A3658", "#44405E", "#3C3A5A", "#48425E"];
  const lit = new Set([1, 4, 6, 9, 13]);
  return (
    <group>
      <Glow p={[40, 10, 1]} s={[120, 60]} c={sky} rot={[0, -PI / 2, 0]} />
      {!day && Array.from({ length: 14 }, (_, i) => { const r = rng(90 + i); return <Glow key={i} p={[39, 6 + r() * 14, -20 + r() * 40]} s={[0.12, 0.12]} c="#CFD6FF" rot={[0, -PI / 2, 0]} />; })}
      {!day && moon && <><Glow p={[38, 9.5, 2.2]} s={[2.2, 2.2]} c="#F4F0D8" rot={[0, -PI / 2, 0]} round /><Halo p={[38.2, 9.5, 2.2]} s={8} c="#8890D0" o={0.35} rot={[0, -PI / 2, 0]} /></>}
      <mesh position={[21.6, -0.4, 1]} rotation={FLOOR_ROT}><planeGeometry args={[37.6, 60]} /><meshLambertMaterial color={day ? "#8C9A7A" : "#23253A"} /></mesh>
      <mesh position={[9.5, -0.39, 1]} rotation={FLOOR_ROT}><planeGeometry args={[3.2, 60]} /><meshLambertMaterial color={day ? "#8A8A96" : "#1B1C2C"} /></mesh>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[9.5, -0.385, -14 + i * 3.2]} rotation={FLOOR_ROT}><planeGeometry args={[0.12, 1.4]} /><meshLambertMaterial color={day ? "#E8E4DC" : "#5A5A70"} /></mesh>)}
      <mesh position={[6.5, -0.38, 1]} rotation={FLOOR_ROT}><planeGeometry args={[2.0, 60]} /><meshLambertMaterial color={day ? "#B8B4AC" : "#2E2E44"} /></mesh>
      {/* hedge right outside */}
      <RB p={[5.0, 0.1, 0.4]} s={[0.7, 1.0, 6.6]} r={0.2} c={day ? "#6E9A6A" : "#22382F"} raw />
      {Array.from({ length: 8 }, (_, i) => <Sph key={"hg" + i} p={[5.0, 0.62, -2.6 + i * 0.85]} r={0.32} s={[1, 0.6, 1]} c={day ? (i % 2 ? "#7AA676" : "#6E9A6A") : (i % 2 ? "#264035" : "#22382F")} raw />)}
      {/* streetlight + painted cone + ground pool */}
      <Cy p={[7.2, 1.5, 2.8]} r={0.06} h={3.8} c={day ? "#5A5A70" : "#3A3A50"} raw e={false} />
      <B p={[7.0, 3.38, 2.8]} s={[0.5, 0.06, 0.08]} c={day ? "#5A5A70" : "#3A3A50"} raw e={false} />
      <B p={[6.8, 3.32, 2.8]} s={[0.3, 0.1, 0.18]} c={day ? "#5A5A70" : "#3A3A50"} raw e={false} />
      {day ? <Pl p={[6.8, 3.265, 2.8]} s={[0.24, 0.12]} c="#D8DCE4" rot={[PI / 2, 0, 0]} raw /> : <>
        <Glow p={[6.8, 3.265, 2.8]} s={[0.24, 0.12]} c="#FFE3A8" rot={[PI / 2, 0, 0]} />
        <Halo p={[6.75, 3.25, 2.8]} s={1.6} c="#FFD890" o={0.6} rot={[0, -PI / 2, 0]} />
        <LightDecal p={[6.75, 1.5, 2.8]} size={[3.0, 3.6]} color={[255, 220, 150]} strength={0.6} kind="cone" rot={[0, -PI / 2, PI]} />
        <LightDecal p={[6.9, -0.37, 2.8]} size={[3.0, 3.0]} color={[255, 220, 150]} strength={0.5} kind="patch" rot={FLOOR_ROT} />
      </>}
      {/* parked car silhouette */}
      <group position={[9.0, -0.4, 0.2]}>
        <RB p={[0, 0.42, 0]} s={[1.7, 0.55, 3.9]} r={0.2} c={day ? "#8FA7C9" : "#2A2C44"} raw />
        <RB p={[0, 0.85, -0.2]} s={[1.5, 0.45, 2.1]} r={0.2} c={day ? "#7E96BA" : "#262840"} raw />
        <B p={[-0.76, 0.85, -0.2]} s={[0.02, 0.32, 1.8]} c={day ? "#C9D8EE" : "#3A4068"} raw e={false} />
        {[-1.2, 1.2].map((z) => <Cy key={z} p={[-0.86, 0.18, z]} r={0.3} h={0.1} c="#151522" raw e={false} rot={[0, 0, PI / 2]} />)}
        {!day && <Glow p={[-0.2, 0.55, 1.96]} s={[0.25, 0.08]} c="#6A2A3A" />}
      </group>
      {/* row of houses opposite with windows (5 warm at night) */}
      {houses.map((c, h) => {
        const z0 = -8 + h * 4.6;
        return (
          <group key={h}>
            <B p={[14, 2.8, z0]} s={[1, 6.4, 4.4]} c={c} raw e={false} />
            <mesh position={[13.8, 6.4, z0]} rotation={[0, 0, 0]} scale={[1.2, 1.1, 4.4]}><cylinderGeometry args={[1, 1, 1, 3]} /><meshLambertMaterial color={day ? "#8A6A6A" : "#2A2640"} /></mesh>
            <B p={[13.9, 7.2, z0 + 1.2]} s={[0.4, 0.8, 0.4]} c={day ? "#9A7A6A" : "#2E2A44"} raw e={false} />
            <B p={[13.48, 0.6, z0 + 1.3]} s={[0.04, 2.0, 0.9]} c={day ? "#6E5A7A" : "#24203A"} raw e={false} />
            {[[0, -1.1, 1.3], [1, 1.1, 1.3], [2, -1.1, 4.0], [3, 1.1, 4.0]].map(([k, zz, yy]) => {
              const on = !day && lit.has(h * 4 + k);
              return <group key={k}>
                <B p={[13.49, yy, z0 + zz]} s={[0.04, 1.1, 1.0]} c={day ? "#F4F0E6" : "#1E1C30"} raw e={false} />
                <Glow p={[13.46, yy, z0 + zz]} s={[0.86, 0.96]} c={on ? "#FFCB7A" : day ? "#9FB4DA" : "#2A2E4A"} rot={[0, -PI / 2, 0]} />
                {on && <Halo p={[13.4, yy, z0 + zz]} s={2.2} c="#FFB860" o={0.35} rot={[0, -PI / 2, 0]} />}
                <B p={[13.45, yy, z0 + zz]} s={[0.02, 0.96, 0.03]} c={day ? "#F4F0E6" : "#1E1C30"} raw e={false} />
              </group>;
            })}
          </group>
        );
      })}
    </group>
  );
};

/** hallway door (hinge at z 4.9, swings into the room by `angle` deg), panels + round knobs both faces, shirt on a hanger on the room face */
const DoorLeaf: React.FC<{ angle: number; shirt: boolean }> = ({ angle, shirt }) => {
  const C = "#D8CBB8", D = mulHex(C, 0.9);
  return (
    <group position={[2.995, 0, 4.89]} rotation={[0, (angle * PI) / 180, 0]}>
      <group position={[0, 0, -0.43]}>
        <B p={[0, 1.05, 0]} s={[0.04, 2.06, 0.86]} c={C} />
        {[-1, 1].flatMap((sd) => ([[1.55, -0.19, 0.78], [1.55, 0.19, 0.78], [0.58, -0.19, 0.8], [0.58, 0.19, 0.8]] as [number, number, number][]).map(([y, z, h], i) => (
          <group key={`${sd}${i}`}>
            <B p={[sd * 0.022, y, z]} s={[0.006, h, 0.3]} c={D} e={INKB} />
            <B p={[sd * 0.026, y, z]} s={[0.004, h - 0.08, 0.22]} c={mulHex(C, 1.04)} e={false} />
          </group>
        )))}
        {[-1, 1].map((sd) => (
          <group key={"k" + sd} position={[sd * 0.03, 0.98, -0.36]}>
            <Cy r={0.028} h={0.012} c="#B8925A" rot={[0, 0, PI / 2]} />
            <Cy p={[sd * 0.022, 0, 0]} r={0.008} h={0.035} c="#C9A26B" rot={[0, 0, PI / 2]} e={false} />
            <Sph p={[sd * 0.045, 0, 0]} r={0.026} c="#D8B26A" hull={0.06} />
          </group>
        ))}
        {[0.35, 1.75].map((y) => <B key={y} p={[0, y, 0.43]} s={[0.046, 0.1, 0.012]} c="#B8925A" e={false} />)}
        {shirt && (
          <group position={[-0.02, 0, 0.02]}>
            <Tube pts={[[-0.004, 1.98, 0], [-0.004, 2.1, 0], [0.02, 2.11, 0], [0.03, 2.05, 0]]} r={0.004} c="#C9CDD6" seg={12} />
            <Tube pts={[[-0.03, 1.93, -0.2], [-0.03, 1.99, 0], [-0.03, 1.93, 0.2]]} r={0.006} c="#A97C56" seg={12} />
            <B p={[-0.035, 1.62, 0]} s={[0.02, 0.62, 0.42]} c="#F4F2EE" />
            {[-1, 1].map((sd) => <B key={sd} p={[-0.036, 1.6, sd * 0.25]} s={[0.018, 0.46, 0.1]} c="#E9E7E2" rot={[sd * -0.12, 0, 0]} />)}
            <B p={[-0.047, 1.89, 0]} s={[0.012, 0.06, 0.22]} c="#2E3A6A" />
            <B p={[-0.046, 1.6, 0]} s={[0.002, 0.52, 0.012]} c="#DCD8D0" e={false} />
            {[1.78, 1.66, 1.54, 1.42].map((y) => <Cy key={y} p={[-0.048, y, 0]} r={0.006} h={0.003} c="#C9C6D6" e={false} rot={[0, 0, PI / 2]} />)}
          </group>
        )}
      </group>
    </group>
  );
};

/** right wall (double sided), door frame trim on both faces, hallway stub (floor, walls, coat, far door with light strip, frame) */
const RightWallAndHall: React.FC<{ wall: string; hall: string; hallFloor: string; ext: string; night: boolean }> = ({ wall, hall, hallFloor, ext, night }) => {
  const Trim = "#E9E2D6";
  return (
    <group>
      <WallBox p={[3.06, 1.35, 0.45]} s={[0.12, 2.7, 0.9]} c={wall} cx={ext} />
      <WallBox p={[3.06, 0.45, 1.7]} s={[0.12, 0.9, 1.6]} c={wall} cx={ext} />
      <WallBox p={[3.06, 2.45, 1.7]} s={[0.12, 0.5, 1.6]} c={wall} cx={ext} />
      <WallBox p={[3.06, 1.35, 3.25]} s={[0.12, 2.7, 1.5]} c={wall} cx={hall} />
      <WallBox p={[3.06, 2.4, 4.45]} s={[0.12, 0.6, 0.9]} c={wall} cx={hall} />
      <WallBox p={[3.06, 1.35, 5.45]} s={[0.12, 2.7, 1.1]} c={wall} cx={hall} />
      {/* jamb linings + threshold */}
      {[4.0075, 4.8925].map((z) => <B key={z} p={[3.06, 1.05, z]} s={[0.12, 2.1, 0.015]} c={Trim} e={false} />)}
      <B p={[3.06, 2.0925, 4.45]} s={[0.12, 0.015, 0.9]} c={Trim} e={false} />
      <B p={[3.06, 0.006, 4.45]} s={[0.13, 0.012, 0.9]} c="#8E6A4E" />
      {/* architrave both faces */}
      {[2.99, 3.13].map((x) => (
        <group key={x}>
          <B p={[x, 1.09, 3.965]} s={[0.02, 2.18, 0.07]} c={Trim} />
          <B p={[x, 1.09, 4.935]} s={[0.02, 2.18, 0.07]} c={Trim} />
          <B p={[x, 2.165, 4.45]} s={[0.02, 0.07, 1.04]} c={Trim} />
        </group>
      ))}
      {/* hallway stub */}
      <mesh position={[3.87, 0.001, 4.5]} rotation={FLOOR_ROT}><planeGeometry args={[1.5, 3.0]} /><meshLambertMaterial color={hallFloor} map={tex("planks", 512, 512, P.planks, [1.8, 1.8])} /></mesh>
      <mesh position={[3.87, 0.004, 4.6]} rotation={FLOOR_ROT}><planeGeometry args={[0.7, 2.4]} /><meshLambertMaterial color={night ? "#4A3048" : "#7A4A5A"} /></mesh>
      <mesh position={[3.87, 0.005, 4.6]} rotation={FLOOR_ROT}><planeGeometry args={[0.56, 2.26]} /><meshLambertMaterial color={night ? "#5A3A50" : "#9A5A6A"} /></mesh>
      <WallBox p={[4.68, 1.35, 4.5]} s={[0.12, 2.7, 3.24]} c={hall} cx={ext} />
      <B p={[3.87, 1.35, 2.94]} s={[1.62, 2.7, 0.12]} c={hall} e={false} flat raw />
      <B p={[3.87, 1.35, 6.06]} s={[1.62, 2.7, 0.12]} c={hall} e={false} flat raw />
      <mesh position={[3.87, 2.7, 4.5]} rotation={[PI / 2, 0, 0]}><planeGeometry args={[1.5, 3.0]} /><meshLambertMaterial color={mulHex(hall, 0.85)} /></mesh>
      {/* hall skirting */}
      <B p={[4.61, 0.05, 4.5]} s={[0.02, 0.1, 3.0]} c={mulHex(hall, 1.5)} e={false} />
      <B p={[3.13, 0.05, 3.48]} s={[0.02, 0.1, 0.96]} c={mulHex(hall, 1.5)} e={false} />
      <B p={[3.13, 0.05, 5.48]} s={[0.02, 0.1, 1.04]} c={mulHex(hall, 1.5)} e={false} />
      <Shade p={[4.5, 0.003, 4.5]} s={[3.0, 0.3]} k={0.35} rot={[-PI / 2, 0, -PI / 2]} />
      {/* coat on a hook rail (opposite wall), scarf, tote bag */}
      <group position={[4.62, 0, 4.35]} rotation={[0, -PI / 2, 0]}>
        <B p={[0, 1.68, 0.012]} s={[0.6, 0.06, 0.024]} c="#6E5A48" />
        {[-0.2, 0, 0.2].map((x) => <Cy key={x} p={[x, 1.68, 0.05]} r={0.008} h={0.06} c="#C9A26B" rot={[PI / 2, 0, 0]} e={false} />)}
        <RB p={[-0.12, 1.2, 0.08]} s={[0.36, 0.9, 0.09]} r={0.04} c="#3E5A50" hull />
        <Sph p={[-0.12, 1.66, 0.09]} r={0.08} s={[1.2, 0.7, 0.6]} c="#34503F" hull={0.05} />
        {[-1, 1].map((sd) => <RB key={sd} p={[-0.12 + sd * 0.15, 1.15, 0.11]} s={[0.07, 0.7, 0.06]} r={0.025} c="#34503F" />)}
        <B p={[0.0, 1.35, 0.12]} s={[0.07, 0.7, 0.02]} c="#D9894E" rot={[0, 0, 0.05]} />
        <B p={[0.2, 1.36, 0.05]} s={[0.24, 0.3, 0.06]} c="#E7D3A0" />
        <Tube pts={[[0.12, 1.5, 0.05], [0.2, 1.68, 0.05], [0.28, 1.5, 0.05]]} r={0.006} c="#C9A36B" seg={10} />
      </group>
      {/* picture frame in the hall, hall switch, shoes */}
      <PictureFrame p={[4.62, 1.5, 5.3]} w={0.34} h={0.26} frame="#2B2A3A" map={tex("beach", 256, 180, P.beach)} rot={[0, -PI / 2, 0]} />
      <LightSwitch p={[3.12, 1.2, 3.8]} rot={[0, PI / 2, 0]} />
      {[[3.6, 5.6, 0.2], [3.75, 5.62, -0.1]].map(([x, z, r], i) => <RB key={i} p={[x, 0.04, z]} s={[0.1, 0.08, 0.26]} r={0.03} c={i ? "#5BA6E0" : "#E86A6A"} rot={[0, r, 0]} hull />)}
      {/* far door at the hallway end with a warm light strip under it */}
      <group position={[3.9, 0, 6.0]} rotation={[0, PI, 0]}>
        <B p={[0, 1.02, 0.02]} s={[0.8, 2.0, 0.04]} c={mulHex(hall, 1.35)} />
        <B p={[0, 2.06, 0.02]} s={[0.92, 0.07, 0.04]} c={mulHex(hall, 1.6)} />
        {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.43, 1.03, 0.02]} s={[0.06, 2.06, 0.04]} c={mulHex(hall, 1.6)} />)}
        <Sph p={[0.3, 0.98, 0.06]} r={0.024} c="#B8925A" />
        <Glow p={[0, 0.012, 0.045]} s={[0.78, 0.016]} c="#FFCB7A" />
      </group>
      {night && <LightDecal p={[3.9, 0.006, 5.8]} size={[1.0, 0.5]} color={[255, 203, 138]} strength={0.3} kind="patch" rot={FLOOR_ROT} />}
    </group>
  );
};

/** the sagging sofa with rolled arms, slumped cushions, 4 stubby legs */
export const SaggySofa: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => {
  const C = "#7E6A8C", D = mulHex(C, 0.82), L = "#4A3A30";
  return (
    <group position={p}>
      {[[-0.98, 0.12], [0.98, 0.12], [-0.98, 0.88], [0.98, 0.88]].map(([x, z], i) => <Cy key={i} p={[x, 0.05, z]} r={0.024} r2={0.032} h={0.1} c={L} />)}
      <RB p={[0, 0.25, 0.5]} s={[2.04, 0.3, 0.88]} r={0.05} c={D} hull />
      <RB p={[0, 0.64, 0.16]} s={[1.92, 0.58, 0.24]} r={0.07} c={D} hull />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <RB p={[sd * 1.02, 0.42, 0.5]} s={[0.16, 0.44, 0.9]} r={0.04} c={C} hull />
          <Cy p={[sd * 1.045, 0.64, 0.5]} r={0.1} h={0.92} c={C} rot={[PI / 2, 0, 0]} e={INK} seg={28} />
          <Cy p={[sd * 1.045, 0.64, 0.962]} r={0.072} h={0.01} c={D} rot={[PI / 2, 0, 0]} />
          <Sph p={[sd * 1.045, 0.64, 0.97]} r={0.014} c={mulHex(C, 0.7)} />
          <B p={[sd * 1.045, 0.3, 0.955]} s={[0.2, 0.012, 0.004]} c={mulHex(C, 0.72)} e={false} />
        </group>
      ))}
      {[-0.63, 0, 0.63].map((x, i) => {
        const y = i === 1 ? 0.415 : 0.475;
        return (
          <group key={i}>
            <RB p={[x, y, 0.6]} s={[0.62, 0.15, 0.66]} r={0.05} c={C} hull rot={[i === 1 ? 0.03 : 0, 0, i === 0 ? 0.02 : i === 2 ? -0.02 : 0]} />
            <Cy p={[x, y + 0.067, 0.928]} r={0.007} h={0.56} c={mulHex(C, 0.7)} rot={[0, 0, PI / 2]} e={false} />
            <Cy p={[x, y - 0.067, 0.928]} r={0.007} h={0.56} c={mulHex(C, 0.7)} rot={[0, 0, PI / 2]} e={false} />
            <Shade p={[x, y + 0.077, 0.32]} s={[0.6, 0.12]} k={0.3} rot={FLOOR_ROT} />
          </group>
        );
      })}
      {[-0.63, 0, 0.63].map((x, i) => <RB key={"b" + i} p={[x, i === 1 ? 0.71 : 0.75, 0.34]} s={[0.6, 0.42, 0.18]} r={0.07} c={mulHex(C, 1.05)} hull rot={[-0.28 - (i === 1 ? 0.1 : 0), 0, [0.05, 0, -0.05][i]]} />)}
      {/* Dad's dent: worn hollow in the right seat cushion (radial shade + two crease arcs + a lighter worn rim) */}
      <Shade p={[0.63, 0.5525, 0.64]} s={[0.42, 0.36]} k={0.32} rot={FLOOR_ROT} kind="rad" />
      <Shade p={[0.63, 0.5528, 0.6]} s={[0.22, 0.18]} k={0.22} rot={FLOOR_ROT} kind="rad" />
      {[0.13, 0.19].map((r, i) => (
        <mesh key={"dent" + i} position={[0.63, 0.553, 0.66]} rotation={FLOOR_ROT}>
          <ringGeometry args={[r, r + 0.006, 24, 1, PI * 0.15, PI * 0.7]} />
          <meshBasicMaterial color={mulHex(C, 0.68)} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <Shade p={[0, 0.98, 0.04]} s={[1.9, 0.3]} k={0.2} rot={[-PI / 2, 0, PI]} />
    </group>
  );
};

/* ================================================================== the room (static part, memoised on options) */
const BOARD_P: V3 = [-1.05, 0, 2.2];
const BOARD_RY = 0.35;    // 20 deg

const StaticRoom: React.FC<{ o: R; k: string }> = ({ o }) => {
  const pal = PAL[o.light]; const night = o.light === "night", day = o.light === "morning";
  const T = useT();
  const skirt = "#CFC6D8", Wood = "#A97C56";
  const lampOn = o.lamp;
  const L: RGB = [255, 214, 150];
  return (
    <>
      <color attach="background" args={[pal.ceil]} />
      {/* ---------------- shell: floor planks, walls, ceiling, cornice, picture rail, skirting, AO */}
      <mesh position={[0, 0, 3]} rotation={FLOOR_ROT}><planeGeometry args={[6, 6]} /><meshLambertMaterial color={pal.floor} map={tex("planks", 512, 512, P.planks, [7.1, 3.6])} /></mesh>
      <B p={[0, 1.35, -0.06]} s={[6.24, 2.7, 0.12]} c={pal.wall} e={false} flat raw />
      <B p={[-3.06, 1.35, 3]} s={[0.12, 2.7, 6.12]} c={pal.wall} e={false} flat raw />
      <B p={[0, 1.35, 6.06]} s={[6.24, 2.7, 0.12]} c={pal.wall} e={false} flat raw />
      <RightWallAndHall wall={pal.wall} hall={pal.hall} hallFloor={pal.hallFloor} ext={pal.ext} night={night} />
      <mesh position={[0, 2.7, 3]} rotation={[PI / 2, 0, 0]}><planeGeometry args={[6, 6]} /><meshLambertMaterial color={pal.ceil} /></mesh>
      {/* cornice + picture rail */}
      <B p={[0, 2.665, 0.035]} s={[6, 0.07, 0.07]} c={skirt} e={INKB} />
      <B p={[-2.965, 2.665, 3]} s={[0.07, 0.07, 6]} c={skirt} e={INKB} />
      <B p={[2.965, 2.665, 3]} s={[0.07, 0.07, 6]} c={skirt} e={INKB} />
      <B p={[0, 2.665, 5.965]} s={[6, 0.07, 0.07]} c={skirt} e={INKB} />
      <B p={[0, 2.24, 0.012]} s={[6, 0.03, 0.024]} c={skirt} e={false} />
      <B p={[-2.988, 2.24, 3]} s={[0.024, 0.03, 6]} c={skirt} e={false} />
      <B p={[0, 2.24, 5.988]} s={[6, 0.03, 0.024]} c={skirt} e={false} />
      <B p={[2.988, 2.24, 0.4]} s={[0.024, 0.03, 0.8]} c={skirt} e={false} />
      <B p={[2.988, 2.24, 4.3]} s={[0.024, 0.03, 3.4]} c={skirt} e={false} />
      {/* skirting */}
      <B p={[0, 0.05, 0.01]} s={[6, 0.1, 0.02]} c={skirt} e={INKB} />
      <B p={[-2.99, 0.05, 3]} s={[0.02, 0.1, 6]} c={skirt} e={INKB} />
      <B p={[0, 0.05, 5.99]} s={[6, 0.1, 0.02]} c={skirt} e={INKB} />
      <B p={[2.99, 0.05, 1.965]} s={[0.02, 0.1, 3.93]} c={skirt} e={INKB} />
      <B p={[2.99, 0.05, 5.485]} s={[0.02, 0.1, 1.03]} c={skirt} e={INKB} />
      {/* AO at wall/floor + wall tops, wall corner shading */}
      <Shade p={[0, 0.003, 0.15]} s={[6, 0.3]} k={0.35} rot={[-PI / 2, 0, 0]} />
      <Shade p={[-2.85, 0.003, 3]} s={[6, 0.3]} k={0.35} rot={[-PI / 2, 0, PI / 2]} />
      <Shade p={[2.85, 0.003, 2]} s={[4, 0.3]} k={0.3} rot={[-PI / 2, 0, -PI / 2]} />
      <Shade p={[0, 0.003, 5.85]} s={[6, 0.3]} k={0.3} rot={[-PI / 2, 0, PI]} />
      <Shade p={[0, 0.22, 0.004]} s={[6, 0.44]} k={0.25} rot={[0, 0, PI]} />
      <Shade p={[-2.996, 0.22, 3]} s={[6, 0.44]} k={0.25} rot={[0, PI / 2, PI]} />
      <Shade p={[0, 2.3, 0.004]} s={[6, 0.8]} k={0.28} />
      <Shade p={[-2.996, 2.3, 3]} s={[6, 0.8]} k={0.28} rot={[0, PI / 2, 0]} />
      <Shade p={[2.996, 2.3, 3]} s={[6, 0.8]} k={0.22} rot={[0, -PI / 2, 0]} />
      <Shade p={[0, 2.3, 5.996]} s={[6, 0.8]} k={0.28} rot={[0, PI, 0]} />
      <Shade p={[-2.85, 1.35, 0.004]} s={[0.3, 2.7]} k={0.3} rot={[0, 0, -PI / 2]} />
      <Shade p={[2.85, 1.35, 0.004]} s={[0.3, 2.7]} k={0.25} rot={[0, 0, PI / 2]} />
      {/* ceiling pendant (unlit) */}
      <Cy p={[0, 2.55, 2.5]} r={0.005} h={0.3} c="#2B2A3A" e={false} />
      <Cy p={[0, 2.69, 2.5]} r={0.06} h={0.02} c="#D8CFE0" />
      <Lathe p={[0, 2.26, 2.5]} pts={[[0.03, 0.14], [0.06, 0.12], [0.16, 0.02], [0.17, 0], [0.165, -0.005]]} c="#D8CFE0" dbl hull={0.03} />
      <Sph p={[0, 2.29, 2.5]} r={0.03} c="#ECE8F0" />

      {/* ---------------- rug + fringe */}
      <mesh position={[0, 0.006, 2.1]} rotation={FLOOR_ROT}><planeGeometry args={[2.6, 1.9]} /><meshLambertMaterial color={T("#FFFFFF")} map={tex("rug", 512, 374, P.rug)} /></mesh>
      {[-1, 1].flatMap((sd) => Array.from({ length: 16 }, (_, i) => <B key={`${sd}${i}`} p={[sd * 1.325, 0.006, 1.22 + i * 0.117]} s={[0.05, 0.004, 0.012]} c="#E7D3A0" e={false} flat />))}

      {/* ---------------- back wall: sofa, pillows, throw, blanket, towels, caddy */}
      <Blob p={[0, 0.55]} s={[2.7, 1.3]} k={0.5} />
      <SaggySofa />
      <Shade p={[0.63, 0.552, 0.62]} s={[0.44, 0.42]} k={0.35} kind="rad" rot={FLOOR_ROT} />
      <Pillow p={[-0.86, 0.72, 0.42]} c="#D9894E" rot={[-0.3, 0.3, 0.15]} />
      <Pillow p={[-0.48, 0.7, 0.41]} c="#6FA39A" rot={[-0.32, 0.1, -0.12]} s={0.95} />
      <Pillow p={[0.45, 0.71, 0.41]} c="#E7D3A0" rot={[-0.3, -0.15, 0.1]} map={tex("floral", 128, 128, P.floral)} />
      <Pillow p={[0.86, 0.69, 0.46]} c="#B65A6A" rot={[-0.35, -0.35, -0.18]} s={0.9} />
      <Pillow p={[-0.85, 0.07, 1.28]} c="#E2B04A" rot={[-PI / 2 + 0.05, 0, 0.6]} s={0.95} />
      <Blob p={[-0.85, 1.28]} s={[0.5, 0.45]} k={0.3} />
      {/* knitted throw over the left arm + fringe */}
      <group>
        <B p={[-1.04, 0.748, 0.56]} s={[0.24, 0.022, 0.5]} c="#5C7BA6" map={tex("knit", 128, 128, P.knit)} rot={[0, 0, 0.05]} />
        <B p={[-1.16, 0.5, 0.56]} s={[0.022, 0.46, 0.5]} c="#5C7BA6" map={tex("knit", 128, 128, P.knit)} rot={[0, 0, 0.07]} />
        <B p={[-0.925, 0.66, 0.56]} s={[0.022, 0.16, 0.5]} c="#5C7BA6" map={tex("knit", 128, 128, P.knit)} rot={[0, 0, -0.1]} />
        {Array.from({ length: 10 }, (_, i) => <B key={i} p={[-1.172, 0.25, 0.33 + i * 0.051]} s={[0.008, 0.06, 0.012]} c="#4A6690" e={false} flat rot={[0, 0, 0.07]} />)}
      </group>
      {o.blanket && (
        <group>
          <RB p={[-0.66, 0.585, 0.64]} s={[0.5, 0.08, 0.5]} r={0.035} c="#F4C6D0" map={tex("stars", 128, 128, P.stars)} rot={[0.05, 0.2, 0.06]} hull />
          <Sph p={[-0.52, 0.63, 0.72]} r={1} s={[0.18, 0.07, 0.15]} c="#F4C6D0" map={tex("stars", 128, 128, P.stars)} hull={0.05} rot={[0, 0.4, 0.1]} />
          <B p={[-0.76, 0.46, 0.955]} s={[0.3, 0.2, 0.02]} c="#F4C6D0" map={tex("stars", 128, 128, P.stars)} rot={[0.12, 0, 0.05]} />
        </group>
      )}
      {/* towel pile on the right arm + remote caddy */}
      <RB p={[1.04, 0.775, 0.72]} s={[0.22, 0.05, 0.3]} r={0.02} c="#F4F0E6" hull rot={[0, 0.08, 0]} />
      <RB p={[1.04, 0.82, 0.71]} s={[0.2, 0.045, 0.27]} r={0.018} c="#9CC3D5" hull rot={[0, -0.1, 0]} />
      <RB p={[1.045, 0.86, 0.72]} s={[0.18, 0.04, 0.24]} r={0.016} c="#E8B7A0" hull rot={[0, 0.15, 0]} />
      <group position={[1.045, 0.75, 0.27]}>
        <B p={[0, 0.06, 0]} s={[0.16, 0.12, 0.2]} c="#8E6A4E" />
        <B p={[0, 0.115, 0]} s={[0.14, 0.012, 0.18]} c="#3A2E28" e={false} />
        <B p={[-0.03, 0.15, 0.03]} s={[0.04, 0.12, 0.02]} c="#2B2A3A" rot={[0.1, 0, 0]} />
        <B p={[0.03, 0.14, -0.03]} s={[0.04, 0.1, 0.02]} c="#4A4A5A" rot={[-0.1, 0, 0]} />
      </group>
      {o.bunny === "sofa" && <MrEars p={[-0.32, 0.55, 0.66]} ry={0.4} lying />}

      {/* gallery wall above the sofa: Mum (gold, bigger, dried flower, picture light), baby, beach, drawing, wedding, school photo */}
      <PictureFrame p={[0.05, 1.74, 0]} w={0.48} h={0.6} frame="#C9A26B" b={0.045} mat={0.03} map={tex("mum", 256, 320, P.mum)} />
      <Tube pts={[[0.05, 2.04, 0.01], [-0.15, 2.23, 0.012]]} r={0.0015} c="#2B2A3A" seg={2} />
      <Tube pts={[[0.05, 2.04, 0.01], [0.25, 2.23, 0.012]]} r={0.0015} c="#2B2A3A" seg={2} />
      <group position={[0.24, 1.98, 0.035]} rotation={[0, 0, -0.6]}>
        {[0, 1, 2].map((i) => <Cy key={i} p={[(i - 1) * 0.012, 0.06, 0]} r={0.002} h={0.13} c="#8A7A5A" e={false} rot={[0, 0, (i - 1) * 0.2]} />)}
        <Sph p={[-0.02, 0.13, 0.004]} r={0.018} c="#C98A9A" />
        <Sph p={[0.012, 0.135, 0.004]} r={0.014} c="#E2B07A" />
        <Sph p={[0.03, 0.1, 0.004]} r={0.012} s={[1, 0.5, 0.4]} c="#8FA77A" rot={[0, 0, 0.6]} />
      </group>
      <Cy p={[0.05, 2.12, 0.07]} r={0.014} h={0.3} c="#C9A26B" rot={[0, 0, PI / 2]} />
      <B p={[0.05, 2.1, 0.03]} s={[0.02, 0.03, 0.06]} c="#C9A26B" e={false} />
      <PictureFrame p={[-0.55, 1.9, 0]} w={0.28} h={0.34} frame="#F4F0E6" map={tex("baby", 160, 200, P.baby)} />
      <PictureFrame p={[-0.6, 1.49, 0]} w={0.42} h={0.3} frame="#6E5A48" map={tex("beach", 256, 180, P.beach)} />
      <PictureFrame p={[0.64, 1.92, 0]} w={0.36} h={0.28} frame="#E86A6A" b={0.02} mat={0.012} map={tex("kidHouse", 256, 220, P.kidHouse)} />
      <PictureFrame p={[0.56, 1.5, 0]} w={0.24} h={0.3} frame="#C9C6D6" map={tex("wedding", 160, 200, P.wedding)} />
      <PictureFrame p={[-1.0, 1.72, 0]} w={0.2} h={0.26} frame="#2B2A3A" b={0.018} mat={0.01} rz={0.06} map={tex("school", 128, 166, P.school)} />
      <Cy p={[-1.0, 1.875, 0.008]} r={0.006} h={0.012} c="#C9A26B" rot={[PI / 2, 0, 0]} e={false} />

      {/* arc floor lamp over the side table */}
      <group>
        <Cy p={[2.05, 0.015, 0.32]} r={0.16} r2={0.15} h={0.03} c="#2B2A3A" />
        <Cy p={[2.05, 0.94, 0.32]} r={0.016} h={1.85} c="#2B2A3A" e={false} />
        <Tube pts={[[2.05, 1.85, 0.32], [1.98, 2.05, 0.35], [1.72, 2.06, 0.45], [1.52, 1.95, 0.5], [1.5, 1.8, 0.5]]} r={0.014} c="#2B2A3A" seg={24} />
        <Cy p={[1.5, 1.75, 0.5]} r={0.006} h={0.06} c="#2B2A3A" e={false} />
        <Cy p={[1.5, 1.6, 0.5]} r={0.2} r2={0.17} h={0.24} c={lampOn ? "#FFE2B0" : "#F2D3A0"} raw={lampOn} open seg={32} />
        <mesh position={[1.5, 1.6, 0.5]}><cylinderGeometry args={[0.168, 0.198, 0.235, 32, 1, true]} /><meshBasicMaterial color={lampOn ? "#FFD490" : T("#C9AE86")} side={THREE.BackSide} toneMapped={false} /></mesh>
        {[1.72, 1.48].map((y, i) => <mesh key={y} position={[1.5, y, 0.5]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[i ? 0.2 : 0.17, 0.004, 4, 32]} /><meshBasicMaterial color={INK} /></mesh>)}
        {lampOn && <Glow p={[1.5, 1.482, 0.5]} s={[0.39, 0.39]} c="#FFF2D0" rot={[PI / 2, 0, 0]} round />}
        <Sph p={[1.5, 1.56, 0.5]} r={0.04} c={lampOn ? "#FFF6E0" : "#E8E4E0"} raw={lampOn} />
        <Tube pts={[[2.1, 0.01, 0.2], [2.0, 0.01, 0.1], [1.88, 0.02, 0.02], [1.86, 0.27, 0.02]]} r={0.005} c="#2B2A3A" seg={16} />
        <WallSocket p={[1.86, 0.3, 0]} plugs={1} />
        <Blob p={[2.05, 0.32]} s={[0.5, 0.5]} k={0.4} />
      </group>
      {/* side table: drawer, mug rings, remote, tissues, mug(s), glasses case, bill */}
      <group position={[1.5, 0, 0.5]}>
        <Blob p={[0, 0]} s={[0.7, 0.7]} k={0.45} />
        {[[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].map(([x, z], i) => <B key={i} p={[x, 0.26, z]} s={[0.04, 0.52, 0.04]} c={mulHex(Wood, 0.85)} />)}
        <B p={[0, 0.535, 0]} s={[0.46, 0.03, 0.46]} c={Wood} />
        <Pl p={[0, 0.5505, 0]} s={[0.44, 0.44]} rot={FLOOR_ROT} map={tex("wood", 128, 128, P.wood)} />
        <B p={[0, 0.44, 0]} s={[0.42, 0.13, 0.42]} c={mulHex(Wood, 0.92)} />
        <B p={[0, 0.44, 0.212]} s={[0.36, 0.09, 0.008]} c={mulHex(Wood, 1.06)} />
        <Sph p={[0, 0.44, 0.222]} r={0.012} c="#C9A26B" />
        <B p={[0, 0.12, 0]} s={[0.4, 0.02, 0.4]} c={Wood} />
        <B p={[0.02, 0.15, 0.02]} s={[0.2, 0.04, 0.26]} c="#5BA6E0" rot={[0, 0.2, 0]} />
        <B p={[0.0, 0.185, 0.0]} s={[0.18, 0.03, 0.24]} c="#E86A6A" rot={[0, -0.1, 0]} />
        <MugRing p={[-0.12, 0.552, 0.1]} /><MugRing p={[0.08, 0.552, 0.14]} r={0.036} /><MugRing p={[-0.04, 0.552, -0.12]} r={0.04} />
        <RB p={[0.12, 0.565, -0.1]} s={[0.05, 0.022, 0.16]} r={0.008} c="#2B2A3A" hull rot={[0, 0.3, 0]} />
        {[0, 1, 2].map((i) => <Sph key={i} p={[0.12 + Math.sin(0.3) * (i - 1) * 0.03, 0.577, -0.1 + Math.cos(0.3) * (i - 1) * 0.03]} r={0.006} c={i ? "#9A9AA8" : "#E86A6A"} />)}
        <B p={[-0.13, 0.6, -0.12]} s={[0.12, 0.1, 0.12]} c="#E8B7A0" />
        <Sph p={[-0.13, 0.66, -0.12]} r={0.035} s={[1, 0.8, 0.7]} c="#FBF8F4" hull={0.06} />
        {o.sideMugs >= 2 ? <><Mug p={[0.0, 0.55, 0.08]} c="#5B8FD9" ry={0.4} fill="#7A4A30" marsh /><Mug p={[0.13, 0.55, 0.13]} c="#E86A6A" ry={-0.8} fill="#7A4A30" marsh /></> : <Mug p={[0.02, 0.55, 0.09]} c="#5B8FD9" ry={0.5} fill="#6A4A3A" />}
        <RB p={[-0.12, 0.562, 0.12]} s={[0.15, 0.024, 0.055]} r={0.012} c="#3E5A50" hull rot={[0, -0.4, 0]} />
        <group position={[0.06, 0.552, -0.02]} rotation={[0, 0.25, 0]}><B p={[0, 0.002, 0]} s={[0.17, 0.004, 0.1]} c="#F0EBDD" e={INK} /><Pl p={[0, 0.0045, 0]} s={[0.166, 0.096]} rot={FLOOR_ROT} map={tex("envelope", 160, 96, P.envelope)} /></group>
      </group>
      {/* magazine rack by the left arm, slippers by the right */}
      <group position={[-1.32, 0, 0.82]} rotation={[0, 0.15, 0]}>
        {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.07, 0.17, 0]} s={[0.02, 0.32, 0.3]} c="#8E6A4E" rot={[0, 0, sd * 0.2]} />)}
        <B p={[0, 0.02, 0]} s={[0.2, 0.03, 0.3]} c="#8E6A4E" />
        {([["#E86A6A", "#2B2A3A", "LIFE", 1], ["#5BA6E0", "#F2C14E", "HOME", 2], ["#6FBF5A", "#7E6A8C", "GARDEN", 3]] as [string, string, string, number][]).map(([bg, ac, ti, sd], i) => (
          <group key={ti} position={[(i - 1) * 0.03, 0.22 + i * 0.02, (i - 1) * 0.05]} rotation={[0, PI / 2, (i - 1) * 0.15]}>
            <B s={[0.21, 0.28, 0.006]} c={bg} e={INK} />
            <Pl p={[0, 0, 0.0035]} s={[0.2, 0.27]} map={tex("mag" + sd, 128, 170, magP(bg, ac, ti, sd))} />
          </group>
        ))}
        <Blob p={[0, 0]} s={[0.4, 0.45]} k={0.35} />
      </group>
      <Slipper p={[0.66, 0, 1.2]} ry={0.25} />
      <Slipper p={[0.86, 0, 1.28]} ry={-0.35} />
      {/* monstera in the back-left corner */}
      <Monstera p={[-2.55, 0, 0.45]} />
      <Blob p={[-2.55, 0.45]} s={[0.7, 0.7]} k={0.45} />
      {/* iron socket on the back wall */}
      <WallSocket p={[-1.72, 0.3, 0]} plugs={o.board === "up" ? 1 : 0} />

      {/* ---------------- centre: coffee table + dressing, toys, crisps bag */}
      <group position={[0, 0, 2.0]}>
        <Blob p={[0, 0]} s={[1.6, 0.95]} k={0.45} y={0.008} />
        <B p={[0, 0.42, 0]} s={[1.2, 0.05, 0.6]} c={Wood} />
        <Pl p={[0, 0.4455, 0]} s={[1.18, 0.58]} rot={FLOOR_ROT} map={tex("wood", 128, 128, P.wood, [2, 1])} />
        <B p={[0, 0.38, 0.27]} s={[1.1, 0.05, 0.02]} c={mulHex(Wood, 0.85)} />
        <B p={[0, 0.38, -0.27]} s={[1.1, 0.05, 0.02]} c={mulHex(Wood, 0.85)} />
        {[[-0.54, -0.24], [0.54, -0.24], [-0.54, 0.24], [0.54, 0.24]].map(([x, z], i) => <Cy key={i} p={[x, 0.2, z]} r={0.024} r2={0.034} h={0.4} c={mulHex(Wood, 0.85)} />)}
        <B p={[0, 0.12, 0]} s={[1.08, 0.025, 0.5]} c={Wood} />
        {/* lower shelf: magazines, board-game box, sewing biscuit tin + spools */}
        {[0, 1, 2].map((i) => <group key={i} position={[-0.34 + i * 0.01, 0.137 + i * 0.008, 0.02]} rotation={[0, i * 0.12 - 0.1, 0]}><B s={[0.22, 0.006, 0.29]} c={["#E86A6A", "#5BA6E0", "#6FBF5A"][i]} e={INK} /><Pl p={[0, 0.0035, 0]} s={[0.21, 0.28]} rot={FLOOR_ROT} map={tex("mag" + (i + 1), 128, 170, magP(["#E86A6A", "#5BA6E0", "#6FBF5A"][i], ["#2B2A3A", "#F2C14E", "#7E6A8C"][i], ["LIFE", "HOME", "GARDEN"][i], i + 1))} /></group>)}
        <group position={[0.05, 0.165, 0.0]} rotation={[0, 0.05, 0]}><B s={[0.36, 0.06, 0.26]} c="#F4F0E6" /><Pl p={[0, 0.0305, 0]} s={[0.35, 0.25]} rot={FLOOR_ROT} map={tex("board", 128, 128, P.board)} /></group>
        <group position={[0.38, 0.1325, 0.0]}>
          <Cy p={[0, 0.03, 0]} r={0.08} h={0.06} c="#5B8FD9" />
          <Cy p={[0.0, 0.063, 0.0]} r={0.078} h={0.004} c="#3A5A9A" e={false} />
          {[[0.03, 0.02, "#E86A6A"], [-0.03, 0.025, "#F2C14E"], [0.0, -0.035, "#6FBF5A"], [0.04, -0.03, "#F4F0E6"]].map(([x, z, c], i) => <Cy key={i} p={[x as number, 0.075, z as number]} r={0.012} h={0.022} c={c as string} e={false} />)}
          <Cy p={[0.13, 0.02, 0.05]} r={0.08} h={0.012} c="#5B8FD9" rot={[0.4, 0, 0.2]} />
        </group>
        {/* table top by story state */}
        <MugRing p={[0.42, 0.4475, -0.15]} /><MugRing p={[-0.5, 0.4475, 0.18]} r={0.034} />
        {o.table === "clue" && (
          <>
            <LunchBox p={[-0.26, 0.445, 0.02]} ry={0.15} open={o.lunch === "open"} />
            <FoldedNote p={[0.03, 0.445, 0.16]} ry={-0.2} />
            <SandwichBag p={[-0.02, 0.445, -0.12]} ry={0.4} />
            <Apple p={[0.15, 0.445, -0.06]} />
            <TapeRoll p={[0.36, 0.445, 0.06]} />
            <Scissors p={[0.42, 0.445, -0.14]} ry={0.8} />
            <GamePad p={[-0.48, 0.445, -0.14]} ry={0.5} />
          </>
        )}
        {o.table === "everyday" && (
          <>
            <group position={[-0.25, 0.448, 0.05]} rotation={[0, 0.3, 0]}><B s={[0.22, 0.006, 0.29]} c="#5BA6E0" e={INK} /><Pl p={[0, 0.0035, 0]} s={[0.21, 0.28]} rot={FLOOR_ROT} map={tex("mag2", 128, 170, magP("#5BA6E0", "#F2C14E", "HOME", 2))} /></group>
            <GamePad p={[0.05, 0.445, 0.12]} ry={-0.4} />
            <Mug p={[0.3, 0.445, -0.12]} c="#E7D3A0" ry={0.8} fill="#6A4A3A" />
            <group position={[-0.02, 0.445, -0.14]}><Lathe pts={[[0, 0], [0.06, 0], [0.09, 0.05], [0.095, 0.055], [0, 0.01]]} c="#F4F0E6" dbl hull={0.04} />{[0, 1, 2, 3].map((i) => <Sph key={i} p={[Math.cos(i * 1.6) * 0.035, 0.05 + (i === 3 ? 0.03 : 0), Math.sin(i * 1.6) * 0.035]} r={0.03} c="#F29A4A" hull={0.06} />)}</group>
            <Cy p={[0.45, 0.449, 0.15]} r={0.05} h={0.008} c="#C9A36B" />
          </>
        )}
        {o.table === "cleared" && (
          <>
            {[0, 1].map((i) => <group key={i} position={[-0.3, 0.448 + i * 0.007, 0.0]} rotation={[0, 0.05 * i, 0]}><B s={[0.22, 0.006, 0.29]} c={i ? "#E86A6A" : "#6FBF5A"} e={INK} /><Pl p={[0, 0.0035, 0]} s={[0.21, 0.28]} rot={FLOOR_ROT} map={tex("mag" + (i ? 1 : 3), 128, 170, magP(i ? "#E86A6A" : "#6FBF5A", i ? "#2B2A3A" : "#7E6A8C", i ? "LIFE" : "GARDEN", i ? 1 : 3))} /></group>)}
            <Cy p={[0.3, 0.449, 0.05]} r={0.05} h={0.008} c="#C9A36B" />
          </>
        )}
        {o.table === "payoff" && (
          <>
            <group position={[0.0, 0.445, -0.02]}>
              <Lathe pts={[[0, 0], [0.07, 0], [0.11, 0.06], [0.115, 0.065], [0, 0.012]]} c="#F2C14E" dbl hull={0.04} />
              {Array.from({ length: 9 }, (_, i) => <Sph key={i} p={[Math.cos(i * 2.4) * 0.05 * (i % 3 ? 1 : 0.4), 0.055 + (i % 4) * 0.008, Math.sin(i * 2.4) * 0.05 * (i % 3 ? 1 : 0.4)]} r={0.022} s={[1, 0.25, 0.8]} c="#F2D9A0" rot={[i, i * 0.7, 0]} />)}
            </group>
            <GamePad p={[-0.3, 0.445, 0.1]} ry={0.4} />
            <GamePad p={[0.3, 0.445, 0.12]} ry={-0.3} c="#EDEDF2" />
            <Cy p={[-0.42, 0.449, -0.15]} r={0.05} h={0.008} c="#C9A36B" />
            <Cy p={[0.45, 0.449, -0.14]} r={0.05} h={0.008} c="#C9A36B" />
          </>
        )}
        {o.headphones !== "none" && <RedHeadphones p={[o.table === "payoff" ? 0.38 : 0.2, 0.445, o.table === "clue" ? 0.17 : -0.05]} ry={-0.3} state={o.headphones} />}
      </group>
      {/* crumpled crisps bag under the table, toys on the rug, phone + charging cable */}
      <group position={[0.22, 0, 2.1]} rotation={[0, 0.6, 0]}>
        <Sph p={[0, 0.03, 0]} r={1} s={[0.08, 0.03, 0.06]} c="#D9483E" map={tex("crisps", 128, 64, P.crisps)} hull={0.06} rot={[0.2, 0, 0.3]} />
        <Sph p={[0.06, 0.025, 0.02]} r={1} s={[0.035, 0.025, 0.045]} c="#D9483E" hull={0.08} rot={[0, 0.5, 0.4]} />
      </group>
      <ToyBlock p={[-0.72, 0.04, 2.74]} c="#E86A6A" ry={0.3} />
      <ToyBlock p={[-0.58, 0.04, 2.83]} c="#F2C14E" ry={-0.2} />
      <ToyBlock p={[-0.65, 0.12, 2.77]} c="#5BA6E0" ry={0.55} />
      <ToyBlock p={[2.12, 0.04, 3.92]} c="#6FBF5A" ry={0.9} />
      {o.bunny === "rug" && <MrEars p={[-0.35, 0.006, 2.88]} ry={0.6} />}
      <RB p={[1.0, 0.012, 2.86]} s={[0.075, 0.01, 0.15]} r={0.004} c="#3A3A4A" hull rot={[0, 0.4, 0]} />
      <B p={[0.99, 0.019, 2.82]} s={[0.025, 0.004, 0.025]} c="#2B2A3A" e={false} rot={[0, 0.4, 0]} />
      <Tube pts={[[2.96, 0.29, 3.2], [2.93, 0.06, 3.2], [2.85, 0.008, 3.3], [2.5, 0.008, 3.42], [2.15, 0.008, 3.12], [1.75, 0.008, 3.3], [1.38, 0.01, 3.04], [1.12, 0.011, 2.95], [1.03, 0.012, 2.92]]} r={0.005} c="#EDEDF2" seg={64} />
      <WallSocket p={[2.985, 0.3, 3.2]} rot={[0, -PI / 2, 0]} plugs={1} />
      {/* dropped sock + dust bunny near the door */}
      <RB p={[2.36, 0.012, 4.05]} s={[0.07, 0.02, 0.17]} r={0.008} c="#F4F0E6" rot={[0, 0.7, 0]} hull />
      <B p={[2.39, 0.024, 4.08]} s={[0.07, 0.003, 0.02]} c="#E86A6A" e={false} rot={[0, 0.7, 0]} />
      <Sph p={[2.78, 0.015, 4.72]} r={0.025} s={[1.4, 0.6, 1]} c="#8E8A9A" />
      {/* pouffe */}
      <Pouffe p={[1.75, 0, 2.25]} />
      <Blob p={[1.75, 2.25]} s={[0.7, 0.7]} k={0.4} />

      {/* ---------------- ironing area: board (up or folded), iron, shirt, cord, basket, floor mug */}
      {o.board === "up" ? (
        <>
          <Blob p={[BOARD_P[0] - 0.05, BOARD_P[2]]} s={[1.4, 0.6]} k={0.4} ry={BOARD_RY} />
          <IroningBoard p={BOARD_P} ry={BOARD_RY}>
            {o.shirt && <BoardShirt />}
          </IroningBoard>
          <group position={BOARD_P} rotation={[0, BOARD_RY, 0]}><SteamIron p={[-0.72, 0.85, 0]} ry={PI} up /></group>
          <Tube pts={[[-1.73, 0.9, 2.45], [-1.82, 0.6, 2.4], [-1.85, 0.02, 2.0], [-1.8, 0.012, 1.2], [-1.75, 0.012, 0.4], [-1.72, 0.04, 0.06], [-1.72, 0.28, 0.03]]} r={0.005} c="#2B2A3A" seg={48} />
          <Mug p={[-1.42, 0, 1.82]} c="#E86A6A" ry={0.6} fill="#6A4A3A" />
        </>
      ) : (
        <>
          <IroningBoard p={[-2.86, 0, 1.2]} ry={PI} folded />
          <SteamIron p={[-2.7, 0, 1.52]} ry={PI / 2} up />
          <mesh position={[-2.62, 0.012, 1.58]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.05, 0.005, 5, 18]} /><meshLambertMaterial color={T("#2B2A3A")} /></mesh>
        </>
      )}
      <LaundryBasket p={[-1.75, 0, 2.95]} ry={0.3} />
      <Blob p={[-1.75, 2.95]} s={[0.75, 0.75]} k={0.45} />

      {/* ---------------- left wall: TV console, bookshelf, yarn basket */}
      <TvConsole tv={o.tv} />
      <Blob p={[-2.72, 2.4]} s={[0.7, 1.9]} k={0.45} />
      <Bookshelf fairyWire={o.fairy} />
      <Blob p={[-2.82, 4.6]} s={[0.5, 1.8]} k={0.45} />
      <group position={[-2.5, 0, 3.55]}>
        <Cy p={[0, 0.11, 0]} r={0.16} r2={0.18} h={0.22} c="#C9A36B" open map={tex("weave", 128, 128, P.weave, [5, 1])} />
        <Cy p={[0, 0.01, 0]} r={0.16} h={0.02} c="#A8844A" e={false} />
        {([["#B65A6A", -0.06, 0.02], ["#6FA39A", 0.06, -0.03], ["#F2C14E", 0.0, 0.07], ["#E7D3A0", 0.04, 0.05]] as [string, number, number][]).map(([c, x, z], i) => <Sph key={i} p={[x, 0.2 + (i === 3 ? 0.05 : 0), z]} r={0.065} c={c} map={tex("yarn", 64, 64, P.yarn)} hull={0.05} rot={[i, i * 2, 0]} />)}
        <Cy p={[0.02, 0.3, 0.0]} r={0.004} h={0.38} c="#C9CDD6" rot={[0.5, 0, 0.3]} e={false} />
        <Cy p={[-0.02, 0.3, 0.02]} r={0.004} h={0.38} c="#C9CDD6" rot={[0.4, 0, -0.4]} e={false} />
        <Blob p={[0, 0]} s={[0.5, 0.5]} k={0.4} />
      </group>

      {/* ---------------- right wall: window + exterior, cat bed, photo string, door, switch, clock (anim), lanyard */}
      <WindowWall night={!day} />
      <Exterior day={day} moon={o.moon} />
      <CatBed p={[2.45, 0, 2.78]} />
      <Blob p={[2.45, 2.78]} s={[0.6, 0.55]} k={0.35} />
      <Tube pts={[[2.97, 1.82, 2.86], [2.965, 1.76, 3.1], [2.962, 1.73, 3.35], [2.965, 1.76, 3.6], [2.97, 1.82, 3.84]]} r={0.0018} c="#E9E2D6" seg={24} />
      {[2.98, 3.22, 3.47, 3.71].map((z, i) => {
        const y = 1.82 - 0.09 * Math.sin(((z - 2.86) / 0.98) * PI);
        return (
          <group key={z} position={[2.958, y - 0.07, z]} rotation={[0, -PI / 2, 0]}>
            <group rotation={[0, 0, (i % 2 ? 1 : -1) * 0.08]}>
              <B p={[0, 0, 0.002]} s={[0.1, 0.12, 0.003]} c="#FBF8F0" e={INKB} />
              <Pl p={[0, 0.008, 0.004]} s={[0.088, 0.088]} map={tex("pol" + i, 128, 150, polaroidP(i + 1))} />
              <B p={[0, 0.065, 0.006]} s={[0.012, 0.03, 0.008]} c={["#E86A6A", "#5BA6E0", "#F2C14E", "#6FBF5A"][i]} e={false} />
            </group>
          </group>
        );
      })}
      <DoorLeaf angle={o.doorAngle} shirt={o.hangerShirt} />
      <LightSwitch p={[2.99, 1.2, 3.82]} rot={[0, -PI / 2, 0]} />
      <group position={[2.98, 1.52, 5.15]} rotation={[0, -PI / 2, 0]}>
        <B p={[0, 0, 0.01]} s={[0.12, 0.05, 0.02]} c="#8E6A4E" />
        <Cy p={[0, 0, 0.04]} r={0.008} h={0.04} c="#C9A26B" rot={[PI / 2, 0, 0]} e={false} />
        {o.lanyard && <>
          <Tube pts={[[-0.006, 0.0, 0.05], [-0.05, -0.2, 0.04], [0, -0.36, 0.035], [0.05, -0.2, 0.04], [0.006, 0.0, 0.05]]} r={0.005} c="#E8893A" seg={24} />
          <B p={[0, -0.42, 0.035]} s={[0.07, 0.1, 0.004]} c="#F4F0E6" />
          <B p={[0, -0.395, 0.038]} s={[0.05, 0.02, 0.002]} c="#5BA6E0" e={false} />
          <Pl p={[-0.018, -0.435, 0.0375]} s={[0.022, 0.028]} c="#E8E2DA" />
        </>}
      </group>
      {/* front wall (z=6): hill print, small wall shelf with books + plant, socket */}
      <PictureFrame p={[1.9, 1.5, 6]} w={0.6} h={0.8} frame="#2B2A3A" map={tex("print", 192, 256, P.print)} rot={[0, PI, 0]} />
      <group position={[0.4, 1.4, 6]} rotation={[0, PI, 0]}>
        <B p={[0, 0, 0.1]} s={[0.8, 0.03, 0.2]} c="#A97C56" />
        {[0, 1, 2, 3, 4].map((i) => <B key={i} p={[-0.3 + i * 0.045, 0.12, 0.1]} s={[0.04, 0.2 + (i % 3) * 0.03, 0.15]} c={BOOK_COLS[(i * 3) % 8]} e={INKB} />)}
        <Cy p={[0.25, 0.06, 0.1]} r={0.05} h={0.1} c="#F4F0E6" />
        {[0, 1, 2, 3].map((i) => <Sph key={i} p={[0.25 + Math.cos(i * 1.6) * 0.03, 0.14 + (i % 2) * 0.03, 0.1 + Math.sin(i * 1.6) * 0.03]} r={0.035} c="#5A9A62" />)}
      </group>
      <WallSocket p={[-1.2, 0.3, 6]} rot={[0, PI, 0]} plugs={0} />

      {/* ---------------- critic pass: dress the last bare wall patches + ceiling */}
      {/* back wall, left of the gallery: floating shelf with a little radio, trailing pothos, tiny frame */}
      <group position={[-1.5, 1.98, 0]}>
        <B p={[0, 0, 0.09]} s={[0.46, 0.025, 0.18]} c="#8E6A4E" />
        {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.17, -0.05, 0.03]} s={[0.02, 0.08, 0.06]} c="#3A2E28" e={false} />)}
        <Shade p={[0, -0.07, 0.004]} s={[0.46, 0.12]} k={0.3} />
        <group position={[-0.1, 0.0125, 0.09]}>
          <RB p={[0, 0.045, 0]} s={[0.16, 0.09, 0.07]} r={0.012} c="#D96A4E" hull />
          <Cy p={[-0.035, 0.045, 0.036]} r={0.026} h={0.004} c="#3A3248" rot={[PI / 2, 0, 0]} e={false} />
          {[0, 1, 2].map((i) => <B key={i} p={[0.03 + i * 0.016, 0.06, 0.036]} s={[0.008, 0.008, 0.004]} c="#F4F0E6" e={false} />)}
          <B p={[0.045, 0.03, 0.036]} s={[0.05, 0.012, 0.003]} c="#F2D3A0" e={false} />
          <Cy p={[0.06, 0.15, 0]} r={0.0025} h={0.13} c="#9A9AA8" rot={[0, 0, -0.3]} e={false} />
        </group>
        <group position={[0.12, 0.0125, 0.09]}>
          <Cy p={[0, 0.045, 0]} r={0.045} r2={0.055} h={0.09} c="#E7D3A0" />
          <Cy p={[0, 0.088, 0]} r={0.047} h={0.004} c="#3A2A22" e={false} />
          {[0, 1, 2, 3, 4].map((i) => <Sph key={i} p={[Math.cos(i * 1.3) * 0.03, 0.1, Math.sin(i * 1.3) * 0.03]} r={0.022} s={[1, 0.6, 1]} c={i % 2 ? "#4E8A5A" : "#6FA36A"} />)}
          {[-1, 1].map((sd) => <Tube key={sd} pts={[[sd * 0.04, 0.09, 0.03], [sd * 0.07, -0.05, 0.06], [sd * 0.06, -0.2, 0.05], [sd * 0.08, -0.32 - (sd > 0 ? 0.08 : 0), 0.04]]} r={0.003} c="#4E7A44" seg={16} />)}
          {[-1, 1].flatMap((sd) => [0.0, -0.12, -0.24].map((y, i) => <Sph key={`${sd}${i}`} p={[sd * (0.065 + i * 0.005), y, 0.058]} r={0.016} s={[1.2, 0.8, 0.5]} c={i % 2 ? "#5A9A62" : "#4E8A5A"} rot={[0, 0, sd * 0.6]} />))}
        </group>
        <PictureFrame p={[0.0, 0.0125 + 0.07, 0.03]} w={0.09} h={0.12} frame="#F4F0E6" map={tex("baby", 160, 200, P.baby)} b={0.012} mat={0.008} d={0.012} rot={[-0.12, 0, 0]} />
      </group>
      {/* back wall, right of the lamp: wall calendar (red X days) + thermostat */}
      <group position={[2.55, 1.72, 0]}>
        <Cy p={[0, 0.2, 0.006]} r={0.005} h={0.012} c="#2B2A3A" rot={[PI / 2, 0, 0]} e={false} />
        <B p={[0, 0, 0.004]} s={[0.3, 0.4, 0.008]} c="#F4F0E6" e={INKB} />
        <Pl p={[0, 0.1, 0.0085]} s={[0.28, 0.17]} map={tex("print", 192, 256, P.print)} />
        <Pl p={[0, -0.09, 0.0085]} s={[0.28, 0.19]} map={tex("cal", 128, 96, CAL)} />
      </group>
      <group position={[2.55, 1.32, 0]}>
        <RB p={[0, 0, 0.012]} s={[0.1, 0.1, 0.024]} r={0.01} c="#EDEBE6" hull />
        <Cy p={[0, 0, 0.026]} r={0.032} h={0.006} c="#C9CDD6" rot={[PI / 2, 0, 0]} e={INK} />
        <B p={[0, 0.012, 0.03]} s={[0.004, 0.022, 0.002]} c="#D9483E" e={false} />
      </group>
      {/* left wall between the monstera and the TV: small framed print, light switch, coat-free hook */}
      <OnLeft z={1.12}>
        <PictureFrame p={[0, 1.62, 0]} w={0.3} h={0.4} frame="#6E5A48" map={tex("print", 192, 256, P.print)} rz={-0.02} />
        <LightSwitch p={[0.18, 1.15, 0]} />
        <WallSocket p={[-0.2, 0.3, 0]} plugs={0} />
      </OnLeft>
      {/* ceiling: smoke alarm + a hairline crack */}
      <group position={[0.9, 2.695, 3.7]} rotation={[PI / 2, 0, 0]}>
        <Cy p={[0, 0, 0.015]} r={0.06} r2={0.065} h={0.03} c="#EDEBE6" rot={[PI / 2, 0, 0]} />
        <Glow p={[0.03, 0.0, 0.031]} s={[0.008, 0.008]} c="#D9483E" rot={[0, 0, 0]} round />
      </group>
      <Tube pts={[[-1.6, 2.695, 4.2], [-1.3, 2.695, 4.05], [-1.1, 2.695, 4.12], [-0.8, 2.695, 3.95]]} r={0.002} c={mulHex(pal.ceil, 0.7)} seg={16} raw />

      {/* ---------------- painted light */}
      {lampOn && (
        <>
          <LightDecal p={[1.5, 2.2, 0.013]} size={[1.6, 1.8]} color={L} strength={0.7} kind="cone" />
          <LightDecal p={[1.5, 0.95, 0.013]} size={[1.4, 1.4]} color={L} strength={0.4} kind="cone" rot={[0, 0, PI]} />
          <Pool p={[1.45, 0.009, 0.95]} s={[2.0, 1.4]} color={L} k={0.5} />
          <Pool p={[0.6, 0.01, 1.7]} s={[2.4, 1.8]} color={L} k={0.18} />
          <Pool p={[1.045, 0.745, 0.5]} s={[0.36, 0.9]} color={L} k={0.4} />
          <Pool p={[1.5, 0.553, 0.5]} s={[0.55, 0.55]} color={L} k={0.4} />
          <Pool p={[0.63, 0.56, 0.6]} s={[0.7, 0.6]} color={L} k={0.22} />
          <Pool p={[0.6, 0.85, 0.2]} s={[1.2, 0.8]} color={L} k={0.18} rot={[-0.28, 0, 0]} />
          <Pool p={[1.5, 2.695, 0.5]} s={[1.6, 1.6]} color={L} k={0.3} rot={[PI / 2, 0, 0]} />
          <Pool p={[1.5, 1.2, 0.012]} s={[2.2, 2.2]} color={L} k={0.18} rot={[0, 0, 0]} />
          <Halo p={[1.5, 1.6, 0.73]} s={1.1} c="#FFD9A0" o={0.45} />
        </>
      )}
      {o.picLight && (
        <>
          <Glow p={[0.05, 2.104, 0.07]} s={[0.26, 0.012]} c="#FFE9C0" rot={[PI / 2, 0, 0]} />
          <LightDecal p={[0.05, 1.75, 0.03]} size={[0.8, 0.8]} color={L} strength={0.2} kind="cone" rot={[0, 0, PI]} />
        </>
      )}
      {night && (
        <>
          <LightDecal p={[2.1, 0.009, 1.7]} size={[1.3, 1.8]} color={[120, 140, 230]} strength={0.18} kind="patch" rot={[-PI / 2, 0, 0.18]} />
          <LightDecal p={[3.45, 0.007, 4.4]} size={[0.9, 0.6]} color={[255, 203, 138]} strength={0.35} kind="patch" rot={[-PI / 2, 0, 0.5]} />
          <LightDecal p={[4.6, 1.1, 4.3]} size={[0.5, 2.0]} color={[255, 203, 138]} strength={0.2} kind="patch" rot={[0, -PI / 2, 0]} />
          <Glow p={[2.995, 0.012, 4.45]} s={[0.04, 0.012]} c="#FFCB7A" rot={[0, -PI / 2, 0]} />
        </>
      )}
      {o.light === "evening" && (
        <LightDecal p={[3.45, 0.007, 4.4]} size={[0.9, 0.6]} color={[255, 203, 138]} strength={0.25} kind="patch" rot={[-PI / 2, 0, 0.5]} />
      )}
      {day && (
        <>
          <LightDecal p={[0.6, 0.012, 1.95]} size={[1.8, 1.2]} color={[230, 236, 255]} strength={0.4} kind="patch" rot={[-PI / 2, 0, 0.25]} />
          <LightDecal p={[2.1, 0.011, 1.7]} size={[1.4, 1.8]} color={[230, 236, 255]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0.1]} />
          <Halo p={[2.97, 1.55, 1.7]} s={3.0} c="#DCE6FF" o={0.3} rot={[0, -PI / 2, 0]} />
          <Pool p={[0, 1.5, 0.014]} s={[3.0, 1.6]} color={[200, 215, 255]} k={0.12} rot={[0, 0, 0]} />
          <Shaft a={[[3.0, 2.2, 0.95], [3.0, 2.2, 2.45]]} b={[[0.1, 0.012, 1.4], [0.1, 0.012, 2.6]]} o={0.12} />
          <Pool p={[1.04, 0.745, 0.5]} s={[0.3, 0.8]} color={[230, 236, 255]} k={0.2} />
        </>
      )}
    </>
  );
};
const StaticMemo = React.memo(StaticRoom, (a, b) => a.k === b.k);

/** sun shaft: a quad from the window (a = top edge) to the floor (b = bottom edge), additive with a soft fade */
const Shaft: React.FC<{ a: [V3, V3]; b: [V3, V3]; o: number }> = ({ a, b, o }) => {
  const g = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...a[0], ...a[1], ...b[0], ...b[1]], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geo.setIndex([0, 2, 1, 2, 3, 1]); return geo;
  }, [JSON.stringify(a), JSON.stringify(b)]);
  return <mesh geometry={g}><meshBasicMaterial map={tex("shaft", 64, 128, P.shaft)} color="#E6ECFF" transparent opacity={o} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>;
};

/* ================================================================== animated part (driven by t only) */
const Motes: React.FC<{ t: number; box: [V3, V3]; col: string; n?: number; seed?: number }> = ({ t, box, col, n = 16, seed = 77 }) => {
  const r = rng(seed); const m = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  const tt = step(t, 15); const [a, b] = box;
  return <>{m.map(([u, v, w, d], i) => {
    const y = a[1] + ((v + tt * 0.025 * (0.5 + d)) % 1) * (b[1] - a[1]);
    return <mesh key={i} position={[a[0] + u * (b[0] - a[0]) + Math.sin(tt * 0.8 + i) * 0.02, y, a[2] + w * (b[2] - a[2]) + Math.cos(tt * 0.6 + i * 2) * 0.02]}><sphereGeometry args={[0.0055, 6, 5]} /><meshBasicMaterial color={col} transparent opacity={0.45 + 0.35 * Math.sin(tt * 2 + i)} toneMapped={false} depthWrite={false} /></mesh>;
  })}</>;
};

const AnimRoom: React.FC<{ t: number; o: R }> = ({ t, o }) => {
  const tt = step(t, 15);
  const tvTex = o.tv === "game" ? tex("tvGame", 256, 144, P.tvGame, [1, 1]) : null;
  if (tvTex) tvTex.offset.x = tt * 0.06;
  const flick = 0.9 + 0.1 * Math.sin(tt * 13.1) * Math.sin(tt * 4.7);
  return (
    <>
      <WallClock p={[2.97, 2.43, 4.45]} rot={[0, -PI / 2, 0]} h={o.clock[0]} m={o.clock[1]} t={t} />
      {o.board === "up" && o.iron !== "cold" && (
        <group position={BOARD_P} rotation={[0, BOARD_RY, 0]}>
          <Puffs p={[-0.66, 0.96, 0]} t={t} n={o.iron === "hot" ? 7 : 3} op={o.iron === "hot" ? 0.5 : 0.22} h={o.iron === "hot" ? 0.45 : 0.3} seed={3} />
        </group>
      )}
      {tvTex && (
        <>
          <OnLeft z={2.4}>
            <Glow p={[0, 0.99, 0.1855]} s={[1.04, 0.585]} map={tvTex} o={flick} />
            <Halo p={[0, 0.98, 0.006]} s={1.9} c="#6FD0C0" o={0.28 * flick} />
          </OnLeft>
          <LightDecal p={[-2.2, 0.008, 2.4]} size={[1.6, 1.8]} color={[111, 208, 192]} strength={0.3 * flick} kind="patch" rot={FLOOR_ROT} />
          <LightDecal p={[-1.4, 0.95, 0.012]} size={[1.6, 1.6]} color={[111, 208, 192]} strength={0.1 * flick} kind="patch" />
        </>
      )}
      {/* console power LED */}
      <OnLeft z={2.4}><Glow p={[0.14, 0.12, 0.343]} s={[0.012, 0.006]} c={o.tv === "game" ? "#6CF0B0" : (Math.floor(tt * 2) % 2 ? "#F29A4A" : "#5A3A2A")} /></OnLeft>
      {/* fairy bulbs twinkle */}
      {o.fairy > 0 && (
        <OnLeft z={4.6}>
          {Array.from({ length: Math.min(3, o.fairy) }, (_, k) => fairyPts(k).map((q, i) => {
            const kk = 0.62 + 0.38 * Math.sin(tt * 3 + i * 1.7 + k * 2.3);
            return (
              <group key={`${k}${i}`} position={q}>
                <mesh><sphereGeometry args={[0.011, 8, 6]} /><meshBasicMaterial color={mixHex("#E8B860", "#FFF4D8", kk)} toneMapped={false} /></mesh>
                <Halo p={[0, 0, 0.01]} s={0.09} c="#FFD98A" o={0.5 * kk} />
              </group>
            );
          }))}
        </OnLeft>
      )}
      {/* the cat */}
      {o.cat === "radiator" && <GingerCat p={[2.72, 0.8, 1.72]} ry={-PI / 2} t={t} tailAt={o.catTailAt} earAt={o.catEarAt} stretchAt={o.catStretchAt} />}
      {o.cat === "bed" && <GingerCat p={[2.45, 0.05, 2.78]} ry={-PI / 2 + 0.6} t={t} tailAt={o.catTailAt} earAt={o.catEarAt} stretchAt={o.catStretchAt} s={0.95} />}
      {/* dust motes */}
      {o.motes && o.lamp && <Motes t={t} box={[[1.15, 0.9, 0.5], [1.85, 2.0, 1.3]]} col="#FFF0D0" />}
      {o.motes && o.light === "morning" && <Motes t={t} box={[[1.4, 0.6, 1.1], [2.8, 1.9, 2.4]]} col="#F4F6FF" n={20} seed={91} />}
    </>
  );
};

/* ================================================================== public set components */
export const LivingRoomSet: React.FC<{ t: number } & LivingRoomOpts> = ({ t, ...opts }) => {
  const o = resolve(opts);
  const k = JSON.stringify(o);
  const tint = React.useMemo(() => makeTint(o.light), [o.light]);
  return (
    <TintCtx.Provider value={tint}>
      <ambientLight intensity={Math.PI} />
      <StaticMemo o={o} k={k} />
      <AnimRoom t={t} o={o} />
    </TintCtx.Provider>
  );
};
/** build any other combination once at module level: const LR = makeLivingRoom({ light: 'night', table: 'payoff' }) */
export const makeLivingRoom = (opts: LivingRoomOpts): React.FC<{ t: number }> => {
  const C: React.FC<{ t: number }> = ({ t }) => <LivingRoomSet t={t} {...opts} />;
  return C;
};
/** default = NIGHT 11:48, the clue beats (s23 s24 s25 s26 s27 s28): board up + shirt + hot iron, lunchbox open, broken headphones */
export const LivingRoom: React.FC<{ t: number }> = ({ t }) => <LivingRoomSet t={t} light="night" />;
export const LivingRoomNight = LivingRoom;
/** NIGHT after the taping (s29-s34, s38, s40): taped headphones, lunchbox closed with the note, iron cooling */
export const LivingRoomTwist = makeLivingRoom({ light: "night", headphones: "taped", lunch: "closed", iron: "cooling" });
/** MORNING (s09 sister flop, s10 cat insert): lamp off, sun patch, board folded */
export const LivingRoomMorning = makeLivingRoom({ light: "morning" });
/** s10 with the cat's tail curl at 1.0 s and ear twitch at 1.6 s */
export const LivingRoomCatInsert = makeLivingRoom({ light: "morning", catTailAt: 1.0, catEarAt: 1.6 });
/** s47 the morning after: 7:10, table cleared, shirt gone, board folded, cat stretching at 2.0 s */
export const LivingRoomMorningAfter = makeLivingRoom({ light: "morning", table: "cleared", blanket: false, catStretchAt: 2.0 });
/** EVENING early story (s20, s21): lamp + TV game glow, board folded, fairy lights */
export const LivingRoomEvening = makeLivingRoom({ light: "evening" });
/** PAYOFF evening (s48, s49, s50): two cocoa mugs, crisp bowl, two controllers, taped headphones, cat in the bed, Mr Ears on the sofa */
export const LivingRoomPayoff = makeLivingRoom({ light: "evening", table: "payoff", headphones: "taped", sideMugs: 2, cat: "bed", bunny: "sofa", blanket: true });
/** TAG (s51): night cosy 9:30, TV off, board folded, payoff table, cat in the bed, all fairy lights */
export const LivingRoomCosy = makeLivingRoom({ light: "night", clock: [9, 30], board: "folded", shirt: false, iron: "cold", table: "payoff", headphones: "taped", sideMugs: 2, cat: "bed", bunny: "none", blanket: false, fairy: 3, hangerShirt: false });

/* ================================================================== cameras (one per framing in plan.md; a/b = shot start/end) */
export const LIVINGROOM_CAMS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }> = {
  s09: { pos: [0.8, 1.4, 3.2], look: [-0.3, 0.6, 0.6], fov: 34 },          // MEDIUM slightly high, coffee-table side -> sofa (sister flop)
  s10: { pos: [2.2, 1.05, 1.9], look: [2.95, 0.95, 1.7], fov: 30 },        // INSERT cat on the radiator shelf
  s20: { pos: [-1.6, 0.95, 3.2], look: [0.2, 0.85, 0.7], fov: 34 },        // MEDIUM eye level from the TV side (sister bouncing)
  s21: { pos: [0.6, 0.55, 5.2], look: [0.0, 1.0, 1.0], fov: 42 },          // WIDE low from the rug toward the back wall
  s23a: { pos: [3.75, 1.1, 4.6], look: [-1.0, 1.25, 2.2], fov: 34 },       // OTS through the door gap (hallway POV) start
  s23b: { pos: [3.45, 1.08, 4.5], look: [-1.0, 1.25, 2.2], fov: 31 },      // slow push-in end
  s24: { pos: [-1.2, 1.05, 3.3], look: [0.1, 0.75, 1.9], fov: 34 },        // MEDIUM sofa end -> coffee table, Dad packing lunch
  s25: { pos: [0.25, 1.05, 2.6], look: [0.1, 0.5, 2.0], fov: 28 },         // INSERT hands over the coffee table (taping)
  s26a: { pos: [0.9, 1.25, 2.3], look: [0.0, 1.15, 1.4], fov: 30 },        // CLOSE 3/4 lamp side (Dad tired)
  s26b: { pos: [0.85, 1.24, 2.2], look: [0.0, 1.15, 1.4], fov: 30 },       // very slow push
  s27: { pos: [0.4, 1.1, 2.4], look: [2.95, 1.0, 4.45], fov: 32 },         // MEDIUM reverse onto you in the door gap
  s28a: { pos: [1.9, 1.05, 3.9], look: [2.95, 1.0, 4.45], fov: 30 },       // CLOSE/ECU on you, push-in start
  s28b: { pos: [2.05, 1.05, 4.05], look: [2.95, 1.0, 4.45], fov: 30 },     // end
  s29: { pos: [3.3, 1.2, 4.7], look: [0.2, 1.1, 1.0], fov: 38 },           // OTS from the doorway, wider reveal (the cable)
  s30a: { pos: [1.6, 0.18, 4.2], look: [3.0, 0.05, 4.45], fov: 34 },       // INSERT low along the floor following the cable (start)
  s30b: { pos: [2.5, 0.16, 4.3], look: [3.0, 0.05, 4.45], fov: 34 },       // (end, at the door gap)
  s31a: { pos: [2.7, 1.55, 3.6], look: [2.95, 1.6, 4.45], fov: 28 },       // ECU on your battery (start, high)
  s31b: { pos: [2.7, 1.2, 3.6], look: [2.95, 1.1, 4.45], fov: 28 },        // tilt down to your face (end)
  s32a: { pos: [2.2, 1.6, 2.2], look: [-0.2, 0.9, 1.4], fov: 40 },         // WIDE pull-back from the window corner (start)
  s32b: { pos: [2.6, 1.8, 5.6], look: [-0.2, 0.9, 1.4], fov: 44 },         // (end)
  s33: { pos: [1.4, 0.8, 2.3], look: [0.55, 1.0, 0.6], fov: 34 },          // MEDIUM low 3/4 on Dad asleep on the sofa
  s34: { pos: [2.15, 1.05, 4.1], look: [2.95, 1.0, 4.45], fov: 30 },       // CLOSE on you, locked off (doorway)
  s38a: { pos: [2.2, 0.9, 3.9], look: [2.95, 1.05, 4.45], fov: 30 },       // CLOSE slightly low, slow push (start)
  s38b: { pos: [2.35, 0.92, 4.0], look: [2.95, 1.05, 4.45], fov: 30 },     // (end)
  s40: { pos: [3.6, 1.05, 4.0], look: [2.95, 1.0, 4.45], fov: 30 },        // CLOSE profile-ish from inside the hallway
  s47a: { pos: [0.9, 1.05, 2.6], look: [0.55, 1.05, 0.6], fov: 34 },       // MEDIUM coffee-table side, gentle push (start)
  s47b: { pos: [0.85, 1.05, 2.4], look: [0.55, 1.05, 0.6], fov: 34 },      // (end)
  s48: { pos: [-1.0, 0.95, 2.6], look: [0.55, 1.05, 0.6], fov: 34 },       // MEDIUM 3/4 on Dad from the TV side, slight low
  s49: { pos: [0.2, 1.0, 3.3], look: [0.15, 0.95, 0.6], fov: 36 },         // TWO-SHOT front of the sofa
  s50: { pos: [0.4, 1.9, 2.4], look: [0.4, 1.85, 0.6], fov: 28 },          // INSERT two batteries above the sofa (gallery bokeh)
  s51: { pos: [2.6, 1.7, 5.2], look: [-0.1, 0.9, 1.0], fov: 42 },          // WIDE final from the doorway corner, slightly high
  wide: { pos: [0.4, 1.5, 5.6], look: [0.0, 1.0, 1.2], fov: 44 },          // generic establishing
  sofa: { pos: [0.3, 1.1, 2.9], look: [0.1, 0.95, 0.5], fov: 36 },         // generic sofa front
  door: { pos: [0.8, 1.15, 2.6], look: [2.95, 1.05, 4.45], fov: 34 },      // generic: the doorway from the room
  hall: { pos: [3.9, 1.15, 4.8], look: [0.0, 1.0, 2.0], fov: 36 },         // generic: hallway POV into the room
};

/** world anchors for the fg SVG (use ctx.project(P) to place heads / batteries / the light cable) */
export const LIVINGROOM_SPOTS: Record<string, [number, number, number]> = {
  dadSofaHead: [0.62, 1.12, 0.62], dadSofaHeadDroop: [0.64, 1.02, 0.7], dadSofaFeet: [0.75, 0.02, 1.15], youSofaHead: [0.0, 1.06, 0.62],
  sisterSofaHead: [-0.75, 0.74, 0.62], sisterSitHead: [-0.62, 1.0, 0.62], sofaRightSeat: [0.63, 0.55, 0.62], sofaLeftSeat: [-0.63, 0.55, 0.62],
  dadIroningHead: [-1.2, 1.55, 1.82], ironTip: [-1.73, 1.0, 2.45], boardShirt: [-1.0, 0.86, 2.2],
  dadKneelHead: [0.12, 0.95, 1.45], lunchbox: [-0.25, 0.5, 2.03], note: [0.03, 0.45, 2.16], headphones: [0.2, 0.47, 2.17], tapeRoll: [0.36, 0.46, 2.06], coffeeTable: [0, 0.445, 2.0],
  doorwayKidHead: [2.95, 1.0, 4.45], doorwayKidFeet: [2.95, 0.0, 4.45], doorGapFloor: [3.0, 0.01, 4.25], underDoor: [2.99, 0.012, 4.3], hallFloor: [3.5, 0.01, 4.4],
  doorEdge: [2.5, 1.0, 4.18], doorKnob: [2.54, 0.98, 4.24], wallClock: [2.97, 2.43, 4.45], lightSwitch: [2.99, 1.2, 3.82],
  cat: [2.72, 0.95, 1.72], catBed: [2.45, 0.2, 2.78], lampShade: [1.5, 1.6, 0.5], mumPhoto: [0.05, 1.74, 0.03], tvScreen: [-2.81, 0.99, 2.4], stickyNote: [-2.81, 1.255, 1.93],
  phone: [1.0, 0.015, 2.86], phoneSocket: [2.985, 0.3, 3.2], rugCentre: [0, 0.006, 2.1], window: [3.0, 1.55, 1.7], sideTable: [1.5, 0.555, 0.5], bookshelf: [-2.7, 1.2, 4.6],
};
