import React from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { Rig, SetCam, LightDecal } from "./sets";
import { B, C, Emit, InkW, Puff, Tree, rnd, TudorRoomSet } from "./tudor";
import { SetLights, useRig, decalK } from "./lightrig";

/**
 * ZERO (Hollowmere) sets, built new from the ZERO world sheets (world/previews/set1..set4) - nothing borrowed from the Tudor kit
 * except the low-level primitives (box / cylinder / puff with an ink hull). Painted textures are drawn once on canvases:
 * cobblestones, lime plaster, blue slate, stone brick, plank walls, hall floor tiles, stained glass, striped awnings.
 *  - CemeterySet:     the flash-forward. Moonlit (cold blue/silver - NO red before 13:30), rolling ground, varied aged graves,
 *                     iron lamps, a stone chapel on the far hill, the mound, and a field of thousands of kneeling skeletons.
 *  - TownSet:         Hollowmere by day: the graveyard the town stands on, a cobbled main street of half-timbered houses with
 *                     slate roofs, lanterns and string lines, Nell's bakery (striped awning, oven glow), the cobbled square with the
 *                     bone obelisk, the Bone Rite hall + clock tower with belfry bell (animated clock + doors).
 *  - BoneHallSet:     the Bone Rite hall (set2 sheet): timber truss roof, stained glass, chandeliers, red carpet aisle, pews,
 *                     white columns, bone shelves, robed statues with staffs, braziers, the bone counter board, altar + frost staff.
 *  - MarrowGardenSet: the Marrow cottage + garden by day (stone + half-timber cottage, picket fence, flower beds, vegetables, apple tree).
 * Floor y = 0; coordinates match the scenes in zero_scenes.tsx.
 */
type V3 = [number, number, number];
const INK = "#1c100c", EDGE = "#24140f";
const sg = (n: number) => Math.min(40, Math.max(1, Math.ceil(Math.abs(n) / 0.8)));

// ------------------------------------------------------------------ painted textures (canvas, drawn once, cloned per repeat)
const BASE: Record<string, THREE.CanvasTexture> = {}, REP: Record<string, THREE.Texture> = {};
const R = (i: number) => rnd(i * 1.37 + 0.5);
const paint = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!BASE[key]) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; BASE[key] = t; }
  return BASE[key];
};
const poly = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, n: number, seed: number) => {
  g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + R(seed + i) * 0.4, rr = r * (0.78 + R(seed * 3 + i) * 0.3); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.86; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath();
};
const stripes = (c: string) => (g: CanvasRenderingContext2D) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#F4EEE4" : c; g.fillRect(i * 8, 0, 8, 64); } };
const TEXDRAW: Record<string, [number, number, (g: CanvasRenderingContext2D) => void]> = {
  cobble: [512, 512, (g) => { g.fillStyle = "#5E5A54"; g.fillRect(0, 0, 512, 512); const n = 13, c = 512 / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, cx = (i + 0.5 + (j % 2) * 0.5) * c + (R(k) - 0.5) * 8, cy = (j + 0.5) * c + (R(k + 9) - 0.5) * 8;
      for (const ox of [0, -512, 512]) { poly(g, cx + ox, cy, c * 0.5, 7, k * 5); const v = 150 + Math.floor(R(k * 7) * 50); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fill(); g.strokeStyle = "#3E3A36"; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = "rgba(255,255,255,0.14)"; poly(g, cx + ox - 3, cy - 4, c * 0.24, 6, k * 11); g.fill(); } } }],
  grass: [256, 256, (g) => { g.fillStyle = "#6E8A4C"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.strokeStyle = R(i) < 0.5 ? "rgba(40,70,30,0.35)" : "rgba(170,200,110,0.3)"; g.lineWidth = 1.5;
    const x = R(i * 3) * 256, y = R(i * 7) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R(i * 11) - 0.5) * 4, y - 5 - R(i * 13) * 5); g.stroke(); } }],
  plaster: [256, 256, (g) => { g.fillStyle = "#EFE7D6"; g.fillRect(0, 0, 256, 256); g.filter = "blur(8px)";
    for (let i = 0; i < 40; i++) { g.fillStyle = R(i) < 0.6 ? "rgba(120,100,80,0.07)" : "rgba(255,255,255,0.18)"; g.beginPath(); g.arc(R(i * 3) * 256, R(i * 5) * 256, 10 + R(i * 7) * 30, 0, Math.PI * 2); g.fill(); }
    g.filter = "none"; for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(90,70,50,0.10)"; g.fillRect(R(i * 17) * 256, R(i * 19) * 256, 1.5, 1.5); } }],
  slate: [256, 256, (g) => { const rh = 32, tw = 42; for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const k = j * 9 + i, x = i * tw + (j % 2) * tw * 0.5;
    const cs = ["#4A5468", "#525C72", "#444E62", "#56607A"]; g.fillStyle = cs[Math.floor(R(k) * 4)]; g.fillRect(x, j * rh, tw, rh); g.strokeStyle = "#2A3040"; g.lineWidth = 2.5; g.strokeRect(x, j * rh, tw, rh);
    g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(x + 2, j * rh + 2, tw - 4, 6); } }],
  brick: [256, 256, (g) => { g.fillStyle = "#6A6670"; g.fillRect(0, 0, 256, 256); const bh = 26, bw = 58; for (let j = 0; j < 10; j++) for (let i = -1; i < 6; i++) { const k = j * 7 + i, x = i * bw + (j % 2) * bw * 0.5;
    const v = 128 + Math.floor(R(k) * 34); g.fillStyle = `rgb(${v},${v - 2},${v + 6})`; g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 3, j * bh + 3, bw - 6, 5); } }],
  planks: [256, 256, (g) => { const pw = 32; for (let i = 0; i < 8; i++) { const cs = ["#A89A82", "#B2A48C", "#9E9078", "#ACA088"]; g.fillStyle = cs[Math.floor(R(i * 5) * 4)]; g.fillRect(i * pw, 0, pw, 256);
    g.fillStyle = "rgba(60,40,20,0.12)"; g.fillRect(i * pw + pw * 0.55, 0, 3, 256); g.fillStyle = "#5A4C3C"; g.fillRect(i * pw, 0, 2.5, 256);
    if (R(i * 9) < 0.5) { g.fillStyle = "rgba(70,50,30,0.35)"; g.beginPath(); g.ellipse(i * pw + 14, R(i * 13) * 256, 3, 6, 0, 0, Math.PI * 2); g.fill(); } } }],
  tiles: [256, 256, (g) => { g.fillStyle = "#8C9098"; g.fillRect(0, 0, 256, 256); const t = 64; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = j * 4 + i, cs = ["#C2C6CE", "#B8BCC4", "#CACED6", "#B2B6BE"];
    g.fillStyle = cs[Math.floor(R(k * 3) * 4)]; g.fillRect(i * t + 2, j * t + 2, t - 4, t - 4); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(i * t + 4, j * t + 4, t - 8, 8); } }],
  glass: [128, 256, (g) => { g.fillStyle = "#2A2430"; g.fillRect(0, 0, 128, 256); const cs = ["#D8505A", "#4A6AD0", "#F0CC50", "#F0A0B8", "#4AB0B0", "#F4ECCC", "#9A6AD0"];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { g.fillStyle = cs[Math.floor(R(j * 8 + i) * cs.length)]; g.fillRect(i * 16 + 1.5, j * 16 + 1.5, 13, 13); }
    g.globalCompositeOperation = "destination-in"; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 64); g.quadraticCurveTo(0, 0, 64, 0); g.quadraticCurveTo(128, 0, 128, 64); g.lineTo(128, 256); g.closePath(); g.fill(); }],
  stripeR: [128, 64, stripes("#C8343E")], stripeG: [128, 64, stripes("#3E7A5A")], stripeB: [128, 64, stripes("#3E5A9A")],
  stone: [256, 256, (g) => { g.fillStyle = "#A8A094"; g.fillRect(0, 0, 256, 256); const bh = 42, bw = 84; for (let j = 0; j < 7; j++) for (let i = -1; i < 4; i++) { const k = j * 5 + i, x = i * bw + (j % 2) * bw * 0.5;
    const v = 160 + Math.floor(R(k * 3) * 30); g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(x + 3, j * bh + 3, bw - 6, 6); } }],
};
const tex = (key: string, rx = 1, ry = 1) => {
  const id = `${key}|${rx.toFixed(2)}|${ry.toFixed(2)}`;
  if (!REP[id]) { const [w, h, d] = TEXDRAW[key]; const b = paint(key, w, h, d); const t = b.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; REP[id] = t; }
  return REP[id];
};
/** textured box with the ink hull + crease edges (same look as B) */
const TB: React.FC<{ p: V3; s: V3; t: string; k?: number; c?: string; e?: boolean; rot?: V3 }> = ({ p, s, t, k = 1.5, c = "#FFFFFF", e = true, rot }) => {
  const o = React.useContext(InkW), m = tex(t, Math.max(1, Math.max(s[0], s[2]) / k), Math.max(1, s[1] / k));
  return (
    <group position={p} rotation={rot}>
      <mesh><boxGeometry args={[s[0], s[1], s[2], sg(s[0]), sg(s[1]), sg(s[2])]} /><meshLambertMaterial map={m} color={c} />{e && <Edges color={EDGE} threshold={20} />}</mesh>
      {e && <mesh><boxGeometry args={[s[0] + 2 * o, s[1] + 2 * o, s[2] + 2 * o, sg(s[0]), sg(s[1]), sg(s[2])]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>}
    </group>
  );
};
/** textured wall panel facing +z (rotY to turn) */
const TP: React.FC<{ p: V3; s: [number, number]; t: string; k?: number; rotY?: number; c?: string }> = ({ p, s, t, k = 1.5, rotY = 0, c = "#FFFFFF" }) => (
  <mesh position={p} rotation={[0, rotY, 0]}><planeGeometry args={[s[0], s[1], sg(s[0]), sg(s[1])]} /><meshLambertMaterial map={tex(t, s[0] / k, s[1] / k)} color={c} /></mesh>
);
/** textured ground */
const Ground: React.FC<{ p: V3; s: [number, number]; t: string; k?: number; c?: string }> = ({ p, s, t, k = 2.4, c = "#FFFFFF" }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={p}><planeGeometry args={[s[0], s[1], sg(s[0]), sg(s[1])]} /><meshLambertMaterial map={tex(t, s[0] / k, s[1] / k)} color={c} /></mesh>
);
/** gable roof covered in slate; the ridge runs along z (axis "z") or x */
const SlateRoof: React.FC<{ p: V3; w: number; d: number; h: number; axis?: "x" | "z"; c?: string }> = ({ p, w, d, h, axis = "z", c = "#FFFFFF" }) => {
  const o = React.useContext(InkW);
  const geo = React.useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, steps: sg(w), bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -w / 2); g.computeVertexNormals(); return g; }, [w, d, h]);
  const k = 1 + (2 * o) / Math.max(0.5, Math.min(w, d, h));
  return (
    <group position={p} rotation={axis === "x" ? [0, Math.PI / 2, 0] : undefined}>
      <mesh geometry={geo}><meshLambertMaterial map={tex("slate", 0.6, 0.9)} color={c} /><Edges color={EDGE} threshold={20} /></mesh>
      <mesh geometry={geo} scale={[k, 1 + (2 * o) / h, k]} position={[0, -o, 0]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    </group>
  );
};
const Smoke: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => (
  <>{[0, 1, 2, 3, 4].map((i) => { const u = ((t * 0.16 + i / 5 + k * 0.37) % 1); return <mesh key={i} position={[p[0] + u * 0.8 + Math.sin(u * 6 + k) * 0.18, p[1] + u * 2.4, p[2]]} scale={0.22 + u * 0.42}>
    <sphereGeometry args={[1, 14, 10]} /><meshLambertMaterial color="#F2F0F4" transparent opacity={0.8 * (1 - u)} depthWrite={false} /></mesh>; })}</>
);
/** wooden window frame + glowing pane + muntins, facing +z */
const Win: React.FC<{ p: V3; w: number; h: number; glow?: string; rotY?: number; shut?: string; sill?: boolean }> = ({ p, w, h, glow = "#F4E4B4", rotY = 0, shut, sill = true }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 0, 0]} s={[w + 0.16, h + 0.16, 0.06]} c="#5A3A24" />
    <Emit p={[0, 0, 0.035]} s={[w, h]} c={glow} />
    <mesh position={[0, 0, 0.04]}><planeGeometry args={[0.05, h]} /><meshBasicMaterial color="#4A3020" /></mesh>
    <mesh position={[0, 0, 0.04]}><planeGeometry args={[w, 0.05]} /><meshBasicMaterial color="#4A3020" /></mesh>
    {sill && <B p={[0, -h / 2 - 0.1, 0.08]} s={[w + 0.3, 0.08, 0.2]} c="#7A5A3A" />}
    {shut && [-1, 1].map((sd) => <B key={sd} p={[sd * (w / 2 + 0.2), 0, 0.03]} s={[0.34, h + 0.06, 0.04]} c={shut} />)}
  </group>
);
/** iron lantern on a wooden post (warm glow) */
const Lantern: React.FC<{ p: V3; rotY?: number; night?: boolean }> = ({ p, rotY = 0, night }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <C p={[0, 1.4, 0]} r={0.06} r2={0.05} h={2.8} c="#3A2A20" />
    <B p={[0, 2.78, 0.2]} s={[0.05, 0.05, 0.45]} c="#2A1E18" e={false} />
    <group position={[0, 2.55, 0.38]}><B p={[0, 0, 0]} s={[0.22, 0.3, 0.22]} c="#2A2420" /><Emit p={[0, 0, 0.115]} s={[0.15, 0.22]} c={night ? "#FFE8B8" : "#FFF2D0"} />
      <mesh position={[0, 0.22, 0]}><coneGeometry args={[0.17, 0.14, 4]} /><meshLambertMaterial color="#2A2420" /></mesh></group>
  </group>
);

// ------------------------------------------------------------------ kneeling skeleton cut-out (canvas sprite) for the far field
const skelTex = (front: boolean) => {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 96;
  const g = cv.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  const bone = "#E4E0D2", ink = "#1a1830";
  const stroke = (w: number, c: string, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  const body = (w: number, c: string) => {
    stroke(w, c, () => { g.moveTo(32, 30); g.lineTo(32, 60); });
    stroke(w, c, () => { g.moveTo(20, 36); g.lineTo(44, 36); });
    stroke(w, c, () => { g.moveTo(20, 36); g.lineTo(18, 52); g.lineTo(28, 60); });
    stroke(w, c, () => { g.moveTo(44, 36); g.lineTo(46, 52); g.lineTo(36, 60); });
    stroke(w, c, () => { g.moveTo(24, 62); g.lineTo(40, 62); });
    stroke(w, c, () => { g.moveTo(26, 63); g.lineTo(22, 80); g.lineTo(34, 86); });
    stroke(w, c, () => { g.moveTo(38, 63); g.lineTo(42, 80); g.lineTo(52, 86); });
    for (const y of [41, 46, 51]) stroke(w * 0.7, c, () => { g.moveTo(24, y); g.quadraticCurveTo(32, y + 3, 40, y); });
  };
  body(9, ink); body(5, bone);
  g.fillStyle = ink; g.beginPath(); g.ellipse(32, front ? 20 : 19, 11, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = bone; g.beginPath(); g.ellipse(32, front ? 20 : 19, 8.5, 9.5, 0, 0, Math.PI * 2); g.fill();
  if (front) { g.fillStyle = "#1a1830"; g.beginPath(); g.ellipse(28, 20, 2.6, 3, 0, 0, Math.PI * 2); g.ellipse(36, 20, 2.6, 3, 0, 0, Math.PI * 2); g.fill(); g.fillRect(29, 26, 6, 1.6); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** height of the cemetery ground (gentle waves, rising into hills far back) */
const hillY = (x: number, z: number) => 0.18 * Math.sin(x * 0.35 + 1.3) * Math.cos(z * 0.28) + (z < -16 ? Math.min(6, Math.pow((-z - 16) * 0.12, 1.5)) : 0) + (Math.abs(x) > 26 ? (Math.abs(x) - 26) * 0.35 : 0);
const moundY = (x: number, z: number) => { const d = Math.hypot(x, (z + 1) * 1.1); return d < 2.4 ? 0.5 * (1 - (d / 2.4) ** 2) : 0; };
export const cemY = (x: number, z: number) => hillY(x, z) + moundY(x, z);

const Inst: React.FC<{ list: number[][]; tex: THREE.Texture; t: number }> = ({ list, tex: tx, t }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((p, i) => { e.set(0, 0, 0.04 * Math.sin(t * 1.1 + p[4] * 9)); q.setFromEuler(e); m.compose(new THREE.Vector3(p[0], p[1] + 0.48 * p[3], p[2]), q, new THREE.Vector3(0.64 * p[3], 0.96 * p[3], 1)); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, list.length]} frustumCulled={false}><planeGeometry args={[1, 1]} /><meshLambertMaterial map={tx} transparent alphaTest={0.4} side={THREE.DoubleSide} /></instancedMesh>;
};
const SkelField: React.FC<{ t: number; n?: number; clear?: number[] }> = ({ t, n = 2600, clear }) => {
  const texF = React.useMemo(() => skelTex(true), []), texB = React.useMemo(() => skelTex(false), []);
  const pts = React.useMemo(() => {
    const front: number[][] = [], back: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = rnd(i * 3 + 1) * Math.PI * 2, rr = 2.9 + Math.pow(rnd(i * 7 + 2), 0.75) * 58;
      const x = Math.cos(a) * rr * 1.15, z = -1 + Math.sin(a) * rr * 0.9;
      if (z > 3 && Math.abs(x) < 1.4) continue;
      if (z > 16) continue;
      if (clear && x > clear[0] && x < clear[1] && z > clear[2] && z < clear[3]) continue;
      if (z > 1.0 && z < 8.0 && Math.abs(x) < 6.2) continue;   // the near rows are the crisp 2D kneelers (no low-res cards near the lens)
      const s = 0.95 + rnd(i * 11) * 0.2;
      (z > -1 ? back : front).push([x, cemY(x, z), z, s, rnd(i * 13)]);
    }
    return { front, back };
  }, [n, clear ? clear.join() : ""]);
  return <><Inst list={pts.front} tex={texF} t={t} /><Inst list={pts.back} tex={texB} t={t} /></>;
};
/** aged gravestones: rounded tablet, cross, obelisk, flat-top slab, ring cross; moss-green / grey / dark / beige stone */
const GCOL = ["#8E9A92", "#7E8898", "#5A6070", "#A8A08E", "#93A08C", "#6E7484"];
const Grave: React.FC<{ p: V3; k: number; e?: boolean; sc?: number }> = ({ p, k, e = true, sc = 1 }) => {
  const col = GCOL[k % GCOL.length], tilt = (rnd(k * 5) - 0.5) * 0.2, kind = Math.floor(rnd(k * 17) * 5);
  return (
    <group position={p} rotation={[0, (rnd(k * 9) - 0.5) * 0.3, tilt]} scale={sc}>
      {kind === 0 && <><B p={[0, 0.34, 0]} s={[0.56, 0.68, 0.14]} c={col} e={e} /><mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.14, 18, 1, false, 0, Math.PI]} /><meshLambertMaterial color={col} /></mesh></>}
      {kind === 1 && <><B p={[0, 0.52, 0]} s={[0.14, 1.04, 0.14]} c={col} e={e} /><B p={[0, 0.76, 0]} s={[0.56, 0.13, 0.13]} c={col} e={e} /></>}
      {kind === 2 && <><B p={[0, 0.12, 0]} s={[0.5, 0.24, 0.5]} c={col} e={e} /><mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.07, 0.17, 1.2, 4]} /><meshLambertMaterial color={col} /></mesh><mesh position={[0, 1.5, 0]}><coneGeometry args={[0.1, 0.18, 4]} /><meshLambertMaterial color={col} /></mesh></>}
      {kind === 3 && <><B p={[0, 0.42, 0]} s={[0.62, 0.84, 0.16]} c={col} e={e} /><B p={[0, 0.88, 0]} s={[0.7, 0.08, 0.2]} c={col} e={e} /></>}
      {kind === 4 && <><B p={[0, 0.5, 0]} s={[0.13, 1.0, 0.13]} c={col} e={e} /><B p={[0, 0.74, 0]} s={[0.5, 0.12, 0.12]} c={col} e={e} /><mesh position={[0, 0.74, 0]}><torusGeometry args={[0.16, 0.035, 6, 18]} /><meshLambertMaterial color={col} /></mesh></>}
      <mesh position={[0.18, 0.04, 0.09]} scale={[0.16, 0.06, 0.1]}><sphereGeometry args={[1, 8, 6]} /><meshLambertMaterial color="#4E6A40" /></mesh>
    </group>
  );
};
const DeadTree: React.FC<{ p: V3; k: number; sc?: number; c?: string }> = ({ p, k, sc = 1, c = "#22243a" }) => (
  <group position={p} scale={sc}>
    <C p={[0, 1.4, 0]} r={0.2} r2={0.12} h={2.8} c={c} e={false} />
    {[0, 1, 2, 3, 4].map((i) => { const a = (i - 2) * 0.55 + (rnd(k * 7 + i) - 0.5) * 0.3, y = 1.8 + i * 0.28, L = 1.3 - i * 0.12;
      return <group key={i}><mesh position={[Math.sin(a) * L * 0.5, y + Math.cos(a) * L * 0.5, 0]} rotation={[0, 0, -a]}><cylinderGeometry args={[0.03, 0.08, L, 6]} /><meshLambertMaterial color={c} /></mesh>
        <mesh position={[Math.sin(a) * L * 0.95 + 0.15, y + Math.cos(a) * L * 0.95 + 0.1, 0]} rotation={[0, 0, -a - 0.7]}><cylinderGeometry args={[0.01, 0.03, L * 0.45, 5]} /><meshLambertMaterial color={c} /></mesh></group>; })}
  </group>
);
const FogBand: React.FC<{ z: number; y: number; w: number; t: number; k: number; o?: number; c?: string }> = ({ z, y, w, t, k, o = 0.22, c = "#9AAEE0" }) => {
  const tx = React.useMemo(() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d")!; g.filter = "blur(10px)";
    for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(20 + i * 28, 34 + Math.sin(i * 2.1) * 6, 30, 12, 0, 0, Math.PI * 2); g.fill(); }
    const t2 = new THREE.CanvasTexture(cv); t2.wrapS = THREE.RepeatWrapping; return t2; }, []);
  tx.offset.x = (t * 0.012 + k * 0.3) % 1;
  return <mesh position={[0, y, z]}><planeGeometry args={[w, 1.6, 8, 1]} /><meshBasicMaterial map={tx} color={c} transparent opacity={o} depthWrite={false} toneMapped={false} /></mesh>;
};
const gableShape = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return s; };
/** small stone chapel with an orange tile roof + belfry (set4 sheet) */
const Chapel: React.FC<{ p: V3; night?: boolean }> = ({ p, night }) => {
  const roofGeo = React.useMemo(() => { const g = new THREE.ExtrudeGeometry(gableShape(5, 2), { depth: 6.4, bevelEnabled: false }); g.translate(0, 0, -3.2); return g; }, []);
  const roofC = night ? "#7A4434" : "#C8643C";
  return (
    <group position={p}>
      <TB p={[0, 1.8, 0]} s={[4.2, 3.6, 6]} t="brick" k={1.4} />
      <mesh geometry={roofGeo} position={[0, 3.6, 0]}><meshLambertMaterial color={roofC} /></mesh>
      <TB p={[0, 5.6, 2.4]} s={[1.3, 1.6, 1.3]} t="brick" k={1.2} />
      <mesh position={[0, 6.9, 2.4]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.05, 1.3, 4]} /><meshLambertMaterial color={roofC} /></mesh>
      <B p={[0, 1.1, 3.04]} s={[1.2, 2.2, 0.08]} c="#5A3A24" />
      {[-1.3, 1.3].map((x) => <Emit key={x} p={[x, 2.2, 3.03]} s={[0.5, 0.9]} c={night ? "#FFD898" : "#3A4250"} />)}
    </group>
  );
};

/** grave 1 of row one (Agnes Mott, seamstress) */
export const AGNES: V3 = [3.8, 0, 2.6];
export const CemeterySet: React.FC<{ cam: SetCam; t?: number; field?: boolean; rain?: boolean; fresh?: boolean; dusk?: boolean; chapelNear?: V3; blank?: boolean; agnes?: boolean; ladder?: boolean; third?: string; gate?: boolean; torches?: [number, number][]; hands?: [number, number]; redMoon?: boolean; fieldClear?: number[] }> = ({ cam, t = 0, field = true, rain, fresh, dusk, chapelNear, blank, agnes, ladder, third, gate, torches, hands, redMoon, fieldClear }) => {
  const geo = React.useMemo(() => { const g = new THREE.PlaneGeometry(140, 120, 120, 100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -30);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, cemY(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; }, []);
  const graves = React.useMemo(() => Array.from({ length: 230 }, (_, k) => { const x = (rnd(k * 3 + 7) - 0.5) * 54, z = 10 - rnd(k * 5 + 3) * 46; return [x, z] as [number, number]; })
    .filter(([x, z]) => Math.hypot(x, z + 1) > 3.2 && !(z > 2 && Math.abs(x) < 1.8) && !(fresh && Math.abs(x) < 6 && z > -1 && z < 8) && !(chapelNear && Math.hypot(x - chapelNear[0], z - chapelNear[2] - 2) < 7)), [fresh, chapelNear?.[0]]);
  return (
    <InkW.Provider value={0.02}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * (rain ? 0.75 : 0.55)} color={rain ? "#c4ccd8" : "#aebcff"} /></SetLights>
      <color attach="background" args={[rain ? "#6A7482" : dusk ? "#F0B870" : "#0e1430"]} />
      {rain && <>{/* overcast rain sky: low grey cloud bands, no moon */}{["#5E6876", "#6A7482", "#76808C", "#828C96"].map((c, k) => <mesh key={"rs" + k} position={[0, 30 - k * 8, -100]}><planeGeometry args={[400, 8.4]} /><meshBasicMaterial color={c} fog={false} /></mesh>)}</>}
      {dusk && <>{/* golden dusk: warm bands, a low sun on the horizon (gold, never red) */}{["#5A5E9A", "#9A88A8", "#D8A888", "#F0B870", "#FFD89A"].map((c, k) => <mesh key={"ds" + k} position={[0, 34 - k * 8, -100]}><planeGeometry args={[400, 8.4]} /><meshBasicMaterial color={c} fog={false} /></mesh>)}
        <mesh position={[-40, 5, -99]}><circleGeometry args={[5, 40]} /><meshBasicMaterial color="#FFF0C0" toneMapped={false} fog={false} /></mesh></>}
      {chapelNear && <group position={[chapelNear[0], cemY(chapelNear[0], chapelNear[2]), chapelNear[2]]}><Chapel p={[0, 0, 0]} night={!dusk} />
        {[0, 1, 2].map((i) => <TB key={"cs" + i} p={[0, 0.1 + i * 0.2 - 0.1, 3.95 - i * 0.32]} s={[2.4 - i * 0.2, 0.2 + i * 0.2, 0.34 + i * 0.0]} t="stone" k={1} c="#9A9AA6" />)}
        {ladder && <group position={[-2.45, 0, -1.2]} rotation={[0, 0, -0.16]}>{/* a wooden ladder leaning on the side wall up to the eaves */}
          {[-0.28, 0.28].map((z) => <B key={"lr" + z} p={[0, 1.95, z]} s={[0.08, 3.9, 0.08]} c="#6A4A30" />)}
          {Array.from({ length: 10 }, (_, i) => <B key={"lg" + i} p={[0, 0.3 + i * 0.37, 0]} s={[0.06, 0.06, 0.56]} c="#7A5A3A" />)}</group>}</group>}
      {agnes && <group position={[AGNES[0], cemY(AGNES[0], AGNES[2]), AGNES[2]]} rotation={[0.1, 0.25, -0.12]}>{/* grave 1, row one: small, leaning, mossy */}
        <TB p={[0, 0.42, 0]} s={[0.62, 0.84, 0.16]} t="stone" k={1} c="#8E968A" />
        {[[-0.15, 0.6], [0.12, 0.3], [0.2, 0.72], [-0.2, 0.25]].map(([x, y], i) => <mesh key={"am" + i} position={[x, y, 0.085]}><circleGeometry args={[0.1 + (i % 2) * 0.05, 12]} /><meshLambertMaterial color="#4E6A34" /></mesh>)}</group>}
      {fresh && <group>{/* Mara + Rowan: two fresh mounds of dark earth with new pale headstones */}
        {[["MARA", -0.75], ["ROWAN", 0.75], ...(third ? [[third, 2.25]] : blank ? [["", 2.25]] : [])].map(([nm, x]) => <group key={nm as string} position={[x as number, cemY(x as number, 0.3), 0.3]}>
          {nm !== "" && <mesh position={[0, 0.02, -1.15]} scale={[0.55, 0.22, 1.0]}><sphereGeometry args={[1, 20, 12]} /><meshLambertMaterial color="#3A2E28" /></mesh>}
          <TB p={[0, 0.5, -0.1]} s={[0.62, 1.0, 0.16]} t="stone" k={1} c="#C8CCD4" />
          {nm !== "" && <mesh position={[0, 0.58, -0.185]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.5, 0.26]} /><meshLambertMaterial map={nameTex(nm as string)} /></mesh>}
          {nm !== "" && [0, 1, 2].map((i) => <mesh key={i} position={[-0.25 + i * 0.25, 0.25, -1.5]} rotation={[-0.3, Math.PI, 0]}><circleGeometry args={[0.05, 8]} /><meshLambertMaterial color="#E8E4F0" /></mesh>)}
        </group>)}</group>}
      {!rain && !dusk && <>{/* the moon: cold silver-blue, never red; craters; stars */}
      <mesh position={[-10, 16, -95]}><circleGeometry args={[4.6, 48]} /><meshBasicMaterial color={redMoon ? "#C8303A" : "#E8EEFF"} toneMapped={false} fog={false} /></mesh>
      <mesh position={[-11.2, 16.8, -94.9]}><circleGeometry args={[0.9, 20]} /><meshBasicMaterial color="#CBD4EE" toneMapped={false} fog={false} /></mesh>
      <mesh position={[-8.4, 14.9, -94.9]}><circleGeometry args={[0.6, 20]} /><meshBasicMaterial color="#D2DAF0" toneMapped={false} fog={false} /></mesh>
      <mesh position={[-10, 16, -95.3]}><circleGeometry args={[9.5, 48]} /><meshBasicMaterial color="#6E84C8" transparent opacity={0.25} toneMapped={false} fog={false} /></mesh>
      {Array.from({ length: 60 }, (_, k) => <mesh key={"st" + k} position={[(rnd(k * 3) - 0.5) * 220, 18 + rnd(k * 5) * 40, -110]}><circleGeometry args={[0.12 + rnd(k) * 0.12, 6]} /><meshBasicMaterial color="#E8ECFF" toneMapped={false} fog={false} /></mesh>)}</>}
      <mesh geometry={geo}><meshLambertMaterial map={tex("grass", 40, 34)} color="#7A8CA0" /></mesh>
      {/* gravel walks */}
      <mesh position={[0, 0.03, 7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.5, 10]} /><meshLambertMaterial color="#5A5E6A" /></mesh>
      {Array.from({ length: 22 }, (_, k) => { const x = -26 + k * 2.5; return <mesh key={"pa" + k} position={[x, cemY(x, 4.6) + 0.03, 4.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.6, 1.2]} /><meshLambertMaterial color="#565A66" /></mesh>; })}
      <mesh position={[0, 0.02, -1]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.3, 40]} /><meshLambertMaterial color="#3E4656" transparent opacity={0.6} /></mesh>
      {graves.map(([x, z], k) => <Grave key={k} p={[x, cemY(x, z), z]} k={k} e={z > -14} />)}
      {/* Stone One: the broken stone crown behind the mound */}
      <group position={[0, cemY(0, -4.5), -4.5]}><TB p={[0, 1.0, 0]} s={[1.3, 2.0, 0.5]} t="stone" k={1} c="#9AA4B8" />{[-0.5, -0.17, 0.17, 0.5].map((x, i) => <B key={i} p={[x, 2.2 - (i % 2) * 0.12, 0]} s={[0.22, 0.4, 0.5]} c="#7A8296" />)}</group>
      {/* iron lamp posts along the walks (cold-white, small) */}
      {[[-3.2, 4.6], [3.2, 4.6], [-9, 4.6], [9, 4.6], [-1.1, 9.5], [1.1, 9.5]].map(([x, z], k) => <group key={"lp" + k} position={[x, cemY(x, z), z]}><C p={[0, 1.1, 0]} r={0.05} h={2.2} c="#16182a" e={false} />
        <B p={[0, 2.3, 0]} s={[0.2, 0.28, 0.2]} c="#1a1c2c" e={false} /><Emit p={[0, 2.3, 0.105]} s={[0.13, 0.2]} c="#E8ECFF" /></group>)}
      {Array.from({ length: 24 }, (_, k) => { const x = -23 + k * 2; return <B key={"fp" + k} p={[x, cemY(x, 12) + 0.6, 12]} s={[0.07, 1.2, 0.07]} c="#1a1c2a" e={false} />; })}
      <B p={[0, cemY(0, 12) + 1.1, 12]} s={[48, 0.06, 0.06]} c="#1a1c2a" e={false} />
      <Chapel p={[9, cemY(9, -40), -40]} night />
      {hands && Array.from({ length: 50 }, (_, k) => { const r = (n: number) => rnd(k * 9.7 + n), x = -6.5 + r(1) * 13, z = 1.2 + r(2) * 9.5;
        if (Math.abs(x - 0.4) < 0.7 && z > 3 && z < 5.5) return null;
        if (fieldClear && x > fieldClear[0] && x < fieldClear[1] && z > fieldClear[2] && z < fieldClear[3]) return null;
        const h = 1.15 * ss((t - hands[0] - r(3) * 1.2) / 0.45) * (1 - ss((t - hands[1] - r(4) * 0.6) / 0.9)); if (h < 0.01) return null;
        const sw = Math.sin(t * 3 + k) * 0.15;
        return <group key={"ha" + k} position={[x, cemY(x, z) - 1.15 + h, z]} rotation={[sw, r(5) * 6, sw * 0.6]}>
          <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.035, 0.045, 1.1, 6]} /><meshLambertMaterial color="#ECE6D6" /></mesh>
          <mesh position={[0, 1.12, 0]}><sphereGeometry args={[0.06, 8, 6]} /><meshLambertMaterial color="#ECE6D6" /></mesh>
          {[-0.06, -0.02, 0.02, 0.06].map((fx, i) => <mesh key={i} position={[fx, 1.24 + (i % 2) * 0.03, 0]} rotation={[0, 0, fx * 3]}><cylinderGeometry args={[0.012, 0.014, 0.2, 5]} /><meshLambertMaterial color="#E2DACA" /></mesh>)}
          <mesh position={[0, 0.01 - h + 1.15, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.32, 12]} /><meshBasicMaterial color="#1E1812" transparent opacity={0.7} depthWrite={false} /></mesh></group>; })}
      {gate && <group position={[0, cemY(0, 12), 12]}>{/* the cemetery gate on the walk: two stone pillars, iron leaves swung open */}
        {[-1.05, 1.05].map((x) => <group key={"gp" + x}><TB p={[x, 1.2, 0]} s={[0.5, 2.4, 0.5]} t="stone" k={1} c="#8E94A4" /><B p={[x, 2.5, 0]} s={[0.62, 0.2, 0.62]} c="#6E7484" /></group>)}
        {[-1, 1].map((sd) => <group key={"gl" + sd} position={[sd * 0.8, 0, 0]} rotation={[0, sd * 1.25, 0]}>
          {Array.from({ length: 5 }, (_, i) => <B key={i} p={[-sd * (0.08 + i * 0.16), 0.95, 0]} s={[0.04, 1.8, 0.04]} c="#1a1c2a" e={false} />)}
          <B p={[-sd * 0.4, 1.7, 0]} s={[0.78, 0.05, 0.05]} c="#1a1c2a" e={false} /><B p={[-sd * 0.4, 0.3, 0]} s={[0.78, 0.05, 0.05]} c="#1a1c2a" e={false} /></group>)}</group>}
      {torches && torches.map(([x, z], k) => { const f = 1 + 0.14 * Math.sin(t * 11 + k * 2.1) + 0.08 * Math.sin(t * 23 + k); return <group key={"to" + k} position={[x, cemY(x, z), z]}>
        <C p={[0, 1.1, 0]} r={0.035} h={2.2} c="#4A2E1A" seg={6} e={false} />
        <mesh position={[0, 2.3, 0]} scale={[0.11 * f, 0.26 * f, 0.11]}><coneGeometry args={[1, 1.6, 10]} /><meshBasicMaterial color="#FF9A30" toneMapped={false} /></mesh>
        <mesh position={[0, 2.25, 0]} scale={[0.06 * f, 0.13 * f, 0.06]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#FFE08A" toneMapped={false} /></mesh>
        <mesh position={[0, 2.25, 0]}><sphereGeometry args={[0.55, 12, 10]} /><meshBasicMaterial color="#FF9040" transparent opacity={0.16} depthWrite={false} toneMapped={false} /></mesh></group>; })}
      {[[-11, -9, 1.3], [12, -12, 1.5], [-20, -24, 2], [19, -30, 2.2], [-6, -34, 1.8], [7, 4, 1.1], [-15, 2, 1.2]].map(([x, z, s], k) => <DeadTree key={"dt" + k} p={[x, cemY(x, z), z]} k={k} sc={s} />)}
      {field && <SkelField t={t} clear={fieldClear} />}
      {[-6, -14, -24, 4].map((z, k) => <FogBand key={"fg" + k} z={z} y={cemY(0, z) + 0.45} w={90} t={t} k={k} o={k === 3 ? 0.12 : 0.2} />)}
      <LightDecal p={[0, cemY(0, -1) + 0.03, -1]} size={[5, 5]} color={[170, 196, 255]} strength={0.35 * decalK(useRig())} kind="patch" rot={[-Math.PI / 2, 0, 0]} />
    </InkW.Provider>
  );
};

// ------------------------------------------------------------------ Hollowmere by day (set1 sheet)
const SKY_DAY = ["#7AA4D8", "#94B8E2", "#B2CCEA", "#D6E4F2"];
const Sky: React.FC = () => useRig()?.sky ? null : <>{SKY_DAY.map((c, k) => <mesh key={k} position={[0, 34 - k * 9, -120]}><planeGeometry args={[420, 9.4, 120, 16]} /><meshBasicMaterial color={c} /></mesh>)}</>;
const textTex = (lines: string[], w = 512, h = 128, bg = "#3a2416", fg = "#F2D58A", font = 64) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.font = `bold ${font}px Poppins, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * font * 1.05));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const TEXC: Record<string, THREE.Texture> = {};
const nameTex = (nm: string) => (TEXC[nm] = TEXC[nm] ?? textTex([nm], 512, 256, "#C8CCD4", "#2A2A34", 150));
const Sign: React.FC<{ p: V3; s: [number, number]; lines: string[]; rotY?: number; font?: number }> = ({ p, s, lines, rotY = 0, font }) => {
  const tx = React.useMemo(() => textTex(lines, 512, Math.round(512 * s[1] / s[0]), undefined, undefined, font), [lines.join("|"), s[0], s[1], font]);
  return <group position={p} rotation={[0, rotY, 0]}><mesh position={[0, 0, -0.03]}><boxGeometry args={[s[0] + 0.08, s[1] + 0.08, 0.05]} /><meshLambertMaterial color="#1c100c" /></mesh><mesh><planeGeometry args={s} /><meshLambertMaterial map={tx} /></mesh></group>;
};
const STRIPE_C: Record<string, string> = { stripeR: "#C8343E", stripeG: "#3E7A5A", stripeB: "#3E5A9A" };
/** striped canvas awning sloping out from a wall (local +z = out) with a scalloped edge */
const Awning: React.FC<{ p: V3; w: number; stripe: string; rotY?: number; d?: number }> = ({ p, w, stripe, rotY = 0, d = 0.9 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[0.42, 0, 0]} position={[0, -0.18, d / 2]}><mesh><boxGeometry args={[w, 0.05, d, sg(w), 1, 1]} /><meshLambertMaterial map={tex(stripe, w / 0.9, 1)} /><Edges color={EDGE} threshold={20} /></mesh></group>
    {Array.from({ length: Math.round(w / 0.3) }, (_, i) => <mesh key={i} position={[-w / 2 + 0.15 + i * 0.3, -0.44, d * 0.92]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.15, 3]} /><meshLambertMaterial color={i % 2 ? "#F4EEE4" : STRIPE_C[stripe]} side={2} /></mesh>)}
  </group>
);
/**
 * Hollowmere townhouse: plaster or stone ground floor, jettied half-timbered upper floor, blue slate roof (ridge along the street),
 * chimney with smoke, framed windows with shutters + flower boxes, door, optional shop front (striped awning, glowing window).
 * Centre p, length w along z, facade faces the street (x toward 0): side = -1 for the left row, +1 for the right row.
 */
type HouseOpt = { shop?: string; glow?: string; smoke?: boolean; stone?: boolean; tint?: string };
const ZHouse: React.FC<{ p: V3; w: number; side: 1 | -1; k: number; t: number; o?: HouseOpt }> = ({ p, w, side, k, t, o = {} }) => {
  const fx = -side, d = 3.0, beam = "#4A3020", shut = ["#3E5A7A", "#4A6A4A", "#7A3A30", "#3E5A7A"][k % 4], tint = o.tint ?? ["#FFFFFF", "#F6EEE2", "#FFF8EE", "#EEE8E4"][k % 4];
  const F1 = fx * (d / 2 + 0.01), F2 = fx * (d / 2 + 0.31);
  return (
    <group position={p}>
      <TB p={[0, 1.6, 0]} s={[d, 3.2, w]} t={o.stone ? "stone" : "plaster"} k={o.stone ? 1.6 : 2.2} c={tint} />
      <TB p={[fx * 0.3, 4.55, 0]} s={[d + 0.6, 2.7, w + 0.1]} t="plaster" k={2.2} c={tint} />
      <SlateRoof p={[fx * 0.3, 5.9, 0]} w={w + 0.5} d={d + 1.4} h={2.1} />
      <TB p={[-fx * 0.6, 7.6, w * 0.28]} s={[0.6, 1.9, 0.6]} t="brick" k={0.8} />
      <B p={[-fx * 0.6, 8.6, w * 0.28]} s={[0.72, 0.12, 0.72]} c="#5A5660" />
      {o.smoke !== false && <Smoke p={[-fx * 0.6, 8.8, w * 0.28]} t={t} k={k} />}
      {/* half-timbering + windows on the upper facade */}
      <group position={[F2, 0, 0]}>
        {[-w / 2 + 0.07, -w / 6, w / 6, w / 2 - 0.07].map((z, i) => <B key={"ub" + i} p={[fx * 0.02, 4.55, z]} s={[0.05, 2.7, 0.14]} c={beam} e={false} />)}
        <B p={[fx * 0.02, 3.25, 0]} s={[0.06, 0.16, w + 0.1]} c={beam} e={false} /><B p={[fx * 0.02, 5.85, 0]} s={[0.06, 0.14, w + 0.1]} c={beam} e={false} />
        {[-1, 1].map((sd) => <B key={"br" + sd} p={[fx * 0.02, 4.55, sd * w / 3]} s={[0.05, 2.6, 0.12]} c={beam} e={false} rot={[sd * 0.55, 0, 0]} />)}
        {[-1, 1].map((sd) => <group key={"w" + sd}><Win p={[fx * 0.05, 4.7, sd * w * 0.25]} w={0.75} h={0.95} rotY={fx * Math.PI / 2} shut={shut} glow={o.glow ? "#FFE6A8" : "#EAF0F2"} />
          <B p={[fx * 0.18, 4.08, sd * w * 0.25]} s={[0.22, 0.18, 0.9]} c="#6A4A30" />
          {[0, 1, 2, 3].map((i) => <mesh key={i} position={[fx * 0.26, 4.22, sd * w * 0.25 - 0.33 + i * 0.22]}><sphereGeometry args={[0.07, 8, 6]} /><meshLambertMaterial color={["#E85A7A", "#F2D24A", "#F4F0EC", "#D84A4A"][(i + k) % 4]} /></mesh>)}</group>)}
      </group>
      {/* ground floor: corner posts, door, shop window or small window */}
      <group position={[F1, 0, 0]}>
        {[-w / 2 + 0.08, w / 2 - 0.08].map((z, i) => <B key={"vb" + i} p={[fx * 0.02, 1.6, z]} s={[0.06, 3.2, 0.16]} c={beam} e={false} />)}
        <group position={[fx * 0.02, 0, -w / 4]} rotation={[0, fx * Math.PI / 2, 0]}><B p={[0, 1.05, 0]} s={[1.05, 2.15, 0.06]} c="#3A2418" /><B p={[0, 1.0, 0.04]} s={[0.9, 2.0, 0.05]} c={["#5A3A24", "#4A5A6A", "#6A3A2A"][k % 3]} />
          <mesh position={[0.3, 1.0, 0.08]}><sphereGeometry args={[0.04, 8, 6]} /><meshLambertMaterial color="#C8A040" /></mesh>{[0.5, 1.5].map((y) => <B key={y} p={[0, y, 0.075]} s={[0.86, 0.05, 0.02]} c="#2A1A12" e={false} />)}</group>
        {o.shop ? <Win p={[fx * 0.03, 1.45, w / 4]} w={1.5} h={1.05} rotY={fx * Math.PI / 2} glow={o.glow ?? "#FFE2A0"} />
          : <Win p={[fx * 0.03, 1.6, w / 4]} w={0.8} h={0.9} rotY={fx * Math.PI / 2} shut={shut} />}
        {o.shop && <Awning p={[fx * 0.02, 2.55, w / 4]} w={1.9} stripe={o.shop} rotY={fx * Math.PI / 2} />}
      </group>
    </group>
  );
};
/** bone obelisk monument in the square (set1 sheet): stepped octagonal base, tapered stone needle, four bone-white skull orbs */
const Obelisk: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <C p={[0, 0.22, 0]} r={1.35} h={0.44} c="#B4AEA4" seg={8} />
    <C p={[0, 0.6, 0]} r={0.95} h={0.34} c="#C2BCB2" seg={8} />
    <C p={[0, 2.7, 0]} r={0.36} r2={0.14} h={3.9} c="#C8C2B8" seg={4} />
    <mesh position={[0, 4.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.2, 0.36, 4]} /><meshLambertMaterial color="#D8D2C8" /></mesh>
    {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; return <group key={i} position={[Math.cos(a) * 0.62, 1.02, Math.sin(a) * 0.62]}>
      <mesh><sphereGeometry args={[0.24, 16, 12]} /><meshLambertMaterial color="#F2EEE6" /></mesh><mesh scale={1.08}><sphereGeometry args={[0.24, 16, 12]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh></group>; })}
  </group>
);
/** the Bone Rite hall facade + clock tower with belfry. clock = hours (float), doors 0..1 open */
const HallFront: React.FC<{ z: number; clock: number; doors: number; t: number }> = ({ z, clock, doors, t }) => {
  const hA = ((clock % 12) / 12) * Math.PI * 2, mA = ((clock % 1)) * Math.PI * 2, bell = Math.sin(t * 5) * 0.25 * Math.max(0, 1 - Math.abs(clock - 12.0) * 30);
  return (
    <group position={[0, 0, z]}>
      <TB p={[0, 3.6, 0]} s={[13, 7.2, 2]} t="stone" k={1.8} />
      <SlateRoof p={[0, 7.2, 0]} w={13.6} d={3.0} h={1.8} axis="x" />
      {[-5.2, -3, 3, 5.2].map((x) => <group key={x}><Win p={[x, 4.4, 1.03]} w={0.95} h={1.8} glow="#F2DEA8" /><mesh position={[x, 5.38, 1.04]}><circleGeometry args={[0.56, 20, 0, Math.PI]} /><meshLambertMaterial color="#8E8678" /></mesh></group>)}
      {/* grand doors swinging open into the warm inside + carved skull keystone */}
      <TB p={[0, 2.1, 1.06]} s={[3.6, 4.2, 0.14]} t="stone" k={1} c="#D8D0C4" />
      <mesh position={[0, 1.75, 1.14]}><planeGeometry args={[2.7, 3.5]} /><meshBasicMaterial color="#FFB868" toneMapped={false} /></mesh>
      {[-1, 1].map((sd) => <group key={sd} position={[sd * 1.35, 1.75, 1.17]} rotation={[0, sd * doors * 1.6, 0]}><B p={[-sd * 0.675, 0, 0]} s={[1.35, 3.5, 0.1]} c="#6A4228" />
        {[-0.6, -0.2, 0.2, 0.6].map((x) => <B key={"pl" + x} p={[-sd * 0.675 + x * 0.9, 0, 0.055]} s={[0.025, 3.4, 0.01]} c="#4A2E1C" e={false} />)}
        {[1.0, -1.0].map((y) => <B key={y} p={[-sd * 0.675, y, 0.07]} s={[1.3, 0.12, 0.03]} c="#26201C" e={false} />)}<mesh position={[-sd * 1.1, 0, 0.09]}><torusGeometry args={[0.12, 0.03, 6, 16]} /><meshLambertMaterial color="#9A8A5A" /></mesh></group>)}
      <group position={[0, 4.0, 1.15]}><mesh><circleGeometry args={[0.36, 24]} /><meshLambertMaterial color="#EEE8DA" /></mesh>{[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.03, 0.01]}><circleGeometry args={[0.08, 12]} /><meshBasicMaterial color="#1c1424" /></mesh>)}</group>
      {/* red Vane banners on the facade */}
      {[-6.1, 6.1, -1.95, 1.95].map((x) => { const big = Math.abs(x) > 3; return <group key={"bn" + x}><B p={[x, big ? 4.6 : 5.6, 1.08]} s={[0.8, big ? 3.0 : 1.6, 0.04]} c="#A8242E" e={false} />
        <mesh position={[x, big ? 4.9 : 5.8, 1.11]}><circleGeometry args={[0.2, 18]} /><meshBasicMaterial color="#EAE4D2" /></mesh></group>; })}
      {[0, 1, 2].map((i) => <TB key={i} p={[0, 0.1 + i * 0.2, 1.6 + 0.8 - i * 0.35]} s={[5 - i * 0.5, 0.2, 1.0]} t="stone" k={1} c="#D0C8BC" />)}
      {/* clock tower + open belfry with the bell + slate spire */}
      <TB p={[0, 10.6, -0.2]} s={[3.2, 7.2, 3.2]} t="stone" k={1.6} />
      <B p={[0, 14.3, -0.2]} s={[3.6, 0.3, 3.6]} c="#9A9284" />
      {[[-1.35, -1.55], [1.35, -1.55], [-1.35, 1.15], [1.35, 1.15]].map(([x, zz], i) => <B key={"bp" + i} p={[x, 15.4, zz]} s={[0.4, 2.0, 0.4]} c="#B0A898" />)}
      <B p={[0, 16.5, -0.2]} s={[3.6, 0.3, 3.6]} c="#9A9284" />
      <group position={[0, 16.2, -0.2]} rotation={[bell, 0, 0]}><mesh position={[0, -0.62, 0]}><cylinderGeometry args={[0.32, 0.62, 0.9, 20, 1, true]} /><meshLambertMaterial color="#D8A832" side={2} /></mesh>
        <mesh position={[0, -0.17, 0]}><sphereGeometry args={[0.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#D8A832" /></mesh></group>
      <mesh position={[0, 18.35, -0.2]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.6, 3.4, 4]} /><meshLambertMaterial map={tex("slate", 1.5, 1.5)} /></mesh>
      <group position={[0, 11.6, 1.42]}>
        <mesh><circleGeometry args={[1.15, 40]} /><meshLambertMaterial color="#F4EEDC" /></mesh>
        <mesh position={[0, 0, -0.01]}><circleGeometry args={[1.3, 40]} /><meshLambertMaterial color="#2a2030" /></mesh>
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0.01]} rotation={[0, 0, -a]}><planeGeometry args={[0.07, i % 3 ? 0.14 : 0.26]} /><meshBasicMaterial color="#2a2030" /></mesh>; })}
        <mesh position={[Math.sin(hA) * 0.28, Math.cos(hA) * 0.28, 0.02]} rotation={[0, 0, -hA]}><planeGeometry args={[0.1, 0.6]} /><meshBasicMaterial color="#1c1424" /></mesh>
        <mesh position={[Math.sin(mA) * 0.42, Math.cos(mA) * 0.42, 0.03]} rotation={[0, 0, -mA]}><planeGeometry args={[0.06, 0.86]} /><meshBasicMaterial color="#1c1424" /></mesh>
        <mesh position={[0, 0, 0.04]}><circleGeometry args={[0.07, 12]} /><meshBasicMaterial color="#C9A24A" /></mesh>
      </group>
    </group>
  );
};
/** a string line between two points with small hanging lanterns or pennants */
const StringLine: React.FC<{ a: V3; b: V3; t: number; k: number; kind?: "lamps" | "flags" }> = ({ a, b, t, k, kind = "flags" }) => {
  const n = 9, sag = 0.5, seg = 12;
  const pt = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * sag + Math.sin(t * 1.6 + k) * 0.02, a[2] + (b[2] - a[2]) * u];
  return <group>
    {Array.from({ length: seg }, (_, i) => { const p0 = pt(i / seg), p1 = pt((i + 1) / seg), dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dy, dz);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
      return <mesh key={i} position={[(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2]} quaternion={q}><boxGeometry args={[L + 0.02, 0.025, 0.025]} /><meshBasicMaterial color="#2a1a14" /></mesh>; })}
    {Array.from({ length: n }, (_, i) => { const p = pt((i + 1) / (n + 1)); return kind === "lamps"
      ? <mesh key={i} position={[p[0], p[1] - 0.14, p[2]]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#FFE2A0" toneMapped={false} /></mesh>
      : <mesh key={i} position={[p[0], p[1] - 0.2, p[2]]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.24, 3]} /><meshLambertMaterial color={["#EAE4D2", "#3A5A9A", "#C8343E", "#E8C24A"][(i + k) % 4]} side={2} /></mesh>; })}
  </group>;
};
// ------------------------------------------------------------------ instanced kit (hundreds of far houses / crowd figures in a few draw calls)
type InstItem = { p: V3; s: V3; r?: number; c: string };
/** one instanced mesh (any geometry) with per-instance colour + an instanced ink hull behind it */
const IM: React.FC<{ geo: THREE.BufferGeometry; items: InstItem[]; ink?: number; basic?: boolean }> = ({ geo, items, ink = 0.05, basic }) => {
  const a = React.useRef<THREE.InstancedMesh>(null), b = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    items.forEach((it, i) => { e.set(0, it.r ?? 0, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s)); a.current!.setMatrixAt(i, m); a.current!.setColorAt(i, col.set(it.c));
      if (b.current) { m.compose(new THREE.Vector3(it.p[0], it.p[1] - ink * 0.5, it.p[2]), q, new THREE.Vector3(it.s[0] + 2 * ink, it.s[1] + 2 * ink, it.s[2] + 2 * ink)); b.current.setMatrixAt(i, m); } });
    a.current!.instanceMatrix.needsUpdate = true; if (a.current!.instanceColor) a.current!.instanceColor.needsUpdate = true; if (b.current) b.current.instanceMatrix.needsUpdate = true;
  }, [items, ink]);
  if (!items.length) return null;
  return <>
    <instancedMesh ref={a} args={[geo, undefined, items.length]} frustumCulled={false}>{basic ? <meshBasicMaterial /> : <meshLambertMaterial />}</instancedMesh>
    {ink > 0 && <instancedMesh ref={b} args={[geo, undefined, items.length]} frustumCulled={false}><meshBasicMaterial color={INK} side={THREE.BackSide} /></instancedMesh>}
  </>;
};
const GEO: Record<string, THREE.BufferGeometry> = {};
const geoOf = (k: string): THREE.BufferGeometry => {
  if (GEO[k]) return GEO[k];
  let g: THREE.BufferGeometry;
  if (k === "box") { g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); }
  else if (k === "prism") { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.computeVertexNormals(); }
  else if (k === "pyr") { g = new THREE.ConeGeometry(0.72, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); }
  else if (k === "cone") { g = new THREE.ConeGeometry(0.5, 1, 14, 1); g.translate(0, 0.5, 0); }
  else if (k === "cyl") { g = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1); g.translate(0, 0.5, 0); }
  else if (k === "body") { g = new THREE.CylinderGeometry(0.32, 0.5, 1, 10, 1); g.translate(0, 0.5, 0); }
  else if (k === "ball") { g = new THREE.SphereGeometry(0.5, 12, 9); }
  else { g = new THREE.PlaneGeometry(1, 1); }
  GEO[k] = g; return g;
};
const WALLC = ["#F4ECDE", "#EFE4D2", "#E8DCC8", "#F6F0E4", "#E2D6C2", "#D8CCB8", "#C8BCA8", "#EADCC4"];
const ROOFC = ["#4E5C78", "#5A6A86", "#46526C", "#64728E", "#B8643E", "#A85A3A", "#56627E", "#4A566E"];
/** ground height of the town hills (far houses climb them, so the aerial shot reads as a whole town) */
const townY = (x: number, z: number) => (Math.max(0, (-z - 30) * 0.16) + Math.max(0, (Math.abs(x) - 16) * 0.12) + Math.max(0, (z - 22) * 0.1)) * Math.min(1, Math.max(0, (Math.hypot(x, z + 45) - 19) / 7));   // flat where the arena stands
/**
 * Hollowmere beyond the main street: blocks of houses down side lanes, climbing the hills round the hall, a ring wall with
 * round towers, two church towers, a windmill on the north hill. All instanced, so the aerial establishing shot is a real town.
 */
/** the Bone Rite arena seen from the town: a three-storey stone colosseum right behind the hall gatehouse */
const COLZ = -45, COLR = 17;
const ColosseumOutside: React.FC<{ t: number }> = ({ t }) => {
  const d = React.useMemo(() => { const ar: InstItem[] = [], pil: InstItem[] = [];
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 44; i++) { const a = ((i + 0.5) / 44) * Math.PI * 2, x = Math.sin(a) * (COLR + 0.03), z = COLZ + Math.cos(a) * (COLR + 0.03);
      if (lv === 0 && Math.cos(a) > 0.96) continue;   // behind the gatehouse
      ar.push({ p: [x, 1.9 + lv * 4.1, z], s: [1.25, lv === 2 ? 1.6 : 2.6, 1], r: a, c: lv === 2 ? "#3A3036" : "#241c22" });
      const b = (i / 44) * Math.PI * 2; pil.push({ p: [Math.sin(b) * (COLR + 0.12), lv * 4.1, COLZ + Math.cos(b) * (COLR + 0.12)], s: [0.5, 3.6, 0.3], r: b, c: "#E6DCCA" }); }
    return { ar, pil }; }, []);
  const tiers = React.useMemo(() => { const pts = [new THREE.Vector2(COLR - 0.5, 11), new THREE.Vector2(COLR - 4, 8), new THREE.Vector2(9, 2.2), new THREE.Vector2(8.8, 2.2), new THREE.Vector2(8.8, 0.1)]; return new THREE.LatheGeometry(pts, 96); }, []);
  return <group>
    <mesh position={[0, 6.4, COLZ]}><cylinderGeometry args={[COLR, COLR, 12.8, 128, 1, true]} /><meshLambertMaterial map={tex("stone", 70, 5)} color="#EEE4D2" side={THREE.DoubleSide} /></mesh>
    {[0.05, 4.1, 8.2, 12.3].map((y, k) => <mesh key={"cn" + k} position={[0, y, COLZ]}><cylinderGeometry args={[COLR + 0.25, COLR + 0.25, k === 3 ? 0.6 : 0.35, 128, 1, true]} /><meshLambertMaterial color="#D8CCB6" side={THREE.DoubleSide} /></mesh>)}
    <IM geo={geoOf("plane")} items={d.ar} ink={0} basic />
    <IM geo={geoOf("box")} items={d.pil} ink={0.04} />
    <mesh geometry={tiers} position={[0, 0, COLZ]}><meshLambertMaterial map={tex("stone", 40, 4)} color="#E2D8C4" side={THREE.DoubleSide} /><Edges color={EDGE} threshold={30} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, COLZ]}><circleGeometry args={[8.9, 64]} /><meshLambertMaterial color="#E8D8B8" /></mesh>
    {Array.from({ length: 24 }, (_, i) => { const a0 = (i / 24) * Math.PI * 2 + 0.02; return i % 2 ? null : <mesh key={"vl" + i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 13.2, COLZ]}><ringGeometry args={[11, COLR, 6, 1, a0, (Math.PI * 2) / 24 - 0.04]} /><meshLambertMaterial color={i % 4 ? "#A8262E" : "#F2E8D4"} side={2} /></mesh>; })}
    {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, x = Math.sin(a) * (COLR - 0.3), z = COLZ + Math.cos(a) * (COLR - 0.3); return <group key={"cm" + i}>
      <B p={[x, 14.2, z]} s={[0.14, 2.6, 0.14]} c="#5A4030" e={false} />
      <mesh position={[x, 15.3, z]} rotation={[0, a + 0.3 * Math.sin(t * 2 + i), 0]}><planeGeometry args={[1.0, 0.4]} /><meshLambertMaterial color={i % 2 ? "#A8262E" : "#2E3E72"} side={2} /></mesh></group>; })}
  </group>;
};
/** grass hills under the whole town (displaced by townY) */
const TownHills: React.FC = () => {
  const g = React.useMemo(() => { const q = new THREE.PlaneGeometry(300, 260, 150, 130); q.rotateX(-Math.PI / 2); q.translate(0, 0, -30);
    const P = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setY(i, townY(P.getX(i), P.getZ(i)) - 0.02); q.computeVertexNormals(); return q; }, []);
  return <mesh geometry={g}><meshLambertMaterial map={tex("grass", 300 / 3, 260 / 3)} /></mesh>;
};
const TownSprawl: React.FC<{ t: number }> = ({ t }) => {
  const d = React.useMemo(() => {
    const walls: InstItem[] = [], roofs: InstItem[] = [], pyr: InstItem[] = [], chim: InstItem[] = [], wins: InstItem[] = [], doors: InstItem[] = [];
    const keepOut = (x: number, z: number, hw: number) => (Math.abs(x) < 8.6 + hw && z > -13 && z < 9.2)         // main street + its two house rows
      || (Math.abs(x) < 13.4 + hw && z > -28.5 && z < -12) || (Math.abs(x) < 9 + hw && z > -31 && z < -24)    // the square + hall
      || (z > 8.4 && z < 24 && Math.abs(x) < 17) || Math.hypot(x, z + 45) < 19.5 + hw;                       // the graveyard in front, the arena                                                             // the graveyard in front
    let n = 0;
    for (let gz = 20; gz > -78; gz -= 5.4) for (let gx = -58; gx <= 58; gx += 5.0) {
      n++;
      if (Math.abs(gx) % 20 < 2 || Math.abs(gz + 12) % 22 < 2.2) continue;                                     // lanes between blocks
      const r = (i: number) => rnd(n * 7.13 + i);
      if (r(1) < 0.14) continue;
      const x = gx + (r(2) - 0.5) * 1.2, z = gz + (r(3) - 0.5) * 1.2, w = 3.2 + r(4) * 1.4, dd = 3.0 + r(5) * 1.2;
      if (keepOut(x, z, w / 2)) continue;
      const R2 = Math.hypot(x / 1.15, z + 24); if (R2 > 62) continue;                                          // inside the ring wall
      const y = townY(x, z), h = 3.0 + Math.floor(r(6) * 3) * 1.25, rot = r(7) < 0.5 ? 0 : Math.PI / 2;
      const wc = WALLC[Math.floor(r(8) * WALLC.length)], rc = ROOFC[Math.floor(r(9) * ROOFC.length)];
      walls.push({ p: [x, y - 0.9, z], s: [w, h + 0.9, dd], r: rot, c: wc });
      if (r(10) < 0.16) pyr.push({ p: [x, y + h, z], s: [Math.max(w, dd) * 0.98, 1.6 + r(11) * 0.8, Math.max(w, dd) * 0.98], r: rot, c: rc });
      else roofs.push({ p: [x, y + h, z], s: [dd + 0.5, 1.5 + r(11) * 0.9, w + 0.3], r: rot + Math.PI / 2, c: rc });
      if (r(12) < 0.7) chim.push({ p: [x + (r(13) - 0.5) * w * 0.6, y + h + 0.6, z + (r(14) - 0.5) * dd * 0.5], s: [0.45, 1.6, 0.45], r: rot, c: "#8A5A44" });
      // windows on all four faces (dark panes by day, a few warm)
      const cs = Math.cos(rot), sn = Math.sin(rot);
      for (const [fx, fz, fw] of [[0, 1, w], [0, -1, w], [1, 0, dd], [-1, 0, dd]] as [number, number, number][]) {
        const ox = (fx * cs + fz * sn), oz = (-fx * sn + fz * cs), half = fx ? w / 2 : dd / 2, ry = Math.atan2(ox, oz);
        const cols = fw > 3.8 ? [-0.28, 0.28] : [0];
        for (let fl = 0; fl < Math.floor(h / 1.3); fl++) for (const u of cols) {
          const tx = (fz ? 1 : 0) * u * fw, tz = (fx ? 1 : 0) * u * fw;          // along the face, in house space
          const wx = x + ox * (half + 0.02) + tx * cs + tz * sn, wz = z + oz * (half + 0.02) - tx * sn + tz * cs;
          if (fl === 0 && u === cols[0] && r(20 + fx + fz * 2) < 0.6) { doors.push({ p: [wx, y + 0.02, wz], s: [0.7, 1.5, 1], r: ry, c: ["#5A3A24", "#4A5A6A", "#6A3A2A"][Math.floor(r(30) * 3)] }); continue; }
          wins.push({ p: [wx, y + 0.75 + fl * 1.3, wz], s: [0.55, 0.7, 1], r: ry, c: r(40 + fl * 3 + u * 9) < 0.12 ? "#F2D890" : "#3A4A5E" });
        }
      }
    }
    // ring wall with round towers + gate towers on the road in
    const wallSeg: InstItem[] = [], towers: InstItem[] = [], tCaps: InstItem[] = [];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, x = Math.sin(a) * 66 * 1.15, z = -24 + Math.cos(a) * 66; if (z > 30 && Math.abs(x) < 8) continue;
      wallSeg.push({ p: [x, townY(x, z) - 0.5, z], s: [7.4, 3.4, 1.0], r: a + Math.PI / 2, c: "#B8B0A2" });
      if (i % 4 === 0) { towers.push({ p: [x, townY(x, z) - 0.5, z], s: [3.0, 6.4, 3.0], c: "#C2BAAC" }); tCaps.push({ p: [x, townY(x, z) + 5.9, z], s: [3.6, 2.6, 3.6], c: "#4E5C78" }); } }
    return { walls, roofs, pyr, chim, wins, doors, wallSeg, towers, tCaps };
  }, []);
  const sail = t * 0.9;
  return <group>
    <IM geo={geoOf("box")} items={d.walls} ink={0.06} />
    <IM geo={geoOf("prism")} items={d.roofs} ink={0.06} />
    <IM geo={geoOf("pyr")} items={d.pyr} ink={0.06} />
    <IM geo={geoOf("box")} items={d.chim} ink={0.04} />
    <IM geo={geoOf("plane")} items={d.wins} ink={0} basic />
    <IM geo={geoOf("plane")} items={d.doors.map((q) => ({ ...q, p: [q.p[0], q.p[1] + 0.75, q.p[2]] as V3 }))} ink={0} basic />
    <IM geo={geoOf("box")} items={d.wallSeg} ink={0.06} />
    <IM geo={geoOf("cyl")} items={d.towers} ink={0.06} />
    <IM geo={geoOf("cone")} items={d.tCaps} ink={0.06} />
    {/* two church towers + the windmill on the north hill */}
    {([[-24, -44], [27, -38]] as [number, number][]).map(([x, z], k) => { const y = townY(x, z); return <group key={"ct" + k} position={[x, y, z]}>
      <TB p={[0, 5, 0]} s={[3.2, 10, 3.2]} t="stone" k={1.6} /><Win p={[0, 7.6, 1.62]} w={0.9} h={1.6} glow="#3A4A5E" />
      <mesh position={[0, 12.4, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.6, 4.8, 4]} /><meshLambertMaterial map={tex("slate", 1.5, 1.5)} /></mesh>
      <mesh position={[0, 15.1, 0]}><sphereGeometry args={[0.28, 12, 10]} /><meshLambertMaterial color="#D8A832" /></mesh></group>; })}
    <group position={[-8, townY(-8, -62), -62]}>
      <C p={[0, 3.2, 0]} r={2.0} r2={2.6} h={6.4} c="#EDE4D4" seg={16} />
      <mesh position={[0, 7.4, 0]}><coneGeometry args={[2.4, 2.2, 16]} /><meshLambertMaterial color="#6A4A3A" /></mesh>
      <group position={[0, 6.6, 2.3]} rotation={[0, 0, sail]}>{[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
        <B p={[0, 3.2, 0]} s={[0.16, 6.4, 0.12]} c="#5A4030" /><B p={[0.55, 3.6, 0.04]} s={[1.0, 4.6, 0.04]} c="#F2ECDE" /></group>)}</group>
    </group>
  </group>;
};
/** life in the street: hanging trade signs, a fruit + veg stall, crates and sacks, potted plants by the doors, washing lines, a parked hand cart, square market stalls */
const Stall: React.FC<{ p: V3; rotY?: number; stripe: string; k: number }> = ({ p, rotY = 0, stripe, k }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]].map(([x, z], i) => <B key={i} p={[x, 1.1, z]} s={[0.08, 2.2, 0.08]} c="#5A3E28" e={false} />)}
    <mesh position={[0, 2.3, 0]} rotation={[0.18, 0, 0]}><boxGeometry args={[2.0, 0.05, 1.3]} /><meshLambertMaterial map={tex(stripe, 4, 1)} /></mesh>
    <B p={[0, 0.85, 0.1]} s={[1.8, 0.1, 0.8]} c="#8A6040" /><B p={[0, 0.42, 0.45]} s={[1.8, 0.8, 0.06]} c="#6A4A30" />
    {Array.from({ length: 14 }, (_, i) => { const kind = (i + k) % 3, x = -0.75 + (i % 7) * 0.25, z = i < 7 ? -0.1 : 0.25;
      return <mesh key={i} position={[x, 0.98, z]} scale={kind === 1 ? [1.3, 1, 1.3] : 1}><sphereGeometry args={[kind === 2 ? 0.11 : 0.08, 10, 8]} /><meshLambertMaterial color={["#D8343A", "#6AAE4A", "#E8862E"][kind]} /></mesh>; })}
    {[-0.55, 0.55].map((x) => <TB key={x} p={[x, 0.2, -0.75]} s={[0.5, 0.4, 0.4]} t="planks" k={0.6} />)}
  </group>
);
const HangSign: React.FC<{ p: V3; side: 1 | -1; label: string }> = ({ p, side, label }) => (
  <group position={p}>
    <B p={[-side * 0.45, 0.4, 0]} s={[0.9, 0.05, 0.05]} c="#2a2224" e={false} />
    <B p={[-side * 0.18, 0.2, 0]} s={[0.04, 0.4, 0.04]} c="#2a2224" e={false} rot={[0, 0, side * 0.8]} />
    <Sign p={[-side * 0.62, -0.05, 0]} s={[1.0, 0.62]} lines={[label]} font={46} />
    <Sign p={[-side * 0.62, -0.05, -0.02]} s={[1.0, 0.62]} lines={[label]} font={46} rotY={Math.PI} />
  </group>
);
const Washing: React.FC<{ a: V3; b: V3; t: number; k: number }> = ({ a, b, t, k }) => {
  const n = 7, C = ["#F2ECDE", "#6A8ACB", "#E8C24A", "#D86A5A", "#F2ECDE", "#7AAE6A", "#C8A0D8"];
  return <group><StringLine a={a} b={b} t={t} k={k} kind="flags" />
    {Array.from({ length: n }, (_, i) => { const u = (i + 1) / (n + 1), x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * 0.5 - 0.42;
      return <mesh key={i} position={[x, y, z]} rotation={[0, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, 0.04 * Math.sin(t * 2 + i)]}><planeGeometry args={[i % 3 === 1 ? 0.42 : 0.55, i % 3 === 1 ? 0.7 : 0.5]} /><meshLambertMaterial color={C[(i + k) % C.length]} side={THREE.DoubleSide} /></mesh>; })}
  </group>;
};
const Pot: React.FC<{ p: V3; k: number }> = ({ p, k }) => (
  <group position={p}><C p={[0, 0.22, 0]} r={0.2} r2={0.15} h={0.44} c="#B8643E" seg={12} />
    <Puff p={[0, 0.6, 0]} s={[0.36, 0.34, 0.36]} c={k % 2 ? "#5A8A4A" : "#6A9A4E"} />
    {[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos(i * 2.1) * 0.16, 0.72, Math.sin(i * 2.1) * 0.16]}><sphereGeometry args={[0.06, 8, 6]} /><meshLambertMaterial color={["#E85A7A", "#F2D24A", "#F4F0EC"][(i + k) % 3]} /></mesh>)}</group>
);
const StreetDressing: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <HangSign p={[4.0, 3.15, 4.3]} side={1} label="COBBLER" /><HangSign p={[4.0, 3.15, -4.6]} side={1} label="SMITH" />
    <HangSign p={[-4.0, 3.15, -5.2]} side={-1} label="APOTHECARY" /><HangSign p={[-4.0, 3.15, -10.2]} side={-1} label="BONE & BARREL" />
    <Stall p={[3.05, 0, -2.6]} rotY={-Math.PI / 2} stripe="stripeG" k={0} />
    {[[3.75, 5.6], [-3.7, -6.6], [3.75, -8.0], [-3.7, -12.2], [3.75, 1.0]].map(([x, z], k) => <Pot key={"pt" + k} p={[x, 0, z]} k={k} />)}
    {[[3.6, -7.2], [-3.5, -3.3]].map(([x, z], k) => <group key={"cr" + k}><TB p={[x, 0.25, z]} s={[0.55, 0.5, 0.55]} t="planks" k={0.6} /><TB p={[x + 0.05, 0.72, z + 0.05]} s={[0.45, 0.44, 0.45]} t="planks" k={0.6} />
</group>)}
    <Washing a={[-4.05, 5.0, 0.6]} b={[4.05, 5.0, 1.4]} t={t} k={1} /><Washing a={[-4.05, 4.9, -8.6]} b={[4.05, 4.9, -8.0]} t={t} k={3} />
    {/* a parked hand cart with sacks */}
    <group position={[3.25, 0, -11.4]} rotation={[0, 0.2, 0]}><B p={[0, 0.55, 0]} s={[0.9, 0.12, 1.4]} c="#8A6040" />
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.5, 0.32, 0.2]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.32, 0.32, 0.06, 16]} /><meshLambertMaterial color="#6A4A30" /></mesh>)}
      <B p={[0, 0.4, -0.95]} s={[0.06, 0.06, 0.8]} c="#5A3E28" e={false} />
      {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.8, 0.1]} scale={[0.22, 0.2, 0.3]}><sphereGeometry args={[1, 10, 8]} /><meshLambertMaterial color="#D8C8A0" /></mesh>)}</group>
    {/* square: two market stalls + a stone well */}
    <Stall p={[8.0, 0, -18.6]} rotY={-Math.PI / 2} stripe="stripeB" k={1} /><Stall p={[-8.0, 0, -21.4]} rotY={Math.PI / 2} stripe="stripeR" k={2} />
    <group position={[5.2, 0, -23.2]}><C p={[0, 0.4, 0]} r={0.75} h={0.8} c="#B4AEA4" seg={16} /><C p={[0, 0.79, 0]} r={0.6} h={0.03} c="#2a3a4a" seg={16} e={false} />
      {[-1, 1].map((sd) => <B key={sd} p={[sd * 0.7, 1.3, 0]} s={[0.1, 1.2, 0.1]} c="#5A3E28" />)}<B p={[0, 1.9, 0]} s={[1.6, 0.1, 0.1]} c="#5A3E28" />
      <mesh position={[0, 2.12, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.05, 0.5, 4]} /><meshLambertMaterial map={tex("slate", 0.5, 0.5)} /></mesh></group>
  </group>
);
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** the council platform in the square (arc 12): top at y 0.9 */
export const PODIUM: V3 = [2.4, 0.9, -21.6];
export const TownSet: React.FC<{ cam: SetCam; t?: number; clock?: number; clockAt?: [number, number, number, number]; doors?: [number, number]; graves?: boolean; wet?: boolean; podium?: number; hallSteps?: boolean }> = ({ cam, t = 0, clock = 11.85, clockAt, doors, graves = true, wet, podium, hallSteps }) => {
  // clock: a fixed time, or clockAt = [h0, h1, T0, T1] (absolute seconds): the minute hand sweeps to h1 and stops there (the ox is never late)
  const ck = clockAt ? clockAt[0] + (clockAt[1] - clockAt[0]) * Math.min(1, Math.max(0, (t - clockAt[2]) / (clockAt[3] - clockAt[2]))) : clock;
  const dr = doors ? Math.min(1, Math.max(0, (t - doors[0]) / doors[1])) : 0;
  return (
  <InkW.Provider value={0.03}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.9} color="#fff2e6" /></SetLights>
    <color attach="background" args={[SKY_DAY[0]]} />
    <Sky />
    <TownHills />
    {/* cobbled main street + square */}
    <Ground p={[0, 0.01, -3]} s={[8, 24]} t="cobble" k={2.2} />
    <Ground p={[0, 0.012, -20]} s={[22, 13]} t="cobble" k={2.2} />
    <Ground p={[0, 0.011, -26.5]} s={[14, 2]} t="cobble" k={2.2} />
    {[-1, 1].map((sd) => <B key={"cu" + sd} p={[sd * 4.0, 0.06, -3]} s={[0.18, 0.12, 24]} c="#8A8478" e={false} />)}
    {/* the graveyard the town stands on: in front of the first houses, behind a low stone wall with a gate */}
    {graves && <group>
      {Array.from({ length: 52 }, (_, k) => { const x = (rnd(k * 5 + 1) - 0.5) * 30, z = 9.6 + rnd(k * 3 + 2) * 7; return Math.abs(x) < 1.3 ? null : <Grave key={"g" + k} p={[x, 0, z]} k={k} />; })}
      {[-1, 1].map((sd) => <TB key={"wl" + sd} p={[sd * 9.5, 0.45, 8.8]} s={[16, 0.9, 0.45]} t="stone" k={1.2} />)}
      {[-1, 1].map((sd) => <group key={"gp" + sd}><TB p={[sd * 1.4, 0.9, 8.8]} s={[0.55, 1.8, 0.55]} t="stone" k={0.8} /><mesh position={[sd * 1.4, 1.96, 8.8]}><sphereGeometry args={[0.2, 14, 10]} /><meshLambertMaterial color="#EEE8DC" /></mesh></group>)}
      <Ground p={[0, 0.008, 12.5]} s={[2.2, 8]} t="cobble" k={2.2} c="#D8D4CC" />
      <Lantern p={[-1.9, 0, 9.4]} /><Lantern p={[1.9, 0, 9.4]} />
    </group>}
    {/* main street; the 2nd house on the left is NELL'S BAKERY */}
    {Array.from({ length: 4 }, (_, k) => <ZHouse key={"hl" + k} p={[-5.5, 0, 5 - k * 4.6]} w={4.4} side={-1} k={k} t={t} o={k === 1 ? { shop: "stripeR", glow: "#FFCB7A" } : k === 3 ? { shop: "stripeG" } : { stone: k === 2 }} />)}
    {Array.from({ length: 4 }, (_, k) => <ZHouse key={"hr" + k} p={[5.5, 0, 5 - k * 4.6 - 1.2]} w={4.4} side={1} k={k + 2} t={t} o={k === 0 ? { shop: "stripeB" } : k === 2 ? { shop: "stripeG", stone: true } : {}} />)}
    <group>{/* bakery front: sign, loaves on the sill, a bread rack, flour sacks */}
      <Sign p={[-3.88, 2.95, -0.05]} s={[1.9, 0.5]} lines={["NELL'S BAKERY"]} rotY={Math.PI / 2} font={56} />
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-3.78, 0.96, 1.05 + i * 0.3]} scale={[0.14, 0.085, 0.12]}><sphereGeometry args={[1, 12, 8]} /><meshLambertMaterial color="#C8904A" /></mesh>)}
      <B p={[-3.82, 0.86, 1.5]} s={[0.3, 0.07, 1.6]} c="#6a4a30" />
      <group position={[-3.5, 0, 3.15]}><B p={[0, 0.55, 0]} s={[0.45, 1.1, 0.8]} c="#7A5A3A" />{[0.35, 0.75].map((y) => [-0.2, 0.2].map((zz) => <mesh key={y + "_" + zz} position={[0.25, y + 0.1, zz]} scale={[0.1, 0.07, 0.16]}><sphereGeometry args={[1, 10, 8]} /><meshLambertMaterial color="#D8A050" /></mesh>))}</group>
    </group>
    {/* lantern posts along the street, string lines across it */}
    {[[-3.6, 7.4], [3.6, 3.4], [-3.6, -11.6], [3.6, -6.2], [3.6, -12.6]].map(([x, z], k) => <Lantern key={"ln" + k} p={[x, 0, z]} rotY={x < 0 ? Math.PI / 2 : -Math.PI / 2} />)}
    {[2.6, -2.4, -7.4].map((z, k) => <StringLine key={"sl" + k} a={[-3.9, 5.6, z]} b={[3.9, 5.6, z - 0.6]} t={t} k={k} kind={k === 1 ? "lamps" : "flags"} />)}
    {[[-3.6, 4.0], [3.7, -1.6], [-3.6, -9.2], [3.6, -10.4]].map(([x, z], k) => <group key={"ba" + k}><C p={[x, 0.4, z]} r={0.32} r2={0.28} h={0.8} c="#7A5434" seg={14} /><C p={[x, 0.55, z]} r={0.335} h={0.05} c="#3A3030" seg={14} e={false} /></group>)}
    {/* the square: houses round it, the bone obelisk, then the Bone Rite hall + clock tower */}
    {[-16, -21].map((z, k) => <ZHouse key={"sql" + k} p={[-10.5, 0, z]} w={4.4} side={-1} k={k + 1} t={t} o={k === 0 ? { shop: "stripeB" } : {}} />)}
    {[-16, -21].map((z, k) => <ZHouse key={"sqr" + k} p={[10.5, 0, z]} w={4.4} side={1} k={k + 3} t={t} o={k === 1 ? { shop: "stripeR" } : { stone: true }} />)}
    <Obelisk p={[-6.3, 0, -18.4]} />
    {[[-8.6, -14.2], [8.6, -14.2], [-8.6, -23.6], [8.6, -23.6]].map(([x, z], k) => <Lantern key={"sqln" + k} p={[x, 0, z]} rotY={x < 0 ? Math.PI / 2 : -Math.PI / 2} />)}
    <StringLine a={[-8.9, 5.4, -18.6]} b={[8.9, 5.4, -18.6]} t={t} k={4} kind="lamps" />
    <HallFront z={-26} clock={ck} doors={dr} t={t} />
    {hallSteps && [0, 1, 2].map((i) => <TB key={"hs" + i} p={[0, 0.12 + i * 0.12, -24.3 + 0.4 - i * 0.4]} s={[6.0 - i * 0.6, 0.24 + i * 0.24, 0.42]} t="stone" k={1} c="#B8B0A4" />)}
    {podium !== undefined && <group position={[PODIUM[0], 0, PODIUM[2]]}>{/* the council platform before the hall: steps, bunting, the VANE (red/gold) + THORNE (navy/silver) banners that unroll */}
      <TB p={[0, 0.45, 0]} s={[5.2, 0.9, 2.4]} t="planks" k={1.2} c="#C8A080" />
      {[0, 1, 2].map((i) => <B key={"ps" + i} p={[-1.6, 0.15 + i * 0.3 - 0.15, 1.45 + 0.9 - i * 0.3]} s={[1.2, 0.3 + i * 0.3, 0.3]} c="#7A5434" />)}
      <B p={[0, 0.62, 1.22]} s={[5.2, 0.5, 0.06]} c="#A8262E" e={false} />
      {[[-2.4, "#A8262E", "#E0B040"], [2.4, "#1E2C56", "#D8DCE8"]].map(([x, c1, c2], k) => { const u = ss((t - podium - k * 0.35) / 0.6);
        return <group key={"bn" + k} position={[x as number, 0, -0.6]}><C p={[0, 2.6, 0]} r={0.07} h={5.2} c="#5A3A24" seg={8} /><B p={[0, 5.15, 0.0]} s={[1.5, 0.08, 0.08]} c="#C8A040" />
          <group position={[0, 5.1, 0.06]} scale={[1, Math.max(0.02, u), 1]}><B p={[0, -1.3, 0]} s={[1.3, 2.6, 0.03]} c={c1 as string} e={false} />
            <mesh position={[0, -1.2, 0.02]}><circleGeometry args={[0.34, 20]} /><meshBasicMaterial color={c2 as string} /></mesh>
            <B p={[0, -2.45, 0.02]} s={[1.3, 0.12, 0.01]} c={c2 as string} e={false} /></group></group>; })}
    </group>}
    <TownSprawl t={t} />
    <StreetDressing t={t} />
    <ColosseumOutside t={t} />
    {[-90, -60, -30, 0, 30, 60, 90].map((x, k) => <Puff key={"hl" + k} p={[x, 2, -98 - (k % 3) * 6]} s={[34, 22, 14]} c={k % 2 ? "#6E8A5E" : "#7A9468"} />)}
    <Chapel p={[-34, townY(-34, -40), -40]} />
    {[[-9, -34], [9, -36], [-14, -30], [14, -31], [-12, 3], [12, -2], [-16, -8], [16, -12]].map(([x, z], k) => <Tree key={"tr" + k} p={[x, townY(x, z), z]} k={k} sc={1.25} />)}
    {/* after the rain: puddles on the forecourt and down the main street, catching the low sun, drips off the eaves */}
    {wet && Array.from({ length: 34 }, (_, k) => { const r = (n: number) => rnd(k * 5.3 + n); const x = (r(1) - 0.5) * 6.4, z = -22 + r(2) * 26;
      return <mesh key={"pd" + k} position={[x, 0.045 + k * 0.0006, z]} rotation={[-Math.PI / 2, 0, r(3) * 3]} scale={[0.4 + r(4) * 0.9, 0.25 + r(5) * 0.5, 1]} renderOrder={2 + k}><circleGeometry args={[1, 20]} /><meshBasicMaterial color={r(6) < 0.5 ? "#9AB6D4" : "#C8B48E"} transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} /></mesh>; })}
    {wet && Array.from({ length: 22 }, (_, k) => { const r = (n: number) => rnd(k * 7.1 + n); const sd = r(1) < 0.5 ? -1 : 1, x = sd * 3.3, z = -18 + r(2) * 20, u = ((t * 0.8 + r(3)) % 1);
      return <mesh key={"dr" + k} position={[x, 3.2 - u * 3.1, z]} scale={[0.02, 0.06, 0.02]}><sphereGeometry args={[1, 6, 6]} /><meshBasicMaterial color="#DDEBFF" /></mesh>; })}
  </InkW.Provider>
  );
};

// ------------------------------------------------------------------ the Bone Rite hall (inside; set2 sheet)
const Flame: React.FC<{ p: V3; t: number; k: number; s?: number }> = ({ p, t, k, s = 1 }) => {
  const f = 1 + 0.12 * Math.sin(t * 11 + k * 2) + 0.07 * Math.sin(t * 23 + k);
  return <group position={p} scale={s}><mesh position={[0, 0.14, 0]} scale={[0.15 * f, 0.32 * f, 0.15]}><coneGeometry args={[1, 1.6, 12]} /><meshBasicMaterial color="#FF8A28" toneMapped={false} /></mesh>
    <mesh position={[0, 0.1, 0.03]} scale={[0.08 * f, 0.18 * f, 0.08]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#FFE08A" toneMapped={false} /></mesh></group>;
};
const Candle: React.FC<{ p: V3; h?: number; t: number; k: number }> = ({ p, h = 0.3, t, k }) => (
  <group position={p}><mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.035, 0.035, h, 8]} /><meshLambertMaterial color="#F6F0E2" /></mesh><Flame p={[0, h, 0]} t={t} k={k} s={0.28} /></group>
);
const Brazier: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => (
  <group position={p}>
    <C p={[0, 0.5, 0]} r={0.12} r2={0.1} h={1.0} c="#1E1C22" />
    <C p={[0, 1.12, 0]} r={0.22} r2={0.42} h={0.28} c="#26242A" seg={8} />
    <mesh position={[0, 1.27, 0]} scale={[0.3, 0.08, 0.3]}><sphereGeometry args={[1, 14, 8]} /><meshBasicMaterial color="#5A2A14" /></mesh>
    {[[-0.12, 0], [0.12, 0.05], [0, -0.1], [0.02, 0.1]].map(([dx, dz], i) => <Flame key={i} p={[dx, 1.26, dz]} t={t} k={k * 5 + i} s={i === 0 ? 1.5 : 1.1} />)}
  </group>
);
const Chandelier: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => (
  <group position={p}>
    <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.015, 0.015, 2.4, 4]} /><meshBasicMaterial color="#1a1618" /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.85, 0.045, 6, 32]} /><meshLambertMaterial color="#26222A" /></mesh>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <Candle key={i} p={[Math.cos(a) * 0.85, 0.02, Math.sin(a) * 0.85]} h={0.22} t={t} k={k * 8 + i} />; })}
    {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return <mesh key={"ch" + i} position={[Math.cos(a) * 0.42, 0.6, Math.sin(a) * 0.42]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]}><cylinderGeometry args={[0.01, 0.01, 1.4, 4]} /><meshBasicMaterial color="#1a1618" /></mesh>; })}
  </group>
);
/** robed stone statue holding a bone staff (flanking the altar) */
const Statue: React.FC<{ p: V3; sd: number }> = ({ p, sd }) => (
  <group position={p}>
    <TB p={[0, 0.45, 0]} s={[1.1, 0.9, 1.1]} t="stone" k={0.9} c="#E4DED2" />
    <C p={[0, 1.95, 0]} r={0.5} r2={0.2} h={2.1} c="#CEC6B8" seg={14} />
    <mesh position={[0, 3.2, 0]}><sphereGeometry args={[0.34, 16, 12]} /><meshLambertMaterial color="#D8D0C2" /></mesh>
    <mesh position={[0, 3.28, -0.06]} scale={[1.12, 1.15, 1.12]}><sphereGeometry args={[0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} /><meshLambertMaterial color="#BEB6A8" side={2} /></mesh>
    <mesh position={[sd * -0.42, 2.3, 0.22]} rotation={[0, 0, sd * 0.25]}><cylinderGeometry args={[0.1, 0.13, 0.9, 8]} /><meshLambertMaterial color="#C8C0B2" /></mesh>
    <mesh position={[sd * -0.55, 2.6, 0.3]}><cylinderGeometry args={[0.045, 0.045, 3.2, 8]} /><meshLambertMaterial color="#F4EEE0" /></mesh>
    <mesh position={[sd * -0.55, 4.25, 0.3]}><sphereGeometry args={[0.13, 12, 10]} /><meshLambertMaterial color="#FAF6EC" /></mesh>
  </group>
);
/** the bone counter board behind the altar: the number in bone-white glyphs */
const countTex = (n: number) => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d")!;
  g.fillStyle = "#3A3036"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#241C22"; g.lineWidth = 16; g.strokeRect(0, 0, 512, 256);
  g.font = "900 190px Poppins, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = 14; g.strokeStyle = "#1a1418"; g.strokeText(String(n), 256, 136); g.fillStyle = "#F2ECDC"; g.fillText(String(n), 256, 136);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const CounterBoard: React.FC<{ p: V3; n: number }> = ({ p, n }) => {
  const tx = React.useMemo(() => countTex(n), [n]);
  return <group position={p}><B p={[0, 0, -0.06]} s={[3.6, 2.0, 0.1]} c="#2A2228" /><mesh><planeGeometry args={[3.3, 1.65]} /><meshBasicMaterial map={tx} toneMapped={false} /></mesh>
    <mesh position={[0, 1.12, 0.02]}><sphereGeometry args={[0.24, 14, 10]} /><meshLambertMaterial color="#F2EEE4" /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.62, 1.1, 0.02]} rotation={[0, 0, sd * 1.35]}><cylinderGeometry args={[0.05, 0.05, 0.9, 8]} /><meshLambertMaterial color="#F2EEE4" /></mesh>)}</group>;
};
/** shelf of bones, skulls and jars on a side wall */
const BoneShelf: React.FC<{ p: V3; sd: number; k: number }> = ({ p, sd, k }) => (
  <group position={p} rotation={[0, -sd * Math.PI / 2, 0]}>
    {[0, 0.62, 1.24].map((y, j) => <group key={j}><B p={[0, y, 0.12]} s={[2.0, 0.07, 0.3]} c="#7A4E30" />
      {Array.from({ length: 5 }, (_, i) => { const kind = Math.floor(rnd(k * 31 + j * 7 + i) * 3), x = -0.8 + i * 0.4;
        return kind === 0 ? <mesh key={i} position={[x, y + 0.14, 0.12]}><sphereGeometry args={[0.11, 12, 10]} /><meshLambertMaterial color="#F2EEE4" /></mesh>
          : kind === 1 ? <mesh key={i} position={[x, y + 0.15, 0.12]}><cylinderGeometry args={[0.08, 0.08, 0.22, 10]} /><meshLambertMaterial color="#CCD8E0" /></mesh>
          : <mesh key={i} position={[x, y + 0.06, 0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.3, 8]} /><meshLambertMaterial color="#EEE8DA" /></mesh>; })}</group>)}
  </group>
);
// ------------------------------------------------------------------ the Bone Rite ARENA (a small stone colosseum)
/** arena layout: the round floor is centred at (0, 0, AZ); podium wall radius AR; 8 seat tiers rise behind it */
export const AZ = 3.8, AR = 7.6, APH = 1.8, ARISE = 0.6, AD = 0.9, ATIERS = 8;
const tierR = (i: number) => AR + 0.9 + i * AD, tierY = (i: number) => APH + (i + 1) * ARISE;
const AOUT = tierR(ATIERS) + 0.6, ATOP = tierY(ATIERS - 1) + 4.6;
/** stepped seating as ONE lathe (every step edge gets an ink line) */
const ArenaTiers: React.FC = () => {
  const g = React.useMemo(() => { const pts: THREE.Vector2[] = [new THREE.Vector2(AOUT + 0.2, 0), new THREE.Vector2(AR, 0), new THREE.Vector2(AR, APH), new THREE.Vector2(AR + 0.9, APH)];
    for (let i = 0; i < ATIERS; i++) { const r = tierR(i), y0 = APH + i * ARISE; pts.push(new THREE.Vector2(r, y0), new THREE.Vector2(r, y0 + ARISE), new THREE.Vector2(r + AD, y0 + ARISE)); }
    pts.push(new THREE.Vector2(AOUT, tierY(ATIERS - 1)), new THREE.Vector2(AOUT, 0));
    const q = new THREE.LatheGeometry(pts.reverse(), 128); q.computeVertexNormals(); return q; }, []);
  return <group position={[0, 0, AZ]}><mesh geometry={g}><meshLambertMaterial map={tex("stone", 40, 6)} color="#F2E8D8" side={THREE.DoubleSide} /><Edges color={EDGE} threshold={35} /></mesh></group>;
};
const ring = (r: number, a: number, y: number): V3 => [Math.sin(a) * r, y, AZ + Math.cos(a) * r];   // a = 0 points south (+z, toward the camera side)
/** spectators: instanced seated figures (tunic body, big round head, hair cap) on the tiers, ~300 of them */
const ArenaCrowd: React.FC<{ t?: number; laugh?: [number, number] }> = ({ t = 0, laugh }) => {
  const d = React.useMemo(() => {
    const G = [0, 1, 2].map(() => ({ bod: [] as InstItem[], head: [] as InstItem[], hair: [] as InstItem[], eyes: [] as InstItem[] }));
    let bod = G[0].bod, head = G[0].head, hair = G[0].hair, eyes = G[0].eyes;
    const TUN = ["#3E6A4A", "#8A5A3A", "#3E5A8A", "#A8442E", "#6A4A7A", "#C8A060", "#4A7A8A", "#7A3A3A", "#5A6A3A", "#B8784A"];
    const SKIN = ["#FFE8D6", "#F6D2B8", "#E8B890", "#C88E62", "#A86A44", "#7A4A30", "#FFF0E6"], HAIRC = ["#2A1C14", "#5A3A22", "#8A5A2A", "#C89A4A", "#1A1418", "#9A8A80", "#E8E0D4", "#A8442A"];
    let n = 0;
    for (let i = 0; i < ATIERS; i++) { const r = tierR(i) + AD * 0.42, y = tierY(i), step = 0.62 / r;
      for (let a = 0; a < Math.PI * 2; a += step) { n++; const h = (k: number) => rnd(n * 3.71 + k); ({ bod, head, hair, eyes } = G[n % 3]);
        if (Math.abs(a - Math.PI) < 0.42 && i < 5) continue;                                         // the council box
        if (h(1) < 0.46 + (i > 5 ? 0.15 : 0)) continue;                                              // gaps: ~300 people, not a full house
        const aa = a + (h(2) - 0.5) * step * 0.5, [x, , z] = ring(r, aa, y), s = 0.9 + h(3) * 0.25, face = aa + Math.PI;
        bod.push({ p: [x, y, z], s: [0.5 * s, 0.62 * s, 0.42 * s], r: face, c: TUN[Math.floor(h(4) * TUN.length)] });
        head.push({ p: [x, y + 0.62 * s + 0.2 * s, z], s: [0.44 * s, 0.44 * s, 0.44 * s], c: SKIN[Math.floor(h(5) * SKIN.length)] });
        { const dx = -Math.sin(aa), dz = -Math.cos(aa), hy = y + 0.62 * s + 0.22 * s, hx = x + dx * 0.19 * s, hz = z + dz * 0.19 * s;
          for (const sd of [-1, 1]) eyes.push({ p: [hx - dz * sd * 0.075 * s, hy, hz + dx * sd * 0.075 * s], s: [0.06 * s, 0.075 * s, 0.06 * s], c: "#1a1420" }); }
        if (h(6) < 0.85) hair.push({ p: [x - Math.sin(face) * 0.04, y + 0.62 * s + 0.29 * s, z - Math.cos(face) * 0.04], s: [0.47 * s, 0.3 * s, 0.47 * s], c: HAIRC[Math.floor(h(7) * HAIRC.length)] });
      } }
    return G;
  }, []);
  // laughing: three groups bounce out of phase (shoulders shaking), strongest in the middle of the window
  const lk = laugh ? Math.min(1, Math.max(0, (t - laugh[0]) / 0.5)) * Math.min(1, Math.max(0, (laugh[1] - t) / 0.6)) : 0;
  return <>{d.map((g, i) => <group key={i} position={[0, lk * Math.abs(Math.sin(t * 15 + i * 2.1)) * 0.07, 0]}>
    <IM geo={geoOf("body")} items={g.bod} ink={0.035} /><IM geo={geoOf("ball")} items={g.head} ink={0.03} /><IM geo={geoOf("ball")} items={g.hair} ink={0} /><IM geo={geoOf("ball")} items={g.eyes} ink={0} basic /></group>)}</>;
};
/** the colossal skull over the hound gate, framed by two giant ribs */
const SkullGate: React.FC<{ a: number; big?: boolean }> = ({ a, big }) => {
  const [x, , z] = ring(AR - 0.02, a, 0), s = big ? 0.86 : 0.62;
  return <group position={[x, 0, z]} rotation={[0, a + Math.PI, 0]} scale={s}>
    <mesh position={[0, 1.05, 0.02]}><planeGeometry args={[2.0, 2.1]} /><meshBasicMaterial color="#120e14" /></mesh>
    <mesh position={[0, 2.1, 0.02]}><circleGeometry args={[1.0, 24, 0, Math.PI]} /><meshBasicMaterial color="#120e14" /></mesh>
    {[-0.6, -0.2, 0.2, 0.6].map((xx) => <B key={xx} p={[xx, 1.1, 0.08]} s={[0.07, 2.2, 0.07]} c="#3A3438" e={false} />)}
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.25, 1.6, 0.18]} rotation={[0, 0, sd * 0.12]}><torusGeometry args={[1.5, 0.13, 8, 20, Math.PI * 0.62]} /><meshLambertMaterial color="#F2ECDE" /></mesh>)}
    <group position={[0, 3.35, 0.25]}>
      <mesh scale={[1, 0.92, 0.8]}><sphereGeometry args={[0.7, 20, 16]} /><meshLambertMaterial color="#F4EEE2" /></mesh>
      <mesh scale={[1.06, 0.98, 0.86]}><sphereGeometry args={[0.7, 20, 16]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
      {[-0.26, 0.26].map((xx) => <mesh key={xx} position={[xx, 0.02, 0.55]} scale={[1, 1.15, 0.5]}><sphereGeometry args={[0.17, 14, 10]} /><meshBasicMaterial color="#1a1420" /></mesh>)}
      <mesh position={[0, -0.22, 0.6]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.09, 3]} /><meshBasicMaterial color="#1a1420" /></mesh>
      <B p={[0, -0.5, 0.42]} s={[0.62, 0.2, 0.3]} c="#ECE4D4" />{[-0.21, -0.07, 0.07, 0.21].map((xx) => <B key={xx} p={[xx, -0.5, 0.58]} s={[0.012, 0.18, 0.02]} c="#2a2228" e={false} />)}
    </group>
  </group>;
};
/** striped awning sails (velarium) from the top wall, the middle open to the sky */
const Velarium: React.FC<{ t: number }> = ({ t }) => {
  const N = 24, C3 = ["#F2E8D4", "#A8262E", "#F2E8D4", "#2E3E72"];
  return <group position={[0, ATOP + 0.6, AZ]}>
    {Array.from({ length: N }, (_, i) => { const a0 = (i / N) * Math.PI * 2 + 0.02, da = (Math.PI * 2) / N - 0.04, sag = 0.06 * Math.sin(t * 0.8 + i), mid = a0 + da / 2;
      if (mid > Math.PI + 0.35 && mid < Math.PI * 2 - 0.35) return null;   // no sails over the south stands: the crane comes in from there
      return <mesh key={i} rotation={[-Math.PI / 2 + sag * 0.2, 0, 0]}><ringGeometry args={[AR + 5.8, AOUT + 0.3, 6, 1, a0, da]} /><meshLambertMaterial color={C3[i % 4]} side={THREE.DoubleSide} /></mesh>; })}
  </group>;
};
export const BoneHallSet: React.FC<{ cam: SetCam; t?: number; crack?: [number, number]; staff?: boolean; count?: [number, number]; staffOff?: [number, number] | [number, number][]; counts?: [number, number][]; laugh?: [number, number] }> = ({ cam, t = 0, crack, staff: staff0 = true, count, staffOff, counts, laugh }) => {
  const offs: [number, number][] = !staffOff ? [] : (Array.isArray(staffOff[0]) ? staffOff as [number, number][] : [staffOff as [number, number]]);
  const staff = staff0 && !offs.some(([a, b]) => t > a && t < b);
  const dk = decalK(useRig());
  const ck = crack ? Math.min(1, Math.max(0, (t - crack[0]) / crack[1])) : 0;
  // counts: [time, value] steps, each rolled in over 0.6 s from the previous value (Tobin 1, Lyra 50, Akira 0)
  let n = count ? Math.round(200 * Math.min(1, Math.max(0, (t - count[0]) / (count[1] - count[0])))) : 0;
  if (counts) { let prev = counts[0][1]; n = prev; for (const [ct, cv] of counts) { if (t < ct) break; const k = Math.min(1, (t - ct) / 0.6); n = Math.round(prev + (cv - prev) * k); prev = cv; } }
  const cracks = React.useMemo(() => { const out: [number, number, number, number][] = []; for (let b = 0; b < 5; b++) { let x = 0, z = 2.2; const a = Math.PI / 2 + (b - 2) * 0.6;
    for (let i = 0; i < 7; i++) { const L = 0.45 + rnd(b * 17 + i) * 0.4, na = a + (rnd(b * 31 + i) - 0.5) * 0.9, x2 = x + Math.cos(na) * L, z2 = z + Math.sin(na) * L; out.push([x, z, x2, z2]); x = x2; z = z2; } } return out; }, []);
  const arches = React.useMemo(() => { const o: InstItem[] = [], pil: InstItem[] = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, [x, , z] = ring(AOUT - 0.05, a, 0), yb = tierY(ATIERS - 1);
      o.push({ p: [x, yb + 0.5, z], s: [1.1, 2.2, 1], r: a + Math.PI, c: "#2a2026" }); const [px, , pz] = ring(AOUT - 0.15, a + Math.PI / 40, 0); pil.push({ p: [px, yb, pz], s: [0.42, 4.6, 0.3], r: a, c: "#E2D8C6" }); }
    return { o, pil }; }, []);
  const banners = React.useMemo(() => { const o: InstItem[] = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2 + 0.1; if ([0, Math.PI / 2, Math.PI, Math.PI * 1.5].some((g) => Math.abs(((a - g + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.3)) continue;
    const [x, , z] = ring(AR - 0.03, a, 0); o.push({ p: [x, APH - 0.78, z], s: [0.62, 1.3, 1], r: a + Math.PI, c: i % 2 ? "#A8262E" : "#2E3E72" }); } return o; }, []);
  return (
    <>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.85} color="#fff2e6" /></SetLights>
      <color attach="background" args={[SKY_DAY[0]]} />
      <Sky />
      <InkW.Provider value={0.025}>
      {/* the arena floor: warm stone tiles, the rite circles inlaid in bone, a frost ring round the altar, the carpet from the south gate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, AZ]}><circleGeometry args={[AR + 0.05, 96]} /><meshLambertMaterial map={tex("tiles", 9, 9)} color="#F2E6D2" /></mesh>
      {[[5.6, 0.12, "#F6F0E2"], [5.2, 0.05, "#C8A040"], [3.1, 0.08, "#F6F0E2"]].map(([r, w, c], k) => <mesh key={"rc" + k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004 + k * 0.001, AZ]}><ringGeometry args={[(r as number) - (w as number), r as number, 96]} /><meshBasicMaterial color={c as string} /></mesh>)}
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={"rn" + i} rotation={[-Math.PI / 2, 0, -a]} position={[Math.sin(a) * 4.3, 0.005, AZ + Math.cos(a) * 4.3]}><planeGeometry args={[0.16, 1.0]} /><meshBasicMaterial color="#E8DCC4" /></mesh>; })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 1.2]}><ringGeometry args={[2.0, 2.08, 64]} /><meshBasicMaterial color="#9ED8FF" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 7.0]}><planeGeometry args={[1.9, 9.0, 2, 16]} /><meshLambertMaterial color="#D8504E" /></mesh>
      {[-1, 1].map((sd) => <mesh key={"cg" + sd} rotation={[-Math.PI / 2, 0, 0]} position={[sd * 0.98, 0.009, 7.0]}><planeGeometry args={[0.07, 9.0, 1, 16]} /><meshBasicMaterial color="#D8AC3C" /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 1.9]}><planeGeometry args={[3.4, 0.6]} /><meshLambertMaterial color="#D8504E" /></mesh>
      {/* podium wall + bone rail, banners on it, four gates (the north one under a colossal skull) */}
      <ArenaTiers />
      <IM geo={geoOf("plane")} items={banners} ink={0} />
      {Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2, [x, , z] = ring(AR + 0.06, a, 0); return <B key={"rp" + i} p={[x, APH + 0.42, z]} s={[0.09, 0.84, 0.09]} c="#F2ECDE" e={false} />; })}
      <mesh position={[0, APH + 0.86, AZ]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[AR + 0.06, 0.06, 6, 128]} /><meshLambertMaterial color="#F2ECDE" /></mesh>
      <mesh position={[0, APH + 0.02, AZ]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[AR + 0.02, 0.09, 6, 128]} /><meshLambertMaterial color="#C8A040" /></mesh>
      <SkullGate a={Math.PI} big /><SkullGate a={Math.PI / 2} /><SkullGate a={-Math.PI / 2} /><SkullGate a={0} />
      {/* the council box over the north gate: platform, striped canopy, banners, empty carved chairs of the Seven */}
      <group position={[0, 0, AZ - (AR + 1.9)]}>
        <B p={[0, tierY(2), 0]} s={[5.6, 0.25, 2.6]} c="#D8CCB4" />
        {[-2.6, 2.6].map((x) => <B key={x} p={[x, tierY(2) + 1.7, -0.2]} s={[0.22, 3.4, 0.22]} c="#C8A040" />)}
        {Array.from({ length: 8 }, (_, i) => <B key={"cn" + i} p={[-2.45 + i * 0.7, tierY(2) + 3.45, 0.2]} s={[0.7, 0.12, 2.9]} c={i % 2 ? "#A8262E" : "#F2E8D4"} rot={[-0.18, 0, 0]} e={false} />)}
        {[-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((x, k) => <group key={"ch" + k}><B p={[x, tierY(2) + 0.42, -0.6]} s={[0.46, 0.6, 0.42]} c="#6A3A24" /><B p={[x, tierY(2) + 0.95, -0.8]} s={[0.46, 1.1, 0.1]} c={k === 3 ? "#C8A040" : "#7A4228"} /></group>)}
        <B p={[0, tierY(2) - 0.5, 1.32]} s={[5.6, 1.0, 0.12]} c="#A8262E" e={false} />
        <mesh position={[0, tierY(2) - 0.5, 1.4]}><circleGeometry args={[0.34, 20]} /><meshBasicMaterial color="#EAE4D2" /></mesh>
      </group>
      {/* the bone counter board high over the council box */}
      <group position={[0, tierY(ATIERS - 1) + 2.2, AZ - AOUT + 0.8]} scale={1.5}><CounterBoard p={[0, 0, 0]} n={n} /></group>
      {/* top wall: arcade inside face, pilasters, masts with pennants, the striped velarium */}
      <mesh position={[0, tierY(ATIERS - 1) + 2.3, AZ]}><cylinderGeometry args={[AOUT, AOUT, 4.6, 128, 1, true]} /><meshLambertMaterial map={tex("stone", 60, 3)} color="#EAE0CE" side={THREE.BackSide} /></mesh>
      <IM geo={geoOf("plane")} items={arches.o} ink={0} basic />
      <IM geo={geoOf("box")} items={arches.pil} ink={0.03} />
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, [x, , z] = ring(AOUT - 0.2, a, 0); return <group key={"ms" + i}>
        <B p={[x, ATOP + 1.2, z]} s={[0.12, 2.6, 0.12]} c="#5A4030" e={false} />
        <mesh position={[x, ATOP + 2.25, z]} rotation={[0, a + Math.PI / 2 + 0.3 * Math.sin(t * 2 + i), 0]}><planeGeometry args={[0.9, 0.36]} /><meshLambertMaterial color={i % 2 ? "#A8262E" : "#2E3E72"} side={2} /></mesh></group>; })}
      <Velarium t={t} />
      <ArenaCrowd t={t} laugh={laugh} />
      {/* braziers on the podium rim + two by the altar */}
      {Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) / 10) * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.5) return null; const [x, , z] = ring(AR + 0.45, a, 0); return <Brazier key={"rb" + i} p={[x, APH, z]} t={t} k={i + 3} />; })}
      {/* the altar dais: white stone on steps, candles round it, the frost staff on top */}
      <C p={[0, 0.09, 1.2]} r={2.2} h={0.18} c="#E6E0D4" seg={40} /><C p={[0, 0.27, 1.2]} r={1.75} h={0.18} c="#EEE8DC" seg={40} />
      <B p={[0, 0.75, 1.2]} s={[2.2, 0.8, 0.95]} c="#F2ECE0" /><B p={[0, 1.2, 1.2]} s={[2.45, 0.1, 1.1]} c="#FAF6EC" />
      {[[-1.55, 0.55], [-1.75, 1.0], [-1.45, 1.6], [1.55, 0.55], [1.75, 1.0], [1.45, 1.6], [-0.95, 0.5], [0.95, 0.5]].map(([x, z], k) => <Candle key={"cd" + k} p={[x, 0.36, z]} h={0.24 + (k % 3) * 0.1} t={t} k={k} />)}
      {staff && <group position={[0, 1.3, 1.25]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
        <mesh><cylinderGeometry args={[0.04, 0.05, 1.9, 10]} /><meshLambertMaterial color="#F4EEE0" /></mesh>
        {[-0.5, 0, 0.5].map((y) => <mesh key={y} position={[0, y, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.07, 10, 8]} /><meshLambertMaterial color="#FAF6EA" /></mesh>)}
        <mesh position={[0, 1.08, 0]}><octahedronGeometry args={[0.13]} /><meshBasicMaterial color="#BEE8FF" toneMapped={false} /></mesh>
      </group>}
      <group scale={1.35} position={[-4.4, 0, -0.6]}><Statue p={[0, 0, 0]} sd={-1} /></group><group scale={1.35} position={[4.4, 0, -0.6]}><Statue p={[0, 0, 0]} sd={1} /></group>
      <Brazier p={[-2.2, 0, 2.3]} t={t} k={1} /><Brazier p={[2.2, 0, 2.3]} t={t} k={2} />
      {Array.from({ length: 40 }, (_, k) => { const u = (t * 0.02 + rnd(k)) % 1; return <mesh key={"dm" + k} position={[(rnd(k * 3) - 0.5) * 12, 0.6 + ((rnd(k * 5) + u) % 1) * 5, AZ + (rnd(k * 7) - 0.5) * 12]}><sphereGeometry args={[0.02, 5, 4]} /><meshBasicMaterial color="#FFF6E0" toneMapped={false} transparent opacity={0.6} /></mesh>; })}
      {/* the crack */}
      {ck > 0 && cracks.map(([x1, z1, x2, z2], i) => { const lim = ck * 7, j = i % 7; if (j > lim) return null; const u = Math.min(1, lim - j); const ex = x1 + (x2 - x1) * u, ez = z1 + (z2 - z1) * u;
        const L = Math.hypot(ex - x1, ez - z1), a = Math.atan2(ez - z1, ex - x1);
        return <group key={"ck" + i}><mesh position={[(x1 + ex) / 2, 0.012, (z1 + ez) / 2]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[L + 0.05, 0.13 - j * 0.012]} /><meshBasicMaterial color="#0e0c16" /></mesh>
          <mesh position={[(x1 + ex) / 2, 0.016, (z1 + ez) / 2]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[L, 0.04]} /><meshBasicMaterial color="#9ED8FF" toneMapped={false} /></mesh></group>; })}
      {ck > 0 && <LightDecal p={[0, 0.02, 3.3]} size={[5, 4]} color={[150, 210, 255]} strength={0.5 * ck * dk} kind="patch" rot={[-Math.PI / 2, 0, 0]} />}
      {[-1, 1].map((sd) => <LightDecal key={"bz" + sd} p={[sd * 2.2, 0.02, 2.3]} size={[2.6, 2.6]} color={[255, 190, 110]} strength={0.35 * dk} kind="patch" rot={[-Math.PI / 2, 0, 0]} />)}
      </InkW.Provider>
    </>
  );
};

// ------------------------------------------------------------------ the Marrow cottage garden (day)
export const MarrowGardenSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => (
  <InkW.Provider value={0.025}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.9} color="#fff2e6" /></SetLights>
    <color attach="background" args={[SKY_DAY[0]]} />
    <Sky />
    <Ground p={[0, 0, -10]} s={[200, 160]} t="grass" k={2.6} />
    {/* the cottage: stone ground floor, half-timbered band, slate roof, chimney, door, windows with shutters + flower boxes */}
    <TB p={[-1, 1.5, -0.7]} s={[9, 3.0, 1.4]} t="stone" k={1.4} />
    <TB p={[-1, 3.6, -0.7]} s={[9, 1.2, 1.4]} t="plaster" k={2} />
    {[-5.4, -3.2, -1, 1.2, 3.4].map((x) => <B key={"tb" + x} p={[x, 3.6, 0.01]} s={[0.14, 1.2, 0.04]} c="#4A3020" e={false} />)}
    <B p={[-1, 3.0, 0.02]} s={[9, 0.14, 0.05]} c="#4A3020" e={false} />
    <SlateRoof p={[-1, 4.2, -0.7]} w={9.6} d={3.2} h={1.9} axis="x" />
    <TB p={[2.6, 5.4, -0.9]} s={[0.7, 2.2, 0.7]} t="brick" k={0.8} /><Smoke p={[2.6, 6.6, -0.9]} t={t} k={5} />
    <group position={[-2.6, 0, 0.02]}><B p={[0, 1.1, 0]} s={[1.15, 2.2, 0.06]} c="#3A2418" /><B p={[0, 1.05, 0.04]} s={[1.0, 2.05, 0.05]} c="#5A3A24" />
      {[0.5, 1.5].map((y) => <B key={y} p={[0, y, 0.075]} s={[0.95, 0.05, 0.02]} c="#2A1A12" e={false} />)}<mesh position={[0.32, 1.05, 0.09]}><sphereGeometry args={[0.045, 8, 6]} /><meshLambertMaterial color="#C8A040" /></mesh></group>
    <Win p={[0.6, 1.75, 0.04]} w={1.1} h={0.9} shut="#3E5A7A" glow="#EAF0F2" />
    <Win p={[-4.6, 1.75, 0.04]} w={0.9} h={0.8} shut="#3E5A7A" glow="#EAF0F2" />
    {[0.6, -4.6].map((x) => <group key={"fb" + x}><B p={[x, 1.18, 0.2]} s={[1.2, 0.2, 0.26]} c="#6A4A30" />{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[x - 0.48 + i * 0.24, 1.34, 0.22]}><sphereGeometry args={[0.08, 8, 6]} /><meshLambertMaterial color={["#E85A7A", "#F2D24A", "#F4F0EC", "#D84A4A", "#9A6AD0"][i]} /></mesh>)}</group>)}
    {/* garden: stepping stones, vegetable rows, flower beds, bushes, picket fence, apple tree, wheelbarrow */}
    {[0.6, 1.4, 2.2, 3.0, 3.8, 4.6].map((z, k) => <mesh key={"ss" + k} rotation={[-Math.PI / 2, 0, (k % 2) * 0.4]} position={[-0.4 + (k % 2) * 0.12, 0.012, z]}><circleGeometry args={[0.36, 7]} /><meshLambertMaterial color={k % 2 ? "#8E887E" : "#9C968A"} /></mesh>)}
    {[1.8, 2.6, 3.4, 4.2].map((z, k) => <group key={"vr" + k}><B p={[2.9, 0.08, z]} s={[3.2, 0.16, 0.5]} c="#6a4e36" e={false} />
      {Array.from({ length: 6 }, (_, i) => <Puff key={i} p={[1.6 + i * 0.52, 0.28, z]} s={[0.2, 0.16, 0.2]} c={k % 2 ? "#4E7A3E" : "#5E8A44"} />)}</group>)}
    {[[-3.2, 0.7], [-2.0, 0.6], [-5.6, 0.8], [1.6, 0.6]].map(([x, z], k) => <group key={"fl" + k}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[x + (rnd(k * 9 + i) - 0.5) * 0.9, 0.18 + rnd(i) * 0.08, z + (rnd(k * 13 + i) - 0.5) * 0.4]}><sphereGeometry args={[0.06, 8, 6]} /><meshLambertMaterial color={["#E85A7A", "#F2D24A", "#F4F0EC", "#9A6AD0", "#E88A3A"][(i + k) % 5]} /></mesh>)}
      <Puff p={[x, 0.1, z]} s={[0.5, 0.12, 0.22]} c="#4E7A3E" /></group>)}
    {[[-6.0, 4.9, 0.6], [-5.0, 5.1, 0.45], [5.6, 5.0, 0.55], [6.4, 4.7, 0.7], [4.4, 0.4, 0.5]].map(([x, z, s], k) => <Puff key={"bu" + k} p={[x, s * 0.8, z]} s={[s * 1.2, s, s]} c={["#4E7A3E", "#5E8A44", "#3E6A3A", "#6A9A4A", "#4A7040"][k]} />)}
    {Array.from({ length: 28 }, (_, k) => <group key={"pk" + k}><B p={[-6.6 + k * 0.48, 0.45, 5.6]} s={[0.12, 0.9, 0.05]} c="#E8E0CC" /><mesh position={[-6.6 + k * 0.48, 0.93, 5.6]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.085, 0.085, 0.05]} /><meshLambertMaterial color="#E8E0CC" /></mesh></group>)}
    {[0.3, 0.68].map((y) => <B key={"fr" + y} p={[0.1, y, 5.57]} s={[13.4, 0.07, 0.04]} c="#D8D0BC" />)}
    <Tree p={[-4.6, 0, 2.2]} k={3} sc={1.25} />
    {[0, 1, 2, 3, 4].map((i) => <mesh key={"ap" + i} position={[-4.6 + (rnd(i * 3) - 0.5) * 2.2, 2.6 + rnd(i * 5) * 1.0, 2.9]}><sphereGeometry args={[0.1, 10, 8]} /><meshLambertMaterial color="#C8303C" /></mesh>)}
    <group position={[4.8, 0, 1.0]} rotation={[0, -0.5, 0]}><B p={[0, 0.5, 0]} s={[0.9, 0.35, 0.7]} c="#7A5A3A" /><C p={[0.55, 0.25, 0]} r={0.25} h={0.08} c="#4a3020" /><B p={[-0.8, 0.45, 0.2]} s={[0.8, 0.06, 0.06]} c="#5a3e2a" /><B p={[-0.8, 0.45, -0.2]} s={[0.8, 0.06, 0.06]} c="#5a3e2a" /></group>
    {Array.from({ length: 8 }, (_, k) => { const u = (t * 0.12 + k / 8) % 1; return <mesh key={"lf" + k} position={[-6 + u * 12, 0.3 + Math.abs(Math.sin(u * 9 + k)) * 1.4, 1.5 + rnd(k) * 3]} rotation={[t * 2 + k, t + k, 0]}><planeGeometry args={[0.12, 0.08]} /><meshLambertMaterial color={k % 2 ? "#C8903A" : "#A8603A"} side={2} /></mesh>; })}
    <Tree p={[-12, 0, -8]} k={1} sc={1.4} /><Tree p={[9, 0, -10]} k={2} sc={1.5} /><Tree p={[14, 0, -4]} k={4} sc={1.2} />
    {[-24, -8, 10, 26].map((x, k) => <Puff key={"hh" + k} p={[x, -3, -50]} s={[16, 8, 8]} c={k % 2 ? "#6E8A5E" : "#7A9468"} />)}
  </InkW.Provider>
);

// ------------------------------------------------------------------ Marrow House interior (arc 4): the family room at night
/** linear keys [[t, v], ...] -> value at t */
export const keyAt = (keys: [number, number][] | undefined, t: number, d = 0) => { if (!keys?.length) return d; if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return v0 + (v1 - v0) * (t - t0) / Math.max(1e-6, t1 - t0); } return keys[keys.length - 1][1]; };
/**
 * The room set (plain "widow" bed, hearth right, door far right) plus Marrow details: the bottom of the stairs (left), the iron lantern on its
 * hook beside the door, the moonlight square that crawls across the floor as the hours pass. setProps: window, dark, door [[t,v]],
 * fireK [[t,v]] (1 = full fire, 0 = cold ash), hook [[t,v]] (lantern on the hook), moon [[t, x]] (moon square x on the floor), sleepers.
 */
export const MarrowHouseSet: React.FC<{ cam: SetCam; t: number } & Record<string, unknown>> = ({ cam, t, window: win, dark = true, door, fireK, hook, moon, sleepers }) => {
  const fk = keyAt(fireK as [number, number][], t, 1), fire = Math.max(0.02, fk * (1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23))), hk = keyAt(hook as [number, number][], t, 0);
  const mx = keyAt(moon as [number, number][], t, -3.6);
  return <>
    <TudorRoomSet cam={cam} theme="widow" dark={dark as boolean} window={(win as string) ?? "#2a3260"} fire={fire} door={keyAt(door as [number, number][], t, 0)} sleepers={sleepers as never} />
    {/* stairs up to the loft: four oak steps along the back wall, a newel post + rail */}
    {[0, 1, 2, 3].map((i) => <B key={"stp" + i} p={[-6.2 - i * 0.36, (i + 1) * 0.11, 0.62]} s={[0.36, (i + 1) * 0.22, 1.0]} c={i % 2 ? "#6A4A30" : "#74523A"} />)}
    <B p={[-5.98, 0.5, 1.12]} s={[0.1, 1.0, 0.1]} c="#4A3220" /><B p={[-6.65, 0.95, 1.12]} s={[1.4, 0.07, 0.07]} c="#4A3220" rot={[0, 0, 0.3]} />
    {/* the lantern hook by the door + the lantern while it hangs there */}
    <B p={[4.05, 2.05, 0.12]} s={[0.05, 0.2, 0.12]} c="#1A1820" />
    {hk > 0.5 && <group position={[4.05, 1.72, 0.2]}>
      <B p={[0, 0.0, 0]} s={[0.2, 0.3, 0.2]} c="#2A2630" /><Emit p={[0, 0.0, 0.105]} s={[0.14, 0.22]} c={dark ? "#FFD890" : "#E8D0A0"} />
      <mesh position={[0, 0, 0.12]}><circleGeometry args={[0.45, 24]} /><meshBasicMaterial color="#FFB050" transparent opacity={0.18} depthWrite={false} toneMapped={false} /></mesh></group>}
    {/* moonlight square on the floor boards */}
    {dark && mx > -9 && <mesh position={[mx, 0.085, 2.4]} rotation={[-Math.PI / 2, 0, 0.35]} renderOrder={3}><planeGeometry args={[1.5, 1.9]} /><meshBasicMaterial color="#B8C8FF" transparent opacity={0.22} depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} /></mesh>}
  </>;
};
