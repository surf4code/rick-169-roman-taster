import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Flat30 } from "../flat/Flat30";
import { ToonCharacter, poseAt, Pose, Look } from "./ToonCharacter";

// 5 s test: one 3D toon character in the Miko banquet set. Shows round 3D shoulders, true elbows,
// mitten hands, a 3/4 head turn and smooth pose blends (wave -> hand on hip -> arms crossed -> pockets).
const plan = { look: "miko", fps: 30, total_frames: 150, shots: [{ id: "T1", startFrame: 0, durFrames: 150, characters: [] }] };
const framing = { T1: { set: "banquet_miko", dof: 3.2, cam: { x0: -60, y0: 0, z0: 1.04, x1: 20, y1: 0, z1: 1.1 }, key: { x: 1500, y: 380, r: 760, color: "rgba(255,196,130,0.40)" }, chars: [] } } as any;

const SERVANT: Look = { shirt: "#4E78B0", pants: "#D9D2E6", hair: "#22203A", belt: "#6B4429", sash: "#EDE6F5", blush: true };

const TRACK: [number, Pose][] = [
  [0.0, { R: [0.3, -0.52, 0.04], L: [-0.3, -0.52, 0.04], smile: 0.3 }],
  [0.9, { R: [0.36, 0.6, 0.12], poleR: [0.9, -0.5, -0.1], L: [-0.3, -0.52, 0.04], smile: 0.7, brow: 0.6, headTilt: -0.08 }],
  [2.1, { R: [0.34, -0.3, -0.04], poleR: [1, 0.15, -0.3], L: [-0.06, -0.12, 0.36], poleL: [-0.5, -0.8, 0], smile: 0.35, headYaw: 0.2 }],
  [3.2, { R: [-0.14, -0.02, 0.32], poleR: [0.4, -0.9, 0], L: [0.16, -0.08, 0.33], poleL: [-0.4, -0.9, 0], smile: -0.4, brow: -0.5, headYaw: 0.5, headTilt: 0.06 }],
  [4.2, { R: [0.22, -0.4, 0.18], poleR: [1, 0.2, -0.4], L: [-0.22, -0.4, 0.18], poleL: [-1, 0.2, -0.4], hideR: true, hideL: true, smile: 0.2, headYaw: -0.35, lean: -0.03 }],
];

const Rig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  const z = 6.3 - t * 0.12; // slow push-in, Miko style
  camera.position.set(0.25, 1.4, z);
  camera.lookAt(0.1, 1.15, 0);
  return null;
};

export const Toon3DTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const pose = { ...poseAt(TRACK, t), blink: t % 3.1 > 2.95 };
  return (
    <AbsoluteFill>
      <Flat30 planData={plan} framing={framing} grade={{ filter: "brightness(1.12) contrast(1.05) saturate(1.0)", light: { ambient: "#C9C2F2", vignette: 0.5, shaft: true } }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 70, bottom: 70, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: -70, width, height }}>
          <ThreeCanvas width={width} height={height} gl={{ alpha: true, antialias: true }} camera={{ fov: 30, near: 0.1, far: 50 }}>
            <Rig t={t} />
            <ambientLight color="#A79DE6" intensity={1.25} />
            <directionalLight color="#FFD7AE" intensity={2.4} position={[4, 3, 3]} />
            <directionalLight color="#FFC98C" intensity={1.6} position={[-3, 2.5, -4]} />
            <directionalLight color="#8C84D8" intensity={0.6} position={[-4, 1, 3]} />
            <ToonCharacter pose={pose} look={SERVANT} t={t} position={[0, 0, 0]} />
          </ThreeCanvas>
        </div>
      </div>
    </AbsoluteFill>
  );
};
