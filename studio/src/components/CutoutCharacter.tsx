import React, { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import { continueRender, delayRender } from "remotion";
import charactersData from "../data/characters.json";
import { EmotionName, EMOTION_LIBRARY } from "../utils/emotions";
import { GESTURES, blendGesture, hitEase } from "../utils/gestures";
import { mulberry32 } from "../utils/anim";
import { CharacterId, CharacterSvg } from "./CharacterSvg";

export type { CharacterId };

/**
 * WHY THIS FILE LOOKS LIKE THIS (fix for "characters invisible in real renders"):
 *  1. drei <Html> is a DOM overlay that Remotion's frame capture does not render reliably.
 *  2. Textures must be prepared OUTSIDE <ThreeCanvas> (in the normal React tree) with
 *     delayRender(), because children of ThreeCanvas mount asynchronously and a delayRender() made
 *     inside them can register AFTER Remotion has already taken the screenshot (verified: the
 *     render finished with an empty texture).
 * So: characterMarkup() builds the SVG string from the SAME CharacterSvg rig, useSvgTextures()
 * rasterises all of them to canvas textures (blocking the capture until ready), and
 * <CutoutCharacter texture=... /> draws that texture on a plane inside the 3D scene
 * (depth-sorted, post-processed, shadow disc on the ground).
 *
 * SVG region captured (svg units): x -40..320, y 60..380. Feet sit at svg y=364; the figure is about
 * 278 svg units tall (feet to head top), mapped to 2.0 world units at scale 1.
 */
const REGION = { x: -40, y: -30, w: 360, h: 420 };
const TEX_SCALE = 4; // texture pixels per svg unit
const WORLD_PER_UNIT = 2.0 / 392;
const FEET_SVG_Y = 390;
const PLANE_W = REGION.w * WORLD_PER_UNIT;
const PLANE_H = REGION.h * WORLD_PER_UNIT;
const PLANE_CENTER_Y = PLANE_H / 2 - (REGION.y + REGION.h - FEET_SVG_Y) * WORLD_PER_UNIT;

export interface CharacterMarkupInput {
  characterId: CharacterId;
  emotion: EmotionName;
  frame: number;
  fps: number;
  rmsAmplitude?: number;
  spectralCentroid?: number;
  stepOnTwos?: boolean;
  layer?: "all" | "lower" | "torso" | "head";
  turn?: number;
  look?: "rick" | "miko";
  collar?: boolean;
  body?: string;
  armOff?: number[];
}

/** Pure function: the exact SVG markup for one character on one frame (blink/breath/talk included). */
export function characterMarkup(i: CharacterMarkupInput): string {
  const { characterId, emotion, frame, fps, rmsAmplitude = 0, spectralCentroid = 0.5, stepOnTwos = true, layer = "all", turn = 0, look = "rick", collar = false, body, armOff } = i;
  const charFrame = stepOnTwos ? Math.floor(frame / 2) * 2 : frame;
  let seed = 2166136261;
  for (let k = 0; k < characterId.length; k++) seed = Math.imul(seed ^ characterId.charCodeAt(k), 16777619);
  seed = seed >>> 0;

  const cycleLen = Math.floor(fps * 3.1);
  const cycle = Math.floor(charFrame / (fps * 3.1));
  const rng = mulberry32(seed + cycle);
  const blinkStartT = rng() * 2.4;
  const localT = (charFrame % cycleLen) / fps;
  const isBlinking = localT >= blinkStartT && localT < blinkStartT + 0.12;
  const breathY = look === "miko" ? 0 : Math.sin(charFrame * 0.12 + (seed % 7)) * 2.5;
  const talkNod = look === "miko" ? 0 : rmsAmplitude > 0.18 ? Math.sin(charFrame * 0.65) * 3.2 * rmsAmplitude : 0;

  const markup = renderToStaticMarkup(
    <CharacterSvg
      characterId={characterId}
      emotion={emotion}
      rmsAmplitude={rmsAmplitude}
      spectralCentroid={spectralCentroid}
      isBlinking={isBlinking}
      breathY={breathY}
      talkNod={talkNod}
      uid={`${characterId}-3d`}
      layer={layer}
      turn={turn}
      look={look}
      collar={collar}
      body={body}
      armOff={armOff}
      browLiftL={GESTURES[emotion]?.browLiftL ?? 0}
      browLiftR={GESTURES[emotion]?.browLiftR ?? 0}
    />
  );
  // miko look: bold ink (outline widths x1.0; brush-ring outlines are fills set ~4.5 units thick)
  return look === "miko" ? markup.replace(/stroke-width="([0-9.]+)"/g, (_m, w) => `stroke-width="${(parseFloat(w) * 1.0).toFixed(2)}"`) : markup;
}

function toDataUrl(markup: string): string {
  const svg = markup.replace(
    /<svg[^>]*>/,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${REGION.w * TEX_SCALE}" height="${REGION.h * TEX_SCALE}" viewBox="${REGION.x} ${REGION.y} ${REGION.w} ${REGION.h}">`
  );
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function loadTexture(markup: string): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = REGION.w * TEX_SCALE;
      canvas.height = REGION.h * TEX_SCALE;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => reject(new Error("Character SVG failed to load"));
    img.src = toDataUrl(markup);
  });
}

const TEX_CACHE = new Map<string, THREE.CanvasTexture>();
const MAX_CACHE = 100;
function cacheSet(k: string, t: THREE.CanvasTexture) {
  TEX_CACHE.set(k, t);
  if (TEX_CACHE.size > MAX_CACHE) {
    const first = TEX_CACHE.keys().next().value as string;
    TEX_CACHE.get(first)?.dispose();
    TEX_CACHE.delete(first);
  }
}

/**
 * Call this in the normal React tree (NOT inside ThreeCanvas). Pass {key: markup}. Returns {key: texture|null}.
 * Textures are cached by markup (instant when seen before) and the previous texture of a key is held while the
 * new one rasterises, so a character can never pop out for a frame. The capture is blocked until every
 * texture is ready and several animation frames have passed.
 */
export function useSvgTextures(markups: Record<string, string>): Record<string, THREE.CanvasTexture | null> {
  const signature = JSON.stringify(markups);
  const [, setTick] = useState(0);
  const lastRef = useRef<Record<string, THREE.CanvasTexture>>({});
  const handleFor = useRef<{ sig: string; handle: number } | null>(null);

  const missing = Object.entries(markups).filter(([, m]) => !TEX_CACHE.has(m));
  if (missing.length > 0 && (!handleFor.current || handleFor.current.sig !== signature)) {
    handleFor.current = { sig: signature, handle: delayRender("character textures") };
  }

  useEffect(() => {
    const mine = handleFor.current;
    if (!mine || mine.sig !== signature) return;
    let cancelled = false;
    let r = 0;
    const todo = Object.values(markups).filter((m) => !TEX_CACHE.has(m));
    Promise.all(todo.map(async (m) => [m, await loadTexture(m)] as const))
      .then((pairs) => {
        pairs.forEach(([m, t]) => cacheSet(m, t));
        if (cancelled) { continueRender(mine.handle); return; }
        setTick((x) => x + 1);
        let n = 0;
        const step = () => { if (++n < 4) r = requestAnimationFrame(step); else setTimeout(() => continueRender(mine.handle), 150); };
        r = requestAnimationFrame(step);
      })
      .catch((e) => { continueRender(mine.handle); throw e; });
    return () => { cancelled = true; cancelAnimationFrame(r); };
  }, [signature]);

  const out: Record<string, THREE.CanvasTexture | null> = {};
  for (const [k, m] of Object.entries(markups)) {
    const t = TEX_CACHE.get(m) ?? lastRef.current[k] ?? null;
    if (t) lastRef.current[k] = t;
    out[k] = t;
  }
  return out;
}

export const LAYERS = ["lower", "torso", "head"] as const;
export type LayerName = (typeof LAYERS)[number];
const U = WORLD_PER_UNIT;
const INK_COL = "#231A29";
const HIP_Y = 278; // svg y of hips
const NECK_Y = 186; // svg y of head pivot (chin)
const NECK_Y_MIKO = 128; // miko: pivot sits at the base of the thin neck

/** Resting 3/4 turn per character (never dead-front), sign + size seeded by id. */
export function restingTurn(id: string): number {
  let h = 7;
  for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) >>> 0;
  return (h % 2 ? 1 : -1) * (0.18 + ((h >>> 3) % 5) * 0.04);
}
const hashStr = (id: string) => id.split("").reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const D2R = Math.PI / 180;
const wx = (sx: number) => (sx - 140) * U;
const wy = (sy: number) => (HIP_Y - sy) * U; // relative to the hip

type V2 = [number, number];

/** Smooth tapered ribbon along a sub-range [tStart, tEnd] of the quadratic Bezier a->mid->b. */
function subRibbonGeometry(
  a: V2, mid: V2, b: V2, w0: number, w1: number,
  tStart = 0, tEnd = 1, wob = 0.22,
  maskChest = false, fillW0 = w0, fillW1 = w1,
  litOffset = 0,
): THREE.BufferGeometry {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const ctrl: V2 = [mx + 1.55 * (mid[0] - mx), my + 1.55 * (mid[1] - my)];
  const N = 26, pos: number[] = [], idx: number[] = [];
  const P: V2[] = [], T: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = tStart + (tEnd - tStart) * (i / N), u = 1 - t;
    T.push(t);
    P.push([u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0], u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1]]);
  }
  const chest: V2 = [140, 178];
  for (let i = 0; i <= N; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(N, i + 1)];
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const t = T[i];
    let nx = -ty, ny = tx;
    let cx = P[i][0], cy = P[i][1];
    if (litOffset !== 0) {
      let lnx = nx, lny = ny;
      if (lnx * -0.65 + lny * -0.75 < 0) { lnx = -lnx; lny = -lny; }
      const fw = (fillW0 + (fillW1 - fillW0) * t) * 0.5 - litOffset;
      cx += lnx * fw; cy += lny * fw;
    }
    const baseW = (w0 + (w1 - w0) * t + (litOffset === 0 ? 0.5 * Math.sin(Math.PI * t) : 0) + wob * Math.sin(t * 9 + 1.3)) * 0.5;
    let wPlus = baseW, wMinus = baseW;
    if (maskChest && t < 0.22) {
      const m = Math.max(0, Math.min(1, (t - 0.05) / 0.17));
      const km = m * m * (3 - 2 * m);
      const fw = (fillW0 + (fillW1 - fillW0) * t) * 0.5;
      const dPlus = Math.hypot(cx + nx * baseW - chest[0], cy + ny * baseW - chest[1]);
      const dMinus = Math.hypot(cx - nx * baseW - chest[0], cy - ny * baseW - chest[1]);
      if (dPlus < dMinus) wPlus = fw + (baseW - fw) * km;
      else wMinus = fw + (baseW - fw) * km;
    }
    pos.push(wx(cx + nx * wPlus), wy(cy + ny * wPlus), 0, wx(cx - nx * wMinus), wy(cy - ny * wMinus), 0);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Brush-like limb: tapered ribbon along a quadratic curve through shoulder->elbow->wrist (or hip->knee->ankle). */
function ribbonGeometry(a: V2, mid: V2, b: V2, w0: number, w1: number, wob: number): THREE.BufferGeometry {
  return subRibbonGeometry(a, mid, b, w0, w1, 0, 1, wob);
}

const INK_MAT = { color: INK_COL, toneMapped: false, side: THREE.DoubleSide } as const;
const bowed = (a: V2, b: V2, bow: number): V2 => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [(a[0] + b[0]) / 2 + (-dy / l) * bow, (a[1] + b[1]) / 2 + (dx / l) * bow];
};
const Disc: React.FC<{ p: V2; d: number; z?: number; col?: string }> = ({ p, d, z = 0, col }) => (
  <mesh position={[wx(p[0]), wy(p[1]), z]} scale={[d * 0.5 * U, d * 0.5 * U, 1]}><circleGeometry args={[1, 28]} /><meshBasicMaterial {...INK_MAT} {...(col ? { color: col } : {})} /></mesh>
);

/** One bone: a tapered brush ribbon (slight bow so it never looks like a ruler line). */
const Bone: React.FC<{ a: V2; b: V2; w0: number; w1: number; bow?: number; col?: string }> = ({ a, b, w0, w1, bow = 1.4, col }) => {
  const key = [a, b].map((p) => p.map((v) => v.toFixed(2)).join(",")).join("|") + w0 + w1 + bow;
  const m = bowed(a, b, bow);
  const geo = React.useMemo(() => ribbonGeometry(a, m, b, w0, w1, 0.22), [key]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo}><meshBasicMaterial {...INK_MAT} {...(col ? { color: col } : {})} /></mesh>;
};

const CurveRibbon: React.FC<{
  a: V2; mid: V2; b: V2; w0: number; w1: number;
  tStart?: number; tEnd?: number; wob?: number; col?: string;
  maskChest?: boolean; fillW0?: number; fillW1?: number; litOffset?: number;
}> = ({ a, mid, b, w0, w1, tStart = 0, tEnd = 1, wob = 0.1, col, maskChest = false, fillW0 = w0, fillW1 = w1, litOffset = 0 }) => {
  const key = `${a[0].toFixed(1)},${a[1].toFixed(1)}|${mid[0].toFixed(1)},${mid[1].toFixed(1)}|${b[0].toFixed(1)},${b[1].toFixed(1)}|${w0}|${w1}|${tStart}|${tEnd}|${maskChest}|${litOffset}`;
  const geo = React.useMemo(
    () => subRibbonGeometry(a, mid, b, w0, w1, tStart, tEnd, wob, maskChest, fillW0, fillW1, litOffset),
    [key]
  );
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo}><meshBasicMaterial {...INK_MAT} {...(col ? { color: col } : {})} /></mesh>;
};

/** Jointed limb: root -> joint (elbow/knee) -> tip. In Miko mode, one continuous Bezier sleeve (no visible elbow joint). */
const Limb: React.FC<{ a: V2; mid: V2; b: V2; w0: number; wj: number; w1: number; z: number; hand?: number; thumb?: boolean; fillU?: string; fillF?: string; skin?: string; front?: boolean }> = ({ a, mid, b, w0, wj, w1, z, hand = 0, thumb = false, fillU, fillF, skin, front = false }) => {
  const fx = b[0] - mid[0], fy = b[1] - mid[1], fl = Math.hypot(fx, fy) || 1;
  if (fillU && fillF) {
    // miko limb: continuous smooth Bezier sleeve + subtle highlight + round hand; no elbow joint bump or front-chest shoulder seam
    const k = 4.4;
    const split = fillU !== fillF;
    const rimCol = mixHex(fillU, "#FFF6DD", 0.20);
    return (
      <group position={[0, 0, z]}>
        <CurveRibbon a={a} mid={mid} b={b} w0={w0} w1={w1} wob={0.08} maskChest={front} fillW0={w0 - k} fillW1={w1 - k} />
        <Disc p={a} d={w0} z={front ? -0.09 : 0} />
        {hand > 0 && <Disc p={b} d={hand} />}
        <group position={[0, 0, 0.004]}>
          {split ? (<>
            <CurveRibbon a={a} mid={mid} b={b} w0={w0 - k} w1={w1 - k} tStart={0} tEnd={0.52} wob={0.05} col={fillU} />
            <CurveRibbon a={a} mid={mid} b={b} w0={w0 - k} w1={w1 - k} tStart={0.48} tEnd={1} wob={0.05} col={fillF} />
          </>) : (
            <CurveRibbon a={a} mid={mid} b={b} w0={w0 - k} w1={w1 - k} wob={0.05} col={fillU} />
          )}
          <Disc p={a} d={w0 - k} col={fillU} />
        </group>
        {fillU !== skin && (
          <group position={[0, 0, 0.005]}>
            <CurveRibbon a={a} mid={mid} b={b} w0={1.4} w1={1.1} tStart={0.10} tEnd={0.88} wob={0} col={rimCol} fillW0={w0 - k} fillW1={w1 - k} litOffset={0.5} />
          </group>
        )}
        {hand > 0 && (
          <>
            <Disc p={b} d={hand - k * 0.8} z={0.006} col="#D5C4D8" />
            <Disc p={[b[0] - hand * 0.06, b[1] - hand * 0.07]} d={hand - k * 0.8 - 2.6} z={0.007} col={skin} />
          </>
        )}
      </group>
    );
  }
  return (
    <group position={[0, 0, z]}>
      <Bone a={a} b={mid} w0={w0} w1={wj} />
      <Bone a={mid} b={b} w0={wj} w1={w1} />
      <Disc p={a} d={w0} />
      <Disc p={mid} d={wj * 1.12} />
      {hand > 0 && <Disc p={b} d={hand} />}
      {thumb && <Disc p={[b[0] + (fx / fl) * hand * 0.18 + (-fy / fl) * hand * 0.42, b[1] + (fy / fl) * hand * 0.18 + (fx / fl) * hand * 0.42]} d={hand * 0.42} />}
    </group>
  );
};

/** Mop: ink-outlined wooden pole + cream mop head dragging on the floor with a wet shadow. */
const MopMesh: React.FC<{ top: [number, number, number]; base: [number, number, number] }> = ({ top, base }) => {
  const d = new THREE.Vector3(top[0] - base[0], top[1] - base[1], top[2] - base[2]);
  const len = d.length(); d.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const mid: [number, number, number] = [(top[0] + base[0]) / 2, (top[1] + base[1]) / 2, (top[2] + base[2]) / 2];
  const bs = { toneMapped: false, side: THREE.BackSide } as const;
  return (
    <group>
      <group position={mid} quaternion={q}>
        <mesh><cylinderGeometry args={[0.034, 0.034, len, 12]} /><meshBasicMaterial color={INK_COL} {...bs} /></mesh>
        <mesh><cylinderGeometry args={[0.022, 0.022, len, 12]} /><meshBasicMaterial color="#9A6A3A" toneMapped={false} /></mesh>
      </group>
      <group position={base}>
        <mesh position={[0, -0.01, -0.02]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.36, 24]} /><meshBasicMaterial color="#6B4A3A" transparent opacity={0.22} /></mesh>
        <mesh scale={[0.33, 0.11, 0.18]}><sphereGeometry args={[1, 20, 14]} /><meshBasicMaterial color={INK_COL} {...bs} /></mesh>
        <mesh scale={[0.3, 0.085, 0.15]}><sphereGeometry args={[1, 20, 14]} /><meshBasicMaterial color="#EFE4C8" toneMapped={false} /></mesh>
        <mesh position={[0, 0.07, 0]} scale={[0.31, 0.03, 0.16]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#C9A66B" toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

/** Soft warm halo behind the character (about 6-7% lift) so the eye lands on the speaker. */
let GLOW_TEX: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 126);
  gr.addColorStop(0, "rgba(255,238,200,1)"); gr.addColorStop(0.45, "rgba(255,230,180,0.55)"); gr.addColorStop(1, "rgba(255,220,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  GLOW_TEX = new THREE.CanvasTexture(c);
  GLOW_TEX.colorSpace = THREE.SRGBColorSpace;
  return GLOW_TEX;
}
const LIFT = new THREE.Color(1.05, 1.05, 1.05);
function mixHex(a: string, b: string, t: number): string {
  const pa = new THREE.Color(a), pb = new THREE.Color(b);
  return "#" + pa.lerp(pb, t).getHexString();
}

export interface CutoutCharacterProps {
  characterId: CharacterId;
  position: [number, number, number];
  scale?: number;
  textures: Partial<Record<LayerName, THREE.Texture | null>>;
  flipX?: boolean;
  camPos?: [number, number, number];
  lookAt?: [number, number, number];
  emotion?: EmotionName;
  prevEmotion?: EmotionName;
  sinceT?: number; // seconds since `emotion` started (drives the eased transition)
  time?: number; // seconds (continuous, NOT stepped) -> smooth joints
  talking?: boolean;
  focus?: boolean; // speaker gets the halo
  look?: "rick" | "miko";
  turn?: number; // dynamic face/head turn (-1..1); drives head yaw + slight body lag
  smoothTurn?: number; // unquantised turn for silky 3D yaw while SVG textures use quantised `turn`
  tone?: string; // multiplies the flat texture colour so characters sit in the scene light
  isNight?: boolean;
}

/** Two-bone IK: elbow position for root->tip, choosing the solution whose elbow lies toward `pole`. */
function solveElbow(root: V2, tip: V2, l1: number, l2: number, pole: V2): { E: V2; W: V2 } {
  let dx = tip[0] - root[0], dy = tip[1] - root[1];
  let d = Math.hypot(dx, dy) || 1; const dMax = (l1 + l2) * 0.998, dMin = Math.abs(l1 - l2) + 4;
  if (d > dMax) { dx *= dMax / d; dy *= dMax / d; d = dMax; }
  if (d < dMin) { dx *= dMin / d; dy *= dMin / d; d = dMin; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d, uy = dy / d;
  const c1: V2 = [root[0] + ux * a - uy * h, root[1] + uy * a + ux * h];
  const c2: V2 = [root[0] + ux * a + uy * h, root[1] + uy * a - ux * h];
  const mx = root[0] + dx / 2, my = root[1] + dy / 2;
  const sc = (c: V2) => (c[0] - mx) * pole[0] + (c[1] - my) * pole[1];
  return { E: sc(c1) >= sc(c2) ? c1 : c2, W: [root[0] + dx, root[1] + dy] };
}

/**
 * Rick-style rig: 3 painted layers (skirt/torso/head) + REAL 2-bone ink limbs (brush ribbons, visible elbow/knee joints).
 * Every joint is continuous-time (never on twos). Body language comes from GESTURES (wrist targets + elbow poles), blended
 * between emotions with a small overshoot; overlapping action: wrist lags shoulder, head lags torso, chest breathes.
 */
export const CutoutCharacter: React.FC<CutoutCharacterProps> = ({ characterId, position, scale = 1, textures, flipX = false, camPos, lookAt, emotion = "neutral", prevEmotion, sinceT = 99, time = 0, talking = false, focus = false, look = "rick", turn, smoothTurn, tone, isNight = false }) => {
  const spec = (charactersData.cast as Record<string, any>)[characterId] || charactersData.cast.taster_protagonist;
  const pose = EMOTION_LIBRARY[emotion] || EMOTION_LIBRARY.neutral;
  const M = look === "miko";
  const scrub = M && emotion === "scrub";
  const cradle = M && emotion === "cradle_calm";
  const finalScale = scale * (spec.heightScale ?? 1.0);
  const h = hashStr(characterId);
  const ph = (h % 628) / 100;
  const yawTurn = smoothTurn ?? turn;
  const toward = (t?: [number, number, number]) => (t ? Math.atan2(t[0] - position[0], t[2] - position[2]) : 0);
  const clampA = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  const bodyYaw = (camPos ? clampA(toward(camPos) * 0.5, 0.5) : 0) + (yawTurn !== undefined ? yawTurn * 0.16 : 0);
  const headYaw = bodyYaw + (lookAt ? clampA(toward(lookAt) - toward(camPos), 0.35) * 0.4 : 0) + (yawTurn !== undefined ? yawTurn * 0.42 : restingTurn(characterId) * 0.25);

  const t = time;
  const gTo = GESTURES[emotion] || GESTURES.neutral;
  const gFrom = GESTURES[prevEmotion || emotion] || gTo;
  const w = prevEmotion && prevEmotion !== emotion ? hitEase(sinceT / 0.55) : 1;
  const g = blendGesture(gFrom, gTo, w);
  const env = talking ? Math.max(0, Math.min(1, 0.45 + 0.4 * Math.sin(t * 3.1 + ph) + 0.2 * Math.sin(t * 7.3 + 1))) : 0;
  const lean = pose.torsoLeanDeg + (M ? 2.5 : 1.2) * Math.sin(t * 1.25 + ph) + (scrub ? 2.8 * Math.sin(t * 3.4) : 0) + (cradle ? 2.4 * Math.sin(t * 1.1) : 0) + (talking ? 0.9 * env : 0);
  const breath = 1 + (M ? 0.023 : 0.014) * Math.sin((t * 2 * Math.PI) / 3.1 + ph);
  const tilt = pose.headTiltDeg + (M ? 2.8 : 1.6) * Math.sin(t * 1.4 + ph * 1.3 - 0.5) + (cradle ? 2.8 * Math.sin(t * 1.1 - 0.35) : 0) + (talking ? 2.4 * Math.sin(t * 6.4 + ph) * env : 0);

  // hand targets: pose + idle drift (lagging the shoulder) + speech beats + fidget (wringing)
  const idle = (k: number, amp: number) => amp * (Math.sin(t * 1.05 + ph + k) + 0.6 * Math.sin(t * 2.15 + ph * 2 + k));
  const beat = env * (Math.sin(t * 5.1 + ph) * 0.5 + 0.5);
  const fid = g.fidget * 5;
  const lift = g.shrug;
  const L1 = M ? 76 : 46, L2 = M ? 68 : 42;
  const SK = M ? 1.55 : 1; // miko arm reach vs the original gesture table
  const mkArm = (side: 1 | -1) => {
    const tgt = side === 1 ? g.R : g.L;
    const pole = side === 1 ? g.poleR : g.poleL;
    const S: V2 = [140 + side * (M ? 40 : 42), (M ? 152 : 206) - lift];
    const front = side === 1;
    const ampX = M ? 4.6 : 1.6, ampY = M ? 4.2 : 1.4;
    const pres = M && emotion === "present_palm" && front ? Math.sin(t * 1.8) * 6.0 : 0;
    const tx = tgt[0] + idle(side, ampX) + (front ? beat * 9 : beat * 3) + fid * Math.sin(t * 9 + side * 1.7) + (cradle ? side * 8.5 * Math.sin(t * 1.1) : 0) + pres * 0.6;
    const ty = tgt[1] + idle(side + 2, ampY) - (front ? beat * 14 : beat * 5) + fid * 0.8 * Math.cos(t * 8.2 + side) + 1.1 * Math.sin((t * 2 * Math.PI) / 3.1 + ph - 0.7) + (cradle ? 3.5 * Math.cos(t * 2.2) : 0) - pres;
    let tipX = tx, tipY = ty;
    if (scrub) {
      const sp = Math.sin(t * 3.4);
      // Both hands grip the same mop pole (armL upper, armR lower) and push side-to-side together.
      const gx = (front ? 22 : 16) + (front ? 24 : 20) * sp;
      tipX = (side * gx - 40) / SK;
      tipY = (front ? 76 : 56) + 3 * Math.cos(t * 6.8);
    }
    const tip: V2 = [S[0] + side * tipX * SK, S[1] + tipY * SK];
    const sol = solveElbow(S, tip, L1, L2, [side * pole[0], pole[1]]);
    return { S, E: sol.E, W: sol.W };
  };
  const armR = mkArm(1), armL = mkArm(-1);

  // legs: weight shifts slowly between legs; knees bend, never locked
  const shift = Math.sin(t * 0.55 + ph);
  const leg = (side: 1 | -1) => {
    const bend = 4 + 7 * Math.max(0, side * shift);
    if (M) { // miko legs: slim, nearly straight, parallel, tiny knee give; foot points slightly out
      const H: V2 = [140 + side * 12, 250];
      const F: V2 = [140 + side * (13 + 1.5 * Math.max(0, -side * shift)), FEET_SVG_Y - 12];
      const sol = solveElbow(H, F, 66, 66, [side * 0.3, 1]);
      const mx = (H[0] + F[0]) / 2, my = (H[1] + F[1]) / 2;
      const K: V2 = [mx + (sol.E[0] - mx) * 0.35, my + (sol.E[1] - my) * 0.35];
      return { H, K, F, toe: [F[0] + side * 13, F[1]] as V2 };
    }
    const H: V2 = [140 + side * 17, HIP_Y - 4];
    const F: V2 = [140 + side * (24 + 3 * Math.max(0, -side * shift)), FEET_SVG_Y];
    const sol = solveElbow(H, F, 62, 58, [side * 0.35, 1]);
    const K: V2 = [sol.E[0] + side * bend * 0.6, sol.E[1]];
    const toe: V2 = [F[0] + side * 14, F[1] - 1.5];
    return { H, K, F, toe };
  };
  const legR = leg(1), legL = leg(-1);

  const hipWorldY = (FEET_SVG_Y - HIP_Y) * U;
  const planeCy = PLANE_CENTER_Y - hipWorldY; // plane centre relative to hip
  const neckRel = wy(M ? NECK_Y_MIKO : NECK_Y) - g.headDown * U; // neck pivot relative to hip (head sinks on a shrug)
  const planeMat = { transparent: true, alphaTest: 0.02, toneMapped: false, side: THREE.DoubleSide, color: tone ? new THREE.Color(tone) : LIFT } as const;
  const plane = (tex: THREE.Texture | null | undefined, y: number, z: number) => tex && (
    <mesh position={[0, y, z]}><planeGeometry args={[PLANE_W, PLANE_H]} /><meshBasicMaterial map={tex} {...planeMat} /></mesh>
  );
  const hand = 13;
  const SKIN = "#FFF5E6";
  const longSleeve = M || spec.outfit === "robe" || spec.outfit === "toga";
  const armFill = M ? { fillU: spec.outfit === "cuirass" ? "#D6A64E" : spec.bodyColor, fillF: longSleeve ? spec.bodyColor : SKIN, skin: SKIN } : {};
  const aw = M ? [25, 23.5, 21] : [7.4, 6, 4.9];

  return (
    <group position={position} scale={[finalScale * (flipX ? -1 : 1), finalScale, finalScale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.56, 28]} />
        <meshBasicMaterial color="#1A203A" transparent opacity={0.32} />
      </mesh>
      {/* focus halo: subtle ~5% lift ONLY for daytime hero; disabled on crowd and in night_torch */}
      {!isNight && focus && (
        <mesh position={[0, 1.0, -0.12]}>
          <planeGeometry args={[2.1, 2.6]} />
          <meshBasicMaterial map={glowTexture()} transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <group rotation={[0, bodyYaw, 0]}>
        {([1, -1] as const).map((sd) => {
          const l = sd === 1 ? legR : legL;
          return (
            <group key={`leg${sd}`} position={[0, hipWorldY, 0]}>
              {M ? (<>
                <Limb a={l.H} mid={l.K} b={l.F} w0={22} wj={21} w1={19.5} z={0.01} hand={0} fillU={SKIN} fillF={SKIN} skin={SKIN} />
                <group position={[0, 0, 0.022]}>
                  <Bone a={l.F} b={l.toe} w0={19} w1={16.5} bow={0.4} /><Disc p={l.F} d={19} /><Disc p={l.toe} d={16.5} />
                  <group position={[0, 0, 0.003]}><Bone a={l.F} b={l.toe} w0={14.5} w1={12.2} bow={0.4} col="#A8703A" /><Disc p={l.F} d={14.5} col="#A8703A" /><Disc p={l.toe} d={12.2} col="#A8703A" /></group>
                  <group position={[0, 0, 0.006]}><Bone a={[l.F[0], l.F[1] - 4]} b={[l.F[0] + sd * 6, l.F[1] + 2]} w0={3.2} w1={3.2} bow={0.2} col="#4E2C12" /></group>
                </group>
              </>) : (<>
                <Limb a={l.H} mid={l.K} b={l.F} w0={7.4} wj={6.4} w1={5} z={0.03} hand={5.6} />
                <Bone a={l.F} b={l.toe} w0={5} w1={4.4} bow={0.6} />
                <Disc p={l.toe} d={4.6} />
              </>)}
            </group>
          );
        })}
        <group position={[0, hipWorldY, 0]} rotation={[0, 0, -lean * D2R]} scale={[1, breath, 1]}>
          {plane(textures.lower, planeCy, 0.02)}
          {scrub && (() => {
            const p1x = wx(armL.W[0]), p1y = wy(armL.W[1]);
            const p2x = wx(armR.W[0]), p2y = wy(armR.W[1]);
            const dx = p2x - p1x, dy = Math.min(-0.08, p2y - p1y);
            const yFloor = -hipWorldY + 0.045;
            const sFloor = (yFloor - p1y) / dy;
            return (
              <MopMesh
                top={[p1x - dx * 1.4, p1y - dy * 1.4, 0.13]}
                base={[p1x + dx * sFloor, yFloor, 0.34]}
              />
            );
          })()}
          <Limb a={armL.S} mid={armL.E} b={armL.W} w0={aw[0]} wj={aw[1]} w1={aw[2]} z={0.06} hand={M ? 27 : hand} thumb={!M} {...armFill} />
          {plane(textures.torso, planeCy, 0.1)}
          <Limb a={armR.S} mid={armR.E} b={armR.W} w0={aw[0]} wj={aw[1]} w1={aw[2]} z={0.17} hand={M ? 27 : hand} thumb={!M} front {...armFill} />
          <group position={[0, neckRel, 0.24]} rotation={[0, headYaw - bodyYaw, -tilt * D2R]}>
            {plane(textures.head, planeCy - neckRel, 0)}
          </group>
        </group>
      </group>
    </group>
  );
};
