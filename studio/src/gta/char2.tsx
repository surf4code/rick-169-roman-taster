import React, { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { Pose } from "./char";

/**
 * Characters v3 — three art styles to choose from (user rejected v2 as plain; female must read female; less bright):
 *  A "miko"  : Miko-like round white head, dot eyes, ink brows, smooth Lambert, our proper bodies
 *  B "toon"  : 3D cartoon (Pixar-lite): skin tones, sclera + iris + pupil + highlight, lashes, nose, ears, lips, hair volumes, fingers
 *  C "cel"   : B's forms with 3-tone cel shading (reads like a 2D drawing)
 * Body: lathe torso from a shape profile (shoulders / chest / waist / hips / belly), tapered jointed limbs, rounded sneakers.
 */
export type V3 = [number, number, number];
export type Style = "A" | "B" | "C";
const StyleCtx = createContext<Style>("B");
export const INK = "#17121C";

let rampTex: THREE.DataTexture | null = null;
const ramp = () => { if (rampTex) return rampTex; const d = new Uint8Array([105, 105, 105, 255, 175, 175, 175, 255, 255, 255, 255, 255]); rampTex = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); rampTex.minFilter = rampTex.magFilter = THREE.NearestFilter; rampTex.needsUpdate = true; return rampTex; };
const Mat: React.FC<{ c: string; map?: THREE.Texture }> = ({ c, map }) => { const st = useContext(StyleCtx); return st === "C" ? <meshToonMaterial color={c} map={map} gradientMap={ramp()} /> : <meshLambertMaterial color={c} map={map} />; };
const InkM = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;
const useInkW = () => (useContext(StyleCtx) === "C" ? 0.02 : 0.016);

const Limb: React.FC<{ len: number; r: number; r2?: number; c: string; map?: THREE.Texture }> = ({ len, r, r2 = r, c, map }) => {
  const W = useInkW();
  const g = useMemo(() => { const g = new THREE.CylinderGeometry(r, r2, len, 28); g.translate(0, -len / 2, 0); return g; }, [len, r, r2]);
  const gi = useMemo(() => { const g = new THREE.CylinderGeometry(r + W, r2 + W, len, 28); g.translate(0, -len / 2, 0); return g; }, [len, r, r2, W]);
  return (<>
    <mesh geometry={g}><Mat c={c} map={map} /></mesh><mesh geometry={gi}><InkM /></mesh>
    <mesh><sphereGeometry args={[r, 24, 16]} /><Mat c={c} map={map} /></mesh><mesh><sphereGeometry args={[r + W, 24, 16]} /><InkM /></mesh>
    <mesh position={[0, -len, 0]}><sphereGeometry args={[r2, 24, 16]} /><Mat c={c} map={map} /></mesh><mesh position={[0, -len, 0]}><sphereGeometry args={[r2 + W, 24, 16]} /><InkM /></mesh>
  </>);
};
/** ellipsoid blob with ink (sx,sy,sz radii) */
const Blob: React.FC<{ p?: V3; s: V3; c: string; r?: V3; ink?: boolean; seg?: number }> = ({ p, s, c, r, ink = true, seg = 32 }) => {
  const W = useInkW();
  return (
    <group position={p} rotation={r}>
      <mesh scale={s}><sphereGeometry args={[1, seg, Math.round(seg * 0.7)]} /><Mat c={c} /></mesh>
      {ink && <mesh scale={[s[0] + W, s[1] + W, s[2] + W]}><sphereGeometry args={[1, seg, Math.round(seg * 0.7)]} /><InkM /></mesh>}
    </group>
  );
};
/** flat rounded panel (apron, pocket) with a thin ink rim */
const Panel: React.FC<{ p: V3; w: number; h: number; c: string }> = ({ p, w, h, c }) => {
  const g = useMemo(() => { const s = new THREE.Shape(), r = Math.min(w, h) * 0.2; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return new THREE.ShapeGeometry(s, 8); }, [w, h]);
  return (<group position={p}><mesh geometry={g} position={[0, 0, 0.001]}><Mat c={c} /></mesh><mesh geometry={g} scale={[1 + 0.02 / w, 1 + 0.02 / h, 1]}><meshBasicMaterial color={INK} /></mesh></group>);
};
const Flat: React.FC<{ g: React.ReactNode; c: string; p?: V3; r?: V3; s?: V3; o?: number }> = ({ g, c, p, r, s, o = 1 }) => <mesh position={p} rotation={r} scale={s}>{g}<meshBasicMaterial color={c} transparent={o < 1} opacity={o} /></mesh>;

/* ---------- prints ---------- */
const TX: Record<string, THREE.CanvasTexture> = {};
const tex = (k: string, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  if (TX[k]) return TX[k]; const c = document.createElement("canvas"); c.width = c.height = 256; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return (TX[k] = t);
};
const hibiscus = () => tex("hib2", (g) => {
  g.fillStyle = "#2B8E9C"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#24735A"; [[60, 40], [180, 120], [90, 200], [220, 230], [20, 140]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 34, 12, 0.6, 0, 7); g.fill(); });
  const fl = (x: number, y: number, s: number, c: string) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.9, s * 0.55, a, 0, 7); g.fill(); } g.fillStyle = "#F2D66A"; g.beginPath(); g.arc(x, y, s * 0.35, 0, 7); g.fill(); };
  fl(50, 70, 22, "#E0506E"); fl(170, 60, 18, "#F4E8DA"); fl(200, 170, 24, "#E0506E"); fl(70, 180, 16, "#E8A43A"); fl(130, 240, 20, "#F4E8DA");
}, [2, 2]);
const denim = (c: string) => tex("den" + c, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.07)"; for (let i = -256; i < 256; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); } }, [2, 3]);

/* ---------- specs ---------- */
export type Id2 = "you" | "mia" | "dex";
type Body = { H: number; headR: number; shoulder: number; chest: number; waist: number; hip: number; belly: number; bust?: number; legR: number; armR: number; female?: boolean };
type Look = { skinB: string; hair: string; hair2: string; eye: string; top: string; top2: string; pants: string; shoes: string; sole: string; lips?: string };
const DEF: Record<Id2, { body: Body; look: Look }> = {
  you: { body: { H: 1.66, headR: 0.165, shoulder: 0.18, chest: 0.15, waist: 0.135, hip: 0.13, belly: 0, legR: 0.058, armR: 0.048 },
    look: { skinB: "#E2B08C", hair: "#2E211E", hair2: "#4A3530", eye: "#5A3A22", top: "#C9603E", top2: "#EFD9BE", pants: "#34497A", shoes: "#EDE6DE", sole: "#C24A3C" } },
  mia: { body: { H: 1.7, headR: 0.155, shoulder: 0.145, chest: 0.13, waist: 0.095, hip: 0.15, belly: 0, bust: 0.035, legR: 0.056, armR: 0.04, female: true },
    look: { skinB: "#EFC6AA", hair: "#3B2330", hair2: "#5E3A4A", eye: "#3E6E4A", top: "#EADCC8", top2: "#3E8E66", pants: "#2A2636", shoes: "#EDE6DE", sole: "#3E8E66", lips: "#C2566A" } },
  dex: { body: { H: 1.9, headR: 0.17, shoulder: 0.24, chest: 0.2, waist: 0.21, hip: 0.17, belly: 0.1, legR: 0.075, armR: 0.065 },
    look: { skinB: "#B9805A", hair: "#C9463A", hair2: "#A23A30", eye: "#3A2A20", top: "#2B8E9C", top2: "#F0DCC0", pants: "#B89A70", shoes: "#6A4430", sole: "#3E2A20" } },
};

/* ---------- face ---------- */
export type Expr2 = { eyes?: "open" | "closed" | "happy" | "wide"; lid?: number; brow?: number; mouth?: "flat" | "smile" | "grin" | "o" | "frown" | "smirk"; talk?: number; gaze?: [number, number] };
const onS = (R: number, x: number, y: number, lift = 0.002): V3 => [x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift];
const rotS = (R: number, x: number, y: number): V3 => [-Math.asin(y / R), Math.asin(x / R), 0];

const Face: React.FC<{ R: number; e: Expr2; blink: number; look: Look; female?: boolean; style: Style }> = ({ R, e, blink, look, female, style }) => {
  const eyes = blink > 0.6 ? "closed" : e.eyes ?? "open", lid = Math.max(e.lid ?? 0, blink * 0.7), brow = e.brow ?? 0, [gx, gy] = e.gaze ?? [0, 0];
  const talk = e.talk ?? 0, mouth = talk > 0.05 ? "talk" : e.mouth ?? "flat";
  const rich = style !== "A", EX = (rich ? 0.36 : 0.34) * R, EY = (rich ? 0.02 : 0.04) * R;
  const ew = (rich ? 0.17 : 0.095) * R * (eyes === "wide" ? 1.2 : 1), eh = (rich ? 0.21 : 0.16) * R * (eyes === "wide" ? 1.15 : 1);
  const browC = rich ? look.hair : INK;
  const arc = (x: number, y: number, rad: number, th: number, up: boolean, c = INK) => <mesh position={onS(R, x, y)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], up ? 0 : Math.PI]}><torusGeometry args={[rad, th, 8, 28, Math.PI * 0.8]} /><meshBasicMaterial color={c} /></mesh>;
  return (
    <group>
      {[-1, 1].map((sd) => {
        const x = sd * EX;
        if (eyes === "closed" || eyes === "happy") return <group key={sd}>{arc(x, EY - 0.02 * R, ew * 0.95, R * 0.028, eyes === "happy")}{female && rich && [0, 1].map((k) => <Flat key={k} g={<capsuleGeometry args={[R * 0.012, R * 0.06, 4, 8]} />} c={INK} p={onS(R, x + sd * ew * (0.75 + k * 0.2), EY - 0.02 * R + R * 0.03, 0.006)} r={[0, 0, sd * (0.9 + k * 0.3)]} />)}</group>;
        return (
          <group key={sd} position={onS(R, x, EY)} rotation={rotS(R, x, EY)}>
            {rich ? (<>
              <mesh scale={[ew, eh * (1 - lid * 0.5), 0.012]} position={[0, -eh * lid * 0.3, 0]}><sphereGeometry args={[1, 32, 20]} /><meshBasicMaterial color="#FBF8F4" /></mesh>
              <mesh scale={[ew + R * 0.02, eh * (1 - lid * 0.5) + R * 0.02, 0.011]} position={[0, -eh * lid * 0.3, -0.002]}><sphereGeometry args={[1, 32, 20]} /><meshBasicMaterial color={INK} /></mesh>
              <mesh position={[gx * ew * 0.4, -eh * 0.08 + gy * eh * 0.3 - eh * lid * 0.25, 0.008]} scale={[ew * 0.62, eh * 0.62 * (1 - lid * 0.35), 0.004]}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial color={look.eye} /></mesh>
              <mesh position={[gx * ew * 0.4, -eh * 0.08 + gy * eh * 0.3 - eh * lid * 0.25, 0.011]} scale={[ew * 0.32, eh * 0.34, 0.004]}><sphereGeometry args={[1, 20, 12]} /><meshBasicMaterial color="#120C10" /></mesh>
              <mesh position={[gx * ew * 0.4 + ew * 0.22, eh * 0.16, 0.014]} scale={[ew * 0.2, ew * 0.2, 0.003]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
              {/* upper lid line (thick), lashes for her */}
              <mesh position={[0, eh * (1 - lid * 1.05) - R * 0.005, 0.016]} rotation={[0, 0, 0]}><torusGeometry args={[ew * 1.0, R * (female ? 0.03 : 0.022), 6, 24, Math.PI]} /><meshBasicMaterial color={INK} /></mesh>
              {female && [0, 1, 2].map((k) => <Flat key={k} g={<capsuleGeometry args={[R * 0.012, R * 0.07, 4, 8]} />} c={INK} p={[sd * ew * (0.82 + k * 0.12), eh * (0.75 - k * 0.22), 0.016]} r={[0, 0, sd * (0.7 + k * 0.35)]} />)}
            </>) : (<>
              <mesh scale={[ew, eh * (1 - lid * 0.6), 0.01]} position={[0, -eh * lid * 0.4, 0]}><sphereGeometry args={[1, 28, 18]} /><meshBasicMaterial color={INK} /></mesh>
              <mesh position={[ew * 0.35, eh * 0.38, 0.012]} scale={[ew * 0.3, ew * 0.3, 0.004]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
              {female && [0, 1].map((k) => <Flat key={k} g={<capsuleGeometry args={[R * 0.012, R * 0.06, 4, 8]} />} c={INK} p={[sd * ew * (1.0 + k * 0.2), eh * (0.7 - k * 0.3), 0.012]} r={[0, 0, sd * (0.9 + k * 0.4)]} />)}
            </>)}
          </group>
        );
      })}
      {/* brows: shaped, coloured like the hair in B/C */}
      {[-1, 1].map((sd) => { const x = sd * EX, y = (rich ? 0.34 : 0.36) * R + brow * 0.05 * R; return <mesh key={"b" + sd} position={onS(R, x, y, 0.006)} rotation={[rotS(R, x, y)[0], rotS(R, x, y)[1], Math.PI / 2 - sd * (brow * 0.4 + (female ? -0.12 : 0.05))]}><capsuleGeometry args={[R * (female ? 0.022 : 0.034), R * (female ? 0.2 : 0.2), 8, 16]} /><meshBasicMaterial color={browC} /></mesh>; })}
      {rich && <Flat g={<sphereGeometry args={[1, 16, 12]} />} c={shade(look.skinB, 0.86)} p={onS(R, 0, -0.12 * R, 0.01)} s={[R * 0.07, R * 0.06, R * 0.05]} />}
      {(() => {
        const MY = (rich ? -0.38 : -0.38) * R, P = onS(R, 0, MY, 0.006), Rt = rotS(R, 0, MY), lc = female && rich ? look.lips! : INK;
        if (mouth === "flat") return female && rich ? <Flat g={<sphereGeometry args={[1, 20, 12]} />} c={lc} p={P} r={Rt} s={[R * 0.1, R * 0.035, R * 0.02]} /> : <mesh position={P} rotation={[Rt[0], Rt[1], Math.PI / 2]}><capsuleGeometry args={[R * 0.024, R * 0.14, 6, 12]} /><meshBasicMaterial color={INK} /></mesh>;
        if (mouth === "smile" || mouth === "frown" || mouth === "smirk") return <mesh position={mouth === "smirk" ? onS(R, 0.07 * R, MY + 0.02 * R, 0.006) : P} rotation={[Rt[0], Rt[1], mouth === "frown" ? 0 : Math.PI + (mouth === "smirk" ? 0.35 : 0)]}><torusGeometry args={[R * 0.13, R * (female && rich ? 0.035 : 0.026), 8, 28, Math.PI * (mouth === "smirk" ? 0.55 : 0.75)]} /><meshBasicMaterial color={lc} /></mesh>;
        const [w, h] = mouth === "talk" ? [0.1 + talk * 0.05, 0.03 + talk * 0.1] : mouth === "o" ? [0.08, 0.1] : [0.16, 0.1];
        const half = mouth === "grin";
        return (
          <group position={P} rotation={Rt}>
            <mesh scale={[R * (w + 0.025), R * (h + 0.025), 0.009]} position={[0, half ? -R * 0.02 : 0, -0.001]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color={female && rich ? look.lips : INK} side={THREE.DoubleSide} /></mesh>
            <mesh scale={[R * w, R * h, 0.01]} position={[0, half ? -R * 0.02 : 0, 0]}><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI]} /><meshBasicMaterial color="#5E1E2C" side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, -R * h * 0.5, 0.004]} scale={[R * w * 0.6, R * Math.max(0.02, h * 0.35), 0.004]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#D86A7C" /></mesh>
            {half && <mesh position={[0, -R * 0.035, 0.005]}><boxGeometry args={[R * w * 1.6, R * 0.04, 0.003]} /><meshBasicMaterial color="#FBF8FF" /></mesh>}
          </group>
        );
      })()}
      {rich && [-1, 1].map((sd) => <Flat key={"ch" + sd} g={<sphereGeometry args={[1, 16, 10]} />} c={female ? "#E8938A" : shade(look.skinB, 0.9)} p={onS(R, sd * 0.56 * R, -0.2 * R, 0.003)} r={rotS(R, sd * 0.56 * R, -0.2 * R)} s={[R * 0.13, R * 0.07, 0.003]} o={female ? 0.7 : 0.5} />)}
    </group>
  );
};
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) * k, g = ((n >> 8) & 255) * k, b = (n & 255) * k; return "#" + [r, g, b].map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };

/* ---------- hair ---------- */
const Hair: React.FC<{ id: Id2; R: number; look: Look; t: number }> = ({ id, R, look, t }) => {
  if (id === "you") return (<group>
    <group><mesh scale={[R * 1.05, R * 1.07, R * 1.05]} rotation={[-0.45, 0, -0.1]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.15]} /><Mat c={look.hair} /></mesh><mesh scale={[R * 1.05 + 0.016, R * 1.07 + 0.016, R * 1.05 + 0.016]} rotation={[-0.45, 0, -0.1]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.15]} /><InkM /></mesh></group>
    <Blob p={[R * 0.25, R * 0.66, R * 0.6]} s={[R * 0.55, R * 0.18, R * 0.3]} r={[0.2, 0, -0.45]} c={look.hair} />
    <Blob p={[-R * 0.3, R * 0.72, R * 0.52]} s={[R * 0.4, R * 0.16, R * 0.28]} r={[0.2, 0, 0.3]} c={look.hair} />
    {[-0.3, 0.0, 0.3].map((x, i) => <Blob key={i} p={[x * R, R * 1.02, -0.05 * R]} s={[R * 0.14, R * 0.28, R * 0.16]} r={[-0.3, 0, -0.5 + i * 0.25]} c={look.hair} />)}
    <Flat g={<torusGeometry args={[R * 0.5, R * 0.03, 6, 20, 1.4]} />} c={look.hair2} p={[R * 0.05, R * 0.82, R * 0.42]} r={[-0.6, 0, -0.2]} />
  </group>);
  if (id === "mia") { const sw = Math.sin(t * 2.2) * 0.06;
    return (<group>
      <group><mesh scale={[R * 1.06, R * 1.08, R * 1.06]} rotation={[-0.25, 0, 0]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.25]} /><Mat c={look.hair} /></mesh><mesh scale={[R * 1.06 + 0.016, R * 1.08 + 0.016, R * 1.06 + 0.016]} rotation={[-0.25, 0, 0]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.25]} /><InkM /></mesh></group>
      {/* side-swept bangs + face-framing strands */}
      <Blob p={[-R * 0.32, R * 0.6, R * 0.68]} s={[R * 0.5, R * 0.2, R * 0.22]} r={[0.3, 0, 0.55]} c={look.hair} />
      <Blob p={[R * 0.28, R * 0.7, R * 0.58]} s={[R * 0.42, R * 0.17, R * 0.2]} r={[0.25, 0, -0.4]} c={look.hair} />
      {[-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.88, -R * 0.45, R * 0.12]} s={[R * 0.2, R * 0.85, R * 0.26]} r={[0.05, 0, sd * -0.1]} c={look.hair} />)}
      <Blob p={[0, -R * 0.35, -R * 0.55]} s={[R * 0.9, R * 0.9, R * 0.4]} c={look.hair} />
      {/* high ponytail: scrunchie + 4 tapered lobes swinging */}
      <Blob p={[0, R * 0.95, -R * 0.55]} s={[R * 0.17, R * 0.12, R * 0.17]} c={look.top2} />
      <group position={[R * 0.3, R * 0.85, -R * 0.62]} rotation={[0.25 + sw * 0.5, 0, -0.55 + sw]}>
        {[0, 1, 2, 3].map((k) => <Blob key={k} p={[0, -R * (0.25 + k * 0.33), -R * (0.15 + k * 0.08)]} s={[R * (0.3 - k * 0.05), R * 0.3, R * (0.26 - k * 0.04)]} c={k % 2 ? look.hair2 : look.hair} />)}
      </group>
      {[-1, 1].map((sd) => <Blob key={"ear" + sd} p={[sd * R * 1.0, -R * 0.32, R * 0.05]} s={[R * 0.06, R * 0.06, R * 0.06]} c="#E8C25A" ink={false} />)}
    </group>); }
  return (<group>
    <group><mesh scale={[R * 1.08, R * 1.1, R * 1.08]} rotation={[-0.12, 0, 0]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.2]} /><Mat c={look.hair} /></mesh><mesh scale={[R * 1.08 + 0.016, R * 1.1 + 0.016, R * 1.08 + 0.016]} rotation={[-0.12, 0, 0]}><sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 1.2]} /><InkM /></mesh></group>
    <group position={[0, R * 0.42, R * 0.62]} rotation={[0.22, 0, 0]}><mesh><cylinderGeometry args={[R * 0.8, R * 0.8, R * 0.07, 40, 1, false, -Math.PI / 2, Math.PI]} /><Mat c={look.hair2} /></mesh></group>
    {[-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.9, R * 0.02, 0]} s={[R * 0.09, R * 0.22, R * 0.17]} c="#9A948E" />)}
    {Array.from({ length: 30 }, (_, i) => { const a = -2.55 + (i / 29) * 2.1; return <Flat key={i} g={<sphereGeometry args={[R * 0.02, 8, 6]} />} c="#6A5A50" p={onS(R, Math.cos(a) * 0.58 * R, Math.sin(a) * 0.62 * R - 0.06 * R, 0.004)} />; })}
  </group>);
};

/* ---------- the character ---------- */
export const Char2: React.FC<{ id: Id2; style: Style; pose: Pose; e?: Expr2; blink?: number; p?: V3; ry?: number; t?: number }> = ({ id, style, pose, e = {}, blink = 0, p = [0, 0, 0], ry = 0, t = 0 }) => {
  const { body: B, look: L } = DEF[id]; const H = B.H, R = B.headR;
  const skin = style === "A" ? "#F1EAE6" : L.skinB;
  const hipY = H * 0.48 + (pose.bob ?? 0), shY = H * 0.48 + H * 0.3 + (pose.bob ?? 0), neck = H * 0.04;
  const thigh = H * 0.24, shin = H * 0.21, upper = H * 0.17, fore = H * 0.15;
  const torso = useMemo(() => {
    const h = shY - hipY + 0.05, bs = B.bust ?? 0;
    const pts: [number, number][] = [[0.001, -0.07], [B.hip, -0.06], [B.hip + 0.01, 0.02], [B.hip * 0.92 + B.belly * 0.6, h * 0.22], [B.waist + B.belly, h * 0.42], [B.chest + bs * 0.4 + B.belly * 0.5, h * 0.62], [B.chest + bs, h * 0.72], [B.chest, h * 0.85], [B.shoulder * 0.8, h * 0.96], [0.06, h + 0.015], [0.001, h + 0.02]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  }, [id, hipY, shY]);
  const W = style === "C" ? 0.02 : 0.016, depth = B.female ? 0.7 : 0.72;
  const top = id === "dex" ? hibiscus() : undefined, pm = denim(L.pants);
  const legP = (sd: number) => (sd < 0 ? pose.legL : pose.legR) ?? [0, 0];
  return (
    <StyleCtx.Provider value={style}>
      <group position={p} rotation={[0, ry, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}><circleGeometry args={[B.shoulder + 0.1, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.25} /></mesh>
        <group rotation={[pose.lean ?? 0, 0, 0]}>
          {[-1, 1].map((sd) => { const [hp, kn] = legP(sd), shorts = id === "dex";
            return (
              <group key={sd} position={[sd * B.hip * 0.62, hipY, 0]} rotation={[-hp, 0, 0]}>
                {shorts ? <><Limb len={thigh * 0.6} r={B.legR * 1.45} r2={B.legR * 1.3} c={L.pants} /><group position={[0, -thigh * 0.6, 0]}><Limb len={thigh * 0.4} r={B.legR * 0.85} c={skin} /></group></> : <Limb len={thigh} r={B.legR * (B.female ? 1.2 : 1.12)} r2={B.legR * 0.92} c={L.pants} map={pm} />}
                <group position={[0, -thigh, 0]} rotation={[kn, 0, 0]}>
                  <Limb len={shin} r={shorts ? B.legR * 0.78 : B.legR * 0.92} r2={shorts ? B.legR * 0.6 : B.legR * 0.8} c={shorts ? skin : L.pants} map={shorts ? undefined : pm} />
                  <group position={[0, -shin, 0]} rotation={[-(kn - hp) * 0.4, 0, 0]}>
                    <Blob p={[0, -0.025, 0.055]} s={[0.058, 0.05, 0.13]} c={L.shoes} />
                    <Blob p={[0, -0.06, 0.055]} s={[0.062, 0.022, 0.135]} c={L.sole} />
                    {id !== "dex" && <Flat g={<boxGeometry args={[0.07, 0.006, 0.04]} />} c={L.sole} p={[0, 0.01, 0.1]} r={[0.5, 0, 0]} />}
                  </group>
                </group>
              </group>
            ); })}
          <group position={[0, hipY, 0]} scale={[1, 1, depth]}>
            <mesh geometry={torso}><Mat c={L.top} map={top} /></mesh>
            <mesh geometry={torso} scale={[1 + W / B.chest, 1 + W * 0.5, 1 + W / B.chest]}><InkM /></mesh>
          </group>
          <Costume id={id} B={B} L={L} hipY={hipY} shY={shY} depth={depth} />
          {[-1, 1].map((sd) => { const a = sd < 0 ? pose.L : pose.R, short = id !== "you";
            return (
              <group key={sd} position={[sd * B.shoulder, shY - 0.045, 0]} rotation={[-a.pitch, a.twist ?? 0, sd * a.roll]}>
                {short ? <><Limb len={upper * 0.45} r={B.armR * 1.35} c={L.top} map={top} /><group position={[0, -upper * 0.45, 0]}><Limb len={upper * 0.55} r={B.armR * 0.95} r2={B.armR * 0.85} c={skin} /></group></> : <Limb len={upper} r={B.armR * 1.15} r2={B.armR * 1.05} c={L.top} />}
                <group position={[0, -upper, 0]} rotation={[-a.elbow, 0, 0]}>
                  <Limb len={fore} r={short ? B.armR * 0.82 : B.armR * 1.05} r2={short ? B.armR * 0.7 : B.armR} c={short ? skin : L.top} />
                  {!short && <Blob p={[0, -fore + 0.01, 0]} s={[B.armR * 1.15, 0.025, B.armR * 1.15]} c={L.top2} />}
                  <Hand y={-fore - 0.045} sd={sd} skin={skin} style={style} k={B.female ? 0.85 : id === "dex" ? 1.2 : 1} />
                </group>
              </group>
            ); })}
          <group position={[0, shY, 0]}>
            <group position={[0, neck, 0]}><Limb len={neck + 0.05} r={B.female ? 0.038 : 0.048} c={skin} /></group>
            <group position={[0, neck + R * 0.98, 0]} rotation={[pose.nod ?? 0, pose.yaw ?? 0, pose.tilt ?? 0]}>
              <Blob s={[R, R * (style === "A" ? 1 : 1.06), R * 0.97]} c={skin} seg={64} />
              {style !== "A" && [-1, 1].map((sd) => <Blob key={sd} p={[sd * R * 0.97, -R * 0.08, 0]} s={[R * 0.12, R * 0.18, R * 0.08]} c={skin} />)}
              <Face R={R} e={e} blink={blink} look={L} female={B.female} style={style} />
              <Hair id={id} R={R} look={L} t={t} />
            </group>
          </group>
        </group>
      </group>
    </StyleCtx.Provider>
  );
};

const Hand: React.FC<{ y: number; sd: number; skin: string; style: Style; k: number }> = ({ y, sd, skin, style, k }) => (
  <group position={[0, y, 0]} scale={k}>
    <Blob s={[0.045, 0.05, 0.022]} c={skin} />
    {style === "A" ? <Blob p={[0, -0.04, 0.005]} s={[0.042, 0.03, 0.02]} c={skin} /> :
      [-0.027, -0.009, 0.009, 0.027].map((x, i) => <group key={i} position={[x, -0.035, 0.004]} rotation={[0.25 + i * 0.05, 0, 0]}><Limb len={0.04 - Math.abs(i - 1.5) * 0.005} r={0.0085} c={skin} /></group>)}
    <group position={[sd * -0.04, 0.0, 0.012]} rotation={[0.3, 0, sd * 0.8]}><Limb len={0.035} r={0.01} c={skin} /></group>
  </group>
);

const Costume: React.FC<{ id: Id2; B: Body; L: Look; hipY: number; shY: number; depth: number }> = ({ id, B, L, hipY, shY, depth }) => {
  const fz = B.chest * depth + 0.004, mid = (hipY + shY) / 2;
  if (id === "you") return (<>
    <group position={[0, shY - 0.02, -0.05]} rotation={[1.25, 0, 0]}><mesh><torusGeometry args={[0.12, 0.045, 16, 36]} /><Mat c={L.top} /></mesh><mesh scale={1.12}><torusGeometry args={[0.12, 0.045, 16, 36]} /><InkM /></mesh></group>
    {[-0.04, 0.04].map((x) => <group key={x} position={[x, shY - 0.05, fz + 0.012]}><Limb len={0.13} r={0.006} c={L.top2} /><Blob p={[0, -0.135, 0]} s={[0.011, 0.016, 0.011]} c={L.top2} ink={false} /></group>)}
    <Panel p={[0, hipY + 0.1, fz - 0.004]} w={0.2} h={0.09} c={shade(L.top, 0.9)} />
    <group position={[0, hipY + 0.015, 0]} scale={[1, 1, depth]}><mesh><cylinderGeometry args={[B.hip + 0.018, B.hip + 0.018, 0.05, 48, 1, true]} /><Mat c={L.top2} /></mesh></group>
    <Flat g={<boxGeometry args={[0.006, 0.12, 0.002]} />} c={shade(L.pants, 1.4)} p={[0.05, hipY - 0.04, fz - 0.01]} />
  </>);
  if (id === "mia") return (<>
    <Panel p={[0, hipY + 0.08, fz + 0.01]} w={0.2} h={0.26} c={L.top2} />
    <Panel p={[0, shY - 0.13, fz + 0.018]} w={0.13} h={0.13} c={L.top2} />
    <Panel p={[0, hipY + 0.05, fz + 0.022]} w={0.12} h={0.06} c={shade(L.top2, 0.82)} />
    <Flat g={<boxGeometry args={[0.075, 0.03, 0.004]} />} c="#FBF8FF" p={[0.055, shY - 0.11, fz + 0.022]} />
    <Flat g={<boxGeometry args={[0.04, 0.007, 0.002]} />} c={INK} p={[0.055, shY - 0.11, fz + 0.025]} />
    <group position={[0, hipY + 0.06, 0]} scale={[1, 1, depth]}><mesh><cylinderGeometry args={[B.waist + 0.012, B.waist + 0.012, 0.03, 40, 1, true]} /><Mat c={L.top2} /></mesh></group>
    {[-1, 1].map((sd) => <Flat key={sd} g={<capsuleGeometry args={[0.007, 0.2, 4, 8]} />} c={L.top2} p={[sd * 0.05, shY - 0.02, fz - 0.02]} r={[0.2, 0, sd * 0.3]} />)}
  </>);
  return (<>
    <Flat g={<boxGeometry args={[0.012, shY - hipY - 0.06, 0.004]} />} c={L.top2} p={[0, mid, fz + B.belly * 0.6 + 0.012]} />
    {[0.2, 0.35, 0.5, 0.65].map((k) => <Flat key={k} g={<circleGeometry args={[0.01, 10]} />} c={L.top2} p={[0.02, hipY + (shY - hipY) * k, fz + B.belly * (0.9 - k) + 0.016]} />)}
    {[-1, 1].map((sd) => <Blob key={sd} p={[sd * 0.08, shY - 0.03, fz - 0.03]} s={[0.065, 0.035, 0.012]} r={[0.3, 0, sd * 0.5]} c={L.top2} />)}
    <group position={[0, hipY - 0.01, 0]} scale={[1, 1, depth]}><mesh><cylinderGeometry args={[B.hip + 0.025, B.hip + 0.025, 0.045, 48, 1, true]} /><Mat c="#5E3E28" /></mesh></group>
    <Flat g={<boxGeometry args={[0.05, 0.035, 0.006]} />} c="#D8B45A" p={[0, hipY - 0.01, (B.hip + 0.025) * depth + 0.004]} />
  </>);
};
