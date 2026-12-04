import React from "react";
import { Scene, Beat, CAST, project } from "./engine";
import { SetCam } from "./sets";
import { Beard, MikoHead } from "./chars";
import { RomanHair } from "./roman";
import { Horse2, Deer, Cow, Gulls, MapInsert, LadderInsert, ParcelInsert, CandleInsert, TriangleInsert, CoinsInsert, TombsInsert, DocInsert } from "./km_fx";

/**
 * Round 2 of the King's Mistress: ~70% more shots. The narration is unchanged; these scenes cut in on the spoken words and
 * SHOW what is being said in new places (study, garden, harbour, London street, deer park, tiltyard, the Pope's hall,
 * a stable, maps, inserts), so no set is held for more than ~10 s.  `patchScenes` re-times / drops the old beats these replace.
 */
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] }, SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
Object.assign(CAST, {
  TUTOR: { h: 1.7, fig: { outfit: "robe", build: 1.0, color: ["#2a2a34", "#1e1e28"], accent: "#E8DCCC", legs: "#2a2a34", hair: "flatcap", hairColor: "#8a8a8a", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", under: <Beard color="#C8C4BC" seed={21} />, light: SKIN } } },
  SERVANT: { h: 1.55, fig: { outfit: "gown", build: 1.0, color: ["#8a7a5a", "#76684a"], accent: "#E8DCCC", under: "#E8DCCC", hair: "coif", head: { eyes: "open", brows: "sad", mouth: "o", curl: false, shape: "egg", light: LADY } } },
  PAGE: { h: 1.35, fig: { outfit: "doublet", build: 0.85, color: ["#2A4A8A", "#1E3A72"], accent: "#D8AC3C", legs: "#E8DCCC", hair: "feathercap", hairColor: "#6a4a2a", head: { eyes: "open", brows: "raised", mouth: "smile", curl: false, shape: "round", light: SKIN } } },
  CLAUDE: { h: 1.5, fig: { outfit: "gown", build: 1.35, color: ["#2A4A8A", "#1E3A72"], accent: "#D8AC3C", under: "#E8DCCC", hair: "crown", hairColor: "#C8A060", backHair: "#C8A060", head: { eyes: "half", brows: "sad", mouth: "smile", curl: false, shape: "round", light: LADY } } },
  MARGARET: { h: 1.6, fig: { outfit: "gown", build: 1.0, color: ["#1a1a22", "#121218"], accent: "#E8DCCC", under: "#F2ECE2", hair: "coif", head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  HOWARD: { h: 1.78, speaker: "HOWARD", fig: { outfit: "doublet", build: 1.25, color: ["#3a2a4a", "#2e203c"], accent: "#D8AC3C", legs: "#2a2a34", hair: "flatcap", hairColor: "#8a8a8a", royal: { gown: "#2a1a2a", fur: "#E8E0D0" }, head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", under: <Beard color="#B8B4AC" seed={23} />, light: SKIN } } },
  POPE: { h: 1.7, speaker: "POPE", fig: { outfit: "robe", build: 1.25, color: ["#F2ECE2", "#E2DACE"], accent: "#D8AC3C", legs: "#F2ECE2", hair: "mitre", royal: { gown: "#B21E2E", fur: "#D8AC3C" }, head: { eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "egg", under: <Beard color="#E8E4DC" seed={29} />, light: SKIN } } },
  CARDINAL: { h: 1.72, fig: { outfit: "robe", build: 1.15, color: ["#B21E2E", "#981822"], accent: "#F2ECE2", legs: "#B21E2E", hair: "zucchetto", hairColor: "#9a9a9a", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: SKIN } } },
  MESSENGER: { h: 1.66, fig: { outfit: "doublet", build: 0.95, color: ["#8A1E2A", "#6E1620"], accent: "#D8AC3C", legs: "#2a2a34", hair: "soldiercap", hairColor: "#3a2418", head: { eyes: "open", brows: "raised", mouth: "o", curl: false, shape: "box", light: SKIN } } },
  TOWNSMAN: { h: 1.68, fig: { outfit: "doublet", build: 1.1, color: ["#6a5a3a", "#5a4a30"], accent: "#B89060", legs: "#4a4a3a", hair: "soldiercap", hairColor: "#4a3020", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", under: <Beard color="#5a3a2a" seed={31} />, light: SKIN } } },
  TOWNWOMAN: { h: 1.56, fig: { outfit: "gown", build: 1.1, color: ["#5a6a4a", "#4a5a3c"], accent: "#E8DCCC", under: "#E8DCCC", hair: "coif", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } } },
  SUITOR_A: { h: 1.74, fig: { outfit: "doublet", build: 1.0, color: ["#4a6a3a", "#3a5a2e"], accent: "#D8AC3C", legs: "#2a2a34", hair: "feathercap", hairColor: "#3a2418", head: { eyes: "half", brows: "raised", mouth: "smirk", curl: false, shape: "box", light: SKIN } } },
  SUITOR_B: { h: 1.8, fig: { outfit: "doublet", build: 1.2, color: ["#6a3a5a", "#5a2e4a"], accent: "#D8AC3C", legs: "#2a2a34", hair: "flatcap", hairColor: "#6a4a2a", head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "round", under: <Beard color="#6a4a2a" seed={33} />, light: SKIN } } },
});

const S = (id: string, set: Scene["set"], wide: SetCam, actors: Scene["actors"], beats: Beat[], extra: Partial<Scene> = {}): Scene => ({ id, set, wide, actors, beats, ...extra });
const W = (text: string, small?: string, size = 58, at = 0.2, y = 140) => ({ text, small, size, at, y });
const BLACK: SetCam = { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 };
const GARDEN: SetCam = { pos: [0, 2.1, 11.2], look: [0, 1.5, 1.6], fov: 40 };
const HARBOR: SetCam = { pos: [0, 2.3, 12.5], look: [0, 2.8, -1], fov: 46 };
const STREET: SetCam = { pos: [0.3, 1.9, 10.5], look: [0, 1.7, -3], fov: 44 };
const STUDY: SetCam = { pos: [0, 1.85, 7.6], look: [0, 1.3, 1], fov: 40 };
const HALL: SetCam = { pos: [0, 2.3, 10.5], look: [0, 1.6, 0], fov: 42 };
const PARK: SetCam = { pos: [0, 1.9, 12.5], look: [0, 1.4, 2.5], fov: 40 };
const HEVER: SetCam = { pos: [0, 1.7, 12.5], look: [0, 1.3, 6.4], fov: 42 };
const ROOM: SetCam = { pos: [0.4, 1.75, 8.2], look: [0.4, 1.4, 0], fov: 40 };
const PAPAL: SetCam = { pos: [0, 2.4, 10], look: [0, 2.0, 0.6], fov: 42 };
const TILT: SetCam = { pos: [0, 2.3, 12.5], look: [0, 2.0, 0], fov: 42 };
const STABLE: SetCam = { pos: [0, 1.8, 9], look: [0, 1.3, 1], fov: 42 };
const ins = (fn: (t: number, dur: number) => React.ReactNode) => (t: number, _c: SetCam, ctx: { dur: number }) => fn(t, ctx.dur);
/** a horse on the floor of the 3D set at world (x, z), walking dx metres per second */
const horseAt = (cam: SetCam, x: number, z: number, t: number, p: Partial<React.ComponentProps<typeof Horse2>> & { vx?: number }) => {
  const q = project(cam, [x + (p.vx ?? 0) * t, 0, z]);
  return q.z > 0.3 ? <Horse2 x={q.x} y={q.y} s={q.ppu * 0.0095} t={t} {...p} /> : null;
};
const tag = (x: number, y: number, s: string, a: number) => { const w = Math.max(46, s.length * 9.5 + 14); return a <= 0 ? null : <g transform={`translate(${x} ${y}) scale(${a})`}><path d={`M ${-w} -22 L ${w} -22 L ${w + 12} 0 L ${w} 22 L ${-w} 22 Z`} fill="#F2E6C8" stroke="#1c100c" strokeWidth={4} strokeLinejoin="round" /><text x={-2} y={10} textAnchor="middle" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={26} fill="#3a2418">{s}</text></g>; };

// ================================================================================================ ACT 1 (lines 4-40)
const A1: Scene[] = [
  // L7 "Thomas Boleyn is an ambitious man ... a daughter isn't a child"
  S("ledger", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "smug" }],
    [{ line: 7, atWord: "ambitious", frame: { kind: "wide" }, act: { dad: "write" }, move: "push", word: W("AMBITIOUS", undefined, 66) },
     { line: 7, atWord: "daughter", frame: { kind: "close", a: "dad", side: -0.25 }, act: { dad: [{ do: "write" }, { do: "point_up", at: 0.6 }] }, expr: { dad: "smug" }, move: "arc",
       overlay: ins((t) => tag(980, 330, "MARY = ?", ss((t - 0.3) / 0.25))) }], { setProps: { theme: "boleyn" } }),
  // L10 "...share a bed, a TUTOR, and eventually, a MAN"
  S("tutor", "study", STUDY, [{ id: "tut", cast: "TUTOR", at: [0, 0, 0.9], expr: "flat" }, { id: "mary", cast: "MARY_CHILD", at: [-1.5, 0, 2.7], turn: 0.4 }, { id: "anne", cast: "ANNE_CHILD", at: [1.5, 0, 2.7], turn: -0.4 }],
    [{ line: 10, atWord: "teacher", frame: { kind: "wide" }, act: { tut: "read", mary: "yawn", anne: "nod" }, move: "panR", word: W("A TUTOR", undefined, 52) }], { setProps: { theme: "scholar" } }),
  S("aman", "hall_en", { pos: [0, 1.8, 6.4], look: [0, 1.6, 2.6], fov: 36 }, [{ id: "henry", cast: "HENRY", at: [0, 0, 2.7], expr: "love" }],
    [{ line: 10, atWord: "man", frame: { kind: "close", a: "henry" }, act: { henry: "sparkle" }, move: "pull", word: W("A MAN", undefined, 64, 0.1) }]),
  // L13 "He speaks perfect FRENCH, he never FORGETS a name, and he can SMELL a promotion from three counties away"
  S("french", "hall_fr", { pos: [0, 2.0, 8.5], look: [0, 1.6, 2.4], fov: 40 }, [{ id: "dad", cast: "THOMAS", at: [-0.8, 0, 2.8], turn: 0.35, expr: "smug" }, { id: "lord", cast: "LOUIS", at: [0.8, 0, 2.6], turn: -0.35, expr: "happy" }],
    [{ line: 13, atWord: "French", frame: { kind: "two", a: "dad", b: "lord" }, act: { dad: "bow", lord: { do: "laugh", at: 0.4 } }, move: "arc", word: W("PARFAIT.", "PERFECT FRENCH", 54) }], { setProps: { throne: false } }),
  S("names", "hall_en", HALL, [{ id: "dad", cast: "THOMAS", at: [0, 0, 3.2], expr: "grin" }, { id: "c1", cast: "COURTIER_A", at: [-1.4, 0, 3.0], turn: 0.4 }, { id: "c2", cast: "COURTIER_B", at: [1.3, 0, 3.0], turn: -0.4 }, { id: "c3", cast: "SUITOR_B", at: [2.4, 0, 2.6], turn: -0.5 }],
    [{ line: 13, atWord: "forgets", frame: { kind: "wide" }, act: { dad: [{ do: "present" }, { do: "point", at: 0.8 }], c1: "bow", c2: { do: "curtsy", at: 0.6 } }, move: "panL",
      overlay: (t, c, ctx) => <g>{tag((ctx.head("c1")?.x ?? 400), (ctx.head("c1")?.y ?? 300) - 110, "SIR JOHN", ss((t - 0.2) / 0.2))}{tag((ctx.head("c2")?.x ?? 700), (ctx.head("c2")?.y ?? 300) - 110, "LADY ANN", ss((t - 0.6) / 0.2))}{tag((ctx.head("c3")?.x ?? 900), (ctx.head("c3")?.y ?? 300) - 110, "LORD HAL", ss((t - 1.0) / 0.2))}</g> }], { setProps: { throne: false } }),
  S("promo", "black", BLACK, [], [{ line: 13, atWord: "smell", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="east" route={["NORFOLK", "ESSEX", "LONDON"]} icon="none" title="A PROMOTION, 3 COUNTIES AWAY" mark="LONDON" />) }]),
  // L14 "...a Howard, one of the most POWERFUL families"
  S("howards", "hall_en", { pos: [0.2, 2.1, 9], look: [0, 1.7, 1.6], fov: 40 }, [{ id: "duke", cast: "HOWARD", at: [0, 0, 2.2], expr: "flat" }, { id: "l1", cast: "COURTIER_A", at: [-1.5, 0, 2.8], turn: 0.4 }, { id: "l2", cast: "SUITOR_B", at: [1.6, 0, 2.8], turn: -0.4 }],
    [{ line: 14, atWord: "powerful", frame: { kind: "wide" }, act: { duke: "arms_crossed", l1: "bow", l2: { do: "bow", at: 0.3 } }, move: "tiltU", word: W("THE HOWARDS", "DUKES OF NORFOLK", 56) }], { setProps: { throne: false } }),
  // L16 ladder: daughters as rungs
  S("ladder", "black", BLACK, [], [{ line: 16, atWord: "step", frame: { kind: "wide" }, overlay: ins((t, d) => <LadderInsert t={t} dur={d} />) }]),
  // L20 "Your day starts at five, in the dark" -> a candle wakes the girls (then the chapel at "prayers")
  S("wake5", "room", { pos: [-2.3, 1.75, 4.6], look: [-2.3, 1.15, 1.0], fov: 42 }, [{ id: "maid", cast: "SERVANT", at: [-0.6, 0, 2.4], turn: -0.4, expr: "flat" }],
    [{ line: 20, frame: { kind: "wide" }, act: { maid: { do: "hold", prop: "candle" } }, move: "push", word: W("5 AM", "STILL DARK", 70),
      overlay: (t, cam) => <g>{([[-2.65, "#8A4A2A"], [-1.9, "#1A1218"]] as [number, string][]).map(([x, c], k) => { const q = project(cam, [x, 1.16, 0.62]); return <g key={k} transform={`translate(${q.x} ${q.y}) rotate(${k ? 10 : -10})`}><MikoHead cx={0} cy={0} r={q.ppu * 0.15} eyes="closed" brows="flat" mouth="flat" curl={false} shape="egg" light={LADY} hair={<RomanHair kind="girl" color={c} />} /></g>; })}</g> }],
    { setProps: { dark: true, window: "#141838" }, sleepers: [{ x: -0.35, len: 1.2, w: 0.7, gown: "#E8DCCC" }, { x: 0.4, len: 1.15, w: 0.68, gown: "#E8DCCC" }] }),
  // L21 "Water in Tudor England is mostly a way to get sick"
  S("water", "street", STREET, [{ id: "w1", cast: "TOWNWOMAN", at: [-1.5, 0, 3.6], turn: 0.3, expr: "flat" }, { id: "w2", cast: "TOWNSMAN", at: [-0.2, 0, 3.8], turn: -0.3, expr: "flat" }],
    [{ line: 21, atWord: "Water", frame: { kind: "two", a: "w1", b: "w2" }, act: { w1: { do: "hold", prop: "cup" }, w2: [{ do: "drink" }, { do: "facepalm", at: 1.0 }] }, expr: { w2: "worried" }, move: "push",
      word: W("WATER = SICK", undefined, 56) }], { extras: [{ n: 6, area: [-2, 2, -6, -1], kind: "town", face: [0, 6], seed: 701 }] }),
  // L22 "...she runs everyone in it"
  S("runs", "room", ROOM, [{ id: "mum", cast: "ELIZABETH", at: [0.4, 0, 3.0], expr: "angry" }, { id: "s1", cast: "SERVANT", at: [-1.4, 0, 2.6], turn: 0.3 }, { id: "s2", cast: "TOWNSMAN", at: [2.2, 0, 2.4], turn: -0.3 }],
    [{ line: 22, atWord: "everyone", frame: { kind: "wide" }, act: { mum: [{ do: "point" }, { do: "point_up", at: 1.2 }], s1: { do: "walk", to: [-3.2, 0, 3.2], walk: 1.2, at: 0.3 }, s2: { do: "walk", to: [4.2, 0, 2.9], walk: 1.2, at: 0.6 } },
      move: "panR", expr: { s1: "shock", s2: "worried" } }], { setProps: { fire: 1 } }),
  // L27 "...as if she's already decided what they're WORTH"
  S("worth", "hall_en", { pos: [0, 1.9, 8.5], look: [0, 1.6, 2.2], fov: 40 }, [{ id: "anne", cast: "ANNE_CHILD", at: [0, 0, 3.6], turn: 0.05, expr: "smug" }, { id: "c1", cast: "COURTIER_A", at: [-1.8, 0, 2.2], turn: 0.3 }, { id: "c2", cast: "COURTIER_C", at: [0.2, 0, 1.9] }, { id: "c3", cast: "SUITOR_A", at: [1.9, 0, 2.2], turn: -0.3 }],
    [{ line: 27, atWord: "knows", frame: { kind: "wide" }, act: { anne: "arms_crossed" }, move: "push",
      overlay: (t, c, ctx) => <g>{(["c1", "c2", "c3"] as const).map((id, k) => { const h = ctx.head(id); return h ? <g key={id}>{tag(h.x, h.y - h.r * 1.9, ["2 SHILLINGS", "WORTHLESS", "A DUKE?"][k], ss((t - 0.3 - k * 0.35) / 0.2))}</g> : null; })}</g> }],
    { setProps: { throne: false } }),
  // L34 "...your father comes home with news" -> Thomas rides in over the drawbridge
  S("riderin", "hever", HEVER, [], [{ line: 34, atWord: "father", frame: { kind: "wide" }, move: "push",
    overlay: (t, cam) => horseAt(cam, -5.0, 6.0, t, { vx: 1.4, rider: "THOMAS", gait: "trot", cloth: "#2E3A30", riderExpr: { eyes: "half", mouth: "smirk" }, id: "rin" }), word: W("NEWS", undefined, 64, 0.4) }],
    { setProps: { time: "dusk" } }),
  // L35 "...Margaret of Austria in the NETHERLANDS ... the finest school for young ladies"
  S("mapNL", "black", BLACK, [], [{ line: 35, atWord: "royal", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="channel" route={["HEVER", "DOVER", "MECHELEN"]} icon="ship" title="THE NETHERLANDS" />) }]),
  S("margaret", "hall_fr", { pos: [0, 2.2, 10], look: [0, 1.7, 1.4], fov: 42 },
    [{ id: "mg", cast: "MARGARET", at: [0, 0, 1.9], expr: "flat" }, { id: "g1", cast: "ANNE_TEEN", at: [-2.0, 0, 3.0], turn: 0.3 }, { id: "g2", cast: "COURTIER_B", at: [-0.7, 0, 3.2], turn: 0.1 }, { id: "g3", cast: "COURTIER_C", at: [0.7, 0, 3.2], turn: -0.1 }, { id: "g4", cast: "JANE", at: [2.0, 0, 3.0], turn: -0.3 }],
    [{ line: 35, atWord: "best", frame: { kind: "wide" }, act: { g1: "curtsy", g2: { do: "curtsy", at: 0.25 }, g3: { do: "curtsy", at: 0.5 }, g4: { do: "curtsy", at: 0.75 }, mg: { do: "nod", at: 1.1 } }, move: "panL", word: W("FINISHING SCHOOL", "MARGARET OF AUSTRIA", 50) }], { setProps: { throne: false } }),
];

// ================================================================================================ ACT 2 (lines 41-75)
const A2: Scene[] = [
  // L41 "...being SHIPPED to France to MARRY King Louis"
  S("dover", "harbor", HARBOR, [{ id: "mt", cast: "MARY_TUDOR", at: [1.6, 0, 2.6], turn: -0.3, expr: "worried" }, { id: "mary", cast: "MARY_TEEN", at: [-0.2, 0, 3.4], turn: 0.3, expr: "happy" }, { id: "l1", cast: "COURTIER_B", at: [-1.4, 0, 3.6], turn: 0.3 }, { id: "l2", cast: "COURTIER_C", at: [-2.6, 0, 3.8], turn: 0.3 }],
    [{ line: 41, atWord: "sent", frame: { kind: "wide" }, act: { mt: { do: "walk", to: [2.2, 0, 0.6], walk: 1.6, at: 0.2 }, mary: { do: "walk", to: [1.3, 0, 2.2], walk: 1.8, at: 0.4 }, l1: { do: "walk", to: [0.4, 0, 2.6], walk: 1.8, at: 0.5 }, l2: "wave" },
      move: "push", overlay: ins((t) => <Gulls t={t} />), word: W("DOVER", "1514", 60, 0.3) }], { setProps: { kind: "dover" } }),
  S("mapFR", "black", BLACK, [], [{ line: 41, atWord: "marry", frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="channel" route={["DOVER", "CALAIS", "ABBEVILLE"]} icon="ship" title="TO FRANCE" />) }]),
  // L42 "...he has buried two wives already"
  S("tombs", "black", BLACK, [], [{ line: 42, atWord: "buried", frame: { kind: "wide" }, overlay: ins((t) => <TombsInsert t={t} />) }]),
  // L43 "It's the best job a girl your age can get" -> the maids of honour in a row
  S("maids", "hall_fr", { pos: [0, 1.9, 8.8], look: [0, 1.5, 2.6], fov: 40 },
    [{ id: "m1", cast: "COURTIER_B", at: [-2.1, 0, 3.0], turn: 0.1 }, { id: "m2", cast: "COURTIER_C", at: [-1.05, 0, 3.0] }, { id: "mary", cast: "MARY_TEEN", at: [0, 0, 3.05], expr: "grin" }, { id: "m4", cast: "JANE", at: [1.05, 0, 3.0] }, { id: "m5", cast: "COURTIER_B", at: [2.1, 0, 3.0], turn: -0.1 }],
    [{ line: 43, atWord: "best", frame: { kind: "wide" }, act: { m1: "curtsy", m2: { do: "curtsy", at: 0.15 }, mary: { do: "curtsy", at: 0.3 }, m4: { do: "curtsy", at: 0.45 }, m5: { do: "curtsy", at: 0.6 } }, move: "panR", word: W("BEST JOB IN EUROPE", undefined, 50, 0.5) }],
    { setProps: { throne: false } }),
  // L44 "Your job is to carry her TRAIN" -> the procession, Mary holding the end of the train
  S("train", "hall_fr", { pos: [3.5, 1.8, 8.5], look: [0, 1.2, 3.0], fov: 40 }, [{ id: "mt", cast: "MARY_TUDOR", at: [1.5, 0, 3.2], turn: -0.6, expr: "flat" }, { id: "mary", cast: "MARY_TEEN", at: [3.3, 0, 3.5], turn: -0.6, expr: "worried" }],
    [{ line: 44, atWord: "carry", frame: { kind: "wide" }, act: { mt: { do: "walk", to: [-1.0, 0, 3.0], walk: 2.4 }, mary: [{ do: "hold" }, { do: "walk", to: [0.9, 0, 3.3], walk: 2.4 }] }, move: "panL",
      overlay: (t, c, ctx) => { const a = ctx.foot("mt"), b = ctx.foot("mary"); if (!a || !b) return null; const w = a.ppu * 0.3;
        return <path d={`M ${a.x - w} ${a.y - a.ppu * 0.75} Q ${(a.x + b.x) / 2} ${a.y + 6} ${b.x - b.ppu * 0.2} ${b.y - b.ppu * 0.75} L ${b.x - b.ppu * 0.1} ${b.y - b.ppu * 0.6} Q ${(a.x + b.x) / 2} ${a.y + 18} ${a.x + w} ${a.y - a.ppu * 0.55} Z`} fill="#E8D8B0" stroke="#1c100c" strokeWidth={4} strokeLinejoin="round" />; } }], { setProps: { throne: false } }),
  // L47 the French court whispers (behind the hedges)
  S("gossip", "garden", GARDEN, [{ id: "g1", cast: "COURTIER_B", at: [-0.7, 0, 2.6], turn: 0.5, expr: "smug" }, { id: "g2", cast: "COURTIER_A", at: [0.7, 0, 2.6], turn: -0.5, expr: "shock" }],
    [{ line: 47, atWord: "wore", frame: { kind: "two", a: "g1", b: "g2" }, act: { g1: "giggle", g2: "cheeks" }, move: "arc", word: W("\"WORE HIM OUT\"", undefined, 50) }], { setProps: { time: "dusk" } }),
  // L49 "...the young widow SECRETLY marries ... Charles Brandon, her brother's BEST friend"
  S("secretwed", "chapel", { pos: [0, 1.7, 5.6], look: [0, 1.5, 1.6], fov: 40 }, [{ id: "mt", cast: "MARY_TUDOR", at: [-0.8, 0, 2.1], turn: 0.4, expr: "love" }, { id: "br", cast: "BRANDON", at: [0.8, 0, 2.1], turn: -0.4, expr: "love" }, { id: "pr", cast: "PRIEST", at: [0, 0, 1.3], expr: "worried" }],
    [{ line: 49, atWord: "secretly", frame: { kind: "wide" }, act: { mt: "heart", br: { do: "heart", at: 0.3 }, pr: { do: "sweat", at: 0.2 } }, move: "push", word: W("SECRETLY", undefined, 60) }], { setProps: { dark: true } }),
  S("bff", "hall_en", { pos: [0, 1.9, 7.2], look: [0, 1.6, 2.4], fov: 38 }, [{ id: "henry", cast: "HENRY", at: [-0.5, 0, 2.6], turn: 0.3, expr: "laugh" }, { id: "br", cast: "BRANDON", at: [0.55, 0, 2.6], turn: -0.3, expr: "laugh" }],
    [{ line: 49, atWord: "best", frame: { kind: "two", a: "henry", b: "br" }, act: { henry: "laugh", br: "toast" }, move: "pull", word: W("THE KING'S BEST FRIEND", undefined, 46) }]),
  // L51 "He fines them a FORTUNE"
  S("fine", "black", BLACK, [], [{ line: 51, atWord: "fortune", frame: { kind: "wide" }, overlay: ins((t) => <CoinsInsert t={t} label="A FORTUNE" small="THE KING'S FINE" />) }]),
  // L52 "You watch a princess marry for love and survive it" -> the lovers in a spring garden, Mary watching
  S("lovers", "garden", GARDEN, [{ id: "mt", cast: "MARY_TUDOR", at: [-0.5, 0, 2.4], turn: 0.3, expr: "love" }, { id: "br", cast: "BRANDON", at: [0.5, 0, 2.4], turn: -0.3, expr: "love" }, { id: "mary", cast: "MARY_TEEN", at: [-2.2, 0, 4.6], turn: 0.6, expr: "love" }],
    [{ line: 52, frame: { kind: "wide" }, act: { mt: "heart", br: { do: "walk", to: [1.6, 0, 2.2], walk: 3 }, mary: { do: "heart", at: 1.2 } }, move: "panR" }], { setProps: { spring: true } }),
  // L54-55 "Most of the English maids are sent home. Your father makes sure you're not." "You stay. Learn. Be useful."
  S("senthome", "harbor", HARBOR, [{ id: "l1", cast: "COURTIER_B", at: [0.8, 0, 2.6], turn: -0.3 }, { id: "l2", cast: "COURTIER_C", at: [1.8, 0, 2.4], turn: -0.3 }, { id: "l3", cast: "JANE", at: [-0.2, 0, 2.8], turn: -0.3 },
    { id: "dad", cast: "THOMAS", at: [-2.0, 0, 3.6], turn: 0.3, expr: "flat" }, { id: "mary", cast: "MARY_TEEN", at: [-1.0, 0, 3.4], turn: -0.2, expr: "worried" }],
    [{ line: 54, frame: { kind: "wide" }, act: { l1: { do: "walk", to: [2.2, 0, 0.6], walk: 1.6 }, l2: [{ do: "wave" }, { do: "walk", to: [2.3, 0, 0.4], walk: 1.4, at: 0.6 }], l3: { do: "walk", to: [2.1, 0, 0.8], walk: 1.8, at: 0.3 } }, move: "push", word: W("SENT HOME", undefined, 58), overlay: ins((t) => <Gulls t={t} n={3} />) },
     { line: 54, atWord: "father", frame: { kind: "two", a: "dad", b: "mary" }, act: { dad: "hold" }, move: "arc" },
     { line: 55, frame: { kind: "close", a: "dad", side: -0.3 }, act: { dad: "point" }, move: "static" },
     { line: 55, atWord: "useful", frame: { kind: "close", a: "mary", side: 0.3 }, expr: { mary: "flat" }, act: { mary: { do: "nod", at: 0.2 } }, move: "push" }], { setProps: { kind: "calais" } }),
  // L57 "...the French call him 'the big nose king' behind his BACK"
  S("bignose", "garden", GARDEN, [{ id: "fr", cast: "FRANCIS", at: [0.6, 0, 2.0], turn: -0.2, expr: "smug" }, { id: "c1", cast: "COURTIER_A", at: [-1.4, 0, 3.6], turn: 0.4, expr: "smug" }, { id: "c2", cast: "COURTIER_B", at: [-0.5, 0, 3.8], turn: -0.4, expr: "laugh" }],
    [{ line: 57, atWord: "behind", frame: { kind: "wide" }, act: { fr: { do: "walk", to: [2.0, 0, 1.8], walk: 2.2 }, c1: "giggle", c2: "laugh" }, move: "panR", word: W("\"LE GRAND NEZ\"", "THE BIG NOSE", 52) }]),
  // L58 "...the most FASHIONABLE place in Europe"
  S("fashion", "hall_fr", { pos: [0, 2.0, 9.5], look: [0, 1.6, 2.4], fov: 42 },
    [{ id: "d1", cast: "COURTIER_A", at: [-1.6, 0, 2.6], turn: 0.4 }, { id: "d2", cast: "COURTIER_B", at: [-0.6, 0, 2.6], turn: -0.4 }, { id: "d3", cast: "SUITOR_A", at: [0.7, 0, 2.8], turn: 0.4 }, { id: "d4", cast: "COURTIER_C", at: [1.7, 0, 2.8], turn: -0.4 }],
    [{ line: 58, atWord: "stylish", frame: { kind: "wide" }, act: { d1: "dance", d2: "dance", d3: "dance", d4: "dance" }, move: "arc", word: W("FASHIONABLE", undefined, 60) },
     { line: 58, atWord: "dangerous", frame: { kind: "close", a: "d3", side: 0.3 }, act: { d3: { do: "think" } }, expr: { d3: "sly" }, move: "punch", word: W("DANGEROUS", undefined, 60) }], { setProps: { throne: false, candles: 1.4 } }),
  // L59 "...every secret has a PRICE"
  S("secretprice", "garden", { pos: [0.4, 1.7, 6.8], look: [0, 1.4, 2.4], fov: 38 }, [{ id: "a", cast: "COURTIER_A", at: [-0.5, 0, 2.6], turn: 0.4, expr: "sly" }, { id: "b", cast: "SUITOR_B", at: [0.55, 0, 2.6], turn: -0.4, expr: "smug" }],
    [{ line: 59, atWord: "secret", frame: { kind: "two", a: "a", b: "b" }, act: { a: { do: "give", prop: "letter" }, b: { do: "purse", at: 0.3 } }, move: "push", word: W("EVERY SECRET HAS A PRICE", undefined, 44, 0.3) }], { setProps: { time: "night" } }),
  // L60 "Anne arrives soon after"
  S("annearrives", "harbor", HARBOR, [{ id: "anne", cast: "ANNE_TEEN", at: [2.0, 0, 0.9], turn: -0.2, expr: "smug" }],
    [{ line: 60, frame: { kind: "wide" }, act: { anne: [{ do: "drag", prop: "trunk" }, { do: "walk", to: [0, 0, 3.0], walk: 2.2 }] }, move: "push", word: W("ANNE ARRIVES", undefined, 56, 0.2) }], { setProps: { kind: "calais" } }),
  // L61 "Queen Claude is pious, kind, and almost permanently PREGNANT. Her ladies ... VIRTUOUS."
  S("claude", "chapel", { pos: [0, 2.6, 7.4], look: [0, 1.2, 1.9], fov: 38 }, [{ id: "cl", cast: "CLAUDE", at: [0, 0, 1.3], expr: "happy" }, { id: "l1", cast: "ANNE_TEEN", at: [-0.82, 0, 1.55], turn: 0.3 }, { id: "l2", cast: "COURTIER_C", at: [0.82, 0, 1.55], turn: -0.3 }],   // in front of the altar, clear of the pews
    [{ line: 61, frame: { kind: "wide" }, act: { cl: "pray", l1: "pray", l2: "pray" }, move: "push", word: W("QUEEN CLAUDE", undefined, 56, 0.2) },
     { line: 61, atWord: "pregnant", frame: { kind: "close", a: "cl" }, act: { cl: "clasp" }, move: "punch", word: W("PREGNANT. AGAIN.", undefined, 52) },
     { line: 61, atWord: "ladies", frame: { kind: "two", a: "l1", b: "cl" }, act: { l1: "pray" }, expr: { l1: "flat" }, move: "panR", word: W("VIRTUOUS", undefined, 56) }]),
  // L62 "...to dress like a Frenchwoman, and to say no in FOUR different ways"
  S("fourno", "garden", GARDEN, [{ id: "anne", cast: "ANNE", at: [0.9, 0, 2.4], turn: -0.3, expr: "smug" },
    { id: "s1", cast: "SUITOR_A", at: [-0.4, 0, 2.6], turn: 0.4 }, { id: "s2", cast: "SUITOR_B", at: [-1.4, 0, 3.4], turn: 0.4 }, { id: "s3", cast: "COURTIER_A", at: [-2.2, 0, 4.0], turn: 0.4 }],
    [{ line: 62, atWord: "dress", frame: { kind: "close", a: "anne", side: -0.2 }, act: { anne: "hand_hip" }, move: "arc", word: W("À LA FRANÇAISE", undefined, 52) },
     { line: 62, atWord: "four", frame: { kind: "wide" }, act: { s1: { do: "give", prop: "rose" }, anne: [{ do: "shake" }, { do: "shake", at: 0.9 }, { do: "arms_crossed", at: 1.6 }] }, expr: { s1: "sad" }, move: "panL",
       overlay: ins((t) => <g>{["NON.", "NO.", "NEIN.", "NEVER."].map((w, k) => { const a = ss((t - k * 0.4) / 0.15); return a > 0 ? <text key={w} x={1220} y={110 + k * 56} textAnchor="end" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={46} fill="#FFFEFC" opacity={a} filter="url(#eGlow)">{w}</text> : null; })}</g>) }]),
  // L68 "He invites you to his rooms" -> a page brings the note
  S("invite", "hall_fr", { pos: [0.3, 1.7, 6.4], look: [0, 1.4, 2.4], fov: 38 }, [{ id: "page", cast: "PAGE", at: [0.6, 0, 2.6], turn: -0.4, expr: "smug" }, { id: "mary", cast: "MARY", at: [-0.5, 0, 2.6], turn: 0.4, expr: "worried" }],
    [{ line: 68, frame: { kind: "two", a: "mary", b: "page" }, act: { page: { do: "give", prop: "letter" }, mary: { do: "read", at: 0.8 } }, move: "push", word: W("AN INVITATION", undefined, 52, 0.3) }], { setProps: { throne: false } }),
  // L69 "Then he shares the news with his friends"
  S("braggart", "garden", GARDEN, [{ id: "fr", cast: "FRANCIS", at: [0, 0, 2.4], expr: "smug" }, { id: "c1", cast: "COURTIER_A", at: [-1.1, 0, 2.8], turn: 0.4 }, { id: "c2", cast: "SUITOR_A", at: [1.1, 0, 2.8], turn: -0.4 }],
    [{ line: 69, atWord: "tells", frame: { kind: "wide" }, act: { fr: [{ do: "present" }, { do: "laugh", at: 0.9 }], c1: { do: "laugh", at: 0.6 }, c2: { do: "cheer", at: 0.8 } }, move: "push", word: W("SHARES THE NEWS", undefined, 50, 0.4) }],
    { setProps: { time: "dusk" } }),
  // L75 "Your father brings you home"
  S("mapHome", "black", BLACK, [], [{ line: 75, frame: { kind: "wide" }, overlay: ins((t, d) => <MapInsert t={t} dur={d} view="channel" route={["PARIS", "CALAIS", "DOVER", "HEVER"]} icon="ship" title="BACK HOME" />) }]),
];

// ================================================================================================ ACT 3 part 1 (lines 76-81)
const A3a: Scene[] = [
  // L76 "Back in England, you become a maid of honour to Queen Catherine"
  S("catcourt", "hall_en", { pos: [0, 2.1, 9.5], look: [0, 1.7, 1.4], fov: 42 }, [{ id: "cat", cast: "CATHERINE", at: [0, 0.3, 1.45], expr: "flat" }, { id: "mary", cast: "MARY", at: [-0.3, 0, 3.4], turn: 0.1, expr: "worried" },
    { id: "l1", cast: "COURTIER_C", at: [-1.8, 0, 2.6], turn: 0.3 }, { id: "l2", cast: "JANE", at: [1.8, 0, 2.6], turn: -0.3 }],
    [{ line: 76, frame: { kind: "wide" }, act: { mary: "curtsy", cat: { do: "nod", at: 0.6 } }, move: "push", word: W("ENGLAND", "1520", 60, 0.2) }]),
  // L77 "...wears a rough HAIR SHIRT under her silk gowns"
  S("hairshirt", "chapel", { pos: [0, 1.7, 5.4], look: [0, 1.45, 2.0], fov: 36 }, [{ id: "cat", cast: "CATHERINE", at: [0, 0, 2.2], expr: "flat" }],
    [{ line: 77, atWord: "scratchy", frame: { kind: "close", a: "cat" }, act: { cat: [{ do: "shake" }, { do: "sweat", at: 0.4 }] }, expr: { cat: "worried" }, move: "punch",
      overlay: ins((t) => <g opacity={ss((t - 0.1) / 0.2)}>{[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M ${520 + k * 45} ${600 + (k % 2) * 20} q 8 -14 16 0 q 8 14 16 0`} fill="none" stroke="#FFFEFC" strokeWidth={4} transform={`translate(${Math.sin(t * 20 + k) * 4} 0)`} />)}
        <text x={1220} y={150} textAnchor="end" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={52} fill="#FFFEFC" filter="url(#eGlow)">HAIR SHIRT</text><text x={1220} y={196} textAnchor="end" fontFamily="MikoNum, Poppins, sans-serif" fontWeight={700} fontSize={30} fill="#FFFEFC" filter="url(#eGlow)">(VERY ITCHY)</text></g>) }]),
  // L81 "...a girl with a French reputation is HARD TO SELL. So your father MOVES FAST."
  S("nosale", "hall_en", { pos: [0, 1.9, 8.6], look: [0, 1.6, 2.4], fov: 40 }, [{ id: "mary", cast: "MARY", at: [-1.4, 0, 3.0], turn: 0.4, expr: "worried" }, { id: "s1", cast: "SUITOR_A", at: [0.3, 0, 2.8], turn: -0.4 }, { id: "s2", cast: "SUITOR_B", at: [1.4, 0, 2.6], turn: -0.4 }, { id: "s3", cast: "COURTIER_A", at: [2.4, 0, 2.4], turn: -0.4 }],
    [{ line: 81, frame: { kind: "wide" }, act: { s1: [{ do: "shake" }, { do: "walk", to: [3.5, 0, 2.6], walk: 1.4, at: 0.9 }], s2: { do: "shake", at: 0.5 }, s3: { do: "facepalm", at: 0.8 } }, move: "panR", word: W("HARD TO SELL", undefined, 60, 0.5) }], { setProps: { throne: false } }),
  S("fastdad", "study", STUDY, [{ id: "dad", cast: "THOMAS", at: [0, 0, 0.9], expr: "angry" }],
    [{ line: 81, atWord: "father", frame: { kind: "wide" }, act: { dad: "write" }, move: "punch", word: W("MOVES FAST", undefined, 62, 0.2),
      overlay: ins((t) => <g>{[0, 1, 2, 3].map((k) => { const u = ((t * 1.3 + k * 0.25) % 1), sd = k % 2 ? 1 : -1, x = 640 + sd * (190 + u * 380), y = 470 - u * 260 + u * u * 120; return <rect key={k} x={x - 35} y={y - 45} width={70} height={90} fill="#F2E8D4" stroke="#1c100c" strokeWidth={3} transform={`rotate(${u * 200 * sd} ${x} ${y})`} opacity={1 - u} />; })}</g>) }],
    { setProps: { theme: "boleyn", papers: 2 } }),
];

export const MORE: Scene[] = [...A1, ...A2, ...A3a];

/** re-time or drop old beats that the new shots replace: scene id -> [line, nth beat on that line, new timing | null = drop] */
const PATCH: Record<string, [number, number, Partial<Beat> | null][]> = {
  chapel5am: [[20, 0, { atWord: "prayers" }]],
  marydreams: [[52, 0, { atWord: "think" }], [54, 0, null], [55, 0, null]],
  francis: [[60, 0, { atWord: "Claude" }], [61, 0, null]],
  henryangry: [[51, 1, { atWord: "forgives" }]],
  hisrooms: [[68, 0, { atWord: "choice" }]],
  home: [[75, 0, { atWord: "doesn't" }]],
  catherine: [[76, 0, { atWord: "Catherine" }]],
  fastsale: [[81, 0, null]],
};
export const patchScenes = (scenes: Scene[], extra: Record<string, [number, number, Partial<Beat> | null][]> = {}): Scene[] => scenes.map((sc) => {
  const P = [...(PATCH[sc.id] ?? []), ...(extra[sc.id] ?? [])]; if (!P.length) return sc;
  const seen: Record<number, number> = {};
  const beats: Beat[] = [];
  for (const b of sc.beats) {
    const n = seen[b.line] = (seen[b.line] ?? -1) + 1;
    const p = P.find(([l, k]) => l === b.line && k === n);
    if (!p) { beats.push(b); continue; }
    if (p[2] === null) continue;
    const nb = { ...b, ...p[2] }; if (p[2].atWord) delete nb.at;
    beats.push(nb);
  }
  return { ...sc, beats };
});
export { Deer, Cow, CandleInsert, TriangleInsert, ParcelInsert, DocInsert, horseAt, S, W, ins, tag, BLACK, GARDEN, HARBOR, STREET, STUDY, HALL, PARK, HEVER, ROOM, PAPAL, TILT, STABLE };
