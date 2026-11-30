import React from "react";
import { MikoHead } from "./chars";
import { Baby, RomanHair } from "./roman";
import { Scene, project, INK } from "./engine";
import { SetCam } from "./sets";

/** King's Mistress - Act 1 (script lines 0-36): birth, the family, Hever, lessons, the shared bed, Anne leaves. */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const ROOM_WIDE: SetCam = { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 };
const LADY: [string, string] = ["#FFF4EE", "#EEDCE0"];

/** child heads lying on the pillows (bodies come from the 3D blanket sleepers) */
const bedHeads = (cam: SetCam, t: number, who: { x: number; hair: string; eyes?: "open" | "half" | "sly" | "closed"; mouth?: "flat" | "smirk" | "smile" | "o" | "frown"; talk?: number; whisper?: boolean; gaze?: [number, number]; roll?: number; brows?: "flat" | "sad" | "raised" }[]) => (
  <g>
    {who.map((w, k) => {
      const p = project(cam, [w.x, 1.2, 0.5]);
      return (
        <g key={k} transform={`translate(${p.x} ${p.y}) rotate(${(k ? 1 : -1) * (who.length > 1 ? 18 : 4) + (w.roll ?? 0)})`}>
          {w.whisper && <g transform={`translate(${(k ? -1 : 1) * p.ppu * 0.2} ${p.ppu * 0.06})`}><circle r={p.ppu * 0.06} fill="#FFF0E6" stroke="#1c1424" strokeWidth={3} /></g>}
          <MikoHead cx={0} cy={0} r={p.ppu * 0.21} gaze={w.gaze ?? [who.length > 1 ? (k ? -0.08 : 0.08) : 0, 0]} eyes={w.eyes ?? "open"} mouth={w.talk && w.talk > 0.15 ? "o" : w.mouth ?? "flat"} curl={false} shape="egg"
            light={{ fill: LADY }} brows={w.brows ?? "flat"} hair={<g><RomanHair kind="girl" color={w.hair} /><path d="M -1.02 -0.35 C -0.95 -1.2 0.95 -1.2 1.02 -0.35 C 0.75 -0.72 -0.75 -0.72 -1.02 -0.35 Z" fill="#F6F1E8" stroke="#1c1424" strokeWidth={0.05} strokeLinejoin="round" /></g>} lid={(t + k) % 3.3 > 3.2 ? 1 : 0} />
        </g>
      );
    })}
  </g>
);
const listWords = (items: string[], t: number, dur: number, x = 900) => (
  <g>{items.map((w, k) => { const at = (k / items.length) * dur * 0.85, a = ss((t - at) / 0.15); return a > 0 ? <text key={w} x={x} y={95 + k * 46} fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={36} fill="#FFFEFC" opacity={a} filter="url(#eGlow)">- {w}</text> : null; })}</g>
);

export const ACT1: Scene[] = [
  // ---------------------------------------------------------------- the birth (lines 0-2)
  { id: "drone", set: "manor", wide: { pos: [0, 3.2, 30], look: [0, 4.0, -30], fov: 55 }, actors: [],
    beats: [{ line: 0, frame: { kind: "cam", cam: { pos: [0, 3.4, 30], look: [0, 4.2, -30], fov: 55 }, cam1: { pos: [0, 5.4, -24.5], look: [0, 5.4, -28], fov: 40 } }, blur: 0.5,
      word: { text: "NORFOLK, ENGLAND", small: "AROUND 1500", y: 250, size: 64, at: 0.5, until: 2.6 } }] },
  { id: "birthroom", set: "room", wide: ROOM_WIDE, sleepers: [{ x: 0, len: 1.8, belly: 0.11, w: 1.15, gown: "#E8DCCC" }],
    door: (T) => 0,
    actors: [
      { id: "mw", cast: "MIDWIFE", at: [-0.7, 0, 2.2], turn: -0.18, hold: "babycry" },
      { id: "dad", cast: "THOMAS", at: [5.6, 0, 1.6], turn: -0.5 },
    ],
    beats: [
      { line: 0, at: 0.55, frame: { kind: "wide" }, overlay: (t, cam) => { const m = project(cam, [-2.3, 1.19, 0.66]); return <g transform={`translate(${m.x} ${m.y}) rotate(-8)`}><MikoHead cx={0} cy={0} r={m.ppu * 0.2} eyes="half" brows="sad" mouth="flat" curl={false} shape="egg" light={{ fill: LADY }} hair={<RomanHair kind="coif" />} /></g>; } },
      { line: 1, frame: { kind: "close", a: "mw", side: 0.2 }, expr: { mw: "happy" }, move: "push",
        overlay: (t, cam, ctx) => { const h = ctx.head("mw"); return h && t > 0.1 ? <g>{[0, 1, 2].map((k) => <path key={k} d={`M ${h.x + h.r * 1.1 + k * 12} ${h.y + h.r * 1.4 - k * 8} l ${14 + k * 4} ${-12 - k * 4}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.8 * (0.6 + 0.4 * Math.sin(t * 14 + k))} />)}</g> : null; } },
      { line: 1, at: 0.5, act: { dad: { do: "walk", to: [7.2, 0, 0.4], at: 0.9, walk: 1.8 } },  frame: { kind: "close", a: "dad" }, expr: { dad: "shock" }, move: "static" },
      { line: 2, frame: { kind: "cam", cam: { pos: [0.3, 1.2, 4.0], look: [0.6, 1.0, 1.0], fov: 38 }, cam1: { pos: [0.3, 1.2, 3.8], look: [0.6, 1.0, 1.0], fov: 38 } }, move: "punch", blur: 9,
        overlay: (t) => <g filter="url(#eRim)"><Baby x={640} y={470} r={150} eyes="open" /></g>, word: { text: "GIRL", y: 175, size: 120, at: 0.12 } },
    ] },
  // ---------------------------------------------------------------- the investment (3-7)
  { id: "investment", set: "room", wide: { pos: [3.6, 1.5, 4.8], look: [4.9, 1.1, 1.4], fov: 38 },
    actors: [{ id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "smug" }, { id: "baby", cast: "BABY", at: [1.12, 0.42, 2.1] }, { id: "anne", cast: "BABY", at: [1.97, 0.42, 2.55], hide: true }],
    beats: [
      { line: 3, act: { dad: "hand_hip" },  frame: { kind: "close", a: "dad", side: -0.3 }, word: { text: "THOMAS BOLEYN", x: 420, y: 160, size: 46, at: 0.25 } },
      { line: 4, frame: { kind: "cam", cam: { pos: [1.15, 2.0, 3.55], look: [1.12, 0.5, 2.1], fov: 34 }, cam1: { pos: [1.13, 1.9, 3.3], look: [1.12, 0.5, 2.1], fov: 34 } }, blur: 1,
        word: { text: "INVESTMENT", x: 560, y: 600, size: 96, at: 0.1 },
        overlay: (t, cam) => { const p = project(cam, [1.12, 0.66, 2.1]); const tg = ss(t / 0.3), sw = Math.sin(t * 5) * 10 * Math.exp(-t * 1.5);
          return tg > 0 ? <g transform={`translate(${p.x + 250} 45) rotate(${sw}) scale(${tg})`}><path d="M 0 0 L 0 180" stroke="#E8DCC0" strokeWidth={4} /><g transform="translate(0 130)"><path d="M -60 50 L 60 50 L 80 90 L 60 130 L -60 130 Z" fill="#E8D4A8" stroke={INK} strokeWidth={6} strokeLinejoin="round" /><circle cx={62} cy={90} r={7} fill={INK} /><text x={-5} y={102} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={34} fill="#3A2418">£ ?</text></g></g> : null; } },
    ] },
  { id: "anneborn", set: "room", wide: { pos: [1.55, 2.25, 3.95], look: [1.55, 0.5, 2.3], fov: 34 },
    actors: [{ id: "mary", cast: "BABY", at: [1.12, 0.42, 2.1], expr: "neutral" }, { id: "anne", cast: "BABY", at: [1.97, 0.42, 2.55], expr: "cry" }],
    beats: [{ line: 5, frame: { kind: "wide" }, blur: 0.4, move: "push", word: { text: "ANNE", anchor: "anne", size: 56, at: 0.4 } }] },
  { id: "sharebed", set: "room", wide: { pos: [-2.3, 2.1, 3.75], look: [-2.3, 1.02, 0.65], fov: 40 },
    sleepers: [{ x: -0.45, len: 1.25, w: 0.72, gown: "#F2ECE2" }, { x: 0.45, len: 1.2, w: 0.72, gown: "#F2ECE2" }], actors: [],
    beats: [{ line: 6, frame: { kind: "wide" }, word: { text: "SHARE A BED", y: 150, size: 44, at: 0.3 },
      overlay: (t, cam) => bedHeads(cam, t, [{ x: -2.75, hair: "#8A4A2A" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk" }]) }] },
  { id: "nobody", set: "room", wide: ROOM_WIDE, actors: [{ id: "mary", cast: "MARY_CHILD", at: [-1.4, 0, 2.6], expr: "flat" }],
    beats: [{ line: 7, frame: { kind: "close", a: "mary", side: 0 }, move: "static", blur: 8 }] },
  // ---------------------------------------------------------------- the family (8-14)
  { id: "court", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 11 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 12 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 13 }], set: "hall_en", wide: { pos: [0, 2.2, 10], look: [0, 1.6, 0], fov: 42 },
    actors: [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "grin" }, { id: "dad", cast: "THOMAS", at: [1.05, 0, 1.95], turn: -0.6, expr: "happy" },
      { id: "c1", cast: "COURTIER_A", at: [-2.2, 0, 3.2], turn: 0.4 }, { id: "c2", cast: "COURTIER_B", at: [-3.2, 0, 3.6], turn: 0.4 }],
    beats: [
      { line: 8, act: { dad: "bow", king: "hips" },  frame: { kind: "wide" }, word: { text: "COURTIER", y: 150, size: 60, at: 0.4 } },
      { line: 8, at: 0.55, frame: { kind: "cam", cam: { pos: [0.6, 1.6, 4.6], look: [0.55, 1.45, 1.4], fov: 38 } }, act: { dad: [{ do: "nod" }, { do: "nod", at: 0.7 }, { do: "nod", at: 1.4 }], king: "present" }, expr: { dad: "grin" } },
      { line: 9, act: { dad: "present" },  frame: { kind: "close", a: "dad" }, expr: { dad: "smug" }, overlay: (t, cam, c) => listWords(["FRENCH", "NAMES", "PROMOTIONS"], t, c.dur) },
    ] },
  { id: "parents", set: "room", wide: ROOM_WIDE,
    actors: [{ id: "mum", cast: "ELIZABETH", at: [-0.6, 0, 2.4], turn: 0.3, expr: "flat" }, { id: "dad", cast: "THOMAS", at: [0.9, 0, 2.4], turn: -0.3, expr: "smug" }, { id: "baby", cast: "BABY", at: [1.97, 0.52, 2.55], hide: true }],
    beats: [
      { line: 10, frame: { kind: "close", a: "mum" }, word: { text: "THE HOWARDS", y: 150, size: 54, at: 0.3 } },
      { line: 11, act: { dad: "present" },  frame: { kind: "two", a: "mum", b: "dad" }, overlay: (t, cam, c) => { const a = c.head("dad"), b = c.head("mum"); return a && b ? <g><text x={a.x} y={a.y - a.r * 2.4} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={32} fill="#FFFEFC" opacity={ss((t - c.dur * 0.35) / 0.2)} filter="url(#eGlow)">MERCHANTS</text><text x={b.x} y={b.y - b.r * 2.4} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={32} fill="#FFFEFC" opacity={ss((t - c.dur * 0.7) / 0.2)} filter="url(#eGlow)">LORDS</text></g> : null; } },
      { line: 12, act: { dad: "point_up" },  frame: { kind: "close", a: "dad", side: 0.3 }, word: { text: "RUNG", y: 170, size: 80, at: 0.6 }, move: "push" },
    ] },
  { id: "georgeborn", set: "room", wide: { pos: [1.95, 1.75, 5.0], look: [2.05, 0.95, 2.35], fov: 38 },
    actors: [{ id: "dad", cast: "THOMAS", at: [2.35, 0, 2.05], turn: -0.5, expr: "love", gaze: [-0.06, 0.08] }, { id: "george", cast: "BABY", at: [1.97, 0.42, 2.55], expr: "neutral" }, { id: "mary", cast: "MARY_CHILD", at: [0.85, 0, 3.35], turn: 0.5, expr: "worried", gaze: [0.08, 0] }],
    beats: [
      { line: 13, frame: { kind: "wide" }, act: { dad: "lean_over" }, expr: { dad: "love" }, word: { text: "GEORGE", anchor: "george", size: 56, at: 0.6 } },
      { line: 14, act: { dad: "cheer" }, frame: { kind: "close", a: "dad", side: -0.2 }, expr: { dad: "grin" }, move: "punch" },
    ] },
  // ---------------------------------------------------------------- Hever (15-19)
  { id: "hever", set: "hever", wide: { pos: [0, 2.2, 14], look: [0, 4, -24], fov: 44 }, actors: [],
    beats: [{ line: 15, frame: { kind: "cam", cam: { pos: [-3, 2.4, 16], look: [0, 4, -24], fov: 46 }, cam1: { pos: [-1, 2.6, 8], look: [0, 4.2, -24], fov: 42 } }, word: { text: "HEVER CASTLE", small: "KENT", y: 160, size: 60, at: 0.3 } }] },
  { id: "chapel5am", set: "chapel", setProps: { dark: true }, wide: { pos: [0.7, 1.45, 7.0], look: [0.8, 1.1, 3.1], fov: 40 },
    actors: [{ id: "mum", cast: "ELIZABETH", at: [-0.3, 0, 3.0], expr: "flat" }, { id: "mary", cast: "MARY_CHILD", at: [0.7, 0, 3.4], expr: "sleep" }, { id: "anne", cast: "ANNE_CHILD", at: [1.4, 0, 3.4], expr: "flat" }, { id: "george", cast: "GEORGE_CHILD", at: [2.0, 0, 3.4], expr: "sleep" }],
    beats: [
      { line: 16, act: { mum: "pray", mary: "pray", anne: "pray", george: "pray" },  frame: { kind: "wide" }, label: "5 AM" },
      { line: 17, act: { mary: "drink" },  frame: { kind: "close", a: "mary" }, expr: { mary: "neutral" }, word: { text: "ALE", y: 170, size: 80, at: 0.2 },
        overlay: (t, cam, c) => { const h = c.head("mary"); return h ? <g transform={`translate(${h.x + h.r * 1.6} ${h.y + h.r * 2.2})`}><path d={`M ${-h.r * 0.35} 0 L ${-h.r * 0.3} ${h.r * 0.9} L ${h.r * 0.3} ${h.r * 0.9} L ${h.r * 0.35} 0 Z`} fill="#8a5a2a" stroke={INK} strokeWidth={5} /><ellipse cx={0} cy={0} rx={h.r * 0.35} ry={h.r * 0.1} fill="#E8D8A8" stroke={INK} strokeWidth={4} /></g> : null; } },
      { line: 18, frame: { kind: "close", a: "mum", side: 0.2 }, word: { text: "RUNS THE HOUSE", y: 150, size: 46, at: 0.3 } },
      { line: 19, act: { mum: "point" },  frame: { kind: "ots", a: "mum", over: "mary" }, expr: { mum: "angry", mary: "worried" } },
      { line: 19, at: 0.6, frame: { kind: "close", a: "mary" }, expr: { mary: "shock" }, act: { mary: "jump" }, move: "static" },
    ] },
  // ---------------------------------------------------------------- lessons (20-26)
  { id: "lessons", set: "room", wide: { pos: [-0.4, 1.35, 5.6], look: [-0.4, 0.95, 2.6], fov: 40 },
    actors: [{ id: "mary", cast: "MARY_CHILD", at: [-1.1, 0, 2.8], turn: 0.3 }, { id: "anne", cast: "ANNE_CHILD", at: [0.3, 0, 2.8], turn: -0.3, expr: "smug" }],
    beats: [
      { line: 20, act: { anne: "dance", mary: { do: "curtsy", at: 2.0 } },  frame: { kind: "wide" }, overlay: (t, cam, c) => listWords(["FRENCH", "DANCING", "NEEDLEWORK", "THE LUTE", "CURTSYING"], t, c.dur) },
      { line: 21, act: { mary: "curtsy" },  frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "happy" } },
      { line: 22, act: { anne: "hips" },  frame: { kind: "close", a: "anne", side: -0.3 }, move: "punch" },
      { line: 23, frame: { kind: "close", a: "anne" }, expr: { anne: "smug" }, overlay: (t, cam, c) => listWords(["THINNER", "QUICKER", "JUDGING YOU"], t, c.dur, 120) },
      { line: 24, act: { anne: "point" },  frame: { kind: "ots", a: "anne", over: "mary" } },
      { line: 25, act: { mary: "shrug" },  frame: { kind: "close", a: "mary" }, expr: { mary: "grin" },
        overlay: (t, cam, c) => { const h = c.head("mary"); return h ? <g transform={`translate(${h.x + h.r * 1.3} ${h.y + h.r * 2.6}) rotate(160)`}><ellipse cx={0} cy={0} rx={h.r * 0.5} ry={h.r * 0.62} fill="#B8783A" stroke={INK} strokeWidth={5} /><circle cx={0} cy={0} r={h.r * 0.14} fill="#3a2418" /><rect x={-h.r * 0.07} y={-h.r * 1.7} width={h.r * 0.14} height={h.r * 1.1} fill="#8a5a2a" stroke={INK} strokeWidth={4} /></g> : null; } },
      { line: 26, act: { anne: "facepalm" },  frame: { kind: "close", a: "anne" }, expr: { anne: "flat" }, move: "punch" },
    ] },
  // ---------------------------------------------------------------- night whispers (27-29)
  { id: "night", set: "room", setProps: { window: "#2a3260", dark: true }, wide: { pos: [-2.3, 2.1, 3.75], look: [-2.3, 1.02, 0.65], fov: 40 },
    sleepers: [{ x: -0.45, len: 1.25, w: 0.72, gown: "#F2ECE2" }, { x: 0.45, len: 1.2, w: 0.72, gown: "#F2ECE2" }], actors: [],
    beats: [
      { line: 27, frame: { kind: "wide" }, label: "NIGHT", overlay: (t, cam) => bedHeads(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open" }, { x: -1.85, hair: "#1A1218", eyes: "sly", whisper: true, talk: Math.abs(Math.sin(t * 9)) * 0.5 }]) },
      { line: 28, frame: { kind: "cam", cam: { pos: [-2.3, 1.95, 3.1], look: [-2.3, 1.08, 0.6], fov: 36 } }, overlay: (t, cam, c) => <g>{bedHeads(cam, t, [{ x: -2.75, hair: "#8A4A2A", mouth: "smile" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk" }])}
        <text x={900} y={170} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={50} fill="#FFFEFC" opacity={ss((t - 0.2) / 0.2)} filter="url(#eGlow)">A DUKE</text>
        <text x={380} y={170} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={40} fill="#FFFEFC" opacity={ss((t - c.dur * 0.5) / 0.2)} filter="url(#eGlow)">LAUGHS AT JOKES</text></g> },
      { line: 29, frame: { kind: "cam", cam: { pos: [-1.95, 1.8, 2.55], look: [-1.95, 1.12, 0.55], fov: 34 } }, move: "push", overlay: (t, cam) => bedHeads(cam, t, [{ x: -2.75, hair: "#8A4A2A" }, { x: -1.85, hair: "#1A1218", eyes: "sly", mouth: "smirk", talk: Math.abs(Math.sin(t * 11)) }]) },
    ] },
  // ---------------------------------------------------------------- Anne goes first (30-36)
  { id: "anneleaves", set: "room", wide: { pos: [0.2, 1.5, 6.4], look: [0.2, 1.1, 2.6], fov: 40 }, door: (T) => 0,
    actors: [{ id: "dad", cast: "THOMAS", at: [0.45, 0, 2.55], turn: -0.5 }, { id: "anne", cast: "ANNE_CHILD", at: [-1.55, 0, 3.0], turn: 0.4, expr: "happy" }, { id: "mary", cast: "MARY_CHILD", at: [-0.6, 0, 2.95], turn: 0.4 }],
    beats: [
      { line: 30, frame: { kind: "wide" }, label: "12 YEARS OLD" },
      { line: 31, act: { anne: "cheer" },  frame: { kind: "close", a: "anne", side: -0.3 }, expr: { anne: "grin" }, word: { text: "MARGARET OF AUSTRIA", small: "THE NETHERLANDS", y: 150, size: 46, at: 0.3 } },
      { line: 32, act: { mary: "slump" },  frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "sad" }, move: "static" },
      { line: 33, act: { dad: "point" },  frame: { kind: "two", a: "dad", b: "mary" }, expr: { dad: "flat" } },
      { line: 33, at: 0.55, frame: { kind: "close", a: "dad" } },
      { line: 34, act: { anne: { do: "walk", to: [7.2, 0, 0.4], walk: 2.6 }, mary: "wave" },  frame: { kind: "wide" }, expr: { mary: "sad", anne: "smug" } },
    ] },
  { id: "alone", set: "room", setProps: { window: "#2a3260", dark: true }, wide: { pos: [-2.55, 1.95, 3.0], look: [-2.6, 1.05, 0.6], fov: 36 },
    sleepers: [{ x: -0.45, len: 1.25, w: 0.72, gown: "#F2ECE2" }], actors: [],
    beats: [{ line: 35, frame: { kind: "wide" }, move: "pull", overlay: (t, cam) => bedHeads(cam, t, [{ x: -2.75, hair: "#8A4A2A", eyes: "open", mouth: "frown", brows: "sad", gaze: [0.09, 0.02], roll: 10 }]) }] },
  { id: "use", set: "room", wide: ROOM_WIDE, actors: [{ id: "dad", cast: "THOMAS", at: [4.3, 0, 2.15], turn: 0.35, expr: "smug" }],
    beats: [{ line: 36, frame: { kind: "close", a: "dad", side: -0.3 }, label: "13 YEARS OLD", move: "punch" }] },
];
