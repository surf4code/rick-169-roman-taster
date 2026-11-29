import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import plan from "../data/first30_miko.json";
import { Cam, Layer, Defs, Vignette, Dust, Char, BabyImg, INK, O, PAL, lerp, smooth, clamp01, Amphora, Table, Bowl, Goblet, Scroll, Cushion, Bucket, Lamp, Stool } from "./FlatKit";
import { SETS, Item } from "./FlatSets";
import { MikoTag, MikoPlate } from "../components/Overlays";
import type { CharacterId } from "../components/CutoutCharacter";

type CharSpec = { id: CharacterId; x: number; foot: number; s?: number; flip?: boolean; collar?: boolean; body?: string | [number, string][]; baby?: { dx: number; dy: number; s: number }; hush?: boolean };
export type Framing = {
  set: string; night?: boolean; big?: number; dof?: number; stamp?: { text: string; at: number };
  cam: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number };
  chars: CharSpec[];
  items?: (t: number) => Item[];
  fg?: (t: number) => React.ReactNode;     // blurred foreground silhouette (over-the-shoulder / column)
  insertBaby?: { x: number; y: number; s: number };
  /** motivated light source in screen px (window / lamp / torch glow); used when grade.light is on */
  key?: { x: number; y: number; r?: number; color?: string; flicker?: boolean };
  tagAt?: Record<number, [number, number]>; // override tag anchor (screen px at zoom 1) for non-character tags
};

const HORIZON: Record<string, number> = { palace_quarters_day: 650, palace_corridor_day: 560, banquet_hall_day: 600, banquet_miko: 600, palace_kitchen_day: 640, courtyard_day: 600 };
const BIG = 1.16; // humans a bit bigger (wide/medium shots); close-ups set big:1
const hOf = (set: string, foot: number, s = 1, big = BIG) => 2.0 * (foot - HORIZON[set]) * s * big;

/** Shot composition (screen coordinates at zoom 1, canvas 1920x1080, safe area y 120..1010). */
export const FRAMING: Record<string, Framing> = {
  S01: { set: "palace_quarters_day", cam: { x0: -50, y0: 10, z0: 1.0, x1: 40, y1: -10, z1: 1.1 },
    chars: [{ id: "mother", x: 1130, foot: 860, s: 0.8, baby: { dx: -0.1, dy: 0.5, s: 0.0027 } }, { id: "servant_b", x: 470, foot: 760, s: 0.9 }] },
  S02: { big: 1, set: "courtyard_day", dof: 3.2, cam: { x0: 30, y0: 0, z0: 1.02, x1: -10, y1: -4, z1: 1.1 },
    chars: [{ id: "mother", x: 960, foot: 1250, s: 0.78 }] },
  S03: { set: "palace_corridor_day", cam: { x0: -60, y0: 0, z0: 1.0, x1: 20, y1: 0, z1: 1.07 },
    chars: [{ id: "father", x: 800, foot: 930, s: 0.76 }],
    fg: () => (<g><rect x={1600} y={-300} width={260} height={1700} fill="#16101C" /><path d="M 1600 -300 L 1600 1400" stroke="#B86F3E" strokeOpacity={0.55} strokeWidth={7} /></g>) },
  S04: { set: "banquet_hall_day", cam: { x0: 30, y0: 40, z0: 1.0, x1: -20, y1: 10, z1: 1.08 },
    chars: [{ id: "palace_guard", x: 330, foot: 760, s: 0.8 }, { id: "palace_guard", x: 1590, foot: 760, s: 0.8, flip: true }, { id: "emperor", x: 960, foot: 940, s: 0.85 }] },
  S05: { set: "palace_kitchen_day", night: true, cam: { x0: -90, y0: 0, z0: 1.0, x1: -30, y1: 0, z1: 1.06 },
    chars: [{ id: "servant_a", x: 1230, foot: 790, s: 0.9 }, { id: "mother", x: 700, foot: 930, s: 0.74, collar: true }],
    items: () => [{ y: 935, node: <Bucket x={1000} y={950} s={1.5} /> }],
    fg: () => (<g><rect x={-120} y={-300} width={280} height={1700} fill="#16101C" /></g>) },
  S06: { set: "palace_quarters_day", dof: 3.0, cam: { x0: 0, y0: 0, z0: 1.0, x1: 0, y1: 20, z1: 1.2 }, chars: [],
    items: () => [{ y: 800, node: <Cushion x={960} y={830} s={1.7} /> }], insertBaby: { x: 960, y: 700, s: 0.95 } },
  S07: { big: 1, set: "palace_corridor_day", dof: 2.6, cam: { x0: -40, y0: 0, z0: 1.02, x1: 30, y1: -8, z1: 1.1 },
    chars: [{ id: "mother", x: 1010, foot: 1190, s: 0.72, baby: { dx: -0.1, dy: 0.5, s: 0.0027 } }] },
  S08: { set: "palace_kitchen_day", night: true, cam: { x0: 60, y0: 0, z0: 1.0, x1: 0, y1: 0, z1: 1.06 },
    chars: [{ id: "servant_b", x: 1130, foot: 740, s: 0.85 }, { id: "mother", x: 640, foot: 880, s: 0.8, collar: true }],
    fg: () => (<Amphora x={1790} y={1320} s={3.6} c="#17101D" band="#17101D" />) },
  S09: { set: "courtyard_day", dof: 1.6, cam: { x0: -30, y0: 0, z0: 1.0, x1: 30, y1: 0, z1: 1.07 },
    chars: [{ id: "scribe", x: 1250, foot: 890, s: 0.82 }, { id: "mother", x: 620, foot: 940, s: 0.74, collar: true }],
    items: () => [{ y: 930, node: <Table x={1250} y={990} w={440} h={200}><Scroll x={-40} y={0} s={1.5} /><Goblet x={120} y={0} s={1.4} /></Table> }] },
  S10: { set: "palace_quarters_day", dof: 2.6, stamp: { text: "PROPERTY", at: 0.7 }, cam: { x0: -70, y0: -20, z0: 1.05, x1: 70, y1: -20, z1: 1.05 }, chars: [],
    items: (t) => [
      { y: 880, node: <Amphora x={420} y={900} s={1.7} /> },
      { y: 920, node: <Table x={980} y={1000} w={760} h={250}><Bowl x={220} y={0} s={1.4} fruit /><Goblet x={-300} y={0} s={1.6} /></Table> },
      { y: 960, node: (
        <g transform={`translate(980 802) rotate(${-3 + Math.sin(t * 0.6) * 0.5})`}>
          <path d="M -110 -34 C -170 -70 -190 20 -140 30 C -100 36 -118 -6 -84 -14" fill="none" stroke="#6B4A2E" strokeWidth={7} strokeLinecap="round" />
          <path d="M -130 -22 L 130 -22 L 150 22 L 130 66 L -130 66 L -150 22 Z" fill="#B88A56" {...O} />
          <path d="M -112 -8 L 112 -8 L 128 22 L 112 52 L -112 52 L -128 22 Z" fill="none" stroke="#7A5232" strokeWidth={3} />
          <text x={0} y={16} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={800} fontSize={25} fill="#3A2318" letterSpacing={2}>PROPERTY OF</text>
          <text x={0} y={44} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={800} fontSize={25} fill="#3A2318" letterSpacing={2}>THE EMPEROR</text>
        </g>) },
    ] },
  S11: { big: 1, set: "palace_corridor_day", dof: 3.4, cam: { x0: 20, y0: 0, z0: 1.04, x1: -10, y1: 0, z1: 1.12 },
    chars: [{ id: "mother", x: 960, foot: 1300, s: 0.7 }] },
};

/** screen position of a point in the character plane (zoom origin 960,760, parallax 1) */
const project = (x: number, y: number, cam: { x: number; y: number; z: number }) => ({ x: 960 + (x - 960) * cam.z - cam.x, y: 760 + (y - 760) * cam.z - cam.y });

export const Flat30: React.FC<{ planData?: any; framing?: Record<string, Framing>; beats?: number[]; grade?: { filter?: string; tintDay?: string; tintNight?: string; light?: { ambient: string; vignette: number; shaft?: boolean; bgMap?: boolean } } }> = ({ planData, framing, grade, beats }) => {
  const G = { filter: "brightness(0.9) contrast(1.1) saturate(1.05)", tintDay: "rgba(66,44,124,0.22)", tintNight: "rgba(60,36,118,0.34)", ...(grade || {}) } as { filter: string; tintDay: string; tintNight: string; light?: { ambient: string; vignette: number; shaft?: boolean; bgMap?: boolean } };
  const PLAN: any = planData ?? plan;
  const FR = framing ?? FRAMING;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shots = PLAN.shots.map((s: any) => ({ ...s, start: s.startFrame / 30, end: (s.startFrame + s.durFrames) / 30 }));
  const shot = shots.find((s: any) => t >= s.start && t < s.end) || shots[shots.length - 1];
  const fr = FR[shot.id];
  const local = t - shot.start, dur = shot.end - shot.start;
  const u = smooth(local / dur);
  const cam = { x: lerp(fr.cam.x0, fr.cam.x1, u), y: lerp(fr.cam.y0, fr.cam.y1, u), z: lerp(fr.cam.z0, fr.cam.z1, u), dof: fr.dof ?? 1 };
  const night = !!fr.night;
  const setOut = SETS[fr.set](t, night);

  // characters (with crossfade between gesture tracks)
  const tracks = (shot.characters || []).concat(shot.crowd || []);
  const trackFor = (id: string): any => tracks.find((c: any) => c.id === id);
  const emoAt = (e: any, lt: number): [string, string | null, number] => {
    if (!Array.isArray(e)) return [e || "neutral", null, 1];
    let idx = 0; e.forEach(([ts]: [number, string], i: number) => { if (lt >= ts) idx = i; });
    const cur = e[idx][1]; const since = idx > 0 ? lt - e[idx][0] : 99;
    return [cur, null, 1];
  };

  // body-pose track -> pose name, or "from>to@w" while blending (0.3 s, no snapping)
  const bodyAt = (b: any, lt: number): string | undefined => {
    if (!Array.isArray(b)) return b;
    let i = 0; b.forEach(([ts]: [number, string], k: number) => { if (lt >= ts) i = k; });
    const since = lt - b[i][0];
    if (i > 0 && since < 0.3) { const w = smooth(since / 0.3); return `${b[i - 1][1]}>${b[i][1]}@${(Math.round(w * 20) / 20).toFixed(2)}`; }
    return b[i][1];
  };
// live hands: slow idle drift for everyone + a small up-and-down "beat" on stressed words for the lead character
  const beatEnv = (tt: number) => { if (!beats) return 0; let e = 0; for (const b of beats) { const d = tt - b; if (d >= 0 && d < 0.5) e = Math.max(e, Math.sin(Math.PI * d / 0.5)); } return e; };
  const armOffFor = (i: number): number[] => {
    const ph = i * 2.3 + 0.7, bt = i === 0 ? beatEnv(t) : 0.25 * beatEnv(t - 0.15 * i);
    return [Math.sin(t * 1.3 + ph) * 3 + bt * 6, Math.cos(t * 1.05 + ph) * 3 - bt * 16, Math.sin(t * 1.1 + ph + 1.9) * 2.5, Math.cos(t * 0.9 + ph + 0.8) * 2.5 - bt * 5];
  };
  const charItems: Item[] = fr.chars.map((c, i) => {
    const tr = trackFor(c.id) || tracks[i];
    const [cur, prev, a] = emoAt(tr?.emotion ?? "neutral", local);
    const h = hOf(fr.set, c.foot, c.s ?? 1, fr.big);
    const isBg = !!shot.crowd?.find((q: any) => q.id === c.id) && !shot.characters?.find((q: any) => q.id === c.id);
    const mk = (emo: string, op: number, k: string) => (
      <g key={k} opacity={op}><Char id={c.id} emotion={emo} x={c.x} foot={c.foot} h={h} frame={frame} fps={fps} flip={c.flip} collar={c.collar} swayPhase={i * 1.7} body={bodyAt(c.body, local)} armOff={G.light ? armOffFor(i) : undefined} talking={0.05} lit={G.light ? ((fr.key?.x ?? 960) >= project(c.x, 0, cam).x ? "MR" : "ML") : undefined} /></g>
    );
    const body = prev ? (<>{mk(prev, 1, "p")}{mk(cur, smooth(a), "c")}</>) : mk(cur, 1, "c");
    const baby = c.baby ? <BabyImg x={c.x + c.baby.dx * h} y={c.foot - c.baby.dy * h} s={c.baby.s * h} t={t} rock={0.5} /> : null;
    return { y: c.foot, node: <g key={"ch" + i}>{body}{baby}</g> };
  });
  const insertBaby = fr.insertBaby ? [{ y: 900, node: <BabyImg key="ib" x={fr.insertBaby.x} y={fr.insertBaby.y} s={fr.insertBaby.s} t={t} rock={0.3} /> }] : [];
  const mapped = !!G.light?.bgMap;
  const setItems: Item[] = mapped ? setOut.items.map((it) => ({ y: it.y, node: <g filter="url(#mikoMap)">{it.node}</g> })) : setOut.items;
  const all: Item[] = [...setItems, ...(fr.items ? fr.items(t) : []), ...charItems, ...insertBaby].sort((a, b) => a.y - b.y);

  // tags (anchored over the character's head)
  const tags = (shot.tags || []).map((tg: any, i: number) => {
    const ci = tg.who != null ? fr.chars.findIndex((c) => c.id === (shot.characters?.[tg.who]?.id)) : -1;
    let ax = 960, ay = 300;
    if (ci >= 0) { const c = fr.chars[ci]; ax = c.x; ay = c.foot - hOf(fr.set, c.foot, c.s ?? 1, fr.big) - 10; }
    else if (fr.insertBaby) { ax = fr.insertBaby.x; ay = fr.insertBaby.y - 250 * fr.insertBaby.s; }
    else if (shot.id === "S10") { ax = 980; ay = 640; }
    const p = project(ax, ay, cam);
    if (G.light) { // Miko text: white, heavy, soft glow, no box; quick pop-in
      const a = clamp01((t - (shot.start + tg.at)) / 0.15); const pop = a < 1 ? 1.25 - 0.25 * a : 1;
      return <div key={i} style={{ position: "absolute", left: p.x, top: Math.max(p.y - 40, 160), transform: `translate(-50%,-50%) scale(${pop})`, opacity: a, color: "#FFFFFF", fontFamily: "Poppins, 'Arial Rounded MT Bold', Arial Black, sans-serif", fontWeight: 900, fontSize: 96, letterSpacing: 2, whiteSpace: "nowrap", textShadow: "0 0 18px rgba(255,255,255,0.75), 0 0 42px rgba(200,190,255,0.45), 0 4px 10px rgba(0,0,0,0.35)" }}>{tg.text}</div>;
    }
    if (tg.style === "stamp") { const a = clamp01((t - (shot.start + tg.at)) / 0.15); const pop = a < 1 ? 1.35 - 0.35 * a : 1; return <div key={i} style={{ position: "absolute", left: p.x, top: Math.max(p.y - 40, 150), transform: `translate(-50%,-50%) rotate(-3deg) scale(${pop})`, opacity: a, padding: "4px 26px", border: "6px solid #D8353A", borderRadius: 10, boxShadow: "0 0 22px rgba(216,53,58,0.55), inset 0 0 0 2px rgba(216,53,58,0.5)", color: "#E23C42", background: "rgba(40,10,20,0.35)", fontFamily: "Impact, Arial Black, sans-serif", fontWeight: 900, fontSize: 78, letterSpacing: 4, whiteSpace: "nowrap" }}>{tg.text}</div>; }
    return <MikoTag key={i} x={p.x} y={Math.max(p.y, 215)} text={tg.text} color={tg.color} frame={frame} appearFrame={Math.round((shot.start + tg.at) * fps)} fps={fps} />;
  });

  const idx = shots.indexOf(shot), D = 0.2;
  const fadeA = Math.max(idx > 0 ? 1 - clamp01(local / D) : 0, idx < shots.length - 1 ? clamp01((local - (dur - D)) / D) : 0);
  const tint = night ? G.tintNight : G.tintDay;

  return (
    <AbsoluteFill style={{ backgroundColor: "#120B18", overflow: "hidden" }}>
      <Defs />
      <div style={{ position: "absolute", inset: 0, filter: G.filter }}>
      <Cam.Provider value={cam}>
        {mapped ? <div style={{ position: "absolute", inset: 0, filter: "url(#mikoMap)" }}>{setOut.bg}</div> : setOut.bg}
        <Layer p={0.2} blur={9}>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (<circle key={i} cx={120 + i * 240 + Math.sin(t * 0.3 + i) * 26} cy={300 + ((i * 97) % 300)} r={44 + (i % 3) * 24} fill={i % 2 ? "#FFB36A" : "#9C7CD8"} opacity={(fr.dof ?? 1) > 1.5 ? 0.36 : 0.2} />))}</Layer>
        <Layer p={1}>{all.map((it, i) => <g key={i}>{it.node}</g>)}</Layer>
        <Layer p={0.9}>{setOut.light}</Layer>
        {fr.fg && <Layer p={1.5} zk={1.25} blur={G.light ? 12 / (fr.dof ?? 1) : 14}>{fr.fg(t)}</Layer>}
      </Cam.Provider>
      {/* mood grade */}
      {G.light ? (() => {
        // Miko-style: cool ambient wash, one motivated source, dark corners
        const k = fr.key ?? { x: 960, y: 260 };
        const r = k.r ?? 620, col = k.color ?? "rgba(255,196,130,0.42)";
        const fl = k.flicker ? 0.9 + 0.06 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.7) : 1;
        return (<>
          <div style={{ position: "absolute", inset: 0, background: G.light.ambient, mixBlendMode: "multiply" }} />
          <div style={{ position: "absolute", inset: 0, opacity: fl, background: `radial-gradient(circle ${r}px at ${k.x}px ${k.y}px, ${col}, rgba(0,0,0,0) 100%)`, mixBlendMode: "screen" }} />
          {G.light.shaft && <div style={{ position: "absolute", inset: 0, opacity: 0.5 * fl, background: `linear-gradient(${k.x < 960 ? 115 : 65}deg, rgba(0,0,0,0) 30%, rgba(200,190,255,0.10) 45%, rgba(0,0,0,0) 60%)`, mixBlendMode: "screen" }} />}
        </>);
      })() : <div style={{ position: "absolute", inset: 0, background: tint, mixBlendMode: "multiply" }} />}
      {!G.light && <div style={{ position: "absolute", inset: 0, background: night ?"radial-gradient(ellipse at 50% 70%, rgba(255,150,70,0.16), rgba(0,0,0,0) 60%)" : "radial-gradient(ellipse at 30% 25%, rgba(255,200,130,0.20), rgba(0,0,0,0) 55%)", mixBlendMode: "screen" }} />}
      <Dust t={t} />
      <Vignette strength={G.light ? G.light.vignette : night ? 0.86 : 0.72} tint={G.light ? "#0E0A24" : undefined} />
      </div>
      {tags}
      {fr.stamp && (() => { const a = clamp01((local - fr.stamp.at) / 0.18); const pop = a < 1 ? 1.5 - 0.5 * a : 1; return a > 0 ? (<div style={{ position: "absolute", left: 960, top: 330, transform: `translate(-50%,-50%) rotate(-7deg) scale(${pop})`, opacity: a, padding: "10px 34px", border: "9px solid #D8353A", borderRadius: 14, boxShadow: "0 0 0 4px rgba(216,53,58,0.5) inset", color: "#D8353A", fontFamily: "Impact, Arial Black, sans-serif", fontWeight: 900, fontSize: 112, letterSpacing: 6, mixBlendMode: "normal" }}>{fr.stamp.text}</div>) : null; })()}
      {(shot.plates || []).map((pl: any, i: number) => (
        <MikoPlate key={i} text={pl.text} sub={pl.sub} frame={frame} appearFrame={Math.round((shot.start + pl.at) * fps)} fps={fps} fadeOutAt={Math.round((shot.end - 0.35) * fps)} />
      ))}
      {fadeA > 0 && <AbsoluteFill style={{ backgroundColor: "#07040A", opacity: fadeA * fadeA * (3 - 2 * fadeA) }} />}
      <div style={{ position: "absolute", right: 44, bottom: 92, color: "rgba(255,255,255,0.42)", fontFamily: "Poppins, Inter, Arial, sans-serif", fontWeight: 700, fontSize: 34, letterSpacing: 3, textShadow: "0 2px 8px rgba(0,0,0,0.45)" }}>ansh</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 70, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 70, background: "#000" }} />
    </AbsoluteFill>
  );
};
