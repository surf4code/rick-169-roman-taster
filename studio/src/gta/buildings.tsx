import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Edges } from "@react-three/drei";

/**
 * Detailed city buildings for the GTA "What If" sets (realistic-cartoon, NOT orange pastel):
 *  - styles: stucco (white/beige/grey plaster), brick (textured), glass (modern curtain wall), deco (subtle Miami art-deco)
 *  - every facade: floor bands, corner pilasters, framed windows with sills, varied panes (blinds / curtains / lit / dark),
 *    balconies with railings, AC units, drain pipes, ground-floor storefront (glass, awning, door, sign, planters),
 *    rooftop parapet, water tank, AC boxes, antenna
 *  - performance: all small parts of one building are merged into ONE geometry per material (a few draw calls per building)
 * Units: metres, building origin = centre of the ground footprint, facade faces +z.
 */
export type V3 = [number, number, number];
export type BStyle = "stucco" | "brick" | "glass" | "deco";
const INK = "#1E1A24";
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- textures ---------- */
const TX: Record<string, THREE.CanvasTexture> = {};
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  if (TX[key]) return TX[key];
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return (TX[key] = t);
};
export const brickTex = (base: string) => canvasTex("brick" + base, 256, 256, (g) => {
  g.fillStyle = "#CFC4B8"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 9; col++) {
    const x = col * 32 + (row % 2) * 16, y = row * 16, k = rnd(row * 31 + col);
    g.fillStyle = shadeHex(base, 0.88 + k * 0.22); g.fillRect(x + 1.5, y + 1.5, 29, 13);
  }
}, [3, 3]);
const awningTex = (a: string, b: string) => canvasTex("awn" + a + b, 64, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 8, 0, 8, 64); } }, [4, 1]);
const signTex = (txt: string, bg: string, fg: string) => canvasTex("sg" + txt + bg, 512, 128, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.font = "bold 70px Poppins, 'Arial Black', sans-serif"; g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 4);
});
export const shadeHex = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.max(0, Math.min(255, v * k))).toString(16).padStart(2, "0")).join(""); };

/* ---------- merged-geometry builder ---------- */
class Kit {
  parts: Record<string, THREE.BufferGeometry[]> = {};
  sph(mat: string, p: V3, r: number, sc: V3 = [1, 1, 1]) { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(...sc); g.translate(...p); (this.parts[mat] ??= []).push(g); }
  box(mat: string, p: V3, s: V3, rotY = 0) { const g = new THREE.BoxGeometry(...s); if (rotY) g.rotateY(rotY); g.translate(...p); (this.parts[mat] ??= []).push(g); }
  cyl(mat: string, p: V3, r: number, h: number, seg = 16, rotX = 0) { const g = new THREE.CylinderGeometry(r, r, h, seg); if (rotX) g.rotateX(rotX); g.translate(...p); (this.parts[mat] ??= []).push(g); }
  merged() { const out: Record<string, THREE.BufferGeometry> = {}; for (const [k, list] of Object.entries(this.parts)) out[k] = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g), false)!; return out; }
}

export type BuildingSpec = { w: number; h: number; d?: number; floors?: number; style: BStyle; seed: number; shop?: { name: string; awning: [string, string]; sign: [string, string] } | null; night?: boolean };
const PAL: Record<BStyle, { walls: string[]; trim: string; frame: string; glass: string }> = {
  stucco: { walls: ["#D9D0C3", "#CDC6BB", "#D3CBBE", "#C6C1B8"], trim: "#ECE7DE", frame: "#353B45", glass: "#5E758A" },
  brick: { walls: ["#8C5444", "#7E4A3C", "#93604E"], trim: "#DED6C8", frame: "#2A2C32", glass: "#56708A" },
  glass: { walls: ["#A7AEB8", "#B1B5BC", "#9EA6B0"], trim: "#D2D6DC", frame: "#4A515C", glass: "#4F6C88" },
  deco: { walls: ["#DCD7CC", "#D6D9D2", "#DDD6CB"], trim: "#8FAEA8", frame: "#3A4550", glass: "#64849C" },
};

export const Building: React.FC<BuildingSpec & { p: V3; ry?: number }> = ({ p, ry = 0, ...b }) => {
  const d = b.d ?? 8, floors = b.floors ?? Math.max(2, Math.floor(b.h / 3.1)), P = PAL[b.style];
  const wall = P.walls[Math.floor(rnd(b.seed) * P.walls.length)];
  const geo = useMemo(() => {
    const k = new Kit(), w = b.w, h = b.h, fz = d / 2, cols = Math.max(2, Math.round(w / 2.6)), fh = h / floors;
    const ground = b.shop ? 1 : 0;
    // trims: floor bands, corner pilasters, cornice, base plinth
    for (let f = 1; f < floors; f++) k.box("trim", [0, f * fh, fz + 0.06], [w + 0.1, 0.16, 0.14]);
    [-1, 1].forEach((sd) => k.box("trim", [sd * (w / 2 - 0.2), h / 2, fz + 0.05], [0.42, h, 0.12]));
    k.box("trim", [0, h + 0.18, fz + 0.12], [w + 0.4, 0.36, 0.26]);
    k.box("base", [0, 0.25, fz + 0.04], [w + 0.06, 0.5, 0.1]);
    // windows per floor (upper floors; ground floor is the shop if any)
    for (let f = ground; f < floors; f++) for (let c = 0; c < cols; c++) {
      const id = b.seed * 97 + f * 13 + c, x = -w / 2 + (c + 0.5) * (w / cols), y = f * fh + fh * 0.52;
      const ww = b.style === "glass" ? (w / cols) * 0.86 : Math.min(1.25, (w / cols) * 0.5), wh = b.style === "glass" ? fh * 0.78 : fh * 0.5;
      k.box("recess", [x, y, fz + 0.02], [ww + 0.22, wh + 0.22, 0.05]);
      k.box("frame", [x, y, fz + 0.045], [ww + 0.12, wh + 0.12, 0.04]);
      const lit = b.night && rnd(id) > 0.45, kind = rnd(id + 7);
      k.box(lit ? "lit" : kind > 0.72 ? "glassDark" : "glass", [x, y, fz + 0.06], [ww, wh, 0.02]);
      if (!lit) { k.box("refl", [x - ww * 0.18, y + wh * 0.05, fz + 0.075], [ww * 0.1, wh * 0.85, 0.004]); k.box("refl", [x - ww * 0.02, y + wh * 0.05, fz + 0.075], [ww * 0.04, wh * 0.85, 0.004]); }
      if (b.style !== "glass") k.box("trim", [x, y + wh / 2 + 0.16, fz + 0.1], [ww + 0.4, 0.14, 0.16]);
      if (b.style !== "glass") {
        k.box("frame", [x, y, fz + 0.08], [0.05, wh, 0.02]);                         // mullion
        k.box("trim", [x, y - wh / 2 - 0.08, fz + 0.12], [ww + 0.3, 0.08, 0.2]);     // sill
        if (kind > 0.45 && kind < 0.72) k.box("blind", [x, y + wh * 0.2, fz + 0.078], [ww * 0.96, wh * 0.5, 0.005]);   // blinds
        else if (kind < 0.2) [-1, 1].forEach((sd) => k.box("curtain", [x + sd * ww * 0.36, y, fz + 0.078], [ww * 0.26, wh * 0.94, 0.005]));
        if (rnd(id + 3) > 0.82 && f > ground) { k.box("metal", [x + ww * 0.25, y - wh / 2 - 0.35, fz + 0.3], [0.7, 0.42, 0.45]); k.box("frame", [x + ww * 0.25, y - wh / 2 - 0.35, fz + 0.53], [0.6, 0.32, 0.02]); }  // AC unit
      } else k.box("frame", [x, y, fz + 0.08], [0.06, wh, 0.02]);
      // balcony on some floors (stucco / deco)
      if ((b.style === "stucco" || b.style === "deco") && f > ground && f % 2 === 0 && c % 2 === 0) {
        k.box("trim", [x, f * fh + 0.12, fz + 0.55], [ww + 0.9, 0.12, 1.0]);
        for (let r = 0; r < 7; r++) k.box("metal", [x - (ww + 0.8) / 2 + r * ((ww + 0.8) / 6), f * fh + 0.6, fz + 1.02], [0.04, 0.9, 0.04]);
        k.box("metal", [x, f * fh + 1.05, fz + 1.02], [ww + 0.9, 0.06, 0.06]);
      }
    }
    // drain pipe + rooftop: parapet, water tank, AC boxes, antenna
    k.cyl("metal", [w / 2 - 0.55, h / 2, fz + 0.18], 0.07, h, 10);
    [-1, 1].forEach((sd) => k.box("trim", [sd * (w / 2 - 0.1), h + 0.55, 0], [0.2, 0.7, d]));
    k.box("trim", [0, h + 0.55, -d / 2 + 0.1], [w, 0.7, 0.2]);
    if (rnd(b.seed + 1) > 0.4) { const tx = -w / 4; k.cyl("tank", [tx, h + 2.0, -d / 5], 0.9, 1.6, 20); [-1, 1].forEach((a) => [-1, 1].forEach((c2) => k.box("metal", [tx + a * 0.55, h + 0.9, -d / 5 + c2 * 0.55], [0.08, 1.0, 0.08]))); }
    for (let i = 0; i < 2; i++) k.box("metal", [w / 5 + i * 1.3, h + 0.45, -d / 6], [1.0, 0.7, 0.9]);
    if (rnd(b.seed + 2) > 0.5) { k.cyl("metal", [w / 3, h + 2.2, -d / 3], 0.03, 3.4, 6); k.box("metal", [w / 3, h + 3.2, -d / 3], [0.8, 0.03, 0.03]); }
    // storefront
    if (b.shop) {
      k.box("glass", [0, 1.55, fz + 0.06], [w * 0.78, 2.3, 0.04]);
      for (let i = 0; i <= 4; i++) k.box("frame", [-w * 0.39 + i * (w * 0.78 / 4), 1.55, fz + 0.09], [0.08, 2.36, 0.04]);
      k.box("frame", [0, 2.72, fz + 0.09], [w * 0.8, 0.08, 0.05]);
      k.box("door", [w * 0.25, 1.25, fz + 0.1], [1.1, 2.2, 0.06]);
      k.box("metal", [w * 0.25 - 0.35, 1.25, fz + 0.15], [0.05, 0.4, 0.05]);
      [-1, 1].forEach((sd) => { const px = sd * (w * 0.42); k.cyl("planter", [px, 0.32, fz + 0.5], 0.36, 0.64, 18);
        k.sph("leaf", [px, 0.95, fz + 0.5], 0.42, [1, 0.85, 1]); k.sph("leaf2", [px - 0.25, 0.85, fz + 0.62], 0.28); k.sph("leaf2", [px + 0.27, 0.88, fz + 0.4], 0.26); k.sph("leaf", [px + 0.05, 1.25, fz + 0.45], 0.24); });
    }
    return k.merged();
  }, [b.w, b.h, d, floors, b.style, b.seed, !!b.shop, b.night]);
  const mats: Record<string, React.ReactNode> = {
    trim: <meshLambertMaterial color={P.trim} />, base: <meshLambertMaterial color={shadeHex(wall, 0.72)} />, frame: <meshLambertMaterial color={P.frame} />,
    glass: <meshLambertMaterial color={P.glass} />, glassDark: <meshLambertMaterial color={shadeHex(P.glass, 0.62)} />, lit: <meshBasicMaterial color="#FFE2A0" toneMapped={false} />,
    recess: <meshLambertMaterial color={shadeHex(wall, 0.55)} />, refl: <meshBasicMaterial color="#C9D6E2" transparent opacity={0.45} />,
    blind: <meshLambertMaterial color="#DAD4C8" />, curtain: <meshLambertMaterial color="#A8786A" />, metal: <meshLambertMaterial color="#82878F" />,
    tank: <meshLambertMaterial color="#86705C" />, door: <meshLambertMaterial color="#36404A" />, planter: <meshLambertMaterial color="#6E625A" />, leaf: <meshLambertMaterial color="#4E7448" />, leaf2: <meshLambertMaterial color="#5E8452" />,
  };
  const d2 = b.d ?? 8;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, b.h / 2, 0]}><boxGeometry args={[b.w, b.h, d2]} />{b.style === "brick" ? <meshLambertMaterial map={brickTex(wall)} /> : <meshLambertMaterial color={wall} />}<Edges color={INK} threshold={20} /></mesh>
      {Object.entries(geo).map(([k, g]) => <mesh key={k} geometry={g}>{mats[k]}</mesh>)}
      {b.shop && <>
        <mesh position={[0, 3.05, d2 / 2 + 0.75]} rotation={[0.42, 0, 0]}><planeGeometry args={[b.w * 0.84, 1.5]} /><meshLambertMaterial map={awningTex(...b.shop.awning)} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 3.75, d2 / 2 + 0.07]}><planeGeometry args={[Math.min(b.w * 0.6, 6), 0.75]} /><meshBasicMaterial map={signTex(b.shop.name, ...b.shop.sign)} /></mesh>
      </>}
    </group>
  );
};

/** a full block side: buildings of varied style/height laid along z, facades facing the street */
export const BlockRow: React.FC<{ x: number; z0: number; z1: number; side: 1 | -1; seed: number; night?: boolean; shops?: string[] }> = ({ x, z0, z1, side, seed, night, shops = [] }) => {
  const items = useMemo(() => {
    const out: (BuildingSpec & { z: number })[] = []; let z = z0, i = 0;
    const styles: BStyle[] = ["stucco", "brick", "glass", "deco", "stucco", "brick"];
    const awnings: [string, string][] = [["#35574A", "#E6E1D6"], ["#34405C", "#E6E1D6"], ["#6E363C", "#E6E1D6"], ["#45505A", "#DCD5C8"]];
    while (z < z1) {
      const w = 9 + rnd(seed + i) * 7, st = styles[Math.floor(rnd(seed * 3 + i) * styles.length)], h = st === "glass" ? 16 + rnd(i + seed) * 12 : 9 + rnd(seed + i * 5) * 9;
      const shopName = shops[i % Math.max(1, shops.length)];
      out.push({ z: z + w / 2, w, h, style: st, seed: seed * 50 + i, night, shop: shops.length && rnd(seed + i * 9) > 0.25 ? { name: shopName, awning: awnings[i % awnings.length], sign: ["#F7F4EC", "#2A2E36"] } : null });
      z += w + 0.4; i++;
    }
    return out;
  }, [x, z0, z1, side, seed, night]);
  return <>{items.map((b, i) => <Building key={i} {...b} p={[x, 0, b.z]} ry={side > 0 ? -Math.PI / 2 : Math.PI / 2} />)}</>;
};
