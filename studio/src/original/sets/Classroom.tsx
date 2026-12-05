import React from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { LightDecal } from "../../mikolab/sets";

/**
 * CLASSROOM — primary classroom, daytime (ORIGINAL set, Miko construction rules).
 * Room 8.0 w (x -4..4) x 3.0 h x 7.5 d (z 0..7.5). Back wall z=0 = the FRONT of the class (whiteboard, cork board, clock).
 * Left wall x=-4: computer cart corner, world map + weather board, cubbies + hook rail + art string, timetable, star chart, reading corner.
 * Right wall x=4: three windows (half-down blinds, sills with plants, radiators), bunting, outside playground + trees + sky.
 * Rear wall z=7.5: door (x 3.0) with glass panel, exit sign, switches, call point, bins, posters, stacked chairs, teacher's coat, umbrella.
 * Student desks 3 rows (z 2.6 / 3.9 / 5.2) x 4 columns (x -2.1 / -0.7 / 0.7 / 2.1); students face -z (the board).
 * YOUR desk (0.7, 3.9): teal pencil case + red headphones, battery doodle. FRIEND's desk (2.1, 3.9): orange bottle + half-eaten granola bar.
 * Unity ambient (PI) + meshLambertMaterial: the hex you pick is the on-screen colour. Light is PAINTED (LightDecal pools, shafts, halos).
 * Everything that moves (clock second hand, tea steam, dust motes, laptop flicker, projector LED) is driven by `t` only; clutter uses a seeded PRNG.
 */

type V3 = [number, number, number];
type V2 = [number, number];
const INK = "#1C1838";
const INK2 = "#2a1620";
const PI = Math.PI;

/* ------------------------------------------------------------------ palette */
const C = {
  wallBack: "#B9B0C8", wallSide: "#AEA5BE", floor: "#B9B3A6", seam: "#A39D90", skirt: "#6E6A7A", ceil: "#E9E5EE",
  board: "#F2F2F6", alu: "#A8AAB4", deskTop: "#E2CFA8", deskEdge: "#C9B48C", deskLeg: "#7A8A9A", chair: "#5D8FC9", chairLeg: "#8C94A0",
  tDesk: "#9B7B5E", tDeskDark: "#856750", tChair: "#3A4A6A", frame: "#F1ECE2", blind: "#E9E2D6", sky: "#BFD4EA", tree: "#7FA36A",
  rad: "#E6E1DA", cubby: "#D7C4A3", shelf: "#B48A66", bean: "#E9765A", rug: "#7FB7A8", paper: "#F0EBDD", shadow: "#8E889A",
  metal: "#B8BCC6", dark: "#3A3F4E", white: "#F4F2EE",
};
const CYC4 = ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A"];
const TUBS = ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A", "#B48FCB"];
const BUNT = ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A", "#B48FCB", "#F29A4A", "#7FB7A8", "#F2A6C8"];
const CASES = ["#E86A6A", "#F2C14E", "#7FB7A8", "#B48FCB", "#5BA6E0", "#F29A4A", "#E86A9A"];
const COVERS = ["#5BA6E0", "#E86A6A", "#79B26A", "#F2C14E", "#B48FCB", "#4F6FB0", "#E07A3A"];
const BOTTLES = ["#5BA6E0", "#79B26A", "#B48FCB", "#E86A9A", "#7FB7A8"];
const SPINES = ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A", "#B48FCB", "#4F6FB0", "#E07A3A", "#3E8C8A", "#F2A6C8", "#8E6E9A", "#D9C27A", "#6E7AA0"];

/* ------------------------------------------------------------------ deterministic helpers */
const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let q = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
  return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
};
const hash1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const shade = (hex: string, d: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + d))).toString(16).padStart(2, "0");
  return "#" + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255);
};

/* ------------------------------------------------------------------ canvas textures (cached) */
type G2 = CanvasRenderingContext2D;
type Draw = (g: G2, w: number, h: number) => void;
const texCache: Record<string, THREE.CanvasTexture> = {};
const tex = (key: string, w: number, h: number, draw: Draw) => {
  const hit = texCache[key]; if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!; draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache[key] = t; return t;
};
const geoCache: Record<string, THREE.BufferGeometry> = {};
const geo = (key: string, make: () => THREE.BufferGeometry) => (geoCache[key] ??= make());

const circ = (g: G2, x: number, y: number, r: number, fill?: string, stroke?: string, lw = 2) => {
  g.beginPath(); g.arc(x, y, r, 0, PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const rr = (g: G2, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const paper = (g: G2, w: number, h: number, c = "#FAF7EE") => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,50,70,0.25)"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); };
const scribble = (g: G2, x: number, y: number, len: number, seed: number, c: string, lw = 2) => {
  const r = mulberry(seed); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y);
  for (let k = 0; k < len; k += 6) g.lineTo(x + k, y + (r() - 0.5) * 5 - (k % 18 < 6 ? 2 : 0));
  g.stroke();
};
const textBars = (g: G2, x: number, y: number, w: number, rows: number, gap: number, c: string, seed: number, th = 4) => {
  const r = mulberry(seed); g.fillStyle = c;
  for (let i = 0; i < rows; i++) g.fillRect(x, y + i * gap, w * (0.55 + r() * 0.45), th);
};
const HAND = "'Comic Sans MS','Segoe Print','Chalkboard SE',cursive";
const SANS = "Arial,Helvetica,sans-serif";

const T = {
  halo: () => tex("halo", 128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.3, "rgba(255,255,255,0.5)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  }),
  ao: () => tex("ao", 8, 64, (g) => {
    const grd = g.createLinearGradient(0, 64, 0, 0); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 8, 64);
  }),
  ellipse: () => tex("ellipse", 128, 128, (g) => { g.filter = "blur(10px)"; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(64, 64, 44, 44, 0, 0, PI * 2); g.fill(); }),
  softRect: () => tex("softrect", 128, 128, (g) => { g.filter = "blur(12px)"; g.fillStyle = "#fff"; g.fillRect(24, 24, 80, 80); }),
  puff: () => tex("puff", 64, 64, (g) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32); grd.addColorStop(0, "rgba(255,255,255,0.9)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  }),
  shaft: () => tex("shaft", 128, 64, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / (w - 1), v = y / (h - 1);
      const a = Math.pow(1 - u * 0.75, 1.4) * Math.sin(PI * v) ** 0.8 * Math.min(1, u * 8 + 0.3);
      const i = (y * w + x) * 4; img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
  }),
  floor: () => tex("floor", 1024, 960, (g, w, h) => {
    const r = mulberry(11);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 15; j++) { g.fillStyle = shade(C.floor, (r() - 0.5) * 7); g.fillRect(i * 64, j * 64, 64, 64); }
    for (let k = 0; k < 2200; k++) { g.fillStyle = r() < 0.5 ? "rgba(110,104,94,0.16)" : "rgba(240,236,226,0.22)"; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = "rgba(120,112,100,0.10)"; g.lineWidth = 3; g.lineCap = "round";
    for (let k = 0; k < 26; k++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 8, x + 30 + r() * 30, y + (r() - 0.5) * 10); g.stroke(); }
    g.strokeStyle = C.seam; g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); }
    for (let j = 0; j <= 15; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(w, j * 64); g.stroke(); }
  }),
  ceil: () => tex("ceil", 1024, 960, (g, w, h) => {
    g.fillStyle = C.ceil; g.fillRect(0, 0, w, h);
    const r = mulberry(21); g.fillStyle = "rgba(170,160,185,0.25)";
    for (let k = 0; k < 3000; k++) g.fillRect(r() * w, r() * h, 1.6, 1.6);
    g.strokeStyle = "#CDC7D8"; g.lineWidth = 4; const s = 76.8;
    for (let x = 0; x <= w; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += s) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }),
  board: () => tex("board", 1040, 430, (g) => {
    const r = mulberry(7); g.lineCap = "round"; g.lineJoin = "round";
    for (let i = 0; i < 10; i++) { // ghost smears of erased lessons
      g.strokeStyle = `rgba(150,160,190,${0.05 + r() * 0.06})`; g.lineWidth = 16 + r() * 30;
      const x = 30 + r() * 760, y = 40 + r() * 340; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y - 20, x + 120, y + 20, x + 180 + r() * 80, y + (r() - 0.5) * 30); g.stroke();
    }
    g.textAlign = "center"; g.textBaseline = "middle";
    const frac = (x: number, y: number, a: string, b: string, size: number, c: string) => {
      g.fillStyle = c; g.strokeStyle = c; g.lineWidth = size / 11; g.font = `bold ${size}px ${HAND}`;
      g.fillText(a, x, y - size * 0.66); g.beginPath(); g.moveTo(x - size * 0.42, y); g.lineTo(x + size * 0.42, y + 3); g.stroke(); g.fillText(b, x, y + size * 0.64);
    };
    const BLUE = "#3A5ABF", RED = "#D9534A", GREEN = "#3F9A52", BLK = "#2B2A3A";
    frac(80, 128, "3", "4", 76, BLUE); g.font = `bold 76px ${HAND}`; g.fillText("+", 160, 130); frac(240, 128, "1", "8", 76, BLUE); g.fillText("=", 318, 130);
    g.strokeStyle = RED; g.lineWidth = 5; g.beginPath(); g.moveTo(358, 70); g.lineTo(440, 74); g.lineTo(436, 188); g.lineTo(362, 184); g.closePath(); g.stroke();
    g.fillStyle = RED; g.font = `bold 70px ${HAND}`; g.fillText("?", 399, 130);
    frac(80, 322, "6", "8", 50, BLUE); g.font = `bold 50px ${HAND}`; g.fillText("+", 138, 324); frac(196, 322, "1", "8", 50, BLUE); g.fillText("=", 254, 324); frac(312, 322, "7", "8", 50, BLUE);
    g.strokeStyle = BLUE; g.lineWidth = 4; g.beginPath(); g.moveTo(280, 386); g.lineTo(346, 384); g.moveTo(284, 396); g.lineTo(342, 395); g.stroke();
    g.strokeStyle = BLUE; g.lineWidth = 4; g.beginPath(); g.moveTo(300, 210); g.quadraticCurveTo(330, 240, 318, 262); g.stroke(); // arrow down
    g.beginPath(); g.moveTo(306, 252); g.lineTo(318, 264); g.lineTo(328, 250); g.stroke();
    // red pie in quarters, three hatched
    const cx = 580, cy = 150, R = 100; g.strokeStyle = RED; g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, R, 0, PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 5, -PI / 2, PI); g.closePath(); g.clip();
    g.lineWidth = 3; g.globalAlpha = 0.75; for (let k = -2 * R; k < 2 * R; k += 15) { g.beginPath(); g.moveTo(cx + k - R, cy + R); g.lineTo(cx + k + R, cy - R); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
    g.fillStyle = RED; g.font = `bold 34px ${HAND}`; g.fillText("3/4", cx + 128, cy - 70);
    // green number line
    const x0 = 470, x1 = 820, ly = 345; g.strokeStyle = GREEN; g.fillStyle = GREEN; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x0 - 10, ly); g.lineTo(x1 + 14, ly); g.stroke();
    g.beginPath(); g.moveTo(x1 + 4, ly - 10); g.lineTo(x1 + 18, ly); g.lineTo(x1 + 4, ly + 10); g.stroke();
    g.font = `bold 26px ${HAND}`; ["0", "1/4", "1/2", "3/4", "1"].forEach((s, i) => { const x = x0 + i * (x1 - x0) / 4; g.beginPath(); g.moveTo(x, ly - 14); g.lineTo(x, ly + 14); g.stroke(); g.fillText(s, x, ly + 38); });
    g.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = x0 + i * (x1 - x0) / 4, b = a + (x1 - x0) / 4; g.beginPath(); g.moveTo(a + 4, ly - 18); g.quadraticCurveTo((a + b) / 2, ly - 62, b - 4, ly - 18); g.stroke(); }
    // black: title, date, a smiley
    g.fillStyle = BLK; g.strokeStyle = BLK; g.font = `bold 30px ${HAND}`; g.fillText("Fractions!", 200, 26);
    g.lineWidth = 3; g.beginPath(); g.moveTo(130, 46); g.lineTo(272, 44); g.stroke();
    g.font = `26px ${HAND}`; g.fillText("Tues 12th", 770, 30);
    circ(g, 790, 205, 26, undefined, BLK, 3); circ(g, 781, 198, 3, BLK); circ(g, 799, 198, 3, BLK);
    g.beginPath(); g.arc(790, 208, 13, 0.2, PI - 0.2); g.stroke();
  }),
  abc: (i: number) => tex("abc" + i, 64, 80, (g, w, h) => {
    g.fillStyle = CYC4[i % 4]; rr(g, 1, 1, w - 2, h - 2, 8); g.fill();
    g.fillStyle = "#FBF8F0"; rr(g, 7, 7, w - 14, h - 22, 6); g.fill();
    g.fillStyle = "#2B2A3A"; g.font = `bold 30px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String.fromCharCode(65 + i) + String.fromCharCode(97 + i), w / 2, 36);
    g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(14, h - 11, w - 28, 4);
  }),
  cork: () => tex("cork", 512, 366, (g, w, h) => {
    g.fillStyle = "#C9A36B"; g.fillRect(0, 0, w, h); const r = mulberry(31);
    for (let k = 0; k < 2600; k++) { g.fillStyle = r() < 0.5 ? "rgba(140,100,55,0.35)" : "rgba(230,200,150,0.35)"; g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); }
  }),
  solar: () => tex("solar", 512, 384, (g, w, h) => {
    g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h); g.fillStyle = "#2C3E6B"; g.fillRect(10, 10, w - 20, h - 20);
    const r = mulberry(5); for (let i = 0; i < 90; i++) circ(g, 14 + r() * (w - 28), 14 + r() * (h - 28), 0.6 + r() * 1.6, "rgba(244,240,230,0.85)");
    circ(g, -30, 210, 150, "rgba(242,193,78,0.25)"); circ(g, -30, 210, 120, "#F2C14E"); circ(g, -40, 200, 90, "#F7D774");
    const xs = [125, 160, 200, 240, 300, 375, 430, 475], rs = [7, 11, 12, 9, 28, 24, 15, 14];
    const cs = ["#B9A58A", "#E8B07A", "#5BA6E0", "#D9534A", "#D9A66A", "#E3C98A", "#8FD0E0", "#4F6FB0"];
    g.strokeStyle = "rgba(244,240,230,0.25)"; g.lineWidth = 1.5;
    xs.forEach((x) => { g.beginPath(); g.arc(-30, 210, x + 30, -0.55, 0.55); g.stroke(); });
    xs.forEach((x, i) => {
      const y = 215 + Math.sin(i * 1.7) * 26; circ(g, x, y, rs[i], cs[i], "#1C1838", 2);
      circ(g, x - rs[i] * 0.3, y - rs[i] * 0.3, rs[i] * 0.35, "rgba(255,255,255,0.25)");
      if (i === 5) { g.strokeStyle = "#F4E2B0"; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, rs[i] * 1.8, rs[i] * 0.45, -0.3, 0, PI * 2); g.stroke(); }
      if (i === 2) circ(g, x + 4, y - 3, 4, "#79B26A");
    });
    g.fillStyle = "#F4F0E6"; g.font = `bold 30px ${SANS}`; g.textAlign = "center"; g.fillText("OUR SOLAR SYSTEM", w / 2, 56);
    textBars(g, 120, 320, 300, 2, 14, "rgba(244,240,230,0.6)", 9, 5);
  }),
  map: () => tex("map", 512, 300, (g, w, h) => {
    g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h); g.fillStyle = "#5BA6E0"; g.fillRect(8, 36, w - 16, h - 44);
    g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1; for (let x = 8; x < w; x += 42) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x, h - 8); g.stroke(); } for (let y = 36; y < h; y += 36) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); }
    const blob = (pts: number[][], c: string) => { pts.forEach(([x, y, rx, ry]) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill(); }); };
    const land = "#79B26A";
    blob([[100, 100, 46, 30], [130, 80, 30, 18], [80, 130, 24, 20], [120, 140, 14, 18]], land);
    blob([[150, 195, 22, 32], [158, 230, 14, 26]], land);
    blob([[262, 90, 24, 14], [250, 78, 12, 10]], land);
    blob([[275, 170, 28, 40], [262, 140, 26, 16]], land);
    blob([[350, 95, 60, 30], [400, 120, 30, 22], [330, 130, 18, 14]], land);
    blob([[425, 220, 30, 18]], land);
    g.fillStyle = "#F4F8FA"; g.fillRect(8, h - 22, w - 16, 14);
    g.fillStyle = "#5E9450"; [[96, 108], [362, 100], [280, 176]].forEach(([x, y]) => circ(g, x, y, 6, "#5E9450"));
    g.fillStyle = "#3A5ABF"; g.font = `bold 22px ${SANS}`; g.textAlign = "center"; g.fillText("OUR WORLD", w / 2, 26);
    g.strokeStyle = "#F4F0E6"; g.lineWidth = 2; g.beginPath(); g.moveTo(470, 60); g.lineTo(470, 100); g.moveTo(450, 80); g.lineTo(490, 80); g.stroke();
  }),
  globe: () => tex("globe", 256, 128, (g, w, h) => {
    g.fillStyle = "#5BA6E0"; g.fillRect(0, 0, w, h);
    [[50, 40, 26, 16], [70, 80, 12, 22], [130, 36, 16, 10], [136, 72, 16, 24], [190, 40, 34, 16], [214, 92, 16, 10]].forEach(([x, y, rx, ry]) => { g.fillStyle = "#79B26A"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill(); });
    g.fillStyle = "#F4F8FA"; g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, w, 5);
  }),
  times: () => tex("times", 420, 440, (g, w, h) => {
    g.fillStyle = "#FBF8F0"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#3A5ABF"; g.font = `bold 26px ${SANS}`; g.textAlign = "center"; g.fillText("TIMES TABLES", w / 2, 32);
    const pal = ["#F6C2C2", "#FBE3A0", "#BFDDF2", "#C6E3BC", "#DCCBEA", "#FAD2B0"];
    g.textBaseline = "middle"; g.font = `bold 14px ${SANS}`;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const v = (i + 1) * (j + 1); const x = 20 + j * 38, y = 50 + i * 38;
      g.fillStyle = i === 0 || j === 0 ? CYC4[(i + j) % 4] : pal[(i + j) % pal.length]; g.fillRect(x, y, 36, 36);
      g.fillStyle = "#2B2A3A"; g.fillText(String(v), x + 18, y + 19);
    }
  }),
  mountain: () => tex("mountain", 360, 480, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, 380); grd.addColorStop(0, "#9C88C8"); grd.addColorStop(1, "#F6C79A");
    g.fillStyle = grd; g.fillRect(0, 0, w, 380);
    circ(g, 180, 250, 70, "rgba(251,227,160,0.45)"); circ(g, 180, 250, 52, "#FBE3A0");
    g.fillStyle = "#6E7AA0"; g.beginPath(); g.moveTo(0, 380); g.lineTo(80, 220); g.lineTo(150, 300); g.lineTo(250, 190); g.lineTo(360, 330); g.lineTo(360, 380); g.closePath(); g.fill();
    g.fillStyle = "#3E5A8A"; g.beginPath(); g.moveTo(0, 380); g.lineTo(0, 320); g.lineTo(120, 260); g.lineTo(200, 330); g.lineTo(290, 270); g.lineTo(360, 340); g.lineTo(360, 380); g.closePath(); g.fill();
    g.fillStyle = "#F4F0F8"; g.beginPath(); g.moveTo(250, 190); g.lineTo(228, 218); g.lineTo(244, 212); g.lineTo(256, 224); g.lineTo(270, 214); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(80, 220); g.lineTo(66, 246); g.lineTo(80, 238); g.lineTo(94, 246); g.closePath(); g.fill();
    g.fillStyle = "#1C1838"; g.fillRect(0, 380, w, 100);
    g.fillStyle = "#F4F0E6"; g.font = `bold 40px ${SANS}`; g.textAlign = "center"; g.fillText("KEEP CLIMBING", w / 2, 428);
    textBars(g, 90, 448, 180, 1, 10, "rgba(244,240,230,0.6)", 4, 5);
    g.strokeStyle = "#F4F0E6"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  }),
  thermo: () => tex("thermo", 340, 460, (g, w, h) => {
    g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#5B8FD9"; g.fillRect(0, 0, w, 50); g.fillStyle = "#FBF8F0"; g.font = `bold 24px ${SANS}`; g.textAlign = "center"; g.fillText("WEATHER & TIME", w / 2, 34);
    rr(g, 52, 80, 36, 300, 18); g.fillStyle = "#FFFFFF"; g.fill(); g.strokeStyle = "#2B2A3A"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#D9534A"; g.fillRect(62, 210, 16, 170); circ(g, 70, 395, 30, "#D9534A", "#2B2A3A", 3);
    g.strokeStyle = "#2B2A3A"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(92, 100 + i * 24); g.lineTo(i % 2 ? 102 : 110, 100 + i * 24); g.stroke(); }
    [["LONDON", 10, 10], ["NEW YORK", 5, 50], ["TOKYO", 7, 20]].forEach(([n, hh, mm], i) => {
      const cx = 230, cy = 110 + i * 120; circ(g, cx, cy, 42, "#FFFFFF", "#2B2A3A", 4);
      const ha = ((hh as number) + (mm as number) / 60) / 12 * PI * 2, ma = (mm as number) / 60 * PI * 2;
      g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ha) * 22, cy - Math.cos(ha) * 22); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ma) * 34, cy - Math.cos(ma) * 34); g.stroke();
      g.fillStyle = "#2B2A3A"; g.font = `bold 16px ${SANS}`; g.fillText(n as string, cx, cy + 62);
    });
  }),
  handwash: () => tex("handwash", 300, 420, (g, w, h) => {
    g.fillStyle = "#DDEEF6"; g.fillRect(0, 0, w, h); g.fillStyle = "#3E8C8A"; g.fillRect(0, 0, w, 64);
    g.fillStyle = "#FBF8F0"; g.font = `bold 24px ${SANS}`; g.textAlign = "center"; g.fillText("WASH YOUR", w / 2, 28); g.fillText("HANDS!", w / 2, 54);
    for (let i = 0; i < 4; i++) {
      const x = 14 + (i % 2) * 140, y = 80 + Math.floor(i / 2) * 165; g.fillStyle = "#FFFFFF"; rr(g, x, y, 132, 155, 12); g.fill();
      g.fillStyle = "#F2D6C4"; g.beginPath(); g.ellipse(x + 50, y + 80, 26, 40, -0.4 + i * 0.2, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(x + 84, y + 80, 26, 40, 0.4 - i * 0.2, 0, PI * 2); g.fill();
      for (let b = 0; b < 6; b++) circ(g, x + 20 + hash1(i * 9 + b) * 95, y + 20 + hash1(i * 7 + b + 3) * 120, 5 + hash1(b + i) * 7, "rgba(190,225,245,0.8)", "#8FB8D8", 1.5);
      circ(g, x + 18, y + 18, 13, "#3E8C8A"); g.fillStyle = "#FFFFFF"; g.font = `bold 16px ${SANS}`; g.fillText(String(i + 1), x + 18, y + 24);
    }
  }),
  timetable: () => tex("timetable", 512, 384, (g, w, h) => {
    g.fillStyle = "#FBF8F0"; g.fillRect(0, 0, w, h); g.fillStyle = "#4F6FB0"; g.fillRect(0, 0, w, 44);
    g.fillStyle = "#FBF8F0"; g.font = `bold 26px ${SANS}`; g.textAlign = "center"; g.fillText("OUR WEEK", w / 2, 31);
    const days = ["MON", "TUE", "WED", "THU", "FRI"]; const r = mulberry(41);
    const subj = ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A", "#B48FCB", "#F29A4A", "#7FB7A8"];
    g.font = `bold 15px ${SANS}`;
    days.forEach((d, i) => { g.fillStyle = CYC4[i % 4]; g.fillRect(70 + i * 88, 52, 84, 26); g.fillStyle = "#2B2A3A"; g.fillText(d, 112 + i * 88, 70); });
    for (let j = 0; j < 6; j++) {
      g.fillStyle = "#D8D2E2"; g.fillRect(8, 84 + j * 48, 56, 44); g.fillStyle = "#2B2A3A"; g.fillText(String(9 + j) + ":00", 36, 110 + j * 48);
      for (let i = 0; i < 5; i++) {
        if (j === 3) { g.fillStyle = "#F6D2A8"; g.fillRect(70 + i * 88, 84 + j * 48, 84, 44); continue; }
        g.fillStyle = subj[Math.floor(r() * subj.length)]; rr(g, 70 + i * 88, 84 + j * 48, 84, 44, 6); g.fill();
        g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(78 + i * 88, 98 + j * 48, 40 + r() * 30, 6); g.fillRect(78 + i * 88, 110 + j * 48, 20 + r() * 30, 5);
      }
    }
    g.fillStyle = "#C4652E"; g.fillText("LUNCH", w / 2 + 30, 84 + 3 * 48 + 27);
  }),
  stars: () => tex("stars", 360, 440, (g, w, h) => {
    g.fillStyle = "#FFF8E6"; g.fillRect(0, 0, w, h); g.fillStyle = "#B48FCB"; g.fillRect(0, 0, w, 50);
    g.fillStyle = "#FBF8F0"; g.font = `bold 26px ${SANS}`; g.textAlign = "center"; g.fillText("STAR CHART", w / 2, 35);
    const star = (x: number, y: number, R: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr2 = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fillStyle = "#F2C14E"; g.fill(); g.strokeStyle = "#C99A2E"; g.lineWidth = 1.5; g.stroke(); };
    const r = mulberry(51); g.strokeStyle = "#CFC6DA"; g.lineWidth = 1.5;
    for (let row = 0; row < 11; row++) {
      const y = 60 + row * 34; g.strokeRect(10, y, w - 20, 34);
      g.fillStyle = CYC4[row % 4]; g.fillRect(16, y + 12, 60 + r() * 30, 9);
      const n = Math.floor(r() * 7); for (let k = 0; k < n; k++) star(132 + k * 32, y + 17, 12);
    }
    g.strokeStyle = "#CFC6DA"; g.beginPath(); g.moveTo(112, 60); g.lineTo(112, 60 + 11 * 34); g.stroke();
  }),
  calendar: () => tex("calendar", 480, 320, (g, w, h) => {
    g.fillStyle = "#4F6FB0"; g.fillRect(0, 0, w, h); const r = mulberry(61);
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,40,0.08)"; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = "#FBF8F0"; g.fillRect(16, 16, 270, 288); g.fillStyle = "#E86A6A"; g.fillRect(16, 16, 270, 40);
    g.fillStyle = "#FBF8F0"; g.font = `bold 24px ${SANS}`; g.textAlign = "center"; g.fillText("OCTOBER", 151, 44);
    g.font = `bold 14px ${SANS}`; g.fillStyle = "#2B2A3A"; g.textBaseline = "middle";
    for (let k = 0; k < 35; k++) { const x = 22 + (k % 7) * 37.5, y = 66 + Math.floor(k / 7) * 46; g.strokeStyle = "#D8D2E2"; g.lineWidth = 1; g.strokeRect(x, y, 36, 44); if (k > 1 && k < 33) g.fillText(String(k - 1), x + 18, y + 14); }
    g.strokeStyle = "#E86A6A"; g.lineWidth = 3; g.beginPath(); g.arc(22 + 3 * 37.5 + 18, 66 + 1 * 46 + 16, 15, 0, PI * 2); g.stroke();
    g.fillStyle = "#F2C14E"; g.font = `bold 20px ${SANS}`; g.fillText("TODAY IS...", 385, 40);
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; g.fillStyle = "#F29A4A"; g.beginPath(); g.moveTo(385 + Math.cos(a) * 44, 125 + Math.sin(a) * 44); g.lineTo(385 + Math.cos(a + 0.18) * 66, 125 + Math.sin(a + 0.18) * 66); g.lineTo(385 + Math.cos(a + 0.36) * 44, 125 + Math.sin(a + 0.36) * 44); g.fill(); }
    circ(g, 385, 125, 44, "#F2C14E"); circ(g, 372, 115, 5, "#2B2A3A"); circ(g, 398, 115, 5, "#2B2A3A");
    g.strokeStyle = "#2B2A3A"; g.lineWidth = 3; g.beginPath(); g.arc(385, 128, 18, 0.3, PI - 0.3); g.stroke();
    circ(g, 340, 238, 22, "#FBF8F0"); circ(g, 365, 228, 28, "#FBF8F0"); circ(g, 395, 240, 20, "#FBF8F0");
    g.fillStyle = "#FBF8F0"; g.fillRect(320, 270, 130, 24); g.fillStyle = "#4F6FB0"; g.fillRect(330, 279, 80, 6);
  }),
  photo: () => tex("photo", 240, 170, (g, w, h) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 8, 0, h - 8); grd.addColorStop(0, "#9DBDE0"); grd.addColorStop(1, "#5E86B8"); g.fillStyle = grd; g.fillRect(8, 8, w - 16, h - 16);
    const hair = ["#3A2A26", "#5A3A2A", "#2B2A3A", "#B98A5A", "#7A4E3A", "#1C1838"]; const shirts = ["#E86A6A", "#5BA6E0", "#79B26A", "#F2C14E", "#B48FCB", "#3E8C8A"];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) {
      const x = 26 + k * 28 + (row % 2) * 8, y = 50 + row * 38; const i = row * 7 + k;
      g.fillStyle = shirts[i % 6]; g.fillRect(x - 11, y + 10, 22, 18);
      circ(g, x, y, 11, "#ECEAF2"); g.fillStyle = hair[(i * 5) % 6]; g.beginPath(); g.arc(x, y - 2, 11, PI, PI * 2); g.fill();
    }
    g.fillStyle = "#7A4E6E"; g.fillRect(210, 70, 20, 60); circ(g, 220, 58, 12, "#E8E4EC"); g.fillStyle = "#B9B6C6"; g.beginPath(); g.arc(220, 56, 12, PI, PI * 2); g.fill();
  }),
  art: (i: number) => tex("art" + i, 220, 280, (g, w, h) => {
    paper(g, w, h, "#FBF8F0"); const P = "#6B6878"; g.lineCap = "round"; g.lineJoin = "round";
    const crayon = (c: string, f: () => void) => { g.globalAlpha = 0.55; g.fillStyle = c; f(); g.fill(); g.globalAlpha = 1; };
    g.strokeStyle = P; g.lineWidth = 3;
    if (i === 0) { // house + sun
      crayon("#F2C14E", () => { g.beginPath(); g.arc(170, 50, 24, 0, PI * 2); }); g.beginPath(); g.arc(170, 50, 24, 0, PI * 2); g.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; g.beginPath(); g.moveTo(170 + Math.cos(a) * 30, 50 + Math.sin(a) * 30); g.lineTo(170 + Math.cos(a) * 42, 50 + Math.sin(a) * 42); g.stroke(); }
      crayon("#E86A6A", () => { g.beginPath(); g.moveTo(40, 130); g.lineTo(110, 80); g.lineTo(180, 130); g.closePath(); }); g.beginPath(); g.moveTo(40, 130); g.lineTo(110, 80); g.lineTo(180, 130); g.closePath(); g.stroke();
      g.strokeRect(52, 130, 116, 100); g.strokeRect(96, 180, 30, 50); g.strokeRect(64, 146, 26, 24); g.strokeRect(132, 146, 26, 24);
      crayon("#79B26A", () => { g.beginPath(); g.rect(10, 230, 200, 30); });
    } else if (i === 1) { // cat
      crayon("#F29A4A", () => { g.beginPath(); g.ellipse(110, 180, 60, 50, 0, 0, PI * 2); });
      g.beginPath(); g.ellipse(110, 180, 60, 50, 0, 0, PI * 2); g.stroke(); g.beginPath(); g.arc(110, 110, 38, 0, PI * 2); g.stroke();
      g.beginPath(); g.moveTo(80, 86); g.lineTo(84, 60); g.lineTo(100, 76); g.moveTo(120, 76); g.lineTo(136, 60); g.lineTo(140, 86); g.stroke();
      circ(g, 98, 106, 4, P); circ(g, 122, 106, 4, P); g.beginPath(); g.moveTo(80, 120); g.lineTo(60, 116); g.moveTo(140, 120); g.lineTo(160, 116); g.stroke();
      g.beginPath(); g.moveTo(170, 190); g.quadraticCurveTo(205, 160, 190, 130); g.stroke();
    } else if (i === 2) { // rainbow
      ["#E86A6A", "#F29A4A", "#F2C14E", "#79B26A", "#5BA6E0", "#B48FCB"].forEach((c, k) => { g.strokeStyle = c; g.globalAlpha = 0.7; g.lineWidth = 12; g.beginPath(); g.arc(110, 190, 90 - k * 12, PI, PI * 2); g.stroke(); });
      g.globalAlpha = 1; g.strokeStyle = P; g.lineWidth = 3; circ(g, 40, 200, 22, "#FBF8F0", P, 3); circ(g, 62, 196, 18, "#FBF8F0", P, 3); circ(g, 180, 200, 22, "#FBF8F0", P, 3);
    } else if (i === 3) { // rocket
      crayon("#5BA6E0", () => { g.beginPath(); g.moveTo(110, 40); g.quadraticCurveTo(150, 90, 140, 190); g.lineTo(80, 190); g.quadraticCurveTo(70, 90, 110, 40); });
      g.beginPath(); g.moveTo(110, 40); g.quadraticCurveTo(150, 90, 140, 190); g.lineTo(80, 190); g.quadraticCurveTo(70, 90, 110, 40); g.stroke();
      circ(g, 110, 110, 16, "#FBF8F0", P, 3); g.beginPath(); g.moveTo(80, 160); g.lineTo(55, 200); g.lineTo(82, 190); g.moveTo(140, 160); g.lineTo(165, 200); g.lineTo(138, 190); g.stroke();
      crayon("#F29A4A", () => { g.beginPath(); g.moveTo(88, 192); g.lineTo(110, 250); g.lineTo(132, 192); });
      for (let k = 0; k < 6; k++) { const x = 20 + hash1(k) * 180, y = 20 + hash1(k + 9) * 240; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke(); }
    } else if (i === 4) { // family
      [[50, 1], [95, 1.2], [140, 0.8], [180, 0.6]].forEach(([x, s]) => {
        const top = 230 - 150 * s; circ(g, x, top, 16 * s, "#FBF8F0", P, 3);
        g.beginPath(); g.moveTo(x, top + 16 * s); g.lineTo(x, top + 90 * s); g.moveTo(x - 22 * s, top + 40 * s); g.lineTo(x + 22 * s, top + 40 * s); g.moveTo(x, top + 90 * s); g.lineTo(x - 16 * s, top + 140 * s); g.moveTo(x, top + 90 * s); g.lineTo(x + 16 * s, top + 140 * s); g.stroke();
      });
      crayon("#E86A9A", () => { g.beginPath(); g.moveTo(120, 30); g.bezierCurveTo(100, 0, 70, 40, 120, 70); g.bezierCurveTo(170, 40, 140, 0, 120, 30); });
    } else { // flower + bee
      g.beginPath(); g.moveTo(110, 250); g.lineTo(110, 130); g.stroke();
      for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; crayon("#E86A9A", () => { g.beginPath(); g.ellipse(110 + Math.cos(a) * 28, 110 + Math.sin(a) * 28, 18, 11, a, 0, PI * 2); }); }
      circ(g, 110, 110, 16, "#F2C14E", P, 3);
      crayon("#79B26A", () => { g.beginPath(); g.ellipse(132, 200, 24, 9, -0.6, 0, PI * 2); });
      crayon("#F2C14E", () => { g.beginPath(); g.ellipse(170, 60, 16, 11, 0, 0, PI * 2); }); g.beginPath(); g.ellipse(170, 60, 16, 11, 0, 0, PI * 2); g.stroke();
    }
    scribble(g, 20, h - 18, 70, 70 + i, "#6B6878", 2);
  }),
  pinned: (kind: number) => tex("pin" + kind, 200, 260, (g, w, h) => {
    const bg = ["#FAF7EE", "#FFF4C8", "#E6F2FA", "#FAF7EE", "#F6E6F0", "#EAF6E6"][kind % 6]; paper(g, w, h, bg);
    if (kind % 4 === 0) { g.fillStyle = "#3A5ABF"; g.fillRect(16, 16, 120, 12); for (let i = 0; i < 9; i++) scribble(g, 16, 50 + i * 22, 140 + hash1(i + kind) * 30, kind * 13 + i, "#5A6A9A", 2); }
    else if (kind % 4 === 1) { g.fillStyle = "#E86A6A"; g.fillRect(0, 0, w, 40); [60, 110, 90, 140, 70].forEach((v, i) => { g.fillStyle = CYC4[i % 4]; g.fillRect(24 + i * 32, 230 - v, 24, v); }); g.strokeStyle = "#2B2A3A"; g.lineWidth = 2; g.beginPath(); g.moveTo(18, 60); g.lineTo(18, 232); g.lineTo(190, 232); g.stroke(); }
    else if (kind % 4 === 2) { circ(g, 100, 110, 60, "rgba(121,178,106,0.6)", "#6B6878", 3); g.fillStyle = "#8E6E52"; g.fillRect(92, 160, 16, 70); textBars(g, 20, 20, 150, 1, 10, "#4F6FB0", kind, 8); }
    else { for (let i = 0; i < 6; i++) { circ(g, 26, 40 + i * 34, 6, CYC4[i % 4]); scribble(g, 42, 40 + i * 34, 120, kind * 7 + i, "#4A4A66", 2); } }
  }),
  page: (seed: number, doodle = false) => tex("page" + seed + (doodle ? "d" : ""), 256, 352, (g, w, h) => {
    g.fillStyle = "#FAF8F2"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#BFD0E8"; g.lineWidth = 2; for (let y = 40; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "#E8A0A0"; g.beginPath(); g.moveTo(30, 0); g.lineTo(30, h); g.stroke();
    const r = mulberry(seed * 7 + 3); const rows = doodle ? 5 : 6 + Math.floor(r() * 6);
    for (let i = 0; i < rows; i++) scribble(g, 38, 36 + i * 22, 120 + r() * 80, seed * 31 + i, "#4A5A8A", 2);
    if (!doodle && r() < 0.6) { circ(g, 200, 290, 22, undefined, "#E86A6A", 3); g.strokeStyle = "#E86A6A"; g.beginPath(); g.moveTo(190, 292); g.lineTo(198, 300); g.lineTo(212, 282); g.stroke(); }
    if (doodle) { // the battery doodle (pencil, slightly wonky) + a lightning bolt + scribbled 100%
      g.save(); g.translate(128, 250); g.rotate(-0.08);
      g.strokeStyle = "#55526A"; g.lineWidth = 4; g.lineJoin = "round"; rr(g, -70, -32, 130, 64, 8); g.stroke(); g.fillStyle = "#55526A"; g.fillRect(60, -12, 12, 24);
      ["#6FD6A0", "#6FD6A0", "#6FD6A0", "#6FD6A0"].forEach((c, i) => { g.fillStyle = c; g.globalAlpha = 0.75; g.fillRect(-62 + i * 30, -24, 24, 48); }); g.globalAlpha = 1;
      g.fillStyle = "#F2C14E"; g.strokeStyle = "#55526A"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-4, -40); g.lineTo(-22, 4); g.lineTo(-4, 2); g.lineTo(-12, 42); g.lineTo(16, -8); g.lineTo(0, -6); g.closePath(); g.fill(); g.stroke();
      g.restore();
      g.fillStyle = "#55526A"; g.font = `bold 30px ${HAND}`; g.textAlign = "center"; g.fillText("100%", 120, 320);
      g.strokeStyle = "#55526A"; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(40 + k * 8, 190 - k * 6); g.lineTo(52 + k * 8, 184 - k * 6); g.stroke(); }
    }
  }),
  worksheet: (i: number) => tex("ws" + i, 200, 260, (g, w, h) => {
    paper(g, w, h, "#FBF8F0"); g.fillStyle = "#D8D2E2"; g.fillRect(14, 14, w - 28, 30); g.fillStyle = "#3A5ABF"; g.fillRect(22, 24, 80, 10);
    for (let k = 0; k < 6; k++) { g.fillStyle = "#2B2A3A"; g.fillRect(18, 62 + k * 32, 10, 10); scribble(g, 36, 68 + k * 32, 70, i * 11 + k, "#6B6878", 2); g.strokeStyle = "#8E889A"; g.lineWidth = 2; g.strokeRect(140, 56 + k * 32, 40, 22); }
  }),
  ruler: () => tex("ruler", 256, 28, (g, w, h) => {
    g.fillStyle = "#F2E4B0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5A4A3A"; g.lineWidth = 1.5;
    for (let k = 0; k < 60; k++) { const x = 6 + k * 4.1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, k % 10 === 0 ? 14 : k % 5 === 0 ? 10 : 6); g.stroke(); }
  }),
  laptop: () => tex("laptop", 320, 200, (g, w, h) => {
    g.fillStyle = "#EAF2FA"; g.fillRect(0, 0, w, h); g.fillStyle = "#3A5ABF"; g.fillRect(0, 0, w, 36);
    g.fillStyle = "#FFFFFF"; g.fillRect(18, 12, 120, 12);
    const cx = 90, cy = 108, R = 52; ["#E86A6A", "#F2C14E", "#5BA6E0", "#79B26A"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, -PI / 2 + i * PI / 2, i * PI / 2); g.closePath(); g.fill(); });
    textBars(g, 170, 70, 120, 5, 18, "#6E7AA0", 3, 7);
    g.fillStyle = "#2B2A3A"; g.fillRect(0, h - 16, w, 16); for (let i = 0; i < 6; i++) { g.fillStyle = CYC4[i % 4]; g.fillRect(60 + i * 22, h - 12, 14, 8); }
  }),
  exit: () => tex("exit", 180, 70, (g, w, h) => {
    g.fillStyle = "#3FA36A"; g.fillRect(0, 0, w, h); g.fillStyle = "#FFFFFF"; g.strokeStyle = "#FFFFFF"; g.lineWidth = 7; g.lineCap = "round";
    circ(g, 46, 16, 7, "#FFFFFF"); g.beginPath(); g.moveTo(44, 26); g.lineTo(38, 44); g.lineTo(26, 58); g.moveTo(38, 44); g.lineTo(52, 58); g.moveTo(42, 30); g.lineTo(56, 38); g.moveTo(42, 30); g.lineTo(28, 36); g.stroke();
    g.strokeRect(70, 10, 30, 52); g.fillRect(120, 30, 34, 10); g.beginPath(); g.moveTo(150, 20); g.lineTo(166, 35); g.lineTo(150, 50); g.closePath(); g.fill();
  }),
  sky: () => tex("sky", 512, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#A9C4E2"); grd.addColorStop(0.7, C.sky); grd.addColorStop(1, "#DCE6F0");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(250,250,255,0.85)"; [[90, 70, 60, 16], [130, 62, 40, 18], [330, 50, 70, 14], [370, 42, 40, 16], [250, 110, 50, 10], [450, 100, 40, 10]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill(); });
  }),
  readSign: () => tex("readsign", 1024, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); const word = "READING NOOK"; const n = word.length; const cw = w / n;
    const pal = ["#D98A8A", "#E3C27A", "#8DB3D6", "#93B987", "#B9A0C9", "#E0A27A"];
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold 64px ${SANS}`;
    for (let i = 0; i < n; i++) {
      if (word[i] === " ") continue;
      const x = i * cw + 4, y = 10 + (i % 2) * 6; g.save(); g.translate(x + cw / 2 - 4, y + 52); g.rotate((hash1(i + 80) - 0.5) * 0.12);
      g.fillStyle = pal[i % pal.length]; rr(g, -cw / 2 + 6, -50, cw - 12, 100, 10); g.fill();
      g.strokeStyle = "rgba(28,24,56,0.55)"; g.lineWidth = 3; g.stroke();
      g.fillStyle = "#FBF8F0"; g.fillText(word[i], 0, 4); g.restore();
    }
  }),
  spineLabel: () => tex("spine", 16, 64, (g, w, h) => { g.fillStyle = "rgba(255,255,255,0)"; g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(2, 10, w - 4, 6); g.fillRect(2, 44, w - 4, 3); }),
};

/* ------------------------------------------------------------------ shared geometry */
const heartGeo = () => geo("heart", () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.8, 0, 0.35); s.bezierCurveTo(0.5, 0.8, 0.9, 0.1, 0, -0.5);
  return new THREE.ShapeGeometry(s, 12);
});
const triGeo = () => geo("tri", () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, -1)])));
const frondGeo = () => geo("frond", () => {
  const s = new THREE.Shape(); s.moveTo(0, 0); const N = 9;
  const wd = (y: number) => 0.16 * Math.sin(PI * Math.min(1, y * 1.02)) * (1 - 0.35 * y) + 0.012;
  for (let k = 1; k <= N; k++) { const y = k / N, w = wd(y); s.lineTo(w * 0.45, y - 0.5 / N); s.lineTo(w, y - 0.15 / N); }
  s.lineTo(0, 1.02);
  for (let k = N; k >= 1; k--) { const y = k / N, w = wd(y); s.lineTo(-w, y - 0.15 / N); s.lineTo(-w * 0.45, y - 0.5 / N); }
  s.closePath(); return new THREE.ShapeGeometry(s);
});
const strapGeo = () => geo("strap", () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.25, 0.8), new THREE.Vector2(0, 1), new THREE.Vector2(-0.25, 0.8)])));
const starGeo = () => geo("star", () => {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1; const a = PI / 2 + i * PI / 5; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath(); return new THREE.ShapeGeometry(s);
});
const recycleGeo = () => geo("recycle", () => {
  const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.62, 0, PI * 2, true); s.holes.push(hole);
  return new THREE.ShapeGeometry(s, 24);
});

/* ------------------------------------------------------------------ primitives */
const Lam: React.FC<{ c: string; op?: number; side?: THREE.Side; map?: THREE.Texture; po?: boolean; flat?: boolean; alpha?: boolean }> = ({ c, op, side, map, po, flat, alpha }) => {
  const fade = op !== undefined && op < 1;
  return <meshLambertMaterial color={c} map={map ?? null} transparent={!!(fade || alpha)} opacity={op ?? 1} side={side ?? THREE.FrontSide} flatShading={!!flat} depthWrite={!fade} alphaTest={alpha ? 0.03 : 0} polygonOffset={!!po} polygonOffsetFactor={po ? -1 : 0} polygonOffsetUnits={po ? -2 : 0} />;
};
const HullMat: React.FC = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;

type BP = { p: V3; s: V3; c: string; e?: string | false; rot?: V3; op?: number; th?: number };
const B: React.FC<BP> = ({ p, s, c, e = INK, rot, op, th = 20 }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><Lam c={c} op={op} />{e && <Edges color={e} threshold={th} />}</mesh>
);
const RB: React.FC<{ p: V3; s: V3; r?: number; c: string; rot?: V3; ol?: number }> = ({ p, s, r = 0.02, c, rot, ol = 0 }) => (
  <group position={p} rotation={rot}>
    <RoundedBox args={s} radius={r} smoothness={3}><Lam c={c} /></RoundedBox>
    {ol > 0 && <RoundedBox args={[s[0] + 2 * ol, s[1] + 2 * ol, s[2] + 2 * ol]} radius={r + ol} smoothness={3}><HullMat /></RoundedBox>}
  </group>
);
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; r2?: number; e?: string | false; rot?: V3; seg?: number; open?: boolean; op?: number }> = ({ p, r, h, c, r2, e = INK, rot, seg = 24, open, op }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} /><Lam c={c} op={op} side={open ? THREE.DoubleSide : undefined} />{e && <Edges color={e} threshold={30} />}</mesh>
);
const Sph: React.FC<{ p: V3; r: number; c: string; sc?: V3; rot?: V3; ol?: number; seg?: number; flat?: boolean }> = ({ p, r, c, sc, rot, ol = 0, seg = 20, flat }) => (
  <group position={p} rotation={rot} scale={sc}>
    <mesh><sphereGeometry args={[r, seg, Math.max(6, Math.round(seg * 0.7))]} /><Lam c={c} flat={flat} /></mesh>
    {ol > 0 && <mesh><sphereGeometry args={[r + ol, seg, Math.max(6, Math.round(seg * 0.7))]} /><HullMat /></mesh>}
  </group>
);
/** flat colour plane (no edges), faces +z unless rotated */
const Flat: React.FC<{ p: V3; s: V2; c: string; rot?: V3; op?: number; circle?: boolean; side?: THREE.Side }> = ({ p, s, c, rot, op, circle, side }) => (
  <mesh position={p} rotation={rot} scale={circle ? [s[0], s[1], 1] : undefined}>
    {circle ? <circleGeometry args={[0.5, 24]} /> : <planeGeometry args={s} />}
    <Lam c={c} op={op} po side={side} />
  </mesh>
);
const TexPlane: React.FC<{ p: V3; s: V2; map: THREE.Texture; rot?: V3; alpha?: boolean }> = ({ p, s, map, rot, alpha }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><Lam c="#FFFFFF" map={map} po alpha={alpha} /></mesh>
);
const Glow: React.FC<{ p: V3; s: V2; c: string; rot?: V3; op?: number; map?: THREE.Texture; circle?: boolean }> = ({ p, s, c, rot, op = 1, map, circle }) => (
  <mesh position={p} rotation={rot} scale={circle ? [s[0], s[1], 1] : undefined}>
    {circle ? <circleGeometry args={[0.5, 24]} /> : <planeGeometry args={s} />}
    <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={op < 1} opacity={op} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-3} />
  </mesh>
);
const Halo: React.FC<{ p: V3; size: number | V2; c: string; op: number; rot?: V3 }> = ({ p, size, c, op, rot }) => (op <= 0.001 ? null :
  <mesh position={p} rotation={rot}><planeGeometry args={typeof size === "number" ? [size, size] : size} /><meshBasicMaterial map={T.halo()} color={c} transparent opacity={Math.min(1, op)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
);
const Shadow: React.FC<{ p: V3; s: V2; c?: string; op?: number; rot?: V3; tex?: "ellipse" | "rect" | "ao" }> = ({ p, s, c = C.shadow, op = 0.4, rot = [-PI / 2, 0, 0], tex: kind = "ellipse" }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={kind === "ao" ? T.ao() : kind === "rect" ? T.softRect() : T.ellipse()} color={c} transparent opacity={op} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} /></mesh>
);
const Rod: React.FC<{ a: V3; b: V3; r: number; c: string; e?: boolean; seg?: number }> = ({ a, b, r, c, e, seg = 10 }) => {
  const { mid, quat, len } = React.useMemo(() => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b); const d = Bv.clone().sub(A); const len = d.length();
    return { mid: A.clone().add(Bv).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), len };
  }, [a.join(), b.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={mid} quaternion={quat}><cylinderGeometry args={[r, r, len, seg]} /><Lam c={c} />{e && <Edges color={INK} threshold={30} />}</mesh>;
};
export const Cable: React.FC<{ pts: V3[]; r?: number; c?: string; seg?: number; closed?: boolean }> = ({ pts, r = 0.006, c = "#2B2A3A", seg = 64, closed }) => {
  const key = JSON.stringify(pts);
  const g = React.useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), !!closed), seg, r, 6, !!closed), [key, r, seg, closed]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={g}><Lam c={c} /></mesh>;
};
const Lathe: React.FC<{ p: V3; pts: V2[]; c: string; ol?: number; seg?: number; rot?: V3 }> = ({ p, pts, c, ol = 0, seg = 28, rot }) => {
  const key = JSON.stringify(pts);
  const g = React.useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), [key, seg]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={g}><Lam c={c} side={THREE.DoubleSide} /></mesh>
      {ol > 0 && <mesh geometry={g} scale={[1 + ol, 1 + ol * 0.2, 1 + ol]}><HullMat /></mesh>}
    </group>
  );
};
/** additive light sheet between four points (sun shafts) */
const Shaft: React.FC<{ a: V3; b: V3; c: V3; d: V3; op: number; col?: string }> = ({ a, b, c, d, op, col = "#FFF0D6" }) => {
  const g = React.useMemo(() => {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    bg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1], 2));
    return bg;
  }, [a.join(), b.join(), c.join(), d.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={g}><meshBasicMaterial map={T.shaft()} color={col} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>;
};

/* ------------------------------------------------------------------ wall frames (local x along the wall, local z = out of the wall) */
type Kids = { children?: React.ReactNode };
/** left wall x=-4: local x = -worldZ */
const OnLeft: React.FC<Kids> = ({ children }) => <group position={[-4, 0, 0]} rotation={[0, PI / 2, 0]}>{children}</group>;
/** right wall x=4: local x = worldZ */
const OnRight: React.FC<Kids> = ({ children }) => <group position={[4, 0, 0]} rotation={[0, -PI / 2, 0]}>{children}</group>;
/** rear wall z=7.5: local x = -worldX */
const OnRear: React.FC<Kids> = ({ children }) => <group position={[0, 0, 7.5]} rotation={[0, PI, 0]}>{children}</group>;

/* ================================================================== reusable props (exported) */
/** wall poster: white backing with ink edge, painted face, 4 tape corners */
export const Poster: React.FC<{ p: V3; s: V2; map: THREE.Texture; rot?: number; tape?: boolean; frame?: string }> = ({ p, s, map, rot = 0, tape = true, frame }) => (
  <group position={p} rotation={[0, 0, rot]}>
    {frame && <B p={[0, 0, 0.012]} s={[s[0] + 0.06, s[1] + 0.06, 0.024]} c={frame} />}
    <B p={[0, 0, frame ? 0.026 : 0.004]} s={[s[0], s[1], 0.006]} c="#F4F0E6" e={frame ? false : INK} />
    <TexPlane p={[0, 0, frame ? 0.03 : 0.0075]} s={[s[0] - 0.01, s[1] - 0.01]} map={map} />
    {tape && !frame && ([[-1, 1], [1, 1], [-1, -1], [1, -1]] as V2[]).map(([sx, sy], i) => (
      <Flat key={i} p={[sx * (s[0] / 2 - 0.015), sy * (s[1] / 2 - 0.012), 0.009]} s={[0.06, 0.022]} rot={[0, 0, sx * sy * 0.7]} c="#F4EFD8" op={0.8} />
    ))}
  </group>
);
export const WallSocket: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <B p={[0, 0, 0.006]} s={[0.15, 0.085, 0.012]} c={C.white} />
    {[-0.035, 0.035].map((x, i) => <group key={i}><Flat p={[x, 0.01, 0.0125]} s={[0.008, 0.02]} c={INK} /><Flat p={[x - 0.012, -0.012, 0.0125]} s={[0.006, 0.014]} c={INK} /><Flat p={[x + 0.012, -0.012, 0.0125]} s={[0.006, 0.014]} c={INK} /></group>)}
  </group>
);
export const LightSwitch: React.FC<{ p: V3; gang?: number }> = ({ p, gang = 2 }) => (
  <group position={p}>
    <B p={[0, 0, 0.006]} s={[0.04 + gang * 0.04, 0.09, 0.012]} c={C.white} />
    {Array.from({ length: gang }, (_, i) => <B key={i} p={[(i - (gang - 1) / 2) * 0.04, 0, 0.015]} s={[0.026, 0.05, 0.008]} c="#E6E2EA" rot={[i % 2 ? 0.15 : -0.15, 0, 0]} />)}
  </group>
);
export const Marker: React.FC<{ p: V3; c: string; ry?: number }> = ({ p, c, ry = 0 }) => (
  <group position={p} rotation={[0, ry, PI / 2]}>
    <Cyl p={[0, 0, 0]} r={0.011} h={0.11} c="#F4F4F6" e={false} />
    <Cyl p={[0, 0.025, 0]} r={0.0115} h={0.04} c={c} e={false} />
    <Cyl p={[0, -0.072, 0]} r={0.0125} h={0.035} c={c} />
  </group>
);
export const Pencil: React.FC<{ p: V3; ry: number; c: string; len?: number }> = ({ p, ry, c, len = 0.15 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Cyl p={[0, 0.0045, 0]} r={0.0045} h={len} c={c} rot={[0, 0, PI / 2]} seg={6} e={false} />
    <mesh position={[len / 2 + 0.01, 0.0045, 0]} rotation={[0, 0, -PI / 2]}><coneGeometry args={[0.0045, 0.02, 6]} /><Lam c="#E8C89A" /></mesh>
    <mesh position={[len / 2 + 0.019, 0.0045, 0]} rotation={[0, 0, -PI / 2]}><coneGeometry args={[0.0016, 0.004, 6]} /><Lam c="#2B2A3A" /></mesh>
    <Cyl p={[-len / 2 - 0.006, 0.0045, 0]} r={0.0046} h={0.012} c="#E8A0B4" rot={[0, 0, PI / 2]} e={false} />
  </group>
);
export const ClassMug: React.FC<{ p: V3; c: string; ry?: number; fill?: string; heart?: boolean; s?: number }> = ({ p, c, ry = 0, fill = "#8A5A3A", heart, s = 1 }) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <Cyl p={[0, 0.045, 0]} r={0.036} h={0.09} c={c} />
    <mesh position={[0, 0.082, 0]} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[0.032, 20]} /><Lam c={fill} /></mesh>
    <mesh position={[0.036, 0.047, 0]} rotation={[0, 0, -PI / 2]}><torusGeometry args={[0.022, 0.006, 8, 16, PI]} /><Lam c={c} /><Edges color={INK} threshold={40} /></mesh>
    {heart && <mesh position={[0, 0.05, 0.0365]} scale={[0.024, 0.024, 1]} geometry={heartGeo()}><Lam c="#D9534A" po /></mesh>}
  </group>
);
export const PencilCase: React.FC<{ p: V3; ry?: number; c: string; open?: boolean }> = ({ p, ry = 0, c, open }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.026, 0]} s={[0.2, 0.05, 0.075]} r={0.022} c={c} ol={0.003} />
    <Flat p={[0, 0.0515, 0]} s={[open ? 0.17 : 0.18, open ? 0.018 : 0.005]} c={open ? "#2B2A3A" : shade(c, -50)} rot={[-PI / 2, 0, 0]} />
    <B p={[0.08, 0.05, 0.012]} s={[0.014, 0.006, 0.024]} c={C.metal} />
  </group>
);
export const ExerciseBook: React.FC<{ p: V3; ry: number; cover: string; page: THREE.Texture; page2?: THREE.Texture; open?: boolean }> = ({ p, ry, cover, page, page2, open = true }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {open ? (<>
      <B p={[0, 0.002, 0]} s={[0.3, 0.004, 0.205]} c={cover} />
      <mesh position={[-0.072, 0.0064, 0]} rotation={[-PI / 2, 0.04, 0]}><planeGeometry args={[0.142, 0.198]} /><Lam c="#FFFFFF" map={page} /></mesh>
      <mesh position={[0.072, 0.0064, 0]} rotation={[-PI / 2, -0.04, 0]}><planeGeometry args={[0.142, 0.198]} /><Lam c="#FFFFFF" map={page2 ?? page} /></mesh>
      <B p={[0, 0.0055, 0]} s={[0.004, 0.003, 0.2]} c="#C8C0B0" e={false} />
    </>) : (<>
      <B p={[0, 0.004, 0]} s={[0.15, 0.008, 0.205]} c={cover} />
      <Flat p={[0, 0.0085, -0.05]} s={[0.1, 0.03]} c="#FBF8F0" rot={[-PI / 2, 0, 0]} />
    </>)}
  </group>
);
export const Ruler: React.FC<{ p: V3; ry: number }> = ({ p, ry }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.0015, 0]} s={[0.3, 0.003, 0.032]} c="#F2E4B0" />
    <TexPlane p={[0, 0.0032, 0]} s={[0.296, 0.03]} map={T.ruler()} rot={[-PI / 2, 0, 0]} />
  </group>
);
export const Bottle: React.FC<{ p: V3; c: string; h?: number; lying?: boolean }> = ({ p, c, h = 0.19, lying }) => (
  <group position={p} rotation={lying ? [0, 0.4, PI / 2] : undefined}>
    <group position={lying ? [0.032, 0, 0] : [0, 0, 0]}>
      <Cyl p={[0, h / 2, 0]} r={0.032} h={h} c={c} />
      <Cyl p={[0, h * 0.55, 0]} r={0.0328} h={h * 0.3} c={shade(c, 40)} e={false} />
      <Cyl p={[0, h + 0.012, 0]} r={0.02} r2={0.024} h={0.024} c="#2B2A3A" />
      <Cyl p={[0, h + 0.03, 0]} r={0.008} h={0.014} c="#2B2A3A" e={false} />
    </group>
  </group>
);
export const Headphones: React.FC<{ p: V3; ry?: number; rot?: V3; s?: number }> = ({ p, ry = 0, rot, s = 1 }) => (
  <group position={p} rotation={rot ?? [0, ry, 0]} scale={s}>
    <mesh rotation={[0, 0, 0]}><torusGeometry args={[0.075, 0.009, 8, 24, PI]} /><Lam c="#2B2A3A" /></mesh>
    <mesh rotation={[0, 0, 0]}><torusGeometry args={[0.075, 0.0095, 8, 24, PI * 0.5]} /><Lam c="#D9534A" /></mesh>
    {[-1, 1].map((sx) => (
      <group key={sx} position={[sx * 0.075, -0.005, 0]}>
        <Cyl p={[0, 0, 0]} r={0.034} h={0.03} c="#D9534A" rot={[0, 0, PI / 2]} />
        <Cyl p={[-sx * 0.017, 0, 0]} r={0.028} h={0.008} c="#2B2A3A" rot={[0, 0, PI / 2]} e={false} />
      </group>
    ))}
  </group>
);
export const SchoolChair: React.FC<{ p: V3; ry?: number; c?: string }> = ({ p, ry = 0, c = C.chair }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <RB p={[0, 0.43, 0]} s={[0.4, 0.035, 0.38]} r={0.015} c={c} ol={0.004} />
    <RB p={[0, 0.5, 0.185]} s={[0.17, 0.12, 0.025]} r={0.01} c={c} rot={[-0.1, 0, 0]} />
    <RB p={[0, 0.67, 0.205]} s={[0.38, 0.24, 0.03]} r={0.015} c={c} rot={[-0.12, 0, 0]} ol={0.004} />
    <Flat p={[0, 0.735, 0.2245]} s={[0.1, 0.03]} c={shade(c, -45)} rot={[-0.12, 0, 0]} circle />
    {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as V2[]).map(([sx, sz], i) => (
      <group key={i}>
        <Rod a={[sx * 0.165, 0.42, sz * 0.15]} b={[sx * 0.19, 0.012, sz * 0.18]} r={0.011} c={C.chairLeg} e />
        <Cyl p={[sx * 0.19, 0.008, sz * 0.18]} r={0.014} h={0.016} c="#3A3F4E" e={false} />
      </group>
    ))}
    <Rod a={[-0.18, 0.18, -0.165]} b={[0.18, 0.18, -0.165]} r={0.007} c={C.chairLeg} />
  </group>
);
export const StudentDesk: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.705, 0]} s={[0.6, 0.03, 0.45]} c={C.deskTop} />
    <Flat p={[0, 0.705, 0.2252]} s={[0.6, 0.026]} c={C.deskEdge} />
    <B p={[0, 0.6, -0.01]} s={[0.54, 0.008, 0.38]} c="#9AA6B4" />
    <B p={[0, 0.635, -0.195]} s={[0.54, 0.07, 0.008]} c="#9AA6B4" />
    {[-1, 1].map((sx) => <B key={sx} p={[sx * 0.27, 0.635, -0.01]} s={[0.008, 0.07, 0.38]} c="#9AA6B4" />)}
    {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as V2[]).map(([sx, sz], i) => (
      <group key={i}>
        <Cyl p={[sx * 0.27, 0.345, sz * 0.19]} r={0.014} h={0.69} c={C.deskLeg} seg={10} />
        <Cyl p={[sx * 0.27, 0.008, sz * 0.19]} r={0.017} h={0.016} c="#3A3F4E" e={false} />
      </group>
    ))}
    {[-1, 1].map((sx) => <B key={"bar" + sx} p={[sx * 0.27, 0.14, 0]} s={[0.016, 0.02, 0.38]} c={C.deskLeg} />)}
  </group>
);
export const Apple: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Sph p={[0, 0.038, 0]} r={0.04} sc={[1, 0.9, 1]} c="#D9443A" ol={0.003} />
    <Sph p={[-0.012, 0.05, 0.02]} r={0.012} c="#EE7A6A" />
    <Cyl p={[0, 0.082, 0]} r={0.003} h={0.022} c="#5A3A2A" rot={[0, 0, 0.2]} e={false} />
    <mesh position={[0.013, 0.085, 0]} rotation={[0, 0, -0.6]} scale={[0.018, 0.008, 1]}><circleGeometry args={[1, 12]} /><Lam c="#79B26A" side={THREE.DoubleSide} /></mesh>
  </group>
);
export const PottedPlantFern: React.FC<{ p: V3; s?: number; pot?: string; n?: number; seed?: number }> = ({ p, s = 1, pot = "#6E8EA8", n = 18, seed = 77 }) => {
  const fr = React.useMemo(() => { const r = mulberry(seed); return Array.from({ length: n }, (_, i) => ({ a: (i / n) * PI * 2 + r() * 0.35, tilt: 0.45 + r() * 0.75, len: 0.45 + r() * 0.28, c: r() < 0.5 ? "#6E9E5A" : "#7FB06A" })); }, [n, seed]);
  return (
    <group position={p} scale={s}>
      <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.17, 0], [0.22, 0.34], [0.235, 0.36], [0.235, 0.33], [0, 0.33]]} c={pot} ol={0.03} />
      <Flat p={[0, 0.336, 0]} s={[0.42, 0.42]} c="#4A3A30" rot={[-PI / 2, 0, 0]} circle />
      {fr.map((f, i) => (
        <group key={i} position={[0, 0.34, 0]} rotation={[0, f.a, 0]}>
          <group rotation={[f.tilt, 0, 0]}>
            <mesh geometry={frondGeo()} scale={[f.len * 0.9, f.len, 1]}><Lam c={f.c} side={THREE.DoubleSide} /></mesh>
            <B p={[0, f.len * 0.5, 0.002]} s={[0.006, f.len * 0.98, 0.002]} c="#4E7A44" e={false} />
          </group>
        </group>
      ))}
    </group>
  );
};
export const SpiderPlant: React.FC<{ p: V3; s?: number; pot?: string }> = ({ p, s = 1, pot = "#E86A6A" }) => {
  const lv = React.useMemo(() => { const r = mulberry(91); return Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * PI * 2 + r() * 0.4, tilt: 0.4 + r() * 1.0, len: 0.16 + r() * 0.12 })); }, []);
  return (
    <group position={p} scale={s}>
      <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.055, 0], [0.07, 0.09], [0.075, 0.1], [0.075, 0.09], [0, 0.09]]} c={pot} ol={0.04} />
      {lv.map((l, i) => (
        <group key={i} position={[0, 0.095, 0]} rotation={[0, l.a, 0]}>
          <group rotation={[l.tilt, 0, 0]}>
            <mesh geometry={strapGeo()} scale={[0.022, l.len, 1]}><Lam c={i % 2 ? "#8CC07A" : "#6FA05E"} side={THREE.DoubleSide} /></mesh>
            <mesh geometry={strapGeo()} scale={[0.007, l.len * 0.95, 1]} position={[0, 0, 0.001]}><Lam c="#E8F0D8" side={THREE.DoubleSide} /></mesh>
          </group>
        </group>
      ))}
    </group>
  );
};
export const Cactus: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.045, 0], [0.055, 0.07], [0.06, 0.075], [0, 0.075]]} c="#D98A5A" ol={0.04} />
    <Cyl p={[0, 0.14, 0]} r={0.03} h={0.13} c="#6E9E5A" seg={12} />
    <Sph p={[0, 0.205, 0]} r={0.03} c="#6E9E5A" />
    <Rod a={[0.02, 0.14, 0]} b={[0.06, 0.15, 0]} r={0.014} c="#6E9E5A" />
    <Cyl p={[0.062, 0.18, 0]} r={0.014} h={0.06} c="#6E9E5A" seg={10} e={false} />
    <Sph p={[0.062, 0.21, 0]} r={0.014} c="#6E9E5A" />
    <Sph p={[0, 0.238, 0]} r={0.009} c="#F2A6C8" />
  </group>
);
export const Sunflower: React.FC<{ p: V3; s?: number; ry?: number }> = ({ p, s = 1, ry = 0 }) => (
  <group position={p} scale={s} rotation={[0, ry, 0]}>
    <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.06, 0], [0.075, 0.11], [0.082, 0.12], [0.082, 0.11], [0, 0.11]]} c="#5BA6E0" ol={0.04} />
    <Cyl p={[0, 0.33, 0]} r={0.007} h={0.44} c="#5E9450" seg={8} e={false} />
    {[0.22, 0.34].map((y, i) => <mesh key={i} position={[(i ? -1 : 1) * 0.035, y, 0]} rotation={[0, 0, (i ? 1 : -1) * 0.6]} scale={[0.04, 0.02, 1]}><circleGeometry args={[1, 14]} /><Lam c="#6FA05E" side={THREE.DoubleSide} /></mesh>)}
    <group position={[0, 0.56, 0.01]} rotation={[-0.25, 0, 0]}>
      {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.055, Math.sin(a) * 0.055, -0.002]} rotation={[0, 0, a]} scale={[0.034, 0.013, 1]}><circleGeometry args={[1, 10]} /><Lam c={i % 2 ? "#F2C14E" : "#F5CF62"} side={THREE.DoubleSide} /></mesh>; })}
      <Flat p={[0, 0, 0.002]} s={[0.08, 0.08]} c="#6A4A2A" circle side={THREE.DoubleSide} />
      <Flat p={[-0.01, 0.01, 0.003]} s={[0.03, 0.03]} c="#7E5A36" circle />
    </group>
  </group>
);
export const BeanCup: React.FC<{ p: V3; i: number }> = ({ p, i }) => {
  const h = 0.03 + hash1(i * 3.1) * 0.05;
  return (
    <group position={p}>
      <Cyl p={[0, 0.035, 0]} r={0.03} r2={0.034} h={0.07} c="#F4F0E6" />
      <Flat p={[0, 0.068, 0]} s={[0.064, 0.064]} c="#4A3A30" rot={[-PI / 2, 0, 0]} circle />
      <Flat p={[0, 0.035, 0.0345]} s={[0.04, 0.014]} c={BUNT[i % 8]} />
      <Cyl p={[0, 0.07 + h / 2, 0]} r={0.003} h={h} c="#9CC88A" seg={6} e={false} />
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.013, 0.07 + h, 0]} rotation={[0, 0, sx * -0.5]} scale={[0.014, 0.008, 1]}><circleGeometry args={[1, 10]} /><Lam c="#79B26A" side={THREE.DoubleSide} /></mesh>)}
    </group>
  );
};
export const Backpack: React.FC<{ p: V3; c: string; ry?: number; s?: number; rot?: V3 }> = ({ p, c, ry = 0, s = 1, rot }) => (
  <group position={p} rotation={rot ?? [0, ry, 0]} scale={s}>
    <RB p={[0, 0, 0]} s={[0.28, 0.36, 0.13]} r={0.05} c={c} ol={0.005} />
    <RB p={[0, -0.07, 0.07]} s={[0.2, 0.15, 0.05]} r={0.025} c={shade(c, -22)} ol={0.004} />
    <Flat p={[0, 0.0, 0.0955]} s={[0.17, 0.006]} c={shade(c, -60)} />
    <B p={[0.07, -0.0, 0.098]} s={[0.012, 0.02, 0.006]} c={C.metal} />
    <mesh position={[0, 0.18, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.035, 0.008, 6, 14, PI]} /><Lam c={shade(c, -30)} /></mesh>
    <Flat p={[0, 0.115, 0.0655]} s={[0.24, 0.006]} c={shade(c, -50)} />
  </group>
);

/* ================================================================== FRONT WALL (z = 0) */
const Clock: React.FC<{ p: V3; t: number; h: number; m: number }> = ({ p, t, h, m }) => {
  const mm = m + t / 60; const ha = (((h % 12) + mm / 60) / 12) * PI * 2, ma = (mm / 60) * PI * 2, sa = ((t % 60) / 60) * PI * 2;
  return (
    <group position={p}>
      <Cyl p={[0, 0, 0.025]} r={0.165} h={0.05} c="#3A3550" rot={[PI / 2, 0, 0]} seg={40} />
      <Cyl p={[0, 0, 0.051]} r={0.145} h={0.004} c="#F4F0E6" rot={[PI / 2, 0, 0]} seg={40} e={false} />
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} rotation={[0, 0, (-i / 12) * PI * 2]}><B p={[0, 0.122, 0.055]} s={[i % 3 ? 0.007 : 0.013, i % 3 ? 0.018 : 0.03, 0.003]} c={INK} e={false} /></group>
      ))}
      <group rotation={[0, 0, -ha]}><B p={[0, 0.035, 0.058]} s={[0.014, 0.085, 0.003]} c={INK} e={false} /></group>
      <group rotation={[0, 0, -ma]}><B p={[0, 0.055, 0.061]} s={[0.009, 0.12, 0.003]} c={INK} e={false} /></group>
      <group rotation={[0, 0, -sa]}><B p={[0, 0.04, 0.064]} s={[0.003, 0.13, 0.002]} c="#D9534A" e={false} /></group>
      <Cyl p={[0, 0, 0.064]} r={0.011} h={0.008} c="#D9534A" rot={[PI / 2, 0, 0]} e={false} />
      <Glow p={[-0.05, 0.06, 0.054]} s={[0.07, 0.03]} c="#FFFFFF" op={0.35} rot={[0, 0, 0.6]} />
    </group>
  );
};

const FrontWall: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* whiteboard */}
    <group position={[0, 1.55, 0]}>
      <B p={[0, 0, 0.015]} s={[2.6, 1.1, 0.03]} c={C.board} />
      <TexPlane p={[0, 0, 0.0315]} s={[2.56, 1.06]} map={T.board()} alpha />
      <Glow p={[0.55, 0.05, 0.031]} s={[0.18, 1.05]} c="#FFFFFF" op={0.22} rot={[0, 0, 0.45]} />
      <Glow p={[0.8, 0.05, 0.031]} s={[0.07, 1.05]} c="#FFFFFF" op={0.18} rot={[0, 0, 0.45]} />
      <B p={[0, 0.57, 0.025]} s={[2.7, 0.045, 0.05]} c={C.alu} />
      <B p={[0, -0.57, 0.025]} s={[2.7, 0.045, 0.05]} c={C.alu} />
      <B p={[-1.33, 0, 0.025]} s={[0.045, 1.18, 0.05]} c={C.alu} />
      <B p={[1.33, 0, 0.025]} s={[0.045, 1.18, 0.05]} c={C.alu} />
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as V2[]).map(([sx, sy], i) => <B key={i} p={[sx * 1.33, sy * 0.57, 0.03]} s={[0.06, 0.06, 0.055]} c="#8E909A" />)}
      {/* marker tray */}
      <B p={[0, -0.61, 0.065]} s={[1.8, 0.02, 0.11]} c={C.alu} />
      <B p={[0, -0.59, 0.118]} s={[1.8, 0.04, 0.008]} c={C.alu} />
      {["#3A5ABF", "#D9534A", "#3F9A52", "#2B2A3A"].map((c, i) => <Marker key={i} p={[-0.6 + i * 0.13, -0.589, 0.06]} c={c} ry={(hash1(i) - 0.5) * 0.15} />)}
      <B p={[0.32, -0.587, 0.065]} s={[0.15, 0.025, 0.06]} c="#C9A36B" />
      <B p={[0.32, -0.594, 0.065]} s={[0.15, 0.012, 0.06]} c="#4A4E66" e={false} />
      <Flat p={[0.55, -0.599, 0.07]} s={[0.12, 0.04]} c="#9AA0B8" op={0.5} rot={[-PI / 2, 0, 0]} />
      {/* worksheets held by 5 magnets */}
      <Poster p={[1.08, 0.22, 0.03]} s={[0.24, 0.31]} map={T.worksheet(0)} rot={0.03} tape={false} />
      <Poster p={[1.1, -0.2, 0.03]} s={[0.24, 0.31]} map={T.worksheet(1)} rot={-0.04} tape={false} />
      {([[1.0, 0.36, "#E86A6A"], [1.17, 0.36, "#F2C14E"], [1.03, -0.06, "#5BA6E0"], [1.19, -0.07, "#79B26A"], [-1.18, 0.44, "#B48FCB"]] as [number, number, string][]).map(([x, y, c], i) => (
        <Cyl key={i} p={[x, y, 0.045]} r={0.02} h={0.016} c={c} rot={[PI / 2, 0, 0]} />
      ))}
      <Poster p={[-1.12, 0.35, 0.03]} s={[0.16, 0.16]} map={T.pinned(1)} rot={0.05} tape={false} />
    </group>
    {/* projector screen case + pull handle */}
    <group position={[0, 2.37, 0.075]}>
      <RB p={[0, 0, 0]} s={[2.9, 0.1, 0.1]} r={0.04} c="#F4F2EE" ol={0.005} />
      {[-1, 1].map((sx) => <B key={sx} p={[sx * 1.47, 0, 0]} s={[0.05, 0.12, 0.12]} c="#C8C6CE" />)}
      <Cyl p={[0, -0.09, 0.03]} r={0.002} h={0.08} c="#6E6A7A" e={false} />
      <B p={[0, -0.135, 0.03]} s={[0.07, 0.025, 0.015]} c="#6E6A7A" />
      <B p={[0, -0.05, 0.035]} s={[2.6, 0.01, 0.02]} c="#2B2A3A" e={false} />
    </group>
    {/* speakers on brackets */}
    {[-1, 1].map((sx) => (
      <group key={sx} position={[sx * 1.62, 2.0, 0]}>
        <B p={[0, -0.12, 0.04]} s={[0.08, 0.015, 0.08]} c={C.metal} />
        <RB p={[0, 0, 0.06]} s={[0.13, 0.2, 0.11]} r={0.015} c={C.dark} ol={0.004} />
        <Flat p={[0, 0.03, 0.1155]} s={[0.08, 0.08]} c="#555A6A" circle />
        <Flat p={[0, -0.06, 0.1155]} s={[0.035, 0.035]} c="#555A6A" circle />
        <Glow p={[0.045, -0.085, 0.116]} s={[0.008, 0.008]} c="#7CF29A" circle />
      </group>
    ))}
    {/* alphabet border */}
    {Array.from({ length: 26 }, (_, i) => <TexPlane key={i} p={[-3.75 + i * 0.3, 2.72, 0.006]} s={[0.26, 0.2]} map={T.abc(i)} rot={[0, 0, (hash1(i) - 0.5) * 0.08]} />)}
    <Clock p={[1.8, 2.4, 0.01]} t={t} h={10} m={15} />
    {/* cork board */}
    <group position={[-2.4, 1.4, 0]}>
      <B p={[0, 0, 0.014]} s={[1.48, 1.08, 0.028]} c="#A8845E" />
      <mesh position={[0, 0, 0.03]}><planeGeometry args={[1.4, 1.0]} /><Lam c="#FFFFFF" map={T.cork()} po /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const col = i % 4, row = Math.floor(i / 4); const x = -0.52 + col * 0.33 + (hash1(i + 4) - 0.5) * 0.06, y = 0.22 - row * 0.44 + (hash1(i + 9) - 0.5) * 0.05;
        if (i === 6) return null;
        const w = 0.22 + hash1(i) * 0.06, h = 0.28 + hash1(i + 2) * 0.05;
        return (
          <group key={i}>
            <Poster p={[x, y, 0.03]} s={[w, h]} map={T.pinned(i)} rot={(hash1(i + 1) - 0.5) * 0.12} tape={false} />
            <Sph p={[x, y + h / 2 - 0.025, 0.045]} r={0.013} c={BUNT[(i * 3) % 8]} ol={0.002} />
          </group>
        );
      })}
      <Poster p={[0.42, -0.22, 0.033]} s={[0.34, 0.24]} map={T.photo()} rot={-0.05} tape={false} />
      <Sph p={[0.42, -0.12, 0.05]} r={0.013} c="#F2C14E" ol={0.002} />
      {([[-0.6, 0.38, "#F2C14E"], [-0.1, -0.4, "#F2A6C8"], [0.62, 0.4, "#79B26A"]] as [number, number, string][]).map(([x, y, c], i) => <Flat key={i} p={[x, y, 0.036]} s={[0.1, 0.1]} c={c} rot={[0, 0, (hash1(i + 30) - 0.5) * 0.3]} />)}
      <Cable pts={[[-0.52, 0.32, 0.048], [-0.33, 0.26, 0.05], [-0.19, 0.28, 0.048], [0.0, 0.2, 0.05], [0.14, 0.27, 0.048], [0.35, 0.18, 0.05], [0.46, 0.31, 0.048]]} r={0.003} c="#D9534A" seg={48} />
      {([[-0.52, 0.32], [-0.19, 0.28], [0.14, 0.27], [0.46, 0.31]] as V2[]).map(([x, y], i) => <Sph key={i} p={[x, y, 0.05]} r={0.011} c="#D9534A" />)}
    </group>
    {/* solar system poster + times tables */}
    <Poster p={[2.5, 1.5, 0]} s={[0.92, 0.69]} map={T.solar()} rot={0.01} />
    <Poster p={[3.52, 1.55, 0]} s={[0.6, 0.63]} map={T.times()} rot={-0.015} />
    <WallSocket p={[1.55, 0.3, 0]} />
    <WallSocket p={[-1.0, 0.3, 0]} />
    {/* white cable trunking: corner up to the ceiling */}
    <B p={[-3.92, 1.5, 0.02]} s={[0.05, 3.0, 0.035]} c="#F4F2EE" />
    {/* skirting */}
    <B p={[0, 0.05, 0.01]} s={[8, 0.1, 0.02]} c={C.skirt} />
  </group>
);

/* ================================================================== CEILING */
const Ceiling: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 3, 3.75]} rotation={[PI / 2, 0, 0]}><planeGeometry args={[8, 7.5]} /><Lam c="#FFFFFF" map={T.ceil()} /></mesh>
    {([[-1.6, 2.2], [1.6, 2.2], [-1.6, 5.1], [1.6, 5.1]] as V2[]).map(([x, z], i) => (
      <group key={i} position={[x, 2.985, z]}>
        <B p={[0, 0, 0]} s={[1.28, 0.03, 0.66]} c="#DCD8E2" />
        <Glow p={[0, -0.016, 0]} s={[1.2, 0.58]} c="#F4F2EA" rot={[PI / 2, 0, 0]} />
        {[-0.2, 0, 0.2].map((dz, k) => <Glow key={k} p={[0, -0.017, dz]} s={[1.18, 0.012]} c="#DAD6CE" rot={[PI / 2, 0, 0]} />)}
        <Halo p={[0, -0.03, 0]} size={[2.6, 1.8]} c="#FFF8EA" op={0.22} rot={[PI / 2, 0, 0]} />
      </group>
    ))}
    {/* vent grille */}
    <group position={[0, 2.99, 6.4]}>
      <B p={[0, 0, 0]} s={[0.6, 0.02, 0.6]} c="#DCD8E2" />
      {Array.from({ length: 7 }, (_, i) => <Flat key={i} p={[0, -0.011, -0.24 + i * 0.08]} s={[0.52, 0.03]} c="#9A94A8" rot={[PI / 2, 0, 0]} />)}
    </group>
    {/* smoke detector */}
    <Cyl p={[1.0, 2.98, 3.8]} r={0.07} h={0.04} c="#F4F2EE" />
    <Glow p={[1.03, 2.958, 3.8]} s={[0.012, 0.012]} c={Math.floor(t * 1.2) % 3 === 0 ? "#F0525A" : "#7A3A40"} rot={[PI / 2, 0, 0]} circle />
    {/* ceiling trunking: corner -> along x=-3.9 -> across to the projector */}
    <B p={[-3.9, 2.975, 1.52]} s={[0.05, 0.035, 3.0]} c="#F4F2EE" />
    <B p={[-1.95, 2.975, 3.0]} s={[3.9, 0.035, 0.05]} c="#F4F2EE" />
    {/* projector */}
    <group position={[0, 2.75, 3.0]}>
      <Cyl p={[0, 0.2, 0]} r={0.09} h={0.02} c="#C8C6CE" />
      <Cyl p={[0, 0.12, 0]} r={0.018} h={0.16} c="#C8C6CE" />
      <RB p={[0, 0, 0]} s={[0.34, 0.1, 0.28]} r={0.03} c="#E9E7E3" ol={0.005} />
      {Array.from({ length: 5 }, (_, i) => <Flat key={i} p={[0.1711, 0, -0.08 + i * 0.035]} s={[0.012, 0.05]} c="#8E8A96" rot={[0, PI / 2, 0]} />)}
      <Cyl p={[-0.06, 0, -0.15]} r={0.042} h={0.04} c={C.dark} rot={[PI / 2, 0, 0]} />
      <Glow p={[-0.06, 0, -0.171]} s={[0.06, 0.06]} c="#DDEBFF" rot={[0, PI, 0]} circle />
      <Halo p={[-0.06, 0, -0.18]} size={0.3} c="#DDEBFF" op={0.6} rot={[0, PI, 0]} />
      <Glow p={[0.12, 0.051, -0.1]} s={[0.012, 0.012]} c={Math.floor(t * 2) % 2 ? "#7CF29A" : "#5FC27A"} rot={[-PI / 2, 0, 0]} circle />
      <Rod a={[0.17, 0.0, 0.1]} b={[0.17, 0.2, 0.06]} r={0.006} c="#2B2A3A" />
    </group>
    <Beam from={[-0.06, 2.75, 2.83]} to={[0, 1.6, 0.04]} r={0.95} op={0.08} />
  </group>
);
/** soft additive cone from a point to a target (projector beam) */
const Beam: React.FC<{ from: V3; to: V3; r: number; op: number }> = ({ from, to, r, op }) => {
  const { mid, quat, len } = React.useMemo(() => {
    const A = new THREE.Vector3(...from), Bv = new THREE.Vector3(...to); const d = A.clone().sub(Bv); const len = d.length();
    return { mid: A.clone().add(Bv).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), len };
  }, [from.join(), to.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={mid} quaternion={quat}>
      <coneGeometry args={[r, len, 32, 1, true]} />
      <meshBasicMaterial color="#EAF2FF" transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
};

/* ================================================================== TEACHER AREA */
const TeacherArea: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* desk */}
    <group position={[-1.6, 0, 1.1]}>
      <B p={[0, 0.735, 0]} s={[1.4, 0.03, 0.7]} c={C.tDesk} e={INK2} />
      <Flat p={[0, 0.735, 0.3502]} s={[1.4, 0.022]} c={C.tDeskDark} />
      <B p={[0, 0.44, 0.32]} s={[1.36, 0.52, 0.02]} c={C.tDeskDark} />
      <Flat p={[0, 0.44, 0.3302]} s={[1.24, 0.42]} c="#8E6E52" />
      <B p={[-0.48, 0.36, 0]} s={[0.4, 0.72, 0.66]} c={C.tDeskDark} />
      {[0.53, 0.2].map((y, i) => (
        <group key={i}>
          <B p={[-0.48, y, -0.335]} s={[0.36, i ? 0.3 : 0.3, 0.02]} c={C.tDesk} />
          <B p={[-0.48, y + 0.06, -0.352]} s={[0.12, 0.018, 0.018]} c={C.metal} />
          <Flat p={[-0.48, y - 0.06, -0.3455]} s={[0.07, 0.025]} c="#F4F0E6" rot={[0, PI, 0]} />
        </group>
      ))}
      {[-1, 1].map((sz) => <B key={sz} p={[0.66, 0.36, sz * 0.3]} s={[0.05, 0.72, 0.05]} c={C.tDeskDark} />)}
      <B p={[0.66, 0.06, 0]} s={[0.04, 0.04, 0.56]} c={C.tDeskDark} />
      {/* props on top (y 0.75) */}
      <group position={[-0.58, 0.75, -0.25]}>
        <Cyl p={[0, 0.01, 0]} r={0.06} h={0.02} c="#3E8C8A" />
        <Rod a={[0, 0.02, 0]} b={[0.04, 0.26, 0.03]} r={0.008} c="#3E8C8A" e />
        <Rod a={[0.04, 0.26, 0.03]} b={[0.17, 0.3, 0.12]} r={0.007} c="#3E8C8A" e />
        <Sph p={[0.04, 0.26, 0.03]} r={0.014} c="#2B2A3A" />
        <group position={[0.19, 0.28, 0.14]} rotation={[0.9, 0, -0.35]}>
          <Cyl p={[0, 0, 0]} r={0.035} r2={0.085} h={0.1} c="#3E8C8A" open />
          <Cyl p={[0, 0.06, 0]} r={0.018} h={0.03} c="#3E8C8A" />
        </group>
      </group>
      <group position={[-0.4, 0.75, -0.22]}>
        <Cyl p={[0, 0.055, 0]} r={0.04} h={0.11} c="#5BA6E0" />
        {[["#F2C14E", 0.1, 0.02], ["#E86A6A", -0.12, -0.01], ["#3A5ABF", 0.05, -0.15], ["#79B26A", -0.18, 0.12], ["#2B2A3A", 0.2, 0.2]].map(([c, rx, rz], i) => (
          <Cyl key={i} p={[((rz as number) * 0.15), 0.14, ((rx as number) * 0.15)]} r={0.005} h={0.17} c={c as string} rot={[rx as number, 0, rz as number]} seg={6} e={false} />
        ))}
        <mesh position={[0.012, 0.2, 0]} rotation={[0, 0, 0.3]}><torusGeometry args={[0.015, 0.004, 6, 12]} /><Lam c="#E86A6A" /></mesh>
      </group>
      <group position={[-0.6, 0.75, 0.12]}>
        <Cyl p={[0, 0.11, 0]} r={0.038} h={0.22} c="#5B8FD9" />
        <Cyl p={[0, 0.06, 0]} r={0.0385} h={0.025} c="#E9E7E3" e={false} />
        <Cyl p={[0, 0.24, 0]} r={0.034} h={0.04} c="#2B2A3A" />
        <B p={[0.012, 0.11, 0.038]} s={[0.02, 0.06, 0.002]} c="#F4F0E6" e={false} />
      </group>
      {/* the 'tired' tea: mug, tag on a string, steam */}
      <ClassMug p={[-0.3, 0.75, 0.18]} c="#C9B8D8" ry={-0.6} fill="#A0703E" />
      <Cable pts={[[-0.31, 0.83, 0.18], [-0.33, 0.845, 0.2], [-0.34, 0.82, 0.22], [-0.345, 0.78, 0.225]]} r={0.0012} c="#F4F0E6" seg={16} />
      <B p={[-0.345, 0.77, 0.226]} s={[0.025, 0.03, 0.002]} c="#F2C14E" />
      <Steam p={[-0.3, 0.84, 0.18]} t={t} />
      <ClassMug p={[0.28, 0.75, -0.2]} c="#F4F2EE" ry={-0.3} heart fill="#6A4A2A" />
      {/* marking papers */}
      {Array.from({ length: 7 }, (_, i) => <B key={i} p={[0.02 + (hash1(i) - 0.5) * 0.02, 0.753 + i * 0.005, 0.02 + (hash1(i + 3) - 0.5) * 0.02]} s={[0.21, 0.004, 0.297]} c={C.paper} rot={[0, (hash1(i + 7) - 0.5) * 0.22, 0]} e={i === 6 ? INK : false} />)}
      <mesh position={[0.02, 0.7885, 0.02]} rotation={[-PI / 2, 0, (hash1(13) - 0.5) * 0.22]}><planeGeometry args={[0.2, 0.285]} /><Lam c="#FFFFFF" map={T.pinned(0)} po /></mesh>
      <Pencil p={[0.12, 0.79, 0.1]} ry={0.5} c="#D9534A" />
      <B p={[0.25, 0.765, 0.2]} s={[0.17, 0.03, 0.24]} c="#7A4E6E" rot={[0, 0.15, 0]} />
      <Flat p={[0.25, 0.781, 0.2]} s={[0.09, 0.04]} c="#F4F0E6" rot={[-PI / 2, 0, 0.15]} />
      <Apple p={[0.5, 0.75, 0.22]} />
      {/* tissue box + sanitiser */}
      <group position={[0.46, 0.75, -0.18]}>
        <B p={[0, 0.05, 0]} s={[0.22, 0.1, 0.12]} c="#7FB7A8" />
        {[-0.06, 0, 0.06].map((x, i) => <Flat key={i} p={[x, 0.05, 0.0605]} s={[0.03, 0.03]} c="#F4F0E6" circle />)}
        <Sph p={[0, 0.12, 0]} r={0.035} sc={[1.3, 0.9, 0.7]} c="#FBFAF6" flat seg={7} />
      </group>
      <group position={[0.63, 0.75, -0.26]}>
        <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.03, 0], [0.032, 0.09], [0.02, 0.11], [0.008, 0.115], [0, 0.115]]} c="#BFE0E8" ol={0.05} />
        <Cyl p={[0, 0.125, 0]} r={0.008} h={0.025} c="#F4F2EE" />
        <B p={[0.012, 0.14, 0]} s={[0.035, 0.012, 0.014]} c="#F4F2EE" />
        <Flat p={[0, 0.05, 0.0325]} s={[0.035, 0.04]} c="#5BA6E0" />
      </group>
      {/* lanyard + keys at the corner */}
      <Cable pts={[[0.55, 0.752, 0.0], [0.62, 0.752, -0.05], [0.68, 0.752, 0.02], [0.64, 0.752, 0.1], [0.57, 0.752, 0.07]]} r={0.005} c="#3E8C8A" closed seg={40} />
      <mesh position={[0.66, 0.7525, 0.12]} rotation={[-PI / 2, 0, 0]}><torusGeometry args={[0.014, 0.002, 6, 16]} /><Lam c={C.metal} /></mesh>
      {[0, 1, 2].map((i) => <B key={i} p={[0.67 + i * 0.012, 0.753, 0.15 + i * 0.008]} s={[0.012, 0.003, 0.045]} c={i === 1 ? "#D9C27A" : C.metal} rot={[0, -0.3 + i * 0.3, 0]} />)}
      <B p={[0.6, 0.754, -0.08]} s={[0.055, 0.003, 0.085]} c="#F4F0E6" rot={[0, 0.3, 0]} />
    </group>
    {/* teacher chair on casters (faces +z, toward the class) + spare cardigan */}
    <group position={[-1.55, 0, 0.52]} rotation={[0, 0.25, 0]}>
      <RB p={[0, 0.47, 0]} s={[0.46, 0.08, 0.44]} r={0.03} c={C.tChair} ol={0.005} />
      <RB p={[0, 0.8, -0.22]} s={[0.44, 0.5, 0.07]} r={0.03} c={C.tChair} ol={0.005} rot={[0.1, 0, 0]} />
      <B p={[0, 0.55, -0.2]} s={[0.06, 0.18, 0.03]} c="#2B2A3A" />
      <Cyl p={[0, 0.3, 0]} r={0.025} h={0.32} c="#9AA0AC" />
      {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * PI * 2; return (
        <group key={i}>
          <Rod a={[0, 0.1, 0]} b={[Math.cos(a) * 0.28, 0.06, Math.sin(a) * 0.28]} r={0.016} c="#2B2A3A" />
          <Sph p={[Math.cos(a) * 0.28, 0.03, Math.sin(a) * 0.28]} r={0.028} c="#2B2A3A" />
        </group>
      ); })}
      {[-1, 1].map((sx) => <group key={sx}><B p={[sx * 0.25, 0.62, 0.0]} s={[0.05, 0.03, 0.3]} c="#2B2A3A" /><B p={[sx * 0.25, 0.55, -0.05]} s={[0.025, 0.14, 0.025]} c="#2B2A3A" /></group>)}
      {/* cardigan over the back */}
      <RB p={[0, 1.04, -0.205]} s={[0.4, 0.06, 0.12]} r={0.03} c="#A07A98" ol={0.004} />
      <RB p={[0, 0.88, -0.27]} s={[0.36, 0.3, 0.03]} r={0.015} c="#A07A98" ol={0.004} rot={[0.12, 0, 0]} />
      <RB p={[-0.2, 0.84, -0.17]} s={[0.07, 0.36, 0.05]} r={0.02} c="#956E8E" rot={[0.05, 0, 0.1]} />
      {[0.97, 0.9, 0.83, 0.76].map((y, i) => <Sph key={i} p={[0.04, y, -0.29]} r={0.009} c="#F4F0E6" />)}
    </group>
    {/* waste-paper bin + crumpled paper */}
    <group position={[-0.68, 0, 0.78]}>
      <Cyl p={[0, 0.16, 0]} r={0.13} r2={0.16} h={0.32} c="#8E96A2" open />
      <mesh position={[0, 0.005, 0]} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[0.13, 20]} /><Lam c="#6E7682" /></mesh>
      {([[0.03, 0.27, 0.02], [-0.05, 0.25, -0.03], [0.06, 0.3, -0.05], [-0.02, 0.32, 0.05]] as V3[]).map((q, i) => <Sph key={i} p={q} r={0.045} c={i % 2 ? C.paper : "#FBF8F0"} flat seg={5} ol={0.003} />)}
    </group>
    <Sph p={[-0.35, 0.04, 0.95]} r={0.04} c="#FBF8F0" flat seg={5} ol={0.003} />
    {/* computer cart + laptop */}
    <ComputerCart t={t} />
  </group>
);
const Steam: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    {[0, 1, 2].map((i) => {
      const k = (t * 0.45 + i / 3) % 1; const op = Math.sin(k * PI) * 0.42;
      return <mesh key={i} position={[Math.sin(t * 1.3 + i * 2) * 0.012 + (i - 1) * 0.008, k * 0.16, 0]} scale={0.04 + k * 0.05}><planeGeometry args={[1, 1.6]} /><meshBasicMaterial map={T.puff()} color="#FFFFFF" transparent opacity={op} depthWrite={false} toneMapped={false} /></mesh>;
    })}
  </group>
);
const ComputerCart: React.FC<{ t: number }> = ({ t }) => {
  const flick = 0.94 + 0.06 * hash1(Math.floor(t * 12));
  return (
    <group>
      <group position={[-3.15, 0, 1.35]}>
        {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as V2[]).map(([sx, sz], i) => (
          <group key={i}>
            <B p={[sx * 0.28, 0.45, sz * 0.2]} s={[0.035, 0.82, 0.035]} c="#6E7A8E" />
            <Sph p={[sx * 0.28, 0.03, sz * 0.2]} r={0.03} c="#2B2A3A" />
          </group>
        ))}
        {[0.12, 0.47].map((y, i) => <B key={i} p={[0, y, 0]} s={[0.6, 0.025, 0.44]} c="#4F6FB0" />)}
        <B p={[0, 0.86, 0]} s={[0.62, 0.03, 0.46]} c="#4F6FB0" />
        {/* paper reams + a cable basket */}
        <B p={[-0.12, 0.17, 0.0]} s={[0.3, 0.07, 0.22]} c={C.paper} />
        <B p={[-0.12, 0.215, 0.0]} s={[0.3, 0.02, 0.22]} c="#E86A6A" />
        <B p={[0.17, 0.175, 0.02]} s={[0.2, 0.09, 0.3]} c="#E9E2D6" />
        <Cable pts={[[0.1, 0.22, -0.05], [0.16, 0.25, 0.0], [0.22, 0.21, 0.05], [0.14, 0.23, 0.1], [0.2, 0.24, -0.08]]} r={0.006} c="#2B2A3A" seg={30} />
        <B p={[0.05, 0.52, 0.0]} s={[0.35, 0.07, 0.25]} c={C.dark} />
        <Glow p={[0.18, 0.52, 0.1255]} s={[0.012, 0.012]} c="#7CF29A" circle />
        <B p={[-0.2, 0.53, 0.02]} s={[0.12, 0.09, 0.16]} c="#F2C14E" />
        {/* laptop (faces the class, turned a little toward the teacher desk) */}
        <group position={[0.0, 0.875, 0.02]} rotation={[0, 0.45, 0]}>
          <RB p={[0, 0.01, 0]} s={[0.34, 0.02, 0.24]} r={0.008} c="#9AA0AC" ol={0.003} />
          <Flat p={[0, 0.0205, 0.015]} s={[0.3, 0.13]} c="#5E6474" rot={[-PI / 2, 0, 0]} />
          <Flat p={[0, 0.0206, 0.095]} s={[0.1, 0.05]} c="#B8BCC6" rot={[-PI / 2, 0, 0]} />
          <group position={[0, 0.02, -0.12]} rotation={[-0.32, 0, 0]}>
            <RB p={[0, 0.115, 0]} s={[0.34, 0.23, 0.012]} r={0.005} c="#9AA0AC" ol={0.003} />
            <Glow p={[0, 0.118, 0.0065]} s={[0.31, 0.195]} c="#CFE3F0" />
            <mesh position={[0, 0.118, 0.007]}><planeGeometry args={[0.3, 0.188]} /><meshBasicMaterial map={T.laptop()} toneMapped={false} transparent opacity={flick} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-4} /></mesh>
            <Halo p={[0, 0.118, 0.03]} size={0.6} c="#CFE3F0" op={0.25} />
          </group>
        </group>
        <RB p={[0.24, 0.885, 0.12]} s={[0.05, 0.02, 0.08]} r={0.01} c="#E9E7E3" ol={0.002} />
      </group>
      {/* cable: laptop -> down the cart -> taped across the floor -> corner trunking */}
      <Cable pts={[[-3.2, 0.9, 1.2], [-3.3, 0.8, 1.13], [-3.31, 0.45, 1.13], [-3.3, 0.1, 1.12], [-3.25, 0.012, 1.0], [-3.45, 0.012, 0.65], [-3.7, 0.012, 0.32], [-3.88, 0.012, 0.1], [-3.92, 0.2, 0.03]]} r={0.007} c="#2B2A3A" seg={80} />
      {([[-3.35, 0.83, 0.9], [-3.57, 0.48, 0.8], [-3.8, 0.2, 0.75]] as V3[]).map(([x, z, a], i) => <Flat key={i} p={[x, 0.016, z]} s={[0.07, 0.14]} c="#F2C14E" rot={[-PI / 2, 0, a]} />)}
      <Shadow p={[-3.15, 0.003, 1.35]} s={[0.85, 0.65]} tex="rect" op={0.45} />
    </group>
  );
};

/* ================================================================== STUDENT DESKS */
const COLS = [-2.1, -0.7, 0.7, 2.1];
const ROWS = [2.6, 3.9, 5.2];
const YOU_ID = 6, FRIEND_ID = 7, CALC_ID = 5;
const DESKS = ROWS.flatMap((z, r) => COLS.map((x, c) => ({ x, z, id: r * 4 + c })));
const PUSHED: Record<number, { dx: number; dz: number; ry: number }> = { 3: { dx: 0.08, dz: 0.24, ry: 0.55 }, 8: { dx: -0.1, dz: 0.3, ry: -0.5 }, 9: { dx: 0.15, dz: 0.18, ry: 0.35 } };

const DeskStuff: React.FC<{ id: number }> = ({ id }) => {
  const r = mulberry(300 + id * 17);
  const v = {
    cover: COVERS[Math.floor(r() * COVERS.length)], bx: (r() - 0.5) * 0.06, bry: (r() - 0.5) * 0.35,
    pc: CASES[Math.floor(r() * CASES.length)], side: r() < 0.5 ? -1 : 1, pcry: (r() - 0.5) * 0.5,
    ruler: r() < 0.6, rry: (r() - 0.5) * 0.4, bottle: r() < 0.5, bc: BOTTLES[Math.floor(r() * BOTTLES.length)],
    rubber: r() < 0.6, sharp: r() < 0.4, pen1: CASES[Math.floor(r() * CASES.length)], pry: r() * PI, pen2: r() < 0.5,
    tray: r() < 0.7, tc: COVERS[Math.floor(r() * COVERS.length)],
  };
  const top = 0.72;
  return (
    <group>
      <ExerciseBook p={[v.bx, top, 0.04]} ry={v.bry} cover={v.cover} page={T.page(id)} page2={T.page(id + 40)} />
      <PencilCase p={[v.side * 0.17, top, -0.165]} ry={v.pcry} c={v.pc} />
      {v.ruler && <Ruler p={[-v.side * 0.1, top, -0.2]} ry={v.rry * 0.3} />}
      {v.bottle && <Bottle p={[-v.side * 0.24, top, -0.16]} c={v.bc} />}
      {v.rubber && <group position={[v.side * 0.24, top, 0.12]} rotation={[0, v.pry, 0]}><B p={[0, 0.008, 0]} s={[0.05, 0.015, 0.025]} c="#F4F0F4" /><B p={[0.012, 0.0085, 0]} s={[0.026, 0.017, 0.027]} c="#5BA6E0" e={false} /></group>}
      {v.sharp && <group position={[-v.side * 0.2, top, 0.14]}><B p={[0, 0.01, 0]} s={[0.03, 0.02, 0.022]} c="#E86A6A" /><Flat p={[0.0151, 0.01, 0]} s={[0.012, 0.012]} c={INK} rot={[0, PI / 2, 0]} circle /></group>}
      <Pencil p={[v.bx + 0.05, top + 0.009, 0.06]} ry={v.pry} c={v.pen1} />
      {v.pen2 && <Pencil p={[-v.side * 0.18, top, 0.15]} ry={v.pry + 1.2} c="#F2C14E" len={0.11} />}
      {v.tray && <group>{[0, 1, 2].map((k) => <B key={k} p={[-0.15 + k * 0.12, 0.618 + k * 0.004, 0.0]} s={[0.1 + k * 0.01, 0.015, 0.28]} c={k === 1 ? v.tc : COVERS[(id + k * 3) % COVERS.length]} e={k === 2 ? INK : false} />)}</group>}
      {id === CALC_ID && (
        <group position={[0.2, top, 0.1]} rotation={[0, -0.3, 0]}>
          <B p={[0, 0.006, 0]} s={[0.09, 0.012, 0.15]} c="#3A3F4E" />
          <Glow p={[0, 0.0125, -0.045]} s={[0.07, 0.03]} c="#C8D8B0" rot={[-PI / 2, 0, 0]} />
          {Array.from({ length: 16 }, (_, k) => <Flat key={k} p={[-0.03 + (k % 4) * 0.02, 0.0126, -0.005 + Math.floor(k / 4) * 0.018]} s={[0.014, 0.012]} c={k % 4 === 3 ? "#F29A4A" : "#D8D8E0"} rot={[-PI / 2, 0, 0]} />)}
        </group>
      )}
    </group>
  );
};
const YourDesk: React.FC = () => {
  const top = 0.72;
  return (
    <group>
      <ExerciseBook p={[-0.02, top, 0.05]} ry={0.12} cover="#3E8C8A" page={T.page(201)} page2={T.page(202, true)} />
      <PencilCase p={[0.16, top, -0.16]} ry={-0.25} c="#2F8F88" open />
      <Headphones p={[0.17, top + 0.06, -0.08]} rot={[-1.25, 0.6, 0.25]} s={0.95} />
      <Pencil p={[0.04, top + 0.009, 0.08]} ry={2.6} c="#5BA6E0" />
      <Pencil p={[-0.22, top, -0.17]} ry={0.3} c="#E86A6A" len={0.12} />
      <Ruler p={[-0.12, top, -0.19]} ry={0.06} />
      <group position={[0.24, top, 0.13]} rotation={[0, 0.7, 0]}><B p={[0, 0.008, 0]} s={[0.05, 0.015, 0.025]} c="#F4F0F4" /><B p={[0.012, 0.0085, 0]} s={[0.026, 0.017, 0.027]} c="#E86A6A" e={false} /></group>
      {[0, 1].map((k) => <B key={k} p={[-0.12 + k * 0.13, 0.62, 0.0]} s={[0.11, 0.016, 0.28]} c={k ? "#F2C14E" : "#3E8C8A"} />)}
    </group>
  );
};
const FriendDesk: React.FC = () => {
  const top = 0.72;
  return (
    <group>
      <ExerciseBook p={[0.0, top, 0.05]} ry={-0.2} cover="#E07A3A" page={T.page(211)} page2={T.page(212)} />
      <ExerciseBook p={[-0.18, top + 0.002, -0.12]} ry={0.4} cover="#79B26A" page={T.page(213)} open={false} />
      <Bottle p={[0.23, top, -0.15]} c="#E8893A" h={0.21} />
      {/* half-eaten granola bar */}
      <group position={[0.14, top, 0.14]} rotation={[0, 0.5, 0]}>
        <B p={[0, 0.008, 0]} s={[0.08, 0.015, 0.036]} c="#3FA36A" />
        <B p={[-0.045, 0.008, 0]} s={[0.012, 0.012, 0.04]} c="#D8DCE4" />
        <B p={[0.053, 0.0075, 0]} s={[0.03, 0.014, 0.03]} c="#C99A5E" />
        <Flat p={[0.02, 0.0158, 0]} s={[0.04, 0.012]} c="#F2C14E" rot={[-PI / 2, 0, 0]} />
        {([[0.09, 0.002, 0.02], [0.1, 0.002, -0.015], [0.075, 0.002, 0.03]] as V3[]).map((q, i) => <Sph key={i} p={q} r={0.004} c="#B8864A" flat seg={5} />)}
      </group>
      <PencilCase p={[-0.2, top, 0.12]} ry={0.2} c="#79B26A" />
      <Pencil p={[0.05, top + 0.009, 0.06]} ry={-0.4} c="#2B2A3A" />
    </group>
  );
};
const Desks: React.FC = () => (
  <group>
    {DESKS.map(({ x, z, id }) => {
      const pu = PUSHED[id]; const cx = x + (pu?.dx ?? 0), cz = z + 0.37 + (pu?.dz ?? 0), cry = pu?.ry ?? (hash1(id + 50) - 0.5) * 0.12;
      return (
        <group key={id}>
          <group position={[x, 0, z]}>
            <StudentDesk p={[0, 0, 0]} ry={0} />
            {id === YOU_ID ? <YourDesk /> : id === FRIEND_ID ? <FriendDesk /> : <DeskStuff id={id} />}
          </group>
          <SchoolChair p={[cx, 0, cz]} ry={cry} />
          <Shadow p={[x, 0.003, z]} s={[0.85, 0.62]} op={0.4} />
          <Shadow p={[cx, 0.0035, cz]} s={[0.55, 0.52]} op={0.32} />
        </group>
      );
    })}
    {/* things hung on chair backs: PE bag (your chair), backpacks */}
    <group position={[0.7, 0, 3.9 + 0.37]}>
      <Cable pts={[[-0.09, 0.62, 0.26], [-0.02, 0.78, 0.235], [0.04, 0.78, 0.235], [0.09, 0.62, 0.26]]} r={0.003} c="#F4F0E6" seg={20} />
      <RB p={[0, 0.48, 0.27]} s={[0.24, 0.3, 0.04]} r={0.018} c="#4F6FB0" rot={[-0.1, 0, 0]} ol={0.004} />
      <Flat p={[0, 0.52, 0.2925]} s={[0.07, 0.07]} c="#F2C14E" rot={[-0.1, 0, 0]} circle />
    </group>
    {([[1, "#E07A3A"], [10, "#B48FCB"], [4, "#3E8C8A"]] as [number, string][]).map(([id, c]) => {
      const d = DESKS[id]; const pu = PUSHED[id];
      return (
        <group key={id} position={[d.x + (pu?.dx ?? 0), 0, d.z + 0.37 + (pu?.dz ?? 0)]} rotation={[0, pu?.ry ?? 0, 0]}>
          <Backpack p={[0, 0.58, 0.3]} c={c} rot={[-0.12, 0, 0]} s={0.9} />
        </group>
      );
    })}
    {/* dropped pencil + paper scrap near your desk */}
    <Pencil p={[0.98, 0.002, 4.55]} ry={1.1} c="#F2C14E" />
    <Sph p={[0.45, 0.025, 4.62]} r={0.03} c="#FBF8F0" flat seg={5} ol={0.003} />
    <Flat p={[1.15, 0.004, 4.35]} s={[0.09, 0.06]} c="#FAF7EE" rot={[-PI / 2, 0, 0.5]} />
    <Flat p={[-1.2, 0.004, 3.4]} s={[0.07, 0.05]} c="#F2C14E" rot={[-PI / 2, 0, -0.3]} />
  </group>
);

/* ================================================================== LEFT WALL (x = -4) */
const LeftWall: React.FC = () => {
  const tubs = React.useMemo(() => { const r = mulberry(141); return Array.from({ length: 12 }, () => ({ c: TUBS[Math.floor(r() * TUBS.length)], stuff: r() < 0.5, sc: CASES[Math.floor(r() * CASES.length)] })); }, []);
  const hooks = ["#4F6FB0", "#E07A3A", "#79B26A", "coatA", "#B48FCB", "#E86A6A", "coatB", "#3E8C8A"];
  return (
    <group>
      <mesh position={[-4, 1.5, 3.75]} rotation={[0, PI / 2, 0]}><planeGeometry args={[7.5, 3]} /><Lam c={C.wallSide} /></mesh>
      <OnLeft>
        <B p={[-3.75, 0.05, 0.01]} s={[7.5, 0.1, 0.02]} c={C.skirt} />
        <Poster p={[-1.0, 2.12, 0]} s={[1.25, 0.72]} map={T.map()} rot={0.01} />
        <Poster p={[-1.45, 1.32, 0]} s={[0.8, 0.52]} map={T.calendar()} frame="#C9A36B" />
        <WallSocket p={[-1.85, 0.3, 0]} />
        {/* cubby unit z 2..5 => local x -5..-2 */}
        <group position={[-3.5, 0, 0]}>
          <B p={[0, 0.5, 0.01]} s={[3.0, 1.0, 0.02]} c={shade(C.cubby, -18)} e={false} />
          <B p={[0, 0.04, 0.2]} s={[3.0, 0.08, 0.4]} c={shade(C.cubby, -25)} />
          {[0.08, 0.38, 0.68, 0.985].map((y, i) => <B key={i} p={[0, y + (i === 3 ? 0 : 0.0), 0.2]} s={[3.04, 0.03, 0.4]} c={C.cubby} />)}
          {[-1.5, -0.75, 0, 0.75, 1.5].map((x, i) => <B key={"v" + i} p={[x, 0.53, 0.2]} s={[0.03, 0.9, 0.4]} c={C.cubby} />)}
          {tubs.map((tb, k) => {
            const col = k % 4, row = Math.floor(k / 4); const x = -1.125 + col * 0.75, y = 0.095 + row * 0.3;
            return (
              <group key={k} position={[x, y, 0.21]}>
                <B p={[0, 0.115, 0]} s={[0.66, 0.23, 0.36]} c={tb.c} />
                <B p={[0, 0.225, 0.17]} s={[0.66, 0.02, 0.03]} c={shade(tb.c, -25)} e={false} />
                <Flat p={[0, 0.12, 0.1805]} s={[0.22, 0.06]} c="#FBF8F0" />
                <Flat p={[0, 0.12, 0.181]} s={[0.14, 0.012]} c={shade(tb.c, -60)} />
                {tb.stuff && <B p={[-0.12, 0.25, -0.02]} s={[0.2, 0.08, 0.26]} c={tb.sc} rot={[0, 0, 0.15]} e={false} />}
                {tb.stuff && <B p={[0.12, 0.24, 0.0]} s={[0.18, 0.06, 0.004]} c="#FAF7EE" rot={[0.3, 0, -0.1]} />}
              </group>
            );
          })}
          {/* top: 5 text books + 4 lunchboxes */}
          {Array.from({ length: 5 }, (_, i) => <B key={"tb" + i} p={[-1.25 + (hash1(i) - 0.5) * 0.03, 1.015 + i * 0.028, 0.26]} s={[0.24, 0.027, 0.24]} c={SPINES[(i * 5) % SPINES.length]} rot={[0, (hash1(i + 4) - 0.5) * 0.2, 0]} />)}
          {["#E86A6A", "#5BA6E0", "#F2C14E", "#79B26A"].map((c, i) => (
            <group key={"lb" + i} position={[-0.6 + i * 0.4, 1.0, 0.27]}>
              <RB p={[0, 0.06, 0]} s={[0.26, 0.11, 0.16]} r={0.02} c={c} ol={0.003} />
              <B p={[0, 0.118, 0]} s={[0.26, 0.012, 0.16]} c={shade(c, -25)} e={false} />
              <mesh position={[0, 0.125, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.04, 0.007, 6, 12, PI]} /><Lam c={shade(c, -40)} /></mesh>
            </group>
          ))}
          <Shadow p={[0, 0.003, 0.5]} s={[3.2, 0.35]} op={0.4} tex="rect" rot={[-PI / 2, 0, 0]} />
        </group>
        {/* hook rail + labels + backpacks + coats */}
        <B p={[-3.5, 1.5, 0.012]} s={[3.0, 0.13, 0.024]} c="#C9AE88" />
        {hooks.map((h, i) => {
          const x = -4.81 + i * 0.375;
          return (
            <group key={i}>
              <Flat p={[x, 1.465, 0.0255]} s={[0.16, 0.035]} c={BUNT[i % 8]} />
              <Cyl p={[x, 1.53, 0.05]} r={0.008} h={0.05} c={C.metal} rot={[PI / 2 - 0.3, 0, 0]} e={false} />
              <Sph p={[x, 1.54, 0.075]} r={0.012} c={C.metal} />
              {h.startsWith("#") ? <Backpack p={[x, 1.32, 0.085]} c={h} rot={[0.05, 0, (hash1(i) - 0.5) * 0.1]} s={0.95} /> : (
                <group position={[x, 1.24, 0.07]} rotation={[0.04, 0, (hash1(i) - 0.5) * 0.06]}>
                  <RB p={[0, 0, 0]} s={[0.32, 0.42, 0.09]} r={0.04} c={h === "coatA" ? "#F2C14E" : "#5B7A9A"} ol={0.004} />
                  <RB p={[0, 0.24, 0.01]} s={[0.24, 0.1, 0.1]} r={0.04} c={h === "coatA" ? "#E0AE3E" : "#4A6A8A"} />
                  {[-1, 1].map((sx) => <RB key={sx} p={[sx * 0.15, -0.02, 0.0]} s={[0.07, 0.34, 0.07]} r={0.03} c={h === "coatA" ? "#E0AE3E" : "#4A6A8A"} rot={[0, 0, sx * 0.06]} />)}
                  <Flat p={[0, -0.01, 0.0455]} s={[0.006, 0.38]} c={INK} />
                  {[0.1, 0.0, -0.1].map((y, k) => <Sph key={k} p={[0.03, y, 0.048]} r={0.008} c="#2B2A3A" />)}
                </group>
              )}
            </group>
          );
        })}
        {/* art string with 6 pegged drawings */}
        <Cable pts={Array.from({ length: 13 }, (_, k): V3 => { const x = -5.05 + k * (3.1 / 12); const f = k / 12; return [x, 2.36 - Math.sin(f * PI) * 0.07, 0.03]; })} r={0.0025} c="#8E6E52" />
        {Array.from({ length: 6 }, (_, i) => {
          const f = (i + 0.5) / 6; const x = -5.05 + f * 3.1; const y = 2.36 - Math.sin(f * PI) * 0.07;
          return (
            <group key={i} position={[x, y, 0.03]} rotation={[0, 0, (hash1(i + 20) - 0.5) * 0.12]}>
              <B p={[0, -0.24, 0]} s={[0.34, 0.44, 0.004]} c="#FBF8F0" />
              <TexPlane p={[0, -0.24, 0.0025]} s={[0.33, 0.43]} map={T.art(i)} />
              <B p={[0, -0.02, 0.008]} s={[0.018, 0.06, 0.014]} c={BUNT[(i * 3 + 1) % 8]} />
            </group>
          );
        })}
        {/* timetable + star chart above the reading corner */}
        <Poster p={[-5.9, 1.68, 0]} s={[1.0, 0.75]} map={T.timetable()} rot={-0.01} />
        <Poster p={[-6.95, 1.62, 0]} s={[0.62, 0.76]} map={T.stars()} rot={0.015} />
        {([[-6.72, 2.04, 0.09], [-7.2, 2.02, 0.065], [-6.6, 1.22, 0.05]] as V3[]).map(([x, y, sc], i) => <mesh key={"gs" + i} position={[x, y, 0.014]} rotation={[0, 0, hash1(i + 60) * 0.6]} scale={[sc, sc, 1]} geometry={starGeo()}><Lam c="#F2C14E" po /></mesh>)}
        {/* low bookshelf z 5.5..7.1 */}
        <group position={[-6.3, 0, 0]}>
          <B p={[0, 0.4, 0.01]} s={[1.6, 0.8, 0.02]} c={shade(C.shelf, -20)} e={false} />
          {[-0.79, 0.79].map((x, i) => <B key={i} p={[x, 0.4, 0.16]} s={[0.03, 0.8, 0.32]} c={C.shelf} />)}
          {[0.03, 0.41, 0.8].map((y, i) => <B key={"s" + i} p={[0, y, 0.16]} s={[1.6, 0.03, 0.32]} c={C.shelf} />)}
          <BookRow x0={-0.76} x1={0.5} y={0.045} seed={7} n={15} />
          <BookRow x0={-0.76} x1={0.45} y={0.425} seed={19} n={15} />
          {/* lying stack + a basket of picture books */}
          {[0, 1, 2].map((k) => <B key={"ly" + k} p={[0.62, 0.44 + k * 0.035, 0.16]} s={[0.24, 0.034, 0.2]} c={SPINES[(k * 4 + 2) % SPINES.length]} rot={[0, (k - 1) * 0.12, 0]} />)}
          <B p={[0.63, 0.13, 0.17]} s={[0.26, 0.18, 0.26]} c="#D9C27A" />
          {[0, 1, 2].map((k) => <B key={"pb" + k} p={[0.57 + k * 0.05, 0.22, 0.17]} s={[0.03, 0.14, 0.22]} c={SPINES[(k * 3 + 5) % SPINES.length]} rot={[0, 0, (k - 1) * 0.15]} />)}
          {/* globe */}
          <group position={[-0.45, 0.815, 0.17]}>
            <Cyl p={[0, 0.02, 0]} r={0.07} h={0.04} c="#8E6E52" />
            <Cyl p={[0, 0.08, 0]} r={0.008} h={0.1} c="#C9A36B" e={false} />
            <group position={[0, 0.25, 0]} rotation={[0, 0.5, 0.41]}>
              <mesh rotation={[0, 0.8, 0]}><sphereGeometry args={[0.13, 28, 20]} /><Lam c="#FFFFFF" map={T.globe()} /></mesh>
              <mesh rotation={[0, PI / 2, 0]}><torusGeometry args={[0.145, 0.006, 6, 32, PI * 1.3]} /><Lam c="#C9A36B" /></mesh>
            </group>
          </group>
          <SpiderPlant p={[0.2, 0.815, 0.16]} s={0.9} pot="#B48FCB" />
          <Shadow p={[0, 0.003, 0.45]} s={[1.8, 0.3]} op={0.4} tex="rect" rot={[-PI / 2, 0, 0]} />
        </group>
        {/* AO strip along the wall bottom */}
        <Shadow p={[-3.75, 0.2, 0.021]} s={[7.5, 0.4]} op={0.28} tex="ao" rot={[0, 0, 0]} />
      </OnLeft>
    </group>
  );
};
const BookRow: React.FC<{ x0: number; x1: number; y: number; seed: number; n: number }> = ({ x0, x1, y, seed, n }) => {
  const books = React.useMemo(() => {
    const r = mulberry(seed); const out: { x: number; w: number; h: number; c: string; lean: number }[] = []; let x = x0;
    for (let i = 0; i < n && x < x1; i++) { const w = 0.035 + r() * 0.04; const h = 0.22 + r() * 0.1; const lean = i === n - 1 ? 0.18 : r() < 0.08 ? -0.08 : 0; out.push({ x: x + w / 2, w, h, c: SPINES[Math.floor(r() * SPINES.length)], lean }); x += w + 0.004; }
    return out;
  }, [x0, x1, seed, n]);
  return (
    <group>
      {books.map((b, i) => (
        <group key={i} position={[b.x, y, 0.16]} rotation={[0, 0, b.lean]}>
          <B p={[0, b.h / 2, 0]} s={[b.w, b.h, 0.22]} c={b.c} />
          <TexPlane p={[0, b.h / 2, 0.1105]} s={[b.w * 0.8, b.h * 0.9]} map={T.spineLabel()} alpha />
        </group>
      ))}
    </group>
  );
};

/* ================================================================== READING CORNER floor items */
const ReadingCorner: React.FC = () => (
  <group>
    <mesh position={[-2.95, 0.004, 6.45]} rotation={[-PI / 2, 0, 0]}><circleGeometry args={[0.95, 40]} /><Lam c={C.rug} po /></mesh>
    <mesh position={[-2.95, 0.005, 6.45]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[0.78, 0.84, 40]} /><Lam c="#A8D4C8" po /></mesh>
    <mesh position={[-2.95, 0.005, 6.45]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[0.4, 0.44, 32]} /><Lam c="#6AA596" po /></mesh>
    <Sph p={[-2.85, 0.22, 6.65]} r={0.42} sc={[1.05, 0.58, 1]} c={C.bean} ol={0.012} />
    <Sph p={[-2.95, 0.33, 6.85]} r={0.3} sc={[1.1, 0.6, 0.7]} c={shade(C.bean, -12)} />
    <Flat p={[-2.75, 0.4, 6.55]} s={[0.12, 0.04]} c="#C9583E" rot={[-1.2, 0, 0.4]} />
    <RB p={[-2.25, 0.05, 6.95]} s={[0.36, 0.1, 0.36]} r={0.04} c="#F2C14E" rot={[0, 0.4, 0]} ol={0.004} />
    <group position={[-2.5, 0.009, 6.1]} rotation={[0, 0.6, 0]}>
      <B p={[0, 0.0, 0]} s={[0.3, 0.008, 0.22]} c="#E86A6A" />
      <Flat p={[-0.072, 0.0045, 0]} s={[0.14, 0.21]} c="#FBF8F0" rot={[-PI / 2, 0, 0]} />
      <Flat p={[0.072, 0.0045, 0]} s={[0.14, 0.21]} c="#FBF8F0" rot={[-PI / 2, 0, 0]} />
      <Flat p={[0.07, 0.005, 0.02]} s={[0.08, 0.08]} c="#5BA6E0" rot={[-PI / 2, 0, 0]} circle />
    </group>
    <B p={[-3.3, 0.015, 5.9]} s={[0.2, 0.025, 0.26]} c="#79B26A" rot={[0, -0.4, 0]} />
    <Shadow p={[-2.85, 0.006, 6.7]} s={[1.0, 0.9]} op={0.38} />
    {/* stack of 3 chairs */}
    {[0, 1, 2].map((k) => <SchoolChair key={k} p={[-1.75, k * 0.075, 7.12 - k * 0.012]} ry={PI} />)}
    <Shadow p={[-1.75, 0.004, 7.1]} s={[0.6, 0.55]} op={0.4} />
  </group>
);

/* ================================================================== REAR WALL (z = 7.5) — door, bins, posters */
const RearWall: React.FC = () => (
  <group>
    <mesh position={[0, 1.5, 7.5]} rotation={[0, PI, 0]}><planeGeometry args={[8, 3]} /><Lam c={C.wallSide} /></mesh>
    <OnRear>
      <B p={[0.775, 0.05, 0.01]} s={[6.45, 0.1, 0.02]} c={C.skirt} />
      <B p={[-3.775, 0.05, 0.01]} s={[0.45, 0.1, 0.02]} c={C.skirt} />
      <Shadow p={[0, 0.2, 0.021]} s={[8, 0.4]} op={0.28} tex="ao" rot={[0, 0, 0]} />
      {/* door at world x 3.0 => local -3.0 */}
      <group position={[-3.0, 0, 0]}>
        <Flat p={[0, 1.04, 0.002]} s={[0.96, 2.08]} c="#2A2740" />
        <B p={[-0.51, 1.08, 0.02]} s={[0.07, 2.16, 0.04]} c={C.frame} />
        <B p={[0.51, 1.08, 0.02]} s={[0.07, 2.16, 0.04]} c={C.frame} />
        <B p={[0, 2.17, 0.02]} s={[1.09, 0.07, 0.04]} c={C.frame} />
        <B p={[0, 1.04, 0.025]} s={[0.94, 2.07, 0.04]} c="#7C8FB0" />
        <Flat p={[0, 1.6, 0.046]} s={[0.78, 0.8]} c="#7488A8" />
        <Flat p={[0, 0.6, 0.046]} s={[0.78, 0.7]} c="#7488A8" />
        {/* vision panel (wired glass, bright corridor behind) */}
        <B p={[0.2, 1.5, 0.048]} s={[0.26, 0.74, 0.012]} c={C.frame} />
        <Glow p={[0.2, 1.5, 0.056]} s={[0.2, 0.66]} c="#DCE4EE" />
        {[0, 1, 2, 3].map((k) => <Flat key={"h" + k} p={[0.2, 1.24 + k * 0.17, 0.057]} s={[0.2, 0.004]} c="#AEB6C6" />)}
        {[0, 1].map((k) => <Flat key={"v" + k} p={[0.15 + k * 0.1, 1.5, 0.057]} s={[0.004, 0.66]} c="#AEB6C6" />)}
        <Glow p={[0.24, 1.62, 0.058]} s={[0.04, 0.3]} c="#FFFFFF" op={0.5} rot={[0, 0, 0.3]} />
        {/* handle, keyhole, kick plate, hinges, closer, number plate */}
        <Cyl p={[-0.37, 1.0, 0.055]} r={0.03} h={0.02} c={C.metal} rot={[PI / 2, 0, 0]} />
        <B p={[-0.31, 1.0, 0.075]} s={[0.13, 0.02, 0.022]} c={C.metal} />
        <B p={[-0.37, 0.9, 0.05]} s={[0.035, 0.07, 0.006]} c={C.metal} />
        <Flat p={[-0.37, 0.89, 0.054]} s={[0.008, 0.022]} c={INK} />
        <B p={[0, 0.12, 0.047]} s={[0.9, 0.2, 0.004]} c={C.metal} />
        {[0.3, 1.0, 1.85].map((y, i) => <B key={i} p={[0.47, y, 0.05]} s={[0.025, 0.1, 0.02]} c={C.metal} />)}
        <B p={[0.22, 2.0, 0.07]} s={[0.28, 0.05, 0.05]} c={C.metal} />
        <Rod a={[0.1, 2.0, 0.09]} b={[0.0, 2.1, 0.12]} r={0.008} c={C.metal} />
        <B p={[0.0, 1.95, 0.05]} s={[0.2, 0.07, 0.008]} c="#F2C14E" />
        <Flat p={[0.0, 1.95, 0.0545]} s={[0.12, 0.02]} c="#2B2A3A" />
        {/* exit sign */}
        <B p={[0, 2.38, 0.04]} s={[0.36, 0.14, 0.06]} c="#3FA36A" />
        <mesh position={[0, 2.38, 0.0705]}><planeGeometry args={[0.34, 0.12]} /><meshBasicMaterial map={T.exit()} toneMapped={false} /></mesh>
        <Halo p={[0, 2.38, 0.08]} size={[0.6, 0.35]} c="#7CF2A8" op={0.25} />
      </group>
      {/* door wall bits: switches, call point, hand-wash poster, teacher coat, umbrella */}
      <LightSwitch p={[-2.2, 1.15, 0]} gang={2} />
      <group position={[-2.2, 1.45, 0]}>
        <B p={[0, 0, 0.02]} s={[0.1, 0.1, 0.04]} c="#D9443A" />
        <Flat p={[0, 0, 0.0405]} s={[0.06, 0.06]} c="#F4F0E6" />
        <Flat p={[0, 0, 0.041]} s={[0.03, 0.03]} c="#D9443A" />
      </group>
      <Poster p={[-1.5, 1.5, 0]} s={[0.44, 0.62]} map={T.handwash()} rot={0.02} />
      <WallSocket p={[-1.1, 0.3, 0]} />
      <group position={[-3.75, 0, 0]}>
        <Cyl p={[0, 1.78, 0.03]} r={0.01} h={0.06} c={C.metal} rot={[PI / 2 - 0.3, 0, 0]} e={false} />
        <group position={[0, 1.38, 0.08]} rotation={[0.05, 0, 0.02]}>
          <RB p={[0, 0, 0]} s={[0.36, 0.78, 0.1]} r={0.04} c="#7A4E6E" ol={0.004} />
          <RB p={[0, 0.38, 0.02]} s={[0.24, 0.1, 0.08]} r={0.035} c="#653E5B" />
          {[-1, 1].map((sx) => <RB key={sx} p={[sx * 0.17, -0.04, 0]} s={[0.07, 0.62, 0.08]} r={0.03} c="#653E5B" rot={[0, 0, sx * 0.05]} />)}
          {[-1, 1].map((sx) => <B key={"pk" + sx} p={[sx * 0.09, -0.18, 0.052]} s={[0.1, 0.02, 0.008]} c="#653E5B" />)}
          {[0.22, 0.08, -0.06].map((y, k) => <Sph key={k} p={[0.035, y, 0.053]} r={0.01} c="#E9DCC8" />)}
          <Flat p={[0, 0.02, 0.0505]} s={[0.006, 0.7]} c={INK} />
        </group>
      </group>
      <group position={[-3.83, 0, 0.12]} rotation={[0.12, 0, 0.12]}>
        <Cyl p={[0, 0.06, 0]} r={0.004} h={0.12} c="#2B2A3A" e={false} />
        <Cyl p={[0, 0.42, 0]} r={0.012} r2={0.045} h={0.62} c="#E07A3A" seg={8} />
        <B p={[0.0, 0.42, 0.04]} s={[0.03, 0.02, 0.012]} c="#C4652E" />
        <Cyl p={[0, 0.78, 0]} r={0.006} h={0.12} c="#2B2A3A" e={false} />
        <mesh position={[0.025, 0.84, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.025, 0.008, 6, 14, PI]} /><Lam c="#2B2A3A" /></mesh>
      </group>
      {/* posters toward the middle: mountain sunrise + world clock/thermometer */}
      <Poster p={[0.6, 1.62, 0]} s={[0.72, 0.96]} map={T.mountain()} rot={-0.01} />
      <Poster p={[-0.6, 1.58, 0]} s={[0.62, 0.84]} map={T.thermo()} rot={0.015} />
      {/* reading-nook wall (world x -1.2..-3.9, behind the beanbag + stacked chairs) */}
      <TexPlane p={[2.75, 2.42, 0.006]} s={[1.9, 0.24]} map={T.readSign()} alpha />
      {/* paper-star garland under the sign */}
      <Cable pts={Array.from({ length: 9 }, (_, k): V3 => [1.95 + k * 0.2, 2.2 - Math.sin((k / 8) * PI) * 0.09, 0.02])} r={0.002} c="#8E6E52" seg={40} />
      {Array.from({ length: 7 }, (_, k) => { const f = (k + 1) / 8; const x = 1.95 + f * 1.6; const y = 2.2 - Math.sin(f * PI) * 0.09; return (
        <group key={"ps" + k}>
          <Flat p={[x, y - 0.05, 0.021]} s={[0.003, 0.1]} c="#8E6E52" />
          <mesh position={[x, y - 0.13, 0.024]} rotation={[0, 0, hash1(k + 90) * 0.6]} scale={[0.045, 0.045, 1]} geometry={starGeo()}><Lam c={["#E3C27A", "#D98A8A", "#8DB3D6", "#B9A0C9"][k % 4]} side={THREE.DoubleSide} /></mesh>
        </group>
      ); })}
      {/* floating shelf: brackets, books between bookends, succulent, framed class photo, jar of bookmarks */}
      <group position={[2.9, 1.5, 0]}>
        <B p={[0, 0, 0.11]} s={[0.9, 0.03, 0.22]} c={C.shelf} />
        {[-0.35, 0.35].map((x, k) => <B key={"br" + k} p={[x, -0.06, 0.03]} s={[0.025, 0.12, 0.06]} c="#6E6A7A" />)}
        <B p={[-0.38, 0.06, 0.11]} s={[0.012, 0.1, 0.12]} c="#6E6A7A" />
        {Array.from({ length: 6 }, (_, k) => <B key={"sb" + k} p={[-0.355 + k * 0.042, 0.015 + (0.1 + hash1(k + 70) * 0.06) / 2, 0.11]} s={[0.036, 0.1 + hash1(k + 70) * 0.06, 0.15]} c={SPINES[(k * 7 + 3) % SPINES.length]} rot={[0, 0, k === 5 ? -0.25 : 0]} />)}
        <Cactus p={[0.02, 0.015, 0.11]} s={0.75} />
        <group position={[0.2, 0.11, 0.08]} rotation={[-0.12, 0, 0]}>
          <B p={[0, 0, 0]} s={[0.17, 0.13, 0.015]} c="#C9A36B" />
          <TexPlane p={[0, 0, 0.0085]} s={[0.14, 0.1]} map={T.photo()} />
        </group>
        <group position={[0.36, 0.015, 0.12]}>
          <Cyl p={[0, 0.045, 0]} r={0.032} h={0.09} c="#CFE0E6" op={0.75} />
          {["#D98A8A", "#E3C27A", "#8DB3D6"].map((c, k) => <B key={"bm" + k} p={[(k - 1) * 0.012, 0.1, 0]} s={[0.01, 0.09, 0.003]} c={c} rot={[0, 0, (k - 1) * 0.15]} e={false} />)}
        </group>
        <Shadow p={[0, -0.1, 0.005]} s={[1.0, 0.25]} op={0.22} tex="rect" rot={[0, 0, 0]} />
      </group>
      {/* book-review sheets + a 'book of the week' cover */}
      <Poster p={[1.55, 1.6, 0]} s={[0.3, 0.39]} map={T.pinned(2)} rot={-0.04} />
      <Poster p={[2.0, 1.72, 0]} s={[0.28, 0.36]} map={T.pinned(4)} rot={0.05} />
      <Poster p={[3.6, 1.75, 0]} s={[0.26, 0.34]} map={T.pinned(7)} rot={-0.03} />
      <WallSocket p={[3.3, 0.3, 0]} />
      <LightSwitch p={[1.2, 1.15, 0]} gang={1} />
    </OnRear>
    {/* bins + wedge on the floor (world coords) */}
    {([[1.45, "#5BA6E0"], [1.92, "#79B26A"]] as [number, string][]).map(([x, c], i) => (
      <group key={i} position={[x, 0, 7.25]}>
        <RB p={[0, 0.28, 0]} s={[0.38, 0.56, 0.34]} r={0.03} c={c} ol={0.005} />
        <RB p={[0, 0.575, 0]} s={[0.4, 0.05, 0.36]} r={0.02} c={shade(c, -30)} ol={0.004} />
        <Flat p={[0, 0.602, -0.02]} s={[0.22, 0.04]} c="#2B2A3A" rot={[-PI / 2, 0, 0]} />
        <mesh position={[0, 0.32, -0.1705]} rotation={[0, PI, 0]} scale={[0.07, 0.07, 1]} geometry={recycleGeo()}><Lam c="#FBF8F0" po /></mesh>
        {i === 0 && <B p={[0.05, 0.62, -0.02]} s={[0.18, 0.004, 0.22]} c="#FAF7EE" rot={[0.4, 0.3, 0.1]} />}
        <Shadow p={[0, 0.003, 0]} s={[0.55, 0.5]} op={0.4} tex="rect" />
      </group>
    ))}
    <Cyl p={[2.42, 0.03, 7.28]} r={0.05} h={0.12} c="#F2C14E" seg={3} rot={[PI / 2, 0, 0.2]} />
  </group>
);

/* ================================================================== RIGHT WALL (x = 4) — windows */
const WINS = [2.15, 4.05, 5.95];
const WindowUnit: React.FC<{ cz: number; i: number }> = ({ cz, i }) => {
  const w = 1.3, cy = 1.7;
  return (
    <group>
      {/* reveals */}
      <B p={[cz - w / 2, cy, -0.07]} s={[0.01, 1.4, 0.14]} c={shade(C.wallSide, -10)} e={false} />
      <B p={[cz + w / 2, cy, -0.07]} s={[0.01, 1.4, 0.14]} c={shade(C.wallSide, -10)} e={false} />
      <B p={[cz, 2.4, -0.07]} s={[w, 0.01, 0.14]} c={shade(C.wallSide, -18)} e={false} />
      {/* frame */}
      <B p={[cz - 0.62, cy, -0.1]} s={[0.06, 1.4, 0.06]} c={C.frame} />
      <B p={[cz + 0.62, cy, -0.1]} s={[0.06, 1.4, 0.06]} c={C.frame} />
      <B p={[cz, 2.37, -0.1]} s={[w, 0.06, 0.06]} c={C.frame} />
      <B p={[cz, 1.03, -0.1]} s={[w, 0.06, 0.06]} c={C.frame} />
      <B p={[cz, cy, -0.1]} s={[0.05, 1.34, 0.05]} c={C.frame} />
      <B p={[cz, 2.05, -0.1]} s={[w, 0.045, 0.05]} c={C.frame} />
      <B p={[cz + 0.08, 1.55, -0.07]} s={[0.02, 0.08, 0.02]} c={C.metal} />
      <mesh position={[cz, cy, -0.13]}><planeGeometry args={[w, 1.4]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.07} depthWrite={false} /></mesh>
      <LightDecal p={[cz, cy, -0.125]} size={[w, 1.4]} color={[255, 246, 228]} strength={0.16} kind="patch" />
      <LightDecal p={[cz, cy, 0.006]} size={[2.4, 2.2]} color={[255, 240, 214]} strength={0.1} kind="patch" />
      {/* sill */}
      <B p={[cz, 0.985, 0.06]} s={[1.46, 0.04, 0.24]} c={C.frame} />
      {/* blinds, half down */}
      <B p={[cz, 2.355, 0.05]} s={[1.36, 0.06, 0.07]} c={C.blind} />
      {Array.from({ length: 11 }, (_, k) => <B key={k} p={[cz, 2.29 - k * 0.05, 0.05]} s={[1.3, 0.008, 0.05]} c={k % 2 ? C.blind : "#E3DBCD"} rot={[0.45, 0, 0]} e={false} />)}
      {[-0.45, 0, 0.45].map((dx, k) => <B key={"l" + k} p={[cz + dx, 2.02, 0.05]} s={[0.004, 0.6, 0.004]} c="#CFC7BA" e={false} />)}
      <B p={[cz, 1.72, 0.05]} s={[1.32, 0.022, 0.055]} c="#D8D0C2" />
      <Cyl p={[cz + 0.6, 1.92, 0.085]} r={0.0025} h={0.8} c="#CFC7BA" e={false} />
      <Sph p={[cz + 0.6, 1.5, 0.085]} r={0.012} sc={[1, 1.6, 1]} c="#CFC7BA" />
      <Cyl p={[cz - 0.6, 1.95, 0.085]} r={0.006} h={0.7} c="#F1ECE2" />
      {/* radiator */}
      <group position={[cz, 0, 0]}>
        <B p={[0, 0.52, 0.06]} s={[1.1, 0.56, 0.07]} c={C.rad} />
        {Array.from({ length: 16 }, (_, k) => <Flat key={k} p={[-0.51 + k * 0.068, 0.52, 0.0955]} s={[0.012, 0.5]} c="#CEC7BC" />)}
        <B p={[0, 0.805, 0.06]} s={[1.1, 0.012, 0.075]} c="#D8D2C8" />
        <Cyl p={[0.6, 0.3, 0.06]} r={0.022} h={0.06} c={C.white} />
        <Cyl p={[0.6, 0.15, 0.06]} r={0.012} h={0.3} c={C.white} e={false} />
        <Cyl p={[-0.6, 0.3, 0.06]} r={0.018} h={0.05} c={C.white} />
        <Cyl p={[-0.6, 0.15, 0.06]} r={0.012} h={0.3} c={C.white} e={false} />
        <Shadow p={[0, 0.003, 0.15]} s={[1.3, 0.3]} op={0.35} tex="rect" />
      </group>
      <WallSocket p={[cz + 0.86, 0.3, 0]} />
      <SillStuff i={i} cz={cz} />
    </group>
  );
};
const SillStuff: React.FC<{ i: number; cz: number }> = ({ i, cz }) => {
  const y = 1.005, z = 0.08;
  if (i === 0) return (
    <group>
      <SpiderPlant p={[cz - 0.45, y, z]} />
      <Cactus p={[cz - 0.18, y, z]} />
      {/* pot of whiteboard pens + cleaning spray */}
      <group position={[cz + 0.18, y, z]}>
        <Cyl p={[0, 0.05, 0]} r={0.035} h={0.1} c="#F2C14E" />
        {["#3A5ABF", "#D9534A", "#3F9A52", "#2B2A3A"].map((c, k) => <Cyl key={k} p={[(k - 1.5) * 0.014, 0.13, (k % 2 - 0.5) * 0.02]} r={0.008} h={0.13} c={c} rot={[(k % 2 - 0.5) * 0.25, 0, (k - 1.5) * 0.12]} e={false} />)}
      </group>
      <group position={[cz + 0.42, y, z]} rotation={[0, 0.5, 0]}>
        <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.035, 0], [0.037, 0.14], [0.02, 0.17], [0.014, 0.18], [0, 0.18]]} c="#7FB7E8" ol={0.05} />
        <B p={[0.01, 0.2, 0]} s={[0.06, 0.04, 0.03]} c="#F4F2EE" />
        <B p={[-0.006, 0.17, 0]} s={[0.012, 0.04, 0.02]} c="#F4F2EE" rot={[0, 0, 0.3]} />
        <Flat p={[0, 0.07, 0.0375]} s={[0.04, 0.05]} c="#FBF8F0" />
      </group>
    </group>
  );
  if (i === 1) return (
    <group>
      <Sunflower p={[cz - 0.45, y, z]} ry={-0.2} />
      {Array.from({ length: 6 }, (_, k) => <BeanCup key={k} p={[cz - 0.2 + k * 0.1, y, z]} i={k} />)}
    </group>
  );
  return (
    <group>
      <SpiderPlant p={[cz + 0.42, y, z]} pot="#5BA6E0" s={0.9} />
      <Cactus p={[cz + 0.15, y, z]} s={0.8} />
      {/* watering can */}
      <group position={[cz - 0.3, y, z]} rotation={[0, 0.4, 0]}>
        <Cyl p={[0, 0.06, 0]} r={0.05} h={0.12} c="#79B26A" />
        <Rod a={[0.04, 0.05, 0]} b={[0.12, 0.13, 0]} r={0.008} c="#79B26A" />
        <mesh position={[-0.05, 0.08, 0]} rotation={[0, 0, PI / 2]}><torusGeometry args={[0.035, 0.007, 6, 12, PI]} /><Lam c="#79B26A" /></mesh>
      </group>
      <B p={[cz - 0.05, y + 0.03, z]} s={[0.09, 0.06, 0.06]} c="#E86A6A" />
    </group>
  );
};
const RightWall: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <OnRight>
      {/* wall pieces around the 3 openings (local x = world z) */}
      <mesh position={[3.75, 0.5, 0]}><planeGeometry args={[7.5, 1.0]} /><Lam c={C.wallSide} /></mesh>
      <mesh position={[3.75, 2.7, 0]}><planeGeometry args={[7.5, 0.6]} /><Lam c={C.wallSide} /></mesh>
      {([[0.75, 1.5], [3.1, 0.6], [5.0, 0.6], [7.05, 0.9]] as V2[]).map(([x, w], i) => <mesh key={i} position={[x, 1.7, 0]}><planeGeometry args={[w, 1.4]} /><Lam c={C.wallSide} /></mesh>)}
      <B p={[3.75, 0.05, 0.01]} s={[7.5, 0.1, 0.02]} c={C.skirt} />
      <Shadow p={[3.75, 0.2, 0.021]} s={[7.5, 0.4]} op={0.28} tex="ao" rot={[0, 0, 0]} />
      {WINS.map((cz, i) => <WindowUnit key={i} cz={cz} i={i} />)}
      <Poster p={[0.75, 1.65, 0]} s={[0.5, 0.66]} map={T.pinned(5)} rot={0.02} />
    </OnRight>
    <Bunting />
    <Outside t={t} />
    {/* the class fern, front right */}
    <PottedPlantFern p={[3.45, 0, 0.55]} s={1.25} />
    <Shadow p={[3.45, 0.003, 0.55]} s={[0.8, 0.8]} op={0.45} />
  </group>
);
const Bunting: React.FC = () => {
  const nails = [0.3, 1.45, 2.6, 3.75, 4.9, 6.05, 7.2];
  const yAt = (z: number) => { for (let k = 0; k < nails.length - 1; k++) if (z >= nails[k] && z <= nails[k + 1]) { const f = (z - nails[k]) / (nails[k + 1] - nails[k]); return 2.82 - 0.13 * 4 * f * (1 - f); } return 2.82; };
  const pts: V3[] = Array.from({ length: 61 }, (_, k): V3 => { const z = 0.3 + (k / 60) * 6.9; return [3.965, yAt(z), z]; });
  const flags = Array.from({ length: 27 }, (_, k) => 0.42 + k * 0.255);
  return (
    <group>
      <Cable pts={pts} r={0.003} c="#6E6A7A" seg={120} />
      {nails.map((z, i) => <Sph key={i} p={[3.97, 2.82, z]} r={0.01} c={C.metal} />)}
      {flags.map((z, k) => <mesh key={k} position={[3.962, yAt(z) - 0.004, z]} rotation={[0, -PI / 2, (hash1(k) - 0.5) * 0.15]} scale={[0.17, 0.2, 1]} geometry={triGeo()}><Lam c={BUNT[k % 8]} side={THREE.DoubleSide} /></mesh>)}
    </group>
  );
};
const Outside: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[22, 4, 3.75]} rotation={[0, -PI / 2, 0]}><planeGeometry args={[60, 20]} /><meshBasicMaterial map={T.sky()} toneMapped={false} /></mesh>
    <mesh position={[13, -0.3, 3.75]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[18, 40]} /><Lam c="#A9A6B2" /></mesh>
    <mesh position={[16, -0.29, 3.75]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[12, 40]} /><Lam c="#9DB88A" /></mesh>
    {/* playground markings */}
    <mesh position={[5.6, -0.295, 3.5]} rotation={[-PI / 2, 0, 0]}><ringGeometry args={[0.6, 0.66, 32]} /><Lam c="#F2C14E" /></mesh>
    {/* fence */}
    {Array.from({ length: 18 }, (_, k) => <B key={k} p={[7.0, 0.3, -3 + k * 0.9]} s={[0.05, 1.2, 0.05]} c="#6E8A9A" e={false} />)}
    {[0.0, 0.8].map((y, i) => <B key={"r" + i} p={[7.0, y, 4.65]} s={[0.03, 0.04, 15.3]} c="#6E8A9A" e={false} />)}
    {Array.from({ length: 44 }, (_, k) => <B key={"b" + k} p={[7.0, 0.35, -3 + k * 0.35]} s={[0.015, 1.1, 0.015]} c="#7E98A8" e={false} />)}
    {/* trees */}
    {([[9.5, 2.2, 1.0, 1.5], [10.8, 2.7, 4.6, 1.9], [9.2, 2.0, 8.0, 1.4]] as [number, number, number, number][]).map(([x, y, z, r], i) => (
      <group key={i}>
        <Cyl p={[x, (y - r * 0.6 - 0.3) / 2, z]} r={0.12} h={y - r * 0.6 + 0.3} c="#7A5E4A" e={false} />
        <Sph p={[x, y, z]} r={r} c={C.tree} sc={[1, 0.9, 1]} />
        <Sph p={[x - 0.4, y + 0.3 + Math.sin(t * 0.6 + i) * 0.01, z - 0.5]} r={r * 0.6} c="#8FB27A" />
        <Sph p={[x - 0.2, y - 0.5, z + 0.6]} r={r * 0.55} c="#6E9460" />
      </group>
    ))}
    {/* far school block */}
    <B p={[17, 1.6, -0.5]} s={[1, 3.8, 5]} c="#C9C1D6" e={false} />
    {Array.from({ length: 6 }, (_, k) => <Flat key={k} p={[16.49, 1.2 + Math.floor(k / 3) * 1.2, -2 + (k % 3) * 1.4]} s={[0.8, 0.6]} c="#8FA7C9" rot={[0, -PI / 2, 0]} />)}
    <Halo p={[14, 5.5, 6.5]} size={6} c="#FFF6E0" op={0.5} rot={[0, -PI / 2, 0]} />
  </group>
);

/* ================================================================== PAINTED LIGHT + motes */
const Lights: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* 3 window pools on the floor, skewed left (sun from the right windows) */}
    {WINS.map((cz, i) => <LightDecal key={"f" + i} p={[1.9, 0.006, cz + 0.35]} size={[1.2, 0.9]} color={[255, 240, 214]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0.35]} />)}
    {/* where the pools cross desk tops (column x 2.1 + edge of 0.7) */}
    {ROWS.map((z, i) => <LightDecal key={"d" + i} p={[2.2, 0.7225, z + 0.02]} size={[0.5, 0.42]} color={[255, 240, 214]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0.35]} />)}
    <LightDecal p={[0.95, 0.7225, 3.95]} size={[0.35, 0.35]} color={[255, 240, 214]} strength={0.18} kind="patch" rot={[-PI / 2, 0, 0.35]} />
    {/* streak across the board from the right + soft fill pools on the back wall */}
    <LightDecal p={[1.9, 1.65, 0.035]} size={[1.6, 0.9]} color={[255, 240, 214]} strength={0.16} kind="patch" rot={[0, 0, -0.45]} />
    <LightDecal p={[-2.4, 2.3, 0.006]} size={[2.4, 1.4]} color={[255, 246, 232]} strength={0.08} kind="cone" rot={[0, 0, PI]} />
    {/* sun shafts from each window down to the floor pools */}
    {WINS.map((cz, i) => <Shaft key={"s" + i} a={[3.9, 2.32, cz - 0.1]} b={[3.9, 1.08, cz + 0.12]} c={[2.6, 0.02, cz + 0.4]} d={[1.25, 0.02, cz + 0.3]} op={0.09} />)}
    {/* dust motes in the window light */}
    <Motes t={t} />
  </group>
);
const Motes: React.FC<{ t: number }> = ({ t }) => {
  const ms = React.useMemo(() => { const r = mulberry(404); return Array.from({ length: 48 }, (_, k) => ({ w: k % 3, x: 1.6 + r() * 2.2, y: 0.8 + r() * 1.6, dz: (r() - 0.5) * 0.9, ph: r() * 10, sp: 0.2 + r() * 0.4, s: 0.004 + r() * 0.006 })); }, []);
  return (
    <group>
      {ms.map((m, k) => {
        const y = m.y + Math.sin(t * m.sp + m.ph) * 0.06 + ((t * 0.015 + m.ph) % 0.2) - 0.1;
        const op = 0.35 + 0.35 * Math.sin(t * 1.7 + m.ph * 3) ** 2;
        return <mesh key={k} position={[m.x + Math.sin(t * 0.3 + m.ph) * 0.04, y, WINS[m.w] + 0.2 + m.dz]}><sphereGeometry args={[m.s, 6, 4]} /><meshBasicMaterial color="#FFF3DA" transparent opacity={op} depthWrite={false} toneMapped={false} /></mesh>;
      })}
    </group>
  );
};

/* ================================================================== SHELL */
const Shell: React.FC = () => (
  <group>
    <mesh position={[0, 0, 3.75]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[8, 7.5]} /><Lam c="#FFFFFF" map={T.floor()} /></mesh>
    <mesh position={[0, 1.5, 0]}><planeGeometry args={[8, 3]} /><Lam c={C.wallBack} /></mesh>
    {/* AO at the front wall bottom + at the ceiling line */}
    <Shadow p={[0, 0.2, 0.021]} s={[8, 0.4]} op={0.28} tex="ao" rot={[0, 0, 0]} />
    <Shadow p={[0, 2.85, 0.004]} s={[8, 0.3]} op={0.14} tex="ao" rot={[0, 0, PI]} />
    {/* floor AO along each wall */}
    <Shadow p={[0, 0.002, 0.15]} s={[8, 0.3]} op={0.3} tex="ao" rot={[-PI / 2, 0, PI]} />
    <Shadow p={[0, 0.002, 7.35]} s={[8, 0.3]} op={0.3} tex="ao" rot={[-PI / 2, 0, 0]} />
    <Shadow p={[-3.85, 0.002, 3.75]} s={[7.5, 0.3]} op={0.3} tex="ao" rot={[-PI / 2, 0, -PI / 2]} />
    <Shadow p={[3.85, 0.002, 3.75]} s={[7.5, 0.3]} op={0.3} tex="ao" rot={[-PI / 2, 0, PI / 2]} />
    {/* teacher-desk shadow */}
    <Shadow p={[-1.6, 0.003, 1.1]} s={[1.75, 1.05]} op={0.42} tex="rect" />
    <Shadow p={[-1.55, 0.0035, 0.52]} s={[0.75, 0.7]} op={0.35} />
  </group>
);

/* ================================================================== THE SET */
export const Classroom: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#BFD4EA"]} />
    <Shell />
    <FrontWall t={t} />
    <Ceiling t={t} />
    <TeacherArea t={t} />
    <Desks />
    <LeftWall />
    <ReadingCorner />
    <RearWall />
    <RightWall t={t} />
    <Lights t={t} />
  </>
);

/** Named cameras for every framing the plan uses in this set (+ spares). */
export const CLASSROOM_CAMS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }> = {
  s03_board: { pos: [0.9, 1.05, 3.2], look: [0.4, 1.45, 0.5], fov: 34 },             // s03 MEDIUM low angle from row 1 to the whiteboard (teacher)
  s12_backCorner_a: { pos: [2.8, 2.3, 7.2], look: [-0.2, 1.0, 1.0], fov: 44 },       // s12 WIDE high from the back corner (start)
  s12_backCorner_b: { pos: [2.7, 2.25, 6.9], look: [-0.2, 1.0, 1.0], fov: 44 },      // s12 end (slow creep)
  s13_twoShot: { pos: [2.6, 1.15, 2.4], look: [1.3, 1.05, 3.95], fov: 34 },          // s13 TWO-SHOT from the front-right across your + friend's desks
  s39_reverse: { pos: [2.9, 1.2, 5.2], look: [0.9, 1.0, 3.6], fov: 34 },             // s39 replay of s13 from behind the friend
  s39_doorSide: { pos: [0.1, 1.2, 2.55], look: [2.3, 1.0, 5.4], fov: 38 },           // spare for s39: your desk with the door + bins + friend in the background
  wide_front: { pos: [-3.0, 2.1, 0.7], look: [1.4, 0.9, 6.4], fov: 50 },             // spare: from the board corner across the class to the door
  wide_back: { pos: [0.0, 1.7, 7.3], look: [0.0, 1.2, 0.0], fov: 52 },               // spare: centred, the whole front of the class
  teacher_desk: { pos: [-0.3, 1.25, 2.7], look: [-1.6, 0.9, 0.95], fov: 36 },        // spare: teacher's desk + cork board
  teacher_pov: { pos: [-1.4, 1.55, 0.6], look: [0.6, 0.85, 4.6], fov: 44 },          // spare: from the teacher's chair over the class
  yourDesk_top: { pos: [0.75, 1.42, 4.38], look: [0.72, 0.72, 3.86], fov: 34 },      // spare insert: your desk (headphones + battery doodle)
  friendDesk_top: { pos: [2.15, 1.42, 4.38], look: [2.12, 0.72, 3.86], fov: 34 },    // spare insert: friend's desk (bottle + granola bar)
  window_mid: { pos: [1.0, 1.3, 3.0], look: [4.0, 1.45, 4.3], fov: 40 },             // spare: windows, blinds, sills, radiators, bunting
  cubbies_mid: { pos: [-1.0, 1.35, 4.2], look: [-4.0, 1.2, 3.4], fov: 42 },          // spare: cubbies, backpacks, art string
  reading_corner: { pos: [-0.9, 1.35, 4.5], look: [-3.3, 0.7, 6.8], fov: 42 },       // spare: bookshelf, globe, beanbag, rug, star chart
  door_mid: { pos: [0.6, 1.3, 4.7], look: [2.9, 1.1, 7.5], fov: 40 },                // spare: door, exit sign, bins, coat, hand-wash poster
};

/** Useful world positions for placing characters / overlays (y = floor unless noted). */
export const CLASSROOM_SPOTS: Record<string, [number, number, number]> = {
  teacherAtBoard: [0.55, 0, 0.5],      // standing at the board, right of centre
  teacherChair: [-1.55, 0, 0.52],
  yourDesk: [0.7, 0.72, 3.9],          // desk-top centre
  yourSeat: [0.7, 0, 4.27],
  friendDesk: [2.1, 0.72, 3.9],
  friendSeat: [2.1, 0, 4.27],
  door: [3.0, 0, 7.48],
  projectorLens: [-0.06, 2.75, 2.83],
  clock: [1.8, 2.4, 0.06],
  board: [0, 1.55, 0.03],
};
