import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Char, CharId, SPEC, ARM, walkPose, idlePose, Expr } from "./char";

/** Character sheet: frame 0 = front line-up with heights, frame 1 = 3/4 + walking poses, frame 2 = expressions. */
const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number] }> = ({ pos, look }) => { const { camera } = useThree(); camera.position.set(...pos); camera.lookAt(...look); return null; };
const IDS: CharId[] = ["you", "dex", "mia", "ray", "tony", "skater"];
const label = (txt: string, sub: string) => { const c = document.createElement("canvas"); c.width = 512; c.height = 160; const g = c.getContext("2d")!; g.textAlign = "center";
  g.font = "bold 64px Poppins, 'Arial Black', sans-serif"; g.fillStyle = "#2A1E2A"; g.fillText(txt, 256, 70); g.font = "bold 34px Poppins, sans-serif"; g.fillStyle = "#8A6A6A"; g.fillText(sub, 256, 130);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const Label: React.FC<{ p: [number, number, number]; txt: string; sub: string }> = ({ p, txt, sub }) => <mesh position={p}><planeGeometry args={[0.95, 0.3]} /><meshBasicMaterial map={label(txt, sub)} transparent /></mesh>;
const Lights = () => (<><ambientLight intensity={2.2} /><directionalLight intensity={1.3} position={[-3, 5, 6]} color="#FFE6CC" /><directionalLight intensity={0.5} position={[4, 2, -3]} color="#C8B8FF" /></>);
const Floor = () => (<><mesh position={[0, 1.6, -1]}><planeGeometry args={[30, 8]} /><meshBasicMaterial color="#F6DCC4" /></mesh>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[30, 6]} /><meshBasicMaterial color="#EBC8AC" /></mesh>
  {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, i * 0.2, -0.99]}><planeGeometry args={[30, 0.006]} /><meshBasicMaterial color="#D8B49A" /></mesh>)}</>);
const EXPRS: [string, Expr][] = [["neutral", {}], ["happy", { eyes: "happy", mouth: "grin", brow: 0.3, blush: true }], ["shocked", { eyes: "wide", mouth: "o", brow: 1 }], ["angry", { eyes: "squint", mouth: "grit", brow: -1 }], ["smug", { lid: 0.45, mouth: "smirk", brow: 0.2 }], ["sad", { lid: 0.3, mouth: "frown", brow: -0.7 }]];

export const GtaSheet: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F6DCC4" }}>
      <ThreeCanvas width={1920} height={1080} dpr={2} gl={{ antialias: true }} camera={{ fov: 18, near: 0.1, far: 100 }}>
        <Lights /><Floor />
        {f === 0 && (<><Cam pos={[0, 1.2, 15.5]} look={[0, 1.15, 0]} />
          {IDS.map((id, i) => { const x = (i - 2.5) * 1.15; return <group key={id}><Char id={id} pose={idlePose(0.4 + i, id === "tony" ? ARM.hips : ARM.down, id === "ray" ? ARM.hips : id === "dex" ? ARM.wave : ARM.down)} e={id === "tony" ? { mouth: "grin" } : id === "mia" ? { lid: 0.35, mouth: "flat" } : id === "dex" ? { mouth: "smile" } : id === "ray" ? { lid: 0.45, brow: -0.4 } : {}} p={[x, 0, 0]} />
            <Label p={[x, 2.32, 0]} txt={SPEC[id].name} sub={`${SPEC[id].H.toFixed(2)} m`} /></group>; })}</>)}
        {f === 1 && (<><Cam pos={[0, 1.2, 15.5]} look={[0, 1.15, 0]} />
          {IDS.map((id, i) => { const x = (i - 2.5) * 1.15; return <group key={id}><Char id={id} pose={walkPose(0.9 + i * 1.3)} e={{ mouth: i % 2 ? "smile" : "flat" }} p={[x, 0, 0]} ry={0.75} />
            <Label p={[x, 2.32, 0]} txt={SPEC[id].name} sub="walk · 3/4" /></group>; })}</>)}
        {f === 2 && (<><Cam pos={[0, 1.6, 9.5]} look={[0, 1.6, 0]} />
          {EXPRS.map(([n, e], i) => { const x = (i - 2.5) * 0.7; const id: CharId = (["you", "dex", "mia", "ray", "tony", "you"] as CharId[])[i]; const H = SPEC[id].H;
            return <group key={n}><Char id={id} pose={idlePose(i, ARM.down, ARM.down)} e={e} p={[x, 1.42 - (H * 0.47 + H * 0.29 + H * 0.035), 0]} /><Label p={[x, 1.95, 0]} txt={n.toUpperCase()} sub={SPEC[id].name} /></group>; })}</>)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
