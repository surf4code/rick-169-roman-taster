import React from "react";
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { SetCam } from "./sets";
import type { Obstacle } from "./obstacles";

/**
 * Lighting rig for the King's Mistress sets ("path-traced feel" on SwiftShader, km_research/lighting.md R3-R8, R10, R11).
 *  - LightRig: hemisphere (cool sky / warm bounce) + ONE warm key directional (optional static shadow map) + <=3 practicals.
 *  - a global MeshLambertMaterial patch: wrap-Lambert terminator + procedural AO at the floor / wall / ceiling joins.
 *    All its uniforms are neutral by default, so every composition that does not mount a LightRig renders exactly as before.
 *  - Look3D: fog, a camera-centred gradient sky dome, contact blobs under every prop, glow sprites on flames, window light
 *    shafts with dust motes.
 * Everything is deterministic from the frame time; textures are built once at module level; light counts and shadow flags
 * are fixed from mount (a change would recompile every program mid-shot).
 * `dbg` containing "nolight" switches the whole thing off (A/B stills and timings).
 */
type V3 = [number, number, number];
const DBG = String((getInputProps() as Record<string, unknown>).dbg ?? "");
export const LIGHT_ON = !DBG.includes("nolight");

const sg = (n: number) => Math.min(40, Math.max(1, Math.ceil(Math.abs(n) / 0.8)));
const nrm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const hex3 = (h: string): V3 => { const n = parseInt(h.replace("#", "").slice(0, 6), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const hsh = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Practical = { p: V3; color: string; k: number; dist: number; decay?: number; fire?: boolean };
export type GlowSpec = { p: V3; s: number; color: string; o: number; fire?: boolean };
export type ShaftSpec = { c: V3; w: number; h: number; d: V3; color: string; k: number; motes?: number };
export type Rig = {
  id: string; interior: boolean; night: boolean;
  hemi: [string, string, number];
  key?: { dir: V3; color: string; k: number; shadow?: { box: [number, number]; target: V3; map: number; shell: number; maxY: number } };
  points: Practical[];
  wrap: number; ao: V3; room: [number, number, number, number, number];   // AO planes: x left, x right, z back, y floor, y ceiling
  fog?: [string, number, number]; sky?: string[];
  tint: V3; tintAdd?: V3;                                                  // character tint (feColorMatrix multipliers / offsets)
  rim: { color: string; k: number };
  grade: { filter: string; vig: number; leak: number };
  glows: GlowSpec[]; shafts: ShaftSpec[];
  winHalo: "all" | "warm" | "none";
  blob: number; blobY: number;
  face?: V3;                                                               // world point that lights the faces when the scene gives none
};

// ------------------------------------------------------------------ presets (lighting.md section 4; calibrate on cloud stills)
const SKY: Record<string, string[]> = {
  day: ["#6a9ad8", "#86b0e0", "#a6c6ea", "#cfe0f2"], dusk: ["#4a3e7e", "#7a5890", "#b87a8a", "#ecb890"], night: ["#141838", "#1c2148", "#262a58", "#33346a"],
};
const GRADE = {
  interior: { filter: "saturate(0.84) contrast(1.03) brightness(1.0)", vig: 0.5, leak: 0.07 },
  dark: { filter: "saturate(0.80) contrast(1.06) brightness(0.97)", vig: 0.6, leak: 0 },
  day: { filter: "saturate(0.95) contrast(1.05) brightness(1.02)", vig: 0.35, leak: 0.05 },
  dusk: { filter: "saturate(0.92) contrast(1.04) brightness(1.03)", vig: 0.42, leak: 0.08 },
  night: { filter: "saturate(0.80) contrast(1.06) brightness(0.97)", vig: 0.6, leak: 0 },
};
const NOROOM: Rig["room"] = [-1e4, 1e4, -1e4, 0, 1e4];
const candleGlow = (p: V3, big = 1): GlowSpec[] => [{ p, s: 0.34 * big, color: "#FFC878", o: 0.6 }, { p, s: 0.95 * big, color: "#FFB060", o: 0.2 }];
/** prism floor end for a window rectangle (used to keep floor patches under the shafts) */
const ROOM_SHAFT_D: V3 = nrm([0.12, -0.75, 0.6]);

const interior = (o: Partial<Rig> & Pick<Rig, "id" | "hemi" | "room" | "tint" | "rim">, dark: boolean): Rig => ({
  interior: true, night: dark, points: [], wrap: 0.3, ao: [0.35, 0.3, 0.25], grade: dark ? GRADE.dark : GRADE.interior, glows: [], shafts: [],
  winHalo: dark ? "warm" : "all", blob: 0.4, blobY: 0.03, ...o,
});
const exterior = (id: string, time: string, target: V3, extra: Partial<Rig> = {}): Rig => {
  const sky = SKY[time] ?? SKY.day, hz = sky[3];
  const base = { id, interior: false, wrap: 0.15, ao: [0.22, 0, 0] as V3, room: NOROOM, sky, glows: [], shafts: [], blob: 0.28, blobY: 0.03, points: [] as Practical[] };
  const shadow = { box: [30, 26] as [number, number], target, map: 4096, shell: 45, maxY: 1e4 };
  if (time === "night") return { ...base, night: true, hemi: ["#8A98E0", "#4A4262", 0.7], key: { dir: nrm([0.4, 0.6, 0.5]), color: "#9AB0FF", k: 0.3 },
    fog: [hz, 20, 110], tint: [0.62, 0.66, 0.88], tintAdd: [0, 0, 0.02], rim: { color: "#A8C0FF", k: 0.5 }, grade: GRADE.night, winHalo: "warm", ...extra };
  if (time === "dusk") return { ...base, night: false, hemi: ["#C0A8DC", "#907888", 0.78], key: { dir: nrm([-0.8, 0.28, 0.45]), color: "#FFB27A", k: 0.7, shadow },
    fog: [hz, 40, 160], tint: [0.92, 0.82, 0.86], rim: { color: "#FFB080", k: 0.7 }, grade: GRADE.dusk, winHalo: "warm", ...extra };
  return { ...base, night: false, hemi: ["#D4DEF6", "#A8A080", 0.6], key: { dir: nrm([-0.55, 0.65, 0.5]), color: "#FFF0D8", k: 0.75, shadow },
    fog: [hz, 55, 170], tint: [0.98, 0.98, 1.0], rim: { color: "#FFF4E0", k: 0.3 }, grade: GRADE.day, winHalo: "none", ...extra };
};
const lum = (h: string) => { const [r, g, b] = hex3(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const lighten = (h: string, k: number) => { const [r, g, b] = hex3(h); const f = (x: number) => Math.round(255 * (x + (1 - x) * k)).toString(16).padStart(2, "0"); return `#${f(r)}${f(g)}${f(b)}`; };

/** the rig for one scene (set id + its setProps); null = old unity-ambient look (black set, or `dbg: nolight`) */
export const rigFor = (set: string, props: Record<string, unknown> = {}): Rig | null => {
  if (!LIGHT_ON) return null;
  const dark = !!props.dark, time = String(props.time ?? "day");
  switch (set) {
    case "room": {
      const win = String(props.window ?? (dark ? "#2a3260" : "#8fa4d8")), moon = lum(win) < 0.3;
      const fireAt: V3 = [2.6, 0.8, 1.2];
      const glows: GlowSpec[] = [{ p: [2.6, 0.55, 0.85], s: 1.1, color: "#FF9A50", o: 0.45, fire: true }, { p: [2.6, 0.75, 0.9], s: 2.6, color: "#FF8A40", o: dark ? 0.22 : 0.14, fire: true },
        ...candleGlow([5.8, 1.1, 1.85]), ...candleGlow([0.1, 1.68, 0.6]), ...(props.breakfast ? candleGlow([-0.8, 1.13, 1.25]) : [])];
      const shafts: ShaftSpec[] = [{ c: [-4.2, 2.9, 0.05], w: 1.5, h: 1.9, d: ROOM_SHAFT_D, color: moon ? "#A8B8FF" : lighten(win, 0.55), k: moon ? 0.08 : 0.12, motes: 34 }];
      return dark
        ? interior({ id: "room_dark", hemi: ["#7884D0", "#4A3E58", 0.85], key: { dir: nrm([-0.5, 0.75, -0.3]), color: "#A8B8FF", k: 0.22 },
            points: [{ p: fireAt, color: "#FF9A50", k: 1.8, dist: 8, fire: true }], room: [-7.45, 7.85, 0.0, 0, 5.1], tint: [0.7, 0.72, 0.9], rim: { color: "#FFB070", k: 0.6 }, glows, shafts, blobY: 0.056 }, true)
        : interior({ id: "room", hemi: ["#F2ECFF", "#C8A890", 0.75], key: { dir: nrm([-0.45, 0.8, 0.4]), color: "#FFE6C4", k: 0.6, shadow: { box: [9, 7], target: [0, 0, 3], map: 2048, shell: 6, maxY: 2.6 } },
            points: [{ p: fireAt, color: "#FF9A50", k: 1.1, dist: 8, fire: true }], room: [-7.45, 7.85, 0.0, 0, 5.1], tint: [0.92, 0.88, 0.9], rim: { color: "#FFD8A8", k: 0.45 }, glows, shafts, blobY: 0.056 }, false);
    }
    case "hall_en": case "hall_fr": {
      const fr = set === "hall_fr", c = Number(props.candles ?? 1);
      const glows: GlowSpec[] = [];
      for (const x of [-4, 4]) { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; glows.push({ p: [x + Math.cos(a) * 0.8, 6.38, 3 + Math.sin(a) * 0.8], s: 0.3 * c, color: "#FFC878", o: 0.55 }); }
        glows.push({ p: [x, 6.4, 3], s: 2.4 * c, color: "#FFB060", o: 0.16 }); }
      const shafts: ShaftSpec[] = [-6, 6].map((x) => ({ c: [x, 4.4, 0.06] as V3, w: 1.6, h: 3.4, d: nrm([-Math.sign(x) * 0.3, -0.75, 0.55]), color: fr ? "#DCE6FF" : "#FFE2B0", k: 0.1, motes: x < 0 ? 26 : 18 }));
      if (dark) return interior({ id: set + "_dark", hemi: ["#7884D0", "#4A3E58", 0.85], points: [-4, 4].map((x) => ({ p: [x, 6.2, 3] as V3, color: "#FFC070", k: 1.4 * c, dist: 10 })),
        room: [-11, 11, 0, 0, 7.97], ao: [0.3, 0.28, 0.2], fog: ["#2a2638", 12, 60], tint: [0.72, 0.7, 0.84], rim: { color: "#FFC070", k: 0.6 }, glows }, true);
      return interior({ id: set, hemi: fr ? ["#F4F2FF", "#B8A890", 0.75] : ["#F6F0FF", "#C0A088", 0.75],
        key: { dir: nrm([-0.5, 0.75, 0.45]), color: fr ? "#F4F0FF" : "#FFE8C8", k: 0.6, shadow: { box: [12, 9], target: [0, 0, 4], map: 2048, shell: 6, maxY: 2.6 } },
        points: [-4, 4].map((x) => ({ p: [x, 6.2, 3] as V3, color: "#FFC070", k: 1.0 * c, dist: 8 })), room: [-11, 11, 0, 0, 7.97], ao: [0.3, 0.28, 0.2],
        fog: fr ? ["#6a6070", 16, 70] : ["#6a5a52", 16, 70], tint: fr ? [0.95, 0.93, 0.95] : [0.95, 0.93, 0.93], rim: { color: fr ? "#F4F0FF" : "#FFE8C8", k: 0.4 }, glows, shafts }, false);
    }
    case "chapel": case "abbey": {
      const abbey = set === "abbey", H = abbey ? 12 : 7, wx = abbey ? 6.55 : 5.35;
      const glows: GlowSpec[] = [...candleGlow([-1.0, 1.7, 0.8], dark ? 1.3 : 1), ...candleGlow([1.0, 1.7, 0.8], dark ? 1.3 : 1)];
      if (!dark) glows.push({ p: [0, H * 0.55, 0.12], s: abbey ? 6.5 : 4.2, color: "#FFE8C8", o: 0.14 });
      const room: Rig["room"] = [-wx, wx, 0, 0, H];
      if (dark) return interior({ id: set + "_dark", hemi: ["#6A70B8", "#3C3446", 0.8], points: [{ p: [0, 2.0, 1.4], color: "#FFB870", k: 1.2, dist: 7 }], room, ao: [0.3, 0.28, 0.2],
        fog: ["#2a2638", 10, 45], tint: [0.72, 0.68, 0.8], rim: { color: "#FFC070", k: 0.6 }, glows, blobY: abbey ? 0.056 : 0.03 }, true);
      return interior({ id: set, hemi: ["#ECEAFF", "#A89AA0", 0.75], key: { dir: nrm([0.2, 0.9, 0.35]), color: "#FFF0DC", k: 0.55, shadow: { box: [8, 12], target: [0, 0, 5], map: 2048, shell: abbey ? 9 : 6, maxY: abbey ? 4 : 2.6 } },
        room, ao: [0.3, 0.28, 0.2], fog: ["#5a5670", 12, 55], tint: [0.9, 0.89, 0.95], rim: { color: "#FFF2DC", k: 0.4 }, glows,
        shafts: [{ c: [0, H * 0.55, 0.06], w: abbey ? 4 : 2.6, h: abbey ? 6 : 3.6, d: nrm([0, -0.75, 0.66]), color: "#E8DCFF", k: 0.09, motes: 30 }], blobY: abbey ? 0.056 : 0.03 }, false);
    }
    case "study": {
      const crom = props.theme === "cromwell";
      return interior({ id: "study", hemi: ["#F0EAFF", "#B89A84", 0.72], key: { dir: nrm([0.5, 0.75, 0.4]), color: "#FFE6C4", k: 0.55, shadow: { box: [7, 5.5], target: [0, 0, 2], map: 2048, shell: 6, maxY: 2.6 } },
        points: [{ p: [1.0, 1.45, 1.8], color: "#FFB870", k: 0.6, dist: 3.5 }], room: [-6.95, 6.95, 0, 0, 5.55], tint: [0.88, 0.84, 0.84], rim: { color: "#FFD8A8", k: 0.45 },
        glows: candleGlow([1.0, 1.2, 1.8]), shafts: [{ c: [4.4, 3.0, 0.06], w: 1.3, h: 2.2, d: nrm([-0.3, -0.75, 0.55]), color: crom ? "#C8D4E8" : "#FFE2B0", k: 0.11, motes: 30 }], face: [4.4, 3.0, 0.06] }, false);
    }
    case "papal":
      return interior({ id: "papal", hemi: ["#F6F0FF", "#C8A890", 0.75], key: { dir: nrm([-0.3, 0.8, 0.5]), color: "#FFEAD0", k: 0.55, shadow: { box: [12, 9], target: [0, 0, 3], map: 2048, shell: 6, maxY: 2.6 } },
        points: [-3, 3].map((x) => ({ p: [x, 2.4, 2.4] as V3, color: "#FFC070", k: 0.5, dist: 6 })), room: [-8.95, 8.95, 0, 0, 10], ao: [0.3, 0.28, 0.2], fog: ["#6a5a52", 16, 70],
        tint: [0.95, 0.92, 0.92], rim: { color: "#FFE8C8", k: 0.4 }, glows: [...candleGlow([-3, 2.18, 2.2]), ...candleGlow([3, 2.18, 2.2])],
        shafts: [-2.4, 2.4].map((x) => ({ c: [x, 6.4, 0.06] as V3, w: 1.1, h: 2.6, d: nrm([-Math.sign(x) * 0.15, -0.75, 0.55]), color: "#FFF0C8", k: 0.09, motes: x < 0 ? 20 : 12 })), face: [-2.4, 6.4, 0.06], blobY: 0.02 }, false);
    case "stable":
      return interior({ id: "stable", hemi: ["#F2EAFF", "#C8A888", 0.85], key: { dir: nrm([-0.4, 0.8, 0.45]), color: "#FFE2B8", k: 0.55, shadow: { box: [9, 6], target: [0, 0, 2.5], map: 2048, shell: 6, maxY: 2.6 } },
        points: [{ p: [2.1, 3.1, 0.9], color: "#FFB060", k: 1.2, dist: 8 }], room: [-7.95, 7.95, 0, 0, 5.15], tint: [0.9, 0.86, 0.86], rim: { color: "#FFC890", k: 0.5 },
        glows: [{ p: [2.1, 3.3, 0.66], s: 0.5, color: "#FFC878", o: 0.6 }, { p: [2.1, 3.3, 0.7], s: 1.8, color: "#FFB060", o: 0.2 }], face: [2.1, 3.3, 0.63] }, false);
    case "manor":
      // the drone opening keeps its own dawn sky + fog; only the lights change (sun low behind the house)
      return { ...exterior("manor", "dusk", [0, 0, -20]), key: { dir: nrm([0.16, 0.12, -0.98]), color: "#FFC8A0", k: 0.55 }, fog: undefined, sky: undefined };
    case "hever": return exterior("hever", time, [0, 0, -4]);
    case "calais": return exterior("calais", time, [-4, 0, -12]);
    case "tower": return exterior("tower", time, [0, 0, -10]);
    case "rochford": return exterior("rochford", time, [0, 0, 0]);
    case "garden": return exterior("garden", time, [0, 0, 1]);
    case "park": return exterior("park", time, [0, 0, 2]);
    case "harbor": return exterior("harbor", time, [0, 0, 0], time === "day" ? { room: [-1e4, 1e4, -1e4, -0.9, 1e4] } : { room: [-1e4, 1e4, -1e4, -0.9, 1e4],
      points: [-11, 11].map((x) => ({ p: [x, 2.9, 1.4] as V3, color: "#FFC070", k: 0.6, dist: 6 })), glows: [...candleGlow([-11, 2.9, 1.2]), ...candleGlow([11, 2.9, 1.2])] });
    case "street": return props.plague
      ? { ...exterior("street", time, [0, 0, -4]), tint: [0.9, 0.9, 0.9], grade: { filter: "saturate(0.7) contrast(1.02) brightness(1.0)", vig: 0.45, leak: 0 } }
      : exterior("street", time, [0, 0, -4]);
    case "tiltyard": return exterior("tiltyard", "day", [0, 0, 0]);
    // ZERO (Hollowmere): moonlit cemetery (cold blue, NO red before 13:30), the town by day, Akira's garden, the Bone Rite hall (torches)
    case "cemetery": return { ...exterior("cemetery", "night", [0, 0, -4]), sky: ["#0e1430", "#172048", "#22305e", "#34477a"], fog: ["#2a3a66", 14, 90],
      key: { dir: nrm([-0.45, 0.55, -0.5]), color: "#B8CCFF", k: 0.42 }, rim: { color: "#C8DCFF", k: 0.75 }, tint: [0.7, 0.76, 0.96], glows: [{ p: [-10, 16, -94], s: 14, color: "#DCE8FF", o: 0.22 }] };
    case "town": return exterior("town", time, [0, 0, -6]);
    case "marrow": return exterior("marrow", time, [0, 0, 1]);
    case "bonehall": {
      // ZERO set2: a bright timber-and-plaster hall - daylight through stained glass, two braziers by the altar, candle chandeliers
      const glows: GlowSpec[] = []; for (const x of [-2.2, 2.2]) glows.push(...candleGlow([x, 1.35, 2.3], 2.2));
      for (const z of [4.2, 9.6]) glows.push(...candleGlow([0, 6.95, z], 1.8));
      glows.push({ p: [0, 2.2, 1.2], s: 1.4, color: "#BEE6FF", o: 0.3 });
      return interior({ id: "bonehall", hemi: ["#FFF2E0", "#8A6E58", 1.15], key: { dir: nrm([0.45, 0.8, 0.3]), color: "#FFF0D8", k: 0.55 },
        points: [{ p: [-2.2, 1.4, 2.3] as V3, color: "#FFB060", k: 1.1, dist: 6, fire: true }, { p: [2.2, 1.4, 2.3] as V3, color: "#FFB060", k: 1.1, dist: 6, fire: true },
          { p: [0, 6.8, 4.2] as V3, color: "#FFD8A0", k: 0.7, dist: 8, fire: true }, { p: [0, 6.8, 9.6] as V3, color: "#FFD8A0", k: 0.7, dist: 8, fire: true }], room: [-6.5, 6.5, 0, 0, 11],
        ao: [0.22, 0.2, 0.14], fog: ["#6a5a50", 18, 70], tint: [1.0, 0.97, 0.93], rim: { color: "#FFE0B0", k: 0.5 }, glows,
        shafts: [{ c: [-6.3, 5.0, 5.0], w: 1.4, h: 2.6, d: nrm([0.8, -0.55, 0.1]), color: "#FFE8C8", k: 0.1, motes: 30 }, { c: [6.3, 5.0, 8.6], w: 1.4, h: 2.6, d: nrm([-0.8, -0.55, 0.1]), color: "#FFE8C8", k: 0.08, motes: 0 }], face: [2.2, 1.4, 2.3] }, false);
    }
    default: return null;
  }
};

// ------------------------------------------------------------------ context: sets keep their old ambient light unless a rig is mounted
export const RigCtx = React.createContext<Rig | null>(null);
export const useRig = () => React.useContext(RigCtx);
/** wraps a set's legacy `<ambientLight>`: rendered only when no LightRig drives the scene (Mistress30, T-files, nolight) */
export const SetLights: React.FC<{ children: React.ReactNode }> = ({ children }) => (useRig() ? null : <>{children}</>);
/** additive window halo strength for a Leaded window with this glow colour (0 = none) */
export const haloFor = (rig: Rig | null, glow: string) => {
  if (!rig || rig.winHalo === "none") return 0;
  const [r, , b] = hex3(glow), L = lum(glow);
  if (rig.winHalo === "warm") return r > b + 0.2 && L > 0.4 ? 0.3 : 0;
  return L > 0.4 ? 0.22 : 0;
};
/** painted light decals are turned down where a real light now does the work (no double light) */
export const decalK = (rig: Rig | null) => (rig ? 0.6 : 1);

// ------------------------------------------------------------------ global Lambert patch: wrap terminator + procedural AO
export const LU = {
  uWrap: { value: 0 }, uAOk: { value: new THREE.Vector3() },
  uRoom: { value: new THREE.Vector3(-1e4, 1e4, -1e4) }, uRoomY: { value: new THREE.Vector2(0, 1e4) },
};
const resetLU = () => { LU.uWrap.value = 0; LU.uAOk.value.set(0, 0, 0); LU.uRoom.value.set(-1e4, 1e4, -1e4); LU.uRoomY.value.set(0, 1e4); };
const FRAG_DECL = `#include <common>
varying vec3 vWP; varying vec3 vWN;
uniform float uWrap; uniform vec3 uAOk; uniform vec3 uRoom; uniform vec2 uRoomY;
float aoPlane( float d, float r, float k, float par ) {
  float a = 1.0 - k * ( 1.0 - par ) * ( 1.0 - smoothstep( 0.0, r, abs( d ) ) );
  return mix( 1.0, a, smoothstep( -0.3, -0.02, d ) ); }   // beyond the plane (corridor, recess, hull below the deck): fades out, no hard line`;
const FRAG_AO = `#include <aomap_fragment>
{ vec3 wn = normalize( vWN );
  float ao = aoPlane( vWP.y - uRoomY.x, 0.9, uAOk.x, abs( wn.y ) )
           * aoPlane( uRoomY.y - vWP.y, 1.2, uAOk.z, abs( wn.y ) )
           * aoPlane( vWP.z - uRoom.z, 0.8, uAOk.y, abs( wn.z ) )
           * aoPlane( vWP.x - uRoom.x, 0.8, uAOk.y, abs( wn.x ) )
           * aoPlane( uRoom.y - vWP.x, 0.8, uAOk.y, abs( wn.x ) );
  reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix( 1.0, ao, 0.35 ); }`;
const WRAP_FROM = "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );";
if (LIGHT_ON && THREE.ShaderChunk.lights_lambert_pars_fragment.includes(WRAP_FROM)) {
  (THREE.MeshLambertMaterial.prototype as unknown as { onBeforeCompile: (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) => void }).onBeforeCompile = function (shader) {
    Object.assign(shader.uniforms, LU);   // the same uniform objects: a LightRig update reaches every Lambert material
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\nvWN = normalize( mat3( modelMatrix ) * objectNormal );");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAG_DECL)
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace(WRAP_FROM,
        "float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + uWrap ) / ( 1.0 + uWrap ) );"))
      .replace("#include <aomap_fragment>", FRAG_AO);
  };
}

/** R3F shadow config: Basic filter (1 tap), drawn once per shot from Warmup, never per frame. Never `shadows={true}` (= PCFSoft). */
export const SHADOWS = { enabled: true, type: THREE.BasicShadowMap, autoUpdate: false };
/** Called once per mounted canvas before the first compile: Lambert meshes receive; solid, not-too-big, low props cast. */
export const prepShadows = (scene: THREE.Scene, rig: Rig | null): boolean => {
  const s = rig?.key?.shadow; if (!s) return false;
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3(), size = new THREE.Vector3();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !(m.material instanceof THREE.MeshLambertMaterial)) return;
    m.receiveShadow = true;
    let still = true;
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (p.userData && p.userData.noCast) { still = false; break; }
    box.setFromObject(m); if (box.isEmpty()) return; box.getSize(size);
    const mx = Math.max(size.x, size.y, size.z), mn = Math.min(size.x, size.y, size.z);
    m.castShadow = still && mn >= 0.02 && mx < s.shell && box.min.y < s.maxY;
  });
  return true;
};

// ------------------------------------------------------------------ lights
export const LightRig: React.FC<{ rig: Rig; flick?: number }> = ({ rig, flick = 1 }) => {
  LU.uWrap.value = rig.wrap; LU.uAOk.value.set(rig.ao[0], rig.ao[1], rig.ao[2]);
  LU.uRoom.value.set(rig.room[0], rig.room[1], rig.room[2]); LU.uRoomY.value.set(rig.room[3], rig.room[4]);
  React.useEffect(() => () => resetLU(), []);
  const ref = React.useRef<THREE.DirectionalLight>(null);
  const k = rig.key, s = k?.shadow, t: V3 = s?.target ?? [0, 0, 2], D = 40;
  React.useLayoutEffect(() => {
    const l = ref.current; if (!l) return;
    l.target.position.set(t[0], t[1], t[2]); l.target.updateMatrixWorld();
    l.shadow.camera.updateProjectionMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (<>
    <hemisphereLight args={[rig.hemi[0], rig.hemi[1], rig.hemi[2] * Math.PI]} />
    {k && <directionalLight ref={ref} color={k.color} intensity={k.k * Math.PI} position={[t[0] + k.dir[0] * D, t[1] + k.dir[1] * D, t[2] + k.dir[2] * D]}
      castShadow={!!s} shadow-mapSize={[s?.map ?? 1024, s?.map ?? 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03}
      shadow-camera-left={-(s?.box[0] ?? 10)} shadow-camera-right={s?.box[0] ?? 10} shadow-camera-top={s?.box[1] ?? 8} shadow-camera-bottom={-(s?.box[1] ?? 8)}
      shadow-camera-near={1} shadow-camera-far={100} />}
    {rig.points.map((q, i) => <pointLight key={i} position={q.p} color={q.color} intensity={q.k * Math.PI * (q.fire ? flick : 1)} distance={q.dist} decay={q.decay ?? 1.6} />)}
  </>);
};

// ------------------------------------------------------------------ module-level textures (built once; rebuilding blanks a frame)
let _glow: THREE.CanvasTexture | null = null, _blob: THREE.CanvasTexture | null = null;
export const GLOW = () => {
  if (_glow) return _glow;
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d")!, grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.22, "rgba(255,255,255,0.55)"); grd.addColorStop(0.55, "rgba(255,255,255,0.14)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(cv); _glow.colorSpace = THREE.SRGBColorSpace; return _glow;
};
const BLOB = () => {
  if (_blob) return _blob;
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
  g.filter = "blur(14px)"; g.fillStyle = "#fff";
  const x0 = 28, y0 = 28, x1 = 100, y1 = 100, r = 16;
  g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); g.fill();
  _blob = new THREE.CanvasTexture(cv); return _blob;   // alphaMap reads the GREEN channel
};

// ------------------------------------------------------------------ sky dome (one smooth gradient, camera-centred, never reaches the far plane)
const SkyDome: React.FC<{ colors: string[]; at: V3 }> = ({ colors, at }) => {
  const geo = React.useMemo(() => {
    const g = new THREE.SphereGeometry(300, 48, 48), pos = g.attributes.position as THREE.BufferAttribute;
    const H = [...colors].reverse().map((c) => new THREE.Color(c)), col: number[] = [], tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const e = (Math.asin(Math.max(-1, Math.min(1, pos.getY(i) / 300))) * 180) / Math.PI;
      const u = Math.max(0, Math.min(1, e / 14)) * (H.length - 1), j = Math.min(H.length - 2, Math.floor(u)), f = u - j;
      tmp.copy(H[j]).lerp(H[j + 1], f * f * (3 - 2 * f)); col.push(tmp.r, tmp.g, tmp.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colors.join()]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} position={at} renderOrder={-1} frustumCulled={false}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>;
};

// ------------------------------------------------------------------ contact blobs under every prop (from obstacles.ts)
const NO_BLOB = /^(edge|housesL|housesR|knot|fireplace)/;   // quay edge over water, footprint-only boxes, flat beds, the lit hearth
const Blobs: React.FC<{ obs: Obstacle[]; k: number; y: number }> = ({ obs, k, y }) => {
  const tex = BLOB(), plats = obs.filter((o) => o.plat);
  return (<>{obs.filter((o) => !NO_BLOB.test(o.name)).map((o) => {
    const w = o.x1 - o.x0 + 0.5, d = o.z1 - o.z0 + 0.5, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
    const on = o.plat ? undefined : plats.find((p) => cx > p.x0 && cx < p.x1 && cz > p.z0 && cz < p.z1);
    return (
      <mesh key={o.name} rotation={[-Math.PI / 2, 0, 0]} position={[cx, (on ? on.h + 0.006 : (o.y0 ?? 0) + y), cz]} renderOrder={1}>
        <planeGeometry args={[w, d, sg(w), sg(d)]} />
        <meshBasicMaterial color="#140c1c" alphaMap={tex} transparent opacity={k} depthWrite={false} toneMapped={false} />
      </mesh>
    );
  })}</>);
};

// ------------------------------------------------------------------ glow sprites (flames, lamps, the chapel window)
const GlowSprite: React.FC<{ g: GlowSpec; flick: number }> = ({ g, flick }) => (
  <sprite position={g.p} scale={[g.s, g.s, 1]} renderOrder={2}>
    <spriteMaterial map={GLOW()} color={g.color} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} fog={false} opacity={g.o * (g.fire ? flick : 1)} />
  </sprite>
);

// ------------------------------------------------------------------ window light shafts (additive prism with view-angle fade) + dust motes
const SHAFT_VS = `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vV = normalize( -mv.xyz );
  gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`;
const SHAFT_FS = `#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uC; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
#include <logdepthbuf_fragment>
  float along = smoothstep( 0.0, 0.3, vUv.y ) * ( 0.6 + 0.4 * vUv.y );
  float edge = smoothstep( 0.0, 0.18, vUv.x ) * smoothstep( 0.0, 0.18, 1.0 - vUv.x );
  float face = abs( dot( normalize( vN ), normalize( vV ) ) );
  gl_FragColor = vec4( uC * uK * along * edge * face, 1.0 ); }`;
const FLOOR_Y = 0.02;
const toFloor = (p: V3, d: V3): V3 => { const s = (p[1] - FLOOR_Y) / Math.max(0.05, -d[1]); return [p[0] + d[0] * s, FLOOR_Y, p[2] + d[2] * s]; };
const shaftCorners = (s: ShaftSpec): V3[] => { const [cx, cy, cz] = s.c, hw = s.w / 2, hh = s.h / 2; return [[cx - hw, cy - hh, cz], [cx + hw, cy - hh, cz], [cx + hw, cy + hh, cz], [cx - hw, cy + hh, cz]]; };
const shaftGeo = (s: ShaftSpec) => {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], C = shaftCorners(s);
  const L = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  for (let e = 0; e < 4; e++) {
    const A = C[e], B = C[(e + 1) % 4], A2 = toFloor(A, s.d), B2 = toFloor(B, s.d);
    const nu = Math.max(2, sg(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]))), nv = Math.max(2, sg(Math.max(Math.hypot(A[0] - A2[0], A[1] - A2[1], A[2] - A2[2]), Math.hypot(B[0] - B2[0], B[1] - B2[1], B[2] - B2[2]))));
    const e1 = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), e2 = new THREE.Vector3(A2[0] - A[0], A2[1] - A[1], A2[2] - A[2]), n = e1.clone().cross(e2).normalize();
    const base = P.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, q = L(L(A2, B2, u), L(A, B, u), v);
      P.push(q[0], q[1], q[2]); N.push(n.x, n.y, n.z); U.push(u, v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
};
const Shaft: React.FC<{ s: ShaftSpec }> = ({ s }) => {
  const geo = React.useMemo(() => shaftGeo(s), [s]);
  const mat = React.useMemo(() => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3(...hex3(s.color)) }, uK: { value: s.k } }, vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [s]);
  React.useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  return <mesh geometry={geo} material={mat} renderOrder={2} frustumCulled={false} />;
};
const Motes: React.FC<{ s: ShaftSpec; t: number; seed: number }> = ({ s, t, seed }) => {
  const n = s.motes ?? 0;
  const geo = React.useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); return g; }, [n]);
  React.useEffect(() => () => geo.dispose(), [geo]);
  const C = shaftCorners(s), col = hex3(s.color), pos = geo.attributes.position as THREE.BufferAttribute, cl = geo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const r = (k: number) => hsh(seed * 977 + i * 13 + k);
    // a point inside the prism: across the window (u, w) and along the beam (v, glass = 1)
    const u = 0.15 + 0.7 * r(1), w = 0.12 + 0.76 * r(2), v = 0.18 + 0.72 * r(3);
    const G: V3 = [C[0][0] + (C[1][0] - C[0][0]) * u, C[0][1] + (C[3][1] - C[0][1]) * w, C[0][2]], F = toFloor(G, s.d);
    const ph = r(4) * 6.283, sp = 0.6 + 0.8 * r(5);
    const x = F[0] + (G[0] - F[0]) * v + 0.06 * Math.sin(0.21 * t * sp + ph), y = F[1] + (G[1] - F[1]) * v + 0.05 * Math.sin(0.17 * t * sp + ph * 1.7) - 0.02 * Math.sin(0.05 * t + ph);
    const z = F[2] + (G[2] - F[2]) * v + 0.06 * Math.sin(0.13 * t * sp + ph * 2.3);
    const f = Math.sin(0.35 * t * sp + ph * 3.1), a = 0.55 * f * f;
    pos.setXYZ(i, x, y, z); cl.setXYZ(i, col[0] * a, col[1] * a, col[2] * a);
  }
  pos.needsUpdate = true; cl.needsUpdate = true;
  return (
    <points geometry={geo} renderOrder={3} frustumCulled={false}>
      <pointsMaterial map={GLOW()} size={0.05} sizeAttenuation vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
    </points>
  );
};

/** everything the rig adds inside the 3D canvas (mount inside <RigCtx.Provider>) */
export const Look3D: React.FC<{ rig: Rig; cam: SetCam; t: number; obs: Obstacle[]; flick: number }> = ({ rig, cam, t, obs, flick }) => (
  <>
    <LightRig rig={rig} flick={flick} />
    {rig.fog && <fog attach="fog" args={[rig.fog[0], rig.fog[1], rig.fog[2]]} />}
    {rig.sky && <SkyDome colors={rig.sky} at={cam.pos} />}
    <Blobs obs={obs} k={rig.blob} y={rig.blobY} />
    {rig.glows.map((g, i) => <GlowSprite key={"g" + i} g={g} flick={flick} />)}
    {rig.shafts.map((s, i) => <Shaft key={"s" + i} s={s} />)}
    {rig.shafts.map((s, i) => (s.motes ? <Motes key={"m" + i} s={s} t={t} seed={i + 1} /> : null))}
  </>
);

// ------------------------------------------------------------------ 2D helpers: light probes for the cast (R11)
/** warm light the practicals throw on a character at P (feet): tint offset, total weight, strongest light index */
export const probeAt = (rig: Rig, P: V3) => {
  let sw = 0, bw = 0, best = -1; const acc: V3 = [0, 0, 0];
  rig.points.forEach((q, i) => {
    const d = Math.hypot(P[0] - q.p[0], P[1] + 1.2 - q.p[1], P[2] - q.p[2]), w = q.k / Math.pow(1 + d, 1.6), c = hex3(q.color);
    sw += w; acc[0] += c[0] * w; acc[1] += c[1] * w; acc[2] += c[2] * w; if (w > bw) { bw = w; best = i; }
  });
  const a = Math.min(0.25, sw * 0.12), s = sw > 0 ? a / sw : 0;
  return { add: [acc[0] * s, acc[1] * s, acc[2] * s] as V3, sw, bw, best };
};
