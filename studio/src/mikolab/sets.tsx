import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import { Facade, Tree } from "./T01";

/**
 * Roman 3D sets built the way the Miko recreations taught me:
 *  - unity light (ambient = PI) so the rendered colour equals the albedo I pick from Miko's palette,
 *  - light pools, shafts and glows are PAINTED on top in the 2D overlay (baked look),
 *  - thin dark edges on furniture, soft blur applied by the shot.
 * World units: floor y = 0, back wall at z = 0, camera somewhere around z = 6..9.
 */
export type SetCam = { pos: [number, number, number]; look: [number, number, number]; fov?: number };
export const Rig: React.FC<{ cam: SetCam }> = ({ cam }) => {
  const { camera } = useThree();
  camera.position.set(...cam.pos);
  camera.lookAt(...cam.look);
  const pc = camera as THREE.PerspectiveCamera;
  const f = cam.fov ?? 32;
  if (pc.fov !== f) { pc.fov = f; pc.updateProjectionMatrix(); }
  return null;
};

const B: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; e?: string | false; rot?: [number, number, number] }> = ({ p, s, c, e = "#2a1620", rot }) => (
  <mesh position={p} rotation={rot}><boxGeometry args={s} /><meshLambertMaterial color={c} />{e && <Edges color={e} threshold={20} />}</mesh>
);
const Cyl: React.FC<{ p: [number, number, number]; r: number; h: number; c: string; r2?: number; e?: string | false }> = ({ p, r, h, c, r2, e = "#2a1620" }) => (
  <mesh position={p}><cylinderGeometry args={[r2 ?? r, r, h, 28]} /><meshLambertMaterial color={c} />{e && <Edges color={e} threshold={30} />}</mesh>
);
const Glow: React.FC<{ p: [number, number, number]; s: [number, number]; c: string; rot?: [number, number, number] }> = ({ p, s, c, rot }) => (
  <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);

/** Painted light glued to a surface (canvas texture, additive): wall pools, moonlight patches.
 *  kind "cone" = lamp throw on a wall (bright bottom, soft arch top); "patch" = soft rectangle (window light on the floor). */
export const LightDecal: React.FC<{ p: [number, number, number]; size: [number, number]; color: [number, number, number]; strength: number; kind: "cone" | "patch"; rot?: [number, number, number] }> = ({ p, size, color, strength, kind, rot }) => {
  const tex = React.useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
    const g = cv.getContext("2d")!;
    const [r, gg, b] = color;
    if (kind === "cone") {
      const grd = g.createRadialGradient(128, 240, 10, 128, 240, 250);
      grd.addColorStop(0, `rgba(${r},${gg},${b},1)`); grd.addColorStop(0.55, `rgba(${r},${gg},${b},0.45)`); grd.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      g.fillStyle = grd; g.beginPath(); g.moveTo(10, 256); g.bezierCurveTo(20, 80, 236, 80, 246, 256); g.closePath(); g.filter = "blur(6px)"; g.fill();
    } else {
      g.filter = "blur(14px)"; g.fillStyle = `rgba(${r},${gg},${b},1)`; g.fillRect(40, 40, 176, 176);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [color.join(), kind]);   // strength is the material opacity, so an animated light never rebuilds (and blanks) its texture
  return (
    <mesh position={p} rotation={rot}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent opacity={Math.min(1, strength)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
    </mesh>
  );
};

/** Amphora: lathe profile, terracotta */
const Amphora: React.FC<{ p: [number, number, number]; s?: number; c?: string }> = ({ p, s = 1, c = "#9a5a3e" }) => {
  const g = React.useMemo(() => {
    const pts = [[0, 0], [0.06, 0.02], [0.16, 0.12], [0.24, 0.35], [0.26, 0.55], [0.2, 0.78], [0.09, 0.9], [0.08, 1.05], [0.11, 1.1], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  return <mesh position={p} scale={s} geometry={g}><meshLambertMaterial color={c} /><Edges color="#3a1a14" threshold={40} /></mesh>;
};

/** Slave quarters: plaster room, arched window (night blue), oil-lamp table, cot, shelf with jars, curtained door. */
export const QuartersSet: React.FC<{ cam: SetCam; window?: string }> = ({ cam, window = "#3b4878" }) => (
  <>
    <Rig cam={cam} />
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#1a1018"]} />
    {/* walls, wainscot, floor, ceiling beam */}
    <B p={[0, 2.2, -0.05]} s={[14, 4.6, 0.1]} c="#6e5052" e={false} />
    <B p={[0, 0.45, 0.02]} s={[14, 0.9, 0.04]} c="#5a3a3c" e={false} />
    <B p={[0, 0.92, 0.05]} s={[14, 0.06, 0.08]} c="#7a5a50" e={false} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]}><planeGeometry args={[20, 10, 34, 17]} /><meshLambertMaterial color="#4e3236" /></mesh>
    <B p={[0, 4.35, 1.5]} s={[14, 0.25, 0.3]} c="#3a2228" />
    <B p={[-7, 2.2, 3]} s={[0.1, 4.6, 6]} c="#5c4044" e={false} />
    {/* arched window */}
    <group position={[-2.3, 2.3, 0]}>
      <B p={[0, 0, 0.02]} s={[1.5, 1.9, 0.06]} c="#8a7070" />
      <Glow p={[0, -0.05, 0.06]} s={[1.15, 1.55]} c={window} />
      <mesh position={[0, 0.72, 0.07]}><circleGeometry args={[0.575, 32, 0, Math.PI]} /><meshBasicMaterial color={window} toneMapped={false} /></mesh>
      <B p={[0, -0.05, 0.08]} s={[0.06, 1.55, 0.03]} c="#6a5258" />
      <B p={[0, 0.05, 0.08]} s={[1.15, 0.05, 0.03]} c="#6a5258" />
      <B p={[0, -1.02, 0.15]} s={[1.7, 0.1, 0.3]} c="#8a7070" />
    </group>
    {/* shelf with jars */}
    <group position={[2.4, 2.5, 0.25]}>
      <B p={[0, 0, 0]} s={[1.8, 0.07, 0.4]} c="#6a4030" />
      <Cyl p={[-0.6, 0.22, 0]} r={0.14} h={0.36} c="#a86848" />
      <Cyl p={[-0.2, 0.18, 0]} r={0.11} h={0.3} c="#c8b8a0" />
      <Cyl p={[0.25, 0.24, 0]} r={0.16} h={0.42} c="#8a5040" />
      <Cyl p={[0.65, 0.16, 0]} r={0.1} h={0.26} c="#b88a5a" />
    </group>
    {/* oil-lamp table (left) */}
    <group position={[-3.4, 0, 1.2]}>
      <B p={[0, 0.78, 0]} s={[1.1, 0.08, 0.7]} c="#7a4a34" />
      {[-0.45, 0.45].map((x) => <B key={x} p={[x, 0.38, 0]} s={[0.08, 0.76, 0.08]} c="#5e3426" />)}
      <mesh position={[0, 0.86, 0]} scale={[1.6, 0.6, 1]}><sphereGeometry args={[0.1, 16, 10]} /><meshLambertMaterial color="#b07a4a" /></mesh>
      <mesh position={[0.15, 0.97, 0]}><sphereGeometry args={[0.045, 10, 8]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
    </group>
    {/* cot with blanket */}
    <group position={[0.8, 0, 0.9]}>
      <B p={[0, 0.32, 0]} s={[2.6, 0.18, 1.0]} c="#6a4030" />
      <B p={[0.1, 0.48, 0]} s={[2.4, 0.16, 0.95]} c="#c8b39a" />
      <B p={[0.3, 0.6, 0.05]} s={[1.6, 0.14, 0.9]} c="#8a5868" />
      <B p={[-1.0, 0.62, 0]} s={[0.5, 0.16, 0.6]} c="#e0d2c0" />
      {[-1.2, 1.2].map((x) => <B key={x} p={[x, 0.12, 0]} s={[0.1, 0.24, 0.9]} c="#5e3426" />)}
    </group>
    {/* painted light: lamp throw on the wall above the table, moonlight on the floor under the window */}
    <LightDecal p={[-3.4, 1.9, 0.02]} size={[3.2, 2.6]} color={[255, 196, 130]} strength={0.55} kind="cone" />
    <LightDecal p={[-2.0, 0.05, 1.8]} size={[2.2, 2.6]} color={[120, 140, 230]} strength={0.35} kind="patch" rot={[-Math.PI / 2, 0, 0.25]} />
    {/* rug, wall niche with a small lamp, hanging herbs, basket, stool */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.06, 2.3]}><planeGeometry args={[3.2, 1.6, 4, 2]} /><meshLambertMaterial color="#8a4a40" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.07, 2.3]}><planeGeometry args={[2.8, 1.25, 4, 2]} /><meshLambertMaterial color="#b8784a" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.08, 2.3]}><planeGeometry args={[2.5, 0.95, 4, 2]} /><meshLambertMaterial color="#8a4a40" /></mesh>
    <group position={[0.2, 2.6, 0.02]}>
      <B p={[0, 0, 0]} s={[0.7, 0.9, 0.04]} c="#4e3436" e={false} />
      <mesh position={[0, 0.45, 0.01]}><circleGeometry args={[0.35, 24, 0, Math.PI]} /><meshLambertMaterial color="#4e3436" /></mesh>
      <mesh position={[0, -0.3, 0.06]} scale={[1.4, 0.55, 1]}><sphereGeometry args={[0.09, 14, 10]} /><meshLambertMaterial color="#b07a4a" /></mesh>
      <mesh position={[0.1, -0.22, 0.08]}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
    </group>
    <LightDecal p={[0.2, 2.45, 0.03]} size={[1.2, 1.2]} color={[255, 196, 130]} strength={0.4} kind="cone" />
    {[1.55, 1.75, 1.95].map((x, i) => <mesh key={i} position={[x, 3.0 - i * 0.04, 0.12]}><coneGeometry args={[0.08, 0.42, 8]} /><meshLambertMaterial color={i % 2 ? "#6a7a3a" : "#7a8a44"} /></mesh>)}
    <B p={[1.75, 3.25, 0.12]} s={[0.7, 0.04, 0.04]} c="#5e3426" />
    <Cyl p={[-1.6, 0.22, 2.1]} r={0.3} r2={0.36} h={0.44} c="#a8844a" />
    <Cyl p={[2.6, 0.26, 2.0]} r={0.22} h={0.06} c="#6a4030" />
    {[[-0.15, -0.15], [0.15, -0.15], [0, 0.15]].map(([dx, dz], i) => <B key={i} p={[2.6 + dx, 0.12, 2.0 + dz]} s={[0.04, 0.24, 0.04]} c="#5e3426" e={false} />)}
    <Amphora p={[3.6, 0, 0.7]} s={1.1} />
    <Amphora p={[4.1, 0, 0.45]} s={0.8} c="#8a4a34" />
    {/* curtained doorway (right) */}
    <B p={[5.2, 1.6, 0.0]} s={[1.6, 3.2, 0.06]} c="#2a1820" e={false} />
    <B p={[4.8, 1.6, 0.06]} s={[0.8, 3.1, 0.04]} c="#7a2a36" />
    <B p={[5.2, 3.25, 0.08]} s={[1.8, 0.12, 0.12]} c="#5e3426" />
  </>
);

/** Night colonnade: columns receding in true perspective, torches, bright arch at the far end. */
export const CorridorSet: React.FC<{ cam: SetCam }> = ({ cam }) => (
  <>
    <Rig cam={cam} />
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#141024"]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]}><planeGeometry args={[8, 40, 14, 67]} /><meshLambertMaterial color="#3a3456" /></mesh>
    {/* floor tile lines */}
    {Array.from({ length: 22 }, (_, i) => <B key={"t" + i} p={[0, 0.005, 4 - i * 1.6]} s={[6.4, 0.01, 0.03]} c="#2a2644" e={false} />)}
    <B p={[0, 4.6, -12]} s={[8, 0.2, 40]} c="#18142a" e={false} />
    {[-1, 1].map((sd) => (
      <group key={sd}>
        <B p={[sd * 3.4, 2.3, -12]} s={[0.1, 4.6, 40]} c="#2e2a4c" e={false} />
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} position={[sd * 2.4, 0, 3 - i * 3.6]}>
            <Cyl p={[0, 2.0, 0]} r={0.28} h={4.0} c="#6c668e" e="#26203a" />
            <B p={[0, 4.1, 0]} s={[0.8, 0.22, 0.8]} c="#7c76a0" e="#26203a" />
            <B p={[0, 0.1, 0]} s={[0.75, 0.2, 0.75]} c="#5c5680" e="#26203a" />
            {i % 2 === 0 && <mesh position={[-sd * 0.32, 2.6, 0]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ffc070" toneMapped={false} /></mesh>}
          </group>
        ))}
      </group>
    ))}
    {/* frescoes on the side walls between columns, hanging lamps, a bench and potted plants (set density) */}
    {[-1, 1].map((sd) => Array.from({ length: 8 }, (_, i) => (
      <group key={`fr${sd}${i}`} position={[sd * 3.33, 2.2, 1.2 - i * 3.6]} rotation={[0, -sd * Math.PI / 2, 0]}>
        <B p={[0, 0, 0]} s={[1.6, 1.4, 0.02]} c={i % 2 ? "#5a4870" : "#4e5a7a"} e="#1a1430" />
        <B p={[0, 0, 0.012]} s={[1.3, 1.1, 0.01]} c={i % 2 ? "#7a6a8a" : "#6a7a8e"} e={false} />
      </group>
    )))}
    {Array.from({ length: 6 }, (_, i) => (
      <group key={"hl" + i} position={[0, 3.6, 1 - i * 5]}>
        <B p={[0, 0.5, 0]} s={[0.02, 1.0, 0.02]} c="#1a1430" e={false} />
        <mesh><sphereGeometry args={[0.12, 12, 10]} /><meshBasicMaterial color="#ffc070" toneMapped={false} /></mesh>
      </group>
    ))}
    <B p={[-2.9, 0.4, -2]} s={[0.5, 0.12, 2.0]} c="#4a3a5a" />
    {[-2.8, -1.2].map((z) => <B key={"bl" + z} p={[-2.9, 0.18, z]} s={[0.4, 0.36, 0.1]} c="#3a2e4a" e={false} />)}
    {[[2.9, -5], [-2.9, -9], [2.9, -13]].map(([x, z], k) => (
      <group key={"pp" + k} position={[x, 0, z]}>
        <Cyl p={[0, 0.25, 0]} r={0.2} r2={0.26} h={0.5} c="#6a4a5a" />
        <mesh position={[0, 0.8, 0]} scale={[0.4, 0.6, 0.4]}><sphereGeometry args={[1, 12, 10]} /><meshLambertMaterial color="#3e5a4a" /></mesh>
      </group>
    ))}
    <B p={[0, 2.2, -30]} s={[8, 4.6, 0.2]} c="#2a2448" e={false} />
    <Glow p={[0, 1.6, -29.8]} s={[2.0, 3.2]} c="#d8b890" />
    <mesh position={[0, 3.2, -29.79]}><circleGeometry args={[1.0, 32, 0, Math.PI]} /><meshBasicMaterial color="#d8b890" toneMapped={false} /></mesh>
  </>
);

/** Emperor's hall: deep red walls, banners, a gold couch on a dais, two columns framing, braziers. */
export const HallSet: React.FC<{ cam: SetCam }> = ({ cam }) => (
  <>
    <Rig cam={cam} />
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#1a0c10"]} />
    <B p={[0, 2.6, -0.05]} s={[16, 5.4, 0.1]} c="#5a2c30" e={false} />
    <B p={[0, 4.9, 0.05]} s={[16, 0.25, 0.1]} c="#b88a3a" e={false} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]}><planeGeometry args={[20, 12, 34, 20]} /><meshLambertMaterial color="#4a2428" /></mesh>
    {/* pilasters, a frieze band, floor tiles, steps, busts on plinths, potted palms (more dressing, Miko-style density) */}
    {[-6.2, -1.5, 1.5, 6.2].map((x) => <B key={"pl" + x} p={[x, 2.4, 0.08]} s={[0.5, 4.8, 0.12]} c="#6a3438" />)}
    <B p={[0, 4.55, 0.1]} s={[16, 0.3, 0.12]} c="#7a3a3c" e={false} />
    {Array.from({ length: 12 }, (_, k) => <B key={"fr" + k} p={[-6.6 + k * 1.2, 4.55, 0.17]} s={[0.5, 0.12, 0.02]} c="#c89a3a" e={false} />)}
    {Array.from({ length: 9 }, (_, k) => <B key={"ft" + k} p={[-8 + k * 2, 0.006, 4]} s={[0.03, 0.01, 8]} c="#3a1a1e" e={false} />)}
    {Array.from({ length: 5 }, (_, k) => <B key={"fz" + k} p={[0, 0.006, 2 + k * 1.4]} s={[16, 0.01, 0.03]} c="#3a1a1e" e={false} />)}
    <B p={[0, 0.08, 2.55]} s={[4.8, 0.16, 0.3]} c="#7a4a40" />
    {[-3.8, 3.8].map((x) => (
      <group key={"bu" + x} position={[x, 0, 0.8]}>
        <B p={[0, 0.55, 0]} s={[0.5, 1.1, 0.5]} c="#9a8a86" />
        <mesh position={[0, 1.35, 0]}><sphereGeometry args={[0.2, 16, 12]} /><meshLambertMaterial color="#d8ccc6" /></mesh>
        <B p={[0, 1.18, 0]} s={[0.32, 0.18, 0.2]} c="#d0c4be" />
      </group>
    ))}
    {[-5.4, 5.4].map((x) => (
      <group key={"pa" + x} position={[x, 0, 2.2]}>
        <Cyl p={[0, 0.3, 0]} r={0.25} r2={0.32} h={0.6} c="#9a5a3e" />
        {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k * 1.26) * 0.3, 1.0, Math.sin(k * 1.26) * 0.3]} rotation={[Math.sin(k * 1.26) * 0.6, 0, -Math.cos(k * 1.26) * 0.6]}><coneGeometry args={[0.1, 0.9, 6]} /><meshLambertMaterial color="#4a6a3a" /></mesh>)}
      </group>
    ))}
    {/* banners */}
    {[-2.8, 2.8].map((x) => (
      <group key={x} position={[x, 3.2, 0.05]}>
        <B p={[0, 0, 0]} s={[1.0, 2.6, 0.03]} c="#9a2a30" />
        <B p={[0, 1.25, 0.02]} s={[1.1, 0.1, 0.05]} c="#c89a3a" />
        <mesh position={[0, 0.2, 0.03]}><circleGeometry args={[0.22, 24]} /><meshLambertMaterial color="#d8aa4a" /></mesh>
      </group>
    ))}
    {/* dais + couch */}
    <B p={[0, 0.15, 1.2]} s={[4.4, 0.3, 2.4]} c="#6a3a34" />
    <B p={[0, 0.42, 1.25]} s={[3.4, 0.24, 1.6]} c="#c89a3a" />
    <B p={[0, 0.7, 1.15]} s={[3.2, 0.3, 1.4]} c="#a82a34" />
    <B p={[0, 1.15, 0.55]} s={[3.2, 0.7, 0.25]} c="#b8303a" />
    <B p={[-1.65, 0.95, 1.2]} s={[0.25, 0.55, 1.5]} c="#c89a3a" />
    <B p={[1.65, 0.95, 1.2]} s={[0.25, 0.55, 1.5]} c="#c89a3a" />
    {/* columns */}
    {[-4.6, 4.6].map((x) => (
      <group key={x} position={[x, 0, 1.6]}>
        <Cyl p={[0, 2.5, 0]} r={0.36} h={5.0} c="#8a6a62" e="#2a1418" />
        <B p={[0, 5.05, 0]} s={[1.0, 0.25, 1.0]} c="#9a7a6e" e="#2a1418" />
        <B p={[0, 0.12, 0]} s={[0.95, 0.24, 0.95]} c="#7a5a52" e="#2a1418" />
      </group>
    ))}
    {/* braziers */}
    {[-2.4, 2.4].map((x) => (
      <group key={x} position={[x, 0, 2.6]}>
        <Cyl p={[0, 0.55, 0]} r={0.05} h={1.1} c="#3a2a22" e={false} />
        <Cyl p={[0, 1.15, 0]} r={0.12} r2={0.22} h={0.16} c="#6a4a2a" />
        <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color="#ffb050" toneMapped={false} /></mesh>
      </group>
    ))}
  </>
);


/** Opening establishing shot: a Roman courtyard at night from the ground, wide lens (lesson from T01).
 *  Ochre/terracotta plaster blocks, framed windows (some lit), torches on poles, a cypress and round trees. */
export const RomeNightSet: React.FC<{ cam: SetCam }> = ({ cam }) => (
  <>
    <Rig cam={cam} />
    <ambientLight intensity={Math.PI} />
    <color attach="background" args={["#191246"]} />
    <mesh position={[-3.0, 30, -30]}><circleGeometry args={[2.0, 32]} /><meshBasicMaterial color="#5a4e86" toneMapped={false} /></mesh>
    <mesh position={[-3.0, 30, -29.9]}><circleGeometry args={[1.2, 32]} /><meshBasicMaterial color="#d8d0f0" toneMapped={false} /></mesh>
    <Facade pos={[0, 0, -5.5]} rotY={0} w={7.2} h={11} color="#86606a" cols={4} rows={5} seed={11} winW={1.05} winH={1.0} />
    <Facade pos={[-3.6, 0, -2.75]} rotY={Math.PI / 2} w={5.5} h={12} color="#9a7470" cols={2} rows={5} seed={12} winW={0.65} winH={1.0} />
    <Facade pos={[3.6, 0, -2.75]} rotY={-Math.PI / 2} w={5.5} h={12} color="#8a6670" cols={2} rows={5} seed={13} winW={0.65} winH={1.0} />
    <Facade pos={[-4.9, 0, 3.4]} rotY={Math.PI / 2} w={6.8} h={14} color="#5c4874" cols={3} rows={4} seed={14} winW={1.2} winH={1.4} y0={1.1} />
    <Facade pos={[4.9, 0, 3.4]} rotY={-Math.PI / 2} w={6.8} h={14} color="#604c7a" cols={3} rows={4} seed={15} winW={1.2} winH={1.4} y0={1.1} />
    {/* terracotta roof edges */}
    <mesh position={[-4.25, 6, 0.0]}><planeGeometry args={[1.32, 12, 3, 20]} /><meshLambertMaterial color="#a88080" /></mesh>
    <mesh position={[4.25, 6, 0.0]}><planeGeometry args={[1.32, 12, 3, 20]} /><meshLambertMaterial color="#987278" /></mesh>
    <mesh position={[0, 11.15, -5.3]}><boxGeometry args={[7.6, 0.35, 0.6, 10, 1, 1]} /><meshLambertMaterial color="#9a4a34" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}><planeGeometry args={[30, 30, 50, 50]} /><meshLambertMaterial color="#5e4670" /></mesh>
    {/* torches */}
    {([[-1.2, -3.8], [1.3, -3.8], [-2.3, 2.2], [2.6, 1.6]] as [number, number][]).map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.04, 0.05, 1.6, 10]} /><meshLambertMaterial color="#3a2a22" /></mesh>
        <mesh position={[0, 1.7, 0]}><sphereGeometry args={[0.12, 12, 10]} /><meshBasicMaterial color="#ffb860" toneMapped={false} /></mesh>
      </group>
    ))}
    <Tree p={[-3.4, 0, 2.6]} s={0.55} c={["#57281c", "#7a3a2a", "#62394c", "#b8803a"]} />
    <mesh position={[2.5, 1.6, -2.4]} scale={[0.45, 1.6, 0.45]}><sphereGeometry args={[1, 16, 12]} /><meshLambertMaterial color="#3e4a34" /></mesh>
  </>
);
