import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/**
 * Smooth 3D Miko-style characters for three.js (no SVG, no cel bands):
 *  - Lambert materials + soft key/fill lights => smooth gradient shading (reads 2D-ish, no visible steps)
 *  - inverted-hull ink outline (back faces of a slightly bigger shell) => clean constant line, no stroke artefacts
 *  - face features are smooth 3D shapes sitting on the head surface, they move with head yaw/tilt
 *  - 30 fps feel: callers pass t snapped to 1/30 s; mouths change every 0.1 s while talking; blinks 1-3-1 frames
 * Units: metres. Feet at y=0. Kid ~1.35 m tall with a big head (Miko proportions).
 */
export type V3 = [number, number, number];
export const INK = "#1C1838";
const Mat: React.FC<{ c: string }> = ({ c }) => <meshLambertMaterial color={c} />;
const InkM: React.FC<{ c?: string }> = ({ c = INK }) => <meshBasicMaterial color={c} side={THREE.BackSide} />;

/** shape + ink shell */
const O: React.FC<{ g: React.ReactNode; c: string; p?: V3; r?: V3; s?: V3 | number; ink?: number; inkC?: string }> = ({ g, c, p, r, s, ink = 0.03, inkC }) => (
  <group position={p} rotation={r} scale={s as any}>
    <mesh>{g}<Mat c={c} /></mesh>
    <mesh scale={1 + ink}>{g}<InkM c={inkC} /></mesh>
  </group>
);
/** capsule between two points, with ink */
const Seg: React.FC<{ a: V3; b: V3; r: number; c: string; ink?: number }> = ({ a, b, r, c, ink = 0.012 }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = Math.max(0.001, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const m = A.clone().add(B).multiplyScalar(0.5);
  return (
    <group position={m.toArray() as V3} quaternion={q}>
      <mesh><capsuleGeometry args={[r, len, 8, 20]} /><Mat c={c} /></mesh>
      <mesh><capsuleGeometry args={[r + ink, len, 8, 20]} /><InkM /></mesh>
    </group>
  );
};
/** point + rotation sitting on a sphere of radius R facing +z (face space: x right, y up) */
const onHead = (R: number, x: number, y: number, lift = 0.003): V3 => [x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift];
const faceRot = (R: number, x: number, y: number): V3 => [-Math.asin(y / R), Math.asin(x / R), 0];

export type Mouth = "flat" | "o" | "smile" | "grin" | "laugh" | "frown" | "grit" | "yawn";
export type Expr = { eyes?: "open" | "closed" | "happy" | "squeeze"; lid?: number; brow?: number; mouth?: Mouth; gaze?: [number, number]; blush?: boolean };
export type Arm = "down" | "up" | "wave" | "flex" | "poke" | "chin" | "hips" | "fists" | "hold";
export type Spec = {
  skin: string; hair: "fringe" | "beanie" | "bob" | "pigtails" | "dad" | "bun" | "slick" | "none"; hairC: string; hairC2?: string;
  top: string; top2: string; pants: string; shoes: string; size?: number; headK?: number; glasses?: boolean; freckles?: boolean;
  hat?: "cap" | "police"; hatC?: string; moustache?: string; stubble?: boolean; shades?: boolean; chain?: boolean; apron?: string; tag?: boolean; dots?: string; lapel?: string; belly?: number;
};
export const SPECS: Record<string, Spec> = {
  you: { skin: "#ECEAF2", hair: "fringe", hairC: "#2B2A3A", hairC2: "#4A4A66", top: "#2F7F7A", top2: "#EFE3C8", pants: "#3A3F5E", shoes: "#E8E4F0" },
  pyjama: { skin: "#ECEAF2", hair: "fringe", hairC: "#2B2A3A", hairC2: "#4A4A66", top: "#7E8FC8", top2: "#F2EEF8", pants: "#7E8FC8", shoes: "#E8E4F0" },
  friend: { skin: "#ECEAF2", hair: "beanie", hairC: "#E07A3A", hairC2: "#C4652E", top: "#5B7A4C", top2: "#2E3A2A", pants: "#3A3A50", shoes: "#2B2A3A", freckles: true },
  teacher: { skin: "#E8E4EC", hair: "bob", hairC: "#B9B6C6", hairC2: "#9C88C8", top: "#7A4E6E", top2: "#EFE6D6", pants: "#3E3A52", shoes: "#3A2E3A", glasses: true, size: 1.2, headK: 0.92 },
  dad: { skin: "#E4E1EA", hair: "dad", hairC: "#4A3A30", top: "#8F8E9E", top2: "#6E6D7E", pants: "#3A4058", shoes: "#3A2E2A", glasses: true, size: 1.28, headK: 1.0 },
  dex: { skin: "#E6E1EA", hair: "none", hairC: "#8A8A96", top: "#3FB8C8", top2: "#F4E6D0", pants: "#C8B89A", shoes: "#6A4A3A", size: 1.22, headK: 1.02, hat: "cap", hatC: "#E85A4A", stubble: true, dots: "#F2C84B", belly: 1.18 },
  mia: { skin: "#ECE8F0", hair: "bun", hairC: "#3A2A3A", hairC2: "#5A4458", top: "#F4F0F6", top2: "#5FB88A", pants: "#3A3F5E", shoes: "#F4F0F6", size: 1.05, headK: 0.95, apron: "#4FA87A", tag: true },
  ray: { skin: "#E4E1EA", hair: "none", hairC: "#4A3A30", top: "#3A4A7A", top2: "#2A3458", pants: "#2A3050", shoes: "#1C1838", size: 1.24, headK: 1.0, hat: "police", hatC: "#2A3458", moustache: "#4A3A30", belly: 1.08 },
  tony: { skin: "#E8E2EA", hair: "slick", hairC: "#2A2030", top: "#F28AB8", top2: "#FFF0F6", pants: "#F28AB8", shoes: "#F4F0F6", size: 1.3, headK: 1.05, shades: true, chain: true, lapel: "#E06A9A", belly: 1.25 },
  npc1: { skin: "#ECEAF2", hair: "fringe", hairC: "#7A4A2A", hairC2: "#9A6A4A", top: "#F2C84B", top2: "#E85A4A", pants: "#5FB8E8", shoes: "#F4F0F6" },
  npc2: { skin: "#ECEAF2", hair: "bob", hairC: "#E8C87A", hairC2: "#F4DCA0", top: "#F28AC8", top2: "#FFFFFF", pants: "#5E7FA0", shoes: "#F4F0F6" },
  npc3: { skin: "#E6E2EA", hair: "none", hairC: "#3A2A2A", top: "#7AD88A", top2: "#F4F0F6", pants: "#3A3F5E", shoes: "#2B2A3A", hat: "cap", hatC: "#5FB8E8" },
  nurse: { skin: "#ECEAF2", hair: "bun", hairC: "#5A3A2A", hairC2: "#7A5440", top: "#7FC8D8", top2: "#F4F0F6", pants: "#7FC8D8", shoes: "#F4F0F6" },
  sister: { skin: "#EEEAF0", hair: "pigtails", hairC: "#5A3A2A", hairC2: "#F2C84B", top: "#B48FCB", top2: "#F4F0F4", pants: "#F4C6D0", shoes: "#F2A6C8", size: 0.8, headK: 0.95 },
};

/** mouth shape every 0.1 s while talking (Miko cycle) */
export const talkAt = (t: number, s: number, e: number): Mouth | null => {
  if (t < s || t > e) return null;
  return (["o", "flat", "grin", "o", "flat", "smile", "o"] as Mouth[])[Math.floor((t - s) / 0.1) % 7];
};
/** blink 1-3-1 frames (30 fps) at the given times */
export const blinkAt = (t: number, at: number[]) => {
  for (const a of at) { const f = Math.floor((t - a) * 30); if (f >= 0 && f < 5) return f === 0 || f === 4 ? 0.5 : 1; }
  return 0;
};

const Face: React.FC<{ R: number; e: Expr; blink: number; ink: string; skin: string; freckles?: boolean }> = ({ R, e, blink, ink, freckles }) => {
  const eyes = blink >= 1 ? "closed" : e.eyes ?? "open", lid = Math.max(e.lid ?? 0, blink * 0.6), brow = e.brow ?? 0, [gx, gy] = e.gaze ?? [0, 0];
  const EX = 0.33 * R, EY = 0.0, ew = 0.1 * R, eh = 0.17 * R;
  const mouth = e.mouth ?? "flat", MY = -0.4 * R;
  return (
    <group>
      {[-1, 1].map((sd) => {
        const x = sd * EX, P = onHead(R, x + gx * R * 0.3, EY + gy * R * 0.3), Rt = faceRot(R, x, EY);
        if (eyes === "closed" || eyes === "happy" || eyes === "squeeze") {
          const up = eyes === "happy";
          return <mesh key={sd} position={onHead(R, x, EY)} rotation={[Rt[0], Rt[1], up ? 0 : Math.PI]}><torusGeometry args={[ew * 0.95, R * 0.022, 8, 24, Math.PI * (eyes === "squeeze" ? 0.6 : 0.8)]} /><meshBasicMaterial color={ink} /></mesh>;
        }
        return (
          <group key={sd} position={P} rotation={Rt}>
            <mesh scale={[ew, eh * (1 - lid * 0.55), 0.01]} position={[0, -eh * lid * 0.45, 0]}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial color={ink} /></mesh>
            {lid > 0.05 && <mesh position={[0, eh * (1 - lid * 1.1), 0.006]} rotation={[0, 0, sd * 0.08]}><boxGeometry args={[ew * 2.6, R * 0.03, 0.004]} /><meshBasicMaterial color={ink} /></mesh>}
            <mesh position={[ew * 0.35, eh * 0.4, 0.012]} scale={[ew * 0.28, ew * 0.28, 0.004]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
          </group>
        );
      })}
      {/* brows: short thick rounded bars, angle = emotion */}
      {[-1, 1].map((sd) => {
        const x = sd * EX, y = 0.31 * R + brow * 0.05 * R, Rt = faceRot(R, x, y);
        return <mesh key={"b" + sd} position={onHead(R, x, y)} rotation={[Rt[0], Rt[1], Math.PI / 2 - sd * brow * 0.35]}><capsuleGeometry args={[R * 0.028, R * 0.17, 6, 12]} /><meshBasicMaterial color={ink} /></mesh>;
      })}
      {/* mouth */}
      {(() => {
        const P = onHead(R, 0, MY), Rt = faceRot(R, 0, MY);
        if (mouth === "flat") return <mesh position={P} rotation={[Rt[0], Rt[1], Math.PI / 2]}><capsuleGeometry args={[R * 0.022, R * 0.13, 6, 12]} /><meshBasicMaterial color={ink} /></mesh>;
        if (mouth === "smile" || mouth === "frown") return <mesh position={P} rotation={[Rt[0], Rt[1], mouth === "smile" ? Math.PI : 0]}><torusGeometry args={[R * 0.12, R * 0.022, 8, 24, Math.PI * 0.75]} /><meshBasicMaterial color={ink} /></mesh>;
        const open = mouth === "o" ? [0.07, 0.09] : mouth === "yawn" ? [0.1, 0.17] : mouth === "grit" ? [0.17, 0.06] : [0.15, 0.1];
        return (
          <group position={P} rotation={Rt}>
            <mesh scale={[R * open[0], R * open[1] * (mouth === "grin" || mouth === "laugh" ? 0.9 : 1), 0.01]} position={[0, mouth === "grin" || mouth === "laugh" ? -R * 0.03 : 0, 0]}><sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, mouth === "grin" || mouth === "laugh" ? Math.PI / 2 : 0, mouth === "grin" || mouth === "laugh" ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color="#5A1E2E" side={THREE.DoubleSide} /></mesh>
            {(mouth === "laugh" || mouth === "o" || mouth === "yawn") && <mesh position={[0, -R * open[1] * 0.45, 0.004]} scale={[R * open[0] * 0.55, R * open[1] * 0.35, 0.004]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#E0707E" /></mesh>}
            {mouth === "grit" && <mesh position={[0, 0, 0.005]}><boxGeometry args={[R * 0.3, R * 0.05, 0.003]} /><meshBasicMaterial color="#F4F2F8" /></mesh>}
          </group>
        );
      })()}
      {(e.blush || freckles) && [-1, 1].map((sd) => <mesh key={"c" + sd} position={onHead(R, sd * 0.55 * R, -0.22 * R, 0.002)} rotation={faceRot(R, sd * 0.55 * R, -0.22 * R)} scale={[R * 0.12, R * 0.06, 0.003]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color={freckles ? "#D8A8A8" : "#F2A6B8"} transparent opacity={0.8} /></mesh>)}
    </group>
  );
};

const Hair: React.FC<{ s: Spec; R: number }> = ({ s, R }) => {
  switch (s.hair) {
    case "fringe": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.03, 48, 24, 0, Math.PI * 2, 0, 0.95]} />} c={s.hairC} r={[-0.35, 0, -0.12]} ink={0.02} />
        <O g={<sphereGeometry args={[R * 0.32, 24, 16]} />} c={s.hairC} p={[R * 0.25, R * 0.62, R * 0.62]} s={[1.6, 0.45, 0.6]} r={[0, 0, -0.35]} ink={0.05} />
        {[-0.2, 0.1, 0.38].map((x, i) => <O key={i} g={<coneGeometry args={[R * 0.12, R * 0.34, 16]} />} c={s.hairC} p={[x * R, R * 1.0, -0.05 * R]} r={[0, 0, -0.45]} ink={0.06} />)}
        <mesh position={[R * 0.1, R * 0.85, R * 0.35]} rotation={[-0.5, 0, -0.2]}><torusGeometry args={[R * 0.4, R * 0.03, 6, 20, 1.2]} /><meshBasicMaterial color={s.hairC2} /></mesh>
      </group>);
    case "beanie": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.06, 48, 24, 0, Math.PI * 2, 0, 1.2]} />} c={s.hairC} r={[-0.12, 0, 0]} ink={0.02} />
        <O g={<torusGeometry args={[R * 0.98, R * 0.13, 12, 48]} />} c={s.hairC2!} p={[0, R * 0.36, -R * 0.05]} r={[Math.PI / 2 - 0.12, 0, 0]} ink={0.02} />
        <O g={<sphereGeometry args={[R * 0.2, 20, 14]} />} c={s.hairC} p={[0, R * 1.12, -R * 0.1]} ink={0.06} />
        {[-0.75, 0.75].map((x) => <O key={x} g={<sphereGeometry args={[R * 0.17, 16, 12]} />} c="#3A2A26" p={[x * R, R * 0.2, R * 0.2]} ink={0.06} />)}
      </group>);
    case "bob": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.05, 48, 24, 0, Math.PI * 2, 0, 1.35]} />} c={s.hairC} r={[-0.3, 0, 0]} ink={0.02} />
        {[-1, 1].map((sd) => <O key={sd} g={<sphereGeometry args={[R * 0.42, 24, 16]} />} c={s.hairC} p={[sd * R * 0.82, -R * 0.15, -R * 0.15]} s={[0.7, 1.3, 1]} ink={0.04} />)}
        <mesh position={[R * 0.35, R * 0.85, R * 0.5]} rotation={[-0.6, 0, -0.4]}><torusGeometry args={[R * 0.3, R * 0.05, 6, 18, 1.4]} /><meshBasicMaterial color={s.hairC2} /></mesh>
        <Seg a={[R * 0.75, R * 0.4, R * 0.35]} b={[R * 1.05, R * 0.9, R * 0.2]} r={R * 0.03} c="#F2C84B" ink={0.006} />
      </group>);
    case "pigtails": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.04, 48, 24, 0, Math.PI * 2, 0, 1.0]} />} c={s.hairC} r={[-0.3, 0, 0.1]} ink={0.02} />
        {[-1, 1].map((sd) => <group key={sd}><O g={<sphereGeometry args={[R * 0.36, 24, 16]} />} c={s.hairC} p={[sd * R * 0.95, R * 0.75, -R * 0.1]} ink={0.05} /><O g={<sphereGeometry args={[R * 0.12, 16, 12]} />} c={s.hairC2!} p={[sd * R * 0.72, R * 0.58, R * 0.1]} ink={0.08} /></group>)}
      </group>);
    case "none": return null;
    case "bun": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.03, 48, 24, 0, Math.PI * 2, 0, 1.1]} />} c={s.hairC} r={[-0.25, 0, 0]} ink={0.02} />
        <O g={<sphereGeometry args={[R * 0.34, 24, 16]} />} c={s.hairC} p={[0, R * 1.08, -R * 0.25]} ink={0.05} />
        <mesh position={[R * 0.2, R * 0.75, R * 0.55]} rotation={[-0.7, 0, -0.3]}><torusGeometry args={[R * 0.32, R * 0.035, 6, 18, 1.2]} /><meshBasicMaterial color={s.hairC2} /></mesh>
      </group>);
    case "slick": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.03, 48, 24, 0, Math.PI * 2, 0, 1.05]} />} c={s.hairC} r={[-0.15, 0, 0]} ink={0.02} />
        {[-0.3, 0, 0.3].map((x, i) => <mesh key={i} position={[x * R, R * 0.98, R * 0.1]} rotation={[-0.2, 0, 0]}><torusGeometry args={[R * 0.5, R * 0.012, 4, 16, 1.4]} /><meshBasicMaterial color="#4A3A5A" /></mesh>)}
      </group>);
    case "dad": return (
      <group>
        <O g={<sphereGeometry args={[R * 1.03, 48, 24, Math.PI * 0.9, Math.PI * 1.2, 0.75, 1.25]} />} c={s.hairC} ink={0.02} />
        {[-0.12, 0, 0.12].map((x, i) => <mesh key={i} position={[x * R, R * 0.95, R * 0.25]} rotation={[-0.6, 0, 0.2]}><torusGeometry args={[R * 0.25, R * 0.012, 4, 12, 1.0]} /><meshBasicMaterial color={s.hairC} /></mesh>)}
      </group>);
  }
};

/** arm wrist targets relative to the shoulder, per pose (x outward, y up, z forward), animated by wave/poke phases */
const armTarget = (a: Arm, sd: number, t: number): V3 => {
  switch (a) {
    case "up": return [0.12 * sd, 0.42, 0.05];
    case "wave": return [0.2 * sd, 0.38 + 0.03 * Math.sin(t * 14), 0.08 + 0.06 * Math.sin(t * 14)];
    case "flex": return [0.26 * sd, 0.2, 0.02];
    case "poke": return [-0.02 * sd, 0.5, 0.18];
    case "chin": return [-0.12 * sd, 0.3, 0.2];
    case "hips": return [0.2 * sd, -0.2, -0.02];
    case "fists": return [0.1 * sd, 0.2 + 0.08 * Math.sign(Math.sin(t * 24)), 0.15];
    case "hold": return [-0.08 * sd, -0.05, 0.22];
    default: return [0.08 * sd, -0.36, 0.02];
  }
};

export const Toon: React.FC<{
  who: keyof typeof SPECS | Spec; t: number; p: V3; ry?: number; e: Expr; blink?: number;
  armL?: Arm; armR?: Arm; yaw?: number; tilt?: number; nod?: number; lying?: boolean; sitting?: boolean; prone?: boolean; bob?: number; headless?: boolean;
}> = ({ who, t, p, ry = 0, e, blink = 0, armL = "down", armR = "down", yaw = 0, tilt = 0, nod = 0, lying, sitting, prone, bob = 0 }) => {
  const s = typeof who === "string" ? SPECS[who] : who, k = s.size ?? 1, R = 0.3 * (s.headK ?? 1);
  const breath = Math.sin(t * 2.4) * 0.006;
  const shoulderY = 0.66, headY = 0.98 + R * 0.75 + breath + bob;
  const rot: V3 = lying ? [-Math.PI / 2, 0, 0] : prone ? [Math.PI / 2, 0, 0] : [0, ry, 0];
  return (
    <group position={p} rotation={rot} scale={k}>
      {!lying && !prone && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}><circleGeometry args={[0.3, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.22} /></mesh>}
      {/* legs */}
      {[-1, 1].map((sd) => sitting
        ? <group key={sd}><Seg a={[0.09 * sd, 0.36, 0]} b={[0.1 * sd, 0.34, 0.3]} r={0.06} c={s.pants} /><Seg a={[0.1 * sd, 0.34, 0.3]} b={[0.1 * sd, 0.05, 0.33]} r={0.055} c={s.pants} /></group>
        : <Seg key={sd} a={[0.09 * sd, 0.38, 0]} b={[0.1 * sd, 0.08, 0]} r={0.06} c={s.pants} />)}
      {[-1, 1].map((sd) => <O key={"sh" + sd} g={<sphereGeometry args={[0.08, 20, 14]} />} c={s.shoes} p={[0.1 * sd, 0.05, sitting ? 0.38 : 0.04]} s={[1, 0.6, 1.5]} ink={0.06} />)}
      {/* torso: jacket with a lighter stripe/collar band */}
      <O g={<capsuleGeometry args={[0.19, 0.24, 10, 28]} />} c={s.top} p={[0, 0.58, 0]} s={[1.05, 1, 0.72]} ink={0.035} />
      <mesh position={[0, 0.58, 0.14]} scale={[1, 1, 0.3]}><boxGeometry args={[0.012, 0.36, 0.02]} /><meshBasicMaterial color={INK} /></mesh>
      <O g={<torusGeometry args={[0.1, 0.035, 12, 28]} />} c={s.top2} p={[0, 0.86, 0]} r={[Math.PI / 2, 0, 0]} ink={0.05} />
      {s.belly && <O g={<sphereGeometry args={[0.2, 24, 16]} />} c={s.top} p={[0, 0.5, 0.06]} s={[1.05 * s.belly, 1, 0.95 * s.belly]} ink={0.03} />}
      {s.dots && Array.from({ length: 14 }, (_, i) => <mesh key={"d" + i} position={[Math.cos(i * 2.4) * 0.12, 0.42 + (i % 7) * 0.06, 0.16 + (s.belly ? 0.06 : 0)]}><circleGeometry args={[0.022, 10]} /><meshBasicMaterial color={s.dots} /></mesh>)}
      {s.apron && <O g={<boxGeometry args={[0.3, 0.42, 0.02]} />} c={s.apron} p={[0, 0.55, 0.15]} ink={0.04} />}
      {s.tag && <mesh position={[0.08, 0.7, 0.17]}><boxGeometry args={[0.09, 0.04, 0.01]} /><meshBasicMaterial color="#F4F0F6" /></mesh>}
      {s.lapel && [-1, 1].map((sd) => <mesh key={"lp" + sd} position={[sd * 0.07, 0.72, 0.15]} rotation={[0, 0, sd * 0.4]}><boxGeometry args={[0.06, 0.26, 0.02]} /><meshLambertMaterial color={s.lapel} /></mesh>)}
      {s.chain && <mesh position={[0, 0.74, 0.13]} rotation={[0.3, 0, 0]}><torusGeometry args={[0.1, 0.012, 6, 24, Math.PI]} /><meshBasicMaterial color="#F2C84B" /></mesh>}
      {s.hat === "police" && <mesh position={[-0.1, 0.72, 0.15]}><circleGeometry args={[0.035, 6]} /><meshBasicMaterial color="#F2C84B" /></mesh>}
      {/* arms (sleeves + mitten hands), simple 2-bone towards the pose target */}
      {[{ sd: -1, a: armL }, { sd: 1, a: armR }].map(({ sd, a }) => {
        const S: V3 = [0.2 * sd, shoulderY + 0.12, 0], T = armTarget(a, sd, t), W: V3 = [S[0] + T[0], S[1] + T[1], S[2] + T[2]];
        const E: V3 = [(S[0] + W[0]) / 2 + 0.06 * sd, (S[1] + W[1]) / 2 - 0.06, (S[2] + W[2]) / 2 - 0.03];
        return (
          <group key={sd}>
            <Seg a={S} b={E} r={0.058} c={s.top} /><Seg a={E} b={W} r={0.054} c={s.top} />
            <mesh position={[(S[0] + E[0]) / 2, (S[1] + E[1]) / 2, 0.058]} rotation={[0, 0, Math.atan2(E[0] - S[0], S[1] - E[1])]}><capsuleGeometry args={[0.01, 0.12, 4, 8]} /><meshLambertMaterial color={s.top2} /></mesh>
            <O g={<sphereGeometry args={[0.07, 20, 16]} />} c={s.skin} p={W} s={[1, 1.1, 0.85]} ink={0.06} />
          </group>
        );
      })}
      {/* neck + head */}
      <Seg a={[0, 0.84, 0]} b={[0, 0.96, 0]} r={0.045} c={s.skin} ink={0.01} />
      <group position={[0, headY, 0]} rotation={[nod, yaw, tilt]}>
        <O g={<sphereGeometry args={[R, 64, 48]} />} c={s.skin} s={[1, 0.97, 0.96]} ink={0.028} />
        <Hair s={s} R={R} />
        <Face R={R * 0.97} e={e} blink={blink} ink={INK} skin={s.skin} freckles={s.freckles} />
        {s.hat === "cap" && <group rotation={[-0.15, 0, 0]}><O g={<sphereGeometry args={[R * 1.05, 48, 24, 0, Math.PI * 2, 0, 1.15]} />} c={s.hatC!} ink={0.02} /><O g={<cylinderGeometry args={[R * 0.75, R * 0.75, R * 0.06, 32, 1, false, -Math.PI / 2, Math.PI]} />} c={s.hatC!} p={[0, R * 0.42, R * 0.55]} r={[0.2, 0, 0]} ink={0.04} /></group>}
        {s.hat === "police" && <group><O g={<cylinderGeometry args={[R * 1.0, R * 0.9, R * 0.45, 40]} />} c={s.hatC!} p={[0, R * 0.95, 0]} r={[-0.12, 0, 0]} ink={0.03} /><O g={<cylinderGeometry args={[R * 0.6, R * 0.6, R * 0.05, 32, 1, false, -Math.PI / 2, Math.PI]} />} c="#1C1838" p={[0, R * 0.72, R * 0.62]} r={[0.25, 0, 0]} ink={0.04} /><mesh position={[0, R * 1.0, R * 0.98]}><circleGeometry args={[R * 0.12, 6]} /><meshBasicMaterial color="#F2C84B" /></mesh></group>}
        {s.moustache && <mesh position={onHead(R, 0, -0.24 * R, 0.01)} rotation={[faceRot(R, 0, -0.24 * R)[0], 0, 0]} scale={[R * 0.32, R * 0.09, R * 0.06]}><sphereGeometry args={[1, 20, 12]} /><meshLambertMaterial color={s.moustache} /></mesh>}
        {s.stubble && Array.from({ length: 22 }, (_, i) => { const a = -2.4 + (i / 21) * 1.8, x = Math.cos(a) * 0.55 * R, y = Math.sin(a) * 0.62 * R - 0.05 * R; return <mesh key={"st" + i} position={onHead(R, x, y, 0.004)} scale={[R * 0.022, R * 0.022, 0.003]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#A8A0A8" /></mesh>; })}
        {s.shades && <group>{[-1, 1].map((sd) => <mesh key={"sh" + sd} position={onHead(R, sd * 0.33 * R, 0.02 * R, 0.02)} rotation={faceRot(R, sd * 0.33 * R, 0.02 * R)} scale={[R * 0.24, R * 0.16, 0.01]}><sphereGeometry args={[1, 20, 12]} /><meshBasicMaterial color="#1C1838" /></mesh>)}<mesh position={onHead(R, 0, 0.08 * R, 0.02)}><boxGeometry args={[R * 0.25, R * 0.04, 0.01]} /><meshBasicMaterial color="#1C1838" /></mesh></group>}
        {s.glasses && [-1, 1].map((sd) => <mesh key={"g" + sd} position={onHead(R, sd * 0.33 * R, s.hair === "dad" ? 0.55 * R : 0.02 * R, 0.02)} rotation={faceRot(R, sd * 0.33 * R, s.hair === "dad" ? 0.55 * R : 0.02 * R)}><torusGeometry args={[0.15 * R, 0.02 * R, 8, 28]} /><meshBasicMaterial color="#3A3040" /></mesh>)}
      </group>
    </group>
  );
};

/** soft additive glow sprite (canvas radial gradient) */
const glowTex = (() => { let tx: THREE.CanvasTexture | null = null; return () => { if (tx) return tx; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); tx = new THREE.CanvasTexture(c); return tx; }; })();
export const Glow: React.FC<{ p: V3; s: number; c: string; o?: number }> = ({ p, s, c, o = 0.8 }) => (
  <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={glowTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
);
const textTex = (txt: string, color: string, w = 512, h = 160, size = 110) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.font = `bold ${size}px Poppins, 'Arial Black', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = "#F7F5FF"; g.fillText(txt, w / 2, h / 2 + 6);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
};
export const batteryColor = (v: number) => (v >= 70 ? "#6CF0B0" : v >= 40 ? "#C8E86A" : v >= 15 ? "#F2C14A" : v >= 5 ? "#F29A4A" : "#F0525A");

/** 3D battery that faces the camera: rounded shell, inner fill bar, % label, glow; pop = scale punch */
export const Battery: React.FC<{ p: V3; v: number; w?: number; pop?: number; on?: boolean; wob?: number }> = ({ p, v, w = 0.42, pop = 1, on = true, wob = 0 }) => {
  const { camera } = useThree();
  const col = batteryColor(v), label = useMemo(() => textTex(`${Math.round(v)}%`, col), [Math.round(v), col]);
  if (!on) return null;
  const h = w * 0.46, fill = Math.max(0.03, Math.min(1, v / 100));
  return (
    <group position={p} quaternion={camera.quaternion} scale={pop}>
      <group rotation={[0, 0, wob]}>
        <Glow p={[0, 0, -0.02]} s={w * 2.6} c={col} o={0.55} />
        <RoundedBox args={[w, h, 0.06]} radius={h * 0.28} smoothness={6}><meshBasicMaterial color={INK} /></RoundedBox>
        <RoundedBox args={[w * 0.9, h * 0.78, 0.065]} radius={h * 0.2} smoothness={6}><meshBasicMaterial color="#2A2440" /></RoundedBox>
        <mesh position={[-w * 0.45 + (w * 0.86 * fill) / 2 + w * 0.02, 0, 0.036]}><boxGeometry args={[w * 0.86 * fill, h * 0.64, 0.01]} /><meshBasicMaterial color={col} toneMapped={false} /></mesh>
        <RoundedBox args={[w * 0.08, h * 0.38, 0.05]} radius={0.01} position={[w * 0.54, 0, 0]}><meshBasicMaterial color={INK} /></RoundedBox>
        <mesh position={[0, h * 1.05, 0]}><planeGeometry args={[w * 1.1, w * 0.34]} /><meshBasicMaterial map={label} transparent toneMapped={false} depthWrite={false} /></mesh>
      </group>
    </group>
  );
};
/** title card in front of the camera (3D plane locked to the camera) */
export const CamTitle: React.FC<{ lines: string[]; d?: number; y?: number; o?: number }> = ({ lines, d = 1.6, y = -0.18, o = 1 }) => {
  const { camera } = useThree();
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = 1400; c.height = 360; const g = c.getContext("2d")!; g.font = "bold 92px Poppins, 'Arial Black', sans-serif"; g.textAlign = "center"; g.shadowColor = "#FF8FA0"; g.shadowBlur = 26; g.fillStyle = "#F4F1FF"; lines.forEach((l, i) => g.fillText(l, 700, 140 + i * 120)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, [lines.join("|")]);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const pos = camera.position.clone().addScaledVector(dir, d).addScaledVector(up, y);
  return <mesh position={pos} quaternion={camera.quaternion}><planeGeometry args={[1.1, 0.28]} /><meshBasicMaterial map={tex} transparent opacity={o} toneMapped={false} depthWrite={false} /></mesh>;
};
/** soft lights for characters in the sharp layer: smooth gradient shading, warm or cool key */
export const CharLights: React.FC<{ tone?: "warm" | "cool"; from?: V3 }> = ({ tone: k = "warm", from = [-2, 3, 3] }) => (
  <>
    <ambientLight intensity={2.1} color="#FFFFFF" />
    <directionalLight intensity={1.15} color={k === "warm" ? "#FFE2C4" : "#D8E2FF"} position={from} />
    <directionalLight intensity={0.35} color={k === "warm" ? "#B7A8F0" : "#F3C9A8"} position={[-from[0], 1, -from[2]]} />
  </>
);
