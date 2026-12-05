import React from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { LightDecal } from "../../mikolab/sets";

/**
 * HALLWAY set (ORIGINAL film, "What if you could see everyone's battery?").
 * Front hallway of the family's terraced house. Narrow 1.9 w (x -0.95..0.95) x 2.6 h x 6.0 d (z 0..6).
 *  - back wall z=0 = FRONT DOOR (x -0.45..0.45, hinge on the +x side, opens inward toward +z) with fanlight;
 *    beyond it the PORCH + front garden + street plate (z < 0), visible when the door is open and from the porch cams.
 *  - left wall x=-0.95: umbrella stand, handprint art, coat rail z 0.6..2.2 (+ hat shelf), shoe rack under the coats,
 *    radiator z 2.3..2.95 (+ scooter), thermostat, chalkboard, calendar + little shelf, KITCHEN DOORWAY z 4.2..5.0 (+ clock).
 *  - right wall x=+0.95: fiddle-leaf fig, console z 1.4..2.3 (key bowl, lamp, mail...), round mirror, print, scratching post,
 *    STAIRCASE x 0.2..0.95 rising toward +z from z 3.0 to 5.6 (12 treads + landing at y 2.8), banister on x 0.24.
 *  - end wall z=6: living-room door (warm gap light in the evening).
 * Rules (MIKO_PLAYBOOK): unity ambient light (albedo = screen colour), 3-tone painted box faces, thin navy/brown Edges,
 * painted light only (LightDecal / Pool / Glow), AO strips at every junction, DENSE dressing (~600 drawn parts).
 * Variants: light 'evening' (warm pendant + console lamp, door closed, cool dusk through the frosted panel)
 *           light 'morning' (door open 75 deg to a bright porch, daylight rhombus + shaft + dust motes, pendant off by default).
 * Everything that moves is driven by `t` only (door swing, keys drop, clock seconds, LED sneakers, smoke-alarm LED,
 * toy mouse swing, dust motes). Clutter uses a seeded PRNG, never Math.random().
 */

type V3 = [number, number, number];
const PI = Math.PI;
const INK = "#1C1838";
const INKB = "#2a1620";

export type HallLight = "evening" | "morning";
export type HallwayOpts = {
  light?: HallLight;                                            // default 'evening'
  door?: number | { openAt: number; from?: number; to?: number; dur?: number }; // degrees inward (evening 0, morning 75)
  pendant?: boolean;                                            // ceiling globe on; default = evening
  lamp?: boolean;                                               // console lamp on; default true
  dadJacket?: boolean;                                          // rust work jacket on its hook (default true)
  hardHat?: boolean;                                            // yellow hard hat on the hat shelf (default true)
  dadBoots?: boolean;                                           // work boots on the rack (default true)
  dadKeys?: "bowl" | "none" | { dropAt: number };               // Dad's keys + orange lanyard in the bowl; {dropAt} = they land at t
  gameBox?: "console" | "none";                                 // the green dragon game box lying on the console (default none)
  yourBag?: boolean;                                            // your blue school bag dumped by the rack (default true)
  sisterBag?: boolean;                                          // sister's lilac bag with bunny keyring (default true)
  snake?: boolean;                                              // draught-excluder snake (default = evening)
  kitchenGlow?: boolean;                                        // warm kitchen spill (default true)
  clock?: [number, number];                                     // wall clock; default evening 6:12, morning 7:58
};

/* ------------------------------------------------------------------ helpers */
const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const step = (t: number, fps = 15) => Math.floor(t * fps) / fps;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const toRGB = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mixHex = (a: string, b: string, k: number) => { const A = toRGB(a), B2 = toRGB(b); return toHex(A[0] + (B2[0] - A[0]) * k, A[1] + (B2[1] - A[1]) * k, A[2] + (B2[2] - A[2]) * k); };
const mulHex = (a: string, f: number) => { const A = toRGB(a); return toHex(A[0] * f, A[1] * f, A[2] * f); };

const PAL = {
  evening: { up: "#8E86A8", wain: "#C9C1D6", trim: "#E9E2D6", ceil: "#A89EBE", bg: "#1E1B38", glass: "#CFD8EA", fan: "#9EA8D2", kitWall: "#D9A276", kitSide: "#C98F66", kitCeil: "#C99A7A", kitWin: "#3A3F70" },
  morning: { up: "#958EB0", wain: "#D0C9DC", trim: "#EEE8DE", ceil: "#B8B0CC", bg: "#CFE0F2", glass: "#F4EEDC", fan: "#F6F0DE", kitWall: "#E7C2A0", kitSide: "#D9B28F", kitCeil: "#EED8C2", kitWin: "#CFE4F4" },
};
const makeTint = (light: HallLight, ext = false) => {
  const cache = new Map<string, string>();
  const [to, k] = light === "evening" ? (ext ? ["#262650", 0.42] : ["#4A4272", 0.1]) : (ext ? ["#FFF4E0", 0.03] : ["#EEF2FF", 0.04]);
  return (c: string) => { let v = cache.get(c); if (!v) { v = mixHex(c, to as string, k as number); cache.set(c, v); } return v; };
};
const TintCtx = React.createContext<(c: string) => string>((c) => c);
const useT = () => React.useContext(TintCtx);

/* ---- canvas textures (module cache, deterministic painters) ---- */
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
const ell = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, PI * 2); g.fillStyle = c; g.fill(); };
const diamond = (g: CanvasRenderingContext2D, x: number, y: number, hw: number, hh: number, c: string) => { g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + hw, y); g.lineTo(x, y + hh); g.lineTo(x - hw, y); g.closePath(); g.fillStyle = c; g.fill(); };
const paper = (g: CanvasRenderingContext2D, w: number, h: number, c = "#FBF8F0") => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "#D8D0C0"; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); };
/** a Miko-ish round white head for the family photos */
const head = (g: CanvasRenderingContext2D, x: number, y: number, r: number, hair?: string) => {
  if (hair) { ell(g, x, y - r * 0.35, r * 1.02, r * 0.75, hair); }
  circ(g, x, y, r, "#F2F0F6", "#1C1838", Math.max(2, r * 0.12));
  circ(g, x - r * 0.33, y - r * 0.05, Math.max(1.5, r * 0.1), "#1C1838"); circ(g, x + r * 0.33, y - r * 0.05, Math.max(1.5, r * 0.1), "#1C1838");
  g.beginPath(); g.arc(x, y + r * 0.2, r * 0.32, 0.15 * PI, 0.85 * PI); g.strokeStyle = "#1C1838"; g.lineWidth = Math.max(1.5, r * 0.09); g.stroke();
};
const HAND = "bold 30px 'Comic Sans MS','Segoe Print','Chalkboard SE',cursive";
const SANS = "bold 22px 'Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif";
const sticky = (c: string): Paint => (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, 0, w, 10);
  line(g, [10, 24, 28, 20, 50, 25], "#2B2A3A", 3); line(g, [10, 38, 40, 36], "#2B2A3A", 3); line(g, [10, 50, 30, 52, 46, 48], "#2B2A3A", 3);
};
const terrace = (eve: boolean): Paint => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const fac = ["#B9846E", "#C9A58A", "#A8796A", "#D2B89A"], r = rng(eve ? 31 : 29);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 128, f = eve ? mulHex(fac[i], 0.5) : fac[i];
    g.fillStyle = eve ? "#2E2C4E" : "#6E6A86"; g.beginPath(); g.moveTo(x0, 70); g.lineTo(x0 + 20, 34); g.lineTo(x0 + 108, 34); g.lineTo(x0 + 128, 70); g.fill();
    g.fillStyle = eve ? "#3A3858" : "#7E6A6A"; g.fillRect(x0 + 92, 12, 18, 26); g.fillStyle = eve ? "#2A2844" : "#5E4A4A"; g.fillRect(x0 + 90, 10, 22, 5);
    g.fillStyle = f; g.fillRect(x0, 70, 128, h - 70);
    const win = (x: number, y: number, ww: number, hh: number) => {
      const lit = eve && r() < 0.55;
      g.fillStyle = eve ? "#2A2A44" : "#F4F0E8"; g.fillRect(x - 3, y - 3, ww + 6, hh + 6);
      g.fillStyle = lit ? (r() < 0.5 ? "#FFD38A" : "#F2B870") : eve ? "#34365E" : "#BCD2E8"; g.fillRect(x, y, ww, hh);
      g.fillStyle = eve ? "#2A2A44" : "#F4F0E8"; g.fillRect(x + ww / 2 - 1.5, y, 3, hh); g.fillRect(x, y + hh * 0.4, ww, 3);
      if (!eve) { g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x + 4, y + 4, 6, hh * 0.3); }
    };
    win(x0 + 18, 92, 36, 40); win(x0 + 72, 92, 36, 40); win(x0 + 14, 168, 52, 52);
    g.fillStyle = ["#3F5E78", "#B84A4A", "#4E7A5A", "#2B2A3A"][i]; g.fillRect(x0 + 82, 172, 26, h - 172);
    g.fillStyle = eve ? "#FFD38A" : "#E9E2D6"; g.fillRect(x0 + 84, 162, 22, 8);
    g.fillStyle = eve ? "#1E2A26" : "#5F8A5A"; for (let k = 0; k < 6; k++) ell(g, x0 + 10 + k * 22, h - 8, 16, 12, g.fillStyle as string);
  }
};

const P: Record<string, Paint> = {
  radial: (g, w) => { const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.5, "rgba(255,255,255,0.55)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, w); },
  lin: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); },
  shaft: (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0.15)"); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, "rgba(0,0,0,1)"); e.addColorStop(0.25, "rgba(0,0,0,0)"); e.addColorStop(0.75, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = e; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
  },
  floor: (g, w, h) => {
    const cols = ["#8A6E5A", "#806450", "#937562", "#85695A"], r = rng(5), pw = w / 4;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = cols[i]; g.fillRect(i * pw, 0, pw, h);
      for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(60,40,30,${0.05 + r() * 0.07})`; g.fillRect(i * pw + 3 + r() * (pw - 6), r() * h, 1.5, 20 + r() * 60); }
      if (r() < 0.6) ell(g, i * pw + pw / 2 + (r() - 0.5) * 10, r() * h, 3, 6, "rgba(80,55,40,0.45)");
      g.fillStyle = "#5E4A3E"; g.fillRect(i * pw, r() * h, pw, 2);
      g.fillStyle = "rgba(255,240,220,0.06)"; g.fillRect(i * pw + 2, 0, 3, h);
    }
    g.fillStyle = "#5E4A3E"; for (let i = 0; i <= 4; i++) g.fillRect(i * pw - 1, 0, 2, h);
  },
  runner: (g, w, h) => {
    g.fillStyle = "#D9A07A"; g.fillRect(0, 0, w, h); g.fillStyle = "#7A3E4A"; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#D9A07A"; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = "#8E4E5A"; g.fillRect(18, 18, w - 36, h - 36);
    for (let y = 14; y < h - 10; y += 16) { diamond(g, 14, y, 3, 5, "#7A3E4A"); diamond(g, w - 14, y, 3, 5, "#7A3E4A"); }
    for (let y = 52; y < h - 40; y += 62) {
      diamond(g, w / 2, y, 34, 27, "#D9A07A"); diamond(g, w / 2, y, 27, 21, "#7A3E4A"); diamond(g, w / 2, y, 19, 15, "#B5646E"); diamond(g, w / 2, y, 8, 6, "#F0D2A8");
      diamond(g, 32, y + 31, 7, 7, "#B5646E"); diamond(g, w - 32, y + 31, 7, 7, "#B5646E"); diamond(g, 32, y + 31, 3, 3, "#F0D2A8"); diamond(g, w - 32, y + 31, 3, 3, "#F0D2A8");
    }
    const r = rng(8); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(40,10,20,${0.05 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
  },
  stairRunner: (g, w, h) => { g.fillStyle = "#8E4E5A"; g.fillRect(0, 0, w, h); g.fillStyle = "#D9A07A"; g.fillRect(0, 0, 7, h); g.fillRect(w - 7, 0, 7, h); g.fillStyle = "#7A3E4A"; g.fillRect(9, 0, 3, h); g.fillRect(w - 12, 0, 3, h); diamond(g, w / 2, h / 2, 10, 14, "#B5646E"); diamond(g, w / 2, h / 2, 4, 6, "#F0D2A8"); },
  coir: (g, w, h) => {
    g.fillStyle = "#B08A5A"; g.fillRect(0, 0, w, h); const r = rng(13);
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,85,45,0.35)" : "rgba(215,180,130,0.3)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    g.fillStyle = "#7E5E38"; for (const y of [14, 22, h - 26, h - 18]) g.fillRect(10, y, w - 20, 4);
    g.strokeStyle = "#6E5030"; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
  },
  brick: (g, w, h) => {
    g.fillStyle = "#CDBFAE"; g.fillRect(0, 0, w, h); const cols = ["#A65E4C", "#9A5444", "#B06A55", "#8F4E40", "#A86450"], r = rng(17);
    for (let row = 0; row < 8; row++) for (let c = -1; c < 4; c++) { const x = c * 32 + (row % 2) * 16; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + 1.5, row * 16 + 1.5, 29, 13); }
  },
  mosaic: (g, w, h) => { const s = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#E9E2D6" : i % 2 ? "#2B2A3A" : "#B5583E"; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = "rgba(90,80,70,0.5)"; g.lineWidth = 1; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } },
  slabs: (g, w, h) => { g.fillStyle = "#AEACB4"; g.fillRect(0, 0, w, h); g.fillStyle = "#A2A0AA"; g.fillRect(w / 2, 0, w / 2, h / 2); g.fillRect(0, h / 2, w / 2, h / 2); g.strokeStyle = "#86848E"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); },
  kfloor: (g, w) => { const s = w / 2; g.fillStyle = "#CFC3B4"; g.fillRect(0, 0, w, w); g.fillStyle = "#B7A897"; g.fillRect(s, 0, s, s); g.fillRect(0, s, s, s); g.strokeStyle = "#9E9183"; g.lineWidth = 3; g.strokeRect(0, 0, w, w); },
  skyM: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#9EC3EA"); grd.addColorStop(0.55, "#CFE0F2"); grd.addColorStop(1, "#F2F0E8"); g.fillStyle = grd; g.fillRect(0, 0, w, h); ell(g, w * 0.3, h * 0.3, 14, 5, "rgba(255,255,255,0.8)"); ell(g, w * 0.36, h * 0.28, 10, 6, "rgba(255,255,255,0.8)"); ell(g, w * 0.75, h * 0.4, 16, 4, "rgba(255,255,255,0.6)"); },
  skyE: (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#22264E"); grd.addColorStop(0.5, "#454A80"); grd.addColorStop(0.85, "#8A7AA8"); grd.addColorStop(1, "#D29A8E"); g.fillStyle = grd; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 14; i++) circ(g, r() * w, r() * h * 0.4, 0.8 + r(), "rgba(240,240,255,0.8)"); },
  terraceM: terrace(false),
  terraceE: terrace(true),
  frost: (g, w, h) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h); const r = rng(21);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(170,180,205,${0.06 + r() * 0.1})`; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 8, 0, PI * 2); g.fill(); }
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "rgba(255,255,255,0)"); grd.addColorStop(1, "rgba(140,150,185,0.3)"); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  },
  mirror: (g, w, h) => {
    g.fillStyle = "#A69CBE"; g.fillRect(0, 0, w, h); g.filter = "blur(5px)";
    g.fillStyle = "#8E86A8"; g.fillRect(0, 0, w, h * 0.56); g.fillStyle = "#BDB4CE"; g.fillRect(0, h * 0.72, w, h * 0.28); g.fillStyle = "#E9E2D6"; g.fillRect(0, h * 0.7, w, 4);
    g.fillStyle = "#B48A66"; g.fillRect(6, 24, 116, 6); ell(g, 64, 19, 11, 6, "#F2C84B");
    ([["#8A5A3C", 30, 62, 17, 34], ["#2F7F7A", 58, 60, 13, 30], ["#F2C84B", 84, 64, 12, 24], ["#D96A6A", 104, 62, 5, 30]] as [string, number, number, number, number][]).forEach(([c, x, y, rx, ry]) => ell(g, x, y, rx, ry, c));
    const grd = g.createRadialGradient(118, 46, 2, 118, 46, 60); grd.addColorStop(0, "rgba(255,220,160,0.6)"); grd.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.filter = "none";
    g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(20, 128); g.lineTo(60, 0); g.lineTo(80, 0); g.lineTo(40, 128); g.fill();
    g.fillStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(52, 128); g.lineTo(92, 0); g.lineTo(98, 0); g.lineTo(58, 128); g.fill();
  },
  ph1: (g, w, h) => { g.fillStyle = "#9FC8E8"; g.fillRect(0, 0, w, h); g.fillStyle = "#5B8FB8"; g.fillRect(0, h * 0.55, w, h); g.fillStyle = "#8A6A4E"; g.fillRect(0, h * 0.82, w, h); g.fillStyle = "#8A5A3C"; g.fillRect(24, 98, 48, 60); g.fillStyle = "#2F7F7A"; g.fillRect(80, 112, 34, 46); head(g, 48, 78, 22, "#5A3A2A"); head(g, 97, 94, 16); ell(g, 74, 112, 16, 7, "#F29A3A", -0.3); },
  ph2: (g, w, h) => { g.fillStyle = "#BFE0F4"; g.fillRect(0, 0, w, h); circ(g, 104, 28, 14, "#F7D774"); g.fillStyle = "#5BA6D6"; g.fillRect(0, h * 0.45, w, 30); g.fillStyle = "#EED9A8"; g.fillRect(0, h * 0.45 + 30, w, h); head(g, 34, 100, 17, "#5A3A2A"); head(g, 66, 106, 14); head(g, 94, 112, 11, "#7A4A2A"); g.fillStyle = "#E86A6A"; g.fillRect(84, 128, 20, 20); },
  ph3: (g, w, h) => { g.fillStyle = "#F2C8D8"; g.fillRect(0, 0, w, h); ell(g, 64, 124, 44, 34, "#F4F0E6"); head(g, 64, 80, 30); ell(g, 64, 48, 6, 4, "#E06A9A"); ell(g, 54, 48, 8, 5, "#E06A9A", 0.4); ell(g, 74, 48, 8, 5, "#E06A9A", -0.4); },
  ph4: (g, w, h) => { g.fillStyle = "#7FC8C0"; g.fillRect(0, 0, w, h); g.fillStyle = "#2F7F7A"; g.fillRect(28, 104, 50, 56); head(g, 53, 80, 24); g.fillStyle = "#E8C04A"; g.beginPath(); g.moveTo(84, 86); g.lineTo(112, 86); g.lineTo(106, 112); g.lineTo(90, 112); g.fill(); g.fillRect(94, 112, 8, 14); g.fillRect(88, 126, 20, 6); circ(g, 84, 96, 6, undefined, "#E8C04A", 3); circ(g, 112, 96, 6, undefined, "#E8C04A", 3); },
  ph5: (g, w, h) => { g.fillStyle = "#BFE0F4"; g.fillRect(0, 0, w, h); g.fillStyle = "#8CC07A"; g.fillRect(0, h * 0.6, w, h); circ(g, 100, 60, 26, "#5F8A5A"); g.fillStyle = "#7A5A44"; g.fillRect(96, 70, 8, 30); diamond(g, 30, 30, 10, 14, "#E86A6A"); line(g, [30, 44, 40, 70, 52, 96], "#2B2A3A", 1.5); head(g, 40, 104, 16, "#5A3A2A"); head(g, 68, 112, 12); head(g, 88, 118, 10, "#7A4A2A"); },
  hands: (g, w, h) => {
    paper(g, w, h, "#FDFBF4"); const hand = (x: number, y: number, c: string, s: number) => { ell(g, x, y, 15 * s, 18 * s, c); for (let i = 0; i < 4; i++) ell(g, x - 12 * s + i * 8 * s, y - 26 * s, 3.5 * s, 9 * s, c, (i - 1.5) * 0.15); ell(g, x + 18 * s, y - 2 * s, 4 * s, 9 * s, c, 0.9); };
    hand(40, 70, "#E86A6A", 1.1); hand(92, 62, "#5BA6E0", 0.9); hand(66, 122, "#F2C84B", 0.75); line(g, [20, 150, 50, 148], "#2B2A3A", 2); line(g, [74, 150, 104, 148], "#2B2A3A", 2);
    g.fillStyle = "#E06A9A"; g.beginPath(); g.arc(102, 112, 6, PI, 0); g.arc(114, 112, 6, PI, 0); g.lineTo(108, 126); g.fill();
  },
  calendar: (g, w, h) => {
    paper(g, w, h, "#FAF7EE"); g.fillStyle = "#9FC8E8"; g.fillRect(8, 8, w - 16, 76); g.fillStyle = "#5F8A9A"; g.beginPath(); g.moveTo(8, 84); g.lineTo(46, 34); g.lineTo(76, 62); g.lineTo(98, 44); g.lineTo(w - 8, 84); g.fill();
    g.fillStyle = "#F4F0E6"; g.beginPath(); g.moveTo(38, 44); g.lineTo(46, 34); g.lineTo(54, 44); g.fill(); circ(g, 104, 24, 8, "#F7D774");
    g.strokeStyle = "#C9C0B0"; g.lineWidth = 2; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.strokeRect(9 + c * 15.5, 98 + r * 15, 15.5, 15);
    g.strokeStyle = "#E0403A"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(9 + 4 * 15.5 + 8, 98 + 2 * 15 + 7, 9, 8, 0.2, 0, PI * 2); g.stroke();
    line(g, [12, 102, 22, 110], "#E0403A", 2); line(g, [22, 102, 12, 110], "#E0403A", 2); line(g, [28, 102, 38, 110], "#E0403A", 2); line(g, [38, 102, 28, 110], "#E0403A", 2);
  },
  chalk: (g, w, h) => {
    g.fillStyle = "#2F3B36"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(240,240,235,0.07)"; ell(g, 40, 50, 40, 20, g.fillStyle as string); ell(g, 100, 70, 30, 14, "rgba(240,240,235,0.06)");
    g.fillStyle = "rgba(245,245,238,0.9)"; g.font = HAND; g.fillText("milk!", 10, 34); g.font = "bold 18px 'Comic Sans MS',cursive"; g.fillText("eggs", 12, 58);
    g.strokeStyle = "#F2A6C8"; g.lineWidth = 3; g.beginPath(); g.arc(104, 22, 6, PI, 0); g.arc(116, 22, 6, PI, 0); g.lineTo(110, 36); g.closePath(); g.stroke();
    for (const x of [76, 90]) line(g, [x, 48, x, 88], "rgba(245,245,238,0.85)", 2); for (const y of [60, 74]) line(g, [64, y, 102, y], "rgba(245,245,238,0.85)", 2);
    line(g, [68, 52, 74, 58], "#9ED1C0", 2); circ(g, 96, 82, 4, undefined, "#F7E27A", 2);
  },
  letter: (g, w, h) => { paper(g, w, h, "#FBF8F0"); g.fillStyle = "#3A5A8A"; g.fillRect(6, 6, w - 12, 26); circ(g, 22, 19, 9, "#F2C84B"); g.fillStyle = "#F4F0E6"; g.font = "bold 14px Arial,sans-serif"; g.fillText("SCHOOL TRIP", 36, 24); g.strokeStyle = "#B8B0A0"; g.lineWidth = 2; for (let r = 0; r < 7; r++) { g.beginPath(); g.moveTo(12, 48 + r * 14); g.lineTo(w - 12 - (r % 3) * 10, 48 + r * 14); g.stroke(); } line(g, [70, 150, 110, 146], "#2B2A3A", 2); g.strokeRect(12, 136, 12, 12); },
  note: (g, w, h) => { paper(g, w, h, "#F4E9D8"); g.fillStyle = "#D9483E"; g.fillRect(0, 0, w, 30); g.fillStyle = "#FFF4E0"; g.font = "bold 16px Arial,sans-serif"; g.fillText("WE CALLED!", 8, 21); g.strokeStyle = "#8E8676"; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.strokeRect(10, 42 + r * 20, 10, 10); g.beginPath(); g.moveTo(26, 50 + r * 20); g.lineTo(w - 12, 50 + r * 20); g.stroke(); } line(g, [11, 64, 15, 70, 22, 60], "#2B5AA8", 2.5); line(g, [20, 132, 60, 126, 90, 134], "#2B5AA8", 2.5); },
  bulb: (g, w, h) => { g.fillStyle = "#F2D45C"; g.fillRect(0, 0, w, h); g.fillStyle = "#FFFFFF"; g.fillRect(8, 20, w - 16, h - 40); circ(g, w / 2, h / 2 - 4, 10, "#FFF2B0", "#2B2A3A", 2); g.fillStyle = "#8D8A94"; g.fillRect(w / 2 - 5, h / 2 + 6, 10, 8); },
  dragon: (g, w, h) => {
    g.fillStyle = "#2F6B45"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7FD07A"; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#F2C84B"; g.fillRect(12, 12, w - 24, 24); g.fillStyle = "#2F6B45"; g.font = "bold 16px Arial,sans-serif"; g.fillText("SKYFIRE", 28, 30);
    g.fillStyle = "#B8F07A"; g.beginPath(); g.moveTo(30, 120); g.quadraticCurveTo(50, 80, 84, 86); g.quadraticCurveTo(100, 70, 104, 60); g.lineTo(112, 66); g.quadraticCurveTo(108, 92, 88, 106); g.quadraticCurveTo(70, 130, 40, 132); g.fill();
    g.beginPath(); g.moveTo(60, 92); g.lineTo(44, 48); g.lineTo(72, 74); g.lineTo(78, 46); g.lineTo(86, 88); g.fill();
    g.fillStyle = "#F29A3A"; g.beginPath(); g.moveTo(112, 62); g.lineTo(124, 52); g.lineTo(120, 64); g.lineTo(126, 70); g.fill(); circ(g, 104, 64, 2, "#1C1838");
    g.fillStyle = "#1F4A30"; g.fillRect(12, h - 26, 30, 14);
  },
  idcard: (g, w, h) => { g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h); g.fillStyle = "#3A5A9A"; g.fillRect(0, 0, w, 22); g.fillStyle = "#C9CCD6"; g.fillRect(10, 32, 30, 36); circ(g, 25, 48, 9, "#F2F0F6", "#1C1838", 2); g.strokeStyle = "#8D8A94"; g.lineWidth = 3; for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(48, 38 + r * 12); g.lineTo(w - 8, 38 + r * 12); g.stroke(); } for (let i = 0; i < 14; i++) { g.fillStyle = "#2B2A3A"; g.fillRect(10 + i * 3.5, h - 18, i % 3 ? 1.5 : 2.5, 12); } },
  sailboat: (g, w, h) => { g.fillStyle = "#F4ECDC"; g.fillRect(0, 0, w, h); g.fillStyle = "#5B8FD9"; g.fillRect(0, h * 0.62, w, h); g.fillStyle = "#7FB7E8"; g.fillRect(0, h * 0.62, w, 6); circ(g, 96, 34, 14, "#F29A6A"); g.fillStyle = "#FFFFFF"; g.beginPath(); g.moveTo(62, 22); g.lineTo(62, 96); g.lineTo(28, 96); g.fill(); g.fillStyle = "#E15B4E"; g.beginPath(); g.moveTo(66, 30); g.lineTo(66, 96); g.lineTo(92, 96); g.fill(); g.fillStyle = "#3A3A5A"; g.fillRect(24, 98, 74, 10); },
  num27: (g, w, h) => { g.fillStyle = "#F0E8D8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2B3A4A"; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#2B3A4A"; g.font = "bold 44px Georgia,serif"; g.textAlign = "center"; g.fillText("27", w / 2, h / 2 + 16); },
  label: (g, w, h) => { paper(g, w, h, "#FFFFFF"); for (let i = 0; i < 18; i++) { g.fillStyle = "#2B2A3A"; g.fillRect(8 + i * 3, 8, i % 3 ? 1.5 : 2.5, 18); } g.strokeStyle = "#8D8A94"; g.lineWidth = 2; for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(8, 36 + r * 9); g.lineTo(w - 8, 36 + r * 9); g.stroke(); } },
  rainbow: (g, w, h) => { paper(g, w, h); ["#E86A6A", "#F2A03A", "#F2D45C", "#6FBF5A", "#5BA6E0", "#9C7AD0"].forEach((c, i) => { g.beginPath(); g.arc(w / 2, h * 0.75, w * 0.42 - i * 10, PI, 0); g.strokeStyle = c; g.lineWidth = 9; g.stroke(); }); circ(g, 22, h * 0.74, 12, "#FFFFFF", "#B8C0D0", 2); circ(g, w - 22, h * 0.74, 12, "#FFFFFF", "#B8C0D0", 2); },
  wicker: (g, w, h) => { g.fillStyle = "#C9A36B"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < w; x += 20) { g.fillStyle = "#A9834E"; g.fillRect(x, y, 10, 10); } g.fillStyle = "#8E6A3E"; g.fillRect(0, 0, w, 8); },
  stickyY: sticky("#F7E27A"),
  stickyP: sticky("#F4A6C0"),
  stickyG: sticky("#9ED1C0"),
  fridgeArt: (g, w, h) => { paper(g, w, h); head(g, w / 2, h / 2 - 6, 18); line(g, [w / 2, h / 2 + 12, w / 2, h - 10], "#E86A6A", 4); circ(g, 18, 16, 8, "#F7D774"); },
  botan: (g, w, h) => {
    paper(g, w, h, "#F3EEDF"); line(g, [w / 2, h - 18, w / 2 + 4, h * 0.5, w / 2 - 2, 22], "#5E7A4E", 3);
    for (let i = 0; i < 6; i++) { const y = h - 36 - i * 18, sd = i % 2 ? 1 : -1; ell(g, w / 2 + sd * 16, y, 15, 6, i % 3 ? "#7FA36A" : "#5F8A5A", sd * -0.5); }
    ell(g, w / 2, 18, 7, 7, "#D98A6A"); g.fillStyle = "#8E8676"; g.fillRect(20, h - 12, w - 40, 3);
  },
  postcard: (g, w, h) => { g.fillStyle = "#9FC8E8"; g.fillRect(0, 0, w, h); g.fillStyle = "#F2D9A8"; g.fillRect(0, h * 0.62, w, h); g.fillStyle = "#5B8FD9"; g.fillRect(0, h * 0.5, w, h * 0.12); circ(g, w * 0.78, h * 0.25, 9, "#F7D774"); g.strokeStyle = "#FFFFFF"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); },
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
/** rounded box; `hull` = cartoon outline thickness (back-face shell) */
const RB: React.FC<{ p?: V3; s: V3; r?: number; c: string; rot?: V3; map?: THREE.Texture; raw?: boolean; hull?: number }> = ({ p, s, r = 0.02, c, rot, map, raw, hull }) => {
  const T = useT();
  const rr = Math.max(0.001, Math.min(r, Math.min(s[0], s[1], s[2]) / 2 - 0.001));
  return (
    <group position={p} rotation={rot}>
      <RoundedBox args={s} radius={rr} smoothness={3}><meshLambertMaterial color={map ? T("#FFFFFF") : raw ? c : T(c)} map={map} /></RoundedBox>
      {hull ? <RoundedBox args={[s[0] + hull * 2, s[1] + hull * 2, s[2] + hull * 2]} radius={rr + hull} smoothness={3}><meshBasicMaterial color={INK} side={THREE.BackSide} /></RoundedBox> : null}
    </group>
  );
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
/** emissive / unlit plane (glass, sky, bulbs) — never tinted. alpha = cut-out texture */
const Glow: React.FC<{ p: V3; s: [number, number]; c?: string; rot?: V3; o?: number; add?: boolean; map?: THREE.Texture; alpha?: boolean; dbl?: boolean }> = ({ p, s, c = "#FFFFFF", rot, o = 1, add, map, alpha, dbl }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={o < 1 || add || alpha} alphaTest={alpha ? 0.4 : 0} opacity={o} side={dbl ? THREE.DoubleSide : THREE.FrontSide} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={!add && o >= 1} />
  </mesh>
);
const Disc: React.FC<{ p: V3; r: number; c: string; rot?: V3; glow?: boolean; half?: boolean; o?: number }> = ({ p, r, c, rot, glow, half, o = 1 }) => {
  const T = useT();
  return (
    <mesh position={p} rotation={rot}>
      <circleGeometry args={[r, 28, 0, half ? PI : PI * 2]} />
      {glow ? <meshBasicMaterial color={c} toneMapped={false} transparent={o < 1} opacity={o} /> : <meshLambertMaterial color={T(c)} />}
    </mesh>
  );
};
/** painted round light pool (additive) */
const Pool: React.FC<{ p: V3; s: [number, number]; color: [number, number, number]; k: number; rot?: V3 }> = ({ p, s, color, k, rot = [-PI / 2, 0, 0] }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial map={tex("radial", 128, 128, P.radial)} color={toHex(color[0], color[1], color[2])} transparent opacity={Math.min(1, k)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
  </mesh>
);
/** painted shadow / AO: kind 'lin' = dark at the plane's local top edge, 'rad' = soft blob */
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
const Torus: React.FC<{ p?: V3; r: number; tube: number; c: string; rot?: V3; arc?: number; raw?: boolean }> = ({ p, r, tube, c, rot, arc = PI * 2, raw }) => {
  const T = useT();
  return <mesh position={p} rotation={rot}><torusGeometry args={[r, tube, 6, 20, arc]} /><meshLambertMaterial color={raw ? c : T(c)} /></mesh>;
};
const ShapePlane: React.FC<{ pts: [number, number][]; p: V3; rot: V3; c: string }> = ({ pts, p, rot, c }) => {
  const g = React.useMemo(() => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return new THREE.ShapeGeometry(s); }, [JSON.stringify(pts)]);
  return <mesh geometry={g} position={p} rotation={rot}><meshLambertMaterial color={c} /></mesh>;
};
/** rectangular moulding / picture frame made of 4 bars, in the local xy plane (faces +z) */
const Frame: React.FC<{ p: V3; w: number; h: number; t?: number; d?: number; c: string; rot?: V3; e?: string | false; raw?: boolean }> = ({ p, w, h, t = 0.025, d = 0.012, c, rot, e = INK, raw }) => (
  <group position={p} rotation={rot}>
    <B p={[0, h / 2 - t / 2, 0]} s={[w, t, d]} c={c} e={e} raw={raw} />
    <B p={[0, -h / 2 + t / 2, 0]} s={[w, t, d]} c={c} e={e} raw={raw} />
    <B p={[-w / 2 + t / 2, 0, 0]} s={[t, h - 2 * t, d]} c={c} e={e} raw={raw} />
    <B p={[w / 2 - t / 2, 0, 0]} s={[t, h - 2 * t, d]} c={c} e={e} raw={raw} />
  </group>
);
/** wall mounts: local +z = out of the wall. OnL local +x = world -z; OnR local +x = world +z. */
const OnL: React.FC<{ z: number; y: number; d?: number; children?: React.ReactNode }> = ({ z, y, d = 0.004, children }) => <group position={[-0.95 + d, y, z]} rotation={[0, PI / 2, 0]}>{children}</group>;
const OnR: React.FC<{ z: number; y: number; d?: number; children?: React.ReactNode }> = ({ z, y, d = 0.004, children }) => <group position={[0.95 - d, y, z]} rotation={[0, -PI / 2, 0]}>{children}</group>;
/** framed picture on a wall (local), photo texture inside a mat */
const Pic: React.FC<{ w: number; h: number; fc: string; img: string; mat?: string; fw?: number }> = ({ w, h, fc, img, mat = "#F4F0E6", fw = 0.025 }) => (
  <group>
    <B p={[0, 0, 0.012]} s={[w + fw * 2, h + fw * 2, 0.024]} c={fc} />
    <Pl p={[0, 0, 0.0245]} s={[w, h]} c={mat} />
    <Pl p={[0, 0, 0.025]} s={[w * 0.8, h * 0.8]} map={tex(img, 128, 160, P[img])} />
    <Shade p={[0.012, -0.015, -0.001]} s={[w + fw * 2 + 0.04, h + fw * 2 + 0.04]} k={0.25} kind="rad" />
  </group>
);

/* ------------------------------------------------------------------ reusable props (exported) */
export const KeyBunch: React.FC<{ p: V3; ry?: number; ring?: string; fob: string }> = ({ p, ry = 0, ring = "#C9CCD6", fob }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Torus r={0.014} tube={0.0025} c={ring} rot={[PI / 2, 0, 0]} />
    {[0, 0.8, -0.7].map((a, i) => (
      <group key={i} rotation={[0, a, 0]}>
        <B p={[0.034, 0, 0]} s={[0.036, 0.003, 0.009]} c={i === 1 ? "#D9B65A" : ring} e={false} />
        <Cy p={[0.014, 0, 0]} r={0.009} h={0.003} c={i === 1 ? "#D9B65A" : ring} e={false} seg={12} />
        <B p={[0.044, 0, 0.005]} s={[0.012, 0.003, 0.004]} c={ring} e={false} />
      </group>
    ))}
    <RB p={[-0.028, 0, 0]} s={[0.026, 0.012, 0.03]} r={0.005} c={fob} hull={0.002} />
  </group>
);
/** ceramic key bowl; Dad's bunch (orange lanyard + ID card hanging over the console's -x front edge) */
export const KeyBowl: React.FC<{ p: V3; dad?: boolean; dadDy?: number }> = ({ p, dad = true, dadDy = 0 }) => (
  <group position={p}>
    <Lathe pts={[[0, 0], [0.05, 0], [0.075, 0.018], [0.09, 0.044], [0.093, 0.05], [0.086, 0.05], [0.072, 0.026], [0.048, 0.009], [0, 0.009]]} c="#5BA0A8" dbl />
    <Torus p={[0, 0.05, 0]} r={0.09} tube={0.004} c="#8FD0D4" rot={[PI / 2, 0, 0]} />
    <Shade p={[0, 0.001, 0]} s={[0.26, 0.26]} k={0.3} kind="rad" rot={[-PI / 2, 0, 0]} />
    <KeyBunch p={[-0.02, 0.018, -0.028]} ry={0.4} fob="#E15B4E" />
    <KeyBunch p={[0.028, 0.02, 0.03]} ry={2.1} fob="#7FB7A8" />
    {dad && (
      <group position={[0, dadDy, 0]}>
        <KeyBunch p={[0.012, 0.03, -0.002]} ry={-0.8} ring="#B9A07A" fob="#E8893A" />
        <Tube pts={[[0.0, 0.032, 0.0], [-0.07, 0.056, 0.008], [-0.115, 0.03, 0.014], [-0.132, -0.04, 0.018], [-0.136, -0.16, 0.02]]} r={0.005} c="#E8893A" />
        <B p={[-0.137, -0.17, 0.02]} s={[0.006, 0.012, 0.012]} c="#C9CCD6" e={false} />
        <B p={[-0.139, -0.225, 0.02]} s={[0.004, 0.09, 0.058]} c="#FFFFFF" e={INK} />
        <Pl p={[-0.1415, -0.225, 0.02]} s={[0.055, 0.086]} rot={[0, -PI / 2, 0]} map={tex("idcard", 96, 128, P.idcard)} />
      </group>
    )}
  </group>
);
/** the green dragon game box (local xy plane, faces +z) */
export const GameBox: React.FC<{ p: V3; rot?: V3; s?: number }> = ({ p, rot, s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <B s={[0.135, 0.17, 0.014]} c="#2F6B45" />
    <Pl p={[0, 0, 0.0075]} s={[0.13, 0.165]} map={tex("dragon", 128, 160, P.dragon)} />
    <B p={[-0.0665, 0, 0]} s={[0.003, 0.17, 0.0145]} c="#1F4A30" e={false} />
  </group>
);
export const TableLamp: React.FC<{ p: V3; on: boolean }> = ({ p, on }) => {
  const T = useT();
  return (
    <group position={p}>
      <Lathe pts={[[0, 0], [0.05, 0], [0.066, 0.04], [0.062, 0.1], [0.038, 0.16], [0.016, 0.2], [0, 0.2]]} c="#7FB7A8" hull={0.06} />
      <Cy p={[0, 0.005, 0]} r={0.055} h={0.01} c="#C9A26B" />
      <Cy p={[0, 0.245, 0]} r={0.008} h={0.09} c="#C9A26B" e={false} seg={8} />
      <Cy p={[0, 0.29, 0]} r={0.016} h={0.03} c="#8D8A94" e={false} seg={10} />
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.075, 0.11, 0.15, 24, 1, true]} />
        {on ? <meshBasicMaterial color="#FFE6B0" side={THREE.DoubleSide} toneMapped={false} /> : <meshLambertMaterial color={T("#F2D3A0")} side={THREE.DoubleSide} />}
        <Edges color={INKB} threshold={30} />
      </mesh>
      <Torus p={[0, 0.405, 0]} r={0.075} tube={0.004} c="#C9A26B" rot={[PI / 2, 0, 0]} />
      <Torus p={[0, 0.255, 0]} r={0.11} tube={0.004} c="#C9A26B" rot={[PI / 2, 0, 0]} />
      {on && <Disc p={[0, 0.258, 0]} r={0.1} c="#FFF4D8" rot={[PI / 2, 0, 0]} glow />}
      {on && <Sph p={[0, 0.3, 0]} r={0.025} c="#FFF8E4" raw />}
      <Sph p={[0, 0.42, 0]} r={0.012} c="#C9A26B" />
    </group>
  );
};
type ShoeKind = "sneaker" | "light" | "school" | "boot" | "welly" | "slipper" | "flip" | "sandal" | "trainer";
/** one shoe, toe toward local +x, sole on y=0 */
export const Shoe: React.FC<{ p: V3; ry?: number; rz?: number; kind: ShoeKind; c: string; c2?: string; t?: number; seed?: number }> = ({ p, ry = 0, rz = 0, kind, c, c2 = "#F4F0F4", t = 0, seed = 0 }) => {
  const low = kind === "sneaker" || kind === "light" || kind === "school" || kind === "trainer";
  return (
    <group position={p} rotation={[0, ry, rz]}>
      {kind !== "welly" && kind !== "slipper" && <RB p={[0, 0.011, 0]} s={[0.25, 0.022, 0.088]} r={0.01} c={kind === "boot" ? "#3A2A22" : kind === "flip" ? c : kind === "school" ? "#2B2A3A" : c2} hull={0.003} />}
      {low && (
        <>
          <RB p={[-0.018, 0.052, 0]} s={[0.2, 0.062, 0.082]} r={0.028} c={c} hull={0.003} />
          <RB p={[0.085, 0.038, 0]} s={[0.07, 0.036, 0.08]} r={0.016} c={kind === "school" ? c : c2} />
          {[0, 1, 2].map((i) => <B key={i} p={[0.008 + i * 0.024, 0.085, 0]} s={[0.006, 0.004, 0.05]} c={kind === "school" ? "#1C1838" : "#FFFFFF"} e={false} />)}
          <B p={[-0.112, 0.07, 0]} s={[0.02, 0.04, 0.03]} c={kind === "sneaker" ? "#E15B4E" : c} e={false} />
          {kind === "sneaker" && <B p={[-0.01, 0.05, 0.042]} s={[0.1, 0.018, 0.002]} c="#E15B4E" e={false} />}
          {kind === "trainer" && <B p={[-0.01, 0.05, 0.042]} s={[0.12, 0.012, 0.002]} c="#5BA6E0" e={false} />}
          {kind === "light" && [0, 1, 2, 3, 4].map((i) => (
            <Glow key={i} p={[-0.09 + i * 0.045, 0.011, 0.0445]} s={[0.012, 0.008]} c={["#FF5A8A", "#5AD0FF", "#FFE45A"][(i + Math.floor(t * 6) + seed) % 3]} />
          ))}
        </>
      )}
      {kind === "boot" && (
        <>
          <RB p={[0.0, 0.06, 0]} s={[0.22, 0.08, 0.092]} r={0.03} c={c} hull={0.003} />
          <RB p={[-0.06, 0.13, 0]} s={[0.12, 0.13, 0.09]} r={0.025} c={c} hull={0.003} />
          <RB p={[-0.005, 0.12, 0]} s={[0.05, 0.08, 0.05]} r={0.012} c={mulHex(c, 0.8)} />
          {[0, 1, 2, 3].map((i) => <B key={i} p={[0.012 - i * 0.022, 0.1 + i * 0.02, 0]} s={[0.005, 0.004, 0.06]} c="#E8C38A" e={false} />)}
          <Sph p={[0.07, 0.07, 0.044]} r={0.012} s={[1.6, 1, 0.3]} c="#A88A6A" />
          <Sph p={[0.0, 0.05, 0.046]} r={0.01} s={[1.3, 0.8, 0.3]} c="#A88A6A" />
          <B p={[-0.122, 0.18, 0]} s={[0.012, 0.03, 0.02]} c="#3A2A22" e={false} />
        </>
      )}
      {kind === "welly" && (
        <>
          <RB p={[0.01, 0.012, 0]} s={[0.25, 0.024, 0.09]} r={0.01} c="#2B3A2E" />
          <RB p={[0.015, 0.05, 0]} s={[0.22, 0.07, 0.09]} r={0.03} c={c} hull={0.003} />
          <RB p={[-0.055, 0.18, 0]} s={[0.11, 0.27, 0.095]} r={0.03} c={c} hull={0.003} />
          <B p={[-0.055, 0.3, 0]} s={[0.114, 0.025, 0.098]} c={mulHex(c, 0.78)} e={false} />
          <Sph p={[-0.02, 0.2, 0.048]} r={0.014} s={[1, 1, 0.3]} c="#F2C84B" />
        </>
      )}
      {kind === "slipper" && (
        <>
          <RB p={[0, 0.03, 0]} s={[0.24, 0.06, 0.095]} r={0.028} c={c} hull={0.003} />
          <Sph p={[-0.04, 0.061, 0]} r={0.035} s={[1.4, 0.2, 0.9]} c={mulHex(c, 0.6)} />
          <Sph p={[0.1, 0.07, 0]} r={0.022} c={c2} />
        </>
      )}
      {kind === "flip" && <Tube pts={[[0.07, 0.024, 0], [0.03, 0.04, 0.03], [-0.02, 0.024, 0.042]]} r={0.005} c={c2} seg={10} />}
      {kind === "flip" && <Tube pts={[[0.07, 0.024, 0], [0.03, 0.04, -0.03], [-0.02, 0.024, -0.042]]} r={0.005} c={c2} seg={10} />}
      {kind === "sandal" && [0.05, -0.05].map((x) => <B key={x} p={[x, 0.035, 0]} s={[0.025, 0.026, 0.092]} c={c} />)}
    </group>
  );
};
export const ShoePair: React.FC<{ p: V3; ry?: number; kind: ShoeKind; c: string; c2?: string; t?: number; spread?: number }> = ({ p, ry = 0, kind, c, c2, t, spread = 0.052 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Shoe p={[0, 0, -spread]} ry={0.06} kind={kind} c={c} c2={c2} t={t} />
    <Shoe p={[0.012, 0, spread]} ry={-0.05} kind={kind} c={c} c2={c2} t={t} seed={1} />
  </group>
);
/** coat hanging on a hook: p = hook tip (left wall), front faces local +x, width along z */
export const Coat: React.FC<{ p: V3; len: number; w: number; th?: number; c: string; ry?: number; kind: "work" | "track" | "rain"; collar?: string }> = ({ p, len, w, th = 0.13, c, ry = -0.45, kind, collar }) => {
  const cx = -0.09 + th / 2, bodyH = len - 0.1, by = -0.1 - bodyH / 2, dk = mulHex(c, 0.82);
  const r = rng(Math.round(len * 1000));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Torus p={[-0.005, -0.01, 0]} r={0.014} tube={0.003} c="#2B2A3A" rot={[0, PI / 2, 0]} />
      <RB p={[cx, -0.09, 0]} s={[th, 0.12, w * 0.8]} r={0.05} c={c} hull={0.006} />
      <RB p={[cx, by, 0]} s={[th * 0.95, bodyH, w * 0.92]} r={0.05} c={c} hull={0.006} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <RB p={[cx + 0.02, -0.12 - len * 0.4, sd * (w / 2 - 0.01)]} rot={[sd * 0.06, 0, 0]} s={[th * 0.7, len * 0.78, 0.1]} r={0.04} c={dk} hull={0.005} />
          <RB p={[cx + 0.022, -0.12 - len * 0.79, sd * (w / 2 - 0.004)]} s={[th * 0.66, 0.05, 0.096]} r={0.015} c={kind === "track" ? "#F4F0F4" : mulHex(c, 0.7)} />
          {kind === "track" && <B p={[cx + 0.022, -0.12 - len * 0.4, sd * (w / 2 + 0.042)]} s={[th * 0.5, len * 0.7, 0.008]} c="#F4F0F4" e={false} />}
          <B p={[cx + th * 0.48 + 0.004, by - bodyH * 0.22, sd * w * 0.22]} s={[0.006, 0.07, w * 0.26]} c={dk} e={INKB} />
        </group>
      ))}
      <B p={[cx + th * 0.48 + 0.003, by + 0.02, 0]} s={[0.004, bodyH - 0.06, 0.008]} c={kind === "track" ? "#F4F0F4" : kind === "rain" ? "#2B2A3A" : "#4A2E20"} e={false} />
      {kind === "work" && (
        <>
          <RB p={[cx + 0.005, -0.06, 0]} s={[th + 0.03, 0.08, w * 0.72]} r={0.03} c={collar ?? "#5E3B28"} hull={0.005} />
          {Array.from({ length: 7 }, (_, i) => <B key={i} p={[cx + th / 2 + 0.021, -0.06, -w * 0.3 + i * w * 0.1]} s={[0.004, 0.07, 0.006]} c={mulHex(collar ?? "#5E3B28", 0.75)} e={false} />)}
          <B p={[cx, by - bodyH * 0.05, 0]} s={[th * 0.95 + 0.006, 0.035, w * 0.93]} c="#E8E070" e={false} />
          {[0, 1, 2, 3].map((i) => <Cy key={i} p={[cx + th * 0.48 + 0.006, -0.18 - i * bodyH * 0.2, 0.02]} r={0.01} h={0.006} rot={[0, 0, PI / 2]} c="#3A2A22" e={false} seg={10} />)}
        </>
      )}
      {kind === "track" && <RB p={[cx + 0.01, -0.05, 0]} s={[th + 0.02, 0.06, w * 0.6]} r={0.025} c="#F4F0F4" />}
      {kind === "rain" && (
        <>
          <Sph p={[cx - 0.02, -0.05, 0]} r={0.1} s={[0.8, 1, 1.25]} c={mulHex(c, 0.9)} hull={0.05} />
          {Array.from({ length: 10 }, (_, i) => <Sph key={i} p={[cx + th * 0.48, by - bodyH * 0.4 + r() * bodyH * 0.8, (r() - 0.5) * w * 0.8]} r={0.012} s={[0.4, 1, 1]} c={i % 2 ? "#FFFFFF" : "#F29A3A"} />)}
          {[0, 1, 2].map((i) => <B key={i} p={[cx + th * 0.48 + 0.006, -0.2 - i * 0.12, 0.015]} s={[0.008, 0.03, 0.012]} c="#2B2A3A" e={false} />)}
        </>
      )}
      <Shade p={[-0.084, by - 0.03, 0.04]} rot={[0, PI / 2, 0]} s={[w + 0.12, len + 0.1]} k={0.25} kind="rad" />
    </group>
  );
};
export const Backpack: React.FC<{ p: V3; ry?: number; rot?: V3; c: string; c2?: string; bunny?: boolean; t?: number }> = ({ p, ry = 0, rot, c, c2, bunny, t = 0 }) => {
  const sw = Math.sin(step(t, 15) * 3) * 0.12;
  return (
    <group position={p} rotation={rot ?? ([0, ry, 0] as V3)}>
      <RB p={[0, 0.18, 0]} s={[0.15, 0.36, 0.28]} r={0.06} c={c} hull={0.006} />
      <RB p={[0.085, 0.12, 0]} s={[0.05, 0.16, 0.22]} r={0.025} c={c2 ?? mulHex(c, 0.85)} hull={0.005} />
      <B p={[0.111, 0.16, 0]} s={[0.004, 0.006, 0.18]} c="#2B2A3A" e={false} />
      <B p={[0.078, 0.29, 0]} s={[0.004, 0.006, 0.22]} c="#2B2A3A" e={false} />
      <B p={[0.113, 0.157, 0.07]} s={[0.006, 0.03, 0.01]} c="#E9E2D6" e={false} />
      <B p={[0.08, 0.286, -0.08]} s={[0.006, 0.03, 0.01]} c="#E9E2D6" e={false} />
      <Tube pts={[[0, 0.35, -0.04], [0, 0.39, 0], [0, 0.35, 0.04]]} r={0.008} c={mulHex(c, 0.7)} seg={10} />
      {[-0.07, 0.07].map((z) => <Tube key={z} pts={[[-0.075, 0.33, z], [-0.11, 0.2, z * 1.1], [-0.085, 0.05, z]]} r={0.012} c={mulHex(c, 0.7)} seg={12} />)}
      {bunny && (
        <group position={[0.115, 0.2, 0.09]} rotation={[sw, 0, 0]}>
          <Torus p={[0, -0.015, 0]} r={0.01} tube={0.002} c="#C9CCD6" rot={[0, PI / 2, 0]} />
          <Sph p={[0, -0.05, 0]} r={0.022} c="#F4F0F4" hull={0.08} />
          <Sph p={[0, -0.022, -0.009]} r={0.008} s={[0.6, 1.8, 0.6]} c="#F4F0F4" />
          <Sph p={[0, -0.022, 0.009]} r={0.008} s={[0.6, 1.8, 0.6]} c="#F4F0F4" />
          <Sph p={[0.02, -0.052, 0]} r={0.004} c="#F2A6C8" />
        </group>
      )}
    </group>
  );
};
export const Scooter: React.FC<{ p: V3; ry?: number; lean?: number; c?: string }> = ({ p, ry = 0, lean = 0.12, c = "#B48FCB" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.075, 0]} s={[0.46, 0.022, 0.11]} c={c} />
    <B p={[0, 0.087, 0]} s={[0.36, 0.003, 0.09]} c="#3A3640" e={false} />
    {[-0.23, 0.23].map((x) => (
      <group key={x}>
        <Cy p={[x, 0.05, 0]} r={0.05} h={0.028} rot={[PI / 2, 0, 0]} c="#F2A6C8" seg={16} />
        <Cy p={[x, 0.05, 0]} r={0.018} h={0.032} rot={[PI / 2, 0, 0]} c="#E9E2D6" e={false} seg={10} />
      </group>
    ))}
    <B p={[-0.25, 0.1, 0]} s={[0.07, 0.008, 0.06]} c="#8D8A94" e={false} />
    <group position={[0.24, 0.08, 0]} rotation={[lean, 0, 0]}>
      <Cy p={[0, 0.36, 0]} r={0.014} h={0.72} c="#C9CCD6" seg={10} />
      <Cy p={[0, 0.72, 0]} r={0.012} h={0.32} rot={[PI / 2, 0, 0]} c="#C9CCD6" seg={10} />
      {[-0.15, 0.15].map((z) => <Cy key={z} p={[0, 0.72, z]} r={0.018} h={0.07} rot={[PI / 2, 0, 0]} c="#F2A6C8" seg={10} />)}
      {[-0.185, 0.185].map((z) => <Tube key={z} pts={[[0, 0.72, z], [0.01, 0.66, z * 1.05], [0.0, 0.61, z]]} r={0.004} c="#F7E27A" seg={8} />)}
      <B p={[0, 0.2, 0.0]} s={[0.04, 0.05, 0.03]} c={c} />
    </group>
  </group>
);
export const FiddleFig: React.FC<{ p: V3; seed?: number }> = ({ p, seed = 4 }) => {
  const r = rng(seed);
  const leaves = Array.from({ length: 16 }, (_, i) => ({ h: 0.5 + i * 0.05 + r() * 0.03, a: i * 2.4 + r() * 0.5, out: 0.05 + r() * 0.07, tilt: -0.2 + r() * 0.7, s: 0.8 + r() * 0.5, c: ["#5F8A5A", "#4E7A4E", "#6E9A62"][i % 3] }));
  return (
    <group position={p}>
      <Cy p={[0, 0.01, 0]} r={0.14} h={0.02} c="#E9E2D6" />
      <Lathe pts={[[0, 0.02], [0.1, 0.02], [0.125, 0.27], [0.135, 0.29], [0.135, 0.3], [0.12, 0.3], [0, 0.3]]} c="#F4F0E6" hull={0.05} />
      <Cy p={[0, 0.29, 0]} r={0.12} h={0.01} c="#4A3A30" e={false} />
      <Tube pts={[[0, 0.29, 0], [0.01, 0.6, 0.01], [-0.012, 0.95, 0], [0.015, 1.3, 0.01]]} r={0.012} c="#6E5A48" />
      {leaves.map((l, i) => (
        <group key={i} position={[Math.cos(l.a) * l.out, l.h, Math.sin(l.a) * l.out]} rotation={[0, -l.a, l.tilt]}>
          <Sph p={[0.07 * l.s, 0, 0]} r={0.06} s={[1.45 * l.s, 0.16, 1.05 * l.s]} c={l.c} hull={0.08} />
          <B p={[0.07 * l.s, 0.006, 0]} s={[0.12 * l.s, 0.003, 0.004]} c="#9EC48A" e={false} />
        </group>
      ))}
    </group>
  );
};
export const BayTree: React.FC<{ p: V3; seed?: number }> = ({ p, seed = 7 }) => {
  const r = rng(seed);
  return (
    <group position={p}>
      <Lathe pts={[[0, 0], [0.13, 0], [0.16, 0.3], [0.17, 0.32], [0, 0.32]]} c="#8A8E98" hull={0.05} />
      <Torus p={[0, 0.3, 0]} r={0.165} tube={0.012} c="#A5A9B2" rot={[PI / 2, 0, 0]} />
      <Cy p={[0, 0.31, 0]} r={0.15} h={0.02} c="#4A3A30" e={false} />
      <Cy p={[0, 0.6, 0]} r={0.018} h={0.6} c="#7A5A44" seg={10} />
      <Sph p={[0, 1.02, 0]} r={0.24} c="#5F8A5A" hull={0.04} />
      {Array.from({ length: 9 }, (_, i) => { const a = i * 2.1, b = (r() - 0.3) * 1.2; return <Sph key={i} p={[Math.cos(a) * 0.2 * Math.cos(b), 1.02 + Math.sin(b) * 0.2, Math.sin(a) * 0.2 * Math.cos(b)]} r={0.08 + r() * 0.03} c={i % 2 ? "#4E7A4E" : "#6E9A62"} />; })}
    </group>
  );
};
export const PostBox: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cy p={[0, 0.04, 0]} r={0.18} h={0.08} c="#2B2A3A" />
    <Cy p={[0, 0.6, 0]} r={0.16} h={1.05} c="#D9534A" />
    <Torus p={[0, 1.1, 0]} r={0.175} tube={0.02} c="#C84A40" rot={[PI / 2, 0, 0]} />
    <Lathe p={[0, 1.12, 0]} pts={[[0, 0], [0.19, 0], [0.19, 0.035], [0.15, 0.08], [0.09, 0.12], [0, 0.135]]} c="#D9534A" />
    <B p={[0, 0.95, 0.15]} s={[0.15, 0.028, 0.03]} c="#2B2A3A" />
    <B p={[0, 0.78, 0.158]} s={[0.1, 0.07, 0.01]} c="#F4F0E6" />
    <Cy p={[0, 0.62, 0.16]} r={0.03} h={0.01} rot={[PI / 2, 0, 0]} c="#E8C04A" e={false} />
  </group>
);
export const DraughtSnake: React.FC<{ pts: V3[] }> = ({ pts }) => {
  const T = useT();
  const curve = React.useMemo(() => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), [JSON.stringify(pts)]);
  const n = 9;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => { const q = curve.getPointAt((i + 0.5) / n); return <Sph key={i} p={[q.x, q.y, q.z]} r={0.042} s={[1, 0.9, 1]} c={i % 2 ? "#7FB7A8" : "#5E9A8A"} />; })}
      {(() => { const q = curve.getPointAt(0), d = curve.getTangentAt(0); return (
        <group position={[q.x - d.x * 0.03, q.y + 0.005, q.z - d.z * 0.03]}>
          <Sph r={0.048} c="#7FB7A8" hull={0.06} />
          <Sph p={[-d.x * 0.03 + 0.02, 0.03, -d.z * 0.03 + 0.02]} r={0.01} c="#FFFFFF" /><Sph p={[-d.x * 0.03 - 0.02, 0.03, -d.z * 0.03 - 0.02]} r={0.01} c="#FFFFFF" />
          <mesh position={[-d.x * 0.055, -0.01, -d.z * 0.055]}><boxGeometry args={[0.02, 0.003, 0.008]} /><meshLambertMaterial color={T("#E15B4E")} /></mesh>
        </group>
      ); })()}
    </group>
  );
};
/** wall clock in an OnL/OnR group (faces local +z) */
export const WallClock: React.FC<{ h: number; m: number; t: number; r?: number }> = ({ h, m, t, r = 0.1 }) => {
  const hourA = (((h % 12) + m / 60) / 12) * PI * 2, minA = (m / 60) * PI * 2, secA = ((Math.floor(t) + 23) % 60) / 60 * PI * 2;
  return (
    <group>
      <Cy p={[0, 0, 0.012]} r={r} h={0.024} rot={[PI / 2, 0, 0]} c="#2B2A3A" />
      <Disc p={[0, 0, 0.0245]} r={r * 0.86} c="#F4F0E6" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return <B key={i} p={[Math.sin(a) * r * 0.74, Math.cos(a) * r * 0.74, 0.026]} rot={[0, 0, -a]} s={[0.005, i % 3 ? 0.01 : 0.02, 0.002]} c="#2B2A3A" e={false} flat />; })}
      <B p={[Math.sin(hourA) * r * 0.22, Math.cos(hourA) * r * 0.22, 0.028]} rot={[0, 0, -hourA]} s={[0.009, r * 0.44, 0.003]} c="#2B2A3A" e={false} flat />
      <B p={[Math.sin(minA) * r * 0.32, Math.cos(minA) * r * 0.32, 0.03]} rot={[0, 0, -minA]} s={[0.006, r * 0.64, 0.003]} c="#2B2A3A" e={false} flat />
      <B p={[Math.sin(secA) * r * 0.3, Math.cos(secA) * r * 0.3, 0.032]} rot={[0, 0, -secA]} s={[0.003, r * 0.7, 0.002]} c="#E15B4E" e={false} flat />
      <Sph p={[0, 0, 0.033]} r={0.007} c="#E15B4E" />
    </group>
  );
};
const Umbrella: React.FC<{ p: V3; rot?: V3; c: string; dots?: boolean }> = ({ p, rot, c, dots }) => (
  <group position={p} rotation={rot}>
    <Cy p={[0, 0.02, 0]} r={0.004} r2={0.006} h={0.04} c="#8D8A94" e={false} seg={8} />
    <Lathe pts={[[0, 0.03], [0.008, 0.05], [0.02, 0.13], [0.032, 0.36], [0.036, 0.5], [0.024, 0.6], [0.008, 0.64], [0, 0.65]]} c={c} hull={0.1} />
    <B p={[0.0, 0.42, 0.03]} s={[0.04, 0.025, 0.012]} c={mulHex(c, 0.75)} e={false} />
    {dots && Array.from({ length: 7 }, (_, i) => { const a = i * 2.3, y = 0.15 + i * 0.06; const rr = 0.02 + (y < 0.5 ? (y - 0.03) * 0.03 : 0.03); return <Sph key={i} p={[Math.cos(a) * rr, y, Math.sin(a) * rr]} r={0.008} c="#F4F0E6" />; })}
    <Cy p={[0, 0.72, 0]} r={0.007} h={0.15} c="#2B2A3A" e={false} seg={8} />
    <Torus p={[0.028, 0.8, 0]} r={0.028} tube={0.008} c="#7A5A44" rot={[0, 0, PI]} arc={PI} />
  </group>
);

/* ------------------------------------------------------------------ geometry constants */
const RISE = 2.8 / 13, RUN = 2.6 / 12, PITCH = RISE / RUN, ANG = Math.atan(PITCH);
const SZ0 = 3.0, SX0 = 0.2, SX1 = 0.95, SXC = (SX0 + SX1) / 2, SW = SX1 - SX0;
const yNose = (z: number) => (z - SZ0) * PITCH + RISE;
const yRail = (z: number) => yNose(z) + 0.85;
const ySoff = (z: number) => (z - SZ0) * PITCH - 0.25;
const yWain = (z: number) => (z < SZ0 ? 0.9 : 0.9 + (Math.min(z, 5.6) - SZ0) * PITCH);
const along = (z0: number, z1: number, f: (z: number) => number) => { const zc = (z0 + z1) / 2; return { zc, yc: f(zc), L: (z1 - z0) / Math.cos(ANG) }; };
const doorDeg = (d: HallwayOpts["door"], t: number) => {
  if (d === undefined) return 0;
  if (typeof d === "number") return d;
  const from = d.from ?? 0, to = d.to ?? 72, dur = d.dur ?? 0.55, tt = step(t, 30) - d.openAt;
  const k = clamp01(tt / dur), e = 1 - Math.pow(1 - k, 3);
  const settle = tt > dur ? Math.exp(-(tt - dur) * 7) * Math.sin((tt - dur) * 18) * 2.5 : 0;
  return from + (to - from) * e + settle;
};

/* ------------------------------------------------------------------ exterior: porch, front garden, street */
const Exterior: React.FC<{ eve: boolean; warmInside: boolean }> = ({ eve, warmInside }) => {
  const G = -0.18;
  const lawn = "#7FA36A", hedge = "#5F8A5A", hedgeDk = "#4E7A4E";
  const fb = (x0: number, x1: number, y0: number, y1: number, k: string) => <Pl key={k} p={[(x0 + x1) / 2, (y0 + y1) / 2, -0.15]} s={[x1 - x0, y1 - y0]} rot={[0, PI, 0]} map={tex("brick", 128, 128, P.brick, [(x1 - x0) / 0.86, (y1 - y0) / 0.52])} />;
  const r = rng(77);
  const hedgeBlobs = (x0: number, x1: number, z: number, h: number, key: string) => Array.from({ length: Math.round((x1 - x0) / 0.22) }, (_, i) => <Sph key={key + i} p={[x0 + 0.11 + i * 0.22, G + h - 0.12 + r() * 0.08, z + (r() - 0.5) * 0.06]} r={0.17 + r() * 0.05} c={i % 3 ? hedge : hedgeDk} />);
  const flowers = Array.from({ length: 14 }, (_, i) => ({ x: i < 7 ? -0.85 + i * 0.045 - r() * 0.02 : 1.2 + (i - 7) * 0.055, z: i < 7 ? -0.22 - r() * 0.22 : -0.32 - r() * 0.18, h: 0.16 + r() * 0.14, c: ["#9C7AD0", "#E86A8A", "#F2C84B", "#B48FCB"][i % 4] }));
  return (
    <group>
      {/* sky + far street */}
      <Glow p={[0, 6, -26]} s={[70, 36]} map={tex(eve ? "skyE" : "skyM", 64, 256, eve ? P.skyE : P.skyM)} />
      {eve && <Disc p={[5.5, 9, -25.5]} r={0.6} c="#F4F0DC" glow />}
      <Glow p={[0, 3.4, -12]} s={[18, 9]} map={tex(eve ? "terraceE" : "terraceM", 512, 256, eve ? P.terraceE : P.terraceM, [2, 1])} alpha />
      {[-3.2, 3.6].map((x, i) => (
        <group key={x}>
          <Cy p={[x, 0.9, -9.5]} r={0.08} h={2.2} c="#6E5A48" e={false} seg={8} />
          <Sph p={[x, 2.4, -9.5]} r={1.0} c={i ? hedgeDk : hedge} />
          <Sph p={[x + 0.6, 2.1, -9.3]} r={0.6} c={hedge} />
        </group>
      ))}
      <Pl p={[0, -0.32, -10]} s={[40, 12]} rot={[-PI / 2, 0, 0]} c="#6E6C7A" />
      {Array.from({ length: 8 }, (_, i) => <B key={i} p={[-7 + i * 2, -0.31, -7.4]} s={[1.0, 0.005, 0.1]} c="#F4F0E6" e={false} flat />)}
      <B p={[0, -0.25, -4.62]} s={[20, 0.14, 0.12]} c="#C9C5CC" e={false} />
      <Pl p={[0, G, -3.8]} s={[20, 1.6]} rot={[-PI / 2, 0, 0]} map={tex("slabs", 128, 128, P.slabs, [20 / 1.2, 1.6 / 1.2])} />
      <PostBox p={[-0.95, G, -3.75]} />
      {/* street lamp */}
      <group position={[0.55, G, -4.4]}>
        <Cy p={[0, 1.8, 0]} r={0.045} h={3.6} c="#3A3A4A" e={false} seg={10} />
        <B p={[0, 3.65, 0.12]} s={[0.06, 0.06, 0.3]} c="#3A3A4A" e={false} />
        <B p={[0, 3.6, 0.28]} s={[0.22, 0.1, 0.16]} c="#3A3A4A" />
        <Glow p={[0, 3.545, 0.28]} s={[0.18, 0.12]} rot={[PI / 2, 0, 0]} c={eve ? "#FFE2A8" : "#D8D4C8"} />
        {eve && <Pool p={[0, 0.005, 0.3]} s={[2.4, 2.4]} color={[255, 214, 150]} k={0.5} />}
      </group>
      {/* front wall + gate + hedge */}
      {([[-6, -0.5], [0.5, 6]] as [number, number][]).map(([x0, x1], i) => (
        <group key={i}>
          <B p={[(x0 + x1) / 2, G + 0.26, -3.0]} s={[x1 - x0, 0.52, 0.22]} c="#A65E4C" e={false} />
          <B p={[(x0 + x1) / 2, G + 0.55, -3.0]} s={[x1 - x0, 0.06, 0.28]} c="#C9C1B4" />
          {hedgeBlobs(x0, x1, -2.82, 1.25, "h" + i)}
        </group>
      ))}
      {[-0.52, 0.52].map((x) => (
        <group key={x}>
          <B p={[x, G + 0.42, -3.0]} s={[0.14, 0.84, 0.14]} c="#A65E4C" />
          <B p={[x, G + 0.87, -3.0]} s={[0.18, 0.06, 0.18]} c="#C9C1B4" />
          <Sph p={[x, G + 0.94, -3.0]} r={0.05} c="#C9C1B4" />
        </group>
      ))}
      <group position={[0.45, G, -3.0]} rotation={[0, -1.25, 0]}>
        <B p={[-0.43, 0.08, 0]} s={[0.86, 0.025, 0.025]} c="#2B2A3A" e={false} />
        <B p={[-0.43, 0.68, 0]} s={[0.86, 0.025, 0.025]} c="#2B2A3A" e={false} />
        {Array.from({ length: 7 }, (_, i) => <B key={i} p={[-0.06 - i * 0.12, 0.38, 0]} s={[0.014, 0.62, 0.014]} c="#2B2A3A" e={false} />)}
      </group>
      {/* garden ground + path + edging tiles + flower beds */}
      <Pl p={[-2.3, G, -1.6]} s={[3.7, 2.9]} rot={[-PI / 2, 0, 0]} c={lawn} />
      <Pl p={[1.05, G, -1.6]} s={[1.1, 2.9]} rot={[-PI / 2, 0, 0]} c={lawn} />
      <Pl p={[3.3, G, -1.6]} s={[3.4, 2.9]} rot={[-PI / 2, 0, 0]} c="#8A8A92" />
      <Pl p={[0, G + 0.003, -1.8]} s={[0.9, 2.5]} rot={[-PI / 2, 0, 0]} map={tex("mosaic", 128, 128, P.mosaic, [0.9 / 0.3, 2.5 / 0.3])} />
      {[-0.47, 0.47].map((x) => Array.from({ length: 11 }, (_, i) => <B key={x + "e" + i} p={[x, G + 0.04, -0.62 - i * 0.22]} s={[0.04, 0.08, 0.2]} c="#B5583E" />))}
      <Pl p={[-0.72, G + 0.002, -0.32]} s={[0.5, 0.34]} rot={[-PI / 2, 0, 0]} c="#5A4436" />
      <Pl p={[1.1, G + 0.002, -0.32]} s={[1.0, 0.34]} rot={[-PI / 2, 0, 0]} c="#5A4436" />
      {flowers.map((f, i) => (
        <group key={i}>
          <Cy p={[f.x, G + f.h / 2, f.z]} r={0.004} h={f.h} c="#4E7A4E" e={false} seg={6} />
          <Sph p={[f.x, G + f.h, f.z]} r={0.025} s={[1, 1.3, 1]} c={f.c} />
          <Sph p={[f.x + 0.02, G + 0.05, f.z]} r={0.035} s={[1, 0.6, 1]} c={hedge} />
        </group>
      ))}
      {/* porch step, mat-side props */}
      <B p={[0, -0.1, -0.375]} s={[1.2, 0.16, 0.45]} c="#C9C1B4" />
      <B p={[0, -0.0195, -0.375]} s={[1.21, 0.004, 0.46]} c="#D9D2C6" e={false} flat />
      <BayTree p={[0.78, G, -0.42]} seed={7} />
      <BayTree p={[-0.72, G, -0.78]} seed={11} />
      {[0.42, 0.5].map((x) => <Lathe key={x} p={[x, -0.02, -0.22]} pts={[[0, 0], [0.032, 0], [0.034, 0.12], [0.02, 0.17], [0.016, 0.2], [0, 0.2]]} c="#F4F4F8" />)}
      {[0.42, 0.5].map((x) => <Cy key={x} p={[x, 0.185, -0.22]} r={0.017} h={0.02} c="#3A6AC8" e={false} seg={10} />)}
      {/* neighbour divider + bins */}
      <B p={[1.62, G + 0.3, -1.6]} s={[0.2, 0.6, 2.9]} c="#A65E4C" e={false} />
      {hedgeBlobs(1.62 - 0.11, 1.62 + 0.11, -1.0, 1.15, "nd")}
      {hedgeBlobs(1.62 - 0.11, 1.62 + 0.11, -1.9, 1.1, "nd2")}
      {([[2.3, "#4E7A5A"], [2.75, "#2E2E3A"]] as [number, string][]).map(([x, c]) => (
        <group key={x} position={[x, G, -1.2]}>
          <B p={[0, 0.48, 0]} s={[0.4, 0.96, 0.48]} c={c} />
          <B p={[0, 0.98, 0.0]} s={[0.44, 0.05, 0.52]} c={mulHex(c, 0.8)} />
          <Cy p={[0.12, 0.05, 0.22]} r={0.05} h={0.04} rot={[0, 0, PI / 2]} c="#1C1838" />
        </group>
      ))}
      {/* FACADE (faces -z) */}
      {fb(-6, -0.45, -0.2, 5.6, "f1")}{fb(0.45, 6, -0.2, 5.6, "f2")}{fb(-0.45, 0.45, 2.05, 5.6, "f3")}
      <Pl p={[3.9, 2.7, -0.152]} s={[4.2, 5.8]} rot={[0, PI, 0]} c="#E6D9C4" />
      <Pl p={[-4.4, 2.7, -0.152]} s={[3.2, 5.8]} rot={[0, PI, 0]} c="#9FB4CC" />
      {/* door surround + canopy */}
      {[-0.52, 0.52].map((x) => <B key={x} p={[x, 1.08, -0.17]} s={[0.12, 2.2, 0.05]} c="#EEE8DE" />)}
      <B p={[0, 2.62, -0.17]} s={[1.2, 0.1, 0.05]} c="#EEE8DE" />
      <B p={[0, 2.62, -0.2]} s={[0.12, 0.14, 0.03]} c="#D9D2C6" />
      {[-0.6, 0.6].map((x) => <B key={x} p={[x, 2.55, -0.38]} s={[0.05, 0.22, 0.42]} c="#EEE8DE" />)}
      <B p={[0, 2.74, -0.43]} s={[1.4, 0.05, 0.6]} rot={[0.28, 0, 0]} c="#4A4A5E" />
      <B p={[0, 2.66, -0.72]} s={[1.42, 0.06, 0.03]} c="#EEE8DE" />
      <Disc p={[0, 2.13, -0.157]} r={0.34} c={warmInside ? "#F2CE96" : eve ? "#3E4478" : "#D8E6F2"} rot={[0, PI, 0]} glow half />
      {/* number, bell, lamp, meter box, drainpipe */}
      <Pl p={[0.66, 1.62, -0.176]} s={[0.14, 0.1]} rot={[0, PI, 0]} map={tex("num27", 96, 64, P.num27)} />
      <B p={[0.62, 1.12, -0.17]} s={[0.05, 0.08, 0.02]} c="#E8E4DC" />
      <Disc p={[0.62, 1.12, -0.181]} r={0.012} c={eve ? "#FFE2A8" : "#C9A24E"} rot={[0, PI, 0]} glow={eve} />
      <group position={[-0.66, 1.86, -0.2]}>
        <B p={[0, 0.0, 0.03]} s={[0.04, 0.06, 0.06]} c="#2B2A3A" e={false} />
        <B p={[0, 0, -0.03]} s={[0.12, 0.2, 0.1]} c="#2B2A3A" />
        <Glow p={[0, 0, -0.081]} s={[0.09, 0.16]} rot={[0, PI, 0]} c={eve ? "#FFE2A8" : "#D9DDE6"} />
        <B p={[0, 0.12, -0.03]} s={[0.14, 0.03, 0.12]} c="#2B2A3A" e={false} />
      </group>
      {eve && <LightDecal p={[-0.66, 1.35, -0.154]} size={[0.9, 1.1]} color={[255, 214, 150]} strength={0.35} kind="cone" rot={[0, PI, PI]} />}
      <B p={[1.05, 0.25, -0.22]} s={[0.4, 0.46, 0.14]} c="#EDEBE6" />
      <B p={[1.05, 0.25, -0.292]} s={[0.3, 0.006, 0.004]} c="#8D8A94" e={false} />
      <Cy p={[1.32, 2.7, -0.2]} r={0.04} h={5.8} c="#3A3A4A" e={false} seg={10} />
      {[0.6, 1.8, 3.0].map((y) => <B key={y} p={[1.32, y, -0.2]} s={[0.1, 0.03, 0.1]} c="#2B2A3A" e={false} />)}
      {/* bay window (living room) */}
      <group position={[-1.65, 0, -0.15]}>
        <B p={[0, G + 0.4, -0.25]} s={[1.5, 0.8, 0.5]} c="#A65E4C" e={false} />
        <B p={[0, 0.65, -0.26]} s={[1.6, 0.06, 0.56]} c="#EEE8DE" />
        <Glow p={[0, 1.38, -0.5]} s={[1.0, 1.36]} rot={[0, PI, 0]} c={eve ? "#F2C27A" : "#DCE8F4"} />
        {[-0.62, 0.62].map((x) => <Glow key={x} p={[x, 1.38, -0.28]} s={[0.4, 1.36]} rot={[0, PI + (x < 0 ? 0.9 : -0.9), 0]} c={eve ? "#E8B470" : "#C8D8EA"} />)}
        {[-0.5, -0.17, 0.17, 0.5].map((x) => <B key={x} p={[x, 1.38, -0.51]} s={[0.05, 1.42, 0.05]} c="#EEE8DE" />)}
        <B p={[0, 1.6, -0.51]} s={[1.05, 0.04, 0.04]} c="#EEE8DE" />
        <B p={[0, 2.1, -0.28]} s={[1.6, 0.08, 0.58]} c="#EEE8DE" />
        <B p={[0, 2.22, -0.3]} s={[1.6, 0.06, 0.6]} rot={[0.2, 0, 0]} c="#4A4A5E" />
        {[-0.42, 0.42].map((x) => <Pl key={x} p={[x, 1.32, -0.47]} s={[0.18, 1.2]} rot={[0, PI, 0]} c="#C77A6A" />)}
        <Sph p={[0.1, 0.92, -0.45]} r={0.07} c="#5F8A5A" />
      </group>
      <B p={[-1.65, 3.6, -0.17]} s={[1.0, 1.0, 0.05]} c="#EEE8DE" />
      <Glow p={[-1.65, 3.6, -0.196]} s={[0.86, 0.86]} rot={[0, PI, 0]} c={eve ? "#3A3F70" : "#C8DAEC"} />
      <B p={[0, 3.6, -0.17]} s={[0.6, 0.9, 0.05]} c="#EEE8DE" />
      <Glow p={[0, 3.6, -0.196]} s={[0.48, 0.78]} rot={[0, PI, 0]} c={eve ? "#4A4A7A" : "#C8DAEC"} />
      {/* neighbour's door (right) */}
      <B p={[2.4, 1.02, -0.16]} s={[0.9, 2.04, 0.04]} c="#B84A4A" />
      <B p={[2.4, 2.12, -0.17]} s={[1.1, 0.12, 0.05]} c="#EEE8DE" />
      <Cy p={[2.08, 1.0, -0.19]} r={0.025} h={0.03} rot={[PI / 2, 0, 0]} c="#C9A24E" e={false} />
    </group>
  );
};

/* ------------------------------------------------------------------ the set */
export const HallwaySet: React.FC<{ t: number } & HallwayOpts> = ({ t, ...o }) => {
  const light: HallLight = o.light ?? "evening";
  const eve = light === "evening";
  const W = PAL[light];
  const tint = React.useMemo(() => makeTint(light), [light]);
  const extTint = React.useMemo(() => makeTint(light, true), [light]);
  const deg = doorDeg(o.door ?? (eve ? 0 : 75), t);
  const doorRad = (deg * PI) / 180;
  const open = deg > 3;
  const pendant = o.pendant ?? eve;
  const lamp = o.lamp ?? true;
  const dadJacket = o.dadJacket ?? true, hardHat = o.hardHat ?? true, dadBoots = o.dadBoots ?? true;
  const keys = o.dadKeys ?? "bowl";
  const keysOn = keys === "bowl" || (typeof keys === "object" && step(t, 30) >= keys.dropAt);
  const keysDy = typeof keys === "object" ? (step(t, 30) - keys.dropAt < 1 / 15 ? 0.035 : 0) : 0;
  const snake = o.snake ?? eve;
  const kitchen = o.kitchenGlow ?? true;
  const [ch, cm] = o.clock ?? (eve ? [6, 12] : [7, 58]);
  const tt = step(t, 15);
  const leftUp = mulHex(W.up, 0.93), leftWain = mulHex(W.wain, 0.95);
  const mould = mixHex(W.wain, "#FFFFFF", 0.25), mouldE = mixHex(W.wain, INK, 0.45);
  const warm: [number, number, number] = [255, 214, 150];
  const r = rng(42);
  const motes = Array.from({ length: 26 }, () => [r(), r(), r(), r()]);
  const mouseSw = Math.sin(tt * 2.6) * 0.18;
  const alarmLed = (t % 2.2) < 0.12;

  const stringer = along(2.95, 5.62, (z) => yNose(z) - 0.12);
  const cap = along(2.97, 5.62, (z) => yNose(z) + 0.04);
  const rail = along(2.97, 5.62, yRail);
  const soff = along(3.25, 5.6, ySoff);
  const wallStr = along(3.0, 5.6, (z) => yNose(z) - 0.06);
  const dado2 = along(3.0, 5.6, yWain);
  const mid2 = along(3.0, 5.6, (z) => yNose(z) + 0.32);

  return (
    <TintCtx.Provider value={tint}>
      <ambientLight intensity={PI} />
      <color attach="background" args={[W.bg]} />

      {/* ============ SHELL ============ */}
      <Pl p={[0, 0, 3]} s={[1.9, 6]} rot={[-PI / 2, 0, 0]} map={tex("floor", 128, 256, P.floor, [1.9 / 0.56, 6 / 1.2])} />
      {/* left wall (x=-0.95, faces +x) with the kitchen doorway z 4.2..5.0 */}
      <Pl p={[-0.95, 1.75, 2.1]} s={[4.2, 1.7]} rot={[0, PI / 2, 0]} c={leftUp} raw />
      <Pl p={[-0.95, 1.75, 5.5]} s={[1.0, 1.7]} rot={[0, PI / 2, 0]} c={leftUp} raw />
      <Pl p={[-0.95, 2.325, 4.6]} s={[0.8, 0.55]} rot={[0, PI / 2, 0]} c={leftUp} raw />
      <Pl p={[-0.95, 0.45, 2.1]} s={[4.2, 0.9]} rot={[0, PI / 2, 0]} c={leftWain} raw />
      <Pl p={[-0.95, 0.45, 5.5]} s={[1.0, 0.9]} rot={[0, PI / 2, 0]} c={leftWain} raw />
      {/* right wall (x=+0.95, faces -x): shape planes in (z, y) */}
      <ShapePlane pts={[[0, 0], [6, 0], [6, 5], [0, 5]]} p={[0.95, 0, 0]} rot={[0, -PI / 2, 0]} c={W.up} />
      <ShapePlane pts={[[0, 0], [6, 0], [6, yWain(5.6)], [5.6, yWain(5.6)], [3.0, 0.9], [0, 0.9]]} p={[0.949, 0, 0]} rot={[0, -PI / 2, 0]} c={W.wain} />
      {/* back wall interior (z=0) around the door opening */}
      {[-0.7, 0.7].map((x) => (
        <group key={x}>
          <Pl p={[x, 1.75, 0]} s={[0.5, 1.7]} c={W.up} raw />
          <Pl p={[x, 0.45, 0]} s={[0.5, 0.9]} c={W.wain} raw />
        </group>
      ))}
      <Pl p={[0, 2.325, 0]} s={[0.9, 0.55]} c={W.up} raw />
      {/* end wall (z=6, faces -z) */}
      <Pl p={[-0.375, 1.75, 6]} s={[1.15, 1.7]} rot={[0, PI, 0]} c={W.up} raw />
      <Pl p={[-0.375, 0.45, 6]} s={[1.15, 0.9]} rot={[0, PI, 0]} c={W.wain} raw />
      <Pl p={[SXC, 2.5, 6]} s={[SW, 5.0]} rot={[0, PI, 0]} c={W.up} raw />
      {/* ceiling + stairwell */}
      <Pl p={[0, 2.6, 1.65]} s={[1.9, 3.3]} rot={[PI / 2, 0, 0]} c={W.ceil} raw />
      <Pl p={[-0.375, 2.6, 4.65]} s={[1.15, 2.7]} rot={[PI / 2, 0, 0]} c={W.ceil} raw />
      <B p={[SX0, 2.725, 4.65]} s={[0.04, 0.25, 2.7]} c={W.trim} raw e={false} />
      <B p={[SXC, 2.725, 3.3]} s={[SW, 0.25, 0.04]} c={W.trim} raw e={false} />
      <B p={[SX0, 3.95, 4.65]} s={[0.03, 2.2, 2.7]} c={W.up} raw e={false} />
      <Pl p={[SXC, 5.0, 4.65]} s={[SW, 2.7]} rot={[PI / 2, 0, 0]} c={mulHex(W.ceil, 0.8)} raw />
      {/* skirting */}
      <B p={[-0.94, 0.05, 2.1]} s={[0.02, 0.1, 4.2]} c={W.trim} raw />
      <B p={[-0.94, 0.05, 5.5]} s={[0.02, 0.1, 1.0]} c={W.trim} raw />
      <B p={[0.94, 0.05, 1.5]} s={[0.02, 0.1, 3.0]} c={W.trim} raw />
      {[-0.7, 0.7].map((x) => <B key={x} p={[x, 0.05, 0.01]} s={[0.5, 0.1, 0.02]} c={W.trim} raw />)}
      <B p={[0.04, 0.05, 5.99]} s={[0.32, 0.1, 0.02]} c={W.trim} raw />
      {/* dado rail */}
      <B p={[-0.938, 0.9, 2.1]} s={[0.025, 0.04, 4.2]} c={W.trim} raw />
      <B p={[-0.938, 0.9, 5.5]} s={[0.025, 0.04, 1.0]} c={W.trim} raw />
      <B p={[0.938, 0.9, 1.5]} s={[0.025, 0.04, 3.0]} c={W.trim} raw />
      <B p={[0.938, dado2.yc, dado2.zc]} s={[0.025, 0.04, dado2.L]} rot={[-ANG, 0, 0]} c={W.trim} raw />
      <B p={[0.938, mid2.yc, mid2.zc]} s={[0.02, 0.025, mid2.L * 0.96]} rot={[-ANG, 0, 0]} c={mould} raw e={mouldE} />
      {[-0.7, 0.7].map((x) => <B key={x} p={[x, 0.9, 0.012]} s={[0.5, 0.04, 0.025]} c={W.trim} raw />)}
      <B p={[-0.375, 0.9, 5.988]} s={[1.15, 0.04, 0.025]} c={W.trim} raw />
      {/* picture rail + cornice */}
      <B p={[-0.942, 2.38, 3]} s={[0.015, 0.025, 6]} c={W.trim} raw e={false} />
      <B p={[0.942, 2.38, 3]} s={[0.015, 0.025, 6]} c={W.trim} raw e={false} />
      {[-0.75, 0.75].map((x) => <B key={x} p={[x, 2.38, 0.008]} s={[0.4, 0.025, 0.015]} c={W.trim} raw e={false} />)}
      <B p={[-0.93, 2.565, 3]} s={[0.04, 0.07, 6]} c={W.trim} raw e={mouldE} />
      <B p={[-0.9, 2.585, 3]} s={[0.05, 0.03, 6]} c={W.trim} raw e={false} />
      <B p={[0.93, 2.565, 1.65]} s={[0.04, 0.07, 3.3]} c={W.trim} raw e={mouldE} />
      <B p={[0, 2.565, 0.02]} s={[1.9, 0.07, 0.04]} c={W.trim} raw e={mouldE} />
      <B p={[-0.375, 2.565, 5.98]} s={[1.15, 0.07, 0.04]} c={W.trim} raw e={mouldE} />
      {/* wainscot panel mouldings */}
      {[0.35, 0.95, 1.55, 2.15, 2.75, 3.35, 3.9, 5.5].map((z) => <Frame key={"l" + z} p={[-0.944, 0.47, z]} rot={[0, PI / 2, 0]} w={0.48} h={0.58} t={0.022} d={0.01} c={mould} raw e={mouldE} />)}
      {[0.35, 0.95, 1.55, 2.15, 2.7].map((z) => <Frame key={"r" + z} p={[0.944, 0.47, z]} rot={[0, -PI / 2, 0]} w={0.48} h={0.58} t={0.022} d={0.01} c={mould} raw e={mouldE} />)}
      {[-0.7, 0.7].map((x) => <Frame key={"b" + x} p={[x, 0.47, 0.006]} w={0.36} h={0.58} t={0.022} d={0.01} c={mould} raw e={mouldE} />)}
      <Frame p={[-0.375, 0.47, 5.994]} rot={[0, PI, 0]} w={0.5} h={0.58} t={0.022} d={0.01} c={mould} raw e={mouldE} />
      {/* AO strips + wall gradients */}
      <Shade p={[-0.8, 0.003, 3]} s={[6, 0.3]} k={0.3} rot={[-PI / 2, 0, PI / 2]} />
      <Shade p={[0.8, 0.003, 1.5]} s={[3, 0.3]} k={0.3} rot={[-PI / 2, 0, -PI / 2]} />
      <Shade p={[0, 0.003, 0.15]} s={[1.9, 0.3]} k={0.3} rot={[-PI / 2, 0, 0]} />
      <Shade p={[-0.375, 0.003, 5.85]} s={[1.15, 0.3]} k={0.3} rot={[-PI / 2, 0, PI]} />
      <Shade p={[-0.946, 2.35, 3]} s={[6, 0.5]} k={0.25} rot={[0, PI / 2, 0]} />
      <Shade p={[0.946, 2.35, 1.65]} s={[3.3, 0.5]} k={0.25} rot={[0, -PI / 2, 0]} />
      <Shade p={[0, 2.35, 0.004]} s={[1.9, 0.5]} k={0.22} />
      <Shade p={[-0.946, 0.25, 3]} s={[6, 0.5]} k={0.12} rot={[0, PI / 2, PI]} />
      <Shade p={[0.946, 1.2, 4.6]} s={[3.2, 2.6]} k={0.35} rot={[0, -PI / 2, PI]} kind="lin" />

      {/* ============ RUNNER RUG + DOORMAT + floor clutter ============ */}
      <Pl p={[-0.225, 0.004, 3.0]} s={[0.8, 4.5]} rot={[-PI / 2, 0, 0]} map={tex("runner", 128, 640, P.runner)} />
      <Shade p={[-0.225, 0.0035, 3.0]} s={[0.92, 4.62]} k={0.25} kind="rad" rot={[-PI / 2, 0, 0]} />
      <Cy p={[-0.225, 0.007, 1.02]} r={0.014} h={0.62} rot={[0, 0, PI / 2]} c="#8E4E5A" e={false} seg={10} />
      <group position={[0.175, 0.005, 0.75]} rotation={[0, PI / 4, 0]}>
        <mesh rotation={[-PI / 2 + 0.9, 0, 0]} position={[0, 0.02, 0.0]}>
          <circleGeometry args={[0.1, 3, -PI / 2 - PI / 3, PI * 2]} />
          <meshLambertMaterial color={tint("#6E3A44")} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <B p={[0, 0.007, 0.32]} s={[0.8, 0.014, 0.46]} c="#B08A5A" map={tex("coir", 128, 80, P.coir)} e={INKB} />
      {!eve && [[-0.12, 0.3, 0.3], [0.1, 0.36, -0.4]].map(([x, z, a], i) => <B key={i} p={[x, 0.016, z]} rot={[0, a, 0]} s={[0.16, 0.003, 0.1]} c={i ? "#E9DCC8" : "#F4F0E6"} e={INKB} />)}
      {/* stray sock + hair bobble (sister) */}
      <group position={[-0.05, 0.008, 3.55]} rotation={[0, 0.7, 0]}>
        <RB p={[0, 0.01, 0]} s={[0.13, 0.02, 0.05]} r={0.009} c="#F2A6C8" hull={0.003} />
        <RB p={[0.06, 0.012, 0.02]} s={[0.05, 0.022, 0.05]} r={0.01} c="#F2A6C8" />
        {[-0.03, 0.0].map((x) => <B key={x} p={[x, 0.021, 0]} s={[0.012, 0.002, 0.05]} c="#FFFFFF" e={false} />)}
      </group>
      <Torus p={[-0.4, 0.01, 2.9]} r={0.016} tube={0.005} c="#E86AA0" rot={[PI / 2, 0, 0]} />
      <Sph p={[-0.38, 0.013, 2.89]} r={0.01} c="#F7E27A" /><Sph p={[-0.385, 0.013, 2.915]} r={0.01} c="#F7E27A" />

      {/* ============ FRONT DOOR + frame + fanlight ============ */}
      {[-0.455, 0.455].map((x) => <B key={x} p={[x, 1.025, -0.075]} s={[0.01, 2.05, 0.15]} c={W.trim} raw e={false} />)}
      <B p={[0, 2.055, -0.075]} s={[0.92, 0.01, 0.15]} c={W.trim} raw e={false} />
      <B p={[0, 0.012, -0.07]} s={[0.92, 0.024, 0.18]} c="#C9B79A" />
      {[-0.49, 0.49].map((x) => <B key={x} p={[x, 1.06, 0.012]} s={[0.07, 2.12, 0.025]} c={W.trim} raw />)}
      <B p={[0, 2.085, 0.012]} s={[1.05, 0.07, 0.025]} c={W.trim} raw />
      <Disc p={[0, 2.13, 0.003]} r={0.34} c={W.fan} glow half />
      <Torus p={[0, 2.13, 0.01]} r={0.35} tube={0.016} c={W.trim} arc={PI} raw />
      <B p={[0, 2.135, 0.01]} s={[0.72, 0.025, 0.02]} c={W.trim} raw />
      {[0.4, 0.8, 1.2, 1.57, 1.94, 2.34, 2.74].map((a) => <B key={a} p={[Math.cos(a) * 0.17, 2.14 + Math.sin(a) * 0.17, 0.008]} rot={[0, 0, a]} s={[0.34, 0.01, 0.008]} c={W.trim} raw e={false} />)}
      <Disc p={[0, 2.14, 0.012]} r={0.05} c={W.trim} half />
      {/* the door slab (hinge +x, opens toward +z) */}
      <group position={[0.45, 0, -0.03]} rotation={[0, doorRad, 0]}>
        <B p={[-0.45, 1.02, 0]} s={[0.9, 2.04, 0.045]} c="#3F5E78" />
        {/* interior face (+z) */}
        <Glow p={[-0.45, 1.53, 0.0245]} s={[0.56, 0.54]} c={W.glass} map={tex("frost", 64, 64, P.frost)} />
        <Frame p={[-0.45, 1.53, 0.03]} w={0.62} h={0.6} t={0.032} d={0.012} c="#4A6C88" />
        <B p={[-0.45, 1.53, 0.026]} rot={[0, 0, PI / 4]} s={[0.7, 0.008, 0.004]} c="#2B3A4A" e={false} />
        <B p={[-0.45, 1.53, 0.026]} rot={[0, 0, -PI / 4]} s={[0.7, 0.008, 0.004]} c="#2B3A4A" e={false} />
        {[[-0.25, 0.33], [-0.65, 0.33], [-0.25, 0.82], [-0.65, 0.82]].map(([x, y]) => (
          <group key={x + "_" + y}>
            <B p={[x, y, 0.024]} s={[0.28, 0.38, 0.004]} c={mulHex("#3F5E78", 0.86)} e={false} />
            <Frame p={[x, y, 0.027]} w={0.32} h={0.42} t={0.022} d={0.01} c="#4A6C88" />
          </group>
        ))}
        <B p={[-0.45, 1.14, 0.027]} s={[0.3, 0.07, 0.008]} c="#C9A24E" />
        <B p={[-0.45, 1.14, 0.032]} s={[0.24, 0.02, 0.003]} c="#2B2A3A" e={false} />
        <Cy p={[-0.8, 1.0, 0.03]} r={0.036} h={0.012} rot={[PI / 2, 0, 0]} c="#C9A24E" />
        <Sph p={[-0.8, 1.0, 0.058]} r={0.032} c="#D9B65A" hull={0.06} />
        <Cy p={[-0.8, 1.22, 0.033]} r={0.03} h={0.02} rot={[PI / 2, 0, 0]} c="#C9A24E" />
        <B p={[-0.8, 1.22, 0.047]} s={[0.012, 0.035, 0.012]} c="#B8923E" e={false} />
        <Cy p={[-0.45, 1.93, 0.03]} r={0.013} h={0.02} rot={[PI / 2, 0, 0]} c="#C9A24E" />
        <Disc p={[-0.45, 1.93, 0.0405]} r={0.006} c="#2B2A3A" />
        {[0.25, 1.0, 1.8].map((y) => <B key={y} p={[-0.004, y, 0.022]} s={[0.012, 0.09, 0.008]} c="#C9A24E" e={false} />)}
        <group position={[-0.2, 1.04, 0.026]} rotation={[0, 0, 0.08]}>
          <Pl p={[0, 0, 0]} s={[0.1, 0.13]} map={tex("note", 96, 128, P.note)} />
          <B p={[0, 0.06, 0.001]} s={[0.04, 0.012, 0.002]} c="#F4F0E6" e={false} flat />
        </group>
        {/* exterior face (-z) */}
        <Glow p={[-0.45, 1.53, -0.0245]} s={[0.56, 0.54]} rot={[0, PI, 0]} c={pendant ? "#F2CE96" : eve ? "#4A5080" : "#D8E6F2"} map={tex("frost", 64, 64, P.frost)} />
        <Frame p={[-0.45, 1.53, -0.03]} rot={[0, PI, 0]} w={0.62} h={0.6} t={0.032} d={0.012} c="#4A6C88" />
        {[[-0.25, 0.33], [-0.65, 0.33], [-0.25, 0.82], [-0.65, 0.82]].map(([x, y]) => <Frame key={"x" + x + y} p={[x, y, -0.027]} rot={[0, PI, 0]} w={0.32} h={0.42} t={0.022} d={0.01} c="#4A6C88" />)}
        <B p={[-0.45, 1.14, -0.027]} s={[0.3, 0.07, 0.008]} c="#C9A24E" />
        <Torus p={[-0.45, 1.72, -0.035]} r={0.05} tube={0.008} c="#D9B65A" />
        <Sph p={[-0.8, 1.0, -0.058]} r={0.032} c="#D9B65A" hull={0.06} />
        <Cy p={[-0.8, 1.22, -0.033]} r={0.024} h={0.02} rot={[PI / 2, 0, 0]} c="#C9A24E" />
      </group>
      {/* door chain on the latch-side frame */}
      <B p={[-0.5, 1.45, 0.03]} s={[0.025, 0.07, 0.012]} c="#C9A24E" />
      <Tube pts={[[-0.5, 1.43, 0.04], [-0.49, 1.33, 0.05], [-0.47, 1.26, 0.05]]} r={0.003} c="#B8923E" seg={12} />
      <Sph p={[-0.47, 1.25, 0.05]} r={0.008} c="#C9A24E" />
      {snake && (
        open
          ? <DraughtSnake pts={[[-0.48, 0.04, 0.1], [-0.65, 0.04, 0.07], [-0.85, 0.04, 0.09], [-0.9, 0.04, 0.2]]} />
          : <DraughtSnake pts={[[0.31, 0.04, 0.09], [0.1, 0.04, 0.085], [-0.1, 0.04, 0.09], [-0.31, 0.04, 0.085]]} />
      )}
      {/* switch + doorbell chime box (back wall, left of the door) */}
      <B p={[-0.64, 1.1, 0.006]} s={[0.08, 0.08, 0.012]} c="#E8E4DC" />
      <B p={[-0.64, 1.1, 0.014]} s={[0.022, 0.036, 0.006]} c="#D2CCC2" e={false} />
      <B p={[-0.66, 1.98, 0.02]} s={[0.15, 0.09, 0.04]} c="#E8E4DC" />
      {[-0.03, 0, 0.03].map((x) => <B key={x} p={[-0.66 + x, 1.98, 0.041]} s={[0.008, 0.05, 0.002]} c="#8D8A94" e={false} flat />)}
      <Tube pts={[[-0.66, 1.935, 0.02], [-0.66, 1.75, 0.008], [-0.62, 1.6, 0.006]]} r={0.003} c="#F4F0E6" seg={10} />

      {/* ============ EXTERIOR ============ */}
      <TintCtx.Provider value={extTint}>
        <Exterior eve={eve} warmInside={pendant} />
      </TintCtx.Provider>

      {/* ============ LEFT WALL: umbrella stand, art, coats, hats, shoes, bags ============ */}
      <group position={[-0.8, 0, 0.36]}>
        <Cy p={[0, 0.24, 0]} r={0.09} r2={0.1} h={0.48} c="#5B8FD9" open />
        <Cy p={[0, 0.01, 0]} r={0.09} h={0.02} c="#4A78B8" />
        {[0.12, 0.36].map((y) => <Torus key={y} p={[0, y, 0]} r={0.096} tube={0.006} c="#F4F0E6" rot={[PI / 2, 0, 0]} />)}
        <Umbrella p={[-0.03, 0.02, -0.02]} rot={[0.12, 0, 0.1]} c="#D9534A" />
        <Umbrella p={[0.03, 0.02, 0.01]} rot={[-0.1, 1.2, -0.12]} c="#2B3A6A" />
        <Umbrella p={[0.0, 0.02, 0.04]} rot={[0.16, 2.4, 0.05]} c="#E8D9F0" dots />
      </group>
      <OnL z={0.32} y={1.5}><Pic w={0.2} h={0.26} fc="#F4F0E6" img="hands" mat="#FDFBF4" /></OnL>
      {/* coat rail + hooks */}
      <B p={[-0.932, 1.65, 1.4]} s={[0.036, 0.09, 1.6]} c="#B48A66" e={INKB} />
      <Shade p={[-0.947, 1.57, 1.4]} s={[1.65, 0.16]} k={0.3} rot={[0, PI / 2, 0]} />
      {[0.7, 0.98, 1.26, 1.54, 1.82, 2.1].map((z) => (
        <group key={z}>
          <Cy p={[-0.91, 1.65, z]} r={0.014} h={0.012} rot={[0, 0, PI / 2]} c="#C9A24E" e={false} seg={10} />
          <Cy p={[-0.875, 1.63, z]} r={0.006} h={0.07} rot={[0, 0, PI / 2]} c="#C9A24E" e={false} seg={8} />
          <Sph p={[-0.84, 1.645, z]} r={0.01} c="#D9B65A" />
        </group>
      ))}
      {/* hook 1: compact umbrella by its loop */}
      <group position={[-0.86, 1.63, 0.7]}>
        <Tube pts={[[0.02, 0.0, 0], [0.005, -0.05, 0.012], [-0.005, -0.1, 0]]} r={0.003} c="#2B2A3A" seg={10} />
        <RB p={[-0.01, -0.27, 0]} s={[0.05, 0.3, 0.05]} r={0.02} c="#3A5A8A" hull={0.004} />
        <B p={[-0.01, -0.22, 0]} s={[0.055, 0.02, 0.055]} c="#2B3A6A" e={false} />
        <Cy p={[-0.01, -0.44, 0]} r={0.016} h={0.05} c="#2B2A3A" e={false} seg={10} />
      </group>
      <Coat p={[-0.84, 1.635, 0.98]} len={0.55} w={0.34} th={0.11} c="#F2C84B" kind="rain" />
      <Coat p={[-0.84, 1.635, 1.26]} len={0.62} w={0.4} th={0.12} c="#2F7F7A" kind="track" />
      {dadJacket && <Coat p={[-0.84, 1.635, 1.54]} len={0.78} w={0.48} th={0.14} c="#8A5A3C" kind="work" collar="#5E3B28" />}
      {/* hook 5: knitted scarf */}
      <group position={[-0.86, 1.63, 1.82]} rotation={[0, -0.4, 0]}>
        {[[-0.05, 0.62, 0.05], [0.04, 0.5, -0.04]].map(([z, len, rz], i) => (
          <group key={i}>
            <RB p={[0.0, -len / 2, z]} rot={[rz, 0, 0]} s={[0.04, len, 0.12]} r={0.015} c={i ? "#C95A5A" : "#D96A6A"} hull={0.004} />
            {[0.25, 0.5, 0.75].map((f) => <B key={f} p={[0.0, -len * f, z + (rz * len * (f - 0.5))]} s={[0.044, 0.025, 0.122]} c="#F4F0E6" e={false} />)}
            {Array.from({ length: 5 }, (_, k) => <B key={k} p={[0.0, -len - 0.03, z - 0.05 + k * 0.025]} s={[0.012, 0.06, 0.008]} c="#D96A6A" e={false} />)}
          </group>
        ))}
      </group>
      {/* hook 6: tote bag with a leek */}
      <group position={[-0.86, 1.63, 2.1]} rotation={[0, -0.3, 0]}>
        <Tube pts={[[0.0, 0, 0], [-0.02, -0.1, -0.1], [-0.035, -0.2, -0.13]]} r={0.006} c="#D9CCB0" seg={10} />
        <Tube pts={[[0.0, 0, 0], [-0.02, -0.1, 0.1], [-0.035, -0.2, 0.13]]} r={0.006} c="#D9CCB0" seg={10} />
        <RB p={[-0.04, -0.38, 0]} s={[0.06, 0.36, 0.32]} r={0.02} c="#EFE3C8" hull={0.004} />
        <Disc p={[-0.008, -0.38, 0]} r={0.07} c="#5BA6E0" rot={[0, PI / 2, 0]} />
        <Sph p={[-0.007, -0.37, 0.02]} r={0.028} s={[0.2, 1, 1]} c="#F2C84B" />
        <Cy p={[-0.04, -0.15, 0.08]} r={0.014} h={0.18} rot={[0.25, 0, 0]} c="#F4F0E6" seg={10} />
        <Cy p={[-0.04, -0.03, 0.11]} r={0.016} r2={0.03} h={0.1} rot={[0.25, 0, 0]} c="#5F9A4A" seg={10} />
      </group>
      {/* hat shelf above the hooks */}
      <B p={[-0.83, 1.98, 1.4]} s={[0.24, 0.025, 1.6]} c="#B48A66" e={INKB} />
      {[0.7, 1.4, 2.1].map((z) => <B key={z} p={[-0.93, 1.92, z]} s={[0.03, 0.1, 0.03]} rot={[0, 0, 0]} c="#9A7254" e={INKB} />)}
      <Shade p={[-0.947, 1.9, 1.4]} s={[1.65, 0.14]} k={0.3} rot={[0, PI / 2, 0]} />
      <group position={[-0.82, 1.993, 0.85]}>
        <Lathe pts={[[0, 0], [0.09, 0], [0.092, 0.04], [0.08, 0.1], [0.05, 0.14], [0, 0.155]]} c="#7FB7A8" hull={0.06} />
        <Torus p={[0, 0.02, 0]} r={0.092} tube={0.014} c="#5E9A8A" rot={[PI / 2, 0, 0]} />
        <Sph p={[0, 0.17, 0]} r={0.035} c="#E8E4DC" hull={0.06} />
      </group>
      <RB p={[-0.79, 2.006, 1.15]} rot={[0, 0.3, 0]} s={[0.1, 0.02, 0.14]} r={0.008} c="#4E5A6A" />
      <RB p={[-0.77, 2.016, 1.18]} rot={[0, -0.2, 0]} s={[0.1, 0.02, 0.14]} r={0.008} c="#5E6A7A" />
      {hardHat && (
        <group position={[-0.82, 1.993, 1.48]}>
          <Cy p={[0, 0.008, 0]} r={0.16} h={0.012} c="#E8B83A" />
          <Lathe pts={[[0, 0.01], [0.12, 0.01], [0.12, 0.05], [0.105, 0.11], [0.07, 0.15], [0, 0.165]]} c="#F2C84B" hull={0.05} />
          <B p={[0, 0.14, 0]} s={[0.024, 0.04, 0.2]} rot={[0, 0, 0]} c="#E8B83A" e={false} />
          <B p={[0.1, 0.07, 0]} s={[0.01, 0.03, 0.06]} c="#F4F0E6" e={false} />
        </group>
      )}
      <group position={[-0.82, 1.993, 1.95]}>
        <Sph p={[0, 0.02, 0]} r={0.12} s={[1.05, 0.85, 1.3]} c="#5BA6E0" hull={0.04} />
        {[-0.05, 0, 0.05].map((z) => <B key={z} p={[0, 0.115, z]} s={[0.12, 0.012, 0.022]} c="#1C1838" e={false} />)}
        <Tube pts={[[0.05, -0.03, 0.1], [0.12, -0.09, 0.1], [0.13, -0.16, 0.06]]} r={0.005} c="#2B2A3A" seg={10} />
        <B p={[0.13, -0.17, 0.06]} s={[0.02, 0.02, 0.02]} c="#2B2A3A" e={false} />
      </group>
      {/* shoe rack under the coats */}
      <group position={[-0.805, 0, 1.33]}>
        {[-0.65, 0.65].map((z) => <B key={z} p={[0, 0.25, z]} s={[0.29, 0.5, 0.025]} c="#B48A66" e={INKB} />)}
        <B p={[0, 0.5, 0]} s={[0.3, 0.025, 1.33]} c="#B48A66" e={INKB} />
        {[0.06, 0.27].map((y) => Array.from({ length: 4 }, (_, i) => <B key={y + "s" + i} p={[-0.11 + i * 0.073, y, 0]} s={[0.05, 0.015, 1.28]} c="#C69A74" e={INKB} />))}
        <Shade p={[0, 0.003, 0]} s={[0.42, 1.45]} k={0.45} kind="rad" rot={[-PI / 2, 0, 0]} />
        <Lathe p={[0.0, 0.512, -0.45]} pts={[[0, 0], [0.04, 0], [0.04, 0.025], [0, 0.025]]} c="#2B2A3A" />
        <RB p={[0.03, 0.525, -0.3]} s={[0.04, 0.025, 0.1]} r={0.008} c="#7A5A44" />
        <B p={[0.0, 0.516, 0.35]} s={[0.04, 0.006, 0.28]} rot={[0, 0.3, 0]} c="#C9A24E" />
      </group>
      {dadBoots && <ShoePair p={[-0.81, 0.068, 0.82]} kind="boot" c="#6E4A30" />}
      <ShoePair p={[-0.81, 0.068, 1.12]} kind="school" c="#2B2A3A" />
      <ShoePair p={[-0.81, 0.068, 1.42]} kind="sneaker" c="#F4F0F4" c2="#F4F0F4" />
      <ShoePair p={[-0.81, 0.068, 1.75]} kind="trainer" c="#8D8A94" c2="#E9E2D6" />
      <ShoePair p={[-0.81, 0.278, 0.82]} kind="light" c="#F2A6C8" c2="#FFFFFF" t={tt} />
      <ShoePair p={[-0.81, 0.278, 1.12]} kind="slipper" c="#B48FCB" c2="#F4F0F4" />
      <ShoePair p={[-0.81, 0.278, 1.42]} kind="flip" c="#5BA6E0" c2="#F2C84B" />
      <ShoePair p={[-0.81, 0.278, 1.72]} kind="sandal" c="#E86AA0" c2="#F4E9D8" />
      <Shoe p={[-0.62, 0, 2.08]} ry={0.3} kind="welly" c="#3FA36A" c2="#2B3A2E" />
      <Shoe p={[-0.55, 0.045, 1.98]} ry={1.2} rz={PI / 2 - 0.1} kind="welly" c="#3FA36A" c2="#2B3A2E" />
      {(o.yourBag ?? true) && <Backpack p={[-0.5, 0, 2.18]} rot={[0, 0.9, -0.2]} c="#4F6FB0" c2="#5BA6E0" />}
      {(o.sisterBag ?? true) && <Backpack p={[-0.42, 0, 1.92]} rot={[0, 2.3, 0.15]} c="#B48FCB" c2="#F2A6C8" bunny t={t} />}
      <Shade p={[-0.5, 0.004, 2.05]} s={[0.6, 0.6]} k={0.35} kind="rad" rot={[-PI / 2, 0, 0]} />
      {/* socket + radiator + scooter */}
      <OnL z={2.15} y={0.25}><B p={[0, 0, 0.006]} s={[0.14, 0.08, 0.012]} c="#E8E4DC" />{[-0.035, 0.035].map((x) => <B key={x} p={[x, 0, 0.013]} s={[0.022, 0.03, 0.002]} c="#9E9890" e={false} flat />)}</OnL>
      <group position={[-0.95, 0, 2.62]}>
        <B p={[0.075, 0.4, 0]} s={[0.05, 0.55, 0.64]} c="#E6E1DA" />
        {Array.from({ length: 11 }, (_, i) => <B key={i} p={[0.105, 0.4, -0.28 + i * 0.056]} s={[0.012, 0.5, 0.03]} c="#EDE9E3" e={mixHex("#E6E1DA", INK, 0.35)} />)}
        <B p={[0.075, 0.68, 0]} s={[0.07, 0.015, 0.64]} c="#DAD5CE" />
        {[-0.34, 0.34].map((z) => (
          <group key={z}>
            <Cy p={[0.075, 0.1, z]} r={0.014} h={0.2} c="#C9CCD6" e={false} seg={8} />
            <Cy p={[0.075, 0.2, z]} r={0.025} h={0.05} c={z < 0 ? "#F4F0F4" : "#C9CCD6"} seg={12} />
            <Cy p={[0.075, 0.24, z]} r={0.018} h={0.03} c="#F4F0F4" e={false} seg={10} />
          </group>
        ))}
        {[-0.2, 0.2].map((z) => <B key={z} p={[0.035, 0.66, z]} s={[0.04, 0.03, 0.03]} c="#C9CCD6" e={false} />)}
        <Shade p={[0.005, 0.4, 0]} rot={[0, PI / 2, 0]} s={[0.8, 0.75]} k={0.2} kind="rad" />
      </group>
      <Scooter p={[-0.74, 0, 2.6]} ry={-PI / 2} lean={0.12} />
      {/* thermostat, chalkboard, calendar, little shelf */}
      <OnL z={3.02} y={1.5}>
        <RB p={[0, 0, 0.012]} s={[0.09, 0.09, 0.024]} r={0.008} c="#EDEBE6" hull={0.003} />
        <Cy p={[0, -0.005, 0.03]} r={0.025} h={0.012} rot={[PI / 2, 0, 0]} c="#C9CCD6" />
        <Glow p={[0, 0.03, 0.0245]} s={[0.04, 0.014]} c={eve ? "#F2A03A" : "#7CF29A"} />
      </OnL>
      <OnL z={3.4} y={1.32}>
        <B p={[0, 0, 0.01]} s={[0.34, 0.26, 0.02]} c="#B48A66" e={INKB} />
        <Pl p={[0, 0, 0.0205]} s={[0.3, 0.22]} map={tex("chalk", 128, 96, P.chalk)} />
        <B p={[0, -0.14, 0.03]} s={[0.32, 0.015, 0.04]} c="#B48A66" e={INKB} />
        <B p={[-0.06, -0.128, 0.03]} s={[0.04, 0.008, 0.008]} c="#F4F0E6" e={false} />
        <B p={[0.0, -0.128, 0.035]} s={[0.03, 0.008, 0.008]} c="#F4A6C0" e={false} />
        <B p={[0.08, -0.123, 0.03]} s={[0.06, 0.02, 0.025]} c="#3A3640" />
      </OnL>
      <OnL z={3.85} y={1.5}>
        <Pl p={[0, 0, 0.004]} s={[0.24, 0.36]} map={tex("calendar", 128, 192, P.calendar)} />
        <Sph p={[0, 0.19, 0.008]} r={0.007} c="#8D8A94" />
        <Shade p={[0.01, -0.01, 0.001]} s={[0.3, 0.42]} k={0.22} kind="rad" />
      </OnL>
      <OnL z={3.85} y={1.97}>
        <B p={[0, 0, 0.08]} s={[0.36, 0.022, 0.16]} c="#B48A66" e={INKB} />
        {[-0.13, 0.13].map((x) => <B key={x} p={[x, -0.05, 0.03]} s={[0.02, 0.08, 0.05]} c="#9A7254" e={INKB} />)}
        <group position={[0.07, 0.011, 0.08]}>
          <Sph p={[0, 0.04, 0]} r={0.04} s={[1, 1, 0.85]} c="#F4F0E6" hull={0.06} />
          <Sph p={[0, 0.1, 0.01]} r={0.03} c="#F4F0E6" hull={0.06} />
          {[-0.016, 0.016].map((x) => <mesh key={x} position={[x, 0.128, 0.01]}><coneGeometry args={[0.01, 0.022, 6]} /><meshLambertMaterial color={tint("#F4F0E6")} /></mesh>)}
          <Sph p={[0.015, 0.03, 0.03]} r={0.012} s={[1, 1, 0.3]} c="#5B8FD9" />
          <Sph p={[-0.02, 0.055, 0.03]} r={0.009} s={[1, 1, 0.3]} c="#5B8FD9" />
          <Torus p={[-0.04, 0.02, -0.01]} r={0.025} tube={0.006} c="#F4F0E6" arc={PI} rot={[PI / 2, 0, 0.6]} />
        </group>
        <group position={[-0.08, 0.011, 0.08]}>
          <Lathe pts={[[0, 0], [0.03, 0], [0.038, 0.06], [0, 0.06]]} c="#D9886A" />
          {Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return <Sph key={i} p={[Math.cos(a) * 0.03, 0.085 + (i % 2) * 0.02, Math.sin(a) * 0.03]} r={0.026} s={[1, 0.6, 1]} c={i % 2 ? "#5F8A5A" : "#6E9A62"} />; })}
          <Tube pts={[[0.03, 0.06, 0.02], [0.05, -0.02, 0.05], [0.045, -0.12, 0.06]]} r={0.004} c="#5F8A5A" seg={10} />
          {[-0.04, -0.08, -0.11].map((y) => <Sph key={y} p={[0.048, y, 0.058]} r={0.012} s={[1, 0.5, 1]} c="#6E9A62" />)}
        </group>
      </OnL>

      {/* ============ KITCHEN DOORWAY + warm stub ============ */}
      {[4.165, 5.035].map((z) => <B key={z} p={[-0.94, 1.06, z]} s={[0.025, 2.12, 0.07]} c={W.trim} raw />)}
      <B p={[-0.94, 2.085, 4.6]} s={[0.025, 0.07, 0.94]} c={W.trim} raw />
      {[4.2, 5.0].map((z) => <B key={"rv" + z} p={[-1.0, 1.025, z]} s={[0.1, 2.05, 0.01]} c={W.trim} raw e={false} />)}
      <B p={[-1.0, 2.055, 4.6]} s={[0.1, 0.01, 0.8]} c={W.trim} raw e={false} />
      <B p={[-1.0, 0.006, 4.6]} s={[0.12, 0.012, 0.8]} c="#B48A66" />
      <group>
        <Pl p={[-1.8, 0.001, 4.6]} s={[1.6, 2.0]} rot={[-PI / 2, 0, 0]} map={tex("kfloor", 64, 64, P.kfloor, [1.6 / 0.6, 2.0 / 0.6])} />
        <Pl p={[-2.6, 1.3, 4.6]} s={[2.0, 2.6]} rot={[0, PI / 2, 0]} c={W.kitWall} raw />
        <Pl p={[-1.8, 1.3, 3.6]} s={[1.6, 2.6]} c={W.kitSide} raw />
        <Pl p={[-1.8, 1.3, 5.6]} s={[1.6, 2.6]} rot={[0, PI, 0]} c={W.kitSide} raw />
        <Pl p={[-1.8, 2.6, 4.6]} s={[1.6, 2.0]} rot={[PI / 2, 0, 0]} c={W.kitCeil} raw />
        <B p={[-2.3, 0.44, 4.5]} s={[0.6, 0.88, 1.5]} c="#8FA3A0" />
        {[4.05, 4.5, 4.95].map((z) => <B key={z} p={[-1.998, 0.58, z]} s={[0.012, 0.02, 0.14]} c="#D8D0C4" e={false} />)}
        <B p={[-2.3, 0.9, 4.5]} s={[0.64, 0.04, 1.54]} c="#E9E3D7" />
        <Glow p={[-2.59, 1.55, 4.5]} s={[0.7, 0.6]} rot={[0, PI / 2, 0]} c={W.kitWin} />
        <Frame p={[-2.585, 1.55, 4.5]} rot={[0, PI / 2, 0]} w={0.76} h={0.66} t={0.04} d={0.02} c="#F1ECE2" />
        <Pl p={[-2.57, 1.38, 4.5]} s={[0.78, 0.26]} rot={[0, PI / 2, 0]} c="#E8A0A0" />
        <Lathe p={[-2.3, 0.92, 4.15]} pts={[[0, 0], [0.07, 0], [0.08, 0.1], [0.05, 0.17], [0, 0.18]]} c="#E36B55" hull={0.05} />
        <B p={[-2.35, 1.0, 4.85]} s={[0.22, 0.16, 0.26]} c="#C9CCD6" />
        <Lathe p={[-2.25, 0.92, 4.55]} pts={[[0, 0], [0.05, 0], [0.1, 0.06], [0, 0.06]]} c="#E9E2D6" />
        {[[-0.03, "#F2C84B"], [0.03, "#E15B4E"], [0.0, "#F29A3A"]].map(([dz, c], i) => <Sph key={i} p={[-2.25 + (i - 1) * 0.03, 0.99, 4.55 + (dz as number)]} r={0.03} c={c as string} />)}
        <B p={[-2.33, 1.95, 4.5]} s={[0.36, 0.6, 1.4]} c="#9BB0AC" />
        {[4.15, 4.5, 4.85].map((z) => <B key={z} p={[-2.145, 1.95, z]} s={[0.01, 0.56, 0.32]} c="#93A7A4" e={mixHex("#9BB0AC", INK, 0.4)} />)}
        <B p={[-1.45, 0.9, 5.28]} s={[0.66, 1.8, 0.62]} c="#EDEBE6" />
        <Pl p={[-1.45, 1.25, 4.965]} s={[0.12, 0.16]} rot={[0, PI, 0]} map={tex("fridgeArt", 96, 128, P.fridgeArt)} />
        <Pl p={[-1.3, 1.45, 4.965]} s={[0.12, 0.16]} rot={[0, PI, 0]} map={tex("rainbow", 128, 128, P.rainbow)} />
        <B p={[-1.18, 1.2, 4.95]} s={[0.025, 0.5, 0.03]} c="#B9BCC6" e={false} />
        <RB p={[-2.0, 0.7, 4.3]} s={[0.04, 0.3, 0.16]} r={0.01} c="#F4F0E6" />
        {kitchen && <Pool p={[-1.9, 0.004, 4.6]} s={[1.6, 1.6]} color={eve ? [255, 196, 130] : [255, 230, 190]} k={0.45} />}
        {kitchen && <Pool p={[-2.595, 1.3, 4.6]} s={[1.6, 1.6]} color={eve ? [255, 196, 130] : [255, 230, 190]} k={0.3} rot={[0, PI / 2, 0]} />}
        {eve && <Sph p={[-1.85, 2.25, 4.6]} r={0.08} c="#FFE2A8" raw />}
      </group>
      <OnL z={4.6} y={2.24}><WallClock h={ch} m={cm} t={t} /></OnL>
      {/* light switch by the kitchen door */}
      <OnL z={4.0} y={1.1}><B p={[0, 0, 0.006]} s={[0.08, 0.08, 0.012]} c="#E8E4DC" /><B p={[0, 0, 0.014]} s={[0.022, 0.036, 0.006]} c="#D2CCC2" e={false} /></OnL>

      {/* ============ RIGHT WALL: fig, console, mirror, print, scratching post ============ */}
      <FiddleFig p={[0.72, 0, 0.3]} />
      <Shade p={[0.72, 0.003, 0.32]} s={[0.5, 0.5]} k={0.35} kind="rad" rot={[-PI / 2, 0, 0]} />
      <group>
        {/* console table x 0.67..0.95, z 1.4..2.3 */}
        <B p={[0.81, 0.85, 1.85]} s={[0.29, 0.03, 0.92]} c="#B48A66" e={INKB} />
        <B p={[0.81, 0.78, 1.85]} s={[0.26, 0.11, 0.86]} c="#A8805E" e={INKB} />
        <B p={[0.676, 0.78, 1.85]} s={[0.012, 0.09, 0.5]} c="#BE9470" e={INKB} />
        <Sph p={[0.664, 0.78, 1.85]} r={0.014} c="#C9A24E" />
        {[[0.69, 1.42], [0.93, 1.42], [0.69, 2.28], [0.93, 2.28]].map(([x, z]) => <B key={x + "_" + z} p={[x, 0.37, z]} s={[0.035, 0.74, 0.035]} c="#9A7254" e={INKB} />)}
        <B p={[0.81, 0.18, 1.85]} s={[0.24, 0.02, 0.84]} c="#B48A66" e={INKB} />
        <Shade p={[0.78, 0.0035, 1.85]} s={[0.6, 1.2]} k={0.4} kind="rad" rot={[-PI / 2, 0, 0]} />
        {/* top: mail, coins + sunglasses, key bowl, letter, bulb box, lamp */}
        {Array.from({ length: 5 }, (_, i) => <B key={i} p={[0.8 + (r() - 0.5) * 0.02, 0.868 + i * 0.005, 1.5 + (r() - 0.5) * 0.02]} rot={[0, (r() - 0.5) * 0.4, 0]} s={[0.12, 0.004, 0.17]} c={["#F0EBDD", "#E9DCC8", "#DDE6F0", "#F0EBDD", "#F4E0D0"][i]} e={INKB} />)}
        <B p={[0.8, 0.894, 1.55]} s={[0.03, 0.002, 0.025]} c="#D9483E" e={false} />
        <B p={[0.8, 0.882, 1.5]} s={[0.125, 0.006, 0.006]} c="#E15B4E" e={false} />
        <Lathe p={[0.72, 0.865, 1.66]} pts={[[0, 0], [0.04, 0], [0.05, 0.015], [0, 0.015]]} c="#E8E4DC" dbl />
        {Array.from({ length: 6 }, (_, i) => <Cy key={i} p={[0.72 + (r() - 0.5) * 0.05, 0.872 + i * 0.002, 1.66 + (r() - 0.5) * 0.05]} r={0.009} h={0.002} c={i % 2 ? "#D9B65A" : "#C9CCD6"} e={false} seg={10} />)}
        <group position={[0.87, 0.872, 1.66]} rotation={[0, 0.5, 0]}>
          {[-0.032, 0.032].map((x) => <Cy key={x} p={[x, 0, 0]} r={0.026} h={0.006} c="#2B2A3A" seg={14} />)}
          <B p={[0, 0, 0]} s={[0.02, 0.005, 0.006]} c="#C9A24E" e={false} />
          {[-0.056, 0.056].map((x) => <B key={x} p={[x * 0.7, 0.004, 0.05]} s={[0.005, 0.005, 0.1]} c="#2B2A3A" e={false} />)}
        </group>
        {keysOn ? <KeyBowl p={[0.8, 0.865, 1.79]} dad dadDy={keysDy} /> : <KeyBowl p={[0.8, 0.865, 1.79]} dad={false} />}
        <group position={[0.79, 0.867, 1.98]} rotation={[0, 0.25, 0]}>
          <Pl p={[0, 0, 0]} s={[0.15, 0.2]} rot={[-PI / 2, 0, 0]} map={tex("letter", 120, 160, P.letter)} />
          <mesh position={[0.06, 0.006, -0.085]} rotation={[-0.9, 0, 0]}><planeGeometry args={[0.03, 0.03]} /><meshLambertMaterial color={tint("#E9E2D6")} side={THREE.DoubleSide} /></mesh>
        </group>
        {o.gameBox === "console" && <GameBox p={[0.8, 0.885, 2.0]} rot={[-PI / 2, 0, 0.35]} />}
        <B p={[0.9, 0.915, 2.03]} s={[0.06, 0.1, 0.06]} c="#F2D45C" map={tex("bulb", 64, 96, P.bulb)} e={INKB} />
        <TableLamp p={[0.83, 0.865, 2.2]} on={lamp} />
        <Tube pts={[[0.86, 0.87, 2.22], [0.93, 0.86, 2.26], [0.94, 0.5, 2.3], [0.94, 0.26, 2.32]]} r={0.004} c="#F4F0E6" seg={14} />
        {/* under the console: parcel, extension cable, magazines, basket */}
        <group position={[0.79, 0, 1.62]} rotation={[0, 0.15, 0]}>
          <B p={[0, 0.08, 0]} s={[0.22, 0.16, 0.3]} c="#C9A36B" e={INKB} />
          <B p={[0, 0.161, 0]} s={[0.05, 0.003, 0.3]} c="#E8D9B0" e={false} />
          <Pl p={[-0.111, 0.09, 0.02]} s={[0.12, 0.08]} rot={[0, -PI / 2, 0]} map={tex("label", 96, 64, P.label)} />
          <B p={[-0.111, 0.04, -0.09]} s={[0.002, 0.03, 0.06]} c="#D9483E" e={false} />
        </group>
        <group position={[0.8, 0, 2.08]}>
          {[0.012, 0.024, 0.036].map((y, i) => <Torus key={y} p={[0, y, 0]} r={0.06 - i * 0.008} tube={0.007} c="#F4F0E6" rot={[PI / 2, 0, 0]} />)}
          <B p={[-0.08, 0.02, 0.07]} s={[0.12, 0.04, 0.05]} c="#EDEDF2" />
          <Glow p={[-0.08, 0.041, 0.08]} s={[0.02, 0.012]} rot={[-PI / 2, 0, 0]} c="#FF5A4A" />
          {[-0.11, -0.08, -0.05].map((x) => <B key={x} p={[x, 0.041, 0.065]} s={[0.012, 0.002, 0.016]} c="#3A3640" e={false} flat />)}
        </group>
        <B p={[0.82, 0.2, 2.1]} s={[0.18, 0.015, 0.24]} c="#5BA6E0" e={INKB} />
        <B p={[0.82, 0.212, 2.1]} s={[0.17, 0.012, 0.23]} rot={[0, 0.1, 0]} c="#E86A6A" e={INKB} />
        <B p={[0.8, 0.26, 1.6]} s={[0.2, 0.14, 0.26]} c="#C9A36B" map={tex("wicker", 64, 64, P.wicker)} e={INKB} />
        <RB p={[0.8, 0.34, 1.6]} s={[0.12, 0.05, 0.12]} r={0.02} c="#4E5A6A" />
      </group>
      {/* round mirror + sticky notes + hanging wire */}
      <group position={[0.935, 1.32, 1.82]} rotation={[0, -PI / 2, 0]}>
        <Shade p={[0.015, -0.02, -0.01]} s={[0.86, 0.86]} k={0.3} kind="rad" />
        <Torus r={0.36} tube={0.035} c="#C9A26B" />
        <Torus r={0.395} tube={0.006} c="#A8844E" />
        <mesh position={[0, 0, 0.004]}><circleGeometry args={[0.345, 40]} /><meshLambertMaterial map={tex("mirror", 128, 128, P.mirror)} color={tint("#FFFFFF")} /></mesh>
        <Glow p={[-0.1, 0.12, 0.006]} s={[0.04, 0.4]} rot={[0, 0, -0.5]} o={0.2} add />
        {([[-0.27, 0.16, 0.15, "stickyY"], [0.25, -0.2, -0.12, "stickyP"], [0.29, -0.06, 0.08, "stickyG"]] as [number, number, number, string][]).map(([x, y, a, k]) => <Pl key={k} p={[x, y, 0.012]} rot={[0, 0, a]} s={[0.075, 0.075]} map={tex(k, 64, 64, P[k])} />)}
        <Tube pts={[[-0.2, 0.33, -0.02], [0, 0.45, -0.025], [0.2, 0.33, -0.02]]} r={0.002} c="#8D8A94" seg={10} />
        <Sph p={[0, 0.45, -0.02]} r={0.006} c="#C9A24E" />
      </group>
      <OnR z={2.66} y={1.58}><Pic w={0.2} h={0.24} fc="#2B2A3A" img="sailboat" /></OnR>
      <OnR z={1.3} y={0.25}><B p={[0, 0, 0.006]} s={[0.14, 0.08, 0.012]} c="#E8E4DC" /><B p={[0.035, 0, 0.016]} s={[0.03, 0.04, 0.02]} c="#F4F0E6" /></OnR>
      {/* scratching post + toy mouse */}
      <group position={[0.74, 0, 2.8]}>
        <B p={[0, 0.02, 0]} s={[0.28, 0.04, 0.26]} c="#C9A36B" e={INKB} />
        <Cy p={[0, 0.32, 0]} r={0.045} h={0.56} c="#D8C090" seg={14} />
        {[0.12, 0.2, 0.28, 0.36, 0.44, 0.52].map((y) => <Torus key={y} p={[0, y, 0]} r={0.046} tube={0.003} c="#B8A070" rot={[PI / 2, 0, 0]} />)}
        <B p={[0, 0.615, 0]} s={[0.2, 0.03, 0.2]} c="#C9A36B" e={INKB} />
        <group position={[-0.09, 0.6, 0.0]} rotation={[0, 0, mouseSw]}>
          <Cy p={[0, -0.12, 0]} r={0.002} h={0.24} c="#2B2A3A" e={false} seg={6} />
          <Sph p={[0, -0.26, 0]} r={0.022} s={[1, 1.5, 1]} c="#9E9AA8" hull={0.06} />
          {[-0.012, 0.012].map((z) => <Sph key={z} p={[0, -0.235, z]} r={0.008} c="#F2A6C8" />)}
          <Tube pts={[[0, -0.29, 0], [0.01, -0.32, 0.01], [-0.005, -0.35, 0]]} r={0.002} c="#F2A6C8" seg={8} />
        </group>
      </group>

      {/* ============ STAIRCASE (x 0.2..0.95, z 3.0..5.6) ============ */}
      {Array.from({ length: 12 }, (_, i) => {
        const z0 = SZ0 + i * RUN, yT = (i + 1) * RISE;
        return (
          <group key={i}>
            <B p={[SXC, yT - 0.02, z0 + RUN / 2 - 0.01]} s={[SW, 0.04, RUN + 0.02]} c="#A0765A" e={INKB} />
            <B p={[SXC, i * RISE + (RISE - 0.04) / 2, z0 + 0.01]} s={[SW - 0.004, RISE - 0.04, 0.02]} c="#8E6650" e={false} />
            <Pl p={[SXC, yT + 0.0015, z0 + RUN / 2 - 0.01]} s={[0.5, RUN + 0.02]} rot={[-PI / 2, 0, 0]} map={tex("stairRunner", 64, 64, P.stairRunner)} />
            <Pl p={[SXC, i * RISE + RISE / 2, z0 - 0.0035]} s={[0.5, RISE]} rot={[0, PI, 0]} map={tex("stairRunner", 64, 64, P.stairRunner)} />
            <Cy p={[SXC, yT - 0.012, z0 - 0.022]} r={0.016} h={0.5} rot={[0, 0, PI / 2]} c="#8E4E5A" e={false} seg={10} />
            <Cy p={[SXC, i * RISE + 0.014, z0 - 0.012]} r={0.006} h={0.56} rot={[0, 0, PI / 2]} c="#D9B65A" e={false} seg={8} />
            {[-0.28, 0.28].map((dx) => <Sph key={dx} p={[SXC + dx, i * RISE + 0.014, z0 - 0.012]} r={0.011} c="#C9A24E" />)}
          </group>
        );
      })}
      <B p={[SXC, 2.78, 5.8]} s={[SW, 0.04, 0.4]} c="#A0765A" e={INKB} />
      <Pl p={[SXC, 2.801, 5.8]} s={[0.5, 0.4]} rot={[-PI / 2, 0, 0]} map={tex("stairRunner", 64, 64, P.stairRunner)} />
      <B p={[SXC, 2.8 - RISE / 2, 5.61]} s={[SW, RISE, 0.02]} c="#8E6650" e={false} />
      {/* strings, soffit, handrail, spindles, newels */}
      <B p={[0.215, stringer.yc, stringer.zc]} s={[0.03, 0.3, stringer.L]} rot={[-ANG, 0, 0]} c="#E9E2D6" e={INK} />
      <B p={[0.235, cap.yc, cap.zc]} s={[0.06, 0.03, cap.L]} rot={[-ANG, 0, 0]} c="#7A5A44" e={INKB} />
      <B p={[0.94, wallStr.yc, wallStr.zc]} s={[0.025, 0.24, wallStr.L]} rot={[-ANG, 0, 0]} c={W.trim} raw e={mouldE} />
      <B p={[SXC, soff.yc, soff.zc]} s={[SW, 0.03, soff.L]} rot={[-ANG, 0, 0]} c={mulHex(W.up, 0.72)} raw e={false} />
      <B p={[0.24, rail.yc, rail.zc]} s={[0.065, 0.055, rail.L]} rot={[-ANG, 0, 0]} c="#7A5A44" e={INKB} />
      {Array.from({ length: 14 }, (_, k) => {
        const z = 3.08 + k * (5.5 - 3.08) / 13, y0 = yNose(z) + 0.055, y1 = yRail(z) - 0.025;
        return (
          <group key={k}>
            <Cy p={[0.24, (y0 + y1) / 2, z]} r={0.016} h={y1 - y0} c="#E9E2D6" seg={10} />
            <B p={[0.24, y0 + 0.03, z]} s={[0.034, 0.06, 0.034]} c="#E9E2D6" e={INK} />
          </group>
        );
      })}
      <group position={[0.24, 0, 2.95]}>
        <B p={[0, 0.06, 0]} s={[0.12, 0.12, 0.12]} c="#7A5A44" e={INKB} />
        <B p={[0, 0.6, 0]} s={[0.09, 1.0, 0.09]} c="#7A5A44" e={INKB} />
        <B p={[0, 1.115, 0]} s={[0.115, 0.04, 0.115]} c="#6A4C38" e={INKB} />
        <Cy p={[0, 1.15, 0]} r={0.035} h={0.03} c="#6A4C38" seg={14} />
        <Sph p={[0, 1.2, 0]} r={0.055} c="#7A5A44" hull={0.05} />
        <B p={[-0.046, 0.6, 0]} s={[0.002, 0.8, 0.05]} c="#6A4C38" e={false} />
      </group>
      <group position={[0.24, 2.8, 5.64]}>
        <B p={[0, 0.48, 0]} s={[0.09, 0.96, 0.09]} c="#7A5A44" e={INKB} />
        <Sph p={[0, 1.0, 0]} r={0.05} c="#7A5A44" />
      </group>
      {/* upstairs door glimpse above the landing */}
      <B p={[SXC, 3.8, 5.985]} s={[0.6, 2.0, 0.02]} c="#D8CBB8" />
      <Glow p={[SXC + 0.28, 3.8, 5.97]} s={[0.04, 1.9]} rot={[0, PI, 0]} c={eve ? "#FFD9A0" : "#F4EEDC"} />
      {/* family photos climbing the stair wall */}
      {([[3.45, 0, 0.2, 0.26, "#2B2A3A", "ph1"], [3.92, 0, 0.26, 0.2, "#C9A26B", "ph2"], [4.38, 0, 0.16, 0.2, "#2B2A3A", "ph3"], [4.86, 0, 0.22, 0.28, "#C9A26B", "ph4"], [5.32, 0, 0.28, 0.22, "#2B2A3A", "ph5"]] as [number, number, number, number, string, string][]).map(([z, dy, w, h, fc, img]) => (
        <OnR key={img} z={z} y={yWain(z) + 0.08 + h / 2 + dy}><group rotation={[0, 0, (z * 7) % 1 > 0.5 ? 0.02 : -0.015]}><Pic w={w} h={h} fc={fc} img={img} /></group></OnR>
      ))}
      {/* under the stairs: basket of bags, skateboard, vacuum */}
      <Shade p={[SXC, 0.004, 4.7]} s={[1.0, 2.0]} k={0.45} kind="rad" rot={[-PI / 2, 0, 0]} />
      <group position={[0.62, 0, 4.45]}>
        <B p={[0, 0.15, 0]} s={[0.4, 0.3, 0.32]} c="#C9A36B" map={tex("wicker", 64, 64, P.wicker)} e={INKB} />
        {[[-0.08, "#7FB7A8"], [0.05, "#E6B85C"], [0.12, "#D77A8A"]].map(([x, c], i) => <RB key={i} p={[x as number, 0.32, (i - 1) * 0.06]} rot={[0.2 * (i - 1), 0, 0.3 - i * 0.25]} s={[0.12, 0.1, 0.12]} r={0.04} c={c as string} hull={0.004} />)}
        <Tube pts={[[-0.1, 0.36, 0.0], [-0.06, 0.45, 0.02], [-0.02, 0.37, 0.0]]} r={0.005} c="#5E9A8A" seg={10} />
      </group>
      <group position={[0.86, 0.02, 4.92]} rotation={[0, 0, -0.2]}>
        <RB p={[0, 0.4, 0]} s={[0.018, 0.8, 0.2]} r={0.008} c="#E07A3A" hull={0.004} />
        <B p={[-0.011, 0.4, 0]} s={[0.002, 0.5, 0.06]} c="#F4F0E6" e={false} />
        {[0.12, 0.68].map((y) => (
          <group key={y}>
            <B p={[-0.025, y, 0]} s={[0.03, 0.03, 0.12]} c="#C9CCD6" e={false} />
            {[-0.075, 0.075].map((z) => <Cy key={z} p={[-0.045, y, z]} r={0.026} h={0.03} rot={[PI / 2, 0, 0]} c="#F4F0E6" seg={12} />)}
          </group>
        ))}
      </group>
      <group position={[0.6, 0, 5.28]} rotation={[0, -0.3, 0]}>
        <B p={[0, 0.045, 0]} s={[0.3, 0.07, 0.26]} c="#E15B4E" />
        {[-0.1, 0.1].map((z) => <Cy key={z} p={[-0.13, 0.03, z]} r={0.03} h={0.03} rot={[PI / 2, 0, 0]} c="#2B2A3A" seg={12} />)}
        <RB p={[0.04, 0.32, 0]} s={[0.16, 0.48, 0.15]} r={0.05} c="#E15B4E" hull={0.005} />
        <Cy p={[-0.035, 0.3, 0]} r={0.05} h={0.2} c="#C9CCD6" seg={14} />
        <Cy p={[0.05, 0.85, 0]} r={0.014} h={0.6} c="#8D8A94" seg={8} />
        <RB p={[0.05, 1.16, 0]} s={[0.04, 0.04, 0.12]} r={0.015} c="#2B2A3A" />
        <Tube pts={[[0.1, 0.12, 0.07], [0.18, 0.4, 0.1], [0.15, 0.7, 0.08], [0.09, 0.62, 0.06]]} r={0.016} c="#5E5A6A" seg={18} />
        {[0.5, 0.56, 0.62].map((y) => <Torus key={y} p={[0.12, y, -0.02]} r={0.03} tube={0.004} c="#F4F0E6" rot={[0, PI / 2, 0]} />)}
      </group>

      {/* ============ END WALL: living-room door ============ */}
      <group position={[-0.5, 0, 5.975]}>
        <B p={[0, 1.0, 0]} s={[0.76, 2.0, 0.04]} c="#D8CBB8" />
        {[[-0.18, 0.4], [0.18, 0.4], [-0.18, 1.05], [0.18, 1.05], [-0.18, 1.65], [0.18, 1.65]].map(([x, y]) => <Frame key={x + "_" + y} p={[x, y, -0.024]} rot={[0, PI, 0]} w={0.26} h={y > 1.5 ? 0.42 : 0.52} t={0.02} d={0.008} c="#E4D9C8" e={mixHex("#D8CBB8", INK, 0.4)} />)}
        <Sph p={[0.3, 1.0, -0.05]} r={0.028} c="#C9A24E" hull={0.06} />
        <Cy p={[0.3, 1.0, -0.025]} r={0.032} h={0.01} rot={[PI / 2, 0, 0]} c="#C9A24E" e={false} />
        {[-0.42, 0.42].map((x) => <B key={x} p={[x, 1.04, -0.01]} s={[0.07, 2.08, 0.025]} c={W.trim} raw />)}
        <B p={[0, 2.06, -0.01]} s={[0.9, 0.07, 0.025]} c={W.trim} raw />
        <Pl p={[-0.1, 1.45, -0.0205]} s={[0.17, 0.17]} rot={[0, PI, 0.05]} map={tex("rainbow", 128, 128, P.rainbow)} />
        {eve && <Glow p={[0, 0.006, -0.03]} s={[0.7, 0.012]} rot={[-PI / 2, 0, 0]} c="#FFD9A0" />}
        {eve && <LightDecal p={[0, 0.005, -0.3]} size={[0.8, 0.55]} color={[255, 203, 138]} strength={0.3} kind="cone" rot={[-PI / 2, 0, 0]} />}
      </group>

      {/* ============ CEILING: pendant globe + smoke alarm ============ */}
      <Cy p={[0, 2.59, 2.4]} r={0.05} h={0.02} c="#E9E2D6" />
      <Cy p={[0, 2.5, 2.4]} r={0.004} h={0.17} c="#2B2A3A" e={false} seg={6} />
      <Cy p={[0, 2.41, 2.4]} r={0.026} h={0.04} c="#C9A24E" seg={12} />
      {pendant ? (
        <>
          <mesh position={[0, 2.3, 2.4]}><sphereGeometry args={[0.12, 18, 12]} /><meshBasicMaterial color="#FFE2A8" toneMapped={false} /></mesh>
          <mesh position={[0, 2.3, 2.4]}><sphereGeometry args={[0.05, 12, 8]} /><meshBasicMaterial color="#FFF8E8" toneMapped={false} /></mesh>
          {[0.17, 0.25].map((rr, i) => <mesh key={rr} position={[0, 2.3, 2.4]}><sphereGeometry args={[rr, 18, 12]} /><meshBasicMaterial color="#FFD48A" transparent opacity={i ? 0.06 : 0.12} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>)}
        </>
      ) : (
        <Sph p={[0, 2.3, 2.4]} r={0.12} c="#E4E0EE" hull={0.03} />
      )}
      <Cy p={[0, 2.585, 1.0]} r={0.06} h={0.03} c="#F4F0F4" />
      <Glow p={[0.03, 2.569, 1.0]} s={[0.008, 0.008]} rot={[PI / 2, 0, 0]} c={alarmLed ? "#FF4A3A" : "#7A3A3A"} />
      {/* ceiling rose round the pendant + a second downlight over the kitchen end */}
      <Cy p={[0, 2.594, 2.4]} r={0.13} h={0.012} c={W.trim} raw e={mouldE} seg={28} />
      <Torus p={[0, 2.588, 2.4]} r={0.095} tube={0.008} c={mould} raw rot={[PI / 2, 0, 0]} />
      <Cy p={[-0.4, 2.592, 4.6]} r={0.045} h={0.014} c="#E9E2D6" seg={16} />
      <Disc p={[-0.4, 2.584, 4.6]} r={0.032} c={eve ? "#FFE8B8" : "#E4E0EE"} rot={[PI / 2, 0, 0]} glow={eve} />

      {/* ============ EXTRA DRESSING (critic pass): pinboard, kid art, botanical print, cat bowls ============ */}
      {/* cork pinboard on the right wall above the fig: receipts, postcard, school note, pins */}
      <OnR z={0.95} y={1.7}>
        <Shade p={[0.012, -0.015, 0.0]} s={[0.5, 0.4]} k={0.22} kind="rad" />
        <B p={[0, 0, 0.008]} s={[0.4, 0.3, 0.016]} c="#C9A36B" e={INKB} />
        <Frame p={[0, 0, 0.018]} w={0.42} h={0.32} t={0.018} d={0.01} c="#9A7254" e={INKB} />
        <Pl p={[-0.1, 0.04, 0.0175]} rot={[0, 0, 0.06]} s={[0.12, 0.085]} map={tex("postcard", 96, 64, P.postcard)} />
        <Pl p={[0.06, 0.05, 0.0172]} rot={[0, 0, -0.08]} s={[0.09, 0.12]} map={tex("letter", 120, 160, P.letter)} />
        <Pl p={[0.14, -0.06, 0.0178]} rot={[0, 0, 0.1]} s={[0.06, 0.1]} c="#F4F0E6" />
        <Pl p={[-0.08, -0.08, 0.0176]} rot={[0, 0, -0.12]} s={[0.075, 0.075]} map={tex("stickyY", 64, 64, P.stickyY)} />
        <Pl p={[0.0, -0.07, 0.0179]} rot={[0, 0, 0.05]} s={[0.07, 0.07]} map={tex("stickyG", 64, 64, P.stickyG)} />
        {([[-0.1, 0.085, "#E15B4E"], [0.06, 0.105, "#5BA6E0"], [0.14, -0.015, "#F2C84B"], [-0.08, -0.045, "#6FBF5A"], [0.0, -0.04, "#E15B4E"]] as [number, number, string][]).map(([x, y, c]) => <Sph key={x + "_" + y} p={[x, y, 0.024]} r={0.007} c={c} />)}
      </OnR>
      {/* kid's rainbow drawing taped above the radiator */}
      <OnL z={2.62} y={1.42}>
        <group rotation={[0, 0, -0.03]}><Pic w={0.2} h={0.2} fc="#E9E2D6" img="rainbow" mat="#FFFFFF" fw={0.015} /></group>
      </OnL>
      {/* botanical print past the kitchen doorway */}
      <OnL z={5.5} y={1.6}><Pic w={0.24} h={0.32} fc="#7A5A44" img="botan" mat="#F4F0E6" /></OnL>
      {/* cat bowls + mat by the end wall (the scratching post's owner) */}
      <group position={[-0.72, 0, 5.62]} rotation={[0, 0.15, 0]}>
        <B p={[0, 0.004, 0]} s={[0.3, 0.008, 0.2]} c="#7FB7A8" e={INKB} />
        <Lathe p={[0, 0.008, -0.06]} pts={[[0, 0], [0.04, 0], [0.055, 0.035], [0.05, 0.035], [0.035, 0.012], [0, 0.012]]} c="#F4F0E6" dbl />
        <Lathe p={[0, 0.008, 0.06]} pts={[[0, 0], [0.04, 0], [0.055, 0.035], [0.05, 0.035], [0.035, 0.012], [0, 0.012]]} c="#E86A6A" dbl />
        {[[-0.012, -0.065], [0.01, -0.05], [0.0, -0.072], [0.015, -0.068]].map(([x, z], i) => <Sph key={i} p={[x, 0.026, z]} r={0.008} c="#A8704A" />)}
        <Disc p={[0, 0.028, 0.06]} r={0.035} c="#BFD8EA" rot={[-PI / 2, 0, 0]} />
        <Shade p={[0, 0.003, 0]} s={[0.4, 0.3]} k={0.3} kind="rad" rot={[-PI / 2, 0, 0]} />
      </group>

      {/* ============ PAINTED LIGHT ============ */}
      {pendant && (
        <>
          <Pool p={[-0.1, 0.008, 2.4]} s={[2.0, 2.0]} color={warm} k={0.4} />
          <Pool p={[0, 2.597, 2.4]} s={[1.4, 1.4]} color={warm} k={0.35} rot={[PI / 2, 0, 0]} />
          <LightDecal p={[-0.947, 1.75, 2.4]} size={[1.8, 1.4]} color={warm} strength={0.16} kind="patch" rot={[0, PI / 2, 0]} />
          <LightDecal p={[0.947, 1.75, 2.4]} size={[1.8, 1.4]} color={warm} strength={0.16} kind="patch" rot={[0, -PI / 2, 0]} />
        </>
      )}
      {lamp && (
        <>
          <LightDecal p={[0.947, 1.25, 2.2]} size={[0.72, 0.8]} color={warm} strength={0.55} kind="cone" rot={[0, -PI / 2, 0]} />
          <Pool p={[0.81, 0.868, 2.12]} s={[0.5, 0.5]} color={warm} k={0.45} />
          <Pool p={[0.6, 0.006, 2.15]} s={[0.9, 0.9]} color={warm} k={0.14} />
        </>
      )}
      {kitchen && <LightDecal p={[-0.3, 0.009, 4.6]} size={[0.9, 1.3]} color={eve ? [255, 203, 138] : [255, 226, 180]} strength={0.45} kind="cone" rot={[-PI / 2, 0, -PI / 2]} />}
      {kitchen && <LightDecal p={[0.948, 0.9, 4.6]} size={[0.9, 0.9]} color={eve ? [255, 203, 138] : [255, 226, 180]} strength={0.12} kind="patch" rot={[0, -PI / 2, 0]} />}
      {eve && !open && <LightDecal p={[-0.05, 0.016, 0.38]} size={[0.75, 0.55]} color={[155, 170, 215]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0]} />}
      {open && eve && <LightDecal p={[0, 0.016, 0.7]} size={[0.9, 1.2]} color={[155, 170, 215]} strength={0.3} kind="cone" rot={[-PI / 2, 0, PI]} />}
      {!eve && open && (
        <>
          <group position={[-0.12, 0.012, 1.35]} rotation={[-PI / 2, 0, 0]} scale={[1.0, 1.75, 1]}>
            <LightDecal p={[0, 0, 0]} size={[0.95, 0.95]} color={[240, 245, 255]} strength={0.45} kind="patch" rot={[0, 0, 0.5]} />
          </group>
          <Glow p={[-0.08, 1.0, 0.9]} s={[0.85, 2.7]} rot={[-0.733, 0, 0]} c="#F4F6FF" map={tex("shaft", 64, 128, P.shaft)} o={0.16} add dbl />
          <Glow p={[0.05, 1.1, 0.75]} s={[0.35, 2.7]} rot={[-0.733, 0, 0]} c="#FFFFFF" map={tex("shaft", 64, 128, P.shaft)} o={0.1} add dbl />
          {motes.map(([a, b, c, d], i) => {
            const ph = (tt * 0.04 * (0.5 + d) + a) % 1;
            return <mesh key={i} position={[-0.45 + b * 0.8, 0.2 + ((c + ph) % 1) * 1.8, 0.2 + ((a * 3 + ph * 0.3) % 1) * 1.6]}><sphereGeometry args={[0.005 + d * 0.004, 6, 4]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>;
          })}
        </>
      )}
      {!eve && !open && <LightDecal p={[-0.05, 0.016, 0.45]} size={[0.8, 0.7]} color={[240, 245, 255]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0]} />}
      {!eve && <LightDecal p={[0, 1.55, 0.003]} size={[1.6, 1.2]} color={[230, 238, 255]} strength={open ? 0.12 : 0.18} kind="patch" />}
    </TintCtx.Provider>
  );
};

/* ------------------------------------------------------------------ presets */
export const Hallway: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} light="evening" />;
export const HallwayEvening = Hallway;
/** s02/s11/s36/s45/s46: door open to the bright porch, daylight rhombus + shaft */
export const HallwayMorning: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} light="morning" />;
/** s43: early morning, door still closed (light through the frosted panel), pendant on */
export const HallwayMorningClosed: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} light="morning" door={0} pendant />;
/** s14: Dad gets home — door swings in at 0.0, his keys land in the bowl at 1.1; jacket + hard hat are on him (fg) */
export const HallwayDadHome: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} light="evening" door={{ openAt: 0.0, to: 70, dur: 0.5 }} dadKeys={{ dropAt: 1.1 }} dadJacket={false} hardHat={false} dadBoots={false} />;
/** s15-s17/s35: evening after he's in (door shut again, keys in the bowl, jacket still on him) */
export const HallwayDadIn: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} light="evening" dadJacket={false} />;
export const makeHallway = (opts: HallwayOpts): React.FC<{ t: number }> => {
  const C: React.FC<{ t: number }> = ({ t }) => <HallwaySet t={t} {...opts} />;
  return C;
};

/** cameras (plan.md shot list; adjusted where the plan's numbers put the lens inside the staircase — see notes) */
export const HALLWAY_CAMS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }> = {
  s02: { pos: [-0.1, 1.15, 3.4], look: [0.0, 1.05, 0.0], fov: 34 },          // MEDIUM toward the open front door (x moved off the newel)
  s11: { pos: [-0.4, 1.15, 3.2], look: [0.9, 1.25, 1.85], fov: 32 },         // over your shoulder into the round mirror
  s14: { pos: [-0.3, 1.25, 5.4], look: [0.0, 1.15, 0.3], fov: 38 },          // WIDE from the foot-of-stairs end toward the door (stairs + banister frame the right)
  s14plan: { pos: [0.35, 1.25, 5.4], look: [0.0, 1.15, 0.3], fov: 38 },      // plan's literal numbers (lens under the stairs; newel lands mid-frame)
  s15: { pos: [-0.15, 1.6, 1.0], look: [0.25, 1.0, 3.0], fov: 34 },          // OTS over Dad onto you, stairs behind
  s16: { pos: [0.45, 1.0, 2.0], look: [0.0, 1.0, 0.8], fov: 30 },            // CLOSE on Dad crouched, coats + door behind
  s17: { pos: [0.1, 1.55, 1.6], look: [0.3, 1.0, 3.2], fov: 34 },            // MEDIUM reverse on you, slightly high
  s35: { pos: [-0.6, 1.55, 0.8], look: [0.3, 1.1, 3.0], fov: 38 },           // flashback OTS, wider, other side
  s36: { pos: [0.2, 1.2, -2.6], look: [0.0, 1.1, 1.5], fov: 38 },            // WIDE from the front garden looking in
  s43: { pos: [0.3, 0.7, 2.6], look: [-0.5, 0.75, 1.5], fov: 34 },           // LOW kneeling height by the shoe rack
  s45: { pos: [-0.15, 0.6, 5.2], look: [0.0, 1.0, 0.0], fov: 38 },           // WIDE low behind you both toward the bright door (x nudged off the banister)
  s46: { pos: [0.3, 1.05, -1.6], look: [0.1, 1.0, -0.3], fov: 30 },          // CLOSE from the porch onto you on the step
  wideDoor: { pos: [-0.25, 1.4, 5.6], look: [0.0, 1.1, 0.0], fov: 40 },      // generic establishing toward the door
  wideStairs: { pos: [-0.3, 1.45, 0.6], look: [0.3, 1.1, 3.5], fov: 40 },    // generic establishing toward the stairs + kitchen door
  keyBowl: { pos: [0.4, 1.2, 1.95], look: [0.8, 0.9, 1.78], fov: 28 },       // INSERT on the key bowl / lanyard
  coats: { pos: [0.4, 1.3, 2.7], look: [-0.9, 1.2, 1.3], fov: 34 },          // coat hooks + hat shelf + rack
  porch: { pos: [0.1, 1.3, -3.6], look: [0.0, 1.1, 0.0], fov: 36 },          // from the pavement at the gate
};

/** world anchors for fg SVG placement (ctx.project(P)) */
export const HALLWAY_SPOTS: Record<string, [number, number, number]> = {
  doorway: [0, 0, 0.15], porchStep: [0, -0.02, -0.35], dadEnter: [-0.05, 0, 0.75], keyBowl: [0.8, 0.9, 1.79], lanyardCard: [0.66, 0.64, 1.81],
  mirror: [0.935, 1.32, 1.82], consoleLamp: [0.83, 1.2, 2.2], hardHat: [-0.82, 2.08, 1.48], coatHooks: [-0.86, 1.64, 1.4], dadJacket: [-0.8, 1.2, 1.54],
  shoeRack: [-0.8, 0.3, 1.33], radiator: [-0.88, 0.4, 2.62], newel: [0.24, 1.2, 2.95], stairFoot: [0.15, 0, 2.7], kitchenDoor: [-0.95, 1.0, 4.6],
  wallClock: [-0.92, 2.24, 4.6], pendant: [0, 2.3, 2.4], livingDoor: [-0.5, 1.0, 5.95], frostedPanel: [0, 1.53, 0.0], fig: [0.72, 0.9, 0.3],
  youStand: [0.2, 0, 2.6], dadStand: [-0.1, 0, 1.2], postBox: [-0.95, 0.9, -3.75],
};
