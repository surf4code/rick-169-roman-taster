import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { ShotDef, Reel, reelFrames } from "../original/frame";
import { Char3, CAST3, npcDesign, Expr3 } from "./char3";
import { ARM, walkPose, idlePose, Pose } from "./char";
import { CarHD } from "./car";
import { TaxiInside } from "./sets";
import { DayStreet } from "./street";
import TL from "./timeline.json";

/** 25.6 s movement test (VO lines 11-15: the taxi meets you). Everything three.js. Motion rules from the skill zips:
 *  walks 0.42 s/step with planted feet + bob + lean, eased camera moves that never fully stop, 4-frame blinks every ~1.8 s,
 *  acting beats a few frames before the words, lip sync driven by the line timings. */
type V3 = [number, number, number];
const T0 = 40.845, T1 = 66.423;
const LINES = (TL as { lines: { i: number; speaker: string; s: number; e: number }[] }).lines;
const ss = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const talk = (G: number, who: string) => { const L = LINES.find((l) => l.speaker === who && G >= l.s && G <= l.e); if (!L) return 0;
  const env = Math.min(1, (G - L.s) / 0.06, (L.e - G) / 0.1); return Math.max(0, env * (0.3 + 0.7 * Math.abs(Math.sin(G * 16.5) * Math.cos(G * 5.7)))); };
const blink = (t: number, seed: number) => { const per = 1.6 + (seed % 3) * 0.35, f = Math.floor((((t + seed * 0.71) % per) + per) % per * 30); return f === 0 || f === 3 ? 0.5 : f === 1 || f === 2 ? 1 : 0; };
const W_SPEED = 1.45, PHI_RATE = 7.5;   // m/s, rad/s  (one step = pi rad = 0.42 s; stride ~0.6 m -> planted feet)
const Lights: React.FC = () => (<><ambientLight intensity={1.55} /><directionalLight intensity={1.15} position={[-4, 6, 5]} color="#FFE6CC" /><directionalLight intensity={0.4} position={[5, 2, -4]} color="#C8B8F0" /></>);
const Street: React.FC<{ t: number }> = ({ t }) => <DayStreet t={t} />;
const walkers = (G: number, avoidRight = false) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const d = npcDesign(i + 3), side = avoidRight ? -1 : i % 2 ? 1 : -1, dir = i % 3 ? 1 : -1, z0 = -20 + i * 7;
  const z = z0 + dir * W_SPEED * 0.85 * G, x = side * (9.4 + (i % 2) * 0.9);
  return <Char3 key={i} d={d} pose={walkPose(G * PHI_RATE * 0.85 + i)} e={{ mouth: i % 3 ? "flat" : "smile" }} blink={blink(G, i + 2)} p={[x, 0.16, ((z + 60) % 80) - 40]} ry={dir > 0 ? 0 : Math.PI} t={G} />;
});
const startle = (u: number): Pose => ({ ...idlePose(0, ARM.shrug, ARM.shrug), lean: -0.18 * Math.sin(Math.min(1, u) * Math.PI) - 0.05, bob: 0.03 * Math.sin(Math.min(1, u * 2) * Math.PI) });

const SHOTS: ShotDef[] = [
  // A: you walk the sidewalk, turn to the road, the taxi brakes one inch from your knees
  { id: "A", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: 45.426 - T0, set: Street, bgBlur: 3, rim: "none", vig: 0.5,
    cam: [{ pos: [11.6, 1.7, 10.5], look: [7.2, 1.05, 2.5], fov: 44 }, { pos: [11.5, 1.6, 15.0], look: [7.4, 1.05, 8.5], fov: 40 }],
    near: ({ t }) => { const G = T0 + t, walkEnd = 2.55, turnEnd = 2.95, brakeAt = 3.45;
      const zYou = 4.6 + W_SPEED * Math.min(t, walkEnd), xYou = t < turnEnd ? 9.3 : 9.3 - Math.min(0.55, (t - turnEnd) * 1.2);
      const ryYou = t < walkEnd ? 0 : -Math.PI / 2 * ss((t - walkEnd) / (turnEnd - walkEnd));
      const pose: Pose = t < walkEnd ? walkPose(t * PHI_RATE) : t < brakeAt ? walkPose((t - walkEnd) * PHI_RATE * 0.7 + walkEnd * PHI_RATE, { lean: 0.02 }) : startle((t - brakeAt) / 0.5);
      const zTaxi = -26 + 34.6 * (1 - Math.pow(1 - Math.min(1, t / brakeAt), 2.2)), dip = t > brakeAt - 0.05 && t < brakeAt + 0.5 ? -0.05 * Math.sin(((t - brakeAt + 0.05) / 0.55) * Math.PI) : 0;
      return (<><Lights />{walkers(G, true)}
        <Char3 d={CAST3.you} pose={pose} e={t > brakeAt ? { eyes: "wide", mouth: "o", brow: 1, gaze: [0.5, -0.1] } : { mouth: "flat", gaze: [0, 0] }} blink={t > brakeAt ? 0 : blink(t, 1)} p={[xYou, 0.16, zYou]} ry={ryYou} t={G} />
        <group scale={1.28}><CarHD p={[6.6 / 1.28, 0, zTaxi / 1.28]} body="#E8C24E" kind="taxi" spin={-zTaxi / 0.36} dip={dip} /></group>
        <Char3 d={CAST3.dex} pose={idlePose(t, { pitch: 0.95, roll: 0.05, elbow: 0.9 }, { pitch: 0.95, roll: 0.05, elbow: 0.9 })} e={{ mouth: "smirk" }} blink={blink(t, 3)} p={[6.6 - 0.42 * 1.28, -0.12, zTaxi + 0.1]} ry={0} t={G} />
      </>); } },
  // B: Dex leans to the open window: "You gettin' in, or ..."
  { id: "B", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: 49.594 - 45.426, set: Street, bgBlur: 9, rim: "none", vig: 0.55,
    cam: [{ pos: [9.9, 1.75, 10.1], look: [6.4, 1.55, 8.75], fov: 25 }, { pos: [9.75, 1.72, 9.95], look: [6.4, 1.55, 8.75], fov: 23 }],
    near: ({ t }) => { const G = 45.426 + t, a = talk(G, "DEX");
      return (<><Lights />
        <group scale={1.28}><CarHD p={[6.6 / 1.28, 0, 8.6 / 1.28]} body="#E8C24E" kind="taxi" openWindow /></group>
        <Char3 d={CAST3.dex} pose={{ ...idlePose(t, { pitch: 0.95, roll: 0.05, elbow: 0.9 }, { pitch: 0.4 + 0.15 * Math.sin(t * 3), roll: 0.9, elbow: 1.2 }), lean: 0.1 }} e={{ mouth: "smirk", talk: a, brow: 0.3, gaze: [0.55, 0.05] }} blink={blink(t, 3)} p={[6.6 + 0.05, -0.08, 8.75]} ry={1.1 * ss(t / 0.4)} t={G} />
      </>); } },
  // C1: inside the cab: Dex at the wheel, you in the back
  { id: "C1", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: 53.74 - 49.594, set: TaxiInside, bgBlur: 7, rim: "none", vig: 0.55,
    cam: [{ pos: [0.05, 1.55, -2.3], look: [0, 1.3, 0.4], fov: 46 }, { pos: [0.05, 1.5, -2.05], look: [0, 1.3, 0.4], fov: 44 }],
    near: ({ t }) => { const G = 49.594 + t, steer = Math.sin(t * 1.4) * 0.25;
      return (<><Lights />
        <Char3 d={CAST3.dex} pose={{ L: { pitch: 1.0, roll: 0.15 + steer, elbow: 0.75 }, R: { pitch: 1.0, roll: 0.15 - steer, elbow: 0.75 }, legL: [1.5, 1.5], legR: [1.5, 1.5], yaw: Math.sin(t * 0.8) * 0.08 }} e={{ mouth: "smirk", lid: 0.25, gaze: t > 2.2 && t < 3.0 ? [0.4, 0.3] : [0, 0] }} blink={blink(t, 3)} p={[-0.5, -0.17, -0.35]} ry={Math.PI} t={G} />
        <Char3 d={CAST3.you} pose={{ L: ARM.down, R: ARM.down, legL: [1.5, 1.5], legR: [1.5, 1.5], tilt: Math.sin(t * 2) * 0.05 }} e={{ eyes: "wide", brow: 0.6, mouth: "flat", gaze: [-0.45, 0] }} blink={blink(t, 1)} p={[0.5, -0.05, 0.85]} ry={Math.PI} t={G} />
      </>); } },
  // C2: outside: the cab blasts down Ocean Drive, never braking
  { id: "C2", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: 58.185 - 53.74, set: Street, bgBlur: 1.5, rim: "none", vig: 0.45,
    cam: [{ pos: [-4, 2.2, 22], look: [4, 1.0, 4], fov: 44 }, { pos: [-3.2, 2.0, 20], look: [5, 1.0, -8], fov: 42 }],
    near: ({ t }) => { const G = 53.74 + t, z = 30 - t * 9;
      return (<><Lights />{walkers(G)}<group scale={1.28}><CarHD p={[5.8 / 1.28, 0, z / 1.28]} ry={Math.PI} body="#E8C24E" kind="taxi" spin={t * 40} /></group>
        {[0, 1].map((k) => <group key={k} scale={1.25}><CarHD p={[-6.2 / 1.25, 0, (-40 - k * 12 + t * 7) / 1.25]} body={k ? "#5FA8C8" : "#E85A4A"} spin={-t * 18} /></group>)}</>); } },
  // D: Dex turns back mid-drive: "First time in Leonida? ... eyebrows"
  { id: "D", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: 63.865 - 58.185, set: TaxiInside, bgBlur: 7, rim: "none", vig: 0.55,
    cam: [{ pos: [0.75, 1.6, -1.9], look: [-0.05, 1.3, 0.45], fov: 50 }, { pos: [0.7, 1.58, -1.75], look: [-0.05, 1.3, 0.45], fov: 47 }],
    near: ({ t }) => { const G = 58.185 + t, a = talk(G, "DEX"), turn = ss((t - 0.1) / 0.45) * (1 - ss((t - 4.8) / 0.5));
      return (<><Lights />
        <Char3 d={CAST3.dex} pose={{ L: { pitch: 1.0, roll: 0.15, elbow: 0.75 }, R: { pitch: 0.5 + 0.2 * Math.sin(t * 2.5), roll: 0.9, elbow: 1.4 }, legL: [1.5, 1.5], legR: [1.5, 1.5], yaw: 1.2 * turn, tilt: 0.05 }} e={{ mouth: "grin", talk: a, brow: 0.4, gaze: [-0.5, 0] }} blink={blink(t, 3)} p={[-0.5, -0.17, -0.35]} ry={Math.PI} t={G} />
        <Char3 d={CAST3.you} pose={{ L: ARM.down, R: t > 3.2 ? ARM.chin : ARM.down, legL: [1.5, 1.5], legR: [1.5, 1.5] }} e={t > 3.2 ? { eyes: "wide", brow: 0.9, mouth: "o", gaze: [-0.4, 0.1] } : { mouth: "flat", brow: 0.2, gaze: [-0.45, 0] }} blink={blink(t, 1)} p={[0.5, -0.05, 0.85]} ry={Math.PI} t={G} />
      </>); } },
  // E: the cab goes off down the coast
  { id: "E", grade: "saturate(0.8) sepia(0.12) brightness(0.93) contrast(1.04)", dur: T1 - 63.865, set: Street, bgBlur: 1.2, rim: "none", vig: 0.45,
    cam: [{ pos: [2, 6, 26], look: [2, 1, 0], fov: 46 }, { pos: [2, 8, 30], look: [2, 1, -10], fov: 46 }],
    near: ({ t }) => { const G = 63.865 + t, z = 10 - t * 14;
      return (<><Lights />{walkers(G)}<group scale={1.28}><CarHD p={[5.8 / 1.28, 0, z / 1.28]} ry={Math.PI} body="#E8C24E" kind="taxi" spin={t * 38} /></group></>); } },
];
export const Test25: React.FC = () => (
  <AbsoluteFill><Reel shots={SHOTS} /><Audio src={staticFile("gta/vo_full.mp3")} startFrom={Math.round(T0 * 60)} endAt={Math.round(T1 * 60)} /></AbsoluteFill>
);
export const TEST25_FRAMES = reelFrames(SHOTS);
