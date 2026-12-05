import React from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { LightDecal } from "../../mikolab/sets";

/**
 * BEDROOM — the hero's room (ORIGINAL set, Miko construction rules).
 * Room 4.2 w (x -2.1..2.1) x 2.6 h x 4.5 d (z 0..4.5). Back wall z=0 (bed left, nightstand, desk right),
 * left wall x=-2.1 (window, radiator, cube bookcase), right wall x=2.1 (wardrobe, laundry, door -> warm hallway stub),
 * front wall z=4.5 (cork board, pennant, cap hook).
 * Unity ambient (PI) + meshLambertMaterial: the hex you pick is the on-screen colour. Light is PAINTED (LightDecal, halos, glows).
 * Lighting variants: 'dawn' | 'predawn' (5:30) | 'night' (3 a.m. monitor relight) | 'dark' (11:48 pm night-light + door crack).
 * Darker variants multiply every prop colour by a cool tint (TintCtx) and use explicit wall colours (#2A2740 at night).
 * Everything that moves is driven by the `t` prop only; clutter uses a seeded PRNG.
 */

type V3 = [number, number, number];
type RGB = [number, number, number];
const INK = "#1C1838";
const INK2 = "#2a1620";
const PI = Math.PI;

/* ------------------------------------------------------------------ deterministic helpers */
const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let q = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
  return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
};
const hash1 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------------------------------ tint (variant relight) */
const TintCtx = React.createContext<RGB>([1, 1, 1]);
const tintHex = (c: string, k: RGB) => {
  if (k[0] === 1 && k[1] === 1 && k[2] === 1) return c;
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, f: number) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return "#" + ch((n >> 16) & 255, k[0]) + ch((n >> 8) & 255, k[1]) + ch(n & 255, k[2]);
};
const useC = (c: string, raw?: boolean) => { const k = React.useContext(TintCtx); return raw ? c : tintHex(c, k); };

/* ------------------------------------------------------------------ shared canvas textures */
const texCache: Record<string, THREE.CanvasTexture> = {};
const sharedTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!, w, h);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  texCache[key] = tx; return tx;
};
const haloTex = () => sharedTex("halo", 128, 128, (g) => {
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.3, "rgba(255,255,255,0.5)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
});
const aoTex = () => sharedTex("ao", 8, 64, (g) => {
  const grd = g.createLinearGradient(0, 64, 0, 0);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 8, 64);
});
const softRectTex = () => sharedTex("softrect", 128, 128, (g) => { g.filter = "blur(12px)"; g.fillStyle = "#fff"; g.fillRect(24, 24, 80, 80); });
const wedgeTex = () => sharedTex("wedge", 128, 256, (g) => {
  const grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.6, "rgba(255,255,255,0.45)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.filter = "blur(5px)"; g.fillStyle = grd;
  g.beginPath(); g.moveTo(54, 252); g.lineTo(74, 252); g.lineTo(122, 6); g.lineTo(6, 6); g.closePath(); g.fill();
});

/* ------------------------------------------------------------------ shared geometry */
const geoCache: Record<string, THREE.BufferGeometry> = {};
const starGeo = () => {
  if (geoCache.star) return geoCache.star;
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1; const a = PI / 2 + (i * PI) / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  s.closePath(); geoCache.star = new THREE.ShapeGeometry(s); return geoCache.star;
};
const moonGeo = () => {
  if (geoCache.moon) return geoCache.moon;
  const R = 1, d = 0.55, h = Math.sqrt(R * R - (d * d) / 4), a0 = Math.atan2(h, d / 2);
  const s = new THREE.Shape();
  s.absarc(0, 0, R, a0, 2 * PI - a0, false);
  s.absarc(d, 0, R, Math.atan2(-h, -d / 2), Math.atan2(h, -d / 2), true);
  geoCache.moon = new THREE.ShapeGeometry(s, 24); return geoCache.moon;
};
const pennantGeo = () => {
  if (geoCache.pennant) return geoCache.pennant;
  geoCache.pennant = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.25, 0.06), new THREE.Vector2(0.25, 0), new THREE.Vector2(-0.25, -0.06)]));
  return geoCache.pennant;
};
const houseGeo = () => {
  if (geoCache.house) return geoCache.house;
  const s = new THREE.Shape(); s.moveTo(-0.5, -1); s.lineTo(0.5, -1); s.lineTo(0.5, 0.3); s.lineTo(0, 0.62); s.lineTo(-0.5, 0.3); s.closePath();
  geoCache.house = new THREE.ShapeGeometry(s); return geoCache.house;
};

/* ------------------------------------------------------------------ primitives */
const Lam: React.FC<{ c: string; raw?: boolean; op?: number; side?: THREE.Side; flat?: boolean; map?: THREE.Texture; po?: boolean }> = ({ c, raw, op, side, flat, map, po }) => {
  const col = useC(c, raw); const tr = op !== undefined && op < 1;
  return <meshLambertMaterial color={col} map={map} transparent={tr} opacity={op ?? 1} side={side} flatShading={flat} depthWrite={!tr} polygonOffset={po} polygonOffsetFactor={po ? -1 : 0} polygonOffsetUnits={po ? -2 : 0} />;
};
const HullMat: React.FC = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;

type BP = { p: V3; s: V3; c: string; e?: string | false; rot?: V3; raw?: boolean; op?: number; th?: number };
const B: React.FC<BP> = ({ p, s, c, e = INK, rot, raw, op, th = 20 }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><Lam c={c} raw={raw} op={op} />{e && <Edges color={e} threshold={th} />}</mesh>
);
const RB: React.FC<{ p: V3; s: V3; r?: number; c: string; rot?: V3; ol?: number; raw?: boolean }> = ({ p, s, r = 0.02, c, rot, ol = 0, raw }) => (
  <group position={p} rotation={rot}>
    <RoundedBox args={s} radius={r} smoothness={3}><Lam c={c} raw={raw} /></RoundedBox>
    {ol > 0 && <RoundedBox args={[s[0] + 2 * ol, s[1] + 2 * ol, s[2] + 2 * ol]} radius={r + ol} smoothness={3}><HullMat /></RoundedBox>}
  </group>
);
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; r2?: number; e?: string | false; rot?: V3; seg?: number; open?: boolean; raw?: boolean; op?: number }> = ({ p, r, h, c, r2, e = INK, rot, seg = 24, open, raw, op }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} /><Lam c={c} raw={raw} op={op} side={open ? THREE.DoubleSide : undefined} />{e && <Edges color={e} threshold={30} />}</mesh>
);
const Sph: React.FC<{ p: V3; r: number; c: string; sc?: V3; rot?: V3; ol?: number; raw?: boolean; seg?: number; op?: number; flat?: boolean }> = ({ p, r, c, sc, rot, ol = 0, raw, seg = 20, op, flat }) => (
  <group position={p} rotation={rot} scale={sc}>
    <mesh><sphereGeometry args={[r, seg, Math.max(6, Math.round(seg * 0.7))]} /><Lam c={c} raw={raw} op={op} flat={flat} /></mesh>
    {ol > 0 && <mesh><sphereGeometry args={[r + ol, seg, Math.max(6, Math.round(seg * 0.7))]} /><HullMat /></mesh>}
  </group>
);
/** flat colour decal plane (no edges) */
const Flat: React.FC<{ p: V3; s: [number, number]; c: string; rot?: V3; op?: number; raw?: boolean; circle?: boolean }> = ({ p, s, c, rot, op, raw, circle }) => (
  <mesh position={p} rotation={rot} scale={circle ? [s[0], s[1], 1] : undefined}>
    {circle ? <circleGeometry args={[0.5, 28]} /> : <planeGeometry args={s} />}
    <Lam c={c} raw={raw} op={op} po />
  </mesh>
);
const TexPlane: React.FC<{ p: V3; s: [number, number]; map: THREE.Texture; rot?: V3; e?: boolean }> = ({ p, s, map, rot, e }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><Lam c="#FFFFFF" map={map} po />{e && <Edges color={INK} />}</mesh>
);
/** emissive plane / sphere: screen colour unaffected by the relight tint */
const Glow: React.FC<{ p: V3; s: [number, number]; c: string; rot?: V3; op?: number; map?: THREE.Texture; circle?: boolean }> = ({ p, s, c, rot, op = 1, map, circle }) => (
  <mesh position={p} rotation={rot} scale={circle ? [s[0], s[1], 1] : undefined}>
    {circle ? <circleGeometry args={[0.5, 24]} /> : <planeGeometry args={s} />}
    <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={op < 1} opacity={op} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-3} />
  </mesh>
);
const GlowSph: React.FC<{ p: V3; r: number; c: string; op?: number }> = ({ p, r, c, op = 1 }) => (
  <mesh position={p}><sphereGeometry args={[r, 12, 8]} /><meshBasicMaterial color={c} toneMapped={false} transparent={op < 1} opacity={op} /></mesh>
);
/** additive soft halo (fairy bulbs, LEDs, night-light) */
const Halo: React.FC<{ p: V3; size: number; c: string; op: number; rot?: V3 }> = ({ p, size, c, op, rot }) => (op <= 0.001 ? null :
  <mesh position={p} rotation={rot}><planeGeometry args={[size, size]} /><meshBasicMaterial map={haloTex()} color={c} transparent opacity={Math.min(1, op)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
);
/** soft multiplied-looking shadow (normal blending, dark colour) */
const Shadow: React.FC<{ p: V3; s: [number, number]; c?: string; op?: number; rot?: V3; tex?: "soft" | "ao" }> = ({ p, s, c = "#2A2540", op = 0.5, rot = [-PI / 2, 0, 0], tex = "soft" }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={tex === "ao" ? aoTex() : softRectTex()} color={c} transparent opacity={op} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} /></mesh>
);
/** door-crack wedge: narrow at the gap, widening into the room (additive) */
const Wedge: React.FC<{ p: V3; size: [number, number]; color: RGB; strength: number; rot: V3 }> = ({ p, size, color, strength, rot }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={size} /><meshBasicMaterial map={wedgeTex()} color={new THREE.Color(`rgb(${color.join(",")})`)} transparent opacity={strength} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-5} /></mesh>
);
/** cable / tube through points (Catmull-Rom) */
export const Cable: React.FC<{ pts: V3[]; r?: number; c?: string; seg?: number; raw?: boolean }> = ({ pts, r = 0.006, c = "#1A1824", seg = 64, raw }) => {
  const key = JSON.stringify(pts);
  const geo = React.useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 6, false), [key, r, seg]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo}><Lam c={c} raw={raw} /></mesh>;
};
/** cylinder between two points */
const Rod: React.FC<{ a: V3; b: V3; r: number; c: string; e?: boolean }> = ({ a, b, r, c, e }) => {
  const { mid, quat, len } = React.useMemo(() => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const d = Bv.clone().sub(A); const len = d.length();
    return { mid: A.clone().add(Bv).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), len };
  }, [a.join(), b.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={mid} quaternion={quat}><cylinderGeometry args={[r, r, len, 12]} /><Lam c={c} />{e && <Edges color={INK} threshold={30} />}</mesh>;
};
const Lathe: React.FC<{ p: V3; pts: [number, number][]; c: string; open?: boolean; ol?: number; seg?: number; op?: number }> = ({ p, pts, c, open, ol = 0, seg = 28, op }) => {
  const key = JSON.stringify(pts);
  const geo = React.useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), [key, seg]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={p}>
      <mesh geometry={geo}><Lam c={c} side={open ? THREE.DoubleSide : undefined} op={op} /></mesh>
      {ol > 0 && <mesh geometry={geo} scale={[1 + ol, 1 + ol * 0.3, 1 + ol]}><HullMat /></mesh>}
    </group>
  );
};
const Torus: React.FC<{ p: V3; r: number; tube: number; c: string; rot?: V3; arc?: number }> = ({ p, r, tube, c, rot, arc = 2 * PI }) => (
  <mesh position={p} rotation={rot}><torusGeometry args={[r, tube, 8, 28, arc]} /><Lam c={c} /></mesh>
);
const Star: React.FC<{ p: V3; s: number; c: string; rot?: V3; glow?: boolean; op?: number }> = ({ p, s, c, rot, glow, op = 1 }) => (
  <mesh position={p} rotation={rot} scale={[s, s, 1]} geometry={starGeo()}>
    {glow ? <meshBasicMaterial color={c} toneMapped={false} transparent opacity={op} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-3} /> : <Lam c={c} po />}
  </mesh>
);

/* ------------------------------------------------------------------ painted textures */
const posterSpace = () => sharedTex("poster-space", 230, 310, (g, w, h) => {
  g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#2C3E6B"; g.fillRect(8, 8, w - 16, h - 16);
  const r = mulberry(5); g.fillStyle = "#F4F0E6";
  for (let i = 0; i < 34; i++) { g.beginPath(); g.arc(12 + r() * (w - 24), 12 + r() * (h - 60), 0.8 + r() * 1.8, 0, 2 * PI); g.fill(); }
  g.fillStyle = "#E07A9A"; g.beginPath(); g.arc(150, 105, 52, 0, 2 * PI); g.fill();
  g.fillStyle = "#C45E80"; g.beginPath(); g.arc(166, 116, 44, 0, 2 * PI); g.fill();
  g.fillStyle = "#E07A9A"; g.beginPath(); g.arc(144, 98, 40, 0, 2 * PI); g.fill();
  g.strokeStyle = "#F4D27A"; g.lineWidth = 6; g.beginPath(); g.ellipse(150, 108, 86, 18, -0.3, 0, 2 * PI); g.stroke();
  g.fillStyle = "#F4F0E6"; g.beginPath(); g.moveTo(60, 236); g.lineTo(118, 196); g.lineTo(84, 250); g.closePath(); g.fill();
  g.fillStyle = "#F2A03A"; g.beginPath(); g.moveTo(66, 240); g.lineTo(46, 262); g.lineTo(80, 248); g.closePath(); g.fill();
  g.strokeStyle = "#5FE3F0"; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(124 + i * 18, 190 - i * 12); g.lineTo(136 + i * 18, 182 - i * 12); g.stroke(); }
  g.fillStyle = "#F2C84B"; g.fillRect(22, 266, w - 44, 26);
  g.fillStyle = "#2C3E6B"; for (let i = 0; i < 7; i++) g.fillRect(32 + i * 24, 272, 16, 14);
});
const posterKnight = () => sharedTex("poster-knight", 200, 250, (g, w, h) => {
  g.fillStyle = "#FBE3C4"; g.fillRect(0, 0, w, h);
  const grd = g.createLinearGradient(0, 8, 0, h - 8); grd.addColorStop(0, "#F4B37A"); grd.addColorStop(1, "#E58A4A");
  g.fillStyle = grd; g.fillRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#F2C84B"; g.fillRect(140, 28, 30, 30);
  g.fillStyle = "#C4652E"; [[8, 170, 60], [60, 150, 50], [110, 176, 40], [150, 160, 42]].forEach(([x, y, ww]) => g.fillRect(x, y, ww, h - 8 - y));
  g.fillStyle = "#9E4E2A"; g.fillRect(8, 205, w - 16, h - 213);
  const px = 9, ox = 58, oy = 72;
  const sprite = ["...WW...", "..WWWW..", "..WDDW..", "..WWWW..", ".BBBBBB.", "SBBBBBBS", "S.BBBB.S", "..B..B..", "..G..G.."];
  const col: Record<string, string> = { W: "#D9D2C8", D: "#2B2A38", B: "#5BA6E0", S: "#F4F0E6", G: "#5A4A40" };
  sprite.forEach((row, y) => row.split("").forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(ox + x * px, oy + y * px, px, px); } }));
  g.fillStyle = "#F4F0E6"; g.fillRect(ox + 8 * px, oy - 5 * px, px, 6 * px); g.fillStyle = "#F2C84B"; g.fillRect(ox + 7 * px, oy + px, px * 3, px);
});
const posterPad = () => sharedTex("poster-pad", 280, 190, (g, w, h) => {
  g.fillStyle = "#3E8C8A"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#4FA3A0"; g.lineWidth = 10; for (let i = 1; i < 5; i++) { g.beginPath(); g.arc(w / 2, h / 2, i * 34, 0, 2 * PI); g.stroke(); }
  g.fillStyle = "#F4F0E6";
  g.beginPath(); g.arc(88, 108, 44, 0, 2 * PI); g.arc(192, 108, 44, 0, 2 * PI); g.fill();
  g.fillRect(88, 64, 104, 70);
  g.fillStyle = "#2B2A38"; g.fillRect(72, 98, 36, 12); g.fillRect(84, 86, 12, 36);
  [["#E15B4E", 196, 92], ["#F2C84B", 214, 108], ["#5BA6E0", 178, 108], ["#79B26A", 196, 124]].forEach(([c, x, y]) => { g.fillStyle = c as string; g.beginPath(); g.arc(x as number, y as number, 8, 0, 2 * PI); g.fill(); });
  g.fillStyle = "#2B2A38"; g.fillRect(126, 120, 12, 6); g.fillRect(144, 120, 12, 6);
});
const photoFish = () => sharedTex("photo-fish", 100, 130, (g, w, h) => {
  g.fillStyle = "#9DD0F0"; g.fillRect(0, 0, w, h); g.fillStyle = "#5BA6E0"; g.fillRect(0, 84, w, h - 84);
  g.fillStyle = "#8A5A3C"; g.fillRect(18, 62, 34, 50); g.fillStyle = "#2F7F7A"; g.fillRect(58, 74, 26, 38);
  g.fillStyle = "#E4E1EA"; g.beginPath(); g.arc(35, 46, 17, 0, 2 * PI); g.fill(); g.beginPath(); g.arc(71, 60, 13, 0, 2 * PI); g.fill();
  g.fillStyle = "#1C1838"; [[30, 44], [40, 44], [67, 58], [75, 58]].forEach(([x, y]) => g.fillRect(x, y, 2, 4));
  g.fillStyle = "#9DB0C0"; g.beginPath(); g.ellipse(54, 82, 20, 8, 0.1, 0, 2 * PI); g.fill();
  g.beginPath(); g.moveTo(72, 84); g.lineTo(84, 76); g.lineTo(84, 92); g.closePath(); g.fill();
});
const calendarTex = () => sharedTex("calendar", 120, 170, (g, w, h) => {
  g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#7FB7A8"; g.fillRect(6, 10, w - 12, 64); g.fillStyle = "#F4F0E6";
  g.beginPath(); g.moveTo(10, 74); g.lineTo(46, 30); g.lineTo(70, 56); g.lineTo(86, 40); g.lineTo(112, 74); g.closePath(); g.fill();
  g.fillStyle = "#E15B4E"; g.fillRect(6, 80, w - 12, 12);
  g.strokeStyle = "#B9B4C8"; g.lineWidth = 1;
  for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(6 + i * 15.4, 94); g.lineTo(6 + i * 15.4, 164); g.stroke(); }
  for (let j = 0; j <= 5; j++) { g.beginPath(); g.moveTo(6, 94 + j * 14); g.lineTo(w - 6, 94 + j * 14); g.stroke(); }
  g.strokeStyle = "#E15B4E"; g.lineWidth = 2;
  for (let k = 0; k < 17; k++) { const x = 6 + (k % 7) * 15.4, y = 94 + Math.floor(k / 7) * 14; g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + 12, y + 11); g.moveTo(x + 12, y + 3); g.lineTo(x + 3, y + 11); g.stroke(); }
  g.fillStyle = "#8D8A94"; for (let i = 0; i < 9; i++) g.fillRect(10 + i * 12, 2, 4, 8);
});
const gameScreen = () => sharedTex("game", 256, 144, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#5A8EE0"); grd.addColorStop(1, "#BFE0FF");
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = "#8FB6EE"; [[0, 92, 70, 52], [56, 80, 60, 64], [140, 88, 80, 56], [200, 76, 56, 68]].forEach(([x, y, ww, hh]) => g.fillRect(x, y, ww, hh));
  g.fillStyle = "#3A6E4A"; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 118 - (i % 3) * 4, 16, 30);
  g.fillStyle = "#2B4A36"; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 132, 15, 2);
  g.fillStyle = "#E05AD0"; g.fillRect(8, 8, 60, 7); g.fillStyle = "#F2C84B"; g.fillRect(8, 18, 36, 5);
  g.fillStyle = "#F4F0E6"; for (let i = 0; i < 5; i++) g.fillRect(200 + i * 9, 8, 6, 9);
});
const rgbStrip = () => {
  const tx = sharedTex("rgb", 64, 4, (g) => {
    const grd = g.createLinearGradient(0, 0, 64, 0);
    grd.addColorStop(0, "#5FE3F0"); grd.addColorStop(0.5, "#E05AD0"); grd.addColorStop(1, "#5FE3F0");
    g.fillStyle = grd; g.fillRect(0, 0, 64, 4);
  });
  tx.wrapS = THREE.RepeatWrapping; return tx;
};
const skyTex = (kind: "dawn" | "predawn" | "night") => sharedTex("sky-" + kind, 256, 192, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  if (kind === "dawn") { grd.addColorStop(0, "#9DB2D9"); grd.addColorStop(0.65, "#E8C4B4"); grd.addColorStop(1, "#F3C9A8"); }
  else if (kind === "predawn") { grd.addColorStop(0, "#2A2F5E"); grd.addColorStop(1, "#6A5E8E"); }
  else { grd.addColorStop(0, "#161A3C"); grd.addColorStop(1, "#2A2E5C"); }
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  if (kind === "dawn") {
    const sun = g.createRadialGradient(150, 150, 0, 150, 150, 90); sun.addColorStop(0, "rgba(255,236,206,0.9)"); sun.addColorStop(1, "rgba(255,236,206,0)");
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,240,232,0.55)"; [[60, 60, 40, 8], [180, 44, 50, 7], [110, 90, 30, 6]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 2 * PI); g.fill(); });
  } else {
    g.fillStyle = "#F4F0FF"; [[40, 30], [96, 18], [150, 52], [200, 26], [228, 70], [70, 80]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.6, 0, 2 * PI); g.fill(); });
    if (kind === "night") { g.fillStyle = "#E8E4F8"; g.beginPath(); g.arc(178, 44, 10, 0, 2 * PI); g.fill(); g.fillStyle = "#161A3C"; g.beginPath(); g.arc(183, 40, 9, 0, 2 * PI); g.fill(); }
  }
});

const worldMapTex = () => sharedTex("worldmap", 256, 168, (g, w, h) => {
  g.fillStyle = "#E9E1CC"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#8FB3C9"; g.fillRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#A8C08A";
  ([[58, 52, 30, 22, 0.3], [70, 98, 14, 30, 0.2], [126, 46, 20, 14, 0], [134, 92, 18, 28, -0.1], [176, 52, 42, 20, 0.1], [206, 118, 16, 10, 0.3], [40, 30, 12, 8, 0]] as number[][]).forEach(([x, y, rx, ry, a]) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 2 * PI); g.fill(); });
  g.fillStyle = "#E9E1CC"; g.beginPath(); g.ellipse(120, 18, 40, 6, 0, 0, 2 * PI); g.fill();
  g.strokeStyle = "#7A9AB0"; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(8, 8 + i * 25); g.lineTo(w - 8, 8 + i * 25); g.stroke(); }
  g.strokeStyle = "#C45E5E"; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(62, 56); g.quadraticCurveTo(110, 20, 180, 54); g.stroke(); g.setLineDash([]);
  ([["#E15B4E", 62, 56], ["#F2C84B", 180, 54], ["#5BA6E0", 136, 96]] as [string, number, number][]).forEach(([c, x, y]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, 2 * PI); g.fill(); });
  g.fillStyle = "#E9E1CC"; g.beginPath(); g.arc(226, 140, 12, 0, 2 * PI); g.fill(); g.strokeStyle = "#5A4E6A"; g.beginPath(); g.moveTo(226, 128); g.lineTo(226, 152); g.moveTo(214, 140); g.lineTo(238, 140); g.stroke();
});
/** kid's crayon drawing: house, sun, a big and a small figure holding hands (story plant: you + Dad) */
const crayonTex = () => sharedTex("crayon", 160, 128, (g, w, h) => {
  g.fillStyle = "#F4F0E6"; g.fillRect(0, 0, w, h);
  g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = "#F2C84B"; g.beginPath(); g.arc(132, 24, 12, 0, 2 * PI); g.fill();
  g.strokeStyle = "#F2C84B"; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; g.beginPath(); g.moveTo(132 + Math.cos(a) * 16, 24 + Math.sin(a) * 16); g.lineTo(132 + Math.cos(a) * 22, 24 + Math.sin(a) * 22); g.stroke(); }
  g.fillStyle = "#E58A4A"; g.fillRect(16, 58, 46, 40); g.fillStyle = "#C45E5E"; g.beginPath(); g.moveTo(10, 60); g.lineTo(39, 34); g.lineTo(68, 60); g.closePath(); g.fill();
  g.fillStyle = "#6E5040"; g.fillRect(34, 76, 12, 22); g.fillStyle = "#8FB3C9"; g.fillRect(20, 64, 10, 9); g.fillRect(48, 64, 10, 9);
  g.strokeStyle = "#79B26A"; g.lineWidth = 3; g.beginPath(); for (let x = 4; x < w - 4; x += 6) { g.moveTo(x, 112); g.lineTo(x + 3, 102 + (x % 4)); } g.stroke();
  g.strokeStyle = "#2B2A3A"; g.lineWidth = 2.5;
  const fig = (x: number, y: number, s: number) => { g.beginPath(); g.arc(x, y - 22 * s, 7 * s, 0, 2 * PI); g.moveTo(x, y - 15 * s); g.lineTo(x, y + 4 * s); g.moveTo(x, y + 4 * s); g.lineTo(x - 6 * s, y + 16 * s); g.moveTo(x, y + 4 * s); g.lineTo(x + 6 * s, y + 16 * s); g.moveTo(x - 9 * s, y - 8 * s); g.lineTo(x + 9 * s, y - 8 * s); g.stroke(); };
  fig(94, 88, 1.25); fig(118, 94, 0.85);
  g.strokeStyle = "#E15B4E"; g.beginPath(); g.moveTo(105, 79); g.lineTo(111, 85); g.stroke();
  g.fillStyle = "#E15B4E"; g.beginPath(); g.arc(103, 48, 4, PI, 0); g.arc(111, 48, 4, PI, 0); g.lineTo(107, 58); g.closePath(); g.fill();
});
const pegboardTex = () => sharedTex("pegboard", 200, 128, (g, w, h) => {
  g.fillStyle = "#CDB894"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#8A7458"; for (let y = 8; y < h; y += 12) for (let x = 8; x < w; x += 12) { g.beginPath(); g.arc(x, y, 1.8, 0, 2 * PI); g.fill(); }
});

/* ------------------------------------------------------------------ variants */
export type BedroomLight = "dawn" | "predawn" | "night" | "dark";
type LCfg = {
  tint: RGB; back: string; left: string; right: string; front: string; ceil: string; bg: string;
  fairy: number; kb: number; monitor: boolean; under: number; deskLamp: boolean; nl: number; stars: number;
  wedge: number; door: number; hallTint: RGB; win: number; winRGB: RGB; sky: "dawn" | "predawn" | "night"; roofs: string; motes: boolean; clock: string;
};
const LIGHTS: Record<BedroomLight, LCfg> = {
  dawn: { tint: [1, 1, 1], back: "#6E6C8E", left: "#625F80", right: "#66638A", front: "#5F5C80", ceil: "#4E4B6E", bg: "#141022",
    fairy: 1, kb: 0.5, monitor: false, under: 0, deskLamp: true, nl: 0.3, stars: 0, wedge: 0, door: 30, hallTint: [0.66, 0.66, 0.8],
    win: 0.35, winRGB: [255, 227, 184], sky: "dawn", roofs: "#4A4870", motes: true, clock: "6:00" },
  predawn: { tint: [0.66, 0.66, 0.82], back: "#4A4868", left: "#423F60", right: "#46436A", front: "#3F3C5C", ceil: "#34324E", bg: "#0E0C1A",
    fairy: 0.7, kb: 0.3, monitor: false, under: 0, deskLamp: false, nl: 0.6, stars: 0.45, wedge: 0, door: 30, hallTint: [0.45, 0.45, 0.6],
    win: 0.14, winRGB: [140, 160, 235], sky: "predawn", roofs: "#2E2C4E", motes: false, clock: "5:30" },
  night: { tint: [0.42, 0.42, 0.6], back: "#2A2740", left: "#252238", right: "#2C2944", front: "#24213A", ceil: "#1E1C30", bg: "#0A0814",
    fairy: 0.4, kb: 1, monitor: true, under: 1, deskLamp: false, nl: 0.45, stars: 0.6, wedge: 0.5, door: 30, hallTint: [1, 0.96, 0.88],
    win: 0.1, winRGB: [110, 130, 220], sky: "night", roofs: "#1A1934", motes: false, clock: "3:00" },
  dark: { tint: [0.3, 0.3, 0.46], back: "#211E35", left: "#1D1A2F", right: "#221F37", front: "#1C192D", ceil: "#17152A", bg: "#07060F",
    fairy: 0, kb: 0, monitor: false, under: 0, deskLamp: false, nl: 0.85, stars: 1, wedge: 0.5, door: 8, hallTint: [1, 0.94, 0.84],
    win: 0.08, winRGB: [110, 130, 220], sky: "night", roofs: "#15142C", motes: false, clock: "11:48" },
};

/* ================================================================== reusable props */

/** Red twin-bell alarm clock. `time` "h:mm"; ringing shakes body + bells. Origin = bottom centre, face toward +z. */
export const AlarmClock: React.FC<{ p: V3; rotY?: number; time: string; t: number; ringing?: boolean; s?: number }> = ({ p, rotY = 0, time, t, ringing, s = 1 }) => {
  const [hh, mm] = time.split(":").map(Number);
  const ha = (((hh % 12) + mm / 60) / 12) * 2 * PI, ma = (mm / 60) * 2 * PI;
  const sh = ringing ? Math.sin(t * 2 * PI * 16) * 0.07 : 0;
  const jx = ringing ? Math.sin(t * 2 * PI * 23) * 0.004 : 0;
  const hm = ringing ? Math.sin(t * 2 * PI * 30) * 0.5 : 0;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <group position={[jx, 0, 0]} rotation={[0, 0, sh]}>
        <Sph p={[-0.034, 0.012, 0]} r={0.012} c="#C8483C" />
        <Sph p={[0.034, 0.012, 0]} r={0.012} c="#C8483C" />
        <Cyl p={[0, 0.074, 0]} r={0.055} h={0.04} c="#E15B4E" rot={[PI / 2, 0, 0]} seg={32} />
        <Torus p={[0, 0.074, 0.02]} r={0.049} tube={0.005} c="#C8483C" />
        <mesh position={[0, 0.074, 0.0205]}><circleGeometry args={[0.046, 32]} /><Lam c="#F4F0E6" po /></mesh>
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; const L = i % 3 === 0 ? 0.01 : 0.005; return (
          <mesh key={i} position={[Math.sin(a) * 0.037, 0.074 + Math.cos(a) * 0.037, 0.0215]} rotation={[0, 0, -a]}><planeGeometry args={[0.003, L]} /><Lam c={INK} po /></mesh>
        ); })}
        <group position={[0, 0.074, 0.023]} rotation={[0, 0, -ha]}><mesh position={[0, 0.012, 0]}><boxGeometry args={[0.005, 0.026, 0.002]} /><Lam c={INK} /></mesh></group>
        <group position={[0, 0.074, 0.024]} rotation={[0, 0, -ma]}><mesh position={[0, 0.018, 0]}><boxGeometry args={[0.0035, 0.037, 0.002]} /><Lam c={INK} /></mesh></group>
        <Sph p={[0, 0.074, 0.026]} r={0.004} c="#E15B4E" />
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.033, 0.128, 0]} rotation={[0, 0, -sd * 0.55]}>
            <mesh><sphereGeometry args={[0.028, 18, 8, 0, 2 * PI, 0, PI / 2]} /><Lam c="#E15B4E" /></mesh>
            <mesh><sphereGeometry args={[0.031, 18, 8, 0, 2 * PI, 0, PI / 2]} /><HullMat /></mesh>
            <Sph p={[0, 0.03, 0]} r={0.006} c="#C8483C" />
          </group>
        ))}
        <group position={[0, 0.13, 0]} rotation={[0, 0, hm]}>
          <mesh position={[0, 0.015, 0]}><boxGeometry args={[0.005, 0.03, 0.005]} /><Lam c="#8D8A94" /></mesh>
          <Sph p={[0, 0.032, 0]} r={0.007} c="#8D8A94" />
        </group>
        <Torus p={[0, 0.13, -0.012]} r={0.034} tube={0.004} c="#C8483C" arc={PI} />
      </group>
    </group>
  );
};

/** Mushroom night-stand lamp (shade + spots), optional sock draped over it (gag). Origin = base centre. */
export const MushroomLamp: React.FC<{ p: V3; on?: boolean; sock?: boolean }> = ({ p, on, sock = true }) => (
  <group position={p}>
    <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.05, 0], [0.05, 0.012], [0.028, 0.02], [0.022, 0.1], [0.026, 0.12], [0, 0.12]]} c="#F1E6D2" ol={0.04} />
    <group position={[0, 0.115, 0]} scale={[1, 0.8, 1]}>
      <mesh><sphereGeometry args={[0.085, 26, 12, 0, 2 * PI, 0, PI / 2]} /><Lam c="#F5C77A" /></mesh>
      <mesh><sphereGeometry args={[0.089, 26, 12, 0, 2 * PI, 0, PI / 2]} /><HullMat /></mesh>
      {[[0.3, 0.5], [2.0, 0.7], [3.6, 0.45], [5.0, 0.9], [1.2, 1.15]].map(([a, e], i) => (
        <Sph key={i} p={[Math.cos(e) * Math.cos(a) * 0.08, Math.sin(e) * 0.08, Math.cos(e) * Math.sin(a) * 0.08]} r={0.013} c="#FFF3DA" sc={[1, 1.25, 1]} />
      ))}
    </group>
    <mesh position={[0, 0.114, 0]} rotation={[PI / 2, 0, 0]}><circleGeometry args={[0.085, 26]} />
      {on ? <meshBasicMaterial color="#FFE3A0" toneMapped={false} side={THREE.DoubleSide} /> : <Lam c="#E2BE7A" side={THREE.DoubleSide} />}
    </mesh>
    {on && <Halo p={[0, 0.1, 0.02]} size={0.5} c="#FFD98A" op={0.6} />}
    {sock && (
      <group>
        <Cable pts={[[-0.05, 0.19, 0.0], [0.0, 0.205, 0.01], [0.05, 0.19, 0.02], [0.085, 0.14, 0.03], [0.095, 0.08, 0.035], [0.092, 0.035, 0.04]]} r={0.014} c="#F4F0E6" />
        {[0.0, 0.05].map((x, i) => <Torus key={i} p={[x, 0.2 - i * 0.008, 0.01 + i * 0.01]} r={0.015} tube={0.004} c="#E15B4E" rot={[0, PI / 2, 0]} />)}
        <Torus p={[-0.05, 0.19, 0]} r={0.016} tube={0.006} c="#5BA6E0" rot={[0, PI / 2, 0]} />
        <Sph p={[0.093, 0.03, 0.045]} r={0.018} c="#E15B4E" sc={[1, 1, 1.3]} />
      </group>
    )}
  </group>
);

/** Green dinosaur plushie, lying along z, face toward +z. Origin = belly on the surface. */
export const DinoPlush: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <group position={[0, 0.06, 0]} rotation={[PI / 2, 0, 0]}>
      <mesh><capsuleGeometry args={[0.06, 0.09, 6, 14]} /><Lam c="#79B26A" /></mesh>
      <mesh><capsuleGeometry args={[0.065, 0.09, 6, 14]} /><HullMat /></mesh>
    </group>
    <Sph p={[0, 0.04, 0.02]} r={0.05} c="#B8D89A" sc={[0.95, 0.6, 1.4]} />
    <Sph p={[0, 0.115, 0.1]} r={0.055} c="#79B26A" ol={0.005} />
    <Sph p={[0, 0.1, 0.15]} r={0.036} c="#79B26A" sc={[1, 0.8, 1]} ol={0.004} />
    {[-1, 1].map((sd) => <group key={sd}><Sph p={[sd * 0.026, 0.135, 0.142]} r={0.01} c={INK} /><Sph p={[sd * 0.023, 0.138, 0.15]} r={0.003} c="#FFFFFF" raw /><Sph p={[sd * 0.012, 0.105, 0.183]} r={0.003} c={INK} /></group>)}
    {[[0.168, 0.1], [0.13, 0.03], [0.125, -0.02], [0.118, -0.07]].map(([y, z], i) => (
      <mesh key={i} position={[0, y, z]} rotation={[-0.25, 0, 0]}><coneGeometry args={[0.018, 0.04, 4]} /><Lam c="#4E8E4A" flat /><Edges color={INK} /></mesh>
    ))}
    <mesh position={[0, 0.045, -0.15]} rotation={[-PI / 2 - 0.2, 0, 0]}><coneGeometry args={[0.035, 0.1, 10]} /><Lam c="#79B26A" /></mesh>
    {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz], i) => <Sph key={i} p={[sx * 0.05, 0.018, sz * 0.05]} r={0.022} c="#6AA05C" ol={0.003} />)}
  </group>
);

/** Game controller (lying flat). Origin = underside centre, front toward +z. */
export const GameController: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <RB p={[0, 0.013, 0]} s={[0.13, 0.026, 0.07]} r={0.012} c="#2B2A38" ol={0.003} />
    {[-1, 1].map((sd) => <Sph key={sd} p={[sd * 0.052, 0.012, 0.03]} r={0.026} c="#2B2A38" sc={[1, 0.55, 1.2]} ol={0.003} />)}
    <B p={[-0.04, 0.027, -0.002]} s={[0.026, 0.004, 0.008]} c="#4A4958" e={false} />
    <B p={[-0.04, 0.027, -0.002]} s={[0.008, 0.004, 0.026]} c="#4A4958" e={false} />
    {([["#E15B4E", 0.05, -0.012], ["#F2C84B", 0.06, 0.0], ["#5BA6E0", 0.04, 0.0], ["#79B26A", 0.05, 0.012]] as [string, number, number][]).map(([c, x, z], i) => <Sph key={i} p={[x, 0.027, z]} r={0.0055} c={c} />)}
    {[-0.018, 0.018].map((x) => <Cyl key={x} p={[x, 0.03, 0.018]} r={0.009} h={0.008} c="#3A394A" e={false} />)}
    <Flat p={[0, 0.0265, -0.02]} s={[0.03, 0.006]} c="#5FE3F0" rot={[-PI / 2, 0, 0]} />
  </group>
);

/** Energy drink can. Origin = bottom centre (or centre of the lying can). */
export const EnergyCan: React.FC<{ p: V3; c: string; lying?: boolean; crushed?: boolean; rot?: V3 }> = ({ p, c, lying, crushed, rot }) => (
  <group position={p} rotation={rot ?? (lying ? [0, 0.4, PI / 2] : [0, 0, 0])} scale={crushed ? [1, 0.4, 1.15] : 1}>
    <group position={[0, lying ? -0.06 : 0, 0]}>
      <Cyl p={[0, 0.06, 0]} r={0.032} h={0.12} c={c} />
      <Cyl p={[0, 0.06, 0]} r={0.0325} h={0.036} c="#F4F0E6" e={false} />
      <mesh position={[0, 0.06, 0.033]}><planeGeometry args={[0.02, 0.028]} /><Lam c={c} po /></mesh>
      <Cyl p={[0, 0.123, 0]} r={0.028} r2={0.026} h={0.006} c="#C9C9D4" />
      <B p={[0.008, 0.127, 0]} s={[0.014, 0.002, 0.008]} c="#A9A9B4" e={false} />
    </group>
  </group>
);

/** Red over-ear headphones (hero signature). Origin = top of band; hangs downward. */
export const Headphones: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Torus p={[0, -0.085, 0]} r={0.085} tube={0.012} c="#2B2A38" arc={PI} />
    <Torus p={[0, -0.085, 0]} r={0.075} tube={0.008} c="#D9534A" arc={PI} />
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * 0.09, -0.11, 0]}>
        <Cyl p={[0, 0, 0]} r={0.045} h={0.035} c="#D9534A" rot={[0, 0, PI / 2]} />
        <Torus p={[-sd * 0.02, 0, 0]} r={0.035} tube={0.01} c="#2B2A38" rot={[0, PI / 2, 0]} />
      </group>
    ))}
  </group>
);

/** Gaming chair facing -z (toward the desk). Origin = floor under the gas lift. */
export const GamingChair: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * 2 * PI + 0.3; const ex = Math.cos(a) * 0.3, ez = Math.sin(a) * 0.3; return (
      <group key={k}><Rod a={[0, 0.1, 0]} b={[ex, 0.065, ez]} r={0.018} c="#2B2A38" e /><Sph p={[ex, 0.03, ez]} r={0.03} c="#1E1D28" ol={0.003} /></group>
    ); })}
    <Cyl p={[0, 0.1, 0]} r={0.05} h={0.04} c="#2B2A38" />
    <Cyl p={[0, 0.17, 0]} r={0.04} r2={0.03} h={0.12} c="#2B2A38" />
    <Cyl p={[0, 0.32, 0]} r={0.022} h={0.2} c="#8D8A94" />
    <B p={[0, 0.41, 0]} s={[0.25, 0.04, 0.25]} c="#2B2A38" />
    <RB p={[0, 0.48, 0]} s={[0.5, 0.1, 0.48]} r={0.04} c="#3C4A7A" ol={0.006} />
    {[-1, 1].map((sd) => <Flat key={sd} p={[sd * 0.15, 0.5305, 0]} s={[0.05, 0.42]} c="#D9534A" rot={[-PI / 2, 0, 0]} />)}
    {[-1, 1].map((sd) => (
      <group key={sd}>
        <B p={[sd * 0.29, 0.6, 0.06]} s={[0.03, 0.2, 0.04]} c="#2B2A38" />
        <RB p={[sd * 0.29, 0.715, 0.03]} s={[0.07, 0.03, 0.24]} r={0.012} c="#2B2A38" ol={0.003} />
      </group>
    ))}
    <group position={[0, 0.92, 0.24]} rotation={[0.12, 0, 0]}>
      <RB p={[0, 0, 0]} s={[0.5, 0.78, 0.1]} r={0.045} c="#3C4A7A" ol={0.006} />
      {[-1, 1].map((sd) => <RB key={sd} p={[sd * 0.25, 0.18, -0.01]} s={[0.07, 0.34, 0.12]} r={0.03} c="#34406C" ol={0.004} />)}
      {[-1, 1].map((sd) => <Flat key={"f" + sd} p={[sd * 0.13, 0, -0.0515]} s={[0.05, 0.66]} c="#D9534A" rot={[0, PI, 0]} />)}
      {[-1, 1].map((sd) => <Flat key={"b" + sd} p={[sd * 0.13, 0, 0.0515]} s={[0.05, 0.66]} c="#D9534A" />)}
      <Flat p={[0, 0.12, 0.052]} s={[0.1, 0.1]} c="#D9534A" circle />
      <Flat p={[0, 0.12, 0.053]} s={[0.05, 0.05]} c="#2B2A38" circle />
      <RB p={[0, 0.28, -0.08]} s={[0.24, 0.11, 0.07]} r={0.03} c="#2B2A38" ol={0.004} />
      <RB p={[0, -0.2, -0.075]} s={[0.3, 0.1, 0.06]} r={0.025} c="#2B2A38" ol={0.004} />
    </group>
  </group>
);

/* ================================================================== set sections */

const Shell: React.FC<{ L: LCfg }> = ({ L }) => {
  const boards = React.useMemo(() => {
    const r = mulberry(7);
    return Array.from({ length: 24 }, (_, i) => { const x0 = -2.1 + i * 0.18; const w = Math.min(0.18, 2.1 - x0) - 0.008; const j = 0.93 + r() * 0.12; return { x: x0 + (w + 0.008) / 2, w, col: tintHex("#8A6E5A", [j, j * 0.99, j * 0.97]) }; });
  }, []);
  const joints = [[4, 1.3], [13, 3.1], [19, 0.9], [8, 3.8]];
  return (
    <>
      {/* floor: seam colour underneath, boards on top (gaps read as seam lines) */}
      <Flat p={[0, 0.0005, 2.25]} s={[4.2, 4.5]} c="#6E5546" rot={[-PI / 2, 0, 0]} />
      {boards.map((b, i) => <Flat key={i} p={[b.x, 0.0015, 2.25]} s={[b.w, 4.5]} c={b.col} rot={[-PI / 2, 0, 0]} />)}
      {joints.map(([i, z], k) => <Flat key={"j" + k} p={[boards[i].x, 0.0025, z]} s={[boards[i].w, 0.008]} c="#6E5546" rot={[-PI / 2, 0, 0]} />)}
      {/* walls (explicit variant colours) */}
      <B p={[0, 1.3, -0.05]} s={[4.4, 2.6, 0.1]} c={L.back} raw e={false} />
      <B p={[-2.15, 1.3, 1.15]} s={[0.1, 2.6, 2.3]} c={L.left} raw e={false} />
      <B p={[-2.15, 1.3, 3.9]} s={[0.1, 2.6, 1.2]} c={L.left} raw e={false} />
      <B p={[-2.15, 0.45, 2.8]} s={[0.1, 0.9, 1.0]} c={L.left} raw e={false} />
      <B p={[-2.15, 2.3, 2.8]} s={[0.1, 0.6, 1.0]} c={L.left} raw e={false} />
      <B p={[2.15, 1.3, 1.5]} s={[0.1, 2.6, 3.0]} c={L.right} raw e={false} />
      <B p={[2.15, 1.3, 4.2]} s={[0.1, 2.6, 0.6]} c={L.right} raw e={false} />
      <B p={[2.15, 2.325, 3.45]} s={[0.1, 0.55, 0.9]} c={L.right} raw e={false} />
      <B p={[0, 1.3, 4.55]} s={[4.4, 2.6, 0.1]} c={L.front} raw e={false} />
      <B p={[0, 2.625, 2.25]} s={[4.4, 0.05, 4.6]} c={L.ceil} raw e={false} />
      {/* skirting */}
      <B p={[0, 0.04, 0.01]} s={[4.2, 0.08, 0.02]} c="#D9D2C8" />
      <B p={[-2.09, 0.04, 2.25]} s={[0.02, 0.08, 4.5]} c="#D9D2C8" />
      <B p={[2.09, 0.04, 1.465]} s={[0.02, 0.08, 2.93]} c="#D9D2C8" />
      <B p={[2.09, 0.04, 4.235]} s={[0.02, 0.08, 0.53]} c="#D9D2C8" />
      <B p={[0, 0.04, 4.49]} s={[4.2, 0.08, 0.02]} c="#D9D2C8" />
      <B p={[2.15, 0.006, 3.45]} s={[0.12, 0.012, 0.9]} c="#B48A66" />
      {/* AO at wall/floor junctions */}
      <Shadow p={[0, 0.14, 0.002]} s={[4.2, 0.12]} c="#3A3550" op={0.35} rot={[0, 0, 0]} tex="ao" />
      <Shadow p={[-2.098, 0.14, 2.25]} s={[4.5, 0.12]} c="#3A3550" op={0.35} rot={[0, PI / 2, 0]} tex="ao" />
      <Shadow p={[2.098, 0.14, 1.5]} s={[3.0, 0.12]} c="#3A3550" op={0.35} rot={[0, -PI / 2, 0]} tex="ao" />
      <Shadow p={[0, 0.14, 4.498]} s={[4.2, 0.12]} c="#3A3550" op={0.35} rot={[0, PI, 0]} tex="ao" />
      <Shadow p={[0, 0.003, 0.08]} s={[4.2, 0.12]} c="#3A3550" op={0.35} rot={[-PI / 2, 0, PI]} tex="ao" />
      <Shadow p={[-2.04, 0.003, 2.25]} s={[4.5, 0.12]} c="#3A3550" op={0.35} rot={[-PI / 2, 0, -PI / 2]} tex="ao" />
      <Shadow p={[2.04, 0.003, 1.5]} s={[3.0, 0.12]} c="#3A3550" op={0.35} rot={[-PI / 2, 0, PI / 2]} tex="ao" />
      {/* oval rug */}
      <Flat p={[0.2, 0.004, 2.3]} s={[1.8, 1.2]} c="#F0C9A0" rot={[-PI / 2, 0, 0]} circle />
      <Flat p={[0.2, 0.005, 2.3]} s={[1.66, 1.07]} c="#D98C6A" rot={[-PI / 2, 0, 0]} circle />
      <mesh position={[0.2, 0.006, 2.3]} rotation={[-PI / 2, 0, 0]} scale={[0.9, 0.6, 1]}><ringGeometry args={[0.6, 0.66, 40]} /><Lam c="#F0C9A0" po /></mesh>
      <mesh position={[0.2, 0.006, 2.3]} rotation={[-PI / 2, 0, 0]} scale={[0.9, 0.6, 1]}><ringGeometry args={[0.3, 0.34, 32]} /><Lam c="#C47658" po /></mesh>
      {/* ceiling lamp (flush dome) */}
      <mesh position={[0, 2.6, 2.2]}><sphereGeometry args={[0.2, 24, 8, 0, 2 * PI, PI / 2, PI / 2]} /><Lam c="#E9E4DA" /></mesh>
      <Torus p={[0, 2.598, 2.2]} r={0.2} tube={0.012} c="#C9C2B8" rot={[PI / 2, 0, 0]} />
      {/* front wall dressing: cork board, pennant, cap hook */}
      <group position={[0.9, 1.45, 4.495]} rotation={[0, PI, 0]}>
        <B p={[0, 0, 0]} s={[0.66, 0.46, 0.02]} c="#8A6A4A" />
        <Flat p={[0, 0, 0.011]} s={[0.6, 0.4]} c="#C9A06A" />
        {([["#F4F0E6", -0.17, 0.06, 0.1], ["#F7E27A", 0.02, 0.08, -0.08], ["#A8D0E8", 0.18, -0.05, 0.06], ["#F4A6C0", -0.08, -0.1, -0.12], ["#F4F0E6", 0.15, 0.1, 0.0]] as [string, number, number, number][]).map(([c, x, y, r], i) => (
          <group key={i}><Flat p={[x, y, 0.013 + i * 0.0005]} s={[0.13, 0.15]} c={c} rot={[0, 0, r]} /><Sph p={[x, y + 0.06, 0.02]} r={0.008} c={["#E15B4E", "#5BA6E0", "#F2C84B"][i % 3]} /></group>
        ))}
      </group>
      <group position={[0.1, 1.95, 4.495]} rotation={[0, PI, 0]}>
        <mesh rotation={[0, 0, -0.1]} geometry={pennantGeo()}><Lam c="#E15B4E" po /></mesh>
        <B p={[-0.26, 0.02, 0.005]} s={[0.015, 0.16, 0.01]} c="#F4F0E6" />
      </group>
      <group position={[-0.9, 1.6, 4.48]}>
        <B p={[0, 0, 0]} s={[0.5, 0.06, 0.02]} c="#B48A66" />
        {[-0.15, 0, 0.15].map((x) => <Cyl key={x} p={[x, -0.01, -0.03]} r={0.008} h={0.05} c="#8D8A94" rot={[PI / 2, 0, 0]} />)}
        <Sph p={[-0.15, -0.07, -0.06]} r={0.07} c="#E15B4E" sc={[1, 0.7, 1]} ol={0.004} />
        <B p={[-0.15, -0.1, -0.13]} s={[0.12, 0.012, 0.08]} c="#E15B4E" />
        <Cable pts={[[0.15, -0.02, -0.04], [0.13, -0.2, -0.05], [0.17, -0.35, -0.04]]} r={0.012} c="#7FB7A8" />
      </group>
    </>
  );
};

const WindowWall: React.FC<{ L: LCfg; t: number }> = ({ L, t }) => {
  const books = React.useMemo(() => {
    const r = mulberry(19); const cols = ["#E86A6A", "#5BA6E0", "#F2C14E", "#79B26A", "#B48FCB", "#E58A4A", "#4F6FB0"];
    let z = 3.53; return cols.map((c, i) => { const w = 0.035 + r() * 0.02; const h = 0.24 + r() * 0.09; const o = { z: z + w / 2, w, h, c, lean: i === 6 ? -0.3 : 0 }; z += w + 0.004; return o; });
  }, []);
  const lit = L.sky !== "dawn";
  return (
    <>
      {/* outside: sky + rooftop silhouettes + chimney */}
      <mesh position={[-4.6, 1.6, 2.8]} rotation={[0, PI / 2, 0]}><planeGeometry args={[9, 6]} /><meshBasicMaterial map={skyTex(L.sky)} toneMapped={false} /></mesh>
      {([[1.4, 1.1, 1.3], [2.5, 1.25, 1.0], [3.4, 1.0, 1.2], [4.4, 1.3, 1.1]] as V3[]).map(([z, y, s], i) => (
        <mesh key={i} position={[-3.9 - i * 0.05, y, z]} rotation={[0, PI / 2, 0]} scale={[s, s * 0.9, 1]} geometry={houseGeo()}><meshBasicMaterial color={L.roofs} toneMapped={false} /></mesh>
      ))}
      <B p={[-3.92, 1.55, 2.7]} s={[0.02, 0.32, 0.14]} c={L.roofs} raw e={false} />
      {[2.66, 2.74].map((z) => <Cyl key={z} p={[-3.91, 1.74, z]} r={0.022} h={0.07} c={L.roofs} raw e={false} />)}
      {[[1.3, 0.95], [3.45, 0.8]].map(([z, y], i) => <Glow key={i} p={[-3.89, y, z]} s={[0.14, 0.12]} c={lit ? "#F2C86A" : "#B4A8C8"} rot={[0, PI / 2, 0]} op={lit || i === 0 ? 1 : 0.6} />)}
      <Sph p={[-3.85, 0.95, 3.95]} r={0.35} c={L.roofs} raw />
      {/* window frame, reveal, mullions, glass */}
      <B p={[-2.15, 0.93, 2.8]} s={[0.1, 0.06, 1.0]} c="#D8D0C2" />
      <B p={[-2.15, 1.97, 2.8]} s={[0.1, 0.06, 1.0]} c="#D8D0C2" />
      <B p={[-2.15, 1.45, 2.33]} s={[0.1, 1.1, 0.06]} c="#D8D0C2" />
      <B p={[-2.15, 1.45, 3.27]} s={[0.1, 1.1, 0.06]} c="#D8D0C2" />
      <B p={[-2.08, 2.04, 2.8]} s={[0.03, 0.08, 1.16]} c="#E9E2D6" />
      <B p={[-2.08, 1.45, 2.26]} s={[0.03, 1.22, 0.08]} c="#E9E2D6" />
      <B p={[-2.08, 1.45, 3.34]} s={[0.03, 1.22, 0.08]} c="#E9E2D6" />
      <B p={[-2.13, 1.45, 2.8]} s={[0.04, 1.06, 0.035]} c="#E9E2D6" />
      <B p={[-2.13, 1.45, 2.8]} s={[0.04, 0.035, 0.92]} c="#E9E2D6" />
      <mesh position={[-2.15, 1.45, 2.8]} rotation={[0, PI / 2, 0]}><planeGeometry args={[0.9, 1.0]} /><meshBasicMaterial color="#DDEBF5" transparent opacity={0.08} depthWrite={false} toneMapped={false} /></mesh>
      {/* window sill + spider plant + snow globe */}
      <B p={[-2.03, 0.88, 2.8]} s={[0.17, 0.04, 1.16]} c="#E9E2D6" />
      <group position={[-2.02, 0.9, 2.5]}>
        <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.045, 0], [0.06, 0.09], [0.064, 0.1], [0, 0.1]]} c="#F4F0E6" ol={0.04} />
        <Cyl p={[0, 0.06, 0]} r={0.0565} h={0.018} c="#7FB7A8" e={false} />
        {Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI; return (
          <group key={i} position={[0, 0.1, 0]} rotation={[0, a, 0]}>
            <mesh position={[0.05, 0.06, 0]} rotation={[0, 0, -0.7 - (i % 3) * 0.25]}><boxGeometry args={[0.012, 0.16, 0.003]} /><Lam c={i % 2 ? "#79B26A" : "#A8D08A"} /></mesh>
          </group>
        ); })}
        <Cable pts={[[0.05, 0.12, 0.03], [0.11, 0.1, 0.06], [0.13, 0.0, 0.07], [0.12, -0.12, 0.07]]} r={0.003} c="#79B26A" />
        <Sph p={[0.12, -0.13, 0.07]} r={0.018} c="#A8D08A" sc={[1, 0.6, 1]} />
      </group>
      <group position={[-2.02, 0.9, 3.12]}>
        <Cyl p={[0, 0.015, 0]} r={0.04} r2={0.032} h={0.03} c="#8A5A3C" />
        <B p={[0, 0.045, 0]} s={[0.03, 0.025, 0.03]} c="#E15B4E" />
        <mesh position={[0, 0.066, 0]}><coneGeometry args={[0.026, 0.02, 4]} /><Lam c="#F4F0E6" /></mesh>
        <mesh position={[0, 0.07, 0]}><sphereGeometry args={[0.045, 20, 14]} /><meshBasicMaterial color="#E8F2FA" transparent opacity={0.28} depthWrite={false} toneMapped={false} /></mesh>
        {Array.from({ length: 6 }, (_, i) => <Sph key={i} p={[Math.sin(i * 2.1 + t) * 0.025, 0.05 + ((i * 0.013 + t * 0.02) % 0.06), Math.cos(i * 1.7) * 0.025]} r={0.003} c="#FFFFFF" />)}
      </group>
      {/* curtains + rod + tie-backs */}
      <Cyl p={[-2.04, 2.12, 2.8]} r={0.012} h={1.75} c="#8A6A4A" rot={[PI / 2, 0, 0]} />
      {[1.92, 3.68].map((z) => <Sph key={z} p={[-2.04, 2.12, z]} r={0.026} c="#B48A66" />)}
      {[2.0, 3.6].map((z) => <B key={z} p={[-2.07, 2.12, z]} s={[0.06, 0.02, 0.02]} c="#8A6A4A" />)}
      {[2.12, 3.48].map((z) => (
        <group key={z} position={[-2.05, 0, z]}>
          <B p={[0, 1.73, 0]} s={[0.04, 0.72, 0.32]} c="#C77A6A" />
          <B p={[0, 1.02, 0]} s={[0.04, 0.7, 0.24]} c="#C77A6A" />
          {[-0.09, 0, 0.09].map((dz) => <Cyl key={dz} p={[0.022, 1.4, dz * (z < 3 ? 1 : 1)]} r={0.012} h={1.38} c="#B06858" e={false} />)}
          <B p={[0.005, 1.33, 0]} s={[0.06, 0.05, 0.3]} c="#E8C89A" />
          <B p={[0.005, 0.69, 0]} s={[0.045, 0.035, 0.25]} c="#B06858" />
          {Array.from({ length: 8 }, (_, i) => <Sph key={i} p={[0.02, 2.08, -0.14 + i * 0.04]} r={0.008} c="#8A6A4A" />)}
        </group>
      ))}
      {/* radiator */}
      <group position={[-2.04, 0, 0]}>
        {Array.from({ length: 9 }, (_, i) => <B key={i} p={[0, 0.41, 2.4 + i * 0.1]} s={[0.06, 0.5, 0.05]} c="#E6E1DA" />)}
        <Cyl p={[0, 0.67, 2.8]} r={0.014} h={0.86} c="#E6E1DA" rot={[PI / 2, 0, 0]} />
        <Cyl p={[0, 0.15, 2.8]} r={0.014} h={0.86} c="#E6E1DA" rot={[PI / 2, 0, 0]} />
        <Cyl p={[0.01, 0.1, 2.32]} r={0.012} h={0.12} c="#E6E1DA" />
        <Cyl p={[0.01, 0.17, 2.32]} r={0.022} h={0.04} c="#D9534A" />
        {[2.45, 3.15].map((z) => <B key={z} p={[-0.04, 0.6, z]} s={[0.03, 0.04, 0.03]} c="#8D8A94" />)}
      </group>
      <Shadow p={[-1.98, 0.002, 2.8]} s={[0.25, 1.0]} op={0.35} />
      {/* 2x2 cube bookcase */}
      <group>
        <B p={[-1.925, 0.4, 3.51]} s={[0.35, 0.8, 0.02]} c="#EDE6DA" />
        <B p={[-1.925, 0.4, 4.29]} s={[0.35, 0.8, 0.02]} c="#EDE6DA" />
        <B p={[-1.925, 0.4, 3.9]} s={[0.35, 0.76, 0.02]} c="#EDE6DA" />
        <B p={[-1.925, 0.79, 3.9]} s={[0.35, 0.02, 0.8]} c="#EDE6DA" />
        <B p={[-1.925, 0.41, 3.9]} s={[0.35, 0.02, 0.78]} c="#EDE6DA" />
        <B p={[-1.925, 0.03, 3.9]} s={[0.35, 0.02, 0.78]} c="#EDE6DA" />
        <B p={[-1.925, 0.01, 3.9]} s={[0.33, 0.02, 0.76]} c="#CFC6B8" />
        <B p={[-2.095, 0.4, 3.9]} s={[0.01, 0.8, 0.78]} c="#D9D0C2" e={false} />
        {([["#E6B85C", 0.215, 3.705], ["#7FB7A8", 0.215, 4.095], ["#D77A8A", 0.6, 4.095]] as [string, number, number][]).map(([c, y, z]) => (
          <group key={c}>
            <B p={[-1.9, y, z]} s={[0.3, 0.33, 0.34]} c={c} />
            <Flat p={[-1.7495, y + 0.1, z]} s={[0.1, 0.035]} c="#3A2E2A" rot={[0, PI / 2, 0]} />
            <Flat p={[-1.7495, y - 0.15, z]} s={[0.33, 0.02]} c={tintHex(c, [0.85, 0.85, 0.85])} rot={[0, PI / 2, 0]} />
          </group>
        ))}
        {books.map((b, i) => <B key={i} p={[-1.93, 0.42 + b.h / 2, b.z]} s={[0.22, b.h, b.w]} c={b.c} rot={[b.lean, 0, 0]} />)}
        {books.slice(0, 5).map((b, i) => <Flat key={"bl" + i} p={[-1.8195, 0.42 + b.h * 0.75, b.z]} s={[b.w * 0.6, 0.012]} c="#F4F0E6" rot={[0, PI / 2, 0]} />)}
        {/* globe */}
        <group position={[-1.92, 0.8, 3.72]}>
          <Cyl p={[0, 0.01, 0]} r={0.06} h={0.02} c="#8A5A3C" />
          <Cyl p={[0, 0.06, 0]} r={0.008} h={0.08} c="#8A5A3C" e={false} />
          <group position={[0, 0.2, 0]} rotation={[0.4, 0.6, 0.3]}>
            <Sph p={[0, 0, 0]} r={0.1} c="#5BA6E0" ol={0.005} seg={28} />
            {([[0.4, 0.3], [2.2, -0.2], [3.9, 0.5], [5.2, -0.6]] as [number, number][]).map(([a, e], i) => (
              <Sph key={i} p={[Math.cos(e) * Math.cos(a) * 0.068, Math.sin(e) * 0.068, Math.cos(e) * Math.sin(a) * 0.068]} r={0.04} c="#79B26A" />
            ))}
            <Torus p={[0, 0, 0]} r={0.115} tube={0.005} c="#C9A26B" rot={[0, PI / 2, 0]} arc={PI} />
          </group>
        </group>
        {/* piggy bank */}
        <group position={[-1.92, 0.8, 4.12]} rotation={[0, PI / 2, 0]}>
          <Sph p={[0, 0.07, 0]} r={0.07} c="#F4A6C0" sc={[0.8, 0.75, 1]} ol={0.004} />
          <Cyl p={[0, 0.065, 0.075]} r={0.022} h={0.02} c="#E88AA8" rot={[PI / 2, 0, 0]} />
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.03, 0.125, 0.04]}><coneGeometry args={[0.014, 0.03, 4]} /><Lam c="#E88AA8" /></mesh>)}
          {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz], i) => <Cyl key={i} p={[sx * 0.03, 0.012, sz * 0.035]} r={0.011} h={0.024} c="#E88AA8" e={false} />)}
          <B p={[0, 0.122, -0.01]} s={[0.004, 0.002, 0.03]} c={INK} e={false} />
        </group>
      </group>
    </>
  );
};

const BedArea: React.FC<{ showController?: boolean }> = ({ showController = true }) => {
  const stars = React.useMemo(() => {
    const r = mulberry(11); const out: [number, number, number][] = [];
    while (out.length < 14) { const x = -1.5 + r() * 0.9, z = 0.88 + r() * 1.07; if (Math.hypot(x + 0.85, z - 1.1) < 0.12) continue; out.push([x, z, r() * PI]); }
    return out;
  }, []);
  return (
    <>
      <Shadow p={[-1.05, 0.0025, 1.05]} s={[1.3, 2.3]} op={0.5} />
      {/* frame */}
      {([[-1.52, 2.02, 0.5], [-0.58, 2.02, 0.5], [-1.52, 0.08, 1.06], [-0.58, 0.08, 1.06]] as V3[]).map(([x, z, h], i) => <B key={i} p={[x, h / 2, z]} s={[0.06, h, 0.06]} c="#A0765A" />)}
      {[-1.52, -0.58].map((x) => <Sph key={x} p={[x, 1.1, 0.08]} r={0.045} c="#A0765A" ol={0.004} />)}
      {[-1.52, -0.58].map((x) => <Sph key={"f" + x} p={[x, 0.52, 2.02]} r={0.035} c="#A0765A" ol={0.004} />)}
      <B p={[-1.53, 0.25, 1.05]} s={[0.04, 0.2, 1.9]} c="#A0765A" />
      <B p={[-0.57, 0.25, 1.05]} s={[0.04, 0.2, 1.9]} c="#A0765A" />
      <B p={[-1.05, 0.25, 2.03]} s={[0.88, 0.2, 0.04]} c="#A0765A" />
      <B p={[-1.05, 0.47, 2.03]} s={[0.88, 0.04, 0.04]} c="#A0765A" />
      <B p={[-1.05, 0.37, 0.08]} s={[0.88, 0.42, 0.025]} c="#946A50" />
      <B p={[-1.05, 0.6, 0.08]} s={[0.88, 0.06, 0.045]} c="#A0765A" />
      <B p={[-1.05, 1.0, 0.08]} s={[0.98, 0.08, 0.05]} c="#A0765A" />
      {[-1.3, -1.05, -0.8].map((x) => <B key={x} p={[x, 0.8, 0.08]} s={[0.12, 0.34, 0.025]} c="#B08466" />)}
      {/* mattress + fitted sheet */}
      <RB p={[-1.05, 0.44, 1.05]} s={[0.96, 0.18, 1.96]} r={0.035} c="#E9E4DA" ol={0.004} />
      <B p={[-1.05, 0.375, 1.05]} s={[0.966, 0.025, 1.966]} c="#CFC8BC" e={false} />
      {/* duvet with lumps, drapes, folded band and stars */}
      <RB p={[-1.05, 0.59, 1.3]} s={[0.98, 0.12, 1.4]} r={0.05} c="#5D8FB0" ol={0.005} />
      {([[-1.25, 1.0, 0.24], [-0.85, 1.35, 0.2], [-1.15, 1.7, 0.26], [-0.8, 1.8, 0.18]] as V3[]).map(([x, z, s], i) => <Sph key={i} p={[x, 0.632, z]} r={1} sc={[s, 0.035, s * 1.2]} c="#5D8FB0" />)}
      <B p={[-1.556, 0.49, 1.3]} s={[0.025, 0.24, 1.36]} c="#53809E" />
      <B p={[-0.544, 0.49, 1.3]} s={[0.025, 0.24, 1.36]} c="#53809E" />
      <B p={[-1.05, 0.5, 2.012]} s={[0.98, 0.2, 0.025]} c="#53809E" />
      <RB p={[-1.05, 0.605, 0.71]} s={[1.0, 0.13, 0.24]} r={0.05} c="#F1EDE6" ol={0.004} />
      <B p={[-1.05, 0.671, 0.64]} s={[0.96, 0.003, 0.008]} c="#CFC8BC" e={false} />
      {stars.map(([x, z, a], i) => <Star key={i} p={[x, 0.652, z]} s={0.022} c="#F4E3A1" rot={[-PI / 2, 0, a]} />)}
      {[-1.35, -1.05, -0.75].map((x, i) => <Star key={"b" + i} p={[x, 0.6722, 0.75]} s={0.018} c="#5D8FB0" rot={[-PI / 2, 0, i]} />)}
      {/* pillow with dent + wrinkles */}
      <RB p={[-1.05, 0.62, 0.28]} s={[0.7, 0.12, 0.38]} r={0.055} c="#F1EDE6" rot={[0, 0.04, 0]} ol={0.004} />
      <Flat p={[-1.0, 0.6812, 0.27]} s={[0.36, 0.2]} c="#DCD5CA" rot={[-PI / 2, 0, 0.05]} circle />
      {[[-1.3, 0.2, 0.4], [-0.78, 0.33, -0.5], [-1.22, 0.36, -0.2]].map(([x, z, r], i) => <Flat key={i} p={[x, 0.6814, z]} s={[0.09, 0.006]} c="#CFC7BC" rot={[-PI / 2, 0, r]} />)}
      <DinoPlush p={[-1.45, 0.53, 0.42]} rotY={0.5} />
      {showController && <>
        <GameController p={[-0.85, 0.652, 1.1]} rotY={0.4} />
        <Cable pts={[[-0.85, 0.672, 1.06], [-0.72, 0.662, 1.12], [-0.6, 0.655, 1.18], [-0.53, 0.56, 1.22], [-0.51, 0.3, 1.25], [-0.47, 0.03, 1.33], [-0.32, 0.008, 1.45], [-0.24, 0.008, 1.32], [-0.38, 0.008, 1.24], [-0.4, 0.008, 1.5], [-0.2, 0.008, 1.62]]} r={0.0055} />
      </>}
      {/* under-bed storage box + lego */}
      <B p={[-0.75, 0.065, 1.55]} s={[0.62, 0.12, 0.4]} c="#7FB7A8" />
      <B p={[-0.73, 0.135, 1.55]} s={[0.64, 0.02, 0.42]} c="#6FA696" rot={[0, 0, -0.06]} />
      <Flat p={[-0.439, 0.07, 1.55]} s={[0.12, 0.03]} c="#3E5E58" rot={[0, PI / 2, 0]} />
      {([["#E15B4E", -0.47, 0.15, 1.45, 0.2], ["#F2C84B", -0.46, 0.155, 1.58, -0.3], ["#5BA6E0", -0.48, 0.16, 1.68, 0.5]] as [string, number, number, number, number][]).map(([c, x, y, z, r], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, r, 0.3]}>
          <B p={[0, 0, 0]} s={[0.06, 0.035, 0.03]} c={c} />
          {[-0.015, 0.015].map((dx) => <Cyl key={dx} p={[dx, 0.022, 0]} r={0.008} h={0.01} c={c} e={false} />)}
        </group>
      ))}
      <group position={[-0.3, 0.018, 1.78]} rotation={[0, 0.7, 0]}>
        <B p={[0, 0, 0]} s={[0.06, 0.035, 0.03]} c="#E15B4E" />
        {[-0.015, 0.015].map((dx) => <Cyl key={dx} p={[dx, 0.022, 0]} r={0.008} h={0.01} c="#E15B4E" e={false} />)}
      </group>
    </>
  );
};

const Nightstand: React.FC<{ L: LCfg; t: number; clock: string; ringing: boolean; lampOn: boolean }> = ({ L, t, clock, ringing, lampOn }) => (
  <>
    <Shadow p={[-0.25, 0.0025, 0.25]} s={[0.6, 0.55]} op={0.4} />
    <B p={[-0.25, 0.26, 0.22]} s={[0.45, 0.44, 0.4]} c="#B48A66" />
    <B p={[-0.25, 0.485, 0.22]} s={[0.48, 0.03, 0.42]} c="#B48A66" />
    {[[-0.45, 0.04], [-0.05, 0.04], [-0.45, 0.4], [-0.05, 0.4]].map(([x, z], i) => <B key={i} p={[x, 0.02, z]} s={[0.04, 0.04, 0.04]} c="#8A6448" />)}
    <B p={[-0.25, 0.38, 0.425]} s={[0.41, 0.15, 0.012]} c="#C29A76" />
    <Sph p={[-0.25, 0.38, 0.44]} r={0.018} c="#E2C9A0" ol={0.003} />
    <Flat p={[-0.25, 0.17, 0.4205]} s={[0.41, 0.2]} c="#6E5040" />
    <B p={[-0.3, 0.085, 0.41]} s={[0.24, 0.035, 0.03]} c="#5BA6E0" />
    <B p={[-0.29, 0.12, 0.41]} s={[0.22, 0.03, 0.03]} c="#E86A6A" />
    <B p={[-0.1, 0.15, 0.41]} s={[0.03, 0.2, 0.03]} c="#F2C14E" rot={[0, 0, 0.15]} />
    {/* top props */}
    <group position={[-0.42, 0.5, 0.09]} rotation={[-0.18, 0.35, 0]}>
      <B p={[0, 0.065, 0]} s={[0.1, 0.13, 0.012]} c="#C9A26B" />
      <TexPlane p={[0, 0.065, 0.0065]} s={[0.078, 0.104]} map={photoFish()} />
      <B p={[0, 0.04, -0.03]} s={[0.02, 0.08, 0.006]} c="#A88452" rot={[0.5, 0, 0]} />
    </group>
    <MushroomLamp p={[-0.13, 0.5, 0.14]} on={lampOn} />
    <AlarmClock p={[-0.37, 0.5, 0.29]} rotY={0.3} time={clock} t={t} ringing={ringing} />
    <group position={[-0.1, 0.5, 0.36]}>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.028, 0.025, 0.1, 24, 1, true]} /><meshLambertMaterial color={useC("#CFE3F0")} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} /><Edges color={INK} threshold={30} /></mesh>
      <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.0245, 0.0235, 0.058, 24]} /><meshLambertMaterial color={useC("#A9CDE6")} transparent opacity={0.6} depthWrite={false} /></mesh>
      <Cyl p={[0, 0.003, 0]} r={0.025} h={0.006} c="#CFE3F0" e={false} />
    </group>
    <group position={[-0.24, 0.5, 0.31]} rotation={[0, PI + 0.3, 0]}>
      <RB p={[0, 0.005, 0]} s={[0.065, 0.009, 0.13]} r={0.004} c="#2B2A38" />
      <B p={[0.015, 0.0105, -0.045]} s={[0.018, 0.003, 0.018]} c="#4A4958" e={false} />
      <Flat p={[0, 0.0101, 0.01]} s={[0.04, 0.04]} c="#8FA7C9" rot={[-PI / 2, 0, 0]} />
    </group>
    {/* charging cable: phone -> over the edge -> loop -> wall socket (visual rhyme) */}
    <Cable pts={[[-0.26, 0.507, 0.245], [-0.25, 0.508, 0.16], [-0.18, 0.508, 0.07], [-0.07, 0.506, 0.05], [-0.02, 0.48, 0.055], [0.0, 0.34, 0.07], [0.0, 0.2, 0.08], [0.04, 0.16, 0.07], [0.055, 0.22, 0.045], [0.017, 0.28, 0.03], [0.015, 0.3, 0.025]]} r={0.004} c="#F2F0EC" />
    {/* socket + plug + moon night-light */}
    <B p={[0.05, 0.3, 0.005]} s={[0.17, 0.085, 0.01]} c="#E8E4DC" />
    <B p={[0.015, 0.3, 0.022]} s={[0.03, 0.04, 0.025]} c="#F2F0EC" />
    <B p={[0.087, 0.3, 0.022]} s={[0.05, 0.06, 0.025]} c="#F2F0EC" />
    <mesh position={[0.084, 0.3, 0.0352]} scale={[0.022, 0.022, 1]} geometry={moonGeo()}>
      {L.nl > 0 ? <meshBasicMaterial color={tintHex("#F6E7A6", [0.75 + 0.25 * L.nl, 0.75 + 0.25 * L.nl, 0.75 + 0.25 * L.nl])} toneMapped={false} /> : <Lam c="#D8CFA0" />}
    </mesh>
    <Halo p={[0.087, 0.3, 0.04]} size={0.34} c="#F6E7A6" op={L.nl * (0.9 + 0.1 * Math.sin(t * 1.5))} />
    {L.nl > 0.4 && <LightDecal p={[0.09, 0.004, 0.25]} size={[0.7, 0.5]} color={[246, 231, 166]} strength={L.nl * 0.3} kind="patch" rot={[-PI / 2, 0, 0]} />}
    {L.nl > 0.4 && <LightDecal p={[0.09, 0.42, 0.003]} size={[0.6, 0.6]} color={[246, 231, 166]} strength={L.nl * 0.22} kind="patch" />}
    {/* trash bin with paper balls */}
    <Shadow p={[0.33, 0.003, 0.24]} s={[0.36, 0.36]} op={0.35} />
    <Lathe p={[0.33, 0, 0.24]} pts={[[0, 0.002], [0.11, 0.002], [0.13, 0.3]]} c="#8D8A94" open />
    <Torus p={[0.33, 0.3, 0.24]} r={0.13} tube={0.008} c="#7A7782" rot={[PI / 2, 0, 0]} />
    {([[0.3, 0.29, 0.22], [0.36, 0.3, 0.26], [0.33, 0.33, 0.21], [0.29, 0.31, 0.29], [0.52, 0.035, 0.46]] as V3[]).map((q, i) => (
      <mesh key={i} position={q} rotation={[i, i * 2, 0]}><icosahedronGeometry args={[0.035, 0]} /><Lam c="#F4F0E6" flat /><Edges color={INK} threshold={10} /></mesh>
    ))}
  </>
);

const DeskArea: React.FC<{ L: LCfg; t: number; deskLamp: boolean; headphonesOnStand: boolean }> = ({ L, t, deskLamp, headphonesOnStand }) => {
  const fl = 0.9 + 0.1 * hash1(Math.floor(t * 10)) - (hash1(Math.floor(t * 30)) > 0.96 ? 0.15 : 0);
  const rgb = rgbStrip(); rgb.offset.x = (t * 0.15) % 1;
  const cables = React.useMemo(() => {
    const r = mulberry(23);
    return Array.from({ length: 5 }, (_, i) => {
      const sx = 0.85 + i * 0.12, ex = 0.94 + i * 0.05;
      return [[sx, 0.71, 0.03], [sx + (r() - 0.5) * 0.2, 0.45 + r() * 0.15, 0.06 + r() * 0.08], [ex + (r() - 0.5) * 0.25, 0.08 + r() * 0.1, 0.18 + r() * 0.12], [ex + (r() - 0.5) * 0.1, 0.02, 0.2 + r() * 0.06], [ex, 0.035, 0.12]] as V3[];
    });
  }, []);
  const keys = React.useMemo(() => { const out: [number, number, number][] = []; for (let row = 0; row < 4; row++) for (let k = 0; k < 12; k++) out.push([-0.187 + k * 0.034, -0.045 + row * 0.03, 0.026]); return out; }, []);
  return (
    <>
      <Shadow p={[1.25, 0.0025, 0.32]} s={[1.6, 0.9]} op={0.45} />
      {/* desk */}
      <B p={[1.25, 0.7325, 0.3]} s={[1.3, 0.035, 0.6]} c="#C8B49A" />
      <B p={[0.63, 0.3575, 0.3]} s={[0.03, 0.715, 0.56]} c="#BCA88E" />
      <B p={[1.67, 0.3575, 0.3]} s={[0.42, 0.715, 0.56]} c="#C8B49A" />
      {[0.13, 0.36, 0.59].map((y) => (
        <group key={y}>
          <B p={[1.67, y, 0.585]} s={[0.38, 0.2, 0.015]} c="#D2C0A6" />
          <B p={[1.67, y + 0.04, 0.6]} s={[0.12, 0.012, 0.02]} c="#8D8A94" />
        </group>
      ))}
      <B p={[1.04, 0.53, 0.04]} s={[0.8, 0.35, 0.02]} c="#BCA88E" />
      <Flat p={[1.459, 0.45, 0.25]} s={[0.12, 0.12]} c="#F2C84B" rot={[0, -PI / 2, 0]} circle />
      <Star p={[1.4585, 0.45, 0.25]} s={0.04} c="#E15B4E" rot={[0, -PI / 2, 0]} />
      {/* monitor */}
      <B p={[1.12, 0.756, 0.16]} s={[0.22, 0.012, 0.14]} c="#23222E" />
      <B p={[1.12, 0.85, 0.11]} s={[0.04, 0.2, 0.03]} c="#23222E" />
      <B p={[1.12, 1.07, 0.09]} s={[0.3, 0.2, 0.04]} c="#23222E" />
      <B p={[1.12, 1.07, 0.12]} s={[0.62, 0.36, 0.025]} c="#23222E" />
      {L.monitor ? (
        <group position={[1.12, 1.075, 0.1335]}>
          <mesh><planeGeometry args={[0.58, 0.31]} /><meshBasicMaterial map={gameScreen()} color={new THREE.Color(fl, fl, fl)} toneMapped={false} /></mesh>
          <mesh position={[-0.12 + Math.sin(t * 2) * 0.06, -0.08, 0.002]} rotation={[0, 0, Math.PI / 2]}><circleGeometry args={[0.02, 3]} /><meshBasicMaterial color="#F4F0E6" toneMapped={false} /></mesh>
          {[0, 1, 2].map((k) => <Glow key={k} p={[(((k * 0.17 + t * 0.08) % 0.5) - 0.25), 0.07 + (k % 2) * 0.02, 0.002]} s={[0.03, 0.022]} c="#E05AD0" />)}
          <Glow p={[-0.12 + Math.sin(t * 2) * 0.06, -0.05 + ((t * 0.6) % 1) * 0.15, 0.002]} s={[0.006, 0.018]} c="#F2C84B" />
          <Halo p={[0, 0, 0.01]} size={1.0} c="#8FC8FF" op={0.35 * fl} />
        </group>
      ) : (
        <group position={[1.12, 1.075, 0.1335]}>
          <Flat p={[0, 0, 0]} s={[0.58, 0.31]} c="#3A4E7A" />
          <Flat p={[0.08, 0.02, 0.0005]} s={[0.08, 0.36]} c="#FFFFFF" rot={[0, 0, 0.5]} op={0.08} />
        </group>
      )}
      <GlowSph p={[1.4, 0.9, 0.134]} r={0.004} c={L.monitor ? "#5FE3F0" : "#F2A03A"} />
      <group position={[0.86, 1.2, 0.1345]} rotation={[0, 0, 0.12]}>
        <Flat p={[0, 0, 0]} s={[0.065, 0.065]} c="#F7E27A" />
        {[0.012, -0.004, -0.018].map((y) => <Flat key={y} p={[0, y, 0.0005]} s={[0.045, 0.003]} c="#5A4E6A" />)}
      </group>
      <group position={[1.39, 0.94, 0.1345]} rotation={[0, 0, -0.1]}>
        <Flat p={[0, 0, 0]} s={[0.06, 0.06]} c="#F4A6C0" />
        {[0.01, -0.006].map((y) => <Flat key={y} p={[0, y, 0.0005]} s={[0.04, 0.003]} c="#5A4E6A" />)}
      </group>
      {/* keyboard + RGB */}
      <group position={[1.1, 0.75, 0.42]}>
        <RB p={[0, 0.01, 0]} s={[0.44, 0.02, 0.14]} r={0.008} c="#2B2A38" ol={0.003} />
        {L.kb > 0 && <mesh position={[0, 0.0205, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[0.42, 0.12]} /><meshBasicMaterial map={rgb} toneMapped={false} transparent opacity={L.kb} /></mesh>}
        {L.kb > 0 && <mesh position={[0, 0.008, 0.0705]}><planeGeometry args={[0.43, 0.006]} /><meshBasicMaterial map={rgb} toneMapped={false} transparent opacity={L.kb} /></mesh>}
        {keys.map((k, i) => <mesh key={i} position={[k[0], k[2], k[1]]}><boxGeometry args={[0.028, 0.008, 0.024]} /><Lam c="#3A394A" /></mesh>)}
        <mesh position={[0, 0.026, 0.06]}><boxGeometry args={[0.18, 0.008, 0.022]} /><Lam c="#3A394A" /></mesh>
      </group>
      {/* mouse + pad */}
      <Flat p={[1.5, 0.7505, 0.42]} s={[0.24, 0.2]} c="#463C6E" rot={[-PI / 2, 0, 0]} />
      <Sph p={[1.52, 0.751, 0.43]} r={1} sc={[0.032, 0.022, 0.05]} c="#2B2A38" ol={0.08} />
      {L.kb > 0 && <Glow p={[1.52, 0.7525, 0.475]} s={[0.04, 0.004]} c="#E05AD0" rot={[-PI / 2, 0, 0]} op={L.kb} />}
      <Cable pts={[[1.52, 0.765, 0.385], [1.5, 0.76, 0.3], [1.42, 0.755, 0.2], [1.35, 0.755, 0.08], [1.3, 0.74, 0.02]]} r={0.003} />
      {/* headphone stand */}
      <group position={[0.71, 0.75, 0.25]}>
        <Cyl p={[0, 0.006, 0]} r={0.06} h={0.012} c="#2B2A38" />
        <Cyl p={[0, 0.15, 0]} r={0.008} h={0.28} c="#2B2A38" />
        <B p={[0, 0.295, 0]} s={[0.1, 0.015, 0.03]} c="#2B2A38" />
        {headphonesOnStand && <Headphones p={[0, 0.305, 0]} rotY={PI / 2} s={0.9} />}
      </group>
      {/* energy drinks */}
      <EnergyCan p={[0.73, 0.75, 0.47]} c="#6FBF78" />
      <EnergyCan p={[1.58, 0.75, 0.13]} c="#D9739E" />
      <EnergyCan p={[0.8, 0.782, 0.54]} c="#6AAED6" lying />
      <EnergyCan p={[1.0, 0.032, 1.4]} c="#6FBF78" crushed rot={[0.2, 0.8, PI / 2]} />
      <EnergyCan p={[-0.36, 0.032, 0.98]} c="#D9739E" crushed rot={[0.1, -0.6, PI / 2]} />
      {/* desk lamp (anglepoise) */}
      <group>
        <Cyl p={[1.78, 0.76, 0.12]} r={0.06} h={0.02} c="#E2B04A" />
        <Rod a={[1.78, 0.77, 0.12]} b={[1.74, 1.08, 0.2]} r={0.01} c="#E2B04A" e />
        <Sph p={[1.74, 1.08, 0.2]} r={0.018} c="#C8963A" />
        <Rod a={[1.74, 1.08, 0.2]} b={[1.63, 1.12, 0.32]} r={0.009} c="#E2B04A" e />
        <group position={[1.62, 1.1, 0.34]} rotation={[0.9, 0, 0.5]}>
          <Cyl p={[0, 0, 0]} r={0.06} r2={0.025} h={0.09} c="#E2B04A" open />
          <mesh position={[0, -0.04, 0]}><sphereGeometry args={[0.022, 12, 8]} />{deskLamp ? <meshBasicMaterial color="#FFF0C8" toneMapped={false} /> : <Lam c="#E8E0C8" />}</mesh>
        </group>
      </group>
      {deskLamp && <LightDecal p={[1.52, 0.7525, 0.4]} size={[0.65, 0.5]} color={[255, 214, 150]} strength={0.32} kind="patch" rot={[-PI / 2, 0, 0]} />}
      {deskLamp && <LightDecal p={[1.6, 1.05, 0.003]} size={[0.8, 0.7]} color={[255, 214, 150]} strength={0.18} kind="cone" />}
      {/* pen cup + pencils, ruler, comics, crisp packet */}
      <group position={[1.5, 0.75, 0.1]}>
        <Cyl p={[0, 0.05, 0]} r={0.035} h={0.1} c="#5BA6E0" open />
        <Cyl p={[0, 0.002, 0]} r={0.034} h={0.004} c="#5BA6E0" e={false} />
        {["#F2C84B", "#E15B4E", "#79B26A", "#5BA6E0", "#F4A6C0"].map((c, i) => { const a = i * 1.3; const tilt = 0.12 + (i % 2) * 0.1; return (
          <group key={i} position={[Math.cos(a) * 0.012, 0.09, Math.sin(a) * 0.012]} rotation={[Math.sin(a) * tilt, 0, -Math.cos(a) * tilt]}>
            <Cyl p={[0, 0, 0]} r={0.005} h={0.16} c={c} seg={6} e={false} />
            <mesh position={[0, 0.087, 0]}><coneGeometry args={[0.005, 0.014, 6]} /><Lam c="#E8D2B0" /></mesh>
          </group>
        ); })}
      </group>
      <B p={[1.3, 0.7515, 0.56]} s={[0.3, 0.003, 0.03]} c="#E8D9A0" rot={[0, 0.15, 0]} />
      {Array.from({ length: 8 }, (_, i) => <Flat key={i} p={[1.17 + i * 0.035, 0.7535, 0.56 - (1.17 + i * 0.035 - 1.3) * 0.15]} s={[0.002, i % 2 ? 0.008 : 0.014]} c={INK} rot={[-PI / 2, 0, 0.15]} />)}
      {([["#E86A6A", 0.0], ["#F2C14E", 0.15], ["#5BA6E0", -0.1]] as [string, number][]).map(([c, r], i) => (
        <group key={c} position={[0.76, 0.756 + i * 0.012, 0.08]} rotation={[0, r, 0]}>
          <B p={[0, 0, 0]} s={[0.17, 0.011, 0.12]} c="#F4F0E6" />
          <B p={[-0.083, 0, 0]} s={[0.008, 0.012, 0.12]} c={c} e={false} />
        </group>
      ))}
      <mesh position={[0.71, 0.77, 0.37]} scale={[1.3, 0.45, 1]} rotation={[0, 0.5, 0]}><icosahedronGeometry args={[0.05, 0]} /><Lam c="#F2A03A" flat /><Edges color={INK} threshold={8} /></mesh>
      {([[0.79, 0.754, 0.33], [0.82, 0.754, 0.38], [0.66, 0.754, 0.44]] as V3[]).map((q, i) => <Sph key={i} p={q} r={0.012} sc={[1, 0.3, 0.8]} c="#F2D27A" />)}
      {/* wall shelf above the desk */}
      <B p={[1.25, 1.6, 0.09]} s={[1.1, 0.03, 0.18]} c="#B48A66" />
      {[0.8, 1.7].map((x) => <B key={x} p={[x, 1.54, 0.06]} s={[0.02, 0.09, 0.12]} c="#8A6448" />)}
      <group position={[0.76, 1.615, 0.1]}>
        <B p={[0, 0.03, 0]} s={[0.04, 0.06, 0.03]} c="#8D8A94" />
        <B p={[0, 0.077, 0]} s={[0.036, 0.032, 0.03]} c="#5BA6E0" />
        <Glow p={[0, 0.08, 0.0155]} s={[0.022, 0.006]} c="#F2C84B" />
        <Cyl p={[0, 0.1, 0]} r={0.002} h={0.02} c={INK} e={false} />
      </group>
      <group position={[0.87, 1.615, 0.1]}>
        <mesh position={[0, 0.04, 0]}><capsuleGeometry args={[0.018, 0.03, 4, 10]} /><Lam c="#E58A4A" /></mesh>
        <Sph p={[0, 0.09, 0]} r={0.02} c="#ECEAF2" ol={0.002} />
        <B p={[0.026, 0.06, 0]} s={[0.004, 0.06, 0.004]} c="#D9D2C8" e={false} />
      </group>
      <group position={[0.97, 1.615, 0.1]}>
        <mesh position={[0, 0.03, 0]}><coneGeometry args={[0.022, 0.06, 10]} /><Lam c="#79B26A" /></mesh>
        <Sph p={[0, 0.075, 0]} r={0.02} c="#79B26A" ol={0.002} />
        <Cyl p={[0, 0.1, 0]} r={0.002} h={0.025} c="#4E8E4A" e={false} />
        <Sph p={[0, 0.115, 0]} r={0.006} c="#F2C84B" />
      </group>
      <group position={[1.11, 1.615, 0.1]}>
        <B p={[0, 0.012, 0]} s={[0.05, 0.024, 0.05]} c="#3A3550" />
        <Cyl p={[0, 0.034, 0]} r={0.006} h={0.022} c="#E8C04A" e={false} />
        <Lathe p={[0, 0.045, 0]} pts={[[0, 0], [0.008, 0], [0.026, 0.03], [0.03, 0.06], [0, 0.06]]} c="#E8C04A" ol={0.06} />
        {[-1, 1].map((sd) => <Torus key={sd} p={[sd * 0.031, 0.085, 0]} r={0.012} tube={0.003} c="#E8C04A" rot={[0, 0, sd * PI / 2]} arc={PI} />)}
      </group>
      <group position={[1.3, 1.615, 0.1]}>
        <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.04, 0.04, 0.1, 20, 1, true]} /><meshLambertMaterial color={useC("#CFE3F0")} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /><Edges color={INK} threshold={30} /></mesh>
        <Cyl p={[0, 0.105, 0]} r={0.042} h={0.012} c="#B48A66" />
        {Array.from({ length: 12 }, (_, i) => <Sph key={i} p={[Math.cos(i * 2.4) * 0.022, 0.012 + Math.floor(i / 4) * 0.018, Math.sin(i * 2.4) * 0.022]} r={0.011} c={["#E15B4E", "#5BA6E0", "#F2C84B", "#79B26A", "#B48FCB"][i % 5]} />)}
      </group>
      <group position={[1.5, 1.615, 0.1]}>
        <Lathe p={[0, 0, 0]} pts={[[0, 0], [0.028, 0], [0.036, 0.05], [0.04, 0.055], [0.04, 0.062], [0, 0.062]]} c="#C8704A" ol={0.05} />
        <mesh position={[0, 0.1, 0]}><capsuleGeometry args={[0.022, 0.05, 4, 10]} /><Lam c="#5E9E5A" /></mesh>
        <mesh position={[0.03, 0.105, 0]} rotation={[0, 0, -0.6]}><capsuleGeometry args={[0.01, 0.025, 4, 8]} /><Lam c="#5E9E5A" /></mesh>
        <mesh position={[-0.028, 0.115, 0]} rotation={[0, 0, 0.6]}><capsuleGeometry args={[0.009, 0.02, 4, 8]} /><Lam c="#5E9E5A" /></mesh>
        <Sph p={[0, 0.15, 0]} r={0.01} c="#F4A6C0" />
      </group>
      {([["#E86A6A", 1.63, 0.0], ["#4F6FB0", 1.665, 0.0], ["#F2C14E", 1.71, -0.25]] as [string, number, number][]).map(([c, x, r]) => <B key={c} p={[x, 1.615 + 0.075, 0.1]} s={[0.03, 0.15, 0.12]} c={c} rot={[0, 0, r]} />)}
      {/* poster 3: controller graphic */}
      <TexPlane p={[1.25, 2.02, 0.004]} s={[0.56, 0.38]} map={posterPad()} e />
      {[-1, 1].map((sx) => <Sph key={sx} p={[1.25 + sx * 0.25, 2.18, 0.01]} r={0.009} c="#5BA6E0" />)}
      {/* gaming chair */}
      <Shadow p={[1.25, 0.003, 1.0]} s={[0.8, 0.8]} op={0.45} />
      <GamingChair p={[1.25, 0, 1.0]} rotY={-0.15} />
      {/* under the desk: console, power strip, cable tangle, basketball, wall socket */}
      <group position={[0.8, 0, 0.26]}>
        <B p={[0, 0.16, 0]} s={[0.08, 0.32, 0.26]} c="#EDEDF2" />
        <B p={[0, 0.16, 0]} s={[0.084, 0.3, 0.02]} c="#2B2A38" e={false} />
        <Glow p={[0.0425, 0.24, 0.0]} s={[0.006, 0.09]} c="#5BB8E8" rot={[0, PI / 2, 0]} op={0.7 + 0.3 * Math.sin(t * 2)} />
        <Halo p={[0.05, 0.24, 0]} size={0.18} c="#5BB8E8" op={0.35} rot={[0, PI / 2, 0]} />
      </group>
      <group position={[1.05, 0.015, 0.13]}>
        <B p={[0, 0, 0]} s={[0.3, 0.03, 0.06]} c="#EDEDF2" />
        <Glow p={[-0.12, 0.0155, 0]} s={[0.025, 0.018]} c="#F0525A" rot={[-PI / 2, 0, 0]} />
        <Halo p={[-0.12, 0.02, 0]} size={0.09} c="#F0525A" op={0.5} rot={[-PI / 2, 0, 0]} />
        {[-0.06, 0.0, 0.06, 0.11].map((x) => <B key={x} p={[x, 0.025, 0]} s={[0.035, 0.025, 0.035]} c="#2B2A38" e={false} />)}
      </group>
      {cables.map((pts, i) => <Cable key={i} pts={pts} r={0.006} />)}
      <Cable pts={[[1.2, 0.02, 0.13], [1.28, 0.02, 0.08], [1.3, 0.15, 0.03], [1.3, 0.28, 0.02]]} r={0.006} />
      <B p={[1.32, 0.3, 0.005]} s={[0.16, 0.085, 0.01]} c="#E8E4DC" />
      <Sph p={[1.02, 0.12, 0.46]} r={0.12} c="#E07A3A" ol={0.005} seg={28} />
      <Torus p={[1.02, 0.12, 0.46]} r={0.121} tube={0.003} c={INK2} rot={[0, 0.4, 0]} />
      <Torus p={[1.02, 0.12, 0.46]} r={0.121} tube={0.003} c={INK2} rot={[PI / 2, 0, 0]} />
      {L.under > 0 && <>
        <Glow p={[1.04, 0.713, 0.592]} s={[0.8, 0.012]} c="#E05AD0" op={L.under} />
        <Halo p={[1.04, 0.69, 0.6]} size={0.5} c="#E05AD0" op={0.35 * L.under} />
        <LightDecal p={[1.05, 0.004, 0.6]} size={[1.3, 0.9]} color={[224, 90, 208]} strength={0.3 * L.under} kind="patch" rot={[-PI / 2, 0, 0]} />
      </>}
      {L.monitor && <>
        <LightDecal p={[1.12, 1.07, 0.003]} size={[1.2, 0.8]} color={[127, 184, 255]} strength={0.6 * fl} kind="patch" />
        <LightDecal p={[1.12, 0.7525, 0.4]} size={[1.0, 0.6]} color={[127, 184, 255]} strength={0.4 * fl} kind="patch" rot={[-PI / 2, 0, 0]} />
        <LightDecal p={[1.15, 0.006, 1.1]} size={[1.4, 1.0]} color={[127, 184, 255]} strength={0.14 * fl} kind="patch" rot={[-PI / 2, 0, 0]} />
        <LightDecal p={[1.25, 1.7, 0.004]} size={[1.4, 0.8]} color={[127, 184, 255]} strength={0.15 * fl} kind="patch" />
      </>}
    </>
  );
};

const RightWall: React.FC<{ L: LCfg; t: number; doorAngle: number }> = ({ L, t, doorAngle }) => {
  const ang = (doorAngle * PI) / 180;
  const swing = Math.sin(t * 1.7) * 0.12;
  return (
    <>
      {/* wardrobe */}
      <Shadow p={[1.8, 0.003, 1.7]} s={[0.75, 1.2]} op={0.45} />
      <B p={[1.825, 0.975, 1.7]} s={[0.55, 1.85, 1.0]} c="#B8A38C" />
      <B p={[1.83, 0.025, 1.7]} s={[0.53, 0.05, 0.98]} c="#9E8A74" />
      <B p={[1.81, 1.925, 1.7]} s={[0.6, 0.05, 1.06]} c="#A8937C" />
      {[1.45, 1.95].map((z) => (
        <group key={z}>
          <B p={[1.545, 0.99, z]} s={[0.012, 1.76, 0.485]} c="#BEA992" />
          <B p={[1.537, 1.42, z]} s={[0.006, 0.6, 0.36]} c="#C8B49E" />
          <B p={[1.537, 0.55, z]} s={[0.006, 0.6, 0.36]} c="#C8B49E" />
        </group>
      ))}
      {[1.665, 1.735].map((z) => <Sph key={z} p={[1.53, 1.0, z]} r={0.02} c="#E2C9A0" ol={0.003} />)}
      <Cable pts={[[1.545, 1.06, 1.7], [1.52, 0.98, 1.69], [1.5, 0.85, 1.675], [1.5, 0.7, 1.665], [1.51, 0.6, 1.67]]} r={0.035} c="#3E9A92" />
      <Cyl p={[1.51, 0.58, 1.67]} r={0.037} h={0.05} c="#2E7A72" />
      <B p={[1.85, 2.06, 1.45]} s={[0.4, 0.22, 0.35]} c="#D8B48A" />
      <B p={[1.85, 2.06, 1.45]} s={[0.405, 0.03, 0.355]} c="#C49E74" e={false} />
      <B p={[1.85, 2.24, 1.42]} s={[0.3, 0.14, 0.28]} c="#7FB7A8" />
      <Cyl p={[1.8, 1.99, 1.98]} r={0.035} h={0.5} c="#E6E1DA" rot={[PI / 2, 0, 0]} />
      {/* skateboard leaning on the wardrobe */}
      <group position={[1.415, 0.39, 1.36]} rotation={[0, 0, -0.3]}>
        <B p={[0, 0, 0]} s={[0.012, 0.78, 0.2]} c="#E07A3A" />
        <Flat p={[-0.0065, 0, 0]} s={[0.2, 0.5]} c="#F2C84B" rot={[0, -PI / 2, 0]} />
        <Flat p={[-0.0066, 0.05, 0]} s={[0.09, 0.09]} c="#E15B4E" rot={[0, -PI / 2, 0]} circle />
        <Flat p={[0.0065, 0, 0]} s={[0.19, 0.76]} c="#2B2A38" rot={[0, PI / 2, 0]} />
        {[-0.27, 0.27].map((y) => (
          <group key={y}>
            <B p={[-0.02, y, 0]} s={[0.025, 0.04, 0.13]} c="#B8B8C4" />
            {[-0.075, 0.075].map((z) => <Cyl key={z} p={[-0.04, y, z]} r={0.027} h={0.03} c="#F4F0E6" rot={[PI / 2, 0, 0]} />)}
          </group>
        ))}
      </group>
      {/* laundry pile */}
      <Shadow p={[1.42, 0.003, 2.9]} s={[0.75, 0.6]} op={0.4} />
      <Sph p={[1.35, 0.055, 2.85]} r={1} sc={[0.26, 0.075, 0.21]} c="#3E9A92" ol={0.04} />
      <Sph p={[1.3, 0.11, 2.78]} r={0.06} c="#3E9A92" sc={[1.2, 0.7, 1]} />
      <Cable pts={[[1.2, 0.06, 2.9], [1.1, 0.03, 2.98], [1.02, 0.02, 3.08]]} r={0.03} c="#3E9A92" />
      <Sph p={[1.52, 0.09, 3.0]} r={1} sc={[0.24, 0.06, 0.14]} rot={[0, 0.6, 0]} c="#4A5A9A" ol={0.04} />
      <Cable pts={[[1.6, 0.06, 2.92], [1.68, 0.03, 2.8], [1.7, 0.02, 2.68]]} r={0.04} c="#4A5A9A" />
      <Sph p={[1.3, 0.13, 3.0]} r={1} sc={[0.19, 0.05, 0.15]} c="#F2D7A0" ol={0.04} />
      <Flat p={[1.3, 0.181, 3.0]} s={[0.3, 0.03]} c="#E8A85C" rot={[-PI / 2, 0, 0.3]} />
      <Sph p={[1.44, 0.16, 2.9]} r={1} sc={[0.14, 0.04, 0.11]} c="#ECE8E0" ol={0.05} />
      <Sph p={[1.22, 0.05, 2.72]} r={1} sc={[0.16, 0.045, 0.1]} c="#8FA7C9" ol={0.05} />
      {([[1.6, 0.02, 2.75, 0.4], [1.42, 0.2, 2.95, -0.8]] as [number, number, number, number][]).map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, r, PI / 2]}>
          <mesh><capsuleGeometry args={[0.02, 0.08, 4, 8]} /><Lam c="#F4F0E6" /></mesh>
          {[-0.03, 0, 0.03].map((dy) => <Torus key={dy} p={[0, dy, 0]} r={0.0205} tube={0.004} c="#E15B4E" rot={[PI / 2, 0, 0]} />)}
        </group>
      ))}
      {/* wicker laundry basket (between wardrobe and door, clear of the door swing) */}
      <group position={[1.8, 0, 2.6]}>
        <Shadow p={[0, 0.003, 0]} s={[0.5, 0.5]} op={0.4} />
        <Lathe p={[0, 0, 0]} pts={[[0, 0.002], [0.16, 0.002], [0.17, 0.02], [0.19, 0.4]]} c="#C9A36B" open />
        {[0.08, 0.16, 0.24, 0.32].map((y) => <Torus key={y} p={[0, y, 0]} r={0.165 + y * 0.06} tube={0.006} c="#A88452" rot={[PI / 2, 0, 0]} />)}
        <Torus p={[0, 0.4, 0]} r={0.19} tube={0.015} c="#B08A52" rot={[PI / 2, 0, 0]} />
        {[-1, 1].map((sd) => <Torus key={sd} p={[sd * 0.19, 0.36, 0]} r={0.03} tube={0.006} c="#B08A52" rot={[0, PI / 2, 0]} arc={PI} />)}
        <Sph p={[0, 0.41, 0]} r={1} sc={[0.17, 0.07, 0.17]} c="#F2D7A0" ol={0.03} />
        <Sph p={[0.05, 0.46, -0.04]} r={1} sc={[0.1, 0.05, 0.09]} c="#E86A6A" ol={0.04} />
        <Sph p={[-0.06, 0.45, 0.05]} r={1} sc={[0.08, 0.04, 0.07]} c="#ECE8E0" ol={0.04} />
        <Cable pts={[[-0.1, 0.43, 0.1], [-0.17, 0.42, 0.17], [-0.21, 0.3, 0.19], [-0.22, 0.2, 0.2]]} r={0.022} c="#8FA7C9" />
      </group>
      {/* calendar, light switch */}
      <TexPlane p={[2.098, 1.55, 2.55]} s={[0.3, 0.42]} map={calendarTex()} rot={[0, -PI / 2, 0]} e />
      <Sph p={[2.095, 1.78, 2.55]} r={0.006} c="#8D8A94" />
      <B p={[2.095, 1.1, 2.82]} s={[0.01, 0.11, 0.075]} c="#E8E4DC" />
      <B p={[2.087, 1.1, 2.82]} s={[0.008, 0.04, 0.025]} c="#F4F0E6" rot={[0, 0, 0.15]} />
      {/* door casing (with height-chart marks), jamb linings */}
      <B p={[2.09, 1.06, 2.965]} s={[0.02, 2.12, 0.07]} c="#E9E2D6" />
      <B p={[2.09, 1.06, 3.935]} s={[0.02, 2.12, 0.07]} c="#E9E2D6" />
      <B p={[2.09, 2.085, 3.45]} s={[0.02, 0.07, 1.04]} c="#E9E2D6" />
      <B p={[2.15, 1.025, 3.01]} s={[0.1, 2.05, 0.02]} c="#DCD3C4" e={false} />
      <B p={[2.15, 1.025, 3.89]} s={[0.1, 2.05, 0.02]} c="#DCD3C4" e={false} />
      <B p={[2.15, 2.04, 3.45]} s={[0.1, 0.02, 0.9]} c="#DCD3C4" e={false} />
      {[0.86, 0.95, 1.02, 1.1, 1.16, 1.23].map((y, i) => <B key={y} p={[2.0795, y, 2.965 - (i % 2) * 0.006]} s={[0.002, 0.003, 0.04]} c="#5A4E6A" e={false} />)}
      {[0.95, 1.1, 1.23].map((y) => <Flat key={"d" + y} p={[2.0794, y + 0.012, 2.95]} s={[0.012, 0.008]} c="#5A4E6A" rot={[0, -PI / 2, 0]} />)}
      {/* door leaf, hinged at z 3.88, swings into the room */}
      <group position={[2.08, 0, 3.88]} rotation={[0, ang, 0]}>
        <B p={[0, 1.01, -0.44]} s={[0.04, 2.02, 0.86]} c="#D8CBB8" />
        {[-1, 1].flatMap((sd) => [1.5, 0.6].map((y) => <B key={sd + "_" + y} p={[sd * 0.022, y, -0.44]} s={[0.006, 0.7, 0.6]} c="#CDBFAA" />))}
        {[-1, 1].map((sd) => (
          <group key={"h" + sd}>
            <Cyl p={[sd * 0.03, 1.0, -0.78]} r={0.03} h={0.02} c="#E2C9A0" rot={[0, 0, PI / 2]} />
            <Sph p={[sd * 0.06, 1.0, -0.78]} r={0.03} c="#E2C9A0" ol={0.003} />
          </group>
        ))}
        {[0.3, 1.7].map((y) => <B key={y} p={[0, y, -0.003]} s={[0.046, 0.1, 0.02]} c="#8D8A94" />)}
        {/* keep-out sign (shape only) */}
        <group position={[-0.0262, 1.6, -0.62]} rotation={[0, -PI / 2, 0]}>
          <Flat p={[0, 0, 0]} s={[0.22, 0.22]} c="#F4F0E6" circle />
          <mesh position={[0, 0, 0.001]}><ringGeometry args={[0.085, 0.105, 32]} /><Lam c="#E15B4E" po /></mesh>
          <Flat p={[0, 0, 0.002]} s={[0.18, 0.03]} c="#E15B4E" rot={[0, 0, PI / 4]} />
        </group>
        {/* backpack on a hook + dangling keychain */}
        <B p={[-0.03, 1.72, -0.25]} s={[0.03, 0.02, 0.02]} c="#8D8A94" />
        <group position={[-0.085, 1.44, -0.25]}>
          <RB p={[0, 0, 0]} s={[0.1, 0.36, 0.28]} r={0.045} c="#4F6FB0" ol={0.005} />
          <RB p={[-0.055, -0.08, 0]} s={[0.05, 0.15, 0.2]} r={0.02} c="#3F5A96" ol={0.004} />
          <B p={[-0.081, -0.02, 0]} s={[0.004, 0.004, 0.19]} c="#F2C84B" e={false} />
          <Torus p={[0.0, 0.19, 0]} r={0.03} tube={0.006} c="#3F5A96" rot={[0, PI / 2, 0]} arc={PI} />
          {[-0.08, 0.08].map((z) => <Cable key={z} pts={[[0.04, 0.12, z], [0.05, -0.05, z], [0.03, -0.24, z * 1.1]]} r={0.012} c="#3F5A96" />)}
          <group position={[-0.083, -0.02, 0.09]} rotation={[swing, 0, 0]}>
            <B p={[0, -0.025, 0]} s={[0.003, 0.05, 0.003]} c="#B8B8C4" e={false} />
            <Star p={[-0.003, -0.065, 0]} s={0.022} c="#F2C84B" rot={[0, -PI / 2, 0]} />
          </group>
        </group>
      </group>
      {/* sneakers by the door */}
      {([[1.78, 4.15, 0.2], [1.94, 4.22, -0.3]] as V3[]).map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <B p={[0, 0.0125, 0]} s={[0.1, 0.025, 0.26]} c="#F4F0F4" />
          <RB p={[0, 0.06, -0.02]} s={[0.09, 0.07, 0.2]} r={0.03} c="#E15B4E" ol={0.003} />
          <RB p={[0, 0.045, 0.09]} s={[0.092, 0.04, 0.07]} r={0.018} c="#F4F0F4" />
          {[-0.02, 0.01, 0.04].map((dz) => <Flat key={dz} p={[0, 0.0962, dz - 0.03]} s={[0.05, 0.008]} c="#F4F0F4" rot={[-PI / 2, 0, 0]} />)}
        </group>
      ))}
      {/* hallway stub beyond the door (warm-lit at night) */}
      <TintCtx.Provider value={L.hallTint}>
        <B p={[2.75, -0.01, 3.45]} s={[1.2, 0.02, 3.9]} c="#9A7458" e={false} />
        {[2.3, 2.5, 2.7, 2.9, 3.1].map((x) => <Flat key={x} p={[x, 0.0005, 3.45]} s={[0.006, 3.9]} c="#7A5A44" rot={[-PI / 2, 0, 0]} />)}
        <B p={[3.4, 1.3, 3.45]} s={[0.1, 2.6, 3.9]} c="#C99E78" e={false} />
        <B p={[2.75, 1.3, 1.5]} s={[1.2, 2.6, 0.1]} c="#B88E6C" e={false} />
        <B p={[2.75, 1.3, 5.4]} s={[1.2, 2.6, 0.1]} c="#B88E6C" e={false} />
        <B p={[2.75, 2.62, 3.45]} s={[1.3, 0.04, 3.9]} c="#A88264" e={false} />
        <B p={[3.34, 0.04, 3.45]} s={[0.02, 0.08, 3.9]} c="#E9E2D6" />
        <Flat p={[2.75, 0.003, 3.45]} s={[0.6, 3.4]} c="#8E4E5A" rot={[-PI / 2, 0, 0]} />
        {[-0.24, 0.24].map((dx) => <Flat key={dx} p={[2.75 + dx, 0.004, 3.45]} s={[0.03, 3.4]} c="#D9A27A" rot={[-PI / 2, 0, 0]} />)}
        <group position={[3.345, 1.5, 3.55]} rotation={[0, -PI / 2, 0]}>
          <B p={[0, 0, 0]} s={[0.5, 0.4, 0.02]} c="#6E4A34" />
          <Flat p={[0, 0.04, 0.011]} s={[0.42, 0.24]} c="#9DB2D9" />
          <Flat p={[0, -0.1, 0.011]} s={[0.42, 0.08]} c="#79B26A" />
          <Flat p={[0.1, 0.08, 0.012]} s={[0.07, 0.07]} c="#F2C84B" circle />
        </group>
        <B p={[3.345, 1.1, 2.6]} s={[0.01, 0.11, 0.075]} c="#E8E4DC" />
        <group position={[3.33, 1.6, 4.6]}>
          <B p={[0, 0, 0]} s={[0.03, 0.05, 0.4]} c="#8A6A4A" />
          <Cable pts={[[-0.03, 0, -0.1], [-0.08, -0.25, -0.12], [-0.05, -0.55, -0.1]]} r={0.06} c="#8A5A3C" />
        </group>
      </TintCtx.Provider>
      <GlowSph p={[2.75, 2.56, 3.6]} r={0.08} c={L.wedge > 0 ? "#FFE3B0" : "#C8C0D8"} />
      {L.wedge > 0 && <LightDecal p={[3.344, 1.5, 3.6]} size={[2.0, 2.2]} color={[255, 203, 138]} strength={0.35} kind="cone" rot={[0, -PI / 2, 0]} />}
      {L.wedge > 0 && <LightDecal p={[2.75, 0.006, 3.6]} size={[1.0, 2.2]} color={[255, 203, 138]} strength={0.3} kind="patch" rot={[-PI / 2, 0, 0]} />}
    </>
  );
};

const WallDecor: React.FC<{ L: LCfg; t: number }> = ({ L, t }) => {
  const swags: [number, number, number][] = [[-2.05, 0.0, 0.2], [0.0, 2.05, 0.16]];
  const ceilingStars = React.useMemo(() => {
    const r = mulberry(41);
    return Array.from({ length: 12 }, (_, i) => [i < 5 ? -1.6 + r() * 1.2 : -1.8 + r() * 3.6, i < 5 ? 0.3 + r() * 1.6 : 0.3 + r() * 3.9, 0.04 + r() * 0.05, r() * PI] as [number, number, number, number]);
  }, []);
  const tapes: [number, number, number][] = [[-0.21, 0.29, 0.8], [0.21, 0.29, -0.8], [-0.21, -0.29, -0.8], [0.21, -0.29, 0.8]];
  return (
    <>
      {/* poster 1: space shooter, tape corners */}
      <TexPlane p={[-1.25, 1.62, 0.004]} s={[0.46, 0.62]} map={posterSpace()} e />
      {tapes.map(([x, y, r], i) => <Flat key={i} p={[-1.25 + x, 1.62 + y, 0.007]} s={[0.07, 0.025]} c="#F1E6C8" rot={[0, 0, r]} op={0.85} />)}
      {/* poster 2: pixel knight, tilted 3 deg, pins */}
      <group position={[-0.62, 1.72, 0.004]} rotation={[0, 0, (3 * PI) / 180]}>
        <TexPlane p={[0, 0, 0]} s={[0.36, 0.45]} map={posterKnight()} e />
        {[-0.16, 0.16].map((x) => <Sph key={x} p={[x, 0.2, 0.008]} r={0.009} c="#E15B4E" />)}
      </group>
      {/* fairy lights across the top of the back wall */}
      {swags.map(([x0, x1, sag], si) => {
        const wire: V3[] = Array.from({ length: 13 }, (_, k) => { const u = k / 12; return [x0 + (x1 - x0) * u, 2.46 - sag * 4 * u * (1 - u), 0.016] as V3; });
        return (
          <group key={si}>
            <Cable pts={wire} r={0.003} c="#3A3A44" seg={48} />
            {Array.from({ length: 8 }, (_, k) => {
              const u = (k + 0.5) / 8; const x = x0 + (x1 - x0) * u; const y = 2.46 - sag * 4 * u * (1 - u) - 0.022;
              const br = L.fairy * (0.85 + 0.15 * Math.sin(t * 2.2 + k * 1.7 + si * 3));
              return (
                <group key={k}>
                  <Cyl p={[x, y + 0.017, 0.022]} r={0.006} h={0.012} c="#3A3A44" e={false} />
                  {br > 0 ? <GlowSph p={[x, y, 0.024]} r={0.014} c={tintHex("#FFD98A", [0.55 + 0.45 * br, 0.55 + 0.45 * br, 0.55 + 0.45 * br])} /> : <Sph p={[x, y, 0.024]} r={0.014} c="#8C846C" />}
                  <Halo p={[x, y, 0.012]} size={0.2} c="#FFD98A" op={0.45 * br} />
                </group>
              );
            })}
          </group>
        );
      })}
      {[-2.05, 0, 2.05].map((x) => <Sph key={x} p={[x, 2.46, 0.015]} r={0.008} c="#8D8A94" />)}
      {L.fairy > 0 && <LightDecal p={[0, 2.3, 0.003]} size={[4.2, 0.5]} color={[255, 217, 138]} strength={0.12 * L.fairy} kind="patch" />}
      {/* glow-in-the-dark ceiling stars */}
      {ceilingStars.map(([x, z, s, a], i) => (
        <group key={i}>
          <Star p={[x, 2.5985, z]} s={s} c={L.stars > 0 ? "#D9F2B0" : "#C9CBB0"} rot={[PI / 2, 0, a]} glow={L.stars > 0} op={0.4 + 0.6 * L.stars} />
          <Halo p={[x, 2.597, z]} size={s * 4} c="#D9F2B0" op={0.25 * L.stars} rot={[PI / 2, 0, 0]} />
        </group>
      ))}
      <mesh position={[0.9, 2.5985, 1.3]} rotation={[PI / 2, 0, 0.4]} scale={[0.09, 0.09, 1]} geometry={moonGeo()}>
        {L.stars > 0 ? <meshBasicMaterial color="#D9F2B0" toneMapped={false} transparent opacity={0.4 + 0.6 * L.stars} side={THREE.DoubleSide} /> : <Lam c="#C9CBB0" side={THREE.DoubleSide} />}
      </mesh>
    </>
  );
};

const Lights: React.FC<{ L: LCfg; t: number; light: BedroomLight }> = ({ L, t, light }) => {
  const phi = ((light === "dark" ? 35 : 20) * PI) / 180;
  const len = light === "dark" ? 2.6 : 1.9, wid = light === "dark" ? 0.55 : 0.95;
  const S: V3 = [2.08, 0.007, 3.04];
  const wedgeP: V3 = [S[0] - Math.cos(phi) * len / 2, S[1], S[2] - Math.sin(phi) * len / 2];
  const motes = React.useMemo(() => { const r = mulberry(31); return Array.from({ length: 20 }, () => [-2.0 + r() * 1.1, 0.4 + r() * 1.5, 2.25 + r() * 0.95, r() * 6.28, 0.004 + r() * 0.004]); }, []);
  return (
    <>
      {/* window light */}
      <LightDecal p={[-1.35, 0.006, 2.55]} size={[1.4, 1.0]} color={L.winRGB} strength={L.win} kind="patch" rot={[-PI / 2, 0, 0.45]} />
      {light === "dawn" && <>
        <LightDecal p={[-1.12, 0.656, 1.72]} size={[0.8, 0.55]} color={[255, 227, 184]} strength={0.25} kind="patch" rot={[-PI / 2, 0, 0.3]} />
        <LightDecal p={[-1.05, 0.676, 0.82]} size={[1.0, 0.22]} color={[255, 227, 184]} strength={0.18} kind="patch" rot={[-PI / 2, 0, 0.25]} />
        <LightDecal p={[-1.6, 0.92, 2.9]} size={[0.6, 1.0]} color={[255, 227, 184]} strength={0.15} kind="patch" rot={[-PI / 2, 0, 0.45]} />
      </>}
      <LightDecal p={[-2.094, 1.45, 2.8]} size={[1.7, 1.7]} color={L.sky === "dawn" ? [157, 178, 217] : [90, 100, 170]} strength={L.sky === "dawn" ? 0.16 : 0.1} kind="patch" rot={[0, PI / 2, 0]} />
      {/* door-crack / doorway wedge */}
      {L.wedge > 0 && <Wedge p={wedgeP} size={[wid, len]} color={[255, 203, 138]} strength={L.wedge} rot={[-PI / 2, 0, PI / 2 - phi]} />}
      {L.wedge > 0 && <LightDecal p={[2.098, 1.0, 3.0]} size={[0.16, 2.0]} color={[255, 203, 138]} strength={0.25} kind="patch" rot={[0, -PI / 2, 0]} />}
      {/* dust motes in the window beam */}
      {L.motes && motes.map(([x, y, z, ph, s], i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.4 + ph) * 0.05, y + Math.sin(t * 0.3 + ph * 1.7) * 0.06, z + Math.cos(t * 0.35 + ph) * 0.05]}>
          <sphereGeometry args={[s, 6, 4]} /><meshBasicMaterial color="#FFF1D6" transparent opacity={0.45 + 0.35 * Math.sin(t * 1.3 + ph)} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};

/** Fills the walls/floor that were bare: left wall by the bed (map, robe hook, socket), the floor gap between
 *  the bed and the left wall (slippers, face-down book, sock, bedside mat), back wall between nightstand and desk
 *  (crayon drawing, medal on a nail), right wall above the desk (pegboard + polaroid string). */
const ExtraDressing: React.FC<{ t: number }> = ({ t }) => {
  const sway = Math.sin(t * 1.1) * 0.03;
  const polaroids: [number, number, string, string][] = [[0.3, -0.12, "#9DB2D9", "#79B26A"], [0.52, 0.1, "#F3C9A8", "#E58A4A"], [0.74, -0.06, "#8FB3C9", "#5BA6E0"], [0.96, 0.14, "#C9B8D8", "#D77A8A"]];
  const sag = (z: number) => 2.02 - 0.06 * Math.sin(((z - 0.2) / 0.9) * PI);
  return (
    <>
      {/* ---- left wall by the bed (x = -2.1) */}
      <group position={[-2.094, 1.55, 1.12]} rotation={[0, PI / 2, 0]}>
        <B p={[0, 0, -0.008]} s={[0.84, 0.56, 0.015]} c="#8A6A4A" />
        <TexPlane p={[0, 0, 0.001]} s={[0.78, 0.5]} map={worldMapTex()} />
        {[-0.36, 0.36].map((x) => <Sph key={x} p={[x, 0.25, 0.008]} r={0.008} c="#8D8A94" />)}
      </group>
      <group position={[-2.09, 1.78, 0.38]}>
        <B p={[0.01, 0, 0]} s={[0.02, 0.05, 0.16]} c="#B48A66" />
        <Cyl p={[0.05, 0.0, 0]} r={0.008} h={0.07} c="#8D8A94" rot={[0, 0, PI / 2]} />
        <Sph p={[0.085, 0.005, 0]} r={0.012} c="#8D8A94" />
        {/* fluffy robe on the hook */}
        <group position={[0.1, -0.05, 0]} rotation={[sway * 0.3, 0, 0]}>
          <RB p={[0, -0.36, 0]} s={[0.09, 0.66, 0.34]} r={0.04} c="#B9A2C8" ol={0.005} />
          <RB p={[0.01, -0.04, 0]} s={[0.1, 0.1, 0.22]} r={0.04} c="#C9B4D6" ol={0.004} />
          <B p={[0.048, -0.36, 0.0]} s={[0.004, 0.62, 0.012]} c="#9E86B0" e={false} />
          <Cable pts={[[0.05, -0.34, -0.17], [0.06, -0.36, 0], [0.05, -0.34, 0.17]]} r={0.012} c="#9E86B0" />
          {[-1, 1].map((sd) => <Cable key={sd} pts={[[0.05, -0.34, sd * 0.03], [0.06, -0.45, sd * 0.05], [0.055, -0.56, sd * 0.06]]} r={0.009} c="#9E86B0" />)}
          <B p={[0.05, -0.5, 0.1]} s={[0.006, 0.08, 0.08]} c="#C9B4D6" />
        </group>
      </group>
      <B p={[-2.095, 0.3, 1.75]} s={[0.01, 0.085, 0.17]} c="#E8E4DC" />
      {[1.72, 1.78].map((z) => <Flat key={z} p={[-2.0895, 0.3, z]} s={[0.008, 0.022]} c="#5A4E6A" rot={[0, PI / 2, 0]} />)}
      {/* ---- floor gap between the bed and the left wall */}
      <Shadow p={[-1.84, 0.003, 0.95]} s={[0.36, 0.45]} op={0.3} />
      {([[-1.88, 0.82, 0.25], [-1.76, 0.92, -0.15]] as V3[]).map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <RB p={[0, 0.015, 0]} s={[0.09, 0.03, 0.24]} r={0.012} c="#E9E4DA" ol={0.003} />
          <Sph p={[0, 0.04, 0.06]} r={1} sc={[0.05, 0.035, 0.07]} c="#79B26A" ol={0.06} />
          {[-1, 1].map((sd) => <Sph key={sd} p={[sd * 0.02, 0.07, 0.1]} r={0.008} c="#F4F0E6" />)}
          {[0, 1].map((k) => <mesh key={k} position={[0, 0.072, 0.03 - k * 0.04]} rotation={[-0.3, 0, 0]}><coneGeometry args={[0.012, 0.025, 4]} /><Lam c="#4E8E4A" flat /></mesh>)}
        </group>
      ))}
      <group position={[-1.86, 0.0, 1.55]} rotation={[0, 0.5, 0]}>
        <B p={[0.0, 0.03, 0]} s={[0.24, 0.006, 0.17]} c="#E86A6A" rot={[0, 0, 0.22]} />
        <B p={[0.0, 0.03, 0]} s={[0.24, 0.006, 0.17]} c="#E86A6A" rot={[0, 0, -0.22]} />
        <B p={[0.0, 0.026, 0]} s={[0.01, 0.05, 0.168]} c="#C45E5E" />
        <B p={[-0.02, 0.012, 0]} s={[0.2, 0.012, 0.16]} c="#F4F0E6" e={false} rot={[0, 0, 0.18]} />
        <B p={[0.02, 0.012, 0]} s={[0.2, 0.012, 0.16]} c="#F4F0E6" e={false} rot={[0, 0, -0.18]} />
      </group>
      <group position={[-1.7, 0.012, 1.95]} rotation={[0, 1.1, PI / 2]}>
        <mesh><capsuleGeometry args={[0.018, 0.1, 4, 8]} /><Lam c="#8FA7C9" /></mesh>
        {[-0.035, 0.0, 0.035].map((dy) => <Torus key={dy} p={[0, dy, 0]} r={0.0185} tube={0.004} c="#F2C84B" rot={[PI / 2, 0, 0]} />)}
      </group>
      {/* bedside mat with fringe (between bed and nightstand side) */}
      <Flat p={[-0.3, 0.0042, 1.28]} s={[0.4, 0.66]} c="#B9AECB" rot={[-PI / 2, 0, 0]} />
      <Flat p={[-0.3, 0.0046, 1.28]} s={[0.33, 0.59]} c="#C9C0D9" rot={[-PI / 2, 0, 0]} />
      {Array.from({ length: 9 }, (_, i) => [0.94, 1.62].map((z) => <Flat key={i + "_" + z} p={[-0.48 + i * 0.045, 0.0044, z + (z < 1 ? -0.012 : 0.012)]} s={[0.006, 0.03]} c="#B9AECB" rot={[-PI / 2, 0, 0]} />)).flat()}
      {/* ---- back wall between nightstand and desk */}
      <group position={[0.3, 1.3, 0.004]} rotation={[0, 0, -0.04]}>
        <TexPlane p={[0, 0, 0]} s={[0.3, 0.24]} map={crayonTex()} e />
        {[[-0.13, 0.11, 0.6], [0.13, 0.11, -0.6]].map(([x, y, r], i) => <Flat key={i} p={[x, y, 0.003]} s={[0.07, 0.022]} c="#F1E6C8" rot={[0, 0, r]} op={0.85} />)}
      </group>
      <group position={[0.32, 1.86, 0.004]}>
        <Sph p={[0, 0, 0.006]} r={0.007} c="#8D8A94" />
        <Flat p={[-0.025, -0.07, 0.002]} s={[0.025, 0.15]} c="#5B8FD9" rot={[0, 0, -0.35]} />
        <Flat p={[0.025, -0.07, 0.003]} s={[0.025, 0.15]} c="#E15B4E" rot={[0, 0, 0.35]} />
        <group position={[0, -0.15, 0.008]} rotation={[0, 0, sway]}>
          <Cyl p={[0, 0, 0]} r={0.035} h={0.008} c="#E2B04A" rot={[PI / 2, 0, 0]} />
          <Star p={[0, 0, 0.0045]} s={0.018} c="#C8963A" />
        </group>
      </group>
      {/* ---- right wall above the desk (x = 2.1): pegboard + polaroid string */}
      <group position={[2.088, 1.42, 0.62]} rotation={[0, -PI / 2, 0]}>
        <B p={[0, 0, -0.01]} s={[0.8, 0.5, 0.012]} c="#B8A07C" />
        <TexPlane p={[0, 0, -0.003]} s={[0.78, 0.48]} map={pegboardTex()} />
        {[-0.25, 0.0, 0.25].map((x) => <B key={x} p={[x, 0.1, 0.02]} s={[0.006, 0.006, 0.04]} c="#8D8A94" e={false} />)}
        <Torus p={[-0.25, 0.04, 0.03]} r={0.055} tube={0.006} c="#1A1824" />
        <Torus p={[-0.25, 0.03, 0.034]} r={0.045} tube={0.006} c="#1A1824" />
        <group position={[0.0, 0.0, 0.02]}>
          <Cable pts={[[-0.015, 0.1, 0], [-0.02, 0.0, 0.004], [-0.005, -0.08, 0.004]]} r={0.004} c="#E15B4E" />
          <Cable pts={[[0.015, 0.1, 0], [0.02, 0.0, 0.004], [0.005, -0.08, 0.004]]} r={0.004} c="#E15B4E" />
          <B p={[0, -0.12, 0.006]} s={[0.07, 0.09, 0.004]} c="#F4F0E6" />
          <Flat p={[0, -0.105, 0.0085]} s={[0.05, 0.03]} c="#5BA6E0" />
          {[-0.14, -0.15].map((y) => <Flat key={y} p={[0, y, 0.0085]} s={[0.05, 0.004]} c="#5A4E6A" />)}
        </group>
        <group position={[0.25, 0.08, 0.03]}>
          <B p={[0, -0.04, 0]} s={[0.12, 0.01, 0.05]} c="#8A6A4A" />
          {(["#E15B4E", "#5BA6E0", "#F2C84B", "#79B26A"]).map((c, i) => <B key={c} p={[-0.045 + i * 0.03, 0.0, 0.0]} s={[0.024, 0.07, 0.04]} c={c} rot={[0, 0, i === 3 ? -0.2 : 0]} />)}
        </group>
        <group position={[0.18, -0.16, 0.03]} rotation={[0, 0, 0.2]}>
          <Sph p={[0, 0, 0]} r={0.05} c="#2F7F7A" sc={[1, 0.55, 1]} ol={0.004} />
          <B p={[0.03, -0.015, 0.045]} s={[0.08, 0.008, 0.05]} c="#2F7F7A" />
        </group>
      </group>
      <Cable pts={Array.from({ length: 9 }, (_, k) => { const z = 0.2 + (k / 8) * 0.9; return [2.088, sag(z), z] as V3; })} r={0.002} c="#5A4E6A" seg={32} />
      {polaroids.map(([z, r, c1, c2], i) => (
        <group key={i} position={[2.086, sag(z) - 0.075, z]} rotation={[0, -PI / 2, r]}>
          <B p={[0, 0, 0]} s={[0.1, 0.12, 0.003]} c="#F4F0E6" />
          <Flat p={[0, 0.01, 0.002]} s={[0.084, 0.07]} c={c1} />
          <Flat p={[0, -0.012, 0.0025]} s={[0.084, 0.026]} c={c2} />
          <B p={[0, 0.066, 0.006]} s={[0.012, 0.03, 0.008]} c="#C9A26B" />
        </group>
      ))}
    </>
  );
};

/* ================================================================== the set */
export type BedroomProps = {
  t: number;
  light?: BedroomLight;
  clock?: string;              // "h:mm" on the alarm clock (defaults: dawn 6:00, predawn 5:30, night 3:00, dark 11:48)
  ringUntil?: number;          // alarm bells shake while t < ringUntil
  lampOn?: boolean;            // mushroom lamp
  deskLamp?: boolean;          // anglepoise (default on at dawn only)
  headphonesOnStand?: boolean; // default false (hero wears them)
  doorAngle?: number;          // degrees, default 30 (8 in 'dark')
  showController?: boolean;
};

export const Bedroom: React.FC<BedroomProps> = ({ t, light = "dawn", clock, ringUntil, lampOn = false, deskLamp, headphonesOnStand = false, doorAngle, showController = true }) => {
  const L = LIGHTS[light];
  return (
    <>
      <ambientLight intensity={Math.PI} />
      <color attach="background" args={[L.bg]} />
      <TintCtx.Provider value={L.tint}>
        <Shell L={L} />
        <WindowWall L={L} t={t} />
        <BedArea showController={showController} />
        <Nightstand L={L} t={t} clock={clock ?? L.clock} ringing={ringUntil !== undefined && t < ringUntil} lampOn={lampOn} />
        <DeskArea L={L} t={t} deskLamp={deskLamp ?? L.deskLamp} headphonesOnStand={headphonesOnStand} />
        <RightWall L={L} t={t} doorAngle={doorAngle ?? L.door} />
        <WallDecor L={L} t={t} />
        <ExtraDressing t={t} />
        <Lights L={L} t={t} light={light} />
      </TintCtx.Provider>
    </>
  );
};

/** Factory: a ShotDef-compatible set component with fixed options, e.g. set: bedroomSet({ light: "dawn", clock: "6:01" }) */
export const bedroomSet = (o: Omit<BedroomProps, "t">): React.FC<{ t: number }> => {
  const C: React.FC<{ t: number }> = ({ t }) => <Bedroom t={t} {...o} />;
  return C;
};
export const BedroomDawn: React.FC<{ t: number }> = ({ t }) => <Bedroom t={t} light="dawn" />;
export const BedroomPreDawn: React.FC<{ t: number }> = ({ t }) => <Bedroom t={t} light="predawn" ringUntil={0.9} />;
export const BedroomNight: React.FC<{ t: number }> = ({ t }) => <Bedroom t={t} light="night" />;
export const BedroomDark: React.FC<{ t: number }> = ({ t }) => <Bedroom t={t} light="dark" />;

/** Named cameras for every framing the plan uses in this set (+ spares). */
export const BEDROOM_CAMS: Record<string, { pos: [number, number, number]; look: [number, number, number]; fov?: number }> = {
  s01_pillow_a: { pos: [-0.62, 1.48, 1.3], look: [-1.05, 0.68, 0.38], fov: 28 },      // s01 start (dawn) - high close on the pillow
  s01_pillow_b: { pos: [-0.66, 1.44, 1.18], look: [-1.05, 0.68, 0.38], fov: 28 },     // s01 end (tiny push)
  s06_bedFoot: { pos: [-0.3, 0.95, 2.55], look: [-1.05, 1.15, 0.5], fov: 34 },        // s06 low 3/4 from the foot of the bed
  s18_monitorCorner: { pos: [-0.2, 1.3, 0.55], look: [1.6, 1.0, 2.6], fov: 36 },      // s18 night: toward the chair + half-open door
  s22_topDown: { pos: [-1.05, 2.45, 0.95], look: [-1.05, 0.6, 0.85], fov: 40 },       // s22 dark: overhead, headboard at frame top
  s41_nightstand: { pos: [-0.05, 0.85, 0.9], look: [-0.25, 0.6, 0.22], fov: 28 },     // s41 predawn insert on the alarm clock
  wide_establish: { pos: [0.55, 1.45, 4.35], look: [-0.3, 0.95, 1.0], fov: 52 },      // spare: whole room from the front corner
  desk_mid: { pos: [0.35, 1.25, 2.2], look: [1.2, 0.95, 0.2], fov: 36 },              // spare: desk + chair
  door_mid: { pos: [-0.6, 1.2, 1.8], look: [2.0, 1.0, 3.4], fov: 38 },                // spare: wardrobe, laundry, door, hallway
  window_mid: { pos: [-0.2, 1.2, 2.2], look: [-2.1, 1.3, 2.9], fov: 36 },             // spare: window, curtains, radiator, bookcase
};
