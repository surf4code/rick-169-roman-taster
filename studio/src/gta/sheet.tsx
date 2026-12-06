import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Char, CharId, SPEC, ARM, walkPose, idlePose, Expr } from "./char";
import { Char2, Id2, Style } from "./char2";
import { Char3, CAST3, npcDesign } from "./char3";

/** Character sheet: frame 0 = front line-up with heights, frame 1 = 3/4 + walking poses, frame 2 = expressions. */
const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number] }> = ({ pos, look }) => { const { camera } = useThree(); camera.position.set(...pos); camera.lookAt(...look); return null; };
const IDS: CharId[] = ["you", "dex", "mia", "ray", "tony", "skater"];
const label = (txt: string, sub: string) => { const c = document.createElement("canvas"); c.width = 512; c.height = 160; const g = c.getContext("2d")!; g.textAlign = "center";
  g.font = "bold 64px Poppins, 'Arial Black', sans-serif"; g.fillStyle = "#2A1E2A"; g.fillText(txt, 256, 70); g.font = "bold 34px Poppins, sans-serif"; g.fillStyle = "#8A6A6A"; g.fillText(sub, 256, 130);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const Label: React.FC<{ p: [number, number, number]; txt: string; sub: string }> = ({ p, txt, sub }) => <mesh position={p}><planeGeometry args={[0.95, 0.3]} /><meshBasicMaterial map={label(txt, sub)} transparent /></mesh>;
const Lights = () => (<><ambientLight intensity={1.55} /><directionalLight intensity={1.15} position={[-3, 5, 6]} color="#FFE2C4" /><directionalLight intensity={0.45} position={[4, 2, -3]} color="#B8A8F0" /></>);
const Floor = () => (<><mesh position={[0, 1.6, -1]}><planeGeometry args={[30, 8]} /><meshBasicMaterial color="#C9A98E" /></mesh>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[30, 6]} /><meshBasicMaterial color="#B8957A" /></mesh>
  {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[0, i * 0.2, -0.99]}><planeGeometry args={[30, 0.006]} /><meshBasicMaterial color="#B89A82" /></mesh>)}</>);
const EXPRS: [string, Expr][] = [["neutral", {}], ["happy", { eyes: "happy", mouth: "grin", brow: 0.3, blush: true }], ["shocked", { eyes: "wide", mouth: "o", brow: 1 }], ["angry", { eyes: "squint", mouth: "grit", brow: -1 }], ["smug", { lid: 0.45, mouth: "smirk", brow: 0.2 }], ["sad", { lid: 0.3, mouth: "frown", brow: -0.7 }]];

export const GtaSheet: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#C9A98E" }}>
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
        {f === 3 && (<><Cam pos={[0, 1.15, 15.5]} look={[0, 1.1, 0]} />
          {(["A", "B", "C"] as Style[]).map((st, si) => (["you", "mia", "dex"] as Id2[]).map((id, k) => { const x = (si - 1) * 3.0 + (k - 1) * 0.85;
            return <Char2 key={st + id} id={id} style={st} pose={idlePose(si + k, id === "mia" ? ARM.hips : ARM.down, id === "dex" ? ARM.wave : ARM.down)} e={id === "mia" ? { mouth: "smile" } : id === "dex" ? { mouth: "grin" } : {}} p={[x, 0, 0]} ry={(k - 1) * -0.25} t={si} />; }))}
          {(["A", "B", "C"] as Style[]).map((st, si) => <Label key={st} p={[(si - 1) * 3.0, 2.3, 0]} txt={`STYLE ${st}`} sub={["Miko-like", "3D cartoon", "2D cel look"][si]} />)}</>)}
        {f === 4 && (<><Cam pos={[0, 1.5, 5.2]} look={[0, 1.5, 0]} />
          {(["A", "B", "C"] as Style[]).map((st, si) => (["you", "mia"] as Id2[]).map((id, k) => { const x = (si - 1) * 0.95 + (k - 0.5) * 0.42; const H = id === "mia" ? 1.7 : 1.66;
            return <Char2 key={st + id} id={id} style={st} pose={idlePose(0, ARM.down, ARM.down)} e={k ? { mouth: "smile" } : { mouth: "flat" }} p={[x, 1.5 - (H * 0.78 + H * 0.04 + 0.16), 0]} ry={(k - 0.5) * -0.5} t={0} />; }))}
          {(["A", "B", "C"] as Style[]).map((st, si) => <Label key={st} p={[(si - 1) * 0.95, 1.86, 0]} txt={`STYLE ${st}`} sub="" />)}</>)}
        {f >= 5 && f <= 6 && (<><Cam pos={[0, 1.15, 14.5]} look={[0, 1.08, 0]} />
          {Object.entries(CAST3).map(([k, d], i) => { const x = (i - 2) * 1.35;
            return <group key={k}><Char3 d={d} pose={f === 5 ? idlePose(i, k === "mia" ? ARM.hips : k === "tony" ? ARM.hips : ARM.down, k === "dex" ? ARM.wave : k === "ray" ? ARM.hips : ARM.down) : walkPose(0.8 + i * 1.3)}
              e={k === "tony" ? { mouth: "grin" } : k === "mia" ? { mouth: "smile", lid: 0.2 } : k === "dex" ? { mouth: "smile" } : k === "ray" ? { lid: 0.45, brow: -0.4 } : {}} p={[x, 0, 0]} ry={f === 6 ? 0.7 : 0} t={i} />
              <Label p={[x, 2.3, 0]} txt={d.name} sub={`${d.H.toFixed(2)} m`} /></group>; })}</>)}
        {f === 7 && (<><Cam pos={[0, 1.6, 13]} look={[0, 1.0, 0]} />
          {Array.from({ length: 16 }, (_, i) => { const d = npcDesign(i), row = Math.floor(i / 8), x = ((i % 8) - 3.5) * 0.95 + row * 0.45;
            return <Char3 key={i} d={d} pose={i % 3 === 0 ? walkPose(i * 1.1) : idlePose(i, i % 4 === 1 ? ARM.hips : ARM.down, i % 5 === 2 ? ARM.wave : ARM.down)} e={{ mouth: (["smile", "flat", "grin", "o"] as const)[i % 4] }} p={[x, 0, -row * 1.6]} ry={(i % 5 - 2) * 0.2} t={i} />; })}
          <Label p={[0, 2.45, -1.6]} txt="NPC GENERATOR" sub="16 of many" /></>)}
        {f === 8 && (<><Cam pos={[0, 1.62, 6.2]} look={[0, 1.62, 0]} />
          {Object.entries(CAST3).map(([k, d], i) => { const x = (i - 2) * 0.72, headY = d.H * 0.48 + d.H * 0.28 + d.H * 0.035 + d.headR * 0.95;
            return <Char3 key={k} d={d} pose={idlePose(0, ARM.down, ARM.down)} e={[{ mouth: "smile" }, { mouth: "smile", lid: 0.2 }, { mouth: "grin" }, { lid: 0.45, brow: -0.5 }, { mouth: "smirk" }][i] as never} p={[x, 1.62 - headY, 0]} t={0} />; })}</>)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
