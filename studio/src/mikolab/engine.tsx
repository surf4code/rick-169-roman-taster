import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { MK, Grain, RimDefs } from "./kit";
import { Beard, HeadProps } from "./chars";
import { Baby } from "./roman";
import { SetCam } from "./sets";
import { TudorManorSet, TudorRoomSet, Sleeper } from "./tudor";
import { CourtHallSet, ChapelSet, CastleExtSet } from "./tudor2";
import { TudorFigure, TudorFigureProps } from "./tudorchars";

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
type CastDef = { h: number; speaker?: string; fig: Omit<TudorFigureProps, "cx" | "cy" | "r" | "head"> & { head: Omit<HeadProps, "cx" | "cy" | "r"> }; baby?: boolean };
const beard = (c: string, seed: number) => <Beard color={c} seed={seed} />;
export const CAST: Record<string, CastDef> = {
  MARY_CHILD: { h: 1.12, speaker: "MARY", fig: { outfit: "gown", build: 0.85, color: ["#6E8FB8", "#5C7AA6"], accent: "#E8DCCC", under: "#C8D6EA", hair: "girl", hairColor: "#8A4A2A", head: { eyes: "open", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  ANNE_CHILD: { h: 1.05, speaker: "ANNE", fig: { outfit: "gown", build: 0.82, color: ["#7A3A4A", "#6A2E3E"], accent: "#E8DCCC", under: "#E8C8D0", hair: "girl", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  GEORGE_CHILD: { h: 0.95, speaker: "GEORGE", fig: { outfit: "doublet", build: 0.85, color: ["#8A2A2A", "#6E2020"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "short", hairColor: "#3a2418", head: { eyes: "open", brows: "raised", mouth: "grin", curl: false, shape: "round", light: SKIN } } },
  MARY_TEEN: { h: 1.52, speaker: "MARY", fig: { outfit: "gown", build: 0.88, color: ["#D87088", "#C05A74"], accent: "#E8C878", under: "#F6DCD4", hair: "parted", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "smile", blush: true, curl: false, shape: "egg", light: LADY } } },
  ANNE_TEEN: { h: 1.48, speaker: "ANNE", fig: { outfit: "gown", build: 0.84, color: ["#1E3A34", "#16302A"], accent: "#D8AC3C", under: "#E8DCCC", hair: "parted", hairColor: "#1A1218", backHair: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  MARY: { h: 1.6, speaker: "MARY", fig: { outfit: "gown", build: 0.92, color: ["#C8506A", "#A83E58"], accent: "#E8C878", under: "#F2D8C8", hair: "frenchhood", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "smile", blush: true, curl: false, shape: "egg", light: LADY } } },
  MARY_WIDOW: { h: 1.6, speaker: "MARY", fig: { outfit: "gown", build: 0.92, color: ["#5A4A62", "#4A3C52"], accent: "#C8B8A0", under: "#E8DCCC", hair: "frenchhood", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  ANNE: { h: 1.58, speaker: "ANNE", fig: { outfit: "gown", build: 0.86, color: ["#1E3A34", "#16302A"], accent: "#D8AC3C", under: "#E8DCCC", hair: "frenchhood", hairColor: "#1A1218", backHair: "#1A1218", pendant: "B", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  ANNE_QUEEN: { h: 1.58, speaker: "ANNE", fig: { outfit: "gown", build: 0.86, color: ["#6A1A3A", "#561430"], accent: "#D8AC3C", under: "#F2E6D0", hair: "crown", hairColor: "#1A1218", backHair: "#1A1218", pendant: "B", head: { eyes: "half", brows: "flat", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  THOMAS: { h: 1.75, speaker: "THOMAS", fig: { outfit: "doublet", build: 1.32, color: ["#2E3A30", "#243028"], accent: "#C9A24A", legs: "#2a2a34", hair: "flatcap", hairColor: "#15121C", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", under: beard("#6a4a3a", 7), light: SKIN } } },
  ELIZABETH: { h: 1.6, speaker: "ELIZABETH", fig: { outfit: "gown", build: 1.05, color: ["#2A3A5A", "#22304A"], accent: "#C9A24A", under: "#C8C0D8", hair: "gable", hairColor: "#3a2a20", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  GEORGE: { h: 1.72, speaker: "GEORGE", fig: { outfit: "doublet", build: 0.95, color: ["#8A2A2A", "#6E2020"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "feathercap", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "box", light: SKIN } } },
  MIDWIFE: { h: 1.55, speaker: "MIDWIFE", fig: { outfit: "gown", build: 1.25, color: ["#8A6A54", "#7A5A46"], accent: "#E8DCCC", under: "#B89A7A", hair: "coif", head: { eyes: "half", brows: "raised", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  LOUIS: { h: 1.68, speaker: "LOUIS", fig: { outfit: "doublet", build: 1.1, color: ["#2A4A8A", "#1E3A72"], accent: "#E8C860", legs: "#E8DCCC", royal: { gown: "#1E2A5A", fur: "#E8E0D0" }, hair: "crown", hairColor: "#D8D8D8", head: { eyes: "half", brows: "sad", mouth: "o", curl: false, shape: "box", under: beard("#D8D4CC", 2), light: SKIN } } },
  MARY_TUDOR: { h: 1.6, speaker: "MARY_TUDOR", fig: { outfit: "gown", build: 0.9, color: ["#E8D8B0", "#D0BE90"], accent: "#D8AC3C", under: "#FFF4E0", hair: "frenchhood", hairColor: "#E0B060", backHair: "#E0B060", head: { eyes: "lash", brows: "flat", mouth: "smile", blush: true, curl: false, shape: "egg", light: LADY } } },
  BRANDON: { h: 1.82, speaker: "BRANDON", fig: { outfit: "doublet", build: 1.15, color: ["#4A2A5A", "#3A2048"], accent: "#D8AC3C", legs: "#2a2a34", hair: "flatcap", hairColor: "#3a2418", head: { eyes: "happy", brows: "flat", mouth: "grin", curl: false, shape: "box", under: beard("#5a3a2a", 9), light: SKIN } } },
  FRANCIS: { h: 1.85, speaker: "FRANCIS", fig: { outfit: "doublet", build: 1.0, color: ["#2A4A8A", "#1E3A72"], accent: "#E8C860", legs: "#E8DCCC", hair: "feathercap", hairColor: "#1A1218", head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", under: beard("#2a1e1a", 11), light: SKIN } } },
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
  dead: { eyes: "closed", brows: "flat", mouth: "flat" }, sleep: { eyes: "closed", mouth: "flat" },
};

// ------------------------------------------------------------------ data (timeline + mouth envelope)
export type TLine = { i: number; speaker: string; text: string; s: number; e: number };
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
export type SetId = "manor" | "room" | "hall_fr" | "hall_en" | "chapel" | "abbey" | "hever" | "calais" | "tower" | "rochford" | "black";
export type Actor = { id: string; cast: string; at: V3; turn?: number; expr?: string; hold?: "baby" | "babycry"; walk?: [V3, V3, number, number]; hide?: boolean; lying?: boolean };
export type Frame = { kind: "wide" } | { kind: "two"; a: string; b: string } | { kind: "close"; a: string; side?: number } | { kind: "ots"; a: string; over: string } | { kind: "cam"; cam: SetCam; cam1?: SetCam };
export type Beat = {
  line: number; at?: number;              // start at line `line` (+ `at` fraction of that line's duration)
  frame: Frame; move?: "push" | "static" | "pull" | "punch";
  expr?: Record<string, string>;           // actor id -> expression from this beat on
  word?: { text: string; small?: string; x?: number; y?: number; size?: number; at?: number; anchor?: string; until?: number };
  label?: string;                          // age / time label bottom-left
  overlay?: (t: number, cam: SetCam, ctx: OverlayCtx) => React.ReactNode;
  blur?: number;
};
export type OverlayCtx = { head: (id: string) => { x: number; y: number; r: number } | null; dur: number; T: number };
export type Scene = {
  id: string; set: SetId; setProps?: Record<string, unknown>; wide: SetCam; actors: Actor[]; beats: Beat[];
  sleepers?: Sleeper[]; door?: (T: number) => number;
  /** background people: n figures scattered in area [x0,x1,z0,z1] (y = floor or `y`), turned toward `face` */
  extras?: { n: number; area: [number, number, number, number]; kind: "court" | "town" | "guards"; face?: [number, number]; seed?: number; expr?: string[]; y?: number }[];
};
// ---- crowd palette: every extra is a real Tudor figure (varied clothes, hats, hoods, builds)
const PAL_COURT: [string, string][] = [["#3A5A4A", "#2E4A3C"], ["#7A2A3A", "#622030"], ["#2A4A7A", "#223C66"], ["#6A4A7A", "#563C64"], ["#8A6A2A", "#725622"], ["#4A4A5A", "#3C3C4A"], ["#A04A3A", "#863C2E"], ["#2E5E6A", "#244E58"]];
const PAL_TOWN: [string, string][] = [["#7A6A4A", "#62553a"], ["#5A6A4A", "#4A583C"], ["#8A5A3A", "#724A2E"], ["#5A5A6A", "#4A4A58"], ["#9A8A6A", "#807256"], ["#6A4A3A", "#563C2E"], ["#4A5A6A", "#3C4A58"]];
const HAIR_M = ["flatcap", "feathercap", "soldiercap", "short", "flatcap"] as const, HAIR_F = ["frenchhood", "gable", "coif", "coif", "parted"] as const;
const HAIRC = ["#2a1a14", "#5a3a2a", "#8a5a2a", "#1a1218", "#c8a060", "#6a4a3a"];
const extraCast = (kind: "court" | "town" | "guards", k: number, seed: number): CastDef => {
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
      const x = lerp(ex.area[0], ex.area[1], r(1)), z = lerp(ex.area[2], ex.area[3], r(2));
      const id = `x${g}_${k}`, castId = `__${sc.id}_${id}`;
      if (!CAST[castId]) CAST[castId] = extraCast(ex.kind, k, seed);
      const face = ex.face ?? [0, 0];
      const turn = Math.max(-0.65, Math.min(0.65, (face[0] - x) / 3.2));
      out.push({ id, cast: castId, at: [x, ex.y ?? 0, z], turn, expr: ex.expr ? ex.expr[Math.floor(r(3) * ex.expr.length)] : undefined });
    }
  });
  return out;
};

// ------------------------------------------------------------------ framing from actor positions
const headPos = (a: Actor, T: number): V3 => { const p = actorPos(a, T); const h = CAST[a.cast].h; return [p[0], p[1] + h * 0.837, p[2]]; };
const actorPos = (a: Actor, T: number): V3 => a.walk ? lerp3(a.walk[0], a.walk[1], ss((T - a.walk[2]) / Math.max(0.01, a.walk[3] - a.walk[2]))) : a.at;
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
  const a = headPos(A(f.a), T), o = headPos(A(f.over), T), dir = norm(sub(a, o));
  return { pos: add(o, [-dir[0] * 1.1 + 0.35 * Math.sign(o[0] - a[0] || 1), 0.05, -dir[2] * 1.1 + 0.9]), look: lerp3(a, [a[0], a[1] - 0.25, a[2]], 0.5), fov: 34 };
};

// ------------------------------------------------------------------ rendering one scene beat
const SetView: React.FC<{ sc: Scene; cam: SetCam; t: number; T: number }> = ({ sc, cam, t, T }) => {
  const fire = 1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23);
  const p = (sc.setProps ?? {}) as Record<string, never>;
  switch (sc.set) {
    case "manor": return <TudorManorSet cam={cam} />;
    case "room": return <TudorRoomSet cam={cam} fire={fire} door={sc.door ? sc.door(T) : 0} sleepers={sc.sleepers} {...p} />;
    case "hall_fr": return <CourtHallSet cam={cam} theme="french" {...p} />;
    case "hall_en": return <CourtHallSet cam={cam} theme="english" {...p} />;
    case "chapel": return <ChapelSet cam={cam} />;
    case "abbey": return <ChapelSet cam={cam} abbey />;
    case "hever": case "calais": case "tower": case "rochford": return <CastleExtSet cam={cam} kind={sc.set} {...p} />;
    default: return null;
  }
};
const ActorView: React.FC<{ a: Actor; cam: SetCam; t: number; T: number; expr: string; talking: number; focusZ: number | null; seed: number }> = ({ a, cam, t, T, expr, talking, focusZ, seed }) => {
  const c = CAST[a.cast]; if (!c || a.hide) return null;
  const P = actorPos(a, T), pr = project(cam, P);
  if (pr.z < 0.3) return null;
  const k = (c.h * pr.ppu) / 6.15 / 42;
  const walking = a.walk && T > a.walk[2] && T < a.walk[3];
  const e = EXPR[expr] ?? {};
  const baseMouth = (e.mouth ?? c.fig.head.mouth) as HeadProps["mouth"];
  const mouth: HeadProps["mouth"] = talking > 0.12 ? (talking > 0.45 ? "o" : "smile") : baseMouth;
  const head = { ...c.fig.head, ...e, mouth, mouthScale: talking > 0.12 ? 0.75 + talking * 0.6 : 1, lid: e.eyes === "closed" || e.eyes === "squeeze" ? 0 : lidAt(t, seed), gaze: gazeAt(t, seed) } as Omit<HeadProps, "cx" | "cy" | "r">;
  const bob = walking ? Math.abs(Math.sin(t * 9)) * -3 : Math.sin(t * 1.6 + seed) * 0.8;
  const blurPx = focusZ === null ? 0 : Math.min(7, Math.abs(pr.z - focusZ) * 2.2);
  return (
    <g transform={`translate(${pr.x} ${pr.y}) scale(${k}) translate(-640 ${-556 + bob})`} style={blurPx > 0.4 ? { filter: `blur(${blurPx / k}px)` } : undefined}>
      <g filter="url(#eRim)">
        {c.baby ? <Baby x={640} y={500} r={40} eyes="closed" cry={expr === "cry" ? 1 : 0} t={t} />
          : <TudorFigure cx={640} cy={340} r={42} turn={a.turn ?? 0} {...c.fig} head={head} stride={walking ? Math.sin(t * 9) : 0}
              holding={a.hold ? <Baby x={640} y={452} r={20} eyes="closed" cry={a.hold === "babycry" ? 1 : 0} t={t} /> : undefined}
              armL={a.hold ? [[606, 397], [597, 432], [622, 452]] : undefined} armR={a.hold ? [[674, 397], [683, 432], [658, 452]] : undefined} />}
      </g>
    </g>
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

const BeatView: React.FC<{ sc: Scene; bi: number; tl: Timeline; t0: number; dur: number }> = ({ sc, bi, tl, t0, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps, T = t0 + t, b = sc.beats[bi], u = Math.min(1, t / dur);
  // expressions accumulate over the scene's beats
  const expr: Record<string, string> = {};
  sc.actors.forEach((a) => (expr[a.id] = a.expr ?? "neutral"));
  for (let k = 0; k <= bi; k++) Object.assign(expr, sc.beats[k].expr ?? {});
  const cam0 = b.frame.kind === "cam" ? b.frame.cam : frameCam(sc, b.frame, T - t);
  const cam1 = b.frame.kind === "cam" ? (b.frame.cam1 ?? b.frame.cam) : cam0;
  const move = b.move ?? (b.frame.kind === "wide" ? "push" : bi % 3 === 1 ? "static" : "push");
  let cam: SetCam;
  if (b.frame.kind === "cam" && b.frame.cam1) cam = { pos: lerp3(cam0.pos, cam1.pos, easeOut(u * 1.4)), look: lerp3(cam0.look, cam1.look, easeOut(u * 1.4)), fov: lerp(cam0.fov ?? 36, cam1.fov ?? 36, easeOut(u * 1.4)) };
  else {
    const dir = norm(sub(cam0.look, cam0.pos)), dist = Math.hypot(...sub(cam0.look, cam0.pos));
    const amt = move === "static" ? 0 : move === "pull" ? -0.03 * dist * dur : 0.022 * dist * Math.min(dur, 6);
    const e = move === "punch" ? 0 : easeOut(u * 1.5);
    cam = { ...cam0, pos: add(cam0.pos, [dir[0] * amt * e, dir[1] * amt * e, dir[2] * amt * e]) };
  }
  const punch = move === "punch" ? 1 + 0.07 * easeOut(t / 0.3) : 1;
  const L = lineAt(tl, T);
  const env = envAt(tl, T);
  const focusId = b.frame.kind === "close" || b.frame.kind === "ots" ? b.frame.a : b.frame.kind === "two" ? b.frame.a : null;
  const focusA = focusId ? sc.actors.find((a) => a.id === focusId) : null;
  const focusZ = focusA ? project(cam, actorPos(focusA, T)).z : null;
  const close = b.frame.kind === "close" || b.frame.kind === "ots";
  const ctx: OverlayCtx = {
    dur, T,
    head: (id) => { const a = sc.actors.find((x) => x.id === id); if (!a) return null; const p = project(cam, headPos(a, T)); return { x: p.x, y: p.y, r: p.ppu * CAST[a.cast].h * 0.163 }; },
  };
  const crowd = React.useMemo(() => crowdOf(sc), [sc]);
  const order = [...sc.actors, ...crowd].map((a) => ({ a, z: project(cam, actorPos(a, T)).z })).sort((p, q) => q.z - p.z);
  return (
    <AbsoluteFill style={{ background: "#000", transform: `scale(${punch})` }}>
      {sc.set !== "black" && (
        <div style={{ position: "absolute", inset: 0, filter: `blur(${(b.blur ?? (close ? 6 : 1.2)) * (W / 1280)}px) saturate(0.94)` }}>
          <ThreeCanvas width={W} height={H} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 260 }}>
            <SetView sc={sc} cam={cam} t={t} T={T} />
          </ThreeCanvas>
        </div>
      )}
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <RimDefs id="eRim" dx={4} dy={-2} color="#FFC878" strength={0.9} halo={5} edge={2.2} />
          <filter id="eGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <radialGradient id="eVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.58" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0a0408" stopOpacity="0.5" /></radialGradient>
        </defs>
        {order.map(({ a }) => {
          const talking = L && CAST[a.cast]?.speaker === L.speaker ? env : 0;
          return <ActorView key={a.id} a={a} cam={cam} t={t} T={T} expr={expr[a.id]} talking={talking} focusZ={close ? focusZ : null} seed={a.id.length * 3 + a.id.charCodeAt(0)} />;
        })}
        {b.overlay && b.overlay(t, cam, ctx)}
        {b.word && (() => { const w = b.word!; const anchor = w.anchor ? ctx.head(w.anchor) : null;
          return <GlowWord x={anchor ? anchor.x : w.x ?? 640} y={anchor ? anchor.y - anchor.r * 2.2 : w.y ?? 200} text={w.text} small={w.small} size={w.size ?? 72} t={t} at={w.at ?? 0.15} until={w.until} />; })()}
        {b.label && <text x={70} y={640} fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={30} fill="#FFFEFC" opacity={ss(t / 0.3)} filter="url(#eGlow)">{b.label}</text>}
        <rect x={0} y={0} width={1280} height={720} fill="url(#eVig)" />
        <Grain seed={(frame % 6) + 1} amount={0.045} />
        <rect x={0} y={0} width={1280} height={45} fill="#000" /><rect x={0} y={675} width={1280} height={45} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};

/** Plays a list of scenes against the timeline. Each beat runs from its line start to the next beat's start. */
export const SceneReel: React.FC<{ scenes: Scene[]; timeline: string; fromLine?: number; toLine?: number }> = ({ scenes, timeline, fromLine = 0, toLine = 1e9 }) => {
  const tl = useTimeline(timeline);
  const { fps } = useVideoConfig();
  if (!tl) return null;
  const startOf = (b: Beat) => { const L = tl.lines[Math.min(b.line, tl.lines.length - 1)]; return L.s + (b.at ?? 0) * (L.e - L.s) - 0.12; };
  const flat: { sc: Scene; bi: number; s: number }[] = [];
  scenes.forEach((sc) => sc.beats.forEach((b, bi) => flat.push({ sc, bi, s: Math.max(0, startOf(b)) })));
  flat.sort((a, b) => a.s - b.s);
  flat[0].s = 0;
  const from = fromLine > 0 ? Math.max(0, tl.lines[fromLine].s - 0.12) : 0, to = toLine < tl.lines.length ? tl.lines[toLine].s - 0.12 : tl.duration;
  const items = flat.map((f, k) => ({ ...f, e: k + 1 < flat.length ? flat[k + 1].s : tl.duration })).filter((f) => f.e > from && f.s < to);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {items.map((f) => {
        const s = Math.max(f.s, from), e = Math.min(f.e, to);
        return (
          <Sequence key={f.sc.id + f.bi} from={Math.round((s - from) * fps)} durationInFrames={Math.max(1, Math.round((e - s) * fps))}>
            <BeatView sc={f.sc} bi={f.bi} tl={tl} t0={s} dur={e - s} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
export { I as INK };
