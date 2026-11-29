import React from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import { MK, Letterbox, Grain, RimDefs } from "./kit";
import { Cam, P, S, rectBox } from "./space";

/**
 * T06 recreation (Miko 29.0 s): warm kitchen at dawn. 3D room (three.js) + flat 2D characters composited on top.
 * Every set piece is placed by the pixel rectangle it occupies in the reference frame.
 */
const C: Cam = { y: 1.55, z: 9, fov: 32 };
const I = MK.ink;
const EDGE = "#3b2522";

export type KCam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
const Rig: React.FC<{ cam?: KCam }> = ({ cam }) => {
  const { camera } = useThree();
  const c = cam ?? { pos: [0, C.y, C.z] as [number, number, number], look: [0, C.y, 0] as [number, number, number] };
  camera.position.set(...c.pos);
  camera.lookAt(...c.look);
  const pc = camera as THREE.PerspectiveCamera;
  if (c.fov && pc.fov !== c.fov) { pc.fov = c.fov; pc.updateProjectionMatrix(); }
  return null;
};

type BoxProps = { r: ReturnType<typeof rectBox>; color: string; edge?: boolean; dz?: number };
const Box: React.FC<BoxProps> = ({ r, color, edge = true, dz = 0 }) => (
  <mesh position={[r.pos[0], r.pos[1], r.pos[2] + dz]} castShadow receiveShadow>
    <boxGeometry args={r.size} />
    <meshLambertMaterial color={color} />
    {edge && <Edges color={EDGE} threshold={20} />}
  </mesh>
);

/** wooden chair seen from the front/back: back rest + seat + 4 legs, given its pixel box */
const Chair: React.FC<{ x0: number; x1: number; top: number; seat: number; floor: number; z: number; color: string; seatColor: string }> = ({ x0, x1, top, seat, floor, z, color, seatColor }) => {
  const w = x1 - x0, post = w * 0.085;
  return (
    <group>
      {/* tall back: two posts + top rail + middle rail (open back, like Miko's chairs) */}
      <Box r={rectBox(C, x0 + w * 0.06, top, x0 + w * 0.06 + post, seat, z - 0.25, 0.08)} color={color} />
      <Box r={rectBox(C, x1 - w * 0.06 - post, top, x1 - w * 0.06, seat, z - 0.25, 0.08)} color={color} />
      <Box r={rectBox(C, x0 + w * 0.04, top, x1 - w * 0.04, top + (seat - top) * 0.38, z - 0.25, 0.09)} color={color} />
      <Box r={rectBox(C, x0 + w * 0.08, top + (seat - top) * 0.55, x1 - w * 0.08, top + (seat - top) * 0.64, z - 0.25, 0.08)} color={color} />
      <Box r={rectBox(C, x0, seat - 4, x1, seat + 16, z, 0.55)} color={seatColor} />
      {[x0 + w * 0.05, x1 - w * 0.05 - post].map((lx, i) => <Box key={i} r={rectBox(C, lx, seat + 14, lx + post, floor, z + 0.22, 0.07)} color={color} />)}
      {[x0 + w * 0.1, x1 - w * 0.1 - post].map((lx, i) => <Box key={"b" + i} r={rectBox(C, lx, seat + 14, lx + post * 0.9, floor - 10, z - 0.22, 0.07)} color={color} />)}
    </group>
  );
};

/** arched light pool painted on a canvas texture, glued just in front of the back wall */
const WallPool: React.FC = () => {
  const tex = React.useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 640; cv.height = 360;
    const g = cv.getContext("2d")!;
    g.filter = "blur(10px)";
    const grd = g.createRadialGradient(320, 380, 40, 320, 380, 360);
    grd.addColorStop(0, "rgba(220,150,110,0.16)"); grd.addColorStop(0.8, "rgba(205,150,130,0.09)"); grd.addColorStop(1, "rgba(230,185,165,0.17)");
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(20, 360); g.lineTo(20, 70); g.bezierCurveTo(110, 12, 200, 0, 320, 0); g.bezierCurveTo(440, 0, 530, 12, 620, 70); g.lineTo(620, 360); g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const a = P(C, 365, 270, 0.01), b = P(C, 970, 668, 0.01);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.01]}>
      <planeGeometry args={[b[0] - a[0], a[1] - b[1]]} />
      <meshBasicMaterial map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

export const Kitchen: React.FC<{ cam?: KCam }> = ({ cam }) => {
  const door = { x0: 975, x1: 1222, top: 132 };
  const wallZ = 0;
  // pendant lamp above the table: a spot pointing down makes the arched light pool on the wall
  return (
    <>
      <Rig cam={cam} />
      <color attach="background" args={["#2a1820"]} />
      {/* unity base light (rendered colour == albedo); light pools/shafts are painted in the overlay, like Miko's baked look */}
      <ambientLight color="#ffffff" intensity={Math.PI * 1.04} />
      <WallPool />
      {/* back wall with the doorway cut out */}
      <Box r={rectBox(C, -400, -400, door.x0, 900, wallZ - 0.05, 0.1)} color="#6a4f4e" edge={false} />
      <Box r={rectBox(C, door.x1, -400, 1700, 900, wallZ - 0.05, 0.1)} color="#45272b" edge={false} />
      <Box r={rectBox(C, door.x0, -400, door.x1, door.top, wallZ - 0.05, 0.1)} color="#6a4f4e" edge={false} />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, P(C, 0, 668, 0)[1], 4.5]} receiveShadow><planeGeometry args={[30, 9]} /><meshLambertMaterial color="#5a3c38" /></mesh>
      {/* door frame (light wood), slightly proud of the wall */}
      <Box r={rectBox(C, door.x0 - 22, door.top - 22, door.x0, 668, 0.06, 0.12)} color="#7a6466" />
      <Box r={rectBox(C, door.x1, door.top - 22, door.x1 + 12, 668, 0.06, 0.12)} color="#4e3438" />
      <Box r={rectBox(C, door.x0 - 22, door.top - 22, door.x1 + 22, door.top, 0.06, 0.12)} color="#5e4d54" />

      {/* living room behind the door: cool, dark */}
      <group>
        
        <mesh position={[3.4, 1.5, -3.2]}><planeGeometry args={[6, 6]} /><meshLambertMaterial color="#2c2748" /></mesh>
        <Box r={rectBox({ ...C }, 1000, 160, 1080, 380, -3.0, 0.05)} color="#2d2240" edge={false} />
        {/* couch */}
        <Box r={rectBox(C, 985, 360, 1222, 455, -2.2, 0.6)} color="#1b1430" />
        <Box r={rectBox(C, 985, 430, 1222, 505, -1.8, 0.7)} color="#232045" />
        {/* coffee table */}
        <Box r={rectBox(C, 1040, 482, 1222, 500, -1.2, 0.5)} color="#2c1f38" />
        <Box r={rectBox(C, 1075, 505, 1090, 585, -1.2, 0.05)} color="#2c1f38" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.4, P(C, 0, 668, 0)[1] + 0.01, -1.5]}><planeGeometry args={[4, 4]} /><meshLambertMaterial color="#4a4568" /></mesh>
      </group>

      {/* window off-frame left (seen in close-ups like T05): bright pane + frame, counter/sink under it */}
      <Box r={rectBox(C, -330, 60, -8, 340, 0.02, 0.06)} color="#6c605e" />
      <mesh position={[P(C, -170, 200, 0.06)[0], P(C, -170, 200, 0.06)[1], 0.07]}><planeGeometry args={[S(C, 290, 0.06), S(C, 260, 0.06)]} /><meshBasicMaterial color="#8c8480" /></mesh>
      <Box r={rectBox(C, -360, 448, -40, 468, 1.2, 1.25)} color="#c2bcc6" />
      <Box r={rectBox(C, -360, 468, -40, 668, 1.2, 1.2)} color="#3e333e" />
      {/* upper cabinet (left), doors with a lighter panel */}
      <Box r={rectBox(C, 10, 46, 215, 258, 0.45, 0.6)} color="#6a4532" />
      <Box r={rectBox(C, 40, 70, 128, 240, 0.78, 0.03)} color="#7a4f33" />
      <Box r={rectBox(C, 135, 70, 205, 240, 0.78, 0.03)} color="#7c5038" />

      {/* wall clock */}
      <group position={P(C, 383, 134, 0.05)}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[S(C, 62, 0.05), S(C, 62, 0.05), 0.06, 48]} /><meshLambertMaterial color="#5a3438" /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.035]}><cylinderGeometry args={[S(C, 50, 0.05), S(C, 50, 0.05), 0.02, 48]} /><meshLambertMaterial color="#6e5c5e" /></mesh>
        <mesh position={[0, S(C, 18, 0.05), 0.05]}><boxGeometry args={[0.03, S(C, 38, 0.05), 0.01]} /><meshBasicMaterial color="#2a1b22" /></mesh>
        <mesh position={[S(C, 14, 0.05), -S(C, 6, 0.05), 0.05]} rotation={[0, 0, Math.PI / 2 + 0.5]}><boxGeometry args={[0.03, S(C, 34, 0.05), 0.01]} /><meshBasicMaterial color="#2a1b22" /></mesh>
      </group>

      {/* stove + oven on the far left */}
      <Box r={rectBox(C, -40, 455, 170, 668, 1.2, 1.2)} color="#5c5560" />
      <Box r={rectBox(C, -40, 450, 172, 472, 1.25, 1.25)} color="#c8c2d2" />
      <Box r={rectBox(C, 122, 520, 166, 660, 1.85, 0.04)} color="#1d1820" />
      <Box r={rectBox(C, -40, 478, 120, 590, 1.85, 0.04)} color="#5a5257" />
      <Box r={rectBox(C, -40, 598, 110, 668, 1.85, 0.04)} color="#6a4334" />

      {/* table, chairs (two behind, one in front), kettle */}
      <Chair x0={330} x1={470} top={428} seat={556} floor={668} z={0.55} color="#5e3426" seatColor="#7e4634" />
      <Chair x0={815} x1={945} top={428} seat={556} floor={668} z={0.55} color="#5a2a20" seatColor="#78402e" />
      <Box r={rectBox(C, 455, 458, 826, 478, 1.1, 1.3)} color="#8c523c" />
      <Box r={rectBox(C, 470, 478, 812, 500, 1.6, 0.04)} color="#6a3b2b" />
      {[480, 790].map((lx, i) => <Box key={i} r={rectBox(C, lx, 500, lx + 22, 668, 1.6, 0.1)} color="#7d5440" />)}
      <Chair x0={622} x1={762} top={500} seat={604} floor={668} z={2.1} color="#53301f" seatColor="#6c3c2b" />
      <group position={P(C, 684, 448, 1.25)} scale={0.78}>
        <mesh><sphereGeometry args={[S(C, 52, 1.25), 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} /><meshStandardMaterial color="#d8d2d6" metalness={0.15} roughness={0.5} /></mesh>
        <mesh position={[0, -S(C, 12, 1.25), 0]}><cylinderGeometry args={[S(C, 50, 1.25), S(C, 54, 1.25), S(C, 42, 1.25), 32]} /><meshStandardMaterial color="#cfc8cc" metalness={0.15} roughness={0.5} /></mesh>
        <mesh position={[0, S(C, 44, 1.25), 0]} rotation={[0, 0, 0]}><torusGeometry args={[S(C, 36, 1.25), 0.03, 8, 24, Math.PI]} /><meshLambertMaterial color="#1e1418" /></mesh>
        <mesh position={[-S(C, 56, 1.25), S(C, 4, 1.25), 0]} rotation={[0, 0, 0.9]}><coneGeometry args={[0.05, S(C, 40, 1.25), 12]} /><meshStandardMaterial color="#cfc8cc" metalness={0.15} roughness={0.5} /></mesh>
      </group>
    </>
  );
};

/** flat 2D characters + glowing numbers, composited over the 3D set */
const Overlay: React.FC = () => (
  <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
    <defs>
      <RimDefs id="rimMom" dx={-6} dy={-2} color="#F8C766" strength={1} halo={9} edge={2.8} />
      <filter id="glowNum" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="blueRoom"><feColorMatrix type="matrix" values="0.30 0 0 0 0.06  0 0.31 0 0 0.07  0 0 0.50 0 0.20  0 0 0 1 0" /></filter>
      <filter id="shaftBlur"><feGaussianBlur stdDeviation="18" /></filter>
    </defs>

    <linearGradient id="footShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0c10" stopOpacity="0" /><stop offset="1" stopColor="#1a0c10" stopOpacity="0.45" /></linearGradient>
    <rect x={0} y={540} width={1280} height={135} fill="url(#footShade)" style={{ mixBlendMode: "multiply" }} />
    {/* window light shaft over the whole room (additive) */}
    <g filter="url(#shaftBlur)" style={{ mixBlendMode: "screen" }}>
      <path d="M 190 110 L 330 50 L 790 668 L 520 668 Z" fill="#d4ac96" opacity={0.3} />
    </g>

    {/* guy asleep on the couch through the doorway, cool and dim */}
    <g filter="url(#blueRoom)">
      {/* curtain */}
      <rect x={992} y={166} width={70} height={150} fill="#3e3254" />
      <path d="M 1010 166 L 1010 316 M 1030 166 L 1030 316 M 1048 166 L 1048 316" stroke="#2a2040" strokeWidth={4} />
      <rect x={990} y={160} width={232} height={8} fill="#2a2038" />
      {/* body lying on the couch: tee, bent arm over the chest, knee up */}
      <path d="M 1052 404 C 1082 392 1140 390 1176 398 C 1192 376 1214 372 1222 394 L 1222 440 C 1180 450 1092 450 1054 440 Z" fill="#F4F4FA" stroke={I} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 1092 414 C 1118 392 1140 380 1156 390 C 1148 404 1124 418 1106 428" fill="#F4F4FA" stroke={I} strokeWidth={5} strokeLinejoin="round" />
      <circle cx={1158} cy={388} r={11} fill="#F4F4FA" stroke={I} strokeWidth={4} />
      {/* head (face up, eyes shut) */}
      <circle cx={1022} cy={398} r={45} fill="#F4F4FA" stroke={I} strokeWidth={5} />
      <path d="M 982 400 C 978 366 1010 350 1040 358 C 1030 368 1006 378 996 404 Z" fill="#7a6a62" stroke={I} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 1012 396 q 8 4 14 0 M 1036 392 q 7 4 12 0" fill="none" stroke={I} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M 1030 416 q 6 3 10 0" fill="none" stroke={I} strokeWidth={3} strokeLinecap="round" />
      {/* mug on the coffee table */}
      <rect x={1114} y={466} width={20} height={22} rx={3} fill="#C9C9D6" stroke={I} strokeWidth={3} />
      <path d="M 1134 470 q 9 2 0 12" fill="none" stroke={I} strokeWidth={3} />
    </g>
    <text x={1032} y={344} textAnchor="middle" fontFamily="Poppins, Arial Black, sans-serif" fontWeight={900} fontSize={62} fill="#F4F2F6" filter="url(#glowNum)" opacity={0.95}>47</text>

    {/* pan with eggs on the stove (behind her hand) */}
    <ellipse cx={112} cy={474} rx={50} ry={11} fill="#221c28" stroke={I} strokeWidth={3} />
    <path d="M 160 472 L 198 466" stroke={I} strokeWidth={6} strokeLinecap="round" />
    <ellipse cx={96} cy={471} rx={13} ry={5} fill="#fff" /><circle cx={96} cy={470} r={4} fill="#f2b632" />
    <ellipse cx={126} cy={472} rx={13} ry={5} fill="#fff" /><circle cx={126} cy={471} r={4} fill="#f2b632" />
    {/* burners */}
    <ellipse cx={22} cy={470} rx={20} ry={5} fill="#151118" /><circle cx={136} cy={502} r={6} fill="#2a2430" /><circle cx={154} cy={502} r={6} fill="#2a2430" />
    {/* mom frying eggs, 3/4 view to the left, warm rim from the window */}
    <g filter="url(#rimMom)">
      <path d="M 204 578 L 204 668 M 240 578 L 242 668" stroke={I} strokeWidth={20} strokeLinecap="round" />
      <path d="M 204 578 L 204 668 M 240 578 L 242 668" stroke="#4d5c9e" strokeWidth={12} strokeLinecap="round" />
      {/* cardigan: narrow 3/4 body, V neck with white shirt */}
      <path d="M 170 452 C 172 430 190 420 214 420 L 238 420 C 258 422 270 438 270 458 L 272 588 L 164 588 Z" fill="#EE8896" stroke={I} strokeWidth={6} strokeLinejoin="round" />
      <path d="M 202 422 L 214 452 L 226 422 Z" fill="#F4F4F8" stroke={I} strokeWidth={3} strokeLinejoin="round" />
      <path d="M 214 452 L 214 588" stroke="#c96f7e" strokeWidth={3} />
      {[478, 512, 546].map((y) => <circle key={y} cx={222} cy={y} r={3.5} fill="#fff" stroke={I} strokeWidth={1.5} />)}
      {/* bent arm reaching to the pan, hand holding a spatula up */}
      <path d="M 202 446 L 162 456 L 130 442" stroke={I} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M 202 446 L 162 456 L 130 442" stroke="#EE8896" strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M 122 442 L 84 452" stroke={I} strokeWidth={5} strokeLinecap="round" />
      <rect x={60} y={440} width={26} height={18} rx={2} fill="#C9C9D3" stroke={I} strokeWidth={3} transform="rotate(-12 73 449)" />
      <circle cx={126} cy={441} r={12} fill="#FFF" stroke={I} strokeWidth={4} />
      {/* head + hair (fringe sweeps over the forehead, bun on top) */}
      <circle cx={214} cy={345} r={69} fill="#FFFFFF" stroke={I} strokeWidth={6} />
      <path d="M 146 340 C 140 292 176 266 220 268 C 258 270 284 298 283 342 C 282 360 276 372 270 380 C 266 352 256 330 234 322 C 212 330 182 328 158 316 C 152 322 148 332 146 340 Z" fill="#B47E66" stroke={I} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 176 296 C 196 286 226 286 246 298 M 250 316 C 262 326 268 340 270 356" fill="none" stroke="#d8a68e" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={234} cy={266} r={20} fill="#B47E66" stroke={I} strokeWidth={5} />
      {/* face: lashes, smile, ear + earring */}
      <ellipse cx={162} cy={354} rx={6} ry={9} fill={I} /><ellipse cx={201} cy={356} rx={6} ry={9} fill={I} />
      <path d="M 154 344 l -5 -4 M 162 342 l -1 -6 M 196 345 l -2 -6 M 206 346 l 3 -5" stroke={I} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M 170 383 Q 182 394 194 383" fill="none" stroke={I} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M 270 352 C 284 350 286 374 272 376" fill="#FFF" stroke={I} strokeWidth={4} />
      <circle cx={276} cy={382} r={4} fill={I} />
    </g>
    {[[260,236],[330,300],[372,420],[452,402],[497,452],[300,520],[560,600],[410,340]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r={2} fill="#fff4e8" opacity={0.75} />)}
    <text x={210} y={212} textAnchor="middle" fontFamily="Poppins, Arial Black, sans-serif" fontWeight={900} fontSize={84} fill="#F6F4F7" filter="url(#glowNum)">1</text>
  </svg>
);

export const T06: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", inset: 0, filter: "blur(1.1px) saturate(0.85)" }}><ThreeCanvas width={1280} height={720} shadows gl={{ antialias: true }} camera={{ fov: C.fov, near: 0.1, far: 60 }}>
      <Kitchen />
    </ThreeCanvas></div>
    <Overlay />
    <svg width={1280} height={720} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
      <radialGradient id="t06vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></radialGradient>
      <rect x={0} y={0} width={1280} height={720} fill="url(#t06vig)" />
      <Grain seed={6} amount={0.05} />
      <Letterbox />
    </svg>
  </AbsoluteFill>
);
