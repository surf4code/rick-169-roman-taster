import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RICK_WARM_BRIGHT_DAY, RICK_WARM_TORCH_NIGHT } from "../utils/colorGrade";
import { place } from "../utils/anim";
import { cameraFor } from "../utils/cameraModes";
import { RomanDioramaStage } from "../components/RomanDioramaStage";
import { AtmosphereFX } from "../components/AtmosphereFX";
import { PostFX } from "../components/PostFX";

const Rig: React.FC<{ mode: string; t: number }> = ({ mode, t }) => {
  const { camera } = useThree();
  const cs = cameraFor(mode, t, 3);
  (camera as THREE.PerspectiveCamera).fov = cs.fov; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  place(camera as any, cs.pos, cs.look, cs.roll);
  return null;
};

const MIKO_MOOD = {
  ambientIntensity: 0.1, hemiSkyColor: "#8C73B0", hemiGroundColor: "#2E1A22", hemiIntensity: 0.22,
  keyLightColor: "#FFB36E", keyLightIntensity: 1.1, rimLightColor: "#8F86E6", rimLightIntensity: 0.8,
  vignetteDarkness: 0.8, bloomThreshold: 0.84, bloomIntensity: 0.3, bgColor: "#2C1A26",
};

/** Set-only test (no characters): npx remotion still ... SetTest --props='{"setId":"banquet_hall_day","camera":"slow_push","t":0.5,"miko":true}' */
export const SetTest: React.FC<{ setId: string; camera?: string; t?: number; miko?: boolean; grade?: string }> = ({
  setId, camera = "slow_push", t = 0.5, miko = false, grade: gradeName,
}) => {
  const { width, height } = useVideoConfig();
  const isNight = gradeName === "night_torch" || setId.includes("night");
  const baseGrade = isNight ? RICK_WARM_TORCH_NIGHT : RICK_WARM_BRIGHT_DAY;
  const grade = miko ? { ...baseGrade, ...MIKO_MOOD } : baseGrade;
  return (
    <AbsoluteFill style={{ backgroundColor: grade.bgColor }}>
      <ThreeCanvas width={width} height={height} dpr={miko ? 1.75 : 1} shadows camera={{ fov: 38, near: 0.05, far: 80 }}>
        <Rig mode={camera} t={t} />
        <RomanDioramaStage setId={setId} grade={grade} cine={miko} miko={miko} />
        <AtmosphereFX warmTorch={isNight} count={miko ? 0 : 12} />
        <PostFX focusDistance={0} worldFocus={4.5} focusRange={miko ? 1.2 : undefined} blurHeight={miko ? 1080 : 360} bokehScale={miko ? 6.5 : 1.5} grade={grade} />
      </ThreeCanvas>
      {miko && (<>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: Math.round(height * 0.065), background: "#000" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.round(height * 0.065), background: "#000" }} />
      </>)}
    </AbsoluteFill>
  );
};
