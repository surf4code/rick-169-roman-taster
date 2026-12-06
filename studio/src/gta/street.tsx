import React, { useMemo } from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { BlockRow } from "./buildings";
import { CarHD } from "./car";
import { Palm, Glow, Cloud, V3 } from "./kit3d";

/** Daytime Vice-City street (replaces the orange OceanDrive): blue sky, asphalt with lane paint + crosswalk, tiled sidewalks,
 *  curbs, detailed building rows both sides (shops incl. QUIKMART), street furniture, palms, parked detailed cars.
 *  Same layout as OceanDrive: road x in [-8, 8], sidewalks x in [8, 12] / [-12, -8], buildings from |x| = 12. */
const INK = "#1E1A24";
const TX: Record<string, THREE.CanvasTexture> = {};
const tex = (k: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) => {
  if (TX[k]) return TX[k]; const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return (TX[k] = t);
};
const asphalt = () => tex("asph", 256, 256, (g) => { g.fillStyle = "#4B4C54"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { const v = 70 + Math.floor((Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 40); g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect((i * 37) % 256, (i * 91) % 256, 2, 2); } }, [8, 100]);
const tiles = () => tex("tiles2", 128, 128, (g) => { g.fillStyle = "#CFCBC4"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#B4AFA6"; g.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }, [3, 120]);
const B: React.FC<{ p: V3; s: V3; c: string; e?: boolean; basic?: boolean; r?: V3 }> = ({ p, s, c, e = true, basic, r }) => (
  <mesh position={p} rotation={r}><boxGeometry args={s} />{basic ? <meshBasicMaterial color={c} toneMapped={false} /> : <meshLambertMaterial color={c} />}{e && <Edges color={INK} threshold={20} />}</mesh>
);
const C: React.FC<{ p: V3; r: number; h: number; c: string; r2?: number }> = ({ p, r, h, c, r2 }) => <mesh position={p}><cylinderGeometry args={[r2 ?? r, r, h, 16]} /><meshLambertMaterial color={c} /><Edges color={INK} threshold={30} /></mesh>;

const StreetLight: React.FC<{ p: V3; side: number; night?: boolean }> = ({ p, side, night }) => (
  <group position={p}><C p={[0, 2.6, 0]} r={0.08} r2={0.06} h={5.2} c="#4A4E58" /><B p={[-side * 0.7, 5.15, 0]} s={[1.4, 0.08, 0.08]} c="#4A4E58" /><B p={[-side * 1.35, 5.05, 0]} s={[0.5, 0.14, 0.26]} c="#3A3E48" />
    <B p={[-side * 1.35, 4.97, 0]} s={[0.4, 0.03, 0.2]} c={night ? "#FFE6B0" : "#EDE9E0"} basic e={false} />{night && <Glow p={[-side * 1.35, 4.8, 0]} s={3} c="#FFD890" o={0.6} />}</group>
);
const TrafficLight: React.FC<{ p: V3; side: number; t: number }> = ({ p, side, t }) => { const ph = Math.floor(t / 4) % 3;
  return (<group position={p}><C p={[0, 2.2, 0]} r={0.08} h={4.4} c="#3A3E48" /><B p={[-side * 1.8, 4.3, 0]} s={[3.6, 0.1, 0.1]} c="#3A3E48" />
    <group position={[-side * 3.4, 4.0, 0]}><B p={[0, 0, 0]} s={[0.4, 1.1, 0.3]} c="#2A2D34" />{["#E8463A", "#F2C33A", "#4CC46A"].map((c, i) => <mesh key={i} position={[0, 0.34 - i * 0.34, 0.16]}><circleGeometry args={[0.12, 16]} /><meshBasicMaterial color={ph === i ? c : "#3E3A44"} toneMapped={false} /></mesh>)}</group></group>); };
const Bench: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>{[0.45, 0.6].map((y, i) => <B key={i} p={[0, y, i ? -0.2 : 0]} s={[1.8, 0.06, i ? 0.06 : 0.45]} r={i ? [0, 0, 0] : [0, 0, 0]} c="#8A6A4A" />)}<B p={[0, 0.85, -0.22]} s={[1.8, 0.35, 0.05]} c="#8A6A4A" />{[-0.8, 0.8].map((x) => <B key={x} p={[x, 0.3, -0.05]} s={[0.06, 0.6, 0.5]} c="#3A3E48" />)}</group>
);
const Hydrant: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><C p={[0, 0.35, 0]} r={0.14} h={0.7} c="#C8403A" /><mesh position={[0, 0.74, 0]}><sphereGeometry args={[0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#C8403A" /></mesh><C p={[0.17, 0.45, 0]} r={0.06} h={0.12} c="#C8403A" /></group>;
const Bin: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><C p={[0, 0.45, 0]} r={0.3} r2={0.33} h={0.9} c="#3E5A4E" /><C p={[0, 0.93, 0]} r={0.35} h={0.08} c="#2E4A3E" /></group>;
const BusStop: React.FC<{ p: V3; side: number }> = ({ p, side }) => (
  <group position={p} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
    <B p={[0, 2.5, 0]} s={[3.6, 0.1, 1.5]} c="#D8DCE2" />{[-1.7, 1.7].map((x) => <B key={x} p={[x, 1.25, -0.6]} s={[0.08, 2.5, 0.08]} c="#5A606A" />)}
    <mesh position={[0, 1.4, -0.68]}><planeGeometry args={[3.4, 2]} /><meshLambertMaterial color="#AFC8DA" transparent opacity={0.55} /></mesh>
    <B p={[1.2, 1.4, -0.66]} s={[1.0, 1.7, 0.04]} c="#F4F1EA" /><B p={[1.2, 1.4, -0.63]} s={[0.86, 1.5, 0.02]} c="#4E8EC0" basic e={false} />
    <B p={[-0.6, 0.48, -0.35]} s={[1.6, 0.06, 0.4]} c="#8E939C" />
  </group>
);

export const DayStreet: React.FC<{ t: number; night?: boolean; parked?: boolean }> = ({ t, night, parked = true }) => {
  const sky = useMemo(() => tex(night ? "skyN" : "skyD", 8, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); if (night) { l.addColorStop(0, "#0E1230"); l.addColorStop(1, "#3A3E6E"); } else { l.addColorStop(0, "#7E9FC2"); l.addColorStop(0.6, "#AFC3D6"); l.addColorStop(1, "#DCD8D0"); } g.fillStyle = l; g.fillRect(0, 0, 8, 256); }, [1, 1]), [night]);
  return (
    <>
      <ambientLight intensity={night ? 1.6 : Math.PI} />
      <mesh><sphereGeometry args={[150, 32, 16]} /><meshBasicMaterial map={sky} side={THREE.BackSide} toneMapped={false} /></mesh>
      {!night && [[-40, 30, -100, 4], [20, 34, -110, 5], [60, 28, -90, 3.5], [-70, 26, -80, 3]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} c="#F1EFEA" />)}
      {/* road + paint */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[16, 400]} /><meshLambertMaterial map={asphalt()} /></mesh>
      {Array.from({ length: 70 }, (_, i) => <B key={"cl" + i} p={[0, 0.012, -170 + i * 5]} s={[0.16, 0.02, 2.6]} c="#F2E7B8" e={false} />)}
      {[-1, 1].map((sd) => <B key={"el" + sd} p={[sd * 7.6, 0.012, 0]} s={[0.14, 0.02, 400]} c="#F4F2EC" e={false} />)}
      {Array.from({ length: 9 }, (_, i) => <B key={"zb" + i} p={[-6.4 + i * 1.6, 0.013, -12]} s={[0.8, 0.02, 3.2]} c="#F4F2EC" e={false} />)}
      {/* sidewalks + curbs */}
      {[-1, 1].map((sd) => <group key={"sw" + sd}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sd * 10, 0.16, 0]}><planeGeometry args={[4, 400]} /><meshLambertMaterial map={tiles()} /></mesh>
        <B p={[sd * 8.06, 0.08, 0]} s={[0.14, 0.16, 400]} c="#B8B4AC" />
        <B p={[sd * 10, 0.08, 0]} s={[4, 0.15, 400]} c="#BDB8B0" e={false} />
      </group>)}
      {/* building rows */}
      <BlockRow x={16} z0={-120} z1={60} side={1} seed={11} night={night} shops={["QUIKMART", "CAFE", "PHARMACY", "PIZZA", "TATTOO"]} />
      <BlockRow x={-16} z0={-118} z1={60} side={-1} seed={29} night={night} shops={["DINER", "SURF SHOP", "LAUNDRY", "BANK"]} />
      {/* furniture */}
      {Array.from({ length: 10 }, (_, i) => <StreetLight key={"sl" + i} p={[(i % 2 ? -1 : 1) * 8.6, 0.16, -100 + i * 18]} side={i % 2 ? -1 : 1} night={night} />)}
      {Array.from({ length: 12 }, (_, i) => <Palm key={"pm" + i} p={[(i % 2 ? -1 : 1) * 11.2, 0.16, -96 + i * 15]} h={7} seed={i + 2} t={t} frond="#4A6E50" trunk="#7A6450" />)}
      <TrafficLight p={[8.6, 0.16, -14.5]} side={1} t={t} /><TrafficLight p={[-8.6, 0.16, -9.5]} side={-1} t={t} />
      <Bench p={[11.3, 0.16, 2]} ry={-Math.PI / 2} /><Bench p={[-11.3, 0.16, 16]} ry={Math.PI / 2} />
      <Hydrant p={[8.5, 0.16, 6]} /><Hydrant p={[-8.5, 0.16, -22]} />
      <Bin p={[8.7, 0.16, 13]} /><Bin p={[-8.7, 0.16, 4]} />
      <BusStop p={[10.6, 0.16, -30]} side={1} />
      {parked && <>
        <group scale={1.25}><CarHD p={[-6.4 / 1.25, 0, 18 / 1.25]} ry={Math.PI} body="#4E7EAE" /></group>
        <group scale={1.25}><CarHD p={[-6.4 / 1.25, 0, -6 / 1.25]} ry={Math.PI} body="#E9E6E0" /></group>
        <group scale={1.25}><CarHD p={[6.6 / 1.25, 0, 36 / 1.25]} body="#7A3A3E" /></group>
      </>}
    </>
  );
};
