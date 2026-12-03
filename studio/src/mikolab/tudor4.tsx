import React from "react";
import { Rig, SetCam, LightDecal } from "./sets";
import { B, C, Emit, Leaded, InkW, rnd } from "./tudor";
import { SetLights, useRig, decalK } from "./lightrig";

/**
 * Tudor sets, round 4 (the shot plan's new places).
 *  - CalaisCorridorSet: a stone corridor of the English quarters in Calais (1532): ONE oak door (the "very confusing door"
 *    William Stafford keeps getting lost outside), a leaded window onto the sea, a wall torch, an English banner, a bench and a chest.
 * Same conventions as tudor3: floor y = 0, back wall front face z = 0, people at z 0.6..4, camera z 6..9.
 * Every big face is a tessellated box/plane (no huge triangles crossing the near plane), and nothing is coplanar with the wall
 * (decorations sit >= 1 cm in front of it).
 */
type V3 = [number, number, number];
const Flat: React.FC<{ p: V3; s: [number, number]; c: string }> = ({ p, s, c }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={p}><planeGeometry args={[s[0], s[1], Math.max(1, Math.ceil(s[0] / 0.8)), Math.max(1, Math.ceil(s[1] / 0.8))]} /><meshLambertMaterial color={c} /></mesh>
);
const Line: React.FC<{ p: V3; w: number; h: number; c: string }> = ({ p, w, h, c }) => (
  <mesh position={p}><planeGeometry args={[w, h, Math.max(1, Math.ceil(w / 0.8)), 1]} /><meshBasicMaterial color={c} /></mesh>
);

export const CalaisCorridorSet: React.FC<{ cam: SetCam; t?: number; time?: "day" | "dusk" }> = ({ cam, t = 0, time = "day" }) => {
  const dk = decalK(useRig()), stone = "#b4a690", stone2 = "#a89a84", glow = time === "dusk" ? "#f2c8a0" : "#d8e4f2";
  const flick = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23);
  return (
    <InkW.Provider value={0.02}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.88} color="#fff0e0" /></SetLights>
      <color attach="background" args={["#140e0c"]} />
      {/* back wall (front face z = 0), side walls, vaulted ceiling beams, flagstone floor */}
      <B p={[0, 2.6, -0.06]} s={[16, 5.2, 0.12]} c={stone} e={false} />
      {Array.from({ length: 6 }, (_, k) => <Line key={"mc" + k} p={[0, 0.45 + k * 0.82, 0.012]} w={16} h={0.035} c="#7a6c5a" />)}
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 10 }, (_, k) => { const x = -7.6 + k * 1.7 + (r % 2) * 0.85; return x > 7.8 ? null : <Line key={`mv${r}_${k}`} p={[x, 0.86 + r * 0.82, 0.013]} w={0.035} h={0.8} c="#7a6c5a" />; }))}
      {[-8, 8].map((x) => <B key={"sw" + x} p={[x, 2.6, 4]} s={[0.12, 5.2, 8]} c={stone2} e={false} />)}
      <B p={[0, 5.2, 4]} s={[16, 0.12, 8]} c="#4a3a2c" e={false} />
      {[-5.5, -2, 1.5, 5].map((x) => <B key={"bm" + x} p={[x, 4.95, 3.5]} s={[0.32, 0.36, 7]} c="#4a2e1e" />)}
      <Flat p={[0, 0, 4]} s={[16, 8]} c="#8a7e6c" />
      {Array.from({ length: 9 }, (_, k) => <mesh key={"fz" + k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.45 + k * 0.9]}><planeGeometry args={[16, 0.03, 20, 1]} /><meshBasicMaterial color="#5e5446" /></mesh>)}
      {Array.from({ length: 40 }, (_, k) => { const row = k % 8, x = -7.5 + Math.floor(k / 8) * 3.4 + (row % 2) * 1.7 + rnd(k) * 0.3; return <mesh key={"fx" + k} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.005, 0.9 + row * 0.9]}><planeGeometry args={[0.03, 0.9, 1, 2]} /><meshBasicMaterial color="#5e5446" /></mesh>; })}
      {/* the door: stone surround, oak leaf with iron straps and a ring handle */}
      <group position={[1.25, 0, 0]}>
        <B p={[0, 2.5, 0.07]} s={[1.55, 0.3, 0.12]} c="#9a8c76" />
        {[-0.66, 0.66].map((x) => <B key={x} p={[x, 1.2, 0.07]} s={[0.22, 2.4, 0.12]} c="#9a8c76" />)}
        <B p={[0, 1.18, 0.05]} s={[1.1, 2.32, 0.08]} c="#6a4428" />
        {[-0.3, 0, 0.3].map((x) => <mesh key={"pl" + x} position={[x + 0.15, 1.18, 0.096]}><planeGeometry args={[0.025, 2.28, 1, 3]} /><meshBasicMaterial color="#4a2e1a" /></mesh>)}
        {[0.45, 1.9].map((y) => <B key={"st" + y} p={[0, y, 0.1]} s={[1.0, 0.09, 0.02]} c="#2a2a2e" e={false} />)}
        <mesh position={[0.36, 1.1, 0.12]}><torusGeometry args={[0.07, 0.015, 6, 16]} /><meshLambertMaterial color="#2a2a2e" /></mesh>
        <C p={[0.36, 1.17, 0.11]} r={0.025} h={0.03} c="#2a2a2e" e={false} />
      </group>
      {/* leaded window onto the sea (left), deep stone sill */}
      <Leaded p={[-2.8, 2.15, 0.07]} w={1.0} h={1.5} glow={glow} />
      <B p={[-2.8, 1.3, 0.16]} s={[1.4, 0.12, 0.3]} c="#9a8c76" />
      <LightDecal p={[-2.5, 0.015, 1.6]} size={[1.6, 2.6]} color={[255, 236, 200]} strength={0.22 * dk} kind="patch" rot={[-Math.PI / 2, 0, 0.25]} />
      {/* wall torch between window and door */}
      <group position={[-0.7, 2.25, 0]}>
        <B p={[0, -0.18, 0.08]} s={[0.12, 0.3, 0.1]} c="#2a2a2e" />
        <C p={[0, 0.02, 0.2]} r={0.06} r2={0.08} h={0.34} c="#4a3020" />
        <mesh position={[0, 0.3, 0.2]} scale={[0.7 * flick, 1.1 * flick, 0.7]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color="#ffb050" toneMapped={false} /></mesh>
        <mesh position={[0, 0.27, 0.22]} scale={[0.45, 0.7 * flick, 0.45]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color="#ffe8a0" toneMapped={false} /></mesh>
      </group>
      <LightDecal p={[-0.7, 2.3, 0.02]} size={[2.6, 2.6]} color={[255, 190, 110]} strength={0.32 * flick * dk} kind="cone" />
      {/* an English banner (St George's cross) on the right */}
      <group position={[4.2, 2.7, 0]}>
        <B p={[0, 0.95, 0.05]} s={[1.5, 0.08, 0.08]} c="#4a2e1e" />
        <B p={[0, 0, 0.04]} s={[1.2, 1.8, 0.03]} c="#F2ECE2" e={false} />
        <Emit p={[0, 0, 0.065]} s={[0.24, 1.8]} c="#B21E2E" />
        <Emit p={[0, 0, 0.066]} s={[1.2, 0.24]} c="#B21E2E" />
      </group>
      {/* a bench (left) and a travelling chest (right) */}
      <group position={[-5.2, 0, 0.5]}>
        <B p={[0, 0.45, 0]} s={[1.8, 0.08, 0.45]} c="#6a4428" />
        {[-0.75, 0.75].map((x) => <B key={x} p={[x, 0.21, 0]} s={[0.1, 0.42, 0.38]} c="#4a2e1e" />)}
      </group>
      <group position={[5.6, 0, 0.55]}>
        <B p={[0, 0.3, 0]} s={[1.0, 0.6, 0.6]} c="#7a4a2a" />
        <B p={[0, 0.63, 0]} s={[1.04, 0.06, 0.64]} c="#3a2418" />
        {[-0.35, 0.35].map((x) => <B key={x} p={[x, 0.3, 0.31]} s={[0.08, 0.6, 0.02]} c="#D8AC3C" e={false} />)}
      </group>
    </InkW.Provider>
  );
};
