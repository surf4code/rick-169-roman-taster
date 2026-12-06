import React, { useMemo } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { Glow, V3 } from "./kit3d";

/**
 * Detailed cartoon car v2 (user: "the windshield was the whole car"):
 *  - real proportions: long low body (4.4 x 1.85 x 0.62), a short greenhouse set back on it (cabin 2.1 long, 0.5 tall),
 *    raked windshield + rear window, thin roof
 *  - GLASS windows: tinted, semi-transparent (people inside still read), framed by dark rubber + pillars, a soft reflection streak
 *  - details: door seams + handles, mirrors, grille slats, headlights with a lens rim, tail-lights, plates, bumpers, wheel arches,
 *    rims with spokes, taxi roof sign + checker stripe, police light bar
 *  - `openWindow`: the front passenger window rolled down (for talking-through-the-window shots)
 * Units metres, faces +z. `spin` wheel rotation, `dip` braking pitch.
 */
const INK = "#16121C";
const Box: React.FC<{ p: V3; s: V3; c: string; rr?: number; r?: V3; e?: boolean; basic?: boolean; o?: number }> = ({ p, s, c, rr = 0, r, e = true, basic, o = 1 }) => {
  const mat = basic ? <meshBasicMaterial color={c} toneMapped={false} transparent={o < 1} opacity={o} /> : <meshLambertMaterial color={c} transparent={o < 1} opacity={o} />;
  return rr ? <RoundedBox position={p} rotation={r} args={s} radius={rr} smoothness={4}>{mat}{e && <Edges color={INK} threshold={18} />}</RoundedBox>
    : <mesh position={p} rotation={r}><boxGeometry args={s} />{mat}{e && <Edges color={INK} threshold={18} />}</mesh>;
};
/** a framed glass pane in the plane of its group (w x h) */
const Glass: React.FC<{ w: number; h: number; tint?: string }> = ({ w, h, tint = "#3E5674" }) => (
  <group>
    <mesh><planeGeometry args={[w + 0.07, h + 0.07]} /><meshBasicMaterial color="#1E1C24" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0, 0.004]}><planeGeometry args={[w, h]} /><meshLambertMaterial color={tint} transparent opacity={0.62} side={THREE.DoubleSide} /></mesh>
    <mesh position={[-w * 0.15, h * 0.05, 0.008]} rotation={[0, 0, -0.6]}><planeGeometry args={[w * 0.09, h * 1.1]} /><meshBasicMaterial color="#D8E4F2" transparent opacity={0.35} side={THREE.DoubleSide} /></mesh>
    <mesh position={[-w * 0.02, h * 0.05, 0.008]} rotation={[0, 0, -0.6]}><planeGeometry args={[w * 0.035, h * 1.1]} /><meshBasicMaterial color="#D8E4F2" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh>
  </group>
);
const Wheel: React.FC<{ p: V3; spin: number; sd: number }> = ({ p, spin, sd }) => (
  <group position={p} rotation={[spin, 0, Math.PI / 2]}>
    <mesh><cylinderGeometry args={[0.35, 0.35, 0.26, 36]} /><meshLambertMaterial color="#26232C" /><Edges color={INK} threshold={25} /></mesh>
    <mesh position={[0, sd * 0.131, 0]}><cylinderGeometry args={[0.21, 0.21, 0.01, 30]} /><meshLambertMaterial color="#BEBBC6" /></mesh>
    {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[0, sd * 0.137, 0]} rotation={[0, (k * Math.PI * 2) / 5, 0]}><boxGeometry args={[0.04, 0.012, 0.34]} /><meshLambertMaterial color="#8A8694" /></mesh>)}
    <mesh position={[0, sd * 0.142, 0]}><cylinderGeometry args={[0.055, 0.055, 0.012, 16]} /><meshLambertMaterial color="#E4E0EA" /></mesh>
  </group>
);

export const CarHD: React.FC<{ p: V3; ry?: number; body: string; roof?: string; kind?: "taxi" | "sedan" | "police" | "limo"; spin?: number; dip?: number; lights?: boolean; t?: number; openWindow?: boolean; children?: React.ReactNode }> =
  ({ p, ry = 0, body, roof, kind = "sedan", spin = 0, dip = 0, lights, t = 0, openWindow, children }) => {
  const L = kind === "limo" ? 7 : 4.4, W = 1.85, bodyTop = 0.93, cabL = kind === "limo" ? 4.6 : 2.1, cabZ = kind === "limo" ? -0.1 : -0.25, cabH = 0.5, roofY = bodyTop + cabH;
  const zF = cabZ + cabL / 2, zR = cabZ - cabL / 2, rake = 0.42;   // windshield foot is forward of the roof by rake
  const trim = "#E6E2EA", dark = "#2A2731";
  const doorZ = useMemo(() => (kind === "limo" ? [-1.5, 0, 1.5] : [-0.55, 0.55]), [kind]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}><planeGeometry args={[W + 0.3, L + 0.3]} /><meshBasicMaterial color="#000" transparent opacity={0.28} /></mesh>
      <group rotation={[dip, 0, 0]}>
        {/* body + arches */}
        <Box p={[0, 0.63, 0]} s={[W, 0.6, L]} c={body} rr={0.24} />
        {[-L / 2 + 0.85, L / 2 - 0.85].map((z) => [-1, 1].map((sd) => <mesh key={z + "-" + sd} position={[sd * (W / 2 + 0.002), 0.42, z]} rotation={[0, Math.PI / 2 * sd, 0]}><circleGeometry args={[0.42, 24, 0, Math.PI]} /><meshBasicMaterial color="#1C1A22" side={THREE.DoubleSide} /></mesh>))}
        {/* bumpers, grille, lights, plates */}
        <Box p={[0, 0.42, L / 2 + 0.03]} s={[W - 0.05, 0.18, 0.14]} c={trim} rr={0.06} />
        <Box p={[0, 0.42, -L / 2 - 0.03]} s={[W - 0.05, 0.18, 0.14]} c={trim} rr={0.06} />
        <Box p={[0, 0.68, L / 2 + 0.005]} s={[0.78, 0.2, 0.04]} c={dark} rr={0.03} />
        {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.61 + k * 0.07, L / 2 + 0.03]}><boxGeometry args={[0.7, 0.014, 0.01]} /><meshBasicMaterial color="#8E8A98" /></mesh>)}
        {[-0.66, 0.66].map((x) => <group key={x} position={[x, 0.74, L / 2 + 0.01]}><mesh><circleGeometry args={[0.13, 24]} /><meshBasicMaterial color="#1E1C24" /></mesh><mesh position={[0, 0, 0.005]}><circleGeometry args={[0.1, 24]} /><meshBasicMaterial color="#FFF4D2" toneMapped={false} /></mesh></group>)}
        {[-0.68, 0.68].map((x) => <Box key={"t" + x} p={[x, 0.74, -L / 2 - 0.005]} s={[0.34, 0.14, 0.04]} c="#C8384A" rr={0.03} basic />)}
        <Box p={[0, 0.42, L / 2 + 0.115]} s={[0.44, 0.12, 0.02]} c="#F2EFE6" />
        <Box p={[0, 0.42, -L / 2 - 0.115]} s={[0.44, 0.12, 0.02]} c="#F2EFE6" />
        {lights && [-0.66, 0.66].map((x) => <Glow key={"g" + x} p={[x, 0.74, L / 2 + 0.5]} s={1.7} c="#FFF2C8" o={0.5} />)}
        {/* greenhouse: roof, pillars, raked windshield + rear glass, framed side glass */}
        <Box p={[0, roofY, cabZ]} s={[W - 0.24, 0.07, cabL - 0.15]} c={roof ?? body} rr={0.03} />
        {[-1, 1].map((sd) => <group key={"pl" + sd}>
          <Box p={[sd * (W / 2 - 0.13), bodyTop + cabH / 2, zF + rake / 2]} s={[0.07, 0.07, Math.hypot(cabH, rake) + 0.02]} r={[Math.atan2(cabH, rake) - Math.PI / 2, 0, 0]} c={roof ?? body} e={false} />
          <Box p={[sd * (W / 2 - 0.13), bodyTop + cabH / 2, zR - 0.18]} s={[0.07, 0.07, Math.hypot(cabH, 0.36) + 0.02]} r={[-(Math.atan2(cabH, 0.36) - Math.PI / 2), 0, 0]} c={roof ?? body} e={false} />
          {(kind === "limo" ? [-1.4, 0, 1.4] : [0]).map((z, i) => <Box key={i} p={[sd * (W / 2 - 0.13), bodyTop + cabH / 2, cabZ + z]} s={[0.07, cabH, 0.08]} c={roof ?? body} e={false} />)}
        </group>)}
        <group position={[0, bodyTop + cabH / 2, zF + rake / 2]} rotation={[-(Math.PI / 2 - Math.atan2(cabH, rake)), 0, 0]}><Glass w={W - 0.36} h={Math.hypot(cabH, rake) - 0.06} /></group>
        <group position={[0, bodyTop + cabH / 2, zR - 0.18]} rotation={[Math.PI / 2 - Math.atan2(cabH, 0.36), Math.PI, 0]}><Glass w={W - 0.36} h={Math.hypot(cabH, 0.36) - 0.06} /></group>
        {[-1, 1].map((sd) => (kind === "limo" ? [[-0.75, 1.4], [0.75, 1.4], [-2.0, 0.6]] : [[-0.5, 0.9], [0.5, 0.95]]).map(([z, len], i) => {
          const open = openWindow && sd > 0 && i === (kind === "limo" ? 1 : 1);
          return <group key={sd + "-" + i} position={[sd * (W / 2 - 0.12), bodyTop + cabH / 2 - 0.01, cabZ + (z as number) * (kind === "limo" ? 1 : 1)]} rotation={[0, sd * Math.PI / 2, 0]}>
            {open ? <mesh><planeGeometry args={[(len as number), 0.05]} /><meshBasicMaterial color="#1E1C24" /></mesh> : <Glass w={len as number} h={cabH - 0.08} />}
          </group>; }))}
        {/* doors: seams + handles, mirrors, belt-line chrome */}
        {[-1, 1].map((sd) => <group key={"d" + sd}>
          {doorZ.map((z, i) => <mesh key={i} position={[sd * (W / 2 + 0.003), 0.66, z]}><boxGeometry args={[0.008, 0.5, 0.025]} /><meshBasicMaterial color={INK} /></mesh>)}
          {(kind === "limo" ? [-0.9, 0.6, 2.0] : [-0.25, 0.85]).map((z, i) => <Box key={"h" + i} p={[sd * (W / 2 + 0.01), 0.82, z]} s={[0.03, 0.05, 0.16]} c={trim} />)}
          <Box p={[sd * (W / 2 + 0.06), bodyTop + 0.08, zF + 0.22]} s={[0.14, 0.09, 0.12]} c={roof ?? body} rr={0.03} />
          <mesh position={[sd * (W / 2 + 0.004), bodyTop - 0.02, cabZ]}><boxGeometry args={[0.01, 0.03, cabL + 0.2]} /><meshBasicMaterial color="#D8D6DE" /></mesh>
          {kind === "taxi" && Array.from({ length: 12 }, (_, k) => <mesh key={"ck" + k} position={[sd * (W / 2 + 0.004), 0.5, -1.6 + k * 0.27]}><boxGeometry args={[0.01, 0.06, 0.135]} /><meshBasicMaterial color={k % 2 ? "#1C1838" : "#F4F0E6"} /></mesh>)}
        </group>)}
        {/* interior: seats (low backs) + wheel + dash */}
        <Box p={[0, bodyTop - 0.02, zF - 0.1]} s={[W - 0.3, 0.14, 0.3]} c="#3A3442" e={false} />
        {[-0.42, 0.42].map((x) => <Box key={x} p={[x, bodyTop - 0.05, cabZ + 0.2]} s={[0.6, 0.34, 0.14]} c="#5A4436" rr={0.05} e={false} />)}
        <mesh position={[-0.42, bodyTop + 0.12, zF - 0.32]} rotation={[-1.0, 0, 0]}><torusGeometry args={[0.16, 0.024, 8, 28]} /><meshLambertMaterial color="#1E1A24" /></mesh>
        {kind === "taxi" && <group position={[0, roofY + 0.15, cabZ]}><Box p={[0, 0, 0]} s={[0.7, 0.22, 0.32]} c="#FFE27A" rr={0.05} basic /><mesh position={[0, 0, 0.165]}><planeGeometry args={[0.52, 0.12]} /><meshBasicMaterial color="#1C1838" /></mesh><mesh position={[0, 0, -0.165]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.52, 0.12]} /><meshBasicMaterial color="#1C1838" /></mesh></group>}
        {kind === "police" && (() => { const on = Math.floor(t * 6) % 2; return <group position={[0, roofY + 0.1, cabZ]}><Box p={[-0.3, 0, 0]} s={[0.5, 0.13, 0.24]} c={on ? "#FF3A5A" : "#5A1A2A"} rr={0.04} basic /><Box p={[0.3, 0, 0]} s={[0.5, 0.13, 0.24]} c={on ? "#2A3A5A" : "#3A7AFF"} rr={0.04} basic /><Glow p={[on ? -0.3 : 0.3, 0.2, 0]} s={2.2} c={on ? "#FF3A5A" : "#3A7AFF"} o={0.75} /></group>; })()}
        {children}
      </group>
      {[[-0.93, -L / 2 + 0.85, -1], [0.93, -L / 2 + 0.85, 1], [-0.93, L / 2 - 0.85, -1], [0.93, L / 2 - 0.85, 1]].map(([x, z, sd], i) => <Wheel key={i} p={[x, 0.35, z]} spin={spin} sd={sd} />)}
    </group>
  );
};
