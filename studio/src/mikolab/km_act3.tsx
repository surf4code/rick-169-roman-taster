import React from "react";
import { shipSea } from "./km_act1";
import { MikoHead, Beard } from "./chars";
import { Baby, RomanHair } from "./roman";
import { Scene, project, CAST, INK, Beat, Frame } from "./engine";
import { SetCam } from "./sets";
import { TudorFigure } from "./tudorchars";

/** King's Mistress - Acts 3-6 + epilogue (lines 72-206). */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
Object.assign(CAST, {
  ELIZABETH_I: { h: 1.6, speaker: "ELIZABETH_I", fig: { outfit: "gown", build: 0.95, color: ["#F2ECE2", "#D8D0C4"], accent: "#D8AC3C", under: "#C8202A", hair: "crown", hairColor: "#C8501A", backHair: "#C8501A", pendant: "+", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY } } },
  CATHERINE_CAREY: { h: 1.56, fig: { outfit: "gown", build: 0.9, color: ["#C8506A", "#A83E58"], accent: "#E8C878", under: "#F2D8C8", hair: "frenchhood", hairColor: "#9A4E2A", backHair: "#9A4E2A", head: { eyes: "lash", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } } },
  HENRY_CAREY: { h: 1.8, fig: { outfit: "doublet", build: 1.05, color: ["#5A6070", "#4A5060"], accent: "#D8AC3C", legs: "#2a2a34", hair: "feathercap", hairColor: "#9A4E2A", head: { eyes: "half", brows: "flat", mouth: "smile", curl: false, shape: "box", under: <Beard color="#9A4E2A" seed={13} />, light: SKIN } } },
  SHAKESPEARE: { h: 1.72, fig: { outfit: "doublet", build: 1.0, color: ["#2a2a34", "#1e1e28"], accent: "#E8DCCC", legs: "#2a2a34", hair: "none", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "egg", under: <Beard color="#5a3a2a" seed={17} />, light: SKIN } } },
  STABLEBOY: { h: 1.4, fig: { outfit: "doublet", build: 0.9, color: ["#7A6A4A", "#62553a"], accent: "#B89060", legs: "#4A4A3A", hair: "soldiercap", hairColor: "#4A3020", head: { eyes: "open", brows: "raised", mouth: "grin", curl: false, shape: "round", light: SKIN } } },
});
const T_ = (x: number, y: number, s: string, size: number, a: number) => a > 0 ? <text x={x} y={y} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={size} fill="#FFFEFC" opacity={a} filter="url(#eGlow)">{s}</text> : null;
const list = (items: string[], x = 980) => (t: number, _c: SetCam, ctx: { dur: number }) => <g>{items.map((w, k) => <g key={w}>{T_(x > 640 ? 1230 - (("- " + w).length * 12) : 60 + (("- " + w).length * 12), 100 + k * 50, "- " + w, 40, ss((t - (k / items.length) * ctx.dur * 0.85) / 0.15))}</g>)}</g>;
const close = (a: string, side?: number): Frame => ({ kind: "close", a, side });
const HALL: SetCam = { pos: [0, 2.3, 10.5], look: [0, 1.6, 0], fov: 42 };
const ROOM: SetCam = { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 };
const BED: SetCam = { pos: [-2.3, 1.75, 3.25], look: [-2.3, 1.05, 0.55], fov: 38 };
const headOnPillow = (cam: SetCam, x: number, p: Partial<React.ComponentProps<typeof MikoHead>>) => { const q = project(cam, [x, 1.19, 0.66]); return <g transform={`translate(${q.x} ${q.y})`}><MikoHead cx={0} cy={0} r={q.ppu * 0.2} brows="flat" mouth="flat" curl={false} light={SKIN} {...p} /></g>; };
/** 2D horse (Miko flat style) with a rider drawn from the cast */
export const Horse: React.FC<{ x: number; y: number; s: number; t: number; rider?: string; riderExpr?: Record<string, unknown> }> = ({ x, y, s, t, rider, riderExpr }) => {
  const step = Math.sin(t * 6) * 6, bob = Math.abs(Math.sin(t * 6)) * 4;
  const R = rider && CAST[rider] ? CAST[rider] : null;
  // the rider SITS: hips on the saddle, the horse's body drawn over her lower half, her skirt draped over the flank
  const riderFig = R && <g transform={`translate(0 ${-100 - bob}) translate(-640 -462)`}><TudorFigure cx={640} cy={340} r={42} {...R.fig} head={{ ...R.fig.head, ...(riderExpr ?? {}) }} legs={R.fig.color[0]} armL={[[612, 397], [600, 432], [655, 452]]} armR={[[668, 397], [690, 432], [715, 450]]} /></g>;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {riderFig}
      <g transform="scale(1.5)">
        {[[-70, step], [-40, -step], [55, -step], [85, step]].map(([lx, d], k) => <path key={k} d={`M ${lx} 0 L ${lx + d} 95`} stroke={INK} strokeWidth={34} strokeLinecap="round" />)}
        {[[-70, step], [-40, -step], [55, -step], [85, step]].map(([lx, d], k) => <path key={"i" + k} d={`M ${lx} 0 L ${lx + d} 92`} stroke="#8a6a4a" strokeWidth={22} strokeLinecap="round" />)}
        <ellipse cx={0} cy={-10} rx={115} ry={55} fill="#9a7a5a" stroke={INK} strokeWidth={6} />
        <path d="M 95 -40 C 120 -90 140 -120 165 -125 L 190 -95 C 170 -85 150 -60 130 -20 Z" fill="#9a7a5a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <ellipse cx={185} cy={-110} rx={36} ry={22} fill="#9a7a5a" stroke={INK} strokeWidth={6} transform="rotate(25 185 -110)" />
        <path d="M 150 -135 L 160 -160 L 170 -132" fill="#9a7a5a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={180} cy={-118} r={5} fill={INK} />
        <path d="M 92 -52 C 108 -95 130 -128 160 -140 L 168 -128 C 140 -112 122 -82 112 -40 Z" fill="#3a2a1a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M -112 -20 C -150 0 -150 40 -140 60" fill="none" stroke="#3a2a1a" strokeWidth={16} strokeLinecap="round" />
        <path d="M -42 -64 Q 0 -80 44 -64 L 36 -22 L -36 -22 Z" fill="#6a3a2a" stroke={INK} strokeWidth={5} />
        {R && <path d={`M -34 ${-66 - bob / 1.5} Q -48 0 -26 30 Q 8 40 40 28 Q 50 -10 32 ${-66 - bob / 1.5} Z`} fill={R.fig.color[0]} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
        {R && <path d={`M -26 30 Q 8 40 40 28`} fill="none" stroke={R.fig.accent ?? "#E8C878"} strokeWidth={4} />}
        <path d={`M 175 -100 Q 120 -80 ${R ? 52 : 60} ${R ? -88 - bob / 1.7 : -40}`} fill="none" stroke="#2a1a14" strokeWidth={3} />
      </g>
    </g>
  );
};
const Letter: React.FC<{ x: number; y: number; t: number; lines: string[] }> = ({ x, y, t, lines }) => {
  const a = ss(t / 0.3);
  return <g transform={`translate(${x} ${y}) rotate(-4) scale(${0.85 + 0.15 * a})`} opacity={a}>
    <rect x={-170} y={-120} width={340} height={240} rx={8} fill="#F2E6C8" stroke={INK} strokeWidth={6} />
    {lines.map((l, k) => <text key={k} x={-140} y={-70 + k * 44} fontFamily="Georgia, serif" fontStyle="italic" fontSize={28} fill="#3a2418">{l.slice(0, Math.max(0, Math.floor((t * 22) - k * 14)))}</text>)}
  </g>;
};

const S = (id: string, set: Scene["set"], wide: SetCam, actors: Scene["actors"], beats: Beat[], extra: Partial<Scene> = {}): Scene => ({ id, set, wide, actors, beats, ...extra });

export const ACT3: Scene[] = [
  // --------------------------------------------------------------- Queen Catherine (72-77)
  S("catherine", "chapel", { pos: [0, 1.8, 9.5], look: [0, 1.4, 1], fov: 42 },
    [{ id: "cat", cast: "CATHERINE", at: [0, 0, 2.6], expr: "flat" }, { id: "mary", cast: "MARY", at: [1.3, 0, 3.6], turn: -0.3, expr: "worried" }, { id: "l1", cast: "COURTIER_C", at: [-1.3, 0, 3.4], turn: 0.3, expr: "flat" }],
    [{ line: 76, frame: { kind: "wide" }, word: { text: "QUEEN CATHERINE OF ARAGON", y: 150, size: 46, at: 0.5 } },
     { line: 77, act: { cat: "pray" },  frame: close("cat"), overlay: list(["PRAYS ALL DAY", "SCRATCHY SHIRT"]) },
     { line: 78, frame: { kind: "ots", a: "cat", over: "mary" } }, { line: 79, frame: close("mary", 0.3), expr: { mary: "worried" } },
     { line: 80, act: { cat: "point_up" },  frame: close("cat"), move: "punch", word: { text: "5 AM", y: 160, size: 70, at: 0.5 } }]),
  S("fastsale", "room", ROOM, [{ id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "smug" }],
    [{ line: 81, frame: close("dad", -0.3), word: { text: "HARD TO SELL", y: 160, size: 60, at: 0.4 } }]),
  // --------------------------------------------------------------- the Carey wedding (78-84)
  S("wedding2", "hall_en", HALL,
    [{ id: "carey", cast: "CAREY", at: [0.5, 0, 3.4], turn: -0.3, expr: "worried" }, { id: "mary", cast: "MARY", at: [-0.5, 0, 3.4], turn: 0.3, expr: "flat" },
     { id: "king", cast: "HENRY", at: [2.6, 0, 2.4], turn: -0.5, expr: "smug" }, { id: "dad", cast: "THOMAS", at: [-2.4, 0, 2.6], turn: 0.4, expr: "happy" }],
    [{ line: 82, act: { mary: "curtsy", carey: "bow", king: "toast", dad: "clap" },  frame: { kind: "wide" }, label: "FEBRUARY 1520", word: { text: "WILLIAM CAREY", y: 150, size: 56, at: 0.6 } },
     { line: 83, frame: close("carey", -0.3), overlay: list(["YOUNG", "POLITE", "THE KING'S COUSIN"]) },
     { line: 84, frame: { kind: "ots", a: "carey", over: "mary" } }, { line: 85, frame: { kind: "ots", a: "mary", over: "carey" }, expr: { mary: "smug" } },
     { line: 86, frame: close("carey"), expr: { carey: "happy" }, move: "punch" },
     { line: 87, act: { king: "give" },  frame: close("king", -0.2), expr: { king: "grin" }, word: { text: "6s 8d", y: 160, size: 80, at: 0.6 } },
     { line: 88, act: { king: "toast" },  frame: close("king"), expr: { king: "smug" }, word: { text: "= ONE GOOD COW", y: 160, size: 54, at: 0.1 } },
     { line: 88, at: 0.55, frame: { kind: "two", a: "king", b: "mary" }, expr: { mary: "worried" }, move: "static" }],
    { setProps: { table: true }, extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 100 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 101 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 102 }] }),

  S("chateau", "hall_en", HALL,
    [{ id: "anne", cast: "ANNE", at: [-1.2, 0, 3.4], turn: 0.2, expr: "smug" }, { id: "mary", cast: "MARY", at: [1.2, 0, 3.4], turn: -0.2, expr: "happy" },
     { id: "king", cast: "HENRY", at: [3.6, 0, 4.4], turn: -0.6, expr: "grin" }, { id: "carey", cast: "CAREY", at: [-3.6, 0, 4.6], turn: 0.4, expr: "flat" }],
    [{ line: 89, act: { anne: "hips" },  frame: { kind: "wide" }, word: { text: "CHÂTEAU VERT", small: "1522", y: 150, size: 60, at: 0.4 } },
     { line: 90, frame: close("anne", 0.2), word: { text: "PERSEVERANCE", y: 160, size: 56, at: 0.6 } },
     { line: 91, act: { mary: "giggle" },  frame: close("mary", -0.2), word: { text: "KINDNESS", y: 160, size: 60, at: 0.2 } },
     { line: 91, at: 0.5, frame: close("king"), move: "punch" },
     { line: 92, act: { king: "cheer" },  frame: { kind: "two", a: "king", b: "mary" }, expr: { mary: "shock", king: "smug" } },
     { line: 93, frame: close("carey", 0.3), move: "static" }],
    { setProps: { castle: true, throne: false }, extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 105 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 106 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 107 }] }),

  S("rewards", "hall_en", HALL,
    [{ id: "carey", cast: "CAREY", at: [-1.2, 0, 3.2], turn: 0.3, expr: "happy" }, { id: "dad", cast: "THOMAS", at: [0, 0, 3.0], expr: "grin" }, { id: "george", cast: "GEORGE", at: [1.2, 0, 3.2], turn: -0.3, expr: "smug" },
     { id: "mary", cast: "MARY", at: [2.8, 0, 4.2], turn: -0.4, expr: "flat" }, { id: "anne", cast: "ANNE", at: [-2.8, 0, 4.2], turn: 0.4, expr: "smug" }],
    [{ line: 94, frame: close("carey", 0.3), word: { text: "STEPS ASIDE", y: 160, size: 60, at: 0.5 } },
     { line: 95, act: { carey: "cheer", dad: "hips" },  frame: close("carey"), overlay: list(["LAND", "MONEY", "OFFICES"]) },
     { line: 95, at: 0.6, frame: close("dad"), word: { text: "THE KING'S MONEY MAN", y: 160, size: 54, at: 0.2 } },
     { line: 96, frame: { kind: "wide" }, overlay: (t) => shipSea(t), word: { text: "THE MARY BOLEYN", small: "A WARSHIP", y: 130, size: 60 } },
     { line: 97, act: { mary: "cheeks" },  frame: close("mary"), expr: { mary: "shock" } }, { line: 98, act: { anne: "arms_crossed" },  frame: close("anne", 0.3), move: "punch" },
     { line: 99, frame: close("mary"), expr: { mary: "flat" }, overlay: list(["NO TITLE", "NO SALARY", "NO PROTECTION"]) },
     { line: 100, act: { george: "laugh" },  frame: { kind: "wide" }, overlay: (t, c, ctx) => <g>{["HUSBAND", "FATHER", "BROTHER"].map((w, k) => { const h = ctx.head(["carey", "dad", "george"][k]); return h ? <g key={w}>{T_(h.x, h.y - h.r * 2.5, w, 30, ss((t - k * 0.6) / 0.15))}</g> : null; })}</g> },
     { line: 101, frame: { kind: "cam", cam: { pos: [-1.0, 1.7, 3.3], look: [-1.0, 1.7, 0.8], fov: 30 } }, blur: 1, move: "push",
       overlay: (t, cam) => { const p = project(cam, [-1.0, 1.65, 0.8]); const f = t > 2.8 ? 0 : 1 + 0.1 * Math.sin(t * 13); return <g><rect x={p.x - 14} y={p.y} width={28} height={140} fill="#F2ECE0" stroke={INK} strokeWidth={5} />{f > 0 && <path d={`M ${p.x} ${p.y - 70 * f} Q ${p.x + 22} ${p.y - 20} ${p.x} ${p.y} Q ${p.x - 22} ${p.y - 20} ${p.x} ${p.y - 70 * f} Z`} fill="#FFC060" stroke={INK} strokeWidth={4} filter="url(#eGlow)" />}{f === 0 && <path d={`M ${p.x} ${p.y} q 10 -30 -5 -60 q -10 -20 5 -50`} fill="none" stroke="#c8c0d0" strokeWidth={6} opacity={0.7} />}</g>; } },
     { line: 102, frame: close("mary", 0.2), expr: { mary: "love" } }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 110 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 111 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 112 }] }),

  S("henry", "hall_en", HALL,
    [{ id: "king", cast: "HENRY", at: [0.6, 0, 3.2], turn: -0.3, expr: "laugh" }, { id: "mary", cast: "MARY", at: [-0.6, 0, 3.4], turn: 0.3, expr: "happy" },
     { id: "c1", cast: "COURTIER_A", at: [-2.8, 0, 2.8], turn: 0.4, expr: "worried" }, { id: "c2", cast: "COURTIER_B", at: [2.8, 0, 2.8], turn: -0.4, expr: "worried" }],
    [{ line: 103, act: { king: "laugh" },  frame: { kind: "wide" }, overlay: list(["SONGS", "JOUSTS", "WHOLE-BODY LAUGHS"]) },
     { line: 104, act: { king: "wave" },  frame: { kind: "ots", a: "king", over: "mary" }, expr: { king: "grin" } },
     { line: 105, frame: close("mary", 0.3), expr: { mary: "worried" } },
     { line: 106, act: { king: "laugh" },  frame: close("king"), expr: { king: "laugh" }, move: "punch" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 115 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 116 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 117 }] }),

  S("deerpark", "manor", { pos: [-6, 1.8, 18], look: [-3, 1.5, 6], fov: 40 },
    [{ id: "king", cast: "HENRY", at: [-2.4, 0, 8.6], turn: -0.3, expr: "grin" }, { id: "mary", cast: "MARY", at: [-3.6, 0, 8.6], turn: 0.3, expr: "love" }],
    [{ line: 107, frame: { kind: "wide" }, word: { text: "GREENWICH", y: 150, size: 60, at: 0.3 } },
     { line: 108, frame: close("mary", 0.3), word: { text: "CHOSEN", y: 160, size: 70, at: 0.6 } }]),
  S("knows", "chapel", { pos: [0, 1.8, 9.5], look: [0, 1.4, 1], fov: 42 },
    [{ id: "cat", cast: "CATHERINE", at: [-0.4, 0, 3.0], turn: 0.3, expr: "flat" }, { id: "mary", cast: "MARY", at: [0.9, 0, 3.4], turn: -0.3, expr: "worried" }],
    [{ line: 109, frame: close("cat"), move: "punch" }, { line: 110, act: { cat: "pray" },  frame: { kind: "wide" } },
     { line: 111, frame: { kind: "ots", a: "cat", over: "mary" } }, { line: 112, frame: close("mary", 0.3) },
     { line: 113, frame: close("cat"), expr: { cat: "sad" }, move: "static" }, { line: 114, act: { cat: "heart" },  frame: close("cat", 0.3), expr: { cat: "sad" } }]),
  S("permanent", "hall_en", HALL, [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "flat" }],
    [{ line: 115, frame: close("king"), move: "static" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 170 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 171 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 172 }] }),

  S("babies", "room", ROOM,
    [{ id: "mary", cast: "MARY", at: [-0.4, 0, 2.8], turn: 0.2, hold: "baby", expr: "love" }, { id: "carey", cast: "CAREY", at: [1.0, 0, 2.8], turn: -0.3, expr: "worried" }],
    [{ line: 116, frame: { kind: "two", a: "carey", b: "mary" }, overlay: (t, c, ctx) => <g>{T_(640, 150, "CATHERINE", 56, ss((t - 0.4) / 0.15) * (1 - ss((t - ctx.dur * 0.55) / 0.15)))}{T_(640, 150, "HENRY", 64, ss((t - ctx.dur * 0.6) / 0.15))}</g> },
     { line: 117, act: { carey: "think" },  frame: close("carey", -0.3), overlay: (t) => <g>{["1", "2", "3", "...?"].map((n, k) => <g key={n}>{T_(860 + k * 70, 200, n, 50, ss((t - k * 0.5) / 0.12))}</g>)}</g> }]),
  S("counting", "hall_en", HALL,
    [{ id: "c1", cast: "COURTIER_B", at: [-0.5, 0, 3.4], turn: 0.4, expr: "smug" }, { id: "c2", cast: "COURTIER_A", at: [0.4, 0, 3.4], turn: -0.4, expr: "smug" },
     { id: "king", cast: "HENRY", at: [3.4, 0, 2.2], turn: -0.4, expr: "flat" }, { id: "anne", cast: "ANNE", at: [4.6, 0, 2.6], turn: -0.5, expr: "smug" }],
    [{ line: 118, frame: { kind: "two", a: "c1", b: "c2" } }, { line: 119, frame: close("king", 0.3), expr: { king: "smug" } },
     { line: 120, frame: close("anne"), move: "punch", word: { text: "ANNE", y: 160, size: 80, at: 0.2 } }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 120 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 121 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 122 }] }),

  S("annesno", "hall_en", HALL,
    [{ id: "anne", cast: "ANNE", at: [-0.6, 0, 3.4], turn: 0.3, expr: "smug" }, { id: "king", cast: "HENRY", at: [0.8, 0, 3.4], turn: -0.3, expr: "love" }, { id: "mary", cast: "MARY", at: [-2.8, 0, 4.4], turn: 0.4, expr: "sad" },
     { id: "cat", cast: "CATHERINE", at: [3.2, 0, 1.6], turn: -0.3, expr: "sad" }],
    [{ line: 121, frame: close("anne", 0.2), overlay: list(["SHARP", "CAREFUL", "IMPOSSIBLE TO CATCH"]) },
     { line: 122, act: { king: "give" },  frame: close("king"), overlay: list(["LETTERS", "JEWELS", "A DEER"], 300) },
     { line: 123, act: { anne: "shake" },  frame: close("anne"), move: "punch", word: { text: "RETURNED", y: 160, size: 64, at: 0.2 } },
     { line: 124, act: { anne: "point" },  frame: { kind: "ots", a: "anne", over: "king" }, expr: { anne: "flat" } },
     { line: 125, frame: close("mary", 0.3), move: "static" },
     { line: 126, act: { king: "stomp" },  frame: close("king"), expr: { king: "angry" }, move: "punch" },
     { line: 127, frame: close("king", 0.3), word: { text: "QUEEN?", y: 160, size: 80, at: 0.5 } },
     { line: 128, frame: close("cat"), move: "static" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 125 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 126 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 127 }] }),

  S("matter", "hall_en", HALL,
    [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "angry" }, { id: "cat", cast: "CATHERINE", at: [-1.4, 0, 3.4], turn: 0.3, expr: "sad" }, { id: "mary", cast: "MARY", at: [1.6, 0, 3.8], turn: -0.3, expr: "worried" },
     { id: "c1", cast: "COURTIER_A", at: [-3.2, 0, 3.0], turn: 0.4, expr: "shock" }, { id: "c2", cast: "COURTIER_C", at: [3.4, 0, 3.0], turn: -0.4, expr: "shock" }],
    [{ line: 129, frame: { kind: "wide" }, word: { text: "THE KING'S GREAT MATTER", y: 150, size: 54, at: 0.3 } },
     { line: 130, act: { king: "point" },  frame: close("king"), word: { text: "NEVER VALID", y: 160, size: 60, at: 0.6 } },
     { line: 131, act: { cat: "cry" },  frame: close("cat"), word: { text: "NO SON", y: 160, size: 70, at: 0.7 } },
     { line: 132, frame: close("mary", 0.3), expr: { mary: "worried" } },
     { line: 133, act: { mary: "cheeks" },  frame: close("mary"), expr: { mary: "shock" }, move: "punch", word: { text: "BECAUSE OF YOU", y: 160, size: 60, at: 0.5 } },
     { line: 134, act: { king: "write" },  frame: close("king", 0.3), expr: { king: "smug" }, word: { text: "DISPENSATION", y: 160, size: 56, at: 0.6 } },
     { line: 135, frame: { kind: "cam", cam: { pos: [0, 1.5, 6], look: [0, 1.3, 0], fov: 36 } }, blur: 10, overlay: (t) => <Letter x={640} y={380} t={t} lines={["To His Holiness the Pope,", "...concerning the Lady Anne", "and her sister M. Boleyn..."]} /> }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 130 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 131 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 132 }] }),

  S("sweat", "room", BED, [], [
     { line: 136, frame: { kind: "wide" }, label: "1528", word: { text: "THE SWEATING SICKNESS", y: 150, size: 50, at: 0.3 }, overlay: (t, cam) => headOnPillow(cam, -2.3, { eyes: "half", brows: "sad", mouth: "o", shape: "box", hair: <RomanHair kind="flatcap" color="#3A2A20" /> }) },
     { line: 137, frame: { kind: "cam", cam: { pos: [-2.3, 1.6, 2.4], look: [-2.3, 1.15, 0.6], fov: 36 } }, overlay: (t, cam) => <g>{headOnPillow(cam, -2.3, { eyes: "squeeze", brows: "sad", mouth: "o", shape: "box", hair: <RomanHair kind="flatcap" color="#3A2A20" /> })}{[0, 1, 2].map((k) => <circle key={k} cx={560 + k * 80} cy={300 + ((t * 60 + k * 40) % 120)} r={7} fill="#9FD4FF" stroke={INK} strokeWidth={2} />)}</g> },
     { line: 138, frame: { kind: "wide" }, move: "pull", overlay: (t, cam, ctx) => <g>{headOnPillow(cam, -2.3, { eyes: "closed", brows: "flat", mouth: "flat", shape: "box", hair: <RomanHair kind="flatcap" color="#3A2A20" /> })}{T_(400, 170, "MONDAY", 50, ss((t - 0.1) / 0.15) * (1 - ss((t - ctx.dur * 0.5) / 0.15)))}{T_(880, 170, "TUESDAY", 50, ss((t - ctx.dur * 0.55) / 0.15))}</g> }],
    { sleepers: [{ x: 0, len: 1.8, w: 1.05, gown: "#5A6070" }], setProps: { window: "#2a3260" } }),
  S("debts", "room", ROOM, [{ id: "mary", cast: "MARY_WIDOW", at: [-0.4, 0, 2.8], expr: "sad" }, { id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "flat" }],
    [{ line: 139, frame: close("mary"), overlay: list(["2 CHILDREN", "DEBTS", "£0 INCOME"]) },
     { line: 140, act: { dad: "write" },  frame: { kind: "two", a: "mary", b: "dad" } },
     { line: 141, act: { dad: "point" },  frame: close("dad", -0.3), expr: { dad: "angry" } }, { line: 141, at: 0.75, frame: close("dad"), move: "punch", word: { text: "A SHIP.", y: 160, size: 70, at: 0.1 } }]),
  // --------------------------------------------------------------- Anne's help, Anne's price (138-146)
  S("annehelps", "hall_en", HALL, [{ id: "anne", cast: "ANNE", at: [-0.3, 0, 3.2], turn: 0.3, expr: "smug" }, { id: "mary", cast: "MARY_WIDOW", at: [0.9, 0, 3.4], turn: -0.3, expr: "worried" }],
    [{ line: 142, act: { anne: "give" },  frame: close("anne"), word: { text: "£100 A YEAR", y: 160, size: 64, at: 0.6 } },
     { line: 143, frame: close("anne", 0.3), word: { text: "WARD", y: 160, size: 80, at: 0.5 } },
     { line: 144, frame: close("mary"), expr: { mary: "sad" }, move: "static" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 175 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 176 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 177 }] }),

  // L145-150 that night, Anne comes to Mary's room (Mary's own plain widow room, night window, low fire). Choreographed beat by beat:
  // Anne walks in and her shoulders drop; she asks, clasping her hands; Mary looks away; Anne's hand on her heart, then the vow
  // with a fist; she leans on her big sister, who pats her; then she fixes her sleeves and is the Queen-to-be again.
  S("sisters", "room", { pos: [-0.5, 1.62, 6.4], look: [-1.0, 1.2, 2.5], fov: 40 }, [
     { id: "mary", cast: "MARY_WIDOW", at: [-2.0, 0, 3.45], turn: 0.4, expr: "sad" },   // clear of the bed (its footprint ends at z 2.75)
     { id: "anne", cast: "ANNE", at: [1.9, 0, 3.3], turn: -0.4, expr: "flat" }],
    [{ line: 145, frame: { kind: "wide" }, label: "THAT NIGHT", act: { anne: { do: "walk", to: [-0.7, 0, 3.4], walk: 2.3 }, mary: { do: "look_down", at: 0.4 } } },
     { line: 145, atWord: "For", frame: { kind: "two", a: "anne", b: "mary" }, act: { anne: "slump" }, expr: { anne: "sad" } },
     { line: 146, frame: { kind: "ots", a: "anne", over: "mary" }, act: { anne: { do: "clasp", dur: 1.8 } }, expr: { anne: "worried" } },
     { line: 147, frame: close("mary", -0.3), act: { mary: [{ do: "arms_crossed", dur: 2.6 }, { do: "look_down", at: 0.25 }] }, expr: { mary: "flat" } },
     { line: 148, frame: close("anne", 0.3), act: { anne: "heart" }, expr: { anne: "sad", mary: "sad" } },
     { line: 148, atWord: "swore", frame: close("anne", -0.25), act: { anne: [{ do: "fist_chest" }, { do: "chin_up", at: 1.2 }] }, expr: { anne: "angry" } },
     { line: 149, frame: { kind: "two", a: "anne", b: "mary" }, act: { anne: [{ do: "walk", to: [-1.32, 0, 3.45], walk: 0.9 }, { do: "lean_over", at: 1.0 }], mary: { do: "pat", at: 1.35 } }, expr: { anne: "sad", mary: "worried" } },
     { line: 150, frame: { kind: "two", a: "anne", b: "mary" }, act: { anne: [{ do: "sleeves" }, { do: "chin_up", at: 1.9 }], mary: { do: "look_down", at: 0.8 } }, expr: { anne: "smug", mary: "sad" } }],
    { setProps: { window: "#2a3260", theme: "widow", fire: 0.7 } }),
  // --------------------------------------------------------------- Queen Anne (147-151)
  S("rome", "hall_en", HALL, [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "angry" }],
    [{ line: 151, frame: close("king"), label: "1533", word: { text: "BREAK WITH ROME", y: 160, size: 60, at: 0.6 }, move: "punch" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 160 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 161 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 162 }] }),

  S("coronation", "abbey", { pos: [0, 2.4, 12], look: [0, 2.0, 0], fov: 44 },
    [{ id: "anne", cast: "ANNE_QUEEN", at: [0, 0, 4.0], expr: "smug" }, { id: "mary", cast: "MARY_WIDOW", at: [0, 0, 5.6], expr: "flat" },
     { id: "c1", cast: "COURTIER_A", at: [-2.6, 0, 5.0], turn: 0.4, expr: "flat" }, { id: "c2", cast: "COURTIER_C", at: [2.6, 0, 5.0], turn: -0.4, expr: "flat" }, { id: "c3", cast: "COURTIER_B", at: [-3.4, 0, 6.2], turn: 0.4, expr: "flat" }],
    [{ line: 152, frame: { kind: "wide" }, word: { text: "QUEEN ANNE", small: "WESTMINSTER ABBEY", y: 150, size: 60, at: 0.4 } },
     { line: 153, frame: close("mary"), overlay: (t) => T_(640, 160, "...", 70, ss((t - 1.2) / 0.2)) }], { extras: [{ n: 16, area: [-7, -1.6, 3.0, 9.0], kind: "court", face: [0, 4], seed: 301 }, { n: 16, area: [1.6, 7, 3.0, 9.0], kind: "court", face: [0, 4], seed: 302 }] }),

  S("elizabethborn", "room", { pos: [1.7, 1.5, 4.9], look: [1.5, 0.5, 2.3], fov: 38 }, [],
    [{ line: 154, frame: { kind: "wide" }, label: "SEPTEMBER 1533", blur: 2.5, overlay: (t, cam) => { const b = project(cam, [1.97, 0.66, 2.55]); return <g filter="url(#eRim)"><Baby x={b.x} y={b.y - b.ppu * 0.05} r={b.ppu * 0.15} eyes="open" /></g>; }, word: { text: "ELIZABETH", y: 180, size: 64, at: 0.6 } }]),
  S("nojousts", "hall_en", HALL, [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "angry" }],
    [{ line: 155, frame: close("king", 0.3), word: { text: "JOUSTS CANCELLED", y: 160, size: 54, at: 0.5 }, move: "static" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 165 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 166 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 167 }] }),

];

export const ACT5: Scene[] = [
  S("widow34", "room", ROOM, [{ id: "mary", cast: "MARY_WIDOW", at: [-0.4, 0, 2.8], expr: "flat" }],
    [{ line: 156, frame: close("mary"), label: "34 YEARS OLD" }, { line: 157, act: { mary: "heart" },  frame: close("mary", 0.3), expr: { mary: "love" }, move: "push" }]),
  S("calais", "calais", { pos: [-4.6, 1.7, -7.0], look: [-5.4, 1.35, -16], fov: 42 },
    [{ id: "staff", cast: "STAFFORD", at: [-4.4, 0, -14.6], turn: -0.6, expr: "happy" }, { id: "mary", cast: "MARY_WIDOW", at: [-6.2, 0, -16.4], turn: 0.5, expr: "smug" }],
    [{ line: 158, frame: { kind: "cam", cam: { pos: [0, 4, 14], look: [0, 4, -26], fov: 46 }, cam1: { pos: [-2, 2.6, 2], look: [-4, 2, -26], fov: 44 } }, word: { text: "CALAIS", small: "1532", y: 150, size: 64, at: 0.3 } },
     { line: 159, act: { staff: { do: "walk", to: [-5.2, 0, -15.4], walk: 2.4 } },  frame: { kind: "wide" } },
     { line: 160, frame: close("staff", -0.3), overlay: (t, c, ctx) => <g>{T_(420, 170, "ONCE = ACCIDENT", 40, ss((t - 0.2) / 0.15))}{T_(900, 170, "4x A DAY = STRATEGY", 40, ss((t - ctx.dur * 0.5) / 0.15))}</g> },
     { line: 161, frame: close("staff"), word: { text: "WILLIAM STAFFORD", y: 140, size: 54, at: 0.2 }, overlay: list(["YOUNGER SON", "SOLDIER", "£0"]) },
     { line: 162, act: { staff: "bow" },  frame: close("staff", -0.3) }, { line: 163, act: { mary: "hand_hip" },  frame: close("mary", 0.3), expr: { mary: "smug" } },
     { line: 164, act: { staff: "shrug" },  frame: close("staff"), expr: { staff: "grin" }, move: "punch" },
     { line: 165, act: { staff: "heart" },  frame: { kind: "two", a: "staff", b: "mary" }, expr: { staff: "worried", mary: "love" } },
     { line: 166, act: { mary: "laugh" },  frame: close("mary", 0.3), expr: { mary: "grin" } },
     { line: 167, act: { mary: "giggle" },  frame: { kind: "two", a: "mary", b: "staff" }, expr: { mary: "love", staff: "happy" } }], { extras: [{ n: 8, area: [-12, 2, -20, -12], kind: "town", face: [-5, -15], seed: 311 }] }),

  S("secret", "chapel", { pos: [0, 1.8, 9.5], look: [0, 1.4, 1], fov: 42 },
    [{ id: "staff", cast: "STAFFORD", at: [0.5, 0, 2.6], turn: -0.3, expr: "happy" }, { id: "mary", cast: "MARY_WIDOW", at: [-0.5, 0, 2.6], turn: 0.3, expr: "love" }],
    [{ line: 168, act: { staff: "give", mary: "giggle" },  frame: { kind: "wide" }, word: { text: "MARRIED. IN SECRET.", y: 150, size: 54, at: 0.4 } },
     { line: 169, frame: close("mary"), expr: { mary: "shock" }, move: "punch", word: { text: "PREGNANT", y: 160, size: 70, at: 0.6 } }]),
  S("scandal", "hall_en", HALL,
    [{ id: "anne", cast: "ANNE_QUEEN", at: [-1.3, 0.4, 1.2], turn: 0.25, expr: "angry" }, { id: "mary", cast: "MARY_WIDOW", at: [0.2, 0, 4.2], expr: "worried" },
     { id: "c1", cast: "COURTIER_B", at: [-2.4, 0, 3.2], turn: 0.4, expr: "shock" }, { id: "c2", cast: "COURTIER_A", at: [2.4, 0, 3.2], turn: -0.4, expr: "smug" },
     { id: "dad", cast: "THOMAS", at: [-1.4, 0, 2.6], turn: 0.3, expr: "angry" }, { id: "mum", cast: "ELIZABETH", at: [-2.2, 0, 2.2], turn: 0.4, expr: "flat" }, { id: "george", cast: "GEORGE", at: [1.6, 0, 2.6], turn: -0.3, expr: "laugh" }],
    [{ line: 170, frame: { kind: "wide" }, word: { text: "SCANDAL", y: 150, size: 70, at: 0.3 } },
     { line: 171, act: { anne: "point" },  frame: close("anne"), move: "punch" },
     { line: 172, act: { dad: "arms_crossed", george: "laugh" },  frame: close("dad"), word: { text: "CUT OFF", y: 160, size: 64, at: 0.2 } },
     { line: 172, at: 0.4, frame: close("mum"), move: "static" }, { line: 172, at: 0.75, frame: close("george"), move: "punch" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 135 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 136 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 137 }] }),

  S("letter", "room", { pos: [4.0, 1.5, 4.6], look: [5.0, 1.0, 1.4], fov: 38 }, [{ id: "mary", cast: "MARY_WIDOW", at: [5.15, 0, 0.7], turn: -0.2, expr: "flat" }],   // behind the desk: she writes ON it
    [{ line: 173, act: { mary: "write" },  frame: { kind: "wide" }, word: { text: "THOMAS CROMWELL", small: "THE KING'S CHIEF MINISTER", y: 150, size: 50, at: 0.4 } },
     { line: 174, act: { mary: "write" },  frame: close("mary", -0.3) },
     { line: 175, frame: { kind: "cam", cam: { pos: [4.8, 1.4, 3.0], look: [5.0, 1.0, 1.4], fov: 34 } }, blur: 8, overlay: (t) => <Letter x={640} y={380} t={t} lines={["I had rather beg my bread", "with him than be the", "greatest queen christened."]} /> }]),
  // --------------------------------------------------------------- the hackney (172-177)
  S("hackney", "hever", { pos: [3.2, 1.7, 12.5], look: [0, 1.3, 6.4], fov: 44 },
    [{ id: "boy", cast: "STABLEBOY", at: [-2.6, 0, 6.6], turn: 0.4, expr: "grin" }, { id: "staff", cast: "STAFFORD", at: [1.8, 0, 6.4], turn: -0.3, expr: "worried" }],
    [{ line: 176, frame: { kind: "wide" }, overlay: (t, cam) => { const p = project(cam, [0, 0, 6.4]); return <Horse x={p.x} y={p.y - p.ppu * 0.65} s={p.ppu / 260} t={0} rider="MARY_WIDOW" riderExpr={{ eyes: "half", mouth: "flat" }} />; } },
     { line: 177, frame: close("boy", 0.3) },
     { line: 178, frame: close("boy"), overlay: (t, c, ctx) => <g>{T_(640, 150, "HACKNEY", 70, ss((t - 0.2) / 0.15))}{T_(640, 215, "= HAQUENÉE", 46, ss((t - ctx.dur * 0.3) / 0.15))}{T_(640, 620, "ANYONE CAN RIDE IT. FOR A PRICE.", 34, ss((t - ctx.dur * 0.6) / 0.15))}</g> },
     { line: 179, frame: { kind: "cam", cam: { pos: [0, 2.2, 10.5], look: [0, 1.9, 6.4], fov: 38 } }, overlay: (t, cam) => { const p = project(cam, [0, 0, 6.4]); return <g><Horse x={p.x} y={p.y - p.ppu * 0.65} s={p.ppu / 260} t={0} rider="MARY_WIDOW" riderExpr={{ eyes: "shock", mouth: "o" }} />{T_(640, 150, "MA HAQUENÉE...", 50, ss((t - 0.4) / 0.2))}</g>; } },
     { line: 180, frame: { kind: "cam", cam: { pos: [0, 2.2, 10.5], look: [0, 1.9, 6.4], fov: 38 } }, move: "punch", overlay: (t, cam) => { const p = project(cam, [0, 0, 6.4]); return <Horse x={p.x + Math.sin(t * 20) * 4} y={p.y - p.ppu * 0.65} s={p.ppu / 260} t={0} rider="MARY_WIDOW" riderExpr={{ eyes: "squeeze", mouth: "laugh" }} />; } },
     { line: 180, at: 0.6, frame: close("staff", -0.3), expr: { staff: "shock" }, move: "static" },
     { line: 181, frame: { kind: "wide" }, move: "pull", overlay: (t, cam) => { const p = project(cam, [0, 0, 6.4]); return <Horse x={p.x - t * 30} y={p.y - p.ppu * 0.65} s={p.ppu / 260} t={t} rider="MARY_WIDOW" riderExpr={{ eyes: "happy", mouth: "smile" }} />; }, word: { text: "HOLDING THE REINS", y: 150, size: 54, at: 0.8 } }],
    { setProps: { time: "dusk" }, extras: [{ n: 4, area: [-6, 6, 2.0, 4.5], kind: "town", face: [0, 6.4], seed: 321 }] }),

];

export const ACT6: Scene[] = [
  S("news", "rochford", { pos: [0, 1.8, 14], look: [0, 1.6, 0], fov: 44 }, [{ id: "mary", cast: "MARY_WIDOW", at: [0.6, 0, 7.4], expr: "worried" }, { id: "staff", cast: "STAFFORD", at: [-0.8, 0, 7.2], turn: 0.3, expr: "worried" }],
    [{ line: 182, frame: { kind: "wide" }, label: "1536" }]),
  S("annefalls", "hall_en", HALL,
    [{ id: "anne", cast: "ANNE_QUEEN", at: [-0.8, 0, 3.4], turn: 0.2, expr: "sad" }, { id: "king", cast: "HENRY", at: [1.8, 0, 2.6], turn: -0.5, expr: "smug" }, { id: "jane", cast: "JANE", at: [3.0, 0, 3.2], turn: -0.5, expr: "flat" }],
    [{ line: 183, act: { anne: "cry" },  frame: close("anne"), word: { text: "NO SON", y: 160, size: 70, at: 0.4 } },
     { line: 184, act: { jane: "giggle" },  frame: { kind: "two", a: "king", b: "jane" }, word: { text: "JANE SEYMOUR", y: 150, size: 56, at: 0.6 } }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 150 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 151 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 152 }] }),

  S("tower", "tower", { pos: [0, 3, 14], look: [0, 6, -26], fov: 46 }, [{ id: "george", cast: "GEORGE", at: [3.4, 0, 2.0], turn: -0.4, expr: "worried" }],
    [{ line: 185, frame: { kind: "cam", cam: { pos: [-4, 2.4, 16], look: [0, 7, -28], fov: 48 }, cam1: { pos: [-2, 3, 6], look: [0, 7, -28], fov: 44 } }, label: "MAY 1536", word: { text: "THE TOWER OF LONDON", y: 150, size: 54, at: 0.5 } },
     { line: 186, frame: close("george", -0.3), overlay: list(["ADULTERY", "INCEST", "TREASON"], 300) }],
    { setProps: { time: "dusk" } , extras: [{ n: 4, area: [-6, 6, -16, -12], kind: "guards", face: [0, -20], seed: 351 }] }),

  S("jury", "hall_en", HALL,
    [{ id: "c1", cast: "COURTIER_A", at: [-1.6, 0, 3.0], turn: 0.3, expr: "flat" }, { id: "dad", cast: "THOMAS", at: [0, 0, 3.0], expr: "flat" }, { id: "c2", cast: "CROMWELL", at: [1.6, 0, 3.0], turn: -0.3, expr: "smug" }],
    [{ line: 187, frame: { kind: "wide" }, word: { text: "EVERYBODY SIGNS", y: 150, size: 56, at: 0.6 } },
     { line: 188, act: { dad: "arms_crossed" },  frame: close("dad"), move: "static" }, { line: 189, frame: close("dad", 0.3), expr: { dad: "sad" }, move: "pull" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 140 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 141 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 142 }] }),

  S("nobodywrites", "room", { pos: [4.0, 1.5, 4.6], look: [5.0, 1.0, 1.4], fov: 38 }, [{ id: "mary", cast: "MARY_WIDOW", at: [5.15, 0, 0.7], turn: -0.2, expr: "worried" }],
    [{ line: 190, act: { mary: "write" },  frame: close("mary", -0.3), move: "static" }]),
  S("scaffold", "tower", { pos: [0, 3.2, -5.2], look: [0, 2.2, -16], fov: 42 },
    [{ id: "anne", cast: "ANNE_QUEEN", at: [0, 1.24, -16], expr: "flat" }, { id: "george", cast: "GEORGE", at: [0, 1.24, -16], hide: true }],
    [{ line: 191, frame: { kind: "wide" }, label: "17 MAY", overlay: (t) => <rect x={0} y={0} width={1280} height={720} fill="#000" opacity={0.25} /> },
     { line: 192, frame: { kind: "wide" }, label: "19 MAY" },
     { line: 193, act: { anne: "pray" },  frame: close("anne"), expr: { anne: "sad" }, word: { text: "THE SWORDSMAN OF CALAIS", y: 140, size: 44, at: 0.6 } },
     { line: 194, frame: { kind: "wide" }, move: "static", overlay: (t) => <rect x={0} y={0} width={1280} height={720} fill="#000" opacity={ss((t - 0.35) / 0.25)} /> }],
    { setProps: { time: "day" } , extras: [{ n: 22, area: [-9, -2.8, -19, -9], kind: "town", face: [0, -16], seed: 341, expr: ["sad", "worried", "flat", "shock", "cry"] }, { n: 22, area: [2.8, 9, -19, -9], kind: "town", face: [0, -16], seed: 342, expr: ["sad", "worried", "flat", "shock", "cry"] }, { n: 2, area: [-2.6, 2.6, -13.2, -13.0], kind: "guards", face: [0, -16], seed: 343 }] }),

  S("notthere", "rochford", { pos: [0, 1.6, 12], look: [0, 1.5, 0], fov: 40 }, [{ id: "mary", cast: "MARY_WIDOW", at: [0, 0, 7.4], expr: "sad" }],
    [{ line: 195, act: { mary: "cry" },  frame: close("mary"), move: "static" }], { setProps: { time: "dusk" } }),
  S("jane", "hall_en", HALL, [{ id: "king", cast: "HENRY", at: [0.6, 0, 3.2], turn: -0.3, expr: "grin" }, { id: "jane", cast: "JANE", at: [-0.6, 0, 3.2], turn: 0.3, expr: "happy" }],
    [{ line: 196, act: { king: "toast", jane: "curtsy" },  frame: { kind: "two", a: "king", b: "jane" }, label: "11 DAYS LATER" }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 155 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 156 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 157 }] }),

  S("parents", "chapel", { pos: [0, 1.6, 7.5], look: [0, 1.2, 2.2], fov: 40 },
    [{ id: "mum", cast: "ELIZABETH", at: [-0.5, 0, 2.15], turn: 0.2, expr: "sad" }, { id: "dad", cast: "THOMAS", at: [0.55, 0, 2.15], turn: -0.2, expr: "flat" }],
    [{ line: 197, frame: { kind: "close", a: "mum", side: 0.2 }, act: { mum: "pray" }, hide: ["dad"], word: { text: "1538", y: 150, size: 64 } },
     { line: 197, atWord: "father", frame: { kind: "close", a: "dad", side: -0.2 }, act: { dad: [{ do: "arms_crossed" }, { do: "slump", at: 1.2 }] }, hide: ["mum"], expr: { dad: "sad" }, word: { text: "1539", small: "STILL A LORD. STILL ALONE.", y: 150, size: 64 } }], { setProps: { dark: true } }),
  S("rochford", "rochford", { pos: [0, 1.8, 14], look: [0, 1.6, 0], fov: 44 },
    [{ id: "mary", cast: "MARY_WIDOW", at: [0.4, 0, 7.6], expr: "happy" }, { id: "staff", cast: "STAFFORD", at: [-1.0, 0, 7.4], turn: 0.3, expr: "happy" },
     { id: "k1", cast: "MARY_CHILD", at: [1.6, 0, 8.4], turn: -0.3, expr: "grin" }, { id: "k2", cast: "GEORGE_CHILD", at: [2.4, 0, 8.6], turn: -0.4, expr: "laugh" }],
    [{ line: 198, frame: { kind: "wide" }, word: { text: "ROCHFORD HALL", small: "ESSEX", y: 150, size: 56, at: 0.4 } },
     { line: 199, act: { mary: "laugh", staff: "laugh", k1: "dance", k2: "dance" },  frame: { kind: "two", a: "mary", b: "staff" }, overlay: list(["CHICKENS", "CHILDREN", "NO VISITORS"]) }], { extras: [{ n: 3, area: [-6, 6, 4.0, 6.0], kind: "town", face: [0, 7.5], seed: 331 }] }),

  S("death", "room", BED, [],
    [{ line: 200, frame: { kind: "wide" }, label: "JULY 1543", move: "pull", overlay: (t, cam) => headOnPillow(cam, -2.3, { eyes: "closed", brows: "flat", mouth: "smile", shape: "egg", light: LADY, hair: <RomanHair kind="frenchhood" color="#9A4E2A" /> }) },
     { line: 201, frame: { kind: "cam", cam: { pos: [-4.2, 2.4, 3.2], look: [-4.2, 2.6, 0], fov: 38 } }, blur: 6, overlay: (t) => <g opacity={ss(t / 0.4)}><rect x={480} y={180} width={320} height={380} rx={8} fill="#2a1a14" stroke="#C9A24A" strokeWidth={16} /><text x={640} y={420} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={160} fill="#C9A24A">?</text></g> }],
    { sleepers: [{ x: 0, len: 1.75, w: 1.0, gown: "#5A4A62" }], setProps: { window: "#c89a70" } }),
  // --------------------------------------------------------------- epilogue (198-206)
  S("epilogue", "hall_en", { pos: [0, 2.3, 10.5], look: [0, 1.6, 0], fov: 42 },
    [{ id: "liz", cast: "ELIZABETH_I", at: [0, 0.4, 1.2], expr: "smug" }, { id: "cc", cast: "CATHERINE_CAREY", at: [-1.5, 0, 2.8], turn: 0.3, expr: "happy" }, { id: "hc", cast: "HENRY_CAREY", at: [1.6, 0, 2.8], turn: -0.3, expr: "happy" },
     { id: "will", cast: "SHAKESPEARE", at: [3.0, 0, 3.8], turn: -0.4, expr: "smug" }],
    [{ line: 202, frame: { kind: "wide" }, move: "push" },
     { line: 203, act: { liz: "wave" },  frame: close("liz"), word: { text: "ELIZABETH I", y: 150, size: 64, at: 0.4 } },
     { line: 204, act: { cc: "curtsy" },  frame: close("cc", 0.3), word: { text: "CATHERINE CAREY", y: 150, size: 52, at: 0.5 } },
     { line: 205, act: { hc: "bow" },  frame: close("hc", -0.3), word: { text: "LORD HUNSDON", y: 150, size: 56, at: 0.4 } },
     { line: 206, act: { will: "present" },  frame: close("will", -0.2), move: "punch", word: { text: "WILLIAM SHAKESPEARE", y: 150, size: 52, at: 0.3 } },
     { line: 207, frame: close("liz", 0.3), expr: { liz: "flat" }, word: { text: "NO CHILDREN", y: 160, size: 60, at: 0.7 } }], { extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 145 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 146 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 147 }] }),

  S("bloodline", "black", { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, [],
    [{ line: 208, frame: { kind: "wide" }, overlay: (t) => T_(640, 380, "YOURS DOESN'T.", 80, ss((t - 0.15) / 0.2)) },
     { line: 209, frame: { kind: "wide" }, overlay: (t, c, ctx) => {
        const steps = ["MARY BOLEYN", "CATHERINE CAREY", "THE KNOLLYS", "...", "THE BOWES-LYONS", "THE ROYAL FAMILY TODAY"];
        return <g>{steps.map((s, k) => { const a = ss((t - (k / steps.length) * ctx.dur * 0.85) / 0.2); return a > 0 ? <g key={s}><text x={640} y={110 + k * 95} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={k === 0 || k === steps.length - 1 ? 44 : 34} fill={k === steps.length - 1 ? "#E8C860" : "#FFFEFC"} opacity={a} filter="url(#eGlow)">{s}</text>{k < steps.length - 1 && <path d={`M 640 ${125 + k * 95} L 640 ${170 + k * 95}`} stroke="#C9A24A" strokeWidth={4} opacity={a} />}</g> : null; })}</g>; } }]),
  S("crown", "room", { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 }, [{ id: "mary", cast: "MARY", at: [0.3, 0, 2.8], expr: "smug" }],
    [{ line: 210, frame: close("mary"), move: "push", overlay: (t, c, ctx) => { const h = ctx.head("mary"); if (!h) return null; const a = ss((t - 1.0) / 0.6); return <g transform={`translate(${h.x} ${h.y - h.r * (1.2 + 1.8 * (1 - a))})`} opacity={a}><path d={`M ${-h.r * 0.7} 0 L ${-h.r * 0.7} ${-h.r * 0.5} L ${-h.r * 0.35} ${-h.r * 0.25} L 0 ${-h.r * 0.6} L ${h.r * 0.35} ${-h.r * 0.25} L ${h.r * 0.7} ${-h.r * 0.5} L ${h.r * 0.7} 0 Z`} fill="#D8AC3C" stroke={INK} strokeWidth={6} strokeLinejoin="round" filter="url(#eGlow)" /></g>; } }]),
];
