import React from "react";
import { getInputProps } from "remotion";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { Rig, SetCam, LightDecal } from "./sets";
import { SetLights, useRig, haloFor, decalK, GLOW } from "./lightrig";

/**
 * Tudor England sets for "Why It Sucks to Be the King's Mistress" (Miko look: flat albedo, unity light, painted glows).
 *  - TudorManorSet: red-brick manor with crow-stepped gables, tall chimneys and a moat at dawn (the drone opening).
 *  - TudorRoomSet: one oak-panelled chamber used from many cameras: four-poster bed, fireplace, diamond-pane window,
 *    tapestry, two cradles by the fire, the father's desk with coins.
 * Units: floor y = 0, back wall z = 0 (room) / manor front z = -30 (exterior).
 */
type V3 = [number, number, number];
const EDGE = "#24140f";
export const InkW = React.createContext(0.018);
const INK = "#1c100c";
/** big faces are split into ~0.8 m tiles: the cloud renderer (SwiftShader) gets depth wrong on huge triangles crossing the near plane */
const sg = (n: number) => Math.min(40, Math.max(1, Math.ceil(Math.abs(n) / 0.8)));
export const B: React.FC<{ p: V3; s: V3; c: string; e?: boolean; rot?: V3 }> = ({ p, s, c, e = true, rot }) => {
  const o = React.useContext(InkW);
  return (
    <group position={p} rotation={rot}>
      <mesh><boxGeometry args={[s[0], s[1], s[2], sg(s[0]), sg(s[1]), sg(s[2])]} /><meshLambertMaterial color={c} />{e && <Edges color={EDGE} threshold={20} />}</mesh>
      {e && <mesh><boxGeometry args={[s[0] + 2 * o, s[1] + 2 * o, s[2] + 2 * o, sg(s[0]), sg(s[1]), sg(s[2])]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>}
    </group>
  );
};
/** a real gable roof (triangular prism) sitting on a wall top at p (eave level, centre). axis = direction of the ridge:
 *  "x" = ridge left-right (slopes face the camera), "z" = ridge front-back (a triangular gable end faces the camera).
 *  Replaces the old 45-degree-rotated boxes whose lower half hung below the eaves and read as a diamond. */
export const Roof: React.FC<{ p: V3; w: number; d: number; h: number; c: string; axis?: "x" | "z"; e?: boolean }> = ({ p, w, d, h, c, axis = "x", e = true }) => {
  const o = React.useContext(InkW);
  const geo = React.useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, steps: sg(w), bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -w / 2); g.computeVertexNormals(); return g; }, [w, d, h]);
  const k = 1 + (2 * o) / Math.max(0.5, Math.min(w, d, h));
  return (
    <group position={p} rotation={axis === "x" ? [0, Math.PI / 2, 0] : undefined}>
      <mesh geometry={geo}><meshLambertMaterial color={c} />{e && <Edges color={EDGE} threshold={20} />}</mesh>
      {e && <mesh geometry={geo} scale={[k, 1 + (2 * o) / h, k]} position={[0, -o, 0]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>}
    </group>
  );
};
export const C: React.FC<{ p: V3; r: number; h: number; c: string; r2?: number; e?: boolean; seg?: number }> = ({ p, r, h, c, r2, e = true, seg = 20 }) => {
  const o = React.useContext(InkW);
  return (
    <group position={p}>
      <mesh><cylinderGeometry args={[r2 ?? r, r, h, seg]} /><meshLambertMaterial color={c} />{e && <Edges color={EDGE} threshold={30} />}</mesh>
      {e && <mesh><cylinderGeometry args={[(r2 ?? r) + o, r + o, h + 2 * o, seg]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>}
    </group>
  );
};
/** blob of foliage with an ink hull */
export const Puff: React.FC<{ p: V3; s: V3; c: string }> = ({ p, s, c }) => {
  const o = React.useContext(InkW);
  return (
    <group position={p}>
      <mesh scale={s}><sphereGeometry args={[1, 16, 12]} /><meshLambertMaterial color={c} /></mesh>
      <mesh scale={[s[0] + o, s[1] + o, s[2] + o]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    </group>
  );
};
const GREENS = ["#3e5a44", "#4a6a4a", "#5a6a3e", "#46663c", "#557a4a"];
/** a round English oak / elm: trunk + 3 foliage puffs */
export const Tree: React.FC<{ p: V3; k: number; sc?: number }> = ({ p, k, sc = 1 }) => {
  const r = (i: number) => { const x = Math.sin((k * 7 + i) * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
  const g = GREENS[k % GREENS.length], g2 = GREENS[(k + 2) % GREENS.length];
  return (
    <group position={p} scale={sc}>
      <C p={[0, 0.9, 0]} r={0.2} r2={0.14} h={1.8} c="#4a3428" />
      <Puff p={[0, 2.7, 0]} s={[1.55, 1.5, 1.55]} c={g} />
      <Puff p={[-0.8 - r(1) * 0.3, 2.2, 0.3]} s={[0.95, 0.9, 0.95]} c={g2} />
      <Puff p={[0.85 + r(2) * 0.3, 2.35, -0.2]} s={[1.0, 0.95, 1.0]} c={g} />
    </group>
  );
};
export const Emit: React.FC<{ p: V3; s: [number, number]; c: string; rotY?: number }> = ({ p, s, c, rotY = 0 }) => (
  <mesh position={p} rotation={[0, rotY, 0]}><planeGeometry args={s} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);
export const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

/** diamond lattice clipped to the pane: returns [midX, midY, length, angle] for each lead strip (never leaves the window) */
const latticeSegs = (w: number, h: number): [number, number, number, number][] => {
  const out: [number, number, number, number][] = [];
  for (const a of [0.6, -0.6]) {
    const dx = -Math.sin(a), dy = Math.cos(a), step = w / 5;
    for (let c = -w - h; c <= w + h; c += step) {
      // line through (c, 0) with direction (dx, dy); clip s so that |x| <= w/2, |y| <= h/2
      let s0 = -1e9, s1 = 1e9;
      const clip = (p0: number, d: number, lo: number, hi: number) => {
        if (Math.abs(d) < 1e-9) { if (p0 < lo || p0 > hi) { s0 = 1; s1 = 0; } return; }
        const u0 = (lo - p0) / d, u1 = (hi - p0) / d; s0 = Math.max(s0, Math.min(u0, u1)); s1 = Math.min(s1, Math.max(u0, u1));
      };
      clip(c, dx, -w / 2, w / 2); clip(0, dy, -h / 2, h / 2);
      if (s1 - s0 > 0.02) { const sm = (s0 + s1) / 2; out.push([c + dx * sm, dy * sm, s1 - s0, a]); }
    }
  }
  return out;
};
/** leaded window: frame + glowing pane + diamond lattice lines */
export const Leaded: React.FC<{ p: V3; w: number; h: number; glow: string; rotY?: number; frame?: string }> = ({ p, w, h, glow, rotY = 0, frame = "#4a3424" }) => {
  const halo = haloFor(useRig(), glow);   // lit windows bloom a little (additive, in front of the lattice; only when a LightRig drives the set)
  return (
  <group position={p} rotation={[0, rotY, 0]}>
    {halo > 0 && <mesh position={[0, 0, 0.09]} renderOrder={2}><planeGeometry args={[w * 1.5, h * 1.4, sg(w * 1.5), sg(h * 1.4)]} />
      <meshBasicMaterial map={GLOW()} color={glow} transparent opacity={halo} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} /></mesh>}
    <mesh position={[0, 0, -0.02]}><planeGeometry args={[w + 0.3, h + 0.3]} /><meshBasicMaterial color={INK} /></mesh>
    <B p={[0, 0, 0]} s={[w + 0.2, h + 0.2, 0.06]} c={frame} e={false} />
    <Emit p={[0, 0, 0.04]} s={[w, h]} c={glow} />
    <mesh position={[0, 0, 0.032]}><planeGeometry args={[w + 0.04, h + 0.04]} /><meshBasicMaterial color={INK} /></mesh>
    <B p={[0, -h / 2 - 0.16, 0.06]} s={[w + 0.42, 0.1, 0.18]} c="#b8a890" e={false} />
    <mesh position={[0, -h / 2 - 0.16, 0.05]}><planeGeometry args={[w + 0.5, 0.16]} /><meshBasicMaterial color={INK} /></mesh>
    {latticeSegs(w, h).map(([mx, my, len, a], k) => (
      <mesh key={k} position={[mx, my, 0.05]} rotation={[0, 0, a]}><planeGeometry args={[Math.max(0.015, w * 0.012), len]} /><meshBasicMaterial color="#3a2a22" /></mesh>
    ))}
    <B p={[0, 0, 0.06]} s={[0.05, h, 0.03]} c={frame} e={false} />
  </group>
  );
};

export const TudorManorSet: React.FC<{ cam: SetCam }> = ({ cam }) => {
  const brick = "#9a5244", brick2 = "#8a4a40", stone = "#c8b8a0", roof = "#5a3a3a";
  // crow-stepped gable: stacked shrinking boxes
  const Gable: React.FC<{ p: V3; w: number }> = ({ p, w }) => (
    <group position={p}>{[0, 1, 2, 3].map((k) => <B key={k} p={[0, k * 0.55 + 0.27, 0]} s={[w - k * (w / 4.5), 0.55, 0.6]} c={brick} />)}</group>
  );
  return (
    <InkW.Provider value={0.07}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.78} color="#ffe6f0" /></SetLights>
      <color attach="background" args={["#5a4a88"]} />
      <fog attach="fog" args={["#8a6a98", 30, 120]} />
      {/* dawn sky: graded bands, purple top to peach horizon */}
      {["#4a3e7e", "#5e4a8a", "#7a5890", "#9a6890", "#b87a8a", "#d89a88", "#ecb890"].map((c, k) => (
        <mesh key={"sky" + k} position={[0, 46 - k * 7, -140]}><planeGeometry args={[400, 7.4, 120, 13]} /><meshBasicMaterial color={c} fog={false} /></mesh>
      ))}
      {/* dawn sky glow + low sun */}
      <mesh position={[18, 6, -110]}><circleGeometry args={[30, 32]} /><meshBasicMaterial color="#e8a68a" toneMapped={false} transparent opacity={0.55} /></mesh>
      <mesh position={[18, 4, -109]}><circleGeometry args={[4, 32]} /><meshBasicMaterial color="#ffe0b0" toneMapped={false} /></mesh>
      {/* fields, path, moat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}><planeGeometry args={[300, 300, 120, 120]} /><meshLambertMaterial color="#5a7a5a" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}><planeGeometry args={[2.4, 60, 4, 100]} /><meshLambertMaterial color="#9a8a70" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, -30]}><planeGeometry args={[40, 26, 67, 44]} /><meshLambertMaterial color="#6a7aa8" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, -31]}><planeGeometry args={[34, 20, 57, 34]} /><meshLambertMaterial color="#5a7a5a" /></mesh>
      <B p={[0, 0.35, -19]} s={[2.6, 0.3, 4]} c={stone} />
      {/* manor: central block + two wings, crow-stepped gables, chimneys, leaded windows (upper middle one is the birth room, lit) */}
      <group position={[0, 0, -31]}>
        <B p={[0, 3, 0]} s={[14, 6, 6]} c={brick} />
        <B p={[-9, 2.6, 1.5]} s={[5, 5.2, 9]} c={brick2} />
        <B p={[9, 2.6, 1.5]} s={[5, 5.2, 9]} c={brick2} />
        <Roof p={[0, 6, 0]} w={14.4} d={6.6} h={2.6} c={roof} />
        <Gable p={[-9, 5.2, 6.1]} w={5} /><Gable p={[9, 5.2, 6.1]} w={5} /><Gable p={[0, 6, 3.1]} w={4} />
        {/* gatehouse with two octagonal towers */}
        <B p={[0, 3.5, 3.4]} s={[4, 7, 1.2]} c={brick} />
        {[-2.3, 2.3].map((x) => <C key={x} p={[x, 4, 3.5]} r={0.9} h={8} c={brick2} seg={8} />)}
        {[-2.3, 2.3].map((x) => <mesh key={"t" + x} position={[x, 8.4, 3.5]}><coneGeometry args={[1.0, 1.2, 8]} /><meshLambertMaterial color={roof} /></mesh>)}
        <Emit p={[0, 1.2, 4.02]} s={[1.6, 2.4]} c="#3a2430" />
        {/* chimneys */}
        {[-5, -3.8, 4, 5.2, -9, 9].map((x, i) => <C key={"ch" + i} p={[x, 7.6 + (i % 2) * 0.4, -1]} r={0.32} h={3.4} c="#a45a48" seg={8} />)}
        {/* windows */}
        {[-5.5, -3, 3, 5.5].map((x, i) => <Leaded key={"w" + i} p={[x, 4.2, 3.02]} w={1.3} h={1.6} glow={rnd(i) < 0.5 ? "#E8B070" : "#3a3a5a"} />)}
        <Leaded p={[0, 5.4, 4.03]} w={1.2} h={1.2} glow="#FFC878" />
        {[-9, 9].map((x, i) => [1.6, 4].map((y, j) => <Leaded key={`ww${i}${j}`} p={[x, y, 6.02]} w={1.4} h={1.4} glow={rnd(i * 3 + j) < 0.5 ? "#E8A860" : "#3a3a5a"} />))}
      </group>
      {/* tree avenue along the drive (the drone flies between them), copses on both sides, a treeline on the horizon */}
      {Array.from({ length: 22 }, (_, k) => {
        const side = k % 2 ? 1 : -1, z = 34 - Math.floor(k / 2) * 5.2;
        return <Tree key={"av" + k} k={k} p={[side * (4.2 + rnd(k) * 0.8), 0, z]} sc={0.95 + rnd(k + 9) * 0.25} />;
      })}
      {Array.from({ length: 46 }, (_, k) => {
        const side = k % 2 ? 1 : -1, z = 40 - rnd(k + 3) * 90, x = side * (9 + rnd(k + 5) * 26);
        return <Tree key={"cp" + k} k={k + 30} p={[x, 0, z]} sc={0.9 + rnd(k + 11) * 0.6} />;
      })}
      {Array.from({ length: 34 }, (_, k) => <Tree key={"hz" + k} k={k + 80} p={[-70 + k * 4.2 + rnd(k) * 2, 0, -52 - rnd(k + 1) * 10]} sc={1.3 + rnd(k + 2) * 0.6} />)}
      {Array.from({ length: 18 }, (_, k) => {
        const side = k % 2 ? 1 : -1;
        return <Puff key={"bu" + k} p={[side * (1.9 + rnd(k) * 0.6), 0.35, 30 - Math.floor(k / 2) * 5.6 + 2.6]} s={[0.6, 0.5, 0.6]} c={GREENS[(k + 1) % 5]} />;
      })}
      {[-1, 1].map((sd) => <B key={"hd" + sd} p={[sd * 2.2, 0.45, -8]} s={[0.8, 0.9, 20]} c="#3e5a3e" />)}
      {/* timber fence along the fields */}
      {[-1, 1].map((sd) => (
        <group key={"fe" + sd}>
          {Array.from({ length: 14 }, (_, k) => <B key={k} p={[sd * 7.2, 0.5, 36 - k * 3]} s={[0.12, 1.0, 0.12]} c="#6a4a32" />)}
          <B p={[sd * 7.2, 0.75, 16.5]} s={[0.06, 0.1, 39]} c="#7a5a3e" />
          <B p={[sd * 7.2, 0.4, 16.5]} s={[0.06, 0.1, 39]} c="#7a5a3e" />
        </group>
      ))}
    </InkW.Provider>
  );
};

/** ink outline for any closed mesh: inverted hull pushed along normals */
const hullMat = (w: number) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: w } },
  vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
#include <logdepthbuf_vertex>
}`,
  fragmentShader: `#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
gl_FragColor = vec4(0.110, 0.063, 0.047, 1.0); }`,
});
export type Sleeper = { x: number; len: number; belly?: number; w?: number; gown: string; skin?: string; breath?: number };
/** quilted blanket over the four-poster (local bed space: centre x 0, mattress top y 0.88, z -1.3 (pillow) .. 1.3 (foot)),
 * displaced by the bodies lying under it (chest, belly, hips, legs), draping over the sides and the foot.
 * White turned-down sheet at the head end, quilt seams, white hem stripe near the foot, 3D shoulders + arms on top. */
const BedSleepers: React.FC<{ who: Sleeper[]; color?: string }> = ({ who, color = "#8E2A34" }) => {
  const z0 = -0.5, z1 = 1.62, x0 = -1.45, x1 = 1.45;
  const height = (x: number, z: number) => {
    let y = 0.0;
    for (const s of who) {
      const ws = 0.27 * (s.w ?? 1), dz = z - z0;
      if (dz < -0.05 || dz > s.len + 0.15) continue;
      const u = Math.min(1, Math.max(0, dz / s.len));
      // body profile along the length: shoulders/chest, waist dip, hips, legs tapering to the feet
      const prof = 0.2 * Math.exp(-Math.pow((u - 0.16) / 0.16, 2)) + 0.23 * Math.exp(-Math.pow((u - 0.42) / 0.2, 2)) + 0.16 * Math.exp(-Math.pow((u - 0.72) / 0.25, 2)) + 0.14 * Math.exp(-Math.pow((u - 0.96) / 0.07, 2));
      const across = Math.exp(-Math.pow((x - s.x) / ws, 2));
      const belly = (s.belly ?? 0) * Math.exp(-Math.pow((u - 0.3) / 0.12, 2) - Math.pow((x - s.x) / (ws * 0.9), 2));
      y = Math.max(y, (prof * (s.breath ?? 1)) * across + belly);
    }
    return y;
  };
  const geo = React.useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 72, 72);
    const pos = g.attributes.position as THREE.BufferAttribute, col: number[] = [];
    const base = 0.93, cRed = new THREE.Color(color), cWhite = new THREE.Color("#F2ECE2"), cStripe = new THREE.Color("#EDE4D6");
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i);
      let x = x0 + (px + 0.5) * (x1 - x0), z = z0 + (0.5 - py) * (z1 - z0), y = base + height(x, z);
      // drape over the sides and the foot
      const ox = Math.abs(x) - 1.17; if (ox > 0) { y -= ox * 1.9; x = Math.sign(x) * (1.17 + ox * 0.12); }
      const oz = z - 1.32; if (oz > 0) { y -= oz * 1.9; z = 1.32 + oz * 0.12; }
      pos.setXYZ(i, x, y, z);
      const c = z < z0 + 0.2 ? cWhite : Math.abs(z - 1.12) < 0.035 ? cStripe : cRed;
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [JSON.stringify(who), color]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  const ink = React.useMemo(() => hullMat(0.011), []);
  const seam = (x: number) => {
    const pts: THREE.Vector3[] = [];
    for (let z = z0 + 0.24; z <= 1.3; z += 0.04) pts.push(new THREE.Vector3(x, 0.93 + height(x, z) + 0.006, z));
    return new THREE.CatmullRomCurve3(pts);
  };
  return (
    <group>
      <mesh geometry={geo}><meshLambertMaterial vertexColors side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo} material={ink} />
      {/* fold line of the turned-down sheet + quilt seams */}
      {[-1.0, 1.0].map((x) => <mesh key={"sm" + x}><tubeGeometry args={[seam(x), 40, 0.006, 5, false]} /><meshBasicMaterial color="#7a1e28" /></mesh>)}
      <mesh><tubeGeometry args={[new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, k) => { const x = -1.17 + (2.34 * k) / 29; return new THREE.Vector3(x, 0.93 + height(x, z0 + 0.2) + 0.008, z0 + 0.2); })), 60, 0.012, 5, false]} /><meshBasicMaterial color="#2a1a14" /></mesh>
      {/* shoulders peeking above the sheet + arms resting on the blanket */}
      {who.map((s, k) => {
        const ws = s.w ?? 1, hy = (x: number, z: number) => 0.93 + height(x, z);
        const arm = (sd: number) => {
          // one arm lies along the side, the other rests on the chest
          const onChest = sd > 0;
          const a = new THREE.Vector3(s.x + sd * 0.26 * ws, hy(s.x + sd * 0.26 * ws, z0 + 0.06) + 0.04, z0 + 0.06);
          const e = onChest ? new THREE.Vector3(s.x + sd * 0.3 * ws, hy(s.x + sd * 0.3 * ws, z0 + 0.38) + 0.05, z0 + 0.38) : new THREE.Vector3(s.x + sd * 0.31 * ws, hy(s.x + sd * 0.31 * ws, z0 + 0.42) + 0.04, z0 + 0.42);
          const h = onChest ? new THREE.Vector3(s.x + sd * 0.05 * ws, hy(s.x + sd * 0.05 * ws, z0 + 0.3) + 0.06, z0 + 0.3) : new THREE.Vector3(s.x + sd * 0.28 * ws, hy(s.x + sd * 0.28 * ws, z0 + 0.72) + 0.04, z0 + 0.72);
          return { curve: new THREE.CatmullRomCurve3([a, e, h]), hand: h };
        };
        return (
          <group key={"sl" + k}>
            <mesh position={[s.x, 1.0, z0 - 0.06]} scale={[0.3 * ws, 0.13, 0.12]}><sphereGeometry args={[1, 20, 12]} /><meshLambertMaterial color={s.gown} /></mesh>
            <mesh position={[s.x, 1.0, z0 - 0.06]} scale={[0.3 * ws, 0.13, 0.12]} material={ink}><sphereGeometry args={[1, 20, 12]} /></mesh>
            {(() => { const h = new THREE.Vector3(s.x + 0.12 * ws, 0.93 + height(s.x + 0.12 * ws, z0 + 0.12) + 0.05, z0 + 0.12); return (<group>
              <mesh position={h}><sphereGeometry args={[0.065 * ws, 14, 10]} /><meshLambertMaterial color={s.skin ?? "#FFF0E6"} /></mesh>
              <mesh position={h} material={ink}><sphereGeometry args={[0.065 * ws, 14, 10]} /></mesh></group>); })()}
          </group>
        );
      })}
    </group>
  );
};

const DBG = String((getInputProps() as Record<string, unknown>).dbg ?? "");
export type RoomTheme = "hever" | "widow" | "royal" | "french";
/** bedroom looks (same layout, so staging stays valid): Hever girls' room, Mary's plain widow room, a royal (Tudor) bedchamber,
 *  a French bedchamber (King Louis) - walls, panelling, floor, bed, canopy, curtains and tapestry all change */
const ROOM_THEMES: Record<RoomTheme, { plaster: string; panel: string; fold: [string, string]; side: string; tap: [string, string]; floor: string; mat: string; frame: string; post: string; quilt: string; quiltBand?: string; canopy?: string; curtain: string; trim?: string; emblem?: boolean; dots?: string }> = {
  hever: { plaster: "#b49a80", panel: "#6a4630", fold: ["#7a5238", "#704a34"], side: "#a48a72", tap: ["#7a2a2e", "#3a5a4a"], floor: "#5e3c2a", mat: "#a8945e", frame: "#5a3420", post: "#4a2a1a", quilt: "#8a2a30", canopy: "#7a2228", curtain: "#8a2a30" },
  widow: { plaster: "#d2c4ac", panel: "#7a6248", fold: ["#86705a", "#7e6852"], side: "#c4b49a", tap: ["#5a6a50", "#8a7a5a"], floor: "#6e5440", mat: "#9aa07a", frame: "#6a4a30", post: "#5a3e28", quilt: "#3E6A6A", quiltBand: "#E8DCC4", curtain: "#4E7070" },
  royal: { plaster: "#c8b494", panel: "#4a2e40", fold: ["#5a3850", "#52344a"], side: "#b8a484", tap: ["#5A2A6A", "#2A3A6A"], floor: "#4a2e24", mat: "#7a3a4a", frame: "#3a2418", post: "#2a1a14", quilt: "#5A2A6A", quiltBand: "#D8AC3C", canopy: "#4A1E5A", curtain: "#5A2A6A", trim: "#D8AC3C", emblem: true },
  french: { plaster: "#E6DCC8", panel: "#5a6a8a", fold: ["#6a7a9a", "#627294"], side: "#D8CCB6", tap: ["#2A4A92", "#B8A070"], floor: "#7a6450", mat: "#3a5a9a", frame: "#5a4a38", post: "#4a3a2a", quilt: "#2A4A92", quiltBand: "#E8C860", canopy: "#24448A", curtain: "#2A4A92", trim: "#E8C860", dots: "#E8C860" },
};
export const TudorRoomSet: React.FC<{ cam: SetCam; fire?: number; window?: string; door?: number; sleepers?: Sleeper[]; dark?: boolean; breakfast?: boolean; theme?: RoomTheme }> = ({ cam, fire = 1, window = "#8fa4d8", door = 0, sleepers, dark = false, breakfast = false, theme = "hever" }) => {
  const dk = decalK(useRig()), P = ROOM_THEMES[theme] ?? ROOM_THEMES.hever;   // the fire is a real point light under a LightRig: its painted glow is turned down
  return (
  <>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * (dark ? 0.5 : 0.95)} color={dark ? "#a8b4f0" : "#fff0e4"} /></SetLights>
    <color attach="background" args={["#6a4c38"]} />
    {/* back wall: oak linenfold panelling below, plaster + timber above */}
    <B p={[0, 2.6, -0.05]} s={[16, 5.2, 0.1]} c={P.plaster} e={false} />
    <B p={[0, 1.15, 0.02]} s={[16, 2.3, 0.06]} c={P.panel} e={false} />
    {Array.from({ length: 26 }, (_, k) => <B key={"lf" + k} p={[-7.5 + k * 0.6, 1.1, 0.07]} s={[0.46, 1.8, 0.03]} c={k % 2 ? P.fold[0] : P.fold[1]} e={false} />)}
    {Array.from({ length: 26 }, (_, k) => <mesh key={"lfl" + k} position={[-7.5 + k * 0.6, 1.1, 0.09]}><planeGeometry args={[0.03, 1.6, 1, 2]} /><meshBasicMaterial color="#4a2e20" /></mesh>)}
    <B p={[0, 2.35, 0.08]} s={[16, 0.12, 0.12]} c="#4e3020" e={false} />
    {[-6, -3, 0, 3, 6].map((x) => <B key={"tb" + x} p={[x, 3.7, 0.05]} s={[0.22, 2.6, 0.1]} c="#4e3020" e={false} />)}
    <B p={[0, 4.95, 1.5]} s={[16, 0.25, 3]} c="#3e2618" e={false} />
    {[-5, -1.5, 2, 5.5].map((x) => <B key={"cb" + x} p={[x, 4.75, 2]} s={[0.3, 0.3, 6]} c="#4e3020" />)}
    {/* side wall left */}
    <B p={[-7.5, 2.6, 4]} s={[0.1, 5.2, 9]} c={P.side} e={false} />
    <B p={[-7.44, 1.15, 4]} s={[0.04, 2.3, 9]} c={P.panel} e={false} />
    {/* side wall right (no black void when the camera turns): panelling + a hanging tapestry */}
    <B p={[7.9, 2.6, 4]} s={[0.1, 5.2, 9]} c={P.side} e={false} />
    <B p={[7.84, 1.15, 4]} s={[0.04, 2.3, 9]} c={P.panel} e={false} />
    <B p={[7.82, 2.35, 4]} s={[0.08, 0.12, 9]} c="#4e3020" e={false} />
    <B p={[7.8, 3.55, 3.2]} s={[0.04, 1.9, 2.6]} c={P.tap[0]} e={false} />
    <B p={[7.77, 3.55, 3.2]} s={[0.03, 1.5, 2.2]} c={P.tap[1]} e={false} />
    {[2.5, 3.2, 3.9].map((z) => <B key={"tp" + z} p={[7.75, 3.55, z]} s={[0.02, 1.2, 0.18]} c="#c8a048" e={false} />)}
    {/* ceiling so wide or low shots never see the void */}
    <B p={[0, 5.15, 4]} s={[16, 0.1, 9]} c="#4e3020" e={false} />
{!DBG.includes("floor") && <>    {/* floor boards + rush mat */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4]}><planeGeometry args={[18, 10, 30, 17]} /><meshLambertMaterial color={P.floor} /></mesh>
    {Array.from({ length: 30 }, (_, k) => <B key={"fb" + k} p={[-8 + k * 0.55, 0.012, 3.4]} s={[0.02, 0.02, 8]} c="#3e2618" e={false} />)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.05, 2.6]}><planeGeometry args={[4.2, 2.6, 6, 4]} /><meshLambertMaterial color={P.mat} /></mesh>
</>}
    {!DBG.includes("window") && <>    {/* diamond-pane window (dawn) + its light on the floor */}
    <Leaded p={[-4.2, 2.9, 0.05]} w={1.5} h={1.9} glow={window} />
    <B p={[-4.2, 1.85, 0.25]} s={[1.9, 0.12, 0.5]} c="#8a7058" />
    <LightDecal p={[-3.6, 0.06, 2.4]} size={[2.4, 2.8]} color={[150, 170, 240]} strength={0.3} kind="patch" rot={[-Math.PI / 2, 0, 0.35]} />
</>}
        {/* tapestry */}
    <B p={[-0.6, 3.25, 0.1]} s={[2.4, 1.6, 0.03]} c={P.tap[0]} />
    <B p={[-0.6, 3.25, 0.12]} s={[2.0, 1.25, 0.02]} c={P.tap[1]} e={false} />
    <mesh position={[-0.6, 3.2, 0.14]}><circleGeometry args={[0.35, 24]} /><meshBasicMaterial color="#c8a04a" /></mesh>
{!DBG.includes("bed") && <>    {/* four-poster bed with red curtains (left) */}
    <group position={[-2.3, 0, 1.4]}>
      <B p={[0, 0.45, 0]} s={[2.4, 0.5, 2.6]} c={P.frame} />
      <B p={[0, 0.78, -0.02]} s={[2.26, 0.2, 2.44]} c="#e8dccc" />
      {!sleepers?.length && <B p={[0, 0.92, 0.35]} s={[2.32, 0.14, 1.8]} c={P.quilt} />}
      {!sleepers?.length && P.quiltBand && <B p={[0, 1.0, 1.0]} s={[2.34, 0.02, 0.22]} c={P.quiltBand} e={false} />}
      {!!sleepers?.length && <BedSleepers who={sleepers} />}
      {[-0.48, 0.48].map((x) => <Puff key={"pl" + x} p={[x, 1.0, -0.92]} s={[0.46, 0.13, 0.24]} c="#F6F1E8" />)}
      {P.canopy ? <>
        {[[-1.15, -1.25], [1.15, -1.25], [-1.15, 1.25], [1.15, 1.25]].map(([x, z], k) => <C key={k} p={[x, 1.6, z]} r={0.08} h={3.2} c={P.post} />)}
        <B p={[0, 3.25, 0]} s={[2.6, 0.3, 2.8]} c={P.canopy} />
        {P.trim && <B p={[0, 3.1, 1.41]} s={[2.62, 0.08, 0.02]} c={P.trim} e={false} />}
        {P.trim && P.emblem && <mesh position={[0, 3.25, 1.42]}><circleGeometry args={[0.16, 20]} /><meshBasicMaterial color={P.trim} /></mesh>}
        <B p={[-1.22, 2.0, 0.6]} s={[0.08, 2.4, 1.0]} c={P.curtain} />
        <B p={[1.22, 2.0, -0.6]} s={[0.08, 2.4, 1.0]} c={P.curtain} />
        <B p={[0, 2.0, -1.32]} s={[2.4, 2.4, 0.06]} c={P.canopy} />
        {P.dots && Array.from({ length: 12 }, (_, k) => <mesh key={"fd" + k} position={[-0.95 + (k % 4) * 0.63, 1.4 + Math.floor(k / 4) * 0.7, -1.28]}><circleGeometry args={[0.07, 12]} /><meshBasicMaterial color={P.dots} /></mesh>)}
      </> : <>
        {/* a plain low bed: short posts, a carved headboard, no canopy */}
        {[[-1.15, -1.25], [1.15, -1.25], [-1.15, 1.25], [1.15, 1.25]].map(([x, z], k) => <C key={k} p={[x, 0.6, z]} r={0.07} h={1.2} c={P.post} />)}
        <B p={[0, 1.15, -1.28]} s={[2.4, 0.9, 0.1]} c={P.post} />
        <B p={[0, 1.3, -1.22]} s={[1.6, 0.45, 0.02]} c={P.frame} e={false} />
      </>}
    </group>
</>}
    {!DBG.includes("fire") && <>    {/* stone fireplace (right) with fire; its glow painted on the wall + floor */}
    <group position={[2.6, 0, 0.3]}>
      <B p={[0, 1.3, 0]} s={[2.4, 2.6, 0.6]} c="#9a9088" />
      <B p={[0, 0.8, 0.31]} s={[1.5, 1.4, 0.05]} c="#1e1410" e={false} />
      <B p={[0, 2.7, 0.1]} s={[2.8, 0.25, 0.8]} c="#a89c92" />
      {/* flames: several soft tongues (outer orange, inner yellow) that flicker with `fire`, plus a glow disc */}
      <mesh position={[0, 0.75, 0.42]}><circleGeometry args={[0.75, 32]} /><meshBasicMaterial color="#ff9a40" transparent opacity={0.35 * fire} toneMapped={false} /></mesh>
      {[[-0.28, 0.8, 0.9], [0, 1.15, 1.7], [0.27, 0.9, 2.6], [-0.12, 0.7, 3.4], [0.14, 0.75, 4.1]].map(([x, hgt, ph], k) => {
        const f = 1 + (fire - 1) * Math.sin(ph * 3.1) * 2.2;
        return (<group key={"fl" + k} position={[x, 0.24, 0.46 + k * 0.004]}>
          <mesh position={[0, 0.22 * hgt * f, 0]} scale={[0.16, 0.3 * hgt * f, 0.05]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ff8a30" toneMapped={false} /></mesh>
          <mesh position={[0, 0.16 * hgt * f, 0.02]} scale={[0.085, 0.18 * hgt * f, 0.05]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffe08a" toneMapped={false} /></mesh>
        </group>);
      })}
      <B p={[0, 0.16, 0.36]} s={[1.0, 0.12, 0.2]} c="#3a2418" e={false} />
    </group>
    <LightDecal p={[2.6, 1.6, 0.04]} size={[4.6, 3.6]} color={[255, 170, 90]} strength={0.45 * dk} kind="cone" />
    <LightDecal p={[2.6, 0.065, 1.8]} size={[3.6, 2.6]} color={[255, 160, 80]} strength={0.35 * dk} kind="patch" rot={[-Math.PI / 2, 0, 0]} />
</>}
        {/* breakfast trestle table: bread, a jug of small ale, wooden cups, a candle */}
    {breakfast && <group position={[0.3, 0, 1.45]}>
      <B p={[0, 0.74, 0]} s={[2.6, 0.08, 0.95]} c="#8a5a36" />
      {[-1, 1].map((sd) => <B key={"tl" + sd} p={[sd * 1.05, 0.36, 0]} s={[0.1, 0.72, 0.7]} c="#6a4228" />)}
      <B p={[0, 0.2, 0]} s={[2.0, 0.08, 0.08]} c="#6a4228" />
      <B p={[0, 0.79, 0]} s={[2.5, 0.01, 0.6]} c="#E8DCC4" e={false} />
      {[-0.8, -0.1, 0.65].map((x, k) => <mesh key={"lf" + k} position={[x, 0.86, 0.05 * k]} scale={[0.22, 0.1, 0.14]}><sphereGeometry args={[1, 16, 10]} /><meshLambertMaterial color="#C8904A" /></mesh>)}
      {[-0.45, 0.25, 0.95].map((x, k) => <C key={"cp" + k} p={[x, 0.86, 0.22]} r={0.06} h={0.14} c="#9a6a40" />)}
      <C p={[0.0, 0.93, -0.18]} r={0.11} h={0.3} c="#b8a888" />
      <C p={[-1.1, 0.95, -0.2]} r={0.035} h={0.3} c="#f2ece0" e={false} />
      <mesh position={[-1.1, 1.13, -0.2]}><sphereGeometry args={[0.04, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
    </group>}
{!DBG.includes("cradle") && <>    {/* two cradles by the fire */}
    {[[1.1, 2.1], [1.95, 2.55]].map(([x, z], k) => (
      <group key={"cr" + k} position={[x, 0, z]} rotation={[0, -0.35, 0]}>
        <B p={[0, 0.28, 0]} s={[0.9, 0.3, 0.55]} c="#7a4a30" />
        {[-1, 1].map((sd) => <B key={"cw" + sd} p={[0.02, 0.56, sd * 0.25]} s={[0.86, 0.3, 0.06]} c="#86563a" />)}
        <B p={[0.42, 0.52, 0]} s={[0.06, 0.24, 0.55]} c="#86563a" />
        <B p={[-0.36, 0.66, 0]} s={[0.2, 0.5, 0.55]} c="#6a3e28" />
        <mesh position={[-0.3, 0.86, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1, 1, 0.9]}><cylinderGeometry args={[0.27, 0.27, 0.5, 16, 1, false, 0, Math.PI]} /><meshLambertMaterial color="#6a3e28" side={2} /></mesh>
        <mesh position={[-0.3, 0.86, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1.04, 1.04, 0.94]}><cylinderGeometry args={[0.27, 0.27, 0.5, 16, 1, false, 0, Math.PI]} /><meshBasicMaterial color="#1c100c" side={1} /></mesh>
        <B p={[0.05, 0.47, 0]} s={[0.72, 0.06, 0.44]} c="#e8dccc" e={false} />
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.4, 0.04, 6, 16, Math.PI]} /><meshLambertMaterial color="#5a3420" /></mesh>
      </group>
    ))}
</>}
        {/* the father's desk (far right): coins, ledger, candle */}
    <group position={[5.2, 0, 1.6]}>
      <B p={[0, 0.78, 0]} s={[1.8, 0.1, 0.9]} c="#6a3e26" />
      {[[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].map(([x, z], k) => <B key={k} p={[x, 0.38, z]} s={[0.08, 0.76, 0.08]} c="#4a2a1a" />)}
      <B p={[-0.3, 0.86, 0.05]} s={[0.6, 0.06, 0.42]} c="#d8c8a0" />
      {[0, 1, 2, 3, 4].map((k) => <C key={"co" + k} p={[0.35 + (k % 2) * 0.12, 0.86 + Math.floor(k / 2) * 0.03, -0.1 + k * 0.04]} r={0.07} h={0.025} c="#d8ac3c" e={false} />)}
      <C p={[0.6, 0.95, 0.25]} r={0.04} h={0.22} c="#f2ece0" e={false} />
      <mesh position={[0.6, 1.1, 0.25]}><sphereGeometry args={[0.03, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
      <B p={[0, 0.5, -0.8]} s={[0.55, 1.0, 0.5]} c="#5a3420" />
    </group>
    {/* chest + candle stand */}
    <B p={[-4.8, 0.3, 1.0]} s={[1.3, 0.6, 0.6]} c="#5a3420" />

    <mesh position={[0.1, 1.68, 0.6]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
    {/* door (right side, father exits) */}
    {/* door: oak frame, a lit corridor behind the opening, the leaf swings into the room on its left hinge */}
    <B p={[7.2, 1.3, 0.04]} s={[1.4, 2.6, 0.06]} c="#4a2e1e" />
    <Emit p={[7.2, 1.2, 0.075]} s={[1.0, 2.2]} c={door > 0.02 ? "#FFE2B0" : "#2a1a14"} />
    <group position={[6.7, 1.2, 0.1]} rotation={[0, door * 1.75, 0]} userData={{ noCast: true }}>
      <B p={[0.5, 0, 0.025]} s={[1.0, 2.2, 0.05]} c="#5e3a24" />
      {[-0.6, 0, 0.6].map((y) => <B key={"db" + y} p={[0.5, y, 0.06]} s={[0.9, 0.08, 0.02]} c="#3e2618" e={false} />)}
      <mesh position={[0.85, 0, 0.07]}><sphereGeometry args={[0.04, 8, 6]} /><meshBasicMaterial color="#C9A24A" /></mesh>
    </group>
    {door > 0.02 && <LightDecal p={[7.2, 0.07, 1.2]} size={[1.6 * door + 0.2, 2.4]} color={[255, 220, 160]} strength={0.5 * door} kind="patch" rot={[-Math.PI / 2, 0, 0]} />}
  </>
  );
};

export const TudorCam = THREE; // keep THREE import used (tree-shaking guard)
