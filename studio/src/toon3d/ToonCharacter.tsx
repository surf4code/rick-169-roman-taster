import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Miko-style 3D toon character: real 3D volumes (round shoulders, capsule arms with a true elbow,
 * mitten hands) rendered flat with a 3-step cel ramp + inverted-hull ink outline, so it reads 2D on screen.
 * Units: metres, feet at y=0, ~2.3 tall, head ~43% of the height (Miko proportions).
 */

export const INK3 = "#1C1630";
type V3 = [number, number, number];

let _ramp: THREE.DataTexture | null = null;
const ramp = () => {
  if (_ramp) return _ramp;
  const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); // 3 tones: shadow / mid / lit
  _ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  _ramp.minFilter = _ramp.magFilter = THREE.NearestFilter;
  _ramp.needsUpdate = true;
  return _ramp;
};

const Toon: React.FC<{ color: string }> = ({ color }) => <meshToonMaterial color={color} gradientMap={ramp()} />;
const Ink: React.FC = () => <meshBasicMaterial color={INK3} side={THREE.BackSide} />;

/** a shape + its inverted hull (scaled shell drawn back-faces only = clean outline) */
const Outlined: React.FC<{ geo: React.ReactNode; color: string; ink?: number; position?: V3; rotation?: V3; scale?: V3 | number }> = ({ geo, color, ink = 0.035, position, rotation, scale }) => (
  <group position={position} rotation={rotation} scale={scale as any}>
    <mesh>{geo}<Toon color={color} /></mesh>
    <mesh scale={1 + ink}>{geo}<Ink /></mesh>
  </group>
);

/** capsule from a to b (used for arms / legs) with outline; constant-width ink by growing the radius */
const Seg: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; color: string; ink?: number }> = ({ a, b, r, color, ink = 0.022 }) => {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  return (
    <group position={mid.toArray() as V3} quaternion={q}>
      <mesh><capsuleGeometry args={[r, len, 6, 16]} /><Toon color={color} /></mesh>
      <mesh><capsuleGeometry args={[r + ink, len, 6, 16]} /><Ink /></mesh>
    </group>
  );
};

/** 2-bone IK: shoulder S, wrist target T, lengths l1/l2, elbow bends toward pole P. Never fully straight. */
const ik = (S: THREE.Vector3, T: THREE.Vector3, l1: number, l2: number, P: THREE.Vector3) => {
  const dir = new THREE.Vector3().subVectors(T, S);
  let d = dir.length();
  const dMax = (l1 + l2) * 0.93, dMin = Math.abs(l1 - l2) + 0.02;
  d = Math.min(dMax, Math.max(dMin, d));
  dir.normalize();
  const W = S.clone().addScaledVector(dir, d);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = P.clone().sub(dir.clone().multiplyScalar(P.dot(dir))).normalize();
  const E = S.clone().addScaledVector(dir, a).addScaledVector(side, h);
  return { E, W };
};

/** face drawn as thin dark/pink shapes sitting on the head surface (moves with the head in 3D) */
const onHead = (R: number, x: number, y: number, lift = 0.004): V3 => {
  const z = Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift;
  return [x, y, z];
};
const faceRot = (R: number, x: number, y: number): V3 => [-Math.asin(y / R), Math.asin(x / R), 0];

export type Pose = {
  R: V3; L: V3;            // wrist targets relative to the chest centre (x right of character, y up, z toward camera)
  poleR?: V3; poleL?: V3;  // elbow direction
  headYaw?: number; headTilt?: number; headNod?: number; lean?: number;
  brow?: number;           // -1 sad .. 0 .. 1 raised
  smile?: number;          // -1 frown .. 1 smile
  blink?: boolean; hideR?: boolean; hideL?: boolean;
};

export type Look = { skin?: string; shirt: string; sleeve?: string; pants: string; shoes?: string; hair: string; belt?: string; sash?: string; blush?: boolean };

export const ToonCharacter: React.FC<{ pose: Pose; look: Look; t: number; position?: V3; scale?: number; rotY?: number }> = ({ pose, look, t, position = [0, 0, 0], scale = 1, rotY = 0 }) => {
  const skin = look.skin ?? "#F4EFF6";
  const breath = Math.sin(t * 2.2) * 0.008;
  const HEAD_R = 0.5;
  const hipY = 0.58, chestY = 1.02, shoulderY = 1.2, headY = 1.83 + breath;

  const arms = useMemo(() => {
    const S_R = new THREE.Vector3(0.27, shoulderY, 0), S_L = new THREE.Vector3(-0.27, shoulderY, 0);
    const chest = new THREE.Vector3(0, chestY, 0);
    const tR = chest.clone().add(new THREE.Vector3(...pose.R)), tL = chest.clone().add(new THREE.Vector3(...pose.L));
    const r = ik(S_R, tR, 0.34, 0.31, new THREE.Vector3(...(pose.poleR ?? [0.6, -0.3, -0.7])));
    const l = ik(S_L, tL, 0.34, 0.31, new THREE.Vector3(...(pose.poleL ?? [-0.6, -0.3, -0.7])));
    return { S_R, S_L, r, l };
  }, [pose.R[0], pose.R[1], pose.R[2], pose.L[0], pose.L[1], pose.L[2], pose.poleR?.join(), pose.poleL?.join()]);

  const brow = pose.brow ?? 0, smile = pose.smile ?? 0.3;
  const eyeH = pose.blink ? 0.012 : 0.075;
  const sleeve = look.sleeve ?? look.shirt;

  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.28} /></mesh>

      <group rotation={[pose.lean ?? 0, 0, 0]}>
        {/* legs + shoes */}
        <Seg a={new THREE.Vector3(0.12, hipY, 0)} b={new THREE.Vector3(0.13, 0.09, 0)} r={0.065} color={look.pants} />
        <Seg a={new THREE.Vector3(-0.12, hipY, 0)} b={new THREE.Vector3(-0.13, 0.09, 0)} r={0.065} color={look.pants} />
        <Outlined geo={<sphereGeometry args={[0.1, 20, 14]} />} color={look.shoes ?? "#2B2238"} position={[0.14, 0.06, 0.05]} scale={[1, 0.6, 1.5]} ink={0.06} />
        <Outlined geo={<sphereGeometry args={[0.1, 20, 14]} />} color={look.shoes ?? "#2B2238"} position={[-0.14, 0.06, 0.05]} scale={[1, 0.6, 1.5]} ink={0.06} />

        {/* torso: a soft rounded block (hoodie / tunic) with round shoulders */}
        <Outlined geo={<capsuleGeometry args={[0.27, 0.42, 8, 24]} />} color={look.shirt} position={[0, 0.9, 0]} scale={[1.05, 1, 0.68]} ink={0.04} />
        {look.belt && <Outlined geo={<cylinderGeometry args={[0.288, 0.288, 0.07, 32]} />} color={look.belt} position={[0, 0.66, 0]} scale={[1.05, 1, 0.7]} ink={0.05} />}
        {look.sash && <mesh position={[0.02, 0.95, 0.19]} rotation={[0.1, 0, -0.75]}><boxGeometry args={[0.07, 0.62, 0.02]} /><Toon color={look.sash} /></mesh>}
        {/* neck */}
        <Seg a={new THREE.Vector3(0, 1.3, 0)} b={new THREE.Vector3(0, 1.42, 0)} r={0.045} color={skin} ink={0.015} />

        {/* back arm first, front arm last (both are real 3D, so the shoulder overlap is a true volume, no seam) */}
        {[{ s: arms.S_L, k: arms.l, hide: pose.hideL }, { s: arms.S_R, k: arms.r, hide: pose.hideR }].map((A, i) => (
          <group key={i}>
            <Seg a={A.s} b={A.k.E} r={0.078} color={sleeve} />
            <Seg a={A.k.E} b={A.k.W} r={0.072} color={sleeve} />
            {!A.hide && <Outlined geo={<sphereGeometry args={[0.095, 20, 16]} />} color={skin} position={A.k.W.toArray() as V3} scale={[1, 1.1, 0.85]} ink={0.06} />}
          </group>
        ))}

        {/* head */}
        <group position={[0, headY, 0]} rotation={[pose.headNod ?? 0, pose.headYaw ?? 0, pose.headTilt ?? 0]}>
          <Outlined geo={<sphereGeometry args={[HEAD_R, 48, 32]} />} color={skin} scale={[1, 0.97, 0.96]} ink={0.028} />
          {/* hair cap: top of a slightly bigger sphere, swept fringe */}
          <Outlined geo={<sphereGeometry args={[HEAD_R * 1.04, 48, 24, 0, Math.PI * 2, 0, 1.05]} />} color={look.hair} rotation={[-0.32, 0, 0.08]} ink={0.03} />
          <Outlined geo={<sphereGeometry args={[0.16, 20, 14]} />} color={look.hair} position={[0.18, 0.33, 0.3]} scale={[1.5, 0.55, 0.7]} rotation={[0, 0, -0.4]} ink={0.06} />
          {/* eyes */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={onHead(HEAD_R * 0.97, sd * 0.15, 0.02)} rotation={faceRot(HEAD_R, sd * 0.15, 0.02)} scale={[0.052, eyeH, 0.01]}>
              <sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color={INK3} />
            </mesh>
          ))}
          {/* brows: short tapered arcs, tilt with emotion */}
          {[-1, 1].map((sd) => (
            <mesh key={"b" + sd} position={onHead(HEAD_R * 0.97, sd * 0.16, 0.15 + brow * 0.025)} rotation={[...faceRot(HEAD_R, sd * 0.16, 0.15)].map((v, i) => (i === 2 ? sd * (brow < 0 ? 0.35 : -0.12) * Math.abs(brow + 0.3) : v)) as V3}>
              <torusGeometry args={[0.09, 0.016, 6, 16, 1.4]} /><meshBasicMaterial color={INK3} />
            </mesh>
          ))}
          {/* mouth */}
          <mesh position={onHead(HEAD_R * 0.97, 0.02, -0.17)} rotation={[faceRot(HEAD_R, 0.02, -0.17)[0], faceRot(HEAD_R, 0.02, -0.17)[1], smile >= 0 ? Math.PI : 0]} scale={[1, Math.max(0.25, Math.abs(smile)), 1]}>
            <torusGeometry args={[0.07, 0.013, 6, 16, Math.PI * 0.8]} /><meshBasicMaterial color={INK3} />
          </mesh>
          {look.blush && [-1, 1].map((sd) => (
            <mesh key={"c" + sd} position={onHead(HEAD_R * 0.97, sd * 0.27, -0.1, 0.002)} rotation={faceRot(HEAD_R, sd * 0.27, -0.1)} scale={[0.07, 0.04, 0.005]}>
              <sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#F2A0B8" transparent opacity={0.75} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/** key-framed pose track with smooth blends (no snapping) */
export const poseAt = (track: [number, Pose][], t: number, blend = 0.35): Pose => {
  let i = 0; track.forEach(([ts], k) => { if (t >= ts) i = k; });
  const cur = track[i][1];
  if (i === 0) return cur;
  const w0 = (t - track[i][0]) / blend;
  if (w0 >= 1) return cur;
  const w = w0 * w0 * (3 - 2 * w0), p = track[i - 1][1];
  const L = (a: number | undefined, b: number | undefined) => (a ?? 0) + ((b ?? 0) - (a ?? 0)) * w;
  const L3 = (a: V3 | undefined, b: V3 | undefined, d: V3): V3 => [0, 1, 2].map((k) => L((a ?? d)[k], (b ?? d)[k])) as V3;
  return {
    ...cur,
    R: L3(p.R, cur.R, [0, 0, 0]), L: L3(p.L, cur.L, [0, 0, 0]),
    poleR: L3(p.poleR, cur.poleR, [0.6, -0.3, -0.7]), poleL: L3(p.poleL, cur.poleL, [-0.6, -0.3, -0.7]),
    headYaw: L(p.headYaw, cur.headYaw), headTilt: L(p.headTilt, cur.headTilt), headNod: L(p.headNod, cur.headNod), lean: L(p.lean, cur.lean),
    brow: L(p.brow, cur.brow), smile: L(p.smile, cur.smile),
    hideR: w < 0.5 ? p.hideR : cur.hideR, hideL: w < 0.5 ? p.hideL : cur.hideL,
  };
};
