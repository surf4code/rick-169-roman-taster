import React from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { EXTRA_SETS, V3 } from "./engine";
import { Rig, SetCam } from "./sets";
import { B, C, Emit, InkW, Puff, Tree, rnd } from "./tudor";

/**
 * Antigravity 3D sets for ZERO arcs 7-11 (registered via EXTRA_SETS — never touches engine.tsx or zero_sets.tsx).
 * Strict rules enforced everywhere:
 *  - NO red or crimson sky or moon (all arcs are before 13:30)
 *  - NO coplanar flat surfaces (lift decals/paths >= 0.03 + polygonOffset + depthWrite={false} on transparents)
 *  - Crisp ink outlines + painted canvas textures matching zero_sets.tsx
 */
const INK = "#1c100c", EDGE = "#24140f";
const sg = (n: number) => Math.min(32, Math.max(1, Math.ceil(Math.abs(n) / 1.0)));
const R = (i: number) => rnd(i * 1.37 + 0.5);
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

// ---- Shared painted textures (drawn once per process)
const BASE_T: Record<string, THREE.CanvasTexture> = {}, REP_T: Record<string, THREE.Texture> = {};
const paint = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!BASE_T[key]) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; BASE_T[key] = t;
  }
  return BASE_T[key];
};
const DRAW: Record<string, [number, number, (g: CanvasRenderingContext2D) => void]> = {
  grass: [256, 256, (g) => {
    g.fillStyle = "#6E8A4C"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { g.strokeStyle = R(i) < 0.5 ? "rgba(40,70,30,0.35)" : "rgba(170,200,110,0.3)"; g.lineWidth = 1.5;
      const x = R(i * 3) * 256, y = R(i * 7) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R(i * 11) - 0.5) * 4, y - 5 - R(i * 13) * 5); g.stroke(); }
  }],
  snow: [256, 256, (g) => {
    g.fillStyle = "#DCE6F4"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) { g.fillStyle = R(i) < 0.5 ? "rgba(175,195,225,0.28)" : "rgba(255,255,255,0.45)";
      g.beginPath(); g.arc(R(i * 5) * 256, R(i * 7) * 256, 6 + R(i * 11) * 18, 0, Math.PI * 2); g.fill(); }
  }],
  clay: [256, 256, (g) => {
    g.fillStyle = "#6A4E3A"; g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 12; j++) { g.fillStyle = j % 2 ? "rgba(85,60,42,0.45)" : "rgba(55,38,26,0.35)"; g.fillRect(0, j * 22, 256, 14); }
    for (let i = 0; i < 240; i++) { g.fillStyle = R(i) < 0.5 ? "rgba(42,28,18,0.35)" : "rgba(140,108,82,0.28)";
      g.beginPath(); g.arc(R(i * 3) * 256, R(i * 7) * 256, 2 + R(i * 9) * 5, 0, Math.PI * 2); g.fill(); }
  }],
  stone: [256, 256, (g) => {
    g.fillStyle = "#8E8A84"; g.fillRect(0, 0, 256, 256); const bh = 42, bw = 84;
    for (let j = 0; j < 7; j++) for (let i = -1; i < 4; i++) { const k = j * 5 + i, x = i * bw + (j % 2) * bw * 0.5;
      const v = 148 + Math.floor(R(k * 3) * 32); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); }
  }],
  cobble: [256, 256, (g) => {
    g.fillStyle = "#5A5650"; g.fillRect(0, 0, 256, 256); const s = 32;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = j * 8 + i, x = i * s + (j % 2) * 14, v = 136 + Math.floor(R(k * 5) * 44);
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect((x % 256) + 2, j * s + 2, s - 4, s - 4); }
  }],
  sand: [256, 256, (g) => {
    g.fillStyle = "#CBB58A"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) { g.fillStyle = R(i) < 0.5 ? "rgba(155,128,88,0.28)" : "rgba(245,232,198,0.32)";
      g.fillRect(R(i * 3) * 256, R(i * 7) * 256, 3, 2); }
  }],
  slate: [256, 256, (g) => {
    const rh = 32, tw = 42;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const k = j * 9 + i, x = i * tw + (j % 2) * tw * 0.5;
      g.fillStyle = ["#4A5468", "#525C72", "#444E62", "#56607A"][Math.floor(R(k) * 4)];
      g.fillRect(x, j * rh, tw, rh); g.strokeStyle = "#2A3040"; g.lineWidth = 2; g.strokeRect(x, j * rh, tw, rh); }
  }],
  bones: [256, 256, (g) => {
    g.fillStyle = "#4A443E"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const x = R(i * 3) * 256, y = R(i * 7) * 256;
      g.fillStyle = i % 3 ? "#E4DCCB" : "#D4CBB8"; g.strokeStyle = "#1E1A22"; g.lineWidth = 2;
      if (i % 4 === 0) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = "#241c30"; g.fillRect(x - 5, y - 2, 3, 4); g.fillRect(x + 2, y - 2, 3, 4); }
      else { g.save(); g.translate(x, y); g.rotate(R(i * 11) * 3.14); g.fillRect(-14, -3, 28, 6); g.strokeRect(-14, -3, 28, 6); g.restore(); } }
  }],
};
const tex = (key: string, rx = 1, ry = 1) => {
  const id = `${key}|${rx.toFixed(1)}|${ry.toFixed(1)}`;
  if (!REP_T[id]) { const [w, h, fn] = DRAW[key]; const b = paint(key, w, h, fn); const t = b.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; REP_T[id] = t; }
  return REP_T[id];
};
const TB: React.FC<{ p: V3; s: V3; t: string; k?: number; c?: string; e?: boolean; rot?: V3 }> = ({ p, s, t, k = 1.6, c = "#FFFFFF", e = true, rot }) => {
  const o = React.useContext(InkW), m = tex(t, Math.max(1, Math.max(s[0], s[2]) / k), Math.max(1, s[1] / k));
  return <group position={p} rotation={rot}>
    <mesh><boxGeometry args={[s[0], s[1], s[2], sg(s[0]), sg(s[1]), sg(s[2])]} /><meshLambertMaterial map={m} color={c} />{e && <Edges color={EDGE} threshold={20} />}</mesh>
    {e && <mesh><boxGeometry args={[s[0] + 2 * o, s[1] + 2 * o, s[2] + 2 * o, sg(s[0]), sg(s[1]), sg(s[2])]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>}
  </group>;
};
const signTex = (lines: string[], bg = "#DDD6C8", fg = "#2A2428", font = 54) => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, 488, 232);
  g.fillStyle = fg; g.font = `800 ${font}px Poppins, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, 256, 128 + (i - (lines.length - 1) / 2) * font * 1.15));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// Reusable flame & brazier (no z-fighting)
const Flame: React.FC<{ p: V3; t: number; k: number; s?: number }> = ({ p, t, k, s = 1 }) => {
  const f = 1 + 0.12 * Math.sin(t * 11 + k * 2) + 0.07 * Math.sin(t * 23 + k);
  return <group position={p} scale={s}>
    <mesh position={[0, 0.14, 0]} scale={[0.15 * f, 0.32 * f, 0.15]}><coneGeometry args={[1, 1.6, 10]} /><meshBasicMaterial color="#FF8A28" toneMapped={false} /></mesh>
    <mesh position={[0, 0.1, 0.04]} scale={[0.08 * f, 0.18 * f, 0.08]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#FFE08A" toneMapped={false} /></mesh>
  </group>;
};
const Brazier: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => (
  <group position={p}>
    <C p={[0, 0.45, 0]} r={0.11} r2={0.09} h={0.9} c="#1E1C22" />
    <C p={[0, 1.02, 0]} r={0.22} r2={0.4} h={0.26} c="#26242A" seg={8} />
    <Flame p={[0, 1.16, 0]} t={t} k={k} s={1.25} />
  </group>
);
const LanternProp: React.FC<{ p: V3; lit?: boolean }> = ({ p, lit = true }) => (
  <group position={p}>
    <B p={[0, 0.22, 0]} s={[0.24, 0.34, 0.24]} c="#26242A" />
    {lit && <Emit p={[0, 0.22, 0.13]} s={[0.16, 0.24]} c="#FFE6A4" />}
    {lit && <Emit p={[0, 0.22, -0.13]} s={[0.16, 0.24]} c="#FFE6A4" rotY={Math.PI} />}
    <mesh position={[0, 0.46, 0]}><coneGeometry args={[0.18, 0.14, 4]} /><meshLambertMaterial color="#26242A" /></mesh>
    {lit && <pointLight position={[0, 0.3, 0]} color="#FFC070" intensity={3.2} distance={8} />}
  </group>
);

const GCOL = ["#8E9A92", "#7E8898", "#6A7080", "#A8A08E", "#93A08C", "#787E8C"];
const GraveStone: React.FC<{ p: V3; k: number; sc?: number; snow?: boolean; label?: string; lily?: boolean }> = ({ p, k, sc = 1, snow, label, lily }) => {
  const col = GCOL[k % GCOL.length], tilt = label ? 0 : (rnd(k * 5) - 0.5) * 0.16, kind = label ? 0 : Math.floor(rnd(k * 17) * 4);
  const ltx = React.useMemo(() => label ? signTex([label], col, "#221E28", 120) : null, [label, col]);
  return <group position={p} rotation={[0, label ? 0 : (rnd(k * 9) - 0.5) * 0.25, tilt]} scale={sc}>
    {kind === 0 && <><B p={[0, 0.4, 0]} s={[0.62, 0.8, 0.16]} c={col} />
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.31, 0.31, 0.16, 16, 1, false, 0, Math.PI]} /><meshLambertMaterial color={col} /></mesh></>}
    {kind === 1 && <><B p={[0, 0.52, 0]} s={[0.14, 1.04, 0.14]} c={col} /><B p={[0, 0.76, 0]} s={[0.56, 0.13, 0.13]} c={col} /></>}
    {kind === 2 && <><B p={[0, 0.45, 0]} s={[0.64, 0.9, 0.16]} c={col} /><B p={[0, 0.94, 0]} s={[0.72, 0.09, 0.22]} c={col} /></>}
    {kind === 3 && <><B p={[0, 0.14, 0]} s={[0.48, 0.28, 0.48]} c={col} /><mesh position={[0, 0.84, 0]}><cylinderGeometry args={[0.08, 0.18, 1.15, 4]} /><meshLambertMaterial color={col} /></mesh></>}
    {ltx && <mesh position={[0, 0.5, 0.1]}><planeGeometry args={[0.5, 0.28]} /><meshBasicMaterial map={ltx} /></mesh>}
    {snow && <mesh position={[0, kind === 0 ? 1.09 : 0.98, 0]} scale={[0.32, 0.08, 0.12]}><sphereGeometry args={[1, 10, 6]} /><meshLambertMaterial color="#EEF4FC" /></mesh>}
    {lily && <group position={[0, 0.12, 0.28]} rotation={[-0.12, 0.22, 0]}>
      <B p={[0, 0, 0]} s={[0.045, 0.04, 0.44]} c="#3E7A38" e={false} />
      <mesh position={[-0.08, 0.02, 0.04]} rotation={[0, 0.5, 0.2]} scale={[0.14, 0.02, 0.05]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#4E8E44" /></mesh>
      <mesh position={[0.09, 0.02, 0.08]} rotation={[0, -0.5, -0.2]} scale={[0.14, 0.02, 0.05]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#4E8E44" /></mesh>
      <mesh position={[0, 0.07, -0.2]}><sphereGeometry args={[0.14, 12, 10]} /><meshBasicMaterial color="#FFFDF8" /></mesh>
      <mesh position={[-0.1, 0.06, -0.14]} scale={[0.11, 0.05, 0.09]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#F8F4EC" /></mesh>
      <mesh position={[0.1, 0.06, -0.14]} scale={[0.11, 0.05, 0.09]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#F8F4EC" /></mesh>
      <mesh position={[0, 0.1, -0.2]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#F4CA48" /></mesh>
    </group>}
  </group>;
};

/** Sky gradient backdrop + silver moon (NEVER red/crimson!) */
const SkyDome: React.FC<{ mode: string; stars?: boolean }> = ({ mode, stars }) => {
  const pals: Record<string, string[]> = {
    day: ["#6A9AD8", "#8AB4E4", "#B2CEEE", "#DCE8F6"],
    golden: ["#4A5E94", "#8E7898", "#DCA068", "#F6C87E"],
    night: ["#0B1028", "#131C3E", "#1C2956", "#2B3D70"],
    winter: ["#0D1530", "#162248", "#233464", "#384E82"],
    predawn: ["#141E40", "#26325C", "#5E5A82", "#B88EA0"],
  };
  const pal = pals[mode] ?? pals.day;
  return <group>
    <color attach="background" args={[pal[0]]} />
    {pal.map((c, k) => <mesh key={k} position={[0, 36 - k * 10, -95]}><planeGeometry args={[320, 10.6]} /><meshBasicMaterial color={c} fog={false} /></mesh>)}
    {stars && <>
      {/* Silver-blue moon (never red) */}
      <mesh position={[-12, 18, -82]}><circleGeometry args={[3.4, 36]} /><meshBasicMaterial color="#EEF4FF" toneMapped={false} fog={false} /></mesh>
      <mesh position={[-12, 18, -82.4]}><circleGeometry args={[7.2, 36]} /><meshBasicMaterial color="#7C94D8" transparent opacity={0.22} depthWrite={false} toneMapped={false} fog={false} /></mesh>
      {Array.from({ length: 50 }, (_, k) => <mesh key={k} position={[(rnd(k * 3) - 0.5) * 160, 14 + rnd(k * 5) * 32, -88]}><circleGeometry args={[0.1 + rnd(k) * 0.1, 6]} /><meshBasicMaterial color="#EEF2FF" toneMapped={false} fog={false} /></mesh>)}
    </>}
  </group>;
};

// ================================================================== 1. CEMETERY AG (day / night / winter / predawn / golden + gate + bench + roof + Stone One)
export const CemeteryAgSet: React.FC<{
  cam: SetCam; t?: number; mode?: "day" | "night" | "winter" | "predawn" | "golden";
  weather?: "sun" | "rain" | "snow"; showGate?: boolean; showBench?: boolean; showLily?: boolean;
  showRoof?: boolean; showStoneOne?: boolean; chalkName?: boolean; showNotice?: boolean;
  stoneStack?: boolean; lanternAt?: V3;
}> = ({ cam, t = 0, mode = "day", weather, showGate, showBench, showLily, showRoof, showStoneOne, chalkName, showNotice, stoneStack, lanternAt }) => {
  const isNight = mode === "night" || mode === "winter" || mode === "predawn";
  const isSnow = mode === "winter" || mode === "predawn" || weather === "snow";
  const graves = React.useMemo(() => {
    const out: [number, number][] = [];
    for (let k = 0; k < 110; k++) {
      const x = (rnd(k * 3 + 7) - 0.5) * 38, z = 8 - rnd(k * 5 + 3) * 34;
      if (Math.abs(x) < 2.6 && z > -4 && z < 8) continue;
      out.push([x, z]);
    }
    return out;
  }, []);
  const noticeTx = React.useMemo(() => signTex(["RED MOON", "TEN YEARS"], "#F4ECD6", "#2A1E16", 56), []);
  const vaelenTx = React.useMemo(() => signTex(["VAELEN"], "#7E8898", "#F8F6EE", 96), []);

  return <InkW.Provider value={0.022}>
    <Rig cam={cam} />
    <SkyDome mode={mode} stars={isNight} />
    <hemisphereLight args={[mode === "golden" ? "#FFE0B0" : isNight ? "#7A92D8" : "#D6E6FF", isNight ? "#242840" : "#6E7454", isNight ? 1.15 : 1.55]} />
    <directionalLight position={mode === "golden" ? [-16, 8, -10] : [-10, 18, 12]} intensity={isNight ? 0.85 : 1.4} color={mode === "golden" ? "#FFC27A" : isNight ? "#B8CEFF" : "#FFF4E0"} />
    <fog attach="fog" args={[mode === "golden" ? "#DDA874" : isNight ? "#1E2B52" : "#C4D6EC", 16, 78]} />

    {/* Ground (grass or snow) + lifted gravel path (y = 0.04, no flicker) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}><planeGeometry args={[140, 120, 24, 24]} />
      <meshLambertMaterial map={tex(isSnow ? "snow" : "grass", 36, 30)} color={isNight && !isSnow ? "#62728A" : "#FFFFFF"} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 1]}><planeGeometry args={[2.2, 22]} />
      <meshLambertMaterial color={isSnow ? "#B8C4D4" : "#8A847A"} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>

    {graves.map(([x, z], k) => <GraveStone key={k} p={[x, 0, z]} k={k} snow={isSnow} />)}

    {/* Cemetery gate (Arc 7 noon lunchbox + weather match cuts) */}
    {showGate && <group position={[0, 0, 5.2]}>
      {[-1.55, 1.55].map((x) => <group key={x}>
        <TB p={[x, 1.35, 0]} s={[0.62, 2.7, 0.62]} t="stone" k={1} />
        <mesh position={[x, 2.88, 0]}><sphereGeometry args={[0.24, 12, 10]} /><meshLambertMaterial color="#EAE4D8" /></mesh>
      </group>)}
      {[-5.6, 5.6].map((x) => <TB key={"w" + x} p={[x, 0.8, 0]} s={[7.6, 1.6, 0.45]} t="stone" k={1.4} />)}
      {/* Iron gate bars */}
      {[-1.1, -0.75, -0.4, 0.4, 0.75, 1.1].map((x) => <B key={"gb" + x} p={[x, 1.15, 0]} s={[0.06, 2.2, 0.06]} c="#1E1C24" e={false} />)}
      <B p={[0, 2.15, 0]} s={[2.5, 0.08, 0.08]} c="#1E1C24" e={false} />
      <B p={[0, 0.35, 0]} s={[2.5, 0.08, 0.08]} c="#1E1C24" e={false} />
    </group>}

    {/* Row 4 stone bench + Grave 412 + climbable back wall (Arc 8 & Arc 9) */}
    {showBench && <group>
      <TB p={[0, 0.45, 0.8]} s={[2.4, 0.14, 0.68]} t="stone" k={1.2} c="#D4CEC4" />
      {[-0.85, 0.85].map((x) => <TB key={x} p={[x, 0.22, 0.8]} s={[0.28, 0.44, 0.56]} t="stone" k={0.8} c="#BDB6AA" />)}
      <GraveStone p={[2.1, 0, -0.1]} k={12} sc={1.15} snow={isSnow} label="412" lily={showLily} />
      {/* Climbable back stone wall */}
      <TB p={[0, 1.05, -2.9]} s={[18, 2.1, 0.55]} t="stone" k={1.6} c="#9C9892" />
      <B p={[0, 2.16, -2.9]} s={[18.2, 0.14, 0.66]} c={isSnow ? "#E6EEF8" : "#B4AEA4"} />
    </group>}

    {/* Stone One with broken stone crown + optional chalked VAELEN (Arc 10) */}
    {showStoneOne && <group position={[0, 0, -1.8]}>
      <TB p={[0, 1.15, 0]} s={[1.45, 2.3, 0.46]} t="stone" k={1.1} c="#9EA4B2" />
      {[-0.52, -0.18, 0.18, 0.52].map((x, i) => <B key={i} p={[x, 2.48 - (i % 2) * 0.12, 0]} s={[0.24, 0.42, 0.44]} c="#8A90A0" />)}
      {chalkName && <mesh position={[0, 1.18, 0.25]}><planeGeometry args={[1.1, 0.48]} /><meshBasicMaterial map={vaelenTx} /></mesh>}
    </group>}

    {/* Chapel door + Osric's notice (Arc 8) */}
    {showNotice && <group position={[0, 0, -2.0]}>
      <TB p={[0, 2.2, -0.4]} s={[5.4, 4.4, 0.8]} t="stone" k={1.4} c="#8C8886" />
      <B p={[0, 1.3, 0.04]} s={[1.8, 2.6, 0.1]} c="#523624" />
      <mesh position={[0, 1.45, 0.12]}><planeGeometry args={[0.88, 0.52]} /><meshBasicMaterial map={noticeTx} /></mesh>
    </group>}

    {/* Carried stone stack (Arc 7 & Arc 9) */}
    {stoneStack && <group position={[1.8, 0, 1.4]}>
      <TB p={[0, 0.22, 0]} s={[0.95, 0.44, 0.62]} t="stone" k={0.9} />
      <TB p={[0.1, 0.64, -0.04]} s={[0.82, 0.4, 0.54]} t="stone" k={0.9} />
      <TB p={[-0.05, 1.0, 0.02]} s={[0.68, 0.34, 0.48]} t="stone" k={0.9} />
    </group>}

    {/* Chapel roof ledge overlooking golden-hour Hollowmere (Arc 9 & Arc 10 leitmotif!) */}
    {showRoof && <group>
      {/* Chapel walls & tiled roof ledge at y = 4.2 */}
      <TB p={[0, 2.0, 0]} s={[7.2, 4.0, 4.4]} t="stone" k={1.6} c="#8E867E" />
      <mesh position={[0, 4.18, 0.1]} rotation={[0.22, 0, 0]}><boxGeometry args={[7.8, 0.28, 4.8]} /><meshLambertMaterial map={tex("slate", 5, 3)} color={mode === "golden" ? "#C88A66" : "#6A7488"} /><Edges color={EDGE} threshold={20} /></mesh>
      {/* Distant Hollowmere town roofs glowing warm orange in the valley below */}
      {Array.from({ length: 24 }, (_, k) => {
        const x = -22 + (k % 8) * 6.2 + (k > 11 ? 2.5 : 0), z = -18 - Math.floor(k / 8) * 6.5, h = 2.6 + (k % 3) * 1.1;
        return <group key={"th" + k} position={[x, -1.2, z]}>
          <B p={[0, h / 2, 0]} s={[3.2, h, 2.8]} c={mode === "golden" ? "#E8C094" : "#C8C2BA"} e={false} />
          <mesh position={[0, h + 0.8, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.5, 1.6, 4]} /><meshLambertMaterial color={mode === "golden" ? "#C86A3C" : "#4E5A70"} /></mesh>
        </group>;
      })}
      {/* Distant sun glow on the horizon (warm amber/gold, never red) */}
      {mode === "golden" && <mesh position={[-14, 7.5, -75]}><circleGeometry args={[5.5, 32]} /><meshBasicMaterial color="#FFE4A4" toneMapped={false} fog={false} /></mesh>}
    </group>}

    {lanternAt && <LanternProp p={lanternAt} />}

    {/* Trees on the perimeter */}
    {[[-9, -6], [9.5, -8], [-12, 2], [11, 3], [-6, -16], [8, -18]].map(([x, z], k) => <Tree key={"tr" + k} p={[x, 0, z]} k={k + 2} sc={1.2} />)}

    {/* Falling snow or rain */}
    {isSnow && Array.from({ length: 70 }, (_, k) => {
      const u = (t * 0.28 + rnd(k * 3)) % 1;
      return <mesh key={"sn" + k} position={[(rnd(k * 7) - 0.5) * 16 + Math.sin(t + k) * 0.4, 7 - u * 7, (rnd(k * 11) - 0.5) * 12]}>
        <sphereGeometry args={[0.035, 6, 5]} /><meshBasicMaterial color="#FFFFFF" /></mesh>;
    })}
    {weather === "rain" && Array.from({ length: 70 }, (_, k) => {
      const u = (t * 1.4 + rnd(k * 5)) % 1;
      return <mesh key={"rn" + k} position={[(rnd(k * 7) - 0.5) * 14, 7 - u * 7, (rnd(k * 11) - 0.5) * 10]}>
        <boxGeometry args={[0.014, 0.34, 0.014]} /><meshBasicMaterial color="#C8DEFF" transparent opacity={0.65} depthWrite={false} /></mesh>;
    })}
  </InkW.Provider>;
};

// ================================================================== 2. OPEN GRAVE PIT (Arc 7 & Arc 8)
export const PitSet: React.FC<{
  cam: SetCam; t?: number; mode?: "golden" | "dusk" | "night" | "drain";
  drainRange?: [number, number]; ladderOutAt?: number; hideLadder?: boolean; clayStepsAt?: number;
  lunchboxInPit?: boolean | number; shovelInPit?: boolean;
}> = ({ cam, t = 0, mode = "golden", drainRange, ladderOutAt, hideLadder, clayStepsAt, lunchboxInPit, shovelInPit }) => {
  // smooth light drain from golden/dusk -> starry blue night (Arc 8)
  const dk = mode === "night" ? 1 : mode === "dusk" ? 0.55 : mode === "drain" && drainRange ? ss((t - drainRange[0]) / Math.max(0.1, drainRange[1] - drainRange[0])) : 0;
  const skyMode = dk > 0.65 ? "night" : "golden";
  const ladderLift = hideLadder ? 9 : ladderOutAt !== undefined ? ss((t - ladderOutAt) / 1.1) * 3.4 : 0;
  const showLunch = lunchboxInPit === true || (typeof lunchboxInPit === "number" && t >= lunchboxInPit);
  const rimY = 1.95;

  return <InkW.Provider value={0.02}>
    <Rig cam={cam} />
    <SkyDome mode={skyMode} stars={dk > 0.5} />
    <hemisphereLight args={[dk > 0.5 ? "#7C96E0" : "#FFE0A8", "#3A2C24", 1.6 - dk * 0.2]} />
    <directionalLight position={[-8, 12, -6]} intensity={1.4 - dk * 0.3} color={dk > 0.5 ? "#B4CCFF" : "#FFC47A"} />
    {/* fill inside the pit so the walls and faces read at night (was too dark) */}
    <pointLight position={[0.3, 1.6, 1.0]} color={dk > 0.5 ? "#A8C0FF" : "#FFD09A"} intensity={1.8} distance={6} decay={1} />
    <fog attach="fog" args={[dk > 0.5 ? "#162044" : "#C8986E", 14, 60]} />

    {/* Pit floor (y = 0) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[2.3, 3.3]} /><meshLambertMaterial map={tex("clay", 2, 3)} color="#5A4230" /></mesh>

    {/* Four clay walls enclosing the 6-ft pit (x = +-1.12, z = +-1.62, y = 0..1.95) */}
    <TB p={[0, rimY / 2, -1.66]} s={[2.36, rimY, 0.16]} t="clay" k={1.1} c="#7C5E46" />
    <TB p={[0, rimY / 2, 1.66]} s={[2.36, rimY, 0.16]} t="clay" k={1.1} c="#70543E" />
    <TB p={[-1.18, rimY / 2, 0]} s={[0.16, rimY, 3.36]} t="clay" k={1.1} c="#745842" />
    <TB p={[1.18, rimY / 2, 0]} s={[0.16, rimY, 3.36]} t="clay" k={1.1} c="#745842" />

    {/* Surrounding cemetery grass surface at y = rimY (DoubleSide + solid earth skirt so looking up from inside never sees sky under the rim!) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, rimY, -16.65]}><planeGeometry args={[60, 30]} /><meshLambertMaterial map={tex("grass", 24, 12)} color={dk > 0.5 ? "#5A6A82" : "#909E5E"} side={THREE.DoubleSide} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, rimY, 16.65]}><planeGeometry args={[60, 30]} /><meshLambertMaterial map={tex("grass", 24, 12)} color={dk > 0.5 ? "#5A6A82" : "#909E5E"} side={THREE.DoubleSide} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-16.15, rimY, 0]}><planeGeometry args={[30, 3.34]} /><meshLambertMaterial map={tex("grass", 12, 2)} color={dk > 0.5 ? "#5A6A82" : "#909E5E"} side={THREE.DoubleSide} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[16.15, rimY, 0]}><planeGeometry args={[30, 3.34]} /><meshLambertMaterial map={tex("grass", 12, 2)} color={dk > 0.5 ? "#5A6A82" : "#909E5E"} side={THREE.DoubleSide} /></mesh>
    {/* Low cemetery stone wall & trees behind the north rim so looking up from pit floor has grounded scenery */}
    <TB p={[0, rimY + 0.65, -7.8]} s={[28, 1.3, 0.6]} t="stone" k={1.6} c={dk > 0.5 ? "#5A6278" : "#8E867C"} />
    {[[-5.5, -8.8], [5.8, -8.5], [-1.5, -9.8], [2.8, -9.5]].map(([x, z], k) => <Tree key={"pt" + k} p={[x, rimY, z]} k={k + 5} sc={1.15} />)}

    {/* Sculpted excavated dirt pile beside the rim (irregular clustered clods, not a single oval) */}
    <group position={[2.05, rimY, -0.25]}>
      <Puff p={[0, 0.24, 0]} s={[0.68, 0.42, 0.72]} c="#6A4E3A" />
      <Puff p={[0.35, 0.16, 0.48]} s={[0.52, 0.28, 0.58]} c="#5E4432" />
      <Puff p={[-0.25, 0.18, -0.52]} s={[0.56, 0.32, 0.52]} c="#72543E" />
      <Puff p={[0.28, 0.14, -0.45]} s={[0.42, 0.24, 0.46]} c="#644A36" />
      <Puff p={[-0.32, 0.12, 0.58]} s={[0.44, 0.22, 0.44]} c="#58402E" />
      <B p={[-0.55, 0.07, 0.15]} s={[0.22, 0.14, 0.18]} c="#7A5C44" />
      <B p={[0.58, 0.06, -0.05]} s={[0.18, 0.12, 0.2]} c="#5A4230" />
    </group>
    {[[-3.4, -3.2], [3.6, -2.8], [-4.8, 1.2], [4.5, 2.2], [-1.8, -5.8], [2.4, -6.2], [-6.2, -5.0], [6.4, -4.6]].map(([x, z], k) => (
      <GraveStone key={k} p={[x, rimY, z]} k={k + 3} />
    ))}

    {/* Wooden ladder leaning inside the north wall (slides out upward when Garrick pulls it; hidden when hideLadder is true) */}
    {ladderLift < 3.2 && <group position={[0.45, ladderLift, -1.32]} rotation={[-0.14, 0, 0]}>
      {[-0.24, 0.24].map((x) => <B key={x} p={[x, 1.25, 0]} s={[0.07, 2.6, 0.07]} c="#8A623C" />)}
      {[0.3, 0.65, 1.0, 1.35, 1.7, 2.05, 2.4].map((y) => <B key={y} p={[0, y, 0]} s={[0.48, 0.055, 0.055]} c="#9E744A" e={false} />)}
    </group>}

    {/* Clay steps pushing out of the north wall (Arc 8 midnight — warm moonlit rim so clearly readable!) */}
    {clayStepsAt !== undefined && t >= clayStepsAt && [0, 1, 2, 3, 4].map((i) => {
      const k = ss((t - clayStepsAt - i * 0.35) / 0.55);
      if (k <= 0.01) return null;
      return <group key={"cs" + i} position={[i % 2 ? 0.24 : -0.24, 0.32 + i * 0.33, -1.56 + k * 0.28]}>
        <Puff p={[0, 0, 0]} s={[0.28 * k, 0.12 * k, 0.24 * k]} c="#9E8268" />
        <mesh position={[0, 0.08 * k, 0.06 * k]} scale={[0.22 * k, 0.04 * k, 0.14 * k]}><sphereGeometry args={[1, 10, 6]} /><meshBasicMaterial color="#D4C6B2" /></mesh>
      </group>;
    })}

    {/* Optional fallen lunchbox + rolled apple on pit floor */}
    {showLunch && <group position={[-0.45, 0.14, 0.45]} rotation={[0.1, 0.4, 0.15]}>
      <B p={[0, 0, 0]} s={[0.38, 0.22, 0.26]} c="#A07040" />
      <B p={[0, 0.12, -0.05]} s={[0.4, 0.05, 0.28]} c="#B88652" rot={[-0.5, 0, 0]} />
      <mesh position={[0.36, -0.05, 0.14]}><sphereGeometry args={[0.075, 10, 8]} /><meshLambertMaterial color="#C8343A" /></mesh>
    </group>}
    {shovelInPit && <group position={[-0.78, 0.65, -1.1]} rotation={[0.18, 0.2, 0.15]}>
      <C p={[0, 0, 0]} r={0.03} h={1.3} c="#8A5E36" />
      <B p={[0, -0.68, 0]} s={[0.24, 0.3, 0.04]} c="#8A92A0" />
    </group>}
  </InkW.Provider>;
};

// ================================================================== 3. ACADEMY TRAINING YARD (Arc 7)
export const AcademySet: React.FC<{ cam: SetCam; t?: number }> = ({ cam }) => (
  <InkW.Provider value={0.022}>
    <Rig cam={cam} />
    <SkyDome mode="day" />
    <hemisphereLight args={["#DCE6F6", "#888072", 1.55]} />
    <directionalLight position={[-10, 18, 10]} intensity={1.35} color="#FFF4E0" />
    <fog attach="fog" args={["#CAD8EA", 18, 70]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[36, 36, 16, 16]} /><meshLambertMaterial map={tex("cobble", 14, 14)} color="#D8D2C8" /></mesh>
    {/* Stone cloister wall with gothic arches behind */}
    <TB p={[0, 2.8, -5.2]} s={[20, 5.6, 0.8]} t="stone" k={1.8} c="#D4CCC0" />
    {[-6, -3, 0, 3, 6].map((x) => <group key={x}>
      <TB p={[x, 2.4, -4.65]} s={[0.55, 4.8, 0.55]} t="stone" k={1.0} c="#DFD8CC" />
      <B p={[x, 3.6, -4.35]} s={[0.52, 1.5, 0.04]} c={x % 2 === 0 ? "#2E3E72" : "#A8262E"} e={false} />
    </group>)}
    {/* Raised stone practice circle + bone pile */}
    <C p={[0, 0.06, 0.4]} r={2.3} h={0.12} c="#E2DACB" seg={32} />
    <Puff p={[0, 0.24, 0.4]} s={[0.75, 0.28, 0.65]} c="#EAE2D0" />
    {/* Master Krell's wooden desk + papers + inkwell */}
    <group position={[2.6, 0, -2.0]}>
      <B p={[0, 0.45, 0]} s={[1.6, 0.9, 0.8]} c="#6A462C" />
      <B p={[0, 0.92, 0]} s={[1.72, 0.08, 0.92]} c="#7E5436" />
      <B p={[-0.25, 0.99, 0.08]} s={[0.36, 0.04, 0.28]} c="#F6EFE0" e={false} />
      <C p={[0.35, 1.02, -0.1]} r={0.06} h={0.12} c="#222028" e={false} />
    </group>
  </InkW.Provider>
);

// ================================================================== 4. VANE KENNELS BY DAY (Arc 7)
export const KennelsSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam }) => (
  <InkW.Provider value={0.022}>
    <Rig cam={cam} />
    <color attach="background" args={["#3A3E48"]} />
    <hemisphereLight args={["#DCE6FA", "#5A5248", 1.35]} />
    <directionalLight position={[2, 14, 6]} intensity={1.1} color="#FFF0D8" />
    <fog attach="fog" args={["#3C404A", 12, 34]} />
    {/* Cobbled corridor floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}><planeGeometry args={[12, 32, 12, 24]} /><meshLambertMaterial map={tex("cobble", 6, 16)} color="#B8B2A8" /></mesh>
    {/* Roof with horizontal noon skylights (rotated flat into the ceiling, never hanging vertically) */}
    <TB p={[0, 4.8, -4]} s={[10.5, 0.5, 32]} t="stone" k={2.2} c="#6A6662" />
    {[-12, -6, 0, 6].map((z) => <mesh key={"sk" + z} position={[0, 4.52, z]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.4, 2.2]} /><meshBasicMaterial color="#DCEBFF" toneMapped={false} /></mesh>)}
    {/* Left & right stone walls + barred kennel stalls + empty bowls */}
    {[-1, 1].map((sd) => <group key={sd}>
      <TB p={[sd * 4.8, 2.4, -4]} s={[0.6, 4.8, 32]} t="stone" k={1.8} c="#88827C" />
      {[-14, -10, -6, -2, 2, 6].map((z, idx) => <group key={idx} position={[sd * 2.1, 0, z]}>
        <TB p={[0, 2.4, -2.0]} s={[0.45, 4.8, 0.45]} t="stone" k={1.2} c="#9A948C" />
        {/* Iron bars */}
        {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((dz) => <B key={dz} p={[0, 1.8, dz]} s={[0.06, 3.6, 0.06]} c="#26242C" e={false} />)}
        <B p={[0, 3.6, 0]} s={[0.1, 0.12, 3.8]} c="#26242C" e={false} />
        <B p={[0, 0.2, 0]} s={[0.14, 0.38, 3.8]} c="#7A746E" e={false} />
        {/* Empty metal food bowl sitting on floor */}
        <C p={[-sd * 0.25, 0.08, 0.35]} r={0.22} r2={0.26} h={0.14} c="#6E7480" seg={14} />
        <C p={[-sd * 0.25, 0.14, 0.35]} r={0.18} h={0.04} c="#2E323A" seg={12} e={false} />
      </group>)}
    </group>)}
    {/* Back stone end wall */}
    <TB p={[0, 2.4, -18]} s={[10, 4.8, 0.6]} t="stone" k={1.8} c="#76706A" />
  </InkW.Provider>
);

// ================================================================== 5. THORNE COURTYARD AT NIGHT (Arc 8)
export const CourtyardSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => (
  <InkW.Provider value={0.022}>
    <Rig cam={cam} />
    <SkyDome mode="night" stars />
    <hemisphereLight args={["#8AA0E0", "#30324A", 1.4]} />
    <directionalLight position={[-8, 16, 10]} intensity={1.1} color="#C4D6FF" />
    <fog attach="fog" args={["#1A2444", 16, 65]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[28, 28, 16, 16]} /><meshLambertMaterial map={tex("cobble", 12, 12)} color="#7A8094" /></mesh>
    {/* High Thorne manor stone wall + elevated balcony (y = 3.2) */}
    <TB p={[0, 4.2, -7.2]} s={[20, 8.4, 1.2]} t="stone" k={2.0} c="#6E7488" />
    <TB p={[0, 3.0, -5.9]} s={[5.2, 0.42, 1.8]} t="stone" k={1.2} c="#8A90A4" />
    {[-2.2, -1.1, 0, 1.1, 2.2].map((x) => <B key={x} p={[x, 3.65, -5.08]} s={[0.14, 0.9, 0.14]} c="#222430" e={false} />)}
    <B p={[0, 4.12, -5.08]} s={[5.2, 0.12, 0.16]} c="#222430" />
    {/* Navy + silver Thorne banners */}
    {[-4.2, 4.2, -7.6, 7.6].map((x) => <group key={x}>
      <B p={[x, 4.4, -6.5]} s={[1.1, 3.2, 0.06]} c="#1E2C56" e={false} />
      <B p={[x, 4.4, -6.44]} s={[0.24, 2.8, 0.04]} c="#D8DCE8" e={false} />
    </group>)}
    {/* Stone steps + chained bollards + flickering braziers */}
    <TB p={[0, 0.2, -4.6]} s={[4.4, 0.4, 1.2]} t="stone" k={1.2} c="#80869A" />
    {[-3.4, 3.4].map((x, k) => <Brazier key={k} p={[x, 0, -4.6]} t={t} k={k + 1} />)}
    {[-5.2, -2.6, 2.6, 5.2].map((x) => <group key={"bl" + x} position={[x, 0, 3.8]}>
      <C p={[0, 0.45, 0]} r={0.2} h={0.9} c="#5E6474" seg={10} />
      <B p={[1.3, 0.62, 0]} s={[2.4, 0.06, 0.06]} c="#262832" e={false} />
    </group>)}
    {/* Side fortress walls */}
    <TB p={[-9.5, 3.5, 0]} s={[1.0, 7.0, 18]} t="stone" k={2.0} c="#666C80" />
    <TB p={[9.5, 3.5, 0]} s={[1.0, 7.0, 18]} t="stone" k={2.0} c="#666C80" />
  </InkW.Provider>
);

// ================================================================== 6. SEDLEC OSSUARY / KUTNA HORA (Arc 9)
export const OssuarySet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => (
  <InkW.Provider value={0.02}>
    <Rig cam={cam} />
    <color attach="background" args={["#3C3A40"]} />
    <hemisphereLight args={["#D8DCE8", "#6A625A", 1.25]} />
    <directionalLight position={[4, 10, 6]} intensity={0.95} color="#EEF2FA" />
    <fog attach="fog" args={["#3E3C44", 10, 30]} />
    {/* Cool stone tile floor + Gothic walls + vault ceiling */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[18, 24, 12, 16]} /><meshLambertMaterial map={tex("stone", 8, 10)} color="#A8A49E" /></mesh>
    <TB p={[0, 3.8, -8.5]} s={[16, 7.6, 0.8]} t="stone" k={2.0} c="#B8B2A8" />
    <TB p={[-7.5, 3.8, 0]} s={[0.8, 7.6, 20]} t="stone" k={2.0} c="#AEA89E" />
    <TB p={[7.5, 3.8, 0]} s={[0.8, 7.6, 20]} t="stone" k={2.0} c="#AEA89E" />
    <TB p={[0, 7.6, 0]} s={[16, 0.6, 20]} t="stone" k={2.2} c="#9E9890" />
    {/* Clerestory windows with pale real-world daylight */}
    {[-4, 0, 4].map((x) => <Emit key={"cw" + x} p={[x, 5.4, -8.04]} s={[1.3, 2.2]} c="#E6EEF8" />)}
    {/* Four Gothic pillars + skull-lined arches + corner bone pyramids */}
    {[[-4.2, -3.5], [4.2, -3.5], [-4.2, 2.5], [4.2, 2.5]].map(([x, z], i) => <group key={"pl" + i} position={[x, 0, z]}>
      <TB p={[0, 3.5, 0]} s={[0.9, 7.0, 0.9]} t="stone" k={1.4} c="#C6C0B6" />
      {/* Bone garland rings */}
      {[1.8, 3.4, 5.0].map((y) => <mesh key={y} position={[0, y, 0.5]}><sphereGeometry args={[0.16, 10, 8]} /><meshLambertMaterial color="#ECE6D6" /></mesh>)}
    </group>)}
    {/* Corner bone pyramids (iconic Sedlec Ossuary feature) */}
    {[[-5.8, -6.2], [5.8, -6.2]].map(([x, z], i) => <mesh key={"bp" + i} position={[x, 1.5, z]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[1.8, 3.0, 4]} /><meshLambertMaterial map={tex("bones", 3, 3)} /></mesh>)}
    {/* Bone wall arch behind altar */}
    <TB p={[0, 1.8, -7.8]} s={[6.2, 3.6, 0.5]} t="bones" k={1.4} />
    {/* Iconic Hanging Bone Chandelier in the center (y = 3.5) */}
    <group position={[0, 3.6, -0.5]} rotation={[0, t * 0.08, 0]}>
      <C p={[0, 2.0, 0]} r={0.04} h={4.0} c="#2A2628" e={false} />
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.55, 0.11, 8, 28]} /><meshLambertMaterial color="#EFE8D8" /></mesh>
      <mesh position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.92, 0.09, 8, 24]} /><meshLambertMaterial color="#EAE2D0" /></mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <group key={i} position={[Math.cos(a) * 1.55, 0.18, Math.sin(a) * 1.55]}>
          <mesh><sphereGeometry args={[0.14, 10, 8]} /><meshLambertMaterial color="#F4EEE0" /></mesh>
          <Flame p={[0, 0.18, 0]} t={t} k={i} s={0.35} />
        </group>;
      })}
    </group>
  </InkW.Provider>
);

// ================================================================== 7. AUTUMN TRIALS ARENA (Arc 10 & Arc 11)
export const TrialsSet: React.FC<{
  cam: SetCam; t?: number; gateOpenAt?: number; crowdJumpAt?: number; shovelPlanted?: boolean | number; freezeAt?: number;
}> = ({ cam, t = 0, gateOpenAt = 1e9, crowdJumpAt = 1e9, shovelPlanted, freezeAt }) => {
  const tt = freezeAt !== undefined && t > freezeAt ? freezeAt : t;
  const gateLift = ss((tt - gateOpenAt) / 1.0) * 2.5;
  const crowdJump = ss((tt - crowdJumpAt) / 0.25) * 0.35;
  const showPlanted = shovelPlanted === true || (typeof shovelPlanted === "number" && t >= shovelPlanted);

  // Instanced spectator crowd around the arena stands
  const crowdRef = React.useRef<THREE.InstancedMesh>(null);
  const headRef = React.useRef<THREE.InstancedMesh>(null);
  const specs = React.useMemo(() => {
    const pts: { x: number; y: number; z: number; c: string; sc: string }[] = [];
    const TUN = ["#4A6E4E", "#8A5638", "#3E5A8A", "#A8442E", "#6E4A7A", "#C49A52", "#4A7A86", "#7A3A3A"];
    const SK = ["#FFE8D6", "#F4D0B6", "#E2B28A", "#C0885E", "#9C6440"];
    for (let row = 0; row < 4; row++) {
      const rad = 10.6 + row * 1.0, y = 2.0 + row * 0.65;
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        // leave gaps for Judges' awning (north, a~PI), Thorne box, Vane box, West gate (a~-PI/2)
        if (Math.abs(Math.sin(a)) < 0.35 && Math.cos(a) < -0.5) continue;
        if (Math.sin(a) < -0.88 && Math.abs(Math.cos(a)) < 0.35) continue;
        if (rnd(row * 50 + i * 3) < 0.22) continue;
        pts.push({ x: Math.sin(a) * rad, y, z: Math.cos(a) * rad, c: TUN[(i + row * 3) % TUN.length], sc: SK[(i * 7 + row) % SK.length] });
      }
    }
    return pts;
  }, []);
  React.useLayoutEffect(() => {
    if (!crowdRef.current || !headRef.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    specs.forEach((p, i) => {
      const bob = crowdJump * (0.7 + 0.3 * Math.sin(i * 1.7));
      m.compose(new THREE.Vector3(p.x, p.y + 0.32 + bob, p.z), q, new THREE.Vector3(0.46, 0.64, 0.38));
      crowdRef.current!.setMatrixAt(i, m); crowdRef.current!.setColorAt(i, col.set(p.c));
      m.compose(new THREE.Vector3(p.x, p.y + 0.8 + bob, p.z), q, new THREE.Vector3(0.38, 0.38, 0.38));
      headRef.current!.setMatrixAt(i, m); headRef.current!.setColorAt(i, col.set(p.sc));
    });
    crowdRef.current.instanceMatrix.needsUpdate = true; if (crowdRef.current.instanceColor) crowdRef.current.instanceColor.needsUpdate = true;
    headRef.current.instanceMatrix.needsUpdate = true; if (headRef.current.instanceColor) headRef.current.instanceColor.needsUpdate = true;
  }, [specs, crowdJump]);

  return <InkW.Provider value={0.025}>
    <Rig cam={cam} />
    <SkyDome mode="day" />
    <hemisphereLight args={["#FFEED8", "#A8926A", 1.55]} />
    <directionalLight position={[-12, 20, 14]} intensity={1.45} color="#FFF2D6" />
    <fog attach="fog" args={["#D4E2F0", 24, 90]} />

    {/* Circular sandy arena floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><circleGeometry args={[9.8, 64]} /><meshLambertMaterial map={tex("sand", 8, 8)} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}><ringGeometry args={[5.8, 6.0, 64]} /><meshBasicMaterial color="#EFE6D2" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>

    {/* Podium wall + stepped stands (with solid stone risers so zero dark gaps between rows!) */}
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[9.8, 9.8, 1.8, 64, 1, true]} /><meshLambertMaterial map={tex("stone", 30, 2)} color="#E6DCCB" side={THREE.BackSide} /></mesh>
    {[0, 1, 2, 3].map((r) => <group key={r}>
      <mesh position={[0, 1.8 + r * 0.65, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[9.8 + r * 1.0, 10.85 + r * 1.0, 64]} /><meshLambertMaterial color={r % 2 ? "#D8CEBC" : "#CEC4B2"} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.125 + r * 0.65, 0]}>
        <cylinderGeometry args={[10.8 + r * 1.0, 10.8 + r * 1.0, 0.66, 64, 1, true]} /><meshLambertMaterial map={tex("stone", 34 + r * 3, 1)} color={r % 2 ? "#CFC5B4" : "#C5BBA8"} side={THREE.BackSide} /></mesh>
    </group>)}
    <mesh position={[0, 4.8, 0]}><cylinderGeometry args={[14.2, 14.2, 4.2, 64, 1, true]} /><meshLambertMaterial map={tex("stone", 42, 3)} color="#DCD2C0" side={THREE.BackSide} /></mesh>

    {/* Spectators */}
    <instancedMesh ref={crowdRef} args={[undefined, undefined, specs.length]} frustumCulled={false}><cylinderGeometry args={[0.35, 0.5, 1, 8]} /><meshLambertMaterial /></instancedMesh>
    <instancedMesh ref={headRef} args={[undefined, undefined, specs.length]} frustumCulled={false}><sphereGeometry args={[0.5, 10, 8]} /><meshLambertMaterial /></instancedMesh>

    {/* Judges' Awning & Table (North, z = -7.2) */}
    <group position={[0, 0, -7.2]}>
      <TB p={[0, 0.25, 0]} s={[6.2, 0.5, 2.4]} t="stone" k={1.4} c="#DED4C4" />
      <B p={[0, 0.95, 0.5]} s={[4.8, 0.9, 0.85]} c="#6A4228" />
      <B p={[0, 1.42, 0.5]} s={[5.0, 0.08, 0.95]} c="#825232" />
      {[-2.8, 2.8].map((x) => <B key={x} p={[x, 2.2, 0]} s={[0.16, 3.6, 0.16]} c="#5A3A24" />)}
      {Array.from({ length: 8 }, (_, i) => <B key={i} p={[-2.45 + i * 0.7, 4.0, 0.1]} s={[0.7, 0.1, 2.8]} c={i % 2 ? "#A8262E" : "#F4ECE0"} rot={[-0.14, 0, 0]} e={false} />)}
    </group>

    {/* Thorne Noble Box (North-West, elevated y = 1.8) */}
    <group position={[-6.2, 1.8, -6.2]} rotation={[0, 0.65, 0]}>
      <TB p={[0, 0.2, 0]} s={[3.4, 0.4, 1.8]} t="stone" k={1.2} c="#C8C4BC" />
      <B p={[0, 0.85, 0.88]} s={[3.4, 0.9, 0.12]} c="#1E2C56" />
      <B p={[0, 0.85, 0.95]} s={[0.35, 0.85, 0.04]} c="#D8DCE8" e={false} />
    </group>

    {/* Vane VIP Box (North-East, elevated y = 1.8) */}
    <group position={[6.2, 1.8, -6.2]} rotation={[0, -0.65, 0]}>
      <TB p={[0, 0.2, 0]} s={[3.4, 0.4, 1.8]} t="stone" k={1.2} c="#C8C4BC" />
      <B p={[0, 0.85, 0.88]} s={[3.4, 0.9, 0.12]} c="#A8262E" />
      <B p={[0, 0.85, 0.95]} s={[0.35, 0.85, 0.04]} c="#E0B040" e={false} />
    </group>

    {/* West Hound Gate (x = -9.6, z = 0) with liftable iron bars */}
    <group position={[-9.6, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <TB p={[-1.9, 1.6, 0]} s={[0.8, 3.2, 0.9]} t="stone" k={1.2} />
      <TB p={[1.9, 1.6, 0]} s={[0.8, 3.2, 0.9]} t="stone" k={1.2} />
      <TB p={[0, 3.2, 0]} s={[4.6, 0.8, 0.9]} t="stone" k={1.2} />
      <mesh position={[0, 1.4, -0.35]}><planeGeometry args={[3.0, 2.8]} /><meshBasicMaterial color="#141018" /></mesh>
      {/* Liftable portcullis bars */}
      <group position={[0, gateLift, 0.1]}>
        {[-1.2, -0.72, -0.24, 0.24, 0.72, 1.2].map((x) => <B key={x} p={[x, 1.4, 0]} s={[0.09, 2.75, 0.09]} c="#2A262E" e={false} />)}
        <B p={[0, 0.2, 0]} s={[2.9, 0.12, 0.12]} c="#2A262E" e={false} />
        <B p={[0, 2.4, 0]} s={[2.9, 0.12, 0.12]} c="#2A262E" e={false} />
      </group>
    </group>

    {/* Optional planted cracked shovel standing upright in the sand (Arc 11) */}
    {showPlanted && <group position={[0.45, 0.65, 0.15]} rotation={[0.04, 0.1, -0.05]}>
      <C p={[0, 0.22, 0]} r={0.032} h={1.35} c="#8A5E36" />
      <B p={[0, 0.9, 0]} s={[0.22, 0.05, 0.05]} c="#8A5E36" />
      <B p={[0, -0.45, 0]} s={[0.26, 0.34, 0.04]} c="#8A92A0" />
    </group>}

    {/* Autumn leaves drifting across the arena */}
    {Array.from({ length: 24 }, (_, k) => {
      const u = (tt * 0.14 + rnd(k * 3)) % 1;
      return <mesh key={"al" + k} position={[-9 + u * 18, 0.8 + Math.abs(Math.sin(u * 8 + k)) * 3.5, (rnd(k * 7) - 0.5) * 14]} rotation={[tt * 2 + k, tt + k, 0]}>
        <planeGeometry args={[0.16, 0.1]} /><meshLambertMaterial color={k % 3 === 0 ? "#D87A2E" : k % 3 === 1 ? "#E2B23E" : "#B8522E"} side={THREE.DoubleSide} /></mesh>;
    })}
  </InkW.Provider>;
};

// Register all 7 custom sets into engine's EXTRA_SETS registry!
EXTRA_SETS.cem_ag = CemeteryAgSet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.pit = PitSet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.academy = AcademySet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.kennels = KennelsSet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.courtyard = CourtyardSet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.ossuary = OssuarySet as unknown as (typeof EXTRA_SETS)[string];
EXTRA_SETS.trials = TrialsSet as unknown as (typeof EXTRA_SETS)[string];
