import React from "react";
import * as THREE from "three";

export const INK = "#18101E";
type V3 = [number, number, number];

const HULL_CACHE: Record<string, THREE.MeshBasicMaterial> = {};
/** View-space inverted-hull ink material. Uses pure surface normals on curved geometry and radial-blended normals on boxes. */
export function viewHullMat(w: number, color = INK, smoothRadial = false): THREE.MeshBasicMaterial {
  const key = `${color}:${w.toFixed(4)}:${smoothRadial ? 1 : 0}`;
  if (HULL_CACHE[key]) return HULL_CACHE[key];
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    const normExpr = smoothRadial
      ? `vec3 radDir = length(transformed) > 0.0001 ? normalize(transformed) : normal;
         vec3 geomNormal = normalize(mix(normal, radDir, 0.45));`
      : `vec3 geomNormal = normal;`;
    sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
      ${normExpr}
      vec3 vNorm = normalize( normalMatrix * geomNormal );
      float dScale = clamp(-mvPosition.z * 0.22, 0.75, 1.5);
      mvPosition.xyz += vNorm * (${w.toFixed(4)} * dScale);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => "propink_" + key;
  HULL_CACHE[key] = m;
  return m;
}

export interface PartProps {
  geo: React.ReactNode;
  color: string;
  position?: V3;
  rotation?: V3;
  scale?: V3 | number;
  outline?: number; // inverted-hull ink outline thickness (0 = none)
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  shadow?: boolean;
}

/** One solid piece with a hand-inked look: soft-lit body + view-space inverted-hull dark outline. */
export const Part: React.FC<PartProps> = ({
  geo, color, position, rotation, scale, outline = 0.02, roughness = 0.72, metalness = 0,
  emissive, emissiveIntensity = 0, shadow = true,
}) => {
  const isBox = React.isValidElement(geo) && geo.type === "boxGeometry";
  const hullW = outline > 0 ? Math.min(0.026, Math.max(0.010, outline * 0.65)) : 0;
  return (
    <group position={position} rotation={rotation} scale={scale as any}>
      <mesh castShadow={shadow} receiveShadow>
        {geo}
        <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} emissive={emissive || "#000000"} emissiveIntensity={emissiveIntensity} />
      </mesh>
      {hullW > 0 && (
        <mesh material={viewHullMat(hullW, INK, isBox)} userData={{ __hull: true }} renderOrder={-1}>
          {geo}
        </mesh>
      )}
    </group>
  );
};

export const Box = (a: [number, number, number]) => <boxGeometry args={a} />;
export const Cyl = (rt: number, rb: number, h: number, seg = 20) => <cylinderGeometry args={[rt, rb, h, seg]} />;
export const Sph = (r: number, ws = 20, hs = 14) => <sphereGeometry args={[r, ws, hs]} />;
export const lathe = (pts: [number, number][], seg = 24) => (
  <latheGeometry args={[pts.map(([x, y]) => new THREE.Vector2(x, y)), seg]} />
);
