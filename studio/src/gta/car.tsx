import React from "react";
import { Edges, RoundedBox } from "@react-three/drei";
import { Glow, V3 } from "./kit3d";

/** Detailed cartoon car (taxi / sedan / police / limo): rounded body, open side windows (people inside are visible),
 *  door seams + handles, mirrors, grille, plates, bumpers, rims with hubcaps and spokes, interior seats + wheel,
 *  bold ink edges. `spin` = wheel rotation (rad), `dip` = nose pitch for braking. Children are placed inside (driver). */
const INK = "#16121C";
const P: React.FC<{ p: V3; s: V3; c: string; rr?: number; r?: V3; e?: boolean; basic?: boolean }> = ({ p, s, c, rr = 0, r, e = true, basic }) =>
  rr ? <RoundedBox position={p} rotation={r} args={s} radius={rr} smoothness={4}>{basic ? <meshBasicMaterial color={c} /> : <meshLambertMaterial color={c} />}{e && <Edges color={INK} threshold={18} lineWidth={2} />}</RoundedBox>
     : <mesh position={p} rotation={r}><boxGeometry args={s} />{basic ? <meshBasicMaterial color={c} /> : <meshLambertMaterial color={c} />}{e && <Edges color={INK} threshold={18} lineWidth={2} />}</mesh>;
const Wheel: React.FC<{ p: V3; spin: number; sd: number }> = ({ p, spin, sd }) => (
  <group position={p} rotation={[spin, 0, Math.PI / 2]}>
    <mesh><cylinderGeometry args={[0.36, 0.36, 0.26, 32]} /><meshLambertMaterial color="#232029" /><Edges color={INK} threshold={20} lineWidth={2} /></mesh>
    <mesh position={[0, sd * 0.131, 0]}><cylinderGeometry args={[0.22, 0.22, 0.01, 28]} /><meshLambertMaterial color="#C9C6D2" /></mesh>
    {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[0, sd * 0.137, 0]} rotation={[0, (k * Math.PI * 2) / 5, 0]}><boxGeometry args={[0.035, 0.012, 0.36]} /><meshLambertMaterial color="#8E8A98" /></mesh>)}
    <mesh position={[0, sd * 0.142, 0]}><cylinderGeometry args={[0.06, 0.06, 0.012, 16]} /><meshLambertMaterial color="#E8E4F0" /></mesh>
  </group>
);
export const CarHD: React.FC<{ p: V3; ry?: number; body: string; roof?: string; kind?: "taxi" | "sedan" | "police" | "limo"; spin?: number; dip?: number; lights?: boolean; t?: number; children?: React.ReactNode }> =
  ({ p, ry = 0, body, roof, kind = "sedan", spin = 0, dip = 0, lights, t = 0, children }) => {
  const L = kind === "limo" ? 7 : 4.3, cabL = kind === "limo" ? 4.4 : 2.3, glass = "#2B3452", trim = "#E8E4EE";
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[2.3, L + 0.4]} /><meshBasicMaterial color="#000" transparent opacity={0.25} /></mesh>
      <group position={[0, 0, 0]} rotation={[dip, 0, 0]}>
        {/* lower body + bumpers */}
        <P p={[0, 0.62, 0]} s={[1.9, 0.62, L]} c={body} rr={0.26} />
        <P p={[0, 0.42, L / 2 + 0.04]} s={[1.86, 0.2, 0.16]} c={trim} rr={0.07} />
        <P p={[0, 0.42, -L / 2 - 0.04]} s={[1.86, 0.2, 0.16]} c={trim} rr={0.07} />
        {/* grille + plates + lights */}
        <P p={[0, 0.66, L / 2 + 0.005]} s={[0.8, 0.2, 0.04]} c="#2A2632" rr={0.03} />
        {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.6 + k * 0.06, L / 2 + 0.03]}><boxGeometry args={[0.72, 0.012, 0.01]} /><meshBasicMaterial color="#8E8A98" /></mesh>)}
        <P p={[0, 0.42, L / 2 + 0.13]} s={[0.46, 0.13, 0.02]} c="#F4F0E6" />
        <P p={[0, 0.42, -L / 2 - 0.13]} s={[0.46, 0.13, 0.02]} c="#F4F0E6" />
        {[-0.68, 0.68].map((x) => <P key={x} p={[x, 0.72, L / 2 + 0.01]} s={[0.36, 0.17, 0.05]} c="#FFF6D8" rr={0.05} basic />)}
        {[-0.7, 0.7].map((x) => <P key={"t" + x} p={[x, 0.72, -L / 2 - 0.01]} s={[0.32, 0.15, 0.05]} c="#E0445A" rr={0.04} basic />)}
        {lights && [-0.68, 0.68].map((x) => <Glow key={"g" + x} p={[x, 0.72, L / 2 + 0.5]} s={1.8} c="#FFF2C8" o={0.55} />)}
        {/* cabin: pillars + roof, OPEN side windows so the driver shows */}
        <P p={[0, 1.55, kind === "limo" ? 0.1 : -0.25]} s={[1.66, 0.09, cabL]} c={roof ?? body} rr={0.04} />
        {[-1, 1].map((sd) => [cabL / 2 - 0.05, 0, -cabL / 2 + 0.05].map((z, i) => <P key={sd + "-" + i} p={[sd * 0.8, 1.23, (kind === "limo" ? 0.1 : -0.25) + z]} s={[0.07, 0.62, 0.09]} c={roof ?? body} />))}
        <P p={[0, 1.24, (kind === "limo" ? 0.1 : -0.25) + cabL / 2 + 0.1]} s={[1.56, 0.58, 0.04]} r={[-0.45, 0, 0]} c={glass} />
        <mesh position={[0.35, 1.3, (kind === "limo" ? 0.1 : -0.25) + cabL / 2 + 0.14]} rotation={[-0.45, 0, 0.6]}><planeGeometry args={[0.08, 0.5]} /><meshBasicMaterial color="#8FA0D8" transparent opacity={0.6} /></mesh>
        <P p={[0, 1.24, (kind === "limo" ? 0.1 : -0.25) - cabL / 2 - 0.08]} s={[1.56, 0.56, 0.04]} r={[0.4, 0, 0]} c={glass} />
        {/* doors: seams + handles, side mirrors, side stripe */}
        {[-1, 1].map((sd) => <group key={"d" + sd}>
          {(kind === "limo" ? [-1.4, 0, 1.4] : [-0.6, 0.55]).map((z, i) => <mesh key={i} position={[sd * 0.955, 0.66, z]}><boxGeometry args={[0.01, 0.5, 0.02]} /><meshBasicMaterial color={INK} /></mesh>)}
          {(kind === "limo" ? [-0.9, 0.6] : [-0.25, 0.85]).map((z, i) => <P key={"h" + i} p={[sd * 0.965, 0.82, z]} s={[0.03, 0.05, 0.18]} c={trim} />)}
          <P p={[sd * 1.03, 1.08, 0.95]} s={[0.16, 0.1, 0.12]} c={body} rr={0.03} />
          <mesh position={[sd * 0.958, 0.55, 0]}><boxGeometry args={[0.01, 0.05, L * 0.9]} /><meshBasicMaterial color={kind === "taxi" ? "#1C1838" : kind === "police" ? "#F4F2F8" : "#E8E4EE"} /></mesh>
          {kind === "taxi" && Array.from({ length: 10 }, (_, k) => <mesh key={"ck" + k} position={[sd * 0.959, 0.5, -1.2 + k * 0.26]}><boxGeometry args={[0.012, 0.05, 0.12]} /><meshBasicMaterial color={k % 2 ? "#1C1838" : "#F4F0E6"} /></mesh>)}
        </group>)}
        {/* interior: seats + steering wheel + dash */}
        <P p={[0, 0.98, 0.95]} s={[1.6, 0.16, 0.5]} c="#3A3442" e={false} />
        {[-0.42, 0.42].map((x) => <P key={x} p={[x, 1.05, 0.1]} s={[0.62, 0.62, 0.18]} c="#5E4434" rr={0.06} />)}
        <P p={[0, 0.98, -0.85]} s={[1.6, 0.5, 0.2]} c="#5E4434" rr={0.06} />
        <mesh position={[-0.42, 1.18, 0.62]} rotation={[-1.0, 0, 0]}><torusGeometry args={[0.17, 0.025, 8, 28]} /><meshLambertMaterial color="#1E1A24" /></mesh>
        {kind === "taxi" && <><P p={[0, 1.7, -0.25]} s={[0.66, 0.2, 0.32]} c="#FFE27A" rr={0.05} basic /><mesh position={[0, 1.7, -0.08]}><planeGeometry args={[0.5, 0.12]} /><meshBasicMaterial color="#1C1838" /></mesh></>}
        {kind === "police" && <><P p={[-0.3, 1.66, -0.25]} s={[0.5, 0.14, 0.24]} c={Math.floor(t * 6) % 2 ? "#FF3A5A" : "#5A1A2A"} rr={0.04} basic /><P p={[0.3, 1.66, -0.25]} s={[0.5, 0.14, 0.24]} c={Math.floor(t * 6) % 2 ? "#2A3A5A" : "#3A7AFF"} rr={0.04} basic />
          <Glow p={[Math.floor(t * 6) % 2 ? -0.3 : 0.3, 1.85, -0.25]} s={2.4} c={Math.floor(t * 6) % 2 ? "#FF3A5A" : "#3A7AFF"} o={0.8} /></>}
        {children}
      </group>
      {[[-0.92, -L / 2 + 0.85, -1], [0.92, -L / 2 + 0.85, 1], [-0.92, L / 2 - 0.85, -1], [0.92, L / 2 - 0.85, 1]].map(([x, z, sd], i) => <Wheel key={i} p={[x, 0.36, z]} spin={spin} sd={sd} />)}
    </group>
  );
};
