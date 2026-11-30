import React from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { Rig, SetCam } from "./sets";

/**
 * Ancient Rome at night, for the Miko-style fly-through opening (31 AD: temples, insulae, aqueduct, the Palatine
 * palace with a dome on the hill; no Colosseum yet). Flat albedo + unity light, lit windows and torches as emissive.
 * Street runs along -Z: road x in [-2.6, 2.6], buildings on both sides, the hill + palace at z ~ -88.
 */
type V3 = [number, number, number];
const EDGE = "#1c1028";
const B: React.FC<{ p: V3; s: V3; c: string; e?: boolean; rot?: V3 }> = ({ p, s, c, e = true, rot }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><meshLambertMaterial color={c} />{e && <Edges color={EDGE} threshold={20} />}</mesh>
);
const Lit: React.FC<{ p: V3; s: [number, number]; c?: string; rotY?: number }> = ({ p, s, c = "#E8B060", rotY = 0 }) => (
  <mesh position={p} rotation={[0, rotY, 0]}><planeGeometry args={s} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Roman insula (apartment block): plaster box, small windows (some lit), shallow terracotta roof, ground-floor shop arches. */
const Insula: React.FC<{ x: number; z: number; w: number; d: number; h: number; side: 1 | -1; seed: number }> = ({ x, z, w, d, h, side, seed }) => {
  const col = ["#a07a70", "#8e6e78", "#a8846e", "#86687c"][seed % 4];
  const floors = Math.max(2, Math.round(h / 1.6));
  const faceX = x - side * (w / 2) - side * 0.01;
  return (
    <group>
      <B p={[x, h / 2, z]} s={[w, h, d]} c={col} />
      <mesh position={[x, h + 0.35, z]} rotation={[0, 0, 0]}><boxGeometry args={[w + 0.4, 0.3, d + 0.4]} /><meshLambertMaterial color="#9a4a34" /></mesh>
      {Array.from({ length: floors - 1 }, (_, f) => Array.from({ length: Math.max(1, Math.round(d / 1.6)) }, (_, k) => {
        const zz = z - d / 2 + (d / Math.max(1, Math.round(d / 1.6))) * (k + 0.5), yy = 1.9 + f * 1.6;
        const lit = rnd(seed * 31 + f * 7 + k) < 0.38;
        return <Lit key={`${f}-${k}`} p={[faceX, yy, zz]} s={[0.55, 0.7]} c={lit ? "#E8B060" : "#2e2448"} rotY={side > 0 ? -Math.PI / 2 : Math.PI / 2} />;
      }))}
      {/* shop arches on the ground floor */}
      {Array.from({ length: Math.max(1, Math.round(d / 2.2)) }, (_, k) => {
        const zz = z - d / 2 + (d / Math.max(1, Math.round(d / 2.2))) * (k + 0.5);
        return <Lit key={"s" + k} p={[faceX, 0.75, zz]} s={[1.1, 1.4]} c={rnd(seed + k * 3) < 0.5 ? "#C88850" : "#1e1830"} rotY={side > 0 ? -Math.PI / 2 : Math.PI / 2} />;
      })}
    </group>
  );
};

/** Temple: podium, front steps, a row of columns, triangular pediment. Facing +Z (toward the camera path) or the street. */
const Temple: React.FC<{ p: V3; rotY?: number; s?: number; col?: string }> = ({ p, rotY = 0, s = 1, col = "#cfc0b4" }) => {
  const pediment = React.useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-2.4, 0); sh.lineTo(2.4, 0); sh.lineTo(0, 1.1); sh.lineTo(-2.4, 0);
    return new THREE.ExtrudeGeometry(sh, { depth: 4.6, bevelEnabled: false });
  }, []);
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <B p={[0, 0.5, 0]} s={[5, 1, 5.4]} c="#a8968c" />
      <B p={[0, 0.25, 2.9]} s={[3, 0.5, 0.6]} c="#b8a69c" />
      {[-1.9, -0.95, 0, 0.95, 1.9].map((x) => (
        <mesh key={x} position={[x, 2.4, 2.2]}><cylinderGeometry args={[0.22, 0.25, 2.8, 16]} /><meshLambertMaterial color={col} /><Edges color={EDGE} threshold={30} /></mesh>
      ))}
      <B p={[0, 2.4, -0.4]} s={[4.2, 2.8, 4.0]} c="#b8a094" />
      <B p={[0, 3.95, 0]} s={[5, 0.3, 5]} c={col} />
      <mesh geometry={pediment} position={[0, 4.1, -2.3]}><meshLambertMaterial color="#c8b8ac" /><Edges color={EDGE} threshold={20} /></mesh>
      <mesh position={[0, 2.2, 1.6]}><planeGeometry args={[1.0, 1.8]} /><meshBasicMaterial color="#E8A050" toneMapped={false} /></mesh>
    </group>
  );
};

const Torch: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.05, 0.06, 1.8, 8]} /><meshLambertMaterial color="#2a1e1a" /></mesh>
    <mesh position={[0, 1.9, 0]}><sphereGeometry args={[0.14, 10, 8]} /><meshBasicMaterial color="#FFB860" toneMapped={false} /></mesh>
  </group>
);
const Cypress: React.FC<{ p: V3; h?: number }> = ({ p, h = 3 }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]} scale={[0.45, h / 2, 0.45]}><sphereGeometry args={[1, 12, 10]} /><meshLambertMaterial color="#2f4434" /></mesh>
);

export const RomeCitySet: React.FC<{ cam: SetCam }> = ({ cam }) => {
  const blocks = React.useMemo(() => {
    const out: { x: number; z: number; w: number; d: number; h: number; side: 1 | -1; seed: number }[] = [];
    let i = 0;
    for (const side of [-1, 1] as const) {
      let z = 6;
      while (z > -66) {
        const d = 4 + rnd(i) * 4, h = 4.5 + rnd(i + 9) * 4.5, w = 5 + rnd(i + 5) * 2;
        if (!(side === 1 && z < -24 && z > -32) && !(side === -1 && z < -44 && z > -52)) out.push({ x: side * (3.2 + w / 2), z: z - d / 2, w, d, h, side, seed: i });
        z -= d + 0.4; i++;
      }
    }
    return out;
  }, []);
  return (
    <>
      <Rig cam={cam} />
      <ambientLight intensity={Math.PI * 0.62} color="#c8c0ff" />
      <color attach="background" args={["#171042"]} />
      <fog attach="fog" args={["#2a2050", 40, 140]} />
      {/* sky: moon + glow */}
      <mesh position={[-30, 55, -140]}><circleGeometry args={[6, 32]} /><meshBasicMaterial color="#5a4e8a" toneMapped={false} /></mesh>
      <mesh position={[-30, 55, -139.9]}><circleGeometry args={[3.6, 32]} /><meshBasicMaterial color="#e8e2f6" toneMapped={false} /></mesh>
      {/* ground + paved road with curbs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]}><planeGeometry args={[200, 220]} /><meshLambertMaterial color="#3e3054" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -30]}><planeGeometry args={[5.2, 80]} /><meshLambertMaterial color="#5a4a62" /></mesh>
      {Array.from({ length: 40 }, (_, k) => <B key={"pv" + k} p={[0, 0.015, 8 - k * 2]} s={[5.2, 0.01, 0.05]} c="#3a2c46" e={false} />)}
      {[-2.75, 2.75].map((x) => <B key={"cb" + x} p={[x, 0.08, -30]} s={[0.3, 0.16, 80]} c="#7a6a80" e={false} />)}
      {blocks.map((b, k) => <Insula key={k} {...b} />)}
      {/* temples in the gaps along the street, facing it */}
      <Temple p={[7.5, 0, -28]} rotY={-Math.PI / 2} s={1.1} />
      <Temple p={[-7.5, 0, -48]} rotY={Math.PI / 2} s={1.1} />
      {/* torches + cypresses along the street */}
      {Array.from({ length: 12 }, (_, k) => <Torch key={"t" + k} p={[k % 2 ? 2.4 : -2.4, 0, 4 - k * 5.5]} />)}
      {Array.from({ length: 8 }, (_, k) => <Cypress key={"c" + k} p={[k % 2 ? -2.2 : 2.2, 0, -1 - k * 8]} h={2.6 + (k % 3) * 0.5} />)}
      {/* forum end: a big temple straight ahead, then the Palatine hill with the palace + dome */}
      <Temple p={[0, 0, -70]} s={1.6} />
      <mesh position={[0, -4, -96]} scale={[40, 12, 18]}><sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#3a3a5a" /></mesh>
      <group position={[0, 7.5, -92]}>
        <B p={[0, 2.5, 0]} s={[22, 5, 8]} c="#b89a8c" />
        {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[-11 + k * 2, 2.5, 4.2]}><cylinderGeometry args={[0.3, 0.33, 5, 14]} /><meshLambertMaterial color="#d8c8bc" /><Edges color={EDGE} threshold={30} /></mesh>)}
        <B p={[0, 5.3, 0.3]} s={[23, 0.6, 9]} c="#c8b0a0" />
        <mesh position={[0, 6.2, -1]}><sphereGeometry args={[4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#c8a894" /><Edges color={EDGE} threshold={40} /></mesh>
        <mesh position={[0, 10.6, -1]}><cylinderGeometry args={[0.6, 0.8, 0.8, 16]} /><meshLambertMaterial color="#d8c0b0" /></mesh>
        {/* the lit window we fly into */}
        {Array.from({ length: 5 }, (_, k) => <Lit key={"pw" + k} p={[-8 + k * 4, 2.4, 4.02]} s={[1.3, 2.0]} c={k === 2 ? "#FFC878" : rnd(k + 40) < 0.5 ? "#E8A050" : "#2e2448"} />)}
      </group>
      {/* aqueduct arches crossing the distance on the right */}
      <group position={[45, 0, -70]} rotation={[0, -0.5, 0]}>
        {Array.from({ length: 14 }, (_, k) => (
          <group key={k} position={[0, 0, k * 5 - 35]}>
            <B p={[0, 6, 0]} s={[1.2, 12, 1.2]} c="#8a7470" e={false} />
            <B p={[0, 12.5, 2.5]} s={[1.6, 1.2, 5]} c="#9a8078" e={false} />
          </group>
        ))}
      </group>
    </>
  );
};
