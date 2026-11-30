import React from "react";
import { MikoHead, Beard } from "./chars";
import { RomanHair } from "./roman";
import { Scene, project } from "./engine";
import { SetCam } from "./sets";

/** King's Mistress - Act 2 (lines 37-71): France. Louis's wedding, Mary Tudor marries for love, Francis I, "ma haquenee". */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const HALL: SetCam = { pos: [0, 2.3, 10.5], look: [0, 1.6, 0], fov: 42 };
const txt = (x: number, y: number, s: string, size: number, a: number) => a > 0 ? <text x={x} y={y} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={size} fill="#FFFEFC" opacity={a} filter="url(#eGlow)">{s}</text> : null;
const list = (items: string[], t: number, dur: number, x = 960) => <g>{items.map((w, k) => <g key={w}>{txt(x > 640 ? 1230 - (("- " + w).length * 12) : 60 + (("- " + w).length * 12), 100 + k * 50, "- " + w, 40, ss((t - (k / items.length) * dur * 0.85) / 0.15))}</g>)}</g>;

export const ACT2: Scene[] = [
  { id: "frcourt", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 20 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 21 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 22 }], set: "hall_fr", wide: HALL,
    actors: [{ id: "louis", cast: "LOUIS", at: [0, 0.4, 1.2], expr: "neutral" }, { id: "mt", cast: "MARY_TUDOR", at: [-0.2, 0, 3.2], turn: 0.1, expr: "worried" },
      { id: "mary", cast: "MARY_TEEN", at: [-1.3, 0, 4.2], turn: 0.3, expr: "happy" }, { id: "c1", cast: "COURTIER_A", at: [2.6, 0, 3.0], turn: -0.4 }, { id: "c2", cast: "COURTIER_C", at: [3.4, 0, 3.4], turn: -0.4 }],
    beats: [
      { line: 41, frame: { kind: "wide" }, word: { text: "FRANCE", small: "1514", y: 150, size: 64, at: 0.3 } },
      { line: 41, at: 0.5, frame: { kind: "close", a: "mt", side: 0.2 }, word: { text: "PRINCESS MARY TUDOR", y: 140, size: 44, at: 0.2 } },
      { line: 42, frame: { kind: "close", a: "mt" }, word: { text: "18", y: 160, size: 110, at: 0.1 } },
      { line: 42, at: 0.3, frame: { kind: "close", a: "louis" }, expr: { louis: "sad" }, move: "punch", overlay: (t, c, ctx) => <g>{txt(640, 160, "52", 110, ss(t / 0.15))}{list(["GOUT", "2 DEAD WIVES"], t - 0.6, ctx.dur, 1000)}</g> },
      { line: 43, act: { mary: "giggle" },  frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "grin" }, word: { text: "MAID OF HONOUR", y: 150, size: 54, at: 0.3 } },
      { line: 44, act: { mary: "curtsy" },  frame: { kind: "two", a: "mary", b: "mt" }, overlay: (t, c, ctx) => list(["CARRY THE TRAIN", "SMILE IN FRENCH", "NEVER YAWN"], t, ctx.dur) },
      { line: 44, at: 0.8, frame: { kind: "close", a: "mary" }, expr: { mary: "shock" }, move: "punch" },
    ] },
  { id: "wedding", extras: [{ n: 10, area: [-6, 6, 5.0, 8.0], kind: "court", face: [0, 2.6], seed: 61 }], set: "abbey", wide: { pos: [0, 2.2, 11], look: [0, 2.2, 0], fov: 44 },
    actors: [{ id: "louis", cast: "LOUIS", at: [0.5, 0, 2.6], turn: -0.3, expr: "worried" }, { id: "mt", cast: "MARY_TUDOR", at: [-0.5, 0, 2.6], turn: 0.3, expr: "flat" },
      { id: "helper", cast: "COURTIER_A", at: [1.4, 0, 3.0], turn: -0.5, expr: "worried" }, { id: "mary", cast: "MARY_TEEN", at: [-1.4, 0, 4.0], turn: 0.3 }],
    beats: [
      { line: 45, act: { louis: "nod", helper: "give" },  frame: { kind: "wide" } },
      { line: 45, at: 0.5, frame: { kind: "two", a: "louis", b: "helper" }, expr: { louis: "sad" }, move: "static" },
    ] },
  { id: "louisdead", set: "room", setProps: { window: "#2a3260" }, wide: { pos: [-2.3, 1.75, 3.25], look: [-2.3, 1.05, 0.55], fov: 38 },
    sleepers: [{ x: 0, len: 1.75, w: 1.1, gown: "#2A4A8A" }], actors: [],
    beats: [{ line: 46, frame: { kind: "wide" }, label: "3 MONTHS LATER", move: "pull",
      overlay: (t, cam) => { const p = project(cam, [-2.3, 1.19, 0.66]); return <g transform={`translate(${p.x} ${p.y})`}><MikoHead cx={0} cy={0} r={p.ppu * 0.2} eyes="closed" brows="flat" mouth="flat" curl={false} shape="box" light={{ fill: ["#EEE8E4", "#D8D2D0"] }} under={<Beard color="#D8D4CC" seed={2} />} hair={<RomanHair kind="crown" color="#D8D8D8" />} /></g>; } }] },
  { id: "whispers", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 25 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 26 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 27 }], set: "hall_fr", wide: HALL,
    actors: [{ id: "c1", cast: "COURTIER_B", at: [-0.5, 0, 3.4], turn: 0.4, expr: "smug" }, { id: "c2", cast: "COURTIER_C", at: [0.4, 0, 3.4], turn: -0.4, expr: "shock" },
      { id: "mt", cast: "MARY_TUDOR", at: [3.4, 0, 1.6], turn: -0.2, expr: "flat" }, { id: "mary", cast: "MARY_TEEN", at: [-2.6, 0, 2.6], turn: 0.4, expr: "worried" },
      { id: "brandon", cast: "BRANDON", at: [4.4, 0, 1.8], turn: -0.4, expr: "happy" }],
    beats: [
      { line: 47, act: { c1: "whisper", c2: "cheeks" },  frame: { kind: "two", a: "c1", b: "c2" }, word: { text: "WORE HIM OUT", y: 140, size: 54, at: 0.6 } },
      { line: 48, frame: { kind: "close", a: "mary", side: 0.3 } },
      { line: 49, act: { brandon: "give", mt: "giggle" },  frame: { kind: "two", a: "mt", b: "brandon" }, expr: { mt: "love", brandon: "grin" }, word: { text: "CHARLES BRANDON", y: 140, size: 50, at: 0.5 } },
      { line: 50, act: { mt: "giggle" },  frame: { kind: "close", a: "mt" }, expr: { mt: "wink" }, move: "punch" },
    ] },
  { id: "henryangry", set: "hall_en", wide: { pos: [0, 2.2, 10], look: [0, 1.6, 0], fov: 42 },
    actors: [{ id: "king", cast: "HENRY", at: [0, 0.4, 1.2], expr: "angry" }],
    beats: [
      { line: 51, act: { king: [{ do: "stomp" }, { do: "laugh", at: 2.2 }] },  frame: { kind: "close", a: "king" }, move: "punch", word: { text: "FINED", y: 150, size: 80, at: 0.4 } },
      { line: 51, at: 0.6, frame: { kind: "close", a: "king", side: 0.3 }, expr: { king: "grin" }, word: { text: "FORGIVEN", y: 150, size: 70, at: 0.2 } },
    ] },
  { id: "marydreams", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 30 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 31 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 32 }], set: "hall_fr", wide: HALL,
    actors: [{ id: "mary", cast: "MARY_TEEN", at: [-0.6, 0, 3.6], turn: 0.2, expr: "love" }, { id: "dad", cast: "THOMAS", at: [0.9, 0, 3.6], turn: -0.3, expr: "flat" }],
    beats: [
      { line: 52, act: { mary: "heart" },  frame: { kind: "close", a: "mary" }, word: { text: "MARRY FOR LOVE", y: 150, size: 56, at: 0.5 } },
      { line: 53, act: { mary: "slump" },  frame: { kind: "close", a: "mary" }, expr: { mary: "flat" }, move: "punch", overlay: (t, c, ctx) => <g>{txt(420, 170, "PRINCESS", 50, ss((t - 0.2) / 0.15))}{txt(860, 170, "BOLEYN", 50, ss((t - ctx.dur * 0.55) / 0.15))}</g> },
      { line: 54, frame: { kind: "two", a: "dad", b: "mary" } },
      { line: 55, act: { dad: "point" },  frame: { kind: "close", a: "dad", side: -0.3 }, move: "static" },
    ] },
  { id: "francis", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 35 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 36 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 37 }], set: "hall_fr", wide: HALL,
    actors: [{ id: "fr", cast: "FRANCIS", at: [0, 0.4, 1.2], expr: "smug" }, { id: "c1", cast: "COURTIER_A", at: [-2.2, 0, 3.2], turn: 0.4 }, { id: "c2", cast: "COURTIER_B", at: [-3.0, 0, 3.6], turn: 0.4, expr: "smug" },
      { id: "c3", cast: "COURTIER_C", at: [2.4, 0, 3.3], turn: -0.4 }, { id: "mary", cast: "MARY_TEEN", at: [1.2, 0, 4.4], turn: -0.3 }, { id: "anne", cast: "ANNE_TEEN", at: [3.2, 0, 4.2], turn: -0.4, expr: "smug" }],
    beats: [
      { line: 56, act: { fr: "hips" },  frame: { kind: "wide" }, word: { text: "FRANCIS I", small: "KING OF FRANCE", y: 150, size: 60, at: 0.4 } },
      { line: 57, act: { fr: "wave" },  frame: { kind: "close", a: "fr" }, overlay: (t, c, ctx) => list(["TALL", "CHARMING", "THE NOSE"], t, ctx.dur, 1000) },
      { line: 58, frame: { kind: "wide" }, move: "push" },
      { line: 59, act: { c2: "whisper" },  frame: { kind: "two", a: "c2", b: "c1" }, expr: { c1: "smug" } },
      { line: 60, frame: { kind: "close", a: "anne", side: -0.3 }, word: { text: "QUEEN CLAUDE'S COURT", y: 150, size: 46, at: 0.4 } },
      { line: 61, act: { anne: "pray" },  frame: { kind: "close", a: "anne" }, overlay: (t, c, ctx) => list(["PIOUS", "KIND", "PREGNANT. AGAIN."], t, ctx.dur, 1000) },
      { line: 62, act: { anne: "shake" },  frame: { kind: "close", a: "anne", side: 0.3 }, expr: { anne: "smug" }, overlay: (t, c, ctx) => <g>{["NON", "NO", "NEIN", "NO."].map((w, k) => <g key={w}>{txt(260 + k * 250, 170, w, 48, ss((t - (k / 4) * ctx.dur * 0.8) / 0.12))}</g>)}</g> },
      { line: 63, frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "worried" }, move: "static" },
    ] },
  { id: "dance", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 40 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 41 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 42 }], set: "hall_fr", setProps: { candles: 1.4 }, wide: HALL,
    actors: [{ id: "fr", cast: "FRANCIS", at: [0.6, 0, 3.4], turn: -0.4, expr: "smug" }, { id: "mary", cast: "MARY_TEEN", at: [-0.5, 0, 3.4], turn: 0.4, expr: "love" },
      { id: "c1", cast: "COURTIER_A", at: [-3.0, 0, 2.6], turn: 0.4 }, { id: "c2", cast: "COURTIER_B", at: [3.0, 0, 2.6], turn: -0.4, expr: "smug" }],
    beats: [
      { line: 64, act: { fr: "dance", mary: "dance" },  frame: { kind: "wide" }, label: "18 YEARS OLD" },
      { line: 65, act: { fr: "bow" },  frame: { kind: "ots", a: "fr", over: "mary" } },
      { line: 66, act: { mary: "curtsy" },  frame: { kind: "ots", a: "mary", over: "fr" }, expr: { mary: "happy" } },
      { line: 67, act: { fr: "point" },  frame: { kind: "close", a: "fr" }, expr: { fr: "wink" }, move: "punch" },
    ] },
  { id: "hisrooms", set: "room", setProps: { window: "#2a3260" }, wide: { pos: [4.6, 1.6, 5.4], look: [7.0, 1.3, 0.4], fov: 40 }, door: () => 0.85,
    actors: [{ id: "mary", cast: "MARY_TEEN", at: [6.2, 0, 1.6], turn: 0.5, expr: "worried" }],
    beats: [
      { line: 68, frame: { kind: "wide" }, move: "push", word: { text: "NOBODY SAYS NO", y: 150, size: 54, at: 0.6 } },
      { line: 69, frame: { kind: "close", a: "mary", side: -0.3 }, expr: { mary: "sad" }, move: "static", label: "A FEW MONTHS LATER" },
    ] },
  { id: "haquenee", extras: [{ n: 9, area: [-6.5, 6.5, 1.4, 2.4], kind: "court", face: [0, 4], seed: 45 }, { n: 4, area: [-6.8, -4.2, 3.6, 6.2], kind: "court", face: [0, 4], seed: 46 }, { n: 4, area: [4.2, 6.8, 3.6, 6.2], kind: "court", face: [0, 4], seed: 47 }], set: "hall_fr", setProps: { table: true, candles: 1.2 }, wide: HALL,
    actors: [{ id: "fr", cast: "FRANCIS", at: [1.0, 0, 3.0], turn: -0.3, expr: "laugh" }, { id: "c1", cast: "COURTIER_A", at: [2.1, 0, 3.2], turn: -0.4, expr: "laugh" },
      { id: "c2", cast: "COURTIER_B", at: [-2.4, 0, 3.0], turn: 0.4, expr: "smug" }, { id: "mary", cast: "MARY_TEEN", at: [-1.2, 0, 4.6], turn: 0.4, expr: "happy" },
      { id: "anne", cast: "ANNE_TEEN", at: [-3.2, 0, 4.4], turn: 0.4, expr: "smug" }],
    beats: [
      { line: 70, frame: { kind: "wide" } },
      { line: 71, act: { fr: "point" },  frame: { kind: "close", a: "fr" }, move: "punch", word: { text: "MA HAQUENÉE!", y: 150, size: 70, at: 0.2 } },
      { line: 72, act: { c1: "laugh", mary: "laugh", c2: "laugh" },  frame: { kind: "wide" }, expr: { mary: "laugh", c2: "laugh" } },
      { line: 72, at: 0.6, frame: { kind: "close", a: "mary" }, move: "static" },
      { line: 73, act: { anne: "arms_crossed" },  frame: { kind: "close", a: "anne", side: 0.3 }, expr: { anne: "flat" }, move: "punch" },
      { line: 74, frame: { kind: "close", a: "mary" }, expr: { mary: "sad" }, label: "19 YEARS OLD", move: "pull" },
    ] },
  { id: "home", set: "room", wide: { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 },
    actors: [{ id: "dad", cast: "THOMAS", at: [0.8, 0, 2.6], turn: -0.3, expr: "flat" }, { id: "mary", cast: "MARY_TEEN", at: [-0.5, 0, 2.8], turn: 0.3, expr: "sad" }],
    beats: [
      { line: 75, act: { dad: "think" },  frame: { kind: "two", a: "dad", b: "mary" } },
      { line: 75, at: 0.55, frame: { kind: "close", a: "dad" }, expr: { dad: "angry" }, word: { text: "CAN IT BE FIXED?", y: 150, size: 50, at: 0.2 } },
    ] },
];
