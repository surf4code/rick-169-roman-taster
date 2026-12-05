import React, { useMemo } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/** GTA-6 "What If" three.js kit: unity-light Lambert albedo (colour = screen colour), dark edges, painted glows.
 *  Everything deterministic (seeded), animation only from t. Units metres, y up. */
export type V3 = [number, number, number];
export const INK = "#1C1838";
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const Bx: React.FC<{ p: V3; s: V3; c: string; r?: V3; e?: string | false; rr?: number; emissive?: boolean }> = ({ p, s, c, r, e = INK, rr = 0, emissive }) =>
  rr > 0 ? (
    <RoundedBox position={p} rotation={r} args={s} radius={rr} smoothness={3}>{emissive ? <meshBasicMaterial color={c} toneMapped={false} /> : <meshLambertMaterial color={c} />}{e && <Edges color={e} threshold={25} />}</RoundedBox>
  ) : (
    <mesh position={p} rotation={r}><boxGeometry args={s} />{emissive ? <meshBasicMaterial color={c} toneMapped={false} /> : <meshLambertMaterial color={c} />}{e && <Edges color={e} threshold={20} />}</mesh>
  );
export const Cy: React.FC<{ p: V3; r: number; h: number; c: string; r2?: number; rot?: V3; e?: string | false; seg?: number }> = ({ p, r, h, c, r2, rot, e = INK, seg = 24 }) => (
  <mesh position={p} rotation={rot}><cylinderGeometry args={[r2 ?? r, r, h, seg]} /><meshLambertMaterial color={c} />{e && <Edges color={e} threshold={30} />}</mesh>
);
export const Sph: React.FC<{ p: V3; r: number; c: string; s?: V3 }> = ({ p, r, c, s }) => (
  <mesh position={p} scale={s}><sphereGeometry args={[r, 20, 14]} /><meshLambertMaterial color={c} /></mesh>
);
export const Plane: React.FC<{ p: V3; s: [number, number]; c?: string; r?: V3; map?: THREE.Texture; basic?: boolean; o?: number }> = ({ p, s, c = "#fff", r, map, basic, o = 1 }) => (
  <mesh position={p} rotation={r}><planeGeometry args={s} />{basic ? <meshBasicMaterial color={c} map={map} toneMapped={false} transparent={o < 1 || !!map} opacity={o} /> : <meshLambertMaterial color={c} map={map} transparent={o < 1} opacity={o} />}</mesh>
);

/** cached canvas texture */
const TEX: Record<string, THREE.CanvasTexture> = {};
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) => {
  if (TEX[key]) return TEX[key];
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return (TEX[key] = t);
};
const glowT = () => ctex("glow", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.4)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const Glow: React.FC<{ p: V3; s: number; c: string; o?: number }> = ({ p, s, c, o = 0.7 }) => (
  <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={glowT()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
);

/** sky dome with a vertical gradient (+ optional sun disc) */
export const Sky: React.FC<{ top: string; mid: string; bot: string; sun?: V3; sunC?: string }> = ({ top, mid, bot, sun, sunC = "#FFE6A8" }) => {
  const tx = useMemo(() => ctex(`sky${top}${mid}${bot}`, 8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, top); l.addColorStop(0.55, mid); l.addColorStop(1, bot); g.fillStyle = l; g.fillRect(0, 0, w, h); }), [top, mid, bot]);
  return (<>
    <mesh><sphereGeometry args={[120, 32, 16]} /><meshBasicMaterial map={tx} side={THREE.BackSide} toneMapped={false} /></mesh>
    {sun && <><mesh position={sun}><circleGeometry args={[4, 40]} /><meshBasicMaterial color={sunC} toneMapped={false} /></mesh><Glow p={sun} s={30} c={sunC} o={0.55} /></>}
  </>);
};
/** puffy cartoon clouds */
export const Cloud: React.FC<{ p: V3; s?: number; c?: string }> = ({ p, s = 1, c = "#FFD8C8" }) => (
  <group position={p} scale={s}>{[[-1.2, 0, 0, 1], [0, 0.4, 0, 1.4], [1.3, 0.1, 0, 1.05], [0.5, -0.2, 0.3, 1.1]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 16, 12]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>)}</group>
);

/** palm tree: curved segmented trunk + drooping fronds */
export const Palm: React.FC<{ p: V3; h?: number; lean?: number; seed?: number; t?: number; frond?: string; trunk?: string }> = ({ p, h = 6, lean = 0.25, seed = 1, t = 0, frond = "#3F8F5C", trunk = "#9A7652" }) => {
  const segs = 9, sway = Math.sin(t * 0.9 + seed) * 0.03;
  const pts = Array.from({ length: segs + 1 }, (_, i) => { const k = i / segs; return [Math.sin(seed) * lean * k * k * h, k * h, Math.cos(seed) * lean * k * k * h * 0.4] as V3; });
  const top = pts[segs];
  return (
    <group position={p}>
      {pts.slice(0, -1).map((a, i) => <Cy key={i} p={[(a[0] + pts[i + 1][0]) / 2, (a[1] + pts[i + 1][1]) / 2, (a[2] + pts[i + 1][2]) / 2]} r={0.17 - i * 0.008} r2={0.15 - i * 0.008} h={h / segs + 0.04} c={i % 2 ? trunk : "#86643F"} e={false} />)}
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + seed; return (
        <group key={i} position={top} rotation={[0, a, 0]}><group rotation={[0, 0, -0.55 - 0.25 * rnd(i + seed) + sway]}>
          <mesh position={[1.2, 0, 0]} scale={[1.25, 0.06, 0.32]}><sphereGeometry args={[1, 16, 8]} /><meshLambertMaterial color={i % 2 ? frond : "#357A4E"} /></mesh>
        </group></group>); })}
      {[0, 1, 2].map((i) => <Sph key={i} p={[top[0] + Math.cos(i * 2.1) * 0.18, top[1] - 0.2, top[2] + Math.sin(i * 2.1) * 0.18]} r={0.13} c="#6A4A2A" />)}
    </group>
  );
};

/** art-deco building facade block with window grid, pastel bands, rounded corner fin, optional neon */
export const Deco: React.FC<{ p: V3; w: number; h: number; d?: number; c: string; band: string; ry?: number; neon?: string; night?: boolean; seed?: number; sign?: string }> = ({ p, w, h, d = 6, c, band, ry = 0, neon, night, seed = 1, sign }) => {
  const floors = Math.max(2, Math.floor(h / 3)), cols = Math.max(2, Math.floor(w / 2.2));
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Bx p={[0, h / 2, 0]} s={[w, h, d]} c={c} />
      {Array.from({ length: floors }, (_, f) => <Bx key={"b" + f} p={[0, 1.2 + f * 3, d / 2 + 0.02]} s={[w + 0.1, 0.25, 0.12]} c={band} e={false} />)}
      {Array.from({ length: floors * cols }, (_, i) => { const f = i % floors, k = Math.floor(i / floors), lit = night && rnd(i * 7 + seed) > 0.45;
        return <Bx key={i} p={[-w / 2 + (k + 0.5) * (w / cols), 2.4 + f * 3, d / 2 + 0.03]} s={[w / cols * 0.55, 1.3, 0.05]} c={lit ? "#FFD27A" : night ? "#2A2850" : "#8FC6D8"} emissive={lit} e={INK} />; })}
      <Bx p={[0, h + 0.6, 0]} s={[w * 0.4, 1.2, d * 0.5]} c={band} rr={0.2} />
      <Bx p={[w / 2 - 0.3, h / 2 + 1, d / 2 + 0.3]} s={[0.4, h + 1, 0.6]} c={band} rr={0.18} />
      {neon && <><Bx p={[0, 3.5, d / 2 + 0.12]} s={[w * 0.6, 0.18, 0.08]} c={neon} emissive e={false} />{night && <Glow p={[0, 3.5, d / 2 + 0.4]} s={w * 0.9} c={neon} o={0.55} />}</>}
      {sign && <Plane p={[0, 4.6, d / 2 + 0.1]} s={[w * 0.7, 1.1]} map={signTex(sign, neon ?? "#FF5FA8")} basic />}
      <Bx p={[0, 1.1, d / 2 + 0.03]} s={[2.2, 2.2, 0.06]} c={night ? "#FFC97A" : "#5E8FA8"} emissive={night} />
    </group>
  );
};
export const signTex = (txt: string, col: string) => ctex("sign" + txt + col, 512, 128, (g, w, h) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.fillRect(0, 0, w, h); g.font = "bold 84px Poppins, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = col; g.shadowBlur = 22; g.fillStyle = col; g.fillText(txt, w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = "#FFF6FB"; g.fillText(txt, w / 2, h / 2 + 4);
});

/** cartoon car: rounded body, cabin, wheels, lights */
export const Car: React.FC<{ p: V3; ry?: number; c: string; kind?: "sedan" | "taxi" | "police" | "limo" | "sport"; t?: number; lights?: boolean }> = ({ p, ry = 0, c, kind = "sedan", t = 0, lights }) => {
  const L = kind === "limo" ? 7.2 : 4.4, siren = kind === "police" && Math.floor(t * 6) % 2;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Bx p={[0, 0.62, 0]} s={[1.9, 0.7, L]} c={c} rr={0.28} />
      <Bx p={[0, 1.18, kind === "limo" ? 0.2 : -0.2]} s={[1.65, 0.55, kind === "limo" ? 4.6 : 2.2]} c={kind === "taxi" ? "#F2C84B" : c} rr={0.22} />
      {[-1, 1].map((sd) => <Bx key={sd} p={[sd * 0.83, 1.18, kind === "limo" ? 0.2 : -0.2]} s={[0.02, 0.38, kind === "limo" ? 4.2 : 1.9]} c="#2B3550" e={false} />)}
      <Bx p={[0, 1.18, kind === "limo" ? 2.52 : 0.92]} s={[1.5, 0.4, 0.02]} c="#2B3550" e={false} />
      {[[-0.92, -L / 2 + 0.9], [0.92, -L / 2 + 0.9], [-0.92, L / 2 - 0.9], [0.92, L / 2 - 0.9]].map(([x, z], i) => <Cy key={i} p={[x, 0.38, z]} r={0.38} h={0.3} c="#24222E" rot={[0, 0, Math.PI / 2]} />)}
      {[-0.6, 0.6].map((x) => <Bx key={x} p={[x, 0.7, L / 2 + 0.01]} s={[0.36, 0.18, 0.04]} c="#FFF6D8" emissive e={false} />)}
      {[-0.6, 0.6].map((x) => <Bx key={"r" + x} p={[x, 0.7, -L / 2 - 0.01]} s={[0.36, 0.16, 0.04]} c="#E0445A" emissive e={false} />)}
      {lights && [-0.6, 0.6].map((x) => <Glow key={"g" + x} p={[x, 0.7, L / 2 + 0.4]} s={1.6} c="#FFF2C8" o={0.7} />)}
      {kind === "taxi" && <Bx p={[0, 1.58, -0.2]} s={[0.7, 0.2, 0.3]} c="#FFE07A" emissive />}
      {kind === "police" && <><Bx p={[-0.3, 1.55, -0.2]} s={[0.5, 0.16, 0.25]} c={siren ? "#FF3A5A" : "#5A1A2A"} emissive /><Bx p={[0.3, 1.55, -0.2]} s={[0.5, 0.16, 0.25]} c={siren ? "#2A3A5A" : "#3A7AFF"} emissive />
        <Glow p={[siren ? -0.3 : 0.3, 1.7, -0.2]} s={2.2} c={siren ? "#FF3A5A" : "#3A7AFF"} o={0.8} />
        {[-1, 1].map((sd) => <Bx key={sd} p={[sd * 0.96, 0.66, 0]} s={[0.02, 0.3, 2.6]} c="#F4F2F8" e={false} />)}</>}
    </group>
  );
};

/** animated ocean: banded canvas texture scrolling + foam line */
export const Ocean: React.FC<{ t: number; p?: V3; w?: number; d?: number; c1?: string; c2?: string }> = ({ t, p = [0, 0, 0], w = 300, d = 200, c1 = "#3FA6C4", c2 = "#7ED2D8" }) => {
  const tx = useMemo(() => ctex(`ocean${c1}${c2}`, 64, 256, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) { g.fillStyle = c2; g.globalAlpha = 0.55; g.fillRect(0, y, W, 6); } }, [w / 8, d / 6]), [c1, c2]);
  tx.offset.set(0, (t * 0.06) % 1);
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial map={tx} toneMapped={false} /></mesh>;
};

/** camera-locked plane (HUD layer): x,y in screen fractions (-1..1), size in fraction of screen height */
export const HudPlane: React.FC<{ x: number; y: number; h: number; aspect: number; map: THREE.Texture; o?: number; d?: number }> = ({ x, y, h, aspect, map, o = 1, d = 1 }) => {
  const { camera } = useThree(); const pc = camera as THREE.PerspectiveCamera;
  const H = 2 * d * Math.tan((pc.fov * Math.PI) / 360), W = H * (16 / 9);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const pos = camera.position.clone().addScaledVector(dir, d).addScaledVector(right, (x * W) / 2).addScaledVector(up, (y * H) / 2);
  return <mesh position={pos} quaternion={camera.quaternion} renderOrder={999}><planeGeometry args={[h * H * aspect, h * H]} /><meshBasicMaterial map={map} transparent opacity={o} depthTest={false} depthWrite={false} toneMapped={false} /></mesh>;
};
