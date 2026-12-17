import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { obstaclesFor, pushOut, blocking, detour, Obstacle } from "./obstacles";
import { MK, Grain, RimDefs } from "./kit";
import { Beard, HeadProps } from "./chars";
import { Baby } from "./roman";
import { SetCam } from "./sets";
import { TudorManorSet, TudorRoomSet, Sleeper } from "./tudor";
import { CourtHallSet, ChapelSet, CastleExtSet } from "./tudor2";
import { GardenSet, ParkSet, HarborSet, StreetSet, TiltyardSet, StudySet, PapalSet, StableSet } from "./tudor3";
import { CalaisCorridorSet } from "./tudor4";
import { CemeterySet, TownSet, BoneHallSet, MarrowGardenSet, MarrowHouseSet } from "./zero_sets";
import { TudorFigure, TudorFigureProps, tudorArm } from "./tudorchars";
import { poseAt, Act, Pose } from "./acting";
import { rigFor, RigCtx, Look3D, prepShadows, SHADOWS, probeAt, Rig } from "./lightrig";
import { henYard } from "./hens";
import { OLD_GRADE, COOL, LookDefs, ActorLightFilter, ContactShadow, LookOverlay, vignetteFor, backlit, mixHex, figureRegion, clampTint } from "./look";

/**
 * Scene engine for long Miko-look videos.
 *  - timeline: every script line with whisper start/end (seconds) + speaker.  env: mouth-open envelope per 1/30 s.
 *  - a SCENE = set + actors placed in 3D + a list of BEATS (one per script line, or several per line).
 *  - a BEAT picks a framing preset (wide / two / close / ots / insert) and optional expression changes, glow words, props.
 *  - camera framing is computed from actor positions; moves follow the measured Miko grammar (ease-out push ~2%/s, statics, punch-ins).
 *  - whoever speaks the current line lip-syncs to the voice envelope; everyone blinks / darts their eyes.
 */
const I = MK.ink;
export type V3 = [number, number, number];
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const easeOut = (x: number) => { const k = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - k, 3); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** Miko's measured camera profile (km_research/density.md): the camera is already moving when the shot starts, the speed peaks
 *  at ~35 % of the shot and the move is finished by 78 % - the last fifth holds still so the cut lands on stillness.
 *  SETTLE(u) = travelled fraction of the move at shot fraction u (0..1), from a velocity (u + 0.22) * (0.78 - u)^1.5. */
const SETTLE_T = (() => { const n = 200, v = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return u < 0.78 ? (u + 0.22) * Math.pow(0.78 - u, 1.5) : 0; });
  const c = [0]; for (const x of v) c.push(c[c.length - 1] + x); return c.map((x) => x / c[n]); })();
export const SETTLE = (u: number) => { const x = Math.min(1, Math.max(0, u)) * 200, i = Math.floor(x); return i >= 200 ? 1 : SETTLE_T[i] + (SETTLE_T[i + 1] - SETTLE_T[i]) * (x - i); };
/** the line's mood (same words the scene monitor uses; a few happy lines whose words look sad are overridden) */
const SAD_RE = /\b(died|dies|dead|death|execut\w*|cry|cries|crying|tears|alone|lonely|nobody|hurt|use you up|cut(s)? you off|cut off|buried|sick|sweat\w*|fever|lost|takes your son|belongs to|forgot\w*|debts|broke|hate|no one|out of my|ruin\w*|disgrace\w*|furious|angry|get out|scandal)\b/i;
const MOOD_OK = new Set([49, 168, 199]);
const LEAD_CAST = /^(MARY|MARY_TEEN|MARY_CHILD|MARY_WIDOW|MARY_PREG|TODDLER_MARY)$/;
const HAPPY_ACTS = new Set(["laugh", "giggle", "cheer", "dance", "sparkle", "heart"]);
const INTERIOR = new Set(["room", "hall_fr", "hall_en", "chapel", "abbey", "study", "papal", "stable", "calais_corridor"]);
/** inside walls of each interior set: [xMin, xMax, yMax, zMin, zMax] for the camera */
const ROOM_BOX: Partial<Record<SetId, [number, number, number, number, number]>> = {
  room: [-7.1, 7.5, 4.8, 0.4, 8.7], chapel: [-5.0, 5.0, 6.6, 0.4, 12.1], abbey: [-6.2, 6.2, 11.5, 0.4, 12.1],
  hall_fr: [-10.5, 10.5, 7.7, 0.4, 11.5], hall_en: [-10.5, 10.5, 7.7, 0.4, 11.5], stable: [-7.6, 7.6, 5.0, 0.4, 8.2], study: [-7, 7, 4.8, 0.4, 8.6],
};
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const project = (cam: SetCam, P: V3) => {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const v = sub(P, cam.pos), z = dot(v, f), th = Math.tan(((cam.fov ?? 32) / 2) * Math.PI / 180);
  return { x: 640 + (dot(v, r) / (z * th * (16 / 9))) * 640, y: 360 - (dot(v, u) / (z * th)) * 360, ppu: 360 / (z * th), z };
};
const lidAt = (t: number, seed: number) => {
  const per = 2.9 + (seed % 5) * 0.37, x = ((t + seed * 1.37) % per) - (per - 0.3);
  if (x < 0) return 0;
  return x < 0.08 ? ss(x / 0.08) : x < 0.12 ? 1 : 1 - ss((x - 0.12) / 0.16);
};
const gazeAt = (t: number, seed: number, amp = 0.045): [number, number] => {
  const T = 1.05 + (seed % 3) * 0.28, v = (t + seed) / T, i = Math.floor(v);
  const g = (k: number): [number, number] => [(hash(k * 3 + seed) - 0.5) * 2 * amp, (hash(k * 7 + seed * 2) - 0.5) * amp];
  const a = g(i - 1), b = g(i), e = easeOut(Math.min(1, ((v - i) * T) / 0.14));
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
};

// ------------------------------------------------------------------ cast
const SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] };
export type DrawArgs = { t: number; T: number; turn: number; seed: number; expr: string; stride: number; walk: number; lid: number };
export type CastDef = { h: number; speaker?: string; fig: Omit<TudorFigureProps, "cx" | "cy" | "r" | "head"> & { head: Omit<HeadProps, "cx" | "cy" | "r"> }; baby?: boolean;
  /** custom 2D figure (skeletons, animals): drawn in the TudorFigure space (head centre 640,340, r 42, feet at y 556) instead of a TudorFigure */
  draw?: (o: DrawArgs) => React.ReactNode; headK?: number;
  /** not drawn at all (no shadow either) before this absolute time */
  hideUntil?: number };
const beard = (c: string, seed: number) => <Beard color={c} seed={seed} />;
export const CAST: Record<string, CastDef> = {
  MARY_CHILD: { h: 1.12, speaker: "MARY", fig: { outfit: "gown", build: 0.85, color: ["#6E8FB8", "#5C7AA6"], accent: "#E8DCCC", under: "#C8D6EA", hair: "girl", hairColor: "#8A4A2A", head: { eyes: "open", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  ANNE_CHILD: { h: 1.05, speaker: "ANNE", fig: { outfit: "gown", build: 0.82, color: ["#7A3A4A", "#6A2E3E"], accent: "#E8DCCC", under: "#E8C8D0", hair: "girl", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  GEORGE_CHILD: { h: 0.95, speaker: "GEORGE", fig: { outfit: "doublet", build: 0.85, color: ["#8A2A2A", "#6E2020"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "short", hairColor: "#3a2418", head: { eyes: "open", brows: "raised", mouth: "grin", curl: false, shape: "round", light: SKIN } } },
  MARY_TEEN: { h: 1.52, speaker: "MARY", fig: { outfit: "gown", build: 0.88, color: ["#D87088", "#C05A74"], accent: "#E8C878", under: "#F6DCD4", hair: "parted", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  ANNE_TEEN: { h: 1.48, speaker: "ANNE", fig: { outfit: "gown", build: 0.84, color: ["#1E3A34", "#16302A"], accent: "#D8AC3C", under: "#E8DCCC", hair: "parted", hairColor: "#1A1218", backHair: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  MARY: { h: 1.6, speaker: "MARY", fig: { outfit: "gown", build: 0.92, color: ["#C8506A", "#A83E58"], accent: "#E8C878", under: "#F2D8C8", hair: "frenchhood", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  MARY_WIDOW: { h: 1.6, speaker: "MARY", fig: { outfit: "gown", build: 0.92, color: ["#5A4A62", "#4A3C52"], accent: "#C8B8A0", under: "#E8DCCC", hair: "frenchhood", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  ANNE: { h: 1.58, speaker: "ANNE", fig: { outfit: "gown", build: 0.86, color: ["#1E3A34", "#16302A"], accent: "#D8AC3C", under: "#E8DCCC", hair: "frenchhood", hairColor: "#1A1218", backHair: "#1A1218", pendant: "B", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  ANNE_QUEEN: { h: 1.58, speaker: "ANNE", fig: { outfit: "gown", build: 0.86, color: ["#6A1A3A", "#561430"], accent: "#D8AC3C", under: "#F2E6D0", hair: "crown", hairColor: "#1A1218", backHair: "#1A1218", pendant: "B", head: { eyes: "half", brows: "flat", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  THOMAS: { h: 1.75, speaker: "THOMAS", fig: { outfit: "doublet", build: 1.32, color: ["#2E3A30", "#243028"], accent: "#C9A24A", legs: "#2a2a34", hair: "flatcap", hairColor: "#15121C", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", under: beard("#6a4a3a", 7), light: SKIN } } },
  ELIZABETH: { h: 1.6, speaker: "ELIZABETH", fig: { outfit: "gown", build: 1.05, color: ["#2A3A5A", "#22304A"], accent: "#C9A24A", under: "#C8C0D8", hair: "gable", hairColor: "#3a2a20", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  GEORGE: { h: 1.72, speaker: "GEORGE", fig: { outfit: "doublet", build: 0.95, color: ["#8A2A2A", "#6E2020"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "feathercap", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "box", light: SKIN } } },
  MIDWIFE: { h: 1.55, speaker: "MIDWIFE", fig: { outfit: "gown", build: 1.25, color: ["#8A6A54", "#7A5A46"], accent: "#E8DCCC", under: "#B89A7A", hair: "coif", head: { eyes: "half", brows: "raised", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  LOUIS: { h: 1.68, speaker: "LOUIS", fig: { outfit: "doublet", build: 1.1, color: ["#2A4A8A", "#1E3A72"], accent: "#E8C860", legs: "#E8DCCC", royal: { gown: "#1E2A5A", fur: "#E8E0D0" }, hair: "crown", hairColor: "#D8D8D8", head: { eyes: "half", brows: "sad", mouth: "o", curl: false, shape: "box", under: beard("#D8D4CC", 2), light: SKIN } } },
  MARY_TUDOR: { h: 1.6, speaker: "MARY_TUDOR", fig: { outfit: "gown", build: 0.9, color: ["#E8D8B0", "#D0BE90"], accent: "#D8AC3C", under: "#FFF4E0", hair: "frenchhood", hairColor: "#E0B060", backHair: "#E0B060", head: { eyes: "lash", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  BRANDON: { h: 1.82, speaker: "BRANDON", fig: { outfit: "doublet", build: 1.15, color: ["#4A2A5A", "#3A2048"], accent: "#D8AC3C", legs: "#2a2a34", hair: "flatcap", hairColor: "#3a2418", head: { eyes: "happy", brows: "flat", mouth: "grin", curl: false, shape: "box", under: beard("#5a3a2a", 9), light: SKIN } } },
  FRANCIS: { h: 1.85, speaker: "FRANCIS", fig: { outfit: "doublet", build: 1.0, color: ["#2A4A8A", "#1E3A72"], accent: "#E8C860", legs: "#E8DCCC", hair: "crown", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", under: beard("#2a1e1a", 11), light: SKIN } } },
  CATHERINE: { h: 1.55, speaker: "CATHERINE", fig: { outfit: "gown", build: 1.15, color: ["#6A1A2A", "#561420"], accent: "#D8AC3C", under: "#2A1A24", hair: "gable", hairColor: "#5A3A2A", pendant: "+", head: { eyes: "half", brows: "sad", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  HENRY: { h: 1.9, speaker: "HENRY", fig: { outfit: "doublet", build: 1.42, color: ["#7A1E2A", "#5E1620"], accent: "#D8AC3C", legs: "#F2ECE2", royal: { gown: "#3A2A4A", fur: "#C9A27A" }, hair: "crown", hairColor: "#C8955A", head: { eyes: "half", brows: "flat", mouth: "grin", curl: false, shape: "box", under: beard("#C8955A", 3), light: SKIN } } },
  CAREY: { h: 1.72, speaker: "WILLIAM CAREY", fig: { outfit: "doublet", build: 0.95, color: ["#5A6070", "#4A5060"], accent: "#D8D8E0", legs: "#2a2a34", hair: "flatcap", hairColor: "#3A2A20", head: { eyes: "open", brows: "raised", mouth: "flat", curl: false, shape: "box", light: SKIN } } },
  STAFFORD: { h: 1.78, speaker: "WILLIAM STAFFORD", fig: { outfit: "doublet", build: 1.05, color: ["#7A5232", "#62422A"], accent: "#B89060", legs: "#4A4A3A", shoes: "#3a2418", hair: "soldiercap", hairColor: "#4A3020", head: { eyes: "happy", brows: "flat", mouth: "smile", curl: false, shape: "box", under: beard("#5a4030", 5), light: SKIN } } },
  JANE: { h: 1.55, speaker: "JANE", fig: { outfit: "gown", build: 0.88, color: ["#C8C0D8", "#B0A8C4"], accent: "#E8DCCC", under: "#F2ECE2", hair: "gable", hairColor: "#E0C890", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  CROMWELL: { h: 1.7, speaker: "CROMWELL", fig: { outfit: "robe", build: 1.2, color: ["#1E1A22", "#16121A"], accent: "#3A3442", legs: "#1e1a22", hair: "flatcap", hairColor: "#15121C", head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", light: SKIN } } },
  COURTIER_A: { h: 1.7, fig: { outfit: "doublet", build: 1.0, color: ["#3A5A4A", "#2E4A3C"], accent: "#C9A24A", legs: "#2a2a34", hair: "flatcap", hairColor: "#2a1a14", head: { eyes: "half", brows: "flat", mouth: "smirk", curl: false, shape: "box", light: SKIN } } },
  COURTIER_B: { h: 1.58, fig: { outfit: "gown", build: 0.95, color: ["#8A5A2A", "#724A22"], accent: "#E8C878", under: "#F2E6D0", hair: "frenchhood", hairColor: "#5a3a2a", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  COURTIER_C: { h: 1.6, fig: { outfit: "gown", build: 1.05, color: ["#3A4A7A", "#2E3C66"], accent: "#E8DCCC", under: "#E8E0F0", hair: "gable", hairColor: "#3a2a20", head: { eyes: "half", brows: "flat", mouth: "o", curl: false, shape: "egg", light: LADY } } },
  BABY: { h: 0.5, baby: true, fig: { outfit: "gown", color: ["#EADBC6", "#D8C8B0"], head: { light: LADY } } },
};
export const EXPR: Record<string, Partial<HeadProps>> = {
  neutral: {}, happy: { eyes: "happy", mouth: "smile" }, grin: { eyes: "happy", mouth: "grin", brows: "raised" }, laugh: { eyes: "squeeze", mouth: "laugh" },
  sad: { eyes: "half", brows: "sad", mouth: "frown" }, cry: { eyes: "squeeze", brows: "sad", mouth: "o" }, shock: { eyes: "shock", brows: "raised", mouth: "o" },
  angry: { eyes: "half", brows: "angry", mouth: "frown" }, smug: { eyes: "sly", brows: "raised", mouth: "smirk" }, flat: { eyes: "half", brows: "flat", mouth: "flat" },
  worried: { eyes: "open", brows: "sad", mouth: "flat" }, love: { eyes: "lash", mouth: "smile", blush: true }, wink: { eyes: "wink", mouth: "smirk" },
  dead: { eyes: "closed", brows: "flat", mouth: "flat" }, sleep: { eyes: "closed", mouth: "flat" }, yawn: { eyes: "squeeze", brows: "flat", mouth: "o", mouthScale: 1.6 },
};

// ------------------------------------------------------------------ data (timeline + mouth envelope)
export type TLine = { i: number; speaker: string; text: string; s: number; e: number; words?: { w: string; s: number; e: number }[] };
const norm1 = (x: string) => x.toLowerCase().replace(/[^a-z0-9']/g, "");
/** time the narrator says `word` (first match at or after `after`) in line i or the next one; null if not found */
export const wordTime = (tl: Timeline, i: number, word: string, after = -1): number | null => {
  const key = norm1(word.split(/\s+/)[0]); if (!key) return null;
  for (const L of [tl.lines[i], tl.lines[i + 1]]) for (const w of L?.words ?? []) { const n = norm1(w.w); if (w.s >= after && n && (n === key || (key.length > 3 && n.startsWith(key)) || (n.length > 3 && key.startsWith(n)))) return w.s; }
  return null;
};
export type Timeline = { duration: number; lines: TLine[]; env: number[]; envFps: number };
const useTimeline = (src: string): Timeline | null => {
  const [tl, setTl] = React.useState<Timeline | null>(null);
  const [h] = React.useState(() => delayRender("timeline " + src));
  React.useEffect(() => { fetch(staticFile(src)).then((r) => r.json()).then((j) => { setTl(j); continueRender(h); }).catch(() => continueRender(h)); }, [src, h]);
  return tl;
};
const lineAt = (tl: Timeline, t: number) => { let lo = 0, hi = tl.lines.length - 1, a = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (tl.lines[m].s <= t) { a = m; lo = m + 1; } else hi = m - 1; } return a >= 0 && t <= tl.lines[a].e + 0.05 ? tl.lines[a] : null; };
const envAt = (tl: Timeline, t: number) => tl.env[Math.max(0, Math.min(tl.env.length - 1, Math.round(t * tl.envFps)))] ?? 0;

// ------------------------------------------------------------------ scene spec
export type SetId = "manor" | "room" | "hall_fr" | "hall_en" | "chapel" | "abbey" | "hever" | "calais" | "tower" | "rochford" | "black"
  | "garden" | "park" | "harbor" | "street" | "tiltyard" | "study" | "papal" | "stable" | "calais_corridor"
  | "cemetery" | "town" | "bonehall" | "marrow" | "marrowhouse" | (string & {});
export type Actor = { id: string; cast: string; at: V3; turn?: number; expr?: string; hold?: "baby" | "babycry"; walk?: [V3, V3, number, number]; hide?: boolean; lying?: boolean;
  gaze?: [number, number]; rest?: string; exit?: { x0: number; x1: number; y1: number; z: number };   // walks out through this doorway: drawn only inside the opening once past it
  loop?: "talk" | "drink" | "laugh" | "nod" | "fan" | "look" | "walk"; patrol?: [number, number, number];
  __acts?: Act[]; __walks?: { s: number; dur: number; to: V3 }[] };
export type ActSpec = string | { do: string; at?: number; dur?: number; to?: V3; walk?: number; prop?: import("./tudorchars").PropKind };
export type Frame = { kind: "wide" } | { kind: "two"; a: string; b: string } | { kind: "close"; a: string; side?: number } | { kind: "ots"; a: string; over: string } | { kind: "cam"; cam: SetCam; cam1?: SetCam; /** optional 3rd key: cam -> cam1 (at `mid` of the shot) -> cam2, each leg eased */ cam2?: SetCam; mid?: number };
/** canvas pixel ratio for the 3D sets (1.5 = supersampled edges, the GL canvas is drawn bigger and scaled down) */
export const DprCtx = React.createContext(1);
export type Beat = {
  act?: Record<string, ActSpec | ActSpec[]>;  // actor id -> action(s) starting at this beat (at = seconds offset); {do:"walk", to, walk: seconds}
  line: number; at?: number;              // start at line `line` (+ `at` fraction of that line's duration)
  atWord?: string;                         // ...or cut exactly when the narrator says this word (whisper word timestamps)
  frame: Frame; move?: "push" | "static" | "pull" | "punch" | "panR" | "panL" | "tiltD" | "tiltU" | "arc" | "orbit" | "crane" | "arrive" | "track";
  expr?: Record<string, string>;           // actor id -> expression from this beat on
  word?: { text: string; small?: string; x?: number; y?: number; size?: number; at?: number; anchor?: string; until?: number };
  label?: string;                          // age / time label bottom-left
  overlay?: (t: number, cam: SetCam, ctx: OverlayCtx) => React.ReactNode;
  blur?: number;
  /** impact punch-in at the cut: the frame starts this much bigger and settles in ~0.25 s */
  kick?: number;
  /** camera shakes at these absolute times (s), [time, strength 0..1] */
  shake?: [number, number][];
  hide?: string[];                         // actor ids left out of this beat only (e.g. a stray arm in a close-up)
};
export type OverlayCtx = { head: (id: string) => { x: number; y: number; r: number } | null; foot: (id: string) => { x: number; y: number; ppu: number } | null; dur: number; T: number };
export type Scene = {
  id: string; set: SetId; setProps?: Record<string, unknown>; wide: SetCam; actors: Actor[]; beats: Beat[];
  sleepers?: Sleeper[]; door?: (T: number) => number;
  /** key light position (world) for face shading; defaults per set */
  light?: V3;
  /** set blur in px [wide, close] (default [1.2, 6]); ZERO keeps sets crisp */
  soft?: [number, number];
  /** background people: n figures scattered in area [x0,x1,z0,z1] (y = floor or `y`), turned toward `face` */
  extras?: { n: number; area: [number, number, number, number]; kind: "court" | "town" | "guards" | string; face?: [number, number]; seed?: number; expr?: string[]; y?: number }[];
};
/** extra crowd styles registered by a film (ZERO villagers, guards): kind -> cast maker */
export const EXTRA_KINDS: Record<string, (k: number, seed: number) => CastDef> = {};
/** sets registered from other files (e.g. zero_sets_ag.tsx): EXTRA_SETS["name"] = (props) => <MySet {...props} /> */
export const EXTRA_SETS: Record<string, React.FC<{ cam: SetCam; t: number } & Record<string, unknown>>> = {};
// ---- crowd palette: every extra is a real Tudor figure (varied clothes, hats, hoods, builds)
const PAL_COURT: [string, string][] = [["#3A5A4A", "#2E4A3C"], ["#7A2A3A", "#622030"], ["#2A4A7A", "#223C66"], ["#6A4A7A", "#563C64"], ["#8A6A2A", "#725622"], ["#4A4A5A", "#3C3C4A"], ["#A04A3A", "#863C2E"], ["#2E5E6A", "#244E58"]];
const PAL_TOWN: [string, string][] = [["#7A6A4A", "#62553a"], ["#5A6A4A", "#4A583C"], ["#8A5A3A", "#724A2E"], ["#5A5A6A", "#4A4A58"], ["#9A8A6A", "#807256"], ["#6A4A3A", "#563C2E"], ["#4A5A6A", "#3C4A58"]];
const HAIR_M = ["flatcap", "feathercap", "soldiercap", "short", "flatcap"] as const, HAIR_F = ["frenchhood", "gable", "coif", "coif", "parted"] as const;
const HAIRC = ["#2a1a14", "#5a3a2a", "#8a5a2a", "#1a1218", "#c8a060", "#6a4a3a"];
const extraCast = (kind: string, k: number, seed: number): CastDef => {
  if (EXTRA_KINDS[kind]) return EXTRA_KINDS[kind](k, seed);
  const r = (i: number) => hash(seed * 31 + k * 7 + i);
  if (kind === "guards") return { h: 1.8, fig: { outfit: "doublet", build: 1.1, color: ["#B01E2A", "#901822"], accent: "#E8C860", legs: "#B01E2A", shoes: "#1a1214", hair: "flatcap", hairColor: "#15121C", head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", under: <Beard color={HAIRC[k % HAIRC.length]} seed={k} />, light: SKIN } } };
  const fem = r(1) < 0.5, pal = kind === "court" ? PAL_COURT : PAL_TOWN, col = pal[Math.floor(r(2) * pal.length)];
  const hc = HAIRC[Math.floor(r(4) * HAIRC.length)];
  const head = { eyes: (["half", "open", "sly", "half"] as const)[Math.floor(r(5) * 4)], brows: "flat" as const, mouth: "flat" as const, curl: false as const, shape: (fem ? "egg" : r(6) < 0.5 ? "box" : "round") as "egg" | "box" | "round", light: fem ? LADY : SKIN,
    ...(!fem && r(7) < 0.5 ? { under: <Beard color={hc} seed={k + seed} /> } : {}) };
  return fem
    ? { h: 1.48 + r(3) * 0.16, fig: { outfit: "gown", build: 0.85 + r(8) * 0.4, color: col, accent: kind === "court" ? "#E8C878" : "#D8CCB4", under: "#E8DCCC", hair: HAIR_F[Math.floor(r(9) * HAIR_F.length)], hairColor: hc, ...(kind === "court" && r(10) < 0.4 ? { backHair: hc } : {}), head } }
    : { h: 1.62 + r(3) * 0.22, fig: { outfit: kind === "town" && r(11) < 0.3 ? "robe" : "doublet", build: 0.85 + r(8) * 0.5, color: col, accent: kind === "court" ? "#D8AC3C" : "#B89A70", legs: r(12) < 0.5 ? "#2a2a34" : "#5a4a3a", hair: HAIR_M[Math.floor(r(9) * HAIR_M.length)], hairColor: hc, head } };
};
const crowdOf = (sc: Scene): Actor[] => {
  const out: Actor[] = [];
  (sc.extras ?? []).forEach((ex, g) => {
    const seed = (ex.seed ?? 1) + g * 101;
    for (let k = 0; k < ex.n; k++) {
      const r = (i: number) => hash(seed * 13 + k * 5 + i);
      const obs = obstaclesFor(sc.set, (sc.setProps ?? {}) as Record<string, unknown>);
      const [x, z] = (ex.y ?? 0) > 0.2 ? [lerp(ex.area[0], ex.area[1], r(1)), lerp(ex.area[2], ex.area[3], r(2))] : pushOut(lerp(ex.area[0], ex.area[1], r(1)), lerp(ex.area[2], ex.area[3], r(2)), obs);
      const id = `x${g}_${k}`, castId = `__${sc.id}_${id}`;
      if (!CAST[castId]) CAST[castId] = extraCast(ex.kind, k, seed);
      const face = ex.face ?? [0, 0];
      const turn = Math.max(-0.65, Math.min(0.65, (face[0] - x) / 3.2));
      const lr = r(4), loops = ["talk", "talk", "drink", "laugh", "nod", "fan", "look"] as const;
      const loop = ex.kind === "guards" ? undefined : lr < 0.4 ? loops[Math.floor(r(5) * loops.length)] : undefined;
      const walker = ex.kind !== "guards" && lr > 0.85 && !obstaclesFor(sc.set, (sc.setProps ?? {}) as Record<string, unknown>).some((o) => !o.plat && z > o.z0 - 0.3 && z < o.z1 + 0.3 && ex.area[1] > o.x0 && ex.area[0] < o.x1);
      out.push({ id, cast: castId, at: [x, ex.y ?? 0, z], turn, expr: ex.expr ? ex.expr[Math.floor(r(3) * ex.expr.length)] : undefined, loop: walker ? "walk" : loop,
        patrol: walker ? [ex.area[0], ex.area[1], 0.55 + r(6) * 0.4] : undefined });
    }
  });
  return out;
};

// ------------------------------------------------------------------ framing from actor positions
const headPos = (a: Actor, T: number): V3 => { const p = actorPos(a, T); const c = CAST[a.cast]; return [p[0], p[1] + c.h * (c.baby ? 0.3 : c.headK ?? 0.837), p[2]]; };
const actorPos = (a: Actor, T: number): V3 => {
  if (a.walk) return lerp3(a.walk[0], a.walk[1], ss((T - a.walk[2]) / Math.max(0.01, a.walk[3] - a.walk[2])));
  if (a.patrol) { const [x0, x1, sp] = a.patrol, L = Math.abs(x1 - x0) || 1, ph = ((T * sp) / L + hash(a.id.length * 7 + a.at[2]) * 2) % 2, k = ph < 1 ? ph : 2 - ph; return [x0 + (x1 - x0) * k, a.at[1], a.at[2]]; }
  let p = a.at;
  for (const w of a.__walks ?? []) { if (T <= w.s) break; p = lerp3(p, w.to, Math.min(1, Math.max(0, (T - w.s) / w.dur)) < 1 ? ssw((T - w.s) / w.dur) : 1); }
  return p;
};
const ssw = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k < 0.12 ? (k * k) / 0.24 : k > 0.88 ? 1 - ((1 - k) * (1 - k)) / 0.24 : (k - 0.06) / 0.88; };
const walkingAt = (a: Actor, T: number) => !!a.patrol || (a.__walks ?? []).some((w) => T > w.s && T < w.s + w.dur) || (!!a.walk && T > a.walk[2] && T < a.walk[3]);
/** the desk / table a person stands or sits behind (writing hands rest on its top) */
const deskFor = (obs: Obstacle[] | undefined, P: V3) => obs?.find((o) => P[0] > o.x0 - 0.1 && P[0] < o.x1 + 0.1 && o.z0 > P[2] - 0.2 && o.z0 < P[2] + 1.4 && o.h > 0.55 && o.h < 1.25 && !o.plat);
/** 0..1: how much this actor is walking right now (ramps in / out over 0.22 s at each walk's start / end) */
const walkW = (a: Actor, T: number) => { if (a.patrol) return 1; let w = 0; for (const x of a.__walks ?? []) w = Math.max(w, ss((T - x.s) / 0.22) * ss((x.s + x.dur - T) / 0.22));
  if (a.walk) w = Math.max(w, ss((T - a.walk[2]) / 0.22) * ss((a.walk[3] - T) / 0.22)); return w; };
const walkDir = (a: Actor, T: number) => { const p0 = actorPos(a, T - 0.05), p1 = actorPos(a, T + 0.05); return p1[0] - p0[0]; };
const frameCam = (sc: Scene, f: Frame, T: number): SetCam => {
  const A = (id: string) => sc.actors.find((x) => x.id === id)!;
  if (f.kind === "wide") return sc.wide;
  if (f.kind === "cam") return f.cam;
  if (f.kind === "close") {
    const a = A(f.a), h = headPos(a, T), r = CAST[a.cast].h * 0.163, sd = f.side ?? (a.turn ?? 0) * -0.6;
    const d = r * 8.0;
    return { pos: [h[0] + sd * d * 0.35, h[1] - r * 0.2, h[2] + d], look: [h[0], h[1] - r * 0.95, h[2]], fov: 34 };
  }
  if (f.kind === "two") {
    const a = headPos(A(f.a), T), b = headPos(A(f.b), T), m = lerp3(a, b, 0.5), sep = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const d = Math.max(2.4, sep * 1.55 + 1.2);
    return { pos: [m[0], m[1] - 0.05, m[2] + d], look: [m[0], m[1] - 0.35, m[2]], fov: 36 };
  }
  // over the shoulder of `over`, looking at `a`
  const a = headPos(A(f.a), T), o = headPos(A(f.over), T);
  // camera in front of the pair (toward +z), on the shoulder-actor's outer side: they stay at the frame edge
  const sideSign = Math.sign(o[0] - a[0]) || 1, ra = CAST[A(f.a).cast].h * 0.163;
  const pos: V3 = [o[0] + sideSign * 0.35, a[1] - ra * 0.3, Math.max(a[2], o[2]) + ra * 9.5];
  return { pos, look: [a[0] + sideSign * ra * 0.6, a[1] - ra * 0.9, a[2]], fov: 34 };
};

/** safe frame: every subject head of a framed shot stays below the top bar and inside the sides (tilt / pull back until it does) */
const safeFrame = (sc: Scene, f: Frame, cam: SetCam, T: number): SetCam => {
  const ids = f.kind === "two" ? [f.a, f.b] : f.kind === "close" ? [f.a] : f.kind === "ots" ? [f.a] : sc.actors.filter((a) => !a.hide && !a.id.startsWith("x")).map((a) => a.id);
  const subs = ids.map((id) => sc.actors.find((a) => a.id === id)).filter(Boolean) as Actor[];
  if (!subs.length) return cam;
  let c = { ...cam, pos: [...cam.pos] as V3, look: [...cam.look] as V3 };
  for (let it = 0; it < 6; it++) {
    let top = 1e9, left = 1e9, right = -1e9, ok = true;
    for (const a of subs) { const h = headPos(a, T), p = project(c, h), r = p.ppu * CAST[a.cast].h * 0.163; if (p.z <= 0.2) { ok = false; break; } top = Math.min(top, p.y - r * 1.45); left = Math.min(left, p.x - r * 1.3); right = Math.max(right, p.x + r * 1.3); }
    if (!ok) break;
    const fixTop = top < 70, fixSide = left < 25 || right > 1255;
    if (!fixTop && !fixSide) break;
    const dir = norm(sub(c.look, c.pos));
    if (fixTop) { const dy = (70 - top) / 360 * 0.6; c.look[1] += dy; c.pos[1] += dy * 0.5; }
    if (fixSide) { c.pos = add(c.pos, [-dir[0] * 0.45, 0, -dir[2] * 0.45]); const mid = (left + right) / 2; if (Math.abs(mid - 640) > 60) { const side = norm(cross(dir, [0, 1, 0])); const k = (mid - 640) / 640 * 0.4; c.look = add(c.look, [side[0] * k, 0, side[2] * k]); c.pos = add(c.pos, [side[0] * k, 0, side[2] * k]); } }
  }
  return c;
};
/** second framing for long beats: wide -> two-shot, two -> close on the other, close -> two/wide, cam -> slight variation */
const altFrame = (sc: Scene, f: Frame): Frame => {
  const main = sc.actors.filter((a) => !a.hide);
  if (f.kind === "wide") return main.length >= 2 ? { kind: "two", a: main[0].id, b: main[1].id } : main.length ? { kind: "close", a: main[0].id } : f;
  if (f.kind === "two") return { kind: "close", a: f.b, side: 0.3 };
  if (f.kind === "close") { const o = main.find((x) => x.id !== f.a); return o ? { kind: "ots", a: f.a, over: o.id } : { kind: "wide" }; }
  if (f.kind === "ots") return { kind: "close", a: f.over };
  return f;
};
// ------------------------------------------------------------------ rendering one scene beat
/** A freshly mounted 3D canvas (each shot, and each parallel render tab's first frame) must not be captured half-built:
 *  compile every material, draw a few times, and only then let Remotion take the frame (stops objects blinking out). */
const Warmup: React.FC<{ rig?: Rig | null }> = ({ rig = null }) => {
  const { gl, scene, camera } = useThree();
  const [h] = React.useState(() => delayRender("3d warm-up"));
  React.useEffect(() => {
    let n = 0, live = true;
    // static shadow map: casters flagged once, the map drawn once per shot (camera-independent, so moves never shimmer it)
    try { if (prepShadows(scene, rig)) gl.shadowMap.needsUpdate = true; } catch { /* ignore */ }
    try { gl.compile(scene, camera); } catch { /* ignore */ }
    const tick = () => { if (!live) return; try { gl.render(scene, camera); } catch { /* ignore */ } if (++n < 4) requestAnimationFrame(tick); else continueRender(h); };
    requestAnimationFrame(tick);
    return () => { live = false; continueRender(h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};
const SetView: React.FC<{ sc: Scene; cam: SetCam; t: number; T: number }> = ({ sc, cam, t, T }) => {
  const fire = 1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23);
  const p = (sc.setProps ?? {}) as Record<string, never>;
  switch (sc.set) {
    case "manor": return <TudorManorSet cam={cam} />;
    case "room": return <TudorRoomSet cam={cam} fire={fire} door={sc.door ? sc.door(T) : 0} sleepers={sc.sleepers} {...p} />;
    case "hall_fr": return <CourtHallSet cam={cam} theme="french" {...p} />;
    case "hall_en": return <CourtHallSet cam={cam} theme="english" {...p} />;
    case "chapel": return <ChapelSet cam={cam} french={sc.beats.length > 0 && sc.beats[0].line >= 41 && sc.beats[0].line <= 75} {...p} />;
    case "abbey": return <ChapelSet cam={cam} abbey />;
    case "hever": case "calais": case "tower": case "rochford": return <CastleExtSet cam={cam} kind={sc.set} t={T} {...(sc.door ? { bridge: sc.door(T) } : {})} {...p} />;
    // gardens in the France years (script lines 41-75) are the French chateau garden; setProps.french overrides
    case "garden": return <GardenSet cam={cam} t={T} french={sc.beats.length > 0 && sc.beats[0].line >= 41 && sc.beats[0].line <= 75} {...p} />;
    case "park": return <ParkSet cam={cam} t={T} {...p} />;
    case "harbor": return <HarborSet cam={cam} t={T} {...p} />;
    case "street": return <StreetSet cam={cam} t={T} {...p} />;
    case "tiltyard": return <TiltyardSet cam={cam} t={T} {...p} />;
    case "study": return <StudySet cam={cam} t={T} {...p} />;
    case "papal": return <PapalSet cam={cam} t={T} />;
    case "stable": return <StableSet cam={cam} t={T} />;
    case "calais_corridor": return <CalaisCorridorSet cam={cam} t={T} {...p} />;
    case "cemetery": return <CemeterySet cam={cam} t={T} {...p} />;
    case "town": return <TownSet cam={cam} t={T} {...p} />;
    case "bonehall": return <BoneHallSet cam={cam} t={T} {...p} />;
    case "marrow": return <MarrowGardenSet cam={cam} t={T} {...p} />;
    case "marrowhouse": return <MarrowHouseSet cam={cam} t={T} {...p} />;
    default: { const X = EXTRA_SETS[sc.set]; return X ? <X cam={cam} t={T} {...p} /> : null; }
  }
};
const FX: React.FC<{ kind?: string; t: number }> = ({ kind, t }) => {
  if (!kind) return null;
  const hx = 640, hy = 340, r = 42;
  switch (kind) {
    case "blush": return null;   // blush is drawn ON the head (MikoHead blush, under the eyes, follows the turn)
    case "tears": return <g>{[-1, 1].map((sd) => { const k = (t * 1.6 + (sd > 0 ? 0.5 : 0)) % 1; return <path key={sd} d={`M ${hx + sd * 0.34 * r} ${hy + 0.1 * r + k * 0.8 * r} q ${sd * 0.07 * r} ${0.12 * r} 0 ${0.2 * r} q ${-sd * 0.07 * r} ${-0.08 * r} 0 ${-0.2 * r} Z`} fill="#9FD4FF" stroke={INK_} strokeWidth={2} opacity={1 - k} />; })}</g>;
    // no stuck-on anger symbol (it read as a red flower on the crown): anger shows in the brows / mouth / stomp only
    case "anger": return null;
    case "anger_old": { const k = 1 + 0.15 * Math.sin(t * 22); return <g transform={`translate(${hx + 1.22 * r} ${hy - 0.12 * r}) scale(${k})`}><path d={`M ${-0.16 * r} ${-0.04 * r} Q 0 ${-0.02 * r} 0 ${-0.18 * r} M ${0.04 * r} ${-0.16 * r} Q ${0.04 * r} 0 ${0.18 * r} 0 M ${0.16 * r} ${0.04 * r} Q 0 ${0.02 * r} 0 ${0.18 * r} M ${-0.04 * r} ${0.16 * r} Q ${-0.04 * r} 0 ${-0.18 * r} 0`} fill="none" stroke="#E0303A" strokeWidth={5} strokeLinecap="round" /></g>; }
    case "sweat": { const k = (t * 0.8) % 1; return <path d={`M ${hx + 0.8 * r} ${hy - 0.5 * r + k * 0.3 * r} q ${0.1 * r} ${0.16 * r} 0 ${0.26 * r} q ${-0.1 * r} ${-0.1 * r} 0 ${-0.26 * r} Z`} fill="#BFE6FF" stroke={INK_} strokeWidth={2.5} />; }
    case "sparkle": return <g>{[0, 1, 2, 3].map((k) => { const a = k * 1.7 + 0.4, d = 1.25 * r, sc = 0.6 + 0.4 * Math.abs(Math.sin(t * 6 + k)); return <path key={k} transform={`translate(${hx + Math.cos(a) * d} ${hy - 0.2 * r + Math.sin(a) * d * 0.8}) scale(${sc})`} d="M 0 -12 Q 2 -2 12 0 Q 2 2 0 12 Q -2 2 -12 0 Q -2 -2 0 -12 Z" fill="#FFF2B0" stroke={INK_} strokeWidth={1.5} />; })}</g>;
    case "lines": return <g opacity={0.8}>{[0, 1, 2, 3].map((k) => <path key={k} d={`M ${hx - 1.3 * r - k * 6} ${hy - 0.6 * r + k * 0.5 * r} l ${-0.5 * r} 0`} stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />)}</g>;
    default: return null;
  }
};
const INK_ = "#1c1424";
const DEFAULT_LIGHT: Partial<Record<SetId, V3>> = { room: [2.6, 1.0, 0.6], hall_fr: [-6, 4.4, 0.2], hall_en: [-6, 4.4, 0.2], chapel: [0, 4, 0.1], abbey: [0, 7, 0.1], hever: [-30, 40, -60], calais: [-30, 40, -60], tower: [-30, 40, -60], rochford: [-30, 40, -60], manor: [18, 6, -110] };
const DEFAULT_REST: Record<string, string> = { HENRY: "hips", MARY: "clasp", MARY_TEEN: "clasp", MARY_WIDOW: "clasp", ANNE: "hand_hip", ANNE_TEEN: "hand_hip", ANNE_QUEEN: "hand_hip",
  THOMAS: "hand_hip", CATHERINE: "pray", ELIZABETH: "clasp", FRANCIS: "hand_hip", CAREY: "clasp", STAFFORD: "hips", MIDWIFE: "clasp", ELIZABETH_I: "clasp", CROMWELL: "clasp", JANE: "clasp", LOUIS: "clasp", MARY_TUDOR: "clasp", BRANDON: "hips" };
const ActorView: React.FC<{ a: Actor; cam: SetCam; t: number; T: number; expr: string; talking: number; focusZ: number | null; seed: number; narr: boolean; listening: boolean; turnAuto?: number; turnFace?: number; lineW?: number; sadLine?: boolean; lineAge?: number; gazeAuto?: [number, number]; obs?: Obstacle[]; clearShot?: boolean; isExtra?: boolean; light?: V3; rig?: Rig | null }> = ({ a, cam, t, T, expr: expr0, talking, focusZ, seed, narr, listening, turnAuto, turnFace, lineW = 1, sadLine = false, lineAge = 9, gazeAuto, isExtra, light, obs, clearShot, rig = null }) => {
  const c = CAST[a.cast]; if (!c || a.hide || (c.hideUntil !== undefined && T < c.hideUntil)) return null;
  // MOOD GUARD (the scene monitor, live): on a sad / angry line the lead is never smiling, laughing or blushing
  const guard = sadLine && LEAD_CAST.test(a.cast);
  const expr = guard && ["happy", "laugh", "grin", "love", "smug"].includes(expr0) ? "sad" : expr0;
  const P = actorPos(a, T), pr = project(cam, P);
  if (pr.z < 0.3) return null;
  const k = (c.h * pr.ppu) / 6.15 / 42;
  const walking = walkingAt(a, T);
  // face light: screen direction from this head toward the scene's key light (window / fire / sun); with a rig and no
  // practical, toward the key directional (a point 2 m from the head along the light direction)
  let lightDir: [number, number] = [-0.55, -0.75];
  const HP = headPos(a, T), kd = rig?.key?.dir, Lw: V3 | undefined = light ?? (kd ? [HP[0] + kd[0] * 2, HP[1] + kd[1] * 2, HP[2] + kd[2] * 2] : undefined);
  let back = 0;
  if (Lw) { const hp = project(cam, HP), lp = project(cam, Lw); if (lp.z > 0.05) { const dx = lp.x - hp.x, dy = lp.y - hp.y, L = Math.hypot(dx, dy) || 1; lightDir = [dx / L, dy / L]; }
    back = light ? backlit(lp.z - hp.z) : kd ? backlit(dot(kd, norm(sub(cam.look, cam.pos))) * 3) : 0; }
  // extras' loops become scheduled acts on a seeded rhythm
  let acts = a.__acts ?? [];
  if (guard) acts = acts.filter((q) => !HAPPY_ACTS.has(q.do));
  let loopTalk = 0;
  if (a.loop && a.loop !== "walk") {
    const per = a.loop === "drink" ? 6.5 : a.loop === "laugh" ? 7 : a.loop === "nod" ? 3.2 : a.loop === "look" ? 4 : 9;
    const s0 = Math.floor((T + seed) / per) * per - seed;
    if (a.loop === "talk") loopTalk = 0.5;
    else acts = [{ s: s0, do: a.loop === "fan" ? "hold" : a.loop === "look" ? "nod" : a.loop }];
  }
  const pose: Pose = poseAt(T, seed, acts, { rest: a.rest ?? (isExtra ? undefined : DEFAULT_REST[a.cast]), talking: talking > 0 ? 1 : loopTalk, narr, listening: listening ? lineW : 0, walking: walkW(a, T), gestW: talking > 0 || narr ? lineW : loopTalk > 0 ? 1 : 0, amp: isExtra ? 0.6 : 1 });
  const e: Record<string, unknown> = { ...(EXPR[expr] ?? {}), ...(pose.expr ? EXPR[pose.expr] ?? {} : {}) };
  if (talking > 0.42 && (!e.brows || e.brows === "flat")) e.brows = "raised";        // brows pop on the stressed syllables
  pose.headDy += 0.028 * Math.min(1, talking); pose.headTilt += 3 * Math.sin(T * 2.3 + seed) * Math.min(1, talking * 2);
  const baseMouth = (e.mouth ?? c.fig.head.mouth) as HeadProps["mouth"];
  const mouth: HeadProps["mouth"] = talking > 0.06 ? "talk" : baseMouth;
  // with a rig: cool skin albedo, and the head's fill gradient runs from the lit side (toward the light) to the shade side
  const L0 = c.fig.head.light, coolFill = L0 === SKIN ? COOL.SKIN : L0 === LADY ? COOL.LADY : null;
  const relit = rig ? { light: { ...L0, ...(coolFill ? { fill: coolFill } : {}), angle: (Math.atan2(-lightDir[1], -lightDir[0]) * 180) / Math.PI } } : {};
  const head = { ...c.fig.head, ...e, ...relit, shade: lightDir, mouth, mouthScale: 1, mouthOpen: Math.min(1, talking * 1.6), lid: e.eyes === "closed" || e.eyes === "squeeze" ? 0 : turnFace !== undefined && lineAge > 0.05 && lineAge < 0.2 ? 1 : lidAt(t, seed), gaze: a.gaze ?? (gazeAuto ? (() => { const g = gazeAt(t, seed); return [gazeAuto[0] + g[0] * 0.25, gazeAuto[1] + g[1] * 0.25] as [number, number]; })() : gazeAt(t, seed)) } as Omit<HeadProps, "cx" | "cy" | "r">;
  // the body turn eases between its reasons (facing the speaker fades with the line, turning to walk ramps with the walk)
  const ww = walkW(a, T), dir = ww > 0.001 ? (() => { const q0 = actorPos(a, T - 0.15), q1 = actorPos(a, T + 0.15); return q1[0] - q0[0]; })() : 0;
  const rest0 = a.turn ?? turnAuto ?? 0, faceT = turnFace !== undefined ? lerp(rest0, turnFace, lineW) : rest0;
  const turn = Math.max(-0.65, Math.min(0.65, (Math.abs(dir) > 0.004 ? lerp(faceT, Math.sign(dir) * 0.55, ww) : faceT) + pose.turnAdd));
  const build = c.fig.build ?? 1;
  const arm = (sd: -1 | 1, j: [[number, number], [number, number]]): [number, number][] => {
    const S = tudorArm(sd, 640, 340, 42, build, turn)[0], Sy = S[1] + pose.shoulderDy * 42;
    let hx = S[0] + sd * j[1][0] * 42;
    // a raised cup / goblet goes to the MOUTH, which moves with the head turn (the ball head's face centre is at sin(yaw)*r);
    // without this a figure facing away from its drinking hand holds the cup at its ear
    const prop = sd > 0 ? pose.propR ?? (a.loop === "drink" ? "goblet" : undefined) : pose.propL;
    if (j[1][1] < -0.3 && (prop === "goblet" || prop === "cup")) hx = 640 + 42 * (Math.sin(0.85 * turn) + 0.03 + pose.headDx) + sd * 5;
    let hy = Sy + j[1][1] * 42;
    // writing: the quill nib sits ON the desk in front of the writer (desk top from the set's obstacles), not under it
    if (prop === "quill" && j[1][1] > 0.7 && obs) {
      const desk = deskFor(obs, P);
      if (desk) { const ppm = (6.15 * 42) / c.h; hy = 556.3 - (desk.h - P[1]) * ppm - 0.1 * 42; }
    }
    return [[S[0], Sy], [S[0] + sd * j[0][0] * 42, Sy + j[0][1] * 42], [hx, hy]];
  };
  const hold = !!a.hold;
  const blurPx = focusZ === null ? 0 : Math.min(isExtra ? 3 : 7, Math.abs(pr.z - focusZ) * 2.2);
  const sq = pose.sq, dy = pose.dy * 42;
  // a baby in a room cradle sits INSIDE it: redraw the cradle's near side wall over the bundle's lower half
  let lip: React.ReactNode = null;
  if (c.baby && P[1] > 0.3) {
    const cr = ([[1.1, 2.1], [1.95, 2.55]] as const).find(([x, z]) => Math.hypot(P[0] - x, P[2] - z) < 0.35);
    if (cr) {
      const ca = Math.cos(-0.35), sa = Math.sin(-0.35);
      const W = (lx: number, ly: number, lz: number) => project(cam, [cr[0] + lx * ca + lz * sa, ly, cr[1] - lx * sa + lz * ca]);
      const q = [W(-0.41, 0.71, 0.28), W(0.45, 0.71, 0.28), W(0.45, 0.4, 0.28), W(-0.41, 0.4, 0.28)];
      const lw = Math.max(2, q[0].ppu * 0.012);
      lip = <g><path d={`M ${q.map((v) => `${v.x} ${v.y}`).join(" L ")} Z`} fill="#86563a" stroke="#1c100c" strokeWidth={lw} strokeLinejoin="round" />
        <path d={`M ${q[0].x} ${q[0].y + lw * 1.6} L ${q[1].x} ${q[1].y + lw * 1.6}`} stroke="#a0704a" strokeWidth={lw * 1.2} /></g>;
    }
  }
  // leaving through a doorway: once at/behind the door plane, only what is inside the opening can be seen
  let clip: string | undefined, clipEl: React.ReactNode = null;
  if (a.exit && P[2] < a.exit.z + 0.3) {
    const q = [project(cam, [a.exit.x0, 0, a.exit.z]), project(cam, [a.exit.x1, 0, a.exit.z]), project(cam, [a.exit.x1, a.exit.y1, a.exit.z]), project(cam, [a.exit.x0, a.exit.y1, a.exit.z])];
    clip = `ex_${a.id}`;
    clipEl = <defs><clipPath id={clip}><path d={`M ${q.map((v) => `${v.x} ${v.y}`).join(" L ")} Z`} /></clipPath></defs>;
  }
  // props in front of this character (on the floor line between camera and feet) mask what they cover
  let maskEl: React.ReactNode = null, maskId: string | undefined;
  if (obs && obs.length && !c.baby) {
    // the subject of a close / two-shot is never hidden by TALL furniture, but desks / pews / tables in front of them still hide
    // their legs and body (the face always stays clear) - nobody floats over a pew in a close-up
    const cx = cam.pos[0], cz = cam.pos[2];
    const front = obs.filter((o) => {
      if (clearShot && o.h >= P[1] + c.h * 0.95) return false;
      if (o.plat && P[1] >= 0.25) return false;
      if (P[0] > o.x0 && P[0] < o.x1 && P[2] > o.z0 && P[2] < o.z1) return false;      // standing on / inside it
      if (o.h <= P[1] + 0.05) return false;
      return !!blocking([cx, cz], [P[0], P[2]], [o], 0.3);   // body half-width: pews / desks that cover the side of a figure mask it too
    });
    if (front.length) {
      const hull = (pts: { x: number; y: number }[]) => { const q = [...pts].sort((u, v) => u.x - v.x || u.y - v.y); const cr = (o: { x: number; y: number }, u: { x: number; y: number }, v: { x: number; y: number }) => (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x);
        const lo: typeof q = [], up: typeof q = []; for (const p of q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of [...q].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return [...lo.slice(0, -1), ...up.slice(0, -1)]; };
      maskId = `oc_${a.id}`;
      maskEl = <defs><mask id={maskId} maskUnits="userSpaceOnUse" x={-200} y={-200} width={1680} height={1120}><rect x={-200} y={-200} width={1680} height={1120} fill="#fff" />
        {(() => {
          // low furniture (lower than the head) hides the body but never the face; anything taller hides the whole person
          const headTop = P[1] + c.h * 0.95, hp = project(cam, headPos(a, T)), rr = hp.ppu * c.h * 0.163;
          const shape = (o: Obstacle) => { const cs: V3[] = []; for (const x of [o.x0, o.x1]) for (const z of [o.z0, o.z1]) for (const y of [o.y0 ?? 0, o.h]) cs.push([x, y, z]);
            const pr2 = cs.map((v) => project(cam, v)); if (pr2.some((v) => v.z < 0.05)) return null; const hl = hull(pr2);
            return <path key={o.name} d={`M ${hl.map((v) => `${v.x.toFixed(1)} ${v.y.toFixed(1)}`).join(" L ")} Z`} fill="#000" />; };
          return <>{front.filter((o) => o.h < headTop).map(shape)}<rect x={-200} y={-200} width={1680} height={(() => { let yy = hp.y + rr * 1.55; const dk = pose.propR === "quill" ? deskFor(obs, P) : undefined;
            if (dk) yy = Math.max(yy, project(cam, [P[0], dk.h, P[2]]).y + 3);   // the writing hand + quill on the desk top stay visible
            return yy + 200; })()} fill="#fff" />{front.filter((o) => o.h >= headTop).map(shape)}</>;
        })()}</mask></defs>;
    }
  }
  // ---- scene light on the figure (rig only): tint + light-probe warmth, rim on the lit side (main actors), contact shadow
  const tf = `translate(${pr.x} ${pr.y}) scale(${k}) translate(-640 -556)`, blurSt = blurPx > 0.4 ? { filter: `blur(${blurPx / k}px)` } : undefined;
  const lift = 1 - Math.min(0.6, -pose.dy), shrink = 1 - Math.min(0.5, -pose.dy * 0.8);
  let shadowEl: React.ReactNode = null, lightEl: React.ReactNode = null, lightId: string | undefined;
  if (!rig) { if (!c.baby) shadowEl = <ellipse cx={640} cy={553} rx={58 * Math.sqrt(build) * shrink} ry={10} fill="#1a0e0a" opacity={0.3 * lift} />; }
  else {
    if (!c.baby) {
      const v = norm(sub(P, cam.pos)), ratio = Math.min(0.9, Math.max(0.12, -v[1])), sb = Math.sqrt(build);
      let sun: { dx: number; dy: number; k: number } | undefined;
      const sh = rig.key?.shadow && !rig.interior ? rig.key.dir : undefined;
      if (sh) {   // day/dusk exteriors: a soft streak away from the sun, as long as the low sun makes it
        const hz = Math.hypot(sh[0], sh[2]) || 1, len = Math.min(2.2, Math.max(0.5, (c.h * 0.6 * hz) / Math.max(0.15, sh[1])));
        const ps = project(cam, [P[0] - (sh[0] / hz) * len, P[1], P[2] - (sh[2] / hz) * len]);
        if (ps.z > 0.05) sun = { dx: (ps.x - pr.x) / k, dy: (ps.y - pr.y) / k, k: 0.32 };
      }
      shadowEl = <ContactShadow ratio={ratio} sb={sb} lift={lift} shrink={shrink} sun={sun} />;
    }
    if (isExtra || c.baby) lightId = "eTintX";
    else {
      const pb = probeAt(rig, P), kk = Math.min(1.5, Math.max(0.4, k)), add0 = rig.tintAdd ?? [0, 0, 0];
      const pc = pb.best >= 0 ? rig.points[pb.best].color : rig.rim.color, rimCol = mixHex(rig.rim.color, pc, (pb.bw - 0.12) / 0.25);
      // thin rim on the lit side only: low opacity, weaker on out-of-focus figures
      const strength = k < 0.3 ? 0 : Math.min(0.5, rig.rim.k * 0.7 * (1 + 0.4 * back) + pb.sw * 0.2) * (1 - Math.min(0.6, blurPx / 6));
      lightId = `al_${a.id}`;
      lightEl = <defs><ActorLightFilter id={lightId} m={clampTint(rig.tint)} add={[add0[0] + pb.add[0], add0[1] + pb.add[1], add0[2] + pb.add[2]]} lx={lightDir[0]} ly={lightDir[1]} w={0.6 + 0.5 * kk}
        color={rimCol} strength={strength} region={figureRegion(pr.x, pr.y + dy * k, k)} /></defs>;
    }
  }
  return (<>{clipEl}{maskEl}{lightEl}<g clipPath={clip ? `url(#${clip})` : undefined} mask={maskId ? `url(#${maskId})` : undefined}>
    {shadowEl && <g transform={tf} style={blurSt}>{shadowEl}</g>}
    <g filter={lightId ? `url(#${lightId})` : undefined}>
    <g transform={tf} style={blurSt}>
    <g transform={`translate(640 ${556 + dy}) scale(${1 / Math.sqrt(sq)} ${sq}) translate(-640 -556)`}>
      <g>
        {c.draw ? c.draw({ t, T, turn, seed, expr, stride: Math.sin(9 * t + 2 * seed) * walkW(a, T), walk: walkW(a, T), lid: lidAt(t, seed) })
          : c.baby ? <g><Baby x={640} y={492} r={40} eyes={expr === "cry" ? "closed" : "open"} lid={lidAt(t, seed)} cry={expr === "cry" ? 1 : 0} t={t} />
</g>
          : <TudorFigure cx={640} cy={340} r={42} turn={turn} {...c.fig} head={head} bodySq={sq} stride={Math.sin(9 * t + 2 * seed) * walkW(a, T)}
              holding={hold ? <Baby x={640} y={452} r={20} eyes="closed" cry={a.hold === "babycry" ? 1 : 0} t={t} /> : undefined}
              armL={hold ? [[606, 397], [597, 432], [622, 452]] : arm(-1, pose.aL)} armR={hold ? [[674, 397], [683, 432], [658, 452]] : arm(1, pose.aR)}
              lean={pose.lean} pitch={pose.pitch} headTilt={pose.headTilt} headDx={pose.headDx} headDy={pose.headDy} legL={pose.legL} legR={pose.legR} lowerSq={pose.lowerSq}
              handL={hold ? undefined : pose.handL} handR={hold ? undefined : pose.handR} propL={pose.propL} propR={pose.propR ?? (a.loop === "fan" ? "fan" : a.loop === "drink" ? "goblet" : undefined)} />}
        <FX kind={pose.fx} t={t} />
      </g>
    </g>
    </g>
    </g>
    </g>{lip}</>
  );
};
export const GlowWord: React.FC<{ x: number; y: number; text: string; size: number; t: number; at: number; small?: string; until?: number }> = ({ x, y, text, size, t, at, small, until }) => {
  const a = ss((t - at) / 0.16) * (until ? 1 - ss((t - until) / 0.25) : 1); if (a <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${1 + 0.18 * (1 - a)})`} opacity={a}>
      <text textAnchor="middle" fontFamily="MikoNum, Poppins, 'Arial Black', sans-serif" fontWeight={700} fontSize={size} fill="#FFFEFC" filter="url(#eGlow)">{text}</text>
      {small && <text y={size * 0.45} textAnchor="middle" fontFamily="MikoNum, Poppins, Arial, sans-serif" fontWeight={700} fontSize={size * 0.32} fill="#F2EEF6">{small}</text>}
    </g>
  );
};

type Cut = { mv?: Beat["move"]; whipIn?: number; whipOut?: number; trackId?: string };
const BeatView: React.FC<{ sc: Scene; bi: number; tl: Timeline; t0: number; dur: number; alt?: boolean; tOff?: number; part?: number; full?: number; cut?: Cut }> = ({ sc, bi, tl, t0, dur, alt, tOff = 0, part = 0, full, cut = {} }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps, T = t0 + t, b0 = sc.beats[bi], u = Math.min(1, t / dur);
  // long beats are cut into ~3 s parts: original framing, a reverse angle, a third angle, ... (words/labels only on the first)
  const partFrame = (f: Frame): Frame => { if (f.kind === "cam" || part === 0) return f; if (part % 2) return altFrame(sc, f); const main = sc.actors.filter((x) => !x.hide);
    return f.kind === "wide" ? (main.length ? { kind: "close", a: main[main.length > 1 ? 1 : 0].id } : f) : f.kind === "close" && main.length > 1 ? { kind: "wide" } : f.kind === "two" ? { kind: "wide" } : f.kind === "ots" ? { kind: "two", a: f.a, b: f.over } : f; };
  const b: Beat = alt ? { ...b0, frame: partFrame(b0.frame), word: undefined, label: undefined, move: b0.frame.kind === "cam" ? (part % 2 ? "pull" : "push") : undefined } : b0;
  // expressions accumulate over the scene's beats
  const expr: Record<string, string> = {};
  sc.actors.forEach((a) => (expr[a.id] = a.expr ?? "neutral"));
  for (let k = 0; k <= bi; k++) Object.assign(expr, sc.beats[k].expr ?? {});
  const cam0 = b.frame.kind === "cam" ? b.frame.cam : safeFrame(sc, b.frame, frameCam(sc, b.frame, T - t), T - t);
  const cam1 = b.frame.kind === "cam" ? (b.frame.cam1 ?? b.frame.cam) : cam0;
  // zoom alternates: beat N pushes in, beat N+1 pulls out (with a pan/tilt flavour); a split shot's 2nd half reverses its 1st half
  const IN = ["push", "tiltD", "panR"] as const, OUT = ["pull", "tiltU", "panL"] as const;
  const OPP: Record<string, string> = { push: "pull", pull: "push", panR: "panL", panL: "panR", tiltD: "tiltU", tiltU: "tiltD", arc: "pull", static: "static", punch: "pull" };
  // Miko calm: mostly a slow push in; the occasional slow pan/pull for variety; a split shot keeps its direction
  void IN; void OUT; void OPP;
  const calm = (m?: string) => (m === "punch" || m === undefined ? undefined : m === "tiltD" || m === "tiltU" ? "push" : m);
  const base = cut.mv ?? calm(b0.move) ?? (["push", "push", "panR", "push", "pull", "push", "panL"] as const)[(bi + sc.id.length) % 7];
  const move = base as NonNullable<Beat["move"]>;
  const hsh = (sc.id.length * 7 + bi * 13 + part * 5 + Math.round(t0 * 10)) % 12;      // per-shot variety, stable per shot
  let cam: SetCam;
  if (b.frame.kind === "cam" && b.frame.cam1) {
    const f3 = b.frame, c2 = f3.cam2, m = f3.mid ?? 0.5;
    const [ca, cb, k] = c2 ? (u < m ? [cam0, cam1, ss(u / m)] : [cam1, c2, ss((u - m) / (1 - m))]) : [cam0, cam1, ss(u)];
    cam = { pos: lerp3(ca.pos, cb.pos, k), look: lerp3(ca.look, cb.look, k), fov: lerp(ca.fov ?? 36, cb.fov ?? 36, k) };
  }
  else {
    const dir = norm(sub(cam0.look, cam0.pos)), dist = Math.hypot(...sub(cam0.look, cam0.pos));
    const side = norm(cross(dir, [0, 1, 0]));
    // every move is front-loaded and settles (SETTLE); arrival moves (orbit / crane / arrive) START away and END on the designed framing
    const e = SETTLE(u), sgn = hsh % 2 ? 1 : -1;
    if (move === "orbit") {
      const th = sgn * (0.18 + 0.03 * (hsh % 4)) * (1 - e);                                 // 10-17 deg around the subject
      const rel = rotY(sub(cam0.pos, cam0.look), th), push = 1 - 0.05 * e;
      cam = { ...cam0, pos: add(cam0.look, [rel[0] * push, rel[1], rel[2] * push]) };
    } else if (move === "crane") {
      const k = 1 - e;                                                                       // drops in from above and behind
      cam = { ...cam0, pos: add(cam0.pos, [-dir[0] * dist * 0.16 * k, dist * 0.32 * k, -dir[2] * dist * 0.16 * k]), look: add(cam0.look, [0, dist * 0.1 * k, 0]) };
    } else if (move === "arrive") {
      const k = (1 - SETTLE(Math.min(1, u * 1.5))) * (INTERIOR.has(sc.set) ? 0.5 : 1);        // fast push in that lands early (shorter indoors)
      cam = { ...cam0, pos: add(cam0.pos, [-dir[0] * dist * 0.3 * k + side[0] * sgn * dist * 0.06 * k, -dir[1] * dist * 0.3 * k, -dir[2] * dist * 0.3 * k + side[2] * sgn * dist * 0.06 * k]) };
    } else if (move === "track" && cut.trackId) {
      const ta = sc.actors.find((x) => x.id === cut.trackId);
      const p0 = ta ? actorPos(ta, t0) : [0, 0, 0] as V3, p1 = ta ? actorPos(ta, T) : p0;
      const off: V3 = [(p1[0] - p0[0]) * 0.7, 0, (p1[2] - p0[2]) * 0.7];                   // the camera trucks along with the walker
      cam = { ...cam0, pos: add(add(cam0.pos, off), [dir[0] * dist * 0.04 * e, 0, dir[2] * dist * 0.04 * e]), look: add(cam0.look, off) };
    } else if (move === "panR" || move === "panL" || move === "tiltD" || move === "tiltU") {
      // truck / pedestal: camera and its aim slide together, centred on the framed position
      const k = (e - 0.5) * 0.032 * dist * Math.min(dur, 6) * (move === "panL" || move === "tiltU" ? -1 : 1);
      const off: V3 = move === "panR" || move === "panL" ? [side[0] * k, 0, side[2] * k] : [0, -k * 0.6, 0];
      cam = { ...cam0, pos: add(cam0.pos, off), look: add(cam0.look, off) };
    } else {
      // push / pull: 8-12 % of the distance (Miko median 7 %, p75 17 %); static = a slow creep; arc = push + slide
      const amt = move === "static" ? 0.012 * dist : move === "pull" ? -(0.08 + 0.01 * (hsh % 5)) * dist : (0.08 + 0.01 * (hsh % 5)) * dist;
      const arcAmt = move === "arc" ? 0.07 * dist * sgn : 0;
      cam = { ...cam0, pos: add(cam0.pos, [dir[0] * amt * e + side[0] * arcAmt * e, dir[1] * amt * e, dir[2] * amt * e + side[2] * arcAmt * e]) };
    }
  }
  // whip-pan between locations (Miko: ~0.25 s): the outgoing shot whips away, the incoming one lands out of the same whip
  const WH = 0.13, wOut = cut.whipOut ? ss((t - (dur - WH)) / WH) : 0, wIn = cut.whipIn ? 1 - ss(t / WH) : 0, whip = Math.max(wOut, wIn), wDir = cut.whipOut ?? cut.whipIn ?? 1;
  // an interior camera never leaves the room (an arrival / orbit that backed through the far wall showed an empty grey void)
  const rbox = ROOM_BOX[sc.set];
  if (rbox && b.frame.kind !== "cam") { const q: V3 = [Math.max(rbox[0], Math.min(rbox[1], cam.pos[0])), Math.max(0.4, Math.min(rbox[2], cam.pos[1])), Math.max(rbox[3], Math.min(rbox[4], cam.pos[2]))];
    if (q[0] !== cam.pos[0] || q[1] !== cam.pos[1] || q[2] !== cam.pos[2]) cam = { ...cam, pos: q }; }
  if (whip > 0.001) { const a = wDir * (wOut > 0 ? wOut : -wIn) * 0.42; cam = { ...cam, look: add(cam.pos, rotY(sub(cam.look, cam.pos), -a)) }; }
  const bk = sc.beats[bi] as Beat, T0 = T - t;
  const kickK = bk.kick ? bk.kick * Math.exp(-t * 11) : 0;
  let shX = 0, shY = 0;
  for (const [ta, k] of bk.shake ?? []) { const u = T - ta; if (u >= 0 && u < 0.6) { const e = k * Math.exp(-u * 7) * 14; shX += e * Math.sin(u * 83 + ta); shY += e * Math.cos(u * 71 + ta * 2); } }
  void T0;
  const punch = 1 + kickK;
  const L = lineAt(tl, T);
  const env = (envAt(tl, T - 1 / 30) + 2 * envAt(tl, T) + envAt(tl, T + 1 / 30)) / 4;
  const focusId = b.frame.kind === "close" || b.frame.kind === "ots" ? b.frame.a : b.frame.kind === "two" ? b.frame.a : null;
  const focusA = focusId ? sc.actors.find((a) => a.id === focusId) : null;
  const focusZ = focusA ? project(cam, actorPos(focusA, T)).z : null;
  const close = b.frame.kind === "close" || b.frame.kind === "ots";
  const ctx: OverlayCtx = {
    dur, T,
    head: (id) => { const a = sc.actors.find((x) => x.id === id); if (!a) return null; const p = project(cam, headPos(a, T)); return { x: p.x, y: p.y, r: p.ppu * CAST[a.cast].h * 0.163 }; },
    foot: (id) => { const a = sc.actors.find((x) => x.id === id); if (!a) return null; const p = project(cam, actorPos(a, T)); return { x: p.x, y: p.y, ppu: p.ppu }; },
  };
  const crowd = React.useMemo(() => crowdOf(sc), [sc]);
  const sceneObs = React.useMemo(() => obstaclesFor(sc.set, (sc.setProps ?? {}) as Record<string, unknown>), [sc]);
  const boxAt = (cm: SetCam, TT: number) => (a: Actor) => { const pf = project(cm, actorPos(a, TT)), ph = project(cm, headPos(a, TT)), r = ph.ppu * CAST[a.cast].h * 0.163; return { x: ph.x, hy: ph.y, r, fy: pf.y, z: pf.z }; };
  const box = boxAt(cam, T);
  const bh = new Set(b.hide ?? []);
  // who is left out of the shot (blocking the subject's face / head cut by the frame edge) is decided ONCE per shot,
  // from the shot's opening camera, so nobody pops in or out (flickers) while the camera moves
  const culled = React.useMemo(() => {
    const bx0 = boxAt(cam0, t0), out = new Set<string>();
    const moving = b.frame.kind === "cam" && !!b.frame.cam1 && Math.hypot(...sub(b.frame.cam1.look, b.frame.cam.look)) + Math.hypot(...sub(b.frame.cam1.pos, b.frame.cam.pos)) > 0.6;
    const mainBoxes = sc.actors.filter((a) => !a.hide && !bh.has(a.id)).map((a) => ({ a, b: bx0(a) }));
    for (const x of [...sc.actors, ...crowd]) {
      if (x.hide) continue;
      // someone walking during this shot (entering / leaving) is never dropped from it
      if (!x.id.startsWith("x") && (x.__walks ?? []).some((w) => w.s < t0 + dur && w.s + w.dur > t0)) continue;
      const bx = bx0(x);
      if (!moving && x.id !== focusId && (bx.x - bx.r * 1.1 < 0 || bx.x + bx.r * 1.1 > 1280) && bx.z > 0.2) { out.add(x.id); continue; }
      if (x.id.startsWith("x") && bx.r > 105) { out.add(x.id); continue; }          // an extra practically in the lens
      if (x.id !== focusId && bx.hy + bx.r * 0.55 > 675 && bx.z > 0.2) { out.add(x.id); continue; }   // a head cut off by the bottom of the frame
      if (bx.z <= 0.3) { out.add(x.id); continue; }
      for (const m of mainBoxes) {
        if (m.a === x) continue;
        const isFocus = m.a.id === focusId;
        if (!isFocus && !x.id.startsWith("x")) continue;
        if (bx.z > m.b.z - 0.25) continue;
        const halfW = bx.r * 1.35, faceTop = m.b.hy - m.b.r * 1.3, faceBot = m.b.hy + m.b.r * (isFocus ? 3.2 : 1.6);
        const overlapX = Math.abs(bx.x - m.b.x) < halfW + m.b.r * 0.9, overlapY = bx.hy - bx.r * 1.3 < faceBot && bx.fy > faceTop;
        if (overlapX && overlapY) { out.add(x.id); break; }
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sc, bi, alt, t0]);
  const order = [...sc.actors, ...crowd].filter((a) => !culled.has(a.id) && !bh.has(a.id)).map((a) => ({ a, z: project(cam, actorPos(a, T)).z })).sort((p, q) => q.z - p.z);
  // ---- lighting & look (lightrig.tsx / look.tsx): one rig per scene; vignette centre + light leak decided once per shot
  const rig = React.useMemo(() => (sc.set === "black" ? null : rigFor(sc.set, (sc.setProps ?? {}) as Record<string, unknown>)), [sc]);
  const faceLight = sc.light ?? (rig ? (rig.interior ? rig.face ?? DEFAULT_LIGHT[sc.set] : undefined) : DEFAULT_LIGHT[sc.set]);
  const vig = React.useMemo(() => {
    if (!rig) return vignetteFor(null);
    const kd = rig.key?.dir, Lw: V3 | undefined = faceLight ?? (kd ? [cam0.look[0] + kd[0] * 20, cam0.look[1] + kd[1] * 20, cam0.look[2] + kd[2] * 20] : undefined);
    return vignetteFor(Lw ? project(cam0, Lw) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sc, bi, alt, t0, rig]);
  const dpr = React.useContext(DprCtx);
  const flick = 1 + 0.4 * (0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23));   // practical lights: +-7 %, the flames keep their own wobble
  return (
    <AbsoluteFill style={{ background: "#000", ...(whip > 0.001 ? { transform: `translateX(${(-wDir * (wOut > 0 ? wOut : -wIn) * 0.14 * W).toFixed(1)}px) scale(${1 + 0.34 * whip})`, filter: `blur(${(whip * 16 * W / 1280).toFixed(2)}px)` } : {}) }}><AbsoluteFill style={{ transform: `translate(${shX.toFixed(1)}px, ${shY.toFixed(1)}px) scale(${punch + (shX || shY ? 0.03 : 0)})`, filter: rig ? rig.grade.filter : OLD_GRADE }}>
      {sc.set !== "black" && (
        <div style={{ position: "absolute", inset: 0, filter: `blur(${(b.blur ?? (close ? sc.soft?.[1] ?? 6 : sc.soft?.[0] ?? 1.2)) * (W / 1280)}px) saturate(0.94)` }}>
          <ThreeCanvas width={W} height={H} dpr={dpr} gl={{ antialias: true, stencil: true, depth: true, logarithmicDepthBuffer: true }} camera={{ fov: 40, near: 0.3, far: 400 }} shadows={rig?.key?.shadow ? SHADOWS : undefined}>
            <RigCtx.Provider value={rig}>
              <SetView sc={sc} cam={cam} t={t} T={T} />
              {rig && <Look3D rig={rig} cam={cam} t={T} obs={sceneObs} flick={flick} />}
            </RigCtx.Provider>
            <Warmup rig={rig} />
          </ThreeCanvas>
        </div>
      )}
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <RimDefs id="eRim" dx={3} dy={-2} color="#FFC878" strength={sc.setProps && (sc.setProps as Record<string, unknown>).dark ? 0.15 : 0.45} halo={1.5} edge={1.6} />
          <filter id="eGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <linearGradient id="eStage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0e14" stopOpacity={0.12} /><stop offset="0.22" stopColor="#1a0e14" stopOpacity={0} /><stop offset="0.66" stopColor="#1a0e14" stopOpacity={0} /><stop offset="1" stopColor="#1a0e14" stopOpacity={0.18} /></linearGradient>
          <LookDefs rig={rig} vc={vig.vc} />
        </defs>
        {sc.set === "rochford" && (rig ? <g filter="url(#eTintO)">{henYard((P) => project(cam, P), T, [[-3.4, 4.6], [-2.5, 5.4], [2.4, 5.0], [3.3, 4.2], [1.4, 5.9]])}</g> : henYard((P) => project(cam, P), T, [[-3.4, 4.6], [-2.5, 5.4], [2.4, 5.0], [3.3, 4.2], [1.4, 5.9]]))}
        {order.map(({ a }) => {
          const isExtra = a.id.startsWith("x");
          const speaking = !!L && CAST[a.cast]?.speaker === L.speaker;
          const talking = speaking ? Math.max(env, 0.13) * (env > 0.05 ? 1 : 0) || (speaking ? 0.01 : 0) : 0;
          const narr = !isExtra && !!L && L.speaker === "NARRATOR" && (a.id === focusId || (b.frame.kind === "wide" && sc.actors.length <= 3));
          const listening = !isExtra && !speaking && !!L && L.speaker !== "NARRATOR";
          // autogaze: face the nearest main actor
          let turnAuto: number | undefined;
          if (!isExtra && a.turn === undefined) { const me = actorPos(a, T); let best: V3 | null = null, bd = 1e9; for (const o of sc.actors) { if (o === a || o.hide) continue; const q = actorPos(o, T), d = Math.hypot(q[0] - me[0], q[2] - me[2]); if (d < bd && d < 4.5) { bd = d; best = q; } } if (best) turnAuto = Math.max(-0.45, Math.min(0.45, (best[0] - me[0]) * 0.4)); }
          // eye contact: in dialogue everyone looks at the speaker (the speaker at the nearest listener); in narration a subject looks at whoever is beside them
          let gazeAuto: [number, number] | undefined, turnFace: number | undefined;
          if (!isExtra && !a.gaze) {
            const me = actorPos(a, T), spk = L && L.speaker !== "NARRATOR" ? sc.actors.find((o) => !o.hide && !bh.has(o.id) && CAST[o.cast]?.speaker === L.speaker) : undefined;
            let tgt = spk && spk !== a ? spk : undefined, bd = 1e9;
            if (!tgt) for (const o of sc.actors) { if (o === a || o.hide || bh.has(o.id) || culled.has(o.id)) continue; const q = actorPos(o, T), d = Math.hypot(q[0] - me[0], q[2] - me[2]); if (d < bd && d < (L && L.speaker !== "NARRATOR" ? 6 : 3)) { bd = d; tgt = o; } }
            if (tgt) { const p0 = project(cam, headPos(a, T)), p1 = project(cam, headPos(tgt, T)), dx = p1.x - p0.x, dy = p1.y - p0.y, Ld = Math.hypot(dx, dy) || 1; gazeAuto = [0.1 * dx / Ld, Math.max(-0.05, Math.min(0.06, 0.06 * dy / Ld))];
              if (L && L.speaker !== "NARRATOR" && (speaking || tgt === spk)) turnFace = Math.sign(dx) * 0.42; }
          }
          const lineW = L ? ss((T - L.s) / 0.25) * ss((L.e - T) / 0.25) : 0;
          const sadLine = !!L && !MOOD_OK.has(b0.line) && SAD_RE.test(L.text) && !/\blaugh/i.test(L.text);
          return <ActorView key={a.id} lineW={lineW} sadLine={sadLine} lineAge={L ? T - L.s : 9} clearShot={!isExtra && (((b.frame.kind === "close" || b.frame.kind === "ots") && b.frame.a === a.id) || (b.frame.kind === "two" && (b.frame.a === a.id || b.frame.b === a.id)))} obs={sceneObs} gazeAuto={gazeAuto} turnFace={turnFace} light={faceLight} rig={rig} a={a} cam={cam} t={t} T={T} expr={expr[a.id]} talking={talking} focusZ={close ? focusZ : null} seed={a.id.length * 3 + a.id.charCodeAt(0) + (a.id.charCodeAt(a.id.length - 1) % 7)} narr={narr} listening={listening} turnAuto={turnAuto} isExtra={isExtra} />;
        })}
        {b.overlay && (rig ? <g filter="url(#eTintO)">{b.overlay(t + tOff, cam, { ...ctx, dur: full ?? dur + tOff })}</g> : b.overlay(t + tOff, cam, { ...ctx, dur: full ?? dur + tOff }))}
        {/* with a rig the stage gradient + (stronger) vignette sit UNDER the words and labels, so text keeps full brightness */}
        {rig && <><rect x={0} y={0} width={1280} height={720} fill="url(#eStage)" /><rect x={0} y={0} width={1280} height={720} fill="url(#eVig)" /></>}
        {b.word && (() => { const w = b.word!; const size = w.size ?? 72;
          // placed once per shot (opening camera) so the word never jumps between spots
          const bx0 = boxAt(cam0, t0), anA = w.anchor ? sc.actors.find((x) => x.id === w.anchor) : undefined, anB = anA ? bx0(anA) : null;
          const anchor = anB ? { x: anB.x, y: anB.hy, r: anB.r } : null;
          const faces = order.filter(({ a }) => !a.hide).map(({ a }) => bx0(a)).filter((f) => f.z > 0.2 && f.r > 6);
          const hw = Math.min(620, w.text.length * size * 0.36 + 14), top = size * 0.85, bot = size * (w.small ? 0.65 : 0.25);
          const hits = (x: number, y: number) => y - top < 52 || y + bot > 668 || faces.some((f) => Math.abs(f.x - x) < hw + f.r * 1.15 && y + bot > f.hy - f.r * 1.8 && y - top < f.hy + f.r * 1.25);
          const x0 = Math.max(hw + 20, Math.min(1260 - hw, anchor ? anchor.x : w.x ?? 640));
          const cands: [number, number][] = [[x0, anchor ? anchor.y - anchor.r * 2.2 : w.y ?? 200]];
          const hiFace = faces.length ? Math.min(...faces.map((f) => f.hy - f.r * 1.5)) : 400;
          cands.push([x0, hiFace - bot - 8], [x0, 130], [640, 130], [hw + 30, 130], [1250 - hw, 130], [hw + 30, 330], [1250 - hw, 330], [x0, 640], [640, 640]);
          const [x, y] = cands.find(([cx, cy]) => !hits(cx, cy)) ?? [x0, 130];
          const spoken = wordTime(tl, b.line, w.text, t0 - 0.3); const at = spoken !== null && spoken - t0 < dur - 0.3 ? Math.max(0.03, spoken - t0 - 0.06) : w.at ?? 0.15;
          return <GlowWord x={x} y={y} text={w.text} small={w.small} size={size} t={t} at={at} until={w.until} />; })()}
        {b.label && <text x={1225} y={100} textAnchor="end" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={38} fill="#FFFEFC" opacity={ss(t / 0.3)} filter="url(#eGlow)">{b.label}</text>}
        {!rig && <><rect x={0} y={0} width={1280} height={720} fill="url(#eStage)" /><rect x={0} y={0} width={1280} height={720} fill="url(#eVig)" /></>}
        <Grain seed={(frame % 6) + 1} amount={0.045} />
      </svg>
      <LookOverlay rig={rig} leakAt={vig.leak} />
    </AbsoluteFill>
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}><rect x={0} y={0} width={1280} height={45} fill="#000" /><rect x={0} y={675} width={1280} height={45} fill="#000" /></svg>
    </AbsoluteFill>
  );
};

/** narration verb -> body action for the shot's subject (spec section B.2) */
const VERBS: [RegExp, string][] = [
  [/\blaugh/i, "laugh"], [/\b(cry|cries|weep|tears|sorry)\b/i, "cry"], [/\b(furious|angry|rage|mad)\b/i, "stomp"], [/\bpray/i, "pray"], [/\b(writes?|letter)\b/i, "write"],
  [/\breads?\b/i, "read"], [/\bwhisper/i, "whisper"], [/\b(gift|gives?)\b/i, "give"], [/\b(ale|beer|drink|wine)\b/i, "drink"], [/\btoast/i, "toast"], [/\bdanc/i, "dance"],
  [/\b(bow|bows)\b/i, "bow"], [/\bcurts/i, "curtsy"], [/\bkneel/i, "kneel"], [/\b(think|wonder|decide)/i, "think"], [/\b(nobody asks|no choice|nobody says)/i, "arms_crossed"],
  [/\b(terrified|afraid|scared|nervous)\b/i, "sweat"], [/\b(love|chosen|beautiful|charming)\b/i, "sparkle"], [/\b(no idea|don't understand|doesn't)\b/i, "shrug"],
  [/\b(dead|dies|killed|executed)\b/i, "slump"], [/\b(points?|across the room)\b/i, "point"], [/\b(king|queen|god)\b/i, "point_up"], [/\b(smile|happy|grin)/i, "giggle"],
  [/\b(shock|scandal|pregnant)\b/i, "cheeks"], [/\b(wave)/i, "wave"], [/\b(clap|cheer)/i, "clap"], [/\b(refuse|sends .* back|won't)\b/i, "shake"], [/\b(baby|born|son|daughter)\b/i, "cradle"],
];
const deriveScene = (sc: Scene, tl: Timeline, startOf: (b: Beat) => number): Scene => {
  const acts: Record<string, Act[]> = {}, walks: Record<string, { s: number; dur: number; to: V3 }[]> = {};
  const mood: Record<string, string> = {}; sc.actors.forEach((a) => (mood[a.id] = a.expr ?? "neutral"));   // each actor's current expression
  sc.beats.forEach((b) => {
    Object.assign(mood, b.expr ?? {});
    const s0 = Math.max(0, startOf(b) + 0.12);
    const explicit = b.act ?? {};
    const twin: Record<string, number> = {};   // same action at the same moment by several people -> stagger + vary (no puppet sync)
    for (const [id, spec] of Object.entries(explicit)) {
      for (const one of Array.isArray(spec) ? spec : [spec]) {
        let o = typeof one === "string" ? { do: one } : { ...one };
        const key = o.do + "@" + (o.at ?? 0).toFixed(1);
        if (o.do !== "walk") { const n = twin[key] ?? 0; twin[key] = n + 1;
          if (n > 0) { o = { ...o, at: (o.at ?? 0) + 0.18 + 0.17 * n + 0.05 * (id.length % 3) };
            if (o.do === "laugh" && n % 2) o.do = "giggle"; else if (o.do === "giggle" && n % 2) o.do = "laugh"; else if (o.do === "clasp" && n % 2) o.do = "pray"; else if (o.do === "think" && n % 2) o.do = "arms_crossed"; } }
        if (o.do === "walk" && o.to) (walks[id] ??= []).push({ s: s0 + (o.at ?? 0), dur: o.walk ?? 1.6, to: o.to });
        else (acts[id] ??= []).push({ s: s0 + (o.at ?? 0), do: o.do, dur: o.dur, prop: o.prop });
      }
    }
    // keyword action for the shot's subject when the beat has none for them
    const f = b.frame, subj = f.kind === "close" || f.kind === "ots" || f.kind === "two" ? f.a : sc.actors.find((x) => !x.hide)?.id;
    if (subj && !explicit[subj]) {
      const L = tl.lines[Math.min(b.line, tl.lines.length - 1)];
      const hit = VERBS.find(([re]) => re.test(L.text));
      if (hit) { const m = L.text.match(hit[0]); const wt = m ? wordTime(tl, b.line, m[0], s0 - 0.2) : null; const w = L.text.search(hit[0]), frac = Math.max(0, w) / Math.max(1, L.text.length); (acts[subj] ??= []).push({ s: wt !== null ? wt - 0.25 : L.s + frac * (L.e - L.s) - 0.2, do: hit[1] }); }
    }
    // ---- the choreographer: everyone else in the shot REACTS to what the lead does (staggered, never all at once, not every time)
    if (subj && sc.set !== "black") {
      const lead = (acts[subj] ?? []).filter((x) => x.s >= s0 - 0.05 && x.s < s0 + 3.5)[0];
      const gown = (id: string) => CAST[sc.actors.find((x) => x.id === id)?.cast ?? ""]?.fig?.outfit === "gown";
      const react = (d: string, id: string): string | null => {
        switch (d) {
          // laughing along only when that person is in a light mood (never while being hurt / scolded)
          case "laugh": case "giggle": case "sparkle": return ["happy", "love", "laugh", "grin", "smug", "neutral"].includes(mood[id] ?? "neutral") ? "giggle" : null;
          case "heart": return null;
          case "stomp": case "shake": return gown(id) ? "cheeks" : "sweat";
          case "cry": case "slump": return "clasp";
          case "cheeks": case "whisper": return "cheeks";
          case "present": case "give": case "point": return "nod";
          case "bow": case "curtsy": case "kneel": return gown(id) ? "curtsy" : "bow";
          case "wave": return "wave";
          case "cheer": case "clap": return "clap";
          case "toast": return "toast";
          case "think": case "shrug": return "think";
          default: return null;
        }
      };
      if (lead) {
        let n = 0;
        sc.actors.forEach((x, k) => {
          if (x.id === subj || x.hide || (b.hide ?? []).includes(x.id) || explicit[x.id] || n >= 3) return;
          const r = react(lead.do, x.id), roll = (x.id.length * 5 + k * 7 + b.line * 3) % 10;
          if (!r || roll >= 7) return;                                                      // ~70 % of the others react
          if ((acts[x.id] ?? []).some((q) => Math.abs(q.s - lead.s) < 1.2)) return;
          (acts[x.id] ??= []).push({ s: lead.s + 0.3 + 0.18 * n + 0.05 * roll, do: r }); n++;
        });
      }
    }
  });
  // props are solid: nobody stands inside one, and walks go around them (along the camera-side edge)
  const obs = obstaclesFor(sc.set, (sc.setProps ?? {}) as Record<string, unknown>);
  const throneOn = (sc.set === "hall_en" || sc.set === "hall_fr") && (sc.setProps as Record<string, unknown> | undefined)?.throne !== false;
  const place = (v: V3): V3 => {
    if (throneOn && Math.abs(v[0]) < 0.8 && v[2] < 2.0) return [v[0] < 0 ? -1.3 : 1.3, Math.max(v[1], 0.3), Math.max(1.1, v[2])];   // beside the throne, never pasted on it
    if (v[1] > 0.2 || v[2] < 0.05) return v; const [x, z] = pushOut(v[0], v[2], obs); return [x, v[1], z]; };
  const route = (a: Actor) => {
    const list = (walks[a.id] ?? []).sort((x, y) => x.s - y.s), out: { s: number; dur: number; to: V3 }[] = [];
    let cur: V3 = place(a.at);
    for (const w of list) {
      const to = place(w.to);
      const hit = to[1] < 0.2 && cur[1] < 0.2 ? blocking([cur[0], cur[2]], [to[0], to[2]], obs) : null;
      if (!hit) { out.push({ ...w, to }); cur = to; continue; }
      const pts: V3[] = [...detour([cur[0], cur[2]], [to[0], to[2]], hit).map(([x, z]) => [x, 0, z] as V3), to];
      const lens = pts.map((q, i) => Math.hypot(q[0] - (i ? pts[i - 1][0] : cur[0]), q[2] - (i ? pts[i - 1][2] : cur[2])));
      const tot = lens.reduce((x, y) => x + y, 0) || 1; let t = w.s;
      pts.forEach((q, i) => { const d = (w.dur * lens[i]) / tot; out.push({ s: t, dur: Math.max(0.05, d), to: q }); t += d; });
      cur = to;
    }
    return out;
  };
  return { ...sc, actors: sc.actors.map((a) => ({ ...a, at: a.walk ? a.at : place(a.at), __acts: (acts[a.id] ?? []).sort((x, y) => x.s - y.s), __walks: a.walk ? [] : route(a) })) };
};
/** Plays a list of scenes against the timeline. Each beat runs from its line start to the next beat's start. */
export const SceneReel: React.FC<{ scenes: Scene[]; timeline: string; fromLine?: number; toLine?: number; minShot?: number; noSplit?: boolean }> = ({ scenes, timeline, fromLine = 0, toLine = 1e9, minShot = 2.0, noSplit = false }) => {
  const tl = useTimeline(timeline);
  const { fps } = useVideoConfig();
  if (!tl) return null;
  const startOf = (b: Beat) => { const L = tl.lines[Math.min(b.line, tl.lines.length - 1)]; const wt = b.atWord ? wordTime(tl, b.line, b.atWord) : null; return wt !== null ? wt - 0.1 : L.s + (b.at ?? 0) * (L.e - L.s) - 0.12; };
  const flat: { sc: Scene; bi: number; s: number; alt?: boolean }[] = [];
  const derived = scenes.map((sc) => deriveScene(sc, tl, startOf));
  derived.forEach((sc) => sc.beats.forEach((b, bi) => flat.push({ sc, bi, s: Math.max(0, startOf(b)) })));
  flat.sort((a, b) => a.s - b.s);
  flat[0].s = 0;
  const from = fromLine > 0 ? Math.max(0, tl.lines[fromLine].s - 0.12) : 0, to = toLine < tl.lines.length ? tl.lines[toLine].s - 0.12 : tl.duration;
  const items00 = flat.map((f, k) => ({ ...f, e: k + 1 < flat.length ? flat[k + 1].s : tl.duration, off: 0 as number | undefined, part: 0, full: undefined as number | undefined }));
  const MIN_SHOT = minShot, items0: typeof items00 = [];
  for (const f of items00) { if (items0.length && f.e - f.s < MIN_SHOT) { items0[items0.length - 1].e = f.e; continue; } items0.push(f); }
  // split beats longer than 4.2 s into two framings (Miko cuts every ~2.5 s)
  const items: typeof items0 = [];
  for (const f of items0) {
    const d = f.e - f.s;
    const fb = f.sc.beats[f.bi].frame, camMove = fb.kind === "cam" && !!fb.cam1;
    if (!noSplit && d > 7.5 && f.sc.set !== "black" && !camMove) {
      // long holds get a second / third angle (most cuts now come from real new shots, so this stays rare)
      const n = 2, w0 = d / n + 0.25 * (n - 1) / n * 1, cuts = [f.s, f.s + w0];
      for (let i = 2; i <= n; i++) cuts.push(f.s + w0 + ((d - w0) * (i - 1)) / (n - 1));
      for (let i = 0; i < n; i++) items.push({ ...f, s: cuts[i], e: cuts[i + 1], alt: i > 0, part: i, off: cuts[i] - f.s, full: d });
    } else items.push(f);
  }
  // ---- the motion-camera crew: decide each shot's move from its neighbours (Miko: ~25-30 % fast arrivals / orbits / cranes,
  // an arrival move on the first shot of every new place, whip-pans between places, the camera trucks with whoever walks)
  const EXT = new Set(["garden", "park", "hever", "rochford", "calais", "tower", "harbor", "street", "manor", "tiltyard", "cemetery", "town", "marrow"]);
  const cuts: Cut[] = items.map(() => ({}));
  items.forEach((f, k) => {
    const b = f.sc.beats[f.bi], fr = b.frame, prev = k > 0 ? items[k - 1] : null, c = cuts[k];
    if (f.sc.set === "black" || (fr.kind === "cam" && fr.cam1) || f.part > 0) return;
    const h = (Math.round(f.s * 10) * 7 + f.sc.id.length * 3) % 20;
    const free = b.move === undefined || b.move === "push" || b.move === "pull" || b.move === "arc";     // a planned pan / static / punch is kept
    const newPlace = !prev || prev.sc.set !== f.sc.set;
    // someone in the shot starts walking near the cut: track them (wide / two shots only)
    const walker = fr.kind !== "close" && fr.kind !== "ots" ? f.sc.actors.find((a) => !a.hide && !(b.hide ?? []).includes(a.id) && (a.__walks ?? []).some((w) => w.s < f.s + 0.6 && w.s + w.dur > f.s + 0.3 && w.dur > 0.8)) : undefined;
    if (walker && free) { c.mv = "track"; c.trackId = walker.id; }
    else if (newPlace && free && (fr.kind === "wide" || fr.kind === "cam")) c.mv = EXT.has(f.sc.set) ? (h % 3 ? "crane" : "arrive") : (h % 2 ? "arrive" : "orbit");
    else if (free && (fr.kind === "wide" || fr.kind === "two") && h < 5) c.mv = "orbit";
    else if (free && fr.kind === "close" && h < 2) c.mv = "arrive";
    // whip-pan into a new place (about half the place changes, never from / into a black insert)
    if (newPlace && prev && prev.sc.set !== "black" && h % 2 === 0) { const d = h % 4 ? 1 : -1; c.whipIn = d; cuts[k - 1].whipOut = d; }
  });
  const shown = items.map((f, k) => ({ ...f, cut: cuts[k] })).filter((f) => f.e > from && f.s < to);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shown.map((f) => {
        const s = Math.max(f.s, from), e = Math.min(f.e, to);
        // frame boundaries from absolute times: shot N ends on exactly the frame shot N+1 starts (no 1-frame black gaps)
        const f0 = Math.round((s - from) * fps), f1 = Math.round((e - from) * fps);
        if (f1 <= f0) return null;
        return (
          <Sequence key={f.sc.id + f.bi + "p" + f.part} from={f0} durationInFrames={f1 - f0}>
            <BeatView sc={f.sc} bi={f.bi} tl={tl} t0={s} dur={e - s} alt={f.alt} part={f.part} full={f.full} tOff={f.alt ? f.off ?? 0 : 0} cut={f.cut} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
export { I as INK };
