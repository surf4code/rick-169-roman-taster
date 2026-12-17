/**
 * Acting system (from docs/motion_spec.md): poses as shoulder-relative arm joints (units of head radius r, x outward,
 * y down), body lean / pitch / squash / hop, head tilt, legs, hands and props. Actions blend in with anticipation +
 * overshoot (backOut), hold or loop, and blend out. An always-on idle layer (breathing, weight shift, head sway) runs under
 * everything; speakers use a gesture bank that re-picks every ~15 frames; listeners nod / look; extras loop small actions.
 */
import type { HandKind, PropKind } from "./tudorchars";
export type P2 = [number, number];
export type Pose = {
  aL: [P2, P2]; aR: [P2, P2]; lean: number; pitch: number; sq: number; dy: number; headTilt: number; headDx: number; headDy: number;
  shoulderDy: number; turnAdd: number; lowerSq: number; legL?: P2[]; legR?: P2[]; handL: HandKind; handR: HandKind; propL?: PropKind; propR?: PropKind;
  expr?: string; fx?: string; walkArms?: number;
};
export const REST: Pose = { aL: [[0.21, 0.75], [0.09, 1.52]], aR: [[0.21, 0.75], [0.09, 1.52]], lean: 0, pitch: 0, sq: 1, dy: 0, headTilt: 0, headDx: 0, headDy: 0, shoulderDy: 0, turnAdd: 0, lowerSq: 1, handL: "mitten", handR: "mitten" };
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const backOut = (t: number, c = 1.9) => { t = Math.min(1, Math.max(0, t)); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const L2 = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
export const blend = (a: Pose, b: Pose, k: number): Pose => {
  const n = (x: number, y: number) => x + (y - x) * k;
  const legs = (p?: P2[], q?: P2[]) => (p || q) ? [L2((p ?? [[0, 0.98], [0, 1.95]])[0], (q ?? [[0, 0.98], [0, 1.95]])[0], k), L2((p ?? [[0, 0.98], [0, 1.95]])[1], (q ?? [[0, 0.98], [0, 1.95]])[1], k)] as P2[] : undefined;
  return {
    aL: [L2(a.aL[0], b.aL[0], k), L2(a.aL[1], b.aL[1], k)], aR: [L2(a.aR[0], b.aR[0], k), L2(a.aR[1], b.aR[1], k)],
    lean: n(a.lean, b.lean), pitch: n(a.pitch, b.pitch), sq: n(a.sq, b.sq), dy: n(a.dy, b.dy), headTilt: n(a.headTilt, b.headTilt), headDx: n(a.headDx, b.headDx), headDy: n(a.headDy, b.headDy),
    shoulderDy: n(a.shoulderDy, b.shoulderDy), turnAdd: n(a.turnAdd, b.turnAdd), lowerSq: n(a.lowerSq, b.lowerSq), legL: legs(a.legL, b.legL), legR: legs(a.legR, b.legR),
    handL: k < 0.5 ? a.handL : b.handL, handR: k < 0.5 ? a.handR : b.handR, propL: k < 0.5 ? a.propL : b.propL, propR: k < 0.5 ? a.propR : b.propR,
    expr: k < 0.5 ? a.expr : b.expr ?? a.expr, fx: k < 0.5 ? a.fx : b.fx, walkArms: n(a.walkArms ?? 0, b.walkArms ?? 0),
  };
};
// ------------------------------------------------------------- the library
type Ctx = { lf: number; t: number; seed: number };   // lf = frames (30 fps) since the action started
type ActionDef = { inF: number; holdF: number; outF: number; ease: "BO" | "SS" | "EI"; ant?: number; pose: (c: Ctx) => Partial<Pose> };
const arms = (E: P2, H: P2): [P2, P2] => [E, H];
const CLASP = arms([0.11, 0.77], [-0.62, 1.05]), HIPS = arms([0.44, 0.64], [0.02, 1.3]);
const INF = 1e9;
export const ACTIONS: Record<string, ActionDef> = {
  // fixing her sleeves: one hand tugs the other cuff, then they swap (composure regained)
  sleeves: { inF: 8, holdF: 50, outF: 10, ease: "SS", pose: ({ lf }) => { const sw = Math.floor(lf / 22) % 2; const tug = 0.06 * Math.sin(lf * 0.6);
    return sw ? { aL: arms([0.25, 0.72], [-0.15, 1.05 + tug]), aR: arms([0.15, 0.78], [-0.85, 1.12]), handL: "fist", handR: "open", headTilt: -6, lean: -1, expr: "flat" }
              : { aL: arms([0.15, 0.78], [-0.85, 1.12]), aR: arms([0.25, 0.72], [-0.15, 1.05 + tug]), handL: "open", handR: "fist", headTilt: 6, lean: 1, expr: "flat" }; } },
  // a fist pressed to the chest, chin up: a vow
  fist_chest: { inF: 7, holdF: 40, outF: 10, ease: "BO", ant: 3, pose: () => ({ aR: arms([0.35, 0.62], [-0.42, 0.72]), handR: "fist", lean: -3, headTilt: -5, headDy: -0.03 }) },
  // eyes drop, head turns a little away, shoulders sink (hurt, holding it in)
  look_down: { inF: 9, holdF: 45, outF: 10, ease: "SS", pose: () => ({ headDy: 0.06, headTilt: 7, turnAdd: -0.18, shoulderDy: 0.03, lean: -1 }) },
  clasp: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: () => ({ aL: CLASP, aR: CLASP, headTilt: 3 }) },
  hips: { inF: 8, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aL: HIPS, aR: HIPS, handL: "fist", handR: "fist", headTilt: -4, sq: 1.02 }) },
  hand_hip: { inF: 8, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aR: HIPS, handR: "fist", lean: 4, headTilt: 5 }) },
  arms_crossed: { inF: 10, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aL: arms([-0.02, 0.78], [-0.78, 0.62]), aR: arms([0.08, 0.78], [-0.7, 0.8]), handL: "fist", handR: "fist", lean: -2, headTilt: 6 }) },
  think: { inF: 10, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([-0.69, 0.36], [-0.62, -0.42 + (Math.floor(lf / 20) % 2 ? 0.04 : 0)]), handR: "fist", aL: arms([0.08, 0.78], [-0.7, 0.78]), headTilt: 8 }) },
  heart: { inF: 8, holdF: 24, outF: 8, ease: "SS", pose: () => ({ aL: arms([0.39, 0.68], [-0.38, 0.55]), handL: "open", lean: -3, headTilt: -6 }) },
  present: { inF: 7, holdF: 20, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.29, 0.72], [1.05, 0.55]), handR: "palmUp", aL: CLASP, lean: 3, headTilt: 5 }) },
  point: { inF: 5, holdF: 22, outF: 8, ease: "BO", ant: 4, pose: ({ lf }) => { const jab = 0.07 * Math.pow(Math.max(0, Math.sin(lf * 0.26)), 6); return { aR: arms([0.76, 0.16], [1.5 + jab, -0.1]), handR: "point", aL: HIPS, handL: "fist", lean: 5, headTilt: -3 }; } },
  point_up: { inF: 6, holdF: 20, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.69, -0.36], [1.05, -1.05]), handR: "point", lean: 3, headTilt: -8, headDy: -0.03 }) },
  wave: { inF: 6, holdF: 36, outF: 8, ease: "BO", pose: ({ lf }) => { const a = Math.sin((lf / 12) * Math.PI * 2) * 0.32; return { aR: arms([0.78, -0.02], [0.85 + a * 0.5, -0.8 + Math.abs(a) * 0.2]), handR: "open", headTilt: 6, expr: "happy" }; } },
  shrug: { inF: 6, holdF: 12, outF: 8, ease: "BO", pose: () => ({ aL: arms([0.23, 0.74], [1.0, 0.6]), aR: arms([0.23, 0.74], [1.0, 0.6]), handL: "palmUp", handR: "palmUp", shoulderDy: -0.12, headDy: 0.06, headTilt: 10 }) },
  facepalm: { inF: 5, holdF: 24, outF: 10, ease: "EI", pose: () => ({ aR: arms([-0.53, -0.58], [-0.62, -1.35]), handR: "open", pitch: 0.2, headTilt: -12, headDy: 0.08, expr: "flat" }) },
  cheeks: { inF: 4, holdF: 20, outF: 8, ease: "EI", pose: ({ lf }) => ({ aL: arms([0.5, -0.6], [-0.1, -1.1]), aR: arms([0.5, -0.6], [-0.1, -1.1]), handL: "open", handR: "open", dy: lf < 6 ? -0.15 * Math.sin((lf / 6) * Math.PI) : 0, expr: "shock" }) },
  giggle: { inF: 6, holdF: 36, outF: 8, ease: "BO", pose: ({ lf }) => ({ aR: arms([-0.77, -0.1], [-0.55, -0.85]), handR: "open", shoulderDy: -0.03 * Math.abs(Math.sin(lf * 0.52)), headTilt: 10, lean: 2, expr: "happy" }) },
  clap: { inF: 6, holdF: 40, outF: 8, ease: "SS", pose: ({ lf }) => { const k = (Math.sin((lf / 8) * Math.PI * 2) + 1) / 2; return { aL: [L2([0.48, 0.62], [0.15, 0.77], k), L2([-0.3, 0.7], [-0.62, 0.65], k)], aR: [L2([0.48, 0.62], [0.15, 0.77], k), L2([-0.3, 0.7], [-0.62, 0.65], k)], handL: "open", handR: "open", expr: "happy" }; } },
  cheer: { inF: 3, holdF: 20, outF: 12, ease: "BO", pose: ({ lf }) => ({ aL: arms([0.53, -0.57], [0.45, -1.35]), aR: arms([0.53, -0.57], [0.45, -1.35]), handL: "fist", handR: "fist", sq: lf < 3 ? 0.92 : 1, dy: lf >= 3 && lf < 11 ? -0.25 * Math.sin(((lf - 3) / 8) * Math.PI) : 0, headTilt: Math.sin(lf * 0.4) * 6, expr: "grin" }) },
  bow: { inF: 10, holdF: 15, outF: 12, ease: "SS", pose: () => ({ aR: arms([0.04, 0.78], [0.7, 1.2]), aL: arms([0.37, 0.69], [-0.4, 0.55]), pitch: 0.7, headTilt: -15 }) },
  curtsy: { inF: 10, holdF: 12, outF: 10, ease: "SS", pose: () => ({ aL: arms([0.58, 0.52], [0.55, 1.3]), aR: arms([0.58, 0.52], [0.55, 1.3]), dy: 0.35, pitch: 0.25, lowerSq: 0.9, headTilt: 8, expr: "sleep" }) },
  kneel: { inF: 18, holdF: INF, outF: 18, ease: "SS", pose: () => ({ aL: arms([0.03, 0.78], [-0.62, 0.35]), aR: arms([0.03, 0.78], [-0.62, 0.35]), dy: 0.85, pitch: 0.15, lowerSq: 0.55, headTilt: -8, legL: [[0.45, 0.5], [0.4, 1.1]], legR: [[0.05, 0.98], [0.2, 1.05]] }) },
  sit: { inF: 15, holdF: INF, outF: 12, ease: "EI", pose: () => ({ aL: arms([0.3, 0.7], [-0.15, 1.45]), aR: arms([0.3, 0.7], [-0.15, 1.45]), dy: 0.95, lean: -2, headTilt: 4, lowerSq: 0.5, legL: [[0.12, 0.25], [0.12, 1.0]], legR: [[0.12, 0.25], [0.12, 1.0]] }) },
  nod: { inF: 3, holdF: 16, outF: 4, ease: "SS", pose: ({ lf }) => ({ headDy: 0.06 * Math.max(0, Math.sin((lf / 8) * Math.PI)), headTilt: 2 }) },
  shake: { inF: 3, holdF: 24, outF: 4, ease: "SS", pose: ({ lf }) => ({ headDx: 0.12 * Math.sin((lf / 8) * Math.PI * 2) * Math.pow(0.6, lf / 8), expr: "flat" }) },
  hold: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.52, 0.58], [-0.25, 0.7 + 0.01 * Math.sin(lf * 0.2)]), headTilt: 3 }) },
  give: { inF: 10, holdF: 10, outF: 10, ease: "BO", pose: () => ({ aR: arms([0.52, 0.58], [1.3, 0.55]), handR: "open", lean: 6, headTilt: 4 }) },
  // lute held across the body: far hand on the neck, near hand strumming the bowl
  lute: { inF: 10, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aL: arms([0.55, 0.45], [1.05, 0.15]), handL: "fist", propL: "luteN", aR: arms([0.45, 0.62], [-0.52 + 0.05 * Math.sin(lf * 1.1), 0.98 + 0.06 * Math.sin(lf * 1.1)]), handR: "mitten", headTilt: -9 + 3 * Math.sin(lf * 0.25), headDy: 0.03, lean: -2 }) },
  // ...and upside down (the joke): bowl hugged at the chest, the neck pointing at the floor
  lute_up: { inF: 10, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.42, 0.62], [-0.15, 0.55]), aL: arms([0.35, 0.72], [-0.45 + 0.04 * Math.sin(lf * 1.2), 0.95 + 0.04 * Math.sin(lf * 1.2)]), propR: "luteup", headTilt: 9 + 4 * Math.sin(lf * 0.3), lean: 2, expr: "grin" }) },
  // a wink to the camera: face turns to us, one eye shuts, head tilts
  wink: { inF: 6, holdF: INF, outF: 8, ease: "BO", pose: () => ({ expr: "wink", headTilt: 10, turnAdd: 0.35, lean: 3, aR: arms([0.6, 0.2], [0.45, -0.35]), handR: "point" }) },
  // dragging a trunk by its handle: arm back and low, body leaning forward against the weight
  drag: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aL: arms([0.42, 0.72], [0.82, 1.38 + 0.03 * Math.sin(lf * 0.6)]), handL: "fist", propL: "trunk", lean: 7, headTilt: -4, expr: "grin" }) },
  // a purse offered on the open palm
  purse: { inF: 7, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.29, 0.72], [0.95, 0.62]), handR: "palmUp", propR: "purse", aL: HIPS, handL: "fist", lean: 3, headTilt: 5 }) },
  drink: { inF: 10, holdF: 14, outF: 10, ease: "SS", pose: () => ({ aR: arms([-0.78, 0.0], [-0.55, -0.75]), headTilt: -10, propR: "goblet", expr: "sleep" }) },
  toast: { inF: 8, holdF: 18, outF: 10, ease: "BO", pose: () => ({ aR: arms([0.62, -0.47], [0.55, -1.25]), propR: "goblet", lean: 2, headTilt: -4, expr: "grin" }) },
  write: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.39, 0.68], [-0.3 + 0.08 * Math.sin(lf * 1.3) - (Math.floor(lf / 30) % 2) * 0.12, 1.05 + 0.03 * Math.sin(lf * 2.6)]), propR: "quill", aL: arms([0.2, 0.75], [-0.6, 1.1]), pitch: 0.12, headTilt: -14, headDy: 0.04 }) },
  read: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: () => ({ aL: arms([0.4, 0.67], [-0.35, 0.45]), aR: arms([0.4, 0.67], [-0.35, 0.45]), propR: "letter", headTilt: -8 }) },
  whisper: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: () => ({ aR: arms([-0.67, -0.39], [-0.25, -1.05]), handR: "open", lean: 10, headTilt: 6 }) },
  hug: { inF: 12, holdF: INF, outF: 10, ease: "BO", pose: ({ lf }) => ({ aL: arms([0.51, 0.59], [1.25, 0.35]), aR: arms([0.51, 0.59], [1.25, 0.35]), lean: 8, headTilt: 8, sq: lf % 40 < 6 ? 0.98 : 1, expr: "happy" }) },
  pray: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: ({ t, seed }) => ({ aL: arms([0.03, 0.78], [-0.62, 0.35]), aR: arms([0.03, 0.78], [-0.62, 0.35]), lean: 1.5 * Math.sin(t * 1.2 + seed), headTilt: -8, expr: "sleep" }) },
  pat: { inF: 10, holdF: 16, outF: 8, ease: "BO", pose: ({ lf }) => ({ aR: arms([0.69, 0.37], [1.45, 0.2 + (lf % 8 < 3 ? 0.05 : 0)]), handR: "open", lean: 5, headTilt: 5 }) },
  laugh: { inF: 6, holdF: 48, outF: 10, ease: "SS", pose: ({ lf }) => ({ aL: arms([0.4, 0.65], [-0.45, 1.0]), aR: arms([0.4, 0.65], [-0.45, 1.0]), lean: 4 * Math.sin(lf * 0.45), headTilt: -8 * Math.abs(Math.sin(lf * 0.45)), dy: -0.06 * Math.abs(Math.sin(lf * 0.9)), sq: 1 + 0.04 * Math.sin(lf * 0.9), expr: "laugh" }) },
  cry: { inF: 8, holdF: INF, outF: 10, ease: "SS", pose: ({ lf }) => ({ aL: arms([-0.58, -0.52], [-0.3, -1.25]), aR: arms([-0.58, -0.52], [-0.3, -1.25]), handL: "open", handR: "open", pitch: 0.2, headTilt: -10, headDx: 0.02 * Math.sin(lf * 1.6), expr: "cry", fx: "tears" }) },
  stomp: { inF: 4, holdF: 24, outF: 8, ease: "EI", pose: ({ lf }) => ({ aL: arms([0.55, 0.55], [0.35, 1.3]), aR: arms([0.55, 0.55], [0.35, 1.3]), handL: "fist", handR: "fist", lean: 4, dy: (lf % 12) < 5 ? -0.05 : 0, legR: (lf % 12) < 5 ? [[0.05, 0.7], [0.1, 1.6]] : undefined, expr: "angry", fx: "anger" }) },
  jump: { inF: 2, holdF: 14, outF: 8, ease: "EI", pose: ({ lf }) => ({ aL: arms([0.68, 0.38], [0.95, -0.35]), aR: arms([0.68, 0.38], [0.95, -0.35]), handL: "open", handR: "open", sq: lf < 2 ? 0.92 : lf < 7 ? 1.12 : lf < 9 ? 0.9 : 1, dy: lf >= 2 && lf < 9 ? -0.35 * Math.sin(((lf - 2) / 7) * Math.PI) : 0, expr: "shock", fx: "lines" }) },
  slump: { inF: 20, holdF: INF, outF: 15, ease: "SS", pose: () => ({ aL: arms([0.11, 0.77], [0.05, 1.55]), aR: arms([0.11, 0.77], [0.05, 1.55]), pitch: 0.15, shoulderDy: 0.08, headTilt: -10, headDy: 0.12, expr: "sad" }) },
  cradle: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: ({ t }) => ({ aL: arms([0.12, 0.85], [-0.75 + 0.08 * Math.sin(t * 4.7), 1.05]), aR: arms([0.12, 0.85], [-0.45 + 0.08 * Math.sin(t * 4.7), 1.12]), headTilt: -8 + 4 * Math.sin(t * 4.7), expr: "love" }) },
  dance: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ t, seed }) => { const s = Math.sin(t * 3.1 + seed), c = Math.sin(t * 1.55 + seed); return { aR: arms([0.71, 0.32 - 0.2 * c], [1.1 + 0.2 * s, -0.35 - 0.25 * c]), handR: "open", aL: arms([0.5, 0.5 + 0.2 * c], [0.9 - 0.3 * s, 0.6 + 0.3 * c]), handL: "open", dy: -0.1 * Math.max(0, s), lean: 9 * c, headTilt: 10 * c, headDx: 0.06 * c, sq: 1 + 0.03 * s, expr: "happy" }; } },
  knock: { inF: 6, holdF: 18, outF: 6, ease: "BO", pose: ({ lf }) => ({ aR: arms([0.63, 0.46], [0.95 + 0.12 * Math.sin((lf / 5) * Math.PI), -0.25]), handR: "fist" }) },
  ride: { inF: 6, holdF: INF, outF: 6, ease: "SS", pose: ({ t }) => ({ aL: arms([0.3, 0.7], [-0.3, 1.0]), aR: arms([0.3, 0.7], [-0.3, 1.0]), propR: "reins", dy: 0.05 * Math.abs(Math.sin(t * 9)) }) },
  lean_over: { inF: 12, holdF: INF, outF: 10, ease: "SS", pose: ({ t, lf }) => { const k = Math.min(1, lf / 30), w = Math.sin(t * 2.2); return { aR: arms([0.62, 0.55 + 0.1 * k], [1.0 + 0.2 * k + 0.1 * w, 1.0 + 0.35 * k]), handR: "open", aL: arms([0.3, 0.7], [-0.4, 1.0]), pitch: 0.12 + 0.16 * k + 0.04 * Math.sin(t * 4.4), lean: -3 - 4 * k, headTilt: -6 - 4 * k + 3 * Math.sin(t * 4.4), headDy: 0.04 + 0.03 * Math.sin(t * 4.4) }; } },
  chin_up: { inF: 4, holdF: 30, outF: 10, ease: "BO", pose: () => ({ headDy: -0.05, headTilt: -10, lean: -4, sq: 1.03, aL: arms([0.21, 0.75], [0.12, 1.55]), aR: arms([0.21, 0.75], [0.12, 1.55]), expr: "shock" }) },
  yawn: { inF: 8, holdF: 30, outF: 10, ease: "SS", pose: ({ lf }) => ({ aR: arms([-0.7, -0.1], [-0.55, -0.75]), handR: "open", headTilt: -12, expr: lf < 30 ? "yawn" : "sleep" }) },
  doze: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ t }) => { const c = (t * 0.7) % 1, drop = c < 0.8 ? ss(c / 0.8) : 1 - ss((c - 0.8) / 0.06); return { headDy: 0.12 * drop, headTilt: -14 * drop, pitch: 0.1 * drop, expr: "sleep" }; } },
  // ZERO: both hands pushed out at a tiny dead mouse, trembling with effort (nothing happens)
  strain: { inF: 6, holdF: 84, outF: 10, ease: "SS", pose: ({ lf }) => { const j = 0.025 * Math.sin(lf * 2.3); return { aL: arms([0.3, 0.74], [0.02 + j, 1.22]), aR: arms([0.3, 0.74], [0.02 - j, 1.2]), handL: "open", handR: "open", pitch: 0.18, headDy: 0.04, headTilt: -3 + 2 * Math.sin(lf * 1.7), shoulderDy: -0.03, expr: "worried" }; } },
  // ZERO: a big overhead swing of the staff (anticipation up, strike down)
  swing: { inF: 6, holdF: 30, outF: 10, ease: "BO", ant: 4, pose: ({ lf }) => { const k = Math.min(1, Math.max(0, (lf - 8) / 5)); return { aR: arms([0.6 - 0.4 * k, -0.5 + 1.0 * k], [0.5 + 0.9 * k, -1.3 + 1.9 * k]), aL: arms([0.5 - 0.3 * k, -0.4 + 0.9 * k], [0.4 + 0.8 * k, -1.2 + 1.8 * k]), handR: "fist", handL: "fist", propR: "staff", lean: -4 + 10 * k, pitch: 0.15 * k, headTilt: -6 + 8 * k }; } },
  // ZERO: a small boy practising swings with a stick, over and over
  swing4: { inF: 6, holdF: INF, outF: 10, ease: "SS", pose: ({ lf }) => { const c = (lf % 34) / 34, k = c < 0.55 ? 0 : Math.min(1, (c - 0.55) / 0.15); return { aR: arms([0.6 - 0.4 * k, -0.5 + 1.0 * k], [0.5 + 0.9 * k, -1.3 + 1.9 * k]), aL: arms([0.5 - 0.3 * k, -0.4 + 0.9 * k], [0.4 + 0.8 * k, -1.2 + 1.8 * k]), handR: "fist", handL: "fist", propR: "stick", lean: -4 + 10 * k, pitch: 0.12 * k, headTilt: -6 + 8 * k, expr: "grin" }; } },
  // ZERO: proud chin-up (no shock face), and Garrick holding the Bone Rite staff upright after his swing
  proud: { inF: 4, holdF: INF, outF: 10, ease: "BO", pose: () => ({ headDy: -0.05, headTilt: -10, lean: -4, sq: 1.03, aL: arms([0.21, 0.75], [0.12, 1.55]), aR: arms([0.21, 0.75], [0.12, 1.55]), expr: "smug" }) },
  /** knocked flat on his bottom: sitting on the floor, legs splayed, hands planted out to the sides */
  fall: { inF: 5, holdF: INF, outF: 12, ease: "EI", pose: () => ({ aL: arms([0.45, 0.6], [0.95, 1.25]), aR: arms([0.45, 0.6], [0.95, 1.25]), handL: "open", handR: "open", dy: 1.75, lean: 5, headTilt: -10, lowerSq: 0.32, legL: [[-0.32, 0.16], [-0.6, 0.34]], legR: [[0.32, 0.16], [0.6, 0.34]] }) },
  /** ZERO arc 4: carrying the iron lantern by its bail at the side */
  carry_lantern: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.5, 0.6], [0.1, 1.2 + 0.006 * Math.sin(lf * 0.15)]), handR: "fist", propR: "lantern" }) },
  /** reaching up to lift the lantern off its hook */
  lift_hook: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: () => ({ aR: arms([0.62, -0.42], [0.82, -1.08]), handR: "fist", propR: "lantern", headTilt: -12, lean: -2 }) },
  /** bending down, both hands holding the lantern out to the child */
  give_lantern: { inF: 12, holdF: INF, outF: 10, ease: "SS", pose: () => ({ aR: arms([0.6, 0.45], [1.15, 0.55]), aL: arms([0.55, 0.5], [1.05, 0.62]), handR: "fist", handL: "fist", propR: "lanternup", lean: 14, headTilt: 10, pitch: 0.12 }) },
  /** both small hands around the lantern held in front of the chest */
  hold_lantern: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.42, 0.62], [0.62, 0.78 + 0.004 * Math.sin(lf * 0.2)]), aL: arms([0.42, 0.62], [0.55, 0.84]), handR: "fist", handL: "fist", propR: "lanternup", headDy: 0.03, headTilt: 6 }) },
  /** sitting on the stair, the lantern on the knees in both hands; `shake` variant trembles */
  sit_lantern: { inF: 15, holdF: INF, outF: 12, ease: "EI", pose: () => ({ aL: arms([0.38, 0.62], [0.7, 0.95]), aR: arms([0.38, 0.62], [0.74, 0.9]), handR: "fist", handL: "fist", propR: "lanternup", dy: 0.95, lean: 2, headTilt: 6, lowerSq: 0.5, legL: [[0.12, 0.25], [0.12, 1.0]], legR: [[0.12, 0.25], [0.12, 1.0]] }) },
  sit_lantern_shake: { inF: 6, holdF: INF, outF: 12, ease: "EI", pose: ({ lf }) => ({ aL: arms([0.38, 0.62], [0.7, 0.95 + 0.02 * Math.sin(lf * 2.3)]), aR: arms([0.38, 0.62], [0.74, 0.9 + 0.02 * Math.sin(lf * 2.9 + 1)]), handR: "fist", handL: "fist", propR: "lanternup", dy: 0.95, lean: 2, headTilt: 10, headDy: 0.04, lowerSq: 0.5, legL: [[0.12, 0.25], [0.12, 1.0]], legR: [[0.12, 0.25], [0.12, 1.0]] }) },
  sit_lantern_out: { inF: 4, holdF: INF, outF: 12, ease: "EI", pose: () => ({ aL: arms([0.38, 0.62], [0.7, 0.95]), aR: arms([0.38, 0.62], [0.74, 0.9]), handR: "fist", handL: "fist", propR: "lanternout", dy: 0.95, lean: 2, headTilt: 2, lowerSq: 0.5, legL: [[0.12, 0.25], [0.12, 1.0]], legR: [[0.12, 0.25], [0.12, 1.0]] }) },
  /** holding the dark lantern in front, standing (the funeral) */
  hold_lantern_out: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: () => ({ aR: arms([0.42, 0.62], [0.62, 0.8]), aL: arms([0.42, 0.62], [0.55, 0.86]), handR: "fist", handL: "fist", propR: "lanternout", headDy: 0.05, headTilt: 8 }) },
  /** an old woman holding her shawl out over the child's head */
  shawl: { inF: 12, holdF: INF, outF: 10, ease: "SS", pose: ({ t }) => ({ aR: arms([0.62, 0.1], [1.12, -0.42 + 0.01 * Math.sin(t * 1.3)]), aL: arms([0.1, 0.2], [-0.62, -0.3]), handR: "open", handL: "open", lean: 10, headTilt: 10 }) },
  /** wringing a cap in both hands at the chest */
  wring: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.36, 0.6], [0.3 + 0.04 * Math.sin(lf * 0.5), 0.55]), aL: arms([0.36, 0.6], [0.24 - 0.04 * Math.sin(lf * 0.5), 0.6]), handR: "fist", handL: "fist", headTilt: -10, headDy: 0.05, pitch: 0.1 }) },
  /** a kid leaning in with a sneer */
  sneer: { inF: 6, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.44, 0.64], [0.02, 1.3]), aL: arms([0.44, 0.64], [0.02, 1.3]), lean: 12, headTilt: 8, headDx: 0.04 }) },
  /** clenched fists at the sides, head snapped up */
  fists: { inF: 3, holdF: INF, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.3, 0.72], [0.18, 1.32]), aL: arms([0.3, 0.72], [0.18, 1.32]), handR: "fist", handL: "fist", headTilt: -6, shoulderDy: -0.03 }) },
  /** ZERO arc 5: a cartoon punch, then staring at his own fist */
  punch: { inF: 3, holdF: 14, outF: 8, ease: "BO", pose: () => ({ aR: arms([0.66, 0.32], [1.42, 0.22]), aL: arms([0.3, 0.7], [0.3, 1.1]), handR: "fist", handL: "fist", lean: 12, headTilt: 6 }) },
  stare_fist: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.5, 0.56], [0.52, -0.02 + 0.006 * Math.sin(lf * 0.4)]), handR: "fist", headTilt: 10, headDy: 0.03 }) },
  /** two-handed shove */
  shove: { inF: 4, holdF: 18, outF: 10, ease: "BO", pose: () => ({ aR: arms([0.6, 0.4], [1.3, 0.42]), aL: arms([0.12, 0.5], [-0.5, 0.48]), handR: "open", handL: "open", lean: 16, headTilt: 4 }) },
  /** an old man pointing down the row */
  point_low: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: () => ({ aR: arms([0.68, 0.35], [1.42, 0.62]), handR: "point", lean: 4, headTilt: 6 }) },
  /** holding a lit lantern up at the side (Grandpa) */
  lantern_up: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ t }) => ({ aR: arms([0.6, 0.35], [0.72, 0.42 + 0.01 * Math.sin(t * 2)]), handR: "fist", propR: "lantern" }) },
  /** holding the staff low in both hands and looking down at the grip (Lyra) */
  examine: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aL: arms([0.42, 0.62], [0.42, 0.86]), aR: arms([0.42, 0.62], [0.56, 0.98 + 0.006 * Math.sin(lf * 0.12)]), handR: "fist", handL: "fist", propR: "staffup", headDy: 0.07, headTilt: 8 }) },
  /** a staff raised high in both hands, closing a ceremony (Osric) */
  raise_staff: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: () => ({ aR: arms([0.69, -0.36], [1.0, -1.1]), aL: arms([0.6, -0.4], [0.7, -1.05]), handR: "fist", handL: "fist", propR: "staffup", headTilt: -6, lean: -2 }) },
  /** a hand resting on the head of the child beside him (Rowan) */
  handhead: { inF: 10, holdF: INF, outF: 10, ease: "SS", pose: ({ t }) => ({ aR: arms([0.38, 0.5], [0.98, 0.32 + 0.01 * Math.sin(t * 1.4)]), handR: "open", headTilt: 6, headDy: 0.03 }) },
  /** gripping the frost staff with both hands, ready to swing (no smugness: Akira) */
  ready: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aL: arms([0.42, 0.62], [0.42, 0.86]), aR: arms([0.42, 0.62], [0.56, 0.98 + 0.006 * Math.sin(lf * 0.12)]), handR: "fist", handL: "fist", propR: "staffup", lean: 2, headDy: 0.02 }) },
  /** a chant: fist pumped up on every beat (about 2 per second) */
  chant: { inF: 3, holdF: INF, outF: 8, ease: "BO", pose: ({ lf }) => { const k = Math.pow(Math.max(0, Math.sin((lf / 15) * Math.PI)), 0.6); return { aR: arms([0.53 - 0.2 * k, -0.2 - 0.4 * k], [0.45, -0.6 - 0.75 * k]), handR: "fist", aL: HIPS, handL: "fist", lean: -2, headTilt: -6 * k, expr: "grin" }; } },
  staffhold: { inF: 6, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ headDy: -0.04, headTilt: -8, lean: -3, aL: arms([0.21, 0.75], [0.12, 1.55]), aR: arms([0.42, 0.62], [0.56, 0.98 + 0.006 * Math.sin(lf * 0.12)]), handR: "fist", propR: "staffup", expr: "smug" }) },
  // ZERO: shovel held upright at the side, blade on the ground
  shovel: { inF: 8, holdF: INF, outF: 8, ease: "SS", pose: ({ lf }) => ({ aR: arms([0.42, 0.66], [0.55, 1.05 + 0.006 * Math.sin(lf * 0.12)]), handR: "fist", propR: "shovel" }) },
  sparkle: { inF: 4, holdF: 30, outF: 6, ease: "BO", pose: () => ({ headTilt: 6, expr: "love", fx: "sparkle" }) },
  sweat: { inF: 4, holdF: 30, outF: 6, ease: "SS", pose: () => ({ headTilt: -4, expr: "worried", fx: "sweat", shoulderDy: -0.04 }) },
};
/** mirrored twins: "<name>_L" does the same move toward screen-left (arms, hands and props swap sides) */
for (const [k, d] of Object.entries(ACTIONS)) if (!k.endsWith("_L")) ACTIONS[k + "_L"] = { ...d, pose: (c) => { const p = d.pose(c); const q: Partial<Pose> = { ...p };
  q.aL = p.aR; q.aR = p.aL; q.handL = p.handR; q.handR = p.handL; q.propL = p.propR; q.propR = p.propL; return q; } };
// gesture banks (dominant arm re-picks every 14-18 frames for speakers; slower + softer for narration subjects)
const BANK: { aR: [P2, P2]; handR: HandKind; lean: number; tilt: number; aL?: [P2, P2]; handL?: HandKind }[] = [
  { aR: arms([0.29, 0.72], [1.05, 0.55]), handR: "palmUp", lean: 3, tilt: 5 },
  { aR: arms([0.19, 0.76], [0.95, 0.95]), handR: "open", lean: 2, tilt: -3 },
  { aR: arms([0.39, 0.68], [-0.38, 0.55]), handR: "open", lean: -2, tilt: -5 },
  { aR: arms([0.23, 0.74], [1.0, 0.6]), handR: "palmUp", lean: 0, tilt: 8 },
  { aR: arms([0.55, 0.45], [1.2, 0.3]), handR: "point", lean: 4, tilt: -2 },
  { aR: arms([0.25, 0.72], [0.45, 0.85]), handR: "fist", lean: 1, tilt: 3 },
  // Rick-Clips / Miko style two-handed and expressive gestures (speakers pick these too)
  { aR: arms([0.32, 0.7], [1.05, 0.62]), handR: "palmUp", aL: arms([0.32, 0.7], [1.05, 0.62]), handL: "palmUp", lean: 2, tilt: -4 },     // both hands open: "you see?"
  { aR: arms([0.39, 0.68], [-0.38, 0.55]), handR: "open", aL: arms([0.2, 0.76], [0.1, 1.45]), handL: "mitten", lean: -3, tilt: 6 },      // hand on own chest: "me"
  { aR: arms([0.5, 0.5], [0.75, 0.05]), handR: "point", lean: 3, tilt: -3 },                                                              // finger up: "one thing..."
  { aR: arms([0.3, 0.7], [0.9, 0.95]), handR: "open", aL: arms([0.3, 0.7], [0.9, 0.95]), handL: "open", lean: 0, tilt: 4 },              // palms down, calming
  { aR: arms([0.28, 0.72], [0.62, 0.4]), handR: "fist", aL: arms([0.28, 0.72], [0.62, 0.4]), handL: "fist", lean: 4, tilt: -6 },         // two fists: insisting
  { aR: arms([0.36, 0.66], [1.15, 0.3]), handR: "palmUp", lean: -2, tilt: 9 },                                                            // a light shrug of one hand
];
const OTHER: [P2, P2][] = [CLASP, HIPS, arms([0.21, 0.75], [0.09, 1.52])];

export type Act = { s: number; do: string; dur?: number; prop?: PropKind };     // s = absolute seconds
/** pose at absolute time T for an actor: rest/default + idle + (talk|narr bank) + scheduled acts */
/** SMOOTHNESS: every layer has a 0..1 weight that fades (gesture bank, listening, walking) and scheduled actions CHAIN - a new action
 *  blends out of whatever pose the previous one left, so nothing ever snaps between two frames; timing is unchanged. */
export const poseAt = (T: number, seed: number, acts: Act[], opts: { rest?: string; talking?: number; narr?: boolean; listening?: boolean | number; walking?: boolean | number; amp?: number; gestW?: number }): Pose => {
  const t = T, f = T * 30, s = seed;
  let p: Pose = { ...REST };
  if (opts.rest && ACTIONS[opts.rest]) p = blend(p, { ...REST, ...ACTIONS[opts.rest].pose({ lf: f, t, seed: s }) } as Pose, 1);
  // speaker / narration gesture bank
  const gW = opts.gestW ?? ((opts.talking ?? 0) > 0 || opts.narr ? 1 : 0);
  if (gW > 0.001) {
    const period = opts.narr ? 40 : 16, slot = Math.floor((f + s * 7) / period), lf = (f + s * 7) % period;
    const g0 = BANK[Math.floor(hash(slot * 3 + s) * BANK.length)], g1 = BANK[Math.floor(hash((slot - 1) * 3 + s) * BANK.length)];
    const k = backOut(lf / 7, 1.4), amp = (opts.narr ? 0.7 : 1) * (opts.amp ?? 1);
    const g: Pose = { ...p, aR: [L2(g1.aR[0], g0.aR[0], k), L2(g1.aR[1], g0.aR[1], k)], handR: k > 0.5 ? g0.handR : g1.handR, lean: g1.lean + (g0.lean - g1.lean) * k, headTilt: g1.tilt + (g0.tilt - g1.tilt) * k };
    const oi = (n: number) => OTHER[Math.floor(hash(n + s * 5) * OTHER.length)], on = Math.floor(f / 48), ok = ss((f % 48) / 10);
    const oA = oi(on - 1), oB = oi(on), o: [P2, P2] = [L2(oA[0], oB[0], ok), L2(oA[1], oB[1], ok)];   // the free arm eases to its next rest
    const fL = (q: typeof g0): [P2, P2] => q.aL ? [L2(p.aL[0], q.aL[0], 0.9), L2(p.aL[1], q.aL[1], 0.9)] : [L2(p.aL[0], o[0], 0.8), L2(p.aL[1], o[1], 0.8)];
    const l0 = fL(g0), l1 = fL(g1);                                                                   // two-handed gestures move both arms
    g.aL = [L2(l1[0], l0[0], k), L2(l1[1], l0[1], k)]; if (g0.handL && k > 0.5) g.handL = g0.handL;
    p = blend(p, g, amp * gW);
  }
  // scheduled actions, CHAINED: the last few started actions are applied in order, each blending out of the pose the one before it
  // left (a held pose stays until the next action takes over from it - smoothly, never a jump back to rest first)
  const live = acts.filter((a) => a.s <= T).sort((a, b) => a.s - b.s).slice(-3);
  for (const a of live) {
    const d0 = ACTIONS[a.do], def = d0 ? { ...d0, inF: Math.round(d0.inF * 1.4), outF: Math.round(d0.outF * 1.4), ease: (d0.ease === "BO" ? "SS" : d0.ease) as "BO" | "SS" | "EI" } : d0;
    if (!def) continue;
    const lf = (T - a.s) * 30, hold = a.dur !== undefined ? a.dur * 30 : def.holdF, total = def.inF + hold + def.outF;
    if (lf >= total) continue;
    let w: number;
    if (lf < (def.ant ?? 0)) w = -0.2 * ss(lf / (def.ant ?? 1));
    else if (lf < (def.ant ?? 0) + def.inF) { const u = (lf - (def.ant ?? 0)) / def.inF; w = def.ease === "BO" ? backOut(u) : def.ease === "EI" ? u * u : ss(u); }
    else if (lf < def.inF + hold) w = 1;
    else w = 1 - ss((lf - def.inF - hold) / def.outF);
    const target = { ...p, ...def.pose({ lf, t, seed: s }), ...(a.prop ? { propR: a.prop } : {}) } as Pose;
    p = w >= 0 ? blend(p, target, Math.min(1.15, w)) : blend(p, { ...p, aR: [[p.aR[0][0] * 0.8, p.aR[0][1] + 0.1], [p.aR[1][0] * 0.8, p.aR[1][1] + 0.1]] }, -w * 5);
  }
  // listener: small nods / looks every ~1.5 s
  const lW = typeof opts.listening === "number" ? opts.listening : opts.listening ? 1 : 0;
  if (lW > 0.001) {
    const slot = Math.floor((f + s * 13) / 45), lf = (f + s * 13) % 45, kind = hash(slot + s), env = ss(lf / 6) * ss((45 - lf) / 7);   // in AND out
    if (kind < 0.45 && lf < 16) p.headDy += lW * 0.05 * Math.max(0, Math.sin((lf / 8) * Math.PI));
    else if (kind < 0.7) p.turnAdd += lW * 0.12 * env * (hash(slot * 2) < 0.5 ? -1 : 1);
    else p.headTilt += lW * 5 * env;
  }
  // idle base layer (always on): breathing, weight shift, head sway
  const ws = Math.tanh(2.4 * Math.sin((2 * Math.PI * t) / 7.4 + s));          // weight on one leg ... shift ... the other leg
  p.lean += 1.9 * ws + 0.5 * Math.sin((2 * Math.PI * t) / 3.1 + s * 2); p.headDx -= 0.018 * ws;
  p.headTilt += 2 * Math.sin((2 * Math.PI * t) / 4.7 + s * 1.7);
  p.sq *= 1 + 0.012 * Math.sin((2 * Math.PI * t) / 3.3 + s);
  p.aL = [p.aL[0], [p.aL[1][0], p.aL[1][1] + 0.02 * Math.sin((2 * Math.PI * (t - 0.17)) / 3.3 + s)]];
  p.aR = [p.aR[0], [p.aR[1][0], p.aR[1][1] + 0.02 * Math.sin((2 * Math.PI * (t - 0.17)) / 3.3 + s)]];
  const wW = typeof opts.walking === "number" ? opts.walking : opts.walking ? 1 : 0;
  if (wW > 0.001) {
    const ph = 9 * t + 2 * s, sw = Math.sin(ph - 0.3) * wW;     // the swing grows in over the first steps and dies out on the last
    // an arm carrying something heavy (trunk, lute) keeps its pose; free arms swing
    if (p.propL !== "trunk" && p.propL !== "luteN" && p.propR !== "luteup") p.aL = [L2(p.aL[0], [0.21 + 0.25 * sw, 0.75], wW), L2(p.aL[1], [0.09 + 0.55 * sw, 1.48], wW)];
    if (p.propL !== "luteN" && p.propR !== "purse") p.aR = [L2(p.aR[0], [0.21 - 0.25 * sw, 0.75], wW), L2(p.aR[1], [0.09 - 0.55 * sw, 1.48], wW)];
    p.lean += 3 * wW; p.dy += -0.07 * wW * Math.abs(Math.sin(ph)); p.sq *= 1 + 0.018 * wW * Math.cos(2 * ph + 0.4);
  }
  return p;
};
