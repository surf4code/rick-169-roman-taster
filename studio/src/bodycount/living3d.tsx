import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Edges, RoundedBox } from "@react-three/drei";
import { Rig, SetCam } from "../mikolab/sets";
import { DadLying } from "./BodyCount";
import { RECIPE } from "./recipe";

/** Body Count living room built in 3D (three.js), the engine's way: Lambert albedo at unity light = Miko palette,
 *  dark edges, painted light on top, blur per shot from the measured recipe. Camera fitted to Miko's wide (22.5 s):
 *  camera at table height looking level, so the table top sits mid-frame, seat at y~250, sofa back near the top. */
const INK = "#1C1838";
const Bx: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; r?: number }> = ({ p, s, c, r = 0 }) =>
  r > 0 ? <RoundedBox position={p} args={s} radius={r} smoothness={4}><meshLambertMaterial color={c} /><Edges color={INK} threshold={25} /></RoundedBox>
    : <mesh position={p}><boxGeometry args={s} /><meshLambertMaterial color={c} /><Edges color={INK} threshold={20} /></mesh>;
export const LIVING_CAM: SetCam = { pos: [0, 0.42, 3.0], look: [0, 0.42, 0], fov: 26 };
export const Living3D: React.FC = () => (
  <>
    <ambientLight intensity={Math.PI} />
    <mesh position={[0, 1.5, -0.05]}><planeGeometry args={[8, 4]} /><meshLambertMaterial color="#463E6C" /></mesh>
    <mesh position={[0, 0, 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[8, 6]} /><meshLambertMaterial color="#5C5282" /></mesh>
    {/* sofa: three tall back cushions, two seat cushions, base, armrests */}
    {[-0.72, 0, 0.72].map((x) => <Bx key={x} p={[x, 0.8, 0.22]} s={[0.7, 0.42, 0.26]} c="#3A3466" r={0.08} />)}
    <Bx p={[0, 0.56, 0.18]} s={[2.18, 0.3, 0.3]} c="#3A3466" />
    {[-0.55, 0.55].map((x) => <Bx key={x} p={[x, 0.52, 0.62]} s={[1.08, 0.13, 0.62]} c="#2E2A56" r={0.05} />)}
    <Bx p={[0, 0.3, 0.6]} s={[2.2, 0.34, 0.72]} c="#28244E" r={0.03} />
    {[-1.16, 1.16].map((x) => <Bx key={x} p={[x, 0.45, 0.55]} s={[0.24, 0.62, 0.8]} c="#332E5E" r={0.1} />)}
    {/* coffee table, low and wide like Miko's drawing, + mug */}
    <Bx p={[0.01, 0.4, 1.6]} s={[0.74, 0.025, 0.3]} c="#5A4262" />
    <Bx p={[0.01, 0.3, 1.6]} s={[0.66, 0.018, 0.26]} c="#4A3552" />
    {[-0.33, 0.33].map((x) => <Bx key={x} p={[x, 0.22, 1.6]} s={[0.028, 0.36, 0.028]} c="#4A3552" />)}
    <mesh position={[-0.21, 0.445, 1.62]}><cylinderGeometry args={[0.026, 0.024, 0.06, 24]} /><meshLambertMaterial color="#6C5E72" /><Edges color={INK} threshold={30} /></mesh>
    {/* blanket hanging off the right end */}
    <Bx p={[0.98, 0.42, 0.98]} s={[0.12, 0.34, 0.02]} c="#8A5A88" />
  </>
);
export const BC3D: React.FC = () => {
  const W = 1920, H = 1080, rc = RECIPE[8];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", inset: 0, filter: `blur(${(rc.bg * 0.5 * W) / 1280}px)` }}>
        <ThreeCanvas width={W} height={H} gl={{ antialias: true }} camera={{ fov: 26, near: 0.1, far: 50 }}>
          <Rig cam={LIVING_CAM} />
          <Living3D />
        </ThreeCanvas>
      </div>
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs><radialGradient id="v3" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0A0612" stopOpacity={rc.vig} /></radialGradient></defs>
        <path d="M 990 210 C 985 170 1000 140 1015 150 C 1025 160 1012 200 1010 215 Z" fill="#E6E8F8" stroke="#1C1838" strokeWidth={6} />
        <DadLying hx={180} hy={156} r={118} drop={0.42} mound snore={0.5} />
        <rect x={0} y={0} width={1280} height={720} fill="url(#v3)" />
        <rect x={0} y={0} width={1280} height={45} fill="#000" /><rect x={0} y={675} width={1280} height={45} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};
