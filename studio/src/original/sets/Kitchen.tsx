import React from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { LightDecal } from "../../mikolab/sets";

/**
 * KITCHEN set (ORIGINAL film, "What if you could see everyone's battery?").
 * Family kitchen, room 5.0 w (x -2.5..2.5) x 2.6 h x 4.6 d (z 0..4.6); back wall z=0 = counter run with the sink
 * under the window (x -0.9), stove (x 0.5), fridge (x 1.6..2.3); dining table centre (0, 0.76, 2.6); hallway door in the
 * right wall (x 2.5, z 3.4..4.3, open 70 deg into a dark hallway stub).
 *
 * Rules (MIKO_PLAYBOOK): unity ambient light (albedo = screen colour), every box gets painted 3-tone face shading
 * (top light / front / sides darker) so volumes read without lights; thin navy/brown Edges; painted light only
 * (pendant cone + pools, window decals, sun shafts); AO strips under cabinets/at floor lines; DENSE dressing (~450 parts).
 * Variants: light 'dawn' (6:02, violet, ONLY the pendant is warm; everything except the walls gets a cool violet tint)
 *           light 'morning' (peach walls, sun shafts + floor pool, pendant off, kettle steaming).
 * Everything that moves is driven by `t` only (steam, toaster pop, clock second hand, microwave colon, dust motes).
 * Clutter uses a seeded PRNG, never Math.random().
 */

type V3 = [number, number, number];
const PI = Math.PI;
const INK = "#1C1838";
const INKB = "#2a1620";

export type KitchenLight = "dawn" | "morning";
export type KitchenOpts = {
  light?: KitchenLight;                         // default 'dawn'
  clock?: [number, number];                     // wall clock + microwave + oven display; default dawn 6:02 / morning 7:52
  pendant?: boolean;                            // pendant lamp on (warm cone + pools); default = dawn
  hood?: "off" | "cool" | "warm";               // range-hood under light; default dawn 'cool', morning 'off'
  note?: boolean | number;                      // the yellow 'Go back to sleep. -You' note on the fridge; number = appears at t >= n
  toast?: "none" | "in" | "up" | { popAt: number }; // toaster state; {popAt} = slices down + glowing, pop at that time
  dadPlate?: boolean;                           // Dad's cold toast plate + blue mug + crumbs (default true)
  yourPlate?: boolean;                          // flashback s37: hot golden toast with butter + 3 steam curls at your place
  kettleSteam?: boolean;                        // default = morning
  sisterStuff?: boolean;                        // juice box, colouring page, crayons, cereal bowl (default true)
};

/* ------------------------------------------------------------------ helpers */
const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const step = (t: number, fps = 15) => Math.floor(t * fps) / fps;   // Miko-style 2-frame holds on secondary motion
const toRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mixHex = (a: string, b: string, k: number) => { const A = toRGB(a), B2 = toRGB(b); return toHex(A[0] + (B2[0] - A[0]) * k, A[1] + (B2[1] - A[1]) * k, A[2] + (B2[2] - A[2]) * k); };
const mulHex = (a: string, f: number) => { const A = toRGB(a); return toHex(A[0] * f, A[1] * f, A[2] * f); };

/** variant tint: dawn pulls every prop toward a cool violet (the pendant decal then re-warms the table), morning is a faint peach lift */
const makeTint = (light: KitchenLight) => {
  const cache = new Map<string, string>();
  const [to, k] = light === "dawn" ? ["#463F6A", 0.27] : ["#FFD9AE", 0.05];
  return (c: string) => { let v = cache.get(c); if (!v) { v = mixHex(c, to, k); cache.set(c, v); } return v; };
};
const TintCtx = React.createContext<(c: string) => string>((c) => c);
const useT = () => React.useContext(TintCtx);

/* ---- canvas textures (module cache; deterministic painters) ---- */
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const TEX = new Map<string, THREE.CanvasTexture>();
const tex = (key: string, w: number, h: number, paint: Paint, rep?: [number, number]): THREE.Texture => {
  const k = rep ? `${key}@${rep[0].toFixed(3)}x${rep[1].toFixed(3)}` : key;
  const hit = TEX.get(k); if (hit) return hit;
  let base = TEX.get(key);
  if (!base) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    paint(cv.getContext("2d")!, w, h);
    base = new THREE.CanvasTexture(cv); base.colorSpace = THREE.SRGBColorSpace; base.anisotropy = 4;
    TEX.set(key, base);
  }
  if (!rep) return base;
  const t = base.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.needsUpdate = true;
  TEX.set(k, t); return t;
};
const circ = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill?: string, stroke?: string, lw = 3) => {
  g.beginPath(); g.arc(x, y, r, 0, PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const line = (g: CanvasRenderingContext2D, pts: number[], col: string, lw = 4) => {
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
};
const paper = (g: CanvasRenderingContext2D, w: number, h: number, c = "#FBF8F0") => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "#D8D0C0"; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); };
const HAND = "bold 30px 'Comic Sans MS','Segoe Print','Chalkboard SE',cursive";
const SANS = "bold 22px 'Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif";

const P: Record<string, Paint> = {
  floor: (g, w) => {
    const s = w / 2; g.fillStyle = "#CFC3B4"; g.fillRect(0, 0, w, w); g.fillStyle = "#B7A897"; g.fillRect(s, 0, s, s); g.fillRect(0, s, s, s);
    const r = rng(7); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,70,60,${0.05 + r() * 0.06})`; g.fillRect(r() * w, r() * w, 2, 2); }
    g.strokeStyle = "#9E9183"; g.lineWidth = 3; for (const v of [0, s, w]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, w); g.moveTo(0, v); g.lineTo(w, v); g.stroke(); }
  },
  splash: (g, w) => {
    g.fillStyle = "#E7E1D6"; g.fillRect(0, 0, w, w); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(6, 6, w * 0.35, 4);
    g.strokeStyle = "#C9C0B0"; g.lineWidth = 4; g.strokeRect(0, 0, w, w);
  },
  gingham: (g, w, h) => {
    g.fillStyle = "#F4E3E3"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = "rgba(232,160,160,0.55)"; g.fillRect(x, 0, 16, h); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = "rgba(232,160,160,0.55)"; g.fillRect(0, y, w, 16); }
    for (let x = 0; x < w; x += 48) { const grd = g.createLinearGradient(x, 0, x + 48, 0); grd.addColorStop(0, "rgba(90,40,60,0)"); grd.addColorStop(0.7, "rgba(90,40,60,0.16)"); grd.addColorStop(1, "rgba(90,40,60,0)"); g.fillStyle = grd; g.fillRect(x, 0, 48, h); }
    g.fillStyle = "#E8A0A0"; g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, w, 8);
  },
  towel: (g, w, h) => { g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h); g.fillStyle = "#5B8FD9"; for (const y of [10, 24, h - 40, h - 26]) g.fillRect(0, y, w, 8); g.fillStyle = "#E15B4E"; g.fillRect(0, h / 2 - 2, w, 4); },
  rug: (g, w, h) => {
    for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? "#D9A07A" : "#9A5F5A"; g.fillRect(x, 0, 32, h); }
    g.fillStyle = "#F0E2C8"; for (let x = 15; x < w; x += 64) g.fillRect(x, 0, 3, h);
    g.strokeStyle = "#7A4844"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  },
  knit: (g, w, h) => { g.fillStyle = "#E5A35A"; g.fillRect(0, 0, w, h); g.strokeStyle = "#C9833E"; g.lineWidth = 3; for (let y = 6; y < h; y += 12) for (let x = 0; x < w; x += 12) line(g, [x, y, x + 6, y + 6, x + 12, y], "#C9833E", 2); g.fillStyle = "#F2D0A0"; g.fillRect(0, h / 2 - 6, w, 12); },
  wicker: (g, w, h) => { g.fillStyle = "#C9A36B"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < w; x += 20) { g.fillStyle = "#A9834E"; g.fillRect(x, y, 10, 10); } g.fillStyle = "#8E6A3E"; g.fillRect(0, 0, w, 8); },
  sky_dawn: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#8EA3CF"); grd.addColorStop(0.45, "#9FB4DA"); grd.addColorStop(0.85, "#E8C3A6"); grd.addColorStop(1, "#F2C9A0"); g.fillStyle = grd; g.fillRect(0, 0, w, h); circ(g, w * 0.2, h * 0.18, 3, "#F4F1FF"); circ(g, w * 0.7, h * 0.1, 2, "#F4F1FF"); },
  sky_morning: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#B5D2F0"); grd.addColorStop(0.6, "#D9E8F4"); grd.addColorStop(1, "#FFF0D2"); g.fillStyle = grd; g.fillRect(0, 0, w, h); const sun = g.createRadialGradient(w * 0.75, h * 0.78, 4, w * 0.75, h * 0.78, 90); sun.addColorStop(0, "rgba(255,250,230,1)"); sun.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = sun; g.fillRect(0, 0, w, h); },
  radial: (g, w) => { const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.5, "rgba(255,255,255,0.55)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, w); },
  lin: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); },
  shaft: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0.25)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, "rgba(0,0,0,1)"); e.addColorStop(0.2, "rgba(0,0,0,0)"); e.addColorStop(0.8, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = e; g.fillRect(0, 0, w, h); },
  family: (g, w, h) => {
    paper(g, w, h); circ(g, 212, 40, 22, "#F2C84B"); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; line(g, [212 + Math.cos(a) * 28, 40 + Math.sin(a) * 28, 212 + Math.cos(a) * 38, 40 + Math.sin(a) * 38], "#F2A03A", 4); }
    const stick = (x: number, top: number, s: number, c: string) => { circ(g, x, top + 12 * s, 12 * s, undefined, c, 4); line(g, [x, top + 24 * s, x, top + 70 * s], c, 5); line(g, [x - 20 * s, top + 40 * s, x, top + 32 * s, x + 20 * s, top + 40 * s], c, 4); line(g, [x - 14 * s, top + 100 * s, x, top + 70 * s, x + 14 * s, top + 100 * s], c, 4); };
    stick(62, 40, 1.45, "#3A5A9A"); stick(128, 92, 0.95, "#2F7F7A"); stick(172, 104, 0.8, "#E06A8A");
    line(g, [8, 186, 60, 180, 120, 188, 180, 181, 248, 187], "#6FBF5A", 6); line(g, [118, 98, 108, 90], "#2B2A3A", 3);
  },
  catdraw: (g, w, h) => {
    paper(g, w, h, "#FDFBF4"); g.fillStyle = "#E09A4E"; g.beginPath(); g.ellipse(128, 150, 70, 46, 0, 0, PI * 2); g.fill();
    circ(g, 110, 92, 44, "#E09A4E"); g.beginPath(); g.moveTo(74, 70); g.lineTo(80, 30); g.lineTo(104, 54); g.moveTo(146, 54); g.lineTo(150, 28); g.lineTo(156, 74); g.fill();
    for (const x of [100, 128, 156]) line(g, [x, 112, x + 8, 140], "#C77A3A", 7);
    circ(g, 96, 88, 6, "#2B2A3A"); circ(g, 126, 88, 6, "#2B2A3A"); line(g, [60, 100, 90, 104], "#2B2A3A", 2); line(g, [132, 104, 166, 98], "#2B2A3A", 2);
    line(g, [196, 150, 230, 120, 222, 96], "#E09A4E", 10);
  },
  rocket: (g, w, h) => {
    paper(g, w, h, "#EEF2FB"); for (const [x, y] of [[30, 30], [200, 50], [60, 200], [210, 220], [120, 30]]) circ(g, x, y, 4, "#F2C84B");
    g.fillStyle = "#C9CCD6"; g.beginPath(); g.moveTo(128, 30); g.quadraticCurveTo(170, 90, 160, 180); g.lineTo(96, 180); g.quadraticCurveTo(86, 90, 128, 30); g.fill();
    g.fillStyle = "#E86A6A"; g.beginPath(); g.moveTo(96, 150); g.lineTo(70, 200); g.lineTo(100, 180); g.fill(); g.beginPath(); g.moveTo(160, 150); g.lineTo(186, 200); g.lineTo(156, 180); g.fill();
    circ(g, 128, 100, 16, "#5BA6E0", "#2B2A3A", 3); g.fillStyle = "#F2A03A"; g.beginPath(); g.moveTo(104, 182); g.lineTo(128, 236); g.lineTo(152, 182); g.fill();
  },
  rainbow: (g, w, h) => {
    paper(g, w, h); ["#E86A6A", "#F2A03A", "#F2D45C", "#6FBF5A", "#5BA6E0", "#9C7AD0"].forEach((c, i) => { g.beginPath(); g.arc(128, 180, 110 - i * 13, PI, 0); g.strokeStyle = c; g.lineWidth = 12; g.stroke(); });
    for (const x of [30, 226]) { circ(g, x, 176, 18, "#FFFFFF", "#B8C0D0", 3); circ(g, x + 16, 170, 16, "#FFFFFF"); }
  },
  note: (g, w, h) => {
    g.fillStyle = "#F7E37A"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(180,150,40,0.25)"; g.fillRect(0, 0, w, 14);
    g.fillStyle = "#2B2A3A"; g.font = HAND; g.fillText("Go back", 18, 64); g.fillText("to sleep.", 18, 104); g.fillText("-You", 120, 150);
    g.strokeStyle = "#2B2A3A"; g.lineWidth = 3; g.strokeRect(30, 128, 52, 26); g.fillRect(82, 135, 6, 12);
    g.fillStyle = "#6FCF8A"; g.fillRect(34, 132, 22, 18); line(g, [62, 130, 54, 142, 64, 142, 56, 154], "#E8A020", 3);
  },
  photo1: (g, w, h) => { g.fillStyle = "#7DB4E0"; g.fillRect(0, 0, w, h); g.fillStyle = "#2F7F7A"; g.beginPath(); g.ellipse(w / 2, h, 38, 30, 0, 0, PI * 2); g.fill(); circ(g, w / 2, h * 0.45, 22, "#ECEAF2", "#1C1838", 2); g.fillStyle = "#2B2A3A"; g.fillRect(w / 2 - 20, h * 0.45 - 24, 40, 10); },
  photo2: (g, w, h) => { g.fillStyle = "#E8B8D0"; g.fillRect(0, 0, w, h); g.fillStyle = "#B48FCB"; g.beginPath(); g.ellipse(w / 2, h, 34, 28, 0, 0, PI * 2); g.fill(); circ(g, w / 2, h * 0.5, 19, "#EEEAF0", "#1C1838", 2); circ(g, w / 2 - 20, h * 0.34, 8, "#5A3A2A"); circ(g, w / 2 + 20, h * 0.34, 8, "#5A3A2A"); },
  calendar: (g, w, h) => {
    paper(g, w, h, "#FAF7EE"); g.fillStyle = "#7FB7A8"; g.fillRect(8, 8, w - 16, 70); g.fillStyle = "#4E8A6E"; g.beginPath(); g.moveTo(8, 78); g.lineTo(60, 30); g.lineTo(100, 60); g.lineTo(130, 40); g.lineTo(w - 8, 78); g.fill();
    g.strokeStyle = "#C9C0B0"; g.lineWidth = 2; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) g.strokeRect(10 + c * 20, 90 + r * 20, 20, 20);
    g.strokeStyle = "#E0403A"; g.lineWidth = 3; g.beginPath(); g.ellipse(10 + 4 * 20 + 10, 90 + 2 * 20 + 10, 13, 11, 0.2, 0, PI * 2); g.stroke();
  },
  school: (g, w, h) => { paper(g, w, h, "#FAF7EE"); g.fillStyle = "#3A5A8A"; g.fillRect(6, 6, w - 12, 34); g.fillStyle = "#F4F0E6"; g.font = SANS; g.fillText("SCHOOL", 20, 32); g.strokeStyle = "#B8B0A0"; g.lineWidth = 2; for (let r = 0; r < 8; r++) { g.beginPath(); g.moveTo(10, 56 + r * 20); g.lineTo(w - 10, 56 + r * 20); g.stroke(); } g.fillStyle = "#F2C84B"; g.fillRect(14, 100, 60, 12); g.fillStyle = "#E86A6A"; g.fillRect(60, 140, 50, 12); },
  menu: (g, w, h) => { paper(g, w, h, "#FFF8EC"); g.fillStyle = "#D9483E"; g.fillRect(0, 0, w, 50); g.fillStyle = "#FFF4D0"; g.font = SANS; g.fillText("PIZZA!", 18, 34); circ(g, w / 2, 110, 40, "#F2C14E", "#C97A3A", 6); for (const [x, y] of [[-14, -10], [12, 4], [-4, 18], [16, -18]]) circ(g, w / 2 + x, 110 + y, 7, "#D9483E"); g.strokeStyle = "#B0A090"; g.lineWidth = 3; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(16, 170 + r * 16); g.lineTo(w - 16, 170 + r * 16); g.stroke(); } },
  list: (g, w, h) => { paper(g, w, h, "#FDFDF8"); g.strokeStyle = "#9FC4E0"; g.lineWidth = 2; for (let r = 0; r < 9; r++) { g.beginPath(); g.moveTo(0, 30 + r * 22); g.lineTo(w, 30 + r * 22); g.stroke(); } const rr = rng(3); for (let r = 0; r < 6; r++) line(g, [16, 26 + r * 22, 30 + rr() * 80, 22 + r * 22, 60 + rr() * 70, 26 + r * 22], "#2B2A3A", 3); line(g, [100, 48, 140, 50], "#E0403A", 3); },
  colour: (g, w, h) => {
    paper(g, w, h, "#FFFFFF"); g.strokeStyle = "#2B2A3A"; g.lineWidth = 3; g.strokeRect(40, 120, 110, 90); g.beginPath(); g.moveTo(30, 122); g.lineTo(95, 60); g.lineTo(160, 122); g.stroke();
    g.fillStyle = "rgba(232,106,106,0.8)"; g.fillRect(44, 124, 70, 40); line(g, [44, 180, 140, 182, 60, 196, 130, 200], "#5BA6E0", 8);
    circ(g, 200, 80, 26, undefined, "#2B2A3A", 3); for (let i = 0; i < 6; i++) { const a = i * PI / 3; circ(g, 200 + Math.cos(a) * 36, 80 + Math.sin(a) * 36, 12, i < 3 ? "rgba(242,200,75,0.85)" : undefined, "#2B2A3A", 3); }
  },
  juice: (g, w, h) => { g.fillStyle = "#F2A03A"; g.fillRect(0, 0, w, h); circ(g, w / 2, h * 0.45, 22, "#F2D45C"); g.fillStyle = "#6FBF5A"; g.beginPath(); g.ellipse(w / 2 + 10, h * 0.25, 12, 6, -0.6, 0, PI * 2); g.fill(); g.fillStyle = "#FFF4E0"; g.font = "bold 16px Arial,sans-serif"; g.fillText("JUICE", w / 2 - 24, h * 0.82); },
  cerealBear: (g, w, h) => { g.fillStyle = "#F2C14E"; g.fillRect(0, 0, w, h); g.fillStyle = "#8E4A2A"; g.font = "bold 24px Arial,sans-serif"; g.fillText("BEAR-O's", 8, 34); circ(g, w / 2, 112, 34, "#A8703A"); circ(g, w / 2 - 28, 80, 12, "#A8703A"); circ(g, w / 2 + 28, 80, 12, "#A8703A"); circ(g, w / 2, 124, 14, "#E8C38A"); circ(g, w / 2 - 12, 104, 4, "#2B2A3A"); circ(g, w / 2 + 12, 104, 4, "#2B2A3A"); for (let i = 0; i < 6; i++) circ(g, 20 + i * 18, 172, 6, "#E8A040", "#8E4A2A", 2); },
  cerealBlue: (g, w, h) => { g.fillStyle = "#5BA6E0"; g.fillRect(0, 0, w, h); g.fillStyle = "#FFFFFF"; g.beginPath(); g.ellipse(w / 2, 110, 60, 22, -0.4, 0, PI * 2); g.fill(); g.fillStyle = "#1F4E8A"; g.font = "bold 22px Arial,sans-serif"; g.fillText("CRUNCH", 14, 40); g.fillStyle = "#F2D45C"; g.fillRect(0, h - 34, w, 20); },
  cerealRed: (g, w, h) => { g.fillStyle = "#E86A6A"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2D45C"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 22 : 50; g.lineTo(w / 2 + Math.cos(a) * r, 110 + Math.sin(a) * r); } g.fill(); g.fillStyle = "#FFF4E0"; g.font = "bold 22px Arial,sans-serif"; g.fillText("FLAKES", 18, 40); },
  stamp: (g, w, h) => { g.fillStyle = "#F0EBDD"; g.fillRect(0, 0, w, h); g.fillStyle = "#D9483E"; g.fillRect(w - 40, 8, 30, 34); g.strokeStyle = "#8E8676"; g.lineWidth = 3; for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(30, 50 + r * 14); g.lineTo(110, 50 + r * 14); g.stroke(); } },
  dino: (g, w, h) => { g.fillStyle = "#7DB4E0"; g.fillRect(0, 0, w, h); circ(g, w / 2, h / 2, 26, "#F4F0E6"); g.fillStyle = "#6FBF5A"; g.beginPath(); g.ellipse(w / 2, h / 2 + 4, 16, 10, 0, 0, PI * 2); g.fill(); g.fillRect(w / 2 + 8, h / 2 - 14, 8, 16); circ(g, w / 2 + 14, h / 2 - 16, 6, "#6FBF5A"); },
  hearts: (g, w, h) => { g.fillStyle = "#F2A6C8"; g.fillRect(0, 0, w, h); const r = rng(11); for (let i = 0; i < 7; i++) { const x = 12 + r() * (w - 24), y = 12 + r() * (h - 24), s = 5 + r() * 4; g.fillStyle = "#E0407A"; g.beginPath(); g.arc(x - s / 2, y, s / 2, PI, 0); g.arc(x + s / 2, y, s / 2, PI, 0); g.lineTo(x, y + s); g.fill(); } },
  lemons: (g, w, h) => { g.fillStyle = "#EFE6D2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6F8E5A"; g.lineWidth = 4; line(g, [w * 0.2, h * 0.9, w * 0.5, h * 0.35, w * 0.8, h * 0.15], "#6F8E5A", 4); for (const [x, y] of [[0.32, 0.55], [0.6, 0.42], [0.45, 0.72]]) { g.fillStyle = "#E8C24E"; g.beginPath(); g.ellipse(w * x, h * y, 16, 12, 0.4, 0, PI * 2); g.fill(); } for (const [x, y] of [[0.4, 0.3], [0.7, 0.25]]) { g.fillStyle = "#7FA36A"; g.beginPath(); g.ellipse(w * x, h * y, 14, 6, -0.6, 0, PI * 2); g.fill(); } },
  recipe: (g, w, h) => { g.fillStyle = "#F7EEDC"; g.fillRect(0, 0, w, h); circ(g, w / 2, h * 0.42, w * 0.3, "#E36B55"); circ(g, w / 2, h * 0.42, w * 0.18, "#F2C14E"); g.fillStyle = "#6FBF5A"; g.fillRect(w / 2 - 3, h * 0.1, 6, 14); },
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
const RB: React.FC<{ p?: V3; s: V3; r?: number; c: string; rot?: V3; map?: THREE.Texture; raw?: boolean }> = ({ p, s, r = 0.02, c, rot, map, raw }) => {
  const T = useT();
  return <RoundedBox position={p} rotation={rot} args={s} radius={r} smoothness={3}><meshLambertMaterial color={map ? T("#FFFFFF") : raw ? c : T(c)} map={map} /></RoundedBox>;
};
const Cy: React.FC<{ p?: V3; r: number; r2?: number; h: number; c: string; e?: string | false; rot?: V3; seg?: number; raw?: boolean; open?: boolean }> = ({ p, r, r2, h, c, e = INK, rot, seg = 24, raw, open }) => {
  const T = useT(); const col = raw ? c : T(c);
  return (
    <mesh position={p} rotation={rot}>
      <cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} />
      <meshLambertMaterial attach="material-0" color={mulHex(col, 0.94)} side={open ? THREE.DoubleSide : THREE.FrontSide} />
      <meshLambertMaterial attach="material-1" color={mulHex(col, 1.06)} />
      <meshLambertMaterial attach="material-2" color={mulHex(col, 0.75)} />
      {e && <Edges color={e} threshold={30} />}
    </mesh>
  );
};
const Sph: React.FC<{ p?: V3; r: number; c: string; s?: V3; hull?: number; raw?: boolean; rot?: V3 }> = ({ p, r, c, s, hull, raw, rot }) => {
  const T = useT();
  return (
    <mesh position={p} scale={s} rotation={rot}>
      <sphereGeometry args={[r, 18, 12]} /><meshLambertMaterial color={raw ? c : T(c)} />
      {hull ? <mesh scale={1 + hull}><sphereGeometry args={[r, 18, 12]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh> : null}
    </mesh>
  );
};
const Lathe: React.FC<{ p?: V3; pts: [number, number][]; c: string; rot?: V3; s?: number | V3; e?: string | false; hull?: number; seg?: number; dbl?: boolean; raw?: boolean }> = ({ p, pts, c, rot, s, e = INK, hull, seg = 28, dbl, raw }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), [JSON.stringify(pts), seg]);
  return (
    <mesh position={p} rotation={rot} scale={s as any} geometry={g}>
      <meshLambertMaterial color={raw ? c : T(c)} side={dbl ? THREE.DoubleSide : THREE.FrontSide} />
      {hull ? <mesh geometry={g} scale={[1 + hull, 1 + hull * 0.4, 1 + hull]} position={[0, -0.002, 0]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh> : null}
      {e && <Edges color={e} threshold={40} />}
    </mesh>
  );
};
const Pl: React.FC<{ p: V3; s: [number, number]; c?: string; rot?: V3; map?: THREE.Texture; raw?: boolean; e?: string | false; dbl?: boolean }> = ({ p, s, c = "#FFFFFF", rot, map, raw, e = false, dbl }) => {
  const T = useT();
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={s} />
      <meshLambertMaterial color={raw ? c : T(c)} map={map} side={dbl ? THREE.DoubleSide : THREE.FrontSide} />
      {e && <Edges color={e} threshold={10} />}
    </mesh>
  );
};
/** emissive / unlit plane (screens, sky, bulbs) — never tinted */
const Glow: React.FC<{ p: V3; s: [number, number]; c?: string; rot?: V3; o?: number; add?: boolean; map?: THREE.Texture }> = ({ p, s, c = "#FFFFFF", rot, o = 1, add, map }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={o < 1 || add} opacity={o} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={!add && o >= 1} />
  </mesh>
);
/** painted round light pool (additive) */
const Pool: React.FC<{ p: V3; s: [number, number]; color: [number, number, number]; k: number; rot?: V3 }> = ({ p, s, color, k, rot = [-PI / 2, 0, 0] }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial map={tex("radial", 128, 128, P.radial)} color={toHex(...(color as [number, number, number]))} transparent opacity={Math.min(1, k)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
  </mesh>
);
/** painted shadow / AO (normal blend, dark): kind 'lin' = dark at the plane's local top edge, 'rad' = soft blob */
const Shade: React.FC<{ p: V3; s: [number, number]; k?: number; rot?: V3; kind?: "lin" | "rad"; c?: string }> = ({ p, s, k = 0.3, rot, kind = "lin", c = "#120E24" }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial map={kind === "lin" ? tex("lin", 8, 64, P.lin) : tex("radial", 128, 128, P.radial)} color={c} transparent opacity={k} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
  </mesh>
);
const Tube: React.FC<{ pts: V3[]; r: number; c: string; seg?: number; raw?: boolean }> = ({ pts, r, c, seg = 32, raw }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 6), [JSON.stringify(pts), r, seg]);
  return <mesh geometry={g}><meshLambertMaterial color={raw ? c : T(c)} /></mesh>;
};
const Flat: React.FC<{ p: V3; shape: THREE.Shape; c: string; rot?: V3; s?: number; depth?: number; e?: string | false }> = ({ p, shape, c, rot, s = 1, depth = 0.006, e = INK }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), [shape, depth]);
  return <mesh geometry={g} position={p} rotation={rot} scale={s}><meshLambertMaterial attach="material-0" color={T(c)} /><meshLambertMaterial attach="material-1" color={mulHex(T(c), 0.8)} />{e && <Edges color={e} threshold={30} />}</mesh>;
};

/* ---- shapes (module-level, built once) ---- */
const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.4 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; })();
const fishShape = (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(-0.2, 0.7, 0.6, 0); s.lineTo(1.1, 0.45); s.lineTo(1.1, -0.45); s.lineTo(0.6, 0); s.quadraticCurveTo(-0.2, -0.7, -1, 0); return s; })();
const catShape = (() => { const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.absarc(0, 0, 0.9, PI, 0, true); s.lineTo(0.95, 0.4); s.lineTo(0.75, 1.15); s.lineTo(0.3, 0.8); s.lineTo(-0.3, 0.8); s.lineTo(-0.75, 1.15); s.lineTo(-0.95, 0.4); s.closePath(); return s; })();
const heartShape = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.2, 0, -0.8, 1, 0, 0.45); s.bezierCurveTo(0.8, 1, 1.2, 0, 0, -0.9); return s; })();
/** toast slice outline (bread silhouette), optional scalloped bite on the top-right */
const sliceShape = (bite: boolean) => {
  const pts: [number, number][] = [];
  const seg = (a: [number, number], b: [number, number], n = 10) => { for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  seg([-0.047, -0.05], [0.047, -0.05]); seg([0.047, -0.05], [0.05, 0.022]);
  for (let i = 0; i <= 24; i++) { const a = i / 24 * PI; pts.push([0.056 * Math.cos(a), 0.026 + 0.03 * Math.sin(a) - 0.006 * Math.sin(a * 2) * 0.5]); }
  seg([-0.05, 0.022], [-0.047, -0.05]);
  const out = bite ? pts.map(([x, y]) => {
    let q: [number, number] = [x, y];
    for (const [cx, cy, r] of [[0.05, 0.05, 0.02], [0.062, 0.022, 0.018], [0.04, 0.066, 0.016]] as [number, number, number][]) {
      const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy); if (d < r) q = [cx + dx / d * r, cy + dy / d * r];
    }
    return q;
  }) : pts;
  const s = new THREE.Shape(); out.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s;
};
const SLICE = sliceShape(false), SLICE_BIT = sliceShape(true);
const Toast: React.FC<{ p: V3; ry?: number; bite?: boolean; crumb?: string; crust?: string; tilt?: number }> = ({ p, ry = 0, bite, crumb = "#E8D2A6", crust = "#C49A5E", tilt = 0 }) => {
  const T = useT();
  const g = React.useMemo(() => new THREE.ExtrudeGeometry(bite ? SLICE_BIT : SLICE, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }), [bite]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={g} rotation={[-PI / 2 + tilt, 0, 0]}><meshLambertMaterial attach="material-0" color={T(crumb)} /><meshLambertMaterial attach="material-1" color={T(crust)} /><Edges color={INKB} threshold={30} /></mesh>
    </group>
  );
};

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
const Curls: React.FC<{ p: V3; t: number; n?: number; h?: number }> = ({ p, t, n = 3, h = 0.17 }) => {
  const geos = React.useMemo(() => Array.from({ length: n }, (_, i) => {
    const pts = Array.from({ length: 12 }, (_, k) => new THREE.Vector3(Math.sin(k * 0.75 + i * 2) * 0.014, (k / 11) * h, Math.cos(k * 0.6 + i) * 0.006));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.004, 5);
  }), [n, h]);
  const tt = step(t, 15);
  return (
    <group position={p}>
      {geos.map((g, i) => { const ph = (tt * 0.5 + i / n) % 1; return <mesh key={i} geometry={g} position={[(i - (n - 1) / 2) * 0.035, ph * 0.06, 0]}><meshBasicMaterial color="#FFF6E8" transparent opacity={0.8 * Math.sin(ph * PI)} depthWrite={false} toneMapped={false} /></mesh>; })}
    </group>
  );
};

/* ------------------------------------------------------------------ reusable props (exported) */
export const Mug: React.FC<{ p: V3; c: string; ry?: number; coffee?: boolean; upside?: boolean }> = ({ p, c, ry = 0, coffee, upside }) => (
  <group position={p} rotation={[upside ? PI : 0, ry, 0]}>
    <Lathe pts={[[0, 0], [0.038, 0], [0.041, 0.095], [0.036, 0.095], [0.034, 0.01], [0, 0.01]]} c={c} hull={0.06} dbl />
    <mesh position={[0.046, 0.048, 0]}><torusGeometry args={[0.024, 0.007, 8, 16]} /><meshLambertMaterial color={useT()(c)} /></mesh>
    {coffee && <Cy p={[0, 0.078, 0]} r={0.034} h={0.004} c="#5A3A2A" e={false} />}
  </group>
);
export const Plate: React.FC<{ p: V3; r?: number; c?: string; rim?: string }> = ({ p, r = 0.12, c = "#F4F0E6", rim = "#8FA7C9" }) => (
  <group position={p}>
    <Lathe pts={[[0, 0], [r * 0.7, 0], [r * 0.78, 0.008], [r, 0.018], [r * 0.98, 0.022], [r * 0.76, 0.012], [0, 0.012]]} c={c} hull={0.03} />
    <mesh position={[0, 0.0195, 0]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[r * 0.86, r * 0.9, 32]} /><meshLambertMaterial color={useT()(rim)} /></mesh>
  </group>
);
export const Bowl: React.FC<{ p: V3; r?: number; c: string; fill?: string }> = ({ p, r = 0.075, c, fill }) => (
  <group position={p}>
    <Lathe pts={[[0, 0], [r * 0.55, 0], [r * 0.9, r * 0.35], [r, r * 0.62], [r * 0.93, r * 0.62], [r * 0.82, r * 0.38], [r * 0.5, r * 0.1], [0, r * 0.1]]} c={c} hull={0.05} dbl />
    {fill && <Cy p={[0, r * 0.45, 0]} r={r * 0.86} h={0.004} c={fill} e={false} />}
  </group>
);
export const Crayon: React.FC<{ p: V3; ry: number; c: string }> = ({ p, ry, c }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Cy p={[0, 0, 0]} r={0.0065} h={0.07} c={c} rot={[0, 0, PI / 2]} e={false} seg={8} />
    <mesh position={[0.042, 0, 0]} rotation={[0, 0, -PI / 2]}><coneGeometry args={[0.0065, 0.014, 8]} /><meshLambertMaterial color={useT()(c)} /></mesh>
    <Cy p={[-0.012, 0, 0]} r={0.0068} h={0.03} c="#F4F0E6" rot={[0, 0, PI / 2]} e={false} seg={8} />
  </group>
);
export const HerbPot: React.FC<{ p: V3; kind: "basil" | "chives" | "mint"; seed: number }> = ({ p, kind, seed }) => {
  const r = rng(seed);
  const leaves = Array.from({ length: kind === "chives" ? 11 : 9 }, () => [r(), r(), r()]);
  return (
    <group position={p}>
      <Lathe pts={[[0, 0], [0.038, 0], [0.048, 0.07], [0.054, 0.072], [0.054, 0.088], [0.049, 0.088], [0.046, 0.078], [0, 0.078]]} c="#B86A4A" hull={0.05} />
      <Cy p={[0, 0.079, 0]} r={0.044} h={0.004} c="#4A3326" e={false} />
      {kind === "chives"
        ? leaves.map(([a, b, c], i) => <Cy key={i} p={[(a - 0.5) * 0.05, 0.13 + b * 0.03, (c - 0.5) * 0.04]} r={0.0035} h={0.1 + b * 0.06} c={i % 3 ? "#6FAF5A" : "#5A9A48"} rot={[(c - 0.5) * 0.5, 0, (a - 0.5) * 0.6]} e={false} seg={5} />)
        : leaves.map(([a, b, c], i) => <Sph key={i} p={[(a - 0.5) * 0.08, 0.1 + b * 0.07, (c - 0.5) * 0.05]} r={kind === "basil" ? 0.024 : 0.017} s={[1, 0.55, 0.8]} rot={[0, a * 3, (b - 0.5) * 0.8]} c={kind === "basil" ? (i % 2 ? "#5E9E4E" : "#4E8A42") : (i % 2 ? "#7BBF6A" : "#8FCF7A")} hull={0.12} />)}
    </group>
  );
};
export const Chair: React.FC<{ p: V3; ry: number; c: string; back: "spindle" | "ladder" | "paint"; cushion?: boolean; booster?: boolean }> = ({ p, ry, c, back, cushion, booster }) => {
  const dk = mulHex(c, 0.85);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B p={[0, 0.45, 0]} s={[0.42, 0.035, 0.4]} c={c} e={INKB} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <B key={i} p={[sx * 0.18, 0.216, sz * 0.17]} s={[0.034, 0.432, 0.034]} c={dk} e={INKB} />)}
      <B p={[0, 0.13, 0.17]} s={[0.33, 0.02, 0.02]} c={dk} e={false} />
      <B p={[-0.18, 0.15, 0]} s={[0.02, 0.02, 0.31]} c={dk} e={false} />
      <B p={[0.18, 0.15, 0]} s={[0.02, 0.02, 0.31]} c={dk} e={false} />
      {[-0.18, 0.18].map((x) => <B key={x} p={[x, 0.71, -0.18]} s={[0.034, 0.52, 0.034]} c={dk} e={INKB} />)}
      {back === "spindle" && <>
        <B p={[0, 0.94, -0.18]} s={[0.42, 0.06, 0.04]} c={c} e={INKB} />
        {[-0.09, -0.03, 0.03, 0.09].map((x) => <Cy key={x} p={[x, 0.69, -0.18]} r={0.009} h={0.44} c={dk} e={false} seg={8} />)}
      </>}
      {back === "ladder" && [0.62, 0.76, 0.9].map((y) => <B key={y} p={[0, y, -0.18]} s={[0.36, 0.05, 0.022]} c={c} e={INKB} />)}
      {back === "paint" && <>
        <RB p={[0, 0.88, -0.18]} s={[0.44, 0.16, 0.04]} r={0.018} c={c} />
        {[-0.08, 0, 0.08].map((x) => <B key={x} p={[x, 0.66, -0.18]} s={[0.04, 0.3, 0.02]} c={c} e={INKB} />)}
        <Flat p={[0, 0.88, -0.157]} shape={heartShape} s={0.03} c="#F4F0E6" e={false} />
      </>}
      {cushion && <>
        <RB p={[0, 0.49, 0.01]} s={[0.38, 0.05, 0.36]} r={0.022} c="#E5A35A" map={tex("knit", 128, 128, P.knit)} />
        {[-0.15, 0.15].map((x) => <B key={x} p={[x, 0.47, -0.19]} s={[0.01, 0.05, 0.01]} c="#C9833E" e={false} />)}
      </>}
      {booster && <>
        <RB p={[0, 0.525, 0.02]} s={[0.36, 0.115, 0.32]} r={0.04} c="#F2A6C8" />
        <Flat p={[0, 0.53, 0.181]} shape={heartShape} s={0.03} c="#E0407A" e={false} />
        <B p={[0, 0.585, 0.02]} s={[0.3, 0.004, 0.26]} c="#F7C2DA" e={false} flat />
      </>}
    </group>
  );
};

/* ------------------------------------------------------------------ fixed palette per variant (walls are raw) */
const PAL = {
  dawn: { back: "#7A6F8E", side: "#6E6383", ceil: "#6A6080", bg: "#2A2540", hall: "#3A3550", hallDk: "#2F2B44", sky: "sky_dawn", roof: "#4E4A70", roofDk: "#3E3A5E", lit: "#F2C9A0", trim: "#EEE6DA" },
  morning: { back: "#E7C2A0", side: "#D9B28F", ceil: "#EED8C2", bg: "#C9A88A", hall: "#5C5474", hallDk: "#4E4766", sky: "sky_morning", roof: "#A98F9C", roofDk: "#8E7484", lit: "#FFF4DC", trim: "#F4EEE4" },
};

/* ================================================================== the set */
export const KitchenSet: React.FC<{ t: number } & KitchenOpts> = ({ t, ...o }) => {
  const light: KitchenLight = o.light ?? "dawn";
  const dawn = light === "dawn";
  const W = PAL[light];
  const [ch, cm] = o.clock ?? (dawn ? [6, 2] : [7, 52]);
  const pendant = o.pendant ?? dawn;
  const hood = o.hood ?? (dawn ? "cool" : "off");
  const noteOn = o.note === true || (typeof o.note === "number" && t >= o.note);
  const dadPlate = o.dadPlate ?? true;
  const kettleSteam = o.kettleSteam ?? !dawn;
  const sister = o.sisterStuff ?? true;
  const tint = React.useMemo(() => makeTint(light), [light]);

  /* toaster state */
  const ts = o.toast ?? (dawn ? "none" : "up");
  let slice = -1, lever = 1, heat = false;   // slice: -1 none, 0..1 = height (0 down, 1 up); lever 0 down / 1 up
  if (ts === "in") { slice = 0; lever = 0; heat = true; }
  else if (ts === "up") { slice = 1; }
  else if (typeof ts === "object") {
    const dt = step(t, 30) - ts.popAt;
    if (dt < 0) { slice = 0; lever = 0; heat = true; } else { slice = 1 + Math.exp(-dt * 9) * Math.sin(dt * 26) * 0.55; lever = 1; }
  }
  const timeStr = `${ch}:${String(cm).padStart(2, "0")}`;
  const colon = (t % 1) < 0.5;
  const digits = (txt: string) => tex(`dg:${txt}`, 128, 48, (g, w, h) => { g.fillStyle = "#14201A"; g.fillRect(0, 0, w, h); g.fillStyle = "#7CF29A"; g.font = "bold 34px 'Courier New',monospace"; g.textAlign = "center"; g.fillText(txt, w / 2, 36); });
  const mwText = colon ? timeStr : timeStr.replace(":", " ");

  const hourA = (((ch % 12) + cm / 60) / 12) * PI * 2, minA = (cm / 60) * PI * 2, secA = ((Math.floor(t) + 17) % 60) / 60 * PI * 2;
  const rr = rng(42);
  const crumbs = Array.from({ length: 16 }, () => [rr(), rr(), rr()]);
  const bits = Array.from({ length: 14 }, () => [rr(), rr(), rr()]);
  const floorBits = Array.from({ length: 9 }, () => [rr(), rr()]);
  const books = Array.from({ length: 8 }, () => [rr(), rr(), rr()]);
  const vines = Array.from({ length: 3 }, (_, v) => Array.from({ length: 9 }, (_, k) => [rr(), rr(), v, k]));
  const BOOKC = ["#E86A6A", "#5B8FD9", "#F2C14E", "#7FB7A8", "#B48FCB", "#E5A35A", "#6E86AE", "#D9A07A"];

  return (
    <TintCtx.Provider value={tint}>
      <ambientLight intensity={PI} />
      <color attach="background" args={[W.bg]} />

      {/* ============ SHELL: floor, walls (window + door holes), ceiling, skirting, cornice ============ */}
      <Pl p={[0, 0, 3]} s={[5, 6]} rot={[-PI / 2, 0, 0]} map={tex("floor", 128, 128, P.floor, [5 / 0.6, 6 / 0.6])} />
      <B p={[-1.975, 1.3, -0.06]} s={[1.05, 2.6, 0.12]} c={W.back} raw e={false} />
      <B p={[1.075, 1.3, -0.06]} s={[2.85, 2.6, 0.12]} c={W.back} raw e={false} />
      <B p={[-0.9, 0.575, -0.06]} s={[1.1, 1.15, 0.12]} c={W.back} raw e={false} />
      <B p={[-0.9, 2.325, -0.06]} s={[1.1, 0.55, 0.12]} c={W.back} raw e={false} />
      <Pl p={[-2.5, 1.3, 3]} s={[6, 2.6]} rot={[0, PI / 2, 0]} c={W.side} raw />
      <Pl p={[2.5, 1.3, 1.7]} s={[3.4, 2.6]} rot={[0, -PI / 2, 0]} c={W.side} raw />
      <Pl p={[2.5, 1.3, 5.15]} s={[1.7, 2.6]} rot={[0, -PI / 2, 0]} c={W.side} raw />
      <Pl p={[2.5, 2.325, 3.85]} s={[0.9, 0.55]} rot={[0, -PI / 2, 0]} c={W.side} raw />
      <Pl p={[0, 2.6, 3]} s={[5, 6]} rot={[PI / 2, 0, 0]} c={W.ceil} raw />
      {/* skirting + cornice */}
      <B p={[-2.49, 0.045, 3]} s={[0.02, 0.09, 6]} c="#D9D2C8" e={INK} />
      <B p={[2.49, 0.045, 1.7]} s={[0.02, 0.09, 3.4]} c="#D9D2C8" e={INK} />
      <B p={[2.49, 0.045, 5.15]} s={[0.02, 0.09, 1.7]} c="#D9D2C8" e={INK} />
      <B p={[1.95, 0.045, 0.01]} s={[1.1, 0.09, 0.02]} c="#D9D2C8" e={INK} />
      <B p={[0, 2.58, 0.015]} s={[5, 0.04, 0.03]} c={mixHex(W.back, "#FFFFFF", 0.25)} raw e={false} />
      <B p={[-2.485, 2.58, 3]} s={[0.03, 0.04, 6]} c={mixHex(W.side, "#FFFFFF", 0.2)} raw e={false} />
      <B p={[2.485, 2.58, 3]} s={[0.03, 0.04, 6]} c={mixHex(W.side, "#FFFFFF", 0.2)} raw e={false} />
      {/* painted wall gradients: darker toward the ceiling + room corners */}
      <Shade p={[0, 2.45, 0.004]} s={[5, 0.3]} k={0.22} />
      <Shade p={[-2.495, 2.4, 3]} s={[6, 0.4]} k={0.22} rot={[0, PI / 2, 0]} />
      <Shade p={[2.495, 2.4, 1.7]} s={[3.4, 0.4]} k={0.22} rot={[0, -PI / 2, 0]} />
      <Shade p={[-2.494, 1.3, 4.2]} s={[2.6, 3.6]} k={0.22} rot={[0, PI / 2, PI / 2]} />
      <Shade p={[-2.3, 0.003, 3]} s={[6, 0.4]} k={0.25} rot={[-PI / 2, 0, PI / 2]} />
      <Shade p={[2.3, 0.003, 1.7]} s={[3.4, 0.4]} k={0.25} rot={[-PI / 2, 0, -PI / 2]} />

      {/* ============ WINDOW over the sink (sky + neighbour roofs behind the hole) ============ */}
      <Glow p={[-0.9, 1.6, -0.9]} s={[3.2, 2.4]} map={tex(W.sky, 64, 256, P[W.sky])} />
      <group position={[-0.9, 0, -0.7]}>
        {[[-0.8, 1.32, 0.9, 0.5], [0.15, 1.24, 0.7, 0.36], [0.85, 1.38, 0.8, 0.6]].map(([x, y, w, h], i) => (
          <group key={i}>
            <B p={[x, y - h / 2 + 0.1, 0]} s={[w, h + 0.2, 0.05]} c={i === 1 ? W.roofDk : W.roof} raw e={false} />
            <mesh position={[x, y + 0.1, -0.03]} rotation={[0, 0, PI / 4]}><boxGeometry args={[w * 0.72, w * 0.72, 0.04]} /><meshBasicMaterial color={W.roofDk} /></mesh>
            <Glow p={[x + w * 0.2, y - 0.08, 0.03]} s={[0.09, 0.11]} c={i === 2 ? W.lit : W.roofDk} />
            <B p={[x - w * 0.25, y + 0.42, 0]} s={[0.06, 0.18, 0.05]} c={W.roofDk} raw e={false} />
          </group>
        ))}
        <Sph p={[0.45, 1.5, -0.1]} r={0.28} s={[1, 0.85, 0.3]} c={dawn ? "#3E4A5E" : "#7A9A7A"} raw />
        <B p={[0, 1.95, 0.05]} s={[3, 0.006, 0.006]} c={W.roofDk} raw e={false} />
      </group>
      {/* frame, mullion, sill, glare */}
      <group>
        <B p={[-0.9, 2.075, 0.03]} s={[1.2, 0.06, 0.06]} c="#F1ECE2" />
        <B p={[-0.9, 1.15, 0.03]} s={[1.2, 0.04, 0.06]} c="#F1ECE2" />
        <B p={[-1.475, 1.6, 0.03]} s={[0.05, 0.95, 0.06]} c="#F1ECE2" />
        <B p={[-0.325, 1.6, 0.03]} s={[0.05, 0.95, 0.06]} c="#F1ECE2" />
        <B p={[-0.9, 1.6, 0.0]} s={[0.04, 0.9, 0.04]} c="#F1ECE2" />
        <B p={[-0.9, 1.62, 0.0]} s={[1.1, 0.03, 0.035]} c="#F1ECE2" />
        <B p={[-0.9, 1.12, 0.075]} s={[1.26, 0.035, 0.16]} c="#F1ECE2" />
        <B p={[-1.02, 1.21, -0.04]} s={[0.012, 0.012, 0.01]} c="#B9BCC6" e={false} />
        {[-1.17, -0.63].map((x) => <Glow key={x} p={[x, 1.76, -0.01]} s={[0.04, 0.5]} rot={[0, 0, 0.6]} o={dawn ? 0.18 : 0.3} add />)}
        {[-1.08, -0.54].map((x) => <Glow key={x} p={[x, 1.8, -0.01]} s={[0.015, 0.4]} rot={[0, 0, 0.6]} o={dawn ? 0.14 : 0.25} add />)}
      </group>
      {/* cafe curtain on a thin rod */}
      <Cy p={[-0.9, 1.43, 0.05]} r={0.006} h={1.16} c="#B9A07A" rot={[0, 0, PI / 2]} e={false} seg={8} />
      {[-1.48, -0.32].map((x) => <Sph key={x} p={[x, 1.43, 0.05]} r={0.014} c="#B9A07A" />)}
      <Pl p={[-1.16, 1.29, 0.045]} s={[0.54, 0.27]} map={tex("gingham", 256, 128, P.gingham)} />
      <Pl p={[-0.64, 1.29, 0.045]} s={[0.54, 0.27]} map={tex("gingham", 256, 128, P.gingham)} />
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-1.42 + i * 0.058, 1.43, 0.05]}><torusGeometry args={[0.011, 0.002, 4, 10]} /><meshLambertMaterial color={tint("#B9A07A")} /></mesh>)}
      {/* herbs on the sill */}
      <HerbPot p={[-1.27, 1.137, 0.09]} kind="basil" seed={3} />
      <HerbPot p={[-0.9, 1.137, 0.09]} kind="chives" seed={5} />
      <HerbPot p={[-0.53, 1.137, 0.09]} kind="mint" seed={9} />

      {/* ============ BASE CABINETS + COUNTERTOP + SPLASH ============ */}
      {([[-2.4, 0.15, 5], [0.85, 1.3, 1]] as [number, number, number][]).map(([x0, x1, n], k) => {
        const w = x1 - x0, cx = (x0 + x1) / 2, dw = w / n;
        return (
          <group key={k}>
            <B p={[cx, 0.48, 0.29]} s={[w, 0.8, 0.58]} c="#8FA3A0" e={false} />
            <B p={[cx, 0.04, 0.27]} s={[w, 0.08, 0.54]} c="#55625F" e={false} flat />
            {Array.from({ length: n }, (_, i) => {
              const dx = x0 + dw * (i + 0.5);
              return (
                <group key={i}>
                  <B p={[dx, 0.775, 0.592]} s={[dw - 0.012, 0.13, 0.02]} c="#93A7A4" />
                  <B p={[dx, 0.39, 0.592]} s={[dw - 0.012, 0.6, 0.02]} c="#8FA3A0" />
                  <B p={[dx, 0.39, 0.603]} s={[dw - 0.09, 0.5, 0.004]} c="#879B98" e="#5E706D" />
                  <B p={[dx, 0.78, 0.612]} s={[0.12, 0.016, 0.018]} c="#D8D0C4" e={false} />
                  <B p={[i % 2 ? dx - dw / 2 + 0.05 : dx + dw / 2 - 0.05, 0.56, 0.612]} s={[0.016, 0.12, 0.018]} c="#D8D0C4" e={false} />
                </group>
              );
            })}
            <B p={[cx, 0.9, 0.31]} s={[w + 0.02, 0.04, 0.62]} c="#E9E3D7" />
            <B p={[cx, 0.9, 0.623]} s={[w + 0.02, 0.04, 0.008]} c="#CFC8BA" e={false} flat />
          </group>
        );
      })}
      <Shade p={[-0.55, 0.002, 0.68]} s={[3.75, 0.18]} k={0.35} rot={[-PI / 2, 0, 0]} />
      {/* backsplash tiles (3 pieces around the window) */}
      <Pl p={[-1.925, 1.22, 0.004]} s={[0.95, 0.6]} map={tex("splash", 64, 64, P.splash, [0.95 / 0.12, 0.6 / 0.12])} />
      <Pl p={[-0.9, 1.035, 0.004]} s={[1.1, 0.23]} map={tex("splash", 64, 64, P.splash, [1.1 / 0.12, 0.23 / 0.12])} />
      <Pl p={[0.475, 1.22, 0.004]} s={[1.65, 0.6]} map={tex("splash", 64, 64, P.splash, [1.65 / 0.12, 0.6 / 0.12])} />
      <B p={[-0.55, 1.525, 0.008]} s={[3.7, 0.012, 0.012]} c="#CFC6B6" e={false} flat />
      {/* sockets + switch */}
      <B p={[-0.22, 1.04, 0.01]} s={[0.15, 0.08, 0.012]} c="#E8E4DC" />
      {[-0.255, -0.185].map((x) => <B key={x} p={[x, 1.04, 0.017]} s={[0.025, 0.03, 0.002]} c="#9E9890" e={false} flat />)}
      <B p={[-1.62, 1.32, 0.01]} s={[0.08, 0.08, 0.012]} c="#E8E4DC" />
      <B p={[-1.62, 1.32, 0.018]} s={[0.02, 0.035, 0.006]} c="#D2CCC2" e={false} />
      <B p={[0.95, 1.08, 0.01]} s={[0.15, 0.08, 0.012]} c="#E8E4DC" />
      {/* AO under the upper cabinets */}
      <Shade p={[-1.95, 1.45, 0.006]} s={[0.9, 0.2]} k={0.3} />
      <Shade p={[0.65, 1.45, 0.006]} s={[1.3, 0.2]} k={0.3} />

      {/* ============ SINK + TAP + RACK + SOAP ============ */}
      <B p={[-0.9, 0.921, 0.31]} s={[0.62, 0.004, 0.44]} c="#B9BCC6" flat />
      <B p={[-0.9, 0.9235, 0.31]} s={[0.54, 0.002, 0.36]} c="#7E8290" flat e={INK} />
      <Shade p={[-0.9, 0.926, 0.25]} s={[0.54, 0.24]} k={0.3} rot={[-PI / 2, 0, 0]} />
      <Cy p={[-0.9, 0.926, 0.33]} r={0.022} h={0.004} c="#3A3640" e={false} />
      <Cy p={[-0.9, 0.95, 0.07]} r={0.025} h={0.05} c="#B9BCC6" />
      <Tube pts={[[-0.9, 0.95, 0.07], [-0.9, 1.15, 0.07], [-0.9, 1.22, 0.13], [-0.9, 1.17, 0.21], [-0.9, 1.11, 0.22]]} r={0.011} c="#B9BCC6" />
      <B p={[-0.84, 1.0, 0.07]} s={[0.07, 0.012, 0.016]} c="#C9CCD6" rot={[0, 0, 0.3]} />
      {/* dish rack: 3 plates + upside-down mug */}
      <group position={[-1.44, 0.92, 0.3]}>
        <B p={[0, 0.008, 0]} s={[0.3, 0.016, 0.36]} c="#C9CCD6" />
        {[-0.16, 0.16].map((z) => <B key={z} p={[0, 0.06, z]} s={[0.3, 0.1, 0.008]} c="#C9CCD6" e={false} />)}
        {[-0.08, -0.03, 0.02].map((x, i) => (
          <group key={i} position={[x, 0.11, 0]} rotation={[0, 0, PI / 2 - 0.12]}>
            <Cy r={0.1} h={0.012} c="#F4F0E6" />
            <mesh position={[0, 0.007, 0]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[0.085, 0.09, 28]} /><meshLambertMaterial color={tint("#8FA7C9")} /></mesh>
          </group>
        ))}
        <Mug p={[0.09, 0.118, 0.08]} c="#E8A0A0" upside />
      </group>
      <group position={[-0.53, 0.92, 0.14]}>
        <Lathe pts={[[0, 0], [0.03, 0], [0.032, 0.12], [0.02, 0.15], [0.012, 0.16], [0, 0.16]]} c="#6BC0A0" hull={0.05} />
        <Cy p={[0, 0.175, 0]} r={0.008} h={0.03} c="#F4F0E6" e={false} />
        <B p={[0.015, 0.19, 0]} s={[0.035, 0.008, 0.012]} c="#F4F0E6" e={false} />
        <B p={[0.0, 0.08, 0.031]} s={[0.04, 0.05, 0.002]} c="#F4F0E6" e={false} flat />
      </group>
      <B p={[-0.63, 0.934, 0.575]} s={[0.09, 0.025, 0.06]} c="#F2D45C" />
      <B p={[-0.63, 0.951, 0.575]} s={[0.09, 0.01, 0.06]} c="#4E8A4E" e={false} />
      {/* runner rug in front of the sink */}
      <Pl p={[-0.9, 0.004, 0.98]} s={[1.5, 0.6]} rot={[-PI / 2, 0, 0]} map={tex("rug", 256, 128, P.rug)} />
      {[-1, 1].map((sd) => Array.from({ length: 9 }, (_, i) => <B key={`${sd}${i}`} p={[-0.9 + sd * 0.77, 0.004, 0.72 + i * 0.065]} s={[0.04, 0.003, 0.006]} c="#F0E2C8" e={false} flat />))}

      {/* ============ LEFT COUNTER: cereal, paper towel, knife block, mug tree, spice rack ============ */}
      <B p={[-2.3, 1.06, 0.13]} s={[0.18, 0.28, 0.065]} c="#F2C14E" />
      <Pl p={[-2.3, 1.06, 0.1635]} s={[0.17, 0.27]} map={tex("cerealBear", 128, 192, P.cerealBear)} />
      <B p={[-2.1, 1.05, 0.15]} s={[0.17, 0.26, 0.065]} c="#5BA6E0" rot={[0, -0.12, 0]} />
      <Pl p={[-2.104, 1.05, 0.184]} s={[0.16, 0.25]} rot={[0, -0.12, 0]} map={tex("cerealBlue", 128, 192, P.cerealBlue)} />
      <group position={[-2.17, 0.953, 0.46]} rotation={[0, 0.25, 0]}>
        <B p={[0, 0, 0]} s={[0.27, 0.065, 0.17]} c="#E86A6A" />
        <Pl p={[0, 0.0331, 0]} s={[0.26, 0.16]} rot={[-PI / 2, 0, PI / 2]} map={tex("cerealRed", 128, 192, P.cerealRed)} />
      </group>
      {Array.from({ length: 7 }, (_, i) => <Sph key={i} p={[-2.02 + rr() * 0.12, 0.927, 0.45 + rr() * 0.12]} r={0.008} s={[1, 0.6, 1]} c="#E8A040" />)}
      <group position={[-1.9, 0.92, 0.14]}>
        <Cy p={[0, 0.006, 0]} r={0.07} h={0.012} c="#6E5A48" />
        <Cy p={[0, 0.17, 0]} r={0.006} h={0.32} c="#6E5A48" e={false} seg={8} />
        <Cy p={[0, 0.15, 0]} r={0.058} h={0.26} c="#F4F0E6" />
        <B p={[0.01, 0.12, 0.062]} s={[0.1, 0.18, 0.003]} c="#F4F0E6" rot={[0.06, 0, 0]} />
        <Cy p={[0, 0.15, 0]} r={0.016} h={0.262} c="#B9A88E" e={false} />
      </group>
      <group position={[-1.74, 0.92, 0.12]} rotation={[-0.25, 0.2, 0]}>
        <B p={[0, 0.11, 0]} s={[0.12, 0.22, 0.14]} c="#6E5A48" e={INKB} />
        {[[-0.03, 0.03], [0.02, 0.03], [-0.03, -0.03], [0.025, -0.02]].map(([x, z], i) => <B key={i} p={[x, 0.25, z]} s={[0.022, 0.07, 0.02]} c="#2B2A3A" e={false} />)}
      </group>
      <group position={[-1.72, 0.92, 0.47]}>
        <Cy p={[0, 0.008, 0]} r={0.06} h={0.016} c="#B48A66" />
        <Cy p={[0, 0.15, 0]} r={0.008} h={0.28} c="#B48A66" e={false} seg={8} />
        {[["#5BA6E0", 0], ["#F2C84B", PI / 2], ["#E36B55", PI], ["#7FB7A8", PI * 1.5]].map(([c, a], i) => (
          <group key={i} rotation={[0, a as number, 0]}>
            <B p={[0.04, 0.2 - i * 0.03, 0]} s={[0.06, 0.006, 0.006]} c="#B48A66" e={false} />
            <Mug p={[0.075, 0.12 - i * 0.03, 0]} c={c as string} ry={PI / 2} />
          </group>
        ))}
      </group>
      <group position={[-2.13, 1.3, 0.05]}>
        <B p={[0, 0, 0]} s={[0.4, 0.016, 0.08]} c="#B48A66" e={INKB} />
        <B p={[0, 0.11, 0]} s={[0.4, 0.016, 0.08]} c="#B48A66" e={INKB} />
        {[-0.2, 0.2].map((x) => <B key={x} p={[x, 0.06, 0]} s={[0.016, 0.14, 0.08]} c="#9E7656" e={false} />)}
        {["#C9483E", "#E8B04A", "#6F9E4E", "#8E5A3A", "#E8D8B0", "#D9703A"].map((c, i) => (
          <group key={i} position={[-0.13 + (i % 3) * 0.13, 0.04 + Math.floor(i / 3) * 0.11, 0]}>
            <Cy p={[0, 0, 0]} r={0.022} h={0.06} c="#E8EEF2" e={INK} />
            <Cy p={[0, -0.006, 0]} r={0.019} h={0.04} c={c} e={false} />
            <Cy p={[0, 0.036, 0]} r={0.023} h={0.014} c={i % 2 ? "#2B2A3A" : "#C9CCD6"} e={false} />
          </group>
        ))}
      </group>

      {/* ============ MIDDLE COUNTER: bread board, lunchboxes, butter, toaster ============ */}
      <B p={[-0.28, 0.93, 0.24]} s={[0.32, 0.02, 0.2]} c="#B48A66" e={INKB} />
      <B p={[-0.43, 0.93, 0.24]} s={[0.03, 0.006, 0.04]} c="#8E6A4E" e={false} />
      <RB p={[-0.25, 0.985, 0.23]} s={[0.2, 0.09, 0.11]} r={0.04} c="#D9A05A" />
      {[-0.31, -0.25, -0.19].map((x) => <B key={x} p={[x, 1.03, 0.23]} s={[0.012, 0.006, 0.08]} c="#A8703A" e={false} rot={[0, 0.3, 0]} />)}
      <Toast p={[-0.39, 0.946, 0.25]} ry={0.3} crumb="#EFD9AE" crust="#C4904E" />
      <group position={[-0.25, 0.947, 0.32]} rotation={[0, -0.15, 0]}>
        <B p={[0.03, 0, 0]} s={[0.2, 0.004, 0.025]} c="#C9CCD6" e={INK} />
        <B p={[-0.12, 0, 0]} s={[0.1, 0.018, 0.022]} c="#2B2A3A" e={false} />
      </group>
      <group position={[-0.44, 0.92, 0.51]} rotation={[0, 0.1, 0]}>
        <RB p={[0, 0.05, 0]} s={[0.2, 0.1, 0.13]} r={0.02} c="#7DB4E0" />
        <B p={[0, 0.103, 0]} s={[0.17, 0.008, 0.11]} c="#5E9AC8" e={false} />
        <Pl p={[0.02, 0.05, 0.0655]} s={[0.07, 0.07]} map={tex("dino", 64, 64, P.dino)} />
        <B p={[-0.095, 0.08, 0]} s={[0.012, 0.02, 0.05]} c="#F4F0E6" e={false} />
      </group>
      <group position={[-0.2, 0.92, 0.52]} rotation={[0, -0.12, 0]}>
        <RB p={[0, 0.05, 0]} s={[0.19, 0.1, 0.13]} r={0.02} c="#F2A6C8" map={tex("hearts", 96, 64, P.hearts)} />
        <B p={[0, 0.103, 0]} s={[0.16, 0.008, 0.11]} c="#E88AB4" e={false} />
      </group>
      <group position={[0.07, 0.92, 0.53]}>
        <B p={[0, 0.006, 0]} s={[0.15, 0.012, 0.09]} c="#F4F0E6" />
        <RB p={[0, 0.035, 0]} s={[0.12, 0.05, 0.07]} r={0.015} c="#E9EEF2" />
        <B p={[0.07, 0.03, 0.02]} s={[0.04, 0.03, 0.03]} c="#F7E08A" e={false} />
      </group>
      {/* toaster (pops in s42) + cable to the socket */}
      <group position={[0.05, 0.92, 0.3]}>
        <RB p={[0, 0.095, 0]} s={[0.17, 0.19, 0.26]} r={0.035} c="#C9CCD6" />
        <Glow p={[-0.03, 0.1, 0.1301]} s={[0.012, 0.12]} c="#FFFFFF" o={0.55} />
        {[-0.034, 0.034].map((x) => <B key={x} p={[x, 0.1905, 0]} s={[0.026, 0.002, 0.2]} c="#3A3640" e={false} flat />)}
        {heat && [-0.034, 0.034].map((x) => <Glow key={x} p={[x, 0.192, 0]} s={[0.018, 0.18]} rot={[-PI / 2, 0, 0]} c="#FF8A4A" o={0.9} />)}
        {slice >= 0 && [-0.034, 0.034].map((x) => (
          <group key={x} position={[x, 0.12 + slice * 0.085, 0]}>
            <mesh rotation={[0, PI / 2, 0]}><extrudeGeometry args={[SLICE, { depth: 0.012, bevelEnabled: false }]} /><meshLambertMaterial attach="material-0" color={tint("#D9A05A")} /><meshLambertMaterial attach="material-1" color={tint("#A8703A")} /><Edges color={INKB} threshold={30} /></mesh>
          </group>
        ))}
        <B p={[0.092, 0.05 + lever * 0.11, 0.06]} s={[0.018, 0.018, 0.04]} c="#2B2A3A" e={false} />
        <B p={[0.0855, 0.1, 0.06]} s={[0.002, 0.15, 0.012]} c="#3A3640" e={false} flat />
        <Cy p={[0.088, 0.04, -0.06]} r={0.014} h={0.012} c="#2B2A3A" rot={[0, 0, PI / 2]} e={false} />
        <B p={[0, 0.004, 0]} s={[0.15, 0.008, 0.22]} c="#9EA2AE" e={false} />
      </group>
      <Tube pts={[[0.05, 0.93, 0.16], [0.02, 0.925, 0.08], [-0.1, 0.925, 0.03], [-0.2, 0.96, 0.012], [-0.255, 1.03, 0.018]]} r={0.005} c="#2B2A3A" />
      {/* oven mitt on a hook */}
      <Cy p={[-0.06, 1.44, 0.015]} r={0.006} h={0.03} c="#B9BCC6" rot={[PI / 2, 0, 0]} e={false} />
      <RB p={[-0.06, 1.33, 0.025]} s={[0.1, 0.2, 0.03]} r={0.014} c="#E15B4E" />
      <RB p={[-0.105, 1.31, 0.026]} s={[0.04, 0.07, 0.028]} r={0.012} c="#E15B4E" rot={[0, 0, 0.4]} />
      <B p={[-0.06, 1.245, 0.04]} s={[0.1, 0.03, 0.006]} c="#F4F0E6" e={false} />

      {/* ============ STOVE + KETTLE + HOOD ============ */}
      <group position={[0.5, 0, 0]}>
        <B p={[0, 0.45, 0.31]} s={[0.7, 0.9, 0.62]} c="#DCD8D2" />
        <B p={[0, 0.904, 0.31]} s={[0.7, 0.008, 0.62]} c="#E6E2DC" e={INK} />
        {[[-0.17, 0.17], [0.17, 0.17], [-0.17, 0.45], [0.17, 0.45]].map(([x, z], i) => (
          <group key={i} position={[x, 0.91, z]}>
            <Cy r={0.085} h={0.008} c="#3A3640" />
            <Cy p={[0, 0.006, 0]} r={0.045} h={0.006} c="#5A5662" e={false} />
            <B p={[0, 0.01, 0]} s={[0.16, 0.006, 0.01]} c="#2B2A3A" e={false} flat />
            <B p={[0, 0.01, 0]} s={[0.01, 0.006, 0.16]} c="#2B2A3A" e={false} flat />
          </group>
        ))}
        <B p={[0, 0.835, 0.625]} s={[0.7, 0.1, 0.012]} c="#CFCAC2" e={INK} />
        {[-0.24, -0.12, 0.12, 0.24].map((x) => <Cy key={x} p={[x, 0.835, 0.645]} r={0.022} h={0.026} c="#3A3640" rot={[PI / 2, 0, 0]} />)}
        <Glow p={[0, 0.835, 0.6325]} s={[0.07, 0.03]} map={digits(timeStr)} />
        <B p={[0, 0.43, 0.625]} s={[0.64, 0.6, 0.012]} c="#DCD8D2" e={INK} />
        <B p={[0, 0.42, 0.632]} s={[0.46, 0.28, 0.004]} c="#2E2A3A" e={INK} />
        <Glow p={[-0.12, 0.45, 0.6345]} s={[0.03, 0.22]} rot={[0, 0, 0.5]} o={0.12} add />
        <Cy p={[0, 0.69, 0.665]} r={0.011} h={0.56} c="#B9BCC6" rot={[0, 0, PI / 2]} />
        {[-0.25, 0.25].map((x) => <B key={x} p={[x, 0.69, 0.645]} s={[0.02, 0.02, 0.04]} c="#B9BCC6" e={false} />)}
        <B p={[0, 0.06, 0.625]} s={[0.64, 0.09, 0.012]} c="#CFCAC2" e={INK} />
        {/* tea towel over the handle */}
        <Pl p={[-0.1, 0.56, 0.679]} s={[0.17, 0.26]} map={tex("towel", 64, 128, P.towel)} />
        <B p={[-0.1, 0.695, 0.666]} s={[0.17, 0.02, 0.03]} c="#F4F0E6" e={false} />
        <Pl p={[-0.1, 0.66, 0.652]} s={[0.17, 0.07]} map={tex("towel", 64, 128, P.towel)} rot={[0, PI, 0]} />
        {/* kettle on the back-left burner */}
        <group position={[-0.17, 0.915, 0.17]}>
          <Lathe pts={[[0, 0], [0.09, 0], [0.1, 0.03], [0.1, 0.12], [0.085, 0.165], [0.05, 0.185], [0.045, 0.195], [0, 0.195]]} c="#E36B55" hull={0.04} />
          <Sph p={[0, 0.205, 0]} r={0.016} c="#2B2A3A" />
          <mesh position={[0, 0.2, 0]} rotation={[0, PI / 2, 0]}><torusGeometry args={[0.075, 0.01, 8, 20, PI]} /><meshLambertMaterial color={tint("#2B2A3A")} /></mesh>
          <Cy p={[0.1, 0.1, 0]} r={0.012} r2={0.018} h={0.12} c="#E36B55" rot={[0, 0, -0.9]} e={false} />
          <Glow p={[-0.04, 0.09, 0.098]} s={[0.012, 0.08]} o={0.35} add />
          {kettleSteam && <Puffs p={[0.15, 0.17, 0]} t={t} n={8} h={0.45} r={0.028} op={0.55} />}
        </group>
      </group>
      <group position={[0.5, 0, 0]}>
        <B p={[0, 1.485, 0.23]} s={[0.72, 0.13, 0.46]} c="#C9C4BE" />
        <B p={[0, 1.425, 0.45]} s={[0.72, 0.012, 0.03]} c="#B4AFA8" e={false} />
        {Array.from({ length: 6 }, (_, i) => <B key={i} p={[-0.25 + i * 0.1, 1.418, 0.24]} s={[0.06, 0.002, 0.3]} c="#8E8A86" e={false} flat />)}
        {hood !== "off" && <Glow p={[0, 1.417, 0.38]} s={[0.4, 0.05]} rot={[PI / 2, 0, 0]} c={hood === "warm" ? "#FFE2A8" : "#DDE6F4"} />}
        {[-0.2, 0.2].map((x) => <Cy key={x} p={[x, 1.485, 0.465]} r={0.012} h={0.012} c="#3A3640" rot={[PI / 2, 0, 0]} e={false} />)}
      </group>
      {hood === "cool" && <LightDecal p={[0.5, 0.92, 0.32]} size={[0.9, 0.62]} color={[200, 214, 240]} strength={0.22} kind="patch" rot={[-PI / 2, 0, 0]} />}
      {hood === "warm" && <LightDecal p={[0.25, 0.925, 0.32]} size={[1.5, 0.7]} color={[255, 208, 138]} strength={0.45} kind="patch" rot={[-PI / 2, 0, 0]} />}
      {hood === "warm" && <Pool p={[0.25, 1.15, 0.006]} s={[1.4, 0.7]} color={[255, 208, 138]} k={0.3} rot={[0, 0, 0]} />}

      {/* ============ RIGHT COUNTER: microwave (clock), radio, pens + notepad ============ */}
      <group position={[1.085, 0.92, 0.2]}>
        <B p={[0, 0.135, 0]} s={[0.43, 0.27, 0.32]} c="#E9E7E3" />
        <B p={[-0.055, 0.135, 0.161]} s={[0.29, 0.2, 0.004]} c="#3C3A48" e={INK} />
        <Glow p={[-0.1, 0.16, 0.1635]} s={[0.012, 0.15]} rot={[0, 0, 0.5]} o={0.18} add />
        <B p={[0.09, 0.135, 0.164]} s={[0.006, 0.18, 0.01]} c="#B9BCC6" e={false} />
        <Glow p={[0.16, 0.22, 0.163]} s={[0.075, 0.03]} map={digits(mwText)} />
        {Array.from({ length: 9 }, (_, i) => <B key={i} p={[0.135 + (i % 3) * 0.025, 0.17 - Math.floor(i / 3) * 0.025, 0.163]} s={[0.018, 0.014, 0.004]} c="#CFCBC4" e={false} />)}
        <B p={[0.16, 0.06, 0.163]} s={[0.07, 0.02, 0.004]} c="#7FB7A8" e={false} />
        {/* radio on top */}
        <group position={[0.0, 0.27, -0.03]}>
          <RB p={[0, 0.07, 0]} s={[0.3, 0.14, 0.13]} r={0.025} c="#D96A4E" />
          <Cy p={[-0.07, 0.065, 0.066]} r={0.045} h={0.006} c="#8A3A2E" rot={[PI / 2, 0, 0]} />
          {Array.from({ length: 7 }, (_, i) => <Sph key={i} p={[-0.07 + Math.cos(i) * (i ? 0.026 : 0), 0.065 + Math.sin(i) * (i ? 0.026 : 0), 0.07]} r={0.005} c="#5E2A22" />)}
          <B p={[0.07, 0.09, 0.066]} s={[0.11, 0.035, 0.004]} c="#F4E6C8" e={INK} />
          <B p={[0.06, 0.09, 0.069]} s={[0.003, 0.03, 0.002]} c="#E0403A" e={false} />
          {[0.04, 0.1].map((x) => <Cy key={x} p={[x, 0.04, 0.07]} r={0.013} h={0.014} c="#F4F0E6" rot={[PI / 2, 0, 0]} />)}
          <Cy p={[0.12, 0.25, -0.02]} r={0.003} h={0.3} c="#C9CCD6" rot={[0, 0, -1.15]} e={false} seg={6} />
          {dawn && <Glow p={[0.12, 0.115, 0.066]} s={[0.008, 0.008]} c="#FF5A4A" />}
        </group>
      </group>
      <group position={[1.2, 0.92, 0.5]}>
        <Cy p={[0, 0.05, 0]} r={0.034} h={0.1} c="#5B8FD9" />
        {[["#E86A6A", 0.2, 0.1], ["#2B2A3A", -0.15, 0.2], ["#F2C84B", 0.05, -0.2], ["#6FBF5A", -0.25, -0.1]].map(([c, a, b], i) => <Cy key={i} p={[(a as number) * 0.06, 0.12, (b as number) * 0.06]} r={0.005} h={0.15} c={c as string} rot={[b as number, 0, a as number]} e={false} seg={6} />)}
      </group>
      <B p={[0.98, 0.926, 0.5]} s={[0.1, 0.012, 0.14]} c="#F7E37A" rot={[0, 0.2, 0]} />
      <Cy p={[0.98, 0.936, 0.5]} r={0.004} h={0.14} c="#F2C84B" rot={[PI / 2, 0, 0.9]} e={false} seg={6} />

      {/* ============ UPPER CABINETS (4 doors + glass front), stuff on top ============ */}
      {([[-2.4, -1.5, 2], [0.0, 1.3, 3]] as [number, number, number][]).map(([x0, x1, n], k) => {
        const w = x1 - x0, cx = (x0 + x1) / 2, dw = w / n;
        return (
          <group key={k}>
            <B p={[cx, 1.9, 0.165]} s={[w, 0.7, 0.33]} c="#9BB0AC" e={false} />
            {Array.from({ length: n }, (_, i) => {
              const dx = x0 + dw * (i + 0.5);
              const glass = k === 1 && i === 0;
              return glass ? (
                <group key={i}>
                  <B p={[dx, 1.9, 0.331]} s={[dw - 0.02, 0.68, 0.004]} c="#6E807E" e={false} flat />
                  <B p={[dx, 1.9, 0.2]} s={[dw - 0.06, 0.012, 0.26]} c="#B8C8C4" e={false} />
                  {Array.from({ length: 7 }, (_, j) => <Cy key={j} p={[dx, 1.6 + j * 0.011, 0.2]} r={0.11} h={0.008} c={j % 2 ? "#F4F0E6" : "#E8E2D6"} e={INK} />)}
                  {[0, 1, 2].map((j) => <Bowl key={j} p={[dx - 0.08, 1.91 + j * 0.03, 0.2]} r={0.06} c="#F4F0E6" />)}
                  {[0.06, 0.12].map((x) => <Cy key={x} p={[dx + x, 1.96, 0.2]} r={0.025} h={0.1} c="#CFE0E6" e={INK} />)}
                  {[[0, 0.335, 0.02, 0.68], [0, 0.335, 0.02, 0.68]].map((_, j) => <B key={j} p={[dx + (j ? 1 : -1) * (dw / 2 - 0.025), 1.9, 0.345]} s={[0.04, 0.68, 0.02]} c="#9BB0AC" />)}
                  <B p={[dx, 2.215, 0.345]} s={[dw - 0.02, 0.05, 0.02]} c="#9BB0AC" />
                  <B p={[dx, 1.585, 0.345]} s={[dw - 0.02, 0.05, 0.02]} c="#9BB0AC" />
                  <Glow p={[dx, 1.9, 0.348]} s={[dw - 0.07, 0.58]} c="#DCE8EE" o={0.22} />
                  <Glow p={[dx - 0.05, 1.95, 0.349]} s={[0.03, 0.5]} rot={[0, 0, 0.5]} o={0.3} add />
                  <B p={[dx + dw / 2 - 0.05, 1.64, 0.36]} s={[0.014, 0.1, 0.016]} c="#D8D0C4" e={false} />
                </group>
              ) : (
                <group key={i}>
                  <B p={[dx, 1.9, 0.341]} s={[dw - 0.012, 0.68, 0.02]} c="#9BB0AC" />
                  <B p={[dx, 1.9, 0.352]} s={[dw - 0.08, 0.58, 0.004]} c="#93A8A4" e="#6A7E7A" />
                  <B p={[i % 2 ? dx - dw / 2 + 0.05 : dx + dw / 2 - 0.05, 1.64, 0.36]} s={[0.014, 0.1, 0.016]} c="#D8D0C4" e={false} />
                </group>
              );
            })}
            <B p={[cx, 2.255, 0.17]} s={[w + 0.03, 0.02, 0.35]} c="#A9BCB8" e={INK} />
            <B p={[cx, 1.545, 0.17]} s={[w, 0.02, 0.33]} c="#7E928E" e={false} flat />
          </group>
        );
      })}
      {/* above-fridge cabinet */}
      <B p={[1.95, 2.22, 0.2]} s={[0.72, 0.46, 0.4]} c="#9BB0AC" e={false} />
      {[1.775, 2.125].map((x, i) => <group key={x}><B p={[x, 2.22, 0.405]} s={[0.34, 0.44, 0.02]} c="#9BB0AC" /><Sph p={[x + (i ? -0.13 : 0.13), 2.06, 0.42]} r={0.012} c="#D8D0C4" /></group>)}
      {/* baskets + trailing pothos on top */}
      <Cy p={[-2.17, 2.33, 0.17]} r={0.11} r2={0.12} h={0.15} c="#C9A36B" />
      <Pl p={[-2.17, 2.33, 0.291]} s={[0.2, 0.14]} map={tex("wicker", 64, 64, P.wicker)} />
      <B p={[-1.82, 2.325, 0.17]} s={[0.24, 0.13, 0.2]} c="#B48A56" map={tex("wicker", 64, 64, P.wicker)} />
      <B p={[1.0, 2.32, 0.17]} s={[0.26, 0.12, 0.22]} c="#B48A56" map={tex("wicker", 64, 64, P.wicker)} />
      <B p={[1.0, 2.39, 0.17]} s={[0.2, 0.02, 0.16]} c="#E8A0A0" e={false} />
      <group position={[0.3, 2.265, 0.2]}>
        <Lathe pts={[[0, 0], [0.06, 0], [0.075, 0.11], [0.08, 0.12], [0, 0.12]]} c="#E8E4DC" hull={0.04} />
        {Array.from({ length: 9 }, (_, i) => <Sph key={i} p={[Math.cos(i * 0.7) * 0.07, 0.15 + (i % 3) * 0.03, Math.sin(i * 0.7) * 0.05]} r={0.03} s={[1, 0.5, 0.75]} rot={[0, i, 0.3]} c={i % 2 ? "#4E8A4E" : "#6FAF5A"} hull={0.1} />)}
      </group>
      {vines.map((v, vi) => {
        const pts: V3[] = v.map(([a, b, , k]) => [0.22 + vi * 0.09 + Math.sin(k * 0.8 + vi) * 0.05 + (a - 0.5) * 0.02, 2.33 - k * 0.055 - vi * 0.02, 0.36 + b * 0.02 + (k ? 0.02 : 0)]);
        return (
          <group key={vi}>
            <Tube pts={pts} r={0.003} c="#4E7A3E" seg={24} />
            {pts.slice(1).map((q, k) => <Sph key={k} p={[q[0] + (k % 2 ? 0.018 : -0.018), q[1], q[2] + 0.01]} r={0.022 - k * 0.0012} s={[1, 0.75, 0.4]} rot={[0, 0, k % 2 ? 0.6 : -0.6]} c={k % 3 ? "#5E9E4E" : "#7BBF6A"} hull={0.1} />)}
          </group>
        );
      })}

      {/* ============ FRIDGE (magnets, drawings, note) + bin ============ */}
      <group>
        <B p={[1.95, 0.93, 0.345]} s={[0.7, 1.86, 0.65]} c="#EDEBE6" e={INK} />
        <B p={[1.95, 1.48, 0.68]} s={[0.68, 0.7, 0.025]} c="#F1EFEA" />
        <B p={[1.95, 0.575, 0.68]} s={[0.68, 1.07, 0.025]} c="#F1EFEA" />
        <B p={[1.95, 0.03, 0.66]} s={[0.66, 0.05, 0.02]} c="#3A3640" e={false} />
        {[1.42, 0.85].map((y, i) => (
          <group key={y}>
            <Cy p={[1.675, y, 0.72]} r={0.011} h={i ? 0.42 : 0.3} c="#B9BCC6" />
            {[-1, 1].map((sd) => <B key={sd} p={[1.675, y + sd * (i ? 0.2 : 0.14), 0.704]} s={[0.018, 0.018, 0.035]} c="#B9BCC6" e={false} />)}
          </group>
        ))}
        <Glow p={[2.22, 1.0, 0.6935]} s={[0.025, 1.6]} o={0.1} add />
        {/* kid drawings */}
        <Pl p={[1.8, 1.42, 0.694]} s={[0.21, 0.16]} rot={[0, 0, 0.05]} map={tex("family", 256, 200, P.family)} />
        <Pl p={[2.13, 1.43, 0.694]} s={[0.16, 0.19]} rot={[0, 0, -0.07]} map={tex("catdraw", 256, 256, P.catdraw)} />
        <Pl p={[1.81, 0.9, 0.694]} s={[0.15, 0.2]} rot={[0, 0, -0.04]} map={tex("rocket", 256, 256, P.rocket)} />
        <Pl p={[2.13, 0.95, 0.694]} s={[0.19, 0.15]} rot={[0, 0, 0.07]} map={tex("rainbow", 256, 200, P.rainbow)} />
        {/* 8 magnets: apple, banana, lemon, strawberry, A, B, cat, star */}
        <Sph p={[1.8, 1.505, 0.7]} r={0.016} s={[1, 1, 0.5]} c="#D9483E" hull={0.1} />
        <Cy p={[2.11, 1.53, 0.702]} r={0.005} h={0.05} c="#F2D45C" rot={[0, 0, 1.2]} e={INK} seg={8} />
        <Sph p={[1.81, 1.01, 0.7]} r={0.016} s={[1.2, 0.85, 0.5]} c="#F2D45C" hull={0.1} />
        <Sph p={[2.13, 1.03, 0.7]} r={0.015} s={[0.9, 1.1, 0.5]} c="#E0407A" hull={0.1} />
        <B p={[1.76, 1.19, 0.702]} s={[0.035, 0.04, 0.01]} c="#5BA6E0" />
        <B p={[2.17, 1.22, 0.702]} s={[0.035, 0.04, 0.01]} c="#6FBF5A" />
        <Flat p={[2.18, 0.76, 0.695]} shape={catShape} s={0.02} c="#E09A4E" />
        <Flat p={[1.75, 0.66, 0.695]} shape={starShape} s={0.02} c="#9C7AD0" />
        {noteOn && <>
          <Pl p={[1.97, 1.26, 0.695]} s={[0.15, 0.115]} rot={[0, 0, 0.04]} map={tex("note", 256, 200, P.note)} />
          <Flat p={[1.97, 1.305, 0.697]} shape={starShape} s={0.019} c="#F2C84B" />
        </>}
        {/* side of the fridge facing the counter: school calendar + take-away menu */}
        <group position={[1.6, 0, 0]} rotation={[0, -PI / 2, 0]}>
          <Pl p={[0.22, 1.42, 0.003]} s={[0.17, 0.24]} map={tex("school", 160, 220, P.school)} />
          <Pl p={[0.45, 1.25, 0.003]} s={[0.15, 0.22]} rot={[0, 0, 0.05]} map={tex("menu", 160, 240, P.menu)} />
          <Sph p={[0.22, 1.53, 0.006]} r={0.01} s={[1, 1, 0.5]} c="#E86A6A" />
          <Sph p={[0.45, 1.355, 0.006]} r={0.01} s={[1, 1, 0.5]} c="#5BA6E0" />
        </group>
        <Shade p={[1.95, 0.002, 0.75]} s={[0.75, 0.15]} k={0.35} rot={[-PI / 2, 0, 0]} />
      </group>
      <group position={[1.45, 0, 0.3]}>
        <Cy p={[0, 0.2, 0]} r={0.125} r2={0.13} h={0.4} c="#B9BCC6" />
        <Lathe p={[0, 0.4, 0]} pts={[[0, 0], [0.135, 0], [0.135, 0.015], [0.1, 0.04], [0, 0.045]]} c="#C9CCD6" />
        <B p={[0, 0.025, 0.14]} s={[0.08, 0.015, 0.06]} c="#3A3640" e={false} />
        <B p={[0, 0.02, 0.0]} s={[0.26, 0.04, 0.26]} c="#3A3640" e={false} />
      </group>

      {/* ============ LEFT WALL: school photos, cookbook shelf, radiator, apron, lemon print, broom ============ */}
      <group position={[-2.5, 0, 0]} rotation={[0, PI / 2, 0]}>
        {[[-0.95, 1.72, "photo1", 0.13, 0.16, "#F4F0E6"], [-1.22, 1.6, "photo2", 0.11, 0.14, "#8E6A4E"]].map(([a, y, k, w, h, fc]) => (
          <group key={k as string} position={[a as number, y as number, 0.012]}>
            <B s={[(w as number) + 0.03, (h as number) + 0.03, 0.02]} c={fc as string} />
            <Pl p={[0, 0, 0.011]} s={[w as number, h as number]} map={tex(k as string, 64, 80, P[k as string])} />
          </group>
        ))}
        <group position={[-2.2, 1.5, 0.11]}>
          <B s={[0.8, 0.025, 0.2]} c="#B48A66" e={INKB} />
          {[-0.33, 0.33].map((x) => <B key={x} p={[x, -0.06, -0.06]} s={[0.02, 0.1, 0.06]} c="#9E7656" e={false} />)}
          {books.map(([a, b, c], i) => { const h = 0.17 + a * 0.08, w = 0.035 + b * 0.025; return <B key={i} p={[-0.34 + i * 0.065, 0.012 + h / 2, 0]} s={[w, h, 0.15]} c={BOOKC[i]} rot={[0, 0, i === 7 ? -0.3 : (c - 0.5) * 0.06]} e={INK} />; })}
          <Cy p={[0.27, 0.075, 0]} r={0.04} h={0.13} c="#CFE0E6" />
          <Cy p={[0.27, 0.06, 0]} r={0.035} h={0.08} c="#E8C38A" e={false} />
          <Cy p={[0.27, 0.145, 0]} r={0.042} h={0.02} c="#B48A66" e={false} />
        </group>
        <group position={[-2.4, 0.12, 0.05]}>
          {Array.from({ length: 10 }, (_, i) => <RB key={i} p={[-0.36 + i * 0.08, 0.29, 0]} s={[0.065, 0.56, 0.06]} r={0.02} c="#E8E4DC" />)}
          <B p={[0, 0.04, 0]} s={[0.82, 0.03, 0.05]} c="#D2CCC2" e={false} />
          <Cy p={[0.43, 0.1, 0]} r={0.016} h={0.03} c="#C9CCD6" rot={[PI / 2, 0, 0]} e={false} />
        </group>
        <Shade p={[-2.4, 0.95, 0.002]} s={[0.9, 0.3]} k={0.12} rot={[0, 0, PI]} />
        <group position={[-1.6, 1.42, 0.02]}>
          <Cy r={0.008} h={0.03} c="#B9BCC6" rot={[PI / 2, 0, 0]} e={false} />
          <RB p={[0, -0.25, 0.012]} s={[0.26, 0.42, 0.015]} r={0.01} c="#E8A0A0" />
          <B p={[0, -0.32, 0.022]} s={[0.16, 0.1, 0.004]} c="#F4E3E3" e={INK} />
          <Tube pts={[[-0.08, -0.06, 0.02], [0, 0.0, 0.02], [0.08, -0.06, 0.02]]} r={0.004} c="#E8A0A0" seg={10} />
        </group>
        <group position={[-3.25, 1.55, 0.015]}>
          <B s={[0.26, 0.32, 0.02]} c="#2B2A3A" />
          <Pl p={[0, 0, 0.011]} s={[0.22, 0.28]} map={tex("recipe", 96, 128, P.recipe)} />
        </group>
        <group position={[-4.28, 0, 0.2]}>
          <group position={[0, 0, 0]} rotation={[-0.12, 0, 0.12]}>
            <Cy p={[0, 0.72, 0]} r={0.012} h={1.3} c="#5BA6E0" e={INK} seg={8} />
            <B p={[0, 0.07, 0]} s={[0.28, 0.1, 0.07]} c="#E15B4E" />
            <B p={[0, 0.0, 0]} s={[0.26, 0.06, 0.05]} c="#C9A36B" e={false} />
          </group>
          <group position={[0.22, 0, 0.05]} rotation={[-0.5, 0.2, 0]}>
            <B p={[0, 0.12, 0]} s={[0.24, 0.2, 0.01]} c="#5BA6E0" />
            <Cy p={[0, 0.34, 0]} r={0.01} h={0.25} c="#5BA6E0" e={false} seg={6} />
          </group>
        </group>
      </group>

      {/* ============ RIGHT WALL: calendar, clipboard list, switch, key rack, clock over the door, door + hallway ============ */}
      <group position={[2.5, 0, 0]} rotation={[0, -PI / 2, 0]}>
        <Pl p={[2.35, 1.52, 0.004]} s={[0.22, 0.3]} map={tex("calendar", 160, 220, P.calendar)} />
        <Sph p={[2.35, 1.68, 0.008]} r={0.006} c="#B9BCC6" />
        <group position={[3.05, 1.42, 0.012]}>
          <B s={[0.17, 0.24, 0.012]} c="#B48A66" e={INKB} />
          <Pl p={[0, -0.015, 0.0065]} s={[0.15, 0.2]} map={tex("list", 128, 220, P.list)} />
          <B p={[0, 0.11, 0.012]} s={[0.07, 0.025, 0.012]} c="#C9CCD6" />
          <Cy p={[0.06, 0.0, 0.012]} r={0.004} h={0.17} c="#E86A6A" rot={[0, 0, 0.3]} e={false} seg={6} />
        </group>
        <B p={[3.22, 1.1, 0.008]} s={[0.08, 0.12, 0.012]} c="#E8E4DC" />
        <B p={[3.22, 1.1, 0.016]} s={[0.025, 0.045, 0.008]} c="#D2CCC2" e={false} />
        <group position={[2.72, 1.22, 0.012]}>
          <B s={[0.24, 0.07, 0.018]} c="#8E6A4E" e={INKB} />
          {[-0.07, 0, 0.07].map((x, i) => <group key={x}><Cy p={[x, -0.03, 0.02]} r={0.004} h={0.03} c="#C9A24A" rot={[PI / 2, 0, 0]} e={false} /><B p={[x, -0.075, 0.024]} s={[0.018, 0.05, 0.004]} c={["#C9A24A", "#B9BCC6", "#C9A24A"][i]} e={false} /><Cy p={[x, -0.045, 0.024]} r={0.012} h={0.004} c={["#E86A6A", "#5BA6E0", "#F2C84B"][i]} rot={[PI / 2, 0, 0]} e={false} /></group>)}
        </group>
        {/* bare stretch between the fridge and the calendar: tea shelf + lemon print + light switch */}
        <group position={[1.25, 1.78, 0]}>
          <B p={[0, 0, 0.08]} s={[0.62, 0.025, 0.16]} c="#B48A66" e={INKB} />
          {[-0.24, 0.24].map((x) => <B key={x} p={[x, -0.05, 0.05]} s={[0.02, 0.08, 0.1]} c="#9E7656" e={false} />)}
          {(["#C9605A", "#7FA39A", "#D9B25A"] as string[]).map((c, i) => (
            <group key={c} position={[-0.22 + i * 0.085, 0.0125, 0.08]}>
              <Cy p={[0, 0.05, 0]} r={0.032} h={0.1} c={c} />
              <Cy p={[0, 0.105, 0]} r={0.034} h={0.014} c={mulHex(c, 0.8)} e={false} />
              <B p={[0, 0.05, 0.033]} s={[0.04, 0.03, 0.002]} c="#F4F0E6" e={false} flat />
            </group>
          ))}
          <group position={[0.07, 0.0125, 0.07]} rotation={[0, 0, 0.06]}>
            <B p={[0, 0.07, 0]} s={[0.1, 0.13, 0.015]} c="#2B2A3A" />
            <Pl p={[0, 0.07, 0.0085]} s={[0.08, 0.1]} map={tex("photo1", 64, 80, P.photo1)} />
          </group>
          <group position={[0.2, 0.0125, 0.08]}>
            <Lathe pts={[[0, 0], [0.03, 0], [0.036, 0.06], [0, 0.06]]} c="#E8E4DC" hull={0.05} />
            {Array.from({ length: 5 }, (_, i) => <Sph key={i} p={[Math.cos(i * 1.3) * 0.03, 0.07 - (i % 2) * 0.03 - i * 0.012, 0.02 + Math.sin(i * 1.3) * 0.02]} r={0.018} s={[1, 0.6, 0.5]} c={i % 2 ? "#5E9E4E" : "#7BBF6A"} hull={0.1} />)}
          </group>
        </group>
        <group position={[1.15, 1.3, 0.012]}>
          <B s={[0.3, 0.24, 0.02]} c="#C9A26B" e={INKB} />
          <Pl p={[0, 0, 0.011]} s={[0.26, 0.2]} map={tex("lemons", 128, 100, P.lemons)} />
        </group>
        <B p={[0.85, 1.1, 0.008]} s={[0.08, 0.12, 0.012]} c="#E8E4DC" />
        <B p={[0.85, 1.1, 0.016]} s={[0.025, 0.045, 0.008]} c="#D2CCC2" e={false} />
        <Shade p={[1.25, 1.66, 0.003]} s={[0.66, 0.14]} k={0.22} />
        {/* wall clock over the door */}
        <group position={[3.85, 2.33, 0.02]}>
          <Cy r={0.135} h={0.03} c="#2B2A3A" rot={[PI / 2, 0, 0]} />
          <Cy p={[0, 0, 0.016]} r={0.118} h={0.004} c="#F4F0E6" rot={[PI / 2, 0, 0]} e={false} raw={dawn ? false : true} />
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return <B key={i} p={[Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0.02]} s={[0.006, i % 3 ? 0.012 : 0.022, 0.002]} rot={[0, 0, -a]} c="#2B2A3A" e={false} flat />; })}
          <group rotation={[0, 0, -hourA]} position={[0, 0, 0.024]}><B p={[0, 0.03, 0]} s={[0.012, 0.065, 0.003]} c="#1C1838" e={false} flat /></group>
          <group rotation={[0, 0, -minA]} position={[0, 0, 0.027]}><B p={[0, 0.045, 0]} s={[0.008, 0.095, 0.003]} c="#1C1838" e={false} flat /></group>
          <group rotation={[0, 0, -secA]} position={[0, 0, 0.03]}><B p={[0, 0.035, 0]} s={[0.003, 0.1, 0.002]} c="#E0403A" e={false} flat /></group>
          <Cy p={[0, 0, 0.032]} r={0.008} h={0.006} c="#E0403A" rot={[PI / 2, 0, 0]} e={false} />
        </group>
        {/* door trim */}
        <B p={[3.36, 1.04, 0.015]} s={[0.07, 2.08, 0.03]} c={W.trim} raw />
        <B p={[4.34, 1.04, 0.015]} s={[0.07, 2.08, 0.03]} c={W.trim} raw />
        <B p={[3.85, 2.1, 0.015]} s={[1.05, 0.08, 0.03]} c={W.trim} raw />
        <B p={[3.4, 1.03, -0.06]} s={[0.012, 2.06, 0.12]} c={mulHex(W.trim, 0.85)} raw e={false} />
        <B p={[4.3, 1.03, -0.06]} s={[0.012, 2.06, 0.12]} c={mulHex(W.trim, 0.85)} raw e={false} />
        <B p={[3.85, 2.055, -0.06]} s={[0.9, 0.012, 0.12]} c={mulHex(W.trim, 0.8)} raw e={false} />
      </group>
      {/* door, open 70 deg into the hallway */}
      <group position={[2.55, 0, 3.4]} rotation={[0, (70 * PI) / 180, 0]}>
        <B p={[0, 1.015, 0.45]} s={[0.04, 2.03, 0.88]} c="#D8CBB8" />
        {[[0.24, 0.55], [0.24, 1.45], [0.66, 0.55], [0.66, 1.45]].map(([z, y], i) => <B key={i} p={[-0.022, y, z]} s={[0.006, 0.7, 0.3]} c="#CDBFAB" e="#8E806E" />)}
        <Sph p={[-0.04, 1.0, 0.8]} r={0.028} c="#C9A24A" hull={0.1} />
        <B p={[-0.024, 1.0, 0.8]} s={[0.008, 0.14, 0.04]} c="#C9A24A" e={false} />
        {[0.3, 1.7].map((y) => <B key={y} p={[0, y, 0.004]} s={[0.05, 0.09, 0.012]} c="#B9A88E" e={false} />)}
      </group>
      {/* hallway stub */}
      <group>
        <Pl p={[3.4, 0.001, 3.9]} s={[1.8, 2.4]} rot={[-PI / 2, 0, 0]} c={W.hallDk} raw />
        <Pl p={[4.3, 1.3, 3.9]} s={[2.4, 2.6]} rot={[0, -PI / 2, 0]} c={W.hall} raw />
        <Pl p={[3.4, 1.3, 2.75]} s={[1.8, 2.6]} c={W.hallDk} raw />
        <Pl p={[3.4, 2.6, 3.9]} s={[1.8, 2.4]} rot={[PI / 2, 0, 0]} c={W.hallDk} raw />
        <B p={[4.28, 0.045, 3.9]} s={[0.02, 0.09, 2.4]} c={mulHex(W.hall, 1.3)} raw e={false} />
        <B p={[4.26, 1.72, 3.75]} s={[0.04, 0.05, 0.5]} c="#4A3E3A" raw e={false} />
        <RB p={[4.22, 1.25, 3.62]} s={[0.1, 0.85, 0.34]} r={0.05} c={dawn ? "#262238" : "#3E3654"} raw />
        <RB p={[4.2, 1.6, 3.62]} s={[0.12, 0.2, 0.42]} r={0.06} c={dawn ? "#262238" : "#3E3654"} raw />
        <RB p={[4.22, 1.15, 3.95]} s={[0.08, 0.6, 0.2]} r={0.04} c={dawn ? "#2E2A44" : "#4A4262"} raw />
        <Pl p={[3.0, 0.002, 3.85]} s={[0.9, 0.9]} rot={[-PI / 2, 0, 0]} c={dawn ? "#4A3E5A" : "#6A5A70"} raw />
        <Pool p={[2.9, 0.004, 3.85]} s={[1.2, 1.0]} color={(dawn ? [150, 140, 200] : [255, 226, 180]) as [number, number, number]} k={dawn ? 0.18 : 0.25} />
      </group>
      <Shade p={[2.495, 1.04, 3.85]} s={[1.3, 2.3]} k={0.15} rot={[0, -PI / 2, 0]} kind="rad" />

      {/* ============ DINING TABLE + CHAIRS ============ */}
      <B p={[0, 0.74, 2.6]} s={[1.4, 0.04, 0.8]} c="#A9805E" e={INKB} />
      <B p={[0, 0.685, 2.6]} s={[1.26, 0.07, 0.66]} c="#93694A" e={INKB} />
      {[[-0.62, 2.27], [0.62, 2.27], [-0.62, 2.93], [0.62, 2.93]].map(([x, z], i) => (
        <Lathe key={i} p={[x, 0, z]} pts={[[0, 0], [0.022, 0], [0.024, 0.05], [0.032, 0.07], [0.032, 0.09], [0.02, 0.13], [0.025, 0.3], [0.036, 0.36], [0.022, 0.41], [0.03, 0.5], [0.034, 0.58], [0.034, 0.66], [0, 0.66]]} c="#93694A" e={INKB} hull={0.08} seg={16} />
      ))}
      <Shade p={[0, 0.003, 2.6]} s={[1.8, 1.2]} k={0.32} rot={[-PI / 2, 0, 0]} kind="rad" />
      {Array.from({ length: 7 }, (_, i) => <B key={i} p={[0, 0.7605, 2.24 + i * 0.087]} s={[1.38, 0.001, 0.002]} c="#9A7254" e={false} flat />)}
      <Chair p={[0.25, 0, 1.9]} ry={0.06} c="#8E6A4E" back="spindle" />
      <Chair p={[-0.38, 0, 1.92]} ry={-0.05} c="#9ED1C0" back="paint" booster />
      <Chair p={[1.06, 0, 2.72]} ry={-PI / 2} c="#8E6A4E" back="ladder" cushion />
      <Chair p={[-0.3, 0, 3.36]} ry={PI + 0.25} c="#A07858" back="ladder" />
      {/* placemats */}
      <B p={[0.25, 0.7615, 2.38]} s={[0.4, 0.003, 0.28]} c="#D98C6A" e={false} flat />
      <B p={[-0.38, 0.7615, 2.38]} s={[0.4, 0.003, 0.28]} c="#7FB7A8" e={false} flat />
      <B p={[0.52, 0.7615, 2.74]} s={[0.29, 0.003, 0.4]} c="#E6B85C" e={false} flat />
      {/* salt + pepper, napkins */}
      <Lathe p={[0.04, 0.762, 2.62]} pts={[[0, 0], [0.018, 0], [0.02, 0.06], [0.012, 0.075], [0, 0.078]]} c="#F4F0E6" hull={0.08} seg={14} />
      <Lathe p={[0.09, 0.762, 2.63]} pts={[[0, 0], [0.018, 0], [0.02, 0.06], [0.012, 0.075], [0, 0.078]]} c="#3A3640" hull={0.08} seg={14} />
      <B p={[-0.12, 0.775, 2.6]} s={[0.12, 0.025, 0.12]} c="#F2D45C" rot={[0, 0.3, 0]} />
      {/* fruit bowl: 3 bananas, 2 apples, 1 orange */}
      <group position={[-0.05, 0.762, 2.78]}>
        <Lathe pts={[[0, 0], [0.06, 0], [0.13, 0.05], [0.15, 0.085], [0.14, 0.088], [0.12, 0.055], [0.05, 0.012], [0, 0.012]]} c="#B48A66" hull={0.04} dbl />
        <Sph p={[-0.04, 0.07, 0.02]} r={0.04} c="#D9483E" hull={0.06} />
        <Sph p={[0.035, 0.075, -0.03]} r={0.038} c="#C83A34" hull={0.06} />
        <Cy p={[-0.04, 0.115, 0.02]} r={0.003} h={0.02} c="#5A3A2A" e={false} seg={5} />
        <Sph p={[0.04, 0.07, 0.045]} r={0.042} c="#F29A3A" hull={0.06} />
        {[0, 1, 2].map((i) => <Tube key={i} pts={[[-0.1, 0.13 - i * 0.012, -0.01 + i * 0.02], [-0.02, 0.1 - i * 0.01, 0.0 + i * 0.025], [0.07, 0.11 - i * 0.008, -0.02 + i * 0.02], [0.12, 0.15 - i * 0.01, -0.03 + i * 0.02]]} r={0.017} c="#F2D45C" seg={16} />)}
        <Sph p={[-0.1, 0.13, -0.01]} r={0.008} c="#5A4A2A" />
        <Sph p={[0.12, 0.15, -0.03]} r={0.008} c="#5A4A2A" />
      </group>
      {/* stacked mail with a red stamp + rubber band at the table end */}
      <group position={[-0.53, 0.762, 2.84]}>
        {[0, 1, 2, 3, 4].map((i) => <B key={i} p={[0, 0.003 + i * 0.006, 0]} s={[0.22, 0.005, 0.12]} rot={[0, (i - 2) * 0.09, 0]} c={i === 2 ? "#E8E2D2" : "#F0EBDD"} e={INK} />)}
        <Pl p={[0, 0.0335, 0]} s={[0.22, 0.12]} rot={[-PI / 2, 0, 0.16]} map={tex("stamp", 128, 72, P.stamp)} />
        <B p={[0.03, 0.017, 0]} s={[0.01, 0.034, 0.125]} c="#C9605A" e={false} />
      </group>
      {/* Dad's place: cold toast (one bitten), butter knife, blue mug (no steam), crumbs */}
      {dadPlate && <>
        <Plate p={[0.22, 0.763, 2.38]} />
        <Toast p={[0.19, 0.78, 2.37]} ry={0.3} />
        <Toast p={[0.26, 0.792, 2.41]} ry={-0.5} bite />
        <group position={[0.25, 0.79, 2.3]} rotation={[0, 0.5, 0]}>
          <B p={[0.04, 0, 0]} s={[0.09, 0.003, 0.016]} c="#C9CCD6" e={INK} />
          <B p={[-0.04, 0.002, 0]} s={[0.08, 0.008, 0.014]} c="#F4F0E6" e={INK} />
        </group>
        <Mug p={[0.42, 0.762, 2.3]} c="#5B8FD9" ry={-0.6} coffee />
        {crumbs.map(([a, b, c], i) => <Sph key={i} p={[0.22 + (a - 0.5) * 0.36, 0.765, 2.38 + (b - 0.5) * 0.28]} r={0.004 + c * 0.004} s={[1, 0.5, 1]} c="#C9A46A" />)}
      </>}
      {/* your place (flashback s37): hot golden toast, butter pat, 3 steam curls */}
      {o.yourPlate && <>
        <Plate p={[0.52, 0.763, 2.74]} rim="#E6B85C" />
        <Toast p={[0.5, 0.78, 2.72]} ry={1.7} crumb="#E8B060" crust="#A8703A" />
        <Toast p={[0.55, 0.792, 2.77]} ry={1.3} crumb="#E8B060" crust="#A8703A" />
        <B p={[0.55, 0.81, 2.77]} s={[0.03, 0.012, 0.025]} c="#F7E08A" e={INK} />
        <Curls p={[0.52, 0.81, 2.74]} t={t} />
      </>}
      {/* sister's place: juice box + bent straw on the colouring page, crayons, cereal bowl + spilled bits */}
      {sister && <>
        <Pl p={[-0.3, 0.7635, 2.47]} s={[0.21, 0.28]} rot={[-PI / 2, 0, 0.35]} map={tex("colour", 256, 340, P.colour)} />
        <group position={[-0.24, 0.764, 2.44]} rotation={[0, 0.3, 0]}>
          <B p={[0, 0.055, 0]} s={[0.065, 0.11, 0.042]} c="#F2A03A" />
          <Pl p={[0, 0.055, 0.0215]} s={[0.06, 0.1]} map={tex("juice", 64, 100, P.juice)} />
          <Tube pts={[[0.015, 0.1, 0], [0.015, 0.16, 0], [0.025, 0.175, 0], [0.05, 0.18, 0]]} r={0.0035} c="#F4F0E6" seg={12} />
        </group>
        {(["#E86A6A", "#5BA6E0", "#6FBF5A", "#F2D45C", "#9C7AD0"] as string[]).map((c, i) => <Crayon key={c} p={[-0.42 + i * 0.07 + (i % 2) * 0.02, 0.769, 2.5 + (i % 3) * 0.045]} ry={i * 1.3 + 0.4} c={c} />)}
        <Bowl p={[-0.5, 0.762, 2.32]} c="#F4F0E6" fill="#F7F3EA" />
        <B p={[-0.43, 0.81, 2.3]} s={[0.12, 0.006, 0.016]} c="#C9CCD6" rot={[0, 0.4, 0.35]} e={INK} />
        {bits.map(([a, b, c], i) => <Sph key={i} p={i < 6 ? [-0.5 + (a - 0.5) * 0.08, 0.805, 2.32 + (b - 0.5) * 0.08] : [-0.52 + (a - 0.5) * 0.3, 0.766, 2.42 + (b - 0.5) * 0.25]} r={0.008 + c * 0.003} s={[1, 0.6, 1]} c={i % 3 ? "#E8A040" : "#D98C3A"} />)}
      </>}
      {floorBits.map(([a, b], i) => <Sph key={i} p={[-0.6 + a * 0.6, 0.004, 1.5 + b * 0.5]} r={0.009} s={[1, 0.5, 1]} c="#E8A040" />)}

      {/* ============ FLOOR PROPS: cat bowls, stool ============ */}
      <group position={[-0.4, 0, 1.42]}>
        <Lathe pts={[[0, 0], [0.065, 0], [0.08, 0.045], [0.074, 0.05], [0.06, 0.014], [0, 0.014]]} c="#E15B4E" hull={0.05} />
        <Flat p={[0, 0.022, 0.078]} shape={fishShape} s={0.018} c="#F4F0E6" rot={[-0.25, 0, 0]} e={false} />
        {Array.from({ length: 8 }, (_, i) => <Sph key={i} p={[Math.cos(i * 0.8) * 0.035, 0.03, Math.sin(i * 0.8) * 0.035]} r={0.012} s={[1, 0.6, 1]} c="#8E5A3A" />)}
      </group>
      <group position={[-0.17, 0, 1.47]}>
        <Lathe pts={[[0, 0], [0.06, 0], [0.072, 0.04], [0.066, 0.044], [0.054, 0.012], [0, 0.012]]} c="#B9BCC6" hull={0.05} />
        <Cy p={[0, 0.03, 0]} r={0.06} h={0.003} c="#9FC4E0" e={false} />
      </group>
      <Shade p={[-0.29, 0.002, 1.45]} s={[0.4, 0.25]} k={0.25} rot={[-PI / 2, 0, 0]} kind="rad" />
      <group position={[-2.05, 0, 0.98]}>
        <Cy p={[0, 0.62, 0]} r={0.17} h={0.05} c="#C9A36B" e={INKB} />
        {[0, 1, 2].map((i) => { const a = i * PI * 2 / 3; return <Cy key={i} p={[Math.cos(a) * 0.11, 0.3, Math.sin(a) * 0.11]} r={0.016} h={0.62} c="#B48A56" rot={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} e={INKB} seg={8} />; })}
        <mesh position={[0, 0.22, 0]} rotation={[PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.008, 6, 24]} /><meshLambertMaterial color={tint("#B48A56")} /></mesh>
        <Shade p={[0, 0.003, 0]} s={[0.5, 0.5]} k={0.28} rot={[-PI / 2, 0, 0]} kind="rad" />
      </group>

      {/* cat toy mouse near the bowls */}
      <group position={[-0.72, 0, 1.68]} rotation={[0, 0.7, 0]}>
        <Sph p={[0, 0.022, 0]} r={0.03} s={[1.4, 0.75, 1]} c="#9E98A8" hull={0.08} />
        <Sph p={[0.035, 0.04, 0.012]} r={0.01} c="#E8A0A0" />
        <Sph p={[0.035, 0.04, -0.012]} r={0.01} c="#E8A0A0" />
        <Tube pts={[[-0.04, 0.01, 0], [-0.08, 0.004, 0.03], [-0.12, 0.004, 0.0]]} r={0.003} c="#E8A0A0" seg={10} />
      </group>
      {/* shopping tote slumped by the hallway door: baguette, leek, milk */}
      <group position={[2.12, 0, 2.95]} rotation={[0, -0.4, 0]}>
        <RB p={[0, 0.17, 0]} s={[0.34, 0.34, 0.14]} r={0.04} c="#D9C9A6" rot={[0, 0, 0.06]} />
        <B p={[0, 0.2, 0.072]} s={[0.16, 0.12, 0.003]} c="#7FA39A" e={false} flat />
        {[-0.09, 0.09].map((x) => <Tube key={x} pts={[[x - 0.03, 0.33, 0], [x, 0.43, 0], [x + 0.03, 0.33, 0]]} r={0.008} c="#C9B48E" seg={10} />)}
        <Cy p={[-0.07, 0.4, -0.01]} r={0.03} h={0.36} c="#D9A05A" rot={[0, 0, 0.35]} />
        <Cy p={[0.06, 0.38, 0.02]} r={0.022} h={0.22} c="#E8E4D0" rot={[0, 0, -0.25]} e={false} />
        <Cy p={[0.09, 0.5, 0.02]} r={0.026} r2={0.012} h={0.1} c="#6FAF5A" rot={[0, 0, -0.25]} e={false} />
        <B p={[0.1, 0.36, -0.02]} s={[0.07, 0.14, 0.07]} c="#F4F0E6" />
        <B p={[0.1, 0.36, 0.016]} s={[0.07, 0.04, 0.002]} c="#5B8FD9" e={false} flat />
        <Shade p={[0, 0.003, 0]} s={[0.5, 0.3]} k={0.28} rot={[-PI / 2, 0, 0]} kind="rad" />
      </group>
      {/* smoke alarm on the ceiling */}
      <Cy p={[1.0, 2.585, 1.4]} r={0.07} h={0.025} c="#EDEBE6" />
      <Glow p={[1.03, 2.571, 1.4]} s={[0.01, 0.01]} rot={[PI / 2, 0, 0]} c="#F0525A" />

      {/* ============ PENDANT LAMP over the table ============ */}
      <Cy p={[0, 2.585, 2.6]} r={0.06} h={0.03} c="#2E3A4A" />
      <Cy p={[0, 2.25, 2.6]} r={0.005} h={0.66} c="#2B2A3A" e={false} seg={6} />
      <Lathe p={[0, 1.74, 2.6]} pts={[[0.2, 0], [0.2, 0.01], [0.17, 0.08], [0.11, 0.15], [0.03, 0.18], [0.03, 0.2], [0, 0.2]]} c="#2E3A4A" hull={0.04} dbl />
      <mesh position={[0, 1.765, 2.6]}><sphereGeometry args={[0.045, 16, 12]} /><meshBasicMaterial color={pendant ? "#FFE2A8" : "#E8DCC8"} toneMapped={false} /></mesh>
      {pendant && <>
        <Glow p={[0, 1.742, 2.6]} s={[0.36, 0.36]} rot={[PI / 2, 0, 0]} c="#FFD08A" o={0.5} add map={tex("radial", 128, 128, P.radial)} />
        <mesh position={[0, 1.255, 2.6]}><coneGeometry args={[0.62, 0.98, 40, 1, true]} /><meshBasicMaterial color="#FFD08A" transparent opacity={0.07} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
        <Pool p={[0, 0.764, 2.6]} s={[1.5, 1.2]} color={[255, 208, 138]} k={0.7} />
        <Pool p={[0, 0.004, 2.6]} s={[2.8, 2.2]} color={[255, 208, 138]} k={0.35} />
        <Pool p={[0, 2.598, 2.6]} s={[0.9, 0.9]} color={[255, 208, 138]} k={0.18} rot={[PI / 2, 0, 0]} />
        <Pool p={[0.25, 0.95, 1.75]} s={[0.6, 0.5]} color={[255, 208, 138]} k={0.3} rot={[0, 0, 0]} />
      </>}

      {/* ============ WINDOW LIGHT (dawn cool / morning sun) ============ */}
      {dawn ? <>
        <LightDecal p={[-0.9, 0.926, 0.32]} size={[1.4, 0.66]} color={[159, 180, 218]} strength={0.35} kind="patch" rot={[-PI / 2, 0, 0]} />
        <Pool p={[-0.9, 1.6, 0.006]} s={[2.0, 1.6]} color={[159, 180, 218]} k={0.18} rot={[0, 0, 0]} />
        <Pool p={[-0.9, 0.003, 1.3]} s={[1.6, 1.0]} color={[159, 180, 218]} k={0.12} />
      </> : <>
        <LightDecal p={[-0.9, 0.926, 0.32]} size={[1.4, 0.66]} color={[255, 226, 180]} strength={0.45} kind="patch" rot={[-PI / 2, 0, 0]} />
        <Pool p={[-0.9, 1.6, 0.006]} s={[2.2, 1.8]} color={[255, 226, 180]} k={0.25} rot={[0, 0, 0]} />
        <Shaft a={[[-1.38, 1.98, 0.08], [-0.98, 1.98, 0.08]]} b={[[-1.15, 0.01, 1.75], [-0.55, 0.01, 1.75]]} o={0.18} />
        <Shaft a={[[-0.84, 1.98, 0.08], [-0.42, 1.98, 0.08]]} b={[[-0.4, 0.01, 1.8], [0.2, 0.01, 1.8]]} o={0.18} />
        <Pool p={[-0.5, 0.005, 1.75]} s={[1.6, 1.0]} color={[255, 226, 180]} k={0.55} />
        <Motes t={t} />
      </>}
    </TintCtx.Provider>
  );
};

/** sun shaft: a quad from the window (a = top edge) to the floor (b = bottom edge), additive with a soft fade */
const Shaft: React.FC<{ a: [V3, V3]; b: [V3, V3]; o: number }> = ({ a, b, o }) => {
  const g = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...a[0], ...a[1], ...b[0], ...b[1]], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geo.setIndex([0, 2, 1, 2, 3, 1]); return geo;
  }, [JSON.stringify(a), JSON.stringify(b)]);
  return <mesh geometry={g}><meshBasicMaterial map={tex("shaft", 64, 128, P.shaft)} color="#FFE2B4" transparent opacity={o} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>;
};
/** dust motes drifting in the sun shafts (morning) */
const Motes: React.FC<{ t: number }> = ({ t }) => {
  const r = rng(77); const m = Array.from({ length: 14 }, () => [r(), r(), r(), r()]);
  const tt = step(t, 15);
  return <>{m.map(([a, b, c, d], i) => {
    const y = 0.3 + ((b + tt * 0.03 * (0.5 + d)) % 1) * 1.5, s = 1 - (y - 0.3) / 1.5;
    return <mesh key={i} position={[-1.2 + a * 1.2 + s * 0.3 + Math.sin(tt * 0.8 + i) * 0.02, y, 0.2 + c * 1.4 * s + 0.2]}><sphereGeometry args={[0.005, 6, 5]} /><meshBasicMaterial color="#FFF4DC" transparent opacity={0.7} toneMapped={false} /></mesh>;
  })}</>;
};

/* ================================================================== presets (React.FC<{t}> for ShotDef.set) */
/** default = dawn 6:02 (s04 / s05) */
export const Kitchen: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} light="dawn" />;
export const KitchenDawn = Kitchen;
/** morning 7:52, sun shafts, pendant off, kettle steaming, toast popped (s07 / s08 / s19) */
export const KitchenMorning: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} light="morning" />;
/** s37 flashback: dawn 6:02 with YOUR hot toast plate steaming next to Dad's cold one */
export const KitchenFlashback: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} light="dawn" yourPlate />;
/** s42: 5:41, you made the toast: toaster heating then pops at 0.6 s, hood light warm, Dad not up yet (no plate/mug) */
export const KitchenToast: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} light="dawn" clock={[5, 41]} toast={{ popAt: 0.6 }} hood="warm" dadPlate={false} />;
/** s44: 5:44, the note gets pinned to the fridge at 0.4 s (mitten in the fg SVG) */
export const KitchenNote: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} light="dawn" clock={[5, 44]} note={0.4} toast="up" hood="warm" dadPlate={false} />;
/** build any other combination once at module level: const K = makeKitchen({ light: 'morning', note: true }) */
export const makeKitchen = (opts: KitchenOpts): React.FC<{ t: number }> => {
  const C: React.FC<{ t: number }> = ({ t }) => <KitchenSet t={t} {...opts} />;
  return C;
};

/* ================================================================== cameras (one per framing in plan.md) */
export const KITCHEN_CAMS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }> = {
  s04a: { pos: [0.7, 1.55, 5.6], look: [0.0, 1.0, 1.6], fov: 40 },          // WIDE from the front, slightly high (start)
  s04b: { pos: [0.65, 1.52, 5.35], look: [0.0, 1.0, 1.6], fov: 40 },        // slow creep (end)
  s05: { pos: [0.1, 1.9, 3.6], look: [0.0, 1.9, 1.8], fov: 26 },            // title plate: pushed in, pendant as a big bokeh disc
  s07: { pos: [0.9, 0.95, 4.4], look: [0.0, 1.0, 2.4], fov: 34 },           // MEDIUM across the table at the sister's eye level
  s08: { pos: [-0.8, 0.25, 3.6], look: [0.2, 0.45, 2.0], fov: 38 },         // LOW near the floor by the table legs
  s19a: { pos: [0.0, 1.2, 4.6], look: [0.6, 1.05, 2.6], fov: 36 },          // MEDIUM pan toward the hallway door (start)
  s19b: { pos: [0.5, 1.2, 4.6], look: [1.6, 1.05, 3.0], fov: 36 },          // (end)
  s37: { pos: [0.6, 2.0, 3.8], look: [0.0, 0.8, 2.4], fov: 34 },            // MEDIUM high over the table (flashback)
  s42: { pos: [1.7, 1.25, 1.9], look: [0.0, 1.0, 0.3], fov: 34 },           // MEDIUM from beside the fridge toward the counter/toaster
  s44: { pos: [1.95, 1.3, 1.2], look: [1.95, 1.25, 0.6], fov: 30 },         // INSERT on the fridge door (note at centre)
  s44wide: { pos: [1.9, 1.32, 1.6], look: [1.95, 1.22, 0.6], fov: 30 },     // looser alt: whole drawing cluster + magnets in frame
  wide: { pos: [0.4, 1.6, 5.8], look: [0.0, 1.05, 1.5], fov: 42 },          // generic establishing
  counter: { pos: [-0.3, 1.35, 2.2], look: [-0.6, 1.05, 0.2], fov: 36 },    // generic: sink + window + herbs
  table: { pos: [1.4, 1.35, 4.0], look: [0.1, 0.85, 2.5], fov: 34 },        // generic: table three-quarter
};

/** world anchors for the fg SVG (use ctx.project(P) to place heads / batteries) */
export const KITCHEN_SPOTS: Record<string, [number, number, number]> = {
  dadSeat: [0.25, 0.47, 1.9], dadHeadSlumped: [0.25, 1.0, 2.12], dadHeadUp: [0.25, 1.22, 1.98], dadPlate: [0.22, 0.78, 2.38], dadMug: [0.42, 0.82, 2.3],
  sisterSeat: [-0.38, 0.58, 1.92], sisterHead: [-0.38, 1.02, 1.97], juiceBox: [-0.24, 0.84, 2.44], floorTantrum: [0.0, 0.1, 2.45],   // projects to ~(690, 585) in the s08 cam (old [-0.15,0.08,3.2] fell off the bottom-right edge)

  yourChair: [1.06, 0.49, 2.72], yourPlace: [0.52, 0.8, 2.74], counterStand: [-0.1, 0.0, 0.95], toaster: [0.05, 1.11, 0.3], sink: [-0.9, 0.92, 0.31],
  fridgeNote: [1.97, 1.26, 0.7], fridgeFront: [1.95, 1.2, 0.7], pendantBulb: [0, 1.765, 2.6], wallClock: [2.48, 2.33, 3.85], microwaveClock: [1.245, 1.14, 0.365],
  hallDoor: [2.5, 1.0, 3.85], window: [-0.9, 1.6, 0.0], kettle: [0.33, 1.1, 0.17],
};
