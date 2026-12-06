import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Jointed Miko-style 3D characters (v2, after the user's v1 feedback):
 *  - adult proportions (head ~1/5 of the height), each character its own silhouette (height, shoulders, belly, legs)
 *  - BOLD black ink: back-face shells grown by a fixed world thickness on every part
 *  - real joints: hip -> knee -> ankle, shoulder -> elbow -> wrist, neck, so limbs bend; a walk cycle drives them
 *  - warm Miko palette, smooth Lambert shading (no cel bands), detail per costume (prints, belts, badges, soles, chains)
 * Units: metres, feet at y = 0, character faces +z.
 */
export type V3 = [number, number, number];
export const INK = "#141018";
const INKW = 0.022; // outline thickness in metres

const Mat: React.FC<{ c: string; map?: THREE.Texture }> = ({ c, map }) => <meshLambertMaterial color={c} map={map} />;
const InkM = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;

/** capsule hanging down from the joint origin (length len along -y) with a bold ink shell */
const Limb: React.FC<{ len: number; r: number; r2?: number; c: string; map?: THREE.Texture }> = ({ len, r, r2, c, map }) => {
  const g = useMemo(() => { const g = new THREE.CylinderGeometry(r, r2 ?? r, len, 24, 1, false); g.translate(0, -len / 2, 0); return g; }, [len, r, r2]);
  const gi = useMemo(() => { const g = new THREE.CylinderGeometry(r + INKW, (r2 ?? r) + INKW, len, 24, 1, false); g.translate(0, -len / 2, 0); return g; }, [len, r, r2]);
  return (<>
    <mesh geometry={g}><Mat c={c} map={map} /></mesh><mesh geometry={gi}><InkM /></mesh>
    <mesh><sphereGeometry args={[r, 20, 14]} /><Mat c={c} map={map} /></mesh><mesh><sphereGeometry args={[r + INKW, 20, 14]} /><InkM /></mesh>
    <mesh position={[0, -len, 0]}><sphereGeometry args={[r2 ?? r, 20, 14]} /><Mat c={c} map={map} /></mesh><mesh position={[0, -len, 0]}><sphereGeometry args={[(r2 ?? r) + INKW, 20, 14]} /><InkM /></mesh>
  </>);
};
/** any geometry + ink: shell scaled so its offset is ~INKW for a part of size `size` */
const Ink: React.FC<{ g: React.ReactNode; c: string; p?: V3; r?: V3; s?: V3; size: number; map?: THREE.Texture; noInk?: boolean }> = ({ g, c, p, r, s, size, map, noInk }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh>{g}<Mat c={c} map={map} /></mesh>
    {!noInk && <mesh scale={1 + Math.min(size < 0.06 ? 0.08 : 0.16, (2 * INKW) / size)}>{g}<InkM /></mesh>}
  </group>
);
const Flat: React.FC<{ g: React.ReactNode; c: string; p?: V3; r?: V3; s?: V3 }> = ({ g, c, p, r, s }) => <mesh position={p} rotation={r} scale={s}>{g}<meshBasicMaterial color={c} /></mesh>;

/* ---------------- textures (prints) ---------------- */
const TX: Record<string, THREE.CanvasTexture> = {};
const tex = (k: string, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  if (TX[k]) return TX[k];
  const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return (TX[k] = t);
};
const hibiscus = () => tex("hibiscus", (g) => {
  g.fillStyle = "#2FA7B5"; g.fillRect(0, 0, 256, 256);
  const flower = (x: number, y: number, s: number, c: string) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.9, s * 0.55, a, 0, 7); g.fill(); } g.fillStyle = "#F7E27A"; g.beginPath(); g.arc(x, y, s * 0.35, 0, 7); g.fill(); };
  g.fillStyle = "#2E7A4E"; [[60, 40], [180, 120], [90, 200], [220, 230]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 34, 12, 0.6, 0, 7); g.fill(); });
  flower(50, 70, 22, "#F2577A"); flower(170, 60, 18, "#FFF2E6"); flower(200, 170, 24, "#F2577A"); flower(70, 180, 16, "#F7B23A"); flower(130, 240, 20, "#FFF2E6");
}, [2, 2]);
const denim = () => tex("denim", (g) => { g.fillStyle = "#3E5A8E"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.08)"; for (let i = -256; i < 256; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); } }, [2, 3]);

/* ---------------- face ---------------- */
export type Expr = { eyes?: "open" | "closed" | "happy" | "wide" | "squint"; lid?: number; brow?: number; mouth?: "flat" | "smile" | "grin" | "o" | "frown" | "grit" | "smirk"; talk?: number; gaze?: [number, number]; blush?: boolean };
const onS = (R: number, x: number, y: number, lift = 0.002): V3 => [x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift];
const rotS = (R: number, x: number, y: number): V3 => [-Math.asin(y / R), Math.asin(x / R), 0];
const Face: React.FC<{ R: number; e: Expr; blink: number; skin: string }> = ({ R, e, blink, skin }) => {
  const eyes = blink > 0.6 ? "closed" : e.eyes ?? "open", lid = Math.max(e.lid ?? 0, blink * 0.7), brow = e.brow ?? 0, [gx, gy] = e.gaze ?? [0, 0];
  const EX = 0.34 * R, EY = 0.04 * R, ew = (eyes === "wide" ? 0.12 : 0.095) * R, eh = (eyes === "wide" ? 0.2 : eyes === "squint" ? 0.08 : 0.16) * R;
  const talk = e.talk ?? 0, mouth = talk > 0.05 ? "talk" : e.mouth ?? "flat", MY = -0.38 * R;
  const arc = (x: number, y: number, rad: number, th: number, up: boolean, sweep = 0.8) => <mesh position={onS(R, x, y)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], up ? 0 : Math.PI]}><torusGeometry args={[rad, th, 8, 28, Math.PI * sweep]} /><meshBasicMaterial color={INK} /></mesh>;
  return (
    <group>
      {[-1, 1].map((sd) => {
        const x = sd * EX;
        if (eyes === "closed" || eyes === "happy") return <group key={sd}>{arc(x, EY - (eyes === "happy" ? 0.03 * R : 0), ew * 1.05, R * 0.03, eyes === "happy")}</group>;
        return (
          <group key={sd} position={onS(R, x + gx * R * 0.25, EY + gy * R * 0.25)} rotation={rotS(R, x, EY)}>
            <mesh scale={[ew, eh * (1 - lid * 0.6), 0.01]} position={[0, -eh * lid * 0.4, 0]}><sphereGeometry args={[1, 28, 18]} /><meshBasicMaterial color={INK} /></mesh>
            <mesh position={[ew * 0.35, eh * 0.38, 0.012]} scale={[ew * 0.3, ew * 0.3, 0.004]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
            {lid > 0.08 && <mesh position={[0, eh * (1 - lid * 1.15), 0.008]} rotation={[0, 0, sd * 0.1]}><boxGeometry args={[ew * 2.8, R * 0.04, 0.004]} /><meshBasicMaterial color={INK} /></mesh>}
          </group>
        );
      })}
      {[-1, 1].map((sd) => { const x = sd * EX, y = 0.36 * R + brow * 0.05 * R; return <mesh key={"b" + sd} position={onS(R, x, y)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], Math.PI / 2 - sd * brow * 0.4]}><capsuleGeometry args={[R * 0.036, R * 0.19, 8, 16]} /><meshBasicMaterial color={INK} /></mesh>; })}
      {(() => {
        const P = onS(R, 0, MY), Rt = rotS(R, 0, MY);
        if (mouth === "flat") return <mesh position={P} rotation={[Rt[0], Rt[1], Math.PI / 2]}><capsuleGeometry args={[R * 0.026, R * 0.15, 6, 12]} /><meshBasicMaterial color={INK} /></mesh>;
        if (mouth === "smile" || mouth === "frown") return <mesh position={P} rotation={[Rt[0], Rt[1], mouth === "smile" ? Math.PI : 0]}><torusGeometry args={[R * 0.13, R * 0.028, 8, 28, Math.PI * 0.75]} /><meshBasicMaterial color={INK} /></mesh>;
        if (mouth === "smirk") return <mesh position={onS(R, 0.08 * R, MY + 0.02 * R)} rotation={[Rt[0], Rt[1], Math.PI + 0.35]}><torusGeometry args={[R * 0.12, R * 0.026, 8, 24, Math.PI * 0.55]} /><meshBasicMaterial color={INK} /></mesh>;
        const [w, h] = mouth === "talk" ? [0.11 + talk * 0.05, 0.03 + talk * 0.11] : mouth === "o" ? [0.08, 0.1] : mouth === "grit" ? [0.17, 0.06] : [0.16, 0.1];
        const half = mouth === "grin";
        return (
          <group position={P} rotation={Rt}>
            <mesh scale={[R * (w + 0.025), R * (h + 0.025), 0.009]} position={[0, half ? -R * 0.02 : 0, -0.001]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color={INK} side={THREE.DoubleSide} /></mesh>
            <mesh scale={[R * w, R * h, 0.01]} position={[0, half ? -R * 0.02 : 0, 0]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color="#6E2232" side={THREE.DoubleSide} /></mesh>
            {(mouth === "talk" || mouth === "o" || mouth === "grin") && <mesh position={[0, -R * h * 0.5, 0.004]} scale={[R * w * 0.6, R * Math.max(0.02, h * 0.35), 0.004]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#E8788A" /></mesh>}
            {(mouth === "grin" || mouth === "grit") && <mesh position={[0, mouth === "grit" ? 0 : -R * 0.035, 0.005]}><boxGeometry args={[R * w * 1.6, R * 0.04, 0.003]} /><meshBasicMaterial color="#FBF8FF" /></mesh>}
          </group>
        );
      })()}
      {e.blush && [-1, 1].map((sd) => <mesh key={"c" + sd} position={onS(R, sd * 0.55 * R, -0.2 * R)} rotation={rotS(R, sd * 0.55 * R, -0.2 * R)} scale={[R * 0.13, R * 0.065, 0.003]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#F2A6A8" transparent opacity={0.85} /></mesh>)}
    </group>
  );
};

/* ---------------- character specs ---------------- */
export type CharId = "you" | "dex" | "mia" | "ray" | "tony" | "skater";
type Spec = {
  name: string; H: number; headR: number; skin: string; shoulder: number; hip: number; belly: number; chest: number; legR: number; armR: number;
  top: string; top2: string; pants: string; shoes: string; sole: string; topMap?: () => THREE.Texture; pantsMap?: () => THREE.Texture; shorts?: boolean; sleeves?: "long" | "short";
};
export const SPEC: Record<CharId, Spec> = {
  you: { name: "YOU", H: 1.66, headR: 0.19, skin: "#F6EFEA", shoulder: 0.19, hip: 0.1, belly: 0, chest: 0.16, legR: 0.06, armR: 0.052, top: "#E2734A", top2: "#F6E2C6", pants: "#3E5A8E", shoes: "#F4F0EA", sole: "#D85A4A", pantsMap: denim, sleeves: "long" },
  dex: { name: "DEX", H: 1.9, headR: 0.2, skin: "#F3E8E2", shoulder: 0.25, hip: 0.14, belly: 0.11, chest: 0.21, legR: 0.075, armR: 0.065, top: "#2FA7B5", top2: "#F6E2C6", pants: "#C8AE82", shoes: "#7A4E34", sole: "#4A2E22", topMap: hibiscus, shorts: true, sleeves: "short" },
  mia: { name: "MIA", H: 1.72, headR: 0.18, skin: "#F7F0EC", shoulder: 0.17, hip: 0.11, belly: 0, chest: 0.145, legR: 0.055, armR: 0.046, top: "#F6EADA", top2: "#4FA87A", pants: "#2E2A3A", shoes: "#F4F0EA", sole: "#4FA87A", sleeves: "short" },
  ray: { name: "OFFICER RAY", H: 1.94, headR: 0.2, skin: "#F2E9E4", shoulder: 0.28, hip: 0.13, belly: 0.06, chest: 0.23, legR: 0.075, armR: 0.068, top: "#34477E", top2: "#F2C84B", pants: "#283460", shoes: "#141018", sole: "#141018", sleeves: "long" },
  tony: { name: "BIG TONY", H: 1.6, headR: 0.2, skin: "#F4ECE8", shoulder: 0.27, hip: 0.17, belly: 0.17, chest: 0.24, legR: 0.08, armR: 0.07, top: "#F08AB4", top2: "#FFF6F0", pants: "#F08AB4", shoes: "#FFF6F0", sole: "#C89A3A", sleeves: "long" },
  skater: { name: "NPC: SKATER", H: 1.78, headR: 0.18, skin: "#F6EFEA", shoulder: 0.2, hip: 0.1, belly: 0, chest: 0.16, legR: 0.058, armR: 0.05, top: "#F2C84B", top2: "#E85A4A", pants: "#5FB8E8", shoes: "#F4F0EA", sole: "#E85A4A", shorts: true, sleeves: "short" },
};

/* ---------------- pose ---------------- */
export type ArmPose = { pitch: number; roll: number; elbow: number; twist?: number };
export type Pose = { L: ArmPose; R: ArmPose; legL?: [number, number]; legR?: [number, number]; lean?: number; bob?: number; yaw?: number; tilt?: number; nod?: number; sit?: boolean };
export const ARM: Record<string, ArmPose> = {
  down: { pitch: 0.05, roll: 0.1, elbow: 0.15 }, hips: { pitch: -0.2, roll: 0.55, elbow: 1.9 }, wave: { pitch: 0.2, roll: 2.5, elbow: 1.0 },
  point: { pitch: 1.45, roll: 0.15, elbow: 0.05 }, chin: { pitch: 0.9, roll: -0.15, elbow: 2.4 }, cross: { pitch: 0.75, roll: -0.35, elbow: 1.9 },
  up: { pitch: 0.1, roll: 2.9, elbow: 0.2 }, shrug: { pitch: 0.3, roll: 0.7, elbow: 1.6 }, hold: { pitch: 0.6, roll: 0.1, elbow: 1.3 },
};
/** walk cycle at phase φ (radians): legs swing, knees bend on the passing pose, arms counter-swing, body bobs */
export const walkPose = (phi: number, base: Partial<Pose> = {}): Pose => {
  const s = Math.sin(phi), c = Math.cos(phi);
  return {
    L: { pitch: -0.35 * s + 0.05, roll: 0.1, elbow: 0.35 + 0.2 * Math.max(0, -s) }, R: { pitch: 0.35 * s + 0.05, roll: 0.1, elbow: 0.35 + 0.2 * Math.max(0, s) },
    legL: [0.42 * s, 0.75 * Math.max(0, -c)], legR: [-0.42 * s, 0.75 * Math.max(0, c)], bob: Math.abs(c) * 0.025, lean: 0.05, ...base,
  };
};
export const idlePose = (t: number, L: ArmPose = ARM.down, R: ArmPose = ARM.down): Pose => ({ L, R, bob: Math.sin(t * 2.2) * 0.004, tilt: Math.sin(t * 0.8) * 0.03, yaw: Math.sin(t * 0.55) * 0.05 });

/* ---------------- the character ---------------- */
export const Char: React.FC<{ id: CharId; pose: Pose; e?: Expr; blink?: number; p?: V3; ry?: number; s?: number }> = ({ id, pose, e = {}, blink = 0, p = [0, 0, 0], ry = 0, s = 1 }) => {
  const S = SPEC[id], H = S.H, R = S.headR;
  const hipY = H * 0.47 + (pose.bob ?? 0), shY = H * 0.47 + H * 0.29 + (pose.bob ?? 0), neck = H * 0.035;
  const thigh = H * 0.235, shin = H * 0.2, upper = H * 0.165, fore = H * 0.155;
  const torsoProfile = useMemo(() => {
    const w = S.hip + 0.03, ch = S.chest, b = S.belly, h = shY - hipY + 0.06;
    return [[0.001, -0.06], [w, -0.05], [w + 0.01, 0.06], [w + b * 0.7, h * 0.35], [Math.max(ch, w + b * 0.9), h * 0.55], [ch + 0.01, h * 0.8], [ch * 0.75, h * 0.97], [0.06, h + 0.01], [0.001, h + 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  }, [id]);
  const torsoG = useMemo(() => new THREE.LatheGeometry(torsoProfile, 40), [torsoProfile]);
  const sit = pose.sit, legP = (sd: number) => (sd < 0 ? pose.legL : pose.legR) ?? (sit ? [-1.45, 1.5] : [0, 0]);
  const arm = (sd: number) => (sd < 0 ? pose.L : pose.R);
  const top = S.topMap?.();
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {!sit && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}><circleGeometry args={[S.shoulder + 0.12, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.22} /></mesh>}
      <group rotation={[pose.lean ?? 0, 0, 0]}>
        {/* LEGS: hip -> knee -> ankle with shoes */}
        {[-1, 1].map((sd) => { const [hp, kn] = legP(sd); const pants = S.pants, pm = S.pantsMap?.();
          return (
            <group key={sd} position={[sd * (S.hip * 0.75), hipY, 0]} rotation={[-hp, 0, 0]}>
              {S.shorts ? <><Limb len={thigh * 0.55} r={S.legR * 1.35} c={pants} map={pm} /><group position={[0, -thigh * 0.55, 0]}><Limb len={thigh * 0.45} r={S.legR * 0.85} c={S.skin} /></group></> : <Limb len={thigh} r={S.legR * 1.1} r2={S.legR} c={pants} map={pm} />}
              <group position={[0, -thigh, 0]} rotation={[kn, 0, 0]}>
                <Limb len={shin} r={S.shorts ? S.legR * 0.8 : S.legR} r2={S.shorts ? S.legR * 0.7 : S.legR * 0.9} c={S.shorts ? S.skin : pants} map={S.shorts ? undefined : pm} />
                <group position={[0, -shin, 0]} rotation={[-(kn - hp) * 0.4, 0, 0]}>
                  <Ink g={<boxGeometry args={[0.11, 0.08, 0.24]} />} c={S.shoes} p={[0, -0.02, 0.05]} size={0.1} />
                  <Ink g={<boxGeometry args={[0.12, 0.025, 0.26]} />} c={S.sole} p={[0, -0.065, 0.05]} size={0.1} />
                </group>
              </group>
            </group>
          ); })}
        {/* TORSO (lathe body) */}
        <group position={[0, hipY, 0]} scale={[1, 1, 0.72]}>
          <mesh geometry={torsoG}><Mat c={S.top} map={top} /></mesh>
          <mesh geometry={torsoG} scale={[1 + (2 * INKW) / (S.chest * 2), 1.0 + INKW / (shY - hipY), 1 + (2 * INKW) / (S.chest * 2)]}><InkM /></mesh>
        </group>
        <Costume id={id} S={S} hipY={hipY} shY={shY} />
        {/* ARMS: shoulder -> elbow -> wrist, mitten + thumb */}
        {[-1, 1].map((sd) => { const a = arm(sd);
          return (
            <group key={sd} position={[sd * S.shoulder, shY - 0.04, 0]} rotation={[-a.pitch, a.twist ?? 0, sd * a.roll]}>
              {S.sleeves === "short" ? <><Limb len={upper * 0.5} r={S.armR * 1.3} c={S.top} map={top} /><group position={[0, -upper * 0.5, 0]}><Limb len={upper * 0.5} r={S.armR * 0.85} c={S.skin} /></group></> : <Limb len={upper} r={S.armR * 1.1} c={S.top} map={top} />}
              <group position={[0, -upper, 0]} rotation={[-a.elbow, 0, 0]}>
                <Limb len={fore} r={S.sleeves === "short" ? S.armR * 0.8 : S.armR} r2={S.sleeves === "short" ? S.armR * 0.75 : S.armR * 0.95} c={S.sleeves === "short" ? S.skin : S.top} />
                {S.sleeves !== "short" && <group position={[0, -fore + 0.02, 0]}><Ink g={<cylinderGeometry args={[S.armR * 1.05, S.armR * 1.05, 0.04, 20]} />} c={S.top2} size={S.armR * 2} /></group>}
                <group position={[0, -fore - 0.05, 0]}>
                  <Ink g={<sphereGeometry args={[0.055, 20, 16]} />} c={S.skin} s={[1, 1.15, 0.8]} size={0.11} />
                  <group position={[sd * -0.04, 0.02, 0.02]} rotation={[0, 0, sd * 0.6]}><Limb len={0.04} r={0.018} c={S.skin} /></group>
                  {id === "tony" && <Flat g={<torusGeometry args={[0.02, 0.006, 6, 12]} />} c="#F2C84B" p={[0, -0.03, 0.04]} />}
                </group>
              </group>
            </group>
          ); })}
        {/* NECK + HEAD */}
        <group position={[0, shY, 0]}>
          <group position={[0, neck + 0.02, 0]}><Limb len={neck + 0.06} r={0.05} c={S.skin} /></group>
          <group position={[0, neck + R * 0.92, 0]} rotation={[pose.nod ?? 0, pose.yaw ?? 0, pose.tilt ?? 0]}>
            <Ink g={<sphereGeometry args={[R, 64, 48]} />} c={S.skin} s={[1, 1, 0.97]} size={R * 2} />
            <Face R={R * 0.99} e={e} blink={blink} skin={S.skin} />
            <Hair id={id} R={R} />
          </group>
        </group>
      </group>
    </group>
  );
};

/** costume details on the torso (in character space) */
const Costume: React.FC<{ id: CharId; S: Spec; hipY: number; shY: number }> = ({ id, S, hipY, shY }) => {
  const mid = (hipY + shY) / 2, fz = S.chest * 0.72 + 0.005;
  switch (id) {
    case "you": return (<>
      <Ink g={<torusGeometry args={[0.13, 0.05, 14, 32]} />} c={S.top} p={[0, shY - 0.02, -0.04]} r={[Math.PI / 2.4, 0, 0]} size={0.5} />{/* hood */}
      {[-0.045, 0.045].map((x) => <group key={x} position={[x, shY - 0.04, fz + 0.01]}><Limb len={0.14} r={0.007} c={S.top2} /><Flat g={<sphereGeometry args={[0.012, 10, 8]} />} c={S.top2} p={[0, -0.145, 0]} /></group>)}
      <Ink g={<boxGeometry args={[0.24, 0.1, 0.02]} />} c="#D0643E" p={[0, hipY + 0.11, fz - 0.005]} size={0.1} />{/* pocket */}
      <Ink g={<cylinderGeometry args={[S.hip + 0.045, S.hip + 0.045, 0.05, 40, 1, true]} />} c={S.top2} p={[0, hipY + 0.02, 0]} s={[1, 1, 0.74]} size={0.4} />{/* hem band */}
    </>);
    case "dex": return (<>
      <Ink g={<boxGeometry args={[0.012, shY - hipY - 0.05, 0.01]} />} c="#F6E2C6" p={[0, mid, fz + S.belly * 0.6]} size={0.02} noInk />
      {[0.1, 0.2, 0.3, 0.4].map((k) => <Flat key={k} g={<circleGeometry args={[0.011, 10]} />} c="#F6E2C6" p={[0.018, hipY + (shY - hipY) * k, fz + S.belly * 0.75 + 0.01]} />)}
      {[-1, 1].map((sd) => <Ink key={sd} g={<boxGeometry args={[0.11, 0.07, 0.02]} />} c="#F6E2C6" p={[sd * 0.09, shY - 0.03, fz - 0.03]} r={[0.3, 0, sd * 0.5]} size={0.05} />)}{/* collar */}
      <Ink g={<cylinderGeometry args={[S.hip + 0.05, S.hip + 0.05, 0.045, 40, 1, true]} />} c="#6A4A2E" p={[0, hipY - 0.01, 0]} s={[1, 1, 0.74]} size={0.4} />
      <Flat g={<boxGeometry args={[0.05, 0.04, 0.01]} />} c="#E8C46A" p={[0, hipY - 0.01, fz + 0.02]} />
    </>);
    case "mia": return (<>
      <Ink g={<boxGeometry args={[0.24, shY - hipY - 0.02, 0.02]} />} c={S.top2} p={[0, mid - 0.03, fz]} size={0.1} />{/* apron */}
      <Ink g={<boxGeometry args={[0.2, 0.08, 0.02]} />} c="#3E8A62" p={[0, hipY + 0.08, fz + 0.012]} size={0.08} />
      <Flat g={<boxGeometry args={[0.08, 0.035, 0.005]} />} c="#FBF8FF" p={[0.06, shY - 0.1, fz + 0.015]} />
      <Flat g={<boxGeometry args={[0.05, 0.008, 0.002]} />} c="#141018" p={[0.06, shY - 0.1, fz + 0.019]} />
    </>);
    case "ray": return (<>
      {[0.25, 0.45, 0.65, 0.85].map((k) => <Flat key={k} g={<circleGeometry args={[0.011, 10]} />} c="#F2C84B" p={[0, hipY + (shY - hipY) * k, fz + S.belly * 0.5 + 0.01]} />)}
      <Flat g={<circleGeometry args={[0.03, 6]} />} c="#F2C84B" p={[-0.1, shY - 0.1, fz + 0.012]} />{/* badge */}
      <Ink g={<cylinderGeometry args={[S.hip + 0.055, S.hip + 0.055, 0.06, 40, 1, true]} />} c="#2A2230" p={[0, hipY - 0.02, 0]} s={[1, 1, 0.74]} size={0.4} />
      <Ink g={<boxGeometry args={[0.06, 0.1, 0.05]} />} c="#2A2A34" p={[0.17, hipY - 0.04, 0.05]} size={0.06} />{/* radio */}
      <Ink g={<boxGeometry args={[0.08, 0.06, 0.05]} />} c="#2A2A34" p={[-0.17, hipY - 0.03, 0.04]} size={0.06} />
      {[-1, 1].map((sd) => <Ink key={sd} g={<boxGeometry args={[0.1, 0.012, 0.08]} />} c={S.top2} p={[sd * S.shoulder * 0.8, shY - 0.005, 0]} size={0.04} />)}
      <Ink g={<boxGeometry args={[0.06, 0.07, 0.01]} />} c="#E8C46A" p={[0.1, shY - 0.11, fz + 0.01]} size={0.04} noInk />
    </>);
    case "tony": return (<>
      {[-1, 1].map((sd) => <Ink key={sd} g={<boxGeometry args={[0.07, 0.3, 0.02]} />} c="#D86A98" p={[sd * 0.07, shY - 0.15, fz + 0.04]} r={[0.25, 0, sd * 0.35]} size={0.05} />)}
      <Ink g={<boxGeometry args={[0.1, 0.25, 0.02]} />} c={S.top2} p={[0, shY - 0.13, fz + 0.025]} r={[0.2, 0, 0]} size={0.05} />
      <Flat g={<torusGeometry args={[0.09, 0.012, 8, 32, Math.PI]} />} c="#F2C84B" p={[0, shY - 0.06, fz + 0.045]} r={[0.3, 0, Math.PI]} />
      <Flat g={<circleGeometry args={[0.025, 16]} />} c="#F2C84B" p={[0, shY - 0.15, fz + 0.055]} />
      {[0.35, 0.5].map((k) => <Flat key={k} g={<circleGeometry args={[0.014, 10]} />} c="#FFF6F0" p={[0.06, hipY + (shY - hipY) * k, fz + S.belly * 0.7 + 0.02]} />)}
      <Flat g={<boxGeometry args={[0.06, 0.05, 0.005]} />} c="#FFF6F0" p={[-0.12, shY - 0.13, fz + 0.03]} r={[0.25, 0, 0]} />{/* pocket square */}
    </>);
    case "skater": return (<>
      <Ink g={<boxGeometry args={[0.2, 0.05, 0.02]} />} c={S.top2} p={[0, shY - 0.14, fz]} size={0.05} />
      <Flat g={<circleGeometry args={[0.04, 20]} />} c={S.top2} p={[0, mid, fz + 0.01]} />
    </>);
  }
};

const Hair: React.FC<{ id: CharId; R: number }> = ({ id, R }) => {
  const cap = (c: string, theta: number, rot: V3 = [0, 0, 0], k = 1.04) => <Ink g={<sphereGeometry args={[R * k, 48, 24, 0, Math.PI * 2, 0, theta]} />} c={c} r={rot} size={R * 2} />;
  switch (id) {
    case "you": return (<group>
      {cap("#3A2A26", 1.05, [-0.4, 0, -0.15])}
      <Ink g={<sphereGeometry args={[R * 0.36, 24, 16]} />} c="#3A2A26" p={[R * 0.32, R * 0.62, R * 0.58]} s={[1.5, 0.45, 0.7]} r={[0, 0, -0.4]} size={R * 0.5} />
      {[-0.25, 0.05, 0.32].map((x, i) => <Ink key={i} g={<coneGeometry args={[R * 0.13, R * 0.36, 16]} />} c="#3A2A26" p={[x * R, R * 1.0, -0.05 * R]} r={[-0.2, 0, -0.5]} size={R * 0.3} />)}
    </group>);
    case "dex": return (<group>
      {cap("#E85A4A", 1.15, [-0.12, 0, 0], 1.06)}
      <Ink g={<cylinderGeometry args={[R * 0.8, R * 0.8, R * 0.06, 32, 1, false, -Math.PI / 2, Math.PI]} />} c="#C8483A" p={[0, R * 0.38, R * 0.6]} r={[0.22, 0, 0]} size={R} />
      {[-1, 1].map((sd) => <Ink key={sd} g={<sphereGeometry args={[R * 0.2, 16, 12]} />} c="#B8B4BE" p={[sd * R * 0.88, R * 0.05, 0]} s={[0.5, 1, 0.8]} size={R * 0.3} />)}
      {Array.from({ length: 26 }, (_, i) => { const a = -2.5 + (i / 25) * 2; return <Flat key={i} g={<sphereGeometry args={[R * 0.022, 8, 6]} />} c="#A8A0A8" p={onS(R, Math.cos(a) * 0.56 * R, Math.sin(a) * 0.6 * R - 0.06 * R, 0.003)} />; })}
    </group>);
    case "mia": return (<group>
      {cap("#4A2E3A", 1.15, [-0.3, 0, 0.1])}
      <Ink g={<sphereGeometry args={[R * 0.38, 24, 16]} />} c="#4A2E3A" p={[0, R * 1.12, -R * 0.28]} size={R * 0.7} />
      <Ink g={<torusGeometry args={[R * 0.25, R * 0.07, 10, 24]} />} c="#4FA87A" p={[0, R * 0.96, -R * 0.2]} r={[1.1, 0, 0]} size={R * 0.4} />
      {[-1, 1].map((sd) => <Ink key={sd} g={<sphereGeometry args={[R * 0.06, 12, 8]} />} c="#F2C84B" p={[sd * R * 0.98, -R * 0.15, R * 0.05]} size={R * 0.1} />)}
    </group>);
    case "ray": return (<group>
      <Ink g={<cylinderGeometry args={[R * 1.0, R * 0.92, R * 0.42, 40]} />} c="#283460" p={[0, R * 0.92, -R * 0.05]} r={[-0.15, 0, 0]} size={R * 2} />
      <Ink g={<cylinderGeometry args={[R * 0.7, R * 0.7, R * 0.05, 32, 1, false, -Math.PI / 2, Math.PI]} />} c="#141018" p={[0, R * 0.7, R * 0.55]} r={[0.28, 0, 0]} size={R} />
      <Flat g={<circleGeometry args={[R * 0.13, 6]} />} c="#F2C84B" p={[0, R * 0.98, R * 0.97]} />
      <Ink g={<sphereGeometry args={[1, 24, 12]} />} c="#5A4232" p={onS(R, 0, -0.2 * R, 0.02)} s={[R * 0.34, R * 0.1, R * 0.08]} size={R * 0.2} />
    </group>);
    case "tony": return (<group>
      {cap("#2A1E2E", 1.0, [-0.2, 0, 0])}
      <Ink g={<sphereGeometry args={[R * 0.55, 32, 20]} />} c="#2A1E2E" p={[0, R * 0.88, R * 0.25]} s={[1.3, 0.55, 1.1]} r={[-0.3, 0, 0]} size={R} />{/* quiff */}
      {[-1, 1].map((sd) => <Flat key={sd} g={<sphereGeometry args={[1, 24, 14]} />} c="#141018" p={onS(R, sd * 0.34 * R, 0.04 * R, 0.015)} s={[R * 0.26, R * 0.17, R * 0.05]} />)}
      <Flat g={<boxGeometry args={[R * 0.26, R * 0.05, 0.01]} />} c="#141018" p={onS(R, 0, 0.1 * R, 0.02)} />
      {[-1, 1].map((sd) => <Flat key={"g" + sd} g={<sphereGeometry args={[1, 12, 8]} />} c="#8A8AA8" p={onS(R, sd * 0.27 * R, 0.1 * R, 0.03)} s={[R * 0.06, R * 0.03, 0.005]} />)}
    </group>);
    case "skater": return (<group>
      {cap("#7A4A2A", 1.2, [-0.2, 0, 0])}
      <Ink g={<sphereGeometry args={[R * 1.12, 40, 20, 0, Math.PI * 2, 0, 1.25]} />} c="#5FB8E8" r={[-0.15, 0, 0]} size={R * 2} />{/* helmet */}
      {[-0.4, 0, 0.4].map((x) => <Flat key={x} g={<boxGeometry args={[R * 0.12, R * 0.03, R * 0.5]} />} c="#3A8AC0" p={[x * R, R * 1.05, 0]} />)}
    </group>);
  }
};
