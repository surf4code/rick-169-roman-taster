import React from "react";
import charactersData from "../data/characters.json";
import { EMOTION_LIBRARY, EmotionName } from "../utils/emotions";
import { GESTURES, BODY, blendGesture } from "../utils/gestures";

export type CharacterId = keyof typeof charactersData.cast;

export interface CharacterSvgProps {
  characterId: CharacterId;
  emotion: EmotionName;
  rmsAmplitude?: number;
  spectralCentroid?: number;
  isBlinking?: boolean;
  breathY?: number;
  talkNod?: number;
  width?: number;
  height?: number;
  uid?: string;
  layer?: "all" | "lower" | "armB" | "torso" | "armF" | "head";
  browLiftL?: number;
  browLiftR?: number;
  turn?: number; // -1..1 head 3/4 turn (face features slide + compress)
  collar?: boolean; // slave collar with tag (neck band + bronze bulla)
  armOff?: number[]; // [dxR, dyR, dxL, dyL] live hand offset (idle drift + word beats)
  body?: string; // Miko body pose override (pockets, arms_crossed, ...)
  look?: "rick" | "miko"; // miko = round white-cream head, tiny face, flat clothes, thin outline, warm rim light
}

const INK = "#231A29";
/** Brush-ink ring around a closed contour: width varies with the light side (heavy lower-left, thin upper-right) + optional hand wobble.
 *  Rendered as a FILLED ring (two subpaths, evenodd) so it antialiases like a brush stroke, not a uniform CSS stroke. */
const brushRing = (pts: [number, number][], base: number, heavy: number, seed: number, wobble = true): string => {
  const n = pts.length, L = [-0.65, -0.75];
  const outer: string[] = [], inner: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], p = pts[i];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    let nx = ty, ny = -tx; // outward for clockwise-in-screen contours
    const cx = pts.reduce((m, q) => m + q[0], 0) / n, cy = pts.reduce((m, q) => m + q[1], 0) / n;
    if ((p[0] - cx) * nx + (p[1] - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const sh = 0.5 - 0.5 * (nx * L[0] + ny * L[1]);
    const th = (i / n) * Math.PI * 2;
    const wob = wobble ? 0.5 * Math.sin(3 * th + seed) + 0.35 * Math.sin(7 * th + seed * 2) : 0;
    const w = base + heavy * sh * sh + wob;
    outer.push(`${(p[0] + nx * w * 0.5).toFixed(2)} ${(p[1] + ny * w * 0.5).toFixed(2)}`);
    inner.push(`${(p[0] - nx * w * 0.5).toFixed(2)} ${(p[1] - ny * w * 0.5).toFixed(2)}`);
  }
  return `M ${outer.join(" L ")} Z M ${inner.join(" L ")} Z`;
};
const roundRectPts = (x: number, y: number, w: number, h: number, r: number): [number, number][] => {
  const pts: [number, number][] = [], seg = 14;
  const corners: [number, number, number][] = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  corners.forEach(([cx, cy, a0]) => { for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } });
  return pts;
};
/* hand-drawn head contour (measured from reference: slightly pointed crown, fuller jaw, chin taper, ~10% asymmetry) */
const headGeom = (a: number, b: number, seed: number, round = false) => {
  const N = 72, nTop = round ? 2.0 : 1.75, nBot = round ? 2.0 : 2.25, egg = round ? 0 : -0.12, asym = round ? 0 : seed % 2 ? 0.08 : -0.08, rot = round ? 0 : ((seed % 7) - 3) * 0.012;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), n = sn < 0 ? nTop : nBot;
    let X = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), Y = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
    X *= (1 + egg * Y) * (1 + asym * Math.sign(X));
    const x = a * X, y = b * Y, xr = x * Math.cos(rot) - y * Math.sin(rot), yr = x * Math.sin(rot) + y * Math.cos(rot);
    pts.push([xr, yr - 6, t]);
  }
  const full = "M " + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L ") + " Z";
  const thick = "M " + pts.filter((q) => q[2] > 0.2 && q[2] < 2.0).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L ");
  return { full, thick, pts: pts.map((q) => [q[0], q[1]] as [number, number]) };
};
const hashId = (id: string) => id.split("").reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
/** Closed-mouth shape per emotion so faces read the situation even when nobody is talking. */
const CLOSED_MOUTH: Record<string, string> = {
  neutral: "M -9 16 Q 0 18 9 16",
  curious: "M -8 17 Q 2 20 10 12",
  talking_animated: "M -12 12 Q 0 26 12 12",
  skeptical: "M -9 18 L 9 13",
  happy_relief: "M -15 11 Q 0 30 15 11",
  nervous_sweat: "M -12 17 Q -6 11 0 17 Q 6 23 12 17",
  focused_reading: "M -5 16 Q 0 17.5 5 16",
  confident_point: "M -10 16 Q 3 24 13 11",
  embarrassed_blush: "M -8 16 Q 0 21 8 16",
  sad_slump: "M -12 22 Q 0 9 12 22",
  angry_glare: "M -12 20 Q 0 12 12 20",
  thinking_chin: "M -7 17 Q 3 14 11 18",
  shrug_question: "M -11 18 Q -3 12 4 17 Q 9 21 12 15",
  celebrate_arms_up: "M -15 10 Q 0 32 15 10",
};
const GOLD = "#E7B833";

/* ---------------- hair / headgear (drawn on top of the head, head centre = 0,-6) ---------------- */
const Hair: React.FC<{ style: string; c: string; accent: string; miko?: boolean }> = ({ style, c, accent, miko = false }) => {
  const sw = miko ? 3.4 : 4;
  const shine = <path d="M -26 -44 Q -10 -52 6 -46" fill="none" stroke="#FFFFFF" strokeOpacity={miko ? "0.22" : "0.28"} strokeWidth={miko ? "3.5" : "5"} strokeLinecap="round" />;
  switch (style) {
    case "messy_tuft": // taster: spiky quiff + cowlick
      return (<>
        <path d="M -49 -12 L -46 -36 L -35 -33 L -31 -55 L -19 -44 L -9 -64 L 3 -47 L 15 -62 L 22 -45 L 37 -54 L 39 -37 L 50 -34 L 49 -12 Q 32 -33 0 -31 Q -32 -33 -49 -12 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M -8 -58 Q -4 -46 2 -40 M 16 -56 Q 18 -46 14 -38" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "curl": // miko-style hero: neat fringe cap hugging circle + thin spiral curl on top
      return miko ? (<>
        <path d="M -50.2 -6 A 50.2 50.2 0 0 1 50.2 -6 Q 30 -37 0 -34 Q -30 -37 -50.2 -6 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M 0 -56 C -4 -68 7 -76 14 -70 C 20 -64 12 -54 6 -59 C 2 -62 7 -66 10 -63" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </>) : (<>
        <path d="M -50 -14 Q -53 -50 0 -52 Q 53 -50 50 -14 Q 30 -34 0 -31 Q -30 -34 -50 -14 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M 0 -52 C -4 -66 8 -76 17 -69 C 25 -62 16 -50 8 -56 C 3 -60 9 -65 13 -62" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "tied_bun": // mother: parted hair, headband, high bun
      return miko ? (<>
        <circle cx="0" cy="-65" r="15" fill={c} stroke={INK} strokeWidth={sw} />
        <path d="M -7 -67 Q 0 -60 7 -67" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
        <path d="M -50.2 -6 A 50.2 50.2 0 0 1 50.2 -6 Q 34 -38 0 -35 Q -34 -38 -50.2 -6 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M 0 -56 L 0 -36" stroke="#000" strokeOpacity="0.25" strokeWidth="1.8" />
        <path d="M -48 -24 Q 0 -46 48 -24" fill="none" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
        <path d="M -48 -24 Q 0 -46 48 -24" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" strokeDasharray="2 7" />
      </>) : (<>
        <circle cx="0" cy="-58" r="17" fill={c} stroke={INK} strokeWidth={sw} />
        <path d="M -8 -60 Q 0 -52 8 -60" fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="3" />
        <path d="M -50 -12 Q -52 -52 0 -52 Q 52 -52 50 -12 Q 34 -36 0 -33 Q -34 -36 -50 -12 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M 0 -52 L 0 -34" stroke="#000" strokeOpacity="0.3" strokeWidth="2.6" />
        <path d="M -49 -22 Q 0 -44 49 -22" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        <path d="M -49 -22 Q 0 -44 49 -22" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 7" />
      </>);
    case "low_bun": // servant_b (maid): centre-parted hair with low side/nape bun & cloth band
      return (<>
        <circle cx="46" cy="14" r="13" fill={c} stroke={INK} strokeWidth={sw} />
        <path d="M 41 11 Q 47 16 51 11" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M -50.2 -6 A 50.2 50.2 0 0 1 50.2 -6 Q 28 -30 0 -35 Q -28 -30 -50.2 -6 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M 0 -56 L 0 -35" stroke="#000" strokeOpacity="0.22" strokeWidth="1.8" />
        <path d="M -45 -24 Q 0 -40 45 -24" fill="none" stroke={accent} strokeWidth={miko ? 4.2 : 5.5} strokeLinecap="round" />
      </>);
    case "ring_stubble": // Halotus: tonsure ring, tufts, thin grey crown strands
      return (<>
        <path d="M -52 -10 C -58 -34, -38 -42, -32 -22 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        <path d="M 52 -10 C 58 -34, 38 -42, 32 -22 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        <path d="M -30 -46 Q -34 -50 -24 -50 M 24 -50 Q 34 -50 30 -46" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" />
        {shine}
      </>);
    case "wispy": // Claudius: white wisps + big side tufts
      return (<>
        <path d="M -53 -6 C -62 -34, -38 -44, -34 -20 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        <path d="M 53 -6 C 62 -34, 38 -44, 34 -20 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        <path d="M -22 -50 Q -8 -66 4 -52 M -4 -52 Q 12 -68 22 -52 M 8 -50 Q 20 -58 28 -46" fill="none" stroke={c} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M -22 -50 Q -8 -66 4 -52 M -4 -52 Q 12 -68 22 -52" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        {shine}
      </>);
    case "side_buns": // Agrippina: centre-parted waves, rolled buns, gold diadem with ruby
      return (<>
        <circle cx="-48" cy="-24" r="14" fill={c} stroke={INK} strokeWidth={sw} />
        <circle cx="48" cy="-24" r="14" fill={c} stroke={INK} strokeWidth={sw} />
        <path d="M -52 -24 Q -48 -30 -44 -24 Q -48 -18 -52 -22 M 44 -24 Q 48 -30 52 -24 Q 48 -18 44 -22" fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2.4" />
        <path d="M -52 -8 Q -58 -50 0 -54 Q 58 -50 52 -8 Q 44 -30 24 -34 Q 4 -30 0 -40 Q -4 -30 -24 -34 Q -44 -30 -52 -8 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M -42 -40 Q 0 -60 42 -40" fill="none" stroke={GOLD} strokeWidth={miko ? 4.5 : 6} strokeLinecap="round" />
        <circle cx="0" cy="-46" r="5.5" fill="#D01C3C" stroke={INK} strokeWidth={miko ? 1.8 : 2.2} />
      </>);
    case "curly_laurel": // Emperor / Nero: unified curl silhouette in miko (~2% D outline) + laurel wreath
      return miko ? (<>
        <path d="M -50.4 -6 C -57 -22 -49 -39 -36 -41 C -36 -55 -22 -61 -12 -55 C -5 -67 9 -67 14 -55 C 24 -61 38 -55 38 -41 C 50 -39 57 -22 50.4 -6 Q 34 -28 20 -26 Q 7 -34 0 -28 Q -7 -34 -20 -26 Q -34 -28 -50.4 -6 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M -28 -44 Q -18 -52 -10 -44 M 10 -44 Q 18 -52 28 -44" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
        {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => <ellipse key={`l${k}`} cx={k * 10.2} cy={-31 + Math.abs(k) * 3.1} rx="6.2" ry="3.1" fill="#6BA83F" stroke={INK} strokeWidth="1.6" transform={`rotate(${k * 12} ${k * 10.2} ${-31 + Math.abs(k) * 3.1})`} />)}
        <path d="M 0 -67 C -5 -67 -12 -55 -22 -61 C -36 -55 -49 -39 -36 -41 C -49 -39 -57 -22 -50.4 -6" fill="none" stroke="#F6B84E" strokeWidth="3.2" strokeLinecap="round" opacity="0.95" />
        <path d="M 0 -67 C -5 -67 -12 -55 -22 -61 C -36 -55 -49 -39 -36 -41 C -49 -39 -57 -22 -50.4 -6" fill="none" stroke="#F6B84E" strokeWidth="6.5" strokeLinecap="round" opacity="0.35" />
      </>) : (<>
        {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => <circle key={`a${k}`} cx={k * 9.6} cy={-34 + Math.abs(k) * 3.2 + (Math.abs(k) > 3 ? 4 : 0)} r="9.5" fill={c} stroke={INK} strokeWidth="3" />)}
        {[-4, -2, 0, 2, 4].map((k) => <circle key={`b${k}`} cx={k * 10} cy={-50 + Math.abs(k) * 1.6} r="10.5" fill={c} stroke={INK} strokeWidth="3" />)}
        {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => <ellipse key={`l${k}`} cx={k * 10.4} cy={-30 + Math.abs(k) * 3.3} rx="6.5" ry="3.4" fill="#6BA83F" stroke={INK} strokeWidth="1.8" transform={`rotate(${k * 12} ${k * 10.4} ${-30 + Math.abs(k) * 3.3})`} />)}
      </>);
    case "boy_cut": // Britannicus / servant_a: side-swept fringe
      return (<>
        <path d={miko
          ? "M -50.2 -6 A 50.2 50.2 0 0 1 50.2 -6 Q 44 -28 34 -30 L 26 -24 L 14 -33 L 2 -24 L -12 -33 L -26 -25 L -36 -33 Q -44 -28 -50.2 -6 Z"
          : "M -50 -10 Q -54 -54 0 -54 Q 54 -54 50 -10 Q 46 -28 36 -30 L 28 -22 L 14 -32 L 2 -22 L -12 -32 L -26 -24 L -36 -32 Q -46 -28 -50 -10 Z"} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        {shine}
      </>);
    case "crop": // father: neat short crop, straight fringe
      return (<>
        <path d={miko
          ? "M -50.2 -6 A 50.2 50.2 0 0 1 50.2 -6 L 46 -24 Q 0 -40 -46 -24 Z"
          : "M -51 -6 Q -56 -52 0 -53 Q 56 -52 51 -6 L 47 -22 Q 0 -40 -47 -22 Z"} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        {miko && shine}
      </>);
    case "spiky_anime": // Akira: black spiky anime hair
      return (<>
        <path d="M -52 -8 L -56 -34 L -42 -30 L -44 -56 L -28 -44 L -22 -70 L -10 -48 L 2 -72 L 12 -48 L 26 -68 L 30 -44 L 46 -56 L 44 -30 L 58 -34 L 52 -8 Q 34 -34 0 -32 Q -34 -34 -52 -8 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M -12 -56 L -6 -44 M 10 -58 L 12 -46 M 28 -52 L 24 -42" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "hood": // Locusta: deep cowl with inner shadow
      return (<>
        <path d="M -62 12 Q -70 -66 0 -72 Q 70 -66 62 12 Q 56 -28 0 -30 Q -56 -28 -62 12 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.4 : 4.5} strokeLinejoin="round" />
        <path d="M -52 4 Q -56 -34 0 -36 Q 56 -34 52 4 Q 40 -22 0 -24 Q -40 -22 -52 4 Z" fill="#0C1A14" opacity="0.55" />
        <path d="M -10 -70 L 0 -78 L 10 -70" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.6} strokeLinejoin="round" />
      </>);
    case "cook_cap":
      return (<>
        <path d="M -34 -38 Q -44 -62 -22 -72 Q -8 -84 6 -74 Q 28 -78 34 -58 Q 40 -44 34 -38 Z" fill="#FAFAF5" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        <rect x="-46" y="-44" width="92" height="13" rx="6" fill="#FAFAF5" stroke={INK} strokeWidth={sw} />
        <path d="M -18 -66 Q -14 -52 -16 -46 M 8 -70 Q 12 -56 10 -46" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth={miko ? 2 : 3} />
      </>);
    case "bald_ring": // scribe
      return (<>
        <path d="M -52 -12 C -56 -34, -38 -38, -34 -20 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        <path d="M 52 -12 C 56 -34, 38 -38, 34 -20 Z" fill={c} stroke={INK} strokeWidth={miko ? 2.2 : 3.4} />
        {shine}
      </>);
    case "helmet_crest": // praetorian / legionary: helmet, cheek guards, plume (~2% D outlines in miko)
      return (<>
        <path d="M -52 -14 A 52 46 0 0 1 52 -14 Z" fill="#D6A64E" stroke={INK} strokeWidth={miko ? 2.2 : 4.6} />
        <path d="M -52 -14 L -56 20 Q -46 30 -40 22 L -40 -10 Z M 52 -14 L 56 20 Q 46 30 40 22 L 40 -10 Z" fill="#C29538" stroke={INK} strokeWidth={miko ? 2.0 : 3.6} strokeLinejoin="round" />
        <rect x="-54" y="-36" width="108" height="9" rx="4" fill="#B8862F" stroke={INK} strokeWidth={miko ? 2.0 : 3.2} />
        <path d="M -20 -48 Q 0 -90 22 -48 Z" fill="#D41C24" stroke={INK} strokeWidth={miko ? 2.2 : 4} strokeLinejoin="round" />
        <path d="M -10 -52 Q 0 -74 10 -52 M 0 -54 L 0 -72" fill="none" stroke="#7F1018" strokeWidth={miko ? 1.4 : 2.4} />
        <path d="M -28 -44 Q -16 -56 -6 -46" fill="none" stroke="#FFF3D4" strokeOpacity="0.5" strokeWidth={miko ? 3 : 4} strokeLinecap="round" />
        {miko && (<>
          <path d="M 0 -60 A 52 46 0 0 0 -52 -14 L -56 20" fill="none" stroke="#F6B84E" strokeWidth="2.8" strokeLinecap="round" opacity="0.95" />
          <path d="M 0 -60 A 52 46 0 0 0 -52 -14 L -56 20" fill="none" stroke="#F6B84E" strokeWidth="5.5" strokeLinecap="round" opacity="0.35" />
          <path d="M -20 -48 Q -10 -69 0.5 -69" fill="none" stroke="#F6B84E" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          <path d="M -20 -48 Q -10 -69 0.5 -69" fill="none" stroke="#F6B84E" strokeWidth="4.8" strokeLinecap="round" opacity="0.30" />
        </>)}
      </>);
    default:
      return null;
  }
};

/* ---------------- sleeves (move with the arm) ---------------- */
const Sleeve: React.FC<{ side: 1 | -1; outfit: string; shirt: string; accent: string; miko?: boolean }> = ({ side, outfit, shirt, accent, miko = false }) => {
  const sw = miko ? 3.4 : 4;
  if (outfit === "cuirass") return <><circle cx="0" cy="2" r="17" fill="#D6A64E" stroke={INK} strokeWidth={sw} /><path d="M -10 -2 Q 0 -10 10 -2" fill="none" stroke="#FFF3D4" strokeOpacity="0.5" strokeWidth={miko ? 2.2 : 3} /></>;
  const long = outfit === "robe" || outfit === "toga";
  const len = long ? 30 : outfit === "stola" ? 12 : 17;
  return (
    <g>
      <path d={`M ${-14} -4 Q 0 -14 14 -4 L ${side * 3 + 14} ${len + 6} Q 0 ${len + 14} ${-14 + side * 3} ${len + 6} Z`} fill={shirt} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d={`M ${-12 + side * 3} ${len + 2} Q 0 ${len + 10} ${12 + side * 3} ${len + 2}`} fill="none" stroke={accent} strokeWidth={miko ? 2.8 : 4} strokeLinecap="round" />
    </g>
  );
};

export const CharacterSvg: React.FC<CharacterSvgProps> = ({
  characterId, emotion, rmsAmplitude = 0, spectralCentroid = 0.5, isBlinking = false, breathY = 0, talkNod = 0, width = 280, height = 400, uid = "0", layer = "all", turn = 0, browLiftL = 0, browLiftR = 0, look = "rick", collar = false, body, armOff,
}) => {
  const M = look === "miko";
  const show = (l: string) => layer === "all" || layer === l;
  if (layer !== "all") { breathY = 0; talkNod = 0; }
  const spec = (charactersData.cast as Record<string, any>)[characterId] || charactersData.cast.taster_protagonist;
  const pose = EMOTION_LIBRARY[emotion] || EMOTION_LIBRARY.neutral;

  const isShock = emotion === "shocked" || emotion === "surprised_jump";
  const isHappy = emotion === "happy_relief" || emotion === "celebrate_arms_up";
  const isAngry = emotion === "angry_glare";
  const isSkeptical = emotion === "skeptical";

  let viseme: "closed" | "mid" | "open" | "o" = "closed";
  if (rmsAmplitude >= 0.14 && rmsAmplitude < 0.42) viseme = "mid";
  else if (rmsAmplitude >= 0.42) viseme = spectralCentroid < 0.38 ? "o" : "open";

  const skin = M ? "#FFF5E6" : "#FDFAF4";
  const shirt: string = spec.bodyColor;
  const accent: string = spec.accentColor;
  const hairC: string = spec.hairColor || "#4A3222";
  const outfit: string = spec.outfit || "tunic";
  const trim: string = spec.trim || "sash";
  const pattern: string = spec.pattern || "none";
  const facial: string = spec.facial || "none";
  const HEAD: Record<string, [number, number]> = { bean_egg: [52, 45], tall_bean: [50, 50], soft_oval: [50, 46], wide_bean: [55, 44], round_bean: [52, 48] };
  const [hx, hy] = M ? [50, 50] : (HEAD[spec.headShape] || [52, 45]);
  const hid = hashId(characterId);
  const pick = (k: number, m: number) => ((hid >>> k) % m);
  const T = {
    eyeRx: M ? 4.6 + pick(1, 4) * 0.35 : 4.6 + pick(1, 5) * 0.55, eyeRy: M ? 0.82 + pick(3, 4) * 0.06 : 0.9 + pick(3, 4) * 0.08, gap: M ? 15.5 + pick(5, 4) * 1.0 : 13.5 + pick(5, 5) * 1.3,
    browW: M ? 2.8 + pick(7, 3) * 0.25 : 3.8 + pick(7, 4) * 0.8, browLen: M ? 19 + pick(9, 3) * 1.5 : 14 + pick(9, 4) * 2.6, browTilt: (pick(11, 5) - 2) * 2.2, browY: -pick(13, 3) * 1.6,
    mouthS: 0.85 + pick(15, 4) * 0.1, mouthY: pick(17, 3) * 1.5 - 1,
    shock: pick(19, 5), happy: pick(21, 3),
  };
  const HG = headGeom(hx, hy, hid, M);
  const hairStyle = M && spec.hairStyle === "messy_tuft" ? "curl" : spec.hairStyle;
  const clipTorsoId = `torso-clip-${characterId}-${uid}`;
  const clipHeadId = `head-clip-${characterId}-${uid}`;
  const cloak = outfit === "cuirass" ? "#B91C1C" : outfit === "robe" ? "#16382B" : null;

  const gPose: any = (() => {
    if (!body) return GESTURES[emotion] || GESTURES.neutral;
    const m = /^([a-z_]+)>([a-z_]+)@([0-9.]+)$/.exec(body); // "from>to@w": blended pose change
    if (!m) return BODY[body] || GESTURES[emotion] || GESTURES.neutral;
    const a = BODY[m[1]] || GESTURES.neutral, b = BODY[m[2]] || GESTURES.neutral, w = +m[3];
    const g: any = blendGesture(a, b, w);
    g.hideR = w < 0.5 ? (a as any).hideR : (b as any).hideR; g.hideL = w < 0.5 ? (a as any).hideL : (b as any).hideL;
    return g;
  })();
  const solve2D = (root: [number, number], tip: [number, number], l1: number, l2: number, pole: [number, number]): { E: [number, number]; W: [number, number] } => {
    let dx = tip[0] - root[0], dy = tip[1] - root[1];
    let d = Math.hypot(dx, dy) || 1; const dMax = (l1 + l2) * 0.998, dMin = Math.abs(l1 - l2) + 4;
    if (d > dMax) { dx *= dMax / d; dy *= dMax / d; d = dMax; }
    if (d < dMin) { dx *= dMin / d; dy *= dMin / d; d = dMin; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const ux = dx / d, uy = dy / d;
    const c1: [number, number] = [root[0] + ux * a - uy * h, root[1] + uy * a + ux * h];
    const c2: [number, number] = [root[0] + ux * a + uy * h, root[1] + uy * a - ux * h];
    const mx = root[0] + dx / 2, my = root[1] + dy / 2;
    const sc = (c: [number, number]) => (c[0] - mx) * pole[0] + (c[1] - my) * pole[1];
    return { E: sc(c1) >= sc(c2) ? c1 : c2, W: [root[0] + dx, root[1] + dy] };
  };
  const mikoArm = (side: 1 | -1) => {
    const tgt = side === 1 ? gPose.R : gPose.L;
    const pole = side === 1 ? gPose.poleR : gPose.poleL;
    const S: [number, number] = [side * 40, -43 - gPose.shrug];
    const ao = armOff ? (side === 1 ? [armOff[0], armOff[1]] : [armOff[2], armOff[3]]) : [0, 0];
    let tip: [number, number] = [S[0] + side * (tgt[0] * 1.55 + ao[0]), S[1] + tgt[1] * 1.55 + ao[1]];
    { const dx = tip[0] - S[0], dy = tip[1] - S[1], d = Math.hypot(dx, dy), mx = 0.86 * 92; if (d > mx) tip = [S[0] + dx * mx / d, S[1] + dy * mx / d]; }
    const sol = solve2D(S, tip, 48, 44, [side * pole[0], pole[1]]); // fixed arm: upper 48 + fore 44; elbow solved from the hand target
    return { S, E: sol.E, W: sol.W };
  };
  const armFillC = outfit === "cuirass" ? "#D6A64E" : shirt;
  /** Curved, tapered limb ribbon (like Miko's sleeves): a quadratic bezier through the elbow, wider at the shoulder, slimmer at the wrist. */
  const ribbon = (a: [number, number], m: [number, number], b: [number, number], w0: number, w1: number) => {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const bow = M ? 0.22 : 0.55; // Miko arms: a gentle bend, not a ( ) bracket
    const c = [m[0] + (m[0] - mid[0]) * bow, m[1] + (m[1] - mid[1]) * bow];
    const L: string[] = [], R: string[] = [];
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
      let tx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), ty = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
      const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
      const w = (w0 + (w1 - w0) * t) * (1 + 0.12 * Math.sin(Math.PI * t)) / 2;
      L.push(`${(px - ty * w).toFixed(2)} ${(py + tx * w).toFixed(2)}`);
      R.push(`${(px + ty * w).toFixed(2)} ${(py - tx * w).toFixed(2)}`);
    }
    return `M ${L.join(" L ")} L ${R.reverse().join(" L ")} Z`;
  };
  const renderLimb2D = (a: [number, number], m: [number, number], b: [number, number], w: number, fillU: string, fillF: string, handR = 0) => M ? (
    <g>
      <path d={`M ${a[0]} ${a[1]} L ${m[0]} ${m[1]} L ${b[0]} ${b[1]}`} fill="none" stroke={INK} strokeWidth={w + 2 + 5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M ${a[0]} ${a[1]} L ${m[0]} ${m[1]} L ${b[0]} ${b[1]}`} fill="none" stroke={fillU} strokeWidth={w + 2} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M ${a[0] + (m[0] - a[0]) * 0.15} ${a[1] + (m[1] - a[1]) * 0.15} L ${m[0]} ${m[1]} L ${b[0] - (b[0] - m[0]) * 0.25} ${b[1] - (b[1] - m[1]) * 0.25}`} fill="none" stroke="#000" strokeOpacity={0.12} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" transform="translate(2 2)" />
      {handR > 0 && <ellipse cx={b[0] + (b[0] - m[0]) * 0.12} cy={b[1] + (b[1] - m[1]) * 0.12} rx={handR * 1.05} ry={handR * 1.12} fill={skin} stroke={INK} strokeWidth="3" />}
    </g>
  ) : (
    <g>
      <path d={ribbon(a, m, b, w - 1.5, w - 6.5)} fill={fillU} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d={ribbon(a, m, b, 5, 3)} fill="none" />
      {handR > 0 && <circle cx={b[0]} cy={b[1]} r={handR} fill={skin} stroke={INK} strokeWidth="2.2" />}
    </g>
  );

  const yLid = -8 - 7.8 * T.eyeRy * pose.eyeScaleY * 0.45;
  const hasHalfLid = !isBlinking && M && pose.eyeScaleY <= 0.95 && !isShock && !isHappy;
  const clipLidId = `lid-clip-${characterId}-${uid}`;

  return (
    <svg width={width} height={height} viewBox="0 0 280 400" style={{ overflow: "visible" }}>
      <defs>
        <clipPath id={clipTorsoId}>{M && (outfit === "stola" || outfit === "toga" || outfit === "robe") ? <path d="M -44 60 L -44 -38 A 20 20 0 0 1 -24 -58 L 24 -58 A 20 20 0 0 1 44 -38 L 44 60 Z" /> : <rect x="-44" y="-58" width="88" height="118" rx={M ? 20 : 44} ry={M ? 20 : 44} />}</clipPath>
        <clipPath id={clipHeadId}><path d={HG.full} /></clipPath>
        {hasHalfLid && <clipPath id={clipLidId}><rect x="-50" y={yLid} width="100" height="40" /></clipPath>}
        <linearGradient id={`lg-${characterId}-${uid}`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6DD" stopOpacity="0.28" /><stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="1" stopColor="#1B1030" stopOpacity="0.26" />
        </linearGradient>
        <linearGradient id={`hgrad-${characterId}-${uid}`} x1="0.16" y1="0.14" x2="0.88" y2="0.88">
          <stop offset="0" stopColor="#FFF8EE" /><stop offset="0.52" stopColor="#FFF3E5" /><stop offset="0.82" stopColor="#E9DCF0" /><stop offset="1" stopColor="#D3C0DF" />
        </linearGradient>
        <filter id={`grain-${characterId}-${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={hid % 50} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.1  1.1 0 0 0 -0.46" />
        </filter>
      </defs>
      {layer === "all" && M && (
        <g transform={`translate(140, ${195 + breathY})`}>
          {([-1, 1] as const).map((sd) => {
            const H: [number, number] = [sd * 12, 55], K: [number, number] = [sd * 13.5, 121], F: [number, number] = [sd * 13, 184], toe: [number, number] = [sd * 22, 184];
            return (
              <g key={`leg2d${sd}`}>
                {renderLimb2D(H, K, F, 20.5, skin, skin, 0)}
                <line x1={F[0]} y1={F[1]} x2={toe[0]} y2={toe[1]} stroke={INK} strokeWidth="15" strokeLinecap="round" />
                <line x1={F[0]} y1={F[1]} x2={toe[0]} y2={toe[1]} stroke="#A8703A" strokeWidth="10.6" strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      )}
      <g transform={`translate(140, ${(M ? 195 : 228) + breathY}) rotate(${layer === "all" ? pose.torsoLeanDeg : 0}, 0, ${M ? 55 : 0})`}>
        {show("lower") && (<>
        <g transform={M ? "translate(0 4) scale(1.02 1.22)" : undefined}>
        {/* cape behind body */}
        {outfit === "cuirass" && <path d="M -40 -50 Q -70 20 -58 112 Q 0 124 58 112 Q 70 20 40 -50 Z" fill="#B91C1C" stroke={INK} strokeWidth={M ? 2.2 : 4.5} strokeLinejoin="round" />}

        {(outfit === "cuirass" || outfit === "tunic" || outfit === "apron") && [[-22, 100], [22, 100]].map(([x, y], i) => (
          <path key={i} d={`M ${x - 8} ${y - 6} Q ${x} ${y - 14} ${x + 8} ${y - 6}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.0" />
        ))}

        {/* skirts / long garments (behind torso) */}
        {outfit === "stola" && (
          <g>
            <path d={M ? "M -44 28 L -62 108 Q 0 124 62 108 L 44 28 Z" : "M -42 28 L -62 108 Q 0 124 62 108 L 42 28 Z"} fill={shirt} stroke={INK} strokeWidth={M ? 2.2 : 5} strokeLinejoin="round" />
            {!M && <path d="M -42 28 L -62 108 Q 0 124 62 108 L 42 28 Z" fill={`url(#lg-${characterId}-${uid})`} />}
            <path d="M -14 42 L -24 112 M 6 42 L 8 116 M 26 42 L 40 110" fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth={M ? 2.0 : 3.4} />
            <path d="M -61 98 Q 0 114 61 98 L 62 108 Q 0 124 -62 108 Z" fill={accent} stroke={INK} strokeWidth={M ? 1.8 : 3} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M ${-52 + i * 14} 106 h 8 v -5 h -4`} fill="none" stroke={shirt} strokeWidth={M ? 1.6 : 2.2} />)}
          </g>
        )}
        {outfit === "robe" && (
          <g>
            <path d={M ? "M -44 24 L -58 104 L -44 98 L -34 108 L -20 100 L -6 110 L 8 100 L 22 108 L 36 98 L 48 106 L 58 104 L 44 24 Z" : "M -46 24 L -58 104 L -44 98 L -34 108 L -20 100 L -6 110 L 8 100 L 22 108 L 36 98 L 48 106 L 58 104 L 46 24 Z"} fill={shirt} stroke={INK} strokeWidth={M ? 2.2 : 5} strokeLinejoin="round" />
            {!M && <path d="M -46 24 L -58 104 L -44 98 L -34 108 L -20 100 L -6 110 L 8 100 L 22 108 L 36 98 L 48 106 L 58 104 L 46 24 Z" fill={`url(#lg-${characterId}-${uid})`} />}
            <path d="M -20 40 L -26 100 M 4 40 L 4 104 M 26 40 L 34 100" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth={M ? 2.0 : 3.4} />
          </g>
        )}
        {outfit === "toga" && (
          <g>
            <path d={M ? "M -44 28 L -56 100 Q 0 116 56 100 L 44 28 Z" : "M -44 30 L -56 100 Q 0 116 56 100 L 44 30 Z"} fill={M ? shirt : "#F1EEF6"} stroke={INK} strokeWidth={M ? 2.2 : 5} strokeLinejoin="round" />
            {!M && <path d="M -44 30 L -56 100 Q 0 116 56 100 L 44 30 Z" fill={`url(#lg-${characterId}-${uid})`} />}
            <path d="M -10 44 Q -14 80 -8 108 M 12 44 Q 16 80 10 106 M 30 44 Q 38 76 34 102" fill="none" stroke="#8A7FA8" strokeOpacity="0.48" strokeWidth={M ? 2.0 : 3.2} />
            <path d="M -55 96 Q 0 112 55 96" fill="none" stroke={accent} strokeWidth={M ? 3.8 : 5} />
          </g>
        )}
        {!M && (outfit === "stola" || outfit === "robe" || outfit === "toga") && (
          <g>
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const x0 = -30 + k * 12 + ((hid >>> (k * 2)) % 5) - 2, x1 = x0 * 1.32 + ((hid >>> (k + 3)) % 7) - 3;
              return (
                <g key={`sf${k}`}>
                  <path d={`M ${x0} 40 Q ${(x0 + x1) / 2 + 3} 76 ${x1} 112`} fill="none" stroke="#1B1030" strokeOpacity="0.17" strokeWidth="3.4" strokeLinecap="round" />
                  <path d={`M ${x0 + 3.4} 40 Q ${(x0 + x1) / 2 + 6.4} 76 ${x1 + 3.4} 112`} fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              );
            })}
            <path d="M -58 108 Q 0 122 58 108" fill="none" stroke="#2B1B20" strokeOpacity="0.5" strokeWidth="1.7" strokeDasharray="5 3.5" />
            <path d="M -60 112 Q 0 128 60 112" fill="none" stroke="#1B1030" strokeOpacity="0.18" strokeWidth="5" />
          </g>
        )}
        {outfit === "cuirass" && [-36, -18, 0, 18, 36].map((x, i) => (
          <rect key={i} x={x - 8} y="44" width="16" height="32" rx="5" fill="#C29538" stroke={INK} strokeWidth={M ? 2.0 : 3} />
        ))}
        </g>

        </>)}
        {show("armB") && layer === "all" && M && (() => {
          const a = mikoArm(-1);
          return renderLimb2D(a.S, a.E, a.W, 23, armFillC, armFillC, gPose.hideL ? 0 : 11.5);
        })()}
        {show("torso") && (<>
        {M && (
          <g>{/* short thin neck, hidden behind the head chin + torso shoulders */}
            <path d="M -8 -84 L -8 -56 L 8 -56 L 8 -84 Z" fill="#F4EEF2" />
            <path d="M -8 -80 L -8 -60 M 8 -80 L 8 -60" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M 4 -80 L 4 -60" stroke="#CDBFD6" strokeOpacity="0.7" strokeWidth="4" />
          </g>
        )}
        <g transform={M ? "scale(1.02 1.136)" : undefined}>
        {/* torso (clipped garment + cel shading) */}
        <g clipPath={`url(#${clipTorsoId})`}>
          <rect x="-44" y="-58" width="88" height="118" rx={M ? 20 : 44} fill={shirt} />

          {outfit === "tunic" && (
            <>
              {trim === "sash" && <path d="M -28 -58 L 28 60 L 42 54 L -12 -58 Z" fill={accent} stroke={INK} strokeWidth={M ? 2.0 : 2.8} />}
              {trim === "clavi" && (<>
                <rect x="-19" y="-58" width="11" height="118" fill={accent} stroke={INK} strokeWidth={M ? 1.8 : 2.2} />
                <rect x="8" y="-58" width="11" height="118" fill={accent} stroke={INK} strokeWidth={M ? 1.8 : 2.2} />
              </>)}
              {trim === "collar" && <path d="M -22 -58 Q 0 -30 22 -58" fill={accent} stroke={INK} strokeWidth={M ? 2.0 : 2.6} />}
              <path d="M -44 8 Q 0 26 44 8" fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth={M ? 2.2 : 3.4} />
              <rect x="-44" y="14" width="88" height="13" fill="#683C1C" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              <rect x="-11" y="12" width="22" height="17" rx="3" fill="#ECBC3E" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              <path d="M -16 -58 L 0 -38 L 16 -58" fill="none" stroke={INK} strokeWidth={M ? 2.0 : 2.8} strokeLinejoin="round" />
            </>
          )}
          {outfit === "stola" && (
            <>
              <path d="M -16 -58 L 0 -34 L 16 -58 Z" fill="#F6E7CF" stroke={INK} strokeWidth={M ? 2.0 : 2.6} />
              <path d="M -44 -36 Q -6 -14 44 24 L 44 44 Q -6 10 -44 -12 Z" fill={accent} stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              <path d="M -30 -20 L -22 -2 M -12 -8 L -4 8 M 6 4 L 14 20" stroke="#000" strokeOpacity="0.22" strokeWidth={M ? 1.8 : 2.6} />
              <rect x="-44" y="2" width="88" height="7" fill={GOLD} stroke={INK} strokeWidth={M ? 1.8 : 2.4} />
              <circle cx="-30" cy="-46" r="5" fill={GOLD} stroke={INK} strokeWidth={M ? 1.8 : 2.2} />
              <circle cx="30" cy="-46" r="5" fill={GOLD} stroke={INK} strokeWidth={M ? 1.8 : 2.2} />
            </>
          )}
          {outfit === "toga" && (
            <>
              <path d="M -34 -58 Q 0 -26 44 30 L 44 54 Q -6 6 -48 -40 Z" fill="#E6E0F2" stroke={INK} strokeWidth={M ? 2.0 : 3} strokeLinejoin="round" />
              <path d="M -48 -40 Q -6 6 44 54" fill="none" stroke={accent} strokeWidth="7" />
              <path d="M -20 -30 Q 4 -10 22 10 M -6 -40 Q 14 -22 34 -2" fill="none" stroke="#8A7FA8" strokeOpacity="0.5" strokeWidth={M ? 2.0 : 2.6} />
              <path d="M -20 -58 L 0 -40 L 20 -58" fill="none" stroke={INK} strokeWidth={M ? 2.0 : 2.6} />
            </>
          )}
          {outfit === "cuirass" && (
            <>
              <rect x="-44" y="-58" width="88" height="118" fill="#D6A64E" />
              <path d="M -2 -50 Q -26 -34 -22 -12 Q -8 -6 -2 -12 Z M 2 -50 Q 26 -34 22 -12 Q 8 -6 2 -12 Z" fill="#E7BE62" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              <path d="M 0 -12 L 0 44" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              {[2, 20, 38].map((y, i) => <path key={i} d={`M -40 ${y} Q 0 ${y + 8} 40 ${y}`} fill="none" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />)}
              <rect x="-44" y="44" width="88" height="11" fill="#683C1C" stroke={INK} strokeWidth={M ? 2.0 : 2.6} />
              <circle cx="0" cy="50" r="7" fill={GOLD} stroke={INK} strokeWidth={M ? 1.8 : 2.4} />
              <path d="M -40 -38 L -30 -58 M 40 -38 L 30 -58" stroke="#FFF3D4" strokeOpacity="0.5" strokeWidth={M ? 2.2 : 3} />
            </>
          )}
          {outfit === "apron" && (
            <>
              <path d="M -22 -34 L 22 -34 L 32 62 L -32 62 Z" fill={accent} stroke={INK} strokeWidth={M ? 2.0 : 3} strokeLinejoin="round" />
              <path d="M -22 -34 L -30 -58 M 22 -34 L 30 -58" stroke={INK} strokeWidth={M ? 2.2 : 3.4} />
              <rect x="-16" y="16" width="32" height="20" rx="4" fill="none" stroke={INK} strokeWidth={M ? 1.8 : 2.4} />
              <path d="M -6 -8 Q 2 -14 8 -6 Q 4 2 -4 0 Z" fill="#C9462E" opacity="0.7" />
              <path d="M -32 8 L 32 8" stroke="#8A6B4B" strokeWidth="4" />
              <path d="M 0 8 L -8 22 M 0 8 L 8 22" stroke="#8A6B4B" strokeWidth="4" strokeLinecap="round" />
            </>
          )}
          {outfit === "robe" && (
            <>
              <path d="M -18 -58 L 0 -6 L 18 -58 Z" fill="#2E6B52" stroke={INK} strokeWidth={M ? 2.0 : 2.8} strokeLinejoin="round" />
              <path d="M -22 -20 L -26 60 M 0 -10 L 0 60 M 22 -20 L 26 60" stroke="#000" strokeOpacity="0.3" strokeWidth={M ? 2.2 : 3.2} />
              <path d="M -44 14 Q 0 24 44 14" fill="none" stroke="#C9A86A" strokeWidth="5" />
              <circle cx="14" cy="22" r="4" fill="#C9A86A" stroke={INK} strokeWidth="2" />
            </>
          )}

          {pattern === "meander" && [0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M ${-42 + i * 13} 50 h 9 v -8 h -5 v 4`} fill="none" stroke={outfit === "stola" ? "#FFF3D4" : accent} strokeWidth={M ? 2.0 : 2.6} />
          ))}
          {pattern === "stripes" && [-30, -14, 2, 18, 34].map((x, i) => <line key={i} x1={x} y1="-50" x2={x} y2="56" stroke="#FFF3D4" strokeOpacity="0.45" strokeWidth="4" />)}
          {pattern === "dots" && [[-24, -10], [0, 4], [24, -10], [-12, 28], [14, 30], [-30, 40], [30, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.6" fill={accent} />)}

          {M ? (<>
            <ellipse cx="44" cy="10" rx="30" ry="76" fill="#2A1840" opacity="0.24" />
            {!(outfit === "stola" || outfit === "toga" || outfit === "robe") && <ellipse cx="22" cy="48" rx="70" ry="26" fill="#2A1840" opacity="0.20" />}
            <path d="M -30 -46 Q -48 -2 -34 36 Q -41 -2 -30 -46 Z" fill="#FFF6DD" opacity="0.12" />
            <path d="M 10 -56 Q 34 -52 44 -36 Q 28 -46 8 -50 Z" fill="#FFF6DD" opacity="0.10" />
          </>) : <ellipse cx="-38" cy="4" rx="34" ry="70" fill="#000000" opacity="0.16" />}
          {!M && <ellipse cx="38" cy="-4" rx="18" ry="52" fill="#FFF3D4" opacity="0.24" />}
          {!M && <rect x="-44" y="-58" width="88" height="118" fill={`url(#lg-${characterId}-${uid})`} />}
          {!M && [0, 1, 2, 3].map((k) => {
            const x = -27 + k * 18 + ((hid >>> (k * 3)) % 5) - 2, dx = ((hid >>> (k + 5)) % 9) - 4;
            return (
              <g key={`f${k}`}>
                <path d={`M ${x} -34 Q ${x + dx} 8 ${x + dx * 0.4} 58`} fill="none" stroke="#1B1030" strokeOpacity="0.15" strokeWidth="3.2" strokeLinecap="round" />
                <path d={`M ${x + 3.2} -34 Q ${x + dx + 3.2} 8 ${x + dx * 0.4 + 3.2} 58`} fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            );
          })}
          {!M && <path d="M -42 51 Q 0 60 42 51" fill="none" stroke="#2B1B20" strokeOpacity="0.5" strokeWidth="1.6" strokeDasharray="4 3" />}
          <path d="M -30 -50 Q -22 -44 -14 -52 M 14 -52 Q 22 -44 30 -50" fill="none" stroke="#FFFFFF" strokeOpacity={M ? 0.14 : 0.35} strokeWidth="2.2" strokeLinecap="round" />
          {!M && <rect x="-44" y="-58" width="88" height="118" filter={`url(#grain-${characterId}-${uid})`} opacity="0.5" />}
        </g>
        {M && (outfit === "stola" || outfit === "toga" || outfit === "robe") ? (
          <path d="M -44 34 L -44 -38 A 20 20 0 0 1 -24 -58 L 24 -58 A 20 20 0 0 1 44 -38 L 44 34" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        ) : (
          <path d={brushRing(roundRectPts(-44, -58, 88, 118, M ? 20 : 44), M ? 2.1 : 3.2, M ? 0.8 : 5.4, hid % 9, !M)} fill={INK} fillRule="evenodd" />
        )}
        </g>
        {collar && (
          <g>
            <path d="M -23 -36 Q 0 -12 23 -36" fill="none" stroke={INK} strokeWidth={M ? 8 : 13} strokeLinecap="round" />
            <path d="M -23 -36 Q 0 -12 23 -36" fill="none" stroke="#D3A04A" strokeWidth={M ? 4.8 : 8} strokeLinecap="round" />
            <circle cx="0" cy="-13" r={M ? 7.5 : 9} fill="#D3A04A" stroke={INK} strokeWidth={M ? 2.2 : 4} />
            <path d="M -3.5 -15.5 h 7 M -3.5 -11 h 7" stroke={INK} strokeWidth={M ? 1.8 : 2.4} strokeLinecap="round" />
          </g>
        )}

        </>)}
        {show("armF") && layer === "all" && M && (() => {
          const a = mikoArm(1);
          return (<g>{renderLimb2D(a.S, a.E, a.W, 23, armFillC, armFillC, gPose.hideR ? 0 : 11.5)}
            {gPose.hideR && <path d={`M ${a.W[0] - 11} ${a.W[1] - 4} Q ${a.W[0]} ${a.W[1] + 3} ${a.W[0] + 11} ${a.W[1] - 4}`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />}</g>);
        })()}
        {show("head") && (<>
        {/* head */}
        <g transform={`translate(0, ${M ? -121 : -84}) rotate(${layer === "all" ? pose.headTiltDeg + talkNod : 0}) scale(${M ? 1.12 : 1})`}>
          {!M && [-1, 1].map((sd) => (
            <g key={`ear${sd}`}>
              <ellipse cx={sd * (hx - 1)} cy="-2" rx="8.5" ry="11.5" fill={skin} stroke={INK} strokeWidth="4" />
              <path d={`M ${sd * (hx - 1)} -7 Q ${sd * (hx + 3)} -2 ${sd * (hx - 1)} 4`} fill="none" stroke={INK} strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ))}
          {/* warm gold rim glow + crescent hugging ONLY the lit upper-left side (up to ~4% D), zero gap */}
          {M && (<>
            <path d="M 13.0 -54.5 A 50.2 50.2 0 0 0 -45.5 15.2 A 46.81 46.81 0 0 1 13.0 -54.5 Z" fill="#F6B84E" opacity="0.34" />
            <path d="M 13.0 -54.5 A 50.2 50.2 0 0 0 -45.5 15.2 A 47.78 47.78 0 0 1 13.0 -54.5 Z" fill="#F6B84E" opacity="0.96" />
          </>)}
          <g clipPath={`url(#${clipHeadId})`}>
            <path d={HG.full} fill={M ? `url(#hgrad-${characterId}-${uid})` : skin} />
            {!M && (<>
              <ellipse cx="-50" cy="14" rx="30" ry="50" fill="#E3D9DD" opacity="0.55" />
              <ellipse cx="-46" cy="18" rx="20" ry="40" fill="#D6CAD1" opacity="0.45" />
              <ellipse cx="32" cy="-24" rx="22" ry="26" fill="#FFFFFF" opacity="0.45" />
            </>)}
          </g>
          <path d={brushRing(HG.pts, M ? 1.1 : 3.4, M ? 2.2 : 5.6, hid % 11, !M)} fill={INK} fillRule="evenodd" />

          <Hair style={hairStyle} c={hairC} accent={accent} miko={M} />

          <g transform={`translate(${3.5 + turn * (M ? 17 : 11)},${M ? 5 : 0}) scale(${1 - Math.abs(turn) * 0.14},1)`}>
          {/* eyes */}
          {isShock ? (
            M ? (<>
              <ellipse cx={-T.gap} cy="-8" rx="5.8" ry="8.6" fill={INK} /><ellipse cx={T.gap} cy="-8" rx="5.8" ry="8.6" fill={INK} />
              <circle cx={-T.gap + 2.0} cy="-11.4" r="2.1" fill="#FFFFFF" /><circle cx={T.gap + 2.0} cy="-11.4" r="2.1" fill="#FFFFFF" />
            </>) : T.shock === 0 ? (<>
              <ellipse cx={-T.gap} cy="-7" rx="11" ry="13" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" /><circle cx={-T.gap} cy="-7" r="3" fill={INK} />
              <ellipse cx={T.gap} cy="-7" rx="11" ry="13" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" /><circle cx={T.gap} cy="-7" r="3" fill={INK} />
            </>) : T.shock === 1 ? (<>
              <circle cx={-T.gap} cy="-6" r="7" fill={INK} /><circle cx={T.gap} cy="-6" r="7" fill={INK} />
              <circle cx={-T.gap + 2} cy="-9" r="2.2" fill="#FFFFFF" /><circle cx={T.gap + 2} cy="-9" r="2.2" fill="#FFFFFF" />
            </>) : T.shock === 2 ? (<>
              <circle cx={-T.gap - 1} cy="-8" r="12.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><circle cx={-T.gap - 5} cy="-8" r="4" fill={INK} />
              <circle cx={T.gap + 1} cy="-8" r="12.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><circle cx={T.gap - 3} cy="-8" r="4" fill={INK} />
            </>) : T.shock === 3 ? (<>
              <ellipse cx={-T.gap} cy="-6" rx="8" ry="15" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><ellipse cx={-T.gap} cy="-2" rx="3.4" ry="5" fill={INK} />
              <ellipse cx={T.gap} cy="-6" rx="8" ry="15" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" /><ellipse cx={T.gap} cy="-2" rx="3.4" ry="5" fill={INK} />
            </>) : (<>
              <path d={`M ${-T.gap - 9} -14 L ${-T.gap + 6} -7 L ${-T.gap - 9} 0`} fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M ${T.gap + 9} -14 L ${T.gap - 6} -7 L ${T.gap + 9} 0`} fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
            </>)
          ) : isHappy ? (
            M ? (<>
              <ellipse cx={-T.gap} cy="-8" rx="5.5" ry="7.8" fill={INK} /><circle cx={-T.gap + 1.9} cy="-11.0" r="1.9" fill="#FFFFFF" />
              <ellipse cx={T.gap} cy="-8" rx="5.5" ry="7.8" fill={INK} /><circle cx={T.gap + 1.9} cy="-11.0" r="1.9" fill="#FFFFFF" />
            </>) : T.happy === 0 ? (<>
              <path d={`M ${-T.gap - 8} -6 Q ${-T.gap} -17 ${-T.gap + 8} -6`} fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
              <path d={`M ${T.gap - 8} -6 Q ${T.gap} -17 ${T.gap + 8} -6`} fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
            </>) : T.happy === 1 ? (<>
              <path d={`M ${-T.gap - 7} -9 Q ${-T.gap} -3 ${-T.gap + 7} -9`} fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
              <path d={`M ${T.gap - 7} -9 Q ${T.gap} -3 ${T.gap + 7} -9`} fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
            </>) : (<>
              <ellipse cx={-T.gap} cy="-7" rx="6" ry="8.5" fill={INK} /><circle cx={-T.gap + 2} cy="-10" r="2.2" fill="#fff" />
              <ellipse cx={T.gap} cy="-7" rx="6" ry="8.5" fill={INK} /><circle cx={T.gap + 2} cy="-10" r="2.2" fill="#fff" />
            </>)
          ) : (
            <>
              <g clipPath={hasHalfLid ? `url(#${clipLidId})` : undefined}>
                <ellipse cx={-T.gap} cy={M ? -8 : -7} rx={T.eyeRx} ry={isBlinking ? 1.0 : 7.8 * T.eyeRy * pose.eyeScaleY} fill={INK} />
                <ellipse cx={T.gap} cy={M ? -8 : -7} rx={T.eyeRx} ry={isBlinking ? 1.0 : 7.8 * T.eyeRy * pose.eyeScaleY} fill={INK} />
                {!isBlinking && !M && <><circle cx={-T.gap + 1.7} cy={-9.6} r="1.7" fill="#FFFFFF" opacity="0.92" /><circle cx={T.gap + 1.7} cy={-9.6} r="1.7" fill="#FFFFFF" opacity="0.92" /></>}
                {!isBlinking && M && <><circle cx={-T.gap + T.eyeRx * 0.35} cy={hasHalfLid ? yLid + 2.4 : -8 - 7.8 * T.eyeRy * pose.eyeScaleY * 0.40} r="1.8" fill="#FFFFFF" /><circle cx={T.gap + T.eyeRx * 0.35} cy={hasHalfLid ? yLid + 2.4 : -8 - 7.8 * T.eyeRy * pose.eyeScaleY * 0.40} r="1.8" fill="#FFFFFF" /></>}
              </g>
              {hasHalfLid && [-1, 1].map((sd) => (
                <line key={`mlid${sd}`} x1={sd * T.gap - T.eyeRx - 1.6} x2={sd * T.gap + T.eyeRx + 1.6} y1={yLid} y2={yLid} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
              ))}
              {!M && [-1, 1].map((sd) => (
                <path key={`lid${sd}`} d={`M ${sd * T.gap - T.eyeRx - 2.6} -8.5 Q ${sd * T.gap} ${-18 + (1 - pose.eyeScaleY) * 22} ${sd * T.gap + T.eyeRx + 2.6} -8.5`} fill="none" stroke={INK} strokeWidth="2.7" strokeLinecap="round" />
              ))}
              {isSkeptical && !M && (
                <>
                  <line x1="-25" y1="-11" x2="-7" y2="-11" stroke={INK} strokeWidth="3.8" />
                  <line x1="7" y1="-11" x2="25" y2="-11" stroke={INK} strokeWidth="3.8" />
                </>
              )}
            </>
          )}
          {facial === "eyebags" && (
            <>
              <path d="M -24 4 Q -16 10 -8 4 M 8 4 Q 16 10 24 4" fill="none" stroke="#6B6470" strokeWidth={M ? 1.8 : 2.6} strokeLinecap="round" />
            </>
          )}

          {/* brows */}
          {(() => {
            const effBrowLiftL = M ? Math.min(2.5, browLiftL) : browLiftL;
            const effBrowLiftR = M ? Math.min(2.5, browLiftR) : browLiftR;
            const byL = M ? Math.max(-27, -24.5 + T.browY * 0.35 - effBrowLiftL) : -23 + T.browY - browLiftL;
            const byR = M ? Math.max(-27, -24.5 + T.browY * 0.35 - effBrowLiftR) : -23 + T.browY - browLiftR;
            const brow = (cx: number, y: number, side: number, deg: number) => {
              const half = T.browLen * 0.58, th = T.browW * 1.8, arch = 3.4;
              const x1 = cx - half, x2 = cx + half;
              // outer end sags slightly, inner end rises: a real brow arc, filled & tapered at both ends
              const yi = y - 0.4 * side * 0, yo = y + 1.6;
              const xi = side < 0 ? x2 : x1, xo = side < 0 ? x1 : x2;
              const d = `M ${xo} ${yo} Q ${cx} ${y - arch * 2 - 0.5} ${xi} ${yi} Q ${cx} ${y - arch * 2 + th} ${xo} ${yo} Z`;
              return <path d={d} fill={INK} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" transform={`rotate(${deg}, ${cx}, ${y})`} />;
            };
            return M ? (<>
              {brow(-T.gap, byL, -1, pose.browLeftDeg + T.browTilt)}
              {brow(T.gap, byR, 1, pose.browRightDeg + T.browTilt)}
            </>) : (<>
              <line x1={-T.gap - T.browLen / 2} y1={byL} x2={-T.gap + T.browLen / 2} y2={byL} stroke={INK} strokeWidth={T.browW} strokeLinecap="round" transform={`rotate(${pose.browLeftDeg + T.browTilt}, ${-T.gap}, ${byL})`} />
              <line x1={T.gap - T.browLen / 2} y1={byR} x2={T.gap + T.browLen / 2} y2={byR} stroke={INK} strokeWidth={T.browW} strokeLinecap="round" transform={`rotate(${pose.browRightDeg + T.browTilt}, ${T.gap}, ${byR})`} />
            </>);
          })()}

          {/* nose (per-character shape) */}
          {!M && pick(23, 4) === 0 && <path d="M 1 -2 Q 7 5 0 9" fill="none" stroke={INK} strokeOpacity="0.8" strokeWidth="2.8" strokeLinecap="round" />}
          {!M && pick(23, 4) === 1 && <path d="M -3 6 Q 0 10 4 6" fill="none" stroke={INK} strokeOpacity="0.8" strokeWidth="2.8" strokeLinecap="round" />}
          {!M && pick(23, 4) === 2 && <path d="M 2 -5 Q 9 6 0 11" fill="none" stroke={INK} strokeOpacity="0.8" strokeWidth="2.8" strokeLinecap="round" />}
          {!M && pick(23, 4) === 3 && <ellipse cx="1" cy="6" rx="3.4" ry="2.6" fill="#E9B7A8" stroke={INK} strokeOpacity="0.8" strokeWidth="2.2" />}

          {/* mouth */}
          <g transform={M ? "translate(0,-1) scale(0.72)" : undefined}>
          {isAngry ? (
            M ? <path d="M -11 19 Q 0 13 11 19" fill="none" stroke={INK} strokeWidth="2.7" strokeLinecap="round" />
              : <rect x="-15" y="10" width="30" height="12" rx="5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
          ) : isShock && M ? (
            <ellipse cx="0" cy="17" rx="5.2" ry="6.8" fill="#3A1218" stroke={INK} strokeWidth="2.6" />
          ) : isShock && T.shock === 1 ? (
            <ellipse cx="0" cy="16" rx="6" ry="9" fill="#3A1218" stroke={INK} strokeWidth="3.4" />
          ) : isShock && T.shock === 3 ? (
            <path d="M -14 14 Q -7 8 0 14 Q 7 20 14 14" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          ) : isShock && T.shock === 4 ? (
            <g><path d="M -18 6 L 18 6 L 14 26 L -14 26 Z" fill="#3A1218" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" /><rect x="-13" y="7" width="26" height="5" fill="#FFFFFF" /></g>
          ) : isShock || viseme === "open" ? (
            <g transform={`scale(${T.mouthS}) translate(0 ${T.mouthY})`}>
              <path d="M -16 8 L 16 8 C 16 26, -16 26, -16 8 Z" fill="#3A1218" stroke={INK} strokeWidth="3.4" />
              <rect x="-12" y="9" width="24" height="5" rx="2" fill="#FFFFFF" />
              <ellipse cx="0" cy="21" rx="8" ry="4" fill="#EC5C72" />
            </g>
          ) : viseme === "mid" ? (
            <rect x="-12" y="10" width="24" height="10" rx="5" fill="#3A1218" stroke={INK} strokeWidth="3.2" />
          ) : viseme === "o" ? (
            <ellipse cx="0" cy="16" rx="8" ry="10" fill="#3A1218" stroke={INK} strokeWidth="3.4" />
          ) : (
            <path d={CLOSED_MOUTH[emotion] || CLOSED_MOUTH.neutral} fill="none" stroke={INK} strokeWidth={M ? 2.7 : 4} strokeLinecap="round" strokeLinejoin="round" />
          )}
          </g>
          {pose.showBlush && (<><ellipse cx={M ? -26 : -34} cy={M ? 5 : 8} rx={M ? 7.5 : 9} ry={M ? 4.2 : 5} fill="#F27C8C" opacity="0.50" /><ellipse cx={M ? 26 : 34} cy={M ? 5 : 8} rx={M ? 7.5 : 9} ry={M ? 4.2 : 5} fill="#F27C8C" opacity="0.50" /></>)}

          {/* facial hair (over mouth) */}
          <g transform={M ? "translate(0,-6) scale(0.78)" : undefined}>
          {facial === "mustache" && <path d="M -22 8 Q -12 0 0 7 Q 12 0 22 8 Q 12 14 0 10 Q -12 14 -22 8 Z" fill={hairC} stroke={INK} strokeWidth={M ? 1.8 : 2.6} strokeLinejoin="round" />}
          {facial === "goatee" && <path d="M -8 24 Q 0 46 8 24 Q 0 30 -8 24 Z" fill={hairC} stroke={INK} strokeWidth={M ? 1.8 : 2.6} strokeLinejoin="round" />}
          {facial === "stubble" && [[-20, 18], [-12, 26], [0, 30], [12, 26], [20, 18], [-6, 22], [6, 22], [-26, 10], [26, 10]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={M ? 1.3 : 1.5} fill="#5A5560" />)}
          </g>

          </g>
          {pose.showSweatDrop && (
            <g transform="translate(38, -26)">
              <path d="M 0 -13 C 9 0, 9 11, 0 11 C -9 11, -9 0, 0 -13 Z" fill="#8EE0FF" stroke={INK} strokeWidth={M ? 2.0 : 2.8} />
              <circle cx="-2.5" cy="1" r="2" fill="#FFFFFF" />
            </g>
          )}
        </g>
        </>)}
      </g>
    </svg>
  );
};
