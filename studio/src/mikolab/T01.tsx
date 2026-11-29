import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Edges } from "@react-three/drei";
import { Letterbox, Grain } from "./kit";
import { Rig } from "./sets";

/**
 * T01 recreation (Miko 1.0 s): opening shot, night courtyard seen from the ground with a wide lens.
 * Lessons: a wide fov (~78 deg) tilted up gives the strong converging verticals; four flat-coloured blocks,
 * windows = white frame + dark pane or warm lit pane (about 1 in 3 lit), dark navy sky, round autumn trees.
 */
type V3 = [number, number, number];
const WIN_DARK = "#463868", WIN_LIT = "#D6A562", FRAME = "#A898BE";
// deterministic "which windows are lit"
const lit = (a: number, b: number, c: number) => ((a * 73 + b * 31 + c * 17) % 7) < 2;

/** a building face: plane + grid of framed windows, built in local space then placed with position/rotation */
export const Facade: React.FC<{ pos: V3; rotY: number; w: number; h: number; color: string; cols: number; rows: number; seed: number; winW: number; winH: number; y0?: number }> = ({ pos, rotY, w, h, color, cols, rows, seed, winW, winH, y0 = 0.9 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, h / 2, 0]}><planeGeometry args={[w, h]} /><meshLambertMaterial color={color} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, h + 0.08, 0.05]}><boxGeometry args={[w, 0.16, 0.2]} /><meshLambertMaterial color="#C8B8C8" /></mesh>
    {Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const x = -w / 2 + (w / cols) * (c + 0.5), y = y0 + r * ((h - y0 - 0.8) / Math.max(1, rows - 1));
      const L = lit(seed, r, c);
      return (
        <group key={`${r}-${c}`} position={[x, y, 0.04]}>
          <mesh><boxGeometry args={[winW + 0.14, winH + 0.14, 0.05]} /><meshLambertMaterial color={FRAME} /></mesh>
          <mesh position={[0, 0, 0.03]}><planeGeometry args={[winW, winH]} /><meshBasicMaterial color={L ? WIN_LIT : WIN_DARK} toneMapped={false} /></mesh>
          <mesh position={[0, -winH / 2 - 0.1, 0.08]}><boxGeometry args={[winW + 0.3, 0.08, 0.16]} /><meshLambertMaterial color="#D8CCE0" /></mesh>
        </group>
      );
    }))}
  </group>
);

export const Tree: React.FC<{ p: V3; s: number; c: string[] }> = ({ p, s, c }) => (
  <group position={p} scale={s}>
    {[[0, 1.2, 0, 1.0], [-0.7, 0.8, 0.3, 0.75], [0.75, 0.9, 0.2, 0.8], [0.2, 1.8, -0.2, 0.7]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 20, 14]} /><meshLambertMaterial color={c[i % c.length]} /></mesh>
    ))}
  </group>
);

export const Lamp: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.04, 0.05, 1.4, 10]} /><meshLambertMaterial color="#2e2844" /></mesh>
    <mesh position={[0, 1.5, 0]}><boxGeometry args={[0.22, 0.28, 0.22]} /><meshLambertMaterial color="#3a3456" /><Edges color="#1a1430" /></mesh>
  </group>
);

const Courtyard: React.FC = () => (
  <>
    <Rig cam={{ pos: [0, 0.45, 7.2], look: [0, 7.5, -9], fov: 76 }} />
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#191246"]} />
    <mesh position={[-3.0, 30, -30]}><circleGeometry args={[1.8, 32]} /><meshBasicMaterial color="#4a3e71" toneMapped={false} /></mesh>
    {/* back block (warm mauve) */}
    <Facade pos={[0, 0, -9]} rotY={0} w={7.4} h={15} color="#745d77" cols={4} rows={7} seed={1} winW={1.0} winH={0.8} />
    {/* set-back mid blocks (lighter, beige-mauve), seen edge-on */}
    <Facade pos={[-3.7, 0, -4.5]} rotY={Math.PI / 2} w={9} h={16} color="#88768a" cols={4} rows={7} seed={2} winW={0.7} winH={1.0} />
    <Facade pos={[3.7, 0, -4.5]} rotY={-Math.PI / 2} w={9} h={16} color="#7a6478" cols={4} rows={7} seed={3} winW={0.7} winH={1.0} />
    {/* near blocks (lavender, big windows) closer to the camera, stepped out */}
    <Facade pos={[-5.2, 0, 4.5]} rotY={Math.PI / 2} w={9} h={22} color="#55476f" cols={3} rows={7} seed={4} winW={1.4} winH={1.6} y0={1.2} />
    <Facade pos={[5.2, 0, 4.5]} rotY={-Math.PI / 2} w={9} h={22} color="#594f7c" cols={3} rows={7} seed={5} winW={1.4} winH={1.6} y0={1.2} />
    <mesh position={[-4.45, 11, 0]}><planeGeometry args={[1.5, 22]} /><meshLambertMaterial color="#9a8aa6" /></mesh>
    <mesh position={[4.45, 11, 0]}><planeGeometry args={[1.5, 22]} /><meshLambertMaterial color="#8a7a9a" /></mesh>
    {/* ground, lamps, trees, bushes */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}><planeGeometry args={[30, 30]} /><meshLambertMaterial color="#61477f" /></mesh>
    {[[-1.4, 0, -6], [1.4, 0, -6], [-2.6, 0, 3.0], [2.4, 0, 2.2]].map((p, i) => <Lamp key={i} p={p as V3} />)}
    <Tree p={[-3.2, 0, 4.6]} s={0.9} c={["#57281c", "#7a3a2a", "#62394c", "#b8803a"]} />
    <Tree p={[2.6, 0, -4.2]} s={0.55} c={["#4f4a49", "#6a7a3a", "#8a4a3a"]} />
  </>
);

export const T01: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", inset: 0, filter: "blur(0.8px)" }}>
      <ThreeCanvas width={1280} height={720} gl={{ antialias: true }} camera={{ fov: 78, near: 0.1, far: 120 }}><Courtyard /></ThreeCanvas>
    </div>
    <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
      <radialGradient id="t01vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t01vig)" />
      <Grain seed={1} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
