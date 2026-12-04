import React from "react";
import { Scene, Beat, project } from "./engine";
import { SetCam } from "./sets";
import { MikoHead } from "./chars";
import { RomanHair } from "./roman";
import { MapInsert, DocInsert } from "./km_fx";
import { horseAt, S, W, ins, BLACK, GARDEN, STUDY, ROOM, HEVER } from "./km_more";

/** Round 2, third pass: more new shots for the holds that were still long, plus extra beats added to existing scenes (ADD3). */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const sepia = () => <rect x={-40} y={-40} width={1360} height={800} fill="#a87a3a" opacity={0.24} />;
const kidsInBed = (cam: SetCam, eyes: "closed" | "open" = "closed") => <g>{([[-2.65, "#8A4A2A"], [-1.9, "#1A1218"]] as [number, string][]).map(([x, c], k) => { const q = project(cam, [x, 1.16, 0.62]);
  return <g key={k} transform={`translate(${q.x} ${q.y}) rotate(${k ? 10 : -10})`}><MikoHead cx={0} cy={0} r={q.ppu * 0.15} eyes={k ? "sly" : eyes} brows="flat" mouth={k ? "smirk" : "flat"} curl={false} shape="egg" light={LADY} hair={<RomanHair kind="girl" color={c} />} /></g>; })}</g>;
const wind = (t: number) => <g>{Array.from({ length: 9 }, (_, k) => { const x = ((t * 700 + k * 260) % 1700) - 200, y = 140 + (k * 67) % 420; return <path key={k} d={`M ${x} ${y} q 60 -18 120 0 q 40 12 70 -6`} fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.75} />; })}</g>;
const moths = (t: number) => <g>{[0, 1, 2].map((k) => { const u = (t * 0.6 + k * 0.33) % 1, x = 760 + Math.sin(t * 5 + k * 2) * 60 + k * 30, y = 520 - u * 380; return <g key={k} transform={`translate(${x} ${y})`} opacity={1 - u}><ellipse rx={14} ry={5} fill="#d8ccb4" stroke="#1c100c" strokeWidth={2} transform={`rotate(${Math.sin(t * 30 + k) * 40} -6 0)`} /><ellipse rx={14} ry={5} fill="#d8ccb4" stroke="#1c100c" strokeWidth={2} transform={`rotate(${-Math.sin(t * 30 + k) * 40} 6 0)`} /></g>; })}</g>;
const arthur = (t: number) => <g><rect x={-40} y={-40} width={1360} height={800} fill="#2a1c18" />
  <g transform={`translate(640 340) scale(${0.92 + 0.08 * ss(t / 2)})`}><rect x={-160} y={-210} width={320} height={400} fill="#D8AC3C" stroke="#1c100c" strokeWidth={7} /><rect x={-134} y={-184} width={268} height={348} fill="#3a4a5a" />
    <MikoHead cx={0} cy={-20} r={96} eyes="half" brows="sad" mouth="flat" curl={false} shape="box" light={SKIN} hair={<RomanHair kind="crown" color="#C8A060" />} />
    <text x={0} y={250} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={40} fill="#FFFEFC">PRINCE ARTHUR</text>
    <text x={0} y={292} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={26} fill="#D8C8B0">HENRY'S BROTHER · DIED 1502</text></g></g>;
const tally = (t: number) => <g>{[0, 1, 2, 3].map((k) => { const a = ss((t - 0.3 - k * 0.45) / 0.12); return a > 0 ? <path key={k} d={`M ${1080 + k * 28} 110 L ${1080 + k * 28} 190`} stroke="#FFFEFC" strokeWidth={9} strokeLinecap="round" opacity={a} /> : null; })}</g>;

export const MORE3: Scene[] = [
  // L4 "...a room that smells of wood SMOKE and wet wool"
  S("smoke", "room", { pos: [2.4, 1.25, 3.4], look: [2.6, 0.9, 0.4], fov: 40 }, [], [{ line: 4, atWord: "smoke", frame: { kind: "wide" }, move: "push", word: W("WOOD SMOKE", "+ WET WOOL", 56, 0.1) }], { setProps: { fire: 1 } }),
  // L17 "...your father SMILES at a cradle"
  S("dadsmile", "room", { pos: [1.4, 1.6, 6.0], look: [1.2, 1.4, 2.6], fov: 36 }, [{ id: "dad", cast: "THOMAS", at: [1.2, 0, 2.9], expr: "grin", hold: "baby" }],
    [{ line: 17, atWord: "smiles", frame: { kind: "close", a: "dad" }, act: { dad: "sparkle" }, move: "push", word: W("HE SMILES", "(FIRST TIME)", 56, 0.1) }]),
  // L24 lessons in different rooms: FRENCH (study), DANCING (hall), NEEDLEWORK (garden)
  S("lfrench", "study", STUDY, [{ id: "tut", cast: "TUTOR", at: [0, 0, 0.9], expr: "flat" }, { id: "mary", cast: "MARY_CHILD", at: [-1.3, 0, 2.6], turn: 0.4, expr: "worried" }],
    [{ line: 24, atWord: "French", frame: { kind: "two", a: "mary", b: "tut" }, act: { mary: { do: "read", prop: "book" }, tut: "point" }, move: "push", word: W("FRENCH", undefined, 56, 0.05) }], { setProps: { theme: "scholar" } }),
  S("ldance", "hall_en", { pos: [0, 1.7, 7.2], look: [0, 1.2, 2.6], fov: 38 }, [{ id: "mary", cast: "MARY_CHILD", at: [-0.6, 0, 2.8], turn: 0.3, expr: "happy" }, { id: "anne", cast: "ANNE_CHILD", at: [0.6, 0, 2.8], turn: -0.3, expr: "smug" }, { id: "tut", cast: "TUTOR", at: [1.9, 0, 2.2], turn: -0.4 }],
    [{ line: 24, atWord: "dancing", frame: { kind: "wide" }, act: { mary: "dance", anne: "dance", tut: "clap" }, move: "arc", word: W("DANCING", undefined, 56, 0.05) }], { setProps: { throne: false } }),
  S("lneedle", "garden", { pos: [7.0, 1.4, 9.6], look: [7.4, 0.8, 6.4], fov: 38 }, [{ id: "anne", cast: "ANNE_CHILD", at: [7.0, 0, 7.0], turn: 0.2, expr: "smug" }, { id: "mary", cast: "MARY_CHILD", at: [8.1, 0, 7.0], turn: -0.2, expr: "worried" }],
    [{ line: 24, atWord: "needlework", frame: { kind: "two", a: "anne", b: "mary" }, act: { anne: { do: "hold", prop: "hoop" }, mary: [{ do: "hold", prop: "hoop" }, { do: "sweat", at: 0.5 }] }, move: "push", word: W("NEEDLEWORK", undefined, 56, 0.05) }]),
  // L37 "Anne has the better MIND. You have the better FACE."
  S("mind", "study", STUDY, [{ id: "anne", cast: "ANNE_TEEN", at: [1.3, 0, 2.6], turn: -0.3, expr: "smug" }],
    [{ line: 37, atWord: "mind", frame: { kind: "close", a: "anne", side: -0.2 }, act: { anne: { do: "read", prop: "book" } }, move: "push", word: W("THE MIND", undefined, 56, 0.05) }], { setProps: { theme: "scholar" } }),
  // L38 "Anne leaves with a new trunk of dresses" (out over the drawbridge)
  S("anneout", "hever", HEVER, [{ id: "srv", cast: "TOWNSMAN", at: [-4.8, 0, 7.6], turn: 0.5, expr: "worried" }], [{ line: 38, frame: { kind: "wide" }, act: { srv: [{ do: "drag", prop: "trunk" }, { do: "walk", to: [-3.6, 0, 7.5], walk: 2.4 }] }, move: "pull",
    overlay: (t, cam) => horseAt(cam, -0.6, 6.2, t, { vx: 1.1, rider: "ANNE_TEEN", gait: "walk", coat: "#E8E0D0", mane: "#B8B0A0", cloth: "#1E3A34", riderExpr: { eyes: "sly", mouth: "smirk" }, id: "aout" }), word: W("A NEW TRUNK OF DRESSES", undefined, 46, 0.2) }], { setProps: { time: "day" } }),
  // L40 "...your father finally finds a USE for you"
  S("useyou", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "smug" }],
    [{ line: 40, atWord: "use", frame: { kind: "close", a: "dad" }, act: { dad: [{ do: "hold", prop: "letter" }, { do: "point_up", at: 0.5 }] }, move: "punch", word: W("A USE FOR MARY", undefined, 52, 0.05) }], { setProps: { theme: "boleyn" } }),
  // L50 "Without asking the King of England" -> Henry, cheerfully unaware
  S("unaware", "hall_en", { pos: [0, 1.8, 6.2], look: [0, 1.6, 2.6], fov: 36 }, [{ id: "henry", cast: "HENRY", at: [0, 0, 2.7], expr: "happy" }],
    [{ line: 50, frame: { kind: "close", a: "henry" }, act: { henry: "drink" }, move: "push", word: W("NOT ASKED", undefined, 56, 0.4) }], { setProps: { throne: false, candles: 1.3 } }),
  // L53 "...she's a PRINCESS"
  S("princess", "garden", { pos: [0.2, 1.7, 6.4], look: [0, 1.45, 2.6], fov: 36 }, [{ id: "mt", cast: "MARY_TUDOR", at: [0, 0, 2.6], expr: "smug" }],
    [{ line: 53, atWord: "princess", frame: { kind: "close", a: "mt" }, act: { mt: "sparkle" }, move: "push", word: W("A PRINCESS", undefined, 56, 0.05) }], { setProps: { spring: true } }),
  // L56 "So you stay" -> on to Paris
  S("mapparis", "black", BLACK, [], [{ line: 56, frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="channel" route={["ABBEVILLE", "PARIS"]} icon="horse" title="PARIS" t0={0.1} />) }]),
  // L57 "tall, CHARMING"
  S("charm", "garden", GARDEN, [{ id: "fr", cast: "FRANCIS", at: [0.6, 0, 2.6], turn: -0.4, expr: "smug" }, { id: "l1", cast: "COURTIER_B", at: [-0.5, 0, 2.7], turn: 0.4, expr: "love" }, { id: "l2", cast: "COURTIER_C", at: [-1.3, 0, 3.1], turn: 0.4, expr: "love" }],
    [{ line: 57, atWord: "charming", frame: { kind: "wide" }, act: { fr: "bow", l1: { do: "giggle", at: 0.4 }, l2: { do: "heart", at: 0.6 } }, move: "push", word: W("CHARMING", undefined, 56, 0.05) }]),
  // L74 "...the French have a new NICKNAME for you"
  S("nickname", "garden", GARDEN, [{ id: "mary", cast: "MARY", at: [1.4, 0, 2.2], turn: -0.4, expr: "worried" }, { id: "c1", cast: "COURTIER_A", at: [-0.9, 0, 3.2], turn: 0.5, expr: "smug" }, { id: "c2", cast: "COURTIER_B", at: [-1.8, 0, 3.4], turn: 0.5, expr: "laugh" }],
    [{ line: 74, atWord: "name", frame: { kind: "wide" }, act: { mary: { do: "walk", to: [3.2, 0, 1.8], walk: 2.6 }, c1: "point", c2: "giggle" }, move: "panR", word: W("A NEW NICKNAME", undefined, 52, 0.1) }], { setProps: { time: "dusk" } }),
  // L80 "Every morning. VERY early."
  S("early", "room", { pos: [-2.3, 1.75, 4.6], look: [-2.3, 1.15, 1.0], fov: 42 }, [{ id: "maid", cast: "CATHERINE", at: [-0.55, 0, 2.3], turn: -0.45, expr: "smug" }],   // Queen Catherine wakes you herself
    [{ line: 80, atWord: "Very", frame: { kind: "wide" }, act: { maid: { do: "hold", prop: "candle" } }, move: "push", word: W("4 AM", "VERY EARLY", 64, 0.1),
      overlay: (t, cam) => { const q = project(cam, [-2.3, 1.16, 0.62]); return <g transform={`translate(${q.x} ${q.y})`}><MikoHead cx={0} cy={0} r={q.ppu * 0.2} eyes={t > 0.8 ? "half" : "closed"} brows="sad" mouth={t > 0.8 ? "o" : "flat"} curl={false} shape="egg" light={LADY} hair={<RomanHair kind="frenchhood" color="#9A4E2A" />} /></g>; } }],
    { setProps: { dark: true, window: "#141838" }, sleepers: [{ x: 0, len: 1.7, w: 1.0, gown: "#E8DCCC" }] }),
  // L89 the pageant poster
  S("poster", "black", BLACK, [], [{ line: 89, atWord: "play", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="Tonight: Le Chateau Vert" lines={["Perseverance ...... Anne", "Kindness ........... Mary", "Storming it .... the King", "1522"]} seal={false} bg={["#3e6a4a", "#14241a"]} />) }]),
  // L93 "Least of all your HUSBAND"
  S("husbandshrug", "garden", { pos: [0.2, 1.7, 6.4], look: [0, 1.5, 2.6], fov: 36 }, [{ id: "carey", cast: "CAREY", at: [0, 0, 2.6], expr: "flat" }],
    [{ line: 93, atWord: "husband", frame: { kind: "close", a: "carey" }, act: { carey: "shrug" }, move: "punch" }]),
  // L94 "...so quietly you'd think he'd REHEARSED it"
  S("rehearse", "study", STUDY, [{ id: "carey", cast: "CAREY", at: [1.4, 0, 2.6], turn: -0.2, expr: "flat" }],
    [{ line: 94, atWord: "practised", frame: { kind: "wide" }, act: { carey: [{ do: "walk", to: [2.4, 0, 2.6], walk: 0.6 }, { do: "bow", at: 0.7 }] }, move: "push", word: W("REHEARSED", undefined, 60, 0.05) }], { setProps: { theme: "scholar" } }),
  // L99 "...no title, no salary, and no protection"
  S("contract", "black", BLACK, [], [{ line: 99, atWord: "title", frame: { kind: "wide" }, overlay: ins((t) => <DocInsert t={t} title="The King's Mistress" lines={["Title ............. none", "Salary ............ none", "Protection ...... none"]} seal={false} />) }]),
  // L104 "...the only one here who isn't AFRAID of me"
  S("afraid", "hall_en", { pos: [0, 1.9, 8.2], look: [0, 1.6, 2.4], fov: 40 }, [{ id: "c1", cast: "COURTIER_A", at: [-1.2, 0, 3.0], turn: 0.1, expr: "worried" }, { id: "c2", cast: "COURTIER_B", at: [0, 0, 3.1], expr: "worried" }, { id: "c3", cast: "SUITOR_B", at: [1.2, 0, 3.0], turn: -0.1, expr: "worried" }],
    [{ line: 104, atWord: "scared", frame: { kind: "wide" }, act: { c1: "sweat", c2: { do: "shake", at: 0.2 }, c3: { do: "sweat", at: 0.1 } }, move: "punch", word: W("AFRAID", undefined, 60, 0.05) }], { setProps: { throne: false } }),
  // L111 "He gives many GIFTS. He also TAKES them back."
  S("takeback", "garden", { pos: [0.3, 1.8, 7.4], look: [0, 1.5, 2.4], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [0.6, 0, 2.6], turn: -0.35, expr: "love" }, { id: "mary", cast: "MARY", at: [-0.6, 0, 2.6], turn: 0.35, expr: "love" }],
    [{ line: 111, atWord: "gifts", frame: { kind: "two", a: "mary", b: "henry" }, act: { henry: { do: "give", prop: "ring" } }, move: "push", word: W("GIFTS", undefined, 56, 0.05) },
     { line: 111, atWord: "takes", frame: { kind: "two", a: "mary", b: "henry" }, act: { henry: { do: "hold", prop: "ring" } }, expr: { henry: "flat", mary: "sad" }, move: "pull", word: W("...AND TAKES THEM BACK", undefined, 48, 0.05) }], { setProps: { time: "dusk" } }),
  // L116 "Two years later, a SON"
  S("ason", "room", { pos: [0.4, 1.6, 6.2], look: [0.2, 1.4, 2.6], fov: 36 }, [{ id: "carey", cast: "CAREY", at: [0.2, 0, 2.8], expr: "worried", hold: "baby" }],
    [{ line: 116, atWord: "boy", frame: { kind: "close", a: "carey" }, act: { carey: "sweat" }, move: "push", word: W("A SON", "1526", 60, 0.05) }]),
  // L128 "...he already has a WIFE"
  S("hiswife", "chapel", { pos: [0, 1.7, 5.4], look: [0, 1.45, 2.0], fov: 36 }, [{ id: "cat", cast: "CATHERINE", at: [0, 0, 2.2], expr: "flat" }],
    [{ line: 128, atWord: "wife", frame: { kind: "close", a: "cat" }, act: { cat: "pray" }, move: "push", word: W("A WIFE. ALREADY.", undefined, 52, 0.05) }]),
  // L130 "...his dead BROTHER's widow"
  S("arthur", "black", BLACK, [], [{ line: 130, atWord: "brother", frame: { kind: "wide" }, overlay: ins((t) => arthur(t)) }]),
  // L138 "By TUESDAY, you're a widow"
  S("widow", "chapel", { pos: [0, 1.7, 5.4], look: [0, 1.45, 2.0], fov: 36 }, [{ id: "mary", cast: "MARY_WIDOW", at: [0, 0, 2.2], expr: "sad" }],
    [{ line: 138, atWord: "Tuesday", frame: { kind: "close", a: "mary" }, act: { mary: { do: "hold", prop: "candle" } }, move: "push", word: W("TUESDAY", "A WIDOW", 56, 0.05) }], { setProps: { dark: true } }),
  // L148 Anne: "In FRANCE, and HERE" -> two quick sepia memories
  S("memfr", "hall_fr", { pos: [0, 1.8, 7.0], look: [0, 1.5, 2.6], fov: 38 }, [{ id: "fr", cast: "FRANCIS", at: [0.6, 0, 2.7], turn: -0.4, expr: "smug" }, { id: "mary", cast: "MARY_TEEN", at: [-0.6, 0, 2.7], turn: 0.4, expr: "love" }],
    [{ line: 148, atWord: "France", frame: { kind: "two", a: "mary", b: "fr" }, act: { fr: "laugh" }, move: "push", overlay: ins(() => sepia()) }], { setProps: { throne: false } }),
  S("memhere", "garden", GARDEN, [{ id: "henry", cast: "HENRY", at: [0.4, 0, 2.6], turn: -0.2, expr: "flat" }, { id: "mary", cast: "MARY", at: [-0.8, 0, 3.0], turn: 0.3, expr: "sad" }],
    [{ line: 148, atWord: "here", frame: { kind: "wide" }, act: { henry: { do: "walk", to: [3.4, 0, 1.8], walk: 2.2 } }, move: "pull", overlay: ins(() => sepia()) }]),
  // L149 "...the one who stole all the BLANKET"
  S("blanket", "room", { pos: [-2.3, 1.75, 3.6], look: [-2.3, 1.05, 0.7], fov: 40 }, [], [{ line: 149, atWord: "blanket", frame: { kind: "wide" }, move: "push", word: W("THE BLANKET THIEF", undefined, 52, 0.1),
    overlay: (t, cam) => <g>{kidsInBed(cam, t > 0.6 ? "open" : "closed")}{sepia()}</g> }], { setProps: { dark: true }, sleepers: [{ x: -0.35, len: 1.2, w: 0.7, gown: "#E8DCCC" }, { x: 0.4, len: 1.15, w: 0.68, gown: "#E8DCCC" }] }),
  // L150 "...becomes the most POWERFUL woman in England"
  S("powerful", "hall_en", { pos: [0.6, 2.1, 9.2], look: [0.6, 1.7, 1.4], fov: 40 }, [{ id: "anne", cast: "ANNE_QUEEN", at: [1.3, 0.3, 1.3], turn: -0.2, expr: "smug" }, { id: "c1", cast: "COURTIER_A", at: [-1.0, 0, 3.0], turn: 0.4 }, { id: "c2", cast: "COURTIER_C", at: [2.6, 0, 3.0], turn: -0.4 }],
    [{ line: 150, atWord: "powerful", frame: { kind: "wide" }, act: { anne: "chin_up", c1: "bow", c2: { do: "curtsy", at: 0.2 } }, move: "push", word: W("THE MOST POWERFUL", "WOMAN IN ENGLAND", 52, 0.2) }]),
  // L160 "FOUR times a day is a strategy"
  S("strategy", "calais", { pos: [-5.8, 1.8, -7.6], look: [-6, 1.35, -16], fov: 42 }, [{ id: "st", cast: "STAFFORD", at: [-8.4, 0, -15.6], turn: 0.9, expr: "smug" }],
    [{ line: 160, atWord: "Four", frame: { kind: "wide" }, act: { st: [{ do: "walk", to: [-3.6, 0, -15.6], walk: 0.9 }, { do: "walk", to: [-8.4, 0, -15.6], walk: 0.9, at: 1.0 }, { do: "walk", to: [-3.6, 0, -15.6], walk: 0.9, at: 2.0 }] }, move: "static", word: W("STRATEGY", undefined, 60, 0.4), overlay: ins((t) => tally(t)) }]),
  // L159 "There's a SOLDIER on the garrison"
  S("garrison", "harbor", { pos: [0, 2.0, 10.5], look: [0, 1.8, 1.0], fov: 42 }, [{ id: "st", cast: "STAFFORD", at: [0.4, 0, 2.8], turn: -0.2, expr: "happy" }],
    [{ line: 159, atWord: "soldier", frame: { kind: "wide" }, act: { st: { do: "walk", to: [-1.6, 0, 3.0], walk: 2.4 } }, move: "panL", word: W("THE GARRISON", undefined, 54, 0.1) }],
    { setProps: { kind: "calais", ship: false }, extras: [{ n: 6, area: [-6, 6, 1.4, 2.2], kind: "guards", face: [0, 6], seed: 951 }] }),
  // L161 "...absolutely no MONEY"
  S("broke", "calais", { pos: [-5.6, 1.6, -11.6], look: [-6, 1.4, -15.4], fov: 36 }, [{ id: "st", cast: "STAFFORD", at: [-6, 0, -15.4], expr: "grin" }],
    [{ line: 161, atWord: "money", frame: { kind: "close", a: "st" }, act: { st: "purse" }, move: "punch", word: W("NO MONEY", undefined, 56, 0.05), overlay: ins((t) => moths(t)) }]),
  // L166 "It's mostly DRAUGHTS"
  S("draughts", "hever", HEVER, [], [{ line: 166, atWord: "mostly", frame: { kind: "wide" }, move: "push", word: W("MOSTLY DRAUGHTS", undefined, 56, 0.05), overlay: ins((t) => wind(t)) }], { setProps: { time: "dusk" } }),
  // L183 "Twice, she's lost a baby" -> the empty cradles
  S("cradles", "room", { pos: [1.6, 1.4, 5.0], look: [1.5, 0.7, 2.2], fov: 38 }, [], [{ line: 183, atWord: "Twice", frame: { kind: "wide" }, move: "push", word: W("TWICE", undefined, 60, 0.1) }], { setProps: { dark: true } }),
  // L186 "Your brother GEORGE is arrested too"
  S("georgearrest", "hall_en", { pos: [0, 1.9, 8.2], look: [0, 1.6, 2.6], fov: 40 }, [{ id: "george", cast: "GEORGE", at: [0, 0, 2.8], expr: "shock" }, { id: "g1", cast: "GUARD", at: [-0.8, 0, 2.9], turn: 0.4 }, { id: "g2", cast: "GUARD", at: [0.8, 0, 2.9], turn: -0.4 }],
    [{ line: 186, atWord: "George", frame: { kind: "wide" }, act: { george: "cheeks" }, move: "punch", word: W("GEORGE TOO", undefined, 56, 0.1) }], { setProps: { throne: false } }),
  // L202 "...what happens to your CHILDREN"
  S("grownkids", "garden", GARDEN, [{ id: "cath", cast: "CATHERINE_CAREY", at: [-0.6, 0, 2.6], turn: 0.3, expr: "happy" }, { id: "hen", cast: "HENRY_CAREY", at: [0.6, 0, 2.6], turn: -0.3, expr: "happy" }],
    [{ line: 202, atWord: "children", frame: { kind: "two", a: "cath", b: "hen" }, act: { cath: { do: "walk", to: [0.4, 0, 2.2], walk: 2 }, hen: { do: "walk", to: [1.6, 0, 2.2], walk: 2 } }, move: "push", word: W("YOUR CHILDREN", undefined, 54, 0.1) }]),
  // L207 "Elizabeth NEVER marries"
  S("bessno", "garden", GARDEN, [{ id: "bess", cast: "ELIZABETH_I", at: [0.9, 0, 2.4], turn: -0.3, expr: "smug" }, { id: "s1", cast: "SUITOR_A", at: [-0.4, 0, 2.6], turn: 0.4 }, { id: "s2", cast: "SUITOR_B", at: [-1.4, 0, 3.2], turn: 0.4 }],
    [{ line: 207, frame: { kind: "wide" }, act: { s1: { do: "give", prop: "ring" }, bess: [{ do: "shake" }, { do: "arms_crossed", at: 0.9 }] }, expr: { s1: "sad" }, move: "panL", word: W("NEVER MARRIES", undefined, 54, 0.1) }]),
];

/** extra beats added to existing scenes */
export const ADD3: Record<string, Beat[]> = {
  secretwed: [{ line: 49, atWord: "Charles", frame: { kind: "close", a: "br", side: -0.2 }, act: { br: "heart" }, move: "push", word: W("CHARLES BRANDON", undefined, 52, 0.05) }],
  bible: [{ line: 131, atWord: "son", frame: { kind: "close", a: "henry", side: -0.2 }, act: { henry: "point_up" }, move: "punch", word: W("NO LIVING SON", undefined, 52, 0.05) },
          { line: 132, frame: { kind: "close", a: "pr", side: 0.2 }, act: { pr: { do: "read", prop: "book" } }, expr: { pr: "shock" }, move: "push", word: W("THE SAME LAW...", undefined, 50, 0.3) }],
  plague: [{ line: 136, atWord: "sweating", frame: { kind: "close", a: "a", side: 0.2 }, act: { a: "sweat" }, move: "punch" }],
  nolookup: [{ line: 141, atWord: "King's", frame: { kind: "close", a: "dad", side: -0.15 }, act: { dad: "point" }, expr: { dad: "angry" }, move: "punch" }],
  sisters: [{ line: 148, atWord: "swore", frame: { kind: "close", a: "anne", side: -0.25 }, expr: { anne: "angry" }, move: "push" }],
  secret: [{ line: 168, atWord: "this", frame: { kind: "close", a: "mary", side: 0.25 }, expr: { mary: "smug" }, move: "punch", word: W("THIS TIME, YOU DON'T ASK", undefined, 44, 0.1) }],
  jury: [{ line: 188, atWord: "word", frame: { kind: "close", a: "dad", side: -0.2 }, expr: { dad: "flat" }, move: "push", word: W("NOT A WORD", undefined, 52, 0.05) }],
  dance: [{ line: 64, atWord: "notices", frame: { kind: "close", a: "fr", side: -0.25 }, act: { fr: "sparkle" }, expr: { fr: "love" }, move: "punch" }],
};
export const PATCH3: Record<string, [number, number, Partial<Beat> | null][]> = {
  lessons: [[24, 1, null], [24, 2, null], [24, 3, null]],
  anneleaves: [[38, 0, null]],
  whispers: [[50, 0, { atWord: "anyone" }]],
  marydreams: [[53, 0, { atWord: "you're" }]],
  francis: [[56, 0, { atWord: "court" }]],
  annesno: [[122, 0, null]],
  matter: [[131, 0, null]],
  death: [[201, 0, { atWord: "buried" }]],
  epilogue: [[207, 0, { atWord: "Anne's" }]],
  calais: [[159, 0, { atWord: "walk" }]],
};
export const addBeats = (scenes: Scene[], add: Record<string, Beat[]>): Scene[] => scenes.map((sc) => add[sc.id] ? { ...sc, beats: [...sc.beats, ...add[sc.id]] } : sc);
