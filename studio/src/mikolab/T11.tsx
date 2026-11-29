import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { Cam, P, S, rectBox } from "./space";
import { StandingGuy } from "./chars";

/**
 * T11 recreation (Miko 348 s): dim garage, sun spilling in under the half-open garage door.
 * 3D room by pixel rectangles (floor at y = 0 on the back wall), baked-look light painted on top,
 * the library StandingGuy in front of the door.
 */
const C: Cam = { y: 0.932, z: 9, fov: 32 };
const EDGE = "#24121c";

const Rig: React.FC = () => {
  const { camera } = useThree();
  camera.position.set(0, C.y, C.z);
  camera.lookAt(0, C.y, 0);
  return null;
};
type R = ReturnType<typeof rectBox>;
const Box: React.FC<{ r: R; color: string; edge?: boolean }> = ({ r, color, edge = true }) => (
  <mesh position={r.pos}><boxGeometry args={r.size} /><meshLambertMaterial color={color} />{edge && <Edges color={EDGE} threshold={20} />}</mesh>
);

const Tire: React.FC<{ px: number; py: number; pr: number; z: number }> = ({ px, py, pr, z }) => {
  const p = P(C, px, py, z), rr = S(C, pr, z);
  return (
    <group position={p}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[rr, rr, rr * 0.5, 32]} /><meshLambertMaterial color="#4a3e58" /></mesh>
      <mesh position={[0, 0, rr * 0.26]}><circleGeometry args={[rr * 0.56, 32]} /><meshLambertMaterial color="#8a8296" /></mesh>
      <mesh position={[0, 0, rr * 0.27]}><circleGeometry args={[rr * 0.22, 24]} /><meshLambertMaterial color="#5c5468" /></mesh>
    </group>
  );
};

const Garage: React.FC = () => {
  const floorY = 0;
  return (
    <>
      <Rig />
      <ambientLight color="#ffffff" intensity={Math.PI} />
      {/* back wall + ceiling + floor */}
      <Box r={rectBox(C, 230, 100, 1700, 490, 0, 0.1)} color="#4a2940" edge={false} />
      <Box r={rectBox(C, -400, -300, 1700, 100, 0.3, 0.1)} color="#22121c" edge={false} />
      {[100, 112].map((y, i) => <Box key={i} r={rectBox(C, 200, y, 1700, y + 10, 0.5 + i * 0.4, 0.3)} color="#3c1d29" />)}
      <Box r={rectBox(C, 610, 45, 705, 82, 1.0, 0.4)} color="#2a1820" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 4.5]}><planeGeometry args={[30, 9]} /><meshLambertMaterial color="#5e4458" /></mesh>
      <Box r={rectBox(C, 230, 482, 1700, 492, 0.02, 0.04)} color="#6c536b" edge={false} />
      {/* left wall with the garage door (perspective: a plane turned toward the camera) */}
      <group position={P(C, 230, 300, 0)}>
        <mesh position={[-1.6, 0, 1.6]} rotation={[0, Math.PI / 2 - 0.15, 0]}><planeGeometry args={[4.8, 4]} /><meshLambertMaterial color="#3a2232" side={THREE.DoubleSide} /></mesh>
      </group>
      <Box r={rectBox(C, -40, 395, 225, 505, 1.6, 0.05)} color="#8f8a5a" edge={false} />
      <Box r={rectBox(C, 110, 395, 190, 436, 1.5, 0.05)} color="#4d6a3e" edge={false} />
      {/* metal shelf: posts, 3 shelves, tires, boxes, buckets */}
      {[292, 545].map((x, i) => <Box key={i} r={rectBox(C, x, 158, x + 9, 495, 0.55, 0.06)} color="#463c56" />)}
      {[252, 363, 478].map((y, i) => <Box key={"s" + i} r={rectBox(C, 296, y, 552, y + 9, 0.35, 0.6)} color="#6a627c" />)}
      {[340, 420, 500].map((x, i) => <Tire key={i} px={x} py={212} pr={37} z={0.35} />)}
      <Box r={rectBox(C, 322, 295, 410, 362, 0.3, 0.45)} color="#7c3f31" />
      <Box r={rectBox(C, 318, 400, 418, 478, 0.3, 0.45)} color="#7c3f31" />
      <Box r={rectBox(C, 440, 295, 495, 360, 0.3, 0.35)} color="#3c3448" />
      <Box r={rectBox(C, 466, 404, 528, 474, 0.3, 0.35)} color="#5a2a32" />
      <Box r={rectBox(C, 432, 434, 476, 478, 0.4, 0.3)} color="#b04a3a" />
      {/* door + frame + switch */}
      <Box r={rectBox(C, 908, 192, 1072, 490, 0.03, 0.08)} color="#612f26" />
      <Box r={rectBox(C, 922, 205, 1058, 490, 0.06, 0.04)} color="#50241f" />
      <Box r={rectBox(C, 872, 334, 890, 360, 0.04, 0.03)} color="#c8b8c8" />
      {/* pegboard + workbench on the right */}
      <Box r={rectBox(C, 1192, 185, 1290, 352, 0.04, 0.04)} color="#56303a" />
      <Box r={rectBox(C, 1108, 378, 1290, 402, 1.4, 1.0)} color="#5a2a24" />
      {[1118, 1250].map((x, i) => <Box key={"l" + i} r={rectBox(C, x, 400, x + 24, 585, 1.9, 0.12)} color="#3f171a" />)}
      <Box r={rectBox(C, 1140, 440, 1290, 500, 1.2, 0.6)} color="#2a1018" />
    </>
  );
};

export const T11: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", inset: 0, filter: "blur(0.9px)" }}>
      <ThreeCanvas width={1280} height={720} gl={{ antialias: true }} camera={{ fov: C.fov, near: 0.1, far: 60 }}><Garage /></ThreeCanvas>
    </div>
    <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <RimDefs id="rimT11" dx={-3} dy={-1} color="#FFE2A6" strength={0.9} halo={3} edge={1.8} />
        <filter id="t11b18"><feGaussianBlur stdDeviation="18" /></filter>
        <filter id="t11b6"><feGaussianBlur stdDeviation="6" /></filter>
        <radialGradient id="t11left" cx="0.1" cy="0.55" r="0.6"><stop offset="0" stopColor="#ffd8a8" stopOpacity="0.35" /><stop offset="1" stopColor="#ffd8a8" stopOpacity="0" /></radialGradient>
        <linearGradient id="t11dark" x1="0" y1="0" x2="1" y2="0"><stop offset="0.6" stopColor="#12060e" stopOpacity="0" /><stop offset="1" stopColor="#12060e" stopOpacity="0.25" /></linearGradient>
      </defs>
      {/* garage door on the angled left wall (perspective quad), raised: driveway light below it */}
      <path d="M -10 30 L 232 128 L 232 376 L -10 410 Z" fill="#b9a6c4" />
      <path d="M -10 140 L 232 205 M -10 278 L 232 292" stroke="#8c7a98" strokeWidth={3} />
      <path d="M -10 410 L 232 376" stroke="#6a5a74" strokeWidth={6} />
      <path d="M 0 30 L 232 128" stroke="#e6dcef" strokeWidth={4} opacity={0.6} />
      {[[74, 178], [74, 292], [212, 226], [212, 302]].map(([x, y], i) => <rect key={i} x={x - 5} y={y - 12} width={10} height={24} rx={3} fill="#2a2032" />)}
      <rect x={226} y={126} width={10} height={380} fill="#2a1a26" />
      {/* light: warm spill from the left, darker right side */}
      <rect x={0} y={0} width={1280} height={720} fill="url(#t11left)" style={{ mixBlendMode: "screen" }} />
      <rect x={0} y={0} width={1280} height={720} fill="url(#t11dark)" style={{ mixBlendMode: "multiply" }} />
      {/* sun patch on the floor */}
      <g filter="url(#t11b6)" style={{ mixBlendMode: "screen" }}>
        <path d="M -20 520 L 250 500 L 560 470 L 790 668 L -20 690 Z" fill="#e2a46c" opacity={0.85} />
      </g>
      <g filter="url(#t11b18)" style={{ mixBlendMode: "screen" }}><ellipse cx={240} cy={470} rx={170} ry={60} fill="#ffcf9a" opacity={0.5} /></g>
      {/* dust in the light */}
      {[[240, 470], [300, 420], [330, 505], [380, 455], [432, 540], [460, 495], [520, 560], [270, 560], [410, 600], [355, 380]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.3} fill="#ffe3b4" opacity={0.8} />)}
      {/* character */}
      <g filter="url(#rimT11)">
        <StandingGuy cx={955} cy={270} r={42} turn={-0.57} hoodie={["#E9A835", "#D9962C"]} jeans="#2A2A58"
          head={{ brows: "flat", eyes: "half", mouth: "flat", curl: "#c9a36a", light: { fill: ["#F6F3FA", "#E6E2EE"], angle: 0 } }} />
      </g>
      <radialGradient id="t11vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t11vig)" />
      <Grain seed={11} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
