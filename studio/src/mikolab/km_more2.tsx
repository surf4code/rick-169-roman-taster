import React from "react";
import { Scene, Beat, CAST, project } from "./engine";
import { SetCam } from "./sets";
import { Beard, MikoHead } from "./chars";
import { RomanHair, HairKind } from "./roman";
import { Deer, Cow, Gulls, MapInsert, LadderInsert, ParcelInsert, CandleInsert, TriangleInsert, CoinsInsert, DocInsert } from "./km_fx";
import { horseAt, S, W, ins, BLACK, GARDEN, HARBOR, STREET, STUDY, PARK, ROOM, PAPAL, TILT, STABLE } from "./km_more";

/** Round 2, second half (lines 82-211): new shots that show what the narrator says. See km_more.tsx for the first half. */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
Object.assign(CAST, {
  HENRY_CHILD: { h: 1.0, fig: { outfit: "doublet", build: 0.85, color: ["#5A6070", "#4A5060"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "feathercap", hairColor: "#9A4E2A", head: { eyes: "open", brows: "sad", mouth: "flat", curl: false, shape: "round", light: SKIN } } },
  GUARD: { h: 1.8, fig: { outfit: "doublet", build: 1.2, color: ["#8A1E2A", "#6E1620"], accent: "#D8AC3C", legs: "#2a2a34", hair: "soldiercap", hairColor: "#2a1a14", head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", under: <Beard color="#3a2418" seed={41} />, light: SKIN } } },
});
const cards = (cam: SetCam, t: number) => {
  const pts = [-0.6, -0.2, 0.2, 0.6].map((x, k) => ({ q: project(cam, [x, 0.9, 4.0]), k }));
  return <g>{pts.map(({ q, k }) => <g key={k} transform={`translate(${q.x} ${q.y}) rotate(${(k - 1.5) * 8 + Math.sin(t * 2 + k) * 2})`}>
    <rect x={-q.ppu * 0.08} y={-q.ppu * 0.12} width={q.ppu * 0.16} height={q.ppu * 0.22} rx={4} fill="#F8F4EA" stroke="#1c100c" strokeWidth={3} />
    <text x={0} y={q.ppu * 0.03} textAnchor="middle" fontSize={q.ppu * 0.1} fontWeight={700} fill={k % 2 ? "#B21E2E" : "#1c100c"}>{["K", "Q", "J", "A"][k]}</text></g>)}</g>;
};
const Portrait: React.FC<{ r: number; hair: HairKind; col: string; k: number }> = ({ r, hair, col, k }) =>
  <MikoHead cx={0} cy={0} r={r} eyes={(["lash", "half", "open"] as const)[k]} brows="flat" mouth={(["smile", "flat", "smirk"] as const)[k]} curl={false} shape="egg" light={LADY} hair={<RomanHair kind={hair} color={col} />} />;
const portraits = (t: number) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#4a2e24" />
  {([["MARY", "frenchhood", "#9A4E2A"], ["MARY?", "gable", "#3a2418"], ["MARY??", "coif", "#C8A060"]] as [string, HairKind, string][]).map(([lab, hair, col], k) => { const x = 280 + k * 360, a = ss((t - k * 0.3) / 0.25);
    return <g key={k} opacity={a} transform={`translate(${x} 340) rotate(${(k - 1) * 3})`}><rect x={-130} y={-170} width={260} height={330} fill="#D8AC3C" stroke="#1c100c" strokeWidth={6} /><rect x={-108} y={-148} width={216} height={286} fill="#3a4a5a" />
      <g transform="translate(0 -10)"><Portrait r={78} hair={hair} col={col} k={k} /></g>
      <text x={0} y={215} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={36} fill="#FFFEFC">{lab}</text></g>; })}</g>;
/** a horse's head + neck looking over a stall half-door (stable) */
export const horseHead = (x: number, y: number, s: number, t: number, coat: string) => { const I = "#1c100c", dark = coat === "#2a1e1a" ? "#4a3a32" : "#2a1a12", muz = coat === "#2a1e1a" ? "#3a2e2a" : "#5a4a42";
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
  {/* neck rising from behind the half door, mane along its crest */}
  <path d="M -40 44 C -42 2 -28 -46 0 -74 L 44 -54 C 32 -28 26 4 28 44 Z" fill={coat} stroke={I} strokeWidth={7} strokeLinejoin="round" />
  <path d="M -40 40 C -42 0 -30 -44 -4 -72 L 6 -64 C -16 -42 -26 -6 -26 40 Z" fill={dark} stroke={I} strokeWidth={4} strokeLinejoin="round" />
  <g transform={`rotate(${Math.sin(t * 1.3) * 4} 14 -70)`}>
    {/* head: poll to muzzle, angled down-forward */}
    <path d="M 0 -84 C 20 -100 46 -92 60 -70 L 94 -26 C 104 -10 98 8 80 8 C 66 8 56 0 46 -12 L 26 -36 C 12 -52 0 -66 0 -84 Z" fill={coat} stroke={I} strokeWidth={7} strokeLinejoin="round" />
    <path d="M 74 -30 C 88 -24 98 -12 94 0 C 88 8 74 8 64 0 C 60 -10 64 -24 74 -30 Z" fill={muz} opacity={0.55} />
    <ellipse cx={90} cy={-10} rx={4} ry={6} transform="rotate(-35 90 -10)" fill={I} />
    <path d="M 70 4 Q 80 8 90 5" fill="none" stroke={I} strokeWidth={3} strokeLinecap="round" />
    <circle cx={36} cy={-66} r={6} fill={I} /><circle cx={38} cy={-68} r={2} fill="#FFFFFF" />
    {/* ears + forelock */}
    <path d="M 4 -86 L 6 -118 L 20 -92 Z" fill={coat} stroke={I} strokeWidth={5} strokeLinejoin="round" />
    <path d="M 16 -92 L 24 -122 L 32 -90 Z" fill={coat} stroke={I} strokeWidth={5} strokeLinejoin="round" />
    <path d="M 8 -90 C 22 -86 30 -76 26 -60 C 18 -68 8 -76 8 -90 Z" fill={dark} stroke={I} strokeWidth={3} strokeLinejoin="round" />
    {/* halter */}
    <path d="M 10 -84 L 30 -70 L 56 -50 L 76 -28" fill="none" stroke="#7A2A1A" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M 56 -50 L 46 -24" fill="none" stroke="#7A2A1A" strokeWidth={6} strokeLinecap="round" /><circle cx={56} cy={-50} r={4.5} fill="#D8AC3C" stroke={I} strokeWidth={2} />
  </g></g>; };
const flying = (t: number, n: number, x0: number) => <g>{Array.from({ length: n }, (_, k) => { const u = ((t * 1.1 + k * 0.2) % 1), sd = k % 2 ? 1 : -1, x = x0 + 120 + sd * (220 + u * 360), y = 480 - u * 240 + u * u * 140; return <rect key={k} x={x - 30} y={y - 40} width={60} height={80} fill="#F2E8D4" stroke="#1c100c" strokeWidth={3} transform={`rotate(${u * 240 * sd} ${x} ${y})`} opacity={1 - u} />; })}</g>;

export const MORE2: Scene[] = [
  // L82 the wedding itself (chapel), then the hall from "gentleman"
  S("careywed", "chapel", { pos: [0, 1.75, 6.0], look: [0, 1.5, 1.6], fov: 40 }, [{ id: "mary", cast: "MARY", at: [-0.85, 0, 2.1], turn: 0.35, expr: "flat" }, { id: "carey", cast: "CAREY", at: [0.85, 0, 2.1], turn: -0.35, expr: "happy" }, { id: "pr", cast: "PRIEST", at: [0, 0, 1.25], expr: "flat" }],
    [{ line: 82, frame: { kind: "wide" }, act: { pr: { do: "read", prop: "book" }, carey: { do: "give", prop: "ring", at: 1.4 } }, move: "push", word: W("FEBRUARY 1520", undefined, 56, 0.2) }]),
  // L83 "...a distant COUSIN of the King"
  S("cousin", "hall_en", { pos: [0, 1.9, 7.4], look: [0, 1.6, 2.4], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [-0.55, 0, 2.6], turn: 0.3, expr: "happy" }, { id: "carey", cast: "CAREY", at: [0.55, 0, 2.6], turn: -0.3, expr: "grin" }],
    [{ line: 83, atWord: "cousin", frame: { kind: "two", a: "henry", b: "carey" }, act: { henry: "hug", carey: "nod" }, move: "arc", word: W("A DISTANT COUSIN", "(= A PERSONALITY)", 50, 0.2) }], { setProps: { throne: false } }),
  // L87 the six shillings and eight pence / L88 "the price of a good COW"
  S("gift", "black", BLACK, [], [{ line: 87, atWord: "gift", frame: { kind: "wide" }, overlay: ins((t) => <CoinsInsert t={t} n={8} label="6s 8d" small="THE KING'S WEDDING GIFT" />) }]),
  S("cow", "park", { pos: [0, 1.6, 10], look: [0, 1.1, 3], fov: 40 }, [], [{ line: 88, atWord: "cow", frame: { kind: "wide" }, move: "push",
    overlay: (t, cam) => { const q = project(cam, [0.2, 0, 4.6]); return <Cow x={q.x} y={q.y} s={q.ppu * 0.009} t={t} tag="6s 8d" />; }, word: W("= ONE GOOD COW", undefined, 56, 0.2) }], { setProps: { road: false } }),
  // L92 "That SPRING, he starts storming you"
  S("chase", "garden", GARDEN, [{ id: "mary", cast: "MARY", at: [-1.6, 0, 3.4], turn: 0.5, expr: "laugh" }, { id: "henry", cast: "HENRY", at: [1.4, 0, 3.6], turn: -0.5, expr: "love" }],
    [{ line: 92, atWord: "spring", frame: { kind: "wide" }, act: { mary: { do: "walk", to: [-0.6, 0, 1.8], walk: 1.6 }, henry: [{ do: "walk", to: [0.2, 0, 2.6], walk: 1.6 }, { do: "heart", at: 1.7 }] }, move: "panL", word: W("SPRING", undefined, 56, 0.1) }], { setProps: { spring: true } }),
  // L95 "...land, money, and offices. Your father becomes TREASURER"
  S("lands", "black", BLACK, [], [{ line: 95, atWord: "land", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="By the King's Grace" lines={["To William Carey:", "the manor of ...", "the manor of ...", "and 50 pounds a year"]} />) }]),
  S("treasurer", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "grin" }],
    [{ line: 95, atWord: "father", frame: { kind: "wide" }, act: { dad: { do: "purse" } }, move: "push", word: W("THE KING'S MONEY MAN", undefined, 56, 0.2) }], { setProps: { theme: "boleyn", papers: 1 } }),
  // L96-98 the warship MARY BOLEYN, and the sisters on the quay
  S("warship", "harbor", HARBOR, [{ id: "mary", cast: "MARY", at: [-0.6, 0, 3.0], turn: 0.35, expr: "shock" }, { id: "anne", cast: "ANNE", at: [0.7, 0, 3.1], turn: -0.35, expr: "smug" }],
    [{ line: 96, atWord: "warships", frame: { kind: "wide" }, move: "tiltU", overlay: ins((t) => <Gulls t={t} n={3} />), word: W("THE MARY BOLEYN", "A WARSHIP", 60, 0.2) },
     { line: 97, frame: { kind: "close", a: "mary", side: 0.25 }, act: { mary: "cheeks" }, move: "push" },
     { line: 98, frame: { kind: "two", a: "anne", b: "mary" }, act: { anne: "hand_hip" }, expr: { mary: "flat" }, move: "arc" }], { setProps: { kind: "dover" } }),
  // L100 "Her HUSBAND. Her FATHER. Her BROTHER."
  S("men", "garden", { pos: [0, 1.8, 8.6], look: [0, 1.5, 2.4], fov: 38 }, [{ id: "carey", cast: "CAREY", at: [-1.4, 0, 2.6], turn: 0.1, expr: "grin" }, { id: "dad", cast: "THOMAS", at: [0, 0, 2.5], expr: "grin" }, { id: "george", cast: "GEORGE", at: [1.4, 0, 2.6], turn: -0.1, expr: "grin" }],
    [{ line: 100, atWord: "husband", frame: { kind: "close", a: "carey", side: 0.2 }, act: { carey: "purse" }, move: "punch", word: W("HUSBAND", undefined, 56, 0.05) },
     { line: 100, atWord: "father", frame: { kind: "close", a: "dad" }, act: { dad: "purse" }, move: "punch", word: W("FATHER", undefined, 56, 0.05) },
     { line: 100, atWord: "brother", frame: { kind: "wide" }, act: { george: "cheer", carey: "cheer", dad: { do: "cheer", at: 0.2 } }, move: "pull", word: W("BROTHER", undefined, 56, 0.05) }]),
  // L101 the candle
  S("candle", "black", BLACK, [], [{ line: 101, atWord: "candle", frame: { kind: "wide" }, overlay: ins((t) => <CandleInsert t={t} out={3.0} />) }]),
  // L103 SONGS, JOUSTS, LAUGHS
  S("songs", "hall_en", { pos: [0.3, 1.8, 6.6], look: [0, 1.6, 2.4], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0, 0, 2.6], expr: "happy" }],
    [{ line: 103, atWord: "songs", frame: { kind: "close", a: "henry" }, act: { henry: "lute" }, move: "arc", word: W("WRITES SONGS", undefined, 52, 0.05) }], { setProps: { throne: false, candles: 1.4 } }),
  S("joust", "tiltyard", TILT, [], [{ line: 103, atWord: "jousts", frame: { kind: "wide" }, move: "panR",
    overlay: (t, cam) => horseAt(cam, -6.5, 3.0, t, { vx: 6.0, rider: "HENRY", gait: "trot", coat: "#E8E0D0", mane: "#B8B0A0", cloth: "#2a6a3a", lance: true, riderExpr: { eyes: "happy", mouth: "grin" }, riderTurn: 0.2, id: "jst" }), word: W("JOUSTS", undefined, 60, 0.05) }],
    { extras: [{ n: 14, area: [-9, 9, -3.6, -2.4], kind: "court", y: 1.2, face: [0, 4], seed: 801 }] }),
  S("hlaugh", "hall_en", { pos: [0, 1.8, 6.2], look: [0, 1.6, 2.6], fov: 36 }, [{ id: "henry", cast: "HENRY", at: [0, 0, 2.7], expr: "laugh" }],
    [{ line: 103, atWord: "laughs", frame: { kind: "close", a: "henry" }, act: { henry: "laugh" }, move: "punch" }]),
  // L107 riding in the deer park, cards, cheating, letting you win once
  S("ride", "park", PARK, [], [{ line: 107, frame: { kind: "wide" }, move: "panR", word: W("GREENWICH", "THE DEER PARK", 56, 0.4),
    overlay: (t, cam) => { const d = project(cam, [6.5, 0, -1.5]); return <g>{d.z > 0 && <Deer x={d.x} y={d.y} s={d.ppu * 0.011} t={t} pose="graze" dir={-1} />}
      {horseAt(cam, -0.6, 3.4, t, { vx: 0.9, rider: "HENRY", gait: "walk", coat: "#E8E0D0", mane: "#B8B0A0", cloth: "#7A1E2A", riderExpr: { eyes: "happy", mouth: "grin" }, id: "rh" })}
      {horseAt(cam, -5.4, 4.3, t, { vx: 0.9, rider: "MARY", gait: "walk", coat: "#6a4a32", cloth: "#2A4A8A", riderExpr: { eyes: "happy", mouth: "smile", blush: true }, id: "rm" })}</g>; } }]),
  S("cards", "hall_en", { pos: [0, 1.9, 8.2], look: [0, 1.25, 3.4], fov: 36 }, [{ id: "henry", cast: "HENRY", at: [0.6, 0, 3.1], turn: -0.35, expr: "smug" }, { id: "mary", cast: "MARY", at: [-0.6, 0, 3.15], turn: 0.35, expr: "happy" }],
    [{ line: 107, atWord: "card", frame: { kind: "wide" }, move: "push", overlay: (t, cam) => cards(cam, t), word: W("CARDS", undefined, 56, 0.1) },
     { line: 107, atWord: "cheats", frame: { kind: "close", a: "henry", side: -0.25 }, act: { henry: "wink" }, move: "punch", word: W("CHEATS", undefined, 56, 0.1) },
     { line: 107, atWord: "win", frame: { kind: "close", a: "mary", side: 0.25 }, act: { mary: "cheer" }, move: "punch", word: W("ONCE.", undefined, 60, 0.1) }], { setProps: { throne: false, table: true, candles: 1.3 } }),
  // L108 "passed around like a PARCEL"
  S("parcel", "black", BLACK, [], [{ line: 108, atWord: "passed", frame: { kind: "wide" }, overlay: ins((t, d) => <ParcelInsert t={t} dur={d} />) }]),
  // L109 "The Queen ALWAYS knows"
  S("watching", "garden", GARDEN, [{ id: "cat", cast: "CATHERINE", at: [-1.8, 0, 4.6], turn: 0.6, expr: "flat" }, { id: "henry", cast: "HENRY", at: [0.6, 0, 2.0], turn: -0.3, expr: "love" }, { id: "mary", cast: "MARY", at: [1.5, 0, 2.1], turn: 0.3, expr: "love" }],
    [{ line: 109, atWord: "always", frame: { kind: "wide" }, act: { henry: { do: "walk", to: [2.2, 0, 1.8], walk: 2 }, mary: { do: "walk", to: [3.0, 0, 1.9], walk: 2 } }, move: "panL", word: W("SHE ALWAYS KNOWS", undefined, 50, 0.3) }]),
  // L115 "...kings don't think of people as PERMANENT"
  S("walksoff", "garden", GARDEN, [{ id: "henry", cast: "HENRY", at: [0.4, 0, 2.6], turn: -0.2, expr: "flat" }, { id: "mary", cast: "MARY", at: [-0.6, 0, 3.0], turn: 0.3, expr: "sad" }],
    [{ line: 115, atWord: "kings", frame: { kind: "wide" }, act: { henry: { do: "walk", to: [3.6, 0, 1.6], walk: 2.6 } }, move: "pull", word: W("NOT PERMANENT", undefined, 52, 0.6) }], { setProps: { time: "dusk" } }),
  // L116 "You name him HENRY" -> the christening
  S("christen", "chapel", { pos: [0, 1.7, 5.6], look: [0, 1.45, 1.8], fov: 38 }, [{ id: "pr", cast: "PRIEST", at: [0, 0, 1.6], expr: "happy", hold: "baby" }, { id: "mary", cast: "MARY", at: [-1.0, 0, 2.3], turn: 0.4, expr: "happy" }, { id: "carey", cast: "CAREY", at: [1.0, 0, 2.3], turn: -0.4, expr: "worried" }],
    [{ line: 116, atWord: "name", frame: { kind: "wide" }, move: "push", word: W("HENRY", "(INTERESTING CHOICE)", 66, 0.2) }]),
  // L117 counting on his FINGERS
  S("count", "study", STUDY, [{ id: "carey", cast: "CAREY", at: [0, 0, 0.9], expr: "worried" }],
    [{ line: 117, atWord: "fingers", frame: { kind: "close", a: "carey" }, act: { carey: "think" }, move: "push",
      overlay: ins((t) => <g>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, k) => { const a = ss((t - k * 0.22) / 0.12); return a > 0 ? <text key={n} x={110 + (k % 3) * 95} y={150 + Math.floor(k / 3) * 85} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={54} fill="#FFFEFC" opacity={a} filter="url(#eGlow)">{n}{k === 8 ? "?" : ""}</text> : null; })}</g>) }], { setProps: { theme: "scholar" } }),
  // L121 "Anne is back from France"
  S("anneback", "harbor", HARBOR, [{ id: "anne", cast: "ANNE", at: [2.1, 0, 1.0], turn: -0.3, expr: "smug" }, { id: "page", cast: "PAGE", at: [-1.4, 0, 3.0], turn: 0.4, expr: "shock" }],
    [{ line: 121, frame: { kind: "wide" }, act: { anne: { do: "walk", to: [0.3, 0, 3.0], walk: 2.4 }, page: { do: "bow", at: 1.6 } }, move: "push", word: W("BACK FROM FRANCE", undefined, 54, 0.2), overlay: ins((t) => <Gulls t={t} n={2} />) }], { setProps: { kind: "dover" } }),
  // L122 LETTERS, JEWELS, a DEER
  S("gifts", "garden", { pos: [0.4, 1.8, 7.6], look: [0, 1.5, 2.4], fov: 38 }, [{ id: "anne", cast: "ANNE", at: [-0.6, 0, 2.6], turn: 0.35, expr: "flat" }, { id: "page", cast: "PAGE", at: [0.6, 0, 2.6], turn: -0.35, expr: "happy" }],
    [{ line: 122, atWord: "letters", frame: { kind: "two", a: "anne", b: "page" }, act: { page: { do: "give", prop: "letter" } }, move: "push", word: W("LETTERS", undefined, 54, 0.05) },
     { line: 122, atWord: "jewels", frame: { kind: "close", a: "page", side: -0.2 }, act: { page: { do: "give", prop: "ring" } }, move: "punch", word: W("JEWELS", undefined, 54, 0.05) }]),
  S("deergift", "garden", GARDEN, [{ id: "anne", cast: "ANNE", at: [-1.4, 0, 2.6], turn: 0.4, expr: "shock" }, { id: "man", cast: "TOWNSMAN", at: [1.8, 0, 3.0], turn: -0.4, expr: "grin" }],
    [{ line: 122, atWord: "deer", frame: { kind: "wide" }, act: { man: { do: "walk", to: [0.9, 0, 2.9], walk: 1.6 } }, move: "push", word: W("A DEER", "HE HUNTED HIMSELF", 56, 0.1),
      overlay: (t, cam) => { const q = project(cam, [2.6 - Math.min(1, t / 1.6) * 0.9, 0, 3.3]); return <Deer x={q.x} y={q.y} s={q.ppu * 0.01} t={t} pose="alert" dir={-1} bow />; } }]),
  // L126 "It drives him MAD"
  S("mad", "study", STUDY, [{ id: "henry", cast: "HENRY", at: [0.9, 0, 2.6], turn: -0.2, expr: "angry" }],
    [{ line: 126, atWord: "drives", frame: { kind: "wide" }, act: { henry: [{ do: "stomp" }, { do: "stomp", at: 0.8 }] }, move: "punch", word: W("MAD", undefined, 80, 0.2), overlay: ins((t) => flying(t, 5, 520)) }],
    { setProps: { theme: "boleyn", papers: 2 } }),
  // L131 "The BIBLE, he says"
  S("bible", "chapel", { pos: [0, 1.7, 5.8], look: [0, 1.5, 1.8], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0.7, 0, 2.2], turn: -0.4, expr: "angry" }, { id: "pr", cast: "PRIEST", at: [-0.6, 0, 2.0], turn: 0.4, expr: "worried" }],
    [{ line: 131, atWord: "Bible", frame: { kind: "two", a: "pr", b: "henry" }, act: { pr: { do: "read", prop: "book" }, henry: { do: "point", at: 0.3 } }, move: "arc", word: W("LEVITICUS 20:21", undefined, 46, 0.3) }]),
  // L132-133 the forbidden triangle
  S("triangle", "black", BLACK, [], [{ line: 132, atWord: "sister", frame: { kind: "wide" }, overlay: ins((t) => <TriangleInsert t={t} stamp={4.4} />) }]),
  // L134 the Pope; the dispensation
  S("pope", "papal", PAPAL, [{ id: "pope", cast: "POPE", at: [1.3, 0.4, 1.35], turn: -0.2, expr: "flat" }, { id: "c1", cast: "CARDINAL", at: [-1.4, 0, 3.0], turn: 0.3 }, { id: "c2", cast: "CARDINAL", at: [-0.3, 0, 3.4], turn: 0.2 }],
    [{ line: 134, atWord: "Pope", frame: { kind: "wide" }, act: { pope: { do: "read", prop: "letter" }, c1: "think", c2: { do: "shrug", at: 0.6 } }, move: "push", word: W("THE POPE", "ROME", 56, 0.2) }]),
  S("dispens", "black", BLACK, [], [{ line: 134, atWord: "special", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="Special Permission" lines={["for the King to marry", "the Lady Anne Boleyn,", "notwithstanding her", "sister ... (cough)"]} />) }]),
  // L136 the sweating sickness comes to LONDON
  S("plague", "street", STREET, [{ id: "a", cast: "TOWNSMAN", at: [-0.8, 0, 3.4], turn: 0.3, expr: "worried" }, { id: "b", cast: "TOWNWOMAN", at: [0.7, 0, 3.0], turn: -0.3, expr: "worried" }],
    [{ line: 136, frame: { kind: "wide" }, act: { a: [{ do: "sweat" }, { do: "slump", at: 1.4 }], b: { do: "cheeks", at: 0.8 } }, move: "push", word: W("LONDON", "SUMMER 1528", 60, 0.4) }],
    { setProps: { plague: true }, extras: [{ n: 5, area: [-2, 2, -8, -2], kind: "town", face: [0, 6], seed: 902 }] }),
  // L137 "MERRY at dinner and DEAD by supper"
  S("merry", "hall_en", { pos: [0, 1.9, 8.2], look: [0, 1.25, 3.4], fov: 38 }, [{ id: "g1", cast: "COURTIER_A", at: [-1.2, 0, 3.1], turn: 0.2, expr: "laugh" }, { id: "g2", cast: "COURTIER_B", at: [0, 0, 3.15], expr: "laugh" }, { id: "g3", cast: "SUITOR_B", at: [1.2, 0, 3.1], turn: -0.2, expr: "laugh" }],
    [{ line: 137, atWord: "happy", frame: { kind: "wide" }, act: { g1: "toast", g2: "laugh", g3: { do: "toast", at: 0.3 } }, move: "push", word: W("HAPPY AT LUNCH", undefined, 50, 0.1) },
     { line: 137, atWord: "dead", frame: { kind: "close", a: "g3", side: -0.2 }, act: { g3: [{ do: "sweat" }, { do: "slump", at: 0.3 }] }, expr: { g3: "dead" }, move: "punch", word: W("DEAD BY DINNER", undefined, 50, 0.1) }], { setProps: { throne: false, table: true } }),
  // L139 "a pile of DEBTS"
  S("debtsdoc", "black", BLACK, [], [{ line: 139, atWord: "debts", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="Debts" lines={["the tailor ...... 30 pounds", "the vintner ..... 12 pounds", "the apothecary ... 9 pounds", "income ........... 0"]} seal={false} bg={["#5a4a4a", "#1c1414"]} />) }]),
  // L140-141 he doesn't look up from his DESK
  S("nolookup", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "flat" }, { id: "mary", cast: "MARY_WIDOW", at: [-1.7, 0, 3.4], turn: 0.4, expr: "worried" }],
    [{ line: 140, frame: { kind: "wide" }, act: { dad: "write", mary: { do: "walk", to: [-1.0, 0, 2.9], walk: 1.2 } }, move: "push" },
     { line: 141, frame: { kind: "ots", a: "dad", over: "mary" }, act: { dad: "write" }, move: "push" },
     { line: 141, atWord: "ship", frame: { kind: "close", a: "mary", side: 0.25 }, expr: { mary: "sad" }, move: "punch", word: W("A SHIP.", undefined, 60, 0.1) }], { setProps: { theme: "boleyn", papers: 1.5 } }),
  // L142 the PENSION
  S("pension", "black", BLACK, [], [{ line: 142, atWord: "100", frame: { kind: "wide" }, overlay: ins((t) => <CoinsInsert t={t} n={18} label="£100 A YEAR" small="FROM ANNE" />) }]),
  // L143 her WARD
  S("ward", "garden", GARDEN, [{ id: "anne", cast: "ANNE", at: [0.2, 0, 2.6], turn: -0.2, expr: "flat" }, { id: "boy", cast: "HENRY_CHILD", at: [0.95, 0, 2.7], turn: -0.3, expr: "sad" }, { id: "mary", cast: "MARY_WIDOW", at: [-1.8, 0, 3.6], turn: 0.4, expr: "sad" }],
    [{ line: 143, atWord: "raise", frame: { kind: "wide" }, act: { anne: { do: "walk", to: [2.6, 0, 1.8], walk: 3 }, boy: { do: "walk", to: [3.3, 0, 1.9], walk: 3 }, mary: { do: "wave", at: 1.0 } }, move: "panR", word: W("SHE TAKES YOUR SON", undefined, 52, 0.2) }], { setProps: { time: "dusk" } }),
  // L151 1533: the Pope, Rome
  S("popeangry", "papal", PAPAL, [{ id: "pope", cast: "POPE", at: [1.3, 0.4, 1.35], turn: -0.2, expr: "angry" }, { id: "c1", cast: "CARDINAL", at: [-1.4, 0, 3.0], turn: 0.3, expr: "shock" }, { id: "c2", cast: "CARDINAL", at: [-0.3, 0, 3.4], turn: 0.2, expr: "shock" }],
    [{ line: 151, frame: { kind: "wide" }, act: { pope: [{ do: "read", prop: "letter" }, { do: "stomp", at: 1.6 }], c1: { do: "cheeks", at: 1.7 }, c2: { do: "cheeks", at: 1.8 } }, move: "push", label: "1533" }]),
  S("maprome", "black", BLACK, [], [{ line: 151, atWord: "Rome", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="europe" route={["LONDON", "ROME"]} icon="letter" title="ENGLAND BREAKS WITH ROME" t0={0.1} />) }]),
  // L153 "The people of London don't cheer"
  S("procession", "street", STREET, [{ id: "anne", cast: "ANNE_QUEEN", at: [-0.1, 0, 1.4], turn: 0, expr: "smug" }, { id: "mary", cast: "MARY_WIDOW", at: [-1.0, 0, 0.5], turn: 0.15, expr: "flat" }],
    // the queen walks down the street towards us; you follow a step behind and to the side (never hiding her)
    [{ line: 153, atWord: "people", frame: { kind: "cam", cam: { pos: [0.4, 1.8, 9.5], look: [0, 1.5, 2], fov: 44 }, cam1: { pos: [0.3, 1.85, 9.9], look: [0, 1.55, 2.4], fov: 44 } },
      act: { anne: { do: "walk", to: [-0.1, 0, 4.9], walk: 3.4 }, mary: { do: "walk", to: [-0.95, 0, 4.0], walk: 3.4 } }, word: W("SILENCE", "LONDON DOESN'T CHEER", 56, 0.4) }],
    { setProps: { banners: true }, extras: [{ n: 8, area: [-3.2, -1.6, -2, 4], kind: "town", face: [0, 3], seed: 911, expr: ["flat", "angry"] }, { n: 8, area: [1.6, 3.2, -2, 4], kind: "town", face: [0, 3], seed: 912, expr: ["flat", "angry"] }] }),
  // L155 "He CANCELS the celebration jousts"
  S("nojoust", "tiltyard", TILT, [{ id: "w", cast: "TOWNSMAN", at: [-1.2, 0, 3.6], turn: 0.3, expr: "flat" }],
    [{ line: 155, atWord: "cancels", frame: { kind: "wide" }, act: { w: { do: "drag", at: 0.2 } }, move: "pull", word: W("CANCELLED", undefined, 64, 0.2) }], { setProps: { empty: true } }),
  // L157 "...you CHOOSE something yourself"
  S("choose", "garden", { pos: [0.3, 1.7, 6.8], look: [0, 1.4, 2.4], fov: 38 }, [{ id: "mary", cast: "MARY_WIDOW", at: [0, 0, 2.6], expr: "happy" }],
    [{ line: 157, atWord: "choose", frame: { kind: "close", a: "mary" }, act: { mary: { do: "hold", prop: "rose" } }, move: "push", word: W("YOUR CHOICE", undefined, 56, 0.3) }], { setProps: { spring: true } }),
  // L158 Calais on the map; the King shows Anne off
  S("mapcalais", "black", BLACK, [], [{ line: 158, atWord: "last", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="kent" route={["LONDON", "DOVER", "CALAIS"]} icon="ship" mark="CALAIS" title="CALAIS: STILL ENGLISH" t0={0.1} />) }]),
  S("showoff", "harbor", HARBOR, [{ id: "henry", cast: "HENRY", at: [0.6, 0, 2.8], turn: -0.2, expr: "grin" }, { id: "anne", cast: "ANNE", at: [-0.4, 0, 2.9], turn: 0.2, expr: "smug" }],
    [{ line: 158, atWord: "show", frame: { kind: "two", a: "anne", b: "henry" }, act: { henry: "present", anne: { do: "wave", at: 0.4 } }, move: "push", word: W("SHOWING HER OFF", undefined, 50, 0.2) }],
    { setProps: { kind: "calais" }, extras: [{ n: 8, area: [-6, 6, 4.6, 6.4], kind: "court", face: [0, 2.8], seed: 921 }] }),
  // L167 "He's kind to you. He listens..."
  S("kind", "harbor", { pos: [0.3, 1.8, 8.6], look: [0, 1.6, 1.0], fov: 40 }, [{ id: "mary", cast: "MARY_WIDOW", at: [-0.5, 0, 2.6], turn: 0.4, expr: "happy" }, { id: "st", cast: "STAFFORD", at: [0.6, 0, 2.6], turn: -0.4, expr: "happy" }],
    [{ line: 167, frame: { kind: "two", a: "mary", b: "st" }, act: { mary: "giggle", st: { do: "nod", at: 0.6 } }, move: "arc", overlay: ins((t) => <Gulls t={t} n={2} y={90} />) }], { setProps: { kind: "calais", time: "dusk", ship: false } }),
  // L170 "it's a SCANDAL"
  S("scandal2", "garden", GARDEN, [{ id: "a", cast: "COURTIER_B", at: [-0.9, 0, 2.6], turn: 0.4, expr: "shock" }, { id: "b", cast: "COURTIER_C", at: [0, 0, 2.4], expr: "smug" }, { id: "c", cast: "SUITOR_A", at: [0.9, 0, 2.6], turn: -0.4, expr: "laugh" }],
    [{ line: 170, atWord: "scandal", frame: { kind: "wide" }, act: { a: "cheeks", b: "giggle", c: "laugh" }, move: "punch", word: W("SCANDAL!", undefined, 66, 0.05) }]),
  // L172 cut off / no answer / George laughs
  S("cutoff", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "angry" }],
    [{ line: 172, atWord: "father", frame: { kind: "close", a: "dad" }, act: { dad: { do: "hold", prop: "letter" } }, move: "punch", word: W("CUT OFF", undefined, 60, 0.15),
      overlay: ins((t) => { const a = ss((t - 0.6) / 0.2); return a > 0 ? <g opacity={1 - ss((t - 1.4) / 0.4)}><rect x={540 - a * 60} y={420 + a * 80} width={100} height={130} fill="#F2E8D4" stroke="#1c100c" strokeWidth={4} transform={`rotate(${-a * 25} 590 480)`} /><rect x={640 + a * 60} y={420 + a * 80} width={100} height={130} fill="#F2E8D4" stroke="#1c100c" strokeWidth={4} transform={`rotate(${a * 25} 690 480)`} /></g> : null; }) }],
    { setProps: { theme: "boleyn" } }),
  S("noanswer", "room", ROOM, [{ id: "mum", cast: "ELIZABETH", at: [0.8, 0, 2.6], turn: -0.6, expr: "flat" }],
    [{ line: 172, atWord: "mother", frame: { kind: "close", a: "mum", side: 0.3 }, act: { mum: "arms_crossed" }, move: "push", word: W("NO ANSWER", undefined, 56, 0.1),
      overlay: ins((t) => <g>{[0, 1, 2, 3].map((k) => { const a = ss((t - k * 0.25) / 0.2); return a > 0 ? <g key={k} transform={`translate(${180 + k * 22} ${560 - k * 26}) rotate(${(k - 1.5) * 9})`} opacity={a}><rect x={-60} y={-40} width={120} height={80} rx={4} fill="#F2E6C8" stroke="#1c100c" strokeWidth={3} /><circle r={10} fill="#B21E2E" /></g> : null; })}</g>) }]),
  S("georgelaughs", "hall_en", { pos: [0, 1.8, 6.4], look: [0, 1.6, 2.6], fov: 36 }, [{ id: "george", cast: "GEORGE", at: [0, 0, 2.7], expr: "laugh" }],
    [{ line: 172, atWord: "George", frame: { kind: "close", a: "george" }, act: { george: "laugh" }, move: "punch", word: W("HA HA", undefined, 60, 0.1) }]),
  // L173 Thomas CROMWELL
  S("cromwell", "study", STUDY, [{ id: "crom", cast: "CROMWELL", at: [0, 0, 0.9], expr: "flat" }],
    [{ line: 173, atWord: "Cromwell", frame: { kind: "wide" }, act: { crom: { do: "read", prop: "letter" } }, move: "push", word: W("THOMAS CROMWELL", "THE KING'S CHIEF MINISTER", 52, 0.1) }], { setProps: { theme: "cromwell", papers: 2 } }),
  // L176-178 the hired horse, the stable boy, "A HACKNEY"
  S("stable", "stable", STABLE, [{ id: "boy", cast: "STABLEBOY", at: [0.9, 0, 2.8], turn: -0.35, expr: "grin" }, { id: "mary", cast: "MARY_WIDOW", at: [-0.5, 0, 3.0], turn: 0.35, expr: "flat" }, { id: "st", cast: "STAFFORD", at: [-1.5, 0, 3.4], turn: 0.3, expr: "happy" }],
    [{ line: 176, frame: { kind: "wide" }, act: { st: { do: "give", prop: "coin" }, boy: { do: "nod", at: 0.6 } }, move: "push", word: W("A HIRED HORSE", undefined, 52, 0.4),
      overlay: (t, cam) => <g>{([[-4.2, 1.6, 0.9], [0, 1.6, 0.9], [4.2, 1.6, 0.9]] as [number, number, number][]).map((P, k) => { const q = project(cam, P); return q.z > 0.3 ? <g key={k}>{horseHead(q.x, q.y, q.ppu * 0.0095, t + k, ["#6a4a32", "#A89A8C", "#2a1e1a"][k])}</g> : null; })}</g> },
     { line: 177, frame: { kind: "close", a: "boy", side: -0.25 }, act: { boy: "point" }, move: "push" },
     { line: 178, frame: { kind: "close", a: "boy", side: -0.2 }, act: { boy: "present" }, move: "static", word: W("A HACKNEY", undefined, 60, 0.05) },
     { line: 178, atWord: "French", frame: { kind: "close", a: "mary", side: 0.25 }, expr: { mary: "shock" }, move: "punch", word: W("HAQUENÉE", "IN FRENCH", 60, 0.3) },
     { line: 178, atWord: "anyone", frame: { kind: "two", a: "mary", b: "boy" }, expr: { mary: "flat", boy: "grin" }, move: "arc", word: W("ANYONE CAN RIDE IT", "FOR A PRICE", 50, 0.1) }]),
  // L179 the flashback: Francis's laugh
  S("flashfr", "hall_fr", { pos: [0, 1.8, 6.6], look: [0, 1.6, 2.6], fov: 38 }, [{ id: "fr", cast: "FRANCIS", at: [0, 0, 2.7], expr: "laugh" }],
    [{ line: 179, frame: { kind: "close", a: "fr" }, act: { fr: "laugh" }, move: "push", word: W("\"MA HAQUENÉE!\"", "FRANCE, 1519", 54, 0.2),
      overlay: ins(() => <rect x={-40} y={-40} width={1360} height={800} fill="#a87a3a" opacity={0.22} />) }], { setProps: { throne: false } }),
  // L180-181 on the road: she laughs so hard she nearly falls off; holding the reins
  S("road", "park", PARK, [{ id: "st", cast: "STAFFORD", at: [-3.6, 0, 3.0], turn: 0.5, expr: "worried" }],
    [{ line: 180, frame: { kind: "wide" }, act: { st: { do: "walk", to: [-0.8, 0, 3.0], walk: 4 } }, move: "panR",
      overlay: (t, cam) => horseAt(cam, -2.4, 3.6, t, { vx: 0.7, rider: "MARY_WIDOW", gait: "walk", coat: "#9a7a5a", cloth: "#5A4A62", laugh: 1, riderExpr: { eyes: "squeeze", mouth: "laugh" }, id: "rd1" }) },
     { line: 180, atWord: "William", frame: { kind: "close", a: "st", side: 0.3 }, act: { st: "shrug" }, expr: { st: "worried" }, move: "punch", word: W("GONE MAD?", undefined, 54, 0.1) },
     { line: 181, frame: { kind: "cam", cam: { pos: [1.2, 1.9, 7.6], look: [0.2, 1.6, 3.6], fov: 34 }, cam1: { pos: [0.6, 1.9, 7.0], look: [0.4, 1.7, 3.6], fov: 32 } },
       overlay: (t, cam) => horseAt(cam, -0.6, 3.6, t, { vx: 0.45, rider: "MARY_WIDOW", gait: "walk", coat: "#9a7a5a", cloth: "#5A4A62", riderExpr: { eyes: "happy", mouth: "smile" }, id: "rd2" }), word: W("HOLDING THE REINS", undefined, 50, 0.3) }],
    { setProps: { time: "dusk" } }),
  // L182 a messenger gallops down the road
  S("messenger", "park", PARK, [], [{ line: 182, frame: { kind: "wide" }, move: "panL", label: "1536",
    overlay: (t, cam) => horseAt(cam, 7, 3.4, t, { vx: -5, dir: -1, rider: "MESSENGER", gait: "trot", coat: "#2a1e1a", mane: "#141010", cloth: "#8A1E2A", riderExpr: { eyes: "open", mouth: "o" }, id: "msg" }) }]),
  // L184 "...a quiet girl called JANE Seymour"
  S("janeseen", "garden", { pos: [0.2, 1.8, 7.6], look: [0, 1.5, 2.4], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0.7, 0, 2.6], turn: -0.35, expr: "love" }, { id: "jane", cast: "JANE", at: [-0.6, 0, 2.6], turn: 0.35, expr: "love" }],
    [{ line: 184, atWord: "Jane", frame: { kind: "two", a: "jane", b: "henry" }, act: { jane: "curtsy", henry: { do: "sparkle", at: 0.4 } }, move: "push", word: W("JANE SEYMOUR", undefined, 56, 0.1) }], { setProps: { spring: true } }),
  // L185 "Anne is ARRESTED"
  S("arrest", "hall_en", { pos: [0, 1.9, 8.2], look: [0, 1.6, 2.6], fov: 40 }, [{ id: "anne", cast: "ANNE_QUEEN", at: [0, 0, 2.8], expr: "shock" }, { id: "g1", cast: "GUARD", at: [-1.1, 0, 3.0], turn: 0.4 }, { id: "g2", cast: "GUARD", at: [1.1, 0, 3.0], turn: -0.4 }],
    [{ line: 185, atWord: "arrested", frame: { kind: "wide" }, act: { g1: { do: "walk", to: [-0.55, 0, 2.9], walk: 0.6 }, g2: { do: "walk", to: [0.55, 0, 2.9], walk: 0.6 }, anne: { do: "cheeks", at: 0.4 } }, move: "punch", word: W("ARRESTED", "MAY 1536", 64, 0.2) }], { setProps: { throne: false } }),
  // L187 "Everybody SIGNS them anyway"
  S("signed", "black", BLACK, [], [{ line: 187, atWord: "Everybody", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="The Charges" lines={["Adultery.", "Incest.", "Treason.", "Signed: everybody."]} bg={["#4a3a4a", "#140c14"]} />) }]),
  // L189 "...his whole life CLIMBING" (the ladder again)
  S("ladder2", "black", BLACK, [], [{ line: 189, atWord: "climbing", frame: { kind: "wide" }, overlay: ins((t, d) => <LadderInsert t={t + 4} dur={d + 4} />) }]),
  // L190 "Nobody writes back"
  S("noreply", "black", BLACK, [], [{ line: 190, atWord: "Nobody", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="kent" route={["ESSEX", "GREENWICH"]} icon="letter" title="NO REPLY" t0={0.05} />) }]),
  // L193 "an expert swordsman from CALAIS"
  S("swordsman", "black", BLACK, [], [{ line: 193, atWord: "swordsman", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="kent" route={["CALAIS", "DOVER", "TOWER"]} icon="horse" title="A SWORDSMAN FROM CALAIS" t0={0.05} />) }]),
  // L196 "the King MARRIES Jane Seymour"
  S("janewed", "chapel", { pos: [0, 1.75, 6.0], look: [0, 1.5, 1.6], fov: 40 }, [{ id: "jane", cast: "JANE", at: [-0.85, 0, 2.1], turn: 0.35, expr: "love" }, { id: "henry", cast: "HENRY", at: [0.95, 0, 2.1], turn: -0.35, expr: "happy" }, { id: "pr", cast: "PRIEST", at: [0, 0, 1.25], expr: "flat" }],
    [{ line: 196, atWord: "marries", frame: { kind: "wide" }, act: { henry: "heart", pr: { do: "read", prop: "book" } }, move: "push", word: W("11 DAYS LATER", undefined, 52, 0.1) }]),
  // L198 Rochford Hall, Essex
  S("mapessex", "black", BLACK, [], [{ line: 198, frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="kent" places={["ESSEX", "GREENWICH", "HEVER"]} mark="ESSEX" title="A LITTLE LAND IN ESSEX" />) }]),
  // L199 "Nobody from court ever visits"
  S("emptyroad", "park", PARK, [], [{ line: 199, atWord: "Nobody", frame: { kind: "wide" }, move: "push", word: W("NO VISITORS", undefined, 56, 0.3) }], { setProps: { time: "dusk" } }),
  // L201 "no PORTRAIT of you anyone can agree on"
  S("portraits", "black", BLACK, [], [{ line: 201, atWord: "agrees", frame: { kind: "wide" }, overlay: ins((t) => portraits(t)) }]),
  // L203 Queen Elizabeth the First (and this time the crowd cheers)
  S("bess", "abbey", { pos: [0, 2.0, 8.4], look: [0, 1.8, 2.4], fov: 42 }, [{ id: "bess", cast: "ELIZABETH_I", at: [0, 0, 2.6], expr: "smug" }],
    [{ line: 203, atWord: "Queen", frame: { kind: "wide" }, act: { bess: "chin_up" }, move: "push", word: W("ELIZABETH I", "1558", 60, 0.2) }], { extras: [{ n: 6, area: [-5.5, -1.6, 3.4, 5.4], kind: "court", face: [0, 2.6], seed: 931, expr: ["happy", "grin"] }, { n: 6, area: [1.6, 5.5, 3.4, 5.4], kind: "court", face: [0, 2.6], seed: 932, expr: ["happy", "grin"] }] }),
  // L204 Catherine Carey, her most trusted lady
  S("trusted", "garden", { pos: [0.2, 1.8, 7.6], look: [0, 1.5, 2.4], fov: 38 }, [{ id: "bess", cast: "ELIZABETH_I", at: [0.6, 0, 2.6], turn: -0.35, expr: "happy" }, { id: "cath", cast: "CATHERINE_CAREY", at: [-0.6, 0, 2.6], turn: 0.35, expr: "happy" }],
    [{ line: 204, atWord: "Catherine", frame: { kind: "two", a: "cath", b: "bess" }, act: { cath: "curtsy", bess: { do: "laugh", at: 0.5 } }, move: "arc", word: W("CATHERINE CAREY", "HER MOST TRUSTED LADY", 50, 0.2) }]),
  // L205 her SOLDIER; a company of ACTORS
  S("hunsdon", "park", PARK, [], [{ line: 205, atWord: "soldier", frame: { kind: "wide" }, move: "panR", word: W("LORD HUNSDON", "HER SOLDIER", 54, 0.1),
    overlay: (t, cam) => horseAt(cam, -5, 3.4, t, { vx: 3.2, rider: "HENRY_CAREY", gait: "trot", coat: "#2a1e1a", mane: "#141010", cloth: "#5A6070", riderExpr: { eyes: "half", mouth: "smile" }, id: "hun" }) }]),
  S("players", "street", STREET, [{ id: "p1", cast: "SUITOR_A", at: [-0.5, 0, 2.6], turn: 0.3, expr: "grin" }, { id: "p2", cast: "COURTIER_C", at: [0.6, 0, 2.6], turn: -0.3, expr: "laugh" }],
    [{ line: 205, atWord: "actors", frame: { kind: "wide" }, act: { p1: "bow", p2: { do: "curtsy", at: 0.3 } }, move: "push", word: W("THE CHAMBERLAIN'S MEN", undefined, 46, 0.2) }],
    { extras: [{ n: 5, area: [-3.4, -1.5, 1.0, 4.4], kind: "town", face: [0, 2.6], seed: 941, expr: ["happy", "grin"] }, { n: 5, area: [1.5, 3.4, 1.0, 4.4], kind: "town", face: [0, 2.6], seed: 942, expr: ["happy", "grin"] }] }),
  // L206 "...a young writer called William Shakespeare"
  S("shakes", "study", STUDY, [{ id: "w", cast: "SHAKESPEARE", at: [0, 0, 0.9], expr: "smug" }],
    [{ line: 206, atWord: "writer", frame: { kind: "wide" }, act: { w: "write" }, move: "push", word: W("WILLIAM SHAKESPEARE", undefined, 54, 0.4) }], { setProps: { theme: "scholar", papers: 2 } }),
];

export const PATCH2: Record<string, [number, number, Partial<Beat> | null][]> = {
  wedding2: [[82, 0, { atWord: "polite" }]],
  rewards: [[96, 0, null], [97, 0, null], [98, 0, null]],
  deerpark: [[107, 0, null], [108, 0, { atWord: "feels" }]],
  annesno: [[121, 0, { atWord: "everything" }]],
  matter: [[132, 0, null], [133, 0, { atWord: "because" }]],
  sweat: [[136, 0, null]],
  debts: [[140, 0, null], [141, 0, null], [141, 1, null]],
  rome: [[151, 0, { atWord: "starts" }]],
  calais: [[167, 0, { atWord: "never" }]],
  scandal: [[172, 0, null], [172, 1, null], [172, 2, null]],
  hackney: [[176, 0, null], [177, 0, null], [178, 0, null], [178, 1, null], [178, 2, null], [179, 0, null], [180, 0, null], [180, 1, null], [181, 0, null], [181, 1, null]],
  news: [[182, 0, { atWord: "countryside" }]],
  rochford: [[198, 0, { atWord: "house" }]],
};
