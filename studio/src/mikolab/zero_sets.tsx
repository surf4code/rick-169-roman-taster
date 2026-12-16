import React from "react";
import * as THREE from "three";
import { Rig, SetCam, LightDecal } from "./sets";
import { B, C, Emit, Leaded, InkW, Puff, Tree, rnd, Roof } from "./tudor";
import { House } from "./tudor3";
import { SetLights, useRig, decalK } from "./lightrig";

/**
 * ZERO (Hollowmere) sets, same conventions as the Tudor sets: floor y = 0, back of the acting area z = 0 (or the hall wall),
 * people at z ~1..5, camera z 7..12; unity ambient when no rig, painted light on top.
 *  - CemeterySet:     the flash-forward. Moonlit (cold blue/silver - NO red before 13:30), rolling ground, gravestones, bare trees,
 *                     a low mound in the middle for the boy, and a field of thousands of kneeling skeleton cut-outs ("a million")
 *  - TownSet:         Hollowmere by day: graveyard strip in front (the town is built on it), street of timber houses, Nell's bakery,
 *                     the square, the Bone Rite hall with its clock tower (animated clock + doors)
 *  - BoneHallSet:     inside the Bone Rite hall: stone floor, carved skull relief, torches, banners, altar + frost staff, floor crack
 *  - MarrowGardenSet: the Marrow cottage garden by day (stone cottage wall, door, window, vegetable rows, fence, apple tree)
 */
type V3 = [number, number, number];

// ------------------------------------------------------------------ kneeling skeleton cut-out (canvas sprite) for the far field
const skelTex = (front: boolean) => {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 96;
  const g = cv.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  const bone = "#E4E0D2", ink = "#1a1830";
  const stroke = (w: number, c: string, f: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  const body = (w: number, c: string) => {
    stroke(w, c, () => { g.moveTo(32, 30); g.lineTo(32, 60); });                       // spine
    stroke(w, c, () => { g.moveTo(20, 36); g.lineTo(44, 36); });                       // shoulders
    stroke(w, c, () => { g.moveTo(20, 36); g.lineTo(18, 52); g.lineTo(28, 60); });      // arms folded to the lap
    stroke(w, c, () => { g.moveTo(44, 36); g.lineTo(46, 52); g.lineTo(36, 60); });
    stroke(w, c, () => { g.moveTo(24, 62); g.lineTo(40, 62); });                       // pelvis
    stroke(w, c, () => { g.moveTo(26, 63); g.lineTo(22, 80); g.lineTo(34, 86); });      // kneeling legs (shins on the ground)
    stroke(w, c, () => { g.moveTo(38, 63); g.lineTo(42, 80); g.lineTo(52, 86); });
    for (const y of [41, 46, 51]) stroke(w * 0.7, c, () => { g.moveTo(24, y); g.quadraticCurveTo(32, y + 3, 40, y); });
  };
  body(9, ink); body(5, bone);
  g.fillStyle = ink; g.beginPath(); g.ellipse(32, front ? 20 : 19, 11, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = bone; g.beginPath(); g.ellipse(32, front ? 20 : 19, 8.5, 9.5, 0, 0, Math.PI * 2); g.fill();
  if (front) { g.fillStyle = "#1a1830"; g.beginPath(); g.ellipse(28, 20, 2.6, 3, 0, 0, Math.PI * 2); g.ellipse(36, 20, 2.6, 3, 0, 0, Math.PI * 2); g.fill(); g.fillRect(29, 26, 6, 1.6); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** height of the cemetery ground (gentle waves, rising into hills far back) */
const hillY = (x: number, z: number) => 0.18 * Math.sin(x * 0.35 + 1.3) * Math.cos(z * 0.28) + (z < -16 ? Math.min(6, Math.pow((-z - 16) * 0.12, 1.5)) : 0) + (Math.abs(x) > 26 ? (Math.abs(x) - 26) * 0.35 : 0);
const moundY = (x: number, z: number) => { const d = Math.hypot(x, (z + 1) * 1.1); return d < 2.4 ? 0.5 * (1 - (d / 2.4) ** 2) : 0; };
export const cemY = (x: number, z: number) => hillY(x, z) + moundY(x, z);

const Inst: React.FC<{ list: number[][]; tex: THREE.Texture; t: number }> = ({ list, tex, t }) => {
    const ref = React.useRef<THREE.InstancedMesh>(null);
    React.useLayoutEffect(() => {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((p, i) => { e.set(0, 0, 0.04 * Math.sin(t * 1.1 + p[4] * 9)); q.setFromEuler(e); m.compose(new THREE.Vector3(p[0], p[1] + 0.48 * p[3], p[2]), q, new THREE.Vector3(0.64 * p[3], 0.96 * p[3], 1)); ref.current!.setMatrixAt(i, m); });
      ref.current!.instanceMatrix.needsUpdate = true;
    });
    return <instancedMesh ref={ref} args={[undefined, undefined, list.length]} frustumCulled={false}><planeGeometry args={[1, 1]} /><meshLambertMaterial map={tex} transparent alphaTest={0.4} side={THREE.DoubleSide} /></instancedMesh>;
  };
const SkelField: React.FC<{ t: number; n?: number }> = ({ t, n = 2600 }) => {
  const texF = React.useMemo(() => skelTex(true), []), texB = React.useMemo(() => skelTex(false), []);
  const pts = React.useMemo(() => {
    const front: number[][] = [], back: number[][] = [];
    for (let i = 0; i < n; i++) {
      // rings around the mound: dense near, sparse far, an aisle for the camera in front (x ~ 0, z > 3)
      const a = rnd(i * 3 + 1) * Math.PI * 2, rr = 2.9 + Math.pow(rnd(i * 7 + 2), 0.75) * 58;
      const x = Math.cos(a) * rr * 1.15, z = -1 + Math.sin(a) * rr * 0.9;
      if (z > 3 && Math.abs(x) < 1.4) continue;
      if (z > 16) continue;
      const s = 0.95 + rnd(i * 11) * 0.2;
      (z > -1 ? back : front).push([x, cemY(x, z), z, s, rnd(i * 13)]);
    }
    return { front, back };
  }, [n]);
  return <><Inst list={pts.front} tex={texF} t={t} /><Inst list={pts.back} tex={texB} t={t} /></>;
};
const Grave: React.FC<{ p: V3; k: number; e?: boolean; c?: string }> = ({ p, k, e = true, c }) => {
  const col = c ?? ["#7E8898", "#8A92A0", "#6E7888", "#949AA6"][k % 4], tilt = (rnd(k * 5) - 0.5) * 0.22, kind = k % 5;
  return (
    <group position={p} rotation={[0, (rnd(k * 9) - 0.5) * 0.3, tilt]}>
      {kind === 4 ? <><B p={[0, 0.55, 0]} s={[0.14, 1.1, 0.14]} c={col} e={e} /><B p={[0, 0.78, 0]} s={[0.6, 0.14, 0.14]} c={col} e={e} /></>
        : <><B p={[0, 0.36, 0]} s={[0.56, 0.72, 0.14]} c={col} e={e} />{kind !== 2 && <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.14, 18, 1, false, 0, Math.PI]} /><meshLambertMaterial color={col} /></mesh>}</>}
    </group>
  );
};
const DeadTree: React.FC<{ p: V3; k: number; sc?: number; c?: string }> = ({ p, k, sc = 1, c = "#22243a" }) => (
  <group position={p} scale={sc}>
    <C p={[0, 1.4, 0]} r={0.2} r2={0.12} h={2.8} c={c} e={false} />
    {[0, 1, 2, 3, 4].map((i) => { const a = (i - 2) * 0.55 + (rnd(k * 7 + i) - 0.5) * 0.3, y = 1.8 + i * 0.28, L = 1.3 - i * 0.12;
      return <mesh key={i} position={[Math.sin(a) * L * 0.5, y + Math.cos(a) * L * 0.5, 0]} rotation={[0, 0, -a]}><cylinderGeometry args={[0.03, 0.08, L, 6]} /><meshLambertMaterial color={c} /></mesh>; })}
  </group>
);
const FogBand: React.FC<{ z: number; y: number; w: number; t: number; k: number; o?: number; c?: string }> = ({ z, y, w, t, k, o = 0.22, c = "#9AAEE0" }) => {
  const tex = React.useMemo(() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d")!; g.filter = "blur(10px)";
    for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(20 + i * 28, 34 + Math.sin(i * 2.1) * 6, 30, 12, 0, 0, Math.PI * 2); g.fill(); }
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; return tx; }, []);
  tex.offset.x = (t * 0.012 + k * 0.3) % 1;
  return <mesh position={[0, y, z]}><planeGeometry args={[w, 1.6, 8, 1]} /><meshBasicMaterial map={tex} color={c} transparent opacity={o} depthWrite={false} toneMapped={false} /></mesh>;
};

export const CemeterySet: React.FC<{ cam: SetCam; t?: number; field?: boolean }> = ({ cam, t = 0, field = true }) => {
  const geo = React.useMemo(() => { const g = new THREE.PlaneGeometry(140, 120, 120, 100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -30);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, cemY(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g; }, []);
  const graves = React.useMemo(() => Array.from({ length: 170 }, (_, k) => { const x = (rnd(k * 3 + 7) - 0.5) * 50, z = 10 - rnd(k * 5 + 3) * 44; return [x, z] as [number, number]; })
    .filter(([x, z]) => Math.hypot(x, z + 1) > 3.2 && !(z > 2 && Math.abs(x) < 1.8)), []);
  return (
    <InkW.Provider value={0.02}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.55} color="#aebcff" /></SetLights>
      <color attach="background" args={["#0e1430"]} />
      {/* the moon: cold silver-blue, never red */}
      <mesh position={[-10, 16, -95]}><circleGeometry args={[4.6, 48]} /><meshBasicMaterial color="#E8EEFF" toneMapped={false} fog={false} /></mesh>
      <mesh position={[-10, 16, -95.3]}><circleGeometry args={[9.5, 48]} /><meshBasicMaterial color="#6E84C8" transparent opacity={0.25} toneMapped={false} fog={false} /></mesh>
      <mesh geometry={geo}><meshLambertMaterial color="#2E3C4E" /></mesh>
      {/* the mound the boy stands on: worn earth + a few stones */}
      <mesh position={[0, 0.02, -1]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.3, 40]} /><meshLambertMaterial color="#3E4656" transparent opacity={0.6} /></mesh>
      {graves.map(([x, z], k) => <Grave key={k} p={[x, cemY(x, z), z]} k={k} e={z > -14} />)}
      {/* a broken stone crown behind the mound (Stone One), iron fence posts, bare trees */}
      <group position={[0, cemY(0, -4.5), -4.5]}><B p={[0, 1.0, 0]} s={[1.3, 2.0, 0.5]} c="#6A7284" />{[-0.5, -0.17, 0.17, 0.5].map((x, i) => <B key={i} p={[x, 2.2 - (i % 2) * 0.12, 0]} s={[0.22, 0.4, 0.5]} c="#6A7284" />)}</group>
      {Array.from({ length: 24 }, (_, k) => { const x = -23 + k * 2; return <B key={"fp" + k} p={[x, cemY(x, 12) + 0.6, 12]} s={[0.07, 1.2, 0.07]} c="#1a1c2a" e={false} />; })}
      <B p={[0, cemY(0, 12) + 1.1, 12]} s={[48, 0.06, 0.06]} c="#1a1c2a" e={false} />
      {[[-11, -9, 1.3], [12, -12, 1.5], [-20, -24, 2], [19, -30, 2.2], [-6, -34, 1.8], [7, 4, 1.1]].map(([x, z, s], k) => <DeadTree key={"dt" + k} p={[x, cemY(x, z), z]} k={k} sc={s} />)}
      {field && <SkelField t={t} />}
      {[-6, -14, -24, 4].map((z, k) => <FogBand key={"fg" + k} z={z} y={cemY(0, z) + 0.45} w={90} t={t} k={k} o={k === 3 ? 0.12 : 0.2} />)}
      <LightDecal p={[0, cemY(0, -1) + 0.03, -1]} size={[5, 5]} color={[170, 196, 255]} strength={0.35 * decalK(useRig())} kind="patch" rot={[-Math.PI / 2, 0, 0]} />
    </InkW.Provider>
  );
};

// ------------------------------------------------------------------ Hollowmere by day
const SKY_DAY = ["#6a9ad8", "#86b0e0", "#a6c6ea", "#cfe0f2"];
const Sky: React.FC = () => useRig()?.sky ? null : <>{SKY_DAY.map((c, k) => <mesh key={k} position={[0, 34 - k * 9, -120]}><planeGeometry args={[420, 9.4, 120, 16]} /><meshBasicMaterial color={c} /></mesh>)}</>;
const Flat: React.FC<{ p: V3; s: [number, number]; c: string }> = ({ p, s, c }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={p}><planeGeometry args={[s[0], s[1], Math.max(1, Math.ceil(s[0] / 0.8)), Math.max(1, Math.ceil(s[1] / 0.8))]} /><meshLambertMaterial color={c} /></mesh>
);
const textTex = (lines: string[], w = 512, h = 128, bg = "#3a2416", fg = "#F2D58A", font = 64) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.font = `bold ${font}px Poppins, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * font * 1.05));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const Sign: React.FC<{ p: V3; s: [number, number]; lines: string[]; rotY?: number; font?: number }> = ({ p, s, lines, rotY = 0, font }) => {
  const tex = React.useMemo(() => textTex(lines, 512, Math.round(512 * s[1] / s[0]), undefined, undefined, font), [lines.join("|"), s[0], s[1], font]);
  return <group position={p} rotation={[0, rotY, 0]}><mesh position={[0, 0, -0.03]}><boxGeometry args={[s[0] + 0.08, s[1] + 0.08, 0.05]} /><meshLambertMaterial color="#1c100c" /></mesh><mesh><planeGeometry args={s} /><meshLambertMaterial map={tex} /></mesh></group>;
};
/** the Bone Rite hall facade + clock tower. clock = hours (float), doors 0..1 open */
const HallFront: React.FC<{ z: number; clock: number; doors: number }> = ({ z, clock, doors }) => {
  const stone = "#B8B0A2", stone2 = "#A49C8E", hA = ((clock % 12) / 12) * Math.PI * 2, mA = ((clock % 1)) * Math.PI * 2;
  return (
    <group position={[0, 0, z]}>
      <B p={[0, 3.5, 0]} s={[13, 7, 2]} c={stone} />
      <Roof p={[0, 7, 0]} w={13.4} d={2.8} h={1.6} c="#4E566A" />
      {[-5.2, -3, 3, 5.2].map((x) => <group key={x}><Leaded p={[x, 4.2, 1.02]} w={1.0} h={2.0} glow="#E8D8A8" /><B p={[x, 5.45, 1.02]} s={[1.2, 0.2, 0.1]} c={stone2} e={false} /></group>)}
      {/* grand doors (two leaves swing open into a warm torch-lit inside) + carved skull keystone */}
      <B p={[0, 2.0, 1.05]} s={[3.4, 4.0, 0.12]} c={stone2} />
      <mesh position={[0, 1.7, 1.12]}><planeGeometry args={[2.6, 3.4]} /><meshBasicMaterial color="#FFB868" toneMapped={false} /></mesh>
      {[-1, 1].map((sd) => <group key={sd} position={[sd * 1.3, 1.7, 1.15]} rotation={[0, sd * doors * 1.6, 0]}><B p={[-sd * 0.65, 0, 0]} s={[1.3, 3.4, 0.1]} c="#5A3A26" />
        {[0.9, -0.9].map((y) => <B key={y} p={[-sd * 0.65, y, 0.06]} s={[1.2, 0.1, 0.03]} c="#2a1e18" e={false} />)}<mesh position={[-sd * 1.05, 0, 0.08]}><torusGeometry args={[0.11, 0.025, 6, 16]} /><meshLambertMaterial color="#8a7a5a" /></mesh></group>)}
      <group position={[0, 3.85, 1.13]}><mesh><circleGeometry args={[0.34, 24]} /><meshLambertMaterial color="#E6E0D0" /></mesh>{[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.03, 0.01]}><circleGeometry args={[0.07, 12]} /><meshBasicMaterial color="#1c1424" /></mesh>)}</group>
      {/* steps */}
      {[0, 1, 2].map((i) => <B key={i} p={[0, 0.1 + i * 0.2, 1.6 + 0.8 - i * 0.35]} s={[5 - i * 0.5, 0.2, 1.0]} c={stone2} />)}
      {/* clock tower */}
      <B p={[0, 10.5, -0.2]} s={[3.2, 7, 3.2]} c={stone} />
      <B p={[0, 14.1, -0.2]} s={[3.6, 0.3, 3.6]} c={stone2} />
      <mesh position={[0, 16.0, -0.2]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.5, 3.6, 4]} /><meshLambertMaterial color="#4E566A" /></mesh>
      <group position={[0, 11.6, 1.42]}>
        <mesh><circleGeometry args={[1.15, 40]} /><meshLambertMaterial color="#F2ECDA" /></mesh>
        <mesh position={[0, 0, -0.01]}><circleGeometry args={[1.28, 40]} /><meshLambertMaterial color="#2a2030" /></mesh>
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0.01]} rotation={[0, 0, -a]}><planeGeometry args={[0.07, i % 3 ? 0.14 : 0.26]} /><meshBasicMaterial color="#2a2030" /></mesh>; })}
        <mesh position={[Math.sin(hA) * 0.28, Math.cos(hA) * 0.28, 0.02]} rotation={[0, 0, -hA]}><planeGeometry args={[0.1, 0.6]} /><meshBasicMaterial color="#1c1424" /></mesh>
        <mesh position={[Math.sin(mA) * 0.42, Math.cos(mA) * 0.42, 0.03]} rotation={[0, 0, -mA]}><planeGeometry args={[0.06, 0.86]} /><meshBasicMaterial color="#1c1424" /></mesh>
        <mesh position={[0, 0, 0.04]}><circleGeometry args={[0.07, 12]} /><meshBasicMaterial color="#C9A24A" /></mesh>
      </group>
      <mesh position={[0, 9.3, 1.42]}><planeGeometry args={[1.0, 1.4]} /><meshBasicMaterial color="#2a2030" /></mesh>
      {/* bone banners */}
      {[-6.0, 6.0].map((x) => <group key={"bn" + x}><B p={[x, 4.4, 1.06]} s={[1.0, 3.0, 0.04]} c="#2C3E6E" e={false} />
        <mesh position={[x, 4.7, 1.09]}><circleGeometry args={[0.24, 18]} /><meshBasicMaterial color="#EAE4D2" /></mesh>
        <B p={[x, 4.1, 1.09]} s={[0.55, 0.1, 0.02]} c="#EAE4D2" e={false} rot={[0, 0, 0.6]} /><B p={[x, 4.1, 1.09]} s={[0.55, 0.1, 0.02]} c="#EAE4D2" e={false} rot={[0, 0, -0.6]} /></group>)}
    </group>
  );
};
const Smoke: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => (
  <>{[0, 1, 2, 3].map((i) => { const u = ((t * 0.18 + i / 4 + k * 0.37) % 1); return <mesh key={i} position={[p[0] + u * 0.9 + Math.sin(u * 6 + k) * 0.2, p[1] + u * 2.6, p[2]]} scale={0.25 + u * 0.55}>
    <sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#E8E6EE" transparent opacity={0.55 * (1 - u)} depthWrite={false} /></mesh>; })}</>
);
export const TownSet: React.FC<{ cam: SetCam; t?: number; clock?: number; clockAt?: [number, number, number, number]; doors?: [number, number]; graves?: boolean }> = ({ cam, t = 0, clock = 11.85, clockAt, doors, graves = true }) => {
  // clock: a fixed time, or clockAt = [h0, h1, T0, T1] (absolute seconds): the minute hand sweeps to h1 and stops there (the ox is never late)
  const ck = clockAt ? clockAt[0] + (clockAt[1] - clockAt[0]) * Math.min(1, Math.max(0, (t - clockAt[2]) / (clockAt[3] - clockAt[2]))) : clock;
  const dr = doors ? Math.min(1, Math.max(0, (t - doors[0]) / doors[1])) : 0;
  return (
  <InkW.Provider value={0.03}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.9} color="#fff2e6" /></SetLights>
    <color attach="background" args={[SKY_DAY[0]]} />
    <Sky />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}><planeGeometry args={[260, 220, 110, 100]} /><meshLambertMaterial color="#7E8A62" /></mesh>
    {/* the cobbled street + square */}
    <Flat p={[0, 0.008, -6]} s={[8, 30]} c="#9a9488" />
    <Flat p={[0, 0.009, -20]} s={[20, 12]} c="#a29c90" />
    {Array.from({ length: 110 }, (_, k) => <mesh key={"cb" + k} rotation={[-Math.PI / 2, 0, 0]} position={[(rnd(k * 3) - 0.5) * (k < 70 ? 7.4 : 18), 0.012, k < 70 ? 7 - rnd(k * 7) * 26 : -15 - rnd(k * 7) * 10]}><circleGeometry args={[0.12 + rnd(k) * 0.06, 7]} /><meshLambertMaterial color={k % 2 ? "#7a746a" : "#aaa498"} /></mesh>)}
    {/* the graveyard the town stands on: in front of the first houses, behind a low wall */}
    {graves && <group>
      <Flat p={[0, 0.006, 13]} s={[40, 9]} c="#6E7A56" />
      {Array.from({ length: 46 }, (_, k) => { const x = (rnd(k * 5 + 1) - 0.5) * 30, z = 9.6 + rnd(k * 3 + 2) * 7; return Math.abs(x) < 1.3 ? null : <Grave key={"g" + k} p={[x, 0, z]} k={k} />; })}
      {[-1, 1].map((sd) => <B key={"wl" + sd} p={[sd * 9.5, 0.4, 8.8]} s={[16, 0.8, 0.45]} c="#8E8676" />)}
      {[-1, 1].map((sd) => <B key={"gp" + sd} p={[sd * 1.4, 0.8, 8.8]} s={[0.5, 1.6, 0.5]} c="#8E8676" />)}
    </group>}
    {/* street of timber houses; the 2nd house on the left is NELL'S BAKERY */}
    {Array.from({ length: 4 }, (_, k) => <House key={"hl" + k} p={[-5.5, 0, 5 - k * 4.6]} w={4.4} side={-1} k={k} />)}
    {Array.from({ length: 4 }, (_, k) => <House key={"hr" + k} p={[5.5, 0, 5 - k * 4.6 - 1.2]} w={4.4} side={1} k={k + 2} />)}
    <group>{/* bakery front: sign, warm window, loaves on the sill, an awning */}
      <Sign p={[-3.9, 2.75, 0.4]} s={[1.9, 0.55]} lines={["NELL'S BAKERY"]} rotY={Math.PI / 2} font={56} />
      <mesh position={[-3.95, 1.45, 1.5]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.5, 1.0]} /><meshBasicMaterial color="#FFCB7A" toneMapped={false} /></mesh>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-3.75, 1.0, 1.0 + i * 0.32]} scale={[0.14, 0.09, 0.13]}><sphereGeometry args={[1, 12, 8]} /><meshLambertMaterial color="#C8904A" /></mesh>)}
      <B p={[-3.8, 0.9, 1.5]} s={[0.3, 0.08, 1.6]} c="#6a4a30" />
      <Smoke p={[-6.0, 8.2, 0.4]} t={t} k={1} />
    </group>
    <Smoke p={[6.2, 8.2, -6]} t={t} k={2} /><Smoke p={[-6.2, 8.2, -9]} t={t} k={3} />
    {/* bunting across the street: bone-white and blue */}
    {[3, -3, -9].map((z, k) => <group key={"bu" + k}>
      <mesh position={[0, 5.2 + Math.sin(t * 2 + k) * 0.04, z]}><planeGeometry args={[8.5, 0.04, 12, 1]} /><meshBasicMaterial color="#2a1a14" /></mesh>
      {Array.from({ length: 8 }, (_, j) => <mesh key={j} position={[-3.7 + j * 1.05, 4.95, z]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.26, 3]} /><meshBasicMaterial color={j % 2 ? "#EAE4D2" : "#3A5A9A"} side={2} /></mesh>)}</group>)}
    {/* the square: two more houses each side, a well, then the Bone Rite hall + clock tower */}
    {[-16, -21].map((z, k) => <House key={"sl" + k} p={[-10.5, 0, z]} w={4.4} side={-1} k={k + 1} />)}
    {[-16, -21].map((z, k) => <House key={"sr" + k} p={[10.5, 0, z]} w={4.4} side={1} k={k + 3} />)}
    <group position={[-3.2, 0, -17]}><C p={[0, 0.45, 0]} r={0.6} h={0.9} c="#a89a86" seg={16} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.91, 0]}><circleGeometry args={[0.48, 16]} /><meshBasicMaterial color="#2a2a30" /></mesh>
      {[-0.55, 0.55].map((x) => <B key={x} p={[x, 1.4, 0]} s={[0.1, 1.1, 0.1]} c="#5a3e2a" />)}<B p={[0, 1.95, 0]} s={[1.3, 0.1, 0.1]} c="#5a3e2a" /><mesh position={[0, 2.25, 0]}><coneGeometry args={[0.95, 0.6, 4]} /><meshLambertMaterial color="#6a3e30" /></mesh></group>
    <HallFront z={-26} clock={ck} doors={dr} />
    {/* hills + trees around the town */}
    {[-30, -18, 18, 30].map((x, k) => <Puff key={"hl" + k} p={[x, -2, -60]} s={[16, 9, 8]} c={k % 2 ? "#6E8A5E" : "#7A9468"} />)}
    {[[-9, -34], [9, -36], [-14, -30], [14, -31], [-12, 3], [12, -2]].map(([x, z], k) => <Tree key={"tr" + k} p={[x, 0, z]} k={k} sc={1.2} />)}
  </InkW.Provider>
  );
};

// ------------------------------------------------------------------ the Bone Rite hall (inside)
const Torch: React.FC<{ p: V3; t: number; k: number }> = ({ p, t, k }) => {
  const f = 1 + 0.12 * Math.sin(t * 11 + k * 2) + 0.07 * Math.sin(t * 23 + k);
  return <group position={p}><C p={[0, -0.35, 0]} r={0.05} r2={0.09} h={0.7} c="#4a3020" e={false} />
    <mesh position={[0, 0.12, 0]} scale={[0.16 * f, 0.3 * f, 0.16]}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#FFB050" toneMapped={false} /></mesh>
    <mesh position={[0, 0.1, 0.02]} scale={[0.08 * f, 0.16 * f, 0.08]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#FFF2C0" toneMapped={false} /></mesh></group>;
};
export const BoneHallSet: React.FC<{ cam: SetCam; t?: number; crack?: [number, number]; staff?: boolean }> = ({ cam, t = 0, crack, staff = true }) => {
  const stone = "#8A8292", stone2 = "#746C7E", dk = decalK(useRig());
  const ck = crack ? Math.min(1, Math.max(0, (t - crack[0]) / crack[1])) : 0;
  // jagged crack lines across the floor in front of the altar (grow with ck), glowing pale blue from below
  const cracks = React.useMemo(() => { const out: [number, number, number, number][] = []; for (let b = 0; b < 5; b++) { let x = 0, z = 2.2, a = Math.PI / 2 + (b - 2) * 0.6;
    for (let i = 0; i < 7; i++) { const L = 0.45 + rnd(b * 17 + i) * 0.4, na = a + (rnd(b * 31 + i) - 0.5) * 0.9, x2 = x + Math.cos(na) * L, z2 = z - Math.sin(na) * L * -1; out.push([x, z, x2, z2]); x = x2; z = z2; } } return out; }, []);
  return (
    <>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.6} color="#c8c0e0" /></SetLights>
      <color attach="background" args={["#2a2634"]} />
      <InkW.Provider value={0.02}>
      {/* floor of big stone flags */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 7]}><planeGeometry args={[13, 14, 26, 28]} /><meshLambertMaterial color="#5E5866" /></mesh>
      {Array.from({ length: 9 }, (_, i) => <B key={"fz" + i} p={[0, 0.004, 0.8 + i * 1.5]} s={[13, 0.005, 0.03]} c="#3a3444" e={false} />)}
      {Array.from({ length: 8 }, (_, i) => <B key={"fx" + i} p={[-5.6 + i * 1.6, 0.004, 7]} s={[0.03, 0.005, 14]} c="#3a3444" e={false} />)}
      {/* walls, ceiling beams */}
      <B p={[0, 4.5, -0.05]} s={[13, 9, 0.1]} c={stone} e={false} />
      {[-1, 1].map((sd) => <B key={"sw" + sd} p={[sd * 6.5, 4.5, 7]} s={[0.1, 9, 14]} c={stone} e={false} />)}
      <B p={[0, 9.05, 7]} s={[13, 0.1, 14]} c="#3a3444" e={false} />
      {[2, 5.5, 9, 12.5].map((z) => <B key={"bm" + z} p={[0, 8.6, z]} s={[13, 0.5, 0.4]} c="#3e3228" e={false} />)}
      <B p={[0, 4.5, 14]} s={[13, 9, 0.1]} c={stone} e={false} />
      {/* pillars along the sides */}
      {[-1, 1].map((sd) => [3.2, 6.8, 10.4].map((z) => <group key={"pl" + sd + z}><B p={[sd * 5.3, 4.2, z]} s={[0.7, 8.4, 0.7]} c={stone2} /><B p={[sd * 5.3, 0.2, z]} s={[0.95, 0.4, 0.95]} c={stone2} /></group>))}
      {/* the carved skull relief over the altar + a tall window of cold light */}
      <group position={[0, 5.6, 0.06]}>
        <mesh><circleGeometry args={[1.35, 40]} /><meshLambertMaterial color="#C8C0B0" /></mesh>
        <mesh position={[0, -1.25, 0]}><planeGeometry args={[1.2, 0.8]} /><meshLambertMaterial color="#C8C0B0" /></mesh>
        {[-0.48, 0.48].map((x) => <mesh key={x} position={[x, 0.0, 0.01]}><circleGeometry args={[0.34, 24]} /><meshBasicMaterial color="#1c1424" /></mesh>)}
        <mesh position={[0, -0.55, 0.01]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.16, 3]} /><meshBasicMaterial color="#1c1424" /></mesh>
        {[-0.36, -0.12, 0.12, 0.36].map((x) => <mesh key={x} position={[x, -1.3, 0.01]}><planeGeometry args={[0.16, 0.34]} /><meshBasicMaterial color="#8A8070" /></mesh>)}
      </group>
      <Emit p={[-3.4, 6.6, 0.06]} s={[0.9, 2.6]} c="#9EB4E8" /><Emit p={[3.4, 6.6, 0.06]} s={[0.9, 2.6]} c="#9EB4E8" />
      {/* banners: Vane crimson+gold, Thorne navy+silver */}
      {[[-4.2, "#7A1E2A", "#D8AC3C"], [4.2, "#22305A", "#C8D0E0"]].map(([x, c, a]) => <group key={String(x)}><B p={[x as number, 3.6, 0.1]} s={[1.3, 3.4, 0.04]} c={c as string} e={false} />
        <mesh position={[x as number, 4.0, 0.13]}><circleGeometry args={[0.32, 20]} /><meshBasicMaterial color={a as string} /></mesh></group>)}
      {/* the altar stone + the frost staff lying on it */}
      <B p={[0, 0.55, 1.2]} s={[2.2, 1.1, 1.0]} c="#9A92A4" />
      <B p={[0, 1.14, 1.2]} s={[2.4, 0.08, 1.1]} c="#B0A8B8" />
      {staff && <group position={[0, 1.24, 1.25]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
        <mesh><cylinderGeometry args={[0.04, 0.05, 1.9, 10]} /><meshLambertMaterial color="#EEE6D4" /></mesh>
        {[-0.5, 0, 0.5].map((y) => <mesh key={y} position={[0, y, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.07, 10, 8]} /><meshLambertMaterial color="#F6F0E2" /></mesh>)}
        <mesh position={[0, 1.08, 0]}><octahedronGeometry args={[0.13]} /><meshBasicMaterial color="#BEE8FF" toneMapped={false} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => { const a = t * 1.5 + i; return <mesh key={i} position={[Math.cos(a) * 0.18, 1.08 + Math.sin(a * 1.3) * 0.15, Math.sin(a) * 0.18]}><sphereGeometry args={[0.015, 6, 4]} /><meshBasicMaterial color="#FFFFFF" toneMapped={false} /></mesh>; })}
      </group>}
      {/* torches on the side walls */}
      {[-1, 1].map((sd) => [1.5, 5, 8.5].map((z, k) => <Torch key={"tc" + sd + z} p={[sd * 6.2, 3.1, z]} t={t} k={k + (sd > 0 ? 3 : 0)} />))}
      {[-1, 1].map((sd) => [1.5, 5, 8.5].map((z) => <LightDecal key={"tl" + sd + z} p={[sd * 6.43, 3.0, z]} size={[2.4, 2.8]} color={[255, 176, 96]} strength={0.5 * dk} kind="cone" rot={[0, -sd * Math.PI / 2, 0]} />))}
      {/* tiered stone benches along both sides (the crowd stands on them) */}
      {[-1, 1].map((sd) => [0, 1].map((i) => <B key={"bn" + sd + i} p={[sd * (4.45 + i * 0.7), 0.2 + i * 0.4, 8]} s={[0.7, 0.4 + i * 0.8, 9]} c="#6A6274" />))}
      {/* the crack */}
      {ck > 0 && cracks.map(([x1, z1, x2, z2], i) => { const lim = ck * 7, j = i % 7; if (j > lim) return null; const u = Math.min(1, lim - j); const ex = x1 + (x2 - x1) * u, ez = z1 + (z2 - z1) * u;
        const L = Math.hypot(ex - x1, ez - z1), a = Math.atan2(ez - z1, ex - x1);
        return <group key={"ck" + i}><mesh position={[(x1 + ex) / 2, 0.012, (z1 + ez) / 2]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[L + 0.05, 0.13 - j * 0.012]} /><meshBasicMaterial color="#0e0c16" /></mesh>
          <mesh position={[(x1 + ex) / 2, 0.016, (z1 + ez) / 2]} rotation={[-Math.PI / 2, 0, -a]}><planeGeometry args={[L, 0.04]} /><meshBasicMaterial color="#9ED8FF" toneMapped={false} /></mesh></group>; })}
      {ck > 0 && <LightDecal p={[0, 0.02, 3.3]} size={[5, 4]} color={[150, 210, 255]} strength={0.5 * ck * dk} kind="patch" rot={[-Math.PI / 2, 0, 0]} />}
      </InkW.Provider>
    </>
  );
};

// ------------------------------------------------------------------ the Marrow cottage garden (day)
export const MarrowGardenSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => (
  <InkW.Provider value={0.025}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.9} color="#fff2e6" /></SetLights>
    <color attach="background" args={[SKY_DAY[0]]} />
    <Sky />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}><planeGeometry args={[200, 160, 90, 80]} /><meshLambertMaterial color="#7E9A5E" /></mesh>
    {/* the stone cottage: wall, door, window with shutters, thatch-brown roof */}
    <B p={[-1, 1.6, -0.6]} s={[9, 3.2, 1.2]} c="#B8AE9A" />
    {Array.from({ length: 22 }, (_, k) => <B key={"st" + k} p={[-5 + rnd(k * 3) * 8, 0.3 + rnd(k * 7) * 2.6, 0.02]} s={[0.5 + rnd(k) * 0.3, 0.25, 0.02]} c="#A49A86" e={false} />)}
    <Roof p={[-1, 3.2, -0.6]} w={9.4} d={2.6} h={1.8} c="#7A5A3A" />
    <mesh position={[-2.6, 1.05, 0.02]}><planeGeometry args={[1.0, 2.1, 2, 3]} /><meshLambertMaterial color="#5A3A26" /></mesh>
    <Leaded p={[0.6, 1.8, 0.03]} w={1.1} h={0.9} glow="#F2E2B0" />
    {[-1, 1].map((sd) => <B key={sd} p={[0.6 + sd * 0.78, 1.8, 0.04]} s={[0.36, 1.0, 0.04]} c="#3E5A6A" e={false} />)}
    <C p={[2.6, 3.9, -0.6]} r={0.3} h={1.4} c="#8E8474" />
    {/* garden: path, vegetable rows, fence, apple tree, a wheelbarrow, a spade stuck in the earth */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.4, 0.008, 3]}><planeGeometry args={[1.6, 6, 2, 8]} /><meshLambertMaterial color="#B8A888" /></mesh>
    {[1.8, 2.6, 3.4, 4.2].map((z, k) => <group key={"vr" + k}><B p={[2.9, 0.08, z]} s={[3.2, 0.16, 0.5]} c="#6a4e36" e={false} />
      {Array.from({ length: 6 }, (_, i) => <Puff key={i} p={[1.6 + i * 0.52, 0.28, z]} s={[0.2, 0.16, 0.2]} c={k % 2 ? "#4E7A3E" : "#5E8A44"} />)}</group>)}
    {Array.from({ length: 14 }, (_, k) => <B key={"fn" + k} p={[-6.4 + k * 0.95, 0.5, 5.6]} s={[0.1, 1.0, 0.08]} c="#8A6A44" />)}
    {[0.35, 0.75].map((y) => <B key={"fr" + y} p={[-0.2, y, 5.6]} s={[12.6, 0.08, 0.06]} c="#8A6A44" />)}
    <Tree p={[-4.6, 0, 2.2]} k={3} sc={1.25} />
    {[0, 1, 2, 3, 4].map((i) => <mesh key={"ap" + i} position={[-4.6 + (rnd(i * 3) - 0.5) * 2.2, 2.6 + rnd(i * 5) * 1.0, 2.9]}><sphereGeometry args={[0.1, 10, 8]} /><meshLambertMaterial color="#C8303C" /></mesh>)}
    <group position={[4.8, 0, 1.0]} rotation={[0, -0.5, 0]}><B p={[0, 0.5, 0]} s={[0.9, 0.35, 0.7]} c="#7A5A3A" /><C p={[0.55, 0.25, 0]} r={0.25} h={0.08} c="#4a3020" /><B p={[-0.8, 0.45, 0.2]} s={[0.8, 0.06, 0.06]} c="#5a3e2a" /><B p={[-0.8, 0.45, -0.2]} s={[0.8, 0.06, 0.06]} c="#5a3e2a" /></group>
    {/* leaves drifting across */}
    {Array.from({ length: 8 }, (_, k) => { const u = (t * 0.12 + k / 8) % 1; return <mesh key={"lf" + k} position={[-6 + u * 12, 0.3 + Math.abs(Math.sin(u * 9 + k)) * 1.4, 1.5 + rnd(k) * 3]} rotation={[t * 2 + k, t + k, 0]}><planeGeometry args={[0.12, 0.08]} /><meshLambertMaterial color={k % 2 ? "#C8903A" : "#A8603A"} side={2} /></mesh>; })}
    <Tree p={[-12, 0, -8]} k={1} sc={1.4} /><Tree p={[9, 0, -10]} k={2} sc={1.5} /><Tree p={[14, 0, -4]} k={4} sc={1.2} />
  </InkW.Provider>
);
