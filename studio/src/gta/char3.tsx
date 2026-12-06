import React, { useMemo } from "react";
import * as THREE from "three";
import { Pose } from "./char";

/**
 * Characters v4 — INSPIRED by Miko's construction (not copied):
 *  - big round white head on a tiny white neck with a collar tab
 *  - hair = a cap glued to the skull (head is "cut" where the hair sits), scalloped hairline, 2-3 strand lines, separate bun/pony
 *  - flat clothes: one colour + one long sheen stripe per sleeve, structure drawn as ink lines (pocket, seams), thick black outline
 *  - soft pale rim glow around the whole silhouette
 *  - mitten hands with a thumb, simple shoes with soles; real joints so arms/legs bend and walk
 * A generator (Design) so main cast AND many NPCs come from the same parts.
 */
export type V3 = [number, number, number];
export const INK = "#16121C";
const W = 0.017;          // ink thickness (m)
const HALO = "#E9ECFF";   // rim glow colour

const Mat: React.FC<{ c: string; map?: THREE.Texture }> = ({ c, map }) => <meshLambertMaterial color={c} map={map} />;
const InkM = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;
const HaloM = () => <meshBasicMaterial color={HALO} side={THREE.BackSide} transparent opacity={0.28} depthWrite={false} />;

const Limb: React.FC<{ len: number; r: number; r2?: number; c: string; map?: THREE.Texture; halo?: boolean }> = ({ len, r, r2 = r, c, map, halo = false }) => {
  const mk = (a: number, b: number) => { const g = new THREE.CylinderGeometry(a, b, len, 28); g.translate(0, -len / 2, 0); return g; };
  const g = useMemo(() => mk(r, r2), [len, r, r2]), gi = useMemo(() => mk(r + W, r2 + W), [len, r, r2]), gh = useMemo(() => mk(r + W + 0.018, r2 + W + 0.018), [len, r, r2]);
  return (<>
    <mesh geometry={g}><Mat c={c} map={map} /></mesh><mesh geometry={gi}><InkM /></mesh>{halo && <mesh geometry={gh}><HaloM /></mesh>}
    {[0, -len].map((y, i) => { const rr = i ? r2 : r; return <group key={i} position={[0, y, 0]}><mesh><sphereGeometry args={[rr, 24, 16]} /><Mat c={c} map={map} /></mesh><mesh><sphereGeometry args={[rr + W, 24, 16]} /><InkM /></mesh>{halo && <mesh><sphereGeometry args={[rr + W + 0.018, 20, 12]} /><HaloM /></mesh>}</group>; })}
  </>);
};
const Blob: React.FC<{ p?: V3; s: V3; c: string; r?: V3; ink?: boolean; halo?: boolean }> = ({ p, s, c, r, ink = true, halo }) => (
  <group position={p} rotation={r}>
    <mesh scale={s}><sphereGeometry args={[1, 40, 28]} /><Mat c={c} /></mesh>
    {ink && <mesh scale={[s[0] + W, s[1] + W, s[2] + W]}><sphereGeometry args={[1, 40, 28]} /><InkM /></mesh>}
    
  </group>
);
/** ink line drawn ON a surface: thin capsule from a to b */
const Line: React.FC<{ a: V3; b: V3; w?: number; c?: string }> = ({ a, b, w = 0.006, c = INK }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh position={A.clone().add(B).multiplyScalar(0.5).toArray() as V3} quaternion={q}><capsuleGeometry args={[w, len, 4, 8]} /><meshBasicMaterial color={c} /></mesh>;
};
/** flat details WITH a black outline (everything on a character is outlined) */
const Dot: React.FC<{ p: V3; r: number; c: string; seg?: number; rot?: V3 }> = ({ p, r, c, seg = 20, rot }) => (
  <group position={p} rotation={rot}><mesh><circleGeometry args={[r + 0.006, seg]} /><meshBasicMaterial color={INK} /></mesh><mesh position={[0, 0, 0.001]}><circleGeometry args={[r, seg]} /><meshBasicMaterial color={c} /></mesh></group>
);
const Rect: React.FC<{ p: V3; w: number; h: number; c: string; rot?: V3 }> = ({ p, w, h, c, rot }) => (
  <group position={p} rotation={rot}><mesh><planeGeometry args={[w + 0.012, h + 0.012]} /><meshBasicMaterial color={INK} /></mesh><mesh position={[0, 0, 0.001]}><planeGeometry args={[w, h]} /><meshLambertMaterial color={c} /></mesh></group>
);
const Band: React.FC<{ y: number; r: number; c: string; tube?: number }> = ({ y, r, c, tube = 0.022 }) => (
  <group position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.72, 1]}><mesh><torusGeometry args={[r, tube, 10, 48]} /><Mat c={c} /></mesh><mesh><torusGeometry args={[r, tube + W, 10, 48]} /><InkM /></mesh></group>
);
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, "0")).join(""); };
const onS = (R: number, x: number, y: number, lift = 0.002): V3 => [x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift];
const rotS = (R: number, x: number, y: number): V3 => [-Math.asin(Math.max(-1, Math.min(1, y / R))), Math.asin(Math.max(-1, Math.min(1, x / R))), 0];

/* ---------------- design ---------------- */
export type Design = {
  name: string; H: number; headR: number; build: "slim" | "avg" | "big" | "round" | "broad"; female?: boolean;
  hair: { kind: "longbangs" | "fringe" | "pony" | "bob" | "bun" | "curly" | "bald" | "slick" | "long" | "buzz" | "afro" | "mohawk" | "pigtails" | "spiky" | "braid" | "sidepart" | "topknot" | "wavy"; c: string };
  hat?: { kind: "cap" | "police" | "beanie" | "helmet"; c: string; c2?: string };
  top: { kind: "hoodie" | "tee" | "hawaii" | "uniform" | "suit" | "cardigan" | "tank" | "jacket" | "polo"; c: string; c2?: string };
  bottom: { kind: "jeans" | "shorts" | "skirt" | "pants"; c: string };
  shoes: { kind: "sneaker" | "boot" | "sandal" | "loafer"; c: string; c2?: string };
  face?: { lashes?: boolean; beard?: "stubble" | "full"; beardC?: string; moustache?: string; glasses?: "glasses" | "shades"; earrings?: string; blush?: boolean };
  apron?: string; chain?: boolean; badge?: boolean; nametag?: boolean; prop?: "coffee" | "iguana" | "phone" | "mop";
};
const BUILD = { slim: { sh: 0.165, ch: 0.135, wa: 0.115, hip: 0.125, belly: 0, leg: 0.054, arm: 0.044 }, avg: { sh: 0.185, ch: 0.155, wa: 0.14, hip: 0.135, belly: 0, leg: 0.06, arm: 0.05 },
  big: { sh: 0.235, ch: 0.2, wa: 0.205, hip: 0.17, belly: 0.09, leg: 0.074, arm: 0.064 }, round: { sh: 0.24, ch: 0.22, wa: 0.24, hip: 0.19, belly: 0.13, leg: 0.078, arm: 0.066 }, broad: { sh: 0.26, ch: 0.215, wa: 0.17, hip: 0.15, belly: 0.03, leg: 0.074, arm: 0.066 } };
export const SKIN = "#F2F0F6";

/* ---------------- prints ---------------- */
const TX: Record<string, THREE.CanvasTexture> = {};
const tex = (k: string, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => { if (TX[k]) return TX[k]; const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return (TX[k] = t); };
const hawaii = (base: string) => tex("hw" + base, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2E7A56"; [[60, 40], [180, 120], [90, 200], [220, 230], [20, 140]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 30, 11, 0.6, 0, 7); g.fill(); });
  const fl = (x: number, y: number, s: number, c: string) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.9, s * 0.55, a, 0, 7); g.fill(); } g.fillStyle = "#F2D66A"; g.beginPath(); g.arc(x, y, s * 0.35, 0, 7); g.fill(); };
  fl(50, 70, 20, "#E0506E"); fl(170, 60, 16, "#F7EFE6"); fl(200, 170, 22, "#E0506E"); fl(70, 180, 15, "#E8A43A"); fl(130, 240, 18, "#F7EFE6"); }, [2, 2]);

/* ---------------- face ---------------- */
export type Expr3 = { eyes?: "open" | "closed" | "happy" | "wide"; lid?: number; brow?: number; mouth?: "flat" | "smile" | "grin" | "o" | "frown" | "smirk" | "laugh"; talk?: number; gaze?: [number, number] };
const Face: React.FC<{ R: number; e: Expr3; blink: number; d: Design }> = ({ R, e, blink, d }) => {
  const eyes = blink > 0.6 ? "closed" : e.eyes ?? "open", lid = Math.max(e.lid ?? 0, blink * 0.7), brow = e.brow ?? 0, [gx, gy] = e.gaze ?? [0, 0];
  const EX = 0.33 * R, EY = 0.02 * R, ew = 0.085 * R * (eyes === "wide" ? 1.25 : 1), eh = 0.14 * R * (eyes === "wide" ? 1.2 : 1), talk = e.talk ?? 0, mouth = talk > 0.05 ? "talk" : e.mouth ?? "flat";
  return (
    <group>
      {[-1, 1].map((sd) => { const x = sd * EX + gx * R * 0.08, y = EY + gy * R * 0.06;
        if (eyes === "closed" || eyes === "happy") return <mesh key={sd} position={onS(R, x, y)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], eyes === "happy" ? 0 : Math.PI]}><torusGeometry args={[ew * 1.1, R * 0.026, 8, 24, Math.PI * 0.8]} /><meshBasicMaterial color={INK} /></mesh>;
        return (<group key={sd} position={onS(R, x, y)} rotation={rotS(R, x, y)}>
          <mesh scale={[ew, eh * (1 - lid * 0.55), 0.01]} position={[0, -eh * lid * 0.4, 0]}><sphereGeometry args={[1, 28, 18]} /><meshBasicMaterial color={INK} /></mesh>
          <mesh position={[ew * 0.3, eh * 0.35 - eh * lid * 0.4, 0.012]} scale={[ew * 0.32, ew * 0.32, 0.004]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
          {lid > 0.08 && <mesh position={[0, eh * (1 - lid * 1.2), 0.008]}><boxGeometry args={[ew * 2.6, R * 0.035, 0.004]} /><meshBasicMaterial color={INK} /></mesh>}
          {d.face?.lashes && [0, 1].map((k) => <mesh key={k} position={[sd * ew * (1.0 + k * 0.25), eh * (0.65 - k * 0.35), 0.01]} rotation={[0, 0, sd * (0.9 + k * 0.45)]}><capsuleGeometry args={[R * 0.012, R * 0.06, 4, 8]} /><meshBasicMaterial color={INK} /></mesh>)}
        </group>); })}
      {[-1, 1].map((sd) => { const x = sd * EX, y = 0.3 * R + brow * 0.05 * R; return <mesh key={"b" + sd} position={onS(R, x, y, 0.004)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], Math.PI / 2 - sd * (brow * 0.4 + (d.face?.lashes ? -0.1 : 0.04))]}><capsuleGeometry args={[R * (d.face?.lashes ? 0.022 : 0.032), R * 0.17, 8, 16]} /><meshBasicMaterial color={INK} /></mesh>; })}
      {(() => {
        const MY = -0.36 * R, P = onS(R, 0, MY, 0.004), Rt = rotS(R, 0, MY);
        if (mouth === "flat") return <mesh position={P} rotation={[Rt[0], Rt[1], Math.PI / 2]}><capsuleGeometry args={[R * 0.02, R * 0.1, 6, 12]} /><meshBasicMaterial color={INK} /></mesh>;
        if (mouth === "smile" || mouth === "frown" || mouth === "smirk") return <mesh position={mouth === "smirk" ? onS(R, 0.06 * R, MY + 0.02 * R, 0.004) : P} rotation={[Rt[0], Rt[1], mouth === "frown" ? 0 : Math.PI + (mouth === "smirk" ? 0.4 : 0)]}><torusGeometry args={[R * 0.11, R * 0.022, 8, 24, Math.PI * (mouth === "smirk" ? 0.5 : 0.7)]} /><meshBasicMaterial color={INK} /></mesh>;
        const [w, h] = mouth === "talk" ? [0.07 + talk * 0.04, 0.025 + talk * 0.08] : mouth === "o" ? [0.06, 0.075] : mouth === "laugh" ? [0.13, 0.11] : [0.12, 0.08];
        const half = mouth === "grin" || mouth === "laugh";
        return (<group position={P} rotation={Rt}>
          <mesh scale={[R * (w + 0.02), R * (h + 0.02), 0.009]} position={[0, half ? -R * 0.015 : 0, -0.001]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color={INK} side={THREE.DoubleSide} /></mesh>
          <mesh scale={[R * w, R * h, 0.01]} position={[0, half ? -R * 0.015 : 0, 0]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color="#7A2A3A" side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, -R * h * (half ? 0.9 : 0.45), 0.004]} scale={[R * w * 0.6, R * Math.max(0.015, h * 0.32), 0.004]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#E27A88" /></mesh>
        </group>);
      })()}
      {(d.face?.blush || d.female) && [-1, 1].map((sd) => <mesh key={"c" + sd} position={onS(R, sd * 0.56 * R, -0.18 * R)} rotation={rotS(R, sd * 0.56 * R, -0.18 * R)} scale={[R * 0.11, R * 0.055, 0.003]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#F4B0B8" transparent opacity={0.6} /></mesh>)}
      {d.face?.beard === "stubble" && Array.from({ length: 34 }, (_, i) => { const a = -2.55 + (i % 17) / 16 * 2.1, rr = 0.5 + Math.floor(i / 17) * 0.12; return <mesh key={"st" + i} position={onS(R, Math.cos(a) * rr * R, Math.sin(a) * rr * R * 1.1 - 0.08 * R, 0.003)}><sphereGeometry args={[R * 0.018, 8, 6]} /><meshBasicMaterial color="#9A929E" /></mesh>; })}
      {d.face?.beard === "full" && <Blob p={[0, -0.5 * R, 0.55 * R]} s={[R * 0.62, R * 0.42, R * 0.4]} c={d.face.beardC ?? "#7A4A2E"} />}
      {d.face?.moustache && <Blob p={onS(R, 0, -0.22 * R, 0.015)} s={[R * 0.3, R * 0.085, R * 0.07]} c={d.face.moustache} />}
      {d.face?.glasses && [-1, 1].map((sd) => d.face!.glasses === "shades"
        ? <mesh key={"g" + sd} position={onS(R, sd * 0.33 * R, 0.03 * R, 0.014)} rotation={rotS(R, sd * 0.33 * R, 0.03 * R)} scale={[R * 0.2, R * 0.13, 0.008]}><sphereGeometry args={[1, 24, 14]} /><meshBasicMaterial color="#1A1622" /></mesh>
        : <mesh key={"g" + sd} position={onS(R, sd * 0.33 * R, 0.03 * R, 0.014)} rotation={rotS(R, sd * 0.33 * R, 0.03 * R)}><torusGeometry args={[R * 0.15, R * 0.018, 8, 28]} /><meshBasicMaterial color={INK} /></mesh>)}
      {d.face?.glasses && <mesh position={onS(R, 0, 0.08 * R, 0.015)}><boxGeometry args={[R * 0.22, R * 0.03, 0.006]} /><meshBasicMaterial color={INK} /></mesh>}
    </group>
  );
};

/* ---------------- hair & hats: caps glued to the skull ---------------- */
const Cap: React.FC<{ R: number; c: string; theta: number; tilt?: number; k?: number; lobes?: boolean }> = ({ R, c, theta, tilt = -0.35, k = 1.012, lobes = true }) => (
  <group rotation={[tilt, 0, 0]}>
    <mesh scale={R * k}><sphereGeometry args={[1, 56, 28, 0, Math.PI * 2, 0, theta]} /><Mat c={c} /></mesh>
    <mesh scale={R * k + W}><sphereGeometry args={[1, 56, 28, 0, Math.PI * 2, 0, theta]} /><InkM /></mesh>
    {/* scalloped hairline: lobes along the cap edge */}
    {lobes && Array.from({ length: 7 }, (_, i) => { const a = -Math.PI * 0.38 + (i / 6) * Math.PI * 0.76, y = Math.cos(theta) * R * k, rr = Math.sin(theta) * R * k; return <Blob key={i} p={[Math.sin(a) * rr, y - 0.006, Math.cos(a) * rr]} s={[R * 0.17, R * 0.08, R * 0.05]} r={[0, a, 0]} c={c} ink={false} />; })}
  </group>
);
const Strands: React.FC<{ R: number; c: string }> = ({ R, c }) => <>{[-0.3, 0, 0.3].map((x, i) => <mesh key={i} position={[x * R, R * 0.78, R * 0.42]} rotation={[-0.75, 0, x * 0.6]}><torusGeometry args={[R * 0.55, R * 0.012, 4, 20, 0.9]} /><meshBasicMaterial color={shade(c, 0.7)} /></mesh>)}</>;
const HairHat: React.FC<{ d: Design; R: number; t: number }> = ({ d, R, t }) => {
  const h = d.hair, c = h.c, sw = Math.sin(t * 2.3) * 0.05;
  const hair = (() => {
    switch (h.kind) {
      case "bald": return null;
      case "buzz": return <Cap R={R} c={c} theta={1.15} tilt={-0.25} k={1.004} />;
      case "fringe": return (<><Cap R={R} c={c} theta={1.2} tilt={-0.42} /><Strands R={R} c={c} />{[-0.2, 0.1].map((x, i) => <Blob key={i} p={[x * R, R * 1.0, -0.05 * R]} s={[R * 0.12, R * 0.22, R * 0.12]} r={[-0.3, 0, -0.6 + i * 0.4]} c={c} />)}</>);
      case "slick": return (<><Cap R={R} c={c} theta={1.15} tilt={-0.2} /><Blob p={[0, R * 0.86, R * 0.28]} s={[R * 0.62, R * 0.3, R * 0.55]} r={[-0.35, 0, 0]} c={c} /><Strands R={R} c={c} /></>);
      case "bun": return (<><Cap R={R} c={c} theta={1.3} tilt={-0.3} /><Strands R={R} c={c} /><Blob p={[0, R * 1.08, -R * 0.3]} s={[R * 0.32, R * 0.3, R * 0.32]} c={c} /></>);
      case "pony": return (<><Cap R={R} c={c} theta={1.35} tilt={-0.3} /><Strands R={R} c={c} />
        <Blob p={[0, R * 0.78, -R * 0.75]} s={[R * 0.13, R * 0.11, R * 0.13]} c="#F2C84B" />
        <group position={[R * 0.35, R * 0.75, -R * 0.75]} rotation={[0.4 + sw, 0.5, -0.65 + sw * 0.6]}>{[0, 1, 2].map((k) => <Blob key={k} p={[0, -R * (0.22 + k * 0.3), -R * 0.06 * k]} s={[R * (0.22 - k * 0.04), R * 0.24, R * (0.2 - k * 0.04)]} c={c} />)}</group>
        {[-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.93, -R * 0.15, R * 0.15]} s={[R * 0.1, R * 0.32, R * 0.12]} c={c} />)}</>);
      case "bob": return (<><Cap R={R} c={c} theta={1.5} tilt={-0.25} k={1.03} /><Strands R={R} c={c} />{[-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.86, -R * 0.22, 0]} s={[R * 0.24, R * 0.42, R * 0.7]} c={c} />)}</>);
      case "longbangs": return (<><Cap R={R} c={c} theta={1.45} tilt={-0.28} k={1.02} />
        <Blob p={[-R * 0.25, R * 0.72, R * 0.55]} s={[R * 0.6, R * 0.24, R * 0.32]} r={[0.3, 0, 0.5]} c={c} />
        <Blob p={[R * 0.4, R * 0.62, R * 0.55]} s={[R * 0.42, R * 0.2, R * 0.28]} r={[0.25, 0, -0.55]} c={c} />
        <Blob p={[0, -R * 0.55, -R * 0.55]} s={[R * 0.98, R * 1.05, R * 0.42]} c={c} />
        {[-1, 1].map((sd) => <group key={sd}><Blob p={[sd * R * 0.88, -R * 0.35, R * 0.18]} s={[R * 0.22, R * 0.62, R * 0.24]} r={[0.15, 0, sd * -0.08]} c={c} /><Blob p={[sd * R * 0.82, -R * 1.0, R * 0.32]} s={[R * 0.2, R * 0.42, R * 0.2]} r={[0.35, 0, sd * 0.15]} c={c} /></group>)}
        <Rect p={[R * 0.72, R * 0.62, R * 0.62]} w={R * 0.22} h={R * 0.07} c="#F2C84B" rot={[-0.5, 0.75, -0.6]} />
        {[-0.25, 0.1, 0.4].map((x, i) => <mesh key={i} position={[x * R, R * 0.82, R * 0.38]} rotation={[-0.7, 0, x * 0.6]}><torusGeometry args={[R * 0.5, R * 0.011, 4, 18, 0.9]} /><meshBasicMaterial color={shade(c, 0.65)} /></mesh>)}</>);
      case "long": return (<><Cap R={R} c={c} theta={1.45} tilt={-0.3} /><Strands R={R} c={c} /><Blob p={[0, -R * 0.45, -R * 0.5]} s={[R * 0.95, R * 0.95, R * 0.42]} c={c} />{[-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.9, -R * 0.5, R * 0.05]} s={[R * 0.2, R * 0.85, R * 0.3]} c={c} />)}</>);
      case "afro": return (<>{Array.from({ length: 22 }, (_, i) => { const a = (i / 11) * Math.PI * 2, el = i < 11 ? 0.45 : 1.0; return <Blob key={i} p={[Math.cos(a) * Math.sin(el) * R * 1.12, Math.cos(el) * R * 1.12 + R * 0.25, Math.sin(a) * Math.sin(el) * R * 1.12 - R * 0.1]} s={[R * 0.38, R * 0.36, R * 0.38]} c={c} />; })}<Blob p={[0, R * 1.05, -R * 0.05]} s={[R * 0.6, R * 0.45, R * 0.6]} c={c} /></>);
      case "mohawk": return (<><Cap R={R} c={shade(c, 0.6)} theta={1.05} tilt={-0.2} k={1.004} />{Array.from({ length: 7 }, (_, i) => { const a = -0.9 + i * 0.32; return <Blob key={i} p={[0, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05]} s={[R * 0.1, R * 0.26, R * 0.14]} r={[a, 0, 0]} c={c} />; })}</>);
      case "pigtails": return (<><Cap R={R} c={c} theta={1.3} tilt={-0.3} /><Strands R={R} c={c} />{[-1, 1].map((sd) => <group key={sd}><Blob p={[sd * R * 0.95, R * 0.35, -R * 0.15]} s={[R * 0.12, R * 0.1, R * 0.12]} c="#E85A8A" /><Blob p={[sd * R * 1.18, R * 0.0, -R * 0.2]} s={[R * 0.22, R * 0.42, R * 0.22]} r={[0, 0, sd * 0.35]} c={c} /></group>)}</>);
      case "spiky": return (<><Cap R={R} c={c} theta={1.15} tilt={-0.25} />{Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return <Blob key={i} p={[Math.cos(a) * R * 0.5, R * 0.95, Math.sin(a) * R * 0.5 - R * 0.05]} s={[R * 0.1, R * 0.3, R * 0.1]} r={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]} c={c} />; })}</>);
      case "braid": return (<><Cap R={R} c={c} theta={1.35} tilt={-0.3} /><Strands R={R} c={c} />{Array.from({ length: 6 }, (_, i) => <Blob key={i} p={[R * 0.05 * (i % 2 ? 1 : -1), -R * (0.1 + i * 0.22), -R * (0.85 + i * 0.03)]} s={[R * 0.15, R * 0.14, R * 0.13]} c={c} />)}<Blob p={[0, -R * 1.4, -R * 1.0]} s={[R * 0.08, R * 0.07, R * 0.08]} c="#5FA8C8" /></>);
      case "sidepart": return (<><Cap R={R} c={c} theta={1.3} tilt={-0.4} k={1.02} />
        <Blob p={[R * 0.12, R * 0.8, R * 0.5]} s={[R * 0.82, R * 0.26, R * 0.5]} r={[-0.35, 0, -0.28]} c={c} />
        <Blob p={[R * 0.68, R * 0.42, R * 0.62]} s={[R * 0.24, R * 0.2, R * 0.2]} r={[0, 0, -1.0]} c={c} />
        <Blob p={[-R * 0.2, R * 1.04, -R * 0.2]} s={[R * 0.12, R * 0.2, R * 0.12]} r={[-0.5, 0, 0.4]} c={c} />
        {[0.0, 0.28].map((x, i) => <mesh key={i} position={[x * R, R * 0.86, R * 0.44]} rotation={[-0.55, 0, -0.45]}><torusGeometry args={[R * 0.46, R * 0.011, 4, 18, 0.9]} /><meshBasicMaterial color={shade(c, 0.6)} /></mesh>)}</>);
      case "topknot": return (<><Cap R={R} c={c} theta={1.2} tilt={-0.2} /><Strands R={R} c={c} /><Blob p={[0, R * 1.18, -R * 0.05]} s={[R * 0.22, R * 0.2, R * 0.22]} c={c} /></>);
      case "wavy": return (<><Cap R={R} c={c} theta={1.45} tilt={-0.3} /><Strands R={R} c={c} />{[-1, 1].map((sd) => [0, 1, 2].map((k) => <Blob key={sd + "-" + k} p={[sd * R * (0.9 + (k % 2) * 0.06), -R * (0.15 + k * 0.32), R * 0.0]} s={[R * 0.2, R * 0.2, R * 0.28]} c={c} />))}<Blob p={[0, -R * 0.4, -R * 0.5]} s={[R * 0.9, R * 0.8, R * 0.4]} c={c} /></>);
      case "curly": return (<>{Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, el = 0.55 + (i % 3) * 0.25; return <Blob key={i} p={[Math.cos(a) * Math.sin(el) * R * 0.95, Math.cos(el) * R * 0.95 + R * 0.1, Math.sin(a) * Math.sin(el) * R * 0.95 - R * 0.05]} s={[R * 0.32, R * 0.3, R * 0.32]} c={c} />; })}</>);
    }
  })();
  const hat = d.hat && (() => {
    const hc = d.hat.c;
    switch (d.hat.kind) {
      case "cap": return (<group rotation={[-0.12, 0, 0]}>
        <Cap R={R} c={hc} theta={1.32} tilt={0} k={1.045} lobes={false} />
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} rotation={[0, (i * Math.PI) / 3 + Math.PI / 6, 0]}><torusGeometry args={[R * 1.05, R * 0.012, 4, 24, Math.PI * 0.45]} /><meshBasicMaterial color={shade(hc, 0.6)} /></mesh>)}
        <Blob p={[0, R * 1.05, 0]} s={[R * 0.09, R * 0.05, R * 0.09]} c={shade(hc, 0.85)} />
        <group position={[0, R * 0.3, R * 0.62]} rotation={[0.18, 0, 0]}>
          <mesh scale={[R * 0.82, R * 0.07, R * 0.62]} position={[0, 0, R * 0.3]}><sphereGeometry args={[1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={d.hat.c2 ?? shade(hc, 0.85)} /></mesh>
          <mesh scale={[R * 0.82 + W, R * 0.07 + W, R * 0.62 + W]} position={[0, 0, R * 0.3]}><sphereGeometry args={[1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><InkM /></mesh>
        </group>
      </group>);
      case "beanie": return (<><Cap R={R} c={hc} theta={1.2} tilt={-0.12} k={1.05} lobes={false} /><group position={[0, R * 0.4, 0]} rotation={[-0.12, 0, 0]}><mesh><cylinderGeometry args={[R * 0.97, R * 0.97, R * 0.22, 48, 1, true]} /><Mat c={d.hat.c2 ?? shade(hc, 0.85)} /></mesh></group><Blob p={[0, R * 1.12, -R * 0.1]} s={[R * 0.17, R * 0.17, R * 0.17]} c={d.hat.c2 ?? hc} /></>);
      case "helmet": return (<><Cap R={R} c={hc} theta={1.25} tilt={-0.15} k={1.1} lobes={false} />{[-0.35, 0, 0.35].map((x) => <Line key={x} a={[x * R, R * 1.1, R * 0.2]} b={[x * R, R * 0.9, -R * 0.6]} w={0.008} c={shade(hc, 0.7)} />)}</>);
      case "police": return (<><Cap R={R} c={hc} theta={1.05} tilt={-0.12} k={1.03} lobes={false} /><group position={[0, R * 0.82, -R * 0.05]} rotation={[-0.12, 0, 0]}><mesh><cylinderGeometry args={[R * 1.02, R * 0.95, R * 0.4, 48]} /><Mat c={hc} /></mesh><mesh scale={[1.03, 1.05, 1.03]}><cylinderGeometry args={[R * 1.02, R * 0.95, R * 0.4, 48]} /><InkM /></mesh></group>
        <group position={[0, R * 0.6, R * 0.6]} rotation={[0.3, 0, 0]}><mesh><cylinderGeometry args={[R * 0.68, R * 0.68, R * 0.05, 40, 1, false, -Math.PI / 2, Math.PI]} /><meshBasicMaterial color={INK} /></mesh></group>
        <Dot p={[0, R * 0.85, R * 0.98]} r={R * 0.12} c="#F2C84B" seg={6} /></>);
    }
  })();
  return <>{d.hat && d.hat.kind !== "beanie" && d.hat.kind !== "helmet" && h.kind !== "bald" ? <group>{h.kind === "long" || h.kind === "pony" || h.kind === "bob" ? hair : null}</group> : hair}{hat}
    {d.face?.earrings && [-1, 1].map((sd) => <Blob key={"er" + sd} p={[sd * R * 1.0, -R * 0.3, R * 0.05]} s={[R * 0.06, R * 0.06, R * 0.06]} c={d.face!.earrings!} />)}</>;
};

/* ---------------- shoes ---------------- */
const Shoe: React.FC<{ d: Design; sd: number }> = ({ d, sd }) => {
  const s = d.shoes, c2 = s.c2 ?? "#EDE6DE";
  if (s.kind === "sandal") return (<group><Blob p={[0, -0.06, 0.05]} s={[0.055, 0.016, 0.13]} c={c2} /><Blob p={[0, -0.035, 0.04]} s={[0.05, 0.028, 0.1]} c={SKIN} /><Line a={[-0.045, -0.03, 0.08]} b={[0.045, -0.03, 0.08]} w={0.012} c={s.c} /></group>);
  const tall = s.kind === "boot";
  return (<group>
    <Blob p={[0, -0.025, 0.06]} s={[0.058, tall ? 0.06 : 0.048, 0.125]} c={s.c} />
    {tall && <Blob p={[0, 0.02, 0]} s={[0.058, 0.07, 0.07]} c={s.c} />}
    <Blob p={[0, -0.062, 0.06]} s={[0.064, 0.02, 0.135]} c={c2} />
    {s.kind === "sneaker" && <>{[0, 1, 2].map((k) => <Line key={k} a={[-0.025, 0.0 + k * 0.012, 0.08 - k * 0.018]} b={[0.025, 0.0 + k * 0.012, 0.08 - k * 0.018]} w={0.004} />)}<Line a={[sd * 0.058, -0.03, 0.0]} b={[sd * 0.058, -0.02, 0.1]} w={0.005} c={shade(s.c, 0.75)} /></>}
  </group>);
};

/* ---------------- the character ---------------- */
export const Char3: React.FC<{ d: Design; pose: Pose; e?: Expr3; blink?: number; p?: V3; ry?: number; t?: number }> = ({ d, pose, e = {}, blink = 0, p = [0, 0, 0], ry = 0, t = 0 }) => {
  const B = BUILD[d.build], H = d.H, R = d.headR, fem = d.female;
  const sh = fem ? B.sh * 0.88 : B.sh, hip = fem ? B.hip * 1.22 : B.hip, wa = fem ? B.wa * 0.72 : B.wa;
  const hipY = H * 0.48 + (pose.bob ?? 0), shY = H * 0.48 + H * 0.28 + (pose.bob ?? 0), neck = H * 0.035;
  const thigh = H * 0.24, shin = H * 0.21, upper = H * 0.165, fore = H * 0.15;
  const skirt = d.bottom.kind === "skirt", shorts = d.bottom.kind === "shorts";
  const tucked = d.top.kind === "uniform" || d.top.kind === "suit";
  const torso = useMemo(() => { const h = shY - hipY + 0.05, b = Math.min(B.belly, B.ch * 0.45) * 0.25, bust = fem ? 0.045 : 0, hem = tucked ? hip : hip + 0.022;
    // control points -> smooth Catmull-Rom spline: no sharp "beak" where the belly meets the chest
    const ctrl = [[hem, -0.1], [hem, -0.04], [Math.max(hip, wa) * 0.98 + b * 0.55, h * 0.18], [wa + b * 0.9, h * 0.38], [B.ch + bust * 0.4 + b * 0.45, h * 0.58], [B.ch + bust, h * 0.7], [B.ch * 0.97, h * 0.84], [sh * 0.8, h * 0.95], [0.05, h + 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
    const pts = [new THREE.Vector2(0.001, -0.1), ...new THREE.SplineCurve(ctrl).getPoints(60), new THREE.Vector2(0.001, h + 0.02)];
    return new THREE.LatheGeometry(pts, 56); }, [d.name, hipY, shY]);
  const topMap = d.top.kind === "hawaii" ? hawaii(d.top.c) : undefined, depth = 0.72;
  const sleeveShort = ["tee", "hawaii", "tank", "polo"].includes(d.top.kind), tank = d.top.kind === "tank";
  const fz = B.ch * depth + 0.006, mid = (hipY + shY) / 2;
  const legP = (sd: number) => (sd < 0 ? pose.legL : pose.legR) ?? [0, 0];
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}><circleGeometry args={[sh + 0.1, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.22} /></mesh>
      <group rotation={[pose.lean ?? 0, 0, 0]}>
        {/* legs */}
        {[-1, 1].map((sd) => { const [hp, kn] = legP(sd), pc = d.bottom.c;
          return (<group key={sd} position={[sd * hip * 0.6, hipY, 0]} rotation={[-hp, 0, 0]}>
            {shorts ? <><Limb len={thigh * 0.55} r={B.leg * 1.45} r2={B.leg * 1.35} c={pc} /><group position={[0, -thigh * 0.55, 0]}><Limb len={thigh * 0.45} r={B.leg * 0.85} c={SKIN} /></group></>
              : skirt ? <Limb len={thigh} r={B.leg * 0.95} r2={B.leg * 0.82} c={SKIN} /> : <Limb len={thigh} r={B.leg * (fem ? 1.18 : 1.1)} r2={B.leg * 0.92} c={pc} />}
            <group position={[0, -thigh, 0]} rotation={[kn, 0, 0]}>
              <Limb len={shin} r={shorts || skirt ? B.leg * 0.78 : B.leg * 0.92} r2={shorts || skirt ? B.leg * 0.6 : B.leg * 0.8} c={shorts || skirt ? SKIN : pc} />
              {d.bottom.kind === "jeans" && <Blob p={[0, -shin + 0.03, 0]} s={[B.leg * 0.95, 0.022, B.leg * 0.95]} c={shade(pc, 1.2)} />}
              <group position={[0, -shin, 0]} rotation={[-(kn - hp) * 0.4, 0, 0]}><Shoe d={d} sd={sd} /></group>
            </group>
          </group>); })}
        {skirt && <group position={[0, hipY + 0.02, 0]} scale={[1, 1, 0.8]}><mesh><cylinderGeometry args={[wa + 0.02, hip + 0.09, H * 0.17, 40, 1, true]} /><Mat c={d.bottom.c} /></mesh><mesh scale={[1.05, 1.0, 1.05]}><cylinderGeometry args={[wa + 0.02, hip + 0.09, H * 0.17, 40, 1, true]} /><InkM /></mesh></group>}
        {/* torso */}
        <group position={[0, hipY, 0]} scale={[1, 1, depth]}>
          <mesh geometry={torso}><Mat c={d.top.c} map={topMap} /></mesh>
          <mesh geometry={torso} scale={[1 + W / B.ch, 1 + W * 0.5, 1 + W / B.ch]}><InkM /></mesh>
        </group>
        {B.belly > 0.02 && (() => { const bb = Math.min(B.belly, B.ch * 0.5), hh = shY - hipY;
          return <group position={[0, hipY + hh * 0.36, B.ch * depth * 0.42]} scale={[1, 1, 1]}>
            <mesh scale={[wa * 0.98 + bb * 0.4, hh * 0.4, B.ch * depth * 0.62 + bb * 0.9]}><sphereGeometry args={[1, 48, 32]} /><Mat c={d.top.c} map={topMap} /></mesh>
            <mesh scale={[wa * 0.98 + bb * 0.4 + W, hh * 0.4 + W, B.ch * depth * 0.62 + bb * 0.9 + W]}><sphereGeometry args={[1, 48, 32]} /><InkM /></mesh>
          </group>; })()}
        <Clothes d={d} B={B} hipY={hipY} shY={shY} fz={fz} mid={mid} sh={sh} wa={wa} />
        {/* arms with a sheen stripe on the sleeve */}
        {[-1, 1].map((sd) => { const a = sd < 0 ? pose.L : pose.R;
          return (<group key={sd} position={[sd * sh, shY - 0.045, 0]} rotation={[-a.pitch, a.twist ?? 0, sd * a.roll]}>
            {tank ? <Limb len={upper} r={B.arm * 0.95} r2={B.arm * 0.85} c={SKIN} />
              : sleeveShort ? <><Limb len={upper * 0.45} r={B.arm * 1.35} c={d.top.c} map={topMap} /><group position={[0, -upper * 0.45, 0]}><Limb len={upper * 0.55} r={B.arm * 0.92} r2={B.arm * 0.82} c={SKIN} /></group></>
              : <><Limb len={upper} r={B.arm * 1.15} r2={B.arm * 1.05} c={d.top.c} /><Line a={[sd * -B.arm * 0.5, -0.03, B.arm * 1.05]} b={[sd * -B.arm * 0.5, -upper * 0.85, B.arm * 1.0]} w={0.007} c={shade(d.top.c, 1.28)} /></>}
            <group position={[0, -upper, 0]} rotation={[-a.elbow, 0, 0]}>
              <Limb len={fore} r={sleeveShort || tank ? B.arm * 0.8 : B.arm * 1.05} r2={sleeveShort || tank ? B.arm * 0.7 : B.arm} c={sleeveShort || tank ? SKIN : d.top.c} />
              {!sleeveShort && !tank && [0, 1].map((k) => <Line key={"fold" + k} a={[-B.arm * 0.6, 0.02 - k * 0.025, B.arm * 0.95]} b={[B.arm * 0.4, 0.035 - k * 0.025, B.arm * 1.0]} w={0.003} c={shade(d.top.c, 0.6)} />)}
              {!sleeveShort && !tank && <Blob p={[0, -fore + 0.012, 0]} s={[B.arm * 1.12, 0.022, B.arm * 1.12]} c={d.top.c2 ?? shade(d.top.c, 0.85)} />}
              <group position={[0, -fore - 0.045, 0]}>
                <Blob s={[0.048, 0.055, 0.03]} c={SKIN} />
                <group position={[sd * -0.042, 0.012, 0.012]} rotation={[0.2, 0, sd * 0.75]}><Limb len={0.035} r={0.013} c={SKIN} halo={false} /></group>
                <Line a={[-0.012, -0.045, 0.031]} b={[-0.012, -0.015, 0.031]} w={0.0035} /><Line a={[0.012, -0.045, 0.031]} b={[0.012, -0.015, 0.031]} w={0.0035} />
                {d.chain && <group position={[0, -0.03, 0.03]}><mesh><torusGeometry args={[0.018, 0.005, 6, 12]} /><meshBasicMaterial color="#F2C84B" /></mesh><mesh><torusGeometry args={[0.018, 0.009, 6, 12]} /><InkM /></mesh></group>}
              </group>
            </group>
          </group>); })}
        {/* tiny white neck + collar tab + head */}
        <group position={[0, shY, 0]}>
          <group position={[0, neck + 0.015, 0]}><Limb len={neck + 0.05} r={0.036} c={SKIN} /></group>
          <mesh position={[0, neck * 0.6, 0.04]}><boxGeometry args={[0.06, 0.03, 0.01]} /><meshBasicMaterial color="#FBFAFF" /></mesh>
          <group position={[0, neck + R * 0.95, 0]} rotation={[pose.nod ?? 0, pose.yaw ?? 0, pose.tilt ?? 0]}>
            <Blob s={[R, R, R * 0.98]} c={SKIN} />
            <Face R={R} e={e} blink={blink} d={d} />
            <HairHat d={d} R={R} t={t} />
          </group>
        </group>
      </group>
    </group>
  );
};

/** clothing structure as ink lines and flat panels (Miko style: drawn, not modelled) */
const Clothes: React.FC<{ d: Design; B: (typeof BUILD)["avg"]; hipY: number; shY: number; fz: number; mid: number; sh: number; wa: number }> = ({ d, B, hipY, shY, fz, mid, sh, wa }) => {
  const c = d.top.c, dk = shade(c, 0.72), z = fz + B.belly * 0.55;
  const k = d.top.kind;
  return (<>
    {k === "hoodie" && <>
      {/* horseshoe hood around the neck, darker inside */}
      <group position={[0, shY - 0.01, -0.02]} rotation={[1.35, 0, 0]}><mesh><torusGeometry args={[0.1, 0.045, 16, 40, Math.PI * 1.45]} /><Mat c={c} /></mesh><mesh scale={[1.1, 1.1, 1.25]}><torusGeometry args={[0.1, 0.045, 16, 40, Math.PI * 1.45]} /><InkM /></mesh></group>
      <mesh position={[0, shY - 0.03, 0.03]} rotation={[1.35, 0, 0]}><circleGeometry args={[0.075, 32]} /><meshBasicMaterial color={dk} /></mesh>
      {[-0.032, 0.032].map((x) => <group key={x}><Line a={[x, shY - 0.04, fz + 0.012]} b={[x * 1.2, shY - 0.18, fz + 0.012]} w={0.0055} c={d.top.c2 ?? "#F4EEE6"} /><Blob p={[x * 1.2, shY - 0.19, fz + 0.012]} s={[0.012, 0.014, 0.008]} c={d.top.c2 ?? "#F4EEE6"} /></group>)}
      {/* kangaroo pocket drawn as a trapezoid outline */}
      {(() => { const y0 = hipY + 0.04, y1 = hipY + 0.14, a = 0.12, b2 = 0.08; return <>{[[-a, y0, a, y0], [-a, y0, -b2, y1], [a, y0, b2, y1], [-b2, y1, b2, y1]].map(([x0, Y0, x1, Y1], i) => <Line key={i} a={[x0, Y0, fz + 0.004]} b={[x1, Y1, fz + 0.004]} w={0.005} />)}</>; })()}
      
    </>}
    {k === "hawaii" && <>
      <Line a={[0, shY - 0.05, z + 0.012]} b={[0, hipY + 0.02, z + 0.012]} w={0.005} />
      {[0.2, 0.38, 0.56, 0.74].map((q) => <Dot key={q} p={[0.018, hipY + (shY - hipY) * q, z + 0.014]} r={0.009} c="#F6EDE0" />)}
      {[-1, 1].map((sd) => <Line key={sd} a={[0, shY - 0.06, fz]} b={[sd * 0.1, shY - 0.0, fz - 0.04]} w={0.006} />)}
    </>}
    {k === "uniform" && <>
      <Line a={[0, shY - 0.05, z + 0.01]} b={[0, hipY + 0.02, z + 0.01]} w={0.004} />
      {[0.25, 0.45, 0.65, 0.85].map((q) => <Dot key={q} p={[0.018, hipY + (shY - hipY) * q, z + 0.012]} r={0.009} c="#F2C84B" />)}
      {[-1, 1].map((sd) => <group key={sd}><Line a={[sd * 0.04, shY - 0.13, fz + 0.006]} b={[sd * 0.12, shY - 0.13, fz + 0.006]} w={0.004} /><Line a={[sd * 0.04, shY - 0.2, fz + 0.006]} b={[sd * 0.12, shY - 0.2, fz + 0.006]} w={0.004} /></group>)}
      {[-1, 1].map((sd) => <group key={"ep" + sd} position={[sd * sh * 0.82, shY - 0.005, 0]}><mesh><boxGeometry args={[0.09, 0.012, 0.07]} /><meshBasicMaterial color="#F2C84B" /></mesh><mesh scale={[1.15, 1.8, 1.2]}><boxGeometry args={[0.09, 0.012, 0.07]} /><InkM /></mesh></group>)}
      <Band y={hipY - 0.015} r={B.hip + 0.03} c="#1E1A26" tube={0.028} />
      <Blob p={[0.16, hipY - 0.04, 0.06]} s={[0.03, 0.05, 0.025]} c="#2A2832" /><Blob p={[-0.16, hipY - 0.035, 0.05]} s={[0.04, 0.03, 0.025]} c="#2A2832" />
    </>}
    {k === "suit" && <>
      {[-1, 1].map((sd) => <group key={sd}><Line a={[sd * 0.02, shY - 0.02, fz + 0.03]} b={[sd * 0.07, hipY + 0.1, z + 0.016]} w={0.006} /><Line a={[sd * 0.02, shY - 0.02, fz + 0.03]} b={[sd * 0.11, shY - 0.11, fz + 0.01]} w={0.006} /></group>)}
      <Rect p={[0, shY - 0.09, fz + 0.03]} w={0.05} h={0.14} c={d.top.c2 ?? "#FFF6F0"} />
      {[0.3, 0.45].map((q) => <Dot key={q} p={[0.0, hipY + (shY - hipY) * q, z + 0.02]} r={0.011} c={d.top.c2 ?? "#FFF6F0"} />)}
      <Rect p={[-0.11, shY - 0.12, fz + 0.012]} w={0.05} h={0.03} c={d.top.c2 ?? "#FFF6F0"} />
    </>}
    {k === "cardigan" && <>{[-1, 1].map((sd) => <Line key={sd} a={[sd * 0.01, shY - 0.03, fz + 0.01]} b={[sd * 0.05, hipY + 0.02, z + 0.012]} w={0.005} />)}<mesh position={[0, shY - 0.07, fz + 0.012]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.05, 3]} /><meshBasicMaterial color="#F7F2EC" /></mesh></>}
    {k === "jacket" && <><Line a={[0, shY - 0.04, z + 0.01]} b={[0, hipY + 0.01, z + 0.01]} w={0.005} c="#D8D2DE" />{[-1, 1].map((sd) => <Line key={sd} a={[sd * 0.05, hipY + 0.12, fz]} b={[sd * 0.12, hipY + 0.06, fz]} w={0.004} />)}</>}
    {k === "tee" && <Dot p={[0, mid, fz + 0.004]} r={0.045} c={d.top.c2 ?? shade(c, 1.25)} seg={24} />}
    {k === "polo" && <>
      {[-1, 1].map((sd) => <Rect key={sd} p={[sd * 0.045, shY - 0.035, fz + 0.01]} w={0.07} h={0.05} c={d.top.c2 ?? "#FFFFFF"} rot={[0.35, 0, sd * 0.6]} />)}
      <Line a={[0, shY - 0.06, fz + 0.012]} b={[0, shY - 0.16, fz + 0.012]} w={0.005} />
      {[0.1, 0.13].map((y) => <Dot key={y} p={[0.012, shY - y, fz + 0.014]} r={0.007} c="#FFFFFF" />)}
      <Dot p={[-0.075, shY - 0.13, fz + 0.01]} r={0.025} c={d.top.c2 ?? "#FFFFFF"} /><Dot p={[-0.075, shY - 0.13, fz + 0.012]} r={0.013} c={d.top.c} />
      <Line a={[-wa - 0.01, hipY + 0.03, fz - 0.02]} b={[wa + 0.01, hipY + 0.03, fz - 0.02]} w={0.004} c={dk} />
    </>}
    {k === "tank" && <Line a={[-0.06, shY - 0.04, fz]} b={[0.06, shY - 0.04, fz]} w={0.005} />}
    {d.apron && (() => { const ay = hipY + 0.02, top = shY - 0.1;
      return <>
        <Rect p={[0, (top + shY - 0.2) / 2 + 0.02, fz + 0.02]} w={0.13} h={0.12} c={d.apron} />
        <Rect p={[0, ay - 0.06, fz + 0.03]} w={0.27} h={0.24} c={d.apron} />
        <Rect p={[0.05, ay - 0.08, fz + 0.034]} w={0.1} h={0.07} c="#E36A5C" />
        <Line a={[0.0, ay - 0.045, fz + 0.04]} b={[0.1, ay - 0.045, fz + 0.04]} w={0.003} />
        <Dot p={[-0.06, top - 0.04, fz + 0.03]} r={0.018} c="#FFF4EC" />
        {[-1, 1].map((sd) => <Line key={sd} a={[sd * 0.06, top + 0.02, fz + 0.022]} b={[sd * 0.05, shY + 0.03, 0.02]} w={0.007} c={d.apron} />)}
        {[-1, 1].map((sd) => <Line key={"t" + sd} a={[sd * 0.13, ay + 0.06, fz + 0.02]} b={[sd * (wa + 0.06), ay + 0.06, 0.0]} w={0.007} c={d.apron} />)}
      </>; })()}
    {d.nametag && <><Rect p={[0.06, shY - 0.11, fz + 0.016]} w={0.07} h={0.03} c="#FBFAFF" /><Line a={[0.04, shY - 0.11, fz + 0.02]} b={[0.08, shY - 0.11, fz + 0.02]} w={0.003} /></>}
    {d.badge && <Dot p={[-0.09, shY - 0.1, fz + 0.012]} r={0.028} c="#F2C84B" seg={6} />}
    {d.chain && <group position={[0, shY - 0.05, fz + 0.03]} rotation={[0.35, 0, Math.PI]}><mesh><torusGeometry args={[0.08, 0.011, 8, 32, Math.PI]} /><meshBasicMaterial color="#F2C84B" /></mesh><mesh><torusGeometry args={[0.08, 0.017, 8, 32, Math.PI]} /><InkM /></mesh></group>}
    {d.bottom.kind !== "skirt" && (["uniform", "suit"].includes(d.top.kind) ? null : <Band y={hipY - 0.085} r={(d.female ? B.hip * 1.22 : B.hip) + 0.02} c={d.top.kind === "hoodie" ? (d.top.c2 && d.top.c2 !== "#F4EEE6" ? d.top.c2 : shade(d.top.c, 0.9)) : shade(d.top.c, 0.9)} tube={0.016} />)}
  </>);
};

/* ---------------- the cast ---------------- */
export const CAST3: Record<string, Design> = {
  you: { name: "YOU", H: 1.66, headR: 0.215, build: "avg", hair: { kind: "sidepart", c: "#2E211E" }, top: { kind: "hoodie", c: "#8C8A96", c2: "#F4EEE6" }, bottom: { kind: "jeans", c: "#3A4E80" }, shoes: { kind: "sneaker", c: "#F2EEE8", c2: "#D24A3A" } },
  mia: { name: "MIA", H: 1.7, headR: 0.2, build: "slim", female: true, hair: { kind: "longbangs", c: "#4A2A38" }, apron: "#2E3552", top: { kind: "polo", c: "#E36A5C", c2: "#FFF4EC" }, bottom: { kind: "jeans", c: "#2C2838" }, shoes: { kind: "sneaker", c: "#F2EEE8", c2: "#E36A5C" }, face: { lashes: true, earrings: "#E8C25A" }, nametag: true },
  dex: { name: "DEX", H: 1.9, headR: 0.22, build: "big", hair: { kind: "buzz", c: "#8A8690" }, hat: { kind: "cap", c: "#D8483C" }, top: { kind: "hawaii", c: "#2B8E9C" }, bottom: { kind: "shorts", c: "#B89A70" }, shoes: { kind: "sandal", c: "#6A4430", c2: "#8A5A3C" }, face: { beard: "stubble" } },
  ray: { name: "OFFICER RAY", H: 1.94, headR: 0.22, build: "broad", hair: { kind: "buzz", c: "#4A3A30" }, hat: { kind: "police", c: "#283460" }, top: { kind: "uniform", c: "#34477E" }, bottom: { kind: "pants", c: "#263058" }, shoes: { kind: "boot", c: "#1A1620", c2: "#1A1620" }, face: { moustache: "#5A4232" }, badge: true },
  tony: { name: "BIG TONY", H: 1.6, headR: 0.22, build: "round", hair: { kind: "slick", c: "#24182A" }, top: { kind: "suit", c: "#E886B2", c2: "#FFF6F0" }, bottom: { kind: "pants", c: "#E886B2" }, shoes: { kind: "loafer", c: "#FFF6F0", c2: "#C89A3A" }, face: { glasses: "shades" }, chain: true },
};
const NPC_HAIR = ["curly", "afro", "mohawk", "spiky", "sidepart", "topknot", "buzz", "slick", "fringe", "bald"] as const;
const NPC_TOP = ["tee", "tank", "jacket", "hoodie", "cardigan", "hawaii", "polo", "jacket"] as const;
const PAL = ["#E0805A", "#5FA8C8", "#E8C25A", "#8AB87A", "#B48FCB", "#E87A8A", "#4E7AB8", "#D8A070", "#6AC0B0", "#C8506A"];
const HAIRC = ["#2E211E", "#6A3E2A", "#C8A060", "#3A2A3A", "#9A4A30", "#1E1A22", "#7A7480", "#4A3020"];
export const npcDesign = (i: number): Design => {
  const r = (k: number) => { const x = Math.sin((i + 1) * 91.7 + k * 17.3) * 43758.5; return x - Math.floor(x); };
  const fem = r(1) > 0.5, hk = fem ? (["bob", "long", "bun", "pony", "curly", "afro", "pigtails", "braid", "wavy", "topknot"] as const)[Math.floor(r(2) * 10)] : NPC_HAIR[Math.floor(r(2) * NPC_HAIR.length)];
  const build = (["slim", "avg", "big", "avg", "round", "broad"] as const)[Math.floor(r(3) * 6)];
  return {
    name: `NPC ${i + 1}`, H: 1.55 + r(4) * 0.38, headR: 0.19 + r(5) * 0.03, build: fem && (build === "round" || build === "broad") ? "avg" : build, female: fem,
    hair: { kind: hk, c: HAIRC[Math.floor(r(6) * HAIRC.length)] }, hat: r(7) > 0.75 ? { kind: (["cap", "beanie", "helmet"] as const)[Math.floor(r(8) * 3)], c: PAL[Math.floor(r(9) * PAL.length)] } : undefined,
    top: { kind: NPC_TOP[Math.floor(r(10) * NPC_TOP.length)], c: PAL[Math.floor(r(11) * PAL.length)] },
    bottom: { kind: fem && r(12) > 0.55 ? "skirt" : (["jeans", "shorts", "pants"] as const)[Math.floor(r(13) * 3)], c: ["#3A4E80", "#2C2838", "#B89A70", "#5A6A4A", "#6A4A6A"][Math.floor(r(14) * 5)] },
    shoes: { kind: (["sneaker", "sneaker", "sandal", "boot", "loafer"] as const)[Math.floor(r(15) * 5)], c: ["#F2EEE8", "#2A2632", "#C24A3A", "#5FA8C8"][Math.floor(r(16) * 4)] },
    face: { lashes: fem, beard: !fem && r(17) > 0.7 ? (r(18) > 0.5 ? "stubble" : "full") : undefined, beardC: HAIRC[Math.floor(r(6) * HAIRC.length)], glasses: r(19) > 0.8 ? (r(20) > 0.5 ? "glasses" : "shades") : undefined, earrings: fem && r(21) > 0.5 ? "#E8C25A" : undefined },
  };
};
