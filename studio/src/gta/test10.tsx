import React from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { AbsoluteFill, Audio, Sequence, staticFile, interpolate } from "remotion";
import { ShotDef, Reel } from "../original/frame";
import { Char3, CAST3, npcDesign } from "./char3";
import { walkPose, idlePose, ARM, Pose } from "./char";
import { CarHD } from "./car";
import { DayStreet } from "./street";
import { ctex } from "./kit3d";
import TL from "../../public/gta/test10/timeline.json";

/** 10 s test of the miko-threejs-video skill + the new Miko lessons:
 *  A tracking shot (camera dollies back with the walker), B macro insert (real cup on a real bench, taxi blurred behind),
 *  C over-the-shoulder "what if" reveal: a white ghost-outline car and chalk text living in the 3D world. */
type V3 = [number, number, number];
const L = (TL as { lines: { start: number; dur: number; file: string }[] }).lines;
const GRADE = "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)";
const ss = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const blink = (t: number, seed: number) => { const per = 1.6 + (seed % 3) * 0.35, f = Math.floor((((t + seed * 0.71) % per) + per) % per * 30); return f === 0 || f === 3 ? 0.5 : f === 1 || f === 2 ? 1 : 0; };
const Lights: React.FC = () => (<><ambientLight intensity={1.55} /><directionalLight intensity={1.15} position={[-4, 6, 5]} color="#FFE6CC" /><directionalLight intensity={0.4} position={[5, 2, -4]} color="#C8B8F0" /></>);
const walkers = (G: number) => [0, 1, 2, 3, 4, 5].map((i) => {
  const d = npcDesign(i + 5), side = i % 2 ? 1 : -1, dir = i % 3 ? 1 : -1;
  const x = side > 0 ? 11.4 : -(9.6 + (i % 2) * 0.8);          // right side keeps the hero lane (x 10) free
  const z = (((-30 + i * 9 + dir * 1.2 * G) + 60) % 70) - 45;
  return <Char3 key={i} d={d} pose={walkPose(G * 6.4 + i)} e={{ mouth: i % 2 ? "flat" : "smile" }} blink={blink(G, i + 2)} p={[x, 0.16, z]} ry={dir > 0 ? 0 : Math.PI} t={G} />;
});

const SB = { a: 0, b: L[1].start - 0.12, c: L[2].start - 0.12, end: 10 };
const ZA0 = -14.2, ZA1 = -10.6;   // hero walk in shot A (1.45 m/s, planted feet)

/** white ghost-outline car (what the player is ABOUT to do) */
const GhostCar: React.FC<{ p: V3; o: number }> = ({ p, o }) => {
  const m = <meshBasicMaterial color="#FFFFFF" transparent opacity={0.07 * o} depthWrite={false} />;
  const ed = <Edges color="#FFFFFF" threshold={15} />;
  return (<group position={p} scale={1.28}>
    <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.85, 0.7, 4.4]} />{m}{ed}</mesh>
    <mesh position={[0, 1.13, -0.2]}><boxGeometry args={[1.6, 0.5, 2.1]} />{m}{ed}</mesh>
    {[[-0.93, 1.35], [0.93, 1.35], [-0.93, -1.4], [0.93, -1.4]].map(([x, z], i) => <mesh key={i} position={[x, 0.33, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.33, 0.33, 0.22, 18]} />{m}{ed}</mesh>)}
  </group>);
};
/** chalk-style text plane in the world (Miko "1,000 LB" device) */
const chalk = (txt: string) => ctex("chalk" + txt, 1024, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.font = "bold 150px 'Comic Neue', 'Comic Sans MS', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 9; g.strokeStyle = "rgba(255,255,255,0.95)"; g.strokeText(txt, w / 2, h / 2);
});
const ChalkText: React.FC<{ p: V3; ry: number; txt: string; o: number; w?: number }> = ({ p, ry, txt, o, w = 4.2 }) => (
  <mesh position={p} rotation={[0, ry, 0]}><planeGeometry args={[w, w / 4]} /><meshBasicMaterial map={chalk(txt)} transparent opacity={o} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>);
/** dashed path the ghost will take */
const GhostPath: React.FC<{ o: number }> = ({ o }) => <>{Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[4, 0.03, -40 + i * 2.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.18, 1.2]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.8 * o} toneMapped={false} /></mesh>)}</>;

const heroZ = (t: number) => ZA0 + (ZA1 - ZA0) * ss(t / (SB.b - SB.a));

const SHOTS: ShotDef[] = [
  // A — tracking: you walk toward us, the camera travels back with you (no cut), NPCs pass on the far lane
  { id: "A", grade: GRADE, dur: SB.b - SB.a, set: ({ t }) => <DayStreet t={t} />, bgBlur: 2.2, rim: "none", vig: 0.5,
    cam: [{ pos: [10.45, 1.62, ZA0 + 3.7], look: [10.0, 1.32, ZA0 - 0.4], fov: 40 }, { pos: [10.45, 1.62, ZA1 + 3.7], look: [10.0, 1.32, ZA1 - 0.4], fov: 38 }],
    near: ({ t }) => { const z = heroZ(t), dist = z - ZA0;
      return (<><Lights />{walkers(t)}
        <Char3 d={CAST3.you} pose={walkPose(dist / 0.6 * Math.PI)} e={{ mouth: "flat", gaze: [0, 0.05] }} blink={blink(t, 1)} p={[10, 0.16, z]} ry={0} t={t} /></>); } },
  // B — macro insert: the same coffee on the same bench, the same taxi blurred behind
  { id: "B", grade: GRADE, dur: SB.c - SB.b, bgBlur: 7, rim: "none", vig: 0.55,
    set: ({ t }) => (<><DayStreet t={t} parked={false} /><Lights /><group scale={1.28}><CarHD p={[5.8 / 1.28, 0, (-16 + t * 13) / 1.28]} body="#E8C24E" kind="taxi" spin={t * 40} /></group></>),
    cam: [{ pos: [11.55, 0.92, 3.35], look: [11.05, 0.7, 1.9], fov: 26 }, { pos: [11.5, 0.9, 3.15], look: [11.05, 0.7, 1.9], fov: 23 }],
    near: ({ t }) => (<><Lights />
      <group position={[11.2, 0.66, 2.05]}>
        <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.045, 0.036, 0.14, 24]} /><meshLambertMaterial color="#F4F1EA" /><Edges color="#16121C" threshold={30} /></mesh>
        <mesh position={[0, 0.145, 0]}><cylinderGeometry args={[0.048, 0.048, 0.02, 24]} /><meshLambertMaterial color="#5A3A2A" /><Edges color="#16121C" threshold={30} /></mesh>
        <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.0465, 0.042, 0.05, 24]} /><meshLambertMaterial color="#C8463C" /></mesh>
        {[0, 1, 2].map((i) => { const k = (t * 0.5 + i / 3) % 1; return <mesh key={i} position={[Math.sin(k * 7 + i) * 0.02, 0.2 + k * 0.22, 0]}><sphereGeometry args={[0.018 + k * 0.02, 10, 8]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.5 * (1 - k)} depthWrite={false} /></mesh>; })}
      </group></>) },
  // C — over the shoulder at the crosswalk: the ghost of what the player will do
  { id: "C", grade: GRADE, dur: SB.end - SB.c, set: ({ t }) => <DayStreet t={t} />, bgBlur: 1.6, rim: "none", vig: 0.5,
    cam: [{ pos: [11.7, 1.78, -7.9], look: [4.8, 1.3, -15.5], fov: 46 }, { pos: [11.4, 1.72, -8.4], look: [4.8, 1.3, -15.5], fov: 41 }],
    near: ({ t }) => { const see = WT_see - SB.c;   // the ghost appears on "see"
      const o = interpolate(t, [see, see + 0.35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const gz = -46 + 40 * ss((t - see - 0.3) / 2.6);
      const shocked = t > see + 0.25;
      const pose: Pose = shocked ? { ...idlePose(t, ARM.shrug, ARM.shrug), lean: -0.08 } : idlePose(t, ARM.down, ARM.down);
      return (<><Lights />{walkers(t + 3)}
        <Char3 d={CAST3.you} pose={pose} e={shocked ? { eyes: "wide", mouth: "o", brow: 0.9, gaze: [0.5, 0] } : { mouth: "flat", gaze: [0.3, 0] }} blink={shocked ? 0 : blink(t, 1)} p={[9.0, 0.16, -10.1]} ry={-Math.PI / 2 - 0.35} t={t} />
        <GhostPath o={o} /><GhostCar p={[4, 0, gz]} o={o} />
        <ChalkText p={[4.2, 3.4, -17]} ry={0.72} txt="PLAYER · 3 SEC" o={o} />
      </>); } },
];
const WT_see = ((TL as any).words as { w: string; start: number }[]).find((w) => /see/i.test(w.w))?.start ?? 6.5;

export const TEST10_FRAMES = 600;
export const Test10: React.FC = () => (
  <AbsoluteFill>
    <Reel shots={SHOTS} />
    {L.map((l, i) => <Sequence key={i} from={Math.round(l.start * 60)} durationInFrames={Math.round((l.dur + 0.3) * 60)}><Audio src={staticFile(`gta/test10/${l.file}`)} /></Sequence>)}
    <Audio src={staticFile("bern/audio/preview/sfx_birds.mp3")} volume={0.25} />
    <Audio src={staticFile("bern/audio/preview/m_playful.mp3")} volume={(f) => interpolate(f, [0, 30, 560, 600], [0, 0.08, 0.08, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    <Sequence from={Math.round((WT_see - 0.05) * 60)} durationInFrames={120}><Audio src={staticFile("bern/audio/full/sfx_spawn.mp3")} volume={0.4} /></Sequence>
  </AbsoluteFill>
);
